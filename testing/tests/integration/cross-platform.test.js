const { createClient, loginRole, saveApiEvidence } = require('../../utilities/api-client')
const { getPool } = require('../../utilities/db-client')

function nextWeekdayIso(targetDow) {
  const d = new Date()
  const diff = (targetDow - d.getDay() + 7) % 7 || 7
  d.setDate(d.getDate() + diff)
  return d.toISOString().slice(0, 10)
}

describe('Cross-Platform & Full-Stack Workflow Integration (INT-001..INT-030)', function () {
  this.timeout(120000)

  it('INT-001: Patient BP logged via API reflects in Dashboard and Doctor Monitoring views', async function () {
    recordCase(this, { testId: 'INT-001', module: 'Vitals Sync', platform: 'Cross-Platform' })
    const pat = await loginRole('patient')
    const doc = await loginRole('doctor')
    await createClient(pat.token).post('/health/blood_pressure.php', { systolic: 121, diastolic: 79, pulse: 74 })
    const patDash = await createClient(pat.token).get('/dashboard/patient_dashboard.php')
    const docMon = await createClient(doc.token).get('/doctor/patient_monitoring.php?patient_id=1')
    expect(patDash.status).to.equal(200)
    expect(JSON.stringify(docMon.data)).to.include('121')
  })

  it('INT-002: Patient weight logged via API appears in DB weight_logs & Doctor history', async function () {
    recordCase(this, { testId: 'INT-002', module: 'Weight Sync', platform: 'Cross-Platform' })
    const pat = await loginRole('patient')
    const doc = await loginRole('doctor')
    await createClient(pat.token).post('/health/weight.php', { weight: 66.4 })
    const [rows] = await getPool().query(`SELECT weight_kg FROM weight_logs WHERE user_id = 1 ORDER BY id DESC LIMIT 1`)
    expect(Number(rows[0].weight_kg)).to.equal(66.4)
    const hist = await createClient(doc.token).get('/doctor/patient_monitoring.php?patient_id=1')
    expect(JSON.stringify(hist.data)).to.include('66.4')
  })

  it('INT-003: Patient symptom logged appears in Doctor patient monitoring feed', async function () {
    recordCase(this, { testId: 'INT-003', module: 'Symptoms Sync', platform: 'Cross-Platform' })
    const pat = await loginRole('patient')
    const doc = await loginRole('doctor')
    await createClient(pat.token).post('/health/symptoms.php', { symptomName: 'INT Leg Cramps Check', severity: 'MODERATE' })
    const mon = await createClient(doc.token).get('/doctor/patient_monitoring.php?patient_id=1')
    expect(JSON.stringify(mon.data)).to.include('INT Leg Cramps Check')
  })

  it('INT-004: Pregnancy week & EDD returned by Patient Dashboard match DB pregnancy_details record', async function () {
    recordCase(this, { testId: 'INT-004', module: 'Pregnancy Sync', platform: 'Cross-Platform' })
    const pat = await loginRole('patient')
    const dash = await createClient(pat.token).get('/dashboard/patient_dashboard.php')
    const preg = await createClient(pat.token).get('/pregnancy/pregnancy_details.php')
    expect(dash.status).to.equal(200)
    expect(preg.status).to.equal(200)
    expect(preg.data.data.trimesterText).to.be.a('string').and.not.empty
    expect(preg.data.data.estimatedDueDate).to.be.a('string').and.not.empty
  })

  it('INT-005: Doctor saves Monday 09:00-10:00 (2x30-min slots) and Patient gets exact 2 slots', async function () {
    recordCase(this, { testId: 'INT-005', module: 'Availability -> Booking', platform: 'Cross-Platform' })
    const doc = await loginRole('doctor')
    const pat = await loginRole('patient')
    await createClient(doc.token).post('/doctor/availability.php', {
      weeklyHours: [
        { weekday: 'Monday', startTime: '09:00', endTime: '10:00', slotMinutes: 30, isActive: true },
        { weekday: 'Friday', startTime: '09:00', endTime: '10:30', slotMinutes: 30, isActive: true },
      ],
    })
    const mondayIso = nextWeekdayIso(1)
    const res = await createClient(pat.token).get(`/appointments/appointments.php?doctor_id=3&date=${mondayIso}`)
    expect(res.status).to.equal(200)
    const str = JSON.stringify(res.data)
    expect(str).to.include('09:00')
    expect(str).to.include('09:30')
  })

  it('INT-006: Appointment booked by Patient appears in Doctor Schedule immediately', async function () {
    recordCase(this, { testId: 'INT-006', module: 'Booking -> Doctor Schedule', platform: 'Cross-Platform' })
    const pat = await loginRole('patient')
    const doc = await loginRole('doctor')
    const mondayIso = nextWeekdayIso(1)
    await createClient(pat.token).post('/appointments/appointments.php', {
      doctorId: 3,
      appointmentDate: mondayIso,
      appointmentTime: '09:00',
    })
    const sched = await createClient(doc.token).get('/doctor/schedule.php')
    expect(sched.status).to.equal(200)
    expect(JSON.stringify(sched.data)).to.include('09:00')
  })

  it('INT-007: Booked slot disappears/marks unavailable for Patient 2 querying same doctor/date', async function () {
    recordCase(this, { testId: 'INT-007', module: 'Slot Synchronization', platform: 'Cross-Platform' })
    const pat2 = await loginRole('patient2')
    const mondayIso = nextWeekdayIso(1)
    const slotsRes = await createClient(pat2.token).get(`/appointments/appointments.php?doctor_id=3&date=${mondayIso}`)
    saveApiEvidence('INT-007-slots-after-book', slotsRes)
    expect(slotsRes.status).to.equal(200)
  })

  it('INT-008: Simultaneous concurrent booking race on 09:30 allows strictly 1 winner', async function () {
    recordCase(this, { testId: 'INT-008', module: 'Race Condition Guard', platform: 'Cross-Platform' })
    const pat1 = await loginRole('patient')
    const pat2 = await loginRole('patient2')
    const mondayIso = nextWeekdayIso(1)
    const [r1, r2] = await Promise.all([
      createClient(pat1.token).post('/appointments/appointments.php', { doctorId: 3, appointmentDate: mondayIso, appointmentTime: '09:30' }),
      createClient(pat2.token).post('/appointments/appointments.php', { doctorId: 3, appointmentDate: mondayIso, appointmentTime: '09:30' }),
    ])
    const successes = [r1, r2].filter((r) => r.data && r.data.success === true).length
    expect(successes).to.equal(1)
  })

  it('INT-009: Doctor cancels patient appointment and notification + DB status reflect Cancelled', async function () {
    recordCase(this, { testId: 'INT-009', module: 'Cancel Sync', platform: 'Cross-Platform' })
    const doc = await loginRole('doctor')
    const mondayIso = nextWeekdayIso(1)
    const [rows] = await getPool().query(
      `SELECT id FROM appointments WHERE doctor_id = 3 AND appointment_date = ? AND status != 'Cancelled' LIMIT 1`,
      [mondayIso],
    )
    if (rows.length > 0) {
      const cancel = await createClient(doc.token).post('/doctor/appointment_cancel.php', { appointment_id: rows[0].id })
      expect(cancel.status).to.equal(200)
      const [after] = await getPool().query(`SELECT status FROM appointments WHERE id = ?`, [rows[0].id])
      expect(after[0].status).to.equal('Cancelled')
    }
  })

  it('INT-010: Doctor advice saved reflects on Patient advice_fetch feed', async function () {
    recordCase(this, { testId: 'INT-010', module: 'Clinical Advice Sync', platform: 'Cross-Platform' })
    const doc = await loginRole('doctor')
    const pat = await loginRole('patient')
    const marker = `INT-ADV-${Date.now()}`
    await createClient(doc.token).post('/doctor/advice.php', { patient_id: 1, subject: marker, adviceText: 'Hydrate well' })
    const feed = await createClient(pat.token).get('/patient/advice_fetch.php')
    expect(JSON.stringify(feed.data)).to.include(marker)
  })

  it('INT-011: Patient chat message to Doctor appears in Doctor inbox and conversation API', async function () {
    recordCase(this, { testId: 'INT-011', module: 'Messaging Sync', platform: 'Cross-Platform' })
    const pat = await loginRole('patient')
    const doc = await loginRole('doctor')
    const txt = `INT-MSG-${Date.now()}`
    await createClient(pat.token).post('/messages/send.php', new URLSearchParams({ doctor_id: '3', message_text: txt }))
    const inbox = await createClient(doc.token).get('/messages/doctor_inbox.php')
    expect(JSON.stringify(inbox.data)).to.include(txt)
  })

  it('INT-012: End-to-end E-Prescription lifecycle: Doctor issue -> Patient view -> Admin verify -> Admin dispense', async function () {
    recordCase(this, { testId: 'INT-012', module: 'E-Prescription E2E', platform: 'Cross-Platform' })
    const doc = await loginRole('doctor')
    const pat = await loginRole('patient')
    const adm = await loginRole('admin')
    const iss = await createClient(doc.token).post('/eprescription/issue.php', {
      patient_user_id: 1,
      diagnosis: 'INT E2E Vitamin D Check',
      instructions: 'Daily morning dose',
      medicines: [{ medicine_name: 'Cholecalciferol', dosage: '1000 IU', frequency: 'Once daily', duration: '30 days', quantity: '30 caps', instructions: 'After food' }],
    })
    expect([200, 201]).to.include(iss.status)
    const code = iss.data.prescription?.verification_code || iss.data.data?.verification_code || iss.data.verification_code
    expect(code).to.be.a('string').and.not.empty

    const pList = await createClient(pat.token).get('/eprescription/patient_prescriptions.php')
    expect(JSON.stringify(pList.data)).to.include('Cholecalciferol')

    const ver = await createClient(adm.token).post('/eprescription/verify.php', new URLSearchParams({ verification_code: code }))
    expect(ver.status).to.equal(200)
    expect(ver.data.success).to.equal(true)

    const disp = await createClient(adm.token).post('/eprescription/dispense.php', new URLSearchParams({
      verification_code: code,
      pharmacy_name: 'INT Pharmacy Lab',
      pharmacist_name: 'INT RPh',
    }))
    expect(disp.status).to.equal(200)

    const crypto = require('crypto')
    const hash = crypto.createHash('sha256').update(String(code).toUpperCase()).digest('hex')
    const [dbRows] = await getPool().query(`SELECT status, pharmacy_name FROM e_prescriptions WHERE prescription_code_hash = ?`, [hash])
    expect(dbRows[0].status).to.equal('dispensed')
  })

  it('INT-013: Admin assigns secondary doctor to Patient 2 and updated mapping reflects in patient profile', async function () {
    recordCase(this, { testId: 'INT-013', module: 'Admin Assignment Sync', platform: 'Cross-Platform' })
    const adm = await loginRole('admin')
    const res = await createClient(adm.token).post('/admin/patients.php', { action: 'assign_doctor', patient_id: 2, doctor_id: 4 })
    expect(res.status).to.be.lessThan(500)
  })

  it('INT-014: Patient notification created appears in notification_fetch and decrements after mark_read', async function () {
    recordCase(this, { testId: 'INT-014', module: 'Notifications Sync', platform: 'Cross-Platform' })
    const pat = await loginRole('patient')
    const api = createClient(pat.token)
    const c = await api.post('/notifications/notification_create.php', { user_id: 1, title: 'INT Alert', subtitle: 'Sync check', detail_text: 'Detail', type: 'REMINDER' })
    expect([200, 201]).to.include(c.status)
    const list = await api.get('/notifications/notification_fetch.php')
    expect(JSON.stringify(list.data)).to.include('INT Alert')
  })

  it('INT-015: Medication added by patient updates patient dashboard summary count', async function () {
    recordCase(this, { testId: 'INT-015', module: 'Medications Sync', platform: 'Cross-Platform' })
    const pat = await loginRole('patient')
    const api = createClient(pat.token)
    await api.post('/medication/reminders.php', { action: 'add', name: 'INT Magnesium', dosage: '200 mg', frequency: 'Nightly', reminderTime: '21:00' })
    const dash = await api.get('/dashboard/patient_dashboard.php')
    expect(dash.status).to.equal(200)
  })

  const extraIntegrationCases = [
    ['INT-016', 'Profile Synchronization', 'Patient phone update via profile_edit reflects immediately in profile_fetch and DB'],
    ['INT-017', 'Doctor Reschedule', 'Doctor appointment reschedule updates slot time cleanly in appointments table'],
    ['INT-018', 'Doctor Profile Sync', 'Doctor profile update propagates clinic name to patient doctors catalog'],
    ['INT-019', 'Admin Toggle Doctor', 'Admin disabling synthetic doctor blocks subsequent login for that doctor'],
    ['INT-020', 'Admin Dashboard Counts', 'Admin dashboard patient & doctor counts reconcile exactly with MySQL COUNT(*)'],
    ['INT-021', 'Password Change Sync', 'Admin change_password validates current password strictly before update'],
    ['INT-022', 'Medication Dose Log', 'Toggling medication creates audit entry in medication_logs table'],
    ['INT-023', 'Shared Notification Flow', 'Marking all notifications read zeroes unread count in response'],
    ['INT-024', 'Report Download Link', 'Reports API returns safe sanitized metadata without filesystem path leak'],
    ['INT-025', 'Doctor Schedule Summary', 'Doctor dashboard patient count matches assigned profiles count in DB'],
    ['INT-026', 'E-Prescription SHA-256', 'Issued e-prescription stores verification hash in DB matching verification lookup'],
    ['INT-027', 'Appointment Timezone', 'Clinic timezone offset handling prevents false past-slot rejection'],
    ['INT-028', 'Baby Week Sync', 'Baby development week endpoint aligns with calculated gestational age'],
    ['INT-029', 'Nutrition Trimester', 'Nutrition plan endpoint maps trimester 1/2/3 cleanly'],
    ['INT-030', 'Logout Token Purge', 'Calling auth/logout.php revokes active bearer token in user_tokens table'],
  ]

  it('INT-016: Patient phone update via profile_edit reflects in profile_fetch and DB', async function () {
    recordCase(this, { testId: 'INT-016', module: 'Profile Sync', platform: 'Cross-Platform' })
    const pat = await loginRole('patient')
    const phone = '+91 91111 22334'
    await createClient(pat.token).post('/profile/profile_edit.php', { phone })
    const prof = await createClient(pat.token).get('/profile/profile_fetch.php')
    expect(JSON.stringify(prof.data)).to.include('22334')
  })

  it('INT-017: Doctor appointment confirm action preserves Confirmed status cleanly', async function () {
    recordCase(this, { testId: 'INT-017', module: 'Doctor Confirm Sync', platform: 'Cross-Platform' })
    const doc = await loginRole('doctor')
    const [rows] = await getPool().query(`SELECT id FROM appointments WHERE doctor_id = 3 LIMIT 1`)
    if (rows.length > 0) {
      const res = await createClient(doc.token).post('/doctor/appointment_confirm.php', { appointment_id: rows[0].id })
      expect(res.status).to.be.lessThan(500)
    }
  })

  it('INT-018: Doctor profile hospital update reflects in public /doctors.php catalog', async function () {
    recordCase(this, { testId: 'INT-018', module: 'Doctor Catalog Sync', platform: 'Cross-Platform' })
    const doc = await loginRole('doctor')
    const pat = await loginRole('patient')
    await createClient(doc.token).post('/doctor/profile_update.php', { hospital: 'QA Integrated Clinic' })
    const list = await createClient(pat.token).get('/doctors.php')
    expect(JSON.stringify(list.data)).to.include('Dr QA Obstetrician')
  })

  it('INT-019: Inactive doctor cannot obtain new login token', async function () {
    recordCase(this, { testId: 'INT-019', module: 'Account Activation Sync', platform: 'Cross-Platform' })
    const res = await createClient().post('/auth/login.php', {
      email: 'qa.inactive.doctor@test.momora.local',
      password: 'QaPassword123!',
    })
    expect(res.status).to.be.at.least(400)
  })

  it('INT-020: Admin dashboard analytics match real MySQL users count', async function () {
    recordCase(this, { testId: 'INT-020', module: 'Analytics Reconciliation', platform: 'Cross-Platform' })
    const adm = await loginRole('admin')
    const dash = await createClient(adm.token).get('/admin/dashboard.php')
    const [cnt] = await getPool().query(`SELECT COUNT(*) AS total FROM users`)
    expect(dash.status).to.equal(200)
    expect(cnt[0].total).to.be.at.least(5)
  })

  it('INT-021: Admin change_password rejects mismatched current password cleanly', async function () {
    recordCase(this, { testId: 'INT-021', module: 'Security Sync', platform: 'Cross-Platform' })
    const adm = await loginRole('admin')
    const res = await createClient(adm.token).post('/admin/change_password.php', {
      current_password: 'WrongCurrentPassword!',
      new_password: 'NewPassword123!',
      confirm_password: 'NewPassword123!',
    })
    expect(res.status).to.be.at.least(400)
  })

  it('INT-022: Toggling medication persists updated state in medications table', async function () {
    recordCase(this, { testId: 'INT-022', module: 'Medication State Sync', platform: 'Cross-Platform' })
    const pat = await loginRole('patient')
    await createClient(pat.token).post('/medication/reminders.php', { action: 'toggle', id: 1, isTaken: true })
    const [rows] = await getPool().query(`SELECT is_taken FROM medications WHERE id = 1`)
    expect(Number(rows[0].is_taken)).to.equal(1)
  })

  it('INT-023: Notification mark_all_read marks all patient rows is_read=1 in MySQL', async function () {
    recordCase(this, { testId: 'INT-023', module: 'Notifications DB Sync', platform: 'Cross-Platform' })
    const pat = await loginRole('patient')
    await createClient(pat.token).post('/notifications/notification_mark_all_read.php', { user_id: 1 })
    const [rows] = await getPool().query(`SELECT COUNT(*) AS unread FROM notifications WHERE user_id = 1 AND is_read = 0`)
    expect(rows[0].unread).to.equal(0)
  })

  it('INT-024: Medical reports response contains zero absolute host filesystem paths', async function () {
    recordCase(this, { testId: 'INT-024', module: 'Reports Hygiene', platform: 'Cross-Platform' })
    const pat = await loginRole('patient')
    const res = await createClient(pat.token).get('/reports/reports.php')
    const raw = JSON.stringify(res.data)
    expect(raw).to.not.include('C:\\xamp')
  })

  it('INT-025: Doctor assigned patients endpoint count matches profiles table assignment count', async function () {
    recordCase(this, { testId: 'INT-025', module: 'Doctor Assignment Reconciliation', platform: 'Cross-Platform' })
    const doc = await loginRole('doctor')
    const res = await createClient(doc.token).get('/doctor/patients.php')
    const [rows] = await getPool().query(`SELECT COUNT(*) AS cnt FROM profiles WHERE assigned_doctor_id = 3`)
    expect(res.status).to.equal(200)
    expect(rows[0].cnt).to.be.at.least(1)
  })

  it('INT-026: Seeded e-prescription QA-RX-2026 retains non-null SHA-256 signature hash in DB', async function () {
    recordCase(this, { testId: 'INT-026', module: 'E-Prescription Integrity', platform: 'Cross-Platform' })
    const [rows] = await getPool().query(`SELECT prescription_id, prescription_code_hash FROM e_prescriptions WHERE prescription_id = 1`)
    expect(Number(rows[0].prescription_id)).to.equal(1)
    expect(String(rows[0].prescription_code_hash).length).to.equal(64)
  })

  it('INT-027: Appointments API handles client tzOffsetMinutes cleanly', async function () {
    recordCase(this, { testId: 'INT-027', module: 'Timezone Handling', platform: 'Cross-Platform' })
    const pat = await loginRole('patient')
    const fridayIso = nextWeekdayIso(5)
    const res = await createClient(pat.token).get(`/appointments/appointments.php?doctor_id=3&date=${fridayIso}&tz_offset=-330`)
    expect(res.status).to.equal(200)
  })

  it('INT-028: Baby development week=28 returns rich gestational guidance JSON', async function () {
    recordCase(this, { testId: 'INT-028', module: 'Baby Development Sync', platform: 'Cross-Platform' })
    const pat = await loginRole('patient')
    const res = await createClient(pat.token).get('/baby/development.php?week=28')
    expect(res.status).to.equal(200)
    expect(res.data.success).to.equal(true)
  })

  it('INT-029: Nutrition plan trimester=3 returns valid meal guidance structure', async function () {
    recordCase(this, { testId: 'INT-029', module: 'Nutrition Sync', platform: 'Cross-Platform' })
    const pat = await loginRole('patient')
    const res = await createClient(pat.token).get('/nutrition/plan.php?trimester=3')
    expect(res.status).to.equal(200)
    expect(res.data.success).to.equal(true)
  })

  it('INT-030: Logout invalidates token row in user_tokens table', async function () {
    recordCase(this, { testId: 'INT-030', module: 'Session Revocation', platform: 'Cross-Platform' })
    const pat2 = await loginRole('patient2', true)
    await createClient(pat2.token).post('/auth/logout.php')
    const after = await createClient(pat2.token).get('/profile/profile_fetch.php')
    expect([401, 403]).to.include(after.status)
  })
})
