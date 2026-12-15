import type {
  ApiBaseResponse,
  ApiDataResponse,
  AppointmentBookingData,
  BabyDevelopmentData,
  BloodPressureData,
  HealthMonitoringData,
  MaternalMlPredictionRequest,
  MaternalMlPredictionResponse,
  MedicalReportItem,
  MedicationReminderData,
  NutritionPlanData,
  PatientAdviceItem,
  PatientDashboardData,
  PatientProfileData,
  PregnancyDetailsData,
  ProfilePhotoUploadData,
  ReportCategory,
  SymptomEntryData,
  WeightTrackerData,
} from '@/types'
import { apiFetchBlob, apiGet, apiPostForm, apiPostJson, apiPostMultipart } from './apiClient'

export const patientService = {
  // Profile
  getProfile(userId?: number): Promise<ApiDataResponse<PatientProfileData>> {
    return apiGet<ApiDataResponse<PatientProfileData>>('profile/profile_fetch.php', {
      params: userId ? { user_id: userId } : undefined,
    })
  },

  updateProfile(
    fields: Record<string, string | number | boolean | null | undefined>,
  ): Promise<ApiBaseResponse> {
    return apiPostForm<ApiBaseResponse>('profile/profile_update.php', fields)
  },

  uploadProfilePhoto(
    userId: number,
    photo: File,
  ): Promise<ApiDataResponse<ProfilePhotoUploadData>> {
    return apiPostMultipart<ApiDataResponse<ProfilePhotoUploadData>>(
      'profile/profile_photo_upload.php',
      {
        user_id: userId,
        photo,
      },
    )
  },

  // Dashboard & Pregnancy
  getDashboard(): Promise<ApiDataResponse<PatientDashboardData>> {
    return apiGet<ApiDataResponse<PatientDashboardData>>('dashboard/patient_dashboard.php')
  },

  getPregnancyDetails(): Promise<ApiDataResponse<PregnancyDetailsData>> {
    return apiGet<ApiDataResponse<PregnancyDetailsData>>('pregnancy/pregnancy_details.php')
  },

  savePregnancyDetails(
    estimatedDueDate: string,
    lastMenstrualPeriod?: string,
  ): Promise<ApiBaseResponse> {
    return apiPostForm<ApiBaseResponse>('pregnancy/pregnancy_details.php', {
      estimatedDueDate,
      lastMenstrualPeriod,
    })
  },

  // Health & Vitals
  getHealthVitals(): Promise<ApiDataResponse<HealthMonitoringData>> {
    return apiGet<ApiDataResponse<HealthMonitoringData>>('health/vitals.php')
  },

  getBloodPressure(): Promise<ApiDataResponse<BloodPressureData>> {
    return apiGet<ApiDataResponse<BloodPressureData>>('health/blood_pressure.php')
  },

  saveBloodPressure(
    systolic: string | number,
    diastolic: string | number,
    pulse?: string | number,
  ): Promise<ApiBaseResponse> {
    return apiPostForm<ApiBaseResponse>('health/blood_pressure.php', {
      systolic,
      diastolic,
      pulse,
    })
  },

  getWeight(): Promise<ApiDataResponse<WeightTrackerData>> {
    return apiGet<ApiDataResponse<WeightTrackerData>>('health/weight.php')
  },

  saveWeight(weight: string | number, date: string): Promise<ApiBaseResponse> {
    return apiPostForm<ApiBaseResponse>('health/weight.php', { weight, date })
  },

  getSymptoms(): Promise<ApiDataResponse<SymptomEntryData>> {
    return apiGet<ApiDataResponse<SymptomEntryData>>('health/symptoms.php')
  },

  saveSymptom(
    fields: Record<string, string | number | boolean | null | undefined>,
  ): Promise<ApiBaseResponse & { aiGuidance?: string }> {
    return apiPostForm<ApiBaseResponse & { aiGuidance?: string }>('health/symptoms.php', fields)
  },

  // Experimental Maternal ML Risk Assessment
  predictMaternalRisk(
    payload: MaternalMlPredictionRequest,
  ): Promise<MaternalMlPredictionResponse> {
    return apiPostJson<MaternalMlPredictionResponse>('ml_prediction/predict.php', payload)
  },

  // Baby Development & Nutrition
  getBabyDevelopment(week = 24): Promise<ApiDataResponse<BabyDevelopmentData>> {
    return apiGet<ApiDataResponse<BabyDevelopmentData>>('baby/development.php', {
      params: { week },
    })
  },

  getNutritionPlan(trimester = 2): Promise<ApiDataResponse<NutritionPlanData>> {
    return apiGet<ApiDataResponse<NutritionPlanData>>('nutrition/plan.php', {
      params: { trimester },
    })
  },

  // Medications
  getMedicationReminders(): Promise<ApiDataResponse<MedicationReminderData>> {
    return apiGet<ApiDataResponse<MedicationReminderData>>('medication/reminders.php')
  },

  markMedicationTaken(medicationId: number): Promise<ApiBaseResponse> {
    return apiPostForm<ApiBaseResponse>('medication/reminders.php', {
      action: 'mark_taken',
      medicationId,
    })
  },

  addMedication(payload: {
    name: string
    dosage: string
    frequency: string
    reminderTime: string
    instructions?: string
    startDate?: string
    endDate?: string
    doctorName?: string
  }): Promise<ApiBaseResponse> {
    return apiPostForm<ApiBaseResponse>('medication/reminders.php', {
      action: 'add',
      ...payload,
    })
  },

  editMedication(payload: {
    medicationId: number
    name: string
    dosage: string
    frequency: string
    reminderTime: string
    instructions?: string
    startDate?: string
    endDate?: string
    doctorName?: string
  }): Promise<ApiBaseResponse> {
    return apiPostForm<ApiBaseResponse>('medication/reminders.php', {
      action: 'edit',
      ...payload,
    })
  },

  discontinueMedication(medicationId: number): Promise<ApiBaseResponse> {
    return apiPostForm<ApiBaseResponse>('medication/reminders.php', {
      action: 'discontinue',
      medicationId,
    })
  },

  // Appointments
  getAppointments(params?: {
    doctorId?: number
    date?: string
  }): Promise<ApiDataResponse<AppointmentBookingData>> {
    const tzOffsetMinutes = -new Date().getTimezoneOffset()
    return apiGet<ApiDataResponse<AppointmentBookingData>>('appointments/appointments.php', {
      params: {
        ...(params?.doctorId ? { doctor_id: params.doctorId } : {}),
        ...(params?.date ? { date: params.date } : {}),
        tzOffsetMinutes,
      },
    })
  },

  bookAppointment(
    fields: Record<string, string | number | boolean | null | undefined>,
  ): Promise<ApiBaseResponse> {
    return apiPostForm<ApiBaseResponse>('appointments/appointments.php', {
      tzOffsetMinutes: -new Date().getTimezoneOffset(),
      ...fields,
    })
  },

  rescheduleAppointment(
    appointmentId: number,
    newDate: string,
    newTime: string,
  ): Promise<ApiBaseResponse> {
    return apiPostForm<ApiBaseResponse>('appointments/appointment_reschedule.php', {
      appointmentId,
      newDate,
      newTime,
      tzOffsetMinutes: -new Date().getTimezoneOffset(),
    })
  },

  cancelAppointment(appointmentId: number): Promise<ApiBaseResponse> {
    return apiPostForm<ApiBaseResponse>('appointments/appointment_cancel.php', {
      appointmentId,
    })
  },

  // Medical Reports
  getReports(category: ReportCategory = 'ALL'): Promise<ApiDataResponse<MedicalReportItem[]>> {
    return apiGet<ApiDataResponse<MedicalReportItem[]>>('reports/reports.php', {
      params: category !== 'ALL' ? { category } : undefined,
    })
  },

  uploadMedicalReport(payload: {
    file: File
    title: string
    category: ReportCategory
    description?: string
  }): Promise<ApiBaseResponse> {
    return apiPostMultipart<ApiBaseResponse>('reports/reports.php', {
      file: payload.file,
      title: payload.title,
      category: payload.category,
      description: payload.description,
    })
  },

  downloadReportBlob(reportId: string): Promise<{ blob: Blob; contentType: string }> {
    return apiFetchBlob(`reports/download.php`, {
      params: { id: reportId, download: 1 },
    })
  },

  // Doctor Advice
  getAdvice(): Promise<ApiDataResponse<PatientAdviceItem[]>> {
    return apiGet<ApiDataResponse<PatientAdviceItem[]>>('patient/advice_fetch.php')
  },
}
