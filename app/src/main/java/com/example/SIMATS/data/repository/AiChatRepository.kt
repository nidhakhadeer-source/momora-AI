package com.example.SIMATS.data.repository

import com.example.SIMATS.data.local.SessionManager
import com.example.SIMATS.data.model.ChatMessage
import com.example.SIMATS.data.model.SendChatMessageData
import com.example.SIMATS.data.model.TranscribeResponseData
import com.example.SIMATS.data.remote.RetrofitClient
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow
import okhttp3.MediaType
import okhttp3.MultipartBody
import okhttp3.RequestBody
import retrofit2.HttpException
import java.io.File

interface AiChatRepository {
    fun getInitialChatMessages(conversationId: String? = null): Flow<Result<List<ChatMessage>>>
    fun sendMessage(
        userText: String,
        conversationId: String? = null,
        imageBytes: ByteArray? = null,
        imageMimeType: String? = null,
        fileName: String? = null,
        audioFile: File? = null
    ): Flow<Result<SendChatMessageData>>
    fun transcribeAudio(audioFile: File): Flow<Result<TranscribeResponseData>>
}

class AiChatRepositoryImpl : AiChatRepository {
    private val apiService = RetrofitClient.apiService

    override fun getInitialChatMessages(conversationId: String?): Flow<Result<List<ChatMessage>>> = flow {
        try {
            val response = apiService.getChatMessages(SessionManager.getUserId(), conversationId)
            if (response.success) {
                emit(Result.success(response.data))
            } else {
                emit(Result.failure(Exception(response.message ?: "Failed to load chat history")))
            }
        } catch (e: Exception) {
            if (e is HttpException && e.code() == 401) {
                SessionManager.notifySessionExpired()
                emit(Result.failure(Exception("Session expired. Please log in again.")))
            } else {
                emit(Result.failure(Exception(e.localizedMessage ?: "Check your connection")))
            }
        }
    }

    override fun transcribeAudio(audioFile: File): Flow<Result<TranscribeResponseData>> = flow {
        try {
            val mediaType = MediaType.parse("audio/wav")
            val reqFile = RequestBody.create(mediaType, audioFile)
            val audioPart = MultipartBody.Part.createFormData("audio", audioFile.name, reqFile)
            val response = apiService.transcribeAudio(audioPart)
            if (response.success && response.data != null) {
                emit(Result.success(response.data))
            } else {
                emit(Result.failure(Exception(response.message ?: "Transcription failed")))
            }
        } catch (e: Exception) {
            if (e is HttpException && e.code() == 401) {
                SessionManager.notifySessionExpired()
                emit(Result.failure(Exception("Session expired. Please log in again.")))
            } else {
                emit(Result.failure(Exception(e.localizedMessage ?: "Speech transcription failed")))
            }
        }
    }

    override fun sendMessage(
        userText: String,
        conversationId: String?,
        imageBytes: ByteArray?,
        imageMimeType: String?,
        fileName: String?,
        audioFile: File?
    ): Flow<Result<SendChatMessageData>> = flow {
        try {
            val textType = MediaType.parse("text/plain")
            val messagePart = RequestBody.create(textType, userText)
            val convPart = conversationId?.let { RequestBody.create(textType, it) }

            val imagePart = if (imageBytes != null && imageBytes.isNotEmpty()) {
                val mediaType = MediaType.parse(imageMimeType ?: "image/jpeg")
                val requestFile = RequestBody.create(mediaType, imageBytes)
                val safeFileName = fileName ?: "chat_image.jpg"
                MultipartBody.Part.createFormData("image", safeFileName, requestFile)
            } else null

            val audioPart = if (audioFile != null && audioFile.exists()) {
                val audioMediaType = MediaType.parse("audio/wav")
                val requestFile = RequestBody.create(audioMediaType, audioFile)
                MultipartBody.Part.createFormData("audio", audioFile.name, requestFile)
            } else null

            val response = when {
                imagePart != null && audioPart != null -> {
                    apiService.sendChatMessageWithMedia(messagePart, convPart, imagePart, audioPart)
                }
                imagePart != null -> {
                    apiService.sendChatMessageWithImage(messagePart, convPart, imagePart)
                }
                audioPart != null -> {
                    apiService.sendChatMessageWithAudio(messagePart, convPart, audioPart)
                }
                else -> {
                    apiService.sendChatMessage(userText, conversationId)
                }
            }

            if (response.success) {
                emit(Result.success(response.data))
            } else {
                emit(Result.failure(Exception(response.message ?: "Failed to send message")))
            }
        } catch (e: Exception) {
            if (e is HttpException && e.code() == 401) {
                SessionManager.notifySessionExpired()
                emit(Result.failure(Exception("Session expired. Please log in again.")))
            } else {
                emit(Result.failure(Exception(e.localizedMessage ?: "Check your connection")))
            }
        }
    }
}
