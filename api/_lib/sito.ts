// Lettura del sito della scuola (WordPress): elenco circolari e allegati. Solo regex, nessuna AI.

export const SITO = 'https://www.ittsrimini.edu.it'

export interface CircolareSito {
  numero?: number
  titolo: string
  url: string
  data?: string // aaaa-mm-gg
  tipologia?: string
}

const MESI_BREVI: Record<string, number> = {
  gen: 1, feb: 2, mar: 3, apr: 4, mag: 5, giu: 6, lug: 7, ago: 8, set: 9, ott: 10, nov: 11, dic: 12,
}

function decode(s: string): string {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#039;|&apos;/g, "'")
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
}

function text(html: string): string {
  return decode(html.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()
}

/** Estrae le circolari da una pagina dell'elenco (/circolare/page/N/). Le circolari riservate vengono saltate. */
export function parseElenco(html: string): CircolareSito[] {
  const out: CircolareSito[] = []
  // Ogni card pubblica è <a class="presentation-card-link" href="..."><article aria-label="Card della circolare">…</article></a>;
  // quelle riservate hanno l'<article> senza link e vengono saltate.
  const card = /(?:<a[^>]*presentation-card-link[^>]*href="([^"]+)"[^>]*>\s*)?<article[^>]*Card della circolare[^>]*>([\s\S]*?)<\/article>/gi
  for (const [, href, b] of html.matchAll(card)) {
    if (!href || !/\/circolare\//.test(href)) continue
    const h2 = b.match(/<h2[^>]*>([\s\S]*?)<\/h2>/i)
    const t = text(b)
    const num = t.match(/circ\.\s*n\.?\s*(\d+)/i)
    const data = t.match(/\b(\d{4})\s+(\d{1,2})\s+(Gen|Feb|Mar|Apr|Mag|Giu|Lug|Ago|Set|Ott|Nov|Dic)\b/i)
    const tip = b.match(/tipologia-circolare\/[^"]*"[^>]*>([\s\S]*?)<\/a>/i)
    out.push({
      url: decode(href),
      titolo: h2 ? text(h2[1]) : t.slice(0, 120),
      numero: num ? Number(num[1]) : undefined,
      data: data
        ? `${data[1]}-${String(MESI_BREVI[data[3].toLowerCase()]).padStart(2, '0')}-${data[2].padStart(2, '0')}`
        : undefined,
      tipologia: tip ? text(tip[1]) : undefined,
    })
  }
  return out
}

/** Link agli allegati (PDF/DOCX) caricati in /wp-content/uploads/ nella pagina di una circolare. */
export function parseAllegati(html: string): string[] {
  const re = /href="(https?:\/\/www\.ittsrimini\.edu\.it\/wp-content\/uploads\/[^"]+\.(?:pdf|docx))"/gi
  return [...new Set([...html.matchAll(re)].map(m => decode(m[1])))]
}

/** Accetta solo indirizzi del sito della scuola (evita che la funzione diventi un proxy aperto). */
export function isUrlSito(u: string, percorso: string): boolean {
  try {
    const url = new URL(u)
    return url.protocol === 'https:' && url.hostname === 'www.ittsrimini.edu.it' && url.pathname.startsWith(percorso)
  } catch {
    return false
  }
}
