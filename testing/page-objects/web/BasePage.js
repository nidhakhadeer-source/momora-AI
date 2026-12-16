const fs = require('fs')
const path = require('path')
const { Builder, By, until, Key } = require('selenium-webdriver')
const chrome = require('selenium-webdriver/chrome')
const { config } = require('../../config/env')
const { WEB_SHOTS_DIR, ensureReportDirs } = require('../../utilities/result-collector')

class BasePage {
  constructor(driver) {
    this.driver = driver
  }

  static async createDriver(opts = {}) {
    const width = opts.width || 1440
    const height = opts.height || 900
    const headless = opts.headless !== undefined ? opts.headless : config.headless

    const options = new chrome.Options()
    options.addArguments(`--window-size=${width},${height}`)
    options.addArguments('--no-sandbox')
    options.addArguments('--disable-dev-shm-usage')
    options.addArguments('--disable-gpu')
    if (headless) {
      options.addArguments('--headless=new')
    }
    options.setLoggingPrefs({ browser: 'ALL' })

    const driver = await new Builder().forBrowser('chrome').setChromeOptions(options).build()
    await driver.manage().setTimeouts({ implicit: 3000, pageLoad: 30000, script: 15000 })
    return driver
  }

  async visit(routePath) {
    const target = routePath.startsWith('http') ? routePath : `${config.webBaseUrl}${routePath}`
    await this.driver.get(target)
    await this.waitForBodyReady()
  }

  async waitForBodyReady(timeout = 20000) {
    await this.driver.sleep(350)
    await this.driver.wait(async () => {
      const ready = await this.driver.executeScript('return document.readyState')
      if (ready !== 'complete') return false
      return this.driver.executeScript(`
        const skeletonCount = document.querySelectorAll('.animate-pulse').length;
        if (skeletonCount > 0) return false;
        const bodyText = (document.body.innerText || '').trim();
        const sectionOrCard = document.querySelectorAll('main form, main button, section, [class*="Card"], form').length > 0;
        return bodyText.length > 40 && sectionOrCard;
      `)
    }, timeout)
    await this.driver.sleep(350)
  }

  async clearSession() {
    await this.driver.get(`${config.webBaseUrl}/role-select`)
    await this.driver.executeScript('localStorage.clear(); sessionStorage.clear();')
  }

  async getBodyText() {
    return this.driver.findElement(By.tagName('body')).getText()
  }

  async getCurrentUrl() {
    return this.driver.getCurrentUrl()
  }

  async waitForUrlIncludes(fragment, timeout = 12000) {
    await this.driver.wait(until.urlContains(fragment), timeout)
  }

  async waitForText(textFragment, timeout = 12000) {
    await this.driver.wait(async () => {
      const body = await this.getBodyText()
      return body.toLowerCase().includes(String(textFragment).toLowerCase())
    }, timeout)
  }

  async waitForCss(selector, timeout = 10000) {
    return this.driver.wait(until.elementLocated(By.css(selector)), timeout)
  }

  async fillCss(selector, value) {
    const el = await this.waitForCss(selector)
    await el.click()
    await el.sendKeys(Key.CONTROL, 'a')
    await el.sendKeys(Key.BACK_SPACE)
    if (value !== '') {
      await el.sendKeys(String(value))
    }
    return el
  }

  async fillByPlaceholder(placeholderPart, value) {
    const el = await this.waitForCss(`input[placeholder*="${placeholderPart}"], textarea[placeholder*="${placeholderPart}"]`)
    await el.click()
    await el.sendKeys(Key.CONTROL, 'a')
    await el.sendKeys(Key.BACK_SPACE)
    if (value !== '') {
      await el.sendKeys(String(value))
    }
    return el
  }

  async clickButtonText(textPart, timeout = 10000) {
    const targetLower = textPart.toLowerCase()
    const btn = await this.driver.wait(async () => {
      const candidates = await this.driver.findElements(By.css('button, a[role="button"], a'))
      for (const c of candidates) {
        try {
          const displayed = await c.isDisplayed()
          if (!displayed) continue
          const t = (await c.getText()).trim().toLowerCase()
          if (t.includes(targetLower)) return c
        } catch {}
      }
      return null
    }, timeout)
    await this.driver.executeScript('arguments[0].scrollIntoView({block:"center"});', btn)
    await btn.click()
    return btn
  }

  async setViewport(width, height) {
    await this.driver.manage().window().setRect({ width, height, x: 0, y: 0 })
    await this.driver.sleep(250)
  }

  async hasHorizontalOverflow() {
    return this.driver.executeScript(
      'return document.documentElement.scrollWidth > window.innerWidth + 2;'
    )
  }

  async getConsoleSevereErrors() {
    try {
      const logs = await this.driver.manage().logs().get('browser')
      return logs.filter((l) => l.level.name === 'SEVERE' && !l.message.includes('favicon'))
    } catch {
      return []
    }
  }

  async captureScreenshot(fileBase) {
    ensureReportDirs()
    const clean = fileBase.replace(/[^A-Za-z0-9._-]/g, '_')
    const outPath = path.join(WEB_SHOTS_DIR, `${clean}.png`)
    const b64 = await this.driver.takeScreenshot()
    fs.writeFileSync(outPath, b64, 'base64')
    return path.relative(config.testingRoot, outPath).replace(/\\/g, '/')
  }
}

module.exports = { BasePage, By, until, Key }
