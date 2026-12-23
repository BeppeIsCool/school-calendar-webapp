import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { extractText } from '../extract'
import { parseCircular } from '../parser/circular'
import type { ParseResult, ProposedEvent } from '../parser/types'

const fmt = new Intl.DateTimeFormat('it-IT', { dateStyle: 'full', timeStyle: 'short' })
const fmtDay = new Intl.DateTimeFormat('it-IT', { dateStyle: 'full' })
const ritardo = (i: number) => ({ '--i': i }) as CSSProperties

interface Props {
  onConfirm: (events: ProposedEvent[]) => void
  /** File arrivato da un'altra sorgente (es. sito della scuola) da analizzare subito. */
  file?: File
}

export default function Upload({ onConfirm, file }: Props) {
  const [stato, setStato] = useState<string>()
  const [testo, setTesto] = useState('')
  const [risultato, setRisultato] = useState<ParseResult>()
  const [scelti, setScelti] = useState<boolean[]>([])
  const [errore, setErrore] = useState<string>()
  const [sopra, setSopra] = useState(false)

  async function handleFile(file: File) {
    setErrore(undefined)
    setRisultato(undefined)
    try {
      setStato('Estrazione del testo…')
      const raw = await extractText(file, (fase, p) => setStato(p === undefined ? fase : `${fase} ${p}%`))
      setStato('Analisi…')
      const r = parseCircular(raw)
      setTesto(raw)
      setRisultato(r)
      setScelti(r.events.map(() => true))
    } catch (e) {
      setErrore(e instanceof Error ? e.message : String(e))
    } finally {
      setStato(undefined)
    }
  }

  useEffect(() => {
    if (file) handleFile(file)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file])

  return (
    <section>
      <label
        className={`dropzone entra ${sopra ? 'sopra' : ''}`}
        style={ritardo(2)}
        onDragOver={e => { e.preventDefault(); setSopra(true) }}
        onDragLeave={() => setSopra(false)}
        onDrop={e => {
          e.preventDefault()
          setSopra(false)
          const f = e.dataTransfer.files[0]
          if (f) handleFile(f)
        }}
      >
        <input
          type="file"
          accept=".pdf,.docx,image/png,image/jpeg"
          onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])}
        />
        <span className="icona" aria-hidden>📄</span>
        <b>Trascina qui una circolare</b>
        <span>oppure clicca per sceglierla · PDF, Word, PNG, JPG</span>
      </label>

      {stato && <p className="stato entra">{stato}</p>}
      {errore && <p className="errore entra">{errore}</p>}

      {risultato && (
        <div className="anteprima">
          <div className="carta entra">
            <h3>Testo letto dal file</h3>
            <pre>{testo}</pre>
          </div>
          <div className="carta entra" style={ritardo(1)}>
            <h3>
              {risultato.events.length} {risultato.events.length === 1 ? 'evento trovato' : 'eventi trovati'}
              {risultato.header.numero && ` · Circolare n. ${risultato.header.numero}`}
            </h3>
            {risultato.header.oggetto && <p className="meta">{risultato.header.oggetto}</p>}
            {risultato.events.map((ev, i) => (
              <label key={i} className={`evento-proposto entra ${ev.affidabilita < 0.6 ? 'incerto' : ''}`} style={ritardo(i + 2)}>
                <input
                  type="checkbox"
                  checked={scelti[i]}
                  onChange={() => setScelti(s => s.map((v, j) => (j === i ? !v : v)))}
                />
                <div>
                  <b>{ev.titolo}</b>
                  <span className="meta">
                    {ev.tuttoIlGiorno ? fmtDay.format(ev.inizio) : fmt.format(ev.inizio)}
                    {ev.luogo && ` · ${ev.luogo}`}
                    {ev.classi.length > 0 && ` · ${ev.classi.join(', ')}`}
                  </span>
                  <small>“{ev.frase}”</small>
                </div>
              </label>
            ))}
            <button
              className="primario"
              disabled={!scelti.some(Boolean)}
              onClick={() => {
                onConfirm(risultato.events.filter((_, i) => scelti[i]))
                setRisultato(undefined)
              }}
            >
              Aggiungi al calendario
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
