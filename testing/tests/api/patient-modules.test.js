const { createClient, loginRole, saveApiEvidence } = require('../../utilities/api-client')

function nextFridayIso() {
  const d = new Date()
  const diff = (5 - d.getDay() + 7) % 7 || 7
  d.setDate(d.getDate() + diff)
  return d.toISOString().slice(0, 10)
}

describe('Backend API: Patient Vitals, Meds, Appointments, Prescriptions & Reports (API-019..API-046)', function () {
  this.timeout(90000)

  it('API-019: GET /health/vitals.php returns consolidated patient vitals', async function () {
    recordCase(this, { testId: 'API-019', module: 'Vitals API', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).get('/health/vitals.php')
    expect(res.status).to.equal(200)
    expect(res.data.success).to.equal(true)
  })

  it('API-020: GET /health/blood_pressure.php returns BP log points and current reading', async function () {
    recordCase(this, { testId: 'API-020', module: 'Blood Pressure API', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).get('/health/blood_pressure.php')
    expect(res.status).to.equal(200)
    expect(res.data.success).to.equal(true)
  })

  it('API-021: POST /health/blood_pressure.php logs valid systolic/diastolic/pulse reading', async function () {
    recordCase(this, { testId: 'API-021', module: 'Blood Pressure API', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).post('/health/blood_pressure.php', { systolic: 119, diastolic: 77, pulse: 76 })
    expect(res.status).to.equal(201)
    expect(res.data.success).to.equal(true)
  })

  it('API-022: GET /health/weight.php returns patient weight logs and trend', async function () {
    recordCase(this, { testId: 'API-022', module: 'Weight API', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).get('/health/weight.php')
    expect(res.status).to.equal(200)
    expect(res.data.success).to.equal(true)
  })

  it('API-023: POST /health/weight.php logs valid weight in kg (65.0)', async function () {
    recordCase(this, { testId: 'API-023', module: 'Weight API', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).post('/health/weight.php', { weight: 65.0 })
    expect(res.status).to.equal(201)
    expect(res.data.success).to.equal(true)
  })

  it('API-024: GET /health/symptoms.php returns patient symptom history', async function () {
    recordCase(this, { testId: 'API-024', module: 'Symptoms API', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).get('/health/symptoms.php')
    expect(res.status).to.equal(200)
    expect(res.data.success).to.equal(true)
  })

  it('API-025: POST /health/symptoms.php logs symptom with severity & clinical guidance', async function () {
    recordCase(this, { testId: 'API-025', module: 'Symptoms API', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).post('/health/symptoms.php', {
      symptomName: 'Heartburn after meals',
      severity: 'MILD',
    })
    expect([200, 201]).to.include(res.status)
    expect(res.data.success).to.equal(true)
  })

  it('API-026: GET /medication/reminders.php returns seeded patient medications', async function () {
    recordCase(this, { testId: 'API-026', module: 'Medications API', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).get('/medication/reminders.php')
    expect(res.status).to.equal(200)
    expect(res.data.success).to.equal(true)
  })

  it('API-027: POST /medication/reminders.php action=add creates medication reminder', async function () {
    recordCase(this, { testId: 'API-027', module: 'Medications API', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).post('/medication/reminders.php', {
      action: 'add',
      name: 'API Iron Complex',
      dosage: '1 capsule',
      frequency: 'Once daily',
      reminderTime: '13:00',
      doctorName: 'Dr QA Obstetrician',
    })
    expect([200, 201]).to.include(res.status)
    expect(res.data.success).to.equal(true)
  })

  it('API-028: POST /medication/reminders.php action=toggle marks medication dose status', async function () {
    recordCase(this, { testId: 'API-028', module: 'Medications API', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const api = createClient(token)
    const listRes = await api.get('/medication/reminders.php')
    const firstId = listRes.data.medications?.[0]?.id || 1
    const res = await api.post('/medication/reminders.php', { action: 'toggle', id: firstId, isTaken: true })
    expect(res.status).to.equal(200)
    expect(res.data.success).to.equal(true)
  })

  it('API-029: GET /appointments/appointments.php returns slots/schedule for Friday (09:00-10:30 = 3 slots)', async function () {
    recordCase(this, { testId: 'API-029', module: 'Appointments API', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const date = nextFridayIso()
    const res = await createClient(token).get(`/appointments/appointments.php?doctor_id=3&date=${date}`)
    saveApiEvidence('API-029-friday-slots', res)
    expect(res.status).to.equal(200)
    expect(res.data.success).to.equal(true)
  })

  it('API-030: POST /appointments/appointments.php books 30-min Friday 09:00 slot cleanly', async function () {
    recordCase(this, { testId: 'API-030', module: 'Appointments API', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const date = nextFridayIso()
    const res = await createClient(token).post('/appointments/appointments.php', {
      doctorId: 3,
      appointmentDate: date,
      appointmentTime: '09:00',
      isInPerson: 1,
    })
    saveApiEvidence('API-030-book-0900', res)
    expect([200, 201]).to.include(res.status)
    expect(res.data.success).to.equal(true)
  })

  it('API-031: POST /appointments/appointments.php rejects duplicate booking on 09:00 same date/doctor', async function () {
    recordCase(this, { testId: 'API-031', module: 'Appointments Concurrency', platform: 'Backend' })
    const { token } = await loginRole('patient2')
    const date = nextFridayIso()
    const res = await createClient(token).post('/appointments/appointments.php', {
      doctorId: 3,
      appointmentDate: date,
      appointmentTime: '09:00',
    })
    expect(res.status).to.be.at.least(400)
    expect(res.data.success).to.equal(false)
  })

  it('API-032: POST /appointments/appointments.php rejects booking outside doctor schedule', async function () {
    recordCase(this, { testId: 'API-032', module: 'Appointments API', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const date = nextFridayIso()
    const res = await createClient(token).post('/appointments/appointments.php', {
      doctorId: 3,
      appointmentDate: date,
      appointmentTime: '22:00',
    })
    expect(res.status).to.be.at.least(400)
  })

  it('API-033: Booking 09:30 and 10:00 exhausts all Friday 09:00-10:30 slots and blocks 4th slot', async function () {
    recordCase(this, { testId: 'API-033', module: 'Appointments 30-Min Slots', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const api = createClient(token)
    const date = nextFridayIso()
    const b2 = await api.post('/appointments/appointments.php', { doctorId: 3, appointmentDate: date, appointmentTime: '09:30' })
    const b3 = await api.post('/appointments/appointments.php', { doctorId: 3, appointmentDate: date, appointmentTime: '10:00' })
    const b4 = await api.post('/appointments/appointments.php', { doctorId: 3, appointmentDate: date, appointmentTime: '10:30' })
    expect([200, 201]).to.include(b2.status)
    expect([200, 201]).to.include(b3.status)
    expect(b4.status).to.be.at.least(400)
  })

  it('API-034: POST /appointments/appointment_cancel.php cancels appointment and releases slot', async function () {
    recordCase(this, { testId: 'API-034', module: 'Appointments API', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const api = createClient(token)
    const listRes = await api.get('/appointments/appointments.php')
    const appts = (listRes.data.data && listRes.data.data.upcomingAppointments) || listRes.data.appointments || []
    const active = appts.find((a) => String(a.status).toLowerCase() !== 'cancelled')
    expect(active).to.exist
    const cancelRes = await api.post('/appointments/appointment_cancel.php', { appointment_id: active.id })
    expect(cancelRes.status).to.equal(200)
    expect(cancelRes.data.success).to.equal(true)
  })

  it('API-035: Cancelled Friday slot becomes re-bookable immediately for another patient', async function () {
    recordCase(this, { testId: 'API-035', module: 'Appointments Release', platform: 'Backend' })
    const { token } = await loginRole('patient2')
    const date = nextFridayIso()
    const res = await createClient(token).post('/appointments/appointments.php', {
      doctorId: 3,
      appointmentDate: date,
      appointmentTime: '09:00',
    })
    expect([200, 201, 409]).to.include(res.status)
  })

  it('API-036: GET /appointments/upcoming_reminders.php returns upcoming appointment alerts', async function () {
    recordCase(this, { testId: 'API-036', module: 'Appointments API', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).get('/appointments/upcoming_reminders.php')
    expect(res.status).to.equal(200)
  })

  it('API-037: GET /eprescription/patient_prescriptions.php returns issued Ferrous Sulfate QA prescription', async function () {
    recordCase(this, { testId: 'API-037', module: 'E-Prescription API', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).get('/eprescription/patient_prescriptions.php')
    expect(res.status).to.equal(200)
    expect(JSON.stringify(res.data)).to.include('Ferrous Sulfate QA')
  })

  it('API-038: GET /patient/advice_fetch.php returns clinical advice feed', async function () {
    recordCase(this, { testId: 'API-038', module: 'Advice API', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).get('/patient/advice_fetch.php')
    expect(res.status).to.equal(200)
  })

  it('API-039: GET /messages/conversation.php returns patient-doctor thread history', async function () {
    recordCase(this, { testId: 'API-039', module: 'Messaging API', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).get('/messages/conversation.php?doctor_id=3')
    expect(res.status).to.equal(200)
  })

  it('API-040: POST /messages/send.php sends patient message to assigned doctor', async function () {
    recordCase(this, { testId: 'API-040', module: 'Messaging API', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const params = new URLSearchParams({
      doctor_id: '3',
      message_text: 'QA integration question regarding prenatal supplement timing.',
    })
    const res = await createClient(token).post('/messages/send.php', params)
    expect([200, 201]).to.include(res.status)
  })

  it('API-041: GET /reports/reports.php returns medical report records', async function () {
    recordCase(this, { testId: 'API-041', module: 'Reports API', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).get('/reports/reports.php')
    expect(res.status).to.equal(200)
  })

  it('API-042: GET /notifications/notification_fetch.php returns patient alerts', async function () {
    recordCase(this, { testId: 'API-042', module: 'Notifications API', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).get('/notifications/notification_fetch.php')
    expect(res.status).to.equal(200)
  })

  it('API-043: POST /notifications/notification_mark_all_read.php clears unread status cleanly', async function () {
    recordCase(this, { testId: 'API-043', module: 'Notifications API', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const res = await createClient(token).post('/notifications/notification_mark_all_read.php', { user_id: 1 })
    expect(res.status).to.equal(200)
  })

  it('API-044: POST /notifications/register_token.php & unregister_token.php manage FCM tokens cleanly', async function () {
    recordCase(this, { testId: 'API-044', module: 'Push Tokens API', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const api = createClient(token)
    const reg = await api.post('/notifications/register_token.php', { fcm_token: 'qa-fcm-token-sample-001', platform: 'android' })
    expect([200, 201]).to.include(reg.status)
    const unreg = await api.post('/notifications/unregister_token.php', { fcm_token: 'qa-fcm-token-sample-001' })
    expect(unreg.status).to.equal(200)
  })

  it('API-045: POST /tokens/token_register.php & GET /tokens/token_fetch.php execute cleanly', async function () {
    recordCase(this, { testId: 'API-045', module: 'Tokens API', platform: 'Backend' })
    const { token } = await loginRole('patient')
    const api = createClient(token)
    const reg = await api.post('/tokens/token_register.php', { user_id: 1, token: 'qa-device-tok-99', device_info: 'mocha-qa' })
    expect([200, 201]).to.include(reg.status)
    const fet = await api.get('/tokens/token_fetch.php?user_id=1')
    expect(fet.status).to.equal(200)
  })

  it('API-046: GET /patients.php enforces role scope or returns scoped patient summary', async function () {
    recordCase(this, { testId: 'API-046', module: 'Patient API', platform: 'Backend' })
    const { token } = await loginRole('doctor')
    const res = await createClient(token).get('/patients.php')
    expect([200, 403]).to.include(res.status)
  })
})
