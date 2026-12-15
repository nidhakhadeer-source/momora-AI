package com.example.SIMATS.ui.maternalml

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.example.SIMATS.data.model.MaternalMlPredictionRequest
import com.example.SIMATS.data.repository.MaternalMlRepository
import com.example.SIMATS.data.repository.MaternalMlRepositoryImpl
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

class MaternalMlAssessmentViewModel(
    private val repository: MaternalMlRepository = MaternalMlRepositoryImpl()
) : ViewModel() {

    private val _uiState = MutableStateFlow(MaternalMlAssessmentUiState())
    val uiState: StateFlow<MaternalMlAssessmentUiState> = _uiState.asStateFlow()

    fun onEvent(event: MaternalMlAssessmentUiEvent) {
        when (event) {
            is MaternalMlAssessmentUiEvent.OnFieldChanged -> {
                val nextValues = _uiState.value.values.toMutableMap().apply {
                    this[event.key] = event.value
                }
                val nextErrors = _uiState.value.fieldErrors.toMutableMap().apply {
                    remove(event.key)
                }
                _uiState.value = _uiState.value.copy(
                    values = nextValues,
                    fieldErrors = nextErrors,
                    apiError = null
                )
            }
            MaternalMlAssessmentUiEvent.OnSubmitClicked -> submitAssessment()
            MaternalMlAssessmentUiEvent.OnResetClicked -> {
                _uiState.value = MaternalMlAssessmentUiState()
            }
            MaternalMlAssessmentUiEvent.OnClearStatusMessage -> {
                _uiState.value = _uiState.value.copy(statusMessage = null)
            }
            MaternalMlAssessmentUiEvent.OnBackClicked -> {}
            MaternalMlAssessmentUiEvent.OnNotificationClicked -> {}
            is MaternalMlAssessmentUiEvent.OnNavTabSelected -> {}
        }
    }

    private fun validateInputs(
        values: Map<MaternalMlFieldKey, String>
    ): Pair<MaternalMlPredictionRequest?, Map<MaternalMlFieldKey, String>> {
        val errors = mutableMapOf<MaternalMlFieldKey, String>()
        val parsed = mutableMapOf<MaternalMlFieldKey, Double>()

        for (spec in MATERNAL_ML_FIELD_SPECS) {
            val raw = values[spec.key].orEmpty().trim()
            if (raw.isEmpty()) {
                errors[spec.key] = "${spec.shortName} is required."
                continue
            }
            val num = raw.toDoubleOrNull()
            if (num == null || !num.isFinite() || num <= spec.minExclusive || num > spec.maxInclusive) {
                val minText = if (spec.minExclusive == 0.0) "0" else spec.minExclusive.toString()
                val maxText = if (spec.maxInclusive % 1.0 == 0.0) {
                    spec.maxInclusive.toInt().toString()
                } else {
                    spec.maxInclusive.toString()
                }
                errors[spec.key] = "Enter a value greater than $minText and at most $maxText."
                continue
            }
            parsed[spec.key] = num
        }

        val systolic = parsed[MaternalMlFieldKey.SYSTOLIC_BP]
        val diastolic = parsed[MaternalMlFieldKey.DIASTOLIC_BP]
        if (systolic != null && diastolic != null && diastolic >= systolic) {
            errors[MaternalMlFieldKey.DIASTOLIC_BP] =
                "Diastolic BP must be lower than Systolic BP."
        }

        if (errors.isNotEmpty()) {
            return null to errors
        }

        val request = MaternalMlPredictionRequest(
            age = parsed.getValue(MaternalMlFieldKey.AGE),
            systolic_bp = parsed.getValue(MaternalMlFieldKey.SYSTOLIC_BP),
            diastolic_bp = parsed.getValue(MaternalMlFieldKey.DIASTOLIC_BP),
            blood_sugar = parsed.getValue(MaternalMlFieldKey.BLOOD_SUGAR),
            body_temp = parsed.getValue(MaternalMlFieldKey.BODY_TEMP),
            heart_rate = parsed.getValue(MaternalMlFieldKey.HEART_RATE)
        )
        return request to emptyMap()
    }

    private fun submitAssessment() {
        val currentState = _uiState.value
        if (currentState.isSubmitting) return

        val (request, errors) = validateInputs(currentState.values)
        if (request == null) {
            _uiState.value = currentState.copy(
                fieldErrors = errors,
                apiError = null
            )
            return
        }

        _uiState.value = currentState.copy(
            fieldErrors = emptyMap(),
            apiError = null,
            isSubmitting = true
        )

        viewModelScope.launch {
            repository.predictMaternalRisk(request).collect { result ->
                result.fold(
                    onSuccess = { response ->
                        val categoryLabel = formatRiskCategoryLabel(response.estimated_category)
                        _uiState.value = _uiState.value.copy(
                            isSubmitting = false,
                            result = response,
                            apiError = null,
                            statusMessage = "Assessment complete: $categoryLabel"
                        )
                    },
                    onFailure = { err ->
                        _uiState.value = _uiState.value.copy(
                            isSubmitting = false,
                            result = null,
                            apiError = err.message
                                ?: "Unable to run Maternal Health ML Assessment right now."
                        )
                    }
                )
            }
        }
    }

    class Factory(
        private val repository: MaternalMlRepository = MaternalMlRepositoryImpl()
    ) : ViewModelProvider.Factory {
        @Suppress("UNCHECKED_CAST")
        override fun <T : ViewModel> create(modelClass: Class<T>): T {
            return MaternalMlAssessmentViewModel(repository) as T
        }
    }
}

internal fun formatRiskCategoryLabel(raw: String): String {
    val normalized = raw.trim().lowercase()
    return when (normalized) {
        "low risk" -> "Low Risk"
        "mid risk" -> "Mid Risk"
        "high risk" -> "High Risk"
        "" -> "Unknown"
        else -> raw.trim().split(Regex("\\s+")).joinToString(" ") { word ->
            word.lowercase().replaceFirstChar { it.uppercase() }
        }
    }
}
