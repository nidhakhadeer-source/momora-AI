const fs = require('fs')
const path = require('path')
const { execFileSync } = require('child_process')
const axios = require('axios')
const mysql = require('mysql2/promise')
const { config, assertIsolatedTestEnvironment } = require('../config/env')

async function runPreflight() {
  const checks = []
  const record = (name, ok, detail) => {
    checks.push({ name, ok, detail })
    console.log(`[preflight] ${ok ? 'PASS' : 'WARN'} - ${name}: ${detail}`)
  }

  assertIsolatedTestEnvironment()
  record('Safety Guard (Non-Prod DB)', true, `Target DB = ${config.db.database}`)

  record('Node.js Version', true, process.version)

  try {
    const phpOut = execFileSync(config.phpBin, ['-v'], { encoding: 'utf8' }).split('\n')[0].trim()
    record('PHP Runtime', true, phpOut)
  } catch (e) {
    record('PHP Runtime', false, e.message)
  }

  try {
    const conn = await mysql.createConnection({
      host: config.db.host,
      port: config.db.port,
      user: config.db.user,
      password: config.db.password,
      database: config.db.database,
    })
    const [rows] = await conn.query('SHOW TABLES')
    await conn.end()
    record('Isolated MySQL DB', rows.length > 0, `${rows.length} tables in ${config.db.database}`)
  } catch (e) {
    record('Isolated MySQL DB', false, e.message)
  }

  try {
    const adbPath = path.join(process.env.LOCALAPPDATA || '', 'Android', 'Sdk', 'platform-tools', 'adb.exe')
    const adbExe = fs.existsSync(adbPath) ? adbPath : 'adb'
    const out = execFileSync(adbExe, ['devices'], { encoding: 'utf8' })
    const connected = out.split(/\r?\n/).filter((l) => /\tdevice$/.test(l.trim()))
    record('Android ADB Device', connected.length > 0, connected.length > 0 ? connected.join('; ') : 'No ADB device attached')
  } catch (e) {
    record('Android ADB Device', false, e.message)
  }

  const apkExists = fs.existsSync(config.androidAppPath)
  record('Android Debug APK', apkExists, apkExists ? config.androidAppPath : `Missing: ${config.androidAppPath}`)

  const uia2Dir = path.join(config.testingRoot, '.appium', 'node_modules', 'appium-uiautomator2-driver')
  record('Appium + UiAutomator2', fs.existsSync(uia2Dir), fs.existsSync(uia2Dir) ? 'Installed in testing/.appium' : 'Not installed')

  try {
    const mlRes = await axios.get(config.mlHealthUrl, { timeout: 3000 })
    record('Python ML Service (8001)', mlRes.status === 200, JSON.stringify(mlRes.data))
  } catch (e) {
    record('Python ML Service (8001)', false, `Unavailable (${e.message})`)
  }

  try {
    const aiRes = await axios.get(`${config.aiServiceUrl}/health`, { timeout: 2500 })
    record('Python AI Service (8000)', aiRes.status === 200, JSON.stringify(aiRes.data))
  } catch (e) {
    record('Python AI Service (8000)', false, `Unavailable (${e.message})`)
  }

  const criticalFailed = checks.filter((c) => ['Safety Guard (Non-Prod DB)', 'PHP Runtime', 'Isolated MySQL DB'].includes(c.name) && !c.ok)
  if (criticalFailed.length > 0) {
    process.exitCode = 1
  }
  return checks
}

if (require.main === module) {
  runPreflight().catch((err) => {
    console.error('[preflight] Fatal:', err.message)
    process.exit(1)
  })
}

module.exports = { runPreflight }
