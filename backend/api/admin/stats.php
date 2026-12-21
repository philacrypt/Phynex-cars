<?php
declare(strict_types=1);

require_once __DIR__ . '/../_init.php';

// Only administrators can access these statistics.
require_role(['admin']);

try {
    $stats = [];

    // Total registered users
    $stats['users'] = (int)$pdo->query(
        "SELECT COUNT(*) FROM users"
    )->fetchColumn();

    // Customers
    $stats['customers'] = (int)$pdo->query(
        "SELECT COUNT(*) FROM users WHERE role = 'customer'"
    )->fetchColumn();

    // Vehicle owners
    $stats['owners'] = (int)$pdo->query(
        "SELECT COUNT(*) FROM users WHERE role = 'owner'"
    )->fetchColumn();

    // Total vehicles
    $stats['vehicles'] = (int)$pdo->query(
        "SELECT COUNT(*) FROM vehicles"
    )->fetchColumn();

    // Pending vehicle approvals
    $stats['pending_vehicles'] = (int)$pdo->query(
        "SELECT COUNT(*) FROM vehicles WHERE status = 'pending'"
    )->fetchColumn();

    // Approved vehicles
    $stats['approved_vehicles'] = (int)$pdo->query(
        "SELECT COUNT(*) FROM vehicles WHERE status = 'approved'"
    )->fetchColumn();

    // Total bookings
    $stats['bookings'] = (int)$pdo->query(
        "SELECT COUNT(*) FROM bookings"
    )->fetchColumn();

    // Pending bookings
    $stats['pending_bookings'] = (int)$pdo->query(
        "SELECT COUNT(*) FROM bookings WHERE status = 'pending'"
    )->fetchColumn();

    // Completed booking value (not verified payment revenue)
    $stats['completed_booking_value'] = (float)$pdo->query(
        "SELECT COALESCE(SUM(total_amount), 0)
         FROM bookings WHERE status = 'completed'"
    )->fetchColumn();

    json_response([
        'success' => true,
        'stats' => $stats
    ]);

} catch (PDOException $e) {
    json_response([
        'success' => false,
        'message' => 'Unable to load administration statistics.'
    ], 500);
}