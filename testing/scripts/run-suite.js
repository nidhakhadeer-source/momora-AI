const fs = require('fs')
const path = require('path')
const { spawn } = require('child_process')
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

const SUITE_MAP = {
  smoke: {
    files: [
      'tests/api/health-auth.test.js',
      'tests/database/schema-integrity.test.js',
      'tests/web/smoke.test.js',
    ],
    services: ['php', 'web'],
  },
  web: {
    files: ['tests/web/**/*.test.js'],
    services: ['php', 'web'],
  },
  android: {
    files: ['tests/android/**/*.test.js'],
    services: ['appium'],
  },
  api: {
    files: ['tests/api/**/*.test.js'],
    services: ['php'],
  },
  database: {
    files: ['tests/database/**/*.test.js'],
    services: [],
  },
  integration: {
    files: ['tests/integration/**/*.test.js'],
    services: ['php'],
  },
  validation: {
    files: ['tests/validation/**/*.test.js'],
    services: ['php'],
  },
  auth: {
    files: ['tests/authentication/**/*.test.js'],
    services: ['php'],
  },
  security: {
    files: ['tests/security/**/*.test.js'],
    services: ['php'],
  },
  performance: {
    files: ['tests/performance/**/*.test.js'],
    services: ['php', 'web'],
  },
  accessibility: {
    files: ['tests/accessibility/**/*.test.js'],
    services: ['php', 'web'],
  },
  reliability: {
    files: ['tests/reliability/**/*.test.js'],
    services: ['php'],
  },
  ai: {
    files: ['tests/ai/**/*.test.js'],
    services: ['php'],
  },
  regression: {
    files: [
      'tests/api/**/*.test.js',
      'tests/database/**/*.test.js',
      'tests/integration/**/*.test.js',
      'tests/validation/**/*.test.js',
      'tests/authentication/**/*.test.js',
      'tests/security/**/*.test.js',
      'tests/accessibility/**/*.test.js',
      'tests/reliability/**/*.test.js',
      'tests/web/**/*.test.js',
    ],
    services: ['php', 'web'],
  },
}

function expandGlobs(patterns) {
  const collected = []
  for (const pat of patterns) {
    const norm = pat.replace(/\\/g, '/')
    if (norm.includes('**')) {
      const base = path.join(config.testingRoot, norm.split('/**')[0])
      if (fs.existsSync(base)) {
        const walk = (d) => {
          for (const e of fs.readdirSync(d, { withFileTypes: true })) {
            const f = path.join(d, e.name)
            if (e.isDirectory()) walk(f)
            else if (e.isFile() && e.name.endsWith('.test.js')) collected.push(f)
          }
        }
        walk(base)
      }
    } else {
      const full = path.join(config.testingRoot, norm)
      if (fs.existsSync(full)) collected.push(full)
    }
  }
  return Array.from(new Set(collected)).sort()
}

function runMochaProcess(suiteKey, files, grepPattern = null) {
  return new Promise((resolve) => {
    if (files.length === 0) {
      console.log(`[SKIP] No test files matched suite "${suiteKey}"`)
      return resolve({ code: 0, skipped: true })
    }
    const mochaBin = path.join(config.testingRoot, 'node_modules', 'mocha', 'bin', 'mocha.js')
    const args = [
      mochaBin,
      '--config',
      path.join(config.testingRoot, '.mocharc.json'),
      '--reporter',
      path.join(config.testingRoot, 'utilities', 'combined-reporter.js'),
    ]
    if (grepPattern) {
      args.push('--grep', grepPattern)
    }
    args.push(...files)

    const child = spawn(process.execPath, args, {
      cwd: config.testingRoot,
      env: {
        ...process.env,
        MOMORA_SUITE_KEY: suiteKey,
      },
      stdio: 'inherit',
    })

    child.on('exit', (code) => resolve({ code: code || 0, skipped: false }))
    child.on('error', (err) => {
      console.error(`Mocha launch error for ${suiteKey}:`, err.message)
      resolve({ code: 1, skipped: false })
    })
  })
}

async function runSuite(suiteKey) {
  ensureReportDirs()

  if (suiteKey === 'failed') {
    const failedIds = []
    if (fs.existsSync(SUITE_RUNS_DIR)) {
      for (const f of fs.readdirSync(SUITE_RUNS_DIR)) {
        if (!f.endsWith('.json')) continue
        try {
          const parsed = JSON.parse(fs.readFileSync(path.join(SUITE_RUNS_DIR, f), 'utf8'))
          for (const r of parsed.records || []) {
            if (r.status === 'FAILED') failedIds.push(r.testId)
          }
        } catch {}
      }
    }
    if (failedIds.length === 0) {
      console.log('No failed test cases found to re-run.')
      return 0
    }
    const allFiles = expandGlobs(['tests/**/*.test.js'])
    const grep = failedIds.join('|')
    const handles = []
    try {
      handles.push(await startIsolatedPhpServer())
      handles.push(await startIsolatedWebServer())
      const res = await runMochaProcess('failed-rerun', allFiles, grep)
      writeMasterConsolidatedJson()
      return res.code
    } finally {
      for (const h of handles.reverse()) {
        await h.stop().catch(() => {})
      }
    }
  }

  const def = SUITE_MAP[suiteKey]
  if (!def) {
    console.error(`Unknown suite "${suiteKey}". Available: ${Object.keys(SUITE_MAP).join(', ')}, failed`)
    return 1
  }

  const files = expandGlobs(def.files)
  const handles = []
  try {
    if (def.services.includes('php')) {
      handles.push(await startIsolatedPhpServer())
    }
    if (def.services.includes('web')) {
      handles.push(await startIsolatedWebServer())
    }
    if (def.services.includes('appium')) {
      try {
        handles.push(await startAppiumServer())
      } catch (err) {
        console.warn(`[WARN] Appium startup issue: ${err.message}. Android tests will record [BLOCKED] if Appium is unreachable.`)
      }
    }

    const res = await runMochaProcess(suiteKey, files)
    writeMasterConsolidatedJson()
    return res.code
  } finally {
    for (const h of handles.reverse()) {
      await h.stop().catch(() => {})
    }
  }
}

async function main() {
  const suiteKey = (process.argv[2] || '').trim()
  if (!suiteKey) {
    console.error('Usage: node scripts/run-suite.js <suite>')
    process.exit(1)
  }
  const code = await runSuite(suiteKey)
  process.exit(code)
}

if (require.main === module) {
  main().catch((err) => {
    console.error('run-suite failed:', err)
    process.exit(1)
  })
}

module.exports = { runSuite, SUITE_MAP, expandGlobs, runMochaProcess }
