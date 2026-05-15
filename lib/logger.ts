import fs from 'fs'
import path from 'path'

const logDir = path.join(process.cwd(), 'logs')
const logFile = path.join(logDir, 'scan_errors.log')

export async function logScanError(info: { error: any; note?: string; textSnippet?: string }) {
  try {
    if (!fs.existsSync(logDir)) fs.mkdirSync(logDir, { recursive: true })
    const ts = new Date().toISOString()
    const snippet = info.textSnippet ? `${info.textSnippet}` : ''
    const note = info.note ? ` | ${info.note}` : ''
    const err = info.error instanceof Error ? info.error.stack || info.error.message : JSON.stringify(info.error)
    const line = `${ts} ${note} ${snippet} \n${err}\n\n`
    await fs.promises.appendFile(logFile, line)
  } catch (e) {
    // Best-effort logging; avoid crashing the request
    // eslint-disable-next-line no-console
    console.error('Failed to write scan log', e)
  }
}

const logger = { logScanError }

export default logger
