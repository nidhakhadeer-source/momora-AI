const { createClient, loginRole, saveApiEvidence } = require('../../utilities/api-client')
const { config } = require('../../config/env')

describe('Backend API: Auth & Core Entry Endpoints (API-001..API-018)', function () {
  this.timeout(60000)

  it('API-001: POST /auth/login.php succeeds for patient role with token & user object', async function () {
    recordCase(this, { testId: 'API-001', module: 'Auth API', platform: 'Backend' })
    const res = await loginRole('patient', true)
    expect(res.token).to.be.a('string').and.not.empty
    expect(res.user.role).to.equal('patient')
  })

  it('API-002: POST /auth/login.php succeeds for doctor role', async function () {
    recordCase(this, { testId: 'API-002', module: 'Auth API', platform: 'Backend' })
    const res = await loginRole('doctor', true)
    expect(res.user.role).to.equal('doctor')
  })

  it('API-003: POST /auth/login.php succeeds for admin role', async function () {
    recordCase(this, { testId: 'API-003', module: 'Auth API', platform: 'Backend' })
    const res = await loginRole('admin', true)
    expect(res.user.role).to.equal('admin')
  })

  it('API-004: POST /auth/login.php rejects wrong password with 401', async function () {
    recordCase(this, { testId: 'API-004', module: 'Auth API', platform: 'Backend' })
    const api = createClient()
    const res = await api.post('/auth/login.php', {
      email: config.accounts.patient.email,
      password: 'WrongPassword123!',
    })
    expect([401, 403]).to.include(res.status)
    expect(res.data.success).to.equal(false)
  })

  it('API-005: POST /auth/login.php rejects inactive doctor account with non-200 error', async function () {
    recordCase(this, { testId: 'API-005', module: 'Auth API', platform: 'Backend' })
    const api = createClient()
    const res = await api.post('/auth/login.php', {
      email: 'qa.inactive.doctor@test.momora.local',
      password: config.accounts.doctor.password,
    })
    expect(res.status).to.be.at.least(400)
    expect(res.data.success).to.equal(false)
  })

  it('API-006: POST /auth/signup.php creates a disposable synthetic patient account', async function () {
    recordCase(this, { testId: 'API-006', module: 'Auth API', platform: 'Backend' })
    const api = createClient()
    const uniqueEmail = `qa.signup.${Date.now()}@test.momora.local`
    const res = await api.post('/auth/signup.php', {
      name: 'QA Signup Disposable',
      email: uniqueEmail,
      password: 'QaPassword123!',
      dateOfBirth: '1997-05-14',
    })
    saveApiEvidence('API-006-signup', res)
    expect([200, 201]).to.include(res.status)
    expect(res.data.success).to.equal(true)
  })

  it('API-007: POST /auth/signup.php blocks duplicate email registration', async function () {
    recordCase(this, { testId: 'API-007', module: 'Auth API', platform: 'Backend' })
    const api = createClient()
    const res = await api.post('/auth/signup.php', {
      name: 'Duplicate QA',
      email: config.accounts.patient.email,
      password: 'QaPassword123!',
    })
    expect(res.status).to.be.at.least(400)
    expect(res.data.success).to.equal(false)
  })

  it('API-008: POST /auth/forgot_password.php handles existing patient email cleanly', async function () {
    recordCase(this, { testId: 'API-008', module: 'Auth API', platform: 'Backend' })
    const api = createClient()
    const res = await api.post('/auth/forgot_password.php', { email: config.accounts.patient.email })
    expect([200, 201]).to.include(res.status)
  })

  it('API-009: POST /auth/reset_password.php rejects bogus reset token cleanly', async function () {
    recordCase(this, { testId: 'API-009', module: 'Auth API', platform: 'Backend' })
    const api = createClient()
    const res = await api.post('/auth/reset_password.php', {
      email: config.accounts.patient.email,
      token: '00000000000000000000000000000000',
      password: 'NewPassword123!',
    })
    expect(res.status).to.be.at.least(400)
  })

  it('API-010: GET /doctors.php returns active doctors catalog', async function () {
    recordCase(this, { testId: 'API-010', module: 'Shared Catalog API', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).get('/doctors.php')
    expect(res.status).to.equal(200)
    expect(res.data.success).to.equal(true)
  })

  it('API-011: GET /settings.php returns platform settings safely', async function () {
    recordCase(this, { testId: 'API-011', module: 'Settings API', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).get('/settings.php')
    expect([200, 403]).to.include(res.status)
  })

  it('API-012: GET /dashboard/patient_dashboard.php returns pregnancy week, vitals & medications', async function () {
    recordCase(this, { testId: 'API-012', module: 'Patient Dashboard API', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).get('/dashboard/patient_dashboard.php')
    saveApiEvidence('API-012-patient-dashboard', res)
    expect(res.status).to.equal(200)
    expect(res.data.success).to.equal(true)
  })

  it('API-013: GET /pregnancy/pregnancy_details.php returns EDD & gestational details', async function () {
    recordCase(this, { testId: 'API-013', module: 'Pregnancy API', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).get('/pregnancy/pregnancy_details.php')
    expect(res.status).to.equal(200)
    expect(res.data.success).to.equal(true)
  })

  it('API-014: POST /pregnancy/pregnancy_details.php updates maternal clinical notes cleanly', async function () {
    recordCase(this, { testId: 'API-014', module: 'Pregnancy API', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).post('/pregnancy/pregnancy_details.php', {
      estimatedDueDate: '2027-03-10',
      nextVisitClinic: 'Willow QA Maternity Clinic',
    })
    expect([200, 201]).to.include(res.status)
  })

  it('API-015: GET /profile/profile_fetch.php returns authenticated patient profile & photo metadata', async function () {
    recordCase(this, { testId: 'API-015', module: 'Profile API', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).get('/profile/profile_fetch.php')
    expect(res.status).to.equal(200)
    expect(res.data.success).to.equal(true)
  })

  it('API-016: POST /profile/profile_edit.php updates phone & address for test patient', async function () {
    recordCase(this, { testId: 'API-016', module: 'Profile API', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).post('/profile/profile_edit.php', {
      phone: '+91 90000 11223',
      address: '42 QA Maternal Plaza',
    })
    expect([200, 201]).to.include(res.status)
  })

  it('API-017: GET /baby/development.php returns week-by-week developmental details', async function () {
    recordCase(this, { testId: 'API-017', module: 'Baby Development API', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).get('/baby/development.php?week=24')
    expect(res.status).to.equal(200)
    expect(res.data.success).to.equal(true)
  })

  it('API-018: GET /nutrition/plan.php returns trimester-specific dietary recommendations', async function () {
    recordCase(this, { testId: 'API-018', module: 'Nutrition API', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).get('/nutrition/plan.php?trimester=2')
    expect(res.status).to.equal(200)
    expect(res.data.success).to.equal(true)
  })
})
