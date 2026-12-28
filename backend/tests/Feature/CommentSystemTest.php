<?php

namespace Tests\Feature;

use App\Models\Comment;
use App\Models\Content;
use App\Models\SiteSetting;
use App\Models\User;
use App\Services\AiModerationService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class CommentSystemTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;
    private User $regularUser;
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

        $this->regularUser = User::factory()->create();

        $this->content = Content::create([
            'title' => 'تست کامنت',
            'slug' => 'test-comment-article',
            'body' => 'متن محتوا برای تست',
            'status' => 'منتشر شده',
            'type' => 'مقاله',
            'author_id' => $this->admin->id,
            'published_at' => now(),
        ]);
    }

    /** @test */
    public function authenticated_user_can_post_a_comment()
    {
        $response = $this->actingAs($this->regularUser)
            ->postJson("/api/public/contents/{$this->content->slug}/comments", [
                'body' => 'این یک نظر آزمایشی است',
            ]);

        $response->assertStatus(201)
            ->assertJsonStructure([
                'message',
                'data' => ['id', 'content_id', 'body', 'status'],
            ]);

        $this->assertDatabaseHas('comments', [
            'body' => 'این یک نظر آزمایشی است',
            'content_id' => $this->content->id,
            'user_id' => $this->regularUser->id,
        ]);
    }

    /** @test */
    public function unauthenticated_user_gets_401()
    {
        $response = $this->postJson("/api/public/contents/{$this->content->slug}/comments", [
            'body' => 'نظر بدون ورود',
        ]);

        $response->assertStatus(401);
    }

    /** @test */
    public function threaded_replies_work_with_parent_id()
    {
        $parentComment = Comment::create([
            'content_id' => $this->content->id,
            'user_id' => $this->regularUser->id,
            'name' => 'کاربر عادی',
            'body' => 'نظر اصلی',
            'status' => 'approved',
        ]);

        $response = $this->actingAs($this->regularUser)
            ->postJson("/api/public/contents/{$this->content->slug}/comments", [
                'body' => 'این یک پاسخ است',
                'parent_id' => $parentComment->id,
            ]);

        $response->assertStatus(201);

        $this->assertDatabaseHas('comments', [
            'body' => 'این یک پاسخ است',
            'parent_id' => $parentComment->id,
        ]);

        // Verify reply relationship
        $parentComment->refresh();
        $this->assertCount(1, $parentComment->replies);
        $this->assertEquals('این یک پاسخ است', $parentComment->replies->first()->body);
    }

    /** @test */
    public function comment_likes_increment()
    {
        $comment = Comment::create([
            'content_id' => $this->content->id,
            'user_id' => $this->regularUser->id,
            'name' => 'کاربر',
            'body' => 'نظر برای لایک',
            'status' => 'approved',
            'likes_count' => 0,
        ]);

        $response = $this->postJson("/api/public/contents/{$this->content->slug}/comments/{$comment->id}/like");

        $response->assertStatus(200)
            ->assertJson(['likes_count' => 1]);

        $comment->refresh();
        $this->assertEquals(1, $comment->likes_count);
    }

    /** @test */
    public function editorial_reply_can_be_created_by_admin()
    {
        $comment = Comment::create([
            'content_id' => $this->content->id,
            'user_id' => $this->regularUser->id,
            'name' => 'کاربر',
            'body' => 'نظر برای پاسخ سرمقاله‌ای',
            'status' => 'approved',
        ]);

        $response = $this->actingAs($this->admin)
            ->postJson("/api/comments/{$comment->id}/editorial-reply", [
                'body' => 'این پاسخ سرمقاله‌ای است',
            ]);

        $response->assertStatus(201);

        $this->assertDatabaseHas('comments', [
            'body' => 'این پاسخ سرمقاله‌ای است',
            'parent_id' => $comment->id,
            'is_editorial' => true,
            'status' => 'approved',
        ]);
    }

    /** @test */
    public function public_index_includes_nested_replies_of_replies()
    {
        // سطح ۰: کامنت اصلی تایید شده
        $topLevel = Comment::create([
            'content_id' => $this->content->id,
            'user_id' => $this->regularUser->id,
            'name' => 'کاربر عادی',
            'body' => 'نظر اصلی',
            'status' => 'approved',
        ]);

        // سطح ۱: پاسخ تایید شده
        $reply = Comment::create([
            'content_id' => $this->content->id,
            'user_id' => $this->regularUser->id,
            'name' => 'کاربر عادی',
            'body' => 'پاسخ سطح یک',
            'parent_id' => $topLevel->id,
            'status' => 'approved',
        ]);

        // سطح ۲: پاسخِ پاسخ (تودرتو) — قبلی در API ظاهر نمی‌شد
        $nestedReply = Comment::create([
            'content_id' => $this->content->id,
            'user_id' => $this->admin->id,
            'name' => 'مدیر',
            'body' => 'پاسخ جدید تودرتو',
            'parent_id' => $reply->id,
            'status' => 'approved',
        ]);

        // پاسخ رد شده باید excluded شود
        Comment::create([
            'content_id' => $this->content->id,
            'user_id' => $this->regularUser->id,
            'name' => 'کاربر عادی',
            'body' => 'پاسخ رد شده',
            'parent_id' => $reply->id,
            'status' => 'rejected',
        ]);

        $response = $this->getJson("/api/v1/articles/{$this->content->slug}/comments");

        $response->assertStatus(200);

        $data = $response->json('data');
        $this->assertCount(1, $data);
        $this->assertEquals($topLevel->id, $data[0]['id']);

        // سطح ۱ در پاسخ
        $replies = $data[0]['replies'];
        $this->assertCount(1, $replies);
        $this->assertEquals($reply->id, $replies[0]['id']);

        // سطح ۲ (تودرتو) باید در پاسخ باشد — رگرسیون اصلی
        $nested = $replies[0]['replies'];
        $this->assertCount(1, $nested);
        $this->assertEquals($nestedReply->id, $nested[0]['id']);
        $this->assertEquals('پاسخ جدید تودرتو', $nested[0]['body']);
    }

    /** @test */
    public function ai_moderation_service_returns_flag_for_review_when_disabled()
    {
        // Ensure AI moderation is disabled
        $settings = SiteSetting::getSettings();
        $settings->update([
            'ai_moderation_enabled' => false,
            'ai_moderation_master_prompt' => null,
        ]);

        $comment = Comment::create([
            'content_id' => $this->content->id,
            'user_id' => $this->regularUser->id,
            'name' => 'کاربر',
            'body' => 'متن کامنت برای تست',
            'status' => 'pending',
        ]);

        $service = app(AiModerationService::class);
        $result = $service->moderate($comment, $this->content);

        $this->assertEquals('flag_for_review', $result['action']);
        $this->assertNull($result['score']);
        $this->assertStringContainsString('not configured', $result['reason']);
    }
}