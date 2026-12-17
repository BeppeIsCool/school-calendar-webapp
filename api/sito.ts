// Funzione serverless Vercel: legge il sito della scuola al posto del browser (che sarebbe bloccato dal CORS).
//   GET /api/sito?pagina=1            -> elenco circolari
//   GET /api/sito?circolare=<url>     -> allegati di una circolare
//   GET /api/sito?file=<url>          -> scarica un allegato (PDF/DOCX)
import { isUrlSito, parseAllegati, parseElenco, SITO } from './_lib/sito.js'

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 's-maxage=600' },
  })

async function scarica(url: string): Promise<Response> {
  const r = await fetch(url, { headers: { 'user-agent': 'SchoolCalendarWebApp (progetto scolastico)' } })
  if (!r.ok) throw new Error(`Il sito ha risposto ${r.status}`)
  return r
}

export async function GET(request: Request): Promise<Response> {
  const q = new URL(request.url).searchParams
  try {
    const file = q.get('file')
    if (file) {
      if (!isUrlSito(file, '/wp-content/uploads/')) return json({ errore: 'Indirizzo non valido' }, 400)
      const r = await scarica(file)
      return new Response(r.body, {
        headers: {
          'content-type': r.headers.get('content-type') ?? 'application/octet-stream',
          'cache-control': 's-maxage=86400',
        },
      })
    }
    const circolare = q.get('circolare')
    if (circolare) {
      if (!isUrlSito(circolare, '/circolare/')) return json({ errore: 'Indirizzo non valido' }, 400)
      return json({ allegati: parseAllegati(await (await scarica(circolare)).text()) })
    }
    const pagina = Math.max(1, Math.min(500, Number(q.get('pagina')) || 1))
    const url = pagina === 1 ? `${SITO}/circolare/` : `${SITO}/circolare/page/${pagina}/`
    return json({ circolari: parseElenco(await (await scarica(url)).text()) })
  } catch (e) {
    return json({ errore: e instanceof Error ? e.message : String(e) }, 502)
  }
}
