<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class GoogleAuthController extends Controller
{
    /**
     * Redirect to Google OAuth consent URL.
     */
    public function redirect(Request $request)
    {
        $clientId = config('services.google.client_id');
        $redirectUri = config('services.google.redirect_uri');

        if (!$clientId || !$redirectUri) {
            return response()->json(['error' => 'Google OAuth not configured.'], 500);
        }

        $params = [
            'client_id' => $clientId,
            'redirect_uri' => $redirectUri,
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
    public function callback(Request $request): JsonResponse
    {
        $code = $request->query('code');
        $state = $request->query('state');

        if (!$code) {
            return response()->json(['error' => 'Authorization code missing.'], 400);
        }

        $clientId = config('services.google.client_id');
        $clientSecret = config('services.google.client_secret');
        $redirectUri = config('services.google.redirect_uri');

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
                return response()->json(['error' => 'Token exchange failed.'], 502);
            }

            $accessToken = $tokenResponse->json('access_token');
        } catch (\Throwable $e) {
            Log::error('Google OAuth token exchange error', ['error' => $e->getMessage()]);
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

        // Decode returnUrl from state
        $returnUrl = $state ? base64_decode($state) : null;

        // If returnUrl is set, redirect back to site with token
        if ($returnUrl) {
            $siteUrl = config('app.site_url', env('SITE_URL', 'http://localhost:3001'));
            $separator = str_contains($returnUrl, '?') ? '&' : '?';
            return redirect()->away($returnUrl . $separator . 'token=' . urlencode($token));
        }

        return response()->json([
            'token' => $token,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
            ],
        ]);
    }
}