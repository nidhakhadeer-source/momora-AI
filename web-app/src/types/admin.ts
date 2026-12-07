export interface AdminDashboardData {
  lastUpdatedText: string
  totalPatientsCount: number
  activePatientsCount: number
  inactivePatientsCount: number
  totalDoctorsCount: number
  activeDoctorsCount: number
  inactiveDoctorsCount: number
  registrationTrendValues: number[]
  registrationMonths: string[]
}

export interface AddDoctorData {
  defaultName: string
  defaultEmail: string
  defaultSpecialty: string
  defaultLicenseId: string
  defaultClinic: string
  availableClinics: string[]
}

export interface DoctorAccountItem {
  id: string
  name: string
  email?: string | null
  specialty?: string | null
  licenseId?: string | null
  clinic?: string | null
  assignedPatientCount: number
  specialtyAndPatientsText: string
  emailAndLicenseText?: string | null
  isActive: boolean
  isHighlighted?: boolean
}

export interface PatientAccountItem {
  id: string
  name: string
  patientIdText: string
  assignedDoctorText: string
  emailText?: string | null
  isActive: boolean
  isHighlighted?: boolean
}

export interface AdminSettingsData {
  adminName: string
  adminEmailText: string
  passwordLastUpdatedText: string
  isMfaEnabled: boolean
  mfaStatusText: string
  sessionTimeoutText: string
  sessionTimeoutMinutes: number
  session_timeout_minutes?: number
  activeSessionsText: string
  appVersionText: string
}

export interface AdminSessionTimeoutData {
  session_timeout_minutes: number
}

export interface AdminSessionItem {
  id: number
  created_at: string
  expires_at: string
  device_info?: string | null
  is_current: boolean
}

export interface AdminProfileData {
  name: string
  email: string
  role: string
  created_at: string
  is_active: number
  profile_photo?: string | null
  profilePhoto?: string | null
  photo_url?: string | null
  photoUrl?: string | null
}

export interface AdminAuditEvent {
  description: string
  time: string
  type?: string | null
}
