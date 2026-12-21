<?php
declare(strict_types=1);

require_once __DIR__ . '/../_init.php';

require_method('POST');
csrf_check();

$admin = require_role(['admin']);

$data = input_json();

$id = filter_var(
    $data['user_id'] ?? null,
    FILTER_VALIDATE_INT
);

$status = $data['status'] ?? '';

if (!$id || !in_array($status, ['active', 'suspended'], true)) {
    json_response([
        'success' => false,
        'message' => 'Invalid user or account status.'
    ], 422);
}

// An administrator cannot suspend their own account.
if ((int)$admin['id'] === (int)$id) {
    json_response([
        'success' => false,
        'message' => 'You cannot change your own account status.'
    ], 403);
}

try {

    $stmt = $pdo->prepare(
        "SELECT id, role FROM users WHERE id = ? LIMIT 1"
    );

    $stmt->execute([$id]);
    $user = $stmt->fetch();

    if (!$user) {
        json_response([
            'success' => false,
            'message' => 'User not found.'
        ], 404);
    }

    // Protect administrator accounts from this operation.
    if ($user['role'] === 'admin') {
        json_response([
            'success' => false,
            'message' => 'Administrator accounts cannot be changed here.'
        ], 403);
    }

    $update = $pdo->prepare(
        "UPDATE users SET status = ? WHERE id = ?"
    );

    $update->execute([$status, $id]);

    json_response([
        'success' => true,
        'message' => $status === 'suspended'
            ? 'User account suspended successfully.'
            : 'User account reactivated successfully.'
    ]);

} catch (PDOException $e) {

    json_response([
        'success' => false,
        'message' => 'Unable to update user account.'
    ], 500);

}