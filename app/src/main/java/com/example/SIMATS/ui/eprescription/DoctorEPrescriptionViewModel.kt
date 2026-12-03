package com.example.SIMATS.ui.eprescription

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.SIMATS.data.model.AssignedPatientItem
import com.example.SIMATS.data.model.IssuePrescriptionRequest
import com.example.SIMATS.data.model.IssuePrescriptionResponse
import com.example.SIMATS.data.model.PrescriptionMedicineRequest
import com.example.SIMATS.data.repository.EPrescriptionRepository
import com.example.SIMATS.data.repository.EPrescriptionRepositoryImpl
import com.example.SIMATS.data.repository.PatientListRepository
import com.example.SIMATS.data.repository.PatientListRepositoryImpl
import com.example.SIMATS.navigation.SelectedPatientHolder
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

data class MedicineDraftItem(
    val localId: Long,
    val medicineName: String = "",
    val strength: String = "",
    val dosage: String = "",
    val frequency: String = "",
    val duration: String = "",
    val quantity: String = "",
    val instructions: String = ""
)

data class DoctorEPrescriptionUiState(
    val patients: List<AssignedPatientItem> = emptyList(),
    val selectedPatient: AssignedPatientItem? = null,
    val isLoadingPatients: Boolean = false,
    val diagnosisNote: String = "",
    val doctorInstructions: String = "",
    val medicines: List<MedicineDraftItem> = listOf(MedicineDraftItem(localId = 1L)),
    val isSubmitting: Boolean = false,
    val errorMessage: String? = null,
    val issuedResult: IssuePrescriptionResponse? = null
)

class DoctorEPrescriptionViewModel(
    private val ePrescriptionRepository: EPrescriptionRepository = EPrescriptionRepositoryImpl(),
    private val patientListRepository: PatientListRepository = PatientListRepositoryImpl()
) : ViewModel() {

    private var nextLocalId = 2L
    private val _uiState = MutableStateFlow(DoctorEPrescriptionUiState())
    val uiState: StateFlow<DoctorEPrescriptionUiState> = _uiState.asStateFlow()

    init {
        loadAssignedPatients()
    }

    fun loadAssignedPatients() {
        _uiState.value = _uiState.value.copy(isLoadingPatients = true, errorMessage = null)
        viewModelScope.launch {
            patientListRepository.getAssignedPatients(page = 1, limit = 100).collect { result ->
                result.fold(
                    onSuccess = { paginated ->
                        val list = paginated.patients
                        val currentSelectedId = _uiState.value.selectedPatient?.id
                            ?: SelectedPatientHolder.selectedPatientId
                        val matched = if (!currentSelectedId.isNullOrBlank()) {
                            list.firstOrNull { it.id == currentSelectedId }
                        } else {
                            list.firstOrNull()
                        }
                        _uiState.value = _uiState.value.copy(
                            patients = list,
                            selectedPatient = matched ?: list.firstOrNull(),
                            isLoadingPatients = false
                        )
                    },
                    onFailure = { err ->
                        _uiState.value = _uiState.value.copy(
                            isLoadingPatients = false,
                            errorMessage = err.message ?: "Unable to load assigned patients"
                        )
                    }
                )
            }
        }
    }

    fun selectPatient(patient: AssignedPatientItem) {
        _uiState.value = _uiState.value.copy(
            selectedPatient = patient,
            errorMessage = null
        )
    }

    fun updateDiagnosisNote(value: String) {
        _uiState.value = _uiState.value.copy(diagnosisNote = value, errorMessage = null)
    }

    fun updateDoctorInstructions(value: String) {
        _uiState.value = _uiState.value.copy(doctorInstructions = value, errorMessage = null)
    }

    fun addMedicineRow() {
        val updated = _uiState.value.medicines + MedicineDraftItem(localId = nextLocalId++)
        _uiState.value = _uiState.value.copy(medicines = updated, errorMessage = null)
    }

    fun removeMedicineRow(localId: Long) {
        val current = _uiState.value.medicines
        if (current.size <= 1) return
        _uiState.value = _uiState.value.copy(
            medicines = current.filterNot { it.localId == localId },
            errorMessage = null
        )
    }

    fun updateMedicineField(localId: Long, transform: (MedicineDraftItem) -> MedicineDraftItem) {
        val updated = _uiState.value.medicines.map { item ->
            if (item.localId == localId) transform(item) else item
        }
        _uiState.value = _uiState.value.copy(medicines = updated, errorMessage = null)
    }

    fun resetForNewPrescription() {
        _uiState.value = _uiState.value.copy(
            diagnosisNote = "",
            doctorInstructions = "",
            medicines = listOf(MedicineDraftItem(localId = nextLocalId++)),
            errorMessage = null,
            issuedResult = null
        )
    }

    fun submitPrescription() {
        val state = _uiState.value
        val patientIdInt = state.selectedPatient?.id?.toIntOrNull()
        if (patientIdInt == null || patientIdInt <= 0) {
            _uiState.value = state.copy(errorMessage = "Please select an assigned patient.")
            return
        }

        if (state.medicines.isEmpty()) {
            _uiState.value = state.copy(errorMessage = "Please add at least one medicine.")
            return
        }

        state.medicines.forEachIndexed { idx, med ->
            if (med.medicineName.isBlank() ||
                med.dosage.isBlank() ||
                med.frequency.isBlank() ||
                med.duration.isBlank()
            ) {
                _uiState.value = state.copy(
                    errorMessage = "Medicine #${idx + 1}: name, dosage, frequency, and duration are required."
                )
                return
            }
        }

        val request = IssuePrescriptionRequest(
            patient_user_id = patientIdInt,
            diagnosis_note = state.diagnosisNote.trim(),
            doctor_instructions = state.doctorInstructions.trim(),
            medicines = state.medicines.map { med ->
                PrescriptionMedicineRequest(
                    medicine_name = med.medicineName.trim(),
                    strength = med.strength.trim(),
                    dosage = med.dosage.trim(),
                    frequency = med.frequency.trim(),
                    duration = med.duration.trim(),
                    quantity = med.quantity.trim(),
                    instructions = med.instructions.trim()
                )
            }
        )

        _uiState.value = state.copy(isSubmitting = true, errorMessage = null, issuedResult = null)
        viewModelScope.launch {
            ePrescriptionRepository.issuePrescription(request).collect { result ->
                result.fold(
                    onSuccess = { response ->
                        _uiState.value = _uiState.value.copy(
                            isSubmitting = false,
                            issuedResult = response,
                            errorMessage = null
                        )
                    },
                    onFailure = { err ->
                        _uiState.value = _uiState.value.copy(
                            isSubmitting = false,
                            errorMessage = err.message ?: "Unable to issue prescription"
                        )
                    }
                )
            }
        }
    }
}
