<?php

$frontendUrl = env('FRONTEND_URL', 'http://localhost:3000');
$frontendPort = env('FRONTEND_PORT', '3000');
$siteUrl = env('SITE_URL', 'http://localhost:3001');
$sitePort = env('SITE_PORT', '3001');
$serverPort = env('SERVER_PORT', '8000');

return [

    'paths' => ['api/*', 'sanctum/csrf-cookie', 'login', 'logout'],

    'allowed_methods' => ['*'],

    'allowed_origins' => array_values(array_filter(array_unique([
        $frontendUrl,
        $siteUrl,
        "http://localhost:{$frontendPort}",
        "http://127.0.0.1:{$frontendPort}",
        "http://localhost:{$sitePort}",
        "http://127.0.0.1:{$sitePort}",
        "http://localhost:{$serverPort}",
        "http://127.0.0.1:{$serverPort}",
    ]))),

    'allowed_origins_patterns' => [
        '/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/',
    ],

    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    'max_age' => 0,

    'supports_credentials' => true,

];
