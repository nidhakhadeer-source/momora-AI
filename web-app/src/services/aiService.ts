import type {
  ApiDataResponse,
  ChatMessage,
  SendChatMessageData,
  TranscribeResponseData,
} from '@/types'
import { apiGet, apiPostForm, apiPostMultipart } from './apiClient'

export const aiService = {
  getChatMessages(
    conversationId?: string,
    limit = 100,
  ): Promise<ApiDataResponse<ChatMessage[]>> {
    return apiGet<ApiDataResponse<ChatMessage[]>>('ai/chat.php', {
      params: {
        ...(conversationId ? { conversation_id: conversationId } : {}),
        limit,
      },
    })
  },

  sendMessage(payload: {
    message: string
    conversationId?: string
    image?: File | null
    audio?: File | Blob | null
  }): Promise<ApiDataResponse<SendChatMessageData>> {
    if (payload.image || payload.audio) {
      return apiPostMultipart<ApiDataResponse<SendChatMessageData>>(
        'ai/chat.php',
        {
          message: payload.message,
          conversation_id: payload.conversationId,
          image: payload.image ?? undefined,
          audio: payload.audio ?? undefined,
        },
        { timeout: 120000 },
      )
    }

    return apiPostForm<ApiDataResponse<SendChatMessageData>>(
      'ai/chat.php',
      {
        message: payload.message,
        conversation_id: payload.conversationId,
      },
      { timeout: 120000 },
    )
  },

  transcribeAudio(audio: File | Blob): Promise<ApiDataResponse<TranscribeResponseData>> {
    return apiPostMultipart<ApiDataResponse<TranscribeResponseData>>(
      'ai/transcribe.php',
      { audio },
      { timeout: 60000 },
    )
  },
}
