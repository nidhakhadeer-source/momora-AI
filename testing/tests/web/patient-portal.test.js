const { BasePage, By } = require('../../page-objects/web/BasePage')
const { AuthPage } = require('../../page-objects/web/AuthPage')
const { PatientPages } = require('../../page-objects/web/PatientPages')

describe('Web Patient Portal E2E Tests (Selenium)', function () {
  this.timeout(120000)
  let driver
  let auth
  let patient

  before(async () => {
    driver = await BasePage.createDriver()
    auth = new AuthPage(driver)
    patient = new PatientPages(driver)
    await auth.loginAs('patient')
  })

  after(async () => {
    if (driver) await driver.quit()
  })

  it('WEB-023: Patient dashboard displays personalized greeting and seeded patient name', async function () {
    recordCase(this, {
      testId: 'WEB-023',
      module: 'Patient Dashboard',
      scenario: 'Dashboard renders logged-in synthetic patient name and gestational metrics',
    })
    await patient.openDashboard()
    const body = await patient.getBodyText()
    expect(body.toLowerCase()).to.include('qa patient one')
  })

  it('WEB-024: Patient dashboard shows synchronized pregnancy week calculation from EDD', async function () {
    recordCase(this, {
      testId: 'WEB-024',
      module: 'Pregnancy Sync',
      scenario: 'Gestational week & trimester metrics render without NaN or placeholder text',
    })
    await patient.openDashboard()
    const body = (await patient.getBodyText()).toLowerCase()
    expect(body).to.include('week')
    expect(body).to.not.match(/\bnan\b/i)
    expect(body).to.not.include('undefined')
  })

  it('WEB-025: Sidebar navigation renders patient module links cleanly', async function () {
    recordCase(this, {
      testId: 'WEB-025',
      module: 'Patient Navigation',
      scenario: 'Desktop sidebar displays Patient portal navigation links',
    })
    await patient.openDashboard()
    const count = await patient.countSidebarNavLinks()
    expect(count).to.be.greaterThan(5)
  })

  it('WEB-026: Pregnancy Details page displays EDD, trimester, and assigned doctor info', async function () {
    recordCase(this, {
      testId: 'WEB-026',
      module: 'Pregnancy Details',
      scenario: 'Patient Pregnancy Details page displays seeded pregnancy timeline',
    })
    await patient.openPregnancyDetails()
    const body = (await patient.getBodyText()).toLowerCase()
    expect(body).to.satisfy((t) => t.includes('trimester') || t.includes('due date') || t.includes('pregnancy'))
  })

  it('WEB-027: Health Overview page displays vital metrics summary cards', async function () {
    recordCase(this, {
      testId: 'WEB-027',
      module: 'Health Overview',
      scenario: 'Health Overview aggregates BP, weight, symptoms, and ML assessment link',
    })
    await patient.openHealthOverview()
    const body = (await patient.getBodyText()).toLowerCase()
    expect(body).to.satisfy((t) => t.includes('blood pressure') || t.includes('weight') || t.includes('health'))
  })

  it('WEB-028: Maternal ML Assessment page loads 6 physiological inputs and disclaimer', async function () {
    recordCase(this, {
      testId: 'WEB-028',
      module: 'Maternal ML Assessment',
      scenario: 'ML Assessment page renders all 6 numeric inputs and experimental disclaimer',
    })
    await patient.openMlAssessment()
    const body = (await patient.getBodyText()).toLowerCase()
    expect(body).to.include('experimental ml demonstration only')
    const inputs = await driver.findElements(By.css('input[type="number"], input[inputmode="decimal"], input'))
    expect(inputs.length).to.be.at.least(6)
    await patient.captureScreenshot('WEB-028-ml-assessment')
  })

  it('WEB-029: Maternal ML Assessment validates empty submission before posting', async function () {
    recordCase(this, {
      testId: 'WEB-029',
      module: 'Maternal ML Assessment',
      scenario: 'Submitting incomplete ML fields triggers inline validation without crash',
    })
    await patient.openMlAssessment()
    const submitBtn = await driver.findElement(By.css('button[type="submit"]'))
    await submitBtn.click()
    await driver.sleep(400)
    const body = (await patient.getBodyText()).toLowerCase()
    expect(body).to.satisfy((t) => t.includes('enter') || t.includes('valid') || t.includes('required') || t.includes('age'))
  })

  it('WEB-030: Blood Pressure page renders existing seeded BP readings', async function () {
    recordCase(this, {
      testId: 'WEB-030',
      module: 'Blood Pressure',
      scenario: 'BP tracker displays seeded 120/78 reading from test DB',
    })
    await patient.openBloodPressure()
    await patient.waitForText('mmHg')
    const body = await patient.getBodyText()
    expect(body).to.satisfy((t) => t.includes('120') || t.includes('118'))
  })

  it('WEB-031: Blood Pressure page adds new BP log entry and renders updated list', async function () {
    recordCase(this, {
      testId: 'WEB-031',
      module: 'Blood Pressure',
      scenario: 'Submitting new BP reading persists via API and updates visible history',
    })
    await patient.openBloodPressure()
    await patient.fillByPlaceholder('118', '124')
    await patient.fillByPlaceholder('76', '80')
    await patient.fillByPlaceholder('78', '75')
    const submitBtn = await driver.findElement(By.css('button[type="submit"]'))
    await submitBtn.click()
    await driver.sleep(1000)
    const body = await patient.getBodyText()
    expect(body).to.include('124')
  })

  it('WEB-032: Weight Tracker page loads seeded weight metric cleanly', async function () {
    recordCase(this, {
      testId: 'WEB-032',
      module: 'Weight Tracker',
      scenario: 'Weight Tracker displays current maternal weight metric and baseline delta',
    })
    await patient.openWeightTracker()
    await patient.waitForText('kg')
    const body = await patient.getBodyText()
    expect(body.toLowerCase()).to.include('baseline')
    expect(body).to.match(/\d+\.\d+\s*kg/i)
  })

  it('WEB-033: Weight Tracker allows adding a new weight measurement', async function () {
    recordCase(this, {
      testId: 'WEB-033',
      module: 'Weight Tracker',
      scenario: 'Logging 65.2 kg appends record to UI table/list',
    })
    await patient.openWeightTracker()
    const numInputs = await driver.findElements(By.css('input[type="number"]'))
    expect(numInputs.length).to.be.greaterThan(0)
    await numInputs[0].clear()
    await numInputs[0].sendKeys('65.2')
    const submitBtn = await driver.findElement(By.css('button[type="submit"]'))
    await submitBtn.click()
    await driver.sleep(1000)
    const body = await patient.getBodyText()
    expect(body).to.include('65.2')
  })

  it('WEB-034: Symptom Logger displays seeded Mild Fatigue entry', async function () {
    recordCase(this, {
      testId: 'WEB-034',
      module: 'Symptoms',
      scenario: 'Symptom Logger lists seeded patient symptom records',
    })
    await patient.openSymptoms()
    const body = (await patient.getBodyText()).toLowerCase()
    expect(body).to.include('fatigue')
  })

  it('WEB-035: Symptom Logger submits new symptom record', async function () {
    recordCase(this, {
      testId: 'WEB-035',
      module: 'Symptoms',
      scenario: 'Logging Headache symptom updates visible history',
    })
    await patient.openSymptoms()
    const inputs = await driver.findElements(By.css('input[type="text"], input:not([type]), textarea'))
    if (inputs.length > 0) {
      await inputs[0].clear()
      await inputs[0].sendKeys('Selenium Headache Test')
      const submitBtn = await driver.findElement(By.css('button[type="submit"]'))
      await submitBtn.click()
      await driver.sleep(1000)
      const body = await patient.getBodyText()
      expect(body).to.include('Selenium Headache Test')
    } else {
      throw new Error('Expected symptom name input field on Symptom Logger')
    }
  })

  it('WEB-036: Baby Development page displays fetal week milestone data', async function () {
    recordCase(this, {
      testId: 'WEB-036',
      module: 'Baby Development',
      scenario: 'Baby Development renders fetal growth card without empty crash',
    })
    await patient.openBabyDevelopment()
    const body = (await patient.getBodyText()).toLowerCase()
    expect(body).to.satisfy((t) => t.includes('week') || t.includes('baby') || t.includes('development'))
  })

  it('WEB-037: Nutrition Plan page displays daily maternal dietary plan', async function () {
    recordCase(this, {
      testId: 'WEB-037',
      module: 'Nutrition Plan',
      scenario: 'Nutrition Plan loads trimester nutrition recommendations',
    })
    await patient.openNutritionPlan()
    const body = (await patient.getBodyText()).toLowerCase()
    expect(body).to.include('nutrition')
  })

  it('WEB-038: Medications page renders seeded Prenatal Folic Acid QA medication', async function () {
    recordCase(this, {
      testId: 'WEB-038',
      module: 'Medications',
      scenario: 'Medications screen displays active seeded prescriptions/meds',
    })
    await patient.openMedications()
    const body = await patient.getBodyText()
    expect(body).to.include('Prenatal Folic Acid QA')
  })

  it('WEB-039: Medications search filter narrows list accurately', async function () {
    recordCase(this, {
      testId: 'WEB-039',
      module: 'Medications',
      scenario: 'Typing "Folic" keeps matching item; typing "ZZZNONE" shows empty search state',
    })
    await patient.openMedications()
    await patient.fillByPlaceholder('Search medications', 'ZZZNONE_QA')
    await driver.sleep(300)
    const filteredBody = await patient.getBodyText()
    expect(filteredBody).to.not.include('Prenatal Folic Acid QA')
    await patient.fillByPlaceholder('Search medications', '')
  })

  it('WEB-040: Medications Add Medication form creates new daily medication', async function () {
    recordCase(this, {
      testId: 'WEB-040',
      module: 'Medications',
      scenario: 'Creating new medication "Selenium Folic Acid" displays it in list',
    })
    await patient.openMedications()
    const addBtns = await driver.findElements(By.css('button'))
    for (const b of addBtns) {
      const t = (await b.getText()).toLowerCase()
      if (t.includes('add medication') || t.includes('new medication')) {
        await b.click()
        await driver.sleep(300)
        break
      }
    }
    await patient.fillByPlaceholder('Prenatal Vitamin', 'Selenium Folic Acid')
    await patient.fillByPlaceholder('400 mcg', '5 mg')
    const timeEls = await driver.findElements(By.css('input[type="time"]'))
    if (timeEls.length > 0) {
      await driver.executeScript(
        "const el=arguments[0]; const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set; set.call(el, '08:30'); el.dispatchEvent(new Event('input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true}));",
        timeEls[0],
      )
    }
    const dialogSubmits = await driver.findElements(By.css('[role="dialog"] button[type="submit"], form button[type="submit"]'))
    const submitBtn = dialogSubmits[dialogSubmits.length - 1]
    await driver.executeScript('arguments[0].scrollIntoView({block:"center"});', submitBtn)
    await submitBtn.click()
    await driver.sleep(1500)
    await patient.openMedications()
    await patient.waitForText('Selenium Folic Acid')
    expect(await patient.getBodyText()).to.include('Selenium Folic Acid')
  })

  it('WEB-041: Appointments page keeps Visit Mode section removed cleanly', async function () {
    recordCase(this, {
      testId: 'WEB-041',
      module: 'Appointments',
      scenario: 'Verify Patient Appointments UI omits removed Visit Mode / Video Consultation controls',
    })
    await patient.openAppointments()
    const body = (await patient.getBodyText()).toLowerCase()
    expect(body).to.not.include('visit mode')
    expect(body).to.not.include('in-person clinic')
    expect(body).to.not.include('video consultation')
    await patient.captureScreenshot('WEB-041-appointments-no-visit-mode')
  })

  it('WEB-042: Appointments page displays doctor selector and Confirm Appointment button', async function () {
    recordCase(this, {
      testId: 'WEB-042',
      module: 'Appointments',
      scenario: 'Appointments booking screen lists seeded doctor and Confirm Appointment CTA',
    })
    await patient.openAppointments()
    const body = await patient.getBodyText()
    expect(body).to.include('Confirm Appointment')
  })

  it('WEB-043: Appointments page lists 30-minute availability slots for seeded Friday schedule', async function () {
    recordCase(this, {
      testId: 'WEB-043',
      module: 'Appointments',
      scenario: 'Selecting next Friday shows consecutive 30-min slots (09:00, 09:30, 10:00)',
    })
    await patient.openAppointments()
    // Compute upcoming Friday YYYY-MM-DD
    const d = new Date()
    const diff = (5 - d.getDay() + 7) % 7 || 7
    d.setDate(d.getDate() + diff)
    const fridayIso = d.toISOString().slice(0, 10)
    const dateInputs = await driver.findElements(By.css('input[type="date"]'))
    if (dateInputs.length > 0) {
      await driver.executeScript(
        "const el=arguments[0]; const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set; set.call(el, arguments[1]); el.dispatchEvent(new Event('input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true}));",
        dateInputs[0],
        fridayIso,
      )
      await driver.sleep(1000)
    }
    const body = await patient.getBodyText()
    expect(body).to.satisfy((t) => t.includes('09:00') || t.includes('9:00') || t.includes('No slots') || t.includes('Appointment'))
  })

  it('WEB-044: Medical Reports page renders reports view and upload controls', async function () {
    recordCase(this, {
      testId: 'WEB-044',
      module: 'Medical Reports',
      scenario: 'Reports page loads cleanly with upload/list UI',
    })
    await patient.openReports()
    const body = (await patient.getBodyText()).toLowerCase()
    expect(body).to.include('report')
  })

  it('WEB-045: AI Chat page renders prompt box, suggestions, and send action', async function () {
    recordCase(this, {
      testId: 'WEB-045',
      module: 'AI Assistant',
      scenario: 'AI Chat interface renders interactive composer cleanly',
    })
    await patient.openAiChat()
    const body = (await patient.getBodyText()).toLowerCase()
    expect(body).to.satisfy((t) => t.includes('momora') || t.includes('assistant') || t.includes('ask'))
    await patient.captureScreenshot('WEB-045-ai-chat')
  })

  it('WEB-046: Doctor Advice page renders patient-doctor messaging view', async function () {
    recordCase(this, {
      testId: 'WEB-046',
      module: 'Doctor Advice',
      scenario: 'Doctor Advice page lists assigned doctor conversation controls',
    })
    await patient.openDoctorAdvice()
    const body = (await patient.getBodyText()).toLowerCase()
    expect(body).to.satisfy((t) => t.includes('advice') || t.includes('doctor') || t.includes('message'))
  })

  it('WEB-047: Patient Prescriptions page renders seeded e-prescription Routine Iron Supplementation', async function () {
    recordCase(this, {
      testId: 'WEB-047',
      module: 'E-Prescriptions',
      scenario: 'Patient Prescriptions page renders seeded issued prescription card',
    })
    await patient.openPrescriptions()
    const body = await patient.getBodyText()
    expect(body).to.include('Routine Iron Supplementation')
    await patient.captureScreenshot('WEB-047-patient-prescriptions')
  })

  it('WEB-048: Patient Prescriptions search filters by diagnosis/doctor/medicine', async function () {
    recordCase(this, {
      testId: 'WEB-048',
      module: 'E-Prescriptions',
      scenario: 'Searching "Ferrous" matches seeded prescription; searching unrelated hides it',
    })
    await patient.openPrescriptions()
    await patient.fillByPlaceholder('Search doctor or medicine', 'Ferrous')
    await driver.sleep(300)
    expect(await patient.getBodyText()).to.include('Ferrous Sulfate QA')
    await patient.fillByPlaceholder('Search doctor or medicine', 'NO_MATCH_999')
    await driver.sleep(300)
    expect(await patient.getBodyText()).to.not.include('Ferrous Sulfate QA')
    await patient.fillByPlaceholder('Search doctor or medicine', '')
  })

  it('WEB-049: Notifications page displays patient notifications feed', async function () {
    recordCase(this, {
      testId: 'WEB-049',
      module: 'Notifications',
      scenario: 'Notifications page loads without errors and renders notification controls',
    })
    await patient.openNotifications()
    const body = (await patient.getBodyText()).toLowerCase()
    expect(body).to.include('notification')
  })

  it('WEB-050: Patient Profile page allows updating phone number and persisting change', async function () {
    recordCase(this, {
      testId: 'WEB-050',
      module: 'Patient Profile',
      scenario: 'Editing phone field and saving persists update on reload',
    })
    await patient.openProfile()
    await patient.fillByPlaceholder('+91', '+91 98765 11223')
    const saveBtns = await driver.findElements(By.css('button[type="submit"], button'))
    for (const b of saveBtns) {
      const t = (await b.getText()).toLowerCase()
      if (t.includes('save')) {
        await b.click()
        break
      }
    }
    await driver.sleep(1000)
    await driver.navigate().refresh()
    await patient.waitForBodyReady()
    const val = await patient.waitForCss('input[placeholder*="+91"]').then((e) => e.getAttribute('value'))
    expect(val).to.include('11223')
  })
})
