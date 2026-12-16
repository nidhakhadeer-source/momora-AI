# Momora AI - Test Execution Guide

## Prerequisites
1. Local MySQL/MariaDB server listening on `127.0.0.1:3306`.
2. PHP 8.2+ binary with `pdo_mysql`, `mysqli`, `mbstring`, `curl` enabled.
3. Node.js 20+, Google Chrome (for Selenium), and optional Python `.venv` services (`8001` ML / `8000` AI).
4. For Android Appium runs: unlocked physical device (`7dc6ae6e`) or CI Android Emulator + Appium UiAutomator2.

## Execution Commands
```bash
cd MomoraAI/testing
npm run setup            # Import structure + seed momora_ai_test
npm run preflight        # Inspect environment health
npm run verify:coverage  # Verify >= 400 unique cases across categories
npm run test:smoke       # Fast smoke sanity gate
npm run test:all         # Run all 12 suites + Excel + HTML + JUnit + Defect Log
npm run test:failed      # Re-run previously failed tests only
npm run report           # Rebuild reports from saved suite JSON results
npm run cleanup          # Remove temporary backend/cache artifacts
```
