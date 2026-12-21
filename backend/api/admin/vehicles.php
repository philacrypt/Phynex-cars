<?php
require_once __DIR__ . '/../_init.php';
require_role(['admin']);
$stmt = $pdo->query("SELECT v.*,u.name AS owner_name FROM vehicles v JOIN users u ON u.id=v.owner_id ORDER BY v.created_at DESC");
json_response(['success'=>true,'vehicles'=>$stmt->fetchAll()]);
