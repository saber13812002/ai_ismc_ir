<?php

namespace Tests\Feature;

use App\Models\AiProvider;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class ContentReviewTest extends TestCase
{
    use RefreshDatabase;

    private User $editor;
    private AiProvider $provider;

    protected function setUp(): void
    {
        parent::setUp();

        Role::create(['name' => 'مدیر']);
        Role::create(['name' => 'ویراستار']);
        Role::create(['name' => 'نویسنده']);

        $this->editor = User::factory()->create();
        $this->editor->assignRole('ویراستار');

        $this->provider = AiProvider::create([
            'name' => 'Test Provider',
            'base_url' => 'http://fake-llm:8000',
            'endpoint' => '/v1/chat/completions',
            'api_key' => 'test-key',
            'auth_method' => 'bearer',
            'default_model' => 'test-model',
            'is_active' => true,
        ]);
    }

    /** @test */
    public function status_endpoint_returns_available_when_provider_healthy()
    {
        Http::fake([
            'http://fake-llm:8000/*' => Http::response([
                'choices' => [['message' => ['content' => 'pong']]],
            ], 200),
        ]);

        $response = $this->actingAs($this->editor)
            ->getJson('/api/contents/review/status');

        $response->assertStatus(200)
            ->assertJson(['available' => true]);
    }

    /** @test */
    public function status_endpoint_returns_unavailable_when_no_provider()
    {
        AiProvider::where('id', $this->provider->id)->update(['is_active' => false]);

        $response = $this->actingAs($this->editor)
            ->getJson('/api/contents/review/status');

        $response->assertStatus(200)
            ->assertJson(['available' => false]);
    }

    /** @test */
    public function review_returns_structured_result_on_success()
    {
        $llmResponse = json_encode([
            'hints' => ['متن خوب است', 'پاراگراف‌ها کوتاه‌تر شوند'],
            'suggested_tags' => [['name' => 'تکنولوژی'], ['name' => 'هوش مصنوعی']],
            'irrelevant_tags' => ['ورزش'],
            'slug_suggestion' => 'ai-editorial-review',
            'excerpt' => 'این یک خلاصه آزمایشی است.',
            'table_suggestion' => [
                'title' => 'جدول مقایسه',
                'columns' => ['ستون ۱', 'ستون ۲'],
                'rows' => [['ردیف ۱', 'ردیف ۲']],
            ],
            'newsletter_draft' => [
                'subject' => 'مقاله جدید',
                'body' => 'متن خبرنامه',
            ],
            'cleaned_html' => '<p>متن تمیز</p>',
        ]);

        Http::fake([
            'http://fake-llm:8000/*' => Http::response([
                'choices' => [['message' => ['content' => $llmResponse]]],
            ], 200),
        ]);

        $response = $this->actingAs($this->editor)
            ->postJson('/api/contents/review', [
                'title' => 'عنوان آزمایشی',
                'body' => '<p>متن آزمایشی</p>',
                'excerpt' => 'خلاصه',
                'slug' => 'test-slug',
                'status' => 'پیش‌نویس',
                'type' => 'مقاله',
                'current_tags' => ['ورزش'],
            ]);

        $response->assertStatus(200)
            ->assertJsonStructure([
                'data' => [
                    'hints',
                    'suggested_tags',
                    'irrelevant_tags',
                    'slug_suggestion',
                    'excerpt',
                    'table_suggestion',
                    'newsletter_draft',
                    'cleaned_html',
                ],
                'provider',
            ]);

        $data = $response->json('data');
        $this->assertCount(2, $data['hints']);
        $this->assertCount(2, $data['suggested_tags']);
        $this->assertEquals('ai-editorial-review', $data['slug_suggestion']);
        $this->assertEquals('خلاصه آزمایشی', $data['excerpt']);
    }

    /** @test */
    public function review_returns_503_when_no_active_provider()
    {
        AiProvider::where('id', $this->provider->id)->update(['is_active' => false]);

        $response = $this->actingAs($this->editor)
            ->postJson('/api/contents/review', [
                'title' => 'عنوان',
                'body' => 'متن',
            ]);

        $response->assertStatus(503)
            ->assertJsonStructure(['message']);
    }

    /** @test */
    public function review_returns_502_on_llm_error_response()
    {
        Http::fake([
            'http://fake-llm:8000/*' => Http::response(['error' => 'rate limited'], 429),
        ]);

        $response = $this->actingAs($this->editor)
            ->postJson('/api/contents/review', [
                'title' => 'عنوان',
                'body' => 'متن',
            ]);

        $response->assertStatus(502);
    }

    /** @test */
    public function review_returns_500_on_non_json_llm_output()
    {
        Http::fake([
            'http://fake-llm:8000/*' => Http::response([
                'choices' => [['message' => ['content' => 'This is not JSON at all']]],
            ], 200),
        ]);

        $response = $this->actingAs($this->editor)
            ->postJson('/api/contents/review', [
                'title' => 'عنوان',
                'body' => 'متن',
            ]);

        $response->assertStatus(500);
    }

    /** @test */
    public function review_validates_required_fields()
    {
        $response = $this->actingAs($this->editor)
            ->postJson('/api/contents/review', []);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['title', 'body']);
    }

    /** @test */
    public function review_enforces_excerpt_limit_under_500()
    {
        $longExcerpt = str_repeat('ا', 600);
        $llmResponse = json_encode([
            'hints' => [],
            'suggested_tags' => [],
            'irrelevant_tags' => [],
            'slug_suggestion' => null,
            'excerpt' => $longExcerpt,
            'table_suggestion' => null,
            'newsletter_draft' => null,
            'cleaned_html' => '<p>test</p>',
        ]);

        Http::fake([
            'http://fake-llm:8000/*' => Http::response([
                'choices' => [['message' => ['content' => $llmResponse]]],
            ], 200),
        ]);

        $response = $this->actingAs($this->editor)
            ->postJson('/api/contents/review', [
                'title' => 'عنوان',
                'body' => 'متن',
            ]);

        $response->assertStatus(200);
        $excerpt = $response->json('data.excerpt');
        $this->assertLessThanOrEqual(480, mb_strlen($excerpt));
    }

    /** @test */
    public function review_strips_markdown_code_blocks_from_llm_output()
    {
        $llmResponse = "```json\n" . json_encode([
            'hints' => ['نکته ۱'],
            'suggested_tags' => [],
            'irrelevant_tags' => [],
            'slug_suggestion' => 'test',
            'excerpt' => 'خلاصه',
            'table_suggestion' => null,
            'newsletter_draft' => null,
            'cleaned_html' => '<p>ok</p>',
        ]) . "\n```";

        Http::fake([
            'http://fake-llm:8000/*' => Http::response([
                'choices' => [['message' => ['content' => $llmResponse]]],
            ], 200),
        ]);

        $response = $this->actingAs($this->editor)
            ->postJson('/api/contents/review', [
                'title' => 'عنوان',
                'body' => 'متن',
            ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.slug_suggestion', 'test');
    }

    /** @test */
    public function review_cleans_white_background_from_html()
    {
        $llmResponse = json_encode([
            'hints' => [],
            'suggested_tags' => [],
            'irrelevant_tags' => [],
            'slug_suggestion' => null,
            'excerpt' => '',
            'table_suggestion' => null,
            'newsletter_draft' => null,
            'cleaned_html' => '<p style="background-color: #fff; color: #333;">متن با پس‌زمینه سفید</p>',
        ]);

        Http::fake([
            'http://fake-llm:8000/*' => Http::response([
                'choices' => [['message' => ['content' => $llmResponse]]],
            ], 200),
        ]);

        $response = $this->actingAs($this->editor)
            ->postJson('/api/contents/review', [
                'title' => 'عنوان',
                'body' => '<p style="background-color: #fff;">متن</p>',
            ]);

        $response->assertStatus(200);
        $html = $response->json('data.cleaned_html');
        $this->assertStringNotContainsString('background-color: #fff', $html);
        $this->assertStringNotContainsString('background-color:#fff', $html);
    }

    /** @test */
    public function unauthenticated_user_cannot_access_review()
    {
        $response = $this->postJson('/api/contents/review', [
            'title' => 'test',
            'body' => 'test',
        ]);

        $response->assertStatus(401);
    }
}