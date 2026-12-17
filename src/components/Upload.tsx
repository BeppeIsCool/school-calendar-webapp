import { useEffect, useState } from 'react'
import { extractText } from '../extract'
import { parseCircular } from '../parser/circular'
import type { ParseResult, ProposedEvent } from '../parser/types'

const fmt = new Intl.DateTimeFormat('it-IT', { dateStyle: 'short', timeStyle: 'short' })
const fmtDay = new Intl.DateTimeFormat('it-IT', { dateStyle: 'short' })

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
    <section className="upload">
      <label
        className="dropzone"
        onDragOver={e => e.preventDefault()}
        onDrop={e => {
          e.preventDefault()
          const f = e.dataTransfer.files[0]
          if (f) handleFile(f)
        }}
      >
        <input
          type="file"
          accept=".pdf,.docx,image/png,image/jpeg"
          onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])}
        />
        Trascina qui una circolare (PDF, Word, PNG/JPG) o clicca per sceglierla
      </label>

      {stato && <p className="stato">{stato}</p>}
      {errore && <p className="errore">{errore}</p>}

      {risultato && (
        <div className="anteprima">
          <div>
            <h3>Testo estratto</h3>
            <pre>{testo}</pre>
          </div>
          <div>
            <h3>
              Eventi proposti
              {risultato.header.numero && ` · Circolare n. ${risultato.header.numero}`}
            </h3>
            {risultato.header.oggetto && <p><b>Oggetto:</b> {risultato.header.oggetto}</p>}
            {risultato.events.length === 0 && <p>Nessuna data trovata.</p>}
            <ul>
              {risultato.events.map((ev, i) => (
                <li key={i} className={ev.affidabilita < 0.6 ? 'incerto' : ''}>
                  <label>
                    <input
                      type="checkbox"
                      checked={scelti[i]}
                      onChange={() => setScelti(s => s.map((v, j) => (j === i ? !v : v)))}
                    />
                    <b>{ev.titolo}</b> · {ev.tuttoIlGiorno ? fmtDay.format(ev.inizio) : fmt.format(ev.inizio)}
                    {ev.luogo && ` · ${ev.luogo}`}
                    {ev.classi.length > 0 && ` · ${ev.classi.join(', ')}`}
                  </label>
                  <small>{ev.frase}</small>
                </li>
              ))}
            </ul>
            <button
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
