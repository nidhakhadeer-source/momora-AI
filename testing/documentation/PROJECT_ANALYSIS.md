# Momora AI - Project & Architecture Analysis

## System Components
1. **React Web Application (`MomoraAI/web-app`)**:
   - React 18 + TypeScript + Vite + Tailwind CSS SPA.
   - Supports three roles: Patient, Doctor, and Admin via `AppRouter.tsx` and `ProtectedRoute` / `GuestOnlyRoute`.
   - API client communicates over JSON REST with Bearer token authentication.
2. **Android Application (`MomoraAI/app`)**:
   - Native Android Kotlin + Jetpack Compose + Retrofit + Room/Preferences (`com.example.SIMATS`).
   - Synchronizes pregnancy EDD, blood pressure, weight, symptoms, medication alarms (`AlarmManager` exact scheduling), 30-min appointments, digital E-Prescriptions, AI Chat, and Maternal Health ML Assessment.
3. **PHP REST Backend (`C:\xamp\htdocs\momora-AI` / `backend/php-api`)**:
   - PHP 8.2 procedural API endpoints grouped by domain (`auth/`, `dashboard/`, `health/`, `medication/`, `appointments/`, `eprescription/`, `doctor/`, `admin/`, `ai/`, `ml_prediction/`, `notifications/`, `messages/`, `reports/`, `profile/`).
   - Shared PDO connection and `authenticateUser` / `require_auth` RBAC helpers inside `config/config.php`.
4. **Database (`momora_ai` prod / `momora_ai_test` QA)**:
   - 27 InnoDB UTF8MB4 tables linking patients, assigned doctors, weekly consultation hours, appointments, e-prescription line items, logs, chat histories, and push tokens.
5. **AI & ML Microservices**:
   - **Maternal Health Risk ML Service (`backend/ml-model`)**: FastAPI (`127.0.0.1:8001/predict`, `/health`) serving trained classifier (`Low Risk`, `Mid Risk`, `High Risk`) proxied through `ml_prediction/predict.php`.
   - **Conversational AI/SLM/RAG Service (`backend/ai-service`)**: FastAPI (`127.0.0.1:8000`) + Ollama SLM + maternal RAG knowledge base proxied through `ai/chat.php`.
