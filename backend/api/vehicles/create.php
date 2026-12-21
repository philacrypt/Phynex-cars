<?php
require_once __DIR__ . '/../_init.php';
require_method('POST');
csrf_check();
$user = require_role(['owner','admin']);
$data = input_json();
$make = trim((string)($data['make'] ?? ''));
$model = trim((string)($data['model'] ?? ''));
$year = filter_var($data['year'] ?? null, FILTER_VALIDATE_INT);
$type = trim((string)($data['vehicle_type'] ?? ''));
$service = trim((string)($data['service_type'] ?? ''));
$location = trim((string)($data['location'] ?? ''));
$rate = filter_var($data['daily_rate'] ?? null, FILTER_VALIDATE_FLOAT);
$description = trim((string)($data['description'] ?? ''));
$allowedTypes = ['sedan','suv','luxury','van','pickup','hatchback'];
$allowedServices = ['self_drive','chauffeur'];
if (!$make || !$model || !$year || $year < 1950 || $year > ((int)date('Y') + 1) ||
    !in_array($type,$allowedTypes,true) || !in_array($service,$allowedServices,true) ||
    !$location || $rate === false || $rate <= 0) {
    json_response(['success'=>false,'message'=>'Complete all required vehicle fields with valid values.'], 422);
}
$stmt = $pdo->prepare("INSERT INTO vehicles (owner_id,make,model,year,vehicle_type,service_type,location,daily_rate,description,status) VALUES (?,?,?,?,?,?,?,?,?,'pending')");
$stmt->execute([$user['id'],$make,$model,$year,$type,$service,$location,$rate,$description]);
json_response(['success'=>true,'message'=>'Vehicle submitted for administrator review.','vehicle_id'=>(int)$pdo->lastInsertId()], 201);
