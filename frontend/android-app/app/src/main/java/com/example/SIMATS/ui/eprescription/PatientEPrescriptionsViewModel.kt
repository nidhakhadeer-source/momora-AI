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
import java.text.SimpleDateFormat
import java.util.Locale
import java.util.TimeZone

enum class PatientPrescriptionTab {
    ACTIVE,
    HISTORY
}

private val UTC_DATE_PATTERNS = listOf(
    "yyyy-MM-dd'T'HH:mm:ss'Z'",
    "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'",
    "yyyy-MM-dd HH:mm:ss"
)

/**
 * Parses backend UTC ISO-8601 or SQL timestamp strings into epoch milliseconds.
 */
internal fun parseUtcTimestampMillis(raw: String?): Long? {
    val clean = raw?.trim().orEmpty()
    if (clean.isEmpty()) return null

    for (pattern in UTC_DATE_PATTERNS) {
        try {
            val parser = SimpleDateFormat(pattern, Locale.US).apply {
                isLenient = false
                timeZone = TimeZone.getTimeZone("UTC")
            }
            val parsed = parser.parse(clean)
            if (parsed != null) {
                return parsed.time
            }
        } catch (_: Exception) {
            // Try next timestamp format
        }
    }
    return null
}

/**
 * Computes effective prescription status using both backend status and expiry time check.
 */
fun resolveEffectivePrescriptionStatus(
    item: PatientPrescriptionItem,
    nowEpochMs: Long = System.currentTimeMillis()
): String {
    val normalized = item.status.trim().lowercase(Locale.ROOT)
    if (normalized == "issued") {
        val expiresMs = parseUtcTimestampMillis(item.expires_at)
        if (expiresMs != null && expiresMs <= nowEpochMs) {
            return "expired"
        }
        return "issued"
    }
    return when (normalized) {
        "dispensed", "cancelled", "expired" -> normalized
        "" -> "expired"
        else -> normalized
    }
}

fun isPrescriptionActive(
    item: PatientPrescriptionItem,
    nowEpochMs: Long = System.currentTimeMillis()
): Boolean = resolveEffectivePrescriptionStatus(item, nowEpochMs) == "issued"

fun partitionPrescriptions(
    items: List<PatientPrescriptionItem>,
    nowEpochMs: Long = System.currentTimeMillis()
): Pair<List<PatientPrescriptionItem>, List<PatientPrescriptionItem>> {
    val active = mutableListOf<PatientPrescriptionItem>()
    val history = mutableListOf<PatientPrescriptionItem>()
    for (item in items) {
        if (isPrescriptionActive(item, nowEpochMs)) {
            active.add(item)
        } else {
            history.add(item)
        }
    }
    return active to history
}

data class PatientEPrescriptionsUiState(
    val prescriptions: List<PatientPrescriptionItem> = emptyList(),
    val activePrescriptions: List<PatientPrescriptionItem> = emptyList(),
    val historyPrescriptions: List<PatientPrescriptionItem> = emptyList(),
    val selectedTab: PatientPrescriptionTab = PatientPrescriptionTab.ACTIVE,
    val selectedPrescription: PatientPrescriptionItem? = null,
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

    fun selectTab(tab: PatientPrescriptionTab) {
        _uiState.value = _uiState.value.copy(selectedTab = tab)
    }

    fun openDetails(item: PatientPrescriptionItem) {
        _uiState.value = _uiState.value.copy(selectedPrescription = item)
    }

    fun closeDetails() {
        _uiState.value = _uiState.value.copy(selectedPrescription = null)
    }

    fun loadPrescriptions() {
        _uiState.value = _uiState.value.copy(isLoading = true, errorMessage = null)
        viewModelScope.launch {
            repository.getPatientPrescriptions().collect { result ->
                result.fold(
                    onSuccess = { items ->
                        val (active, history) = partitionPrescriptions(items)
                        val currentSelectedId = _uiState.value.selectedPrescription?.prescription_id
                        val refreshedSelected = if (currentSelectedId != null) {
                            items.find { it.prescription_id == currentSelectedId }
                        } else {
                            null
                        }
                        _uiState.value = _uiState.value.copy(
                            prescriptions = items,
                            activePrescriptions = active,
                            historyPrescriptions = history,
                            selectedPrescription = refreshedSelected,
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
