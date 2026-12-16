const fs = require('fs')
const path = require('path')
const { config } = require('../config/env')

const REPORTS_DIR = path.join(config.testingRoot, 'reports')
const JSON_DIR = path.join(REPORTS_DIR, 'json')
const EXCEL_DIR = path.join(REPORTS_DIR, 'excel')
const HTML_DIR = path.join(REPORTS_DIR, 'html')
const JUNIT_DIR = path.join(REPORTS_DIR, 'junit')
const WEB_SHOTS_DIR = path.join(REPORTS_DIR, 'screenshots', 'web')
const ANDROID_SHOTS_DIR = path.join(REPORTS_DIR, 'screenshots', 'android')
const LOGS_DIR = path.join(REPORTS_DIR, 'logs')
const PERF_DIR = path.join(REPORTS_DIR, 'performance')
const SEC_DIR = path.join(REPORTS_DIR, 'security')

const MASTER_JSON_PATH = path.join(JSON_DIR, 'master-results.json')
const SUITE_RUNS_DIR = path.join(JSON_DIR, 'suites')
const HISTORY_JSON_PATH = path.join(JSON_DIR, 'execution-history.json')

function ensureReportDirs() {
  for (const dir of [
    REPORTS_DIR,
    JSON_DIR,
    SUITE_RUNS_DIR,
    EXCEL_DIR,
    HTML_DIR,
    JUNIT_DIR,
    WEB_SHOTS_DIR,
    ANDROID_SHOTS_DIR,
    LOGS_DIR,
    PERF_DIR,
    SEC_DIR,
  ]) {
    fs.mkdirSync(dir, { recursive: true })
  }
}

const SENSITIVE_KEYS = /password|token|authorization|secret|api_key|apikey|cookie/i

function maskSensitive(obj) {
  if (obj === null || obj === undefined) return obj
  if (typeof obj === 'string') {
    return obj.replace(/(Bearer\s+)[A-Za-z0-9\-_.]+/gi, '$1***MASKED***')
  }
  if (Array.isArray(obj)) {
    return obj.map(maskSensitive)
  }
  if (typeof obj === 'object') {
    const out = {}
    for (const [k, v] of Object.entries(obj)) {
      if (SENSITIVE_KEYS.test(k)) {
        out[k] = typeof v === 'string' && v.length > 6 ? `${v.slice(0, 3)}***MASKED***` : '***MASKED***'
      } else {
        out[k] = maskSensitive(v)
      }
    }
    return out
  }
  return obj
}

function writeJsonEvidence(filename, payload) {
  ensureReportDirs()
  const safeName = filename.replace(/[^A-Za-z0-9._-]/g, '_')
  const target = path.join(LOGS_DIR, safeName)
  fs.writeFileSync(target, JSON.stringify(maskSensitive(payload), null, 2), 'utf8')
  return path.relative(config.testingRoot, target).replace(/\\/g, '/')
}

function saveSuiteResults(suiteKey, records, meta = {}) {
  ensureReportDirs()
  const filePath = path.join(SUITE_RUNS_DIR, `${suiteKey}.json`)
  const payload = {
    suiteKey,
    executedAt: new Date().toISOString(),
    environment: config.runEnvironment,
    meta,
    records,
  }
  fs.writeFileSync(filePath, JSON.stringify(payload, null, 2), 'utf8')
  return filePath
}

function loadAllSuiteResults() {
  ensureReportDirs()
  if (!fs.existsSync(SUITE_RUNS_DIR)) return []
  const files = fs.readdirSync(SUITE_RUNS_DIR).filter((f) => f.endsWith('.json'))
  const all = []
  const seen = new Set()
  for (const file of files) {
    try {
      const parsed = JSON.parse(fs.readFileSync(path.join(SUITE_RUNS_DIR, file), 'utf8'))
      for (const rec of parsed.records || []) {
        if (!seen.has(rec.testId)) {
          seen.add(rec.testId)
          all.push(rec)
        }
      }
    } catch {
      // Ignore corrupt partial files
    }
  }
  all.sort((a, b) => a.testId.localeCompare(b.testId))
  return all
}

function buildConsolidatedSummary(records) {
  const total = records.length
  const passed = records.filter((r) => r.status === 'PASSED').length
  const failed = records.filter((r) => r.status === 'FAILED').length
  const blocked = records.filter((r) => r.status === 'BLOCKED').length
  const skipped = records.filter((r) => r.status === 'SKIPPED').length
  const notExecuted = records.filter((r) => r.status === 'NOT EXECUTED').length
  const executed = passed + failed
  const passPct = executed > 0 ? Number(((passed / executed) * 100).toFixed(2)) : 0
  const coveragePct = total > 0 ? Number(((executed / total) * 100).toFixed(2)) : 0

  const byCategory = {}
  const byPlatform = {}
  const byModule = {}
  for (const r of records) {
    for (const [bucket, key] of [
      [byCategory, r.category || 'Uncategorized'],
      [byPlatform, r.platform || 'Backend'],
      [byModule, r.module || 'General'],
    ]) {
      if (!bucket[key]) {
        bucket[key] = { total: 0, passed: 0, failed: 0, blocked: 0, skipped: 0, notExecuted: 0, totalDurationMs: 0 }
      }
      bucket[key].total += 1
      bucket[key].totalDurationMs += Number(r.durationMs || 0)
      if (r.status === 'PASSED') bucket[key].passed += 1
      else if (r.status === 'FAILED') bucket[key].failed += 1
      else if (r.status === 'BLOCKED') bucket[key].blocked += 1
      else if (r.status === 'SKIPPED') bucket[key].skipped += 1
      else bucket[key].notExecuted += 1
    }
  }

  return {
    generatedAt: new Date().toISOString(),
    project: 'Momora AI',
    totals: {
      total,
      executed,
      passed,
      failed,
      blocked,
      skipped,
      notExecuted,
      passPercentage: passPct,
      failurePercentage: executed > 0 ? Number(((failed / executed) * 100).toFixed(2)) : 0,
      executionCoveragePercentage: coveragePct,
    },
    byCategory,
    byPlatform,
    byModule,
    records,
  }
}

function writeMasterConsolidatedJson() {
  ensureReportDirs()
  const records = loadAllSuiteResults()
  const consolidated = buildConsolidatedSummary(records)
  fs.writeFileSync(MASTER_JSON_PATH, JSON.stringify(consolidated, null, 2), 'utf8')

  let history = []
  if (fs.existsSync(HISTORY_JSON_PATH)) {
    try {
      history = JSON.parse(fs.readFileSync(HISTORY_JSON_PATH, 'utf8'))
    } catch {
      history = []
    }
  }
  history.push({
    runAt: consolidated.generatedAt,
    environment: config.runEnvironment,
    ...consolidated.totals,
  })
  if (history.length > 30) history = history.slice(-30)
  fs.writeFileSync(HISTORY_JSON_PATH, JSON.stringify(history, null, 2), 'utf8')

  return consolidated
}

module.exports = {
  REPORTS_DIR,
  JSON_DIR,
  SUITE_RUNS_DIR,
  EXCEL_DIR,
  HTML_DIR,
  JUNIT_DIR,
  WEB_SHOTS_DIR,
  ANDROID_SHOTS_DIR,
  LOGS_DIR,
  PERF_DIR,
  SEC_DIR,
  MASTER_JSON_PATH,
  HISTORY_JSON_PATH,
  ensureReportDirs,
  maskSensitive,
  writeJsonEvidence,
  saveSuiteResults,
  loadAllSuiteResults,
  buildConsolidatedSummary,
  writeMasterConsolidatedJson,
}
