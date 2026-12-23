<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

$isHttps = !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off';

session_set_cookie_params([
    'lifetime' => 0,
    'path' => '/',
    'secure' => $isHttps,
    'httponly' => true,
    'samesite' => 'Lax'
]);

if (session_status() !== PHP_SESSION_ACTIVE) {
    session_start();
}

require_once __DIR__ . '/../config/database.php';

function json_response(array $data, int $status = 200): never {
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_SLASHES);
    exit;
}

function input_json(): array {
    $raw = file_get_contents('php://input');
    $data = json_decode($raw ?: '{}', true);
    return is_array($data) ? $data : [];
}

function require_method(string $method): void {
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== $method) {
        header('Allow: ' . $method);
        json_response([
            'success' => false,
            'message' => 'Method not allowed.'
        ], 405);
    }
}

function require_login(): array {
    if (empty($_SESSION['user'])) {
        json_response([
            'success' => false,
            'message' => 'Please sign in first.'
        ], 401);
    }

    return $_SESSION['user'];
}

function require_role(array $roles): array {
    $user = require_login();

    if (!in_array($user['role'], $roles, true)) {
        json_response([
            'success' => false,
            'message' => 'You are not allowed to perform this action.'
        ], 403);
    }

    return $user;
}

function csrf_check(): void {
    $token = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';

    if (
        empty($_SESSION['csrf']) ||
        !hash_equals($_SESSION['csrf'], $token)
    ) {
        json_response([
            'success' => false,
            'message' => 'Security token expired. Refresh the page and try again.'
        ], 419);
    }
}

function csrf_token(): string {
    if (empty($_SESSION['csrf'])) {
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
    }

    return $_SESSION['csrf'];
}