const fs = require('fs')
const { Client } = require('pg')

async function main(){
  const migrationsDir = './supabase/migrations'
  if (!process.env.SUPABASE_DB_URL) {
    console.error('Please set SUPABASE_DB_URL (Postgres connection string) to run migrations.')
    process.exit(1)
  }
  const client = new Client({ connectionString: process.env.SUPABASE_DB_URL })
  try {
    // Run all SQL files in migrations dir in sorted order
    const files = fs.readdirSync(migrationsDir).filter(f=>f.endsWith('.sql')).sort()
    await client.connect()
    for (const f of files){
      const sql = fs.readFileSync(`${migrationsDir}/${f}`, 'utf8')
      console.log('Running', f)
      await client.query(sql)
    }
    console.log('All migrations completed successfully.')
    await client.end()
  } catch (err) {
    console.error('Migration failed:', err)
    try { await client.end() } catch(e){}
    process.exit(1)
  }
}

main()
