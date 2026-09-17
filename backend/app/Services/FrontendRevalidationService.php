<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class FrontendRevalidationService
{
    /** Send a best-effort invalidation request without blocking CMS writes. */
    public function revalidate(array $paths): void
    {
        $url = config('services.next_revalidation.url');
        $secret = config('services.next_revalidation.secret');

        if (!$url || !$secret) {
            return;
        }

        try {
            Http::asJson()
                ->timeout(3)
                ->withToken($secret)
                ->post($url, ['paths' => array_values(array_unique($paths))])
                ->throw();
        } catch (\Throwable $exception) {
            Log::warning('Next.js cache revalidation failed.', [
                'paths' => $paths,
                'message' => $exception->getMessage(),
            ]);
        }
    }
}
