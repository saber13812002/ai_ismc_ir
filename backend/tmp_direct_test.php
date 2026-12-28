<?php

// Direct test script to verify comment system fixes
require __DIR__ . '/vendor/autoload.php';
$app = require_once __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Http\Kernel::class);

echo "=== Comment System Direct Test ===\n\n";

// Get a content slug
$content = \App\Models\Content::first();
if (!$content) {
    echo "ERROR: No content found\n";
    exit(1);
}

$slug = $content->slug;
echo "1. Using article slug: $slug\n\n";

// Test 1: Create comment
echo "2. Creating test comment...\n";
$response = $kernel->handle(
    $request = Illuminate\Http\Request::create("/api/articles/{$slug}/comments", 'POST', [
        'body' => 'Direct test comment',
        'author_name' => 'Direct Test',
        'author_email' => 'direct@test.com'
    ])
);

$data = json_decode($response->getContent(), true);
$commentId = $data['data']['id'] ?? null;
$status = $data['data']['status'] ?? null;

if (!$commentId || $status !== 'pending') {
    echo "ERROR: Comment creation failed or wrong status\n";
    var_dump($data);
    exit(1);
}

echo "   ✓ Comment created (ID: $commentId, Status: $status)\n\n";

// Test 2: GET without auth (should not see pending)
echo "3. Testing GET without authentication...\n";
$response = $kernel->handle(
    $request = Illuminate\Http\Request::get("/api/articles/{$slug}/comments")
);

$data = json_decode($response->getContent(), true);
$comments = $data['data'] ?? [];
$found = false;
foreach ($comments as $c) {
    if ($c['id'] == $commentId) {
        $found = true;
        break;
    }
}

if ($found) {
    echo "ERROR: Pending comment visible without auth\n";
    exit(1);
}
echo "   ✓ Pending comment correctly hidden without auth\n\n";

// Test 3: Create user and token
echo "4. Creating test user and token...\n";
$user = \App\Models\User::firstOrCreate(
    ['email' => 'direct-test@example.com'],
    ['name' => 'Direct Test User', 'password' => bcrypt('password')]
);
$token = $user->createToken('test')->plainTextToken;
echo "   ✓ Token created\n\n";

// Test 4: GET with auth (should see pending)
echo "5. Testing GET with authentication...\n";
$request = Illuminate\Http\Request::create("/api/articles/{$slug}/comments", 'GET');
$request->headers->set('Authorization', "Bearer $token");

$response = $kernel->handle($request);
$data = json_decode($response->getContent(), true);
$comments = $data['data'] ?? [];
$found = false;
foreach ($comments as $c) {
    if ($c['id'] == $commentId) {
        $found = true;
        break;
    }
}

if (!$found) {
    echo "ERROR: Pending comment not visible with auth\n";
    exit(1);
}
echo "   ✓ Pending comment visible with auth\n\n";

// Test 5: Check Cache-Control header
echo "6. Testing Cache-Control header...\n";
$cacheControl = $response->headers->get('Cache-Control');
if (strpos($cacheControl, 'no-store') === false) {
    echo "ERROR: Cache-Control header missing or incorrect: $cacheControl\n";
    exit(1);
}
echo "   ✓ Cache-Control header present: $cacheControl\n\n";

// Test 6: PATCH comment
echo "7. Testing PATCH (update)...\n";
$request = Illuminate\Http\Request::create("/api/articles/{$slug}/comments/{$commentId}", 'PATCH', [
    'body' => 'Updated direct test'
]);
$request->headers->set('Authorization', "Bearer $token");

$response = $kernel->handle($request);
$data = json_decode($response->getContent(), true);

if (($data['data']['body'] ?? '') !== 'Updated direct test') {
    echo "ERROR: PATCH failed\n";
    var_dump($data);
    exit(1);
}
echo "   ✓ Comment updated successfully\n\n";

// Test 7: DELETE comment
echo "8. Testing DELETE...\n";
$request = Illuminate\Http\Request::create("/api/articles/{$slug}/comments/{$commentId}", 'DELETE');
$request->headers->set('Authorization', "Bearer $token");

$response = $kernel->handle($request);
$data = json_decode($response->getContent(), true);

if (!isset($data['message']) || strpos($data['message'], 'deleted') === false) {
    echo "ERROR: DELETE failed\n";
    var_dump($data);
    exit(1);
}
echo "   ✓ Comment deleted successfully\n\n";

// Cleanup
echo "9. Cleaning up test user...\n";
$user->tokens()->delete();
$user->delete();
echo "   ✓ Cleanup complete\n\n";

echo "=== ALL TESTS PASSED ===\n";