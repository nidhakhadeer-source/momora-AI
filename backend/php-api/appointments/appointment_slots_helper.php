<?php
// =============================================================================
// Momora AI - Shared Dynamic Appointment Slot & Concurrency Helper
// Reads doctor_availability windows & selected slot_minutes, generates consecutive
// slots per window, checks overlap against active appointments, and enforces
// serialized per-doctor-per-date advisory locking.
// =============================================================================

const DEFAULT_APPOINTMENT_SLOT_DURATION_MINUTES = 30;
const DEFAULT_CLINIC_TZ_OFFSET_MINUTES = 330; // Asia/Kolkata (+05:30)

/**
 * Resolve clinic local timezone offset in minutes from request input or default (+05:30).
 */
function resolveClinicTzOffsetMinutes(?array $input = null): int {
    $raw = null;
    if (is_array($input) && isset($input['tzOffsetMinutes'])) {
        $raw = $input['tzOffsetMinutes'];
    } elseif (isset($_GET['tzOffsetMinutes'])) {
        $raw = $_GET['tzOffsetMinutes'];
    } elseif (isset($_REQUEST['tzOffsetMinutes'])) {
        $raw = $_REQUEST['tzOffsetMinutes'];
    }

    if ($raw !== null && $raw !== '' && is_numeric($raw)) {
        $offset = (int)$raw;
        if ($offset >= -720 && $offset <= 840) {
            return $offset;
        }
    }

    return DEFAULT_CLINIC_TZ_OFFSET_MINUTES;
}

/**
 * Return current clinic local date ('Y-m-d') and minutes since midnight ('0..1439').
 */
function getClinicLocalNow(int $tzOffsetMinutes): array {
    $localTs = time() + ($tzOffsetMinutes * 60);
    return [
        'date' => gmdate('Y-m-d', $localTs),
        'minutes' => ((int)gmdate('H', $localTs) * 60) + (int)gmdate('i', $localTs),
        'timestamp' => $localTs,
    ];
}

/**
 * Strictly parse a time string (HH:MM, HH:MM:SS, or h:mm AM/PM) into minutes since midnight.
 */
function parseTimeToMinutes(?string $timeStr): ?int {
    if ($timeStr === null) {
        return null;
    }
    $clean = trim($timeStr);
    if ($clean === '') {
        return null;
    }

    if (preg_match('/^([01]?\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?$/', $clean, $m)) {
        return ((int)$m[1] * 60) + (int)$m[2];
    }

    if (preg_match('/^(1[0-2]|0?[1-9]):([0-5]\d)(?::[0-5]\d)?\s*(AM|PM)$/i', $clean, $m)) {
        $h = (int)$m[1];
        $min = (int)$m[2];
        $ampm = strtoupper($m[3]);
        if ($ampm === 'PM' && $h < 12) {
            $h += 12;
        } elseif ($ampm === 'AM' && $h === 12) {
            $h = 0;
        }
        return ($h * 60) + $min;
    }

    return null;
}

/**
 * Format minutes since midnight as "HH:MM" (24-hour).
 */
function formatMinutes24h(int $minutes): string {
    $h = intdiv($minutes, 60);
    $m = $minutes % 60;
    return sprintf('%02d:%02d', $h, $m);
}

/**
 * Format minutes since midnight as "h:mm AM/PM" (12-hour).
 */
function formatMinutes12h(int $minutes): string {
    $h24 = intdiv($minutes, 60);
    $m = $minutes % 60;
    $suffix = $h24 >= 12 ? 'PM' : 'AM';
    $h12 = $h24 % 12;
    if ($h12 === 0) {
        $h12 = 12;
    }
    return sprintf('%d:%02d %s', $h12, $m, $suffix);
}

/**
 * Clamp and validate a slot duration in minutes.
 */
function sanitizeSlotDurationMinutes($raw): int {
    $mins = (int)$raw;
    if ($mins >= 5 && $mins <= 480) {
        return $mins;
    }
    return DEFAULT_APPOINTMENT_SLOT_DURATION_MINUTES;
}

/**
 * Fetch active doctors list for booking selector.
 */
function fetchActiveDoctorsList(PDO $pdo): array {
    $stmt = $pdo->query(
        'SELECT u.id, u.name, dp.specialty, dp.clinic
         FROM users u
         LEFT JOIN doctor_profiles dp ON dp.user_id = u.id
         WHERE u.role = "doctor" AND u.is_active = 1
         ORDER BY u.id ASC'
    );
    $rows = $stmt->fetchAll(PDO::FETCH_ASSOC) ?: [];
    return array_map(function (array $row): array {
        $spec = trim((string)($row['specialty'] ?? 'Obstetrician'));
        $clinic = trim((string)($row['clinic'] ?? 'Willow Maternity Clinic'));
        return [
            'id' => (int)$row['id'],
            'name' => (string)$row['name'],
            'specialty' => $spec !== '' ? $spec : 'Obstetrician',
            'clinic' => $clinic !== '' ? $clinic : 'Willow Maternity Clinic',
        ];
    }, $rows);
}

/**
 * Fetch active availability rows for a doctor on a given calendar date's weekday.
 */
function getDoctorWeekdayAvailabilityRows(PDO $pdo, int $doctorId, string $dateIso): array {
    $ts = strtotime($dateIso . ' 12:00:00');
    if ($ts === false) {
        return [];
    }
    $weekday = date('l', $ts);

    $stmt = $pdo->prepare(
        'SELECT start_time, end_time, slot_minutes, is_active
         FROM doctor_availability
         WHERE doctor_id = ? AND LOWER(weekday) = LOWER(?)
         ORDER BY start_time ASC'
    );
    $stmt->execute([$doctorId, $weekday]);
    return $stmt->fetchAll(PDO::FETCH_ASSOC) ?: [];
}

/**
 * Resolve the primary configured slot duration (in minutes) for a doctor.
 */
function getDoctorDefaultSlotMinutes(PDO $pdo, int $doctorId): int {
    $stmt = $pdo->prepare(
        'SELECT slot_minutes
         FROM doctor_availability
         WHERE doctor_id = ? AND is_active = 1
         ORDER BY id ASC
         LIMIT 1'
    );
    $stmt->execute([$doctorId]);
    $val = $stmt->fetchColumn();
    if ($val !== false && $val !== null) {
        return sanitizeSlotDurationMinutes($val);
    }

    $anyStmt = $pdo->prepare(
        'SELECT slot_minutes
         FROM doctor_availability
         WHERE doctor_id = ?
         ORDER BY id ASC
         LIMIT 1'
    );
    $anyStmt->execute([$doctorId]);
    $anyVal = $anyStmt->fetchColumn();
    return ($anyVal !== false && $anyVal !== null)
        ? sanitizeSlotDurationMinutes($anyVal)
        : DEFAULT_APPOINTMENT_SLOT_DURATION_MINUTES;
}

/**
 * Generate consecutive slot definitions keyed by start minute from a doctor's active availability on $dateIso.
 *
 * @return array<int, array{startMin: int, durationMinutes: int}>
 */
function getDoctorScheduledSlotMap(PDO $pdo, int $doctorId, string $dateIso): array {
    $rows = getDoctorWeekdayAvailabilityRows($pdo, $doctorId, $dateIso);

    $slotMap = [];
    foreach ($rows as $row) {
        if ((int)$row['is_active'] !== 1) {
            continue;
        }
        $startMin = parseTimeToMinutes((string)$row['start_time']);
        $endMin = parseTimeToMinutes((string)$row['end_time']);
        $slotDuration = sanitizeSlotDurationMinutes($row['slot_minutes'] ?? DEFAULT_APPOINTMENT_SLOT_DURATION_MINUTES);

        if ($startMin === null || $endMin === null || ($endMin - $startMin) < $slotDuration) {
            continue;
        }

        for ($cursor = $startMin; ($cursor + $slotDuration) <= $endMin; $cursor += $slotDuration) {
            if (!isset($slotMap[$cursor])) {
                $slotMap[$cursor] = [
                    'startMin' => $cursor,
                    'durationMinutes' => $slotDuration,
                ];
            }
        }
    }

    ksort($slotMap, SORT_NUMERIC);
    return $slotMap;
}

/**
 * Generate sorted start times (minutes since midnight) for backward compatibility.
 *
 * @return int[]
 */
function getDoctorScheduledSlotStarts(PDO $pdo, int $doctorId, string $dateIso): array {
    return array_keys(getDoctorScheduledSlotMap($pdo, $doctorId, $dateIso));
}

/**
 * Resolve booked slot duration for an existing appointment based on matching availability window.
 */
function inferAppointmentDurationMinutes(array $availabilityRows, int $startMin, int $fallbackDuration): int {
    foreach ($availabilityRows as $row) {
        $winStart = parseTimeToMinutes((string)$row['start_time']);
        $winEnd = parseTimeToMinutes((string)$row['end_time']);
        if ($winStart !== null && $winEnd !== null && $startMin >= $winStart && $startMin < $winEnd) {
            return sanitizeSlotDurationMinutes($row['slot_minutes'] ?? $fallbackDuration);
        }
    }
    return $fallbackDuration;
}

/**
 * Fetch booked intervals [startMin, endMin) for a doctor on a given date.
 */
function getDoctorBookedIntervals(
    PDO $pdo,
    int $doctorId,
    string $doctorName,
    string $dateIso,
    ?int $excludeAppointmentId = null,
    bool $forUpdate = false
): array {
    $availabilityRows = getDoctorWeekdayAvailabilityRows($pdo, $doctorId, $dateIso);
    $fallbackDuration = getDoctorDefaultSlotMinutes($pdo, $doctorId);

    $sql = 'SELECT id, appointment_time
            FROM appointments
            WHERE (doctor_id = ? OR (doctor_id IS NULL AND doctor_name = ?))
              AND appointment_date = ?
              AND status IN ("Scheduled", "Confirmed")';
    $params = [$doctorId, $doctorName, $dateIso];

    if ($excludeAppointmentId !== null && $excludeAppointmentId > 0) {
        $sql .= ' AND id != ?';
        $params[] = $excludeAppointmentId;
    }
    if ($forUpdate) {
        $sql .= ' FOR UPDATE';
    }

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $rows = $stmt->fetchAll(PDO::FETCH_ASSOC) ?: [];

    $intervals = [];
    foreach ($rows as $row) {
        $startMin = parseTimeToMinutes((string)$row['appointment_time']);
        if ($startMin !== null) {
            $dur = inferAppointmentDurationMinutes($availabilityRows, $startMin, $fallbackDuration);
            $intervals[] = [
                'id' => (int)$row['id'],
                'start' => $startMin,
                'end' => $startMin + $dur,
            ];
        }
    }

    return $intervals;
}

/**
 * Check whether candidate interval [slotStart, slotStart + durationMinutes) overlaps any booked interval.
 */
function isSlotOverlappingBooked(
    int $slotStartMin,
    array $bookedIntervals,
    int $durationMinutes = DEFAULT_APPOINTMENT_SLOT_DURATION_MINUTES
): bool {
    $slotEndMin = $slotStartMin + sanitizeSlotDurationMinutes($durationMinutes);
    foreach ($bookedIntervals as $interval) {
        if ($slotStartMin < $interval['end'] && $interval['start'] < $slotEndMin) {
            return true;
        }
    }
    return false;
}

/**
 * Compute full dynamic slot breakdown and available slot strings for a doctor + date.
 */
function buildDoctorDateSlots(
    PDO $pdo,
    int $doctorId,
    string $doctorName,
    string $dateIso,
    int $tzOffsetMinutes,
    ?int $excludeAppointmentId = null
): array {
    $clinicNow = getClinicLocalNow($tzOffsetMinutes);
    $scheduledMap = getDoctorScheduledSlotMap($pdo, $doctorId, $dateIso);
    $bookedIntervals = getDoctorBookedIntervals($pdo, $doctorId, $doctorName, $dateIso, $excludeAppointmentId, false);
    $primaryDuration = getDoctorDefaultSlotMinutes($pdo, $doctorId);

    $slots = [];
    $availableTimeSlots = [];

    foreach ($scheduledMap as $slotDef) {
        $startMin = $slotDef['startMin'];
        $durationMinutes = $slotDef['durationMinutes'];
        $primaryDuration = $durationMinutes;
        $endMin = $startMin + $durationMinutes;

        $isPast = ($dateIso < $clinicNow['date']) || ($dateIso === $clinicNow['date'] && $startMin <= $clinicNow['minutes']);
        $isBooked = isSlotOverlappingBooked($startMin, $bookedIntervals, $durationMinutes);
        $isAvailable = (!$isPast && !$isBooked);

        $time24 = formatMinutes24h($startMin);
        $end24 = formatMinutes24h($endMin);
        $label12 = formatMinutes12h($startMin);
        $range12 = $label12 . ' – ' . formatMinutes12h($endMin);

        $status = $isBooked ? 'booked' : ($isPast ? 'past' : 'available');

        $slots[] = [
            'time' => $time24,
            'endTime' => $end24,
            'label' => $label12,
            'rangeLabel' => $range12,
            'durationMinutes' => $durationMinutes,
            'isBooked' => $isBooked,
            'isPast' => $isPast,
            'isAvailable' => $isAvailable,
            'status' => $status,
        ];

        if ($isAvailable) {
            $availableTimeSlots[] = $time24;
        }
    }

    return [
        'slots' => $slots,
        'availableTimeSlots' => $availableTimeSlots,
        'totalScheduledSlots' => count($slots),
        'availableCount' => count($availableTimeSlots),
        'slotDurationMinutes' => $primaryDuration,
    ];
}

/**
 * Acquire a per-doctor-per-date MySQL advisory lock to serialize concurrent slot mutations.
 */
function acquireAppointmentDateLock(PDO $pdo, int $doctorId, string $dateIso, int $timeoutSeconds = 10): string {
    $lockName = "momora_appt_{$doctorId}_{$dateIso}";
    $stmt = $pdo->prepare('SELECT GET_LOCK(?, ?)');
    $stmt->execute([$lockName, $timeoutSeconds]);
    $acquired = (int)$stmt->fetchColumn() === 1;
    if (!$acquired) {
        respond(503, [
            'success' => false,
            'message' => 'Slot booking service is busy. Please try again in a moment.'
        ]);
    }
    return $lockName;
}

/**
 * Release a previously acquired MySQL advisory lock.
 */
function releaseAppointmentDateLock(PDO $pdo, ?string $lockName): void {
    if (!$lockName) {
        return;
    }
    try {
        $stmt = $pdo->prepare('SELECT RELEASE_LOCK(?)');
        $stmt->execute([$lockName]);
    } catch (\Throwable $e) {
        // Best-effort lock cleanup
    }
}
