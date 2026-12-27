<?php

use App\Models\Content;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('welcome');
});

// Short link redirect: /p/{id} -> /articles/{slug}
Route::get('/p/{id}', function ($id) {
    $content = Content::published()
        ->where('id', $id)
        ->whereNotNull('published_at')
        ->where('type', '!=', 'صفحه')
        ->first();

    if ($content) {
        return redirect()->away(url("/articles/{$content->slug}"), 302);
    }

    // If not found or not published, redirect to homepage
    return redirect()->away(url('/'), 302);
})->where('id', '[0-9]+');
