<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Http;

class TestLitellmConnection extends Command
{
    protected $signature = 'litellm:test {--url=http://172.20.1.38:8000}';
    protected $description = 'Test connection to LiteLLM endpoint';

    public function handle(): int
    {
        $baseUrl = $this->option('url');

        $this->info("Testing connection to: {$baseUrl}");

        // Try /v1/models first
        $this->tryEndpoint("{$baseUrl}/v1/models");

        // Fallback to /models
        $this->tryEndpoint("{$baseUrl}/models");

        return Command::SUCCESS;
    }

    private function tryEndpoint(string $url): void
    {
        $this->line("Trying: {$url}");
        try {
            $response = Http::timeout(10)->get($url);
            $this->line("  Status: {$response->status()}");
            if ($response->successful()) {
                $this->line("  Response: " . json_encode($response->json(), JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
            } else {
                $this->error("  Body: " . $response->body());
            }
        } catch (\Exception $e) {
            $this->error("  Error: " . $e->getMessage());
        }
    }
}