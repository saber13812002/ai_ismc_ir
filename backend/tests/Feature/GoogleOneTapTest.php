<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class GoogleOneTapTest extends TestCase
{
    use RefreshDatabase;

    private string $testClientId = 'test-google-client-id.apps.googleusercontent.com';

    protected function setUp(): void
    {
        parent::setUp();
        Role::create(['name' => 'نویسنده']);
        config(['services.google.client_id' => $this->testClientId]);
    }

    /** @test */
    public function route_exists_and_accepts_post()
    {
        $response = $this->postJson('/api/auth/google/onetap', []);

        // Should return 422 (validation error for missing credential), not 404 or 405
        $response->assertStatus(422);
        $response->assertJsonValidationErrors(['credential']);
    }

    /** @test */
    public function invalid_credential_returns_401()
    {
        $response = $this->postJson('/api/auth/google/onetap', [
            'credential' => 'invalid.jwt.token',
        ]);

        $response->assertStatus(401);
        $response->assertJson(['message' => 'Invalid Google token']);
    }

    /** @test */
    public function malformed_credential_returns_401()
    {
        $response = $this->postJson('/api/auth/google/onetap', [
            'credential' => 'not-a-jwt',
        ]);

        $response->assertStatus(401);
        $response->assertJson(['message' => 'Invalid Google token']);
    }

    /** @test */
    public function expired_token_returns_401()
    {
        // Create a JWT with an expired payload
        $header = base64_encode(json_encode(['alg' => 'RS256', 'typ' => 'JWT']));
        $payload = base64_encode(json_encode([
            'aud' => $this->testClientId,
            'iss' => 'https://accounts.google.com',
            'exp' => time() - 3600, // expired 1 hour ago
            'email' => 'test@example.com',
            'name' => 'Test User',
        ]));
        $signature = base64_encode('fake-signature');
        $credential = "{$header}.{$payload}.{$signature}";

        $response = $this->postJson('/api/auth/google/onetap', [
            'credential' => $credential,
        ]);

        $response->assertStatus(401);
        $response->assertJson(['message' => 'Invalid Google token']);
    }

    /** @test */
    public function wrong_audience_returns_401()
    {
        $header = base64_encode(json_encode(['alg' => 'RS256', 'typ' => 'JWT']));
        $payload = base64_encode(json_encode([
            'aud' => 'wrong-client-id-different-from-test',
            'iss' => 'https://accounts.google.com',
            'exp' => time() + 3600,
            'email' => 'test@example.com',
            'name' => 'Test User',
        ]));
        $signature = base64_encode('fake-signature');
        $credential = "{$header}.{$payload}.{$signature}";

        $response = $this->postJson('/api/auth/google/onetap', [
            'credential' => $credential,
        ]);

        $response->assertStatus(401);
        $response->assertJson(['message' => 'Invalid Google token']);
    }

    /** @test */
    public function wrong_issuer_returns_401()
    {
        $header = base64_encode(json_encode(['alg' => 'RS256', 'typ' => 'JWT']));
        $payload = base64_encode(json_encode([
            'aud' => $this->testClientId,
            'iss' => 'https://evil.example.com',
            'exp' => time() + 3600,
            'email' => 'test@example.com',
            'name' => 'Test User',
        ]));
        $signature = base64_encode('fake-signature');
        $credential = "{$header}.{$payload}.{$signature}";

        $response = $this->postJson('/api/auth/google/onetap', [
            'credential' => $credential,
        ]);

        $response->assertStatus(401);
        $response->assertJson(['message' => 'Invalid Google token']);
    }

    /** @test */
    public function valid_token_creates_user_and_returns_token()
    {
        $header = base64_encode(json_encode(['alg' => 'RS256', 'typ' => 'JWT']));
        $payload = base64_encode(json_encode([
            'aud' => $this->testClientId,
            'iss' => 'https://accounts.google.com',
            'exp' => time() + 3600,
            'email' => 'newuser@example.com',
            'name' => 'New User',
            'picture' => 'https://example.com/avatar.jpg',
        ]));
        $signature = base64_encode('fake-signature');
        $credential = "{$header}.{$payload}.{$signature}";

        $response = $this->postJson('/api/auth/google/onetap', [
            'credential' => $credential,
        ]);

        $response->assertStatus(200);
        $response->assertJsonStructure([
            'token',
            'user' => ['id', 'name', 'email'],
        ]);
        $response->assertJsonPath('user.email', 'newuser@example.com');
        $response->assertJsonPath('user.name', 'New User');

        // Verify user was created in database
        $this->assertDatabaseHas('users', [
            'email' => 'newuser@example.com',
            'name' => 'New User',
            'status' => 'فعال',
        ]);

        // Verify role was assigned
        $user = User::where('email', 'newuser@example.com')->first();
        $this->assertTrue($user->hasRole('نویسنده'));
    }

    /** @test */
    public function valid_token_updates_existing_user_avatar()
    {
        $existingUser = User::factory()->create([
            'email' => 'existing@example.com',
            'name' => 'Existing User',
            'avatar' => null,
        ]);

        $header = base64_encode(json_encode(['alg' => 'RS256', 'typ' => 'JWT']));
        $payload = base64_encode(json_encode([
            'aud' => $this->testClientId,
            'iss' => 'accounts.google.com',
            'exp' => time() + 3600,
            'email' => 'existing@example.com',
            'name' => 'Existing User',
            'picture' => 'https://example.com/new-avatar.jpg',
        ]));
        $signature = base64_encode('fake-signature');
        $credential = "{$header}.{$payload}.{$signature}";

        $response = $this->postJson('/api/auth/google/onetap', [
            'credential' => $credential,
        ]);

        $response->assertStatus(200);
        $response->assertJsonPath('user.email', 'existing@example.com');

        // Verify avatar was updated
        $existingUser->refresh();
        $this->assertEquals('https://example.com/new-avatar.jpg', $existingUser->avatar);
    }
}