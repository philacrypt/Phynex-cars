<?php
require_once __DIR__ . '/../_init.php';
require_method('POST');
csrf_check();
$user = require_login();
$data = input_json();
$vehicleId = filter_var($data['vehicle_id'] ?? null, FILTER_VALIDATE_INT);
$pickup = trim((string)($data['pickup_date'] ?? ''));
$dropoff = trim((string)($data['dropoff_date'] ?? ''));
$location = trim((string)($data['pickup_location'] ?? ''));
$pickupTime = trim((string)($data['pickup_time'] ?? ''));
$validDate = fn($d) => (bool)preg_match('/^\d{4}-\d{2}-\d{2}$/', $d) && strtotime($d) !== false;
if (!$vehicleId || !$validDate($pickup) || !$validDate($dropoff) || $dropoff <= $pickup || !$location) {
    json_response(['success'=>false,'message'=>'Choose a vehicle, location and valid rental dates.'], 422);
}
$start = new DateTimeImmutable($pickup);
$end = new DateTimeImmutable($dropoff);
$today = new DateTimeImmutable('today');
if ($start < $today) json_response(['success'=>false,'message'=>'Pick-up date cannot be in the past.'], 422);
$vehicleStmt = $pdo->prepare("SELECT id,daily_rate FROM vehicles WHERE id=? AND status='approved'");
$vehicleStmt->execute([$vehicleId]);
$vehicle = $vehicleStmt->fetch();
if (!$vehicle) json_response(['success'=>false,'message'=>'This vehicle is not available for booking.'], 404);

$pdo->beginTransaction();
try {
    $overlap = $pdo->prepare("SELECT id FROM bookings WHERE vehicle_id=? AND status IN ('pending','confirmed') AND pickup_date < ? AND dropoff_date > ? FOR UPDATE");
    $overlap->execute([$vehicleId,$dropoff,$pickup]);
    if ($overlap->fetch()) {
        $pdo->rollBack();
        json_response(['success'=>false,'message'=>'This vehicle already has a booking during those dates. Please choose different dates.'], 409);
    }
    $days = (int)$start->diff($end)->days;
    $total = $days * (float)$vehicle['daily_rate'];
    $insert = $pdo->prepare("INSERT INTO bookings (customer_id,vehicle_id,pickup_date,dropoff_date,pickup_location,pickup_time,days,total_amount,status) VALUES (?,?,?,?,?,?,?,?,'pending')");
    $insert->execute([$user['id'],$vehicleId,$pickup,$dropoff,$location,$pickupTime ?: null,$days,$total]);
    $bookingId = (int)$pdo->lastInsertId();
    $pdo->commit();
    json_response(['success'=>true,'message'=>'Booking request submitted. It is awaiting confirmation.','booking_id'=>$bookingId,'days'=>$days,'total_amount'=>$total], 201);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    json_response(['success'=>false,'message'=>'Could not create booking. Please try again.'], 500);
}
