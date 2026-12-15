import type { MedicalReportItem } from './patient'

export interface DoctorReviewItem {
  id: string
  patientId: string
  patient_id?: number
  patientName: string
  gestationalAge: string
  reportType: string
}

export interface DoctorNextAppointment {
  patientName: string
  timeText: string
  visitType: string
  mode: string
  futureNote: string
}

export interface DoctorDashboardData {
  doctorName: string
  clinicName: string
  dateText: string
  assignedPatientsCount: number
  visitsTodayCount: number
  upcomingVisitsCount: number
  completedVisitsCount: number
  toReviewCount: number
  reviewItems: DoctorReviewItem[]
  nextAppointment?: DoctorNextAppointment | null
}

export interface AssignedPatientItem {
  id: string
  patientIdText: string
  name: string
  gestationalAge: string
  dueDateText?: string | null
  latestVitalsNote?: string | null
  visitNote?: string | null
  needsReview: boolean
  reviewType?: string | null
  isHighlighted?: boolean
}

export interface PatientMedicationItem {
  id: string
  name: string
  dosageDetails: string
  isTakenToday: boolean
}

export interface PatientVisitItem {
  id: string
  date?: string | null
  time?: string | null
  status?: string | null
  notes?: string | null
}

export interface PatientMedicalHistoryData {
  patientName: string
  patientInitials: string
  gestationalAge: string
  dueDateText: string
  patientIdText: string
  clinicalBackgroundText: string
  patientConfirmedDateText?: string | null
  medications: PatientMedicationItem[]
  reports: MedicalReportItem[]
  visits: PatientVisitItem[]
  recentCareRecordTitle?: string | null
  recentCareRecordDetails?: string | null
}

export interface DoctorPatientSummarySections {
  pregnancyOverview?: string | null
  medicalHealthProfile?: string | null
  recentSymptomsConcerns?: string | null
  availableHealthMeasurements?: string | null
  medicationCareSchedule?: string | null
  recentVisitsFollowup?: string | null
  informationNotRecorded?: string | null
}

export interface DoctorPatientSummaryData {
  patientId: number
  patientName: string
  patientCode?: string | null
  gestationalAge?: string | null
  dueDateText?: string | null
  summaryText: string
  sections?: DoctorPatientSummarySections | null
  generatedAt?: string | null
  modelUsed?: string | null
  disclaimer?: string | null
}

export interface PatientHealthMonitoringData {
  patientName: string
  patientInitials: string
  gestationalAge: string
  dueDateText: string
  patientIdText: string
  dateText: string
  days: number
  latestSystolic?: number | null
  latestDiastolic?: number | null
  bpReadingTime?: string | null
  latestWeightKg?: number | null
  weightReadingTime?: string | null
  systolicTrends: number[]
  diastolicTrends: number[]
  pulse?: number | null
  temperature?: number | null
  temperatureUnit?: string | null
  latestSymptom?: string | null
  additionalVitalsText?: string | null
}

export interface DoctorAdviceData {
  doctorName: string
  patientName: string
  patientInitials: string
  gestationalAge: string
  dueDateText: string
  patientIdText: string
  patientMessageTimeText: string
  patientMessageQuote: string
  defaultSubject: string
  defaultAdviceText: string
}

export interface DoctorMainAppointment {
  id?: string | null
  timeRange: string
  statusText: string
  patientName: string
  patientSubtitle: string
  patientIdText: string
  notesText: string
}

export interface DoctorCompactAppointment {
  id: string
  patientName: string
  timeText: string
  visitTypeAndMode: string
  statusText: string
  isVideo: boolean
}

export interface DoctorAppointmentItem {
  id: string
  patientId: number
  patientName: string
  appointmentDate: string
  appointmentTime: string
  timeText: string
  visitTypeAndMode: string
  statusText: string
  isVideo: boolean
  locationNotes?: string | null
}

export interface DoctorScheduleData {
  doctorName: string
  dateText: string
  selectedDate?: string | null
  dateTabs: string[]
  mainAppointment?: DoctorMainAppointment | null
  nextAppointment?: DoctorMainAppointment | null
  otherAppointments: DoctorCompactAppointment[]
  appointments: DoctorAppointmentItem[]
  completedVisitsCount: number
  upcomingVisitsCount: number
  totalVisitsCount: number
  visitsSummaryNote: string
}

export interface DoctorAvailabilitySlot {
  id?: number | null
  doctorId?: number | null
  weekday: string
  startTime: string
  endTime: string
  slotMinutes: number
  isActive: boolean
  createdAt?: string
  updatedAt?: string
}

export interface DoctorAvailabilityResponseData {
  doctorId: number
  doctorName: string
  availability: DoctorAvailabilitySlot[]
  weeklyHours: DoctorAvailabilitySlot[]
  totalSlots: number
}

export interface SaveAvailabilityRequest {
  weeklyHours: DoctorAvailabilitySlot[]
}

export interface DoctorProfileData {
  fullName: string
  email: string
  specialty: string
  licenseId: string
  clinic: string
  gender?: string | null
  phone?: string | null
  address?: string | null
  qualification?: string | null
  experienceYears?: number | null
  photoUrl?: string | null
}
