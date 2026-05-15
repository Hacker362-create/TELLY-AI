import React from 'react'
import { useSafeMode } from '../context/SafeModeContext'
import { motion } from 'framer-motion'

export default function Hero({ onScan }: { onScan: () => void }) {
  const { safeMode } = useSafeMode()
  return (
    <section className="min-h-[60vh] flex items-center">
      <div className="w-full max-w-5xl mx-auto px-6">
        <div className="grid md:grid-cols-2 gap-8 items-center">
          <div>
            <h1 className="text-5xl font-extrabold mb-4 neon">Trust Every Connection.</h1>
            <p className="text-lg text-slate-300 mb-6">
              TELLY uses AI to protect users from scams, phishing, impersonation, and digital fraud in real time.
            </p>
            <div className="flex gap-4">
              <button onClick={onScan} className={`${safeMode ? 'px-8 py-4 text-lg' : 'px-6 py-3'} rounded-lg bg-gradient-to-r from-electric to-neon text-black font-semibold shadow-lg`}>
                Scan Message
              </button>
              <button className={`${safeMode ? 'px-8 py-4 text-lg' : 'px-6 py-3'} rounded-lg glass border border-slate-700 text-slate-200`}>Watch Demo</button>
            </div>
          </div>
          <div>
            <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.6 }} className="glass p-6 rounded-2xl shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <div className="text-slate-400 text-sm">Live Scan</div>
                  <div className="text-white font-medium">Incoming WhatsApp Message</div>
                </div>
                <div className="text-sm text-slate-400">Confidence • 87%</div>
              </div>
              <div className="bg-black/30 p-4 rounded-md">
                <p className="text-slate-200">&ldquo;Dear customer, your M-Pesa account has been suspended. Click the link to reactivate and avoid losing funds.&rdquo;</p>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  )
}
