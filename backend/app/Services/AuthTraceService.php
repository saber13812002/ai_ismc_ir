<?php

namespace App\Services;

use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class AuthTraceService
{
    /**
     * Generate a new trace ID for a flow.
     */
    public static function newTraceId(): string
    {
        return Str::random(8);
    }

    /**
     * Log a trace event as JSON Lines to the auth-trace channel.
     * Never logs sensitive values (token, code, client_secret, comment body).
     */
    public static function log(string $event, array $context = []): void
    {
        if (!config('auth_trace.enabled')) {
            return;
        }

        $entry = array_merge([
            'ts' => now()->toIso8601String(),
            'event' => $event,
            'trace_id' => $context['trace_id'] ?? null,
            'ip' => request()?->ip(),
        ], array_diff_key($context, array_flip(['trace_id'])));

        // Strip any sensitive fields that may have leaked in
        unset($entry['token'], $entry['code'], $entry['client_secret'], $entry['body'], $entry['credential']);

        Log::channel('auth-trace')->info(json_encode($entry, JSON_UNESCAPED_UNICODE));
    }

    /**
     * Read the last N lines from auth-trace.log.
     */
    public static function readLastLines(int $lines = 200): string
    {
        $path = storage_path('logs/auth-trace.log');

        if (!file_exists($path)) {
            return '';
        }

        $file = @fopen($path, 'r');
        if (!$file) {
            return '';
        }

        // Read backwards in chunks for efficiency
        fseek($file, 0, SEEK_END);
        $fileSize = ftell($file);
        $buffer = '';
        $chunkSize = 8192;
        $lineCount = 0;

        while (ftell($file) > 0 && $lineCount <= $lines) {
            $readSize = min($chunkSize, ftell($file));
            fseek($file, -($readSize + ($lineCount > 0 ? 1 : 0)), SEEK_END);
            $chunk = fread($file, $readSize + 1);
            $buffer = $chunk . $buffer;
            $lineCount = substr_count($buffer, "\n");
        }

        fclose($file);

        $allLines = array_filter(explode("\n", $buffer));
        $lastLines = array_slice($allLines, -$lines);

        return implode("\n", $lastLines);
    }
}