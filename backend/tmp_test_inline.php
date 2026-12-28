$content = \App\Models\Content::first();
echo 'Slug: ' . $content->slug . PHP_EOL;

$comment = \App\Models\Comment::create([
    'content_id' => $content->id,
    'body' => 'Test comment',
    'author_name' => 'Test User',
    'author_email' => 'test@example.com',
    'status' => 'pending'
]);
echo 'Comment ID: ' . $comment->id . PHP_EOL;

$request = Illuminate\Http\Request::create('/api/articles/' . $content->slug . '/comments', 'GET');
$controller = app(\App\Http\Controllers\Api\PublicCommentController::class);
$moderationService = app(\App\Services\AiModerationService::class);
$controller = new \App\Http\Controllers\Api\PublicCommentController($moderationService);

$response = $controller->index($request, $content->slug);
$data = $response->getData(true);
$found = collect($data['data'])->firstWhere('id', $comment->id);
echo 'Visible without auth: ' . ($found ? 'YES' : 'NO') . PHP_EOL;

$user = \App\Models\User::firstOrCreate(['email' => 'test@example.com'], ['name' => 'Test', 'password' => bcrypt('x')]);
$token = $user->createToken('test')->plainTextToken;

$request = Illuminate\Http\Request::create('/api/articles/' . $content->slug . '/comments', 'GET');
$request->headers->set('Authorization', 'Bearer ' . $token);
$response = $controller->index($request, $content->slug);
$data = $response->getData(true);
$found = collect($data['data'])->firstWhere('id', $comment->id);
echo 'Visible with auth: ' . ($found ? 'YES' : 'NO') . PHP_EOL;
echo 'Cache-Control: ' . $response->headers->get('Cache-Control') . PHP_EOL;

$comment->delete();
$user->tokens()->delete();
$user->delete();
echo 'Cleanup done' . PHP_EOL;