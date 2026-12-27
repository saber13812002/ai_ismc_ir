<?php

namespace Tests\Feature;

use App\Models\Content;
use App\Models\DailyPick;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class ContentPulseAndAudioTest extends TestCase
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
            'title' => 'محتوای تست نبض',
            'slug' => 'test-pulse-article',
            'body' => 'متن محتوا',
            'status' => 'منتشر شده',
            'type' => 'مقاله',
            'author_id' => $this->admin->id,
            'published_at' => now(),
        ]);
    }

    /** @test */
    public function short_read_at_and_deep_read_at_are_mutually_exclusive()
    {
        // Test at model level
        $content = new Content([
            'title' => 'تست',
            'slug' => 'test',
            'body' => 'متن',
            'status' => 'پیش‌نویس',
            'type' => 'مقاله',
            'author_id' => $this->admin->id,
        ]);

        // Setting short_read_at should clear deep_read_at
        $content->setPulseField('short_read_at', true);
        $content->setPulseField('deep_read_at', true);
        
        $this->assertNull($content->short_read_at);
        $this->assertNotNull($content->deep_read_at);

        // Setting deep_read_at should clear short_read_at
        $content->setPulseField('deep_read_at', true);
        $content->setPulseField('short_read_at', true);
        
        $this->assertNotNull($content->short_read_at);
        $this->assertNull($content->deep_read_at);
    }

    /** @test */
    public function validate_pulse_fields_returns_false_when_both_set()
    {
        $content = new Content([
            'title' => 'تست',
            'slug' => 'test',
            'body' => 'متن',
            'status' => 'پیش‌نویس',
            'type' => 'مقاله',
            'author_id' => $this->admin->id,
        ]);

        $content->short_read_at = now();
        $content->deep_read_at = now();

        $this->assertFalse($content->validatePulseFields());

        $content->deep_read_at = null;
        $this->assertTrue($content->validatePulseFields());
    }

    /** @test */
    public function audio_file_upload_works()
    {
        Storage::fake('public');

        $file = UploadedFile::fake()->create('audio.mp3', 1024, 'audio/mpeg');

        $response = $this->actingAs($this->admin)
            ->postJson('/api/uploads/audio', [
                'file' => $file,
            ]);

        $response->assertStatus(201)
            ->assertJsonStructure([
                'message',
                'path',
                'url',
                'original_name',
                'file_size',
            ]);

        $this->assertStringContainsString('audio', $response->json('path'));
    }

    /** @test */
    public function has_audio_flag_is_set_correctly()
    {
        // Content without audio
        $this->assertFalse($this->content->hasAudioFile());
        $this->assertNull($this->content->audio_file_path);

        // Set audio path
        $this->content->update([
            'audio_file_path' => 'audio/test-file.mp3',
            'has_audio' => true,
        ]);

        $this->content->refresh();
        $this->assertTrue($this->content->hasAudioFile());
        $this->assertDatabaseHas('contents', [
            'id' => $this->content->id,
            'has_audio' => true,
        ]);
        $this->assertEquals('audio/test-file.mp3', $this->content->audio_file_path);
    }

    /** @test */
    public function daily_pick_can_be_set_and_retrieved()
    {
        $response = $this->actingAs($this->admin)
            ->postJson("/api/contents/{$this->content->id}/daily-pick");

        $response->assertStatus(200);

        // Retrieve the daily pick
        $dailyPick = DailyPick::getDailyPick();
        
        $this->assertNotNull($dailyPick);
        $this->assertEquals($this->content->id, $dailyPick->content_id);
        $this->assertEquals(now()->toDateString(), $dailyPick->pick_date->toDateString());
    }

    /** @test */
    public function only_one_daily_pick_per_day()
    {
        $content2 = Content::create([
            'title' => 'محتوای دوم',
            'slug' => 'second-pulse-article',
            'body' => 'متن',
            'status' => 'منتشر شده',
            'type' => 'مقاله',
            'author_id' => $this->admin->id,
            'published_at' => now(),
        ]);

        // Set first daily pick
        DailyPick::setDailyPick($this->content->id);
        
        // Set second daily pick (should replace the first)
        DailyPick::setDailyPick($content2->id);

        $dailyPick = DailyPick::getDailyPick();
        
        $this->assertNotNull($dailyPick);
        $this->assertEquals($content2->id, $dailyPick->content_id);
        
        // Should only be one daily pick for today
        $this->assertEquals(1, DailyPick::whereDate('pick_date', now()->toDateString())->count());
    }

    /** @test */
    public function daily_pick_endpoint_returns_correct_data()
    {
        DailyPick::setDailyPick($this->content->id);

        $response = $this->getJson('/api/public/daily-pick');

        $response->assertStatus(200)
            ->assertJsonStructure([
                'data' => ['id', 'title', 'slug', 'body'],
            ]);

        $this->assertEquals($this->content->id, $response->json('data.id'));
    }

    /** @test */
    public function daily_pick_endpoint_returns_null_when_not_set()
    {
        $response = $this->getJson('/api/public/daily-pick');

        $response->assertStatus(200)
            ->assertJson(['data' => null]);
    }
}