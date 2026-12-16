const { execSync } = require('child_process')
const fs = require('fs')
const path = require('path')
const { config } = require('../config/env')
const {
  writeMasterConsolidatedJson,
  SUITE_RUNS_DIR,
  ensureReportDirs,
} = require('../utilities/result-collector')
const {
  startIsolatedPhpServer,
  startIsolatedWebServer,
  startAppiumServer,
} = require('./service-manager')
const { SUITE_MAP, expandGlobs, runMochaProcess } = require('./run-suite')
const { scanInventory } = require('./verify-inventory')

const ALL_SUITES = [
  'database',
  'api',
  'authentication',
  'validation',
  'integration',
  'security',
  'ai',
  'performance',
  'reliability',
  'accessibility',
  'web',
  'android',
]

function normalizeSuiteKey(k) {
  return k === 'authentication' ? 'auth' : k
}

async function main() {
  ensureReportDirs()
  if (fs.existsSync(SUITE_RUNS_DIR)) {
    for (const f of fs.readdirSync(SUITE_RUNS_DIR)) {
      if (f.endsWith('.json')) fs.unlinkSync(path.join(SUITE_RUNS_DIR, f))
    }
  }

  console.log('\n[1/5] Preparing isolated database and seed data...')
  execSync('node scripts/setup.js', { cwd: config.testingRoot, stdio: 'inherit' })
  execSync('node scripts/preflight.js', { cwd: config.testingRoot, stdio: 'inherit' })

  const inv = scanInventory()
  console.log(`[2/5] Inventory ready: ${inv.totalUnique} unique test cases across ${inv.filesCount} files.`)

  const handles = []
  let hasFailures = false

  try {
    console.log('[3/5] Starting isolated PHP, Vite Web, and Appium services...')
    handles.push(await startIsolatedPhpServer())
    handles.push(await startIsolatedWebServer())
    try {
      handles.push(await startAppiumServer())
    } catch (err) {
      console.warn(`[WARN] Appium could not be pre-started: ${err.message}`)
    }

    for (const rawKey of ALL_SUITES) {
      const suiteKey = normalizeSuiteKey(rawKey)
      const def = SUITE_MAP[suiteKey]
      if (!def) continue
      console.log(`\n>>> Executing suite: ${suiteKey.toUpperCase()} <<<`)
      const files = expandGlobs(def.files)
      const res = await runMochaProcess(suiteKey, files)
      if (res.code !== 0) {
        hasFailures = true
      }
    }
  } finally {
    console.log('\n[4/5] Shutting down test service processes...')
    for (const h of handles.reverse()) {
      await h.stop().catch(() => {})
    }
  }

  console.log('[5/5] Consolidating results and generating Excel/HTML/Defect reports...')
  const master = writeMasterConsolidatedJson()

  const genScript = path.join(config.testingRoot, 'scripts', 'generate-reports.js')
  if (fs.existsSync(genScript)) {
    execSync('node scripts/generate-reports.js', { cwd: config.testingRoot, stdio: 'inherit' })
  }

  execSync('node scripts/cleanup.js', { cwd: config.testingRoot, stdio: 'inherit' })

  console.log('\n================ EXECUTION SUMMARY ================')
  console.log(`Total       : ${master.totals.total}`)
  console.log(`Passed      : ${master.totals.passed}`)
  console.log(`Failed      : ${master.totals.failed}`)
  console.log(`Blocked     : ${master.totals.blocked}`)
  console.log(`Skipped     : ${master.totals.skipped}`)
  console.log(`Pass Rate   : ${master.totals.passPercentage}%`)
  console.log('===================================================\n')

  process.exit(hasFailures || master.totals.failed > 0 ? 1 : 0)
}

main().catch((err) => {
  console.error('run-all failed:', err)
  process.exit(1)
})
