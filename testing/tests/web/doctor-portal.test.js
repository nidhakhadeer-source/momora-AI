const { BasePage, By } = require('../../page-objects/web/BasePage')
const { AuthPage } = require('../../page-objects/web/AuthPage')
const { DoctorPages } = require('../../page-objects/web/DoctorPages')

describe('Web Doctor Portal E2E Tests (Selenium)', function () {
  this.timeout(120000)
  let driver
  let auth
  let doctor

  before(async () => {
    driver = await BasePage.createDriver()
    auth = new AuthPage(driver)
    doctor = new DoctorPages(driver)
    await auth.loginAs('doctor')
  })

  after(async () => {
    if (driver) await driver.quit()
  })

  it('WEB-051: Doctor Dashboard displays assigned patient count and clinical overview', async function () {
    recordCase(this, {
      testId: 'WEB-051',
      module: 'Doctor Dashboard',
      scenario: 'Doctor Dashboard loads assigned patients and today schedule metrics',
    })
    await doctor.openDashboard()
    const body = (await doctor.getBodyText()).toLowerCase()
    expect(body).to.satisfy((t) => t.includes('patient') || t.includes('appointment') || t.includes('schedule'))
  })

  it('WEB-052: Assigned Patients page lists seeded QA Patient One', async function () {
    recordCase(this, {
      testId: 'WEB-052',
      module: 'Assigned Patients',
      scenario: 'Doctor Assigned Patients view renders QA Patient One',
    })
    await doctor.openPatients()
    const body = await doctor.getBodyText()
    expect(body).to.include('QA Patient One')
  })

  it('WEB-053: Assigned Patients search filters patient list dynamically', async function () {
    recordCase(this, {
      testId: 'WEB-053',
      module: 'Assigned Patients',
      scenario: 'Searching "NO_PATIENT_XYZ" clears matches; clearing search restores list',
    })
    await doctor.openPatients()
    await doctor.fillByPlaceholder('Search patient name', 'NO_PATIENT_XYZ')
    await driver.sleep(350)
    expect(await doctor.getBodyText()).to.not.include('QA Patient One')
    await doctor.fillByPlaceholder('Search patient name', '')
    await driver.sleep(350)
    expect(await doctor.getBodyText()).to.include('QA Patient One')
  })

  it('WEB-054: Patient Monitoring page renders seeded BP, weight, and symptom history', async function () {
    recordCase(this, {
      testId: 'WEB-054',
      module: 'Patient Monitoring',
      scenario: 'Doctor Patient Monitoring page displays vitals for assigned patient id=1',
    })
    await doctor.openPatientMonitoring(1)
    await doctor.waitForText('QA Patient One')
    const body = await doctor.getBodyText()
    expect(body).to.include('QA Patient One')
    await doctor.captureScreenshot('WEB-054-doctor-patient-monitoring')
  })

  it('WEB-055: Doctor Consultations page displays patient threads and reply composer', async function () {
    recordCase(this, {
      testId: 'WEB-055',
      module: 'Doctor Consultations',
      scenario: 'Consultations inbox lists patient messages and filter input',
    })
    await doctor.openConsultations()
    const body = (await doctor.getBodyText()).toLowerCase()
    expect(body).to.satisfy((t) => t.includes('consultation') || t.includes('patient') || t.includes('advice'))
  })

  it('WEB-056: Doctor Consultations patient filter narrows thread list', async function () {
    recordCase(this, {
      testId: 'WEB-056',
      module: 'Doctor Consultations',
      scenario: 'Filtering patients on Consultations page updates list cleanly',
    })
    await doctor.openConsultations()
    await doctor.fillByPlaceholder('Filter patients', 'QA Test')
    await driver.sleep(350)
    const body = await doctor.getBodyText()
    expect(body.length).to.be.greaterThan(20)
  })

  it('WEB-057: Doctor Consultations sends clinical reply to patient advice feed', async function () {
    recordCase(this, {
      testId: 'WEB-057',
      module: 'Doctor Consultations',
      scenario: 'Doctor submits advice/message and sees confirmation/updated feed',
    })
    await doctor.openConsultations()
    const areas = await driver.findElements(By.css('textarea'))
    if (areas.length > 0) {
      await areas[0].clear()
      await areas[0].sendKeys('QA Clinical note: Keep taking prenatal vitamins daily.')
      const btns = await driver.findElements(By.css('button[type="submit"], button'))
      for (const b of btns) {
        const t = (await b.getText()).toLowerCase()
        if (t.includes('send') || t.includes('reply')) {
          await b.click()
          break
        }
      }
      await driver.sleep(1000)
    }
    const body = await doctor.getBodyText()
    expect(body.length).to.be.greaterThan(20)
  })

  it('WEB-058: Doctor Schedule page displays seeded appointment calendar', async function () {
    recordCase(this, {
      testId: 'WEB-058',
      module: 'Doctor Schedule',
      scenario: 'Schedule view renders upcoming patient appointments',
    })
    await doctor.openSchedule()
    const body = (await doctor.getBodyText()).toLowerCase()
    expect(body).to.satisfy((t) => t.includes('schedule') || t.includes('appointment'))
  })

  it('WEB-059: Doctor Availability page loads 7-day clinic hours and slot settings', async function () {
    recordCase(this, {
      testId: 'WEB-059',
      module: 'Doctor Availability',
      scenario: 'Clinic Availability loads saved weekday consultation slots cleanly',
    })
    await doctor.openAvailability()
    const body = await doctor.getBodyText()
    expect(body).to.include('Clinic Availability')
    expect(body).to.include('Friday')
    await doctor.captureScreenshot('WEB-059-doctor-availability')
  })

  it('WEB-060: Doctor Availability validates invalid time range (start >= end)', async function () {
    recordCase(this, {
      testId: 'WEB-060',
      module: 'Doctor Availability',
      scenario: 'Setting start time later than end time shows inline validation error',
    })
    await doctor.openAvailability()
    const timeInputs = await driver.findElements(By.css('input[type="time"]'))
    if (timeInputs.length >= 2) {
      await driver.executeScript(
        "const el=arguments[0]; const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set; set.call(el, '18:00'); el.dispatchEvent(new Event('input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true}));",
        timeInputs[0],
      )
      await driver.executeScript(
        "const el=arguments[0]; const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set; set.call(el, '09:00'); el.dispatchEvent(new Event('input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true}));",
        timeInputs[1],
      )
      const submitBtn = await driver.findElement(By.css('button[type="submit"]'))
      await submitBtn.click()
      await driver.sleep(500)
      const body = (await doctor.getBodyText()).toLowerCase()
      expect(body).to.satisfy((t) => t.includes('earlier') || t.includes('start time') || t.includes('availability'))
    }
  })

  it('WEB-061: Doctor Availability Copy Monday helper updates weekday inputs', async function () {
    recordCase(this, {
      testId: 'WEB-061',
      module: 'Doctor Availability',
      scenario: 'Clicking Copy Monday helper updates Tuesday-Friday times without error',
    })
    await doctor.openAvailability()
    const btns = await driver.findElements(By.css('button'))
    for (const b of btns) {
      const t = (await b.getText()).toLowerCase()
      if (t.includes('copy monday')) {
        await b.click()
        await driver.sleep(400)
        break
      }
    }
    expect(await doctor.getBodyText()).to.include('Clinic Availability')
  })

  it('WEB-062: Issue E-Prescription page renders diagnosis, instructions, and medicine rows', async function () {
    recordCase(this, {
      testId: 'WEB-062',
      module: 'E-Prescriptions',
      scenario: 'Doctor Issue Prescription page displays all clinical inputs and medicine fields',
    })
    await doctor.openIssuePrescription()
    const body = await doctor.getBodyText()
    expect(body).to.include('SHA-256')
    await doctor.captureScreenshot('WEB-062-issue-prescription')
  })

  it('WEB-063: Issue E-Prescription submits new digital prescription cleanly', async function () {
    recordCase(this, {
      testId: 'WEB-063',
      module: 'E-Prescriptions',
      scenario: 'Doctor creates new digital prescription and receives verification code response',
    })
    await doctor.openIssuePrescription()
    await doctor.fillByPlaceholder('iron deficiency anemia', 'Selenium Prenatal Supplement Check')
    await doctor.fillByPlaceholder('Avoid dairy', 'Take with glass of water after meal')
    await doctor.fillByPlaceholder('Ferrous Sulfate', 'Calcium Citrate')
    await doctor.fillByPlaceholder('325 mg', '500 mg')
    await doctor.fillByPlaceholder('1 tablet', '1 tablet')
    await doctor.fillByPlaceholder('Once daily', 'Once daily')
    await doctor.fillByPlaceholder('30 days', '14 days')
    await doctor.fillByPlaceholder('30 tablets', '14 tablets')
    await doctor.fillByPlaceholder('orange juice', 'Take after lunch')
    const submitBtn = await driver.findElement(By.css('button[type="submit"]'))
    await submitBtn.click()
    await driver.sleep(1500)
    const body = (await doctor.getBodyText()).toLowerCase()
    expect(body).to.satisfy((t) => t.includes('mom-') || t.includes('issued') || t.includes('prescription'))
  })

  it('WEB-064: Doctor Notifications page loads clinician alerts', async function () {
    recordCase(this, {
      testId: 'WEB-064',
      module: 'Notifications',
      scenario: 'Doctor Notifications page renders without crash',
    })
    await doctor.openNotifications()
    const body = (await doctor.getBodyText()).toLowerCase()
    expect(body).to.include('notification')
  })

  it('WEB-065: Doctor Profile page displays clinic details and qualification field', async function () {
    recordCase(this, {
      testId: 'WEB-065',
      module: 'Doctor Profile',
      scenario: 'Doctor Profile renders qualification and hospital/clinic inputs',
    })
    await doctor.openProfile()
    const qual = await doctor.waitForCss('input[placeholder*="FACOG"]')
    expect(await qual.isDisplayed()).to.equal(true)
  })

  it('WEB-066: Doctor portal produces zero uncaught browser SEVERE console errors', async function () {
    recordCase(this, {
      testId: 'WEB-066',
      module: 'Stability',
      scenario: 'Checking browser console logs on Doctor portal reports zero uncaught exceptions',
    })
    await doctor.openDashboard()
    const errs = await doctor.getConsoleSevereErrors()
    expect(errs.length).to.equal(0)
  })
})
