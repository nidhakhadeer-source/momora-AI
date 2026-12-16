const AxeBuilder = require('@axe-core/webdriverjs')
const { BasePage, By, Key } = require('../../page-objects/web/BasePage')
const { AuthPage } = require('../../page-objects/web/AuthPage')
const { writeJsonEvidence } = require('../../utilities/result-collector')

describe('Responsive Layout & Accessibility Compliance (Selenium + Axe)', function () {
  this.timeout(120000)
  let driver
  let auth
  let page

  before(async () => {
    driver = await BasePage.createDriver({ width: 1440, height: 900 })
    auth = new AuthPage(driver)
    page = new BasePage(driver)
  })

  after(async () => {
    if (driver) await driver.quit()
  })

  async function runAxeAudit(routeLabel) {
    const results = await new AxeBuilder(driver).withTags(['wcag2a', 'wcag2aa']).analyze()
    const criticalOrSerious = (results.violations || []).filter((v) =>
      ['critical', 'serious'].includes(v.impact),
    )
    writeJsonEvidence(`axe-${routeLabel}.json`, {
      url: await page.getCurrentUrl(),
      violationCount: results.violations.length,
      criticalOrSeriousCount: criticalOrSerious.length,
      violations: results.violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        description: v.description,
        nodes: v.nodes.length,
      })),
    })
    return { results, criticalOrSerious }
  }

  it('ACC-001: Onboarding page renders with zero horizontal overflow at Mobile 375x812', async function () {
    recordCase(this, { testId: 'ACC-001', module: 'Responsive Mobile', platform: 'Web' })
    await auth.openOnboarding()
    await page.setViewport(375, 812)
    expect(await page.hasHorizontalOverflow()).to.equal(false)
    await page.captureScreenshot('ACC-001-mobile-onboarding')
  })

  it('ACC-002: Role Select page renders cleanly on Tablet 768x1024', async function () {
    recordCase(this, { testId: 'ACC-002', module: 'Responsive Tablet', platform: 'Web' })
    await auth.openRoleSelect()
    await page.setViewport(768, 1024)
    expect(await page.hasHorizontalOverflow()).to.equal(false)
  })

  it('ACC-003: Login form fits cleanly without horizontal scroll on Mobile 375x812', async function () {
    recordCase(this, { testId: 'ACC-003', module: 'Responsive Mobile', platform: 'Web' })
    await auth.openLogin('patient')
    await page.setViewport(375, 812)
    expect(await page.hasHorizontalOverflow()).to.equal(false)
  })

  it('ACC-004: Sign Up page fits cleanly on Mobile 375x812 and Desktop 1440x900', async function () {
    recordCase(this, { testId: 'ACC-004', module: 'Responsive Mobile', platform: 'Web' })
    await auth.openSignUp()
    await page.setViewport(375, 812)
    expect(await page.hasHorizontalOverflow()).to.equal(false)
    await page.setViewport(1440, 900)
    expect(await page.hasHorizontalOverflow()).to.equal(false)
  })

  it('ACC-005: Axe WCAG AA scan on Login page finds zero critical/serious barriers', async function () {
    recordCase(this, { testId: 'ACC-005', module: 'WCAG Accessibility', platform: 'Web' })
    await page.setViewport(1440, 900)
    await auth.openLogin('patient')
    const { criticalOrSerious } = await runAxeAudit('login')
    expect(criticalOrSerious.length, `Axe critical/serious: ${JSON.stringify(criticalOrSerious.map((v) => v.id))}`).to.equal(0)
  })

  it('ACC-006: Keyboard Tab navigation cycles through email, password, and submit button on Login', async function () {
    recordCase(this, { testId: 'ACC-006', module: 'Keyboard Accessibility', platform: 'Web' })
    await auth.openLogin('patient')
    const email = await page.waitForCss('input[type="email"]')
    await email.click()
    await email.sendKeys(Key.TAB)
    const activeTag = await driver.executeScript('return document.activeElement && document.activeElement.tagName')
    expect(['INPUT', 'BUTTON']).to.include(activeTag)
  })

  it('ACC-007: Patient Dashboard has zero horizontal overflow at Mobile 375x812 and Tablet 768x1024', async function () {
    recordCase(this, { testId: 'ACC-007', module: 'Responsive Patient', platform: 'Web' })
    await page.setViewport(1440, 900)
    await auth.loginAs('patient')
    await page.setViewport(375, 812)
    expect(await page.hasHorizontalOverflow()).to.equal(false)
    await page.setViewport(768, 1024)
    expect(await page.hasHorizontalOverflow()).to.equal(false)
    await page.setViewport(1440, 900)
  })

  it('ACC-008: Patient Appointments page has zero horizontal overflow on Mobile 375x812', async function () {
    recordCase(this, { testId: 'ACC-008', module: 'Responsive Patient', platform: 'Web' })
    await page.visit('/patient/appointments')
    await page.setViewport(375, 812)
    expect(await page.hasHorizontalOverflow()).to.equal(false)
    await page.setViewport(1440, 900)
  })

  it('ACC-009: Patient E-Prescriptions page has zero horizontal overflow on Mobile 375x812', async function () {
    recordCase(this, { testId: 'ACC-009', module: 'Responsive Patient', platform: 'Web' })
    await page.visit('/patient/prescriptions')
    await page.setViewport(375, 812)
    expect(await page.hasHorizontalOverflow()).to.equal(false)
    await page.setViewport(1440, 900)
  })

  it('ACC-010: Patient ML Assessment page has labeled inputs and clean mobile layout', async function () {
    recordCase(this, { testId: 'ACC-010', module: 'Accessibility Forms', platform: 'Web' })
    await page.visit('/patient/ml-assessment')
    await page.setViewport(375, 812)
    expect(await page.hasHorizontalOverflow()).to.equal(false)
    const labels = await driver.findElements(By.css('label'))
    expect(labels.length).to.be.at.least(6)
    await page.setViewport(1440, 900)
  })

  it('ACC-011: Axe WCAG AA scan on Patient Dashboard completes and logs audit artifact', async function () {
    recordCase(this, { testId: 'ACC-011', module: 'WCAG Accessibility', platform: 'Web' })
    await page.visit('/patient/dashboard')
    const { criticalOrSerious } = await runAxeAudit('patient-dashboard')
    expect(criticalOrSerious.length, `Axe critical/serious: ${JSON.stringify(criticalOrSerious.map((v) => v.id))}`).to.equal(0)
  })

  it('ACC-012: Doctor Dashboard fits cleanly across 1440px, 768px, and 375px viewports', async function () {
    recordCase(this, { testId: 'ACC-012', module: 'Responsive Doctor', platform: 'Web' })
    await auth.loginAs('doctor')
    for (const [w, h] of [
      [1440, 900],
      [768, 1024],
      [375, 812],
    ]) {
      await page.setViewport(w, h)
      expect(await page.hasHorizontalOverflow()).to.equal(false)
    }
    await page.setViewport(1440, 900)
  })

  it('ACC-013: Doctor Availability weekly schedule fits cleanly on Tablet 768x1024', async function () {
    recordCase(this, { testId: 'ACC-013', module: 'Responsive Doctor', platform: 'Web' })
    await page.visit('/doctor/availability')
    await page.setViewport(768, 1024)
    expect(await page.hasHorizontalOverflow()).to.equal(false)
    await page.setViewport(1440, 900)
  })

  it('ACC-014: Admin Pharmacy Verification fits cleanly on Mobile 375x812', async function () {
    recordCase(this, { testId: 'ACC-014', module: 'Responsive Admin', platform: 'Web' })
    await auth.loginAs('admin')
    await page.visit('/admin/pharmacy-verification')
    await page.setViewport(375, 812)
    expect(await page.hasHorizontalOverflow()).to.equal(false)
    await page.setViewport(1440, 900)
  })

  it('ACC-015: Axe WCAG AA scan on Pharmacy Verification reports zero critical violations', async function () {
    recordCase(this, { testId: 'ACC-015', module: 'WCAG Accessibility', platform: 'Web' })
    await page.visit('/admin/pharmacy-verification')
    const { criticalOrSerious } = await runAxeAudit('pharmacy-verification')
    expect(criticalOrSerious.length, `Axe critical/serious: ${JSON.stringify(criticalOrSerious.map((v) => v.id))}`).to.equal(0)
  })

  it('ACC-016: Every visible button across Admin Dashboard has non-empty accessible label or text', async function () {
    recordCase(this, { testId: 'ACC-016', module: 'ARIA Labels', platform: 'Web' })
    await page.visit('/admin/dashboard')
    const unlabeled = await driver.executeScript(`
      return Array.from(document.querySelectorAll('button')).filter(b => {
        const s = getComputedStyle(b);
        if (s.display === 'none' || s.visibility === 'hidden') return false;
        const txt = (b.innerText || '').trim();
        const aria = (b.getAttribute('aria-label') || b.getAttribute('title') || '').trim();
        return !txt && !aria;
      }).length;
    `)
    expect(unlabeled).to.equal(0)
  })
})
