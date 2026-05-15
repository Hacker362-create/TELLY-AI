import type { NextApiRequest, NextApiResponse } from 'next'
import { supabaseServer } from '../../../lib/supabase'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).end()

  if (!supabaseServer) return res.status(403).json({ error: 'Supabase service role not configured' })

  const { id } = req.body || {}
  if (!id) return res.status(400).json({ error: 'Missing id' })

  try {
    const { error } = await supabaseServer.from('scans').update({ deleted: false }).eq('id', id)
    if (error) return res.status(500).json({ error: error.message })
    return res.status(200).json({ ok: true })
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Restore failed' })
  }
}
