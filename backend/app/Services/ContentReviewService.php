<?php

namespace App\Services;

use App\Models\AiProvider;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class ContentReviewService
{
    /**
     * بررسی محتوا با استفاده از هوش مصنوعی و بازگرداندن خروجی ساختاریافته
     */
    public function review(array $payload): array
    {
        $provider = AiProvider::getActiveProvider();

        if (! $provider) {
            throw new \Exception('هیچ ارائه‌دهنده هوش مصنوعی فعالی وجود ندارد.', 503);
        }

        // فقط provider های فعال و قابل دسترسی
        $url = rtrim($provider->base_url, '/') . $provider->endpoint;
        $apiKey = $provider->getDecryptedApiKey();

        // ساخت پرامپت سیستم بر اساس خروجی مورد انتظار
        $systemPrompt = $this->buildSystemPrompt($payload);

        try {
            $request = Http::timeout(60)->connectTimeout(10);

            if ($provider->auth_method === 'bearer' && $apiKey) {
                $request = $request->withToken($apiKey);
            } elseif ($provider->auth_method === 'header' && $apiKey && $provider->auth_header_name) {
                $request = $request->withHeaders([
                    $provider->auth_header_name => $apiKey,
                ]);
            }

            $response = $request->post($url, [
                'model' => $provider->default_model ?? 'gpt-4',
                'messages' => [
                    ['role' => 'system', 'content' => $systemPrompt],
                    ['role' => 'user', 'content' => json_encode($payload, JSON_UNESCAPED_UNICODE)],
                ],
                'temperature' => 0.3,
            ]);

            if (! $response->successful()) {
                Log::warning('Content Review: LLM call failed', [
                    'status' => $response->status(),
                    'body' => $response->body(),
                ]);
                throw new \Exception('خطا در برقراری ارتباط با سرویس هوش مصنوعی.', 502);
            }

            $data = $response->json();
            $llmOutput = $data['choices'][0]['message']['content'] ?? '';

            // تلاش برای پارس JSON از خروجی
            $result = $this->parseAndValidateOutput($llmOutput, $payload);

            return $result;

        } catch (\Illuminate\Http\Client\ConnectionException $e) {
            Log::error('Content Review: connection error', [
                'base_url' => $provider->base_url,
                'error' => $e->getMessage(),
            ]);
            throw new \Exception('عدم امکان برقراری اتصال با ارائه‌دهنده هوش مصنوعی.', 504);
        } catch (\Throwable $e) {
            Log::error('Content Review: exception during LLM call', [
                'error' => $e->getMessage(),
            ]);
            throw $e;
        }
    }

    /**
     * ساخت پرامپت سیستم برای LLM
     */
    private function buildSystemPrompt(array $payload): string
    {
        return <<<PROMPT
        You are an expert editorial assistant for a Persian news/content management system.
        Analyze the provided post content (title, body, excerpt, status, current tags) and return a strictly structured JSON response with the following fields:

        1. "hints": Array of strings containing constructive feedback on text quality, structure, tone, and readability.
        2. "suggested_tags": Array of objects with "name" key, suggesting relevant tags for this post. Do not include tags that are already in the current_tags list.
        3. "irrelevant_tags": Array of strings listing tags from the current_tags list that are NOT relevant to this specific post content.
        4. "slug_suggestion": A string containing a SEO-friendly, English slug for the post (lowercase, hyphens instead of spaces).
        5. "excerpt": A short summary of the post, strictly under 450 characters (to be safe within the 500 limit).
        6. "table_suggestion": An object with "title", "columns" (array), and "rows" (array of arrays) representing a summary or comparison table relevant to the content. If no table makes sense, return null.
        7. "newsletter_draft": An object with "subject" and "body" keys for a promotional email about this post.
        8. "cleaned_html": The HTML body of the post with all inline styles setting background-color/background to white (#fff, #ffffff, white, rgb(255,255,255)) REMOVED or cleaned up so it blends with dark/light themes. Keep the rest of the HTML intact.

        Return ONLY valid JSON. Do not include markdown formatting like ```json ... ```.
        PROMPT;
    }

    /**
     * پارس و اعتبارسنجی خروجی LLM
     */
    private function parseAndValidateOutput(string $output, array $payload): array
    {
        // حذف可能的 markdown blocks
        $output = preg_replace('/^```json\s*|\s*```$/', '', trim($output));

        $result = json_decode($output, true);

        if (json_last_error() !== JSON_ERROR_NONE) {
            Log::error('Content Review: Failed to parse LLM JSON output', [
                'raw_output' => $output,
                'json_error' => json_last_error_msg(),
            ]);
            throw new \Exception('پاسخ دریافتی از هوش مصنوعی معتبر نیست (JSON).', 500);
        }

        // اطمینان از وجود فیلدهای ضروری و فرمت مناسب
        $validated = [
            'hints' => $this->ensureArray($result['hints'] ?? []),
            'suggested_tags' => $this->ensureSuggestedTagsArray($result['suggested_tags'] ?? []),
            'irrelevant_tags' => $this->ensureArray($result['irrelevant_tags'] ?? []),
            'slug_suggestion' => is_string($result['slug_suggestion'] ?? null) ? $result['slug_suggestion'] : null,
            'excerpt' => $this->enforceExcerptLimit($result['excerpt'] ?? ''),
            'table_suggestion' => is_array($result['table_suggestion'] ?? null) ? $result['table_suggestion'] : null,
            'newsletter_draft' => is_array($result['newsletter_draft'] ?? null) ? $result['newsletter_draft'] : null,
            'cleaned_html' => is_string($result['cleaned_html'] ?? null) ? $result['cleaned_html'] : ($payload['body'] ?? ''),
        ];

        // اعمال منطق اضافی مثل پاک‌سازی قطعی white background با DOMDocument
        $validated['cleaned_html'] = $this->strictCleanWhiteBackground($validated['cleaned_html']);

        return $validated;
    }

    private function ensureArray($data): array
    {
        if (is_array($data)) {
            return array_values(array_filter($data, fn($item) => is_string($item) || is_array($item)));
        }
        if (is_string($data) && !empty($data)) {
            return [$data];
        }
        return [];
    }

    private function ensureSuggestedTagsArray($data): array
    {
        $tags = [];
        foreach ($this->ensureArray($data) as $item) {
            if (is_array($item) && isset($item['name']) && is_string($item['name'])) {
                $tags[] = ['name' => trim($item['name'])];
            } elseif (is_string($item) && !empty(trim($item))) {
                $tags[] = ['name' => trim($item)];
            }
        }
        return $tags;
    }

    private function enforceExcerptLimit(string $excerpt): string
    {
        // حذف فاصله‌های اضافی و محدودیت ۴۸۰ کاراکتر برای اطمینان (سقف ۵۰۰)
        $excerpt = trim(preg_replace('/\s+/', ' ', $excerpt));
        if (mb_strlen($excerpt) > 480) {
            return mb_substr($excerpt, 0, 477) . '...';
        }
        return $excerpt;
    }

    /**
     * پاک‌سازی سخت‌گیرانه پس‌زمینه سفید از HTML با استفاده از DOMDocument
     */
    private function strictCleanWhiteBackground(string $html): string
    {
        if (empty($html)) {
            return $html;
        }

        // الگوهای رنگ سفید
        $whitePatterns = [
            '/background-color\s*:\s*(#fff|#ffffff|white|rgb\(255\s*,\s*255\s*,\s*255\))\s*;?/i',
            '/background\s*:\s*(#fff|#ffffff|white|rgb\(255\s*,\s*255\s*,\s*255\))\s*;?/i',
        ];

        // استفاده از DOMDocument برای جلوگیری از خراب شدن HTML
        $dom = new \DOMDocument();
        libxml_use_internal_errors(true);
        $dom->loadHTML(mb_convert_encoding($html, 'HTML-ENTITIES', 'UTF-8'), LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD);
        libxml_clear_errors();

        $xpath = new \DOMXPath($dom);
        $nodes = $xpath->query('//*[@style]');

        if ($nodes) {
            foreach ($nodes as $node) {
                $style = $node->getAttribute('style');
                $cleanedStyle = preg_replace($whitePatterns, '', $style);

                // اگر استایل فقط شامل فاصله بود، آن را حذف کن
                if (trim($cleanedStyle) === '') {
                    $node->removeAttribute('style');
                } else {
                    $node->setAttribute('style', $cleanedStyle);
                }
            }
        }

        $cleanedHtml = $dom->saveHTML();

        // بازگرداندن به فرمت اصلی اگر HTML تغییر نکرده باشد
        return $cleanedHtml ?: $html;
    }

    /**
     * بررسی سلامت اتصال به ارائه‌دهنده فعال
     */
    public function checkHealth(): array
    {
        $provider = AiProvider::getActiveProvider();

        if (! $provider) {
            return ['available' => false, 'reason' => 'هیچ ارائه‌دهنده هوش مصنوعی فعالی وجود ندارد.'];
        }

        try {
            $url = rtrim($provider->base_url, '/') . $provider->endpoint;
            $apiKey = $provider->getDecryptedApiKey();

            $request = Http::timeout(10)->connectTimeout(5);

            if ($provider->auth_method === 'bearer' && $apiKey) {
                $request = $request->withToken($apiKey);
            } elseif ($provider->auth_method === 'header' && $apiKey && $provider->auth_header_name) {
                $request = $request->withHeaders([
                    $provider->auth_header_name => $apiKey,
                ]);
            }

            // یک درخواست minimal برای تست
            $response = $request->post($url, [
                'model' => $provider->default_model ?? 'gpt-4',
                'messages' => [['role' => 'user', 'content' => 'ping']],
                'max_tokens' => 1,
            ]);

            if ($response->successful()) {
                return ['available' => true];
            }

            return [
                'available' => false,
                'reason' => 'خطا در برقراری ارتباط: ' . $response->status(),
            ];

        } catch (\Throwable $e) {
            return [
                'available' => false,
                'reason' => 'خطای اتصال: ' . $e->getMessage(),
            ];
        }
    }
}