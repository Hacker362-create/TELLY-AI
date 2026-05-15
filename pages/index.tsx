import React, { useState } from 'react'
import Hero from '../components/Hero'
import Scanner from '../components/Scanner'
import Header from '../components/Header'

export default function Home() {
  const [open, setOpen] = useState(false)

  return (
    <main className="min-h-screen bg-white text-black">
      <Header />
      <div className="min-h-[70vh] flex items-center justify-center px-6">
        <div className="w-full max-w-2xl text-center">
          <div className="text-sm font-semibold mb-4">TELLY</div>
          <h1 className="text-3xl font-bold mb-6">Paste message, screenshot text, or link…</h1>

          <div className="mb-4">
            <input placeholder="Paste message, screenshot text, or link…" className="w-full border rounded-lg p-4 text-lg" />
          </div>

          <div className="flex gap-3 justify-center">
            <button onClick={()=>setOpen(true)} className="px-6 py-3 bg-black text-white rounded-lg font-semibold">Scan Text</button>
            <button onClick={()=>setOpen(true)} className="px-6 py-3 border rounded-lg">Upload Screenshot</button>
            <button onClick={()=>setOpen(true)} className="px-6 py-3 border rounded-lg">Check Link</button>
          </div>

          <div className="mt-8 text-sm text-gray-600">Only one primary action per screen — SCAN</div>
        </div>
      </div>

      {open && <Scanner onClose={()=>setOpen(false)} />}
    </main>
  )
}
