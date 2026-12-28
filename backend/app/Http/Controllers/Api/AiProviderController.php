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

    public function fetchModels(int $id): JsonResponse
    {
        $provider = AiProvider::findOrFail($id);
        $apiKey = $provider->getDecryptedApiKey();

        try {
            // Try /v1/models first, then /models as fallback
            $urls = [
                rtrim($provider->base_url, '/') . '/v1/models',
                rtrim($provider->base_url, '/') . '/models',
            ];

            $response = null;
            foreach ($urls as $url) {
                $request = Http::timeout(30);

                if ($provider->auth_method === 'bearer' && $apiKey) {
                    $request = $request->withToken($apiKey);
                } elseif ($provider->auth_method === 'header' && $apiKey && $provider->auth_header_name) {
                    $request = $request->withHeaders([
                        $provider->auth_header_name => $apiKey,
                    ]);
                }
                // auth_method === 'none' → no auth headers

                $response = $request->get($url);
                if ($response->successful()) {
                    break;
                }
            }

            if (!$response || !$response->successful()) {
                return response()->json([
                    'message' => 'Failed to fetch models from provider.',
                    'status' => $response?->status(),
                    'body' => $response?->json(),
                ], 502);
            }

            $data = $response->json();
            // OpenAI format: { data: [{ id: "gpt-4", ... }, ...] }
            $models = collect($data['data'] ?? [])
                ->map(fn($model) => is_array($model) ? ($model['id'] ?? '') : (string) $model)
                ->filter()
                ->values();

            return response()->json(['data' => $models]);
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
        $apiKey = $provider->getDecryptedApiKey();

        try {
            $url = rtrim($provider->base_url, '/') . $provider->endpoint;

            $request = Http::timeout(30);

            if ($provider->auth_method === 'bearer' && $apiKey) {
                $request = $request->withToken($apiKey);
            } elseif ($provider->auth_method === 'header' && $apiKey && $provider->auth_header_name) {
                $request = $request->withHeaders([
                    $provider->auth_header_name => $apiKey,
                ]);
            }
            // auth_method === 'none' → no auth headers

            // Send a minimal test request
            $response = $request->post($url, [
                'model' => $provider->default_model ?? 'gpt-4',
                'messages' => [['role' => 'user', 'content' => 'ping']],
                'max_tokens' => 1,
            ]);

            if ($response->successful()) {
                return response()->json([
                    'message' => 'Connection successful.',
                    'status' => $response->status(),
                ]);
            }

            return response()->json([
                'message' => 'Connection failed.',
                'status' => $response->status(),
                'body' => $response->json(),
            ], 502);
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