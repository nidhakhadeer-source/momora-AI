const { BasePage } = require('./BasePage')

class DoctorPages extends BasePage {
  async openDashboard() {
    await this.visit('/doctor/dashboard')
  }

  async openPatients() {
    await this.visit('/doctor/patients')
  }

  async openPatientMonitoring(patientId = 1) {
    await this.visit(`/doctor/patients/${patientId}/monitoring`)
  }

  async openConsultations() {
    await this.visit('/doctor/consultations')
  }

  async openSchedule() {
    await this.visit('/doctor/schedule')
  }

  async openAvailability() {
    await this.visit('/doctor/availability')
  }

  async openIssuePrescription() {
    await this.visit('/doctor/prescriptions/new')
  }

  async openNotifications() {
    await this.visit('/doctor/notifications')
  }

  async openProfile() {
    await this.visit('/doctor/profile')
  }
}

module.exports = { DoctorPages }
