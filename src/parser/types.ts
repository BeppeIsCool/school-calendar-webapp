/** Tipo di evento riconosciuto dal dizionario di parole chiave. */
export type EventType =
  | 'consiglio_classe'
  | 'collegio_docenti'
  | 'scrutinio'
  | 'uscita_didattica'
  | 'assemblea'
  | 'colloqui'
  | 'verifica'
  | 'formazione'
  | 'altro'

/** Intestazione della circolare (numero, oggetto, data di emissione). */
export interface CircularHeader {
  numero?: number
  oggetto?: string
  dataEmissione?: Date
}

/** Evento proposto dal parser, da confermare nell'anteprima. */
export interface ProposedEvent {
  titolo: string
  tipo: EventType
  inizio: Date
  fine?: Date
  tuttoIlGiorno: boolean
  luogo?: string
  classi: string[]
  /** Frase da cui è stato estratto l'evento. */
  frase: string
  /** Da 0 a 1: quanti campi sono stati trovati. */
  affidabilita: number
}

export interface ParseResult {
  header: CircularHeader
  events: ProposedEvent[]
}
