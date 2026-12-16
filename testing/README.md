# Momora AI - Centralized Full-Stack QA & CI/CD Framework

This directory (`MomoraAI/testing/`) contains the unified automated testing, verification, load testing, defensive security auditing, Excel/HTML/JUnit reporting, and CI/CD support suite for **Momora AI**.

## Stack & Tools
- **Web Automation**: Selenium WebDriver + ChromeDriver + Mocha + Chai + Page Object Model (`page-objects/web/`)
- **Android Automation**: Appium 2.19 + UiAutomator2 + WebdriverIO (`page-objects/android/`)
- **Backend API & Integration**: Axios + Mocha + Chai
- **Database Verification**: `mysql2` targeting isolated `momora_ai_test` database ONLY
- **Performance & Concurrency**: Autocannon HTTP load benchmarking
- **Responsive & Accessibility**: Selenium multi-viewport (`375x812`, `768x1024`, `1440x900`) + `@axe-core/webdriverjs`
- **Reporting**: ExcelJS (`reports/excel/MASTER_SOFTWARE_TEST_REPORT.xlsx` with 21 worksheets), Mochawesome (`reports/html/index.html`), JUnit XML (`reports/junit/test-results.xml`)

## Safety Guarantees
- Every runner calls `assertIsolatedTestEnvironment()` in `config/env.js` to refuse execution against live `momora_ai` or production URLs.
- PHP backend tests run against a temporary staged copy (`testing/.tmp-backend` on `127.0.0.1:8090`) configured solely for `momora_ai_test`.
- Web tests launch an isolated Vite dev server on `127.0.0.1:5175` proxying `/api` to `127.0.0.1:8090`.
- All test data uses synthetic `qa.*@test.momora.local` identities.

## Quick Commands
```bash
npm run setup            # Initialize momora_ai_test schema + seed synthetic QA records
npm run preflight        # Verify PHP, MySQL, Node, Appium, ADB, ML, AI services
npm run test:smoke       # Fast smoke gate (API + DB + Web Selenium)
npm run test:all         # Full 425-case multi-platform regression + Excel/HTML reports
npm run verify:coverage  # Enforce >= 400 unique cases and minimum category counts
npm run report           # Regenerate consolidated Excel, HTML, JUnit & Defect reports
```
