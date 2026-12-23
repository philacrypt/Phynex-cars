<?php
require_once __DIR__ . '/../_init.php';

require_method('POST');
csrf_check();

$user = require_role(['owner', 'admin']);

$make = trim((string)($_POST['make'] ?? ''));
$model = trim((string)($_POST['model'] ?? ''));
$year = filter_var($_POST['year'] ?? null, FILTER_VALIDATE_INT);
$type = trim((string)($_POST['vehicle_type'] ?? ''));
$service = trim((string)($_POST['service_type'] ?? ''));
$location = trim((string)($_POST['location'] ?? ''));
$rate = filter_var($_POST['daily_rate'] ?? null, FILTER_VALIDATE_FLOAT);
$description = trim((string)($_POST['description'] ?? ''));

// Map coordinates
$latitude = filter_var($_POST['latitude'] ?? null, FILTER_VALIDATE_FLOAT);
$longitude = filter_var($_POST['longitude'] ?? null, FILTER_VALIDATE_FLOAT);

$allowedTypes = ['sedan', 'suv', 'luxury', 'van', 'pickup', 'hatchback'];
$allowedServices = ['self_drive', 'chauffeur'];

if (
    !$make || !$model || !$year ||
    $year < 1950 || $year > ((int)date('Y') + 1) ||
    !in_array($type, $allowedTypes, true) ||
    !in_array($service, $allowedServices, true) ||
    !$location || $rate === false || $rate <= 0
) {
    json_response([
        'success' => false,
        'message' => 'Complete all required vehicle fields with valid values.'
    ], 422);
}

// Validate map coordinates
if (
    $latitude === false ||
    $longitude === false ||
    $latitude === null ||
    $longitude === null ||
    $latitude < -90 || $latitude > 90 ||
    $longitude < -180 || $longitude > 180
) {
    json_response([
        'success' => false,
        'message' => 'Please select a valid vehicle location on the map.'
    ], 422);
}

// Check uploaded image
if (
    !isset($_FILES['vehicle_image']) ||
    $_FILES['vehicle_image']['error'] !== UPLOAD_ERR_OK
) {
    json_response([
        'success' => false,
        'message' => 'Please select a vehicle photo.'
    ], 422);
}

$image = $_FILES['vehicle_image'];

if ($image['size'] > 5 * 1024 * 1024) {
    json_response([
        'success' => false,
        'message' => 'The image must not exceed 5 MB.'
    ], 422);
}

$finfo = new finfo(FILEINFO_MIME_TYPE);
$mime = $finfo->file($image['tmp_name']);

$allowedImages = [
    'image/jpeg' => 'jpg',
    'image/png' => 'png',
    'image/webp' => 'webp'
];

if (!isset($allowedImages[$mime])) {
    json_response([
        'success' => false,
        'message' => 'Only JPG, PNG and WEBP images are allowed.'
    ], 422);
}

// Create upload folder
$uploadDirectory = dirname(__DIR__, 2) . '/uploads/vehicles/';

if (!is_dir($uploadDirectory)) {
    mkdir($uploadDirectory, 0755, true);
}

// Generate a unique filename
$filename = bin2hex(random_bytes(16)) . '.' . $allowedImages[$mime];
$destination = $uploadDirectory . $filename;

if (!move_uploaded_file($image['tmp_name'], $destination)) {
    json_response([
        'success' => false,
        'message' => 'Could not save the vehicle photo.'
    ], 500);
}

$imagePath = 'uploads/vehicles/' . $filename;

try {
    $stmt = $pdo->prepare(
        "INSERT INTO vehicles
        (
            owner_id,
            make,
            model,
            year,
            vehicle_type,
            service_type,
            location,
            latitude,
            longitude,
            daily_rate,
            description,
            image_path,
            status
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')"
    );

    $stmt->execute([
        $user['id'],
        $make,
        $model,
        $year,
        $type,
        $service,
        $location,
        $latitude,
        $longitude,
        $rate,
        $description,
        $imagePath
    ]);

    json_response([
        'success' => true,
        'message' => 'Vehicle and photo submitted for administrator review.',
        'vehicle_id' => (int)$pdo->lastInsertId(),
        'image_path' => $imagePath
    ], 201);

} catch (Throwable $e) {
    if (is_file($destination)) {
        unlink($destination);
    }

    json_response([
        'success' => false,
        'message' => 'Could not save the vehicle. Please try again.'
    ], 500);
}