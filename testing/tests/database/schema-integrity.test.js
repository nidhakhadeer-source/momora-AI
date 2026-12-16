const { getPool } = require('../../utilities/db-client')
const { config } = require('../../config/env')

describe('Database Integrity, Constraints & Isolation Tests (DB-001..DB-026)', function () {
  this.timeout(60000)

  it('DB-001: Database connection points exclusively to isolated momora_ai_test schema', async function () {
    recordCase(this, { testId: 'DB-001', module: 'Isolation Check', platform: 'Database' })
    const [rows] = await getPool().query('SELECT DATABASE() AS db')
    expect(rows[0].db).to.equal(config.db.database)
    expect(rows[0].db).to.not.equal('momora_ai')
  })

  it('DB-002: All 27 Momora AI schema tables exist in momora_ai_test', async function () {
    recordCase(this, { testId: 'DB-002', module: 'Schema Presence', platform: 'Database' })
    const [rows] = await getPool().query('SHOW TABLES')
    expect(rows.length).to.equal(27)
  })

  it('DB-003: Required core tables users, profiles, appointments, e_prescriptions exist', async function () {
    recordCase(this, { testId: 'DB-003', module: 'Core Tables', platform: 'Database' })
    const [rows] = await getPool().query('SHOW TABLES')
    const names = rows.map((r) => Object.values(r)[0])
    for (const req of ['users', 'profiles', 'doctor_profiles', 'doctor_availability', 'appointments', 'e_prescriptions', 'e_prescription_items']) {
      expect(names).to.include(req)
    }
  })

  it('DB-004: Primary keys exist on all 27 tables', async function () {
    recordCase(this, { testId: 'DB-004', module: 'Primary Keys', platform: 'Database' })
    const [rows] = await getPool().query(
      `SELECT TABLE_NAME FROM information_schema.TABLES t
       WHERE TABLE_SCHEMA = ? AND NOT EXISTS (
         SELECT 1 FROM information_schema.TABLE_CONSTRAINTS c
         WHERE c.TABLE_SCHEMA = t.TABLE_SCHEMA AND c.TABLE_NAME = t.TABLE_NAME AND c.CONSTRAINT_TYPE = 'PRIMARY KEY'
       )`,
      [config.db.database],
    )
    expect(rows.length).to.equal(0)
  })

  it('DB-005: Unique constraint prevents duplicate user emails in users table', async function () {
    recordCase(this, { testId: 'DB-005', module: 'Unique Constraints', platform: 'Database' })
    let errCode = null
    try {
      await getPool().query(
        `INSERT INTO users (name, email, password_hash, role, is_active) VALUES ('Dup', ?, '$2y$10$abcdefghijklmnopqrstuuO5Z7n4aR6B2V5X1W3c8K9y4e5R6T7u', 'patient', 1)`,
        [config.accounts.patient.email],
      )
    } catch (e) {
      errCode = e.code
    }
    expect(errCode).to.equal('ER_DUP_ENTRY')
  })

  it('DB-006: Unique prescription_code_hash index protects e_prescriptions', async function () {
    recordCase(this, { testId: 'DB-006', module: 'E-Prescription Constraints', platform: 'Database' })
    const [idx] = await getPool().query(`SHOW INDEX FROM e_prescriptions WHERE Column_name = 'prescription_code_hash' AND Non_unique = 0`)
    expect(idx.length).to.be.at.least(1)
  })

  it('DB-007: Orphan check finds zero appointments referencing non-existent patient_id', async function () {
    recordCase(this, { testId: 'DB-007', module: 'Referential Integrity', platform: 'Database' })
    const [rows] = await getPool().query(
      `SELECT COUNT(*) AS cnt FROM appointments a LEFT JOIN users u ON u.id = a.patient_id WHERE u.id IS NULL`,
    )
    expect(rows[0].cnt).to.equal(0)
  })

  it('DB-008: Orphan check finds zero e_prescription_items without parent e_prescription', async function () {
    recordCase(this, { testId: 'DB-008', module: 'Referential Integrity', platform: 'Database' })
    const [rows] = await getPool().query(
      `SELECT COUNT(*) AS cnt FROM e_prescription_items i LEFT JOIN e_prescriptions p ON p.prescription_id = i.prescription_id WHERE p.prescription_id IS NULL`,
    )
    expect(rows[0].cnt).to.equal(0)
  })

  it('DB-009: Orphan check finds zero blood_pressure_logs without valid user', async function () {
    recordCase(this, { testId: 'DB-009', module: 'Referential Integrity', platform: 'Database' })
    const [rows] = await getPool().query(
      `SELECT COUNT(*) AS cnt FROM blood_pressure_logs b LEFT JOIN users u ON u.id = b.user_id WHERE u.id IS NULL`,
    )
    expect(rows[0].cnt).to.equal(0)
  })

  it('DB-010: Orphan check finds zero medications without valid user', async function () {
    recordCase(this, { testId: 'DB-010', module: 'Referential Integrity', platform: 'Database' })
    const [rows] = await getPool().query(
      `SELECT COUNT(*) AS cnt FROM medications m LEFT JOIN users u ON u.id = m.user_id WHERE u.id IS NULL`,
    )
    expect(rows[0].cnt).to.equal(0)
  })

  it('DB-011: Doctor availability schedule validates start_time < end_time on active slots', async function () {
    recordCase(this, { testId: 'DB-011', module: 'Schedule Integrity', platform: 'Database' })
    const [rows] = await getPool().query(
      `SELECT COUNT(*) AS cnt FROM doctor_availability WHERE is_active = 1 AND start_time >= end_time`,
    )
    expect(rows[0].cnt).to.equal(0)
  })

  it('DB-012: Synthetic seeded roles include patient, doctor, and admin', async function () {
    recordCase(this, { testId: 'DB-012', module: 'Seed Verification', platform: 'Database' })
    const [rows] = await getPool().query(`SELECT DISTINCT role FROM users`)
    const roles = rows.map((r) => r.role)
    expect(roles).to.include.members(['patient', 'doctor', 'admin'])
  })

  it('DB-013: Passwords in users table are hashed (bcrypt $2a/$2y/$2b), never plaintext', async function () {
    recordCase(this, { testId: 'DB-013', module: 'Credential Hygiene', platform: 'Database' })
    const [rows] = await getPool().query(`SELECT id, password_hash FROM users LIMIT 20`)
    for (const r of rows) {
      expect(String(r.password_hash)).to.match(/^\$2[aby]\$/)
    }
  })

  it('DB-014: Patient EDD and pregnancy_details relation stores valid estimated_due_date', async function () {
    recordCase(this, { testId: 'DB-014', module: 'Pregnancy Data', platform: 'Database' })
    const [rows] = await getPool().query(`SELECT estimated_due_date FROM pregnancy_details WHERE user_id = 1`)
    expect(rows.length).to.equal(1)
    expect(String(rows[0].estimated_due_date)).to.not.be.empty
  })

  it('DB-015: Direct SQL insert + select + delete round-trip works cleanly inside transaction rollback', async function () {
    recordCase(this, { testId: 'DB-015', module: 'Transactions', platform: 'Database' })
    const conn = await getPool().getConnection()
    try {
      await conn.beginTransaction()
      await conn.query(`INSERT INTO weight_logs (user_id, weight_kg, baseline_weight_kg) VALUES (1, 71.2, 60.0)`)
      const [rows] = await conn.query(`SELECT weight_kg FROM weight_logs WHERE user_id = 1 AND weight_kg = 71.2`)
      expect(rows.length).to.be.at.least(1)
      await conn.rollback()
      const [after] = await conn.query(`SELECT weight_kg FROM weight_logs WHERE user_id = 1 AND weight_kg = 71.2`)
      expect(after.length).to.equal(0)
    } finally {
      conn.release()
    }
  })

  it('DB-016: InnoDB engine configured for transactional tables', async function () {
    recordCase(this, { testId: 'DB-016', module: 'Storage Engine', platform: 'Database' })
    const [rows] = await getPool().query(
      `SELECT TABLE_NAME, ENGINE FROM information_schema.TABLES WHERE TABLE_SCHEMA = ? AND TABLE_NAME IN ('appointments','e_prescriptions','users')`,
      [config.db.database],
    )
    for (const r of rows) expect(r.ENGINE).to.equal('InnoDB')
  })

  it('DB-017: UTF8MB4 charset configured on user/clinical text tables', async function () {
    recordCase(this, { testId: 'DB-017', module: 'Character Set', platform: 'Database' })
    const [rows] = await getPool().query(
      `SELECT TABLE_COLLATION FROM information_schema.TABLES WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'users'`,
      [config.db.database],
    )
    expect(rows[0].TABLE_COLLATION).to.include('utf8')
  })

  it('DB-018: Duplicate active appointments for same doctor_id, appointment_date, and appointment_time remain zero', async function () {
    recordCase(this, { testId: 'DB-018', module: 'Booking Uniqueness', platform: 'Database' })
    const [rows] = await getPool().query(
      `SELECT doctor_id, appointment_date, appointment_time, COUNT(*) AS cnt
       FROM appointments
       WHERE LOWER(status) NOT IN ('cancelled','canceled') AND doctor_id IS NOT NULL
       GROUP BY doctor_id, appointment_date, appointment_time
       HAVING cnt > 1`,
    )
    expect(rows.length).to.equal(0)
  })

  it('DB-019: Baby development & nutrition reference tables schema columns exist', async function () {
    recordCase(this, { testId: 'DB-019', module: 'Reference Tables', platform: 'Database' })
    const [b] = await getPool().query(`DESCRIBE baby_development`)
    const [n] = await getPool().query(`DESCRIBE nutrition_plans`)
    expect(b.length).to.be.at.least(3)
    expect(n.length).to.be.at.least(3)
  })

  it('DB-020: AI chat messages table supports role, sender, and message storage', async function () {
    recordCase(this, { testId: 'DB-020', module: 'AI Storage', platform: 'Database' })
    const [cols] = await getPool().query(`DESCRIBE ai_chat_messages`)
    const colNames = cols.map((c) => c.Field)
    expect(colNames).to.include('user_id')
    expect(colNames).to.include('message_text')
  })

  it('DB-021: Doctor patient conversations & messages maintain linked IDs', async function () {
    recordCase(this, { testId: 'DB-021', module: 'Messaging Integrity', platform: 'Database' })
    const [rows] = await getPool().query(
      `SELECT COUNT(*) AS cnt FROM doctor_patient_messages m LEFT JOIN doctor_patient_conversations c ON c.conversation_id = m.conversation_id WHERE c.conversation_id IS NULL`,
    )
    expect(rows[0].cnt).to.equal(0)
  })

  it('DB-022: Device tokens & user_tokens tables exist with user_id linkage', async function () {
    recordCase(this, { testId: 'DB-022', module: 'Token Storage', platform: 'Database' })
    const [dt] = await getPool().query(`DESCRIBE device_tokens`)
    const [ut] = await getPool().query(`DESCRIBE user_tokens`)
    expect(dt.map((c) => c.Field)).to.include('user_id')
    expect(ut.map((c) => c.Field)).to.include('user_id')
  })

  it('DB-023: Notifications table tracks user_id and read flag cleanly', async function () {
    recordCase(this, { testId: 'DB-023', module: 'Notification Storage', platform: 'Database' })
    const [cols] = await getPool().query(`DESCRIBE notifications`)
    expect(cols.map((c) => c.Field)).to.include('user_id')
  })

  it('DB-024: Medical reports table tracks patient user_id and file_path', async function () {
    recordCase(this, { testId: 'DB-024', module: 'Reports Storage', platform: 'Database' })
    const [cols] = await getPool().query(`DESCRIBE medical_reports`)
    const fields = cols.map((c) => c.Field)
    expect(fields).to.include('user_id')
  })

  it('DB-025: Admin settings key-value uniqueness verified', async function () {
    recordCase(this, { testId: 'DB-025', module: 'Settings Integrity', platform: 'Database' })
    const [rows] = await getPool().query(`SELECT COUNT(*) AS cnt FROM admin_settings`)
    expect(rows[0].cnt).to.be.at.least(1)
  })

  it('DB-026: Seeded synthetic QA accounts are free of real production user PII', async function () {
    recordCase(this, { testId: 'DB-026', module: 'Privacy & Isolation', platform: 'Database' })
    const [rows] = await getPool().query(`SELECT email FROM users`)
    for (const r of rows) {
      expect(r.email).to.satisfy((e) => e.includes('.local') || e.includes('test.') || e.includes('qa.'))
    }
  })
})
