package com.example.SIMATS.data.model

import com.google.gson.annotations.SerializedName

data class DoctorPatientConversationData(
    @SerializedName("conversationId")
    val conversationId: String? = null,
    @SerializedName("doctorId")
    val doctorId: Int? = null,
    @SerializedName("doctorName")
    val doctorName: String = "",
    @SerializedName("doctorSpecialty")
    val doctorSpecialty: String = "",
    @SerializedName("doctorClinic")
    val doctorClinic: String = "",
    @SerializedName("patientId")
    val patientId: Int = 0,
    @SerializedName("patientName")
    val patientName: String = "",
    @SerializedName("patientInitials")
    val patientInitials: String = "",
    @SerializedName("patientCode")
    val patientCode: String = "",
    @SerializedName("gestationalAge")
    val gestationalAge: String = "",
    @SerializedName("dueDateText")
    val dueDateText: String = "",
    @SerializedName("messages")
    val messages: List<DoctorPatientMessageItem> = emptyList(),
    @SerializedName("totalMessages")
    val totalMessages: Int = 0,
    @SerializedName("hasAssignedDoctor")
    val hasAssignedDoctor: Boolean = true
)

data class DoctorPatientMessageItem(
    @SerializedName("id")
    val id: Int = 0,
    @SerializedName("conversationId")
    val conversationId: String = "",
    @SerializedName("senderId")
    val senderId: Int = 0,
    @SerializedName("senderRole")
    val senderRole: String = "", // "patient" or "doctor"
    @SerializedName("isFromMe")
    val isFromMe: Boolean = false,
    @SerializedName("senderName")
    val senderName: String = "",
    @SerializedName("subject")
    val subject: String? = null,
    @SerializedName("messageText")
    val messageText: String = "",
    @SerializedName("attachmentPath")
    val attachmentPath: String? = null,
    @SerializedName("attachmentName")
    val attachmentName: String? = null,
    @SerializedName("attachmentType")
    val attachmentType: String? = null, // "pdf" or "image"
    @SerializedName("attachmentSize")
    val attachmentSize: Long? = null,
    @SerializedName("attachmentUrl")
    val attachmentUrl: String? = null,
    @SerializedName("isRead")
    val isRead: Boolean = false,
    @SerializedName("readAt")
    val readAt: String? = null,
    @SerializedName("createdAt")
    val createdAt: String = "",
    @SerializedName("timeFormatted")
    val timeFormatted: String = "",
    @SerializedName("dateFormatted")
    val dateFormatted: String = "",
    @SerializedName("replyToId")
    val replyToId: Int? = null,
    @SerializedName("replyToText")
    val replyToText: String? = null,
    @SerializedName("replyToSender")
    val replyToSender: String? = null
)

data class DoctorInboxData(
    @SerializedName("conversations")
    val conversations: List<DoctorInboxConversationItem> = emptyList(),
    @SerializedName("totalUnread")
    val totalUnread: Int = 0
)

data class DoctorInboxConversationItem(
    @SerializedName("conversationId")
    val conversationId: String = "",
    @SerializedName("patientId")
    val patientId: Int = 0,
    @SerializedName("patientName")
    val patientName: String = "",
    @SerializedName("patientInitials")
    val patientInitials: String = "",
    @SerializedName("patientCode")
    val patientCode: String = "",
    @SerializedName("gestationalAge")
    val gestationalAge: String = "",
    @SerializedName("dueDateText")
    val dueDateText: String = "",
    @SerializedName("lastMessage")
    val lastMessage: String = "",
    @SerializedName("lastMessageAt")
    val lastMessageAt: String? = null,
    @SerializedName("lastMessageTimeFormatted")
    val lastMessageTimeFormatted: String = "",
    @SerializedName("unreadCount")
    val unreadCount: Int = 0
)
