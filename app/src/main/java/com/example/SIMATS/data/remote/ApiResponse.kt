package com.example.SIMATS.data.remote

data class BaseResponse(
    val success: Boolean,
    val message: String? = null
)

data class DataResponse<T>(
    val success: Boolean,
    val message: String? = null,
    val page: Int? = null,
    val limit: Int? = null,
    val total: Int? = null,
    val totalPages: Int? = null,
    val data: T
)

data class LoginResponse(
    val success: Boolean,
    val message: String? = null,
    val token: String? = null,
    val expires_at: String? = null,
    val user: LoginUserData? = null
)

data class LoginUserData(
    val id: Int,
    val name: String,
    val email: String,
    val role: String,
    val patient_code: String? = null,
    val doctor_name: String? = null,
    val specialty: String? = null,
    val clinic: String? = null,
    val phone: String? = null,
    val address: String? = null,
    val gender: String? = null,
    val date_of_birth: String? = null,
    val blood_group: String? = null,
    val profile_photo: String? = null
)

data class SignUpResponse(
    val success: Boolean,
    val message: String? = null,
    val token: String? = null,
    val expires_at: String? = null,
    val user: SignUpUserData? = null
)

data class SignUpUserData(
    val id: Int,
    val name: String,
    val email: String,
    val role: String,
    val patient_code: String? = null
)

