# Momora AI - API, Validation & Auth Testing Guide

- **Client (`testing/utilities/api-client.js`)**: Shared Axios instance targeting `http://127.0.0.1:8090` (staged `testing/.tmp-backend` mapped strictly to `momora_ai_test`), with token caching and credential masking (`maskSensitive`).
- **Suites**:
  - `tests/api/` (`API-001`..`API-072`)
  - `tests/validation/` (`VAL-001`..`VAL-030`)
  - `tests/authentication/` (`AUTH-001`..`AUTH-022`)
  - `tests/integration/` (`INT-001`..`INT-030`)
  - `tests/ai/` (`AI-001`..`AI-016`)
