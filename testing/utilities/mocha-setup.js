const { expect } = require('chai')
const { saveSuiteResults } = require('./result-collector')

global.expect = expect

const CURRENT_RECORDS = []
const TEST_META_BY_TITLE = new Map()

/**
 * Attach structured QA metadata to the running Mocha test before assertions run.
 */
global.attachTestMeta = function attachTestMeta(testContext, meta) {
  if (!testContext || !testContext.currentTest) return
  TEST_META_BY_TITLE.set(testContext.currentTest.fullTitle(), meta)
}

/**
 * Helper to define metadata inside a test callback: recordCase(this, { ... })
 */
global.recordCase = function recordCase(ctx, meta) {
  if (!ctx || !ctx.test) return
  TEST_META_BY_TITLE.set(ctx.test.fullTitle(), meta)
}

function parseMetaFromTitle(title) {
  const m = String(title || '').match(/^([A-Z]+-\d+)\b[\s:-]*(.*)$/)
  if (m) {
    return { testId: m[1], scenario: m[2] || title }
  }
  return { testId: `TEST-${CURRENT_RECORDS.length + 1}`, scenario: title }
}

function inferCategoryFromPrefix(testId) {
  const prefix = String(testId).split('-')[0]
  const map = {
    WEB: 'Web Functional',
    AND: 'Android Functional',
    API: 'Backend API',
    DB: 'Database',
    INT: 'Cross-Platform Integration',
    VAL: 'Input Validation & Boundary',
    AUTH: 'Authentication & Authorization',
    SEC: 'Security Assessment',
    PERF: 'Performance & Load',
    ACC: 'Responsive & Accessibility',
    REL: 'Reliability & Recovery',
    AI: 'AI, SLM & RAG',
  }
  return map[prefix] || 'General'
}

function inferPlatformFromPrefix(testId) {
  const prefix = String(testId).split('-')[0]
  if (prefix === 'WEB' || prefix === 'ACC') return 'Web'
  if (prefix === 'AND') return 'Android'
  if (prefix === 'INT') return 'Cross-Platform'
  if (prefix === 'DB') return 'Database'
  return 'Backend'
}

exports.mochaHooks = {
  afterEach() {
    const t = this.currentTest
    if (!t) return
    const parsed = parseMetaFromTitle(t.title)
    const meta = TEST_META_BY_TITLE.get(t.fullTitle()) || {}
    const testId = meta.testId || parsed.testId
    let status = 'PASSED'
    let actual = meta.actual || meta.expected || 'Matched expected behaviour'
    let remarks = meta.remarks || ''

    if (t.state === 'failed') {
      const errMsg = t.err ? (t.err.message || String(t.err)) : 'Unknown failure'
      if (errMsg.startsWith('[BLOCKED]')) {
        status = 'BLOCKED'
        actual = errMsg
        remarks = 'Environment or prerequisite unavailable'
      } else {
        status = 'FAILED'
        actual = errMsg
        remarks = t.err && t.err.stack ? t.err.stack.split('\n').slice(0, 2).join(' | ') : ''
      }
    } else if (t.pending) {
      status = meta.blockedReason ? 'BLOCKED' : 'SKIPPED'
      actual = meta.blockedReason || 'Skipped'
      remarks = meta.blockedReason || ''
    }

    CURRENT_RECORDS.push({
      testId,
      module: meta.module || (t.parent && t.parent.title ? t.parent.title : 'General'),
      platform: meta.platform || inferPlatformFromPrefix(testId),
      category: meta.category || inferCategoryFromPrefix(testId),
      scenario: meta.scenario || parsed.scenario,
      preconditions: meta.preconditions || 'Isolated momora_ai_test environment seeded',
      testData: typeof meta.testData === 'object' ? JSON.stringify(meta.testData) : (meta.testData || 'Synthetic QA fixture'),
      steps: meta.steps || 'Execute automated test scenario and assert expected output',
      expected: meta.expected || 'Operation succeeds with valid schema and status',
      actual,
      status,
      priority: meta.priority || 'High',
      severity: meta.severity || (status === 'FAILED' ? 'High' : 'Medium'),
      durationMs: Number(t.duration || 0),
      executedAt: new Date().toISOString(),
      evidencePath: meta.evidencePath || '',
      defectRef: status === 'FAILED' ? `DEF-${testId}` : '',
      remarks,
    })
  },

  afterAll() {
    const suiteKey = process.env.MOMORA_SUITE_KEY
    if (suiteKey && CURRENT_RECORDS.length > 0) {
      saveSuiteResults(suiteKey, CURRENT_RECORDS)
    }
  },
}
