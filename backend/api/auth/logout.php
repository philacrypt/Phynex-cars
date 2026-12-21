<?php
require_once __DIR__ . '/../_init.php';
require_method('POST');
csrf_check();
$_SESSION = [];
if (ini_get('session.use_cookies')) {
    $p = session_get_cookie_params();
    setcookie(session_name(), '', time()-42000, $p['path'], '', $p['secure'], $p['httponly']);
}
session_destroy();
json_response(['success'=>true,'message'=>'You have been signed out.']);
