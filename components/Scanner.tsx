import React, { useState } from 'react'
import axios from 'axios'
import { useSafeMode } from '../context/SafeModeContext'
import { useRouter } from 'next/router'
import Toast from './Toast'

export default function Scanner({ onClose }: { onClose?: () => void }) {
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const [ocrLoading, setOcrLoading] = useState(false)
  const router = useRouter()
  const { safeMode } = useSafeMode()
  const [toast, setToast] = useState<string | null>(null)

  async function handleScan(e?: React.FormEvent, scanText?: string) {
    if (e) e.preventDefault()
    setLoading(true)
    try {
      await axios.post('/api/scan', { text: scanText ?? text })
      const redirectText = scanText ?? text
      if (redirectText) {
        router.push(`/results?text=${encodeURIComponent(redirectText)}`)
        onClose?.()
      }
    } catch (err) {
      console.error(err)
      const serverError = (err as any)?.response?.data?.error || (err as any)?.message
      setToast(String(serverError || 'Scan failed. Try again.'))
    } finally {
      setLoading(false)
    }
  }

  function fileToDataUrl(file: File) {
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result || ''))
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(file)
    })
  }

  async function handleImageFile(file: File | null) {
    if (!file) return
    setOcrLoading(true)
    try {
      const base64 = await fileToDataUrl(file)
      const res = await axios.post('/api/ocr', { image: base64 })
      const extracted = res.data.text || ''
      setText(extracted)
      await handleScan(undefined, extracted)
    } catch (err) {
      console.error(err)
      setToast('OCR failed')
    } finally {
      setOcrLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50">
      <div className="absolute inset-0 bg-black/60" onClick={onClose}></div>
      <div className="relative w-full max-w-2xl mx-4 glass p-6 rounded-2xl">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-semibold">Scan Message</h3>
          <button onClick={onClose} className="text-slate-400">Close</button>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <form onSubmit={handleScan} className="md:col-span-1">
            <textarea value={text} onChange={e=>setText(e.target.value)} placeholder="Paste suspicious message or type it here" className={`${safeMode ? 'h-44 p-6 text-lg' : 'h-36 p-4'} w-full rounded-md bg-black/20 text-slate-100 mb-3`} />
            <div className="flex gap-3">
              <button disabled={loading} type="submit" className={`${safeMode ? 'px-6 py-3 text-lg' : 'px-4 py-2'} bg-electric text-black rounded-md font-semibold`}>Scan</button>
              <button type="button" onClick={()=>{setText('Dear customer, your M-Pesa account has been suspended. Click the link to reactivate and avoid losing funds.')}} className={`${safeMode ? 'px-6 py-3 text-lg' : 'px-4 py-2'} glass rounded-md`}>Use Sample</button>
            </div>
            {loading && <div className="mt-4">Analyzing...</div>}
          </form>

          <Toast message={toast} onClose={()=>setToast(null)} />

          <div className="md:col-span-1">
            <div className="mb-3">
              <label className="block text-sm text-slate-300 mb-2">Upload Screenshot</label>
              <input type="file" accept="image/*" onChange={e=>handleImageFile(e.target.files?.[0] ?? null)} className="w-full text-sm text-slate-200" />
              {ocrLoading && <div className="mt-2 text-sm">Extracting text from image...</div>}
              <div className="mt-4 bg-black/20 p-3 rounded-md text-slate-300 text-sm">Tip: Upload screenshots from WhatsApp, SMS, or payment apps. TELLY will extract text and scan automatically.</div>
            </div>

            <div className="mt-6 glass p-4 rounded-md">
              <h4 className="text-sm text-slate-300 mb-2">Last OCR Result</h4>
              <div className="text-slate-200 text-sm">{text || 'No OCR result yet'}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
