<?php

use App\Http\Controllers\Api\AiProviderController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\AuthTraceController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\CommentController;
use App\Http\Controllers\Api\ContentController;
use App\Http\Controllers\Api\ContentReviewController;
use App\Http\Controllers\Api\ContentSuggestionController;
use App\Http\Controllers\Api\MenuItemController;
use App\Http\Controllers\Api\PublicCommentController;
use App\Http\Controllers\Api\PublicController;
use App\Http\Controllers\Api\NewsletterController;
use App\Http\Controllers\Api\PublicServiceController;
use App\Http\Controllers\Api\SecuritySettingController;
use App\Http\Controllers\Api\ServiceController;
use App\Http\Controllers\Api\ServiceContentLinkController;
use App\Http\Controllers\Api\ServiceSectionController;
use App\Http\Controllers\Api\SiteSettingController;
use App\Http\Controllers\Api\TagController;
use App\Http\Controllers\Api\UploadController;
use App\Http\Controllers\Api\UserController;
use App\Http\Controllers\Api\GoogleAuthController;
use Illuminate\Support\Facades\Route;

// Auth trace debugging endpoints (temporary — disable via AUTH_TRACE_ENABLED=false)
Route::prefix('_trace')->group(function () {
    Route::get('{tracePath}', [AuthTraceController::class, 'read']);
    Route::post('client', [AuthTraceController::class, 'clientEvent']);
});

// مسیرهای احراز هویت
Route::prefix('auth')->group(function () {
    // Google OAuth routes (public)
    Route::get('google/redirect', [GoogleAuthController::class, 'redirect']);
    Route::get('google/callback', [GoogleAuthController::class, 'callback']);
    Route::post('google/onetap', [GoogleAuthController::class, 'oneTap']);
    Route::get('google/exchange-code', [GoogleAuthController::class, 'exchangeCode']);

    // endpointهای حساس: محدودیت نرخ اختصاصی با پیغام فارسی
    Route::post('login', [AuthController::class, 'login'])->middleware('throttle:login');
    Route::post('verify-two-factor', [AuthController::class, 'verifyTwoFactor'])->middleware('throttle:2fa');
    Route::middleware('auth:sanctum')->group(function () {
        Route::get('me', [AuthController::class, 'me']);
        Route::get('profile', [AuthController::class, 'profile']);
        Route::put('profile', [AuthController::class, 'updateProfile']);
        Route::patch('profile', [AuthController::class, 'updateProfile']);
        Route::get('likes', [AuthController::class, 'userLikes']);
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

// === مسیر پیش‌نمایش (فقط برای کاربران احراز هویت‌شده) ===
Route::prefix('preview')->middleware('auth:sanctum')->group(function () {
    Route::get('contents/{slug}', [PublicController::class, 'preview']);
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
    Route::post('contents/{slug}/comments', [PublicCommentController::class, 'store'])->middleware('auth:sanctum');
    Route::post('contents/{slug}/comments/{commentId}/like', [PublicCommentController::class, 'like']);
    Route::get('short-link/{id}', [PublicController::class, 'shortLink']);
    Route::get('daily-pick', [PublicController::class, 'dailyPick']);
    Route::get('contents/{slug}/related-articles', [PublicController::class, 'relatedArticles']);

    // Newsleter subscription (public)
    Route::post('newsletter/subscribe', [NewsletterController::class, 'subscribe']);
});

// Public v1 contract for external consumers; preserves existing /public routes.
Route::prefix('v1')->group(function () {
    Route::get('home', [PublicController::class, 'homeV1']);
    Route::get('articles', [PublicController::class, 'publishedArticles']);
    Route::get('articles/{slug}', [PublicController::class, 'showPublished']);
    Route::post('articles/{slug}/view', [PublicController::class, 'trackView']);
    Route::post('articles/{slug}/react', [PublicController::class, 'react']);
    Route::get('articles/{slug}/comments', [PublicCommentController::class, 'index']);
    Route::post('articles/{slug}/comments', [PublicCommentController::class, 'store'])->middleware('auth:sanctum');
    Route::post('articles/{slug}/comments/{commentId}/like', [PublicCommentController::class, 'like'])->middleware('auth:sanctum');
    Route::get('categories/{slug}', [PublicController::class, 'categoryArchiveV1']);
    Route::get('dossiers/{slug}', [PublicController::class, 'dossierBySlug']);
    Route::get('tags/{slug}', [PublicController::class, 'tagArchiveV1']);
    Route::get('search', [PublicController::class, 'searchV1']);
    Route::get('pages/{slug}', [PublicController::class, 'pageBySlug']);
    Route::get('services-page-data', [PublicServiceController::class, 'pageData']);
    Route::get('services', [ServiceController::class, 'index']);
    Route::get('services/{slug}', [ServiceController::class, 'show']);

    // Auth routes within v1 prefix
    Route::prefix('auth')->group(function () {
        // Public Google auth routes must also exist under /api/v1/auth/* —
        // the site_frontend build rewrites /api/auth/google/onetap to
        // /api/v1/auth/google/onetap (see next.config.ts), so without these
        // the rewrite 404s and One Tap login silently fails. (2026-12-29)
        Route::get('google/redirect', [GoogleAuthController::class, 'redirect']);
        Route::get('google/callback', [GoogleAuthController::class, 'callback']);
        Route::post('google/onetap', [GoogleAuthController::class, 'oneTap']);
        Route::get('google/exchange-code', [GoogleAuthController::class, 'exchangeCode']);

        Route::middleware('auth:sanctum')->group(function () {
            Route::get('me', [AuthController::class, 'me']);
            Route::patch('profile', [AuthController::class, 'updateProfile']);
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
Route::get('contents/suggest-slug', [ContentController::class, 'suggestSlug'])->middleware('auth:sanctum');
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
        Route::patch('comments/{id}/status', [CommentController::class, 'updateStatus']);
        Route::delete('comments/{id}', [CommentController::class, 'reject']);
        Route::delete('comments/{id}/hard', [CommentController::class, 'destroy']);
        Route::post('comments/{id}/editorial-reply', [CommentController::class, 'createEditorial']);
        Route::put('comments/{id}', [CommentController::class, 'edit']);
        Route::post('comments/approve-all', [CommentController::class, 'approveAll']);
        Route::post('comments/reject-all', [CommentController::class, 'rejectAll']);
        Route::get('analytics', [PublicController::class, 'analytics']);

        // Newsleter management - admin only
        Route::get('newsletter-subscribers', [NewsletterController::class, 'index']);
        Route::get('newsletter-subscribers/export', [NewsletterController::class, 'export']);
        Route::patch('newsletter-subscribers/{id}', [NewsletterController::class, 'update']);
        Route::delete('newsletter-subscribers/{id}', [NewsletterController::class, 'destroy']);
        Route::post('newsletter-subscribers/bulk-delete', [NewsletterController::class, 'bulkDestroy']);

        // Article reaction stats - admin only
        Route::get('article-reactions/stats', [\App\Http\Controllers\Api\ArticleReactionController::class, 'stats']);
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
        Route::post('uploads/audio', [UploadController::class, 'storeAudio'])->middleware('throttle:upload');
    });

    // دستیار بررسی هوش مصنوعی - مدیر/ویراستار/نویسنده
    Route::middleware('role:مدیر|ویراستار|نویسنده')->group(function () {
        Route::post('contents/review', [ContentReviewController::class, 'review'])->middleware('throttle:ai-review');
        Route::get('contents/review/status', [ContentReviewController::class, 'status']);
    });

    // مدیریت محتوا - مدیر/ویراستار/نویسنده
    Route::middleware('role:مدیر|ویراستار|نویسنده')->group(function () {
        Route::post('contents', [ContentController::class, 'store']);
        Route::put('contents/{content}', [ContentController::class, 'update']);
        Route::patch('contents/{content}', [ContentController::class, 'update']);
        Route::delete('contents/{content}', [ContentController::class, 'destroy']);
        Route::post('contents/{content}/submit', [ContentController::class, 'submitForReview']);
        Route::get('contents/{content}/versions', [ContentController::class, 'versions']);
        Route::post('contents/{content}/unpublish', [ContentController::class, 'unpublish']);
    });

    // سطل بازیافت - فقط مدیر/ویراستار
    Route::middleware('role:مدیر|ویراستار')->group(function () {
        Route::get('contents/trashed', [ContentController::class, 'trashed']);
        Route::post('contents/{content}/restore', [ContentController::class, 'restore']);
        Route::delete('contents/{content}/force-delete', [ContentController::class, 'forceDelete']);
    });

    // بررسی و انتشار محتوا - فقط مدیر/ویراستار
    Route::middleware('role:مدیر|ویراستار')->group(function () {
        Route::post('contents/{content}/publish', [ContentController::class, 'publish']);
        Route::post('contents/{content}/reject', [ContentController::class, 'reject']);
        Route::post('contents/{content}/daily-pick', [ContentController::class, 'setDailyPick']);
    });

    // مدیریت خدمات - فقط مدیر
    Route::middleware('role:مدیر')->group(function () {
        Route::apiResource('services', ServiceController::class);
        Route::post('services/reorder', [ServiceController::class, 'reorder']);
        
        // مدیریت اتصالات محتوا به خدمات - فقط مدیر
        Route::get('services/{serviceId}/content-links', [ServiceContentLinkController::class, 'index']);
        Route::post('services/{serviceId}/content-links', [ServiceContentLinkController::class, 'store']);
        Route::put('services/{serviceId}/content-links/{linkId}', [ServiceContentLinkController::class, 'update']);
        Route::patch('services/{serviceId}/content-links/{linkId}', [ServiceContentLinkController::class, 'update']);
        Route::delete('services/{serviceId}/content-links/{linkId}', [ServiceContentLinkController::class, 'destroy']);
        Route::post('services/{serviceId}/content-links/reorder', [ServiceContentLinkController::class, 'reorder']);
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

    // مدیریت ارائه‌دهندگان هوش مصنوعی - فقط مدیر
    Route::middleware('role:مدیر')->group(function () {
        Route::get('ai-providers', [AiProviderController::class, 'index']);
        Route::post('ai-providers', [AiProviderController::class, 'store']);
        Route::put('ai-providers/{id}', [AiProviderController::class, 'update']);
        Route::delete('ai-providers/{id}', [AiProviderController::class, 'destroy']);
        Route::get('ai-providers/{id}/fetch-models', [AiProviderController::class, 'fetchModels']);
        Route::post('ai-providers/{id}/test', [AiProviderController::class, 'testConnection']);
    });

    // پیشنهادهای محتوا - مدیر/ویراستار
    Route::middleware('role:مدیر|ویراستار')->group(function () {
        Route::get('content-suggestions', [ContentSuggestionController::class, 'index']);
        Route::post('content-suggestions/{id}/approve', [ContentSuggestionController::class, 'approve']);
        Route::post('content-suggestions/{id}/reject', [ContentSuggestionController::class, 'reject']);
        Route::delete('content-suggestions/{id}', [ContentSuggestionController::class, 'destroy']);
    });
});
