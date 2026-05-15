import React from 'react'
import Link from 'next/link'
import { useSafeMode } from '../context/SafeModeContext'

export default function Header(){
  const { safeMode, toggle } = useSafeMode()
  return (
    <header className="w-full py-4 px-6 flex items-center justify-between glass">
      <div className="flex items-center gap-4">
        <div className="text-xl font-bold neon">TELLY</div>
        <nav className="hidden md:flex gap-4 text-slate-300">
          <Link href="/">Home</Link>
          <Link href="/history">History</Link>
        </nav>
      </div>
      <div className="flex items-center gap-4">
        <label className="flex items-center gap-2 text-slate-300">
          <input type="checkbox" checked={safeMode} onChange={toggle} />
          <span className="text-sm">Safe Mode</span>
        </label>
      </div>
    </header>
  )
}
