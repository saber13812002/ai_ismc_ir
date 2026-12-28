<?php

namespace App\Services;

use App\Models\AiProvider;
use App\Models\Comment;
use App\Models\Content;
use App\Models\SiteSetting;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class AiModerationService
{
    /**
     * بررسی کامنت با استفاده از هوش مصنوعی
     * اگر ai_moderation_enabled فعال نباشد یا master prompt خالی باشد، flag_for_review برمی‌گرداند.
     */
    public function moderate(Comment $comment, Content $content): array
    {
        $settings = SiteSetting::getSettings();

        // If AI moderation is disabled or prompt is empty, flag for manual review
        if (! $settings->ai_moderation_enabled || empty($settings->ai_moderation_master_prompt)) {
            return [
                'action' => 'flag_for_review',
                'score' => null,
                'reason' => 'AI moderation not configured. Manual review required.',
            ];
        }

        // Get the active AI provider
        $provider = AiProvider::getActiveProvider();

        if (! $provider) {
            return [
                'action' => 'flag_for_review',
                'score' => null,
                'reason' => 'No active AI provider configured. Manual review required.',
            ];
        }

        $masterPrompt = $settings->ai_moderation_master_prompt;
        $apiKey = $provider->getDecryptedApiKey();

        // Only require API key if auth_method is not 'none'
        if (! $apiKey && $provider->auth_method !== 'none') {
            return [
                'action' => 'flag_for_review',
                'score' => null,
                'reason' => 'AI provider API key not set. Manual review required.',
            ];
        }

        try {
            $url = rtrim($provider->base_url, '/') . $provider->endpoint;

            $request = Http::timeout(30);

            if ($provider->auth_method === 'bearer' && $apiKey) {
                $request = $request->withToken($apiKey);
            } elseif ($provider->auth_method === 'header' && $apiKey && $provider->auth_header_name) {
                $request = $request->withHeaders([
                    $provider->auth_header_name => $apiKey,
                ]);
            }
            // auth_method === 'none' → no auth headers needed

            $response = $request->post($url, [
                'model' => $provider->default_model ?? 'gpt-4',
                'messages' => [
                    ['role' => 'system', 'content' => $masterPrompt],
                    ['role' => 'user', 'content' => $comment->body],
                ],
            ]);

            if (! $response->successful()) {
                Log::warning('AI moderation: LLM call failed', [
                    'status' => $response->status(),
                    'body' => $response->body(),
                ]);

                return [
                    'action' => 'flag_for_review',
                    'score' => null,
                    'reason' => 'AI moderation service error. Manual review required.',
                ];
            }

            $data = $response->json();
            $llmOutput = $data['choices'][0]['message']['content'] ?? '';

            // Parse the LLM response for action
            return $this->parseResponse($llmOutput);

        } catch (\Throwable $e) {
            Log::error('AI moderation: exception during LLM call', [
                'error' => $e->getMessage(),
            ]);

            return [
                'action' => 'flag_for_review',
                'score' => null,
                'reason' => 'AI moderation service unavailable. Manual review required.',
            ];
        }
    }

    /**
     * Parse the LLM text response into a moderation result.
     * Expects the LLM to respond with one of: approve, reject, flag_for_review
     * Optionally with a score (0-100) and reason.
     */
    private function parseResponse(string $output): array
    {
        $output = trim($output);

        // Default fallback
        $action = 'flag_for_review';
        $score = null;
        $reason = $output;

        // Try to extract structured action from the response
        $lower = mb_strtolower($output);

        if (mb_strpos($lower, 'approve') !== false && mb_strpos($lower, 'reject') === false) {
            $action = 'auto_approve';
        } elseif (mb_strpos($lower, 'reject') !== false && mb_strpos($lower, 'approve') === false) {
            $action = 'auto_reject';
        }

        // Try to extract a score if present (e.g., "score: 85")
        if (preg_match('/score\s*[:\-=]\s*(\d+)/i', $output, $matches)) {
            $score = min(100, max(0, (int) $matches[1]));
        }

        return [
            'action' => $action,
            'score' => $score,
            'reason' => $reason,
        ];
    }

    /**
     * اعمال نتیجه بررسی AI روی کامنت
     */
    public function applyModerationAction(Comment $comment, array $moderationResult): Comment
    {
        $action = $moderationResult['action'] ?? 'flag_for_review';
        
        $updates = [
            'ai_moderation_score' => $moderationResult['score'] ?? null,
            'ai_moderation_action' => $action,
            'ai_moderation_reason' => $moderationResult['reason'] ?? null,
        ];

        switch ($action) {
            case 'auto_approve':
                $updates['status'] = 'approved';
                break;
                
            case 'flag_for_review':
                $updates['status'] = 'pending';
                break;
                
            case 'auto_reject':
                $updates['status'] = 'rejected';
                break;
                
            default:
                $updates['status'] = 'pending';
                break;
        }

        $comment->update($updates);
        
        return $comment;
    }
}