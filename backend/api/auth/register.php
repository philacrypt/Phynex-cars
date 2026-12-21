<?php
require_once __DIR__ . '/../_init.php';
require_method('POST');
csrf_check();
$data = input_json();
$name = trim((string)($data['name'] ?? ''));
$email = strtolower(trim((string)($data['email'] ?? '')));
$phone = trim((string)($data['phone'] ?? ''));
$password = (string)($data['password'] ?? '');

if ($name === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($password) < 8) {
    json_response(['success'=>false,'message'=>'Enter your name, a valid email and a password of at least 8 characters.'], 422);
}
if (strlen($name) > 120 || strlen($email) > 190 || strlen($phone) > 30) {
    json_response(['success'=>false,'message'=>'One or more fields are too long.'], 422);
}
$check = $pdo->prepare('SELECT id FROM users WHERE email = ?');
$check->execute([$email]);
if ($check->fetch()) json_response(['success'=>false,'message'=>'An account with this email already exists.'], 409);

$hash = password_hash($password, PASSWORD_DEFAULT);
$stmt = $pdo->prepare("INSERT INTO users (name,email,phone,password_hash,role) VALUES (?,?,?,?, 'customer')");
$stmt->execute([$name,$email,$phone,$hash]);
$id = (int)$pdo->lastInsertId();
session_regenerate_id(true);
$_SESSION['user'] = ['id'=>$id,'name'=>$name,'email'=>$email,'role'=>'customer'];
json_response(['success'=>true,'message'=>'Your account has been created.','user'=>$_SESSION['user'],'csrf'=>csrf_token()], 201);
