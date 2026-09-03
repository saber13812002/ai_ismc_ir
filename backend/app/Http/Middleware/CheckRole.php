<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckRole
{
    public function handle(Request $request, Closure $next, ...$roles): Response
    {
        $user = $request->user();

        if (!$user || !$user->isActive()) {
            return response()->json([
                'message' => 'دسترسی غیرمجاز.',
            ], 403);
        }

        foreach ($roles as $role) {
            foreach (preg_split('/[|,]/', (string) $role) as $name) {
                $name = trim($name);
                if ($name !== '' && $user->hasRole($name)) {
                    return $next($request);
                }
            }
        }

        return response()->json([
            'message' => 'شما اجازه انجام این عملیات را ندارید.',
        ], 403);
    }
}
