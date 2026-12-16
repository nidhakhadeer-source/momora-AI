const fs = require('fs')
const path = require('path')
const { spawn } = require('child_process')
const axios = require('axios')
const { config } = require('../config/env')

function copyDirRecursive(src, dest, skipDirs = new Set(['.git', 'node_modules', '.venv'])) {
  fs.mkdirSync(dest, { recursive: true })
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (skipDirs.has(entry.name)) continue
    const s = path.join(src, entry.name)
    const d = path.join(dest, entry.name)
    if (entry.isDirectory()) {
      copyDirRecursive(s, d, skipDirs)
    } else {
      fs.copyFileSync(s, d)
    }
  }
}

function resolvePhpSourceDir() {
  if (fs.existsSync(config.phpSourceDir) && fs.existsSync(path.join(config.phpSourceDir, 'config', 'config.php'))) {
    return config.phpSourceDir
  }
  const fallback = path.join(config.workspaceRoot, 'backend', 'php-api')
  if (fs.existsSync(fallback)) return fallback
  throw new Error('Cannot locate PHP backend source directory.')
}

function stageTestBackend() {
  const srcDir = resolvePhpSourceDir()
  const tmpDir = path.join(config.testingRoot, '.tmp-backend')
  fs.rmSync(tmpDir, { recursive: true, force: true })
  copyDirRecursive(srcDir, tmpDir)

  // Patch ONLY database connection settings in the isolated staged copy so tests hit momora_ai_test
  const cfgPath = path.join(tmpDir, 'config', 'config.php')
  let cfgText = fs.readFileSync(cfgPath, 'utf8')
  cfgText = cfgText
    .replace(/\$dbHost\s*=\s*['"][^'"]*['"];/, `$dbHost = getenv('TEST_DB_HOST') ?: '${config.db.host}';`)
    .replace(/\$dbName\s*=\s*['"][^'"]*['"];/, `$dbName = getenv('TEST_DB_NAME') ?: '${config.db.database}';`)
    .replace(/\$dbUser\s*=\s*['"][^'"]*['"];/, `$dbUser = getenv('TEST_DB_USER') ?: '${config.db.user}';`)
    .replace(/\$dbPass\s*=\s*['"][^'"]*['"];/, `$dbPass = getenv('TEST_DB_PASSWORD') !== false ? getenv('TEST_DB_PASSWORD') : '${config.db.password}';`)
    .replace(
      /mysql:host=\$dbHost;dbname=\$dbName;charset=utf8mb4/,
      `mysql:host=$dbHost;port=${config.db.port};dbname=$dbName;charset=utf8mb4`,
    )
  fs.writeFileSync(cfgPath, cfgText, 'utf8')

  // Write router.php so PHP built-in server maps both /<endpoint> and /momora-AI/<endpoint>
  const routerCode = `<?php
$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$uri = preg_replace('#^/momora-AI/#', '/', $uri);
$_SERVER['SCRIPT_NAME'] = $uri;
$file = __DIR__ . $uri;
if ($uri !== '/' && is_file($file)) {
    if (pathinfo($file, PATHINFO_EXTENSION) === 'php') {
        chdir(dirname($file));
        require $file;
        return true;
    }
    return false;
}
http_response_code(404);
header('Content-Type: application/json');
echo json_encode(['success' => false, 'message' => 'Not found: ' . $uri]);
`
  fs.writeFileSync(path.join(tmpDir, 'router.php'), routerCode, 'utf8')
  return tmpDir
}

async function waitForHttp(url, timeoutMs = 20000) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    try {
      const res = await axios.get(url, { timeout: 1500, validateStatus: () => true })
      if (res.status < 500 || res.status === 401 || res.status === 404) return true
    } catch {}
    await new Promise((r) => setTimeout(r, 300))
  }
  throw new Error(`Timed out waiting for service at ${url}`)
}

async function startIsolatedPhpServer() {
  const tmpDir = stageTestBackend()
  const u = new URL(config.apiBaseUrl)
  const hostPort = `${u.hostname}:${u.port || 8090}`

  // If already responding on port, reuse carefully only if /auth/login.php returns JSON
  try {
    const probe = await axios.get(`${config.apiBaseUrl}/auth/login.php`, { timeout: 1000, validateStatus: () => true })
    if (probe.status === 405) {
      return { reused: true, stop: async () => {} }
    }
  } catch {}

  const child = spawn(config.phpBin, ['-S', hostPort, '-t', tmpDir, path.join(tmpDir, 'router.php')], {
    env: {
      ...process.env,
      TEST_DB_HOST: config.db.host,
      TEST_DB_NAME: config.db.database,
      TEST_DB_USER: config.db.user,
      TEST_DB_PASSWORD: config.db.password,
      FCM_SERVICE_ACCOUNT_PATH: path.join(tmpDir, 'nonexistent_fcm_sandbox.json'),
    },
    stdio: 'ignore',
  })

  await waitForHttp(`${config.apiBaseUrl}/auth/login.php`, 15000)
  return {
    reused: false,
    stop: async () => {
      try { child.kill() } catch {}
    },
  }
}

async function startIsolatedWebServer() {
  try {
    const probe = await axios.get(`${config.webBaseUrl}/`, { timeout: 1000, validateStatus: () => true })
    if (probe.status === 200) {
      return { reused: true, stop: async () => {} }
    }
  } catch {}

  const u = new URL(config.webBaseUrl)
  const port = u.port || '5175'
  const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm'
  const child = spawn(npmCmd, ['run', 'dev', '--', '--host', u.hostname, '--port', String(port), '--strictPort'], {
    cwd: config.webSourceDir,
    shell: process.platform === 'win32',
    env: {
      ...process.env,
      VITE_API_TARGET_URL: config.apiBaseUrl,
    },
    stdio: 'ignore',
  })

  await waitForHttp(`${config.webBaseUrl}/`, 25000)
  return {
    reused: false,
    stop: async () => {
      try {
        if (process.platform === 'win32' && child.pid) {
          spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' })
        } else {
          child.kill()
        }
      } catch {}
    },
  }
}

async function startAppiumServer() {
  try {
    const probe = await axios.get(`${config.appiumServerUrl}/status`, { timeout: 1000 })
    if (probe.status === 200) return { reused: true, stop: async () => {} }
  } catch {}

  const npxCmd = process.platform === 'win32' ? 'npx.cmd' : 'npx'
  const child = spawn(npxCmd, ['appium', '--port', '4723', '--address', '127.0.0.1', '--relaxed-security'], {
    cwd: config.testingRoot,
    shell: process.platform === 'win32',
    env: {
      ...process.env,
      APPIUM_HOME: path.join(config.testingRoot, '.appium'),
      ANDROID_HOME: process.env.ANDROID_HOME || path.join(process.env.LOCALAPPDATA || '', 'Android', 'Sdk'),
    },
    stdio: 'ignore',
  })

  await waitForHttp(`${config.appiumServerUrl}/status`, 25000)
  return {
    reused: false,
    stop: async () => {
      try {
        if (process.platform === 'win32' && child.pid) {
          spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' })
        } else {
          child.kill()
        }
      } catch {}
    },
  }
}

module.exports = {
  stageTestBackend,
  startIsolatedPhpServer,
  startIsolatedWebServer,
  startAppiumServer,
  waitForHttp,
}
