const fs = require('fs')
const path = require('path')
const mysql = require('mysql2/promise')
const { config, assertIsolatedTestEnvironment } = require('../config/env')
const { ensureReportDirs } = require('../utilities/result-collector')
const { stageTestBackend } = require('./service-manager')
const { seedDatabase } = require('./seed')

async function setup() {
  assertIsolatedTestEnvironment()

  const envFile = path.join(config.testingRoot, '.env')
  const exampleFile = path.join(config.testingRoot, '.env.example')
  if (!fs.existsSync(envFile) && fs.existsSync(exampleFile)) {
    fs.copyFileSync(exampleFile, envFile)
    console.log('[setup] Created .env from .env.example')
  }

  ensureReportDirs()

  const schemaPath = path.join(config.testingRoot, 'config', 'test-schema.sql')
  if (!fs.existsSync(schemaPath)) {
    throw new Error(`Missing schema file at ${schemaPath}`)
  }

  let schemaSql = fs.readFileSync(schemaPath, 'utf8')
  // Strip AUTO_INCREMENT offsets so synthetic IDs always start deterministically from 1
  schemaSql = schemaSql.replace(/\sAUTO_INCREMENT=\d+/g, '')
  // Strip MariaDB-only CHECK (json_valid(...)) for compatibility across MariaDB & MySQL 8.0
  schemaSql = schemaSql.replace(/\sCHECK\s*\(json_valid\(`[^`]+`\)\)/gi, '')

  const conn = await mysql.createConnection({
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
    multipleStatements: true,
  })

  try {
    await conn.query(`CREATE DATABASE IF NOT EXISTS \`${config.db.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`)
    await conn.query(`USE \`${config.db.database}\``)
    await conn.query(schemaSql)
    console.log(`[setup] Imported clean schema into isolated database "${config.db.database}"`)
  } finally {
    await conn.end()
  }

  await seedDatabase()
  stageTestBackend()
  console.log('[setup] Complete.')
}

if (require.main === module) {
  setup().catch((err) => {
    console.error('[setup] Failed:', err.message)
    process.exit(1)
  })
}

module.exports = { setup }
