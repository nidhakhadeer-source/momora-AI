<?php
// =============================================================================
// Momora AI - Shared Appointment Mutation Handlers
// Handles Confirm, Reschedule, and Cancel transitions safely with ownership
// checks, database persistence first, dynamic slot validation, and FCM.
// =============================================================================

require_once __DIR__ . '/appointment_notifications.php';
require_once __DIR__ . '/appointment_slots_helper.php';

/**
 * Parse and validate appointmentId from input payload.
 */
function parseRequiredAppointmentId(array $input): int {
    $raw = $input['appointmentId'] ?? ($input['appointment_id'] ?? ($input['id'] ?? null));
    $apptId = filter_var($raw, FILTER_VALIDATE_INT);
    if ($apptId === false || $apptId <= 0) {
        respond(400, [
            'success' => false,
            'message' => 'appointmentId is required and must be a valid positive integer'
        ]);
    }
    return (int)$apptId;
}

/**
 * Fetch an appointment record and verify the authenticated user owns it.
 */
function fetchAuthorizedAppointment(PDO $pdo, array $user, int $appointmentId): array {
    $stmt = $pdo->prepare('SELECT * FROM appointments WHERE id = ? LIMIT 1');
    $stmt->execute([$appointmentId]);
    $appointment = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$appointment) {
        respond(404, [
            'success' => false,
            'message' => 'Appointment not found'
        ]);
    }

    $userId = (int)$user['id'];
    $role = strtolower(trim((string)$user['role']));

    if ($role === 'patient' && (int)$appointment['patient_id'] !== $userId) {
        respond(403, [
            'success' => false,
            'message' => 'Forbidden: You can only manage your own appointments'
        ]);
    }

    if ($role === 'doctor') {
        $apptDoctorId = (int)($appointment['doctor_id'] ?? 0);
        if ($apptDoctorId <= 0) {
            $recipients = resolveAppointmentRecipients($pdo, $appointment);
            $apptDoctorId = (int)($recipients['doctor_id'] ?? 0);
            if ($apptDoctorId > 0) {
                $appointment['doctor_id'] = $apptDoctorId;
            }
        }
        if ($apptDoctorId !== $userId) {
            respond(403, [
                'success' => false,
                'message' => 'Forbidden: You can only manage your own appointments'
            ]);
        }
    }

    return $appointment;
}

/**
 * Confirm a scheduled appointment (Doctor action) and notify the Patient.
 */
function handleAppointmentConfirm(PDO $pdo, array $user, array $input): void {
    $appointmentId = parseRequiredAppointmentId($input);
    $appointment = fetchAuthorizedAppointment($pdo, $user, $appointmentId);

    if (($appointment['status'] ?? '') === 'Cancelled') {
        respond(400, [
            'success' => false,
            'message' => 'Cannot confirm a cancelled appointment'
        ]);
    }

    if (($appointment['status'] ?? '') === 'Confirmed') {
        respond(200, [
            'success' => true,
            'message' => 'Appointment is already confirmed',
            'data' => [
                'appointmentId' => $appointmentId,
                'status' => 'Confirmed',
                'alreadyConfirmed' => true
            ]
        ]);
    }

    $upd = $pdo->prepare('UPDATE appointments SET status = "Confirmed" WHERE id = ?');
    $upd->execute([$appointmentId]);

    $freshStmt = $pdo->prepare('SELECT * FROM appointments WHERE id = ? LIMIT 1');
    $freshStmt->execute([$appointmentId]);
    $updatedAppt = $freshStmt->fetch(PDO::FETCH_ASSOC) ?: $appointment;

    $notifications = notifyAppointmentConfirmed($pdo, $updatedAppt);

    respond(200, [
        'success' => true,
        'message' => 'Appointment confirmed successfully',
        'data' => [
            'appointmentId' => $appointmentId,
            'patientId' => (int)$updatedAppt['patient_id'],
            'doctorId' => (int)($updatedAppt['doctor_id'] ?? 0),
            'status' => 'Confirmed',
            'notifications' => $notifications
        ]
    ]);
}

/**
 * Reschedule an appointment (Patient or Doctor action) and notify both parties.
 */
function handleAppointmentReschedule(PDO $pdo, array $user, array $input): void {
    $appointmentId = parseRequiredAppointmentId($input);
    $newDate = trim((string)($input['newDate'] ?? ($input['new_date'] ?? '')));
    $newTime = trim((string)($input['newTime'] ?? ($input['new_time'] ?? '')));

    if ($newDate === '' || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $newDate)) {
        respond(400, [
            'success' => false,
            'message' => 'newDate is required and must be in Y-m-d format (e.g. 2026-12-10)'
        ]);
    }
    $dObj = DateTime::createFromFormat('Y-m-d', $newDate);
    if (!$dObj || $dObj->format('Y-m-d') !== $newDate) {
        respond(400, [
            'success' => false,
            'message' => 'newDate is not a valid calendar date'
        ]);
    }

    $tzOffsetMinutes = resolveClinicTzOffsetMinutes($input);
    $clinicNow = getClinicLocalNow($tzOffsetMinutes);
    if ($newDate < $clinicNow['date']) {
        respond(400, [
            'success' => false,
            'message' => 'Cannot reschedule appointment to a past date'
        ]);
    }

    if ($newTime === '') {
        respond(400, [
            'success' => false,
            'message' => 'newTime is required (e.g. 10:30 or 14:00)'
        ]);
    }
    $newSlotStart = parseTimeToMinutes($newTime);
    if ($newSlotStart === null) {
        respond(400, [
            'success' => false,
            'message' => 'Invalid newTime format. Expected HH:MM (e.g. 09:00 or 14:30).'
        ]);
    }
    $newTime = formatMinutes24h($newSlotStart);

    if ($newDate === $clinicNow['date'] && $newSlotStart <= $clinicNow['minutes']) {
        respond(400, [
            'success' => false,
            'message' => 'Selected time slot has already passed. Please choose an upcoming slot.'
        ]);
    }

    $appointment = fetchAuthorizedAppointment($pdo, $user, $appointmentId);
    if (($appointment['status'] ?? '') === 'Cancelled') {
        respond(400, [
            'success' => false,
            'message' => 'Cannot reschedule a cancelled appointment'
        ]);
    }

    $prevDate = (string)$appointment['appointment_date'];
    $prevTime = (string)$appointment['appointment_time'];
    $prevTimeNorm = normalizeAppointmentTime($prevTime);

    if ($prevDate === $newDate && $prevTimeNorm === $newTime && ($appointment['status'] ?? '') === 'Confirmed') {
        respond(200, [
            'success' => true,
            'message' => 'Appointment is already scheduled for that date and time',
            'data' => [
                'appointmentId' => $appointmentId,
                'patientId' => (int)$appointment['patient_id'],
                'doctorId' => (int)($appointment['doctor_id'] ?? 0),
                'newDate' => $newDate,
                'newTime' => $newTime,
                'status' => 'Confirmed',
                'unchanged' => true
            ]
        ]);
    }

    $apptDoctorId = (int)($appointment['doctor_id'] ?? 0);
    $apptDoctorName = (string)($appointment['doctor_name'] ?? '');
    if ($apptDoctorId <= 0) {
        $recipients = resolveAppointmentRecipients($pdo, $appointment);
        $apptDoctorId = (int)($recipients['doctor_id'] ?? 0);
    }

    $updatedAppt = $appointment;
    $lockName = ($apptDoctorId > 0) ? acquireAppointmentDateLock($pdo, $apptDoctorId, $newDate) : null;
    try {
        $pdo->beginTransaction();

        if ($apptDoctorId > 0) {
            $scheduledMap = getDoctorScheduledSlotMap($pdo, $apptDoctorId, $newDate);
            if (!isset($scheduledMap[$newSlotStart])) {
                $pdo->rollBack();
                releaseAppointmentDateLock($pdo, $lockName);
                respond(422, [
                    'success' => false,
                    'message' => 'Selected time is not an available slot in this doctor\'s schedule.'
                ]);
            }

            $slotDurationMinutes = $scheduledMap[$newSlotStart]['durationMinutes'];
            $bookedIntervals = getDoctorBookedIntervals($pdo, $apptDoctorId, $apptDoctorName, $newDate, $appointmentId, true);
            if (isSlotOverlappingBooked($newSlotStart, $bookedIntervals, $slotDurationMinutes)) {
                $pdo->rollBack();
                releaseAppointmentDateLock($pdo, $lockName);
                respond(409, [
                    'success' => false,
                    'message' => 'This slot is already booked. Please choose another available time.'
                ]);
            }
        }

        $upd = $pdo->prepare(
            'UPDATE appointments
             SET appointment_date = ?, appointment_time = ?, status = "Confirmed"
             WHERE id = ?'
        );
        $upd->execute([$newDate, $newTime, $appointmentId]);

        $freshStmt = $pdo->prepare('SELECT * FROM appointments WHERE id = ? LIMIT 1');
        $freshStmt->execute([$appointmentId]);
        $updatedAppt = $freshStmt->fetch(PDO::FETCH_ASSOC) ?: $appointment;

        $pdo->commit();
    } catch (\Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        releaseAppointmentDateLock($pdo, $lockName);
        throw $e;
    }
    releaseAppointmentDateLock($pdo, $lockName);

    $notifications = notifyAppointmentRescheduled($pdo, $updatedAppt, $prevDate, $prevTime);

    respond(200, [
        'success' => true,
        'message' => 'Appointment rescheduled successfully',
        'data' => [
            'appointmentId' => $appointmentId,
            'patientId' => (int)$updatedAppt['patient_id'],
            'doctorId' => (int)($updatedAppt['doctor_id'] ?? 0),
            'previousDate' => $prevDate,
            'previousTime' => $prevTimeNorm,
            'newDate' => $newDate,
            'newTime' => $newTime,
            'status' => 'Confirmed',
            'notificationId' => $notifications['patient']['notification_id'] ?? null,
            'doctorNotificationId' => $notifications['doctor']['notification_id'] ?? null,
            'notifications' => $notifications
        ]
    ]);
}

/**
 * Cancel an appointment (Patient or Doctor action) and notify both parties.
 */
function handleAppointmentCancel(PDO $pdo, array $user, array $input): void {
    $appointmentId = parseRequiredAppointmentId($input);
    $appointment = fetchAuthorizedAppointment($pdo, $user, $appointmentId);

    if (($appointment['status'] ?? '') === 'Cancelled') {
        respond(200, [
            'success' => true,
            'message' => 'Appointment is already cancelled',
            'data' => [
                'appointmentId' => $appointmentId,
                'patientId' => (int)$appointment['patient_id'],
                'doctorId' => (int)($appointment['doctor_id'] ?? 0),
                'status' => 'Cancelled',
                'alreadyCancelled' => true
            ]
        ]);
    }

    $upd = $pdo->prepare('UPDATE appointments SET status = "Cancelled" WHERE id = ?');
    $upd->execute([$appointmentId]);

    $freshStmt = $pdo->prepare('SELECT * FROM appointments WHERE id = ? LIMIT 1');
    $freshStmt->execute([$appointmentId]);
    $updatedAppt = $freshStmt->fetch(PDO::FETCH_ASSOC) ?: $appointment;

    $notifications = notifyAppointmentCancelled($pdo, $updatedAppt, (string)$user['role']);

    respond(200, [
        'success' => true,
        'message' => 'Appointment cancelled successfully',
        'data' => [
            'appointmentId' => $appointmentId,
            'patientId' => (int)$updatedAppt['patient_id'],
            'doctorId' => (int)($updatedAppt['doctor_id'] ?? 0),
            'status' => 'Cancelled',
            'patientNotificationId' => $notifications['patient']['notification_id'] ?? null,
            'doctorNotificationId' => $notifications['doctor']['notification_id'] ?? null,
            'notifications' => $notifications
        ]
    ]);
}
