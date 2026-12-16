const path = require('path')
require('dotenv').config({ path: path.resolve(__dirname, '.env') })

exports.config = {
  runner: 'local',
  hostname: '127.0.0.1',
  port: 4723,
  path: '/',
  specs: ['./tests/android/**/*.test.js'],
  maxInstances: 1,
  capabilities: [
    {
      platformName: 'Android',
      'appium:automationName': 'UiAutomator2',
      'appium:deviceName': process.env.ANDROID_DEVICE_NAME || '7dc6ae6e',
      'appium:udid': process.env.ANDROID_DEVICE_NAME || '7dc6ae6e',
      'appium:platformVersion': process.env.ANDROID_PLATFORM_VERSION || '16',
      'appium:appPackage': process.env.ANDROID_PACKAGE || 'com.example.SIMATS',
      'appium:appActivity': process.env.ANDROID_ACTIVITY || '.MainActivity',
      'appium:noReset': false,
      'appium:autoGrantPermissions': true,
      'appium:newCommandTimeout': 120,
    },
  ],
  logLevel: 'warn',
  waitforTimeout: 10000,
  connectionRetryTimeout: 60000,
  connectionRetryCount: 1,
  framework: 'mocha',
  mochaOpts: {
    ui: 'bdd',
    timeout: 60000,
  },
}
