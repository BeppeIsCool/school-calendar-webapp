// Estrazione del testo da PDF, DOCX e immagini. Tutto gira nel browser, senza AI.
import * as pdfjs from 'pdfjs-dist'
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

pdfjs.GlobalWorkerOptions.workerSrc = pdfWorker

export type Progress = (fase: string, percentuale?: number) => void

/** Sotto questa soglia di caratteri una pagina PDF è considerata una scansione e va in OCR. */
const MIN_CHARS_PER_PAGE = 20

export async function ocrImage(image: Blob | HTMLCanvasElement, onProgress?: Progress): Promise<string> {
  const { createWorker } = await import('tesseract.js')
  const worker = await createWorker('ita', 1, {
    logger: m => m.status === 'recognizing text' && onProgress?.('OCR', Math.round(m.progress * 100)),
  })
  try {
    const { data } = await worker.recognize(image)
    return data.text
  } finally {
    await worker.terminate()
  }
}

async function extractPdf(file: File, onProgress?: Progress): Promise<string> {
  const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise
  const pages: string[] = []
  for (let i = 1; i <= doc.numPages; i++) {
    onProgress?.(`Lettura pagina ${i}/${doc.numPages}`)
    const page = await doc.getPage(i)
    const content = await page.getTextContent()
    // Ricostruisce le righe usando hasEOL di pdf.js
    let text = ''
    for (const item of content.items) {
      if ('str' in item) text += item.str + (item.hasEOL ? '\n' : '')
    }
    if (text.replace(/\s/g, '').length < MIN_CHARS_PER_PAGE) {
      // Pagina scansionata: la disegno su canvas e faccio OCR
      const viewport = page.getViewport({ scale: 2 })
      const canvas = document.createElement('canvas')
      canvas.width = viewport.width
      canvas.height = viewport.height
      await page.render({ canvas, viewport }).promise
      text = await ocrImage(canvas, onProgress)
    }
    pages.push(text)
  }
  return pages.join('\n\n')
}

async function extractDocx(file: File): Promise<string> {
  const mammoth = await import('mammoth')
  const { value } = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() })
  return value
}

export async function extractText(file: File, onProgress?: Progress): Promise<string> {
  const name = file.name.toLowerCase()
  if (file.type === 'application/pdf' || name.endsWith('.pdf')) return extractPdf(file, onProgress)
  if (name.endsWith('.docx')) {
    onProgress?.('Lettura documento Word')
    return extractDocx(file)
  }
  if (file.type.startsWith('image/')) return ocrImage(file, onProgress)
  throw new Error('Formato non supportato: usa PDF, DOCX, PNG o JPG')
}
