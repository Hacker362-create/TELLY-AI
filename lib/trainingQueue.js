const { spawn } = require('child_process')
const path = require('path')

let pendingTimer = null

function scheduleModelRetrain(delayMs = 5000) {
  if (process.env.SKIP_BACKGROUND_TRAINING === '1') return false
  if (pendingTimer) return true

  pendingTimer = setTimeout(() => {
    pendingTimer = null
    const trainerPath = path.join(process.cwd(), 'scripts', 'train_model.js')
    const child = spawn(process.execPath, [trainerPath], {
      cwd: process.cwd(),
      detached: true,
      stdio: 'ignore',
      env: process.env
    })
    child.unref()
  }, delayMs)

  return true
}

module.exports = {
  scheduleModelRetrain
}

module.exports.default = module.exports