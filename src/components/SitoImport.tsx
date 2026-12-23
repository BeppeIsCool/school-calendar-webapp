import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import type { CircolareSito } from '../../api/_lib/sito'

interface Props {
  /** Passa il file scaricato all'anteprima, come se fosse stato caricato a mano. */
  onFile: (file: File) => void
}

const fmt = new Intl.DateTimeFormat('it-IT', { dateStyle: 'medium' })

export default function SitoImport({ onFile }: Props) {
  const [pagina, setPagina] = useState(1)
  const [circolari, setCircolari] = useState<CircolareSito[]>([])
  const [stato, setStato] = useState<string>()
  const [errore, setErrore] = useState<string>()

  useEffect(() => {
    setStato('Caricamento elenco dal sito della scuola…')
    setErrore(undefined)
    fetch(`/api/sito?pagina=${pagina}`)
      .then(r => r.json())
      .then(d => (d.errore ? setErrore(d.errore) : setCircolari(d.circolari)))
      .catch(() => setErrore('Impossibile contattare il sito della scuola'))
      .finally(() => setStato(undefined))
  }, [pagina])

  async function importa(c: CircolareSito) {
    setErrore(undefined)
    try {
      setStato(`Ricerca allegati di "${c.titolo}"…`)
      const { allegati, errore } = await (await fetch(`/api/sito?circolare=${encodeURIComponent(c.url)}`)).json()
      if (errore) throw new Error(errore)
      if (!allegati?.length) throw new Error('Nessun PDF o Word allegato a questa circolare')
      // Il primo allegato è di solito la circolare firmata; gli altri sono moduli.
      const url: string = allegati[0]
      setStato('Download del documento…')
      const r = await fetch(`/api/sito?file=${encodeURIComponent(url)}`)
      if (!r.ok) throw new Error('Download non riuscito')
      const nome = decodeURIComponent(url.split('/').pop() ?? 'circolare.pdf')
      onFile(new File([await r.blob()], nome, { type: r.headers.get('content-type') ?? '' }))
    } catch (e) {
      setErrore(e instanceof Error ? e.message : String(e))
    } finally {
      setStato(undefined)
    }
  }

  return (
    <section>
      {stato && <p className="stato entra">{stato}</p>}
      {errore && <p className="errore entra">{errore}</p>}
      <ul className="lista-sito">
        {circolari.map((c, i) => (
          <li key={c.url} className="carta entra" style={{ '--i': i + 2 } as CSSProperties}>
            <span className="numero">{c.numero ?? '—'}</span>
            <div className="testo">
              <b title={c.titolo}>{c.titolo}</b>
              <small>{c.data && fmt.format(new Date(c.data))}{c.tipologia && ` · ${c.tipologia}`}</small>
            </div>
            <button className="secondario" disabled={!!stato} onClick={() => importa(c)}>Analizza</button>
          </li>
        ))}
      </ul>
      <div className="pagine">
        <button className="secondario" disabled={pagina === 1 || !!stato} onClick={() => setPagina(p => p - 1)}>← Più recenti</button>
        <span>Pagina {pagina}</span>
        <button className="secondario" disabled={!!stato || circolari.length === 0} onClick={() => setPagina(p => p + 1)}>Meno recenti →</button>
      </div>
      <p className="sottotitolo" style={{ marginTop: 16, fontSize: '0.9rem' }}>Le circolari riservate ai docenti non sono pubbliche e non compaiono qui.</p>
    </section>
  )
}
