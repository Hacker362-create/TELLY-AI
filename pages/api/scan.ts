import type { NextApiRequest, NextApiResponse } from 'next'
import scamModel from '../../lib/scamModel'
import { scheduleModelRetrain } from '../../lib/trainingQueue'

type ScanSource = 'trained-model' | 'openai' | 'heuristic'

type Data = {
  scoreLabel?: string
  confidence?: number
  explanation?: string
  recommendation?: string
  error?: string
  source?: string
}

function analyzeLocally(text: string) {
  const normalized = text.toLowerCase()
  const signals: string[] = []
  let risk = 0

  const addSignal = (points: number, label: string) => {
    risk += points
    signals.push(label)
  }

  if (/(urgent|immediately|act now|today only|final notice|last chance|suspended|blocked|verify now)/i.test(text)) {
    addSignal(18, 'urgent language')
  }
  if (/(click|tap|open|login|sign in|verify|confirm|reactivate|reset password|update account)/i.test(text) && /(link|url|website|portal|account)/i.test(text)) {
    addSignal(22, 'action link or account request')
  }
  if (/(otp|one-time code|verification code|pin|password|passcode)/i.test(text)) {
    addSignal(28, 'requests for secret codes')
  }
  if (/(bank|mpesa|paybill|cash app|paypal|card|credit card|account number|wallet|payment|transfer|refund|invoice)/i.test(text)) {
    addSignal(14, 'money or payment context')
  }
  if (/(gift|prize|winner|lottery|reward|cashback|free|claim|congratulations)/i.test(text)) {
    addSignal(14, 'too-good-to-be-true wording')
  }
  if (/(password|username|credentials|identity|id number|ssn|national id)/i.test(text)) {
    addSignal(18, 'sensitive credential request')
  }
  if (/(government|support|helpdesk|admin|official|delivery|courier|service desk)/i.test(text) && /(verify|click|confirm|update|pay|share)/i.test(text)) {
    addSignal(10, 'possible impersonation')
  }
  if (/https?:\/\//i.test(text) || /www\./i.test(text) || /bit\.ly|tinyurl|t\.co|goo\.gl|rb\.gy|lnkd\.in/i.test(text)) {
    addSignal(16, 'link present')
  }
  if (/\b[0-9]{6,}\b/.test(text)) {
    addSignal(6, 'long numeric identifier')
  }
  if (/[@]/.test(text) && /(gmail|outlook|yahoo|hotmail|icloud|proton)/i.test(text)) {
    addSignal(4, 'email contact')
  }

  if (normalized.trim().length === 0) {
    return {
      scoreLabel: 'Safe',
      confidence: 95,
      explanation: 'No message text was provided for analysis.',
      recommendation: 'Paste the message or upload a screenshot to scan it.'
    }
  }

  const scoreLabel = risk >= 55 ? 'Critical' : risk >= 38 ? 'Dangerous' : risk >= 18 ? 'Suspicious' : 'Safe'
  const confidence = Math.max(52, Math.min(98, 55 + risk))

  let explanation: string
  let recommendation: string

  if (scoreLabel === 'Critical') {
    explanation = signals.length
      ? `High-risk scam indicators were detected: ${signals.slice(0, 3).join(', ')}.`
      : 'The message shows multiple high-risk scam patterns.'
    recommendation = 'Do not click links, share codes, or send money. Verify the request through the official channel.'
  } else if (scoreLabel === 'Dangerous') {
    explanation = signals.length
      ? `Several strong scam signals were detected: ${signals.slice(0, 3).join(', ')}.`
      : 'The message contains multiple suspicious patterns.'
    recommendation = 'Treat this as unsafe until you confirm the sender independently.'
  } else if (scoreLabel === 'Suspicious') {
    explanation = signals.length
      ? `Some warning signs were detected: ${signals.slice(0, 3).join(', ')}.`
      : 'The message has a few traits that are common in scam attempts.'
    recommendation = 'Verify the sender and avoid sharing personal or financial details.'
  } else {
    explanation = 'No strong scam indicators were detected in the text provided.'
    recommendation = 'Still confirm unexpected requests through the official app or website before acting.'
  }

  return { scoreLabel, confidence, explanation, recommendation }
}

async function persistScan(text: string, result: Record<string, unknown>) {
  try {
    const { supabaseServer } = await import('../../lib/supabase')
    if (!supabaseServer) return
    await supabaseServer.from('scans').insert([{ text, result, created_at: new Date().toISOString() }])
  } catch (err) {
    console.warn('Supabase save failed', err)
  }
}

export default async function handler(req: NextApiRequest, res: NextApiResponse<Data>) {
  if (req.method !== 'POST') return res.status(405).end()

  const { text } = req.body || {}
  if (!text) return res.status(400).json({ error: 'No text provided' })

  const messageText = String(text)
  // Run deterministic rule-based scoring first (must enforce minimum risk)
  const deterministic = scamModel.deterministicScore
    ? scamModel.deterministicScore(messageText)
    : null

  const trainedPrediction = scamModel.predict(messageText)
  if (trainedPrediction) {
    const final = { ...trainedPrediction }
    if (deterministic && deterministic.category !== 'Safe') {
      final.confidence = Math.max(final.confidence || 0, deterministic.score)
      // If deterministic category is more severe, enforce it
      const severity = (label: string) => {
        if (label === 'Safe') return 15
        if (label === 'Suspicious') return 45
        if (label === 'Dangerous') return 75
        if (label === 'Critical') return 90
        return Number(final.confidence) || 50
      }
      try {
        // @ts-ignore
        const finalSeverity = severity(final.scoreLabel)
        if (deterministic.score > finalSeverity) final.scoreLabel = deterministic.category
      } catch (e) {}
      // attach deterministic signals for transparency
      // @ts-ignore
      final.deterministic = deterministic
    }
    await persistScan(messageText, final)
    scheduleModelRetrain()
    return res.status(200).json(final)
  }

  const OPENAI_API_KEY = process.env.OPENAI_API_KEY
  if (!OPENAI_API_KEY) {
    const fallback = deterministic && deterministic.category !== undefined
      ? {
          scoreLabel: deterministic.category,
          confidence: deterministic.score,
          explanation: deterministic.explanation,
          recommendation: ((scamModel.RECOMMENDATIONS as any)[deterministic.category]) || 'Verify the sender before acting.',
          evidence: deterministic.evidence,
          source: 'heuristic' as const,
        }
      : { ...analyzeLocally(messageText), source: 'heuristic' as const }
    await persistScan(messageText, fallback)
    return res.status(200).json(fallback)
  }

  // Build a controlled prompt asking the model to return strict JSON.
  const systemPrompt = `You are an assistant that analyzes a short message for fraud, phishing, impersonation, urgency manipulation, and financial scams. Respond ONLY with a JSON object with these keys: scoreLabel (Safe|Suspicious|Dangerous|Critical), confidence (number 0-100), explanation (short human-friendly explanation, 1-3 sentences), recommendation (one clear action). Do not include any extra text.`

  const userPrompt = `Analyze the following message and return the JSON described above.\n\nMessage:\n"""${messageText}"""`

  try {
    const resp = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.0,
        max_tokens: 400,
      })
    })

    const data = await resp.json()
    const content = data?.choices?.[0]?.message?.content ?? ''

    try {
      // Some models may return code fences; extract first JSON substring
      const jsonStart = content.indexOf('{')
      const jsonEnd = content.lastIndexOf('}')
      const jsonText = jsonStart !== -1 && jsonEnd !== -1 ? content.slice(jsonStart, jsonEnd + 1) : content
      let parsed = { ...JSON.parse(jsonText), source: 'openai' as const }
      // Enforce deterministic minimum-risk rules
      if (deterministic && deterministic.category !== 'Safe') {
        parsed.confidence = Math.max(parsed.confidence || 0, deterministic.score)
        // map parsed.scoreLabel to severity and override if deterministic is higher
        const severityMap = (label: string) => {
          if (!label) return 50
          if (label === 'Safe') return 15
          if (label === 'Suspicious') return 45
          if (label === 'Dangerous') return 75
          if (label === 'Critical') return 90
          return 50
        }
        try {
          const parsedSeverity = severityMap(parsed.scoreLabel)
          if (deterministic.score > parsedSeverity) parsed.scoreLabel = deterministic.category
        } catch (e) {}
        // attach deterministic signals
        parsed.deterministic = deterministic
      }
      await persistScan(messageText, parsed)
      scheduleModelRetrain()
      return res.status(200).json(parsed)
    } catch (err) {
      // Fallback: use deterministic local analysis if the model response is malformed.
      const fallback = { ...analyzeLocally(messageText), source: 'heuristic' as const }
      await persistScan(messageText, fallback)
      return res.status(200).json(fallback)
    }
  } catch (err) {
    // Log the error for debugging/telemetry
    try {
      const { logScanError } = await import('../../lib/logger')
      const snippet = typeof text === 'string' ? text.slice(0, 200) : ''
      logScanError({ error: err, note: 'OpenAI request failed', textSnippet: snippet })
    } catch (e) {
      console.error('Logger failed', e)
    }
    console.error(err)
    const fallback = { ...analyzeLocally(messageText), source: 'heuristic' as const }
    await persistScan(messageText, fallback)
    return res.status(200).json(fallback)
  }
}
