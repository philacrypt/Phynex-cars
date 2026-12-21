<?php
declare(strict_types=1);

require_once __DIR__ . '/../_init.php';

require_method('GET');
require_role(['admin']);

try {
    $search = trim((string)($_GET['search'] ?? ''));

    $sql = "
        SELECT
            id,
            name,
            email,
            phone,
            role,
            status,
            created_at
        FROM users
    ";

    $params = [];

    if ($search !== '') {
        $sql .= "
            WHERE name LIKE ?
            OR email LIKE ?
            OR phone LIKE ?
        ";

        $term = '%' . $search . '%';
        $params = [$term, $term, $term];
    }

    $sql .= " ORDER BY created_at DESC LIMIT 500";

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);

    json_response([
        'success' => true,
        'users' => $stmt->fetchAll()
    ]);

} catch (PDOException $e) {

    json_response([
        'success' => false,
        'message' => 'Unable to retrieve registered users.'
    ], 500);

}