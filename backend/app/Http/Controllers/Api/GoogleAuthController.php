<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\AuthTraceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Spatie\Permission\Models\Role;

class GoogleAuthController extends Controller
{
    /**
     * Redirect to Google OAuth consent URL.
     */
    public function redirect(Request $request)
    {
        $traceId = AuthTraceService::newTraceId();
        AuthTraceService::log('oauth_redirect_start', [
            'trace_id' => $traceId,
            'has_return_url' => (bool) $request->query('returnUrl'),
        ]);

        $clientId = config('services.google.client_id');
        $redirectUri = config('services.google.redirect_uri');

        if (!$clientId || !$redirectUri) {
            return response()->json(['error' => 'Google OAuth not configured.'], 500);
        }

        // Explicitly use the callback URL as redirect_uri to avoid redirect loop
        $callbackUrl = config('services.google.redirect_uri', 'https://ai.ismc.ir/api/auth/google/callback');

        $params = [
            'client_id' => $clientId,
            'redirect_uri' => $callbackUrl,
            'response_type' => 'code',
            'scope' => 'openid email profile',
            'prompt' => 'select_account',
            'state' => $request->query('returnUrl') ? base64_encode($request->query('returnUrl')) : '',
        ];

        $url = 'https://accounts.google.com/o/oauth2/v2/auth?' . http_build_query($params);

        return redirect()->away($url);
    }

    /**
     * Handle OAuth callback from Google.
     */
    public function callback(Request $request)
    {
        $code = $request->query('code');
        $state = $request->query('state');
        $traceId = AuthTraceService::newTraceId();

        $returnUrl = $state ? base64_decode($state) : null;
        $returnUrlValid = $returnUrl && (str_starts_with($returnUrl, '/') || str_starts_with($returnUrl, 'http'));

        AuthTraceService::log('oauth_callback_received', [
            'trace_id' => $traceId,
            'has_code' => (bool) $code,
            'has_state' => (bool) $state,
            'return_url_valid' => $returnUrlValid,
        ]);

        if (!$code) {
            return response()->json(['error' => 'Authorization code missing.'], 400);
        }

        $clientId = config('services.google.client_id');
        $clientSecret = config('services.google.client_secret');
        $redirectUri = config('services.google.redirect_uri', 'https://ai.ismc.ir/api/auth/google/callback');

        // Exchange code for token
        try {
            $tokenResponse = Http::asForm()->post('https://oauth2.googleapis.com/token', [
                'code' => $code,
                'client_id' => $clientId,
                'client_secret' => $clientSecret,
                'redirect_uri' => $redirectUri,
                'grant_type' => 'authorization_code',
            ]);

            if (!$tokenResponse->successful()) {
                Log::error('Google OAuth token exchange failed', [
                    'status' => $tokenResponse->status(),
                    'body' => $tokenResponse->json(),
                ]);
                AuthTraceService::log('oauth_exchange_code', [
                    'trace_id' => $traceId,
                    'status' => 'fail',
                    'http_status' => $tokenResponse->status(),
                ]);
                return response()->json(['error' => 'Token exchange failed.'], 502);
            }

            $accessToken = $tokenResponse->json('access_token');
            AuthTraceService::log('oauth_exchange_code', [
                'trace_id' => $traceId,
                'status' => 'ok',
                'http_status' => $tokenResponse->status(),
            ]);
        } catch (\Throwable $e) {
            Log::error('Google OAuth token exchange error', ['error' => $e->getMessage()]);
            AuthTraceService::log('oauth_exchange_code', [
                'trace_id' => $traceId,
                'status' => 'fail',
                'http_status' => 500,
            ]);
            return response()->json(['error' => 'Token exchange failed.'], 500);
        }

        // Get user info
        try {
            $userResponse = Http::withToken($accessToken)->get('https://www.googleapis.com/oauth2/v2/userinfo');

            if (!$userResponse->successful()) {
                return response()->json(['error' => 'Failed to get user info from Google.'], 502);
            }

            $googleUser = $userResponse->json();
        } catch (\Throwable $e) {
            Log::error('Google OAuth user info error', ['error' => $e->getMessage()]);
            return response()->json(['error' => 'Failed to get user info.'], 500);
        }

        $email = $googleUser['email'] ?? null;
        $name = $googleUser['name'] ?? 'کاربر گوگل';

        if (!$email) {
            return response()->json(['error' => 'Email not provided by Google.'], 400);
        }

        // Find or create user
        $user = User::where('email', $email)->first();

        if (!$user) {
            $user = User::create([
                'name' => $name,
                'email' => $email,
                'username' => Str::slug(explode('@', $email)[0]) . '-' . Str::random(4),
                'password' => bcrypt(Str::random(32)),
                'status' => 'فعال',
            ]);
        }

        // Create Sanctum token
        $token = $user->createToken('google-oauth')->plainTextToken;

        // Decode returnUrl from state (before caching)
        $returnUrl = $state ? base64_decode($state) : null;

        // Generate a one-time code to securely exchange the token
        $authCode = Str::random(32);

        // Store the token in cache with 60 second TTL (single-use)
        cache()->put("auth:token:{$authCode}", [
            'returnUrl' => $returnUrl,
            'token' => $token,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'avatar' => $user->avatar,
            ],
        ], 60);
        $siteUrl = config('app.site_url', env('SITE_URL', 'http://localhost:3001'));

        // Redirect to login page with auth code (not the token itself)
        $redirectBase = $returnUrl ?: $siteUrl . '/login';
        $separator = str_contains($redirectBase, '?') ? '&' : '?';
        
        return redirect()->away($redirectBase . $separator . 'auth_code=' . $authCode);
    }

    /**
     * Exchange one-time auth code for the actual Sanctum token.
     */
    public function exchangeCode(Request $request): JsonResponse
    {
        $code = $request->query('code');

        if (!$code) {
            return response()->json(['error' => 'Auth code is required.'], 400);
        }

        $cacheKey = "auth:token:{$code}";
        $data = cache()->get($cacheKey);

        if (!$data) {
            return response()->json(['error' => 'Invalid or expired auth code.'], 401);
        }

        // Delete the cache key (single-use)
        cache()->forget($cacheKey);

        return response()->json([
            'token' => $data['token'],
            'user' => $data['user'],
            'returnUrl' => $data['returnUrl'] ?? null,
        ]);
    }

    /**
     * Handle Google One Tap login via credential (ID token JWT).
     *
     * Accepts a Google ID token in the request body and validates it
     * by decoding the JWT payload, checking claims, and finding or
     * creating the user.
     */
    public function oneTap(Request $request): JsonResponse
    {
        $traceId = AuthTraceService::newTraceId();

        $request->validate([
            'credential' => 'required|string',
        ]);

        $credential = $request->input('credential');

        // Decode the JWT payload (middle segment)
        $parts = explode('.', $credential);
        if (count($parts) !== 3) {
            AuthTraceService::log('onetap_attempt', [
                'trace_id' => $traceId,
                'status' => 'fail',
                'http_status' => 401,
                'reason' => 'invalid_token_format',
            ]);
            return response()->json(['message' => 'Invalid Google token'], 401);
        }

        $payloadJson = base64_decode(strtr($parts[1], '-_', '+/') . str_repeat('=', (4 - strlen($parts[1]) % 4) % 4));
        $payload = json_decode($payloadJson, true);

        if (!is_array($payload)) {
            return response()->json(['message' => 'Invalid Google token'], 401);
        }

        // Verify 'aud' claim matches our client_id
        $clientId = config('services.google.client_id');
        if (!isset($payload['aud']) || $payload['aud'] !== $clientId) {
            return response()->json(['message' => 'Invalid Google token'], 401);
        }

        // Verify 'iss' claim
        $validIssuers = ['accounts.google.com', 'https://accounts.google.com'];
        if (!isset($payload['iss']) || !in_array($payload['iss'], $validIssuers, true)) {
            return response()->json(['message' => 'Invalid Google token'], 401);
        }

        // Verify token has not expired
        if (!isset($payload['exp']) || $payload['exp'] < time()) {
            return response()->json(['message' => 'Invalid Google token'], 401);
        }

        // TODO: Verify the token signature using Google's JWKS endpoint
        // (https://www.googleapis.com/oauth2/v3/certs) using firebase/php-jwt
        // or manual RSA verification. This is a future enhancement for
        // full production-grade verification.

        $email = $payload['email'] ?? null;
        $name = $payload['name'] ?? 'کاربر گوگل';
        $picture = $payload['picture'] ?? null;

        if (!$email) {
            return response()->json(['message' => 'Invalid Google token'], 401);
        }

        // Find or create user
        $user = User::where('email', $email)->first();

        if ($user) {
            // Update avatar if not set and picture is available
            if (!$user->avatar && $picture) {
                $user->avatar = $picture;
                $user->save();
            }
        } else {
            $user = User::create([
                'name' => $name,
                'email' => $email,
                'username' => Str::slug(explode('@', $email)[0]) . '-' . Str::random(4),
                'password' => bcrypt(Str::random(32)),
                'avatar' => $picture,
                'status' => 'فعال',
            ]);

            // Assign 'نویسنده' role via Spatie
            $role = Role::firstOrCreate(['name' => 'نویسنده']);
            $user->assignRole($role);
        }

        // Create Sanctum token
        $token = $user->createToken('google-onetap')->plainTextToken;

        AuthTraceService::log('onetap_attempt', [
            'trace_id' => $traceId,
            'status' => 'ok',
            'http_status' => 200,
            'user_id' => $user->id,
        ]);

        return response()->json([
            'token' => $token,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'avatar' => $user->avatar,
            ],
        ]);
    }
}