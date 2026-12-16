# Momora AI - Architecture & Test Isolation Design

## Production Safety Boundary
Running automated regression tests against live Apache (`:80`) and production MySQL (`momora_ai`) would contaminate real user tables and create unwanted notifications. Therefore, `testing/` creates a self-contained test topology:

- **Database**: `momora_ai_test` (structure imported via `testing/config/test-schema.sql`, populated via deterministic `testing/scripts/seed.js`).
- **PHP Test Server**: `testing/scripts/service-manager.js` stages PHP code into `testing/.tmp-backend/`, rewrites DB config solely inside that temporary copy, injects `router.php`, and spawns PHP built-in CLI server on `http://127.0.0.1:8090`.
- **Web Test Server**: Isolated Vite server on `http://127.0.0.1:5175` with `VITE_API_TARGET_URL=http://127.0.0.1:8090`.
- **Mobile Harness**: Appium `2.19.0` (`127.0.0.1:4723`) + `uiautomator2@3.9.4` targeting physical device `7dc6ae6e` locally or `emulator-5554` on GitHub Actions `macos-14`.
