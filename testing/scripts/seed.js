const crypto = require('crypto')
const bcrypt = require('bcryptjs')
const mysql = require('mysql2/promise')
const { config, assertIsolatedTestEnvironment } = require('../config/env')

function futureDateIso(daysAhead) {
  const d = new Date(Date.now() + daysAhead * 86400 * 1000)
  return d.toISOString().slice(0, 10)
}

function futureWeekdayIso(targetWeekdayIdx) {
  // targetWeekdayIdx: 0=Sun..6=Sat; returns next occurrence >= 2 days from today
  const d = new Date(Date.now() + 2 * 86400 * 1000)
  while (d.getUTCDay() !== targetWeekdayIdx) {
    d.setUTCDate(d.getUTCDate() + 1)
  }
  return d.toISOString().slice(0, 10)
}

async function seedDatabase() {
  assertIsolatedTestEnvironment()

  const conn = await mysql.createConnection({
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
    database: config.db.database,
    multipleStatements: true,
    timezone: 'Z',
  })

  try {
    const tablesToReset = [
      'appointment_notification_log',
      'appointments',
      'ai_chat_messages',
      'blood_pressure_logs',
      'weight_logs',
      'symptom_logs',
      'health_vitals',
      'medication_logs',
      'medications',
      'doctor_advice',
      'doctor_availability',
      'doctor_patient_messages',
      'doctor_patient_conversations',
      'doctor_profiles',
      'e_prescription_items',
      'e_prescriptions',
      'medical_reports',
      'notifications',
      'password_resets',
      'pregnancy_details',
      'profiles',
      'device_tokens',
      'user_tokens',
      'admin_settings',
      'nutrition_plans',
      'baby_development',
      'users',
    ]

    await conn.query('SET FOREIGN_KEY_CHECKS = 0')
    for (const tbl of tablesToReset) {
      await conn.query(`TRUNCATE TABLE \`${tbl}\``)
    }
    await conn.query('SET FOREIGN_KEY_CHECKS = 1')

    const hash = bcrypt.hashSync(config.accounts.patient.password, 10)

    // 1. Seed synthetic users (IDs 1..6)
    await conn.execute(
      `INSERT INTO users (id, name, email, password_hash, role, is_active) VALUES
       (1, 'QA Patient One', ?, ?, 'patient', 1),
       (2, 'QA Patient Two', ?, ?, 'patient', 1),
       (3, 'Dr QA Obstetrician', ?, ?, 'doctor', 1),
       (4, 'Dr QA Specialist', ?, ?, 'doctor', 1),
       (5, 'QA System Admin', ?, ?, 'admin', 1),
       (6, 'Dr QA Inactive', 'qa.inactive.doctor@test.momora.local', ?, 'doctor', 0)`,
      [
        config.accounts.patient.email, hash,
        config.accounts.patient2.email, hash,
        config.accounts.doctor.email, hash,
        config.accounts.doctor2.email, hash,
        config.accounts.admin.email, hash,
        hash,
      ],
    )

    // 2. Doctor profiles
    await conn.execute(
      `INSERT INTO doctor_profiles (user_id, specialty, license_id, clinic, gender, phone, address, qualification, experience_years) VALUES
       (3, 'Obstetrics & Gynecology', 'QA-OBS-1001', 'Willow QA Maternity Clinic', 'Female', '+91 90000 00003', '10 QA Avenue, Chennai', 'MBBS, MD (OBG)', 10),
       (4, 'Maternal-Fetal Medicine', 'QA-MFM-1002', 'Willow QA Maternity Clinic', 'Male', '+91 90000 00004', '12 QA Avenue, Chennai', 'MBBS, DGO', 8)`,
    )

    // 3. Profiles (Patient 1 & 2 assigned to Doctor 3)
    await conn.execute(
      `INSERT INTO profiles (user_id, patient_code, phone, date_of_birth, gender, blood_group, address, is_care_team_sharing_on, assigned_doctor_id, clinical_background) VALUES
       (1, 'P-QA001', '+91 90000 00001', '1997-04-12', 'Female', 'O positive', '101 Synthetic Test Street', 1, 3, 'First pregnancy, normotensive baseline'),
       (2, 'P-QA002', '+91 90000 00002', '1995-09-20', 'Female', 'A positive', '202 Synthetic Test Street', 1, 3, 'Second trimester routine monitoring'),
       (5, 'A-QA005', '+91 90000 00005', '1990-01-15', 'Female', 'B positive', 'Admin QA Office', 1, NULL, NULL)`,
    )

    // 4. Pregnancy details
    const lmpDate = futureDateIso(-196) // 28 weeks ago
    const eddDate = futureDateIso(84)   // 12 weeks ahead
    await conn.execute(
      `INSERT INTO pregnancy_details (user_id, last_menstrual_period, estimated_due_date, gestational_weeks, gestational_days, trimester, next_visit_clinic) VALUES
       (1, ?, ?, 28, 0, 3, 'Willow QA Maternity Clinic'),
       (2, ?, ?, 20, 0, 2, 'Willow QA Maternity Clinic')`,
      [lmpDate, eddDate, futureDateIso(-140), futureDateIso(140)],
    )

    // 5. Doctor availability (Mon–Fri 09:00-11:00 and 14:00-16:00 @ 30 min)
    const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
    for (const docId of [3, 4]) {
      for (const day of weekdays) {
        const active = ['Saturday', 'Sunday'].includes(day) ? 0 : 1
        await conn.execute(
          `INSERT INTO doctor_availability (doctor_id, weekday, start_time, end_time, slot_minutes, is_active) VALUES (?, ?, '09:00:00', '11:00:00', 30, ?)`,
          [docId, day, active],
        )
        if (active) {
          await conn.execute(
            `INSERT INTO doctor_availability (doctor_id, weekday, start_time, end_time, slot_minutes, is_active) VALUES (?, ?, '14:00:00', '16:00:00', 30, 1)`,
            [docId, day],
          )
        }
      }
    }

    // 6. Vitals (BP, Weight, Symptoms, Health vitals)
    await conn.execute(
      `INSERT INTO blood_pressure_logs (user_id, systolic, diastolic, pulse, notes) VALUES
       (1, 118, 76, 78, 'QA baseline reading'),
       (1, 120, 78, 80, 'Morning resting reading'),
       (2, 114, 72, 74, 'Patient 2 baseline')`,
    )
    await conn.execute(
      `INSERT INTO weight_logs (user_id, weight_kg, baseline_weight_kg, notes) VALUES
       (1, 63.50, 58.00, 'Week 27 weigh-in'),
       (1, 64.10, 58.00, 'Week 28 weigh-in')`,
    )
    await conn.execute(
      `INSERT INTO symptom_logs (user_id, symptom_name, severity, started_text, duration_text, ai_guidance) VALUES
       (1, 'Mild lower back ache', 'MILD', 'Yesterday evening', '2 hours', 'Maintain gentle posture support and hydration.')`,
    )
    await conn.execute(
      `INSERT INTO health_vitals (user_id, heart_rate, temperature, temperature_unit) VALUES (1, 78, 36.7, '°C')`,
    )

    // 7. Medications
    await conn.execute(
      `INSERT INTO medications (user_id, name, dosage_and_time, dosage, frequency, reminder_time, instructions, start_date, end_date, doctor_name, is_taken, is_active) VALUES
       (1, 'Prenatal Folic Acid QA', '1 tablet · 08:00', '400 mcg', 'Once daily', '08:00', 'Take after breakfast', CURDATE(), DATE_ADD(CURDATE(), INTERVAL 60 DAY), 'Dr QA Obstetrician', 0, 1),
       (1, 'Iron Supplement QA', '1 tablet · 13:00', '65 mg', 'Once daily', '13:00', 'Take with water', CURDATE(), DATE_ADD(CURDATE(), INTERVAL 60 DAY), 'Dr QA Obstetrician', 0, 1)`,
    )

    // 8. Seeded future appointment on next Monday 09:00 for Doctor 3
    const nextMon = futureWeekdayIso(1)
    await conn.execute(
      `INSERT INTO appointments (patient_id, doctor_id, doctor_name, doctor_specialty, appointment_date, appointment_time, is_in_person, appointment_type, location_notes, status) VALUES
       (1, 3, 'Dr QA Obstetrician', 'Obstetrics & Gynecology · Willow QA Maternity Clinic', ?, '09:00', 1, 'Antenatal Consultation', 'Room 3', 'Confirmed')`,
      [nextMon],
    )

    // 9. Doctor advice & conversation messages
    await conn.execute(
      `INSERT INTO doctor_advice (doctor_id, patient_id, subject, advice_text, save_copy) VALUES
       (3, 1, 'Weekly Hydration Reminder', 'Drink 2.5L of water daily and log blood pressure every morning.', 1)`,
    )
    await conn.execute(
      `INSERT INTO doctor_patient_conversations (conversation_id, doctor_id, patient_id, title, last_message, patient_unread_count, doctor_unread_count) VALUES
       ('conv_qa_3_1', 3, 1, 'Antenatal Care Thread', 'How are your iron tablets going?', 1, 0)`,
    )
    await conn.execute(
      `INSERT INTO doctor_patient_messages (conversation_id, doctor_id, patient_id, sender_id, sender_role, subject, message_text, is_read) VALUES
       ('conv_qa_3_1', 3, 1, 3, 'doctor', 'Check-in', 'How are your iron tablets going?', 0)`,
    )

    // 10. E-Prescription with known verification code 'QA-RX-2026'
    const rxCode = 'QA-RX-2026'
    const rxHash = crypto.createHash('sha256').update(rxCode).digest('hex')
    await conn.execute(
      `INSERT INTO e_prescriptions (prescription_id, prescription_code_hash, doctor_user_id, patient_user_id, doctor_name, hospital_name, diagnosis_note, doctor_instructions, status, expires_at) VALUES
       (1, ?, 3, 1, 'Dr QA Obstetrician', 'Willow QA Maternity Clinic', 'Routine Iron Supplementation', 'Take with vitamin C', 'issued', DATE_ADD(UTC_TIMESTAMP(), INTERVAL 7 DAY))`,
      [rxHash],
    )
    await conn.execute(
      `INSERT INTO e_prescription_items (prescription_id, medicine_name, strength, dosage, frequency, duration, quantity, instructions) VALUES
       (1, 'Ferrous Sulfate QA', '325 mg', '1 tablet', 'Once daily', '30 days', '30 tablets', 'Avoid taking with tea')`,
    )

    // 11. Notifications & Admin Settings
    await conn.execute(
      `INSERT INTO notifications (user_id, title, subtitle, detail_text, type, is_new, is_read) VALUES
       (1, 'Upcoming QA Checkup', 'Antenatal Consultation scheduled', 'Please arrive 10 minutes early.', 'APPOINTMENT', 1, 0),
       (3, 'New QA Patient Update', 'QA Patient One logged blood pressure', 'BP 120/78 mmHg', 'REMINDER', 1, 0),
       (5, 'System Audit Notice', 'QA test environment ready', 'All systems nominal.', 'REMINDER', 1, 0)`,
    )
    await conn.execute(
      `INSERT INTO admin_settings (admin_id, is_mfa_enabled, session_timeout_minutes) VALUES (5, 1, 30)`,
    )

    // 12. AI Chat Seed + Baby / Nutrition Plans
    await conn.execute(
      `INSERT INTO ai_chat_messages (user_id, conversation_id, sender, message_text) VALUES
       (1, 'qa-conv-1', 'USER', 'What foods support iron absorption during pregnancy?'),
       (1, 'qa-conv-1', 'AI', 'Vitamin C-rich foods such as citrus fruits paired with iron-rich meals can help improve non-heme iron absorption.')`,
    )
    const h24 = JSON.stringify([
      { id: 1, title: 'Hearing develops', subtitle: 'Auditory pathways responding', iconType: 'SOUND' },
      { id: 2, title: 'Regular sleep cycles', subtitle: 'Clear wake and rest intervals', iconType: 'MOVEMENT' },
    ])
    const h28 = JSON.stringify([
      { id: 1, title: 'Eyes can blink', subtitle: 'Eyelids partially open', iconType: 'SOUND' },
      { id: 2, title: 'Rapid brain growth', subtitle: 'Cortical folds deepening', iconType: 'MOVEMENT' },
    ])
    const p2 = JSON.stringify([
      { id: 1, title: 'Iron & Folate', subtitle: 'Supports maternal hemoglobin', iconType: 'IRON' },
      { id: 2, title: 'Calcium Balance', subtitle: 'Strengthens bone development', iconType: 'CALCIUM' },
    ])
    const p3 = JSON.stringify([
      { id: 1, title: 'Omega-3 DHA', subtitle: 'Third trimester brain support', iconType: 'IRON' },
      { id: 2, title: 'Mineral Hydration', subtitle: 'Steady amniotic & circulatory support', iconType: 'HYDRATION' },
    ])
    await conn.execute(
      `INSERT INTO baby_development (week, subtitle, length_cm_text, weight_gram_text, highlights) VALUES
       (24, 'Week 24 Development', '30 cm', '600 g', ?),
       (28, 'Week 28 Development', '37 cm', '1000 g', ?)`,
      [h24, h28],
    )
    await conn.execute(
      `INSERT INTO nutrition_plans (trimester, trimester_title, featured_meal_category, featured_meal_title, featured_meal_details, priorities) VALUES
       (2, 'Second Trimester Plan', 'Lunch', 'Lentil Spinach Bowl', 'Balanced iron and folate meal', ?),
       (3, 'Third Trimester Plan', 'Dinner', 'Quinoa Chickpea Plate', 'High protein & fiber support', ?)`,
      [p2, p3],
    )

    console.log('[seed] Seeded synthetic dataset cleanly into', config.db.database)
  } finally {
    await conn.end()
  }
}

if (require.main === module) {
  seedDatabase().catch((err) => {
    console.error('[seed] Failed:', err.message)
    process.exit(1)
  })
}

module.exports = { seedDatabase, futureDateIso, futureWeekdayIso }
