import type { NextApiRequest, NextApiResponse } from 'next'
import { scheduleModelRetrain } from '../../../lib/trainingQueue'

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') return res.status(405).end()

  scheduleModelRetrain(0)
  return res.status(202).json({ ok: true, queued: true })
}