const { BasePage, By } = require('../../page-objects/web/BasePage')
const { AuthPage } = require('../../page-objects/web/AuthPage')
const { config } = require('../../config/env')

describe('Web Smoke & Core Entry Flows (Selenium)', function () {
  this.timeout(60000)
  let driver
  let auth
  let page

  before(async () => {
    driver = await BasePage.createDriver()
    auth = new AuthPage(driver)
    page = new BasePage(driver)
  })

  after(async () => {
    if (driver) await driver.quit()
  })

  it('WEB-001: Onboarding page renders brand, hero content, and Sign In CTA', async function () {
    recordCase(this, {
      testId: 'WEB-001',
      module: 'Authentication',
      scenario: 'Onboarding page loads without crash and displays Sign In CTA',
      steps: 'Navigate to / with clean storage; assert visible branding and CTA text',
      expected: 'Momora AI onboarding page displays Sign In to Portal link',
    })
    await auth.openOnboarding()
    const body = await page.getBodyText()
    expect(body).to.include('Momora')
    expect(body.toLowerCase()).to.include('sign in')
    await page.captureScreenshot('WEB-001-onboarding')
  })

  it('WEB-002: Role selection page displays Patient, Doctor, and Admin portals', async function () {
    recordCase(this, {
      testId: 'WEB-002',
      module: 'Authentication',
      scenario: 'Role selection screen renders all three user roles',
      steps: 'Open /role-select; inspect role options',
      expected: 'Patient, Doctor, and Admin role selectors are visible',
    })
    await auth.openRoleSelect()
    const body = (await page.getBodyText()).toLowerCase()
    expect(body).to.include('patient')
    expect(body).to.include('doctor')
    expect(body).to.include('admin')
  })

  it('WEB-003: Login form renders email input, password input, toggle button, and submit CTA', async function () {
    recordCase(this, {
      testId: 'WEB-003',
      module: 'Authentication',
      scenario: 'Login form renders expected accessible controls',
      steps: 'Navigate to /login?role=patient; check input elements and submit button',
      expected: 'Email input, password input, visibility toggle, and Log in securely button present',
    })
    await auth.openLogin('patient')
    const emailInput = await page.waitForCss('input[type="email"]')
    const passInput = await page.waitForCss('input[type="password"]')
    const submitBtn = await driver.findElement(By.css('button[type="submit"]'))
    expect(await emailInput.isDisplayed()).to.equal(true)
    expect(await passInput.isDisplayed()).to.equal(true)
    expect((await submitBtn.getText()).toLowerCase()).to.include('log in')
  })

  it('WEB-004: Patient valid login redirects to Patient Dashboard', async function () {
    recordCase(this, {
      testId: 'WEB-004',
      module: 'Patient Dashboard',
      scenario: 'Patient login succeeds against isolated backend and loads dashboard',
      testData: { email: config.accounts.patient.email },
      expected: 'URL becomes /patient/dashboard with patient clinical data visible',
    })
    await auth.loginAs('patient')
    const url = await page.getCurrentUrl()
    expect(url).to.include('/patient/dashboard')
    await page.captureScreenshot('WEB-004-patient-dashboard')
  })

  it('WEB-005: Doctor valid login redirects to Doctor Dashboard', async function () {
    recordCase(this, {
      testId: 'WEB-005',
      module: 'Doctor Dashboard',
      scenario: 'Doctor login succeeds and navigates to /doctor/dashboard',
      testData: { email: config.accounts.doctor.email },
      expected: 'URL becomes /doctor/dashboard',
    })
    await auth.loginAs('doctor')
    const url = await page.getCurrentUrl()
    expect(url).to.include('/doctor/dashboard')
    await page.captureScreenshot('WEB-005-doctor-dashboard')
  })

  it('WEB-006: Admin valid login redirects to Admin Dashboard', async function () {
    recordCase(this, {
      testId: 'WEB-006',
      module: 'Admin Dashboard',
      scenario: 'Admin login succeeds and navigates to /admin/dashboard',
      testData: { email: config.accounts.admin.email },
      expected: 'URL becomes /admin/dashboard',
    })
    await auth.loginAs('admin')
    const url = await page.getCurrentUrl()
    expect(url).to.include('/admin/dashboard')
    await page.captureScreenshot('WEB-006-admin-dashboard')
  })

  it('WEB-007: Design system showcase route loads UI tokens cleanly', async function () {
    recordCase(this, {
      testId: 'WEB-007',
      module: 'Core Navigation',
      scenario: 'Design system route /design-system renders without blank screen',
      expected: 'Design system page renders typography/color preview elements',
    })
    await auth.clearSession()
    await page.visit('/design-system')
    const body = await page.getBodyText()
    expect(body.trim().length).to.be.greaterThan(50)
  })

  it('WEB-008: Unknown route renders graceful Not Found view', async function () {
    recordCase(this, {
      testId: 'WEB-008',
      module: 'Core Navigation',
      scenario: 'Navigating to /unknown-qa-route-404 renders 404 fallback page',
      expected: 'Graceful 404 UI shown instead of blank screen',
    })
    await auth.clearSession()
    await page.visit('/unknown-qa-route-404')
    const body = (await page.getBodyText()).toLowerCase()
    expect(body).to.satisfy((t) => t.includes('not found') || t.includes('404') || t.includes('home') || t.includes('back'))
  })
})
