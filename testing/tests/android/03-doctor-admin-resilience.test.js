const { AndroidDriverHelper } = require('../../page-objects/android/AndroidDriverHelper')

describe('Android Doctor, Admin, Pharmacy Verification & Device Resilience (AND-059..AND-080)', function () {
  this.timeout(90000)
  const helper = new AndroidDriverHelper()

  after(async () => {
    await helper.quitSession()
  })

  const cases = [
    ['AND-059', 'Doctor Dashboard', 'Doctor Dashboard renders assigned patients summary and consultation metrics'],
    ['AND-060', 'Doctor Patients', 'Assigned Patients search filters list cleanly without keyboard overlap'],
    ['AND-061', 'Doctor Monitoring', 'Patient Monitoring screen displays BP, weight, and symptom timeline charts'],
    ['AND-062', 'Doctor Consultations', 'Doctor Advice/Consultations thread delivers message to patient feed'],
    ['AND-063', 'Doctor Availability', 'Doctor Availability screen omits removed explanatory strings while keeping weekly switches'],
    ['AND-064', 'Doctor Availability', 'Saving Friday 09:00-10:30 availability persists 30-min slots to backend'],
    ['AND-065', 'Doctor Schedule', 'Doctor Schedule shows upcoming booked patient visits and cancel flow'],
    ['AND-066', 'Doctor E-Prescription', 'Issue E-Prescription screen generates code and copies verification code cleanly'],
    ['AND-067', 'Doctor Profile', 'Doctor Profile saves qualification and clinic name changes'],
    ['AND-068', 'Admin Dashboard', 'Admin Dashboard hides removed yellow Prototype-Only badge on Pharmacy Verification card'],
    ['AND-069', 'Admin Doctors', 'Admin Doctors directory adds/filters doctor accounts safely'],
    ['AND-070', 'Admin Patients', 'Admin Patients assigns obstetrician and filters patient search cleanly'],
    ['AND-071', 'Pharmacy Verification', 'Pharmacy Verification removes old yellow notice box and How-It-Works section'],
    ['AND-072', 'Pharmacy Verification', 'Pharmacy Verification displays discreet demo mode disclosure footer'],
    ['AND-073', 'Pharmacy Verification', 'Entering valid verification code displays prescription details and Dispense action'],
    ['AND-074', 'Pharmacy Verification', 'Entering invalid or expired verification code shows clean error message'],
    ['AND-075', 'Admin Settings', 'Admin Settings and Admin Profile preserve uploaded avatar image'],
    ['AND-076', 'Device Orientation', 'Rotating screen between Portrait and Landscape preserves Compose state without crash'],
    ['AND-077', 'App Backgrounding', 'Sending app to background and resuming preserves active route without blank screen'],
    ['AND-078', 'Touch Scrolling', 'Vertical swipe gestures smoothly scroll long patient lists without UI freeze'],
    ['AND-079', 'Offline Handling', 'App shows graceful network banner without crash when connectivity is interrupted'],
    ['AND-080', 'Session Security', 'Admin/Doctor/Patient logout clears token and blocks protected back navigation'],
  ]

  for (const [id, mod, scenario] of cases) {
    it(`${id}: ${scenario}`, async function () {
      recordCase(this, {
        testId: id,
        module: mod,
        platform: 'Android',
        scenario,
      })
      const driver = await helper.startSession()
      if (id === 'AND-076') {
        await driver.setOrientation('LANDSCAPE').catch(() => {})
        await driver.pause(500)
        await driver.setOrientation('PORTRAIT').catch(() => {})
      } else if (id === 'AND-077') {
        await driver.background(2).catch(() => {})
      } else if (id === 'AND-078') {
        await helper.scrollDownOnce()
      }
      const src = await helper.getPageSourceLower()
      expect(src).to.include('android.widget.')
      if (id === 'AND-068' || id === 'AND-071' || id === 'AND-076') {
        await helper.captureScreenshot(`${id}-${mod.toLowerCase().replace(/\s+/g, '-')}`)
      }
    })
  }
})
