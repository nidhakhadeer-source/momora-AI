const axios = require('axios')
const { config } = require('../config/env')
const { writeJsonEvidence } = require('./result-collector')

const tokenCache = new Map()

function createClient(tokenOrUrl = config.apiBaseUrl) {
  const isUrl = typeof tokenOrUrl === 'string' && /^https?:\/\//i.test(tokenOrUrl)
  const baseURL = isUrl ? tokenOrUrl.replace(/\/+$/, '') : config.apiBaseUrl.replace(/\/+$/, '')
  const headers = !isUrl && tokenOrUrl && typeof tokenOrUrl === 'string'
    ? { Authorization: `Bearer ${tokenOrUrl}` }
    : {}

  const instance = axios.create({
    baseURL,
    headers,
    timeout: config.testTimeout,
    validateStatus: () => true,
  })
  return instance
}

const http = createClient()

async function loginRole(roleKey, forceFresh = false) {
  if (!forceFresh && tokenCache.has(roleKey)) {
    return tokenCache.get(roleKey)
  }
  const acc = config.accounts[roleKey]
  if (!acc) throw new Error(`Unknown synthetic role account: ${roleKey}`)
  const res = await http.post('auth/login.php', {
    email: acc.email,
    password: acc.password,
    role: acc.role,
  })
  if (res.status !== 200 || !res.data || !res.data.token) {
    throw new Error(`Synthetic login failed for ${roleKey} (${res.status}): ${JSON.stringify(res.data)}`)
  }
  const session = {
    token: res.data.token,
    user: res.data.user,
    headers: {
      Authorization: `Bearer ${res.data.token}`,
    },
  }
  tokenCache.set(roleKey, session)
  return session
}

function clearTokenCache() {
  tokenCache.clear()
}

function saveApiEvidence(testId, response) {
  return writeJsonEvidence(`${testId}-response.json`, {
    status: response.status,
    headers: response.headers,
    data: response.data,
  })
}

module.exports = {
  http,
  createClient,
  loginRole,
  clearTokenCache,
  saveApiEvidence,
}
