const { BasePage, By } = require('./BasePage')

class PatientPages extends BasePage {
  async openDashboard() {
    await this.visit('/patient/dashboard')
  }

  async openPregnancyDetails() {
    await this.visit('/patient/pregnancy')
  }

  async openHealthOverview() {
    await this.visit('/patient/health')
  }

  async openMlAssessment() {
    await this.visit('/patient/ml-assessment')
  }

  async openBloodPressure() {
    await this.visit('/patient/blood-pressure')
  }

  async openWeightTracker() {
    await this.visit('/patient/weight')
  }

  async openSymptoms() {
    await this.visit('/patient/symptoms')
  }

  async openBabyDevelopment() {
    await this.visit('/patient/baby-development')
  }

  async openNutritionPlan() {
    await this.visit('/patient/nutrition')
  }

  async openMedications() {
    await this.visit('/patient/medications')
  }

  async openAppointments() {
    await this.visit('/patient/appointments')
  }

  async openReports() {
    await this.visit('/patient/reports')
  }

  async openAiChat() {
    await this.visit('/patient/ai-chat')
  }

  async openDoctorAdvice() {
    await this.visit('/patient/doctor-advice')
  }

  async openPrescriptions() {
    await this.visit('/patient/prescriptions')
  }

  async openNotifications() {
    await this.visit('/patient/notifications')
  }

  async openProfile() {
    await this.visit('/patient/profile')
  }

  async countSidebarNavLinks() {
    const links = await this.driver.findElements(By.css('nav a, aside a'))
    return links.length
  }
}

module.exports = { PatientPages }
