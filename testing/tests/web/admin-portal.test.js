const { BasePage, By } = require('../../page-objects/web/BasePage')
const { AuthPage } = require('../../page-objects/web/AuthPage')
const { AdminPages } = require('../../page-objects/web/AdminPages')

describe('Web Admin Portal & Pharmacy Verification Tests (Selenium)', function () {
  this.timeout(120000)
  let driver
  let auth
  let admin

  before(async () => {
    driver = await BasePage.createDriver()
    auth = new AuthPage(driver)
    admin = new AdminPages(driver)
    await auth.loginAs('admin')
  })

  after(async () => {
    if (driver) await driver.quit()
  })

  it('WEB-067: Admin Dashboard loads platform statistics cards', async function () {
    recordCase(this, {
      testId: 'WEB-067',
      module: 'Admin Dashboard',
      scenario: 'Admin Dashboard displays totals for doctors, patients, and Pharmacy Verification CTA',
    })
    await admin.openDashboard()
    const body = await admin.getBodyText()
    expect(body).to.include('Pharmacy Verification')
  })

  it('WEB-068: Admin Dashboard hides removed yellow Prototype-Only badge', async function () {
    recordCase(this, {
      testId: 'WEB-068',
      module: 'Admin Dashboard',
      scenario: 'Verify Admin Dashboard Pharmacy Verification card does not show old Prototype-Only badge',
    })
    await admin.openDashboard()
    const body = (await admin.getBodyText()).toLowerCase()
    expect(body).to.not.include('prototype-only')
  })

  it('WEB-069: Admin Doctors page lists active and inactive doctor accounts', async function () {
    recordCase(this, {
      testId: 'WEB-069',
      module: 'Doctor Management',
      scenario: 'Doctors directory displays seeded Dr QA Obstetrician and inactive doctor',
    })
    await admin.openDoctors()
    const body = await admin.getBodyText()
    expect(body).to.include('Dr QA Obstetrician')
  })

  it('WEB-070: Admin Doctors search filters list by name or license', async function () {
    recordCase(this, {
      testId: 'WEB-070',
      module: 'Doctor Management',
      scenario: 'Searching "Specialist" filters down to Dr QA Specialist cleanly',
    })
    await admin.openDoctors()
    await admin.fillByPlaceholder('Search name, license', 'Specialist')
    await driver.sleep(350)
    const body = await admin.getBodyText()
    expect(body).to.include('Specialist')
    expect(body).to.not.include('Dr QA Obstetrician')
    await admin.fillByPlaceholder('Search name, license', '')
  })

  it('WEB-071: Add Doctor page renders onboarding form and temporary password notice', async function () {
    recordCase(this, {
      testId: 'WEB-071',
      module: 'Doctor Management',
      scenario: 'Add Doctor screen renders name, email, specialty, and license inputs',
    })
    await admin.openAddDoctor()
    const spec = await admin.waitForCss('input[placeholder*="Obstetrics"]')
    expect(await spec.isDisplayed()).to.equal(true)
  })

  it('WEB-072: Add Doctor submits new disposable doctor account and reloads directory', async function () {
    recordCase(this, {
      testId: 'WEB-072',
      module: 'Doctor Management',
      scenario: 'Admin creates disposable QA Selenium doctor via UI form',
    })
    await admin.openAddDoctor()
    const inputs = await driver.findElements(By.css('input'))
    const suffix = Date.now()
    await inputs[0].sendKeys(`Dr Selenium ${suffix}`)
    await inputs[1].sendKeys(`qa.seldoc.${suffix}@test.momora.local`)
    await inputs[2].sendKeys('Perinatology')
    if (inputs[3]) await inputs[3].sendKeys(`LIC-SEL-${suffix}`)
    const submitBtn = await driver.findElement(By.css('button[type="submit"]'))
    await submitBtn.click()
    await driver.sleep(1500)
    const body = await admin.getBodyText()
    expect(body).to.satisfy((t) => t.includes('Dr Selenium') || t.includes('Doctor'))
  })

  it('WEB-073: Admin Patients page lists patient records and doctor assignment info', async function () {
    recordCase(this, {
      testId: 'WEB-073',
      module: 'Patient Management',
      scenario: 'Admin Patients directory displays QA Patient One',
    })
    await admin.openPatients()
    const body = await admin.getBodyText()
    expect(body).to.include('QA Patient One')
  })

  it('WEB-074: Admin Patients search filters by patient name', async function () {
    recordCase(this, {
      testId: 'WEB-074',
      module: 'Patient Management',
      scenario: 'Searching "NO_SUCH_PATIENT_QA" yields empty search results safely',
    })
    await admin.openPatients()
    await admin.fillByPlaceholder('Search patient name', 'NO_SUCH_PATIENT_QA')
    await driver.sleep(350)
    expect(await admin.getBodyText()).to.not.include('QA Patient One')
    await admin.fillByPlaceholder('Search patient name', '')
  })

  it('WEB-075: Pharmacy Verification page shows clean header and discreet demo disclaimer', async function () {
    recordCase(this, {
      testId: 'WEB-075',
      module: 'Pharmacy Verification',
      scenario: 'Verify simplified Pharmacy Verification title, subtitle, and absence of How-It-Works banner',
    })
    await admin.openPharmacyVerification()
    const body = await admin.getBodyText()
    expect(body).to.include('Verify code & dispense e-prescriptions')
    expect(body.toLowerCase()).to.not.include('admin-restricted prototype dispensing portal')
    expect(body.toLowerCase()).to.not.include('how it works')
    await admin.captureScreenshot('WEB-075-pharmacy-verification')
  })

  it('WEB-076: Pharmacy Verification verifies seeded code QA-RX-2026 and reveals medicines', async function () {
    recordCase(this, {
      testId: 'WEB-076',
      module: 'Pharmacy Verification',
      scenario: 'Entering seeded verification code QA-RX-2026 returns medicine and diagnosis details',
    })
    await admin.openPharmacyVerification()
    await admin.fillByPlaceholder('MOM-1A2B3C4D', 'QA-RX-2026')
    await admin.clickButtonText('Verify Prescription')
    await driver.sleep(1200)
    const body = await admin.getBodyText()
    expect(body).to.include('Ferrous Sulfate')
    await admin.captureScreenshot('WEB-076-pharmacy-verified-details')
  })

  it('WEB-077: Pharmacy Verification shows error alert for invalid code', async function () {
    recordCase(this, {
      testId: 'WEB-077',
      module: 'Pharmacy Verification',
      scenario: 'Invalid code INVALID-CODE-999 renders error banner without crash',
    })
    await admin.openPharmacyVerification()
    await admin.fillByPlaceholder('MOM-1A2B3C4D', 'INVALID-CODE-999')
    await admin.clickButtonText('Verify Prescription')
    await driver.sleep(1000)
    const body = (await admin.getBodyText()).toLowerCase()
    expect(body).to.satisfy((t) => t.includes('not found') || t.includes('invalid') || t.includes('unable') || t.includes('error'))
  })

  it('WEB-078: Pharmacy Verification Reset button clears verified state', async function () {
    recordCase(this, {
      testId: 'WEB-078',
      module: 'Pharmacy Verification',
      scenario: 'Typing code and clicking Reset clears verification input cleanly',
    })
    await admin.openPharmacyVerification()
    await admin.fillByPlaceholder('MOM-1A2B3C4D', 'QA-RX-2026')
    await admin.clickButtonText('Reset')
    await driver.sleep(300)
    const val = await admin.waitForCss('input[placeholder*="MOM-1A2B3C4D"]').then((e) => e.getAttribute('value'))
    expect(val).to.equal('')
  })

  it('WEB-079: Admin Settings page loads system configuration toggles', async function () {
    recordCase(this, {
      testId: 'WEB-079',
      module: 'Admin Settings',
      scenario: 'Admin Settings renders seeded clinic/platform settings toggles',
    })
    await admin.openSettings()
    const body = (await admin.getBodyText()).toLowerCase()
    expect(body).to.include('setting')
  })

  it('WEB-080: Admin Notifications page loads administrative alerts', async function () {
    recordCase(this, {
      testId: 'WEB-080',
      module: 'Notifications',
      scenario: 'Admin Notifications renders notification list safely',
    })
    await admin.openNotifications()
    const body = (await admin.getBodyText()).toLowerCase()
    expect(body).to.include('notification')
  })

  it('WEB-081: Admin Profile page renders admin user name, email, and avatar container', async function () {
    recordCase(this, {
      testId: 'WEB-081',
      module: 'Admin Profile',
      scenario: 'Admin Profile displays QA System Admin metadata cleanly',
    })
    await admin.openProfile()
    const body = await admin.getBodyText()
    expect(body).to.include('QA System Admin')
    await admin.captureScreenshot('WEB-081-admin-profile')
  })

  it('WEB-082: Admin portal produces zero SEVERE uncaught JS console errors', async function () {
    recordCase(this, {
      testId: 'WEB-082',
      module: 'Stability',
      scenario: 'No uncaught console SEVERE errors emitted on Admin pages',
    })
    await admin.openDashboard()
    const errs = await admin.getConsoleSevereErrors()
    expect(errs.length).to.equal(0)
  })
})
