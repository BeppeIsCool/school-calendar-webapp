// Riconoscimento di date e orari in italiano con espressioni regolari (nessuna AI).

export const MESI: Record<string, number> = {
  gennaio: 0, febbraio: 1, marzo: 2, aprile: 3, maggio: 4, giugno: 5,
  luglio: 6, agosto: 7, settembre: 8, ottobre: 9, novembre: 10, dicembre: 11,
}

const MESI_RE = Object.keys(MESI).join('|')
const GIORNI_RE = "(?:luned[iì]|marted[iì]|mercoled[iì]|gioved[iì]|venerd[iì]|sabato|domenica)"

export interface DateMatch {
  /** Inizio (e fine, se intervallo) senza orario. */
  start: Date
  end?: Date
  index: number
  length: number
}

export interface TimeMatch {
  startH: number
  startM: number
  endH?: number
  endM?: number
}

function fullYear(y: string | undefined, fallback: number): number {
  if (!y) return fallback
  const n = Number(y)
  return n < 100 ? 2000 + n : n
}

function valid(d: Date, day: number, month: number): boolean {
  return d.getDate() === day && d.getMonth() === month
}

/**
 * Trova tutte le date nel testo.
 * Formati: 15/12/2026, 15-12-26, 15.12.2026, "lunedì 15 dicembre 2026",
 * "15 dicembre" (anno di riferimento), "dal 10 al 12 gennaio 2027".
 */
export function findDates(text: string, refYear: number): DateMatch[] {
  const out: DateMatch[] = []
  const taken: Array<[number, number]> = []
  const overlaps = (a: number, b: number) => taken.some(([s, e]) => a < e && b > s)

  // 1) Intervalli: "dal 10 al 12 gennaio 2027"
  const range = new RegExp(`\\bdal\\s+(\\d{1,2})\\s+(?:(${MESI_RE})\\s+)?al\\s+(\\d{1,2})\\s+(${MESI_RE})(?:\\s+(\\d{4}))?`, 'gi')
  for (const m of text.matchAll(range)) {
    const year = fullYear(m[5], refYear)
    const endMonth = MESI[m[4].toLowerCase()]
    const startMonth = m[2] ? MESI[m[2].toLowerCase()] : endMonth
    const start = new Date(year, startMonth, Number(m[1]))
    const end = new Date(year, endMonth, Number(m[3]))
    if (!valid(start, Number(m[1]), startMonth) || !valid(end, Number(m[3]), endMonth)) continue
    out.push({ start, end, index: m.index!, length: m[0].length })
    taken.push([m.index!, m.index! + m[0].length])
  }

  // 2) Testuali: "(lunedì) 15 dicembre (2026)"
  const textual = new RegExp(`(?:${GIORNI_RE}\\s+)?\\b(\\d{1,2})(?:°)?\\s+(${MESI_RE})(?:\\s+(\\d{4}))?`, 'gi')
  for (const m of text.matchAll(textual)) {
    const a = m.index!, b = a + m[0].length
    if (overlaps(a, b)) continue
    const day = Number(m[1]), month = MESI[m[2].toLowerCase()]
    const d = new Date(fullYear(m[3], refYear), month, day)
    if (!valid(d, day, month)) continue
    out.push({ start: d, index: a, length: m[0].length })
    taken.push([a, b])
  }

  // 3) Numeriche: 15/12/2026, 15-12-26, 15.12.2026
  const numeric = /\b(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})\b/g
  for (const m of text.matchAll(numeric)) {
    const a = m.index!, b = a + m[0].length
    if (overlaps(a, b)) continue
    const day = Number(m[1]), month = Number(m[2]) - 1
    const d = new Date(fullYear(m[3], refYear), month, day)
    if (!valid(d, day, month)) continue
    out.push({ start: d, index: a, length: m[0].length })
    taken.push([a, b])
  }

  return out.sort((x, y) => x.index - y.index)
}

/** Trova il primo orario (o intervallo orario) nel testo: "dalle 14.30 alle 16", "alle ore 15:00", "ore 9". */
export function findTime(text: string): TimeMatch | undefined {
  const hm = '(\\d{1,2})(?:[:.](\\d{2}))?'
  const range = new RegExp(`\\bdalle(?:\\s+ore)?\\s+${hm}\\s+alle(?:\\s+ore)?\\s+${hm}`, 'i')
  const r = text.match(range)
  if (r) {
    const t = { startH: +r[1], startM: +(r[2] ?? 0), endH: +r[3], endM: +(r[4] ?? 0) }
    if (t.startH < 24 && t.endH < 24) return t
  }
  const single = new RegExp(`\\b(?:alle\\s+ore|ore|alle)\\s+${hm}`, 'i')
  const s = text.match(single)
  if (s && +s[1] < 24) return { startH: +s[1], startM: +(s[2] ?? 0) }
  return undefined
}
