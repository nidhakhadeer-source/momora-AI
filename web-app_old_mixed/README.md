# Momora AI — Web Application

A responsive React, Vite, and TypeScript web client for the **Momora AI** maternal healthcare platform. It connects directly to the existing Momora AI PHP REST backend and MySQL database (`momora_ai`), providing full feature parity with the native Android application across **Patient**, **Doctor**, and **Admin** portals.

---

## Table of Contents

- [1. Project Overview](#1-project-overview)
- [2. Technology Stack](#2-technology-stack)
- [3. System Architecture](#3-system-architecture)
- [4. Folder Structure](#4-folder-structure)
- [5. Android vs. Web Feature Comparison](#5-android-vs-web-feature-comparison)
- [6. API Integration Documentation](#6-api-integration-documentation)
- [7. Database Integration Overview](#7-database-integration-overview)
- [8. AI, SLM & Context Grounding Integration](#8-ai-slm--context-grounding-integration)
- [9. Installation & Execution Instructions](#9-installation--execution-instructions)
- [10. Environment Variable Configuration](#10-environment-variable-configuration)
- [11. Production Deployment Instructions](#11-production-deployment-instructions)
- [12. Testing & Verification Report](#12-testing--verification-report)
- [13. Known Limitations](#13-known-limitations)

---

## 1. Project Overview

Momora AI supports coordinated prenatal care across three role-isolated workspaces backed by a single source of truth:

- **Patient Portal**: Gestational tracking (LMP/EDD & countdown), daily dashboard summary, blood pressure & maternal weight trend charts, symptom logger with rule-based & AI red-flag triage, week-by-week fetal milestones, trimester nutrition planning, medication reminders & adherence logs, appointment booking/rescheduling/cancellation, medical report vault, multimodal AI companion, two-way doctor consultations, digital e-prescriptions, and notification management.
- **Doctor Portal**: Clinical summary dashboard, assigned patient directory (paginated & searchable), longitudinal medical history & 7-section clinical summary generator, 7/14/30-day vitals monitoring charts, two-way patient messaging with voice/file attachments, appointment schedule management (confirm/reschedule/cancel), weekly availability editor, and multi-medicine e-prescription issuance.
- **Admin Portal**: System overview with 7-day patient registration bar chart, doctor directory (add, edit, activate/deactivate), patient directory (activate/deactivate), pharmacy `MOM-XXXXXXXX` e-prescription verification & dispensing workflow, and security governance (password rotation, session timeout policy, active token revocation, audit trail).

---

## 2. Technology Stack

### Web Application (`web-app/`)

| Layer | Technology | Version |
| :--- | :--- | :--- |
| **UI Framework** | React | `^19.3.1` |
| **Language** | TypeScript | `~7.0.2` |
| **Build Tool** | Vite | `^8.4.0` |
| **Styling** | Tailwind CSS (`@tailwindcss/vite`) | `^4.3.5` |
| **Routing** | React Router DOM (`React.lazy` route splitting) | `^7.18.7` |
| **HTTP Client** | Axios (centralized interceptors & FormData/URLSearchParams) | `^1.22.0` |
| **Icons** | Lucide React | `^1.87.0` |
| **Linter** | Oxlint | `^1.94.0` |

### Shared Platform Backend & AI Runtime

| Layer | Technology | Details |
| :--- | :--- | :--- |
| **Backend API** | PHP (PDO) on Apache (XAMPP) | Located at `c:\xamp\htdocs\momora-AI` |
| **Database** | MySQL (`momora_ai`) | 27 normalized tables shared identically with Android |
| **AI Service** | Python FastAPI (`ai_service/main.py`) | Runs locally at `127.0.0.1:8000` |
| **SLM / Vision** | Ollama | `qwen2.5:3b` (text & clinical summaries) + `llava-phi3` (vision) |
| **Speech-to-Text** | Vosk | Offline `.wav` transcription (`16 kHz` / PCM WAV support) |

---

## 3. System Architecture

```text
+--------------------------+       +----------------------------------+
|   Android App (Kotlin)   |       |   React + Vite Web App (5173)    |
|  RetrofitClient + Bearer |       |  Axios + /momora-api Vite Proxy  |
+------------+-------------+       +-----------------+----------------+
             |                                       |
             v (ngrok HTTPS tunnel)                  v (HTTP proxy)
+---------------------------------------------------------------------+
|              PHP REST API Backend (c:\xamp\htdocs\momora-AI)        |
|  Auth/RBAC (user_tokens Bearer) | Multipart Uploads | PDO Queries  |
+----------------------------------+----------------------------------+
                                   |
          +------------------------+------------------------+
          v                                                 v
+------------------------+                     +---------------------------+
|   MySQL (momora_ai)    |                     | FastAPI AI Service (8000) |
| 27 Relational Tables   |                     | Ollama qwen2.5:3b /       |
|                        |                     | llava-phi3 + Vosk STT     |
+------------------------+                     +---------------------------+
```

- **Single Backend Contract**: Every HTTP request in `web-app/src/services/` mirrors `app/src/main/java/com/example/SIMATS/data/remote/ApiService.kt` with matching endpoints, form/JSON/multipart payload keys, and response schemas.
- **No Duplication**: `web-app/` contains strictly client UI, routing, Axios wrappers, and TypeScript types (`src/`, `public/`, `dist/`, `node_modules/`). No duplicate server logic, database schemas, or AI pipelines exist inside `web-app/`.

---

## 4. Folder Structure

```text
MomoraAI/
├── app/                         # Native Android Kotlin + Jetpack Compose application
├── ai_service/                  # FastAPI + Ollama + Vosk local AI microservice
│   └── main.py
└── web-app/                     # React + Vite + TypeScript web client
    ├── public/
    ├── index.html
    ├── package.json
    ├── vite.config.ts           # Proxy (/momora-api -> backend) & vendor chunk splitting
    └── src/
        ├── components/          # UI primitives, charts, Sidebar, Navbar, RouteBoundary
        ├── hooks/               # useAuth, useTheme, useToast, useDebouncedValue
        ├── layouts/             # AuthLayout, DashboardLayout (skip links & suspense)
        ├── pages/
        │   ├── admin/           # AdminDashboard, Doctors, AddDoctor, Patients, Pharmacy, Settings, Profile
        │   ├── auth/            # Onboarding, RoleSelect, Login, SignUp, ForgotPassword, ResetPassword
        │   ├── doctor/          # DoctorDashboard, AssignedPatients, History, Monitoring, Consultations, Schedule, Availability, IssuePrescription, Profile
        │   ├── patient/         # PatientDashboard, Pregnancy, Health, BP, Weight, Symptoms, BabyDev, Nutrition, Medications, Appointments, Reports, AiChat, DoctorAdvice, Prescriptions, Profile
        │   └── shared/          # NotificationsPage
        ├── routes/              # Lazy-loaded AppRouter, ProtectedRoute, GuestOnlyRoute, navigation map
        ├── services/            # Centralized apiClient + modular domain API services
        ├── store/               # AuthContext, ThemeContext, ToastContext
        ├── types/               # API, auth, patient, doctor, admin, messaging, e-prescription interfaces
        └── utils/               # WAV audioRecorder, formatters, formData builders, media URL helpers, storage
```

---

## 5. Android vs. Web Feature Comparison

All **38 domain screens** wired in Android `NavGraph.kt` (`Screen.kt`) are implemented in `web-app` via role-guarded routes in `src/routes/AppRouter.tsx`, plus dedicated web Forgot/Reset Password flows:

| Module | Android Screen (`Screen.kt`) | Web Route (`AppRouter.tsx`) | Status |
| :--- | :--- | :--- | :--- |
| **Auth & Onboarding** | `Onboarding`, `RoleSelect`, `Login`, `SignUp` | `/`, `/role-select`, `/login`, `/signup` | Parity verified |
| **Password Recovery** | *API endpoints only in `ApiService.kt`* | `/forgot-password`, `/reset-password` | Web UI added & verified |
| **Patient Dashboard** | `Home` | `/patient/dashboard` | Parity verified |
| **Pregnancy & Education** | `DueDate`, `BabyDevelopment`, `Nutrition` | `/patient/pregnancy`, `/patient/baby-development`, `/patient/nutrition` | Parity verified |
| **Health & Vitals** | `HealthReport`, `BloodPressure`, `WeightTracker`, `Symptom` | `/patient/health`, `/patient/blood-pressure`, `/patient/weight`, `/patient/symptoms` | Parity verified |
| **Care & Appointments** | `Medication`, `AppointmentsCalendar`, `MedicalReports` | `/patient/medications`, `/patient/appointments`, `/patient/reports` | Parity verified (see report upload caveat in §13) |
| **AI & Messaging** | `AiChat`, `PatientDoctorAdvice`, `PatientEPrescriptions` | `/patient/ai-chat`, `/patient/doctor-advice`, `/patient/prescriptions` | Parity verified |
| **Doctor Portal** | `DoctorDashboard`, `AssignedPatients`, `PatientHistory`, `PatientHealthMonitoring`, `DoctorAdvice`, `DoctorSchedule`, `DoctorAvailability`, `DoctorEPrescription`, `DoctorProfile`, `DoctorNotifications` | `/doctor/dashboard`, `/doctor/patients`, `/doctor/patients/:patientId`, `/doctor/patients/:patientId/monitoring`, `/doctor/consultations`, `/doctor/schedule`, `/doctor/availability`, `/doctor/prescriptions/new`, `/doctor/profile`, `/doctor/notifications` | Parity verified |
| **Admin Portal** | `AdminDashboard`, `ManageDoctors`, `AddDoctor`, `ManagePatients`, `PharmacyVerification`, `AdminSettings`, `AdminProfile`, `AdminNotifications` | `/admin/dashboard`, `/admin/doctors`, `/admin/doctors/new`, `/admin/patients`, `/admin/pharmacy-verification`, `/admin/settings`, `/admin/profile`, `/admin/notifications` | Parity verified |
| **Notifications & Profile** | Role-specific Notification & Profile screens | `/<role>/notifications`, `/<role>/profile` | Parity verified |

### Platform Differences

- **Mobile Hardware / Native Integrations**: Android includes FCM background push notifications (`MomoraFirebaseMessagingService`), local medication AlarmManager alerts, and hardware back-button exit confirmation. Web replaces these with an in-app unread notification badge & inbox, browser `MediaDevices` PCM `.wav` recording (`src/utils/audioRecorder.ts`), and responsive `Sidebar` + `MobileBottomNav`.
- **Unwired Android Template Packages**: Note that `app/src/main/java/com/example/SIMATS/ui/` contains several standalone/unwired UI packages (`checkin`, `contraction`, `dailyplan`, `exercise`, `glucose`, `goals`, `healthhistory`, `hydration`, `kickcounter`, `kickhistory`, `learn`, `privacyconsent`, `sleepinsights`, `symptominsights`, `timeline`, `visitprep`, `welcome`, `articledetail`) that are **not** registered in `Screen.kt` or `NavGraph.kt` and have no PHP backend endpoints. As per project scope, no synthetic backend endpoints or unbacked web clones were fabricated for those unwired folders.

---

## 6. API Integration Documentation

All HTTP requests route through `src/services/apiClient.ts` (`VITE_API_BASE_URL`, defaulting to `/momora-api` in Vite dev proxy).

- **Authentication Header**: Injects `Authorization: Bearer <token>` from `localStorage` (`momora_auth_token`) after verifying client expiry (`isTokenExpired`).
- **401 Handling**: Automatically clears local session and dispatches `momora:session-expired` so `AuthContext` logs out cleanly with a session-expired message.
- **Blob Error Extraction**: Failed `apiFetchBlob` requests parse `Blob` JSON error payloads into `ApiError.message`.
- **Protected Media**: `resolveProtectedMediaUrl()` appends `?token=<bearer>` for inline authenticated `<img>` and `<audio>` elements (`messages/download_attachment.php`).

| Service File | Backend PHP Endpoints Integrated |
| :--- | :--- |
| `authService.ts` | `auth/login.php`, `auth/signup.php`, `auth/logout.php`, `auth/forgot_password.php`, `auth/reset_password.php` |
| `patientService.ts` | `profile/profile_fetch.php`, `profile/profile_update.php`, `profile/profile_photo_upload.php`, `dashboard/patient_dashboard.php`, `pregnancy/pregnancy_details.php`, `health/vitals.php`, `health/blood_pressure.php`, `health/weight.php`, `health/symptoms.php`, `baby/development.php`, `nutrition/plan.php`, `medication/reminders.php`, `appointments/appointments.php`, `appointments/appointment_reschedule.php`, `appointments/appointment_cancel.php`, `reports/reports.php`, `reports/download.php`, `patient/advice_fetch.php` |
| `doctorService.ts` | `doctor/dashboard.php`, `doctor/patients.php`, `doctor/patient_history.php`, `doctor/patient_summary.php`, `doctor/patient_monitoring.php`, `doctor/advice.php`, `doctor/schedule.php`, `doctor/appointment_confirm.php`, `doctor/appointment_reschedule.php`, `doctor/appointment_cancel.php`, `doctor/availability.php`, `doctor/profile_fetch.php`, `doctor/profile_update.php` |
| `messagingService.ts` | `messages/doctor_inbox.php`, `messages/conversation.php`, `messages/send.php`, `messages/download_attachment.php`, `notifications/notifications.php`, `notifications/notification_mark_read.php` |
| `eprescriptionService.ts` | `eprescription/issue.php`, `eprescription/patient_prescriptions.php`, `eprescription/verify.php`, `eprescription/dispense.php` |
| `adminService.ts` | `admin/dashboard.php`, `admin/doctors.php`, `admin/patients.php`, `admin/settings.php`, `admin/change_password.php`, `admin/session_timeout.php`, `admin/sessions.php`, `admin/audit.php`, `admin/profile.php` |
| `aiService.ts` | `ai/chat.php`, `ai/transcribe.php` |

---

## 7. Database Integration Overview

The web client reads and writes exclusively through PHP PDO endpoints backed by MySQL database `momora_ai` (`c:\xamp\htdocs\momora-AI\config\config.php`), encompassing 27 tables:

- **Identity & Auth**: `users`, `user_tokens`, `password_resets`, `device_tokens`, `profiles`, `doctor_profiles`
- **Pregnancy & Monitoring**: `pregnancy_details`, `baby_development`, `nutrition_plans`, `health_vitals`, `blood_pressure_logs`, `weight_logs`, `symptom_logs`
- **Care, Scheduling & Records**: `medications`, `medication_logs`, `appointments`, `appointment_notification_log`, `medical_reports`, `doctor_availability`
- **Communication & Prescriptions**: `doctor_advice`, `doctor_patient_conversations`, `doctor_patient_messages`, `notifications`, `e_prescriptions`, `e_prescription_items`
- **AI & Admin Governance**: `ai_chat_messages`, `admin_settings`

---

## 8. AI, SLM & Context Grounding Integration

Momora AI reuses the existing Python FastAPI microservice (`ai_service/main.py`) and local Ollama daemon via PHP middleware (`ai/ai_assistant.php`, `ai/ai_service.php`, `doctor/patient_summary.php`) — **no AI keys or model logic reside in the frontend**:

1. **Relational SQL Context Grounding (Non-Vector Retrieval)**:
   - On `POST ai/chat.php` (`ai/ai_assistant.php`), PHP queries `pregnancy_details` joined with `baby_development` for the authenticated patient's gestational age, trimester, fetal length/weight estimates, and milestones, alongside recent `ai_chat_messages` turns. This structured context is passed directly into `ai_service` (`/chat`) as `UserContext` and `history`.
   - Note: No vector database or embedding index is used; retrieval is SQL-based patient context grounding directly from `momora_ai`.
2. **Red-Flag Safety Guardrails**:
   - `ai/ai_service.php` runs `detectPregnancyEmergency()` (e.g., heavy bleeding, severe abdominal pain, blurred vision, reduced fetal movement) and `isNonPregnancyQuery()` before/alongside generation, surfacing emergency red-flag escalation UI (`is_emergency: true`) in `AiChatPage.tsx`.
3. **Multimodal Local SLM Execution**:
   - **Text Guidance**: Ollama `qwen2.5:3b` via FastAPI `POST /chat` (`keep_alive: 30m`, `num_ctx: 1024`, `num_predict: 220`).
   - **Image Inspection**: Ollama `llava-phi3` via `/api/generate` when an image (`JPG`/`PNG`/`WEBP`, max 5 MB) is attached.
   - **Voice Note Speech-to-Text**: Browser captures PCM `.wav` via Web Audio API (`src/utils/audioRecorder.ts`), uploads to `ai/transcribe.php`, and transcribes offline via Vosk in `POST /transcribe`.
4. **7-Section Doctor Clinical Summary**:
   - `doctor/patient_summary.php` aggregates patient records and calls `POST /doctor/patient-summary`, returning 7 deterministic clinical sections plus non-diagnostic clinician disclaimers.

---

## 9. Installation & Execution Instructions

### Prerequisites

- **Node.js** (tested on `v26.14.0`) & `npm`
- **XAMPP** (Apache + MySQL running with `c:\xamp\htdocs\momora-AI` and `momora_ai` DB)
- **Python 3.10+** + **Ollama** (`qwen2.5:3b` and `llava-phi3` pulled) for live AI responses

### 1. Start Backend & AI Runtime

1. Start **Apache** and **MySQL** in XAMPP Control Panel.
2. Start Ollama (`ollama serve`) and FastAPI AI service from `MomoraAI/ai_service`:
   ```powershell
   .\.venv\Scripts\uvicorn.exe main:app --host 127.0.0.1 --port 8000
   ```

### 2. Install & Run Web App

```powershell
cd web-app
npm install
npm run dev
```

Open `http://localhost:5173/` in Chrome, Edge, or Firefox.

### 3. Available Scripts (`web-app/package.json`)

- `npm run dev` — Start Vite development server with `/momora-api` proxy on port `5173`
- `npm run build` — Run `tsc -b` type-checking + `vite build` production bundle (`dist/`)
- `npm run lint` — Run `oxlint` across `src/`
- `npm run preview` — Preview built `dist/` bundle locally

---

## 10. Environment Variable Configuration

### Frontend (`web-app/.env`)

```dotenv
VITE_API_BASE_URL=/momora-api
VITE_API_TARGET_URL=http://localhost/momora-AI
VITE_APP_NAME=Momora AI
VITE_API_TIMEOUT_MS=30000
```

- `VITE_API_BASE_URL`: Base URL used by `apiClient` and media URL resolution (`/momora-api` in dev via Vite proxy; direct backend URL or reverse-proxy path in production).
- `VITE_API_TARGET_URL`: Vite dev-server proxy target pointing to XAMPP Apache.
- `VITE_API_TIMEOUT_MS`: Default Axios timeout (`30000` ms; multipart uploads override to `90000` ms, AI summary overrides to `60000` ms).

*Security Note*: Database credentials and AI keys reside strictly in `c:\xamp\htdocs\momora-AI\config\config.php` and `ai_service\.env`; none are bundled in `web-app`.

---

## 11. Production Deployment Instructions

1. Configure production `VITE_API_BASE_URL` (e.g., `/momora-AI` when hosted on the same origin as Apache, or your HTTPS API origin with matching `Access-Control-Allow-Origin` headers in PHP).
2. Build static assets:
   ```powershell
   cd web-app
   npm run build
   ```
3. Serve the generated `web-app/dist/` folder via Apache/Nginx/static host with SPA history fallback to `index.html` for client routes (`/patient/*`, `/doctor/*`, `/admin/*`). Example Apache `.htaccess` inside `dist/`:
   ```apache
   RewriteEngine On
   RewriteBase /
   RewriteRule ^index\.html$ - [L]
   RewriteCond %{REQUEST_FILENAME} !-f
   RewriteCond %{REQUEST_FILENAME} !-d
   RewriteRule . /index.html [L]
   ```
4. Verify `GET /api_target/baby/development.php?week=24` and login endpoints return `200 OK` over HTTPS, and ensure `ai_service` (`127.0.0.1:8000`) + Ollama are running as background services if AI Chat/Summaries are enabled.

---

## 12. Testing & Verification Report

### Static Build, Type-Check & Linter (`web-app/`)

| Check | Command | Observed Result |
| :--- | :--- | :--- |
| TypeScript & Vite Build | `npm.cmd run build` (`tsc -b && vite build`) | **Passed** (`2370` modules transformed, built in `350ms`; code-split `index.js` at `34.14 kB` / `9.09 kB` gzip; 3 vendor chunks; zero chunk-size warnings) |
| Linter | `npm.cmd run lint` (`oxlint`) | **Passed** (`0` warnings, `0` errors across `113` files with `116` rules in `212ms`) |

### Live Headless Chrome CDP End-to-End Verification (`http://localhost:5173/`)

Executed via local headless Chrome DevTools Protocol against the live Vite dev server, XAMPP PHP/MySQL backend, and seeded demo accounts (`maya.patel@example.com`, `amelia.chen@willow.example`, `admin@willow.example`):

| Suite | Observed Verified Coverage | Status |
| :--- | :--- | :--- |
| **Public Routes & Auth Validation** | `/` Onboarding rendering, `/login` empty-submit `role="alert"` validation, `/signup` validation, `/forgot-password` email validation, `/not-a-real-route` `404` fallback | **PASS** |
| **Patient Portal (`maya.patel@example.com`)** | All `16` patient routes mounted cleanly with `<h1>` and zero error boundary fallbacks; debounced search exercised on Medications, Prescriptions & Notifications; unread notification polling deduplicated (`unreadPollCalls=2` on dev StrictMode initial mount, zero on route transitions); mobile `390x844` layout checked (`mobileOverflow=false`, `MobileBottomNav` active); Logout dialog `Escape` close & confirmed session clear verified | **PASS** |
| **Doctor Portal (`amelia.chen@willow.example`)** | All `10` doctor routes mounted cleanly; Consultations inbox verified no redundant `doctor_inbox.php` re-fetch upon clicking another patient row (`before=2, afterClick=2`); Logout flow verified | **PASS** |
| **Admin Portal (`admin@willow.example`)** | All `8` admin routes mounted cleanly; Doctors Edit modal `Escape` close verified; Add Doctor empty form validation (`Clinician full name is required.`) verified; Logout verified | **PASS** |
| **Runtime, Auth & Console Health** | `0` uncaught JS exceptions, `0` unexpected console errors, `0` HTTP `401` errors on protected attachment media (`resolveProtectedMediaUrl`), `expectedReport500=4` from pre-existing backend report list limitation | **PASS** |

### Cross-Platform Web ↔ Android Backend Parity Verification

- **19 / 20 bidirectional checks passed** simultaneously across `http://localhost:5173/momora-api` (Web) and `https://rental-starry-charm.ngrok-free.dev/momora-AI` (Android) using synthetic test patient `userId=100002` (subsequently cleaned up with zero modifications to real user records).
- Verified cross-origin sync for Auth, RBAC (`403` role isolation), Profile & avatar photo upload, Pregnancy Details, Baby Development & Nutrition, Blood Pressure, Weight, Symptoms, Medications CRUD, Appointments Lifecycle, Doctor Advice & Confirm, Two-Way Messaging & PNG Attachment Download, Notifications Mark-Read, E-Prescription Issue/Verify/Dispense, AI Chat + Emergency Triage + 7-Section Summary, Seeded PDF Report Download (`download.php?id=5` byte-for-byte match), and Admin Portal stats.

---

## 13. Known Limitations

1. **Pre-existing PHP Backend Bug in `reports/reports.php` (Awaiting Approval to Modify Backend)**:
   - `c:\xamp\htdocs\momora-AI\reports\reports.php` invokes an undefined `formatBytes()` function on multipart report upload (`line 159`) and non-empty report listing (`line 323`), returning `HTTP 500: Call to undefined function formatBytes()` identically for both Android and Web. Empty report lists return `HTTP 200`, and binary downloads via `reports/download.php` succeed when a disk file exists. The frontend catches and displays this error gracefully via `ErrorBanner`.
2. **Offline Notification Reminders & Push**:
   - Web does not implement Service Worker Web Push / background AlarmManager alarms; notifications update on session load and interactive inbox actions.
3. **Browser Hardware Dependencies for Voice Notes**:
   - Microphone `.wav` recording in AI Chat and Doctor Consultations requires browser `navigator.mediaDevices.getUserMedia` + `AudioContext` permissions (served on `localhost` or `HTTPS`).
4. **Physical Device Tap Automation**:
   - Android-vs-Web synchronization was verified at the live API/origin level (`ngrok` vs Vite proxy) alongside static contract comparison (`ApiService.kt` vs `src/services/`). Automated interactive UI tap playback inside the physical Android APK was not run in this audit.
