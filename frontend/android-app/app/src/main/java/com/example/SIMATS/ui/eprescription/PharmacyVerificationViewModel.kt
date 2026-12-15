package com.example.SIMATS.ui.eprescription

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.SIMATS.data.model.VerifyPrescriptionResponse
import com.example.SIMATS.data.repository.EPrescriptionRepository
import com.example.SIMATS.data.repository.EPrescriptionRepositoryImpl
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

data class PharmacyVerificationUiState(
    val verificationCode: String = "",
    val pharmacyName: String = "",
    val pharmacistName: String = "",
    val isVerifying: Boolean = false,
    val isDispensing: Boolean = false,
    val verifiedPrescription: VerifyPrescriptionResponse? = null,
    val dispensedSuccessMessage: String? = null,
    val errorMessage: String? = null,
    val showDispenseConfirmDialog: Boolean = false
)

class PharmacyVerificationViewModel(
    private val repository: EPrescriptionRepository = EPrescriptionRepositoryImpl()
) : ViewModel() {

    private val _uiState = MutableStateFlow(PharmacyVerificationUiState())
    val uiState: StateFlow<PharmacyVerificationUiState> = _uiState.asStateFlow()

    fun updateVerificationCode(code: String) {
        _uiState.value = _uiState.value.copy(
            verificationCode = code.uppercase(),
            verifiedPrescription = null,
            dispensedSuccessMessage = null,
            errorMessage = null
        )
    }

    fun updatePharmacyName(name: String) {
        _uiState.value = _uiState.value.copy(pharmacyName = name, errorMessage = null)
    }

    fun updatePharmacistName(name: String) {
        _uiState.value = _uiState.value.copy(pharmacistName = name, errorMessage = null)
    }

    fun verifyCode() {
        val code = _uiState.value.verificationCode.trim().uppercase()
        if (code.isEmpty()) {
            _uiState.value = _uiState.value.copy(errorMessage = "Please enter a verification code.")
            return
        }

        _uiState.value = _uiState.value.copy(
            isVerifying = true,
            verifiedPrescription = null,
            dispensedSuccessMessage = null,
            errorMessage = null
        )

        viewModelScope.launch {
            repository.verifyPrescription(code).collect { result ->
                result.fold(
                    onSuccess = { response ->
                        _uiState.value = _uiState.value.copy(
                            isVerifying = false,
                            verifiedPrescription = response,
                            errorMessage = null
                        )
                    },
                    onFailure = { err ->
                        _uiState.value = _uiState.value.copy(
                            isVerifying = false,
                            verifiedPrescription = null,
                            errorMessage = err.message ?: "Invalid, expired, cancelled, or already dispensed code"
                        )
                    }
                )
            }
        }
    }

    fun requestDispenseConfirmation() {
        val state = _uiState.value
        if (state.verifiedPrescription == null || !state.dispensedSuccessMessage.isNullOrBlank()) {
            _uiState.value = state.copy(errorMessage = "Please verify an active prescription before dispensing.")
            return
        }
        if (state.pharmacyName.trim().isEmpty() || state.pharmacistName.trim().isEmpty()) {
            _uiState.value = state.copy(errorMessage = "Pharmacy name and pharmacist name are required.")
            return
        }
        _uiState.value = state.copy(showDispenseConfirmDialog = true, errorMessage = null)
    }

    fun dismissDispenseDialog() {
        _uiState.value = _uiState.value.copy(showDispenseConfirmDialog = false)
    }

    fun confirmDispense() {
        val state = _uiState.value
        val code = state.verificationCode.trim().uppercase()
        val pharmacy = state.pharmacyName.trim()
        val pharmacist = state.pharmacistName.trim()

        if (state.verifiedPrescription == null || !state.dispensedSuccessMessage.isNullOrBlank()) {
            _uiState.value = state.copy(showDispenseConfirmDialog = false)
            return
        }

        _uiState.value = state.copy(
            showDispenseConfirmDialog = false,
            isDispensing = true,
            errorMessage = null
        )

        viewModelScope.launch {
            repository.dispensePrescription(code, pharmacy, pharmacist).collect { result ->
                result.fold(
                    onSuccess = { response ->
                        _uiState.value = _uiState.value.copy(
                            isDispensing = false,
                            dispensedSuccessMessage = response.message ?: "Prescription marked as dispensed",
                            errorMessage = null
                        )
                    },
                    onFailure = { err ->
                        _uiState.value = _uiState.value.copy(
                            isDispensing = false,
                            errorMessage = err.message ?: "Unable to dispense prescription"
                        )
                    }
                )
            }
        }
    }

    fun resetVerification() {
        _uiState.value = PharmacyVerificationUiState()
    }
}
