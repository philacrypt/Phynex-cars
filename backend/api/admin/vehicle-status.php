<?php
require_once __DIR__ . '/../_init.php';
require_method('POST'); csrf_check(); require_role(['admin']);
$data = input_json();
$id = filter_var($data['vehicle_id'] ?? null, FILTER_VALIDATE_INT);
$status = $data['status'] ?? '';
if (!$id || !in_array($status,['approved','rejected'],true)) json_response(['success'=>false,'message'=>'Invalid vehicle or status.'],422);
$stmt = $pdo->prepare('UPDATE vehicles SET status=? WHERE id=?');
$stmt->execute([$status,$id]);
json_response(['success'=>true,'message'=>'Vehicle status updated.']);
