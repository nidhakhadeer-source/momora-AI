const { createClient, loginRole } = require('../../utilities/api-client')

describe('Authentication & Role-Based Access Control Matrix (AUTH-001..AUTH-022)', function () {
  this.timeout(90000)

  const protectedEndpointsByRole = [
    ['AUTH-001', 'Unauthenticated request to /dashboard/patient_dashboard.php fails with 401', 'get', '/dashboard/patient_dashboard.php'],
    ['AUTH-002', 'Unauthenticated request to /doctor/dashboard.php fails with 401', 'get', '/doctor/dashboard.php'],
    ['AUTH-003', 'Unauthenticated request to /admin/dashboard.php fails with 401', 'get', '/admin/dashboard.php'],
    ['AUTH-004', 'Unauthenticated request to /eprescription/issue.php fails with 401', 'post', '/eprescription/issue.php'],
    ['AUTH-005', 'Unauthenticated request to /eprescription/dispense.php fails with 401', 'post', '/eprescription/dispense.php'],
    ['AUTH-006', 'Unauthenticated request to /health/blood_pressure.php fails with 401', 'get', '/health/blood_pressure.php'],
  ]

  for (const [id, scenario, method, url] of protectedEndpointsByRole) {
    it(`${id}: ${scenario}`, async function () {
      recordCase(this, { testId: id, module: 'Unauthenticated Guard', platform: 'Backend' })
      const res = await createClient()[method](url, {})
      expect([401, 403]).to.include(res.status)
    })
  }

  it('AUTH-007: Patient token blocked from /doctor/dashboard.php with 403', async function () {
    recordCase(this, { testId: 'AUTH-007', module: 'Patient Isolation', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).get('/doctor/dashboard.php')
    expect(res.status).to.equal(403)
  })

  it('AUTH-008: Patient token blocked from /admin/dashboard.php with 403', async function () {
    recordCase(this, { testId: 'AUTH-008', module: 'Patient Isolation', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).get('/admin/dashboard.php')
    expect(res.status).to.equal(403)
  })

  it('AUTH-009: Patient token blocked from issuing E-Prescriptions (/eprescription/issue.php)', async function () {
    recordCase(this, { testId: 'AUTH-009', module: 'Patient Isolation', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).post('/eprescription/issue.php', { diagnosis: 'Forb', items: [] })
    expect([401, 403]).to.include(res.status)
  })

  it('AUTH-010: Patient token blocked from Admin Pharmacy Verification (/eprescription/verify.php)', async function () {
    recordCase(this, { testId: 'AUTH-010', module: 'Patient Isolation', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).post('/eprescription/verify.php', { verification_code: 'QA-RX-2026' })
    expect([401, 403]).to.include(res.status)
  })

  it('AUTH-011: Doctor token blocked from /admin/doctors.php with 403', async function () {
    recordCase(this, { testId: 'AUTH-011', module: 'Doctor Isolation', platform: 'Backend' })
    const { token } = await loginRole('doctor')
    const res = await createClient(token).get('/admin/doctors.php')
    expect(res.status).to.equal(403)
  })

  it('AUTH-012: Doctor token blocked from /admin/settings.php with 403', async function () {
    recordCase(this, { testId: 'AUTH-012', module: 'Doctor Isolation', platform: 'Backend' })
    const { token } = await loginRole('doctor')
    const res = await createClient(token).get('/admin/settings.php')
    expect(res.status).to.equal(403)
  })

  it('AUTH-013: Doctor token blocked from Dispensing E-Prescriptions (/eprescription/dispense.php)', async function () {
    recordCase(this, { testId: 'AUTH-013', module: 'Doctor Isolation', platform: 'Backend' })
    const { token } = await loginRole('doctor')
    const res = await createClient(token).post('/eprescription/dispense.php', { verification_code: 'QA-RX-2026', pharmacy_name: 'Self' })
    expect([401, 403]).to.include(res.status)
  })

  it('AUTH-014: Doctor token blocked from Patient personal BP submission endpoint (/health/blood_pressure.php)', async function () {
    recordCase(this, { testId: 'AUTH-014', module: 'Doctor Isolation', platform: 'Backend' })
    const { token } = await loginRole('doctor')
    const res = await createClient(token).post('/health/blood_pressure.php', { systolic: 120, diastolic: 80 })
    expect(res.status).to.equal(403)
  })

  it('AUTH-015: Admin token blocked from /doctor/availability.php POST with 403', async function () {
    recordCase(this, { testId: 'AUTH-015', module: 'Admin Role Scoping', platform: 'Backend' })
    const { token } = await loginRole('admin')
    const res = await createClient(token).post('/doctor/availability.php', { weeklyHours: [] })
    expect(res.status).to.equal(403)
  })

  it('AUTH-016: Admin token blocked from issuing clinical prescription (/eprescription/issue.php)', async function () {
    recordCase(this, { testId: 'AUTH-016', module: 'Admin Role Scoping', platform: 'Backend' })
    const { token } = await loginRole('admin')
    const res = await createClient(token).post('/eprescription/issue.php', { patient_id: 1, diagnosis: 'Test' })
    expect(res.status).to.equal(403)
  })

  it('AUTH-017: Doctor 2 cannot view unassigned Patient 1 monitoring data (BOLA/IDOR check)', async function () {
    recordCase(this, { testId: 'AUTH-017', module: 'IDOR/BOLA Protection', platform: 'Backend' })
    const { token } = await loginRole('doctor2')
    const res = await createClient(token).get('/doctor/patient_monitoring.php?patient_id=1')
    expect([403, 404]).to.include(res.status)
  })

  it('AUTH-018: Patient 2 cannot cancel Patient 1 appointment (ownership check)', async function () {
    recordCase(this, { testId: 'AUTH-018', module: 'IDOR/BOLA Protection', platform: 'Backend' })
    const { token } = await loginRole('patient2')
    const res = await createClient(token).post('/appointments/appointment_cancel.php', { appointment_id: 1 })
    expect([403, 404]).to.include(res.status)
  })

  it('AUTH-019: Tampered random Bearer token is rejected with 401 across endpoints', async function () {
    recordCase(this, { testId: 'AUTH-019', module: 'Token Verification', platform: 'Backend' })
    const res = await createClient('tampered-invalid-token-000111222').get('/profile/profile_fetch.php')
    expect(res.status).to.equal(401)
  })

  it('AUTH-020: Malformed Authorization scheme (Basic instead of Bearer) is rejected with 401', async function () {
    recordCase(this, { testId: 'AUTH-020', module: 'Header Format', platform: 'Backend' })
    const res = await createClient().get('/profile/profile_fetch.php', { headers: { Authorization: 'Basic dXNlcjpwYXNz' } })
    expect(res.status).to.equal(401)
  })

  it('AUTH-021: Logged-in token supports valid profile fetch immediately after login', async function () {
    recordCase(this, { testId: 'AUTH-021', module: 'Token Lifecycle', platform: 'Backend' })
    const { token } = await loginRole('patient', true)
    const res = await createClient(token).get('/profile/profile_fetch.php')
    expect(res.status).to.equal(200)
  })

  it('AUTH-022: Admin session audit endpoint requires strict admin privilege', async function () {
    recordCase(this, { testId: 'AUTH-022', module: 'Admin Audit Guard', platform: 'Backend' })
    const doc = await loginRole('doctor')
    const pat = await loginRole('patient')
    const r1 = await createClient(doc.token).get('/admin/audit.php')
    const r2 = await createClient(pat.token).get('/admin/audit.php')
    expect(r1.status).to.equal(403)
    expect(r2.status).to.equal(403)
  })
})
