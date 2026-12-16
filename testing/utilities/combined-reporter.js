const path = require('path')
const fs = require('fs')
const Mocha = require('mocha')
const Mochawesome = require('mochawesome')
const MochaJUnitReporter = require('mocha-junit-reporter')

const { Spec } = Mocha.reporters

class CombinedReporter {
  constructor(runner, options = {}) {
    const suiteKey = process.env.MOMORA_SUITE_KEY || 'suite'
    const testingRoot = path.resolve(__dirname, '..')
    const htmlSuitesDir = path.join(testingRoot, 'reports', 'html', 'suites')
    const junitDir = path.join(testingRoot, 'reports', 'junit')
    fs.mkdirSync(htmlSuitesDir, { recursive: true })
    fs.mkdirSync(junitDir, { recursive: true })

    this.spec = new Spec(runner, options)
    this.junit = new MochaJUnitReporter(runner, {
      ...options,
      reporterOptions: {
        mochaFile: path.join(junitDir, `${suiteKey}.xml`),
        suiteTitleSeparatedBy: ' - ',
        useFullSuiteTitle: true,
      },
    })
    this.mochawesome = new Mochawesome(runner, {
      ...options,
      reporterOptions: {
        reportDir: htmlSuitesDir,
        reportFilename: suiteKey,
        json: true,
        html: false,
        quiet: true,
        overwrite: true,
        timestamp: false,
      },
    })
  }

  done(failures, fn) {
    if (typeof this.mochawesome.done === 'function') {
      return this.mochawesome.done(failures, fn)
    }
    return fn(failures)
  }
}

module.exports = CombinedReporter
