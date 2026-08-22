<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\ContentController;
use App\Http\Controllers\Api\MenuItemController;
use App\Http\Controllers\Api\PublicController;
use App\Http\Controllers\Api\SiteSettingController;
use App\Http\Controllers\Api\TagController;
use App\Http\Controllers\Api\UploadController;
use App\Http\Controllers\Api\UserController;
use Illuminate\Support\Facades\Route;

// مسیرهای احراز هویت
Route::prefix('auth')->group(function () {
    // endpointهای حساس: محدودیت نرخ اختصاصی با پیغام فارسی
    Route::post('login', [AuthController::class, 'login'])->middleware('throttle:login');
    Route::post('verify-two-factor', [AuthController::class, 'verifyTwoFactor'])->middleware('throttle:2fa');
    Route::middleware('auth:sanctum')->group(function () {
        Route::get('me', [AuthController::class, 'me']);
        Route::post('logout', [AuthController::class, 'logout']);
        Route::post('two-factor', [AuthController::class, 'toggleTwoFactor']);
        Route::get('sessions', [AuthController::class, 'sessions']);
        Route::delete('sessions/{tokenId}', [AuthController::class, 'revokeSession']);
        Route::post('sessions/revoke-others', [AuthController::class, 'revokeOtherSessions']);
    });
});

// === مسیرهای عمومی (بدون احراز هویت) ===
// سایت عمومی - فقط محتواهای منتشر شده
Route::prefix('public')->group(function () {
    Route::get('contents', [PublicController::class, 'publishedContents']);
    Route::get('contents/{slug}', [PublicController::class, 'showPublished']);
    Route::post('contents/{slug}/view', [PublicController::class, 'trackView']);
    Route::get('settings', [PublicController::class, 'settings']);
    Route::get('menus', [PublicController::class, 'menus']);
    Route::get('categories/{slug}', [PublicController::class, 'categoryBySlug']);
    Route::get('pages', [PublicController::class, 'publishedPages']);
    Route::get('pages/{slug}', [PublicController::class, 'pageBySlug']);
});

// مسیرهای عمومی مدیریت (برای پنل ادمین)
Route::get('contents', [ContentController::class, 'index']);
Route::get('contents/{content}', [ContentController::class, 'show']);
Route::get('categories', [CategoryController::class, 'index']);
Route::get('categories/{category}', [CategoryController::class, 'show']);
Route::get('tags', [TagController::class, 'index']);
Route::get('tags/{tag}', [TagController::class, 'show']);

// مسیرهای محافظت‌شده
Route::middleware('auth:sanctum')->group(function () {
    // مدیریت کاربران - فقط مدیر
    Route::middleware('role:مدیر')->group(function () {
        Route::apiResource('users', UserController::class);
        Route::get('settings', [SiteSettingController::class, 'show']);
        Route::put('settings', [SiteSettingController::class, 'update']);
        Route::get('analytics', [PublicController::class, 'analytics']);
    });

    // مدیریت منوها - مدیر/ویراستار
    Route::middleware('role:مدیر|ویراستار')->group(function () {
        Route::apiResource('menus', MenuItemController::class);
    });

    // مدیریت دسته‌بندی - مدیر/ویراستار
    Route::middleware('role:مدیر|ویراستار')->group(function () {
        Route::post('categories', [CategoryController::class, 'store']);
        Route::put('categories/{category}', [CategoryController::class, 'update']);
        Route::patch('categories/{category}', [CategoryController::class, 'update']);
        Route::delete('categories/{category}', [CategoryController::class, 'destroy']);
    });

    // مدیریت کلیدواژه - مدیر/ویراستار
    Route::middleware('role:مدیر|ویراستار')->group(function () {
        Route::post('tags', [TagController::class, 'store']);
        Route::put('tags/{tag}', [TagController::class, 'update']);
        Route::patch('tags/{tag}', [TagController::class, 'update']);
        Route::delete('tags/{tag}', [TagController::class, 'destroy']);
    });

    // آپلود تصویر کاور - مدیر/ویراستار/نویسنده
    Route::middleware('role:مدیر|ویراستار|نویسنده')->group(function () {
        Route::post('uploads/cover', [UploadController::class, 'storeCover'])->middleware('throttle:upload');
        Route::delete('uploads/cover', [UploadController::class, 'destroyCover']);
    });

    // مدیریت محتوا - مدیر/ویراستار/نویسنده
    Route::middleware('role:مدیر|ویراستار|نویسنده')->group(function () {
        Route::post('contents', [ContentController::class, 'store']);
        Route::put('contents/{content}', [ContentController::class, 'update']);
        Route::patch('contents/{content}', [ContentController::class, 'update']);
        Route::delete('contents/{content}', [ContentController::class, 'destroy']);
        Route::post('contents/{content}/submit', [ContentController::class, 'submitForReview']);
        Route::get('contents/{content}/versions', [ContentController::class, 'versions']);
    });

    // بررسی و انتشار محتوا - فقط مدیر/ویراستار
    Route::middleware('role:مدیر|ویراستار')->group(function () {
        Route::post('contents/{content}/publish', [ContentController::class, 'publish']);
        Route::post('contents/{content}/reject', [ContentController::class, 'reject']);
    });
});
