<?php
require_once __DIR__ . '/../_init.php';
$user = require_login();
if ($user['role'] === 'admin') {
    $stmt = $pdo->query("SELECT b.*,u.name AS customer_name,v.make,v.model FROM bookings b JOIN users u ON u.id=b.customer_id JOIN vehicles v ON v.id=b.vehicle_id ORDER BY b.created_at DESC");
    $rows = $stmt->fetchAll();
} elseif ($user['role'] === 'owner') {
    $stmt = $pdo->prepare("SELECT b.*,u.name AS customer_name,v.make,v.model FROM bookings b JOIN users u ON u.id=b.customer_id JOIN vehicles v ON v.id=b.vehicle_id WHERE v.owner_id=? ORDER BY b.created_at DESC");
    $stmt->execute([$user['id']]); $rows = $stmt->fetchAll();
} else {
    $stmt = $pdo->prepare("SELECT b.*,v.make,v.model,v.location FROM bookings b JOIN vehicles v ON v.id=b.vehicle_id WHERE b.customer_id=? ORDER BY b.created_at DESC");
    $stmt->execute([$user['id']]); $rows = $stmt->fetchAll();
}
json_response(['success'=>true,'bookings'=>$rows]);
