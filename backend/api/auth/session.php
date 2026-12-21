<?php
require_once __DIR__ . '/../_init.php';
json_response(['success'=>true,'user'=>$_SESSION['user'] ?? null,'csrf'=>csrf_token()]);
