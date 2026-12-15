export interface ChartPoint {
  first: number
  second: number
}

export interface PatientProfileData {
  avatarInitials: string
  profilePhoto?: string | null
  photoUrl?: string | null
  patientName?: string | null
  patientId?: string | null
  fullName: string
  email: string
  phone?: string | null
  dateOfBirth: string
  gender?: string | null
  bloodGroup: string
  address?: string | null
  isCareTeamSharingOn: boolean
  careTeamDoctorName?: string | null
  reminderSummary?: string | null
}

export interface ProfilePhotoUploadData {
  user_id?: number
  profile_photo?: string | null
  photo_url?: string | null
  filename?: string | null
}

export interface DailyCareItem {
  id: number
  title: string
  subtitle: string
  isTaken: boolean
  isAppointment: boolean
}

export interface PatientDashboardData {
  patientName: string
  dateText: string
  trimesterText: string
  gestationalAgeText: string
  dueDateText: string
  progressPercent: number
  bloodPressureValue: string
  bloodPressureTime: string
  weightValue: string
  weightTime: string
  dailyCareItems: DailyCareItem[]
}

export interface PregnancyDetailsData {
  trimesterText: string
  gestationalAgeText: string
  countdownText: string
  estimatedDueDate: string
  lastMenstrualPeriod: string
  assignedDoctorName: string
  assignedDoctorSpecialty: string
  nextVisitDate: string
  nextVisitClinic: string
}

export interface HealthMonitoringData {
  lastRecordedText: string
  bloodPressure: string
  bloodPressureUnit: string
  heartRate: string
  heartRateUnit: string
  weight: string
  weightDelta: string
  temperature: string
  temperatureUnit: string
  doctorName: string
}

export interface BloodPressureData {
  currentReadingText?: string | null
  timestampText?: string | null
  yAxisLabels: string[]
  xAxisLabels: string[]
  systolicPointsNormalized: ChartPoint[]
  diastolicPointsNormalized: ChartPoint[]
}

export interface WeightTrackerData {
  currentWeightKg?: string | null
  baselineDeltaText?: string | null
  timeRangeTabs: string[]
  yAxisLabels: string[]
  xAxisLabels: string[]
  chartPointsNormalized: ChartPoint[]
  lastReadingText?: string | null
}

export type SymptomSeverity = 'MILD' | 'MODERATE' | 'SEVERE'

export interface SymptomEntryData {
  symptomName: string
  severity: SymptomSeverity
  startedText: string
  durationText: string
  aiGuidanceText: string
  availableSymptoms: string[]
}

export interface BabyDevelopmentHighlight {
  id: number
  title: string
  subtitle: string
  iconType: 'SOUND' | 'MOVEMENT' | string
  detail?: string
  tip?: string
}

export interface BabyDevelopmentData {
  currentWeek: number
  weekSubtitle: string
  lengthCmText: string
  lengthSubText: string
  weightGramText: string
  weightSubText: string
  highlights: BabyDevelopmentHighlight[]
}

export interface NutritionMealItem {
  type: string
  title: string
  preparationMinutes: number
  tags: string[]
  ingredients: string[]
  steps: string[]
}

export interface NutritionPriority {
  id: number
  title: string
  subtitle: string
  iconType: 'IRON' | 'CALCIUM' | 'HYDRATION' | string
  detail: string
  foods: string[]
  tip: string
}

export interface NutritionPlanData {
  trimester: number
  trimesterTitle: string
  featuredMealCategory: string
  featuredMealTitle: string
  featuredMealDetails: string
  priorities: NutritionPriority[]
  meals: NutritionMealItem[]
}

export interface MedicationItem {
  id: number
  name: string
  dosage?: string | null
  frequency?: string | null
  reminderTime?: string | null
  instructions?: string | null
  startDate?: string | null
  endDate?: string | null
  doctorName?: string | null
  dosageAndTime: string
  doctorPrescriptionNote?: string | null
  isTaken: boolean
  takenTimeNote?: string | null
  dueLaterText?: string | null
  isActive: boolean
}

export interface MedicationHistoryItem {
  id: number
  medicationId: number
  medicationName: string
  dosageAndTime?: string | null
  action: string
  actionTime: string
  formattedDate: string
  formattedTime: string
  notes?: string | null
}

export interface MedicationReminderData {
  dateText: string
  progressStatusText: string
  takenCount: number
  totalCount: number
  medications: MedicationItem[]
  history: MedicationHistoryItem[]
}

export interface CalendarDateItem {
  date?: string
  weekday?: string
  dayOfWeek: string
  dayOfMonth: number
  availableCount?: number
  isSelected: boolean
}

export interface AppointmentSlotItem {
  time: string
  endTime: string
  label: string
  rangeLabel: string
  durationMinutes: number
  isBooked: boolean
  isPast: boolean
  isAvailable: boolean
  status: 'available' | 'booked' | 'past' | string
}

export interface BookingDoctorItem {
  id: number
  name: string
  specialty: string
  clinic?: string
}

export interface UpcomingAppointmentItem {
  id: number
  doctorId?: number | null
  doctorName: string
  appointmentDate: string
  appointmentTime: string
  formattedDate: string
  isInPerson: boolean
  appointmentType: string
  locationNotes: string
  status: string
}

export interface AppointmentBookingData {
  doctorId?: number
  assignedDoctorId?: number
  doctorName: string
  doctorSpecialty: string
  doctors?: BookingDoctorItem[]
  monthTitle: string
  selectedDate?: string
  slotDurationMinutes?: number
  availableDates: CalendarDateItem[]
  availableTimeSlots: string[]
  slots?: AppointmentSlotItem[]
  totalScheduledSlots?: number
  availableCount?: number
  defaultType: string
  defaultLocationNotes: string
  upcomingAppointments: UpcomingAppointmentItem[]
}

export type ReportCategory = 'ALL' | 'ULTRASOUND' | 'LAB_RESULTS'

export interface MedicalReportItem {
  id: string
  report_id?: number
  title: string
  category: ReportCategory | string
  originalFilename?: string | null
  original_filename?: string | null
  uploadDate?: string | null
  upload_date?: string | null
  fileType?: string
  file_type?: string
  fileSize?: number | null
  file_size?: number | null
  file_size_formatted?: string | null
  dateAndSizeText?: string
  date_and_size_text?: string
  mimeType?: string | null
  mime_type?: string | null
  description?: string | null
  notes?: string | null
  hasFile?: boolean
  has_file?: boolean
  downloadUrl?: string | null
  download_url?: string | null
  file_url?: string | null
}

export interface ChatMessage {
  id: string
  user_id?: number
  conversation_id?: string | null
  sender: 'USER' | 'AI'
  text: string
  bulletPoints?: string[]
  footerNote?: string | null
  image_url?: string | null
  audio_url?: string | null
  timestampText: string
  created_at?: string | null
  createdAt?: string | null
  timestampMillis?: number | null
  is_emergency?: boolean
  is_pregnancy_related?: boolean
  provider?: string | null
}

export interface SendChatMessageData {
  question_id?: number | null
  response_id?: number | null
  id?: number | null
  user_id?: number | null
  conversation_id?: string | null
  sender?: string | null
  text?: string | null
  bulletPoints?: string[] | null
  footerNote?: string | null
  image_url?: string | null
  audio_url?: string | null
  created_at?: string | null
  createdAt?: string | null
  timestampMillis?: number | null
  timestampText?: string | null
  is_pregnancy_related?: boolean | null
  is_emergency?: boolean | null
  provider?: string | null
}

export interface TranscribeResponseData {
  text?: string | null
  audio_url?: string | null
  error?: string | null
}

export interface PatientAdviceItem {
  id: number
  doctorId: number
  doctorName: string
  subject: string
  adviceText: string
  createdAt: string
}

export interface MaternalMlPredictionRequest {
  age: number
  systolic_bp: number
  diastolic_bp: number
  blood_sugar: number
  body_temp: number
  heart_rate: number
}

export interface MaternalMlPredictionResponse {
  success: boolean
  model: string
  estimated_category: string
  probabilities: Record<string, number>
  notice?: string
}
