import { describe, expect, it } from 'vitest'
import { isUrlSito, parseAllegati, parseElenco } from './sito'

// Frammento copiato (accorciato) dalla pagina https://www.ittsrimini.edu.it/circolare/
const ELENCO = `
<a class="presentation-card-link" href="https://www.ittsrimini.edu.it/circolare/c029-orario-provvisorio_-circolare-alunni/">
  <article class="card card-bg card-article card-article-greendark cursorhand" role="region" aria-label="Card della circolare">
    <div class="card-body" aria-label="data pubblicazione 25"><div class="card-article-img" aria-hidden="true"><div class="date">
      <span class="year">2025</span> <span class="day">13</span> <span class="month">Set</span></div></div>
    <div class="card-article-content"><small class="h6 text-greendark">circ. n.029</small>
      <h2 class="h3">C029 &#8211; orario provvisorio_ circolare alunni</h2><p>.</p>
      <a href="https://www.ittsrimini.edu.it/tipologia-circolare/circolari-per-alunni-e-famiglie/" class="badge">Circolari per alunni e famiglie</a>
    </div></div>
  </article>
</a>
<article class="card card-bg card-article" tabindex="0" role="region" aria-label="Card della circolare" >
  <div class="card-body"><p class="font-weight-bold pl-2">Il contenuto della circolare n. è riservato.</p></div>
</article>`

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
