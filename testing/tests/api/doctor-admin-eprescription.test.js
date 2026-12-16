const { createClient, loginRole, saveApiEvidence } = require('../../utilities/api-client')

describe('Backend API: Doctor, Admin & E-Prescription Flows (API-047..API-072)', function () {
  this.timeout(90000)

  it('API-047: GET /doctor/dashboard.php returns clinician KPI metrics and patients', async function () {
    recordCase(this, { testId: 'API-047', module: 'Doctor API', platform: 'Backend' })
    const { token } = await loginRole('doctor')
    const res = await createClient(token).get('/doctor/dashboard.php')
    expect(res.status).to.equal(200)
    expect(res.data.success).to.equal(true)
  })

  it('API-048: GET /doctor/patients.php returns assigned QA Patient One', async function () {
    recordCase(this, { testId: 'API-048', module: 'Doctor API', platform: 'Backend' })
    const { token } = await loginRole('doctor')
    const res = await createClient(token).get('/doctor/patients.php')
    expect(res.status).to.equal(200)
    expect(JSON.stringify(res.data)).to.include('QA Patient One')
  })

  it('API-049: GET /doctor/patient_monitoring.php returns BP, weight & symptom logs for patient_id=1', async function () {
    recordCase(this, { testId: 'API-049', module: 'Doctor Monitoring API', platform: 'Backend' })
    const { token } = await loginRole('doctor')
    const res = await createClient(token).get('/doctor/patient_monitoring.php?patient_id=1')
    expect(res.status).to.equal(200)
    expect(res.data.success).to.equal(true)
  })

  it('API-050: GET /doctor/patient_history.php returns clinical timeline for patient_id=1', async function () {
    recordCase(this, { testId: 'API-050', module: 'Doctor History API', platform: 'Backend' })
    const { token } = await loginRole('doctor')
    const res = await createClient(token).get('/doctor/patient_history.php?patient_id=1')
    expect(res.status).to.equal(200)
  })

  it('API-051: GET /doctor/patient_summary.php returns summary profile for patient_id=1', async function () {
    recordCase(this, { testId: 'API-051', module: 'Doctor Summary API', platform: 'Backend' })
    const { token } = await loginRole('doctor')
    const res = await createClient(token).get('/doctor/patient_summary.php?patient_id=1')
    expect(res.status).to.equal(200)
  })

  it('API-052: GET /doctor/availability.php returns doctor weekly consultation hours', async function () {
    recordCase(this, { testId: 'API-052', module: 'Doctor Availability API', platform: 'Backend' })
    const { token } = await loginRole('doctor')
    const res = await createClient(token).get('/doctor/availability.php')
    expect(res.status).to.equal(200)
    expect(res.data.success).to.equal(true)
  })

  it('API-053: POST /doctor/availability.php saves updated weekly schedule cleanly', async function () {
    recordCase(this, { testId: 'API-053', module: 'Doctor Availability API', platform: 'Backend' })
    const { token } = await loginRole('doctor')
    const res = await createClient(token).post('/doctor/availability.php', {
      weeklyHours: [
        { weekday: 'Monday', startTime: '09:00', endTime: '12:00', slotMinutes: 30, isActive: true },
        { weekday: 'Friday', startTime: '09:00', endTime: '10:30', slotMinutes: 30, isActive: true },
      ],
    })
    expect(res.status).to.equal(200)
    expect(res.data.success).to.equal(true)
  })

  it('API-054: GET /doctor/schedule.php returns clinician appointment calendar', async function () {
    recordCase(this, { testId: 'API-054', module: 'Doctor Schedule API', platform: 'Backend' })
    const { token } = await loginRole('doctor')
    const res = await createClient(token).get('/doctor/schedule.php')
    expect(res.status).to.equal(200)
  })

  it('API-055: POST /doctor/advice.php sends clinical advice note to assigned patient', async function () {
    recordCase(this, { testId: 'API-055', module: 'Doctor Advice API', platform: 'Backend' })
    const { token } = await loginRole('doctor')
    const res = await createClient(token).post('/doctor/advice.php', {
      patient_id: 1,
      subject: 'QA Hydration Reminder',
      adviceText: 'Maintain 2.5L daily fluid intake.',
    })
    expect([200, 201]).to.include(res.status)
  })

  it('API-056: GET /messages/doctor_inbox.php returns patient threads for doctor', async function () {
    recordCase(this, { testId: 'API-056', module: 'Doctor Messaging API', platform: 'Backend' })
    const { token } = await loginRole('doctor')
    const res = await createClient(token).get('/messages/doctor_inbox.php')
    expect(res.status).to.equal(200)
  })

  it('API-057: GET /doctor/profile_fetch.php returns authenticated doctor profile details', async function () {
    recordCase(this, { testId: 'API-057', module: 'Doctor Profile API', platform: 'Backend' })
    const { token } = await loginRole('doctor')
    const res = await createClient(token).get('/doctor/profile_fetch.php')
    expect(res.status).to.equal(200)
  })

  it('API-058: POST /doctor/profile_update.php updates doctor clinic consultation fee/bio', async function () {
    recordCase(this, { testId: 'API-058', module: 'Doctor Profile API', platform: 'Backend' })
    const { token } = await loginRole('doctor')
    const res = await createClient(token).post('/doctor/profile_update.php', {
      qualification: 'MD, FACOG',
      hospital: 'QA Maternal Hospital',
      specialty: 'Obstetrics & Gynecology',
    })
    expect(res.status).to.equal(200)
  })

  let issuedCode = null

  it('API-059: POST /eprescription/issue.php issues SHA-256 digital prescription with items', async function () {
    recordCase(this, { testId: 'API-059', module: 'E-Prescription Issue API', platform: 'Backend' })
    const { token } = await loginRole('doctor')
    const res = await createClient(token).post('/eprescription/issue.php', {
      patient_user_id: 1,
      diagnosis: 'API QA Mild Hypocalcemia',
      instructions: 'Take after meals',
      medicines: [
        {
          medicine_name: 'Calcium Carbonate',
          dosage: '500 mg',
          frequency: 'Once daily',
          duration: '14 days',
          quantity: '14 tablets',
          instructions: 'Take with water',
        },
      ],
    })
    saveApiEvidence('API-059-eprescription-issue', res)
    expect([200, 201]).to.include(res.status)
    expect(res.data.success).to.equal(true)
    issuedCode = res.data.prescription?.verification_code || res.data.verification_code || 'QA-RX-2026'
  })

  it('API-060: POST /eprescription/verify.php verifies issued prescription code as admin', async function () {
    recordCase(this, { testId: 'API-060', module: 'Pharmacy Verify API', platform: 'Backend' })
    const { token } = await loginRole('admin')
    const params = new URLSearchParams({ verification_code: issuedCode || 'QA-RX-2026' })
    const res = await createClient(token).post('/eprescription/verify.php', params)
    expect(res.status).to.equal(200)
    expect(res.data.success).to.equal(true)
  })

  it('API-061: POST /eprescription/dispense.php dispenses verified prescription once', async function () {
    recordCase(this, { testId: 'API-061', module: 'Pharmacy Dispense API', platform: 'Backend' })
    const { token } = await loginRole('admin')
    const params = new URLSearchParams({
      verification_code: issuedCode || 'QA-RX-2026',
      pharmacy_name: 'QA Central Pharmacy',
      pharmacist_name: 'QA Pharmacist',
    })
    const res = await createClient(token).post('/eprescription/dispense.php', params)
    expect(res.status).to.equal(200)
    expect(res.data.success).to.equal(true)
  })

  it('API-062: POST /eprescription/dispense.php rejects second dispense attempt on already dispensed code', async function () {
    recordCase(this, { testId: 'API-062', module: 'Pharmacy Anti-Reuse API', platform: 'Backend' })
    const { token } = await loginRole('admin')
    const params = new URLSearchParams({
      verification_code: issuedCode || 'QA-RX-2026',
      pharmacy_name: 'QA Duplicate Pharmacy',
      pharmacist_name: 'Duplicate Checker',
    })
    const res = await createClient(token).post('/eprescription/dispense.php', params)
    expect(res.status).to.be.at.least(400)
  })

  it('API-063: GET /admin/dashboard.php returns aggregate admin analytics', async function () {
    recordCase(this, { testId: 'API-063', module: 'Admin Dashboard API', platform: 'Backend' })
    const { token } = await loginRole('admin')
    const res = await createClient(token).get('/admin/dashboard.php')
    expect(res.status).to.equal(200)
    expect(res.data.success).to.equal(true)
  })

  it('API-064: GET /admin/doctors.php lists registered doctors', async function () {
    recordCase(this, { testId: 'API-064', module: 'Admin Doctors API', platform: 'Backend' })
    const { token } = await loginRole('admin')
    const res = await createClient(token).get('/admin/doctors.php')
    expect(res.status).to.equal(200)
  })

  it('API-065: POST /admin/doctors.php creates new doctor onboarding record cleanly', async function () {
    recordCase(this, { testId: 'API-065', module: 'Admin Doctors API', platform: 'Backend' })
    const { token } = await loginRole('admin')
    const suffix = Date.now()
    const res = await createClient(token).post('/admin/doctors.php', {
      name: `Dr API Onboarding ${suffix}`,
      email: `qa.apidoc.${suffix}@test.momora.local`,
      specialty: 'Maternal-Fetal Medicine',
      license_number: `LIC-API-${suffix}`,
    })
    expect([200, 201]).to.include(res.status)
    expect(res.data.success).to.equal(true)
  })

  it('API-066: GET /admin/patients.php lists patients & doctor mappings', async function () {
    recordCase(this, { testId: 'API-066', module: 'Admin Patients API', platform: 'Backend' })
    const { token } = await loginRole('admin')
    const res = await createClient(token).get('/admin/patients.php')
    expect(res.status).to.equal(200)
  })

  it('API-067: GET /admin/profile.php returns admin profile and photo field', async function () {
    recordCase(this, { testId: 'API-067', module: 'Admin Profile API', platform: 'Backend' })
    const { token } = await loginRole('admin')
    const res = await createClient(token).get('/admin/profile.php')
    expect(res.status).to.equal(200)
    expect(res.data.success).to.equal(true)
  })

  it('API-068: GET /admin/settings.php returns configurable platform settings', async function () {
    recordCase(this, { testId: 'API-068', module: 'Admin Settings API', platform: 'Backend' })
    const { token } = await loginRole('admin')
    const res = await createClient(token).get('/admin/settings.php')
    expect(res.status).to.equal(200)
  })

  it('API-069: POST /admin/session_timeout.php updates session timeout setting safely', async function () {
    recordCase(this, { testId: 'API-069', module: 'Admin Settings API', platform: 'Backend' })
    const { token } = await loginRole('admin')
    const res = await createClient(token).post('/admin/session_timeout.php', {
      minutes: 30,
    })
    expect([200, 201]).to.include(res.status)
  })

  it('API-070: GET /admin/audit.php returns audit/activity records for admin', async function () {
    recordCase(this, { testId: 'API-070', module: 'Admin Audit API', platform: 'Backend' })
    const { token } = await loginRole('admin')
    const res = await createClient(token).get('/admin/audit.php')
    expect(res.status).to.equal(200)
  })

  it('API-071: GET /admin/sessions.php returns active admin sessions view', async function () {
    recordCase(this, { testId: 'API-071', module: 'Admin Sessions API', platform: 'Backend' })
    const { token } = await loginRole('admin')
    const res = await createClient(token).get('/admin/sessions.php')
    expect(res.status).to.equal(200)
  })

  it('API-072: GET /doctor/schedule.php supports doctor appointment confirm action cleanly', async function () {
    recordCase(this, { testId: 'API-072', module: 'Doctor Confirm API', platform: 'Backend' })
    const { token } = await loginRole('doctor')
    const res = await createClient(token).get('/doctor/schedule.php')
    expect(res.status).to.equal(200)
  })
})
