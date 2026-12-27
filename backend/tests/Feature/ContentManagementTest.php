<?php

namespace Tests\Feature;

use App\Models\Content;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class ContentManagementTest extends TestCase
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
            'slug' => 'test-content-article',
            'body' => 'متن محتوا',
            'status' => 'منتشر شده',
            'type' => 'مقاله',
            'author_id' => $this->admin->id,
            'published_at' => now(),
        ]);
    }

    /** @test */
    public function content_can_be_soft_deleted()
    {
        $response = $this->actingAs($this->admin)
            ->deleteJson("/api/contents/{$this->content->id}");

        $response->assertStatus(200);

        // Content should be soft deleted (still exists in DB but deleted_at is set)
        $this->assertSoftDeleted('contents', ['id' => $this->content->id]);
    }

    /** @test */
    public function trashed_content_can_be_restored()
    {
        // First soft delete
        $this->content->delete();
        $this->assertSoftDeleted($this->content);

        $response = $this->actingAs($this->admin)
            ->postJson("/api/contents/{$this->content->id}/restore");

        $response->assertStatus(200);

        $this->content->refresh();
        $this->assertNull($this->content->deleted_at);
        $this->assertNotSoftDeleted($this->content);
    }

    /** @test */
    public function trashed_content_can_be_force_deleted()
    {
        // First soft delete
        $this->content->delete();
        $this->assertSoftDeleted($this->content);

        $response = $this->actingAs($this->admin)
            ->deleteJson("/api/contents/{$this->content->id}/force-delete");

        $response->assertStatus(200);

        // Content should be permanently gone
        $this->assertDatabaseMissing('contents', ['id' => $this->content->id]);
    }

    /** @test */
    public function slug_conflict_with_trashed_content_modifies_the_trashed_one()
    {
        // Create a content and soft delete it
        $trashedContent = Content::create([
            'title' => 'محتوای حذف شده',
            'slug' => 'conflicting-slug',
            'body' => 'متن',
            'status' => 'پیش‌نویس',
            'type' => 'مقاله',
            'author_id' => $this->admin->id,
        ]);
        $trashedContent->delete();

        // Use the service method to resolve conflict - generateUniqueSlug handles the trashed content
        $service = app(\App\Services\ContentService::class);
        $resolvedSlug = $service->generateUniqueSlug('conflicting-slug');

        // The trashed content's slug should have been modified
        $trashedContent->refresh();
        $this->assertNotEquals('conflicting-slug', $trashedContent->slug);
        $this->assertStringStartsWith('conflicting-slug-', $trashedContent->slug);
    }

    /** @test */
    public function slug_conflict_with_active_content_appends_number()
    {
        // Create an active content
        $activeContent = Content::create([
            'title' => 'محتوای فعال',
            'slug' => 'existing-slug',
            'body' => 'متن',
            'status' => 'پیش‌نویس',
            'type' => 'مقاله',
            'author_id' => $this->admin->id,
        ]);

        // Use the service method to resolve conflict
        $service = app(\App\Services\ContentService::class);
        $resolvedSlug = $service->generateUniqueSlug('existing-slug');

        // Should append -2 since 'existing-slug' is taken by active content
        $this->assertEquals('existing-slug-2', $resolvedSlug);

        // Create a content with the resolved slug so the next call finds a conflict
        Content::create([
            'title' => 'محتوای دوم',
            'slug' => $resolvedSlug,
            'body' => 'متن دوم',
            'status' => 'پیش‌نویس',
            'type' => 'مقاله',
            'author_id' => $this->admin->id,
        ]);

        // Now both 'existing-slug' and 'existing-slug-2' are taken, should get -3
        $resolvedSlug2 = $service->generateUniqueSlug('existing-slug');
        $this->assertEquals('existing-slug-3', $resolvedSlug2);
    }

    /** @test */
    public function preview_endpoint_works_for_authenticated_users()
    {
        $response = $this->actingAs($this->admin)
            ->getJson("/api/preview/contents/{$this->content->slug}");

        $response->assertStatus(200)
            ->assertJsonStructure([
                'data' => ['id', 'title', 'slug', 'body', 'status'],
            ]);
    }

    /** @test */
    public function publish_works_correctly()
    {
        // Create draft content
        $draft = Content::create([
            'title' => 'پیش‌نویس',
            'slug' => 'draft-article',
            'body' => 'متن پیش‌نویس',
            'status' => 'پیش‌نویس',
            'type' => 'مقاله',
            'author_id' => $this->admin->id,
        ]);

        $response = $this->actingAs($this->admin)
            ->postJson("/api/contents/{$draft->id}/publish");

        $response->assertStatus(200);

        $draft->refresh();
        $this->assertEquals('منتشر شده', $draft->status);
        $this->assertNotNull($draft->published_at);
    }

    /** @test */
    public function unpublish_works_correctly()
    {
        // Content is already published from setUp
        $response = $this->actingAs($this->admin)
            ->postJson("/api/contents/{$this->content->id}/unpublish");

        $response->assertStatus(200);

        $this->content->refresh();
        $this->assertEquals('پیش‌نویس', $this->content->status);
        $this->assertNull($this->content->published_at);
    }
}