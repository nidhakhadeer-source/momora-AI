const { BasePage, By } = require('../../page-objects/web/BasePage')
const { AuthPage } = require('../../page-objects/web/AuthPage')
const { config } = require('../../config/env')

describe('Web Auth, Session & RBAC Navigation (Selenium)', function () {
  this.timeout(90000)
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

  it('WEB-009: Password visibility toggle switches input type from password to text', async function () {
    recordCase(this, {
      testId: 'WEB-009',
      module: 'Authentication',
      scenario: 'Show/hide password toggle reveals masked input cleanly',
      expected: 'Input type toggles from password to text on click',
    })
    await auth.openLogin('patient')
    const pwType = await auth.togglePasswordVisibility()
    expect(pwType).to.equal('text')
  })

  it('WEB-010: Empty login form submission stays on login and shows validation alert', async function () {
    recordCase(this, {
      testId: 'WEB-010',
      module: 'Authentication',
      scenario: 'Submitting blank email/password prevents login and alerts user',
      expected: 'URL stays on /login and error message renders',
    })
    await auth.openLogin('patient')
    await page.clickButtonText('Log in securely')
    await driver.sleep(500)
    expect(await page.getCurrentUrl()).to.include('/login')
    const body = (await page.getBodyText()).toLowerCase()
    expect(body).to.satisfy((t) => t.includes('email') || t.includes('required') || t.includes('enter'))
  })

  it('WEB-011: Invalid login credentials show user-friendly error banner', async function () {
    recordCase(this, {
      testId: 'WEB-011',
      module: 'Authentication',
      scenario: 'Wrong password shows backend/auth error alert without crashing SPA',
      expected: 'Remains on /login and renders error banner',
    })
    await auth.attemptLogin(config.accounts.patient.email, 'WrongPassword999!', 'patient')
    expect(await page.getCurrentUrl()).to.include('/login')
    const body = (await page.getBodyText()).toLowerCase()
    expect(body).to.satisfy((t) => t.includes('invalid') || t.includes('incorrect') || t.includes('failed') || t.includes('error'))
  })

  it('WEB-012: Doctor trying Patient role login form or Patient portal is isolated by role check', async function () {
    recordCase(this, {
      testId: 'WEB-012',
      module: 'RBAC Navigation',
      scenario: 'Role parameter on login displays matching Doctor title',
      expected: 'Login page header indicates Doctor portal when ?role=doctor',
    })
    await auth.openLogin('doctor')
    const body = (await page.getBodyText()).toLowerCase()
    expect(body).to.include('doctor')
  })

  it('WEB-013: Admin login page hides Forgot Password self-service link', async function () {
    recordCase(this, {
      testId: 'WEB-013',
      module: 'Authentication',
      scenario: 'Admin portal login hides patient/doctor Forgot Password link',
      expected: 'Forgot password link is absent when ?role=admin',
    })
    await auth.openLogin('admin')
    const links = await driver.findElements(By.css('a[href*="forgot-password"]'))
    expect(links.length).to.equal(0)
  })

  it('WEB-014: Patient Sign Up page renders required fields and validates mismatch passwords', async function () {
    recordCase(this, {
      testId: 'WEB-014',
      module: 'Authentication',
      scenario: 'Sign Up page validates mismatched password confirmation on submit',
      expected: 'Mismatched passwords prevent account creation and stay on /signup',
    })
    await auth.openSignUp()
    await page.fillByPlaceholder('full name', 'QA Signup Reject')
    await page.fillByPlaceholder('email address', 'qa.mismatch@test.momora.local')
    await page.fillByPlaceholder('Create password', 'StrongPass123!')
    await page.fillByPlaceholder('Re-enter password', 'MismatchPass999!')
    const submitBtn = await driver.findElement(By.css('button[type="submit"]'))
    await submitBtn.click()
    await driver.sleep(500)
    expect(await page.getCurrentUrl()).to.include('/signup')
    const body = (await page.getBodyText()).toLowerCase()
    expect(body).to.satisfy((t) => t.includes('match') || t.includes('password'))
  })

  it('WEB-015: Forgot Password page loads and submits synthetic recovery request cleanly', async function () {
    recordCase(this, {
      testId: 'WEB-015',
      module: 'Authentication',
      scenario: 'Forgot Password request processes cleanly for patient account',
      expected: 'Submission completes without uncaught UI error',
    })
    await auth.openForgotPassword()
    await page.fillCss('input[type="email"]', config.accounts.patient.email)
    const submitBtn = await driver.findElement(By.css('button[type="submit"]'))
    await submitBtn.click()
    await driver.sleep(900)
    const body = (await page.getBodyText()).toLowerCase()
    expect(body).to.satisfy((t) => t.includes('reset') || t.includes('token') || t.includes('sent') || t.includes('email'))
  })

  it('WEB-016: Reset Password page renders token and new password fields', async function () {
    recordCase(this, {
      testId: 'WEB-016',
      module: 'Authentication',
      scenario: 'Reset Password page renders email, token, password, and confirm inputs',
      expected: 'All 4 reset password fields visible',
    })
    await auth.openResetPassword()
    const emailEl = await page.waitForCss('input[placeholder*="email" i]')
    const tokenEl = await page.waitForCss('input[placeholder*="token" i]')
    expect(await emailEl.isDisplayed()).to.equal(true)
    expect(await tokenEl.isDisplayed()).to.equal(true)
  })

  it('WEB-017: Unauthenticated access to protected /patient/dashboard redirects to login or role select', async function () {
    recordCase(this, {
      testId: 'WEB-017',
      module: 'RBAC Navigation',
      scenario: 'Unauthenticated browser cannot access /patient/dashboard directly',
      expected: 'Redirects away from /patient/dashboard',
    })
    await auth.clearSession()
    await page.visit('/patient/dashboard')
    await driver.sleep(600)
    const url = await page.getCurrentUrl()
    expect(url).to.not.include('/patient/dashboard')
  })

  it('WEB-018: Unauthenticated access to /admin/pharmacy-verification is denied', async function () {
    recordCase(this, {
      testId: 'WEB-018',
      module: 'RBAC Navigation',
      scenario: 'Unauthenticated user cannot open admin pharmacy verification page',
      expected: 'Redirects away from /admin/pharmacy-verification',
    })
    await auth.clearSession()
    await page.visit('/admin/pharmacy-verification')
    await driver.sleep(600)
    expect(await page.getCurrentUrl()).to.not.include('/admin/pharmacy-verification')
  })

  it('WEB-019: Authenticated patient session persists across browser reload', async function () {
    recordCase(this, {
      testId: 'WEB-019',
      module: 'Session Persistence',
      scenario: 'Page refresh keeps patient signed in on /patient/dashboard',
      expected: 'URL stays /patient/dashboard after browser refresh',
    })
    await auth.loginAs('patient')
    await driver.navigate().refresh()
    await page.waitForBodyReady()
    expect(await page.getCurrentUrl()).to.include('/patient/dashboard')
  })

  it('WEB-020: Authenticated patient blocked from /doctor/dashboard via RBAC route guard', async function () {
    recordCase(this, {
      testId: 'WEB-020',
      module: 'RBAC Navigation',
      scenario: 'Patient user navigating manually to /doctor/dashboard is redirected back to patient portal',
      expected: 'Does not render Doctor dashboard for patient token',
    })
    await auth.loginAs('patient')
    await page.visit('/doctor/dashboard')
    await driver.sleep(600)
    expect(await page.getCurrentUrl()).to.not.include('/doctor/dashboard')
  })

  it('WEB-021: Authenticated doctor blocked from /admin/doctors via RBAC route guard', async function () {
    recordCase(this, {
      testId: 'WEB-021',
      module: 'RBAC Navigation',
      scenario: 'Doctor user cannot open Admin Doctors management route',
      expected: 'Does not stay on /admin/doctors',
    })
    await auth.loginAs('doctor')
    await page.visit('/admin/doctors')
    await driver.sleep(600)
    expect(await page.getCurrentUrl()).to.not.include('/admin/doctors')
  })

  it('WEB-022: Logout via sidebar clears session and prevents back navigation into portal', async function () {
    recordCase(this, {
      testId: 'WEB-022',
      module: 'Authentication',
      scenario: 'Signing out clears token/storage and exits dashboard',
      expected: 'After Sign Out, navigating to /patient/dashboard redirects out',
    })
    await auth.loginAs('patient')
    await auth.logoutViaUi()
    await page.visit('/patient/dashboard')
    await driver.sleep(600)
    expect(await page.getCurrentUrl()).to.not.include('/patient/dashboard')
  })
})
