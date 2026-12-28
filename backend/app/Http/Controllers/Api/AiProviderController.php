<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AiProvider;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class AiProviderController extends Controller
{
    public function index(): JsonResponse
    {
        $providers = AiProvider::all();
        return response()->json(['data' => $providers]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'base_url' => 'required|string|max:500',
            'endpoint' => 'required|string|max:255',
            'api_key' => 'nullable|string',
            'auth_method' => 'nullable|string|in:none,bearer,header',
            'auth_header_name' => 'nullable|string|required_if:auth_method,header',
            'default_model' => 'nullable|string|max:255',
            'is_active' => 'boolean',
        ]);

        // Default auth_method to 'none' if no API key
        if (empty($validated['auth_method']) || (empty($validated['api_key']) && $validated['auth_method'] !== 'none')) {
            $validated['auth_method'] = 'none';
        }

        if (!empty($validated['api_key'])) {
            $validated['api_key'] = encrypt($validated['api_key']);
        }

        // If this is set as active, deactivate others
        if (!empty($validated['is_active'])) {
            AiProvider::where('is_active', true)->update(['is_active' => false]);
        }

        $provider = AiProvider::create($validated);
        return response()->json(['data' => $provider], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $provider = AiProvider::findOrFail($id);

        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'base_url' => 'sometimes|string|max:500',
            'endpoint' => 'sometimes|string|max:255',
            'api_key' => 'nullable|string',
            'auth_method' => 'sometimes|string|in:none,bearer,header',
            'auth_header_name' => 'nullable|string',
            'default_model' => 'nullable|string|max:255',
            'is_active' => 'boolean',
        ]);

        if (array_key_exists('api_key', $validated) && !empty($validated['api_key'])) {
            $validated['api_key'] = encrypt($validated['api_key']);
        } elseif (array_key_exists('api_key', $validated) && $validated['api_key'] === null) {
            // Keep existing key if api_key is not provided (null means don't update)
            unset($validated['api_key']);
        }

        // If this is set as active, deactivate others
        if (!empty($validated['is_active'])) {
            AiProvider::where('is_active', true)->where('id', '!=', $id)->update(['is_active' => false]);
        }

        $provider->update($validated);
        return response()->json(['data' => $provider->fresh()]);
    }

    public function destroy(int $id): JsonResponse
    {
        $provider = AiProvider::findOrFail($id);
        $provider->delete();
        return response()->json(['message' => 'Provider deleted successfully.']);
    }

    /**
     * Normalize base_url to avoid double /v1 in constructed URLs.
     * Strips trailing slash and any trailing /v1 segment.
     */
    private function normalizeBaseUrl(string $baseUrl): string
    {
        $normalized = rtrim($baseUrl, '/');
        // Strip trailing /v1 if present (we'll add it back when needed)
        if (str_ends_with($normalized, '/v1')) {
            $normalized = substr($normalized, 0, -3);
        }
        return $normalized;
    }

    /**
     * Build the auth-configured HTTP client for a provider.
     */
    private function buildAuthedRequest(\App\Models\AiProvider $provider, ?string $apiKey): \Illuminate\Http\Client\PendingRequest
    {
        $request = Http::timeout(30)->connectTimeout(10);

        if ($provider->auth_method === 'bearer' && $apiKey) {
            $request = $request->withToken($apiKey);
        } elseif ($provider->auth_method === 'header' && $apiKey && $provider->auth_header_name) {
            $request = $request->withHeaders([
                $provider->auth_header_name => $apiKey,
            ]);
        }
        // auth_method === 'none' → no auth headers

        return $request;
    }

    public function fetchModels(int $id): JsonResponse
    {
        $provider = AiProvider::findOrFail($id);

        try {
            $apiKey = $provider->getDecryptedApiKey();
        } catch (\Throwable $e) {
            Log::error('AI Provider fetchModels: API key decryption failed', [
                'provider_id' => $id,
                'error' => 'Decryption failed — api_key may not be encrypted.',
            ]);

            return response()->json([
                'message' => 'API key decryption failed. Please re-enter the API key.',
            ], 422);
        }

        try {
            $baseUrl = $this->normalizeBaseUrl($provider->base_url);

            // Build candidate URLs — try /v1/models first, then /models as fallback
            $urls = [
                $baseUrl . '/v1/models',
                $baseUrl . '/models',
            ];

            $response = null;
            foreach ($urls as $url) {
                $request = $this->buildAuthedRequest($provider, $apiKey);
                $response = $request->get($url);

                Log::info('AI Provider fetchModels: trying URL', [
                    'provider_id' => $id,
                    'url' => $url,
                    'status' => $response->status(),
                ]);

                if ($response->successful()) {
                    break;
                }
            }

            if (!$response || !$response->successful()) {
                $errorMsg = 'Failed to fetch models from provider.';
                if ($response && $response->status() === 401) {
                    $errorMsg = 'Authentication failed (401). Check your API key.';
                } elseif ($response && $response->status() === 404) {
                    $errorMsg = 'Endpoint not found (404). Check the base URL.';
                } elseif ($response && $response->status() >= 500) {
                    $errorMsg = 'Provider server error (' . $response->status() . ').';
                }

                return response()->json([
                    'message' => $errorMsg,
                    'status' => $response?->status(),
                ], 502);
            }

            $data = $response->json();
            // OpenAI format: { data: [{ id: "gpt-4", ... }, ...] }
            $models = collect($data['data'] ?? [])
                ->map(fn($model) => is_array($model) ? ($model['id'] ?? '') : (string) $model)
                ->filter()
                ->values();

            return response()->json(['data' => $models]);
        } catch (\Illuminate\Http\Client\ConnectionException $e) {
            Log::error('AI Provider fetchModels: connection error', [
                'provider_id' => $id,
                'base_url' => $provider->base_url,
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'message' => 'Cannot reach the provider. Check the base URL and network connectivity.',
            ], 504);
        } catch (\Throwable $e) {
            Log::error('AI Provider fetchModels failed', [
                'provider_id' => $id,
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'message' => 'Error fetching models: ' . $e->getMessage(),
            ], 500);
        }
    }

    public function testConnection(int $id): JsonResponse
    {
        $provider = AiProvider::findOrFail($id);

        try {
            $apiKey = $provider->getDecryptedApiKey();
        } catch (\Throwable $e) {
            Log::error('AI Provider testConnection: API key decryption failed', [
                'provider_id' => $id,
                'error' => 'Decryption failed — api_key may not be encrypted.',
            ]);

            return response()->json([
                'message' => 'API key decryption failed. Please re-enter the API key.',
            ], 422);
        }

        try {
            // For testConnection, use base_url + endpoint directly (no normalization).
            // The endpoint field already contains the full path (e.g., /v1/chat/completions).
            $endpoint = $provider->endpoint;
            if (!str_starts_with($endpoint, '/')) {
                $endpoint = '/' . $endpoint;
            }

            $url = rtrim($provider->base_url, '/') . $endpoint;

            Log::info('AI Provider testConnection: sending request', [
                'provider_id' => $id,
                'url' => $url,
                'auth_method' => $provider->auth_method,
                'model' => $provider->default_model ?? 'gpt-4',
            ]);

            $request = $this->buildAuthedRequest($provider, $apiKey);

            // Send a minimal test request
            $response = $request->post($url, [
                'model' => $provider->default_model ?? 'gpt-4',
                'messages' => [['role' => 'user', 'content' => 'ping']],
                'max_tokens' => 1,
            ]);

            Log::info('AI Provider testConnection: response', [
                'provider_id' => $id,
                'status' => $response->status(),
            ]);

            if ($response->successful()) {
                return response()->json([
                    'message' => 'Connection successful.',
                    'status' => $response->status(),
                ]);
            }

            $errorMsg = 'Connection failed.';
            if ($response->status() === 401) {
                $errorMsg = 'Authentication failed (401). Check your API key.';
            } elseif ($response->status() === 404) {
                $errorMsg = 'Endpoint not found (404). Check the endpoint path.';
            } elseif ($response->status() >= 500) {
                $errorMsg = 'Provider server error (' . $response->status() . ').';
            }

            return response()->json([
                'message' => $errorMsg,
                'status' => $response->status(),
            ], 502);
        } catch (\Illuminate\Http\Client\ConnectionException $e) {
            Log::error('AI Provider testConnection: connection error', [
                'provider_id' => $id,
                'base_url' => $provider->base_url,
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'message' => 'Cannot reach the provider. Check the base URL and network connectivity.',
            ], 504);
        } catch (\Throwable $e) {
            Log::error('AI Provider testConnection failed', [
                'provider_id' => $id,
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'message' => 'Connection error: ' . $e->getMessage(),
            ], 500);
        }
    }
}