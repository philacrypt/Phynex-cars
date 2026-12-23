<?php

require_once __DIR__ . '/../_init.php';

require_method('GET');

$where = ["v.status = 'approved'"];
$params = [];

// FILTER BY LOCATION
if (!empty($_GET['location'])) {
    $where[] = 'v.location LIKE ?';
    $params[] = '%' . trim($_GET['location']) . '%';
}

// FILTER BY VEHICLE TYPE
if (!empty($_GET['type'])) {
    $where[] = 'v.vehicle_type = ?';
    $params[] = trim($_GET['type']);
}

// FILTER BY SERVICE TYPE
if (!empty($_GET['service'])) {
    $where[] = 'v.service_type = ?';
    $params[] = trim($_GET['service']);
}

// FETCH APPROVED VEHICLES
$sql = "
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
        v.description
    FROM vehicles v
    WHERE " . implode(' AND ', $where) . "
    ORDER BY v.created_at DESC
";

$stmt = $pdo->prepare($sql);
$stmt->execute($params);

json_response([
    'success' => true,
    'vehicles' => $stmt->fetchAll()
]);