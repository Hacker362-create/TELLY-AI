import type { NextApiRequest, NextApiResponse } from 'next'
import { createWorker } from 'tesseract.js'

type Data = {
  text?: string
  error?: string
}

export default async function handler(req: NextApiRequest, res: NextApiResponse<Data>) {
  if (req.method !== 'POST') return res.status(405).end()

  const { image } = req.body || {}
  if (!image) return res.status(400).json({ error: 'No image provided' })

  // image should be a data URL (base64). Pass directly to tesseract worker.
  const worker = await createWorker({ logger: () => {} })
  try {
    await worker.load()
    await worker.loadLanguage('eng')
    await worker.initialize('eng')
    const { data } = await worker.recognize(image)
    const text = data?.text || ''
    await worker.terminate()
    return res.status(200).json({ text })
  } catch (err) {
    try { await worker.terminate() } catch (e) {}
    return res.status(500).json({ error: 'OCR failed' })
  }
}
