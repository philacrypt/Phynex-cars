<?php
declare(strict_types=1);

require_once __DIR__ . '/../_init.php';

require_method('POST');
csrf_check();

$user = require_login();
$data = input_json();

$vehicleId = filter_var(
    $data['vehicle_id'] ?? null,
    FILTER_VALIDATE_INT
);

$pickup = trim((string)($data['pickup_date'] ?? ''));
$dropoff = trim((string)($data['dropoff_date'] ?? ''));
$location = trim((string)($data['pickup_location'] ?? ''));
$pickupTime = trim((string)($data['pickup_time'] ?? ''));

$validDate = fn($d) =>
    (bool)preg_match('/^\d{4}-\d{2}-\d{2}$/', $d)
    && strtotime($d) !== false;

if (
    !$vehicleId ||
    !$validDate($pickup) ||
    !$validDate($dropoff) ||
    $dropoff <= $pickup ||
    !$location
) {
    json_response([
        'success' => false,
        'message' => 'Choose a vehicle, location and valid rental dates.'
    ], 422);
}

$start = new DateTimeImmutable($pickup);
$end = new DateTimeImmutable($dropoff);
$today = new DateTimeImmutable('today');

if ($start < $today) {
    json_response([
        'success' => false,
        'message' => 'Pick-up date cannot be in the past.'
    ], 422);
}

/* GET VEHICLE AND OWNER */

$vehicleStmt = $pdo->prepare("
    SELECT id, owner_id, make, model, daily_rate
    FROM vehicles
    WHERE id = ? AND status = 'approved'
");

$vehicleStmt->execute([$vehicleId]);
$vehicle = $vehicleStmt->fetch();

if (!$vehicle) {
    json_response([
        'success' => false,
        'message' => 'This vehicle is not available for booking.'
    ], 404);
}

/* GET CUSTOMER */

$customerStmt = $pdo->prepare("
    SELECT name FROM users WHERE id = ?
");

$customerStmt->execute([$user['id']]);
$customer = $customerStmt->fetch();

$customerName = $customer['name'] ?? 'A customer';

$pdo->beginTransaction();

try {

    /* CHECK BOOKING OVERLAP */

    $overlap = $pdo->prepare("
        SELECT id
        FROM bookings
        WHERE vehicle_id = ?
        AND status IN ('pending', 'confirmed')
        AND pickup_date < ?
        AND dropoff_date > ?
        FOR UPDATE
    ");

    $overlap->execute([
        $vehicleId,
        $dropoff,
        $pickup
    ]);

    if ($overlap->fetch()) {
        $pdo->rollBack();

        json_response([
            'success' => false,
            'message' => 'This vehicle already has a booking during those dates.'
        ], 409);
    }

    /* CALCULATE TOTAL */

    $days = (int)$start->diff($end)->days;
    $total = $days * (float)$vehicle['daily_rate'];

    /* CREATE BOOKING */

    $insert = $pdo->prepare("
        INSERT INTO bookings
        (
            customer_id,
            vehicle_id,
            pickup_date,
            dropoff_date,
            pickup_location,
            pickup_time,
            days,
            total_amount,
            status
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')
    ");

    $insert->execute([
        $user['id'],
        $vehicleId,
        $pickup,
        $dropoff,
        $location,
        $pickupTime ?: null,
        $days,
        $total
    ]);

    $bookingId = (int)$pdo->lastInsertId();

    /* PREPARE NOTIFICATIONS */

    $vehicleName = $vehicle['make'] . ' ' . $vehicle['model'];

    $notificationTitle = 'New Booking Request';

    $notificationMessage =
        $customerName . ' has booked ' . $vehicleName .
        '. Booking #' . $bookingId .
        ' is awaiting confirmation.';

    $recipients = [];

    // Notify vehicle owner
    $recipients[] = (int)$vehicle['owner_id'];

    // Notify all active admins
    $adminStmt = $pdo->prepare("
        SELECT id
        FROM users
        WHERE role = 'admin'
        AND status = 'active'
    ");

    $adminStmt->execute();

    foreach ($adminStmt->fetchAll(PDO::FETCH_COLUMN) as $adminId) {
        $recipients[] = (int)$adminId;
    }

    // Avoid duplicate notifications
    $recipients = array_unique($recipients);

    /* SAVE NOTIFICATIONS */

    $notificationStmt = $pdo->prepare("
        INSERT INTO notifications
        (user_id, booking_id, title, message)
        VALUES (?, ?, ?, ?)
    ");

    foreach ($recipients as $recipientId) {
        $notificationStmt->execute([
            $recipientId,
            $bookingId,
            $notificationTitle,
            $notificationMessage
        ]);
    }

    // Commit booking and notifications together
    $pdo->commit();

    json_response([
        'success' => true,
        'message' => 'Booking request submitted. It is awaiting confirmation.',
        'booking_id' => $bookingId,
        'days' => $days,
        'total_amount' => $total
    ], 201);

} catch (Throwable $e) {

    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log('PHYNEX booking error: ' . $e->getMessage());

    json_response([
        'success' => false,
        'message' => 'Could not create booking. Please try again.'
    ], 500);
}