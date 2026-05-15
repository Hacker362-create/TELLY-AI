import type { NextApiRequest, NextApiResponse } from 'next'
import { supabaseServer } from '../../../lib/supabase'

function escapeCsv(value:any){
  if (value === null || value === undefined) return ''
  const s = String(value).replace(/"/g,'""')
  if (s.includes(',') || s.includes('"') || s.includes('\n')) return `"${s}"`
  return s
}

export default async function handler(req: NextApiRequest, res: NextApiResponse){
  if (req.method !== 'GET') return res.status(405).end()
  if (!supabaseServer) return res.status(403).json({ error: 'Supabase service role not configured' })

  try{
    const { data, error } = await supabaseServer.from('scans').select('*').order('created_at',{ ascending: false })
    if (error) return res.status(500).json({ error: error.message })

    const headers = ['id','created_at','scoreLabel','confidence','explanation','recommendation','text']
    const rows = data.map((r:any)=>{
      const scoreLabel = r.result?.scoreLabel ?? ''
      const confidence = r.result?.confidence ?? ''
      const explanation = r.result?.explanation ?? ''
      const recommendation = r.result?.recommendation ?? ''
      return [r.id, r.created_at, scoreLabel, confidence, explanation, recommendation, r.text]
    })

    let csv = headers.join(',') + '\n'
    for (const row of rows) csv += row.map(escapeCsv).join(',') + '\n'

    res.setHeader('Content-Type','text/csv')
    res.setHeader('Content-Disposition','attachment; filename="scans_export.csv"')
    res.status(200).send(csv)
  }catch(err:any){
    res.status(500).json({ error: err.message || 'Export failed' })
  }
}
