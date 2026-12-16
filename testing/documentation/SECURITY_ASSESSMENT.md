# Momora AI - Defensive Security Assessment Guide

- **Scope**: Non-destructive defensive verification suite (`tests/security/security-checks.test.js`, `SEC-001`..`SEC-026`) executed exclusively against `momora_ai_test`.
- **Coverage**: SQL injection resistance, stored/reflected XSS content-type isolation, IDOR/BOLA cross-user protections, path traversal denial, upload extension checks, mass-assignment role enforcement (`role:"admin"` ignored on signup), credential/hash stripping, secret scanning across frontend bundles & config templates.
- **Output**: Structured JSON written to `testing/reports/security/security-findings.json` and mapped onto the `Security Assessment` worksheet inside `MASTER_SOFTWARE_TEST_REPORT.xlsx`.
