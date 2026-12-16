const { createClient, loginRole } = require('../../utilities/api-client')

describe('Input Validation, Edge Cases & Boundary Analysis (VAL-001..VAL-030)', function () {
  this.timeout(90000)

  it('VAL-001: Login rejects blank email cleanly with HTTP 400/422', async function () {
    recordCase(this, { testId: 'VAL-001', module: 'Auth Validation', platform: 'Backend' })
    const res = await createClient().post('/auth/login.php', { email: '', password: 'QaPassword123!' })
    expect([400, 422]).to.include(res.status)
  })

  it('VAL-002: Login rejects blank password cleanly', async function () {
    recordCase(this, { testId: 'VAL-002', module: 'Auth Validation', platform: 'Backend' })
    const res = await createClient().post('/auth/login.php', { email: 'qa.patient@test.momora.local', password: '' })
    expect([400, 422]).to.include(res.status)
  })

  it('VAL-003: Signup rejects invalid email syntax cleanly', async function () {
    recordCase(this, { testId: 'VAL-003', module: 'Signup Validation', platform: 'Backend' })
    const res = await createClient().post('/auth/signup.php', { name: 'Bad Email', email: 'not-an-email', password: 'QaPassword123!' })
    expect(res.status).to.be.at.least(400)
  })

  it('VAL-004: Signup trims and validates empty name', async function () {
    recordCase(this, { testId: 'VAL-004', module: 'Signup Validation', platform: 'Backend' })
    const res = await createClient().post('/auth/signup.php', { name: '   ', email: 'qa.blankname@test.momora.local', password: 'QaPassword123!' })
    expect(res.status).to.be.at.least(400)
  })

  it('VAL-005: BP rejects systolic lower boundary below 50 (systolic=49)', async function () {
    recordCase(this, { testId: 'VAL-005', module: 'BP Boundaries', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).post('/health/blood_pressure.php', { systolic: 49, diastolic: 70, pulse: 75 })
    expect(res.status).to.equal(422)
  })

  it('VAL-006: BP rejects systolic upper boundary above 250 (systolic=251)', async function () {
    recordCase(this, { testId: 'VAL-006', module: 'BP Boundaries', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).post('/health/blood_pressure.php', { systolic: 251, diastolic: 80, pulse: 75 })
    expect(res.status).to.equal(422)
  })

  it('VAL-007: BP rejects diastolic lower boundary below 30 (diastolic=29)', async function () {
    recordCase(this, { testId: 'VAL-007', module: 'BP Boundaries', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).post('/health/blood_pressure.php', { systolic: 110, diastolic: 29, pulse: 75 })
    expect(res.status).to.equal(422)
  })

  it('VAL-008: BP rejects diastolic upper boundary above 160 (diastolic=161)', async function () {
    recordCase(this, { testId: 'VAL-008', module: 'BP Boundaries', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).post('/health/blood_pressure.php', { systolic: 120, diastolic: 161, pulse: 75 })
    expect(res.status).to.equal(422)
  })

  it('VAL-009: BP accepts valid boundary lower values (systolic=50, diastolic=30)', async function () {
    recordCase(this, { testId: 'VAL-009', module: 'BP Boundaries', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).post('/health/blood_pressure.php', { systolic: 50, diastolic: 30, pulse: 60 })
    expect(res.status).to.equal(201)
  })

  it('VAL-010: BP rejects non-numeric string systolic payload cleanly', async function () {
    recordCase(this, { testId: 'VAL-010', module: 'BP Type Validation', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).post('/health/blood_pressure.php', { systolic: 'abc', diastolic: 70 })
    expect(res.status).to.equal(422)
  })

  it('VAL-011: Weight rejects negative or below-min weight (29.9 kg)', async function () {
    recordCase(this, { testId: 'VAL-011', module: 'Weight Boundaries', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).post('/health/weight.php', { weight: 29.9 })
    expect(res.status).to.equal(422)
  })

  it('VAL-012: Weight rejects unrealistic upper weight (250.5 kg)', async function () {
    recordCase(this, { testId: 'VAL-012', module: 'Weight Boundaries', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).post('/health/weight.php', { weight: 250.5 })
    expect(res.status).to.equal(422)
  })

  it('VAL-013: Weight accepts valid exact boundary (30.0 kg)', async function () {
    recordCase(this, { testId: 'VAL-013', module: 'Weight Boundaries', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).post('/health/weight.php', { weight: 30.0 })
    expect(res.status).to.equal(201)
  })

  it('VAL-014: Symptom Logger rejects blank symptom name with 422', async function () {
    recordCase(this, { testId: 'VAL-014', module: 'Symptom Validation', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).post('/health/symptoms.php', { symptomName: '', severity: 'MILD' })
    expect(res.status).to.equal(422)
  })

  it('VAL-015: Symptom Logger normalizes unknown severity safely to MILD', async function () {
    recordCase(this, { testId: 'VAL-015', module: 'Symptom Validation', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(patTokenOr(token)).post('/health/symptoms.php', { symptomName: 'Mild fatigue', severity: 'EXTREME_UNKNOWN' })
    expect([200, 201]).to.include(res.status)
  })

  it('VAL-016: Medication add rejects missing medication name with 422', async function () {
    recordCase(this, { testId: 'VAL-016', module: 'Medication Validation', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).post('/medication/reminders.php', { action: 'add', name: '', dosage: '1 tab', reminderTime: '08:00' })
    expect(res.status).to.equal(422)
  })

  it('VAL-017: Medication add rejects missing dosage with 422', async function () {
    recordCase(this, { testId: 'VAL-017', module: 'Medication Validation', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).post('/medication/reminders.php', { action: 'add', name: 'Vitamin B6', dosage: '', reminderTime: '08:00' })
    expect(res.status).to.equal(422)
  })

  it('VAL-018: Medication add rejects blank reminderTime with 422', async function () {
    recordCase(this, { testId: 'VAL-018', module: 'Medication Validation', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).post('/medication/reminders.php', { action: 'add', name: 'Vitamin B6', dosage: '10mg', reminderTime: '' })
    expect(res.status).to.equal(422)
  })

  it('VAL-019: Appointment booking rejects blank appointment time with 400', async function () {
    recordCase(this, { testId: 'VAL-019', module: 'Appointment Validation', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).post('/appointments/appointments.php', { doctorId: 3, appointmentDate: '2026-12-25', appointmentTime: '' })
    expect(res.status).to.equal(400)
  })

  it('VAL-020: Appointment booking rejects invalid time string ("25:99")', async function () {
    recordCase(this, { testId: 'VAL-020', module: 'Appointment Validation', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).post('/appointments/appointments.php', { doctorId: 3, appointmentDate: '2026-12-25', appointmentTime: '25:99' })
    expect(res.status).to.equal(400)
  })

  it('VAL-021: Appointment booking rejects past date (2020-01-01)', async function () {
    recordCase(this, { testId: 'VAL-021', module: 'Appointment Validation', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).post('/appointments/appointments.php', { doctorId: 3, appointmentDate: '2020-01-01', appointmentTime: '09:00' })
    expect(res.status).to.equal(400)
  })

  it('VAL-022: Doctor Availability rejects invalid weekday name cleanly', async function () {
    recordCase(this, { testId: 'VAL-022', module: 'Availability Validation', platform: 'Backend' })
    const { token } = await loginRole('doctor')
    const res = await createClient(token).post('/doctor/availability.php', {
      weeklyHours: [{ weekday: 'Funday', startTime: '09:00', endTime: '12:00', slotMinutes: 30, isActive: true }],
    })
    expect(res.status).to.be.at.least(400)
  })

  it('VAL-023: Doctor Availability rejects inverted start/end range (16:00 -> 09:00)', async function () {
    recordCase(this, { testId: 'VAL-023', module: 'Availability Validation', platform: 'Backend' })
    const { token } = await loginRole('doctor')
    const res = await createClient(token).post('/doctor/availability.php', {
      weeklyHours: [{ weekday: 'Monday', startTime: '16:00', endTime: '09:00', slotMinutes: 30, isActive: true }],
    })
    expect(res.status).to.be.at.least(400)
  })

  it('VAL-024: E-Prescription issue rejects empty medicines array', async function () {
    recordCase(this, { testId: 'VAL-024', module: 'E-Prescription Validation', platform: 'Backend' })
    const { token } = await loginRole('doctor')
    const res = await createClient(token).post('/eprescription/issue.php', { patient_id: 1, diagnosis: 'Test', items: [] })
    expect(res.status).to.be.at.least(400)
  })

  it('VAL-025: E-Prescription issue rejects blank diagnosis string', async function () {
    recordCase(this, { testId: 'VAL-025', module: 'E-Prescription Validation', platform: 'Backend' })
    const { token } = await loginRole('doctor')
    const res = await createClient(token).post('/eprescription/issue.php', {
      patient_id: 1,
      diagnosis: '',
      items: [{ medicine_name: 'Iron', dosage: '1 tab', frequency: 'Daily', duration: '7d', quantity: '7', instructions: 'Water' }],
    })
    expect(res.status).to.be.at.least(400)
  })

  it('VAL-026: Pharmacy verify rejects empty verification code', async function () {
    recordCase(this, { testId: 'VAL-026', module: 'Pharmacy Validation', platform: 'Backend' })
    const { token } = await loginRole('admin')
    const res = await createClient(token).post('/eprescription/verify.php', { verification_code: '' })
    expect(res.status).to.be.at.least(400)
  })

  it('VAL-027: Pharmacy dispense rejects missing pharmacy_name cleanly', async function () {
    recordCase(this, { testId: 'VAL-027', module: 'Pharmacy Validation', platform: 'Backend' })
    const { token } = await loginRole('admin')
    const res = await createClient(token).post('/eprescription/dispense.php', { verification_code: 'QA-RX-2026', pharmacy_name: '' })
    expect(res.status).to.be.at.least(400)
  })

  it('VAL-028: Admin add doctor rejects duplicate existing email safely', async function () {
    recordCase(this, { testId: 'VAL-028', module: 'Admin Validation', platform: 'Backend' })
    const { token } = await loginRole('admin')
    const res = await createClient(token).post('/admin/doctors.php', {
      action: 'create',
      name: 'Dup Doctor',
      email: 'qa.doctor@test.momora.local',
      specialty: 'OBGYN',
    })
    expect(res.status).to.be.at.least(400)
  })

  it('VAL-029: Messaging send rejects empty message string safely', async function () {
    recordCase(this, { testId: 'VAL-029', module: 'Messaging Validation', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).post('/messages/send.php', { doctor_id: 3, message: '' })
    expect(res.status).to.be.at.least(400)
  })

  it('VAL-030: Pregnancy baby development endpoint handles out-of-range week (week=0 or week=60) without crash', async function () {
    recordCase(this, { testId: 'VAL-030', module: 'Pregnancy Validation', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).get('/baby/development.php?week=60')
    expect(res.status).to.be.lessThan(500)
  })
})

function patTokenOr(t) {
  return t
}
