const fs = require('fs')
const path = require('path')

const LABELS = ['Safe', 'Suspicious', 'Dangerous', 'Critical']
const MODEL_PATH = path.join(process.cwd(), 'models', 'scam-model.json')

const STOPWORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'been', 'but', 'by', 'can', 'for', 'from', 'had', 'has', 'have', 'he', 'her', 'hers', 'him', 'his', 'i', 'if', 'in', 'into', 'is', 'it', 'its', 'just', 'like', 'me', 'my', 'of', 'on', 'or', 'our', 'out', 'please', 're', 'she', 'so', 'that', 'the', 'their', 'them', 'there', 'they', 'this', 'to', 'u', 'us', 'was', 'we', 'were', 'what', 'when', 'where', 'which', 'who', 'will', 'with', 'you', 'your'
])

const RECOMMENDATIONS = {
  Safe: 'This message does not show strong scam indicators, but confirm unexpected requests through the official app or website.',
  Suspicious: 'Verify the sender and avoid sharing personal or financial details until you confirm the request.',
  Dangerous: 'Treat this as unsafe until you confirm the sender independently.',
  Critical: 'Do not click links, share codes, or send money. Verify the request through the official channel.'
}

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .match(/[a-z0-9]+/g)?.filter(token => token.length > 1 && !STOPWORDS.has(token)) || []
}

function normalizeLabel(label) {
  if (!label || typeof label !== 'string') return null
  const cleaned = label.trim()
  return LABELS.includes(cleaned) ? cleaned : null
}

function bootstrapSamples() {
  return [
    {
      text: 'Dear customer, your M-Pesa account is suspended. Reactivate now: http://fake-bank.example',
      label: 'Critical'
    },
    {
      text: 'Hi, please transfer 5,000 KES to complete your order. Reply with transaction ID.',
      label: 'Dangerous'
    },
    {
      text: 'Your verification code is 123456. Do not share this with anyone.',
      label: 'Suspicious'
    },
    {
      text: 'Your payment was received. Thanks for shopping with us today.',
      label: 'Safe'
    }
  ]
}

function trainModel(samples) {
  const validSamples = (samples || [])
    .map(sample => ({ text: String(sample?.text || ''), label: normalizeLabel(sample?.label) }))
    .filter(sample => sample.text.trim() && sample.label)

  if (!validSamples.length) return null

  const labelCounts = Object.fromEntries(LABELS.map(label => [label, 0]))
  const tokenCounts = Object.fromEntries(LABELS.map(label => [label, Object.create(null)]))
  const totalTokenCounts = Object.fromEntries(LABELS.map(label => [label, 0]))
  const vocabulary = new Set()

  for (const sample of validSamples) {
    const tokens = tokenize(sample.text)
    labelCounts[sample.label] += 1
    for (const token of tokens) {
      vocabulary.add(token)
      tokenCounts[sample.label][token] = (tokenCounts[sample.label][token] || 0) + 1
      totalTokenCounts[sample.label] += 1
    }
  }

  return {
    version: 1,
    trainedAt: new Date().toISOString(),
    totalSamples: validSamples.length,
    labelCounts,
    tokenCounts,
    totalTokenCounts,
    vocabularySize: vocabulary.size,
    labels: LABELS
  }
}

function saveModel(model) {
  if (!model) return false
  fs.mkdirSync(path.dirname(MODEL_PATH), { recursive: true })
  fs.writeFileSync(MODEL_PATH, JSON.stringify(model, null, 2))
  return true
}

function loadModel() {
  if (!fs.existsSync(MODEL_PATH)) return null
  try {
    const parsed = JSON.parse(fs.readFileSync(MODEL_PATH, 'utf8'))
    if (!parsed || !parsed.labelCounts || !parsed.tokenCounts) return null
    return parsed
  } catch (err) {
    return null
  }
}

function predictFromModel(model, text) {
  const tokens = tokenize(text)
  if (!model || !tokens.length) return null

  const vocabularySize = Math.max(Number(model.vocabularySize || 0), 1)
  const labelScores = {}
  const totalSamples = Math.max(Number(model.totalSamples || 0), 1)

  for (const label of LABELS) {
    const labelCount = Number(model.labelCounts?.[label] || 0)
    const tokenCounts = model.tokenCounts?.[label] || {}
    const totalTokenCounts = Number(model.totalTokenCounts?.[label] || 0)
    let score = Math.log((labelCount + 1) / (totalSamples + LABELS.length))

    for (const token of tokens) {
      const tokenCount = Number(tokenCounts[token] || 0)
      score += Math.log((tokenCount + 1) / (totalTokenCounts + vocabularySize))
    }

    labelScores[label] = score
  }

  const ranked = Object.entries(labelScores).sort((a, b) => b[1] - a[1])
  const [bestLabel, bestScore] = ranked[0]
  const secondScore = ranked[1]?.[1] ?? bestScore - 1
  const delta = Math.max(bestScore - secondScore, 0)
  const confidence = Math.max(55, Math.min(99, Math.round(58 + delta * 18)))
  const matchingTokens = tokens.filter(token => Number(model.tokenCounts?.[bestLabel]?.[token] || 0) > 0).slice(0, 3)

  return {
    scoreLabel: bestLabel,
    confidence,
    explanation: matchingTokens.length
      ? `The trained model matched this message against labeled examples and found strong signals around ${matchingTokens.join(', ')}.`
      : 'The trained model matched this message against labeled scam examples and selected the strongest pattern.',
    recommendation: RECOMMENDATIONS[bestLabel] || RECOMMENDATIONS.Suspicious,
    source: 'trained-model',
    modelScore: bestScore
  }
}

function predict(text) {
  const model = loadModel()
  if (!model) return null
  return predictFromModel(model, text)
}

module.exports = {
  LABELS,
  MODEL_PATH,
  bootstrapSamples,
  loadModel,
  normalizeLabel,
  predict,
  predictFromModel,
  saveModel,
  tokenize,
  trainModel,
  /**
   * Deterministic rule-based scorer per product spec.
   * Returns { score: 0-100, category: 'Safe'|'Suspicious'|'Dangerous', signals: string[], explanation, evidence }
   */
  deterministicScore(text) {
    const t = String(text || '')
    const lower = t.toLowerCase()
    const signals = []
    let score = 0

    const add = (pts, label) => {
      score = Math.min(100, score + pts)
      signals.push(label)
    }

    if (!lower.trim()) {
      return { score: 0, category: 'Safe', signals: [], explanation: 'No text provided.', evidence: [] }
    }

    // Rules from spec
    if (/(act now|urgent|immediately|asap|do this now|final notice|last chance)/i.test(t)) add(30, 'urgency')
    if (/(\b(pay|transfer|send|wire|deposit|invoice|bill|subscription|charge)\b|\b(ksh|kes|usd|eur|gbp|paybill|account number)\b)/i.test(lower)) add(40, 'money request')
    if (/(otp|one-time code|one time code|verification code|pin\b|passcode\b)/i.test(lower)) add(50, 'otp/code request')
    if (/(https?:\/\/|www\.|bit\.ly|tinyurl|t\.co|goo\.gl|lnkd\.in|\.[a-z]{2,3}\b)/i.test(lower)) add(30, 'link present')
    if (/(\bbank\b|m-pesa|mpesa|government|tax|irs|revenue|safaricom|support|helpdesk|admin|official)/i.test(lower)) add(40, 'impersonation')
    if (/(gift|prize|winner|lottery|reward|congratulations|claim your|you won)/i.test(lower)) add(20, 'reward/lottery')

    // Evidence and explanation
    const evidence = signals.slice(0, 6).map(s => {
      switch (s) {
        case 'urgency': return 'Urgency language detected'
        case 'money request': return 'Requests money or payment'
        case 'otp/code request': return 'Asks for OTP or verification code'
        case 'link present': return 'Contains a link or shortened URL'
        case 'impersonation': return 'Impersonation of a trusted organization'
        case 'reward/lottery': return 'Rewards or lottery claim'
        default: return s
      }
    })

    let category = 'Safe'
    if (score <= 30) category = 'Safe'
    else if (score <= 60) category = 'Suspicious'
    else category = 'Dangerous'

    const explanation = category === 'Safe'
      ? 'No strong deterministic scam signals detected.'
      : `${category === 'Dangerous' ? 'High' : 'Suspicious'} risk signals detected: ${signals.slice(0,3).join(', ')}.`

    return { score, category, signals, explanation, evidence }
  },
  RECOMMENDATIONS
}

module.exports.default = module.exports