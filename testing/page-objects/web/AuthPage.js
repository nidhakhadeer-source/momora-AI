const { BasePage, By } = require('./BasePage')
const { config } = require('../../config/env')

class AuthPage extends BasePage {
  async openOnboarding() {
    await this.clearSession()
    await this.visit('/')
  }

  async openRoleSelect() {
    await this.clearSession()
    await this.visit('/role-select')
  }

  async openLogin(role = 'patient') {
    await this.clearSession()
    await this.visit(`/login?role=${role}`)
    await this.waitForCss('input[type="email"]')
  }

  async loginAs(roleOrEmail, passwordOverride, roleOverride) {
    let email = roleOrEmail
    let password = passwordOverride
    let role = roleOverride || 'patient'

    if (config.accounts[roleOrEmail]) {
      email = config.accounts[roleOrEmail].email
      password = config.accounts[roleOrEmail].password
      role = config.accounts[roleOrEmail].role
    }

    await this.openLogin(role)
    await this.fillCss('input[type="email"]', email)
    await this.fillCss('input[type="password"]', password)
    await this.clickButtonText('Log in securely')
    await this.waitForUrlIncludes(`/${role}/dashboard`, 15000)
    await this.waitForBodyReady()
  }

  async attemptLogin(email, password, role = 'patient') {
    await this.openLogin(role)
    await this.fillCss('input[type="email"]', email)
    await this.fillCss('input[type="password"]', password)
    await this.clickButtonText('Log in securely')
    await this.driver.sleep(800)
  }

  async togglePasswordVisibility() {
    const toggle = await this.waitForCss('button[aria-label*="password" i]')
    await toggle.click()
    const pwField = await this.driver.findElement(By.css('input[placeholder*="password" i]'))
    return pwField.getAttribute('type')
  }

  async openSignUp() {
    await this.clearSession()
    await this.visit('/signup')
    await this.waitForCss('input[placeholder*="full name" i]')
  }

  async openForgotPassword() {
    await this.clearSession()
    await this.visit('/forgot-password?role=patient')
    await this.waitForCss('input[type="email"]')
  }

  async openResetPassword() {
    await this.clearSession()
    await this.visit('/reset-password')
    await this.waitForCss('input[placeholder*="reset token" i]')
  }

  async logoutViaUi() {
    const btns = await this.driver.findElements(By.css('aside button, nav button, button'))
    for (const b of btns) {
      try {
        const txt = (await b.getText()).trim().toLowerCase()
        const aria = ((await b.getAttribute('aria-label')) || '').toLowerCase()
        if ((txt.includes('sign out') || txt.includes('log out') || aria.includes('sign out') || aria.includes('log out')) && (await b.isDisplayed())) {
          await b.click()
          break
        }
      } catch {}
    }
    await this.driver.sleep(400)
    const confirmBtns = await this.driver.findElements(By.css('button'))
    for (const b of confirmBtns) {
      try {
        const txt = (await b.getText()).trim().toLowerCase()
        if ((txt === 'sign out' || txt === 'confirm sign out' || txt === 'log out') && (await b.isDisplayed())) {
          await b.click()
          break
        }
      } catch {}
    }
    await this.driver.sleep(800)
  }
}

module.exports = { AuthPage }
