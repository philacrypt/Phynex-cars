<?php
require_once __DIR__ . '/../_init.php';

$user = require_login();

$stmt = $pdo->prepare("
    SELECT id, booking_id, title, message, is_read, created_at
    FROM notifications
    WHERE user_id = ?
    ORDER BY created_at DESC
    LIMIT 50
");

$stmt->execute([$user['id']]);

$notifications = $stmt->fetchAll(PDO::FETCH_ASSOC);

$countStmt = $pdo->prepare("
    SELECT COUNT(*)
    FROM notifications
    WHERE user_id = ? AND is_read = 0
");

$countStmt->execute([$user['id']]);

json_response([
    'success' => true,
    'notifications' => $notifications,
    'unread_count' => (int)$countStmt->fetchColumn()
]);