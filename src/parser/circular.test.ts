import { describe, expect, it } from 'vitest'
import { parseCircular } from './circular'
import { findDates, findTime } from './dates'

const CIRCOLARE = `ISTITUTO TECNICO TECNOLOGICO STATALE "BELLUZZI - DA VINCI"
Rimini, 10/12/2026
Circolare n. 142
Ai docenti delle classi quinte
Oggetto: Consigli di classe di dicembre

Si comunica che i consigli di classe si terranno lunedì 15 dicembre 2026 dalle ore 14:30 alle 16:00 in Aula Magna per le classi 5I e 5L.
Il collegio docenti è convocato il 18/12/2026 alle ore 15.00 in Aula Magna.`

describe('findDates', () => {
  it('riconosce date numeriche, testuali e intervalli', () => {
    const d = findDates('il 15/12/2026, lunedì 12 gennaio e dal 10 al 12 febbraio 2027', 2026)
    expect(d).toHaveLength(3)
    expect(d[0].start).toEqual(new Date(2026, 11, 15))
    expect(d[1].start).toEqual(new Date(2026, 0, 12))
    expect(d[2].start).toEqual(new Date(2027, 1, 10))
    expect(d[2].end).toEqual(new Date(2027, 1, 12))
  })
  it('scarta date impossibili', () => {
    expect(findDates('31/02/2026', 2026)).toHaveLength(0)
  })
})

describe('findTime', () => {
  it('riconosce intervalli e orari singoli', () => {
    expect(findTime('dalle ore 14:30 alle 16:00')).toEqual({ startH: 14, startM: 30, endH: 16, endM: 0 })
    expect(findTime('alle ore 15.00')).toEqual({ startH: 15, startM: 0 })
  })
})

describe('parseCircular', () => {
  const r = parseCircular(CIRCOLARE)
  it('legge l\'intestazione', () => {
    expect(r.header.numero).toBe(142)
    expect(r.header.oggetto).toBe('Consigli di classe di dicembre')
    expect(r.header.dataEmissione).toEqual(new Date(2026, 11, 10))
  })
  it('propone gli eventi con orario, luogo e classi', () => {
    expect(r.events).toHaveLength(2)
    const [cdc, collegio] = r.events
    expect(cdc.tipo).toBe('consiglio_classe')
    expect(cdc.inizio).toEqual(new Date(2026, 11, 15, 14, 30))
    expect(cdc.fine).toEqual(new Date(2026, 11, 15, 16, 0))
    expect(cdc.luogo).toBe('Aula Magna')
    expect(cdc.classi).toEqual(['5I', '5L'])
    expect(collegio.tipo).toBe('collegio_docenti')
    expect(collegio.inizio).toEqual(new Date(2026, 11, 18, 15, 0))
  })
})
