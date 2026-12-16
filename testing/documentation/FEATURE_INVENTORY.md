# Momora AI - Feature, API & Database Inventory

## Functional Modules Covered Across Web & Android
1. **Onboarding, Role Selection & Auth**: Onboarding, 3-role selection (`patient`, `doctor`, `admin`), Email/Password Login, Patient Sign Up, Forgot Password, Reset Password, Session persistence & Sign Out.
2. **Patient Portal**: Synchronized Dashboard (EDD, week/day, trimester), Pregnancy Details, Health Overview, Blood Pressure Tracker, Weight Tracker, Symptom Logger, Maternal Health ML Assessment (6 physiological inputs + experimental disclaimer), Baby Development, Nutrition Plan, Medications & Exact Reminders, 30-Minute Appointments Booking/Cancellation (Visit Mode removed), Medical Reports, AI Chat/SLM/RAG, Doctor Advice Messaging, Compact Patient E-Prescriptions (Active/History + View Details), Notifications, Patient Profile.
3. **Doctor Portal**: Doctor Dashboard, Assigned Patients + Search, Patient Monitoring Charts, Doctor Consultations & Advice Reply, Doctor Schedule, Weekly Clinic Availability (30-min dynamic generation), Issue SHA-256 E-Prescription, Doctor Notifications & Profile.
4. **Admin Portal**: Admin Dashboard, Doctors Directory + Onboarding + Search, Patient Assignment Directory, Simplified Pharmacy Verification (`Verify code & dispense e-prescriptions` + `Dispense` once-only enforcement + discreet demo disclosure), Admin Settings, Admin Profile.

## Database Tables (27 Total)
`admin_settings`, `ai_chat_messages`, `appointment_notification_log`, `appointments`, `baby_development`, `blood_pressure_logs`, `device_tokens`, `doctor_advice`, `doctor_availability`, `doctor_patient_conversations`, `doctor_patient_messages`, `doctor_profiles`, `e_prescription_items`, `e_prescriptions`, `health_vitals`, `medical_reports`, `medication_logs`, `medications`, `notifications`, `nutrition_plans`, `password_resets`, `pregnancy_details`, `profiles`, `symptom_logs`, `user_tokens`, `users`, `weight_logs`.
