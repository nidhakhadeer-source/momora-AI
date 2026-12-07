export interface DoctorPatientMessageItem {
  id: number
  conversationId: string
  senderId: number
  senderRole: 'patient' | 'doctor' | string
  isFromMe: boolean
  senderName: string
  subject?: string | null
  messageText: string
  attachmentPath?: string | null
  attachmentName?: string | null
  attachmentType?: 'pdf' | 'image' | 'audio' | string | null
  attachmentSize?: number | null
  attachmentUrl?: string | null
  isRead: boolean
  readAt?: string | null
  createdAt: string
  timestampMillis?: number
  timeFormatted: string
  dateFormatted: string
  replyToId?: number | null
  replyToText?: string | null
  replyToSender?: string | null
}

export interface DoctorPatientConversationData {
  hasAssignedDoctor: boolean
  conversationId?: string | null
  doctorId?: number | null
  doctorName: string
  doctorSpecialty: string
  doctorClinic: string
  patientId: number
  patientName: string
  patientInitials: string
  patientCode: string
  gestationalAge: string
  dueDateText: string
  messages: DoctorPatientMessageItem[]
  totalMessages: number
}

export interface DoctorInboxConversationItem {
  conversationId: string
  patientId: number
  patientName: string
  patientInitials: string
  patientCode: string
  gestationalAge: string
  dueDateText: string
  lastMessage: string
  lastMessageAt?: string | null
  lastMessageTimeFormatted: string
  unreadCount: number
}

export interface DoctorInboxData {
  conversations: DoctorInboxConversationItem[]
  totalUnread: number
}

export type NotificationType = 'APPOINTMENT' | 'REMINDER' | 'REPORT_REVIEW' | 'WEEKLY_DISCOVERY'

export interface NotificationItem {
  id: string
  user_id?: number
  title: string
  subtitle: string
  detailText: string
  detail_text?: string
  type: NotificationType
  isNew: boolean
  is_new?: boolean
  isRead: boolean
  is_read?: boolean
  created_at?: string | null
  targetScreen?: string | null
  target_screen?: string | null
  patientId?: string | null
  patient_id?: string | null
  patientName?: string | null
  patient_name?: string | null
  doctorId?: string | null
  doctor_id?: string | null
  doctorName?: string | null
  doctor_name?: string | null
  messageId?: string | null
  message_id?: string | null
}
