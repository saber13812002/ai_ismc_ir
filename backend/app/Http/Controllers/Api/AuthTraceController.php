<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\AuthTraceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AuthTraceController extends Controller
{
    /**
     * Read the last N lines of auth-trace.log.
     * Only available when AUTH_TRACE_ENABLED=true and X-Trace-Token matches.
     */
    public function read(Request $request, string $tracePath): JsonResponse
    {
        // 404 if tracing is disabled or path doesn't match
        if (!config('auth_trace.enabled')) {
            abort(404);
        }

        if ($tracePath !== config('auth_trace.path')) {
            abort(404);
        }

        $token = $request->header('X-Trace-Token');
        if (!$token || $token !== config('auth_trace.token')) {
            abort(404);
        }

        $content = AuthTraceService::readLastLines(200);

        return response()->json([
            'lines' => $content ? explode("\n", $content) : [],
            'count' => $content ? count(explode("\n", $content)) : 0,
        ]);
    }

    /**
     * Receive a client-side trace event from the browser.
     * Logs it to auth-trace.log with the source marked as "client".
     */
    public function clientEvent(Request $request): JsonResponse
    {
        if (!config('auth_trace.enabled')) {
            return response()->json(['ok' => false], 404);
        }

        $validated = $request->validate([
            'event' => 'required|string|max:100',
            'trace_id' => 'nullable|string|max:20',
            'slug' => 'nullable|string|max:200',
            'status' => 'nullable|string|max:50',
            'meta' => 'nullable|array',
        ]);

        AuthTraceService::log($validated['event'], array_merge([
            'trace_id' => $validated['trace_id'] ?? null,
            'source' => 'client',
            'slug' => $validated['slug'] ?? null,
            'status' => $validated['status'] ?? null,
            'meta' => $validated['meta'] ?? null,
        ], collect($validated['meta'] ?? [])->toArray()));

        return response()->json(['ok' => true]);
    }
}