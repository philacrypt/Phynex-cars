<?php
require_once __DIR__ . '/../_init.php';
$id = filter_input(INPUT_GET, 'id', FILTER_VALIDATE_INT);
if (!$id) json_response(['success'=>false,'message'=>'A valid vehicle ID is required.'], 422);
$stmt = $pdo->prepare("SELECT id,make,model,year,vehicle_type,service_type,location,daily_rate,image_path,description FROM vehicles WHERE id=? AND status='approved'");
$stmt->execute([$id]);
$vehicle = $stmt->fetch();
if (!$vehicle) json_response(['success'=>false,'message'=>'Vehicle not found or not available.'], 404);
json_response(['success'=>true,'vehicle'=>$vehicle]);
