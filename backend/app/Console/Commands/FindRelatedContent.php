<?php

namespace App\Console\Commands;

use App\Models\AiProvider;
use App\Models\Content;
use App\Models\ContentSuggestion;
use App\Models\SiteSetting;
use App\Models\Tag;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class FindRelatedContent extends Command
{
    protected $signature = 'content:find-related';
    protected $description = 'Find related articles and suggest tags using AI';

    public function handle(): int
    {
        $settings = SiteSetting::getSettings();

        // Check if AI is configured
        $provider = AiProvider::getActiveProvider();
        if (!$provider) {
            $this->warn('No active AI provider configured. Skipping related content analysis.');
            return Command::SUCCESS;
        }

        // Get all published content from last 7 days
        $recentContents = Content::published()
            ->with(['tags', 'category'])
            ->where('published_at', '>=', now()->subDays(7))
            ->get();

        if ($recentContents->isEmpty()) {
            $this->info('No recent published content found.');
            return Command::SUCCESS;
        }

        foreach ($recentContents as $content) {
            // Find related articles
            $related = $this->findRelatedArticles($content, $recentContents, $settings, $provider);

            // Suggest tags
            $suggestedTags = $this->suggestTags($content, $settings, $provider);

            // Save suggestions
            $this->saveSuggestions($content, $related, $suggestedTags);
        }

        $this->info('Related content analysis completed.');
        return Command::SUCCESS;
    }

    private function findRelatedArticles(Content $content, $recentContents, SiteSetting $settings, AiProvider $provider): array
    {
        $prompt = $settings->ai_related_articles_prompt;

        if (empty($prompt)) {
            // Fallback: find articles in the same category or with shared tags
            return $this->findRelatedByCategoryAndTags($content, $recentContents);
        }

        try {
            $response = $this->callLlm($provider, $prompt, $this->buildContentContext($content));

            if (!$response) {
                return $this->findRelatedByCategoryAndTags($content, $recentContents);
            }

            // Parse the LLM response to find related article IDs or titles
            return $this->parseRelatedArticles($response, $recentContents, $content);
        } catch (\Throwable $e) {
            Log::error('FindRelatedContent: LLM call failed for related articles', [
                'content_id' => $content->id,
                'error' => $e->getMessage(),
            ]);
            return $this->findRelatedByCategoryAndTags($content, $recentContents);
        }
    }

    private function suggestTags(Content $content, SiteSetting $settings, AiProvider $provider): array
    {
        $prompt = $settings->ai_tag_suggestions_prompt;

        if (empty($prompt)) {
            return [];
        }

        try {
            $response = $this->callLlm($provider, $prompt, $this->buildContentContext($content));

            if (!$response) {
                return [];
            }

            return $this->parseSuggestedTags($response);
        } catch (\Throwable $e) {
            Log::error('FindRelatedContent: LLM call failed for tag suggestions', [
                'content_id' => $content->id,
                'error' => $e->getMessage(),
            ]);
            return [];
        }
    }

    private function callLlm(AiProvider $provider, string $systemPrompt, string $userContent): ?string
    {
        $apiKey = $provider->getDecryptedApiKey();
        if (!$apiKey) {
            return null;
        }

        $url = rtrim($provider->base_url, '/') . $provider->endpoint;

        $request = Http::timeout(60);

        if ($provider->auth_method === 'bearer') {
            $request = $request->withToken($apiKey);
        } else {
            $request = $request->withHeaders([
                $provider->auth_header_name => $apiKey,
            ]);
        }

        $response = $request->post($url, [
            'model' => $provider->default_model ?? 'gpt-4',
            'messages' => [
                ['role' => 'system', 'content' => $systemPrompt],
                ['role' => 'user', 'content' => $userContent],
            ],
        ]);

        if (!$response->successful()) {
            Log::warning('FindRelatedContent: LLM response failed', [
                'status' => $response->status(),
                'body' => $response->body(),
            ]);
            return null;
        }

        $data = $response->json();
        return $data['choices'][0]['message']['content'] ?? null;
    }

    private function buildContentContext(Content $content): string
    {
        $tags = $content->tags->pluck('name')->implode(', ');
        $category = $content->category?->name ?? 'بدون دسته‌بندی';

        return "عنوان: {$content->title}\n" .
               "خلاصه: " . ($content->excerpt ?? mb_substr(strip_tags($content->body ?? ''), 0, 300)) . "\n" .
               "دسته‌بندی: {$category}\n" .
               "برچسب‌ها: {$tags}\n" .
               "متن: " . mb_substr(strip_tags($content->body ?? ''), 0, 2000);
    }

    private function parseRelatedArticles(string $response, $recentContents, Content $current): array
    {
        // Try to extract content IDs from the response
        $related = [];

        // Look for patterns like "content_id: 123" or "[123, 456]"
        if (preg_match_all('/\b(\d+)\b/', $response, $matches)) {
            $ids = array_unique(array_map('intval', $matches[1]));
            foreach ($ids as $id) {
                if ($id !== $current->id) {
                    $found = $recentContents->firstWhere('id', $id);
                    if ($found) {
                        $related[] = ['id' => $id, 'confidence' => 75.0];
                    }
                }
            }
        }

        // Also try to match by title
        if (empty($related)) {
            foreach ($recentContents as $candidate) {
                if ($candidate->id === $current->id) continue;
                if (mb_strpos($response, $candidate->title) !== false) {
                    $related[] = ['id' => $candidate->id, 'confidence' => 60.0];
                }
            }
        }

        return array_slice($related, 0, 5); // Max 5 related articles
    }

    private function parseSuggestedTags(string $response): array
    {
        $tags = [];

        // Look for patterns like "tag: فناوری" or comma-separated tags
        if (preg_match_all('/(?:tag|برچسب)\s*[:\-=]\s*([^\n,]+)/i', $response, $matches)) {
            foreach ($matches[1] as $tag) {
                $tag = trim($tag);
                if (!empty($tag)) {
                    $tags[] = ['name' => $tag, 'confidence' => 70.0];
                }
            }
        }

        return array_slice($tags, 0, 5); // Max 5 suggested tags
    }

    private function findRelatedByCategoryAndTags(Content $content, $recentContents): array
    {
        $related = [];

        foreach ($recentContents as $candidate) {
            if ($candidate->id === $content->id) continue;

            $score = 0;

            // Same category
            if ($content->category_id && $candidate->category_id === $content->category_id) {
                $score += 50;
            }

            // Shared tags
            $currentTagIds = $content->tags->pluck('id')->all();
            $candidateTagIds = $candidate->tags->pluck('id')->all();
            $sharedTags = array_intersect($currentTagIds, $candidateTagIds);
            if (!empty($sharedTags)) {
                $score += count($sharedTags) * 25;
            }

            if ($score > 0) {
                $related[] = ['id' => $candidate->id, 'confidence' => min($score, 100.0)];
            }
        }

        // Sort by confidence descending and take top 5
        usort($related, fn($a, $b) => $b['confidence'] <=> $a['confidence']);
        return array_slice($related, 0, 5);
    }

    private function saveSuggestions(Content $content, array $relatedArticles, array $suggestedTags): void
    {
        foreach ($relatedArticles as $item) {
            ContentSuggestion::firstOrCreate(
                [
                    'content_id' => $content->id,
                    'type' => 'related_article',
                    'suggested_id' => $item['id'],
                    'suggested_type' => 'content',
                ],
                [
                    'confidence' => $item['confidence'],
                    'status' => 'pending',
                ]
            );
        }

        foreach ($suggestedTags as $item) {
            // Find or create the tag
            $tag = Tag::firstOrCreate(
                ['name' => $item['name']],
                ['slug' => \Illuminate\Support\Str::slug($item['name'])]
            );

            ContentSuggestion::firstOrCreate(
                [
                    'content_id' => $content->id,
                    'type' => 'suggested_tag',
                    'suggested_id' => $tag->id,
                    'suggested_type' => 'tag',
                ],
                [
                    'confidence' => $item['confidence'],
                    'status' => 'pending',
                ]
            );
        }
    }
}