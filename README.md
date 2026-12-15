# Momora AI

**Personalized AI-Powered Pregnancy Monitoring & Maternal Health Guidance Platform**

Momora AI is organized into dedicated `frontend/`, `backend/`, and `docs/` folders across its native Android client, React/Vite web portal, PHP/MySQL REST backend, and Python FastAPI + Ollama AI service.

---

## Project Structure

```text
MomoraAI/
├── frontend/
│   ├── web-app/                 # React 19 + Vite 8 + TypeScript + Tailwind CSS v4 web portal
│   └── android-app/             # Native Android client (Kotlin, Jetpack Compose, Gradle root)
├── backend/
│   ├── php-api/                 # Canonical PHP REST API synced from C:\xamp\htdocs\momora-AI
│   ├── ai-service/              # Python FastAPI + Ollama SLM/Vision & Whisper STT service
│   └── database/                # MySQL schemas and SQL dumps (momora_ai)
├── docs/                        # API Postman collection & component documentation
└── README.md
```

---

## Module Guides & Commands

### 1. Web Frontend (`frontend/web-app/`)
- **API Proxy**: Configured in `vite.config.ts` and `.env` (`VITE_API_BASE_URL=/momora-api`, `VITE_API_TARGET_URL=http://localhost/momora-AI`).
- **Build & Dev**:
  ```powershell
  cd frontend\web-app
  npm run build
  npm run dev
  ```

### 2. Android App (`frontend/android-app/`)
- Open `frontend/android-app/` as the Gradle project root in Android Studio.
- Preserves `app/`, `app/google-services.json`, `settings.gradle.kts`, `build.gradle.kts`, `gradle/`, `local.properties`, and `gradlew.bat`.
- **Verify Gradle build**:
  ```powershell
  cd frontend\android-app
  .\gradlew.bat assembleDebug
  ```

### 3. PHP REST API (`backend/php-api/` & Live XAMPP Runtime)
- **Live Apache DocumentRoot runtime**: `C:\xamp\htdocs\momora-AI` (served at `http://localhost/momora-AI/`).
- `backend/php-api/` mirrors the live XAMPP modules (`admin/`, `ai/`, `appointments/`, `auth/`, `baby/`, `config/`, `dashboard/`, `doctor/`, `eprescription/`, `health/`, `medication/`, `messages/`, `notifications/`, `nutrition/`, `patient/`, `pregnancy/`, `profile/`, `reports/`, `tokens/`, `uploads/`).
- Database configuration in `config/config.php` targets MySQL database `momora_ai`.

### 4. Python AI Service (`backend/ai-service/`)
- FastAPI service (`main.py`) exposing `/health`, `/chat`, `/transcribe`, and `/doctor/patient-summary` on `http://127.0.0.1:8000`, backed by local Ollama (`http://127.0.0.1:11434`, `qwen2.5:3b` and `llava-phi3`).
- Dependencies captured in `backend/ai-service/requirements.txt` (`.env` preserved).
- **Setup / Run**:
  ```powershell
  cd backend\ai-service
  python -m venv .venv
  .\.venv\Scripts\pip install -r requirements.txt
  .\.venv\Scripts\uvicorn main:app --host 127.0.0.1 --port 8000
  ```

### 5. Database (`backend/database/`)
- Contains `schema.sql`, `momora_ai.sql`, and `doctor_availability.sql` for MySQL `momora_ai`.

### 6. Documentation (`docs/`)
- `docs/Momora_AI_Postman_Collection.json`
- `docs/BACKEND_API_README.md`
- `docs/WEB_APP_README.md`

---

> **Migration Note**: Pre-existing root folders (`web-app/`, `app/`, `ai_service/`, `database/`, and legacy root `backend/<module>/` folders) have been preserved untouched for review before any cleanup.
