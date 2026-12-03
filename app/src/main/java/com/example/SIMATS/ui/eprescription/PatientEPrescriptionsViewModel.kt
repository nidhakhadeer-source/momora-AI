package com.example.SIMATS.ui.eprescription

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.SIMATS.data.model.PatientPrescriptionItem
import com.example.SIMATS.data.repository.EPrescriptionRepository
import com.example.SIMATS.data.repository.EPrescriptionRepositoryImpl
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

data class PatientEPrescriptionsUiState(
    val prescriptions: List<PatientPrescriptionItem> = emptyList(),
    val isLoading: Boolean = false,
    val errorMessage: String? = null
)

class PatientEPrescriptionsViewModel(
    private val repository: EPrescriptionRepository = EPrescriptionRepositoryImpl()
) : ViewModel() {

    private val _uiState = MutableStateFlow(PatientEPrescriptionsUiState())
    val uiState: StateFlow<PatientEPrescriptionsUiState> = _uiState.asStateFlow()

    init {
        loadPrescriptions()
    }

    fun loadPrescriptions() {
        _uiState.value = _uiState.value.copy(isLoading = true, errorMessage = null)
        viewModelScope.launch {
            repository.getPatientPrescriptions().collect { result ->
                result.fold(
                    onSuccess = { items ->
                        _uiState.value = _uiState.value.copy(
                            prescriptions = items,
                            isLoading = false,
                            errorMessage = null
                        )
                    },
                    onFailure = { err ->
                        _uiState.value = _uiState.value.copy(
                            isLoading = false,
                            errorMessage = err.message ?: "Unable to load e-prescriptions"
                        )
                    }
                )
            }
        }
    }
}
