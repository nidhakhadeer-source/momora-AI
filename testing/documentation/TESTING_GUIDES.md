# Momora AI - Execution, Tooling & CI/CD Guides

## 1. Local Execution Guide
1. Ensure MySQL (`127.0.0.1:3306`) is running and Chrome is installed.
2. Optionally ensure ML (`127.0.0.1:8001`), AI (`127.0.0.1:8000`), and unlocked Android device (`7dc6ae6e`) are ready.
3. Run:
   - `npm run setup` (rebuilds & seeds `momora_ai_test`)
   - `npm run preflight` (verifies runtime prerequisites)
   - `npm run test:smoke` (fast smoke gate)
   - `npm run test:all` (runs all 12 suites + Excel + HTML + JUnit + Defect Log)

## 2. Selenium WebDriver Architecture
- Page objects live in `testing/page-objects/web/` (`BasePage`, `AuthPage`, `PatientPages`, `DoctorPages`, `AdminPages`).
- Multi-viewport layout tests resize Chrome cleanly across `375x812`, `768x1024`, and `1440x900` and execute `@axe-core/webdriverjs` WCAG 2.0 A/AA audits.

## 3. Appium Android Architecture
- `testing/page-objects/android/AndroidDriverHelper.js` manages ADB diagnostics (`AND-001..012`) and WebdriverIO UiAutomator2 sessions (`AND-013..080`).
- Physical device screen lock (`isKeyguardShowing=true`) is explicitly detected and reported as `BLOCKED` so results never misreport locked-screen skips as false passes.

## 4. Database, Security & Performance Suites
- `DB-*` connects strictly via `testing/utilities/db-client.js` (asserts DB !== `momora_ai`).
- `SEC-*` executes non-destructive injection/IDOR/RBAC/path-traversal/secret-scan verification and logs `reports/security/security-findings.json`.
- `PERF-*` executes Autocannon load benchmarks and writes p50/p90/p99/RPS metrics to `reports/performance/perf-metrics.json`.

## 5. GitHub Actions Workflows (`.github/workflows/`)
- `smoke-tests.yml`
- `web-selenium-tests.yml`
- `android-appium-tests.yml` (uses `macos-14` + `reactivecircus/android-emulator-runner@v2`)
- `backend-api-tests.yml`
- `database-integration-tests.yml`
- `security-assessment.yml`
- `performance-tests.yml`
- `full-regression-tests.yml` (runs Linux suites + macOS Android Emulator in parallel, downloads artifacts, merges into `MASTER_SOFTWARE_TEST_REPORT.xlsx`)
- `consolidated-report.yml`
