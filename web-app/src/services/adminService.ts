import type {
  AddDoctorData,
  AdminAuditEvent,
  AdminDashboardData,
  AdminProfileData,
  AdminSessionItem,
  AdminSessionTimeoutData,
  AdminSettingsData,
  ApiBaseResponse,
  ApiDataResponse,
  DoctorAccountItem,
  PatientAccountItem,
} from '@/types'
import { apiGet, apiPostForm } from './apiClient'

export const adminService = {
  getDashboard(): Promise<ApiDataResponse<AdminDashboardData>> {
    return apiGet<ApiDataResponse<AdminDashboardData>>('admin/dashboard.php')
  },

  getAddDoctorFormData(): Promise<ApiDataResponse<AddDoctorData>> {
    return apiGet<ApiDataResponse<AddDoctorData>>('admin/doctors.php', {
      params: { action: 'form' },
    })
  },

  getDoctors(): Promise<ApiDataResponse<DoctorAccountItem[]>> {
    return apiGet<ApiDataResponse<DoctorAccountItem[]>>('admin/doctors.php')
  },

  createDoctor(fields: {
    name: string
    email: string
    specialty: string
    licenseId: string
    clinic: string
  }): Promise<ApiBaseResponse> {
    return apiPostForm<ApiBaseResponse>('admin/doctors.php?action=create', fields)
  },

  updateDoctor(fields: {
    doctorId: string
    name: string
    email: string
    specialty: string
    licenseId: string
    clinic: string
  }): Promise<ApiBaseResponse> {
    return apiPostForm<ApiBaseResponse>('admin/doctors.php?action=update', fields)
  },

  toggleDoctorStatus(doctorId: string): Promise<ApiBaseResponse> {
    return apiPostForm<ApiBaseResponse>('admin/doctors.php?action=toggle', { doctorId })
  },

  getPatients(): Promise<ApiDataResponse<PatientAccountItem[]>> {
    return apiGet<ApiDataResponse<PatientAccountItem[]>>('admin/patients.php')
  },

  togglePatientAccess(patientId: string): Promise<ApiBaseResponse> {
    return apiPostForm<ApiBaseResponse>('admin/patients.php?action=toggle', { patientId })
  },

  getSettings(): Promise<ApiDataResponse<AdminSettingsData>> {
    return apiGet<ApiDataResponse<AdminSettingsData>>('admin/settings.php')
  },

  logoutAdmin(): Promise<ApiBaseResponse> {
    return apiPostForm<ApiBaseResponse>('admin/settings.php', {})
  },

  changePassword(payload: {
    currentPassword: string
    newPassword: string
    confirmPassword: string
  }): Promise<ApiBaseResponse> {
    return apiPostForm<ApiBaseResponse>('admin/change_password.php', payload)
  },

  getSessionTimeout(): Promise<ApiDataResponse<AdminSessionTimeoutData>> {
    return apiGet<ApiDataResponse<AdminSessionTimeoutData>>('admin/session_timeout.php')
  },

  setSessionTimeout(minutes: 5 | 15 | 30 | 60): Promise<ApiBaseResponse> {
    return apiPostForm<ApiBaseResponse>('admin/session_timeout.php', { minutes })
  },

  getSessions(): Promise<ApiDataResponse<AdminSessionItem[]>> {
    return apiGet<ApiDataResponse<AdminSessionItem[]>>('admin/sessions.php')
  },

  revokeSession(sessionId: number): Promise<ApiBaseResponse> {
    return apiPostForm<ApiBaseResponse>('admin/sessions.php', {
      action: 'revoke',
      sessionId,
    })
  },

  getProfile(): Promise<ApiDataResponse<AdminProfileData>> {
    return apiGet<ApiDataResponse<AdminProfileData>>('admin/profile.php')
  },

  getAuditTrail(): Promise<ApiDataResponse<AdminAuditEvent[]>> {
    return apiGet<ApiDataResponse<AdminAuditEvent[]>>('admin/audit.php')
  },
}
