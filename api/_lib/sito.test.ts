import { describe, expect, it } from 'vitest'
import { isUrlSito, parseAllegati, parseElenco } from './sito'

// Frammento ricostruito dalla struttura della pagina https://www.ittsrimini.edu.it/circolare/
const ELENCO = `
<div class="card" aria-label="Card della circolare">
  <a href="https://www.ittsrimini.edu.it/circolare/c029-orario-provvisorio_-circolare-alunni/">
    <span>2025</span><span>13</span><span>Set</span></a>
  <a href="https://www.ittsrimini.edu.it/circolare/c029-orario-provvisorio_-circolare-alunni/">circ. n.029
    <h2 class="title">C029 &#8211; orario provvisorio_ circolare alunni</h2><p>.</p></a>
  <a href="https://www.ittsrimini.edu.it/tipologia-circolare/circolari-per-alunni-e-famiglie/">Circolari per alunni e famiglie</a>
</div>
<div class="card" aria-label="Card della circolare"><p>Il contenuto della circolare n. è riservato.</p></div>`

const DETTAGLIO = `<p><a href="https://www.ittsrimini.edu.it/wp-content/uploads/2025/09/timbro_C-29-signed.pdf">timbro</a></p>
<p><a href="https://www.ittsrimini.edu.it/wp-content/uploads/2025/09/Classi-12-09-2025-1.pdf">Classi</a></p>`

describe('sito della scuola', () => {
  it('legge l\'elenco e salta le circolari riservate', () => {
    expect(parseElenco(ELENCO)).toEqual([{
      url: 'https://www.ittsrimini.edu.it/circolare/c029-orario-provvisorio_-circolare-alunni/',
      titolo: 'C029 – orario provvisorio_ circolare alunni',
      numero: 29,
      data: '2025-09-13',
      tipologia: 'Circolari per alunni e famiglie',
    }])
  })
  it('trova gli allegati PDF', () => {
    expect(parseAllegati(DETTAGLIO)).toHaveLength(2)
  })
  it('accetta solo indirizzi del sito', () => {
    expect(isUrlSito('https://www.ittsrimini.edu.it/wp-content/uploads/a.pdf', '/wp-content/uploads/')).toBe(true)
    expect(isUrlSito('https://evil.example/wp-content/uploads/a.pdf', '/wp-content/uploads/')).toBe(false)
  })
})
