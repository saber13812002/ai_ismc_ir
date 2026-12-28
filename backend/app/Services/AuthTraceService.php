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

        // Read last N lines efficiently using SplFileObject
        $fileObj = new \SplFileObject($path);
        $fileObj->seek(PHP_INT_MAX);
        $totalLines = $fileObj->key();
        $startLine = max(0, $totalLines - $lines);

        $result = [];
        $fileObj->seek($startLine);
        while (!$fileObj->eof() && count($result) < $lines) {
            $line = $fileObj->current();
            $line = rtrim($line, "\r\n");
            if ($line !== '') {
                $result[] = $line;
            }
            $fileObj->next();
        }

        fclose($file);

        return implode("\n", $result);
    }
}