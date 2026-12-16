const mysql = require('mysql2/promise')
const { config, assertIsolatedTestEnvironment } = require('../config/env')

let pool = null

function getPool() {
  assertIsolatedTestEnvironment()
  if (!pool) {
    pool = mysql.createPool({
      host: config.db.host,
      port: config.db.port,
      user: config.db.user,
      password: config.db.password,
      database: config.db.database,
      waitForConnections: true,
      connectionLimit: 10,
      timezone: 'Z',
    })
  }
  return pool
}

async function query(sql, params = []) {
  const [rows] = await getPool().execute(sql, params)
  return rows
}

async function closePool() {
  if (pool) {
    await pool.end()
    pool = null
  }
}

module.exports = { getPool, query, closePool }
