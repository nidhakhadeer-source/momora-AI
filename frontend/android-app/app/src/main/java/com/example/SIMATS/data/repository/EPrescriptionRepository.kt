package com.example.SIMATS.data.repository

import com.example.SIMATS.data.local.SessionManager
import com.example.SIMATS.data.model.DispensePrescriptionResponse
import com.example.SIMATS.data.model.IssuePrescriptionRequest
import com.example.SIMATS.data.model.IssuePrescriptionResponse
import com.example.SIMATS.data.model.PatientPrescriptionItem
import com.example.SIMATS.data.model.VerifyPrescriptionResponse
import com.example.SIMATS.data.remote.RetrofitClient
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow
import org.json.JSONObject
import retrofit2.HttpException

interface EPrescriptionRepository {
    fun issuePrescription(request: IssuePrescriptionRequest): Flow<Result<IssuePrescriptionResponse>>
    fun getPatientPrescriptions(): Flow<Result<List<PatientPrescriptionItem>>>
    fun verifyPrescription(verificationCode: String): Flow<Result<VerifyPrescriptionResponse>>
    fun dispensePrescription(
        verificationCode: String,
        pharmacyName: String,
        pharmacistName: String
    ): Flow<Result<DispensePrescriptionResponse>>
}

class EPrescriptionRepositoryImpl : EPrescriptionRepository {
    private val apiService = RetrofitClient.apiService

    private fun extractHttpErrorMessage(e: HttpException, fallback: String): String {
        return try {
            val raw = e.response()?.errorBody()?.string()
            if (!raw.isNullOrBlank()) {
                val msg = JSONObject(raw).optString("message", "").trim()
                if (msg.isNotEmpty()) msg else fallback
            } else {
                fallback
            }
        } catch (_: Exception) {
            fallback
        }
    }

    override fun issuePrescription(request: IssuePrescriptionRequest): Flow<Result<IssuePrescriptionResponse>> = flow {
        try {
            val response = apiService.issuePrescription(request)
            if (response.success) {
                emit(Result.success(response))
            } else {
                emit(Result.failure(Exception(response.message ?: "Unable to issue prescription")))
            }
        } catch (e: HttpException) {
            if (e.code() == 401) {
                SessionManager.notifySessionExpired()
                emit(Result.failure(Exception("Session expired. Please log in again.")))
            } else {
                emit(Result.failure(Exception(extractHttpErrorMessage(e, "Unable to issue prescription"))))
            }
        } catch (e: Exception) {
            emit(Result.failure(Exception(e.localizedMessage ?: "Network error issuing prescription")))
        }
    }

    override fun getPatientPrescriptions(): Flow<Result<List<PatientPrescriptionItem>>> = flow {
        try {
            val response = apiService.getPatientPrescriptions()
            if (response.success && response.data != null) {
                emit(Result.success(response.data))
            } else {
                emit(Result.failure(Exception(response.message ?: "Unable to load prescriptions")))
            }
        } catch (e: HttpException) {
            if (e.code() == 401) {
                SessionManager.notifySessionExpired()
                emit(Result.failure(Exception("Session expired. Please log in again.")))
            } else {
                emit(Result.failure(Exception(extractHttpErrorMessage(e, "Unable to load prescriptions"))))
            }
        } catch (e: Exception) {
            emit(Result.failure(Exception(e.localizedMessage ?: "Network error loading prescriptions")))
        }
    }

    override fun verifyPrescription(verificationCode: String): Flow<Result<VerifyPrescriptionResponse>> = flow {
        try {
            val response = apiService.verifyPrescription(verificationCode.trim().uppercase())
            if (response.success) {
                emit(Result.success(response))
            } else {
                emit(Result.failure(Exception(response.message ?: "Verification failed")))
            }
        } catch (e: HttpException) {
            emit(Result.failure(Exception(extractHttpErrorMessage(e, "Invalid, expired, cancelled, or already dispensed code"))))
        } catch (e: Exception) {
            emit(Result.failure(Exception(e.localizedMessage ?: "Network error verifying prescription")))
        }
    }

    override fun dispensePrescription(
        verificationCode: String,
        pharmacyName: String,
        pharmacistName: String
    ): Flow<Result<DispensePrescriptionResponse>> = flow {
        try {
            val response = apiService.dispensePrescription(
                verificationCode = verificationCode.trim().uppercase(),
                pharmacyName = pharmacyName.trim(),
                pharmacistName = pharmacistName.trim()
            )
            if (response.success) {
                emit(Result.success(response))
            } else {
                emit(Result.failure(Exception(response.message ?: "Unable to dispense prescription")))
            }
        } catch (e: HttpException) {
            emit(Result.failure(Exception(extractHttpErrorMessage(e, "Unable to dispense prescription"))))
        } catch (e: Exception) {
            emit(Result.failure(Exception(e.localizedMessage ?: "Network error dispensing prescription")))
        }
    }
}
