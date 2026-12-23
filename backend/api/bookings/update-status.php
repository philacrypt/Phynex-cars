<?php

"use strict";

require_once __DIR__ . '/../_init.php';

require_method('POST');
csrf_check();

$user = require_role(['admin']);

$data = input_json();

$bookingId = filter_var(
    $data['booking_id'] ?? null,
    FILTER_VALIDATE_INT
);

$status = $data['status'] ?? '';

if (
    !$bookingId ||
    !in_array($status, ['confirmed', 'rejected', 'completed'], true)
) {
    json_response([
        'success' => false,
        'message' => 'Invalid booking details.'
    ], 422);
}

try {

    if ($status === 'completed') {

        // Only confirmed bookings can be completed.
        $stmt = $pdo->prepare("
            UPDATE bookings
            SET status = 'completed'
            WHERE id = ?
            AND status = 'confirmed'
        ");

        $stmt->execute([$bookingId]);

    } else {

        // Handle pending booking approval or rejection.
        $databaseStatus = $status === 'rejected'
            ? 'cancelled'
            : 'confirmed';

        $stmt = $pdo->prepare("
            UPDATE bookings
            SET status = ?
            WHERE id = ?
            AND status = 'pending'
        ");

        $stmt->execute([
            $databaseStatus,
            $bookingId
        ]);
    }

    if ($stmt->rowCount() === 0) {

        json_response([
            'success' => false,
            'message' => 'Booking not found or status cannot be changed.'
        ], 404);
    }

    json_response([
        'success' => true,
        'message' => $status === 'completed'
            ? 'Booking completed successfully.'
            : (
                $status === 'confirmed'
                    ? 'Booking approved successfully.'
                    : 'Booking rejected successfully.'
            )
    ]);

} catch (Throwable $e) {

    error_log(
        'Booking status update failed: ' . $e->getMessage()
    );

    json_response([
        'success' => false,
        'message' => 'Could not update booking status.'
    ], 500);

}