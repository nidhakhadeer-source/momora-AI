package com.example.SIMATS.data.model

import com.google.gson.JsonDeserializationContext
import com.google.gson.JsonDeserializer
import com.google.gson.JsonElement
import com.google.gson.annotations.JsonAdapter
import com.google.gson.annotations.SerializedName
import java.lang.reflect.Type

data class NotificationItem(
    val id: String = "",
    @SerializedName(value = "userId", alternate = ["user_id"])
    val userId: Int? = null,
    val title: String = "",
    val subtitle: String = "",
    @SerializedName(value = "detailText", alternate = ["detail_text"])
    val detailText: String = "",
    @SerializedName(value = "isNew", alternate = ["is_new"])
    val isNew: Boolean = false,
    @SerializedName(value = "isRead", alternate = ["is_read"])
    val isRead: Boolean = false,
    @JsonAdapter(NotificationTypeAdapter::class)
    val type: NotificationType? = NotificationType.REMINDER,
    @SerializedName("created_at")
    val createdAt: String? = null,
    @SerializedName(value = "targetScreen", alternate = ["target_screen"])
    val targetScreen: String? = null,
    @SerializedName(value = "patientId", alternate = ["patient_id", "related_patient_id"])
    val patientId: String? = null,
    @SerializedName(value = "patientName", alternate = ["patient_name", "related_patient_name"])
    val patientName: String? = null,
    @SerializedName(value = "doctorId", alternate = ["doctor_id", "related_doctor_id"])
    val doctorId: String? = null,
    @SerializedName(value = "doctorName", alternate = ["doctor_name", "related_doctor_name"])
    val doctorName: String? = null,
    @SerializedName(value = "messageId", alternate = ["message_id", "related_message_id"])
    val messageId: String? = null
) {
    val safeType: NotificationType
        get() = type ?: NotificationType.REMINDER
}

enum class NotificationType {
    APPOINTMENT,
    REMINDER,
    REPORT_REVIEW,
    WEEKLY_DISCOVERY
}

class NotificationTypeAdapter : JsonDeserializer<NotificationType> {
    override fun deserialize(
        json: JsonElement?,
        typeOfT: Type?,
        context: JsonDeserializationContext?
    ): NotificationType {
        if (json == null || json.isJsonNull) {
            return NotificationType.REMINDER
        }
        val raw = try {
            json.asString?.trim()?.uppercase()
        } catch (_: Exception) {
            null
        }
        return when (raw) {
            "APPOINTMENT" -> NotificationType.APPOINTMENT
            "REMINDER" -> NotificationType.REMINDER
            "REPORT_REVIEW" -> NotificationType.REPORT_REVIEW
            "WEEKLY_DISCOVERY" -> NotificationType.WEEKLY_DISCOVERY
            else -> NotificationType.REMINDER
        }
    }
}
