<?php

require_once __DIR__ . '/../_init.php';

require_method('POST');
csrf_check();

$data = input_json();

/* =========================================
   GET LOGIN DETAILS
========================================= */

$email = strtolower(trim((string)($data['email'] ?? '')));
$password = (string)($data['password'] ?? '');

/* =========================================
   VALIDATE INPUT
========================================= */

if (
    !filter_var($email, FILTER_VALIDATE_EMAIL) ||
    $password === ''
) {

    json_response([
        'success' => false,
        'message' => 'Enter a valid email address and password.'
    ], 422);

}

/* =========================================
   FIND ACTIVE USER
========================================= */

$stmt = $pdo->prepare(
    'SELECT id, name, email, phone, password_hash, role
     FROM users
     WHERE email = ?
     AND status = "active"
     LIMIT 1'
);

$stmt->execute([$email]);

$user = $stmt->fetch();

/* =========================================
   VERIFY PASSWORD
========================================= */

if (
    !$user ||
    !password_verify($password, $user['password_hash'])
) {

    json_response([
        'success' => false,
        'message' => 'Email or password is incorrect.'
    ], 401);

}

/* =========================================
   VERIFY ACCOUNT ROLE
========================================= */

$allowedRoles = [
    'customer',
    'owner',
    'admin'
];

if (!in_array($user['role'], $allowedRoles, true)) {

    json_response([
        'success' => false,
        'message' => 'Your account role is invalid. Please contact support.'
    ], 403);

}

/* =========================================
   CREATE SESSION
========================================= */

session_regenerate_id(true);

unset($user['password_hash']);

$_SESSION['user'] = $user;

/* =========================================
   RETURN USER INFORMATION
========================================= */

json_response([
    'success' => true,
    'message' => 'Signed in successfully.',
    'user' => $_SESSION['user'],
    'csrf' => csrf_token()
]);