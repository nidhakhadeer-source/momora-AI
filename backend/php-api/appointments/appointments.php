<?php
// =============================================================================
// Momora AI - Appointments & Booking Calendar Endpoint (GET & POST)
// =============================================================================

require_once __DIR__ . '/../config/config.php';
require_once __DIR__ . '/appointment_notifications.php';
require_once __DIR__ . '/appointment_slots_helper.php';

$user = authenticateUser($pdo, 'patient');
$userId = (int)$user['id'];

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = getInput();
    $doctorName = trim((string)($input['doctorName'] ?? ''));
    $reqDoctorId = filter_var($input['doctorId'] ?? ($input['doctor_id'] ?? null), FILTER_VALIDATE_INT);
    $dateText = trim((string)($input['dateText'] ?? ($input['appointmentDate'] ?? '')));
    $rawTime = trim((string)($input['timeText'] ?? ($input['appointmentTime'] ?? '')));
    $isInPerson = isset($input['isInPerson']) ? ($input['isInPerson'] ? 1 : 0) : 1;
    $reqStatus = ucfirst(strtolower(trim((string)($input['status'] ?? 'Confirmed'))));
    $status = in_array($reqStatus, ['Scheduled', 'Confirmed'], true) ? $reqStatus : 'Confirmed';
    $tzOffsetMinutes = resolveClinicTzOffsetMinutes($input);
    $clinicNow = getClinicLocalNow($tzOffsetMinutes);

    if ($rawTime === '') {
        respond(400, [
            'success' => false,
            'message' => 'Please select an available appointment slot.'
        ]);
    }

    $slotStartMin = parseTimeToMinutes($rawTime);
    if ($slotStartMin === null) {
        respond(400, [
            'success' => false,
            'message' => 'Invalid appointment time format. Expected HH:MM (e.g. 09:00 or 14:30).'
        ]);
    }
    $timeText = formatMinutes24h($slotStartMin);

    $apptDate = $clinicNow['date'];
    if ($dateText !== '') {
        $parsed = strtotime($dateText);
        if ($parsed === false) {
            respond(400, [
                'success' => false,
                'message' => 'Invalid appointment date format'
            ]);
        }
        $apptDate = date('Y-m-d', $parsed);
    }

    if ($apptDate < $clinicNow['date']) {
        respond(400, [
            'success' => false,
            'message' => 'Cannot book an appointment in the past'
        ]);
    }

    if ($apptDate === $clinicNow['date'] && $slotStartMin <= $clinicNow['minutes']) {
        respond(400, [
            'success' => false,
            'message' => 'Selected time slot has already passed. Please choose an upcoming slot.'
        ]);
    }

    // Resolve doctor_id reliably from request, name lookup, or assigned profile
    $doctorId = null;
    $doctorSpecialty = 'Obstetrician · Willow Maternity Clinic';
    if ($reqDoctorId !== false && $reqDoctorId > 0) {
        $dChk = $pdo->prepare(
            'SELECT u.id, u.name, dp.specialty, dp.clinic
             FROM users u
             LEFT JOIN doctor_profiles dp ON dp.user_id = u.id
             WHERE u.id = ? AND u.role = "doctor" AND u.is_active = 1
             LIMIT 1'
        );
        $dChk->execute([(int)$reqDoctorId]);
        $docRow = $dChk->fetch(PDO::FETCH_ASSOC);
        if ($docRow) {
            $doctorId = (int)$docRow['id'];
            $doctorName = (string)$docRow['name'];
            $doctorSpecialty = trim((string)($docRow['specialty'] ?? 'Obstetrician')) . ' · ' . trim((string)($docRow['clinic'] ?? 'Willow Maternity Clinic'));
        }
    }

    if ($doctorId === null && $doctorName !== '') {
        $cleanName = preg_replace('/^dr\.?\s+/i', '', $doctorName);
        $dStmt = $pdo->prepare(
            'SELECT u.id, u.name, dp.specialty, dp.clinic
             FROM users u
             LEFT JOIN doctor_profiles dp ON dp.user_id = u.id
             WHERE u.role = "doctor" AND u.is_active = 1 AND (u.name LIKE ? OR u.name LIKE ?)
             LIMIT 1'
        );
        $dStmt->execute(['%' . $doctorName . '%', '%' . $cleanName . '%']);
        $doc = $dStmt->fetch(PDO::FETCH_ASSOC);
        if ($doc) {
            $doctorId = (int)$doc['id'];
            $doctorName = (string)$doc['name'];
            $doctorSpecialty = trim((string)($doc['specialty'] ?? 'Obstetrician')) . ' · ' . trim((string)($doc['clinic'] ?? 'Willow Maternity Clinic'));
        }
    }

    if ($doctorId === null) {
        $pStmt = $pdo->prepare(
            'SELECT u.id, u.name, dp.specialty, dp.clinic
             FROM profiles p
             JOIN users u ON u.id = p.assigned_doctor_id
             LEFT JOIN doctor_profiles dp ON dp.user_id = u.id
             WHERE p.user_id = ? AND u.role = "doctor" AND u.is_active = 1
             LIMIT 1'
        );
        $pStmt->execute([$userId]);
        $assignedDoc = $pStmt->fetch(PDO::FETCH_ASSOC);
        if ($assignedDoc) {
            $doctorId = (int)$assignedDoc['id'];
            if ($doctorName === '') {
                $doctorName = (string)$assignedDoc['name'];
            }
            $doctorSpecialty = trim((string)($assignedDoc['specialty'] ?? 'Obstetrician')) . ' · ' . trim((string)($assignedDoc['clinic'] ?? 'Willow Maternity Clinic'));
        }
    }

    if ($doctorId === null) {
        $fallbackDoc = $pdo->query(
            'SELECT u.id, u.name, dp.specialty, dp.clinic
             FROM users u
             LEFT JOIN doctor_profiles dp ON dp.user_id = u.id
             WHERE u.role = "doctor" AND u.is_active = 1
             ORDER BY u.id ASC
             LIMIT 1'
        )->fetch(PDO::FETCH_ASSOC);
        if ($fallbackDoc) {
            $doctorId = (int)$fallbackDoc['id'];
            $doctorName = (string)$fallbackDoc['name'];
            $doctorSpecialty = trim((string)($fallbackDoc['specialty'] ?? 'Obstetrician')) . ' · ' . trim((string)($fallbackDoc['clinic'] ?? 'Willow Maternity Clinic'));
        }
    }

    if ($doctorId === null) {
        respond(404, [
            'success' => false,
            'message' => 'No active doctor found for this booking request.'
        ]);
    }

    // Serialize simultaneous booking requests for the same doctor + date and validate atomically
    $lockName = acquireAppointmentDateLock($pdo, $doctorId, $apptDate);
    $appointmentId = 0;
    $createdAppt = null;
    $slotDurationMinutes = DEFAULT_APPOINTMENT_SLOT_DURATION_MINUTES;

    try {
        $pdo->beginTransaction();

        $scheduledMap = getDoctorScheduledSlotMap($pdo, $doctorId, $apptDate);
        if (!isset($scheduledMap[$slotStartMin])) {
            $pdo->rollBack();
            releaseAppointmentDateLock($pdo, $lockName);
            respond(422, [
                'success' => false,
                'message' => 'Selected time is not an available slot in this doctor\'s schedule.'
            ]);
        }

        $slotDurationMinutes = $scheduledMap[$slotStartMin]['durationMinutes'];
        $bookedIntervals = getDoctorBookedIntervals($pdo, $doctorId, $doctorName, $apptDate, null, true);
        if (isSlotOverlappingBooked($slotStartMin, $bookedIntervals, $slotDurationMinutes)) {
            $pdo->rollBack();
            releaseAppointmentDateLock($pdo, $lockName);
            respond(409, [
                'success' => false,
                'message' => 'This slot is already booked. Please choose another available time.'
            ]);
        }

        $stmt = $pdo->prepare(
            'INSERT INTO appointments (patient_id, doctor_id, doctor_name, doctor_specialty, appointment_date, appointment_time, is_in_person, appointment_type, location_notes, status)
             VALUES (?, ?, ?, ?, ?, ?, ?, "Antenatal Consultation", "Willow Maternity Clinic · Room 3", ?)'
        );
        $stmt->execute([$userId, $doctorId, $doctorName, $doctorSpecialty, $apptDate, $timeText, $isInPerson, $status]);
        $appointmentId = (int)$pdo->lastInsertId();

        $apptStmt = $pdo->prepare('SELECT * FROM appointments WHERE id = ? LIMIT 1');
        $apptStmt->execute([$appointmentId]);
        $createdAppt = $apptStmt->fetch(PDO::FETCH_ASSOC);

        $pdo->commit();
    } catch (\Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        releaseAppointmentDateLock($pdo, $lockName);
        throw $e;
    }
    releaseAppointmentDateLock($pdo, $lockName);

    $notifications = [];
    if ($createdAppt) {
        $notifications = notifyAppointmentBooked($pdo, $createdAppt, ($status === 'Confirmed'));
    }

    respond(201, [
        'success' => true,
        'message' => ($status === 'Confirmed')
            ? 'Appointment confirmed successfully'
            : 'Appointment booked successfully',
        'data' => [
            'appointmentId' => $appointmentId,
            'patientId' => $userId,
            'doctorId' => $doctorId,
            'doctorName' => $doctorName,
            'appointmentDate' => $apptDate,
            'appointmentTime' => $timeText,
            'durationMinutes' => $slotDurationMinutes,
            'status' => $status,
            'notifications' => $notifications
        ]
    ]);
}

// Opportunistically dispatch upcoming appointment reminders for this patient
try {
    dispatchUpcomingAppointmentReminders($pdo, $userId, 'patient');
} catch (\Throwable $e) {
    error_log('Patient upcoming reminder check skipped: ' . $e->getMessage());
}

// GET Booking Calendar Details + Dynamic Slots + Upcoming Appointments
$tzOffsetMinutes = resolveClinicTzOffsetMinutes();
$clinicNow = getClinicLocalNow($tzOffsetMinutes);

$doctorsList = fetchActiveDoctorsList($pdo);

// Determine assigned doctor for this patient
$assignedStmt = $pdo->prepare(
    'SELECT d.id, d.name, dp.specialty, dp.clinic
     FROM profiles p
     JOIN users d ON d.id = p.assigned_doctor_id
     LEFT JOIN doctor_profiles dp ON dp.user_id = d.id
     WHERE p.user_id = ? AND d.role = "doctor" AND d.is_active = 1
     LIMIT 1'
);
$assignedStmt->execute([$userId]);
$assignedDoc = $assignedStmt->fetch(PDO::FETCH_ASSOC);

$assignedDoctorId = $assignedDoc ? (int)$assignedDoc['id'] : ($doctorsList[0]['id'] ?? 0);

// Allow selecting a specific active doctor via query param (doctor_id or doctorId)
$reqDoctorId = filter_var($_GET['doctor_id'] ?? ($_GET['doctorId'] ?? null), FILTER_VALIDATE_INT);
$selectedDoctor = null;
if ($reqDoctorId !== false && $reqDoctorId > 0) {
    foreach ($doctorsList as $docItem) {
        if ($docItem['id'] === (int)$reqDoctorId) {
            $selectedDoctor = $docItem;
            break;
        }
    }
}
if ($selectedDoctor === null) {
    foreach ($doctorsList as $docItem) {
        if ($docItem['id'] === $assignedDoctorId) {
            $selectedDoctor = $docItem;
            break;
        }
    }
}
if ($selectedDoctor === null && !empty($doctorsList)) {
    $selectedDoctor = $doctorsList[0];
}

$selectedDoctorId = $selectedDoctor ? (int)$selectedDoctor['id'] : 0;
$doctorName = $selectedDoctor['name'] ?? ($assignedDoc['name'] ?? 'Dr Amelia Chen');
$specialty = ($selectedDoctor['specialty'] ?? 'Obstetrician') . ' · ' . ($selectedDoctor['clinic'] ?? 'Willow Maternity Clinic');

// Determine selected date (?date=YYYY-MM-DD); if omitted, find nearest date in next 30 days with open slots
$reqDateParam = trim((string)($_GET['date'] ?? ''));
$selectedDate = null;
if ($reqDateParam !== '') {
    $parsed = strtotime($reqDateParam);
    if ($parsed !== false) {
        $selectedDate = date('Y-m-d', $parsed);
    }
}

$todayStartTs = strtotime($clinicNow['date'] . ' 12:00:00');
if ($selectedDate === null && $selectedDoctorId > 0) {
    for ($i = 0; $i < 30; $i++) {
        $probeTs = strtotime("+{$i} days", $todayStartTs);
        $probeIso = date('Y-m-d', $probeTs);
        $probeCalc = buildDoctorDateSlots($pdo, $selectedDoctorId, $doctorName, $probeIso, $tzOffsetMinutes);
        if ($probeCalc['availableCount'] > 0) {
            $selectedDate = $probeIso;
            break;
        }
    }
}
if ($selectedDate === null) {
    $selectedDate = $clinicNow['date'];
}

// Build a 7-day quick-select strip covering a full week (Mon–Sun).
// If selectedDate is within the next 7 days from today, start the strip at today;
// otherwise start at selectedDate so the selected day + full week remain visible.
$selectedTs = strtotime($selectedDate . ' 12:00:00');
$diffDays = (int)round(($selectedTs - $todayStartTs) / 86400);
$stripBaseTs = ($diffDays >= 0 && $diffDays < 7) ? $todayStartTs : max($todayStartTs, $selectedTs);

$windowDates = [];
for ($i = 0; $i < 7; $i++) {
    $targetTs = strtotime("+{$i} days", $stripBaseTs);
    $dateIso = date('Y-m-d', $targetTs);
    $dateCalc = ($selectedDoctorId > 0)
        ? buildDoctorDateSlots($pdo, $selectedDoctorId, $doctorName, $dateIso, $tzOffsetMinutes)
        : ['availableCount' => 0];
    $windowDates[] = [
        'date' => $dateIso,
        'weekday' => date('l', $targetTs),
        'dayOfWeek' => date('D', $targetTs),
        'dayOfMonth' => (int)date('j', $targetTs),
        'availableCount' => (int)$dateCalc['availableCount'],
        'isSelected' => ($dateIso === $selectedDate),
    ];
}

$monthTitle = date('F Y', $selectedTs);
$slotSummary = ($selectedDoctorId > 0)
    ? buildDoctorDateSlots($pdo, $selectedDoctorId, $doctorName, $selectedDate, $tzOffsetMinutes)
    : [
        'slots' => [],
        'availableTimeSlots' => [],
        'totalScheduledSlots' => 0,
        'availableCount' => 0,
        'slotDurationMinutes' => DEFAULT_APPOINTMENT_SLOT_DURATION_MINUTES,
    ];

$defaultNotes = 'Willow Maternity Clinic · Room 3. Bring your pregnancy notes and recent reports.';

// Fetch upcoming active appointments for this patient
$upStmt = $pdo->prepare(
    'SELECT id, doctor_id, doctor_name, appointment_date, appointment_time, is_in_person, appointment_type, location_notes, status
     FROM appointments
     WHERE patient_id = ?
       AND status IN ("Scheduled", "Confirmed")
       AND appointment_date >= ?
     ORDER BY appointment_date ASC, appointment_time ASC, id DESC
     LIMIT 20'
);
$upStmt->execute([$userId, $clinicNow['date']]);
$upRows = $upStmt->fetchAll(PDO::FETCH_ASSOC) ?: [];

$upcomingAppointments = [];
foreach ($upRows as $row) {
    $normTime = normalizeAppointmentTime((string)$row['appointment_time']);
    $upcomingAppointments[] = [
        'id' => (int)$row['id'],
        'doctorId' => $row['doctor_id'] !== null ? (int)$row['doctor_id'] : null,
        'doctorName' => (string)$row['doctor_name'],
        'appointmentDate' => (string)$row['appointment_date'],
        'appointmentTime' => $normTime,
        'formattedDate' => date('D, d M Y', strtotime((string)$row['appointment_date'])),
        'isInPerson' => (bool)$row['is_in_person'],
        'appointmentType' => (string)($row['appointment_type'] ?: 'Antenatal Consultation'),
        'locationNotes' => (string)($row['location_notes'] ?: 'Willow Maternity Clinic · Room 3'),
        'status' => (string)$row['status']
    ];
}

respond(200, [
    'success' => true,
    'data' => [
        'doctorId' => $selectedDoctorId,
        'assignedDoctorId' => $assignedDoctorId,
        'doctorName' => $doctorName,
        'doctorSpecialty' => $specialty,
        'doctors' => $doctorsList,
        'monthTitle' => $monthTitle,
        'selectedDate' => $selectedDate,
        'slotDurationMinutes' => (int)$slotSummary['slotDurationMinutes'],
        'availableDates' => $windowDates,
        'availableTimeSlots' => $slotSummary['availableTimeSlots'],
        'slots' => $slotSummary['slots'],
        'totalScheduledSlots' => $slotSummary['totalScheduledSlots'],
        'availableCount' => $slotSummary['availableCount'],
        'defaultType' => 'Routine antenatal check',
        'defaultLocationNotes' => $defaultNotes,
        'upcomingAppointments' => $upcomingAppointments
    ]
]);
