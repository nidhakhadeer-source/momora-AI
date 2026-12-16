# Momora AI - GitHub Actions CI/CD Workflows Guide

All 9 workflows live in `MomoraAI/.github/workflows/` and run against isolated MariaDB 10.11 containers (`momora_ai_test`), PHP 8.2, Node.js 20, Headless Chrome, Python 3.11 (where applicable), and virtual macOS Android Emulator (`emulator-5554`):

1. `smoke-tests.yml` — Fast PR/push gate + Excel workbook artifact.
2. `web-selenium-tests.yml` — Selenium Web functional (`WEB-*`) + Accessibility (`ACC-*`) + Excel artifact.
3. `android-appium-tests.yml` — Gradle `assembleDebug` + `reactivecircus/android-emulator-runner@v2` + Appium (`AND-*`) + Excel artifact.
4. `backend-api-tests.yml` — API, Validation, Auth RBAC, Reliability & AI/ML + Excel artifact.
5. `database-integration-tests.yml` — MySQL Schema + Cross-Platform Integration + Excel artifact.
6. `security-assessment.yml` — Defensive AppSec (`SEC-*`) + `npm audit` + Excel artifact.
7. `performance-tests.yml` — Autocannon load benchmarks (`PERF-*`) + Excel artifact.
8. `full-regression-tests.yml` — Scheduled/manual full multi-job run merging Linux + macOS Android results into `MASTER_SOFTWARE_TEST_REPORT.xlsx`.
9. `consolidated-report.yml` — Post-suite master Excel/HTML/JUnit artifact publisher.
