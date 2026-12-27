<?php

namespace Tests\Feature;

use App\Models\Content;
use App\Models\ContentSuggestion;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class ContentSuggestionTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;
    private Content $content;
    private Content $relatedContent;
    private Content $relatedContent2;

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
            'title' => 'محتوای اصلی',
            'slug' => 'main-article',
            'body' => 'متن محتوا',
            'status' => 'منتشر شده',
            'type' => 'مقاله',
            'author_id' => $this->admin->id,
            'published_at' => now(),
        ]);

        $this->relatedContent = Content::create([
            'title' => 'محتوای مرتبط',
            'slug' => 'related-article',
            'body' => 'متن محتوا مرتبط',
            'status' => 'منتشر شده',
            'type' => 'مقاله',
            'author_id' => $this->admin->id,
            'published_at' => now(),
        ]);

        $this->relatedContent2 = Content::create([
            'title' => 'محتوای مرتبط دوم',
            'slug' => 'related-article-2',
            'body' => 'متن محتوا مرتبط دوم',
            'status' => 'منتشر شده',
            'type' => 'مقاله',
            'author_id' => $this->admin->id,
            'published_at' => now(),
        ]);
    }

    /** @test */
    public function content_suggestions_can_be_listed()
    {
        ContentSuggestion::create([
            'content_id' => $this->content->id,
            'type' => 'related_article',
            'suggested_id' => $this->relatedContent->id,
            'suggested_type' => 'content',
            'confidence' => 85.5,
            'status' => 'pending',
        ]);

        $response = $this->actingAs($this->admin)
            ->getJson('/api/content-suggestions');

        $response->assertStatus(200)
            ->assertJsonStructure([
                'data' => [
                    '*' => ['id', 'content', 'type', 'suggested_type', 'confidence', 'status'],
                ],
                'meta' => ['current_page', 'per_page', 'total', 'last_page'],
            ]);

        $this->assertCount(1, $response->json('data'));
    }

    /** @test */
    public function suggestions_can_be_filtered_by_status()
    {
        ContentSuggestion::create([
            'content_id' => $this->content->id,
            'type' => 'related_article',
            'suggested_id' => $this->relatedContent->id,
            'suggested_type' => 'content',
            'confidence' => 85.5,
            'status' => 'pending',
        ]);

        ContentSuggestion::create([
            'content_id' => $this->content->id,
            'type' => 'suggested_tag',
            'suggested_id' => 1,
            'suggested_type' => 'tag',
            'confidence' => 70.0,
            'status' => 'approved',
        ]);

        // Filter by pending
        $response = $this->actingAs($this->admin)
            ->getJson('/api/content-suggestions?status=pending');

        $response->assertStatus(200);
        $this->assertCount(1, $response->json('data'));
        $this->assertEquals('pending', $response->json('data.0.status'));

        // Filter by approved
        $response = $this->actingAs($this->admin)
            ->getJson('/api/content-suggestions?status=approved');

        $response->assertStatus(200);
        $this->assertCount(1, $response->json('data'));
        $this->assertEquals('approved', $response->json('data.0.status'));
    }

    /** @test */
    public function suggestion_can_be_approved()
    {
        $suggestion = ContentSuggestion::create([
            'content_id' => $this->content->id,
            'type' => 'related_article',
            'suggested_id' => $this->relatedContent->id,
            'suggested_type' => 'content',
            'confidence' => 85.5,
            'status' => 'pending',
        ]);

        $response = $this->actingAs($this->admin)
            ->postJson("/api/content-suggestions/{$suggestion->id}/approve");

        $response->assertStatus(200)
            ->assertJson(['message' => 'Suggestion approved.']);

        $suggestion->refresh();
        $this->assertEquals('approved', $suggestion->status);
    }

    /** @test */
    public function suggestion_can_be_rejected()
    {
        $suggestion = ContentSuggestion::create([
            'content_id' => $this->content->id,
            'type' => 'related_article',
            'suggested_id' => $this->relatedContent->id,
            'suggested_type' => 'content',
            'confidence' => 85.5,
            'status' => 'pending',
        ]);

        $response = $this->actingAs($this->admin)
            ->postJson("/api/content-suggestions/{$suggestion->id}/reject");

        $response->assertStatus(200)
            ->assertJson(['message' => 'Suggestion rejected.']);

        $suggestion->refresh();
        $this->assertEquals('rejected', $suggestion->status);
    }

    /** @test */
    public function suggestion_can_be_deleted()
    {
        $suggestion = ContentSuggestion::create([
            'content_id' => $this->content->id,
            'type' => 'related_article',
            'suggested_id' => $this->relatedContent->id,
            'suggested_type' => 'content',
            'confidence' => 85.5,
            'status' => 'pending',
        ]);

        $response = $this->actingAs($this->admin)
            ->deleteJson("/api/content-suggestions/{$suggestion->id}");

        $response->assertStatus(200);

        $this->assertDatabaseMissing('content_suggestions', ['id' => $suggestion->id]);
    }

    /** @test */
    public function related_articles_are_returned_in_show_published()
    {
        // Create an approved related article suggestion
        ContentSuggestion::create([
            'content_id' => $this->content->id,
            'type' => 'related_article',
            'suggested_id' => $this->relatedContent->id,
            'suggested_type' => 'content',
            'confidence' => 85.5,
            'status' => 'approved',
        ]);

        $response = $this->getJson("/api/public/contents/{$this->content->slug}");

        $response->assertStatus(200)
            ->assertJsonStructure([
                'data' => [
                    'id',
                    'title',
                    'slug',
                    'related_articles' => [
                        '*' => ['id', 'title', 'slug'],
                    ],
                ],
            ]);

        $relatedArticles = $response->json('data.related_articles');
        $this->assertCount(1, $relatedArticles);
        $this->assertEquals($this->relatedContent->id, $relatedArticles[0]['id']);
        $this->assertEquals('related-article', $relatedArticles[0]['slug']);
    }

    /** @test */
    public function related_articles_endpoint_returns_approved_suggestions()
    {
        ContentSuggestion::create([
            'content_id' => $this->content->id,
            'type' => 'related_article',
            'suggested_id' => $this->relatedContent->id,
            'suggested_type' => 'content',
            'confidence' => 85.5,
            'status' => 'approved',
        ]);

        // Create a pending suggestion with a different content to avoid unique constraint violation
        ContentSuggestion::create([
            'content_id' => $this->content->id,
            'type' => 'related_article',
            'suggested_id' => $this->relatedContent2->id,
            'suggested_type' => 'content',
            'confidence' => 75.0,
            'status' => 'pending',
        ]);

        $response = $this->getJson("/api/public/contents/{$this->content->slug}/related-articles");

        $response->assertStatus(200)
            ->assertJsonStructure([
                'data' => [
                    '*' => ['id', 'title', 'slug'],
                ],
            ]);

        // Should only return the approved one
        $this->assertCount(1, $response->json('data'));
    }

    /** @test */
    public function related_articles_returns_empty_when_no_approved_suggestions()
    {
        // Create only a pending suggestion
        ContentSuggestion::create([
            'content_id' => $this->content->id,
            'type' => 'related_article',
            'suggested_id' => $this->relatedContent->id,
            'suggested_type' => 'content',
            'confidence' => 85.5,
            'status' => 'pending',
        ]);

        $response = $this->getJson("/api/public/contents/{$this->content->slug}/related-articles");

        $response->assertStatus(200);
        $this->assertEmpty($response->json('data'));
    }
}