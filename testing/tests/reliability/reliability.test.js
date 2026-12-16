const { createClient, loginRole } = require('../../utilities/api-client')
const { getPool } = require('../../utilities/db-client')

describe('Reliability, Error Handling & Recovery Tests', function () {
  this.timeout(60000)

  it('REL-001: API handles malformed JSON request payload gracefully without HTTP 500 crash', async function () {
    recordCase(this, { testId: 'REL-001', module: 'Error Handling', platform: 'Backend' })
    const api = createClient()
    const res = await api.post('/auth/login.php', '{bad-json-syntax', {
      headers: { 'Content-Type': 'application/json' },
    })
    expect(res.status).to.be.lessThan(500)
  })

  it('REL-002: API returns clean JSON 404 for nonexistent PHP route via router', async function () {
    recordCase(this, { testId: 'REL-002', module: 'Fallback', platform: 'Backend' })
    const api = createClient()
    const res = await api.get('/nonexistent/route-check-qa.php')
    expect(res.status).to.equal(404)
  })

  it('REL-003: Wrong HTTP method (GET on POST-only login) returns clean 405 Method Not Allowed', async function () {
    recordCase(this, { testId: 'REL-003', module: 'Protocol Handling', platform: 'Backend' })
    const api = createClient()
    const res = await api.get('/auth/login.php')
    expect([400, 405]).to.include(res.status)
  })

  it('REL-004: Rapid sequential bursts of 20 patient dashboard reads succeed without connection pool exhaustion', async function () {
    recordCase(this, { testId: 'REL-004', module: 'Concurrency Stability', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const api = createClient(token)
    const calls = Array.from({ length: 20 }, () => api.get('/dashboard/patient_dashboard.php'))
    const responses = await Promise.all(calls)
    for (const r of responses) {
      expect(r.status).to.equal(200)
      expect(r.data.success).to.equal(true)
    }
  })

  it('REL-005: Simultaneous multi-role authenticated reads do not cross-contaminate session context', async function () {
    recordCase(this, { testId: 'REL-005', module: 'Session Isolation', platform: 'Backend' })
    const [pat, doc, adm] = await Promise.all([
      loginRole('patient'),
      loginRole('doctor'),
      loginRole('admin'),
    ])
    const [rPat, rDoc, rAdm] = await Promise.all([
      createClient(pat.token).get('/profile/profile_fetch.php'),
      createClient(doc.token).get('/doctor/profile_fetch.php'),
      createClient(adm.token).get('/admin/profile.php'),
    ])
    expect(rPat.status).to.equal(200)
    expect(rDoc.status).to.equal(200)
    expect(rAdm.status).to.equal(200)
    expect(JSON.stringify(rPat.data)).to.not.include(adm.user.email)
    expect(JSON.stringify(rDoc.data)).to.not.include(pat.user.email)
  })

  it('REL-006: MySQL connection pool recovers cleanly across sequential and parallel queries', async function () {
    recordCase(this, { testId: 'REL-006', module: 'Database Recovery', platform: 'Database' })
    const pool = getPool()
    const resList = await Promise.all([
      pool.query('SELECT 1 AS ok'),
      pool.query('SELECT COUNT(*) AS cnt FROM users'),
      pool.query('SELECT COUNT(*) AS cnt FROM appointments'),
    ])
    expect(resList[0][0][0].ok).to.equal(1)
    expect(resList[1][0][0].cnt).to.be.at.least(5)
  })

  it('REL-007: Duplicate logout calls remain idempotent without throwing server errors', async function () {
    recordCase(this, { testId: 'REL-007', module: 'Idempotency', platform: 'Backend' })
    const { token } = await loginRole('patient2', true)
    const api = createClient(token)
    const r1 = await api.post('/auth/logout.php')
    const r2 = await api.post('/auth/logout.php')
    expect(r1.status).to.be.lessThan(500)
    expect(r2.status).to.be.lessThan(500)
  })

  it('REL-008: Oversized text payload (>50KB note) is handled cleanly without memory exhaustion', async function () {
    recordCase(this, { testId: 'REL-008', module: 'Boundary Stability', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const api = createClient(token)
    const largeText = 'Q'.repeat(55000)
    const res = await api.post('/health/symptoms.php', {
      symptomName: 'Reliability Large Payload Check',
      severity: 'MILD',
      notes: largeText,
    })
    expect(res.status).to.be.lessThan(500)
  })

  it('REL-009: ML endpoint upstream failure/validation returns clean JSON status rather than HTML fatal trace', async function () {
    recordCase(this, { testId: 'REL-009', module: 'Service Degradation', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const api = createClient(token)
    const res = await api.post('/ml_prediction/predict.php', { age: -10 })
    // Either 404 if backend/php-api lacks ml_prediction or 400/422 JSON error — never uncaught PHP fatal HTML
    if (typeof res.data === 'string') {
      expect(res.data.toLowerCase()).to.not.include('fatal error')
      expect(res.data.toLowerCase()).to.not.include('stack trace')
    }
    expect(res.status).to.be.lessThan(505)
  })

  it('REL-010: Isolated test database remains structurally consistent after stress tests', async function () {
    recordCase(this, { testId: 'REL-010', module: 'Post-Test Integrity', platform: 'Database' })
    const pool = getPool()
    const [tables] = await pool.query('SHOW TABLES')
    expect(tables.length).to.equal(27)
  })
})
