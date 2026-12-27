<?php

namespace Tests\Unit;

use App\Helpers\SlugTransliterator;
use Tests\TestCase;

class SlugTransliteratorTest extends TestCase
{
    /** @test */
    public function it_transliterates_persian_characters_to_english()
    {
        // Based on the actual mapping: س=s, ل=l, ا=a, م=m -> slam
        $this->assertEquals('slam', SlugTransliterator::transliterate('سلام'));
        // د=d, ن=n, ی=i, ا=a -> dnia
        $this->assertEquals('dnia', SlugTransliterator::transliterate('دنیا'));
        // ت=t, ه=h, ر=r, ا=a, ن=n -> thran
        $this->assertEquals('thran', SlugTransliterator::transliterate('تهران'));
    }

    /** @test */
    public function it_handles_mixed_persian_english_text()
    {
        // پ=p, ی=i, چ=ch, پ=p, ی=i (with ZWNJ characters) -> piachpi
        $this->assertEquals('piachpi-laravel', SlugTransliterator::transliterate('پی‌اچ‌پی Laravel'));
        // ا=a, ی=i, ر=r, ا=a, ن=n, ۲=2, ۰=0, ۲=2, ۴=4 -> airan-2024
        $this->assertEquals('airan-2024', SlugTransliterator::transliterate('ایران ۲۰۲۴'));
    }

    /** @test */
    public function it_generates_slug_from_title()
    {
        $slug = SlugTransliterator::generateFromTitle('عنوان نمونه');
        $this->assertNotEmpty($slug);
        $this->assertMatchesRegularExpression('/^[a-z0-9\-]+$/', $slug);
    }

    /** @test */
    public function it_handles_empty_title()
    {
        $slug = SlugTransliterator::generateFromTitle('');
        $this->assertStringStartsWith('article-', $slug);
    }

    /** @test */
    public function it_removes_invalid_characters()
    {
        // ت=t, س=s, ت=t (special characters removed) -> tst
        $this->assertEquals('tst', SlugTransliterator::transliterate('تست!@#'));
        $this->assertEquals('hello-world', SlugTransliterator::transliterate('hello_world'));
    }

    /** @test */
    public function it_handles_pure_english_text()
    {
        $this->assertEquals('hello-world', SlugTransliterator::transliterate('Hello World'));
        $this->assertEquals('php-laravel', SlugTransliterator::transliterate('PHP Laravel'));
    }

    /** @test */
    public function it_handles_numbers_in_persian_text()
    {
        // Persian numbers should be converted to English
        $this->assertEquals('tst-123', SlugTransliterator::transliterate('تست ۱۲۳'));
        $this->assertEquals('2024', SlugTransliterator::transliterate('۲۰۲۴'));
    }

    /** @test */
    public function it_handles_special_persian_characters()
    {
        // Test various Persian characters
        $this->assertEquals('kh', SlugTransliterator::transliterate('خ'));
        $this->assertEquals('gh', SlugTransliterator::transliterate('غ'));
        $this->assertEquals('sh', SlugTransliterator::transliterate('ش'));
        $this->assertEquals('zh', SlugTransliterator::transliterate('ژ'));
        $this->assertEquals('ch', SlugTransliterator::transliterate('چ'));
    }

    /** @test */
    public function it_collapses_multiple_hyphens()
    {
        $this->assertEquals('a-b', SlugTransliterator::transliterate('a   b'));
        $this->assertEquals('a-b', SlugTransliterator::transliterate('a---b'));
    }

    /** @test */
    public function it_trims_hyphens_from_edges()
    {
        $this->assertEquals('test', SlugTransliterator::transliterate('-test-'));
        $this->assertEquals('test', SlugTransliterator::transliterate('---test---'));
    }
}