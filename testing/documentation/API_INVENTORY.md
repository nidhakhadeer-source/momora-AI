# Momora AI - Complete API & Database Reference Inventory

## API Groups Verified
- **Auth (`/auth/`)**: `login.php`, `signup.php`, `logout.php`, `forgot_password.php`, `reset_password.php`
- **Patient Domain**: `dashboard/patient_dashboard.php`, `pregnancy/pregnancy_details.php`, `profile/profile_fetch.php`, `profile/profile_edit.php`, `health/vitals.php`, `health/blood_pressure.php`, `health/weight.php`, `health/symptoms.php`, `baby/development.php`, `nutrition/plan.php`, `medication/reminders.php`, `appointments/appointments.php`, `appointments/appointment_cancel.php`, `appointments/upcoming_reminders.php`, `eprescription/patient_prescriptions.php`, `patient/advice_fetch.php`, `reports/reports.php`, `reports/download.php`
- **Doctor Domain (`/doctor/`)**: `dashboard.php`, `patients.php`, `patient_monitoring.php`, `patient_history.php`, `patient_summary.php`, `availability.php`, `schedule.php`, `appointment_confirm.php`, `appointment_cancel.php`, `advice.php`, `profile_fetch.php`, `profile_update.php`
- **E-Prescription & Pharmacy (`/eprescription/`)**: `issue.php`, `patient_prescriptions.php`, `verify.php`, `dispense.php`
- **Admin Domain (`/admin/`)**: `dashboard.php`, `doctors.php`, `patients.php`, `profile.php`, `settings.php`, `audit.php`, `sessions.php`, `change_password.php`
- **Messaging & Notifications**: `messages/send.php`, `messages/conversation.php`, `messages/doctor_inbox.php`, `notifications/notification_fetch.php`, `notifications/notification_create.php`, `notifications/notification_mark_all_read.php`, `notifications/register_token.php`, `notifications/unregister_token.php`
- **AI & ML**: `ai/chat.php`, `ai/chat_history.php`, `ml_prediction/predict.php`

For exact table schema, refer to `testing/config/test-schema.sql`.
