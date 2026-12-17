import { useEffect, useState } from 'react'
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
import type { ProposedEvent } from './parser/types'
import './App.css'

// Prototipo: gli eventi sono salvati in localStorage. Verranno spostati su Supabase (vedi docs/).
const STORAGE_KEY = 'scw-eventi'

function load(): EventInput[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
  } catch {
    return []
  }
}

export default function App() {
  const [vista, setVista] = useState<'calendario' | 'carica' | 'sito'>('calendario')
  const [fileDaSito, setFileDaSito] = useState<File>()
  const [eventi, setEventi] = useState<EventInput[]>(load)

  useEffect(() => localStorage.setItem(STORAGE_KEY, JSON.stringify(eventi)), [eventi])

  function aggiungi(nuovi: ProposedEvent[]) {
    setEventi(e => [
      ...e,
      ...nuovi.map(ev => ({
        id: crypto.randomUUID(),
        title: ev.classi.length ? `${ev.titolo} (${ev.classi.join(', ')})` : ev.titolo,
        start: ev.inizio.toISOString(),
        end: ev.fine?.toISOString(),
        allDay: ev.tuttoIlGiorno,
        classNames: [`tipo-${ev.tipo}`],
        extendedProps: { luogo: ev.luogo, frase: ev.frase },
      })),
    ])
    setVista('calendario')
  }

  return (
    <div className="app">
      <header>
        <h1>School Calendar</h1>
        <nav>
          <button className={vista === 'calendario' ? 'attivo' : ''} onClick={() => setVista('calendario')}>
            Calendario
          </button>
          <button className={vista === 'carica' ? 'attivo' : ''} onClick={() => { setFileDaSito(undefined); setVista('carica') }}>
            Carica circolare
          </button>
          <button className={vista === 'sito' ? 'attivo' : ''} onClick={() => setVista('sito')}>
            Dal sito della scuola
          </button>
        </nav>
      </header>
      <main>
        {vista === 'sito' ? (
          <SitoImport onFile={f => { setFileDaSito(f); setVista('carica') }} />
        ) : vista === 'carica' ? (
          <Upload onConfirm={aggiungi} file={fileDaSito} />
        ) : (
          <FullCalendar
            plugins={[dayGridPlugin, timeGridPlugin, listPlugin, classicThemePlugin]}
            initialView="dayGridMonth"
            locale={itLocale}
            headerToolbar={{ left: 'prev,next today', center: 'title', right: 'dayGridMonth,timeGridWeek,listMonth' }}
            events={eventi}
            height="auto"
          />
        )}
      </main>
    </div>
  )
}
