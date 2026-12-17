# School Calendar WebApp

Progressive Web App per l'ITTS "Belluzzi-Da Vinci" di Rimini: legge le circolari scolastiche (PDF, Word, immagini) e gli impegni ricevuti via Gmail e ne estrae automaticamente gli eventi da inserire in un calendario per i docenti.

**Nessuna intelligenza artificiale:** il testo viene estratto con pdf.js, mammoth e l'OCR Tesseract, e gli eventi sono riconosciuti con espressioni regolari e un dizionario di parole chiave.

## Funzionalità (prototipo)

- Caricamento di circolari PDF, DOCX, PNG/JPG (anche trascinandole)
- Estrazione del testo nel browser, con OCR automatico per immagini e PDF scansionati
- Riconoscimento di numero circolare, oggetto, date, orari, luogo, classi e tipo di evento
- Importazione delle circolari pubbliche dal sito della scuola (ittsrimini.edu.it), tramite la funzione `api/sito.ts`
- Anteprima degli eventi proposti, da confermare prima del salvataggio
- Calendario mese / settimana / agenda in italiano
- Installabile come app (PWA) e consultabile offline

## Tecnologie

| Parte | Tecnologia |
| --- | --- |
| Interfaccia | React + TypeScript, Vite |
| PWA | vite-plugin-pwa (Workbox) |
| Calendario | FullCalendar |
| Parsing | pdfjs-dist, mammoth, tesseract.js, regex |
| Dati e login | Supabase (Postgres, Auth Google, Storage) |
| Hosting | Vercel |

## Avvio in locale

```bash
npm install
cp .env.example .env.local   # inserire le chiavi di Supabase
npm run dev                  # http://localhost:5173
npx vercel dev               # come sopra, ma con le funzioni in api/ (import dal sito)
npm test                     # test del parser
npm run build                # build di produzione in dist/
```

## Struttura

```
src/
  parser/      riconoscimento di date, orari ed eventi (con test)
  extract/     estrazione del testo da PDF, DOCX e immagini (OCR)
  components/  componenti React (caricamento e anteprima)
  lib/         client Supabase
api/
  sito.ts      funzione Vercel che legge elenco e allegati dal sito della scuola
supabase/
  schema.sql   tabelle e regole di sicurezza del database
```

## Scadenze

| Scadenza | Data | Contenuto |
| --- | --- | --- |
| 0 | 17/12/2026 | Analisi dei requisiti, progettazione, repository |
| 1 | 23/12/2026 | Prototipo: caricamento, parsing, calendario |
| 2 | 14/01/2027 | Relazione tecnica e video dimostrativo |
| Finale | 20/01/2027 | Funzionalità complete, test, pubblicazione |

Progetto di TPSIT, classe 5I, a.s. 2026/27.
