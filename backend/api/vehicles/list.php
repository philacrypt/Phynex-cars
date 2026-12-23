<?php

declare(strict_types=1);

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

// FETCH APPROVED VEHICLES AND CURRENT BOOKING STATUS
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
        v.latitude,
        v.longitude,
        v.daily_rate,
        v.image_path,
        v.description,

        (
            SELECT MAX(b.dropoff_date)
            FROM bookings b
            WHERE b.vehicle_id = v.id
              AND b.status IN ('pending', 'confirmed')
              AND b.pickup_date <= CURRENT_DATE()
              AND b.dropoff_date > CURRENT_DATE()
        ) AS booked_until,

        CASE
            WHEN EXISTS (
                SELECT 1
                FROM bookings b
                WHERE b.vehicle_id = v.id
                  AND b.status IN ('pending', 'confirmed')
                  AND b.pickup_date <= CURRENT_DATE()
                  AND b.dropoff_date > CURRENT_DATE()
            )
            THEN 1
            ELSE 0
        END AS is_booked

    FROM vehicles v

    WHERE " . implode(' AND ', $where) . "

    ORDER BY v.created_at DESC
";

$stmt = $pdo->prepare($sql);
$stmt->execute($params);

$vehicles = $stmt->fetchAll(PDO::FETCH_ASSOC);

json_response([
    'success' => true,
    'vehicles' => $vehicles
]);