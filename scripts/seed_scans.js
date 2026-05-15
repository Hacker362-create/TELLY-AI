const fs = require('fs')
const { Client } = require('pg')

async function main(){
  if (!process.env.SUPABASE_DB_URL) {
    console.error('Please set SUPABASE_DB_URL to your Postgres connection string.')
    process.exit(1)
  }

  const client = new Client({ connectionString: process.env.SUPABASE_DB_URL })
  const samples = [
    {
      text: 'Dear customer, your M-Pesa account is suspended. Reactivate now: http://fake-bank.example',
      result: JSON.stringify({ scoreLabel: 'Critical', confidence: 92, explanation: 'Impersonation and urgent link.', recommendation: 'Do not click links.' })
    },
    {
      text: 'Hi, please transfer 5,000 KES to complete your order. Reply with transaction ID.',
      result: JSON.stringify({ scoreLabel: 'Dangerous', confidence: 78, explanation: 'Unsolicited payment request.', recommendation: 'Verify before sending money.' })
    }
  ]

  try{
    await client.connect()
    for (const s of samples){
      await client.query('INSERT INTO public.scans(text, result) VALUES($1, $2)', [s.text, s.result])
    }
    console.log('Seeded sample scans.')
    await client.end()
  }catch(err){
    console.error('Seeding failed', err)
    try{ await client.end() }catch(e){}
    process.exit(1)
  }
}

main()
