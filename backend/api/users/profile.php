<?php
require_once __DIR__ . '/../_init.php';
$user = require_login();
$stmt = $pdo->prepare('SELECT id,name,email,phone,role,created_at FROM users WHERE id=?');
$stmt->execute([$user['id']]);
json_response(['success'=>true,'user'=>$stmt->fetch()]);
