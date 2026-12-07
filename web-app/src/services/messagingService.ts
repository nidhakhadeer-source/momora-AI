import type {
  ApiBaseResponse,
  ApiDataResponse,
  DoctorInboxData,
  DoctorPatientConversationData,
  DoctorPatientMessageItem,
  NotificationItem,
} from '@/types'
import { apiFetchBlob, apiGet, apiPostForm, apiPostMultipart } from './apiClient'

export const messagingService = {
  getDoctorInbox(): Promise<ApiDataResponse<DoctorInboxData>> {
    return apiGet<ApiDataResponse<DoctorInboxData>>('messages/doctor_inbox.php')
  },

  getConversation(params: {
    patientId?: number
    doctorId?: number
  }): Promise<ApiDataResponse<DoctorPatientConversationData>> {
    return apiGet<ApiDataResponse<DoctorPatientConversationData>>('messages/conversation.php', {
      params: {
        ...(params.patientId ? { patient_id: params.patientId } : {}),
        ...(params.doctorId ? { doctor_id: params.doctorId } : {}),
      },
    })
  },

  sendMessage(payload: {
    messageText: string
    subject?: string
    patientId?: number
    doctorId?: number
    replyToId?: number
    replyToText?: string
    replyToSender?: string
    saveCopy?: boolean
    file?: File | Blob | null
  }): Promise<ApiDataResponse<DoctorPatientMessageItem>> {
    const baseFields = {
      message_text: payload.messageText,
      subject: payload.subject,
      patient_id: payload.patientId,
      doctor_id: payload.doctorId,
      reply_to_id: payload.replyToId,
      reply_to_text: payload.replyToText,
      reply_to_sender: payload.replyToSender,
      save_copy: payload.saveCopy === undefined ? undefined : payload.saveCopy ? 1 : 0,
    }

    if (payload.file) {
      return apiPostMultipart<ApiDataResponse<DoctorPatientMessageItem>>('messages/send.php', {
        ...baseFields,
        file: payload.file,
      })
    }

    return apiPostForm<ApiDataResponse<DoctorPatientMessageItem>>('messages/send.php', baseFields)
  },

  downloadAttachmentBlob(messageId: number): Promise<{ blob: Blob; contentType: string }> {
    return apiFetchBlob('messages/download_attachment.php', {
      params: { id: messageId, download: 1 },
    })
  },

  getNotifications(unreadOnly = false): Promise<ApiDataResponse<NotificationItem[]>> {
    return apiGet<ApiDataResponse<NotificationItem[]>>('notifications/notifications.php', {
      params: unreadOnly ? { unread_only: 1 } : undefined,
    })
  },

  markAllNotificationsRead(userId?: number): Promise<ApiBaseResponse> {
    return apiPostForm<ApiBaseResponse>('notifications/notifications.php', {
      user_id: userId,
    })
  },

  markNotificationRead(userId: number, notificationId: number): Promise<ApiBaseResponse> {
    return apiPostForm<ApiBaseResponse>('notifications/notification_mark_read.php', {
      user_id: userId,
      notification_id: notificationId,
    })
  },
}
