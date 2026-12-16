# Momora AI - Selenium WebDriver Testing Guide

- **Engine**: `selenium-webdriver` + ChromeDriver (headless via `--headless=new` in CI and default config, toggleable via `HEADLESS=false` in `.env`).
- **Page Objects (`testing/page-objects/web/`)**:
  - `BasePage.js`: Chrome builder, viewport switcher, overflow detection, console SEVERE error capture, PNG screenshot saver (`reports/screenshots/web/`).
  - `AuthPage.js`, `PatientPages.js`, `DoctorPages.js`, `AdminPages.js`: Role-scoped navigation helpers.
- **Suites**: `tests/web/*.test.js` (`WEB-001`..`WEB-082`) and `tests/accessibility/responsive-a11y.test.js` (`ACC-001`..`ACC-016` with `@axe-core/webdriverjs`).
