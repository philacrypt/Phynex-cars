<?php

require_once __DIR__ . '/../_init.php';

require_method('POST');
csrf_check();

$data = input_json();

/* =========================================
   GET REGISTRATION DETAILS
========================================= */

$name = trim((string)($data['name'] ?? ''));
$email = strtolower(trim((string)($data['email'] ?? '')));
$phone = trim((string)($data['phone'] ?? ''));
$password = (string)($data['password'] ?? '');
$role = strtolower(trim((string)($data['role'] ?? 'customer')));

/* =========================================
   VALIDATE INPUT
========================================= */

if (
    $name === '' ||
    !filter_var($email, FILTER_VALIDATE_EMAIL) ||
    strlen($password) < 8
) {
    json_response([
        'success' => false,
        'message' => 'Enter your name, a valid email and a password of at least 8 characters.'
    ], 422);
}

if (
    strlen($name) > 120 ||
    strlen($email) > 190 ||
    strlen($phone) > 30
) {
    json_response([
        'success' => false,
        'message' => 'One or more fields are too long.'
    ], 422);
}

/* =========================================
   ALLOW ONLY CUSTOMER OR OWNER
========================================= */

if (!in_array($role, ['customer', 'owner'], true)) {

    json_response([
        'success' => false,
        'message' => 'Please select a valid account type.'
    ], 422);

}

/* =========================================
   CHECK IF EMAIL ALREADY EXISTS
========================================= */

$check = $pdo->prepare(
    'SELECT id FROM users WHERE email = ?'
);

$check->execute([$email]);

if ($check->fetch()) {

    json_response([
        'success' => false,
        'message' => 'An account with this email already exists.'
    ], 409);

}

/* =========================================
   HASH PASSWORD
========================================= */

$hash = password_hash(
    $password,
    PASSWORD_DEFAULT
);

/* =========================================
   SAVE USER WITH SELECTED ROLE
========================================= */

$stmt = $pdo->prepare(
    'INSERT INTO users
    (name, email, phone, password_hash, role)
    VALUES (?, ?, ?, ?, ?)'
);

$stmt->execute([
    $name,
    $email,
    $phone,
    $hash,
    $role
]);

$id = (int)$pdo->lastInsertId();

/* =========================================
   CREATE LOGIN SESSION
========================================= */

session_regenerate_id(true);

$_SESSION['user'] = [
    'id' => $id,
    'name' => $name,
    'email' => $email,
    'role' => $role
];

/* =========================================
   RESPONSE
========================================= */

json_response([
    'success' => true,
    'message' => 'Your account has been created successfully.',
    'user' => $_SESSION['user'],
    'csrf' => csrf_token()
], 201);