<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Auth Trace Debugging
    |--------------------------------------------------------------------------
    |
    | Temporary secure tracing for OAuth flows and comment submissions.
    | Set AUTH_TRACE_ENABLED=false after debugging is complete.
    |
    */

    'enabled' => env('AUTH_TRACE_ENABLED', false),
    'path' => env('AUTH_TRACE_PATH', ''),
    'token' => env('AUTH_TRACE_TOKEN', ''),
];