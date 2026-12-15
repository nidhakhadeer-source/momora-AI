package com.example.SIMATS.ui.maternalml

sealed interface MaternalMlAssessmentUiEvent {
    data class OnFieldChanged(val key: MaternalMlFieldKey, val value: String) : MaternalMlAssessmentUiEvent
    data object OnSubmitClicked : MaternalMlAssessmentUiEvent
    data object OnResetClicked : MaternalMlAssessmentUiEvent
    data object OnClearStatusMessage : MaternalMlAssessmentUiEvent
    data object OnBackClicked : MaternalMlAssessmentUiEvent
    data object OnNotificationClicked : MaternalMlAssessmentUiEvent
    data class OnNavTabSelected(val index: Int) : MaternalMlAssessmentUiEvent
}
