const fs = require('fs')
const path = require('path')
const dotenv = require('dotenv')

const TESTING_ROOT = path.resolve(__dirname, '..')
const WORKSPACE_ROOT = path.resolve(TESTING_ROOT, '..')

const envPath = path.join(TESTING_ROOT, '.env')
if (fs.existsSync(envPath)) {
  dotenv.config({ path: envPath })
} else {
  dotenv.config({ path: path.join(TESTING_ROOT, '.env.example') })
}

const config = {
  testingRoot: TESTING_ROOT,
  workspaceRoot: WORKSPACE_ROOT,
  webBaseUrl: (process.env.WEB_BASE_URL || 'http://127.0.0.1:5175').replace(/\/+$/, ''),
  apiBaseUrl: (process.env.API_BASE_URL || 'http://127.0.0.1:8090').replace(/\/+$/, ''),
  phpSourceDir: path.resolve(TESTING_ROOT, process.env.PHP_SOURCE_DIR || 'C:/xamp/htdocs/momora-AI'),
  webSourceDir: path.resolve(TESTING_ROOT, process.env.WEB_SOURCE_DIR || '../web-app'),
  androidSourceDir: path.resolve(TESTING_ROOT, process.env.ANDROID_SOURCE_DIR || '../app'),
  androidAppPath: path.resolve(TESTING_ROOT, process.env.ANDROID_APP_PATH || '../app/build/outputs/apk/debug/app-debug.apk'),
  androidPackage: process.env.ANDROID_PACKAGE || 'com.example.SIMATS',
  androidActivity: process.env.ANDROID_ACTIVITY || '.MainActivity',
  appiumServerUrl: process.env.APPIUM_SERVER_URL || 'http://127.0.0.1:4723',
  androidDeviceName: process.env.ANDROID_DEVICE_NAME || '7dc6ae6e',
  androidPlatformVersion: process.env.ANDROID_PLATFORM_VERSION || '16',

  accounts: {
    patient: {
      email: process.env.TEST_USER_EMAIL || 'qa.patient@test.momora.local',
      password: process.env.TEST_USER_PASSWORD || 'QaPassword123!',
      role: 'patient',
    },
    patient2: {
      email: process.env.TEST_USER2_EMAIL || 'qa.patient2@test.momora.local',
      password: process.env.TEST_USER2_PASSWORD || 'QaPassword123!',
      role: 'patient',
    },
    doctor: {
      email: process.env.TEST_DOCTOR_EMAIL || 'qa.doctor@test.momora.local',
      password: process.env.TEST_DOCTOR_PASSWORD || 'QaPassword123!',
      role: 'doctor',
    },
    doctor2: {
      email: process.env.TEST_DOCTOR2_EMAIL || 'qa.doctor2@test.momora.local',
      password: process.env.TEST_DOCTOR2_PASSWORD || 'QaPassword123!',
      role: 'doctor',
    },
    admin: {
      email: process.env.TEST_ADMIN_EMAIL || 'qa.admin@test.momora.local',
      password: process.env.TEST_ADMIN_PASSWORD || 'QaPassword123!',
      role: 'admin',
    },
  },

  db: {
    host: process.env.TEST_DB_HOST || '127.0.0.1',
    port: Number(process.env.TEST_DB_PORT || 3306),
    database: process.env.TEST_DB_NAME || 'momora_ai_test',
    user: process.env.TEST_DB_USER || 'root',
    password: process.env.TEST_DB_PASSWORD || '',
  },

  testTimeout: Number(process.env.TEST_TIMEOUT || 30000),
  browser: (process.env.BROWSER || 'chrome').toLowerCase(),
  headless: String(process.env.HEADLESS || 'true').toLowerCase() === 'true',
  phpBin: resolveBinary(process.env.PHP_BIN, 'php'),
  mysqlBin: resolveBinary(process.env.MYSQL_BIN, 'mysql'),
  mysqldumpBin: resolveBinary(process.env.MYSQLDUMP_BIN, 'mysqldump'),
  mlHealthUrl: process.env.ML_HEALTH_URL || 'http://127.0.0.1:8001/health',
  aiServiceUrl: process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000',
  runEnvironment: process.env.RUN_ENVIRONMENT || 'local',
}

function resolveBinary(configured, fallbackCmd) {
  if (!configured) return fallbackCmd
  if (process.platform !== 'win32' && /^[a-zA-Z]:/.test(configured)) {
    return fallbackCmd
  }
  if ((configured.includes('/') || configured.includes('\\')) && !fs.existsSync(configured)) {
    return fallbackCmd
  }
  return configured
}

function assertIsolatedTestEnvironment() {
  if (config.db.database === 'momora_ai' || config.db.database === 'momor_ai') {
    throw new Error(`SAFETY ABORT: Refusing to run tests against non-isolated database "${config.db.database}".`)
  }
  const forbiddenHosts = ['production', 'prod.', 'api.momora']
  for (const h of forbiddenHosts) {
    if (config.apiBaseUrl.includes(h) || config.webBaseUrl.includes(h)) {
      throw new Error(`SAFETY ABORT: Target URL "${config.apiBaseUrl}" appears to be production.`)
    }
  }
}

assertIsolatedTestEnvironment()

module.exports = { config, assertIsolatedTestEnvironment }
