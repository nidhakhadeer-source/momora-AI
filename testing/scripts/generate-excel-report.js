const fs = require('fs')
const path = require('path')
const ExcelJS = require('exceljs')
const {
  MASTER_JSON_PATH,
  HISTORY_JSON_PATH,
  EXCEL_DIR,
  PERF_DIR,
  SEC_DIR,
  REPORTS_DIR,
  ensureReportDirs,
  writeMasterConsolidatedJson,
} = require('../utilities/result-collector')
const { renderCategoryStackedChartPng } = require('../utilities/chart-renderer')
const { config } = require('../config/env')

const HEADER_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF5C2A6D' } }
const HEADER_FONT = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } }
const SUBHEADER_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3E8F6' } }

const STATUS_STYLES = {
  PASSED: { fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE6F4EA' } }, font: { bold: true, color: { argb: 'FF1E6E34' } } },
  FAILED: { fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFCE8E6' } }, font: { bold: true, color: { argb: 'FFB71C1C' } } },
  BLOCKED: { fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF3E0' } }, font: { bold: true, color: { argb: 'FFE65100' } } },
  SKIPPED: { fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF9C4' } }, font: { bold: true, color: { argb: 'FFF57F17' } } },
  'NOT EXECUTED': { fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE3F2FD' } }, font: { bold: true, color: { argb: 'FF1565C0' } } },
}

function styleHeaderRow(ws, rowNum = 1) {
  const row = ws.getRow(rowNum)
  row.height = 24
  row.eachCell((cell) => {
    cell.fill = HEADER_FILL
    cell.font = HEADER_FONT
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFD0C0D8' } },
      bottom: { style: 'medium', color: { argb: 'FF421C50' } },
    }
  })
}

function autoSizeColumns(ws, minW = 12, maxW = 48) {
  ws.columns.forEach((col) => {
    let maxLen = minW
    col.eachCell({ includeEmpty: false }, (cell) => {
      const val = cell.value && typeof cell.value === 'object' && cell.value.text ? cell.value.text : String(cell.value || '')
      if (!val.startsWith('=')) {
        maxLen = Math.max(maxLen, Math.min(maxW, val.length + 3))
      }
    })
    col.width = maxLen
  })
}

function applyStandardSheetChrome(ws, colCount) {
  ws.views = [{ state: 'frozen', ySplit: 1 }]
  if (colCount > 0) {
    ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: colCount } }
  }
  styleHeaderRow(ws, 1)
  autoSizeColumns(ws)
}

const TEST_CASE_COLUMNS = [
  'Test ID', 'Module', 'Platform', 'Category', 'Scenario', 'Preconditions',
  'Test Data', 'Steps', 'Expected Result', 'Actual Result', 'Status',
  'Priority', 'Severity', 'Execution Time (ms)', 'Executed At', 'Evidence Path',
  'Defect Ref', 'Remarks',
]

function addTestCaseRows(ws, records) {
  ws.addRow(TEST_CASE_COLUMNS)
  for (const r of records) {
    const row = ws.addRow([
      r.testId,
      r.module,
      r.platform,
      r.category,
      r.scenario,
      r.preconditions,
      r.testData,
      r.steps,
      r.expected,
      r.actual,
      r.status,
      r.priority,
      r.severity,
      Number(r.durationMs || 0),
      r.executedAt,
      r.evidencePath || '',
      r.defectRef || '',
      r.remarks || '',
    ])
    row.eachCell((cell) => {
      cell.alignment = { vertical: 'top', wrapText: true }
      cell.font = { name: 'Calibri', size: 10 }
    })
    const statusCell = row.getCell(11)
    const st = STATUS_STYLES[r.status] || STATUS_STYLES['NOT EXECUTED']
    statusCell.fill = st.fill
    statusCell.font = st.font
    statusCell.alignment = { vertical: 'middle', horizontal: 'center' }

    if (r.evidencePath) {
      const evCell = row.getCell(16)
      evCell.value = { text: r.evidencePath, hyperlink: `../../${r.evidencePath}` }
      evCell.font = { color: { argb: 'FF1565C0' }, underline: true, size: 10 }
    }
  }
  applyStandardSheetChrome(ws, TEST_CASE_COLUMNS.length)
}

function walkFilesRel(dir, rootDir) {
  const out = []
  if (!fs.existsSync(dir)) return out
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walkFilesRel(full, rootDir))
    else if (entry.isFile()) {
      const st = fs.statSync(full)
      out.push({
        rel: path.relative(rootDir, full).replace(/\\/g, '/'),
        sizeKb: (st.size / 1024).toFixed(2),
        modified: st.mtime.toISOString(),
      })
    }
  }
  return out
}

async function generateExcelReport() {
  ensureReportDirs()
  const master = fs.existsSync(MASTER_JSON_PATH)
    ? JSON.parse(fs.readFileSync(MASTER_JSON_PATH, 'utf8'))
    : writeMasterConsolidatedJson()

  const records = master.records || []
  const wb = new ExcelJS.Workbook()
  wb.creator = 'Momora AI QA Framework'
  wb.created = new Date()

  // 1. Executive Summary
  const execWs = wb.addWorksheet('Executive Summary')
  execWs.addRow(['MOMORA AI - MASTER SOFTWARE TEST EXECUTION SUMMARY', '', '', ''])
  execWs.mergeCells('A1:D1')
  execWs.getRow(1).height = 28
  execWs.getCell('A1').fill = HEADER_FILL
  execWs.getCell('A1').font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } }
  execWs.getCell('A1').alignment = { vertical: 'middle', horizontal: 'center' }

  const metaRows = [
    ['Project', 'Momora AI (Web + Android + PHP Backend + MySQL + AI/ML)', 'Generated At', master.generatedAt],
    ['Test Environment', config.runEnvironment, 'Isolated Test DB', config.db.database],
    ['Web URL', config.webBaseUrl, 'PHP API URL', config.apiBaseUrl],
    ['Android Target', `${config.androidPackage} (${config.androidDeviceName})`, 'Frameworks', 'Selenium WebDriver, Appium UiAutomator2, Mocha, Chai, Autocannon, Axe-Core'],
  ]
  for (const mr of metaRows) {
    const r = execWs.addRow(mr)
    r.getCell(1).font = { bold: true }
    r.getCell(3).font = { bold: true }
    r.eachCell((c) => { c.fill = SUBHEADER_FILL })
  }

  execWs.addRow([])
  const kpiHeader = execWs.addRow(['Execution KPI Metric', 'Formula / Value', 'Description', 'Target SLA'])
  styleHeaderRow(execWs, kpiHeader.number)

  const kpiRows = [
    ['Total Test Cases', { formula: "COUNTA('All Test Cases Master'!A2:A10000)" }, 'All planned & registered test cases', '>= 400'],
    ['Executed Test Cases', { formula: "COUNTIF('All Test Cases Master'!K2:K10000,\"PASSED\")+COUNTIF('All Test Cases Master'!K2:K10000,\"FAILED\")" }, 'Passed + Failed executed cases', '>= 95%'],
    ['Passed', { formula: "COUNTIF('All Test Cases Master'!K2:K10000,\"PASSED\")" }, 'Verified passing assertions', 'Maximize'],
    ['Failed', { formula: "COUNTIF('All Test Cases Master'!K2:K10000,\"FAILED\")" }, 'Defects or assertion failures', '0 Critical'],
    ['Blocked', { formula: "COUNTIF('All Test Cases Master'!K2:K10000,\"BLOCKED\")" }, 'Environment/hardware gated checks', 'Documented'],
    ['Skipped', { formula: "COUNTIF('All Test Cases Master'!K2:K10000,\"SKIPPED\")" }, 'Conditionally skipped', 'Minimal'],
    ['Pass Rate (Executed)', { formula: 'IF(B8>0, B9/B8, 0)' }, 'Passed / Executed percentage', '>= 90%'],
    ['Total Duration (sec)', { formula: "ROUND(SUM('All Test Cases Master'!N2:N10000)/1000, 2)" }, 'Cumulative test execution time', '< 600s'],
  ]
  kpiRows.forEach((kr) => {
    const r = execWs.addRow(kr)
    r.getCell(1).font = { bold: true }
    if (kr[0].includes('Rate')) r.getCell(2).numFmt = '0.00%'
  })

  execWs.addRow([])
  const e2eHeader = execWs.addRow(['E2E Platform Layer', 'Total Cases', 'Passed', 'Failed / Blocked'])
  styleHeaderRow(execWs, e2eHeader.number)
  const e2eRows = [
    [
      'Web (Selenium + Axe WCAG)',
      { formula: "COUNTIF('All Test Cases Master'!C2:C10000,\"Web\")" },
      { formula: "COUNTIFS('All Test Cases Master'!C2:C10000,\"Web\",'All Test Cases Master'!K2:K10000,\"PASSED\")" },
      { formula: "COUNTIFS('All Test Cases Master'!C2:C10000,\"Web\",'All Test Cases Master'!K2:K10000,\"FAILED\")+COUNTIFS('All Test Cases Master'!C2:C10000,\"Web\",'All Test Cases Master'!K2:K10000,\"BLOCKED\")" },
    ],
    [
      'Android (Appium + ADB)',
      { formula: "COUNTIF('All Test Cases Master'!C2:C10000,\"Android\")" },
      { formula: "COUNTIFS('All Test Cases Master'!C2:C10000,\"Android\",'All Test Cases Master'!K2:K10000,\"PASSED\")" },
      { formula: "COUNTIFS('All Test Cases Master'!C2:C10000,\"Android\",'All Test Cases Master'!K2:K10000,\"FAILED\")+COUNTIFS('All Test Cases Master'!C2:C10000,\"Android\",'All Test Cases Master'!K2:K10000,\"BLOCKED\")" },
    ],
    [
      'Backend + Database + Cross-Platform + AI',
      { formula: "COUNTIF('All Test Cases Master'!C2:C10000,\"Backend\")+COUNTIF('All Test Cases Master'!C2:C10000,\"Database\")+COUNTIF('All Test Cases Master'!C2:C10000,\"Cross-Platform\")+COUNTIF('All Test Cases Master'!C2:C10000,\"AI/ML\")" },
      { formula: "COUNTIFS('All Test Cases Master'!C2:C10000,\"Backend\",'All Test Cases Master'!K2:K10000,\"PASSED\")+COUNTIFS('All Test Cases Master'!C2:C10000,\"Database\",'All Test Cases Master'!K2:K10000,\"PASSED\")+COUNTIFS('All Test Cases Master'!C2:C10000,\"Cross-Platform\",'All Test Cases Master'!K2:K10000,\"PASSED\")+COUNTIFS('All Test Cases Master'!C2:C10000,\"AI/ML\",'All Test Cases Master'!K2:K10000,\"PASSED\")" },
      { formula: "COUNTIFS('All Test Cases Master'!C2:C10000,\"Backend\",'All Test Cases Master'!K2:K10000,\"FAILED\")+COUNTIFS('All Test Cases Master'!C2:C10000,\"Database\",'All Test Cases Master'!K2:K10000,\"FAILED\")+COUNTIFS('All Test Cases Master'!C2:C10000,\"Cross-Platform\",'All Test Cases Master'!K2:K10000,\"FAILED\")+COUNTIFS('All Test Cases Master'!C2:C10000,\"AI/ML\",'All Test Cases Master'!K2:K10000,\"FAILED\")" },
    ],
  ]
  e2eRows.forEach((er) => {
    const r = execWs.addRow(er)
    r.getCell(1).font = { bold: true }
  })
  autoSizeColumns(execWs, 16, 46)

  // Embed category stacked bar chart PNG
  try {
    const chartPng = renderCategoryStackedChartPng(master.byCategory)
    const imgId = wb.addImage({ buffer: chartPng, extension: 'png' })
    execWs.addImage(imgId, { tl: { col: 0, row: 23 }, ext: { width: 620, height: Math.max(240, 48 + Object.keys(master.byCategory || {}).length * 26) } })
  } catch {}

  // 2. Test Plan & Scope
  const planWs = wb.addWorksheet('Test Plan & Scope')
  planWs.addRow(['Area', 'Scope & Strategy', 'Tools / Runtime', 'Risk & Mitigation'])
  const planEntries = [
    ['Web Application', '82 E2E flows across Public, Patient, Doctor & Admin portals + 16 Responsive/Axe WCAG tests', 'Selenium WebDriver + ChromeDriver + Axe-Core', 'Isolated Vite server on port 5175 backed by momora_ai_test'],
    ['Android Application', '80 native Kotlin/Compose checks (ADB diagnostics + Appium UiAutomator2)', 'Appium 2.19 + UiAutomator2 3.9 + WebdriverIO', 'Physical device keyguard lock detected cleanly as BLOCKED; full UI run in unlocked CI emulator'],
    ['PHP REST API', '72 functional API tests + 30 validation + 22 RBAC + 26 Security + 15 Autocannon load', 'Axios + Mocha + Chai + Autocannon', 'Staged testing/.tmp-backend on PHP :8090 targeting momora_ai_test only'],
    ['MySQL Database', '26 schema, FK, PK, unique constraint, bcrypt, orphan & transaction integrity tests', 'mysql2 connection pool', 'Live momora_ai schema is guarded by env.js assertIsolatedTestEnvironment()'],
    ['AI, SLM & ML', '16 Maternal ML classification/probability + AI Chat/RAG + safety checks', 'FastAPI :8001, AI :8000, PHP proxies', 'Non-destructive synthetic payloads; graceful BLOCKED if AI upstream inactive in CI'],
  ]
  planEntries.forEach((e) => planWs.addRow(e))
  applyStandardSheetChrome(planWs, 4)

  // 3. Requirements Traceability
  const rtmWs = wb.addWorksheet('Requirements Traceability')
  rtmWs.addRow(['Req ID', 'Requirement Description', 'Module', 'Mapped Prefix', 'Registered Cases', 'Passed Cases', 'Status Summary'])
  const rtmItems = [
    ['REQ-01', 'Three-Role Portal Access & Onboarding (Patient, Doctor, Admin)', 'Authentication', 'WEB-001', 'Role Login/Guard', 'AUTH'],
    ['REQ-02', 'Synchronized Pregnancy EDD, Week/Day & Gestational Progress', 'Pregnancy Sync', 'INT-004', 'Cross-Platform', 'INT'],
    ['REQ-03', 'Blood Pressure, Weight & Symptoms Tracking + Validation', 'Vitals', 'API-020', 'Health Tracking', 'VAL'],
    ['REQ-04', 'Maternal Health ML Risk Prediction (Low/Mid/High + Probabilities)', 'Maternal ML', 'AI-001', 'ML Inference', 'AI'],
    ['REQ-05', 'Medication Reminders & Exact Alarm Scheduling', 'Medications', 'API-026', 'Android + Web', 'AND'],
    ['REQ-06', 'Automatic 30-Min Doctor Availability & Double-Booking Prevention', 'Appointments', 'INT-005', 'Booking & Cancel', 'INT'],
    ['REQ-07', 'E-Prescription Issuing, Patient Compact UI & Pharmacy Dispensing', 'E-Prescription', 'INT-012', 'Admin Dispense', 'API'],
    ['REQ-08', 'AI Assistant SLM/RAG Query, History & Guardrails', 'AI Chat', 'AI-008', 'AI Chat', 'AI'],
    ['REQ-09', 'Responsive Layout (375/768/1440px) & WCAG AA Accessibility', 'Accessibility', 'ACC-001', 'Axe-Core', 'ACC'],
    ['REQ-10', 'Defensive Security & Multi-User Concurrency Performance', 'Security & Perf', 'SEC-001', 'Autocannon + OWASP', 'SEC'],
  ]
  rtmItems.forEach((it, idx) => {
    const rowIdx = idx + 2
    rtmWs.addRow([
      it[0], it[1], it[2], it[5],
      { formula: `COUNTIF('All Test Cases Master'!A2:A10000,"${it[5]}-*")` },
      { formula: `COUNTIFS('All Test Cases Master'!A2:A10000,"${it[5]}-*",'All Test Cases Master'!K2:K10000,"PASSED")` },
      { formula: `IF(F${rowIdx}=E${rowIdx},"COVERED & PASS",IF(F${rowIdx}>0,"PARTIAL / ATTENTION","REVIEW"))` },
    ])
  })
  applyStandardSheetChrome(rtmWs, 7)

  // 4. All Test Cases Master
  const masterWs = wb.addWorksheet('All Test Cases Master')
  addTestCaseRows(masterWs, records)

  // 5..15 Filtered Category Sheets
  const filteredSheets = [
    ['Web Selenium Tests', (r) => r.testId.startsWith('WEB-')],
    ['Android Appium Tests', (r) => r.testId.startsWith('AND-')],
    ['Backend API Tests', (r) => r.testId.startsWith('API-') || r.testId.startsWith('AI-')],
    ['Database Tests', (r) => r.testId.startsWith('DB-')],
    ['Integration Tests', (r) => r.testId.startsWith('INT-')],
    ['Validation Tests', (r) => r.testId.startsWith('VAL-')],
    ['Auth & Access Control', (r) => r.testId.startsWith('AUTH-')],
  ]
  for (const [name, pred] of filteredSheets) {
    const ws = wb.addWorksheet(name)
    addTestCaseRows(ws, records.filter(pred))
  }

  // 12. Security Assessment
  const secWs = wb.addWorksheet('Security Assessment')
  const secPath = path.join(SEC_DIR, 'security-findings.json')
  const secRecords = records.filter((r) => r.testId.startsWith('SEC-'))
  addTestCaseRows(secWs, secRecords)
  if (fs.existsSync(secPath)) {
    const secData = JSON.parse(fs.readFileSync(secPath, 'utf8'))
    secWs.addRow([])
    secWs.addRow(['Security Audit Findings', 'Severity', 'Status', 'Detail', 'Timestamp'])
    for (const f of secData.findings || []) {
      secWs.addRow([f.testId + ' - ' + f.check, f.severity, f.status, f.detail, f.timestamp])
    }
  }

  // 13. Performance & Load
  const perfWs = wb.addWorksheet('Performance & Load')
  perfWs.addRow(['Test ID', 'Endpoint / Scenario', 'Connections', 'Total Requests', 'Avg RPS', 'p50 Latency (ms)', 'p90/p95 Latency (ms)', 'p99 Latency (ms)', 'Errors', 'Status'])
  const perfPath = path.join(PERF_DIR, 'perf-metrics.json')
  if (fs.existsSync(perfPath)) {
    const pData = JSON.parse(fs.readFileSync(perfPath, 'utf8'))
    for (const m of pData.metrics || []) {
      perfWs.addRow([
        m.testId, m.endpoint, m.connections || 1, m.totalRequests || 0,
        Number(m.rpsAvg || 0).toFixed(2), Number(m.p50Ms || 0).toFixed(2),
        Number(m.p95Ms || 0).toFixed(2), Number(m.p99Ms || 0).toFixed(2),
        m.errors || 0, m.status || 'PASS',
      ])
    }
  }
  applyStandardSheetChrome(perfWs, 10)

  // 14. Responsive & Accessibility
  const accWs = wb.addWorksheet('Responsive & Accessibility')
  addTestCaseRows(accWs, records.filter((r) => r.testId.startsWith('ACC-')))

  // 15. Reliability & Recovery
  const relWs = wb.addWorksheet('Reliability & Recovery')
  addTestCaseRows(relWs, records.filter((r) => r.testId.startsWith('REL-')))

  // 16. Defect Log
  const defWs = wb.addWorksheet('Defect Log')
  defWs.addRow(['Defect ID', 'Test ID', 'Module', 'Platform', 'Severity', 'Status Type', 'Observed Failure / Blocker', 'Evidence Path', 'Remarks'])
  const defectCases = records.filter((r) => r.status === 'FAILED' || r.status === 'BLOCKED')
  for (const d of defectCases) {
    const r = defWs.addRow([
      d.defectRef || `DEF-${d.testId}`, d.testId, d.module, d.platform, d.severity, d.status, d.actual, d.evidencePath || '', d.remarks || '',
    ])
    const st = STATUS_STYLES[d.status]
    if (st) {
      r.getCell(6).fill = st.fill
      r.getCell(6).font = st.font
    }
  }
  applyStandardSheetChrome(defWs, 9)

  // 17. Category Breakdown
  const catWs = wb.addWorksheet('Category Breakdown')
  catWs.addRow(['Category', 'Total', 'Passed', 'Failed', 'Blocked', 'Skipped', 'Pass Rate %'])
  const categories = Object.keys(master.byCategory || {})
  categories.forEach((cat, idx) => {
    const rn = idx + 2
    catWs.addRow([
      cat,
      { formula: `COUNTIF('All Test Cases Master'!D2:D10000,"${cat}")` },
      { formula: `COUNTIFS('All Test Cases Master'!D2:D10000,"${cat}",'All Test Cases Master'!K2:K10000,"PASSED")` },
      { formula: `COUNTIFS('All Test Cases Master'!D2:D10000,"${cat}",'All Test Cases Master'!K2:K10000,"FAILED")` },
      { formula: `COUNTIFS('All Test Cases Master'!D2:D10000,"${cat}",'All Test Cases Master'!K2:K10000,"BLOCKED")` },
      { formula: `COUNTIFS('All Test Cases Master'!D2:D10000,"${cat}",'All Test Cases Master'!K2:K10000,"SKIPPED")` },
      { formula: `IF((C${rn}+D${rn})>0, C${rn}/(C${rn}+D${rn}), 0)` },
    ])
    catWs.getRow(rn).getCell(7).numFmt = '0.00%'
  })
  applyStandardSheetChrome(catWs, 7)

  // 18. Platform Comparison
  const platWs = wb.addWorksheet('Platform Comparison')
  platWs.addRow(['Platform', 'Total', 'Passed', 'Failed', 'Blocked', 'Pass Rate %'])
  Object.keys(master.byPlatform || {}).forEach((plat, idx) => {
    const rn = idx + 2
    platWs.addRow([
      plat,
      { formula: `COUNTIF('All Test Cases Master'!C2:C10000,"${plat}")` },
      { formula: `COUNTIFS('All Test Cases Master'!C2:C10000,"${plat}",'All Test Cases Master'!K2:K10000,"PASSED")` },
      { formula: `COUNTIFS('All Test Cases Master'!C2:C10000,"${plat}",'All Test Cases Master'!K2:K10000,"FAILED")` },
      { formula: `COUNTIFS('All Test Cases Master'!C2:C10000,"${plat}",'All Test Cases Master'!K2:K10000,"BLOCKED")` },
      { formula: `IF((C${rn}+D${rn})>0, C${rn}/(C${rn}+D${rn}), 0)` },
    ])
    platWs.getRow(rn).getCell(6).numFmt = '0.00%'
  })
  applyStandardSheetChrome(platWs, 6)

  // 19. Module Coverage Matrix
  const modWs = wb.addWorksheet('Module Coverage Matrix')
  modWs.addRow(['Module', 'Total Cases', 'Passed', 'Failed', 'Blocked', 'Total Time (ms)'])
  Object.keys(master.byModule || {}).sort().forEach((mod) => {
    modWs.addRow([
      mod,
      { formula: `COUNTIF('All Test Cases Master'!B2:B10000,"${mod.replace(/"/g, '')}")` },
      { formula: `COUNTIFS('All Test Cases Master'!B2:B10000,"${mod.replace(/"/g, '')}",'All Test Cases Master'!K2:K10000,"PASSED")` },
      { formula: `COUNTIFS('All Test Cases Master'!B2:B10000,"${mod.replace(/"/g, '')}",'All Test Cases Master'!K2:K10000,"FAILED")` },
      { formula: `COUNTIFS('All Test Cases Master'!B2:B10000,"${mod.replace(/"/g, '')}",'All Test Cases Master'!K2:K10000,"BLOCKED")` },
      { formula: `SUMIFS('All Test Cases Master'!N2:N10000,'All Test Cases Master'!B2:B10000,"${mod.replace(/"/g, '')}")` },
    ])
  })
  applyStandardSheetChrome(modWs, 6)

  // 20. Execution History
  const histWs = wb.addWorksheet('Execution History')
  histWs.addRow(['Run Timestamp', 'Environment', 'Total', 'Executed', 'Passed', 'Failed', 'Blocked', 'Skipped', 'Pass Rate %'])
  const history = fs.existsSync(HISTORY_JSON_PATH) ? JSON.parse(fs.readFileSync(HISTORY_JSON_PATH, 'utf8')) : []
  for (const h of history) {
    histWs.addRow([h.runAt, h.environment, h.total, h.executed, h.passed, h.failed, h.blocked, h.skipped, h.passPercentage])
  }
  applyStandardSheetChrome(histWs, 9)

  // 21. Evidence & Artifacts
  const evWs = wb.addWorksheet('Evidence & Artifacts')
  evWs.addRow(['Artifact Relative Path', 'Size (KB)', 'Modified At'])
  const files = walkFilesRel(REPORTS_DIR, config.testingRoot)
  for (const f of files) {
    evWs.addRow([f.rel, Number(f.sizeKb), f.modified])
  }
  applyStandardSheetChrome(evWs, 3)

  const outFile = path.join(EXCEL_DIR, 'MASTER_SOFTWARE_TEST_REPORT.xlsx')
  await wb.xlsx.writeFile(outFile)
  console.log(`Excel report generated (${wb.worksheets.length} sheets): ${outFile}`)
  return outFile
}

if (require.main === module) {
  generateExcelReport().catch((err) => {
    console.error('Excel generation failed:', err)
    process.exit(1)
  })
}

module.exports = { generateExcelReport }
