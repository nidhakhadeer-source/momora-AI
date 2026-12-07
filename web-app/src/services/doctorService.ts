import type {
  ApiBaseResponse,
  ApiDataResponse,
  AssignedPatientItem,
  DoctorAdviceData,
  DoctorAvailabilityResponseData,
  DoctorDashboardData,
  DoctorPatientSummaryData,
  DoctorProfileData,
  DoctorScheduleData,
  PatientHealthMonitoringData,
  PatientMedicalHistoryData,
  SaveAvailabilityRequest,
} from '@/types'
import { apiGet, apiPostForm, apiPostJson, apiPostMultipart } from './apiClient'

export const doctorService = {
  getDashboard(): Promise<ApiDataResponse<DoctorDashboardData>> {
    return apiGet<ApiDataResponse<DoctorDashboardData>>('doctor/dashboard.php')
  },

  getAssignedPatients(page = 1, limit = 10): Promise<ApiDataResponse<AssignedPatientItem[]>> {
    return apiGet<ApiDataResponse<AssignedPatientItem[]>>('doctor/patients.php', {
      params: { page, limit },
    })
  },

  getPatientHistory(patientId: string | number): Promise<ApiDataResponse<PatientMedicalHistoryData>> {
    return apiGet<ApiDataResponse<PatientMedicalHistoryData>>('doctor/patient_history.php', {
      params: { patientId },
    })
  },

  getPatientSummary(patientId: string | number): Promise<ApiDataResponse<DoctorPatientSummaryData>> {
    return apiGet<ApiDataResponse<DoctorPatientSummaryData>>('doctor/patient_summary.php', {
      params: { patientId },
      timeout: 60000,
    })
  },

  getPatientMonitoring(
    patientId: string | number,
    days: 7 | 14 | 30 = 7,
  ): Promise<ApiDataResponse<PatientHealthMonitoringData>> {
    return apiGet<ApiDataResponse<PatientHealthMonitoringData>>('doctor/patient_monitoring.php', {
      params: { patientId, days },
    })
  },

  getAdviceData(patientId: string | number): Promise<ApiDataResponse<DoctorAdviceData>> {
    return apiGet<ApiDataResponse<DoctorAdviceData>>('doctor/advice.php', {
      params: { patientId },
    })
  },

  sendAdvice(
    fields: Record<string, string | number | boolean | null | undefined>,
  ): Promise<ApiBaseResponse> {
    return apiPostForm<ApiBaseResponse>('doctor/advice.php', fields)
  },

  getSchedule(date?: string): Promise<ApiDataResponse<DoctorScheduleData>> {
    return apiGet<ApiDataResponse<DoctorScheduleData>>('doctor/schedule.php', {
      params: date ? { date } : undefined,
    })
  },

  confirmAppointment(appointmentId: number): Promise<ApiBaseResponse> {
    return apiPostForm<ApiBaseResponse>('doctor/appointment_confirm.php', { appointmentId })
  },

  rescheduleAppointment(
    appointmentId: number,
    newDate: string,
    newTime: string,
  ): Promise<ApiBaseResponse> {
    return apiPostForm<ApiBaseResponse>('doctor/appointment_reschedule.php', {
      appointmentId,
      newDate,
      newTime,
    })
  },

  cancelAppointment(appointmentId: number): Promise<ApiBaseResponse> {
    return apiPostForm<ApiBaseResponse>('doctor/appointment_cancel.php', { appointmentId })
  },

  getAvailability(): Promise<ApiDataResponse<DoctorAvailabilityResponseData>> {
    return apiGet<ApiDataResponse<DoctorAvailabilityResponseData>>('doctor/availability.php')
  },

  saveAvailability(payload: SaveAvailabilityRequest): Promise<ApiBaseResponse> {
    return apiPostJson<ApiBaseResponse>('doctor/availability.php', payload)
  },

  getProfile(): Promise<ApiDataResponse<DoctorProfileData>> {
    return apiGet<ApiDataResponse<DoctorProfileData>>('doctor/profile_fetch.php')
  },

  updateProfile(
    fields: Record<string, string | number | boolean | null | undefined>,
    photo?: File | null,
  ): Promise<ApiDataResponse<DoctorProfileData>> {
    if (photo) {
      return apiPostMultipart<ApiDataResponse<DoctorProfileData>>('doctor/profile_update.php', {
        ...fields,
        photo,
      })
    }
    return apiPostForm<ApiDataResponse<DoctorProfileData>>('doctor/profile_update.php', fields)
  },
}
