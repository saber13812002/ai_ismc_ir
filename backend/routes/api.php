<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\CommentController;
use App\Http\Controllers\Api\ContentController;
use App\Http\Controllers\Api\MenuItemController;
use App\Http\Controllers\Api\PublicCommentController;
use App\Http\Controllers\Api\PublicController;
use App\Http\Controllers\Api\PublicServiceController;
use App\Http\Controllers\Api\SecuritySettingController;
use App\Http\Controllers\Api\ServiceController;
use App\Http\Controllers\Api\ServiceSectionController;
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
        Route::post('change-password', [AuthController::class, 'changePassword']);
        Route::get('two-factor/status', [AuthController::class, 'twoFactorStatus']);
        Route::post('two-factor/enable', [AuthController::class, 'enableTwoFactor']);
        Route::post('two-factor/confirm', [AuthController::class, 'confirmTwoFactor'])->middleware('throttle:2fa');
        Route::post('two-factor/disable', [AuthController::class, 'disableTwoFactor'])->middleware('throttle:2fa');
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
    Route::get('categories', [PublicController::class, 'allCategories']);
    Route::get('categories/{slug}', [PublicController::class, 'categoryBySlug']);
    Route::get('tags/{slug}', [PublicController::class, 'tagBySlug']);
    Route::get('pages', [PublicController::class, 'publishedPages']);
    Route::get('pages/{slug}', [PublicController::class, 'pageBySlug']);
    Route::get('services-page-data', [PublicServiceController::class, 'pageData']);
    Route::get('services', [ServiceController::class, 'index']);
    Route::get('services/{slug}', [ServiceController::class, 'show']);
    Route::get('contents/{slug}/comments', [PublicCommentController::class, 'index']);
    Route::post('contents/{slug}/comments', [PublicCommentController::class, 'store']);
    Route::post('contents/{slug}/comments/{commentId}/like', [PublicCommentController::class, 'like']);
});

// Public v1 contract for external consumers; preserves existing /public routes.
Route::prefix('v1')->group(function () {
    Route::get('home', [PublicController::class, 'homeV1']);
    Route::get('articles', [PublicController::class, 'publishedArticles']);
    Route::get('articles/{slug}', [PublicController::class, 'showPublished']);
    Route::post('articles/{slug}/view', [PublicController::class, 'trackView']);
    Route::post('articles/{slug}/react', [PublicController::class, 'react']);
    Route::get('articles/{slug}/comments', [PublicCommentController::class, 'index']);
    Route::post('articles/{slug}/comments', [PublicCommentController::class, 'store']);
    Route::get('categories/{slug}', [PublicController::class, 'categoryArchiveV1']);
    Route::get('dossiers/{slug}', [PublicController::class, 'dossierBySlug']);
    Route::get('tags/{slug}', [PublicController::class, 'tagArchiveV1']);
    Route::get('search', [PublicController::class, 'searchV1']);
    Route::get('pages/{slug}', [PublicController::class, 'pageBySlug']);
    Route::get('services-page-data', [PublicServiceController::class, 'pageData']);
    Route::get('services', [ServiceController::class, 'index']);
    Route::get('services/{slug}', [ServiceController::class, 'show']);
});

// === مسیرهای عمومی خدمات ===
Route::prefix('services')->group(function () {
    Route::get('/', [ServiceController::class, 'index']);
    Route::get('/{slug}', [ServiceController::class, 'show']);
});

//optimized endpoint for SSR - returns both services and sections
Route::get('services-page-data', [PublicServiceController::class, 'pageData']);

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
        Route::get('security-settings', [SecuritySettingController::class, 'show']);
        Route::put('security-settings', [SecuritySettingController::class, 'update']);
        Route::get('comments', [CommentController::class, 'index']);
        Route::get('comments/stats', [CommentController::class, 'stats']);
        Route::post('comments/{id}/approve', [CommentController::class, 'approve']);
        Route::delete('comments/{id}', [CommentController::class, 'reject']);
        Route::post('comments/{id}/editorial-reply', [CommentController::class, 'createEditorial']);
        Route::put('comments/{id}', [CommentController::class, 'edit']);
        Route::post('comments/approve-all', [CommentController::class, 'approveAll']);
        Route::post('comments/reject-all', [CommentController::class, 'rejectAll']);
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
        Route::post('uploads/attachment', [UploadController::class, 'storeAttachment'])->middleware('throttle:upload');
        Route::delete('uploads/attachment', [UploadController::class, 'destroyAttachment']);
        Route::post('uploads/media', [UploadController::class, 'storeMedia'])->middleware('throttle:upload');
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

    // مدیریت خدمات - فقط مدیر
    Route::middleware('role:مدیر')->group(function () {
        Route::apiResource('services', ServiceController::class);
        Route::post('services/reorder', [ServiceController::class, 'reorder']);
    });

    // مدیریت بخش‌های خدمات - فقط مدیر
    Route::middleware('role:مدیر')->group(function () {
        Route::get('service-sections', [ServiceSectionController::class, 'index']);
        Route::post('service-sections', [ServiceSectionController::class, 'store']);
        Route::get('service-sections/{id}', [ServiceSectionController::class, 'show']);
        Route::put('service-sections/{id}', [ServiceSectionController::class, 'update']);
        Route::patch('service-sections/{id}', [ServiceSectionController::class, 'update']);
        Route::delete('service-sections/{id}', [ServiceSectionController::class, 'destroy']);
    });
});
