<?php
require_once __DIR__ . '/../_init.php';
require_method('POST');
csrf_check();
$data = input_json();
$email = strtolower(trim((string)($data['email'] ?? '')));
$password = (string)($data['password'] ?? '');
$stmt = $pdo->prepare('SELECT id,name,email,password_hash,role FROM users WHERE email = ? AND status = "active" LIMIT 1');
$stmt->execute([$email]);
$user = $stmt->fetch();
if (!$user || !password_verify($password, $user['password_hash'])) {
    json_response(['success'=>false,'message'=>'Email or password is incorrect.'], 401);
}
session_regenerate_id(true);
unset($user['password_hash']);
$_SESSION['user'] = $user;
json_response(['success'=>true,'message'=>'Signed in successfully.','user'=>$user,'csrf'=>csrf_token()]);
