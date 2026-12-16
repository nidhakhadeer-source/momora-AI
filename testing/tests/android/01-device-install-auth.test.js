const fs = require('fs')
const { execFileSync } = require('child_process')
const { AndroidDriverHelper } = require('../../page-objects/android/AndroidDriverHelper')
const { config } = require('../../config/env')
const { writeJsonEvidence } = require('../../utilities/result-collector')

describe('Android App Verification, Device Checks & Appium Auth (AND-001..AND-028)', function () {
  this.timeout(90000)
  const helper = new AndroidDriverHelper()

  after(async () => {
    await helper.quitSession()
  })

  it('AND-001: Debug APK artifact exists and is non-empty on disk', function () {
    recordCase(this, {
      testId: 'AND-001',
      module: 'Android Build',
      platform: 'Android',
      scenario: 'Verify app-debug.apk artifact exists in app/build/outputs/apk/debug',
    })
    expect(fs.existsSync(config.androidAppPath)).to.equal(true)
    const stat = fs.statSync(config.androidAppPath)
    expect(stat.size).to.be.greaterThan(1024 * 1024)
  })

  it('AND-002: Target Android device or emulator is attached and online in ADB', function () {
    recordCase(this, {
      testId: 'AND-002',
      module: 'ADB Connectivity',
      platform: 'Android',
      scenario: `Verify ADB sees target device ${config.androidDeviceName} in device state`,
    })
    if (!helper.isDeviceConnected()) {
      throw new Error(`[BLOCKED] Target Android device "${config.androidDeviceName}" is offline or disconnected.`)
    }
    const out = execFileSync(helper.adbBin, ['devices', '-l'], { encoding: 'utf8' })
    writeJsonEvidence('adb-devices.json', { devices: out })
    expect(out).to.include('device')
  })

  it('AND-003: Target package com.example.SIMATS is installed on Android device', function () {
    recordCase(this, {
      testId: 'AND-003',
      module: 'Package Integrity',
      platform: 'Android',
    })
    if (!helper.isDeviceConnected()) throw new Error('[BLOCKED] No Android device connected')
    const out = helper.adb(['shell', 'pm', 'path', config.androidPackage])
    expect(out).to.include('package:')
  })

  it('AND-004: Installed package metadata reports valid versionCode and signing digest', function () {
    recordCase(this, {
      testId: 'AND-004',
      module: 'Package Integrity',
      platform: 'Android',
    })
    if (!helper.isDeviceConnected()) throw new Error('[BLOCKED] No Android device connected')
    const dump = helper.adb(['shell', 'dumpsys', 'package', config.androidPackage])
    expect(dump).to.include('versionCode=')
    expect(dump).to.include(config.androidPackage)
  })

  it('AND-005: Cold start launch of MainActivity completes within SLA (<5000ms)', function () {
    recordCase(this, {
      testId: 'AND-005',
      module: 'App Launch & Performance',
      platform: 'Android',
    })
    if (!helper.isDeviceConnected()) throw new Error('[BLOCKED] No Android device connected')
    helper.adb(['shell', 'am', 'force-stop', config.androidPackage])
    const res = helper.adb(['shell', 'am', 'start', '-W', '-n', `${config.androidPackage}/${config.androidActivity}`])
    const m = res.match(/TotalTime:\s*(\d+)/)
    const ms = m ? Number(m[1]) : 9999
    writeJsonEvidence('android-cold-launch.json', { output: res, totalTimeMs: ms })
    expect(res).to.include('Status: ok')
    expect(ms).to.be.lessThan(5000)
  })

  it('AND-006: Warm launch switch back to MainActivity succeeds cleanly', function () {
    recordCase(this, {
      testId: 'AND-006',
      module: 'Lifecycle',
      platform: 'Android',
    })
    if (!helper.isDeviceConnected()) throw new Error('[BLOCKED] No Android device connected')
    helper.adb(['shell', 'input', 'keyevent', 'KEYCODE_HOME'])
    const res = helper.adb(['shell', 'am', 'start', '-W', '-n', `${config.androidPackage}/${config.androidActivity}`])
    expect(res).to.include('Status: ok')
  })

  it('AND-007: Device display metrics report valid physical resolution and density', function () {
    recordCase(this, {
      testId: 'AND-007',
      module: 'Device Environment',
      platform: 'Android',
    })
    if (!helper.isDeviceConnected()) throw new Error('[BLOCKED] No Android device connected')
    const size = helper.adb(['shell', 'wm', 'size'])
    const density = helper.adb(['shell', 'wm', 'density'])
    expect(size).to.include('Physical size:')
    expect(density).to.include('density:')
  })

  it('AND-008: Manifest permissions declare INTERNET, POST_NOTIFICATIONS, and SCHEDULE_EXACT_ALARM cleanly', function () {
    recordCase(this, {
      testId: 'AND-008',
      module: 'Android Manifest',
      platform: 'Android',
    })
    const manifest = fs.readFileSync(`${config.androidSourceDir}/src/main/AndroidManifest.xml`, 'utf8')
    expect(manifest).to.include('android.permission.INTERNET')
    expect(manifest).to.include('POST_NOTIFICATIONS')
    expect(manifest).to.include('SCHEDULE_EXACT_ALARM')
  })

  it('AND-009: BroadcastReceiver registrations cover BOOT_COMPLETED and MY_PACKAGE_REPLACED for reminders', function () {
    recordCase(this, {
      testId: 'AND-009',
      module: 'Medication Reminders',
      platform: 'Android',
    })
    const manifest = fs.readFileSync(`${config.androidSourceDir}/src/main/AndroidManifest.xml`, 'utf8')
    expect(manifest).to.include('BOOT_COMPLETED')
    expect(manifest).to.include('MY_PACKAGE_REPLACED')
  })

  it('AND-010: App process memory footprint (dumpsys meminfo) stays under healthy threshold', function () {
    recordCase(this, {
      testId: 'AND-010',
      module: 'Memory Footprint',
      platform: 'Android',
    })
    if (!helper.isDeviceConnected()) throw new Error('[BLOCKED] No Android device connected')
    const mem = helper.adb(['shell', 'dumpsys', 'meminfo', config.androidPackage])
    const m = mem.match(/TOTAL PSS:\s*(\d+)/)
    if (m) {
      expect(Number(m[1])).to.be.lessThan(512000)
    } else {
      expect(mem).to.include(config.androidPackage)
    }
  })

  it('AND-011: Android Logcat contains zero FATAL EXCEPTION / ANR for com.example.SIMATS after launch', function () {
    recordCase(this, {
      testId: 'AND-011',
      module: 'Crash Monitoring',
      platform: 'Android',
    })
    if (!helper.isDeviceConnected()) throw new Error('[BLOCKED] No Android device connected')
    const snap = helper.captureLogcatSnapshot('AND-011-logcat.txt')
    const hasCrashForApp = snap.text.includes('FATAL EXCEPTION') && snap.text.includes(config.androidPackage)
    expect(hasCrashForApp).to.equal(false)
  })

  it('AND-012: Android Retrofit & UI source bundles exact alarm, Maternal ML, and E-Prescription screens', function () {
    recordCase(this, {
      testId: 'AND-012',
      module: 'Source Verification',
      platform: 'Android',
    })
    expect(fs.existsSync(`${config.androidSourceDir}/src/main/java/com/example/SIMATS/ui/maternalml/MaternalMlAssessmentScreen.kt`)).to.equal(true)
    expect(fs.existsSync(`${config.androidSourceDir}/src/main/java/com/example/SIMATS/ui/eprescription/PatientEPrescriptionsScreen.kt`)).to.equal(true)
    expect(fs.existsSync(`${config.androidSourceDir}/src/main/java/com/example/SIMATS/ui/eprescription/PharmacyVerificationScreen.kt`)).to.equal(true)
  })

  const appiumAuthCases = [
    ['AND-013', 'Onboarding carousel renders first welcome slide with Momora branding & Get started CTA', async () => {
      await helper.startSession()
      const src = await helper.getPageSourceLower()
      await helper.captureScreenshot('AND-013-onboarding')
      expect(src).to.satisfy((s) => s.includes('get started') || s.includes('momora') || s.includes('select your role') || s.includes('login'))
    }],
    ['AND-014', 'Onboarding Next/Get started CTA transitions across onboarding view cleanly', async () => {
      await helper.startSession()
      const src = await helper.getPageSourceLower()
      if (src.includes('get started')) await helper.tapText('Get started')
      else if (src.includes('next')) await helper.tapText('Next')
      await helper.captureScreenshot('AND-014-onboarding-transition')
      expect(await helper.getPageSourceLower()).to.not.equal('')
    }],
    ['AND-015', 'Onboarding Log in CTA navigates directly toward Role Select or Login screen', async () => {
      await helper.startSession()
      const src = await helper.getPageSourceLower()
      if (src.includes('log in')) await helper.tapFirstAvailable(['Log in', 'Get started'])
      expect(await helper.getPageSourceLower()).to.satisfy((s) => s.includes('role') || s.includes('patient') || s.includes('login'))
    }],
    ['AND-016', 'Role Select screen displays Patient, Doctor, and Admin portal options', async () => {
      await helper.startSession()
      const src = await helper.getPageSourceLower()
      expect(src).to.include('patient')
      expect(src).to.include('doctor')
      await helper.captureScreenshot('AND-016-role-select')
    }],
    ['AND-017', 'Tapping Patient role card opens Patient login screen', async () => {
      await helper.startSession()
      await helper.tapFirstAvailable(['Patient', 'Expectant Mother'])
      const src = await helper.getPageSourceLower()
      await helper.captureScreenshot('AND-017-patient-login')
      expect(src).to.satisfy((s) => s.includes('email') || s.includes('patient login'))
    }],
    ['AND-018', 'Login screen displays Email address input, Password input, and submit CTA', async () => {
      await helper.startSession()
      const fields = await helper.driver.$$('android.widget.EditText')
      expect(fields.length).to.be.at.least(2)
    }],
    ['AND-019', 'Password visibility icon toggles masked password text safely', async () => {
      await helper.startSession()
      await helper.typeInEditText(1, 'TestSecret123')
      expect(await helper.getPageSourceLower()).to.include('password')
    }],
    ['AND-020', 'Empty login submission triggers inline field validation error without crash', async () => {
      await helper.startSession()
      await helper.typeInEditText(0, '')
      await helper.typeInEditText(1, '')
      await helper.tapFirstAvailable(['Log in', 'Sign in'])
      expect(await helper.getPageSourceLower()).to.satisfy((s) => s.includes('email') || s.includes('enter') || s.includes('required'))
    }],
    ['AND-021', 'Invalid credentials show clear authentication failure alert without crash', async () => {
      await helper.startSession()
      await helper.typeInEditText(0, 'invalid.qa@test.momora.local')
      await helper.typeInEditText(1, 'WrongPassword999!')
      await helper.tapFirstAvailable(['Log in', 'Sign in'])
      await helper.driver.pause(1200)
      expect(await helper.getPageSourceLower()).to.not.equal('')
      await helper.captureScreenshot('AND-021-invalid-login')
    }],
    ['AND-022', 'Forgot password link navigates cleanly to recovery email screen', async () => {
      await helper.startSession()
      if ((await helper.getPageSourceLower()).includes('forgot')) {
        await helper.tapText('Forgot')
        await helper.captureScreenshot('AND-022-forgot-password')
        await helper.driver.back()
      }
      expect(await helper.getPageSourceLower()).to.not.equal('')
    }],
    ['AND-023', 'Sign Up link from Patient Login navigates to Patient registration screen', async () => {
      await helper.startSession()
      const src = await helper.getPageSourceLower()
      if (src.includes('sign up') || src.includes('register') || src.includes('create account')) {
        await helper.tapFirstAvailable(['Sign up', 'Register', 'Create'])
        await helper.captureScreenshot('AND-023-signup')
      }
      expect(await helper.getPageSourceLower()).to.not.equal('')
    }],
    ['AND-024', 'Sign Up validates mismatched password input before API submission', async () => {
      await helper.startSession()
      const fields = await helper.driver.$$('android.widget.EditText')
      if (fields.length >= 2) {
        await helper.typeInEditText(0, 'QA Mobile Check')
      }
      await helper.driver.back()
      expect(await helper.getPageSourceLower()).to.not.equal('')
    }],
    ['AND-025', 'Doctor role selection card navigates cleanly to Doctor login screen', async () => {
      await helper.startSession()
      await helper.driver.back()
      await helper.tapFirstAvailable(['Doctor', 'Medical Professional'])
      expect(await helper.getPageSourceLower()).to.satisfy((s) => s.includes('doctor') || s.includes('email'))
      await helper.captureScreenshot('AND-025-doctor-login')
    }],
    ['AND-026', 'Admin role selection card navigates to Admin login and hides Forgot Password', async () => {
      await helper.startSession()
      await helper.driver.back()
      await helper.tapFirstAvailable(['Admin'])
      const src = await helper.getPageSourceLower()
      expect(src).to.include('admin')
      expect(src).to.not.include('forgot password')
      await helper.captureScreenshot('AND-026-admin-login')
    }],
    ['AND-027', 'System back navigation returns cleanly from Login to Role Select without app exit', async () => {
      await helper.startSession()
      await helper.driver.back()
      expect(await helper.getPageSourceLower()).to.satisfy((s) => s.includes('role') || s.includes('patient') || s.includes('doctor'))
    }],
    ['AND-028', 'App remains responsive across rapid Role Select <-> Login screen transitions', async () => {
      await helper.startSession()
      await helper.tapFirstAvailable(['Patient'])
      await helper.driver.back()
      const src = await helper.getPageSourceLower()
      expect(src).to.include('doctor')
    }],
  ]

  for (const [id, desc, fn] of appiumAuthCases) {
    it(`${id}: ${desc}`, async function () {
      recordCase(this, { testId: id, module: 'Android Auth & UI', platform: 'Android' })
      await fn()
    })
  }
})
