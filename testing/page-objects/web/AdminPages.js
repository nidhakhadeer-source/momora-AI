const { BasePage } = require('./BasePage')

class AdminPages extends BasePage {
  async openDashboard() {
    await this.visit('/admin/dashboard')
  }

  async openDoctors() {
    await this.visit('/admin/doctors')
  }

  async openAddDoctor() {
    await this.visit('/admin/doctors/new')
  }

  async openPatients() {
    await this.visit('/admin/patients')
  }

  async openPharmacyVerification() {
    await this.visit('/admin/pharmacy-verification')
  }

  async openSettings() {
    await this.visit('/admin/settings')
  }

  async openNotifications() {
    await this.visit('/admin/notifications')
  }

  async openProfile() {
    await this.visit('/admin/profile')
  }
}

module.exports = { AdminPages }
