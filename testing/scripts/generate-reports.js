const { writeMasterConsolidatedJson } = require('../utilities/result-collector')
const { generateExcelReport } = require('./generate-excel-report')
const { generateHtmlReport } = require('./generate-html-report')

async function main() {
  const master = writeMasterConsolidatedJson()
  await generateExcelReport()
  await generateHtmlReport()
  console.log(
    `Reports generated cleanly: Total=${master.totals.total}, Passed=${master.totals.passed}, Failed=${master.totals.failed}, Blocked=${master.totals.blocked}`,
  )
}

main().catch((err) => {
  console.error('Report generation failed:', err)
  process.exit(1)
})
