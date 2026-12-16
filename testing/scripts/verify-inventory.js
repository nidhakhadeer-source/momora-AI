const fs = require('fs')
const path = require('path')
const { config } = require('../config/env')

const TESTS_DIR = path.join(config.testingRoot, 'tests')

const REQUIRED_MINIMUMS = {
  WEB: 80,
  AND: 80,
  API: 70,
  DB: 25,
  INT: 30,
  VAL: 30,
  AUTH: 20,
  SEC: 25,
  PERF: 15,
  ACC: 15,
  REL: 10,
}

const TOTAL_MINIMUM = 400

function walkTestFiles(dir) {
  const out = []
  if (!fs.existsSync(dir)) return out
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      out.push(...walkTestFiles(full))
    } else if (entry.isFile() && entry.name.endsWith('.test.js')) {
      out.push(full)
    }
  }
  return out
}

function scanInventory() {
  const files = walkTestFiles(TESTS_DIR)
  const idOccurrences = new Map()
  const byPrefix = {}
  const itRegex = /\bit\s*\(\s*(['"`])([A-Z]+-\d+)\b([^'"`]*)\1/g
  const helperIdRegex = /\btestId\s*:\s*(['"`])([A-Z]+-\d+)\1/g
  const tupleIdRegex = /\[\s*(['"`])([A-Z]+-\d+)\1\s*,/g

  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8')
    const rel = path.relative(config.testingRoot, file).replace(/\\/g, '/')
    for (const rx of [itRegex, helperIdRegex, tupleIdRegex]) {
      rx.lastIndex = 0
      let match
      while ((match = rx.exec(content)) !== null) {
        const testId = match[2]
        const prefix = testId.split('-')[0]
        if (!idOccurrences.has(testId)) {
          idOccurrences.set(testId, [])
          byPrefix[prefix] = (byPrefix[prefix] || 0) + 1
        }
        if (!idOccurrences.get(testId).includes(rel)) {
          idOccurrences.get(testId).push(rel)
        }
      }
    }
  }

  const duplicates = []
  for (const [id, locs] of idOccurrences.entries()) {
    if (locs.length > 1) duplicates.push({ id, files: locs })
  }

  return {
    totalUnique: idOccurrences.size,
    byPrefix,
    duplicates,
    filesCount: files.length,
  }
}

function main() {
  const result = scanInventory()
  let passed = true

  console.log('\n==============================================================')
  console.log('MOMORA AI TEST INVENTORY & COVERAGE VERIFICATION')
  console.log('==============================================================')
  console.log(`Test files scanned : ${result.filesCount}`)
  console.log(`Total unique cases : ${result.totalUnique} (minimum required: ${TOTAL_MINIMUM})`)
  console.log('\nCategory Breakdown:')

  for (const [prefix, min] of Object.entries(REQUIRED_MINIMUMS)) {
    const actual = result.byPrefix[prefix] || 0
    const ok = actual >= min
    if (!ok) passed = false
    console.log(`  [${ok ? 'PASS' : 'FAIL'}] ${prefix.padEnd(5)} : ${String(actual).padStart(3)} / ${String(min).padStart(3)} required`)
  }

  const extraPrefixes = Object.keys(result.byPrefix).filter((p) => !Object.prototype.hasOwnProperty.call(REQUIRED_MINIMUMS, p))
  for (const p of extraPrefixes) {
    console.log(`  [INFO] ${p.padEnd(5)} : ${String(result.byPrefix[p]).padStart(3)} (bonus coverage)`)
  }

  if (result.totalUnique < TOTAL_MINIMUM) passed = false

  if (result.duplicates.length > 0) {
    passed = false
    console.log('\nDuplicate Test IDs Detected:')
    for (const d of result.duplicates) {
      console.log(`  - ${d.id}: ${d.files.join(', ')}`)
    }
  }

  console.log('==============================================================\n')
  process.exit(passed ? 0 : 1)
}

if (require.main === module) {
  main()
}

module.exports = { scanInventory, REQUIRED_MINIMUMS, TOTAL_MINIMUM }
