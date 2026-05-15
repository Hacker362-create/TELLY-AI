import React, { useEffect, useState, useRef } from 'react'
import Header from '../components/Header'
import { useRouter } from 'next/router'
import { supabaseClient } from '../lib/supabase'

const PAGE_SIZE = 10

export default function History(){
  const [scans, setScans] = useState<any[]>([])
  const [loading, setLoading] = useState(false)

  const router = useRouter()
  useEffect(()=>{ loadPage() },[])

  async function loadPage(){
    if (!supabaseClient) return
    setLoading(true)
    try{
      const { data, error } = await supabaseClient.from('scans').select('id, text, result, created_at').eq('deleted', false).order('created_at',{ascending:false}).limit(200)
      if (error) console.warn(error)
      setScans(data || [])
    }finally{setLoading(false)}
  }

  // History simplified: show scanned items, result, and date only.

  return (
    <main className="min-h-screen bg-white text-black">
      <Header />
      <div className="max-w-3xl mx-auto px-6 py-12">
        <h2 className="text-2xl font-bold mb-4">History</h2>
        {!supabaseClient && (
          <div className="p-4 rounded-md border">History requires Supabase. Configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.</div>
        )}

        {supabaseClient && (
          <div>
            {loading && <div>Loading...</div>}
            {!loading && scans.length === 0 && <div className="p-4 rounded-md border">No scans yet.</div>}

            <ul className="mt-4 space-y-3">
              {scans.map((s:any) => (
                <li key={s.id} className="p-3 border rounded-md flex items-center justify-between">
                  <div>
                    <div className="text-sm text-gray-700">{new Date(s.created_at).toLocaleString()}</div>
                    <div className="font-medium">{s.result?.scoreLabel}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={()=>router.push(`/results?text=${encodeURIComponent(String(s.text || ''))}`)} className="px-3 py-1 border rounded-md text-sm">Open</button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </main>
  )
}
