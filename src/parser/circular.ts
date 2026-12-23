// Parser delle circolari: dal testo estratto agli eventi proposti.
import { findDates, findTime, MESI } from './dates'
import type { CircularHeader, EventType, ParseResult, ProposedEvent } from './types'

/** Dizionario di parole chiave per il tipo di evento (ordine = priorità). */
const KEYWORDS: Array<[EventType, RegExp, string]> = [
  ['scrutinio', /scrutin/i, 'Scrutinio'],
  ['consiglio_classe', /consigli?o? di classe/i, 'Consiglio di classe'],
  ['collegio_docenti', /collegio (?:dei )?docenti/i, 'Collegio docenti'],
  ['colloqui', /colloqui|ricevimento/i, 'Colloqui'],
  ['uscita_didattica', /uscita didattica|visita (?:guidata|d'istruzione)|viaggio d'istruzione/i, 'Uscita didattica'],
  ['assemblea', /assemblea/i, 'Assemblea'],
  ['verifica', /verific|prova (?:comune|invalsi)|invalsi|simulazione/i, 'Verifica'],
  ['formazione', /formazione|corso|seminario|incontro/i, 'Formazione'],
]

const LUOGHI = /\b(aula magna|aula\s+\d+[a-z]?|palestra|laboratorio(?:\s+di\s+\w+|\s+\d+)?|biblioteca|sala docenti|auditorium|piattaforma\s+meet|google meet|online|in presenza)\b/i
const CLASSI = /\b([1-5])\s?([A-Z]{1,2})\b/g

export function cleanText(raw: string): string {
  return raw
    .replace(/\r/g, '')
    .replace(/[\u200b-\u200d\ufeff]/g, '') // caratteri invisibili presenti nei PDF firmati
    .replace(/https?:\/\/\S+/g, ' ') // i link contengono spesso numeri simili a date
    .replace(/[‘’]/g, "'")
    .replace(/[–—]/g, '-')
    .replace(/(\w)-\n(\w)/g, '$1$2') // parole spezzate a fine riga
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export function parseHeader(text: string): CircularHeader {
  const h: CircularHeader = {}
  const num = text.match(/\bcirc(?:olare)?\.?\s*n(?:o|r|°)?\.?\s*°?\s*(\d+)/i)
  if (num) h.numero = Number(num[1])
  const ogg = text.match(/\boggetto\s*:\s*(.+)/i)
  if (ogg) h.oggetto = ogg[1].trim().replace(/\.$/, '')
  // Data di emissione: "Rimini, 10/12/2026" oppure "Rimini, 10 dicembre 2026"
  const em = text.match(/\b[A-Z][a-zà]+,\s*(?:l[iì]\s*)?(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/)
    ?? text.match(new RegExp(`\\b[A-Z][a-zà]+,\\s*(?:l[iì]\\s*)?(\\d{1,2})\\s+(${Object.keys(MESI).join('|')})\\s+(\\d{4})`, 'i'))
  if (em) {
    const month = isNaN(Number(em[2])) ? MESI[em[2].toLowerCase()] : Number(em[2]) - 1
    const y = Number(em[3])
    h.dataEmissione = new Date(y < 100 ? 2000 + y : y, month, Number(em[1]))
  }
  return h
}

function sentenceAround(text: string, index: number, length: number): string {
  const before = text.lastIndexOf('.', index - 1)
  const nl = text.lastIndexOf('\n\n', index - 1)
  const start = Math.max(before, nl) + 1
  const endDot = text.slice(index + length).search(/\.(\s|$)|\n\n/)
  const end = endDot === -1 ? text.length : index + length + endDot + 1
  return text.slice(start, end).replace(/\s+/g, ' ').trim()
}

function detectType(s: string, fallback: string): [EventType, string] {
  for (const [type, re, label] of KEYWORDS) if (re.test(s)) return [type, label]
  for (const [type, re, label] of KEYWORDS) if (re.test(fallback)) return [type, label]
  return ['altro', 'Evento']
}

export function parseCircular(raw: string, refDate = new Date()): ParseResult {
  const text = cleanText(raw)
  const header = parseHeader(text)
  const refYear = (header.dataEmissione ?? refDate).getFullYear()
  const events: ProposedEvent[] = []

  const visti = new Set<string>()
  for (const d of findDates(text, refYear)) {
    // Data della firma digitale, es. "BARBARA CAPPELLINI 13.09.2025 10:05:27 CEST": non è un evento
    if (/^\s+\d{1,2}[:.]\d{2}[:.]\d{2}/.test(text.slice(d.index + d.length, d.index + d.length + 12))) continue

    // Ignora la data di emissione nell'intestazione ("Rimini, 10/12/2026")
    const lineStart = text.lastIndexOf('\n', d.index - 1) + 1
    if (/^\s*[A-Z][a-zà]+,\s*(?:l[iì]\s*)?$/.test(text.slice(lineStart, d.index))) continue
    const frase = sentenceAround(text, d.index, d.length)

    const [tipo, label] = detectType(frase, header.oggetto ?? '')
    const time = findTime(text.slice(d.index, d.index + 200).split(/\n\n/)[0])
    // Date passate rispetto alla circolare (leggi, note, protocolli citati) non sono eventi;
    // lo stesso giorno della circolare conta solo se c'è un orario.
    const giorno = (d.end ?? d.start).getTime()
    const emessa = header.dataEmissione?.getTime()
    if (emessa !== undefined && (giorno < emessa || (giorno === emessa && !time))) continue

    const inizio = new Date(d.start)
    let fine = d.end ? new Date(d.end) : undefined
    if (time) {
      inizio.setHours(time.startH, time.startM)
      if (time.endH !== undefined) {
        fine = new Date(d.end ?? d.start)
        fine.setHours(time.endH, time.endM ?? 0)
      }
    }
    const luogo = frase.match(LUOGHI)?.[1]
    const classi = [...new Set([...frase.matchAll(CLASSI)].map(m => m[1] + m[2]))]

    let score = 0.4
    if (time) score += 0.2
    if (tipo !== 'altro') score += 0.2
    if (luogo) score += 0.1
    if (classi.length) score += 0.1

    const chiave = `${tipo}|${inizio.getTime()}`
    if (visti.has(chiave)) continue // stessa data ripetuta nella circolare
    visti.add(chiave)

    events.push({
      titolo: header.oggetto && tipo === 'altro' ? header.oggetto : label,
      tipo, inizio, fine, tuttoIlGiorno: !time, luogo, classi, frase,
      affidabilita: Math.round(score * 100) / 100,
    })
  }
  return { header, events }
}
