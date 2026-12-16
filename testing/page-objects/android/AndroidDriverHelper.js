const fs = require('fs')
const path = require('path')
const { execFileSync } = require('child_process')
const { remote } = require('webdriverio')
const { config } = require('../../config/env')
const { ANDROID_SHOTS_DIR, LOGS_DIR, ensureReportDirs } = require('../../utilities/result-collector')

function resolveAdbBinary() {
  if (process.env.ADB_BIN && fs.existsSync(process.env.ADB_BIN)) return process.env.ADB_BIN
  if (process.platform === 'win32') {
    const winAdb = path.join(process.env.LOCALAPPDATA || '', 'Android', 'Sdk', 'platform-tools', 'adb.exe')
    if (fs.existsSync(winAdb)) return winAdb
  } else {
    const sdkAdb = path.join(process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || '', 'platform-tools', 'adb')
    if (fs.existsSync(sdkAdb)) return sdkAdb
  }
  return 'adb'
}

class AndroidDriverHelper {
  constructor() {
    this.adbBin = resolveAdbBinary()
    this.udid = config.androidDeviceName
    this.driver = null
  }

  getConnectedDevices() {
    try {
      const out = execFileSync(this.adbBin, ['devices'], { encoding: 'utf8', timeout: 6000 })
      return out
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l.endsWith('\tdevice'))
        .map((l) => l.split(/\s+/)[0])
    } catch {
      return []
    }
  }

  resolveTargetUdid() {
    const connected = this.getConnectedDevices()
    if (connected.length === 0) return null
    if (this.udid && this.udid !== 'auto' && connected.includes(this.udid)) return this.udid
    return connected[0]
  }

  adb(args, timeoutMs = 15000) {
    const target = this.resolveTargetUdid() || this.udid
    const fullArgs = target ? ['-s', target, ...args] : args
    return execFileSync(this.adbBin, fullArgs, { encoding: 'utf8', timeout: timeoutMs })
  }

  isDeviceConnected() {
    return this.resolveTargetUdid() !== null
  }

  isKeyguardShowing() {
    try {
      const out = this.adb(['shell', 'dumpsys', 'window'], 4000)
      return /isKeyguardShowing=true|mDreamingLockscreen=true/.test(out)
    } catch {
      return false
    }
  }

  requireUnlockedUi() {
    const target = this.resolveTargetUdid()
    if (!target) {
      throw new Error(`[BLOCKED] Android device "${this.udid}" (or any emulator) is not connected via ADB.`)
    }
    this.udid = target
    if (this.isKeyguardShowing()) {
      throw new Error(
        `[BLOCKED] Physical device ${this.udid} keyguard screen lock is active (isKeyguardShowing=true); unlock device or run on unlocked CI emulator.`,
      )
    }
  }

  async startSession() {
    if (this.driver) return this.driver
    this.requireUnlockedUi()

    const u = new URL(config.appiumServerUrl)
    const caps = {
      platformName: 'Android',
      'appium:automationName': 'UiAutomator2',
      'appium:deviceName': this.udid,
      'appium:udid': this.udid,
      'appium:appPackage': config.androidPackage,
      'appium:appActivity': config.androidActivity,
      'appium:noReset': true,
      'appium:dontStopAppOnReset': false,
      'appium:autoGrantPermissions': true,
      'appium:newCommandTimeout': 120,
      'appium:uiautomator2ServerInstallTimeout': 60000,
    }
    try {
      const pkgCheck = this.adb(['shell', 'pm', 'path', config.androidPackage])
      if (!pkgCheck.includes('package:') && fs.existsSync(config.androidAppPath)) {
        caps['appium:app'] = config.androidAppPath
      }
    } catch {}

    this.driver = await remote({
      hostname: u.hostname,
      port: Number(u.port || 4723),
      path: u.pathname === '/' ? '/' : u.pathname,
      logLevel: 'error',
      capabilities: caps,
    })
    return this.driver
  }

  async quitSession() {
    if (this.driver) {
      await this.driver.deleteSession().catch(() => {})
      this.driver = null
    }
  }

  async findByTextContains(text) {
    const sel = `android=new UiSelector().textContains("${text.replace(/"/g, '\\"')}")`
    return this.driver.$(sel)
  }

  async waitForVisibleText(text, timeoutMs = 10000) {
    const el = await this.findByTextContains(text)
    await el.waitForDisplayed({ timeout: timeoutMs })
    return el
  }

  async tapText(text, timeoutMs = 10000) {
    const el = await this.waitForVisibleText(text, timeoutMs)
    await el.click()
    await this.driver.pause(400)
    return el
  }

  async tapFirstAvailable(candidates, timeoutMs = 4000) {
    for (const c of candidates) {
      try {
        const el = await this.findByTextContains(c)
        if (await el.isDisplayed()) {
          await el.click()
          await this.driver.pause(400)
          return c
        }
      } catch {}
    }
    const fallback = await this.waitForVisibleText(candidates[0], timeoutMs)
    await fallback.click()
    return candidates[0]
  }

  async typeInEditText(index, value) {
    const fields = await this.driver.$$('android.widget.EditText')
    if (!fields || fields.length <= index) {
      throw new Error(`Expected EditText at index ${index}, found ${fields ? fields.length : 0}`)
    }
    await fields[index].click()
    await fields[index].clearValue().catch(() => {})
    await fields[index].setValue(String(value))
  }

  async scrollDownOnce() {
    const sel = 'android=new UiScrollable(new UiSelector().scrollable(true)).scrollForward()'
    try {
      await this.driver.$(sel)
    } catch {}
  }

  async getPageSourceLower() {
    const src = await this.driver.getPageSource()
    return src.toLowerCase()
  }

  async captureScreenshot(name) {
    ensureReportDirs()
    const clean = name.replace(/[^A-Za-z0-9._-]/g, '_')
    const outPath = path.join(ANDROID_SHOTS_DIR, `${clean}.png`)
    if (this.driver) {
      const b64 = await this.driver.takeScreenshot()
      fs.writeFileSync(outPath, b64, 'base64')
      return path.relative(config.testingRoot, outPath).replace(/\\/g, '/')
    }
    return ''
  }

  captureLogcatSnapshot(filename = 'android-logcat.txt') {
    ensureReportDirs()
    try {
      const out = this.adb(['logcat', '-d', '-t', '250'])
      const target = path.join(LOGS_DIR, filename)
      fs.writeFileSync(target, out, 'utf8')
      return { path: path.relative(config.testingRoot, target).replace(/\\/g, '/'), text: out }
    } catch (err) {
      return { path: '', text: err.message }
    }
  }
}

module.exports = { AndroidDriverHelper, resolveAdbBinary }
