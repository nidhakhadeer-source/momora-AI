package com.example.SIMATS.data.repository

import com.example.SIMATS.data.local.SessionManager
import com.example.SIMATS.data.model.AppointmentBookingData
import com.example.SIMATS.data.remote.RetrofitClient
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow
import org.json.JSONObject
import retrofit2.HttpException
import java.util.TimeZone

interface AppointmentRepository {
    fun getBookingData(doctorId: Int? = null, date: String? = null): Flow<Result<AppointmentBookingData>>
    fun confirmAppointment(
        doctorId: Int?,
        doctorName: String,
        dateText: String,
        timeText: String,
        isInPerson: Boolean
    ): Flow<Result<Boolean>>
    fun rescheduleAppointment(appointmentId: Int, newDate: String, newTime: String): Flow<Result<String>>
    fun cancelAppointment(appointmentId: Int): Flow<Result<String>>
}

class AppointmentRepositoryImpl : AppointmentRepository {
    private val apiService = RetrofitClient.apiService

    private fun currentTzOffsetMinutes(): Int {
        return TimeZone.getDefault().getOffset(System.currentTimeMillis()) / 60000
    }

    private fun extractHttpErrorMessage(e: HttpException, fallback: String): String {
        return try {
            val raw = e.response()?.errorBody()?.string()
            if (!raw.isNullOrBlank()) {
                val msg = JSONObject(raw).optString("message")
                if (msg.isNotBlank()) return msg
            }
            fallback
        } catch (_: Exception) {
            fallback
        }
    }

    override fun getBookingData(doctorId: Int?, date: String?): Flow<Result<AppointmentBookingData>> = flow {
        try {
            val response = apiService.getAppointmentBookingData(
                userId = SessionManager.getUserId(),
                doctorId = doctorId,
                date = date,
                tzOffsetMinutes = currentTzOffsetMinutes()
            )
            if (response.success && response.data != null) {
                emit(Result.success(response.data))
            } else {
                emit(Result.failure(Exception(response.message ?: "Failed to load appointments")))
            }
        } catch (e: HttpException) {
            if (e.code() == 401) {
                SessionManager.notifySessionExpired()
                emit(Result.failure(Exception("Session expired. Please log in again.")))
            } else {
                emit(Result.failure(Exception(extractHttpErrorMessage(e, "Failed to load appointments"))))
            }
        } catch (e: Exception) {
            emit(Result.failure(Exception(e.localizedMessage ?: "Network connection error")))
        }
    }

    override fun confirmAppointment(
        doctorId: Int?,
        doctorName: String,
        dateText: String,
        timeText: String,
        isInPerson: Boolean
    ): Flow<Result<Boolean>> = flow {
        try {
            val fields = mutableMapOf(
                "doctorName" to doctorName,
                "dateText" to dateText,
                "timeText" to timeText,
                "isInPerson" to if (isInPerson) "1" else "0",
                "tzOffsetMinutes" to currentTzOffsetMinutes().toString()
            )
            if (doctorId != null && doctorId > 0) {
                fields["doctorId"] = doctorId.toString()
            }
            val response = apiService.confirmAppointment(fields)
            if (response.success) {
                emit(Result.success(true))
            } else {
                emit(Result.failure(Exception(response.message ?: "Failed to confirm appointment")))
            }
        } catch (e: HttpException) {
            if (e.code() == 401) {
                SessionManager.notifySessionExpired()
                emit(Result.failure(Exception("Session expired. Please log in again.")))
            } else {
                emit(Result.failure(Exception(extractHttpErrorMessage(e, "Booking could not be confirmed"))))
            }
        } catch (e: Exception) {
            emit(Result.failure(Exception(e.localizedMessage ?: "Network error while booking appointment")))
        }
    }

    override fun rescheduleAppointment(
        appointmentId: Int,
        newDate: String,
        newTime: String
    ): Flow<Result<String>> = flow {
        try {
            val response = apiService.reschedulePatientAppointment(
                appointmentId = appointmentId,
                newDate = newDate,
                newTime = newTime,
                tzOffsetMinutes = currentTzOffsetMinutes()
            )
            if (response.success) {
                emit(Result.success(response.message ?: "Appointment rescheduled successfully"))
            } else {
                emit(Result.failure(Exception(response.message ?: "Failed to reschedule appointment")))
            }
        } catch (e: HttpException) {
            if (e.code() == 401) {
                SessionManager.notifySessionExpired()
                emit(Result.failure(Exception("Session expired. Please log in again.")))
            } else {
                emit(Result.failure(Exception(extractHttpErrorMessage(e, "Failed to reschedule appointment"))))
            }
        } catch (e: Exception) {
            emit(Result.failure(Exception(e.localizedMessage ?: "Network error while rescheduling appointment")))
        }
    }

    override fun cancelAppointment(appointmentId: Int): Flow<Result<String>> = flow {
        try {
            val response = apiService.cancelPatientAppointment(appointmentId = appointmentId)
            if (response.success) {
                emit(Result.success(response.message ?: "Appointment cancelled successfully"))
            } else {
                emit(Result.failure(Exception(response.message ?: "Failed to cancel appointment")))
            }
        } catch (e: HttpException) {
            if (e.code() == 401) {
                SessionManager.notifySessionExpired()
                emit(Result.failure(Exception("Session expired. Please log in again.")))
            } else {
                emit(Result.failure(Exception(extractHttpErrorMessage(e, "Failed to cancel appointment"))))
            }
        } catch (e: Exception) {
            emit(Result.failure(Exception(e.localizedMessage ?: "Network error while cancelling appointment")))
        }
    }
}
