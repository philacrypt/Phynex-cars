<?php

require_once __DIR__ . '/../_init.php';

require_method('GET');

$user = require_role(['owner', 'admin']);

if ($user['role'] === 'admin') {
    // Admin can view all vehicles.
    $stmt = $pdo->prepare("
        SELECT
            v.id,
            v.owner_id,
            v.make,
            v.model,
            v.year,
            v.vehicle_type,
            v.service_type,
            v.location,
            v.daily_rate,
            v.image_path,
            v.description,
            v.status,
            v.created_at
        FROM vehicles v
        ORDER BY v.created_at DESC
    ");

    $stmt->execute();

} else {
    // Owners can only view their own vehicles.
    $stmt = $pdo->prepare("
        SELECT
            v.id,
            v.owner_id,
            v.make,
            v.model,
            v.year,
            v.vehicle_type,
            v.service_type,
            v.location,
            v.daily_rate,
            v.image_path,
            v.description,
            v.status,
            v.created_at
        FROM vehicles v
        WHERE v.owner_id = ?
        ORDER BY v.created_at DESC
    ");

    $stmt->execute([$user['id']]);
}

json_response([
    'success' => true,
    'vehicles' => $stmt->fetchAll()
]);