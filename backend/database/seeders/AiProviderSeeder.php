<?php

namespace Database\Seeders;

use App\Models\AiProvider;
use Illuminate\Database\Seeder;

class AiProviderSeeder extends Seeder
{
    /**
     * Seed default AI providers.
     *
     * - LiteLLM (active): Proxy to local GPU models at 172.30.0.133:4000
     * - Direct GPU (inactive): Direct vLLM/TGI/Ollama on localhost:8000
     */
    public function run(): void
    {
        // Deactivate all existing providers first
        AiProvider::where('is_active', true)->update(['is_active' => false]);

        // 1. LiteLLM Proxy — active by default
        AiProvider::updateOrCreate(
            ['name' => 'LiteLLM'],
            [
                'base_url' => env('AI_LITELLM_BASE_URL', 'http://172.30.0.133:4000'),
                'endpoint' => '/v1/chat/completions',
                'api_key' => null,
                'auth_method' => 'none',
                'auth_header_name' => null,
                'default_model' => env('AI_LITELLM_DEFAULT_MODEL', 'qwen2.5-72b-instruct'),
                'is_active' => true,
            ]
        );

        // 2. Direct GPU (vLLM/TGI/Ollama) — inactive, for manual activation
        AiProvider::updateOrCreate(
            ['name' => 'Direct GPU'],
            [
                'base_url' => env('AI_DIRECT_GPU_BASE_URL', 'http://localhost:8000'),
                'endpoint' => '/v1/chat/completions',
                'api_key' => null,
                'auth_method' => 'none',
                'auth_header_name' => null,
                'default_model' => null,
                'is_active' => false,
            ]
        );
    }
}