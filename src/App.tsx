import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { flushSync } from 'react-dom'
import FullCalendar from '@fullcalendar/react'
import type { EventInput } from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/react/daygrid'
import timeGridPlugin from '@fullcalendar/react/timegrid'
import listPlugin from '@fullcalendar/react/list'
import classicThemePlugin from '@fullcalendar/react/themes/classic'
import itLocale from '@fullcalendar/react/locales/it'
import '@fullcalendar/react/skeleton.css'
import '@fullcalendar/react/themes/classic/theme.css'
import '@fullcalendar/react/themes/classic/palette.css'
import Upload from './components/Upload'
import SitoImport from './components/SitoImport'
import type { EventType, ProposedEvent } from './parser/types'
import './App.css'

// Prototipo: gli eventi sono salvati nel browser (localStorage). In seguito andranno su Supabase.
const STORAGE_KEY = 'scw-eventi'

/** Un colore per tipo di evento, presi dalla palette del logo e del sito della scuola. */
const COLORI: Partial<Record<EventType, [string, string]>> = {
  consiglio_classe: ['Consiglio di classe', '#002f54'],
  collegio_docenti: ['Collegio docenti', '#4472c4'],
  scrutinio: ['Scrutinio', '#ab2b3e'],
  uscita_didattica: ['Uscita didattica', '#0f842e'],
  verifica: ['Verifica', '#d97706'],
  altro: ['Altro', '#7fb4e4'],
}

const VISTE = [
  ['calendario', 'Calendario', 'I tuoi impegni', 'Tutti gli eventi trovati nelle circolari.'],
  ['carica', 'Carica', 'Carica una circolare', "PDF, Word o foto: l'app legge il testo e trova date, orari e luoghi."],
  ['sito', 'Dal sito', 'Circolari dal sito della scuola', 'Le circolari pubbliche di ittsrimini.edu.it, pronte da analizzare.'],
] as const
type Vista = (typeof VISTE)[number][0]

/** Variabile CSS inline (es. ritardo dell'animazione). */
const css = (v: Record<string, string | number>) => v as CSSProperties

function load(): EventInput[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
  } catch {
    return []
  }
}

export default function App() {
  const [vista, setVista] = useState<Vista>('calendario')
  const [fileDaSito, setFileDaSito] = useState<File>()
  const [eventi, setEventi] = useState<EventInput[]>(load)

  useEffect(() => localStorage.setItem(STORAGE_KEY, JSON.stringify(eventi)), [eventi])

  /** Cambia schermata con una transizione animata, se il browser la supporta. */
  function vai(v: Vista, file?: File) {
    const cambia = () => flushSync(() => { setFileDaSito(file); setVista(v) })
    if (document.startViewTransition) document.startViewTransition(cambia)
    else cambia()
  }

  function aggiungi(nuovi: ProposedEvent[]) {
    setEventi(e => [
      ...e,
      ...nuovi.map(ev => ({
        id: crypto.randomUUID(),
        title: ev.classi.length ? `${ev.titolo} (${ev.classi.join(', ')})` : ev.titolo,
        start: ev.inizio.toISOString(),
        // Per gli eventi di più giorni FullCalendar considera la fine esclusa: aggiungo un giorno
        end: ev.fine && (ev.tuttoIlGiorno ? new Date(ev.fine.getTime() + 864e5) : ev.fine).toISOString(),
        allDay: ev.tuttoIlGiorno,
        color: (COLORI[ev.tipo] ?? COLORI.altro)![1],
      })),
    ])
    vai('calendario')
  }

  const indice = VISTE.findIndex(v => v[0] === vista)
  const [, , titolo, sottotitolo] = VISTE[indice]

  return (
    <>
      <header className="testata">
        <div className="testata-dentro">
          <div className="marchio">
            <img src="/logo.png" alt="" />
            <div>
              <b>School Calendar</b>
              <small>ITTS Belluzzi-Da Vinci</small>
            </div>
          </div>
          <nav className="menu" style={css({ '--pos': indice })}>
            <span className="pillola" />
            {VISTE.map(([id, nome]) => (
              <button key={id} aria-current={vista === id ? 'page' : undefined} onClick={() => vai(id)}>
                {nome}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main>
        <h1 className="titolo-pagina entra">{titolo}</h1>
        <p className="sottotitolo entra" style={css({ '--i': 1 })}>{sottotitolo}</p>

        {vista === 'sito' && <SitoImport onFile={f => vai('carica', f)} />}
        {vista === 'carica' && <Upload onConfirm={aggiungi} file={fileDaSito} />}
        {vista === 'calendario' && (
          <div className="carta calendario entra" style={css({ '--i': 2 })}>
            <FullCalendar
              plugins={[dayGridPlugin, timeGridPlugin, listPlugin, classicThemePlugin]}
              initialView={window.innerWidth < 700 ? 'listMonth' : 'dayGridMonth'}
              locale={itLocale}
              headerToolbar={{ left: 'prev,next today', center: 'title', right: 'dayGridMonth,timeGridWeek,listMonth' }}
              events={eventi}
              height="auto"
            />
            <div className="legenda">
              {Object.values(COLORI).map(([nome, c]) => (
                <span key={nome} style={css({ '--c': c })}>{nome}</span>
              ))}
            </div>
          </div>
        )}
      </main>
    </>
  )
}
