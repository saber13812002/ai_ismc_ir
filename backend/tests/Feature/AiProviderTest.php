<?php

namespace Tests\Feature;

use App\Models\AiProvider;
use App\Models\Comment;
use App\Models\Content;
use App\Models\User;
use App\Services\AiModerationService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class AiProviderTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;
    private Content $content;

    protected function setUp(): void
    {
        parent::setUp();

        // Create roles first
        Role::create(['name' => 'مدیر']);
        Role::create(['name' => 'ویراستار']);
        Role::create(['name' => 'نویسنده']);

        $this->admin = User::factory()->create();
        $this->admin->assignRole('مدیر');

        $this->content = Content::create([
            'title' => 'محتوای تست',
            'slug' => 'test-ai-article',
            'body' => 'متن محتوا',
            'status' => 'منتشر شده',
            'type' => 'مقاله',
            'author_id' => $this->admin->id,
            'published_at' => now(),
        ]);
    }

    /** @test */
    public function ai_provider_can_be_created()
    {
        $response = $this->actingAs($this->admin)
            ->postJson('/api/ai-providers', [
                'name' => 'OpenAI',
                'base_url' => 'https://api.openai.com/v1',
                'endpoint' => '/chat/completions',
                'api_key' => 'sk-test-key-12345',
                'auth_method' => 'bearer',
                'default_model' => 'gpt-4',
                'is_active' => true,
            ]);

        $response->assertStatus(201)
            ->assertJsonStructure([
                'data' => ['id', 'name', 'base_url', 'endpoint', 'is_active'],
            ]);

        $this->assertDatabaseHas('ai_providers', [
            'name' => 'OpenAI',
            'base_url' => 'https://api.openai.com/v1',
        ]);

        // API key should be encrypted
        $provider = AiProvider::first();
        $this->assertNotEquals('sk-test-key-12345', $provider->api_key);
        $this->assertEquals('sk-test-key-12345', $provider->getDecryptedApiKey());
    }

    /** @test */
    public function ai_providers_can_be_listed()
    {
        AiProvider::create([
            'name' => 'Provider 1',
            'base_url' => 'https://api.example.com',
            'endpoint' => '/chat',
            'is_active' => true,
        ]);

        AiProvider::create([
            'name' => 'Provider 2',
            'base_url' => 'https://api.test.com',
            'endpoint' => '/complete',
            'is_active' => false,
        ]);

        $response = $this->actingAs($this->admin)
            ->getJson('/api/ai-providers');

        $response->assertStatus(200)
            ->assertJsonCount(2, 'data');
    }

    /** @test */
    public function ai_provider_can_be_updated()
    {
        $provider = AiProvider::create([
            'name' => 'Old Name',
            'base_url' => 'https://old-api.com',
            'endpoint' => '/chat',
            'is_active' => false,
        ]);

        $response = $this->actingAs($this->admin)
            ->putJson("/api/ai-providers/{$provider->id}", [
                'name' => 'New Name',
                'is_active' => true,
            ]);

        $response->assertStatus(200);

        $provider->refresh();
        $this->assertEquals('New Name', $provider->name);
        $this->assertTrue($provider->is_active);
    }

    /** @test */
    public function ai_provider_can_be_deleted()
    {
        $provider = AiProvider::create([
            'name' => 'To Delete',
            'base_url' => 'https://delete-me.com',
            'endpoint' => '/chat',
            'is_active' => false,
        ]);

        $response = $this->actingAs($this->admin)
            ->deleteJson("/api/ai-providers/{$provider->id}");

        $response->assertStatus(200);

        $this->assertDatabaseMissing('ai_providers', ['id' => $provider->id]);
    }

    /** @test */
    public function setting_active_provider_deactivates_others()
    {
        $provider1 = AiProvider::create([
            'name' => 'Provider 1',
            'base_url' => 'https://api1.com',
            'endpoint' => '/chat',
            'is_active' => true,
        ]);

        $provider2 = AiProvider::create([
            'name' => 'Provider 2',
            'base_url' => 'https://api2.com',
            'endpoint' => '/chat',
            'is_active' => false,
        ]);

        // Activate provider 2
        $this->actingAs($this->admin)
            ->putJson("/api/ai-providers/{$provider2->id}", [
                'is_active' => true,
            ]);

        $provider1->refresh();
        $provider2->refresh();

        $this->assertFalse($provider1->is_active);
        $this->assertTrue($provider2->is_active);
    }

    /** @test */
    public function fetch_models_endpoint_works_with_mock()
    {
        $provider = AiProvider::create([
            'name' => 'OpenAI',
            'base_url' => 'https://api.openai.com/v1',
            'endpoint' => '/chat/completions',
            'api_key' => encrypt('sk-test-key'),
            'auth_method' => 'bearer',
            'is_active' => true,
        ]);

        // Mock the HTTP response (normalizeBaseUrl strips /v1, then appends /v1/models)
        Http::fake([
            'https://api.openai.com/v1/models' => Http::response([
                'data' => [
                    ['id' => 'gpt-4', 'object' => 'model'],
                    ['id' => 'gpt-3.5-turbo', 'object' => 'model'],
                ],
            ], 200),
        ]);

        $response = $this->actingAs($this->admin)
            ->getJson("/api/ai-providers/{$provider->id}/fetch-models");

        $response->assertStatus(200)
            ->assertJson([
                'data' => ['gpt-4', 'gpt-3.5-turbo'],
            ]);
    }

    /** @test */
    public function test_connection_endpoint_works_with_mock()
    {
        $provider = AiProvider::create([
            'name' => 'OpenAI',
            'base_url' => 'https://api.openai.com/v1',
            'endpoint' => '/chat/completions',
            'api_key' => encrypt('sk-test-key'),
            'auth_method' => 'bearer',
            'default_model' => 'gpt-4',
            'is_active' => true,
        ]);

        // Mock the HTTP response
        Http::fake([
            'https://api.openai.com/v1/chat/completions' => Http::response([
                'choices' => [
                    ['message' => ['content' => 'pong']],
                ],
            ], 200),
        ]);

        $response = $this->actingAs($this->admin)
            ->postJson("/api/ai-providers/{$provider->id}/test");

        $response->assertStatus(200)
            ->assertJson(['message' => 'Connection successful.']);
    }

    /** @test */
    public function active_provider_is_used_by_ai_moderation_service()
    {
        $provider = AiProvider::create([
            'name' => 'Active Provider',
            'base_url' => 'https://api.active.com/v1',
            'endpoint' => '/chat/completions',
            'api_key' => encrypt('sk-active-key'),
            'auth_method' => 'bearer',
            'default_model' => 'gpt-4',
            'is_active' => true,
        ]);

        $comment = Comment::create([
            'content_id' => $this->content->id,
            'name' => 'تست',
            'body' => 'متن کامنت',
            'status' => 'pending',
        ]);

        // Enable AI moderation
        \App\Models\SiteSetting::getSettings()->update([
            'ai_moderation_enabled' => true,
            'ai_moderation_master_prompt' => 'بررسی کن',
        ]);

        // Mock the HTTP response
        Http::fake([
            'https://api.active.com/v1/chat/completions' => Http::response([
                'choices' => [
                    ['message' => ['content' => 'approve']],
                ],
            ], 200),
        ]);

        $service = app(AiModerationService::class);
        $result = $service->moderate($comment, $this->content);

        $this->assertEquals('auto_approve', $result['action']);

        // Verify the request was made
        Http::assertSent(function ($request) {
            return str_contains($request->url(), 'https://api.active.com/v1/chat/completions');
        });
    }

    /** @test */
    public function ai_moderation_works_without_api_key_when_auth_method_is_none()
    {
        $provider = AiProvider::create([
            'name' => 'LiteLLM No Auth',
            'base_url' => 'http://172.30.0.133:4000',
            'endpoint' => '/v1/chat/completions',
            'api_key' => null,
            'auth_method' => 'none',
            'auth_header_name' => null,
            'default_model' => 'qwen2.5-72b-instruct',
            'is_active' => true,
        ]);

        $comment = Comment::create([
            'content_id' => $this->content->id,
            'name' => 'تست',
            'body' => 'متن کامنت',
            'status' => 'pending',
        ]);

        // Enable AI moderation
        \App\Models\SiteSetting::getSettings()->update([
            'ai_moderation_enabled' => true,
            'ai_moderation_master_prompt' => 'بررسی کن',
        ]);

        // Mock the HTTP response — no auth headers should be sent
        Http::fake([
            'http://172.30.0.133:4000/v1/chat/completions' => Http::response([
                'choices' => [
                    ['message' => ['content' => 'approve']],
                ],
            ], 200),
        ]);

        $service = app(AiModerationService::class);
        $result = $service->moderate($comment, $this->content);

        $this->assertEquals('auto_approve', $result['action']);

        // Verify the request was made WITHOUT any auth headers
        Http::assertSent(function ($request) {
            return str_contains($request->url(), 'http://172.30.0.133:4000/v1/chat/completions')
                && !$request->hasHeader('Authorization');
        });
    }

    /** @test */
    public function ai_provider_can_be_updated_with_auth_method_none()
    {
        $provider = AiProvider::create([
            'name' => 'Test Provider',
            'base_url' => 'http://localhost:8000',
            'endpoint' => '/v1/chat/completions',
            'auth_method' => 'bearer',
            'api_key' => encrypt('sk-old-key'),
            'is_active' => false,
        ]);

        $response = $this->actingAs($this->admin)
            ->putJson("/api/ai-providers/{$provider->id}", [
                'auth_method' => 'none',
                'api_key' => null,
            ]);

        $response->assertStatus(200);

        $provider->refresh();
        $this->assertEquals('none', $provider->auth_method);
    }

    /** @test */
    public function fetch_models_returns_504_on_connection_error()
    {
        $provider = AiProvider::create([
            'name' => 'Unreachable',
            'base_url' => 'http://192.168.99.99:9999',
            'endpoint' => '/v1/chat/completions',
            'api_key' => null,
            'auth_method' => 'none',
            'is_active' => false,
        ]);

        Http::fake(function () {
            throw new \Illuminate\Http\Client\ConnectionException('Connection refused');
        });

        $response = $this->actingAs($this->admin)
            ->getJson("/api/ai-providers/{$provider->id}/fetch-models");

        $response->assertStatus(504)
            ->assertJsonFragment(['message' => 'Cannot reach the provider. Check the base URL and network connectivity.']);
    }

    /** @test */
    public function test_connection_returns_504_on_connection_error()
    {
        $provider = AiProvider::create([
            'name' => 'Unreachable',
            'base_url' => 'http://192.168.99.99:9999',
            'endpoint' => '/v1/chat/completions',
            'api_key' => null,
            'auth_method' => 'none',
            'default_model' => 'test-model',
            'is_active' => false,
        ]);

        Http::fake(function () {
            throw new \Illuminate\Http\Client\ConnectionException('Connection refused');
        });

        $response = $this->actingAs($this->admin)
            ->postJson("/api/ai-providers/{$provider->id}/test");

        $response->assertStatus(504)
            ->assertJsonFragment(['message' => 'Cannot reach the provider. Check the base URL and network connectivity.']);
    }

    /** @test */
    public function fetch_models_returns_422_on_decryption_failure()
    {
        $provider = AiProvider::create([
            'name' => 'BadKey',
            'base_url' => 'https://api.example.com/v1',
            'endpoint' => '/chat/completions',
            'api_key' => 'not-encrypted-plaintext',
            'auth_method' => 'bearer',
            'is_active' => false,
        ]);

        $response = $this->actingAs($this->admin)
            ->getJson("/api/ai-providers/{$provider->id}/fetch-models");

        $response->assertStatus(422)
            ->assertJsonFragment(['message' => 'API key decryption failed. Please re-enter the API key.']);
    }

    /** @test */
    public function test_connection_returns_422_on_decryption_failure()
    {
        $provider = AiProvider::create([
            'name' => 'BadKey',
            'base_url' => 'https://api.example.com/v1',
            'endpoint' => '/chat/completions',
            'api_key' => 'not-encrypted-plaintext',
            'auth_method' => 'bearer',
            'default_model' => 'gpt-4',
            'is_active' => false,
        ]);

        $response = $this->actingAs($this->admin)
            ->postJson("/api/ai-providers/{$provider->id}/test");

        $response->assertStatus(422)
            ->assertJsonFragment(['message' => 'API key decryption failed. Please re-enter the API key.']);
    }

    /** @test */
    public function fetch_models_returns_502_with_401_from_upstream()
    {
        $provider = AiProvider::create([
            'name' => 'AuthFail',
            'base_url' => 'https://api.example.com/v1',
            'endpoint' => '/chat/completions',
            'api_key' => encrypt('bad-key'),
            'auth_method' => 'bearer',
            'is_active' => false,
        ]);

        Http::fake([
            '*' => Http::response(['error' => 'Invalid API key'], 401),
        ]);

        $response = $this->actingAs($this->admin)
            ->getJson("/api/ai-providers/{$provider->id}/fetch-models");

        $response->assertStatus(502)
            ->assertJsonFragment(['message' => 'Authentication failed (401). Check your API key.']);
    }

    /** @test */
    public function test_connection_joins_base_url_and_endpoint_correctly()
    {
        // base_url without /v1 + endpoint with /v1 should produce correct URL
        $provider = AiProvider::create([
            'name' => 'NoV1',
            'base_url' => 'https://api.example.com',
            'endpoint' => '/v1/chat/completions',
            'api_key' => encrypt('sk-test'),
            'auth_method' => 'bearer',
            'default_model' => 'gpt-4',
            'is_active' => false,
        ]);

        Http::fake([
            'https://api.example.com/v1/chat/completions' => Http::response([
                'choices' => [['message' => ['content' => 'pong']]],
            ], 200),
        ]);

        $response = $this->actingAs($this->admin)
            ->postJson("/api/ai-providers/{$provider->id}/test");

        $response->assertStatus(200)
            ->assertJson(['message' => 'Connection successful.']);
    }

    /** @test */
    public function fetch_models_normalizes_base_url_with_v1()
    {
        // base_url WITH /v1 should not produce double /v1/v1
        $provider = AiProvider::create([
            'name' => 'WithV1',
            'base_url' => 'https://api.example.com/v1',
            'endpoint' => '/chat/completions',
            'api_key' => encrypt('sk-test'),
            'auth_method' => 'bearer',
            'is_active' => false,
        ]);

        Http::fake([
            'https://api.example.com/v1/models' => Http::response([
                'data' => [['id' => 'model-a'], ['id' => 'model-b']],
            ], 200),
        ]);

        $response = $this->actingAs($this->admin)
            ->getJson("/api/ai-providers/{$provider->id}/fetch-models");

        $response->assertStatus(200)
            ->assertJson(['data' => ['model-a', 'model-b']]);
    }
}