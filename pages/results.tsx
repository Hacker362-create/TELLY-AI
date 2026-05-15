import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import axios from 'axios'
import Header from '../components/Header'
import Toast from '../components/Toast'

export default function Results() {
  const router = useRouter()
  const { text } = router.query
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<any>(null)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    if (!text) return
    const t = Array.isArray(text) ? text.join(' ') : String(text)
    scan(t)
  }, [text])

  async function scan(t: string) {
    setLoading(true)
    try {
      const res = await axios.post('/api/scan', { text: t })
      setResult(res.data)
    } catch (err) {
      setResult({ error: 'Scan failed' })
    } finally { setLoading(false) }
  }

  function scorePercent() {
    if (!result) return 0
    return Math.round(result.confidence || result.score || 0)
  }

  return (
    <main className="min-h-screen bg-white text-black">
      <Header />
      <div className="max-w-3xl mx-auto px-6 py-12">
        <div className="mb-6">
          <button onClick={()=>router.push('/')} className="text-sm text-gray-600">&larr; Back</button>
        </div>

        <div className="result-card p-8 rounded-lg shadow-sm">
          {loading && <div className="text-sm text-gray-600">Analyzing…</div>}

          {!loading && result && result.error && (
            <div className="text-red-600">{result.error}</div>
          )}

          {!loading && result && !result.error && (
            <div>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm text-gray-500">Result</div>
                  <h2 className="text-2xl font-bold mt-1">{result.scoreLabel === 'Dangerous' || result.scoreLabel === 'Critical' ? '⚠️ HIGH RISK DETECTED' : '✅ SAFE MESSAGE'}</h2>
                </div>
                <div className="text-right">
                  <div className="text-sm text-gray-500">Risk Score</div>
                  <div className="text-xl font-semibold">{scorePercent()}%</div>
                </div>
              </div>

              <div className="mt-4">
                <div className="risk-bar-bg w-full h-3">
                  <div className="risk-bar-fill" style={{ width: `${scorePercent()}%`, background: result.scoreLabel === 'Safe' ? 'var(--safe)' : 'var(--danger)' }} />
                </div>
              </div>

              <div className="mt-6">
                <h3 className="font-semibold">Why this result?</h3>
                <p className="mt-2 text-gray-700">{result.explanation}</p>
                {result.deterministic?.evidence && (
                  <ul className="mt-3 list-disc list-inside text-gray-700">
                    {result.deterministic.evidence.map((e: string, i: number) => <li key={i}>{e}</li>)}
                  </ul>
                )}
              </div>

              <div className="mt-6 flex gap-3 items-center">
                <button onClick={() => {
                  navigator.clipboard.writeText(String(result.explanation || '')).then(()=>setToast('Explanation copied'))
                }} className="px-4 py-2 border rounded-md">Copy explanation</button>
                <button onClick={() => {
                  navigator.clipboard.writeText(window.location.href).then(()=>setToast('Result link copied'))
                }} className="px-4 py-2 border rounded-md">Copy link</button>
                <button className="px-4 py-2 bg-black text-white rounded-md">Report</button>
                <button className="px-4 py-2 border rounded-md">Learn more</button>
              </div>
            </div>
          )}
        </div>
        <Toast message={toast} onClose={()=>setToast(null)} />
      </div>
    </main>
  )
}
