package com.example.SIMATS.data.repository

import com.example.SIMATS.data.local.SessionManager
import com.example.SIMATS.data.model.DoctorPatientConversationData
import com.example.SIMATS.data.model.DoctorPatientMessageItem
import com.example.SIMATS.data.model.PatientAdviceItem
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

interface PatientAdviceRepository {
    fun getPatientAdvice(): Flow<Result<List<PatientAdviceItem>>>
    fun getConversation(doctorId: Int? = null): Flow<Result<DoctorPatientConversationData>>
    fun sendMessage(
        messageText: String,
        subject: String? = null,
        doctorId: Int? = null,
        fileBytes: ByteArray? = null,
        fileName: String? = null,
        mimeType: String? = null
    ): Flow<Result<DoctorPatientMessageItem>>
    fun downloadAttachment(messageId: Int, destinationFile: File): Flow<Result<File>>
}

class PatientAdviceRepositoryImpl : PatientAdviceRepository {
    private val apiService = RetrofitClient.apiService

    override fun getPatientAdvice(): Flow<Result<List<PatientAdviceItem>>> = flow {
        try {
            val response = apiService.getPatientAdvice()
            if (response.success) {
                emit(Result.success(response.data ?: emptyList()))
            } else {
                emit(Result.failure(Exception(response.message ?: "Failed to load doctor advice")))
            }
        } catch (e: Exception) {
            if (e is HttpException && e.code() == 401) {
                SessionManager.notifySessionExpired()
                emit(Result.failure(Exception("Session expired. Please log in again.")))
            } else if (e is HttpException && e.code() == 403) {
                emit(Result.failure(Exception("Access denied: Patient account required.")))
            } else {
                emit(Result.failure(Exception(e.localizedMessage ?: "Network connection error")))
            }
        }
    }

    override fun getConversation(doctorId: Int?): Flow<Result<DoctorPatientConversationData>> = flow {
        try {
            val response = apiService.getDoctorPatientConversation(null, doctorId)
            if (response.success && response.data != null) {
                emit(Result.success(response.data))
            } else {
                emit(Result.failure(Exception(response.message ?: "Failed to load conversation")))
            }
        } catch (e: Exception) {
            if (e is HttpException && e.code() == 401) {
                SessionManager.notifySessionExpired()
                emit(Result.failure(Exception("Session expired. Please log in again.")))
            } else if (e is HttpException && e.code() == 403) {
                emit(Result.failure(Exception("Access denied: You can only communicate with your assigned doctor.")))
            } else {
                emit(Result.failure(Exception(e.localizedMessage ?: "Network connection error")))
            }
        }
    }

    override fun sendMessage(
        messageText: String,
        subject: String?,
        doctorId: Int?,
        fileBytes: ByteArray?,
        fileName: String?,
        mimeType: String?
    ): Flow<Result<DoctorPatientMessageItem>> = flow {
        try {
            val response = if (fileBytes != null && fileBytes.isNotEmpty()) {
                val mediaType = MediaType.parse(mimeType ?: "application/octet-stream")
                val requestFile = RequestBody.create(mediaType, fileBytes)
                val safeName = fileName ?: "attachment_${System.currentTimeMillis()}"
                val filePart = MultipartBody.Part.createFormData("file", safeName, requestFile)
                val textType = MediaType.parse("text/plain")
                val msgPart = RequestBody.create(textType, messageText)
                val subjPart = subject?.takeIf { it.isNotBlank() }?.let { RequestBody.create(textType, it) }
                val docPart = doctorId?.let { RequestBody.create(textType, it.toString()) }

                apiService.sendDoctorPatientMessageWithAttachment(
                    messageText = msgPart,
                    subject = subjPart,
                    patientId = null,
                    doctorId = docPart,
                    file = filePart
                )
            } else {
                apiService.sendDoctorPatientMessage(
                    messageText = messageText,
                    subject = subject,
                    patientId = null,
                    doctorId = doctorId
                )
            }

            if (response.success && response.data != null) {
                emit(Result.success(response.data))
            } else {
                emit(Result.failure(Exception(response.message ?: "Failed to send message")))
            }
        } catch (e: Exception) {
            if (e is HttpException && e.code() == 401) {
                SessionManager.notifySessionExpired()
                emit(Result.failure(Exception("Session expired. Please log in again.")))
            } else {
                emit(Result.failure(Exception(e.localizedMessage ?: "Failed to send message")))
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
