const { Client } = require('pg')
const scamModel = require('../lib/scamModel')

function parseResult(result) {
  if (!result) return null
  if (typeof result === 'string') {
    try {
      return JSON.parse(result)
    } catch (err) {
      return null
    }
  }
  return result
}

function extractLabel(result) {
  if (!result) return null
  return scamModel.normalizeLabel(result.reviewLabel || result.humanLabel || result.scoreLabel)
}

function shouldUseForTraining(result) {
  if (!result) return false
  if (result.reviewLabel || result.humanLabel) return true
  return Boolean(result.scoreLabel)
}

async function loadDbSamples() {
  if (!process.env.SUPABASE_DB_URL) return []

  const client = new Client({ connectionString: process.env.SUPABASE_DB_URL })
  await client.connect()
  try {
    const { rows } = await client.query('SELECT text, result FROM public.scans WHERE COALESCE(deleted, false) = false AND text IS NOT NULL AND text <> $1', [''])
    return rows
      .map(row => {
        const parsed = parseResult(row.result)
        if (!shouldUseForTraining(parsed)) return null
        const label = extractLabel(parsed)
        if (!label) return null
        return { text: row.text, label }
      })
      .filter(Boolean)
  } finally {
    await client.end()
  }
}

async function main() {
  const dbSamples = await loadDbSamples().catch(err => {
    console.warn('Could not load DB samples, using bootstrap data only:', err.message || err)
    return []
  })

  const samples = [...scamModel.bootstrapSamples(), ...dbSamples]
  const model = scamModel.trainModel(samples)

  if (!model) {
    console.error('No labeled data available to train the model.')
    process.exit(1)
  }

  scamModel.saveModel(model)
  console.log(`Trained scam model on ${model.totalSamples} samples and saved ${scamModel.MODEL_PATH}`)
}

main().catch(err => {
  console.error('Training failed:', err)
  process.exit(1)
})