const fs = require('fs')
const path = require('path')
const { config, assertIsolatedTestEnvironment } = require('../config/env')
const { seedDatabase } = require('./seed')

async function cleanup() {
  assertIsolatedTestEnvironment()
  await seedDatabase()

  // Remove transient test uploads staged inside .tmp-backend
  const tmpUploads = path.join(config.testingRoot, '.tmp-backend', 'uploads', 'reports')
  if (fs.existsSync(tmpUploads)) {
    for (const file of fs.readdirSync(tmpUploads)) {
      if (file.startsWith('qa_') || file.includes('test_')) {
        fs.unlinkSync(path.join(tmpUploads, file))
      }
    }
  }
  console.log('[cleanup] Restored clean synthetic test baseline and removed temporary test artifacts.')
}

if (require.main === module) {
  cleanup().catch((err) => {
    console.error('[cleanup] Failed:', err.message)
    process.exit(1)
  })
}

module.exports = { cleanup }
