package com.example.SIMATS.data.repository

import com.example.SIMATS.data.local.SessionManager
import com.example.SIMATS.data.model.DoctorAdviceData
import com.example.SIMATS.data.model.DoctorInboxData
import com.example.SIMATS.data.model.DoctorPatientConversationData
import com.example.SIMATS.data.model.DoctorPatientMessageItem
import com.example.SIMATS.data.remote.RetrofitClient
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow
import okhttp3.MediaType
import okhttp3.MultipartBody
import okhttp3.RequestBody
import org.json.JSONObject
import retrofit2.HttpException
import java.io.File
import java.io.FileOutputStream

interface DoctorAdviceRepository {
    fun getAdviceData(patientId: String): Flow<Result<DoctorAdviceData>>
    fun sendAdvice(subject: String, adviceText: String, saveCopy: Boolean, patientId: String): Flow<Result<Boolean>>
    fun getDoctorInbox(): Flow<Result<DoctorInboxData>>
    fun getConversation(patientId: Int): Flow<Result<DoctorPatientConversationData>>
    fun sendDoctorReply(
        patientId: Int,
        messageText: String,
        subject: String? = null,
        replyToId: Int? = null,
        replyToText: String? = null,
        replyToSender: String? = null,
        saveCopy: Boolean = true,
        fileBytes: ByteArray? = null,
        fileName: String? = null,
        mimeType: String? = null
    ): Flow<Result<DoctorPatientMessageItem>>
    fun downloadAttachment(messageId: Int, destinationFile: File): Flow<Result<File>>
}

class DoctorAdviceRepositoryImpl : DoctorAdviceRepository {
    private val apiService = RetrofitClient.apiService

    override fun getAdviceData(patientId: String): Flow<Result<DoctorAdviceData>> = flow {
        try {
            val response = apiService.getDoctorAdviceData(patientId)
            if (response.success && response.data != null) {
                emit(Result.success(response.data))
            } else {
                emit(Result.failure(Exception(response.message ?: "Failed to load doctor advice data")))
            }
        } catch (e: Exception) {
            if (e is HttpException && e.code() == 401) {
                SessionManager.notifySessionExpired()
                emit(Result.failure(Exception("Session expired. Please log in again.")))
            } else {
                emit(Result.failure(Exception(e.localizedMessage ?: "Network connection error")))
            }
        }
    }

    override fun sendAdvice(
        subject: String,
        adviceText: String,
        saveCopy: Boolean,
        patientId: String
    ): Flow<Result<Boolean>> = flow {
        try {
            val fields = mapOf(
                "subject" to subject,
                "adviceText" to adviceText,
                "saveCopy" to if (saveCopy) "1" else "0",
                "patientId" to patientId
            )
            val response = apiService.sendDoctorAdvice(fields)
            if (response.success) {
                emit(Result.success(true))
            } else {
                emit(Result.failure(Exception(response.message ?: "Failed to send advice")))
            }
        } catch (e: Exception) {
            if (e is HttpException && e.code() == 401) {
                SessionManager.notifySessionExpired()
                emit(Result.failure(Exception("Session expired. Please log in again.")))
            } else {
                emit(Result.failure(Exception(e.localizedMessage ?: "Network error while sending advice")))
            }
        }
    }

    override fun getDoctorInbox(): Flow<Result<DoctorInboxData>> = flow {
        try {
            val response = apiService.getDoctorInbox()
            if (response.success && response.data != null) {
                emit(Result.success(response.data))
            } else {
                emit(Result.failure(Exception(response.message ?: "Failed to load messages inbox")))
            }
        } catch (e: Exception) {
            if (e is HttpException && e.code() == 401) {
                SessionManager.notifySessionExpired()
                emit(Result.failure(Exception("Session expired. Please log in again.")))
            } else {
                emit(Result.failure(Exception(e.localizedMessage ?: "Network connection error")))
            }
        }
    }

    override fun getConversation(patientId: Int): Flow<Result<DoctorPatientConversationData>> = flow {
        try {
            val response = apiService.getDoctorPatientConversation(patientId, null)
            if (response.success && response.data != null) {
                emit(Result.success(response.data))
            } else {
                emit(Result.failure(Exception(response.message ?: "Failed to load conversation")))
            }
        } catch (e: Exception) {
            if (e is HttpException && e.code() == 401) {
                SessionManager.notifySessionExpired()
                emit(Result.failure(Exception("Session expired. Please log in again.")))
            } else {
                emit(Result.failure(Exception(e.localizedMessage ?: "Network connection error")))
            }
        }
    }

    override fun sendDoctorReply(
        patientId: Int,
        messageText: String,
        subject: String?,
        replyToId: Int?,
        replyToText: String?,
        replyToSender: String?,
        saveCopy: Boolean,
        fileBytes: ByteArray?,
        fileName: String?,
        mimeType: String?
    ): Flow<Result<DoctorPatientMessageItem>> = flow {
        try {
            val saveCopyInt = if (saveCopy) 1 else 0
            val response = if (fileBytes != null && fileBytes.isNotEmpty()) {
                val mediaType = MediaType.parse(mimeType ?: "application/octet-stream")
                val requestFile = RequestBody.create(mediaType, fileBytes)
                val safeName = fileName ?: "attachment_${System.currentTimeMillis()}"
                val filePart = MultipartBody.Part.createFormData("file", safeName, requestFile)
                val textType = MediaType.parse("text/plain")
                val msgPart = RequestBody.create(textType, messageText)
                val subjPart = subject?.takeIf { it.isNotBlank() }?.let { RequestBody.create(textType, it) }
                val patPart = RequestBody.create(textType, patientId.toString())
                val replyIdPart = replyToId?.let { RequestBody.create(textType, it.toString()) }
                val replyTextPart = replyToText?.takeIf { it.isNotBlank() }?.let { RequestBody.create(textType, it) }
                val replySenderPart = replyToSender?.takeIf { it.isNotBlank() }?.let { RequestBody.create(textType, it) }
                val saveCopyPart = RequestBody.create(textType, saveCopyInt.toString())

                apiService.sendDoctorPatientMessageWithAttachment(
                    messageText = msgPart,
                    subject = subjPart,
                    patientId = patPart,
                    doctorId = null,
                    replyToId = replyIdPart,
                    replyToText = replyTextPart,
                    replyToSender = replySenderPart,
                    saveCopy = saveCopyPart,
                    file = filePart
                )
            } else {
                apiService.sendDoctorPatientMessage(
                    messageText = messageText,
                    subject = subject?.takeIf { it.isNotBlank() },
                    patientId = patientId,
                    doctorId = null,
                    replyToId = replyToId,
                    replyToText = replyToText?.takeIf { it.isNotBlank() },
                    replyToSender = replyToSender?.takeIf { it.isNotBlank() },
                    saveCopy = saveCopyInt
                )
            }

            if (response.success && response.data != null) {
                emit(Result.success(response.data))
            } else {
                emit(Result.failure(Exception(response.message ?: "Failed to send advice reply")))
            }
        } catch (e: Exception) {
            if (e is HttpException && e.code() == 401) {
                SessionManager.notifySessionExpired()
                emit(Result.failure(Exception("Session expired. Please log in again.")))
            } else {
                emit(Result.failure(Exception(e.localizedMessage ?: "Failed to send advice reply")))
            }
        }
    }

    override fun downloadAttachment(messageId: Int, destinationFile: File): Flow<Result<File>> = flow {
        try {
            val response = apiService.downloadMessageAttachment(messageId)
            if (!response.isSuccessful || response.body() == null) {
                val errBody = response.errorBody()?.string() ?: ""
                val msg = try {
                    JSONObject(errBody).optString("message", "Failed to download attachment")
                } catch (_: Exception) {
                    "Failed to download attachment (${response.code()})"
                }
                emit(Result.failure(Exception(msg)))
                return@flow
            }

            val body = response.body()!!
            destinationFile.parentFile?.mkdirs()
            body.byteStream().use { input ->
                FileOutputStream(destinationFile).use { output ->
                    input.copyTo(output)
                }
            }
            emit(Result.success(destinationFile))
        } catch (e: Exception) {
            emit(Result.failure(Exception(e.localizedMessage ?: "Network error downloading attachment")))
        }
    }
}
