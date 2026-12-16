# Momora AI - Appium & Android Testing Guide

- **Engine**: Appium `2.19.0` + `appium-uiautomator2-driver@3.9.4` + WebdriverIO `remote()`.
- **Appium Home Isolation**: Drivers are installed locally inside `testing/.appium` so host/global Appium folders stay clean (`APPIUM_HOME=testing/.appium`).
- **Helper (`testing/page-objects/android/AndroidDriverHelper.js`)**:
  - `AND-001..AND-012`: ADB device/package/manifest/memory/launch-latency/logcat diagnostics (execute regardless of screen lock).
  - `AND-013..AND-080`: Interactive UiAutomator2 Compose tests. Detects `isKeyguardShowing=true` cleanly and records `[BLOCKED]` when a physical phone is PIN/keyguard-locked, while executing unlocked on desktop or GitHub Actions `macos-14` Android Emulator (`emulator-5554`).
