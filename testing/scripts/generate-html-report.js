const fs = require('fs')
const path = require('path')
const { merge } = require('mochawesome-merge')
const marge = require('mochawesome-report-generator')
const {
  MASTER_JSON_PATH,
  HTML_DIR,
  JUNIT_DIR,
  ensureReportDirs,
  writeMasterConsolidatedJson,
} = require('../utilities/result-collector')
const { config } = require('../config/env')

function escXml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function buildConsolidatedJUnitXml(master) {
  const records = master.records || []
  const failures = records.filter((r) => r.status === 'FAILED').length
  const skipped = records.filter((r) => r.status === 'SKIPPED' || r.status === 'BLOCKED').length
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<testsuites name="Momora AI Full Stack QA" tests="${records.length}" failures="${failures}" skipped="${skipped}" time="${(records.reduce((a, b) => a + Number(b.durationMs || 0), 0) / 1000).toFixed(3)}">`,
    `  <testsuite name="Consolidated Results" tests="${records.length}" failures="${failures}" skipped="${skipped}">`,
  ]
  for (const r of records) {
    lines.push(`    <testcase classname="${escXml(`${r.category}.${r.module}`)}" name="${escXml(`${r.testId}: ${r.scenario}`)}" time="${(Number(r.durationMs || 0) / 1000).toFixed(3)}">`)
    if (r.status === 'FAILED') {
      lines.push(`      <failure message="${escXml(r.actual)}">${escXml(r.remarks || r.actual)}</failure>`)
    } else if (r.status === 'BLOCKED' || r.status === 'SKIPPED') {
      lines.push(`      <skipped message="${escXml(r.actual)}"/>`)
    }
    lines.push('    </testcase>')
  }
  lines.push('  </testsuite>', '</testsuites>')
  const out = path.join(JUNIT_DIR, 'test-results.xml')
  fs.writeFileSync(out, lines.join('\n'), 'utf8')
  return out
}

function writeDefectReportMd(master) {
  const defects = (master.records || []).filter((r) => r.status === 'FAILED' || r.status === 'BLOCKED')
  const docDir = path.join(config.testingRoot, 'documentation')
  fs.mkdirSync(docDir, { recursive: true })
  const lines = [
    '# Momora AI - Automated Defect & Blocker Log',
    '',
    `- **Generated At**: ${master.generatedAt}`,
    `- **Environment**: ${config.runEnvironment}`,
    `- **Total Recorded Failures**: ${master.totals.failed}`,
    `- **Total Environment Blockers**: ${master.totals.blocked}`,
    '',
  ]
  if (defects.length === 0) {
    lines.push('No test failures or blockers recorded in this run.')
  } else {
    lines.push('| Defect ID | Test ID | Platform | Module | Status | Observed Detail |')
    lines.push('| --- | --- | --- | --- | --- | --- |')
    for (const d of defects) {
      lines.push(`| ${d.defectRef || `DEF-${d.testId}`} | ${d.testId} | ${d.platform} | ${d.module} | ${d.status} | ${String(d.actual || '').replace(/\|/g, '/').replace(/\r?\n/g, ' ')} |`)
    }
  }
  const out = path.join(docDir, 'DEFECT_REPORT.md')
  fs.writeFileSync(out, lines.join('\n'), 'utf8')
  return out
}

async function generateHtmlReport() {
  ensureReportDirs()
  const master = fs.existsSync(MASTER_JSON_PATH)
    ? JSON.parse(fs.readFileSync(MASTER_JSON_PATH, 'utf8'))
    : writeMasterConsolidatedJson()

  buildConsolidatedJUnitXml(master)
  writeDefectReportMd(master)

  const suitesDir = path.join(HTML_DIR, 'suites')
  const jsonFiles = fs.existsSync(suitesDir)
    ? fs.readdirSync(suitesDir).filter((f) => f.endsWith('.json')).map((f) => path.join(suitesDir, f))
    : []

  if (jsonFiles.length > 0) {
    const merged = await merge({ files: jsonFiles })
    const mergedPath = path.join(HTML_DIR, 'mochawesome-merged.json')
    fs.writeFileSync(mergedPath, JSON.stringify(merged, null, 2), 'utf8')
    await marge.create(merged, {
      reportDir: HTML_DIR,
      reportFilename: 'index',
      reportTitle: 'Momora AI Master QA Report',
      charts: true,
      inlineAssets: false,
      overwrite: true,
    })
    console.log(`HTML Mochawesome report generated: ${path.join(HTML_DIR, 'index.html')}`)
  } else {
    const fallbackHtml = `<!doctype html><html><head><meta charset="utf-8"><title>Momora AI QA Report</title></head><body><h1>Momora AI QA Summary</h1><p>Total: ${master.totals.total} | Passed: ${master.totals.passed} | Failed: ${master.totals.failed} | Blocked: ${master.totals.blocked}</p></body></html>`
    fs.writeFileSync(path.join(HTML_DIR, 'index.html'), fallbackHtml, 'utf8')
  }
}

if (require.main === module) {
  generateHtmlReport().catch((err) => {
    console.error('HTML report generation failed:', err)
    process.exit(1)
  })
}

module.exports = { generateHtmlReport, buildConsolidatedJUnitXml, writeDefectReportMd }
