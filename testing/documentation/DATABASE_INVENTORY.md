# Momora AI - Database Schema Inventory (`momora_ai_test`)

Source DDL: `testing/config/test-schema.sql` (27 InnoDB UTF8MB4 tables).

| Table | Primary Relationship | Role in Testing |
| --- | --- | --- |
| `users` | PK `id`, Unique `email` | Synthetic patients, doctors, inactive doctor, admin |
| `profiles` | `user_id`, `assigned_doctor_id` | EDD (`2026-07-14`), gestational sync, profile photos |
| `doctor_profiles` | `user_id` | Specialty, qualification, hospital/clinic |
| `doctor_availability` | `doctor_id` | Weekday active consultation windows & `slot_minutes` |
| `appointments` | `patient_id`, `doctor_id` | 30-min booking, cancellation, double-book race checks |
| `e_prescriptions` & `e_prescription_items` | `verification_code` (unique) | Doctor issue, SHA-256 hash, Admin pharmacy dispense |
| `blood_pressure_logs`, `weight_logs`, `symptom_logs`, `health_vitals` | `user_id` | Patient self-tracking + Doctor monitoring sync |
| `medications`, `medication_logs` | `user_id` | Reminders (`08:00`, `13:00`) + dose logs |
| `doctor_advice`, `doctor_patient_conversations`, `doctor_patient_messages` | `doctor_id`, `patient_id` | Messaging & care advice sync |
| `ai_chat_messages`, `notifications`, `medical_reports`, `admin_settings`, `user_tokens`, `device_tokens`, `password_resets`, `baby_development`, `nutrition_plans`, `pregnancy_details`, `appointment_notification_log` | `user_id` | Supporting feeds, auth tokens, push tokens & AI logs |
