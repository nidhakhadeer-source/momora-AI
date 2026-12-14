package com.example.SIMATS.data.repository

import com.example.SIMATS.data.local.SessionManager
import com.example.SIMATS.data.model.MaternalMlPredictionRequest
import com.example.SIMATS.data.model.MaternalMlPredictionResponse
import com.example.SIMATS.data.remote.RetrofitClient
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow
import org.json.JSONObject
import retrofit2.HttpException

interface MaternalMlRepository {
    fun predictMaternalRisk(
        request: MaternalMlPredictionRequest
    ): Flow<Result<MaternalMlPredictionResponse>>
}

class MaternalMlRepositoryImpl : MaternalMlRepository {
    private val apiService = RetrofitClient.apiService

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

    override fun predictMaternalRisk(
        request: MaternalMlPredictionRequest
    ): Flow<Result<MaternalMlPredictionResponse>> = flow {
        try {
            val response = apiService.predictMaternalRisk(request)
            if (response.success) {
                emit(Result.success(response))
            } else {
                emit(
                    Result.failure(
                        Exception(
                            response.message
                                ?: "Unable to run Maternal Health ML Assessment right now."
                        )
                    )
                )
            }
        } catch (e: HttpException) {
            if (e.code() == 401) {
                SessionManager.notifySessionExpired()
                emit(Result.failure(Exception("Session expired. Please log in again.")))
            } else {
                emit(
                    Result.failure(
                        Exception(
                            extractHttpErrorMessage(
                                e,
                                "Unable to run Maternal Health ML Assessment right now."
                            )
                        )
                    )
                )
            }
        } catch (e: Exception) {
            emit(
                Result.failure(
                    Exception(
                        e.localizedMessage
                            ?: "Network error while contacting Maternal Health ML Assessment service."
                    )
                )
            )
        }
    }
}
