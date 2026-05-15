import type { NextApiRequest, NextApiResponse } from 'next'
import { supabaseServer } from '../../../lib/supabase'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).end()

  if (!supabaseServer) return res.status(403).json({ error: 'Supabase service role not configured' })

  const samples = [
    {
      text: 'Dear customer, your M-Pesa account is suspended. Reactivate now: http://fake-bank.example',
      result: {
        scoreLabel: 'Critical',
        confidence: 92,
        explanation: 'Impersonation of M-Pesa and urgent reactivation link — classic phishing to steal credentials.',
        recommendation: 'Do not click links. Verify in the official app and report the sender.'
      }
    },
    {
      text: 'Hi, please transfer 5,000 KES to complete your order. Reply with transaction ID.',
      result: {
        scoreLabel: 'Dangerous',
        confidence: 78,
        explanation: 'Unsolicited payment request with pressure to transfer funds immediately.',
        recommendation: 'Confirm order details through official channels before sending money.'
      }
    },
    {
      text: 'Your verification code is 123456. Do not share this with anyone.',
      result: {
        scoreLabel: 'Safe',
        confidence: 40,
        explanation: 'This looks like a legitimate verification code message but treat codes as sensitive.',
        recommendation: 'Do not share verification codes with anyone.'
      }
    }
  ]

  try {
    const { error } = await supabaseServer.from('scans').insert(samples.map(s=>({ text: s.text, result: s.result })))
    if (error) return res.status(500).json({ error: error.message })
    return res.status(200).json({ ok: true })
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Insert failed' })
  }
}
