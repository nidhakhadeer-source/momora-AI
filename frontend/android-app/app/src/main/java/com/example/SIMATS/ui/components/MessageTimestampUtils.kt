package com.example.SIMATS.ui.components

import com.example.SIMATS.data.model.MessageSender
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale
import java.util.TimeZone

object MessageTimestampUtils {

    /**
     * Parses a raw timestamp string or epoch millis into a Date object.
     * Supports:
     * - ISO 8601 UTC: 2026-11-30T07:15:00Z, 2026-11-30T07:15:00.000Z, etc.
     * - Standard SQL UTC/Local: yyyy-MM-dd HH:mm:ss
     * - Epoch milliseconds
     */
    fun parseDate(rawTimestamp: String?, epochMillis: Long? = null): Date? {
        if (epochMillis != null && epochMillis > 0L) {
            return Date(epochMillis)
        }
        if (rawTimestamp.isNullOrBlank()) {
            return null
        }

        val raw = rawTimestamp.trim()

        // Numeric string (epoch millis or epoch seconds)
        if (raw.all { it.isDigit() }) {
            val num = raw.toLongOrNull() ?: return null
            return if (num < 10_000_000_000L) Date(num * 1000L) else Date(num)
        }

        // Try ISO-8601 with Z (UTC)
        if (raw.contains("T") && raw.endsWith("Z")) {
            val patterns = listOf(
                "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'",
                "yyyy-MM-dd'T'HH:mm:ss'Z'"
            )
            for (pattern in patterns) {
                try {
                    val sdf = SimpleDateFormat(pattern, Locale.US).apply {
                        timeZone = TimeZone.getTimeZone("UTC")
                    }
                    val date = sdf.parse(raw)
                    if (date != null) return date
                } catch (_: Exception) {}
            }
        }

        // Try ISO-8601 with offset or without Z
        if (raw.contains("T")) {
            val cleanIso = raw.replace("Z", "+0000").replace("+00:00", "+0000")
            try {
                val sdf = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ssZ", Locale.US)
                val date = sdf.parse(cleanIso)
                if (date != null) return date
            } catch (_: Exception) {}

            try {
                val sdf = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss", Locale.US).apply {
                    timeZone = TimeZone.getTimeZone("UTC")
                }
                val date = sdf.parse(raw)
                if (date != null) return date
            } catch (_: Exception) {}
        }

        // Try SQL standard datetime format: yyyy-MM-dd HH:mm:ss (UTC first, fallback local)
        try {
            val sdfUtc = SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.US).apply {
                timeZone = TimeZone.getTimeZone("UTC")
            }
            val date = sdfUtc.parse(raw)
            if (date != null) return date
        } catch (_: Exception) {}

        try {
            val sdfLocal = SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.US)
            val date = sdfLocal.parse(raw)
            if (date != null) return date
        } catch (_: Exception) {}

        return null
    }

    /**
     * Formats a timestamp into a user-friendly relative/canonical time in the device's local timezone.
     * Output examples:
     * - Today: "12:35 PM"
     * - Yesterday: "Yesterday, 4:20 PM"
     * - This year: "28 Nov, 10:15 AM"
     * - Other year: "28 Nov 2025, 10:15 AM"
     */
    fun formatDisplayTimestamp(rawTimestamp: String?, epochMillis: Long? = null): String {
        val date = parseDate(rawTimestamp, epochMillis) ?: return rawTimestamp.orEmpty()
        val localTz = TimeZone.getDefault()

        val timeFormatter = SimpleDateFormat("h:mm a", Locale.getDefault()).apply {
            timeZone = localTz
        }
        val timeStr = timeFormatter.format(date)

        val targetCal = Calendar.getInstance(localTz).apply { time = date }
        val nowCal = Calendar.getInstance(localTz).apply { time = Date() }

        val isSameYear = targetCal.get(Calendar.YEAR) == nowCal.get(Calendar.YEAR)
        val isSameDay = isSameYear && targetCal.get(Calendar.DAY_OF_YEAR) == nowCal.get(Calendar.DAY_OF_YEAR)

        if (isSameDay) {
            return timeStr
        }

        // Check if yesterday
        val yesterdayCal = Calendar.getInstance(localTz).apply {
            time = Date()
            add(Calendar.DAY_OF_YEAR, -1)
        }
        val isYesterday = yesterdayCal.get(Calendar.YEAR) == targetCal.get(Calendar.YEAR) &&
                yesterdayCal.get(Calendar.DAY_OF_YEAR) == targetCal.get(Calendar.DAY_OF_YEAR)

        if (isYesterday) {
            return "Yesterday, $timeStr"
        }

        return if (isSameYear) {
            val dateFormatter = SimpleDateFormat("d MMM", Locale.getDefault()).apply {
                timeZone = localTz
            }
            "${dateFormatter.format(date)}, $timeStr"
        } else {
            val dateFormatter = SimpleDateFormat("d MMM yyyy", Locale.getDefault()).apply {
                timeZone = localTz
            }
            "${dateFormatter.format(date)}, $timeStr"
        }
    }

    /**
     * Formats timestamp for AI chat messages.
     * Output examples:
     * - "You · 12:35 PM"
     * - "Momora AI · 12:35 PM"
     * - "Momora AI · Yesterday, 4:20 PM"
     * - "Momora AI · 28 Nov, 10:15 AM"
     */
    fun formatAiTimestamp(
        sender: MessageSender,
        rawTimestamp: String?,
        epochMillis: Long? = null
    ): String {
        val senderLabel = if (sender == MessageSender.USER) "You" else "Momora AI"
        val formatted = formatDisplayTimestamp(rawTimestamp, epochMillis)
        return if (formatted.isNotBlank()) {
            "$senderLabel · $formatted"
        } else {
            "$senderLabel · Just now"
        }
    }
}
