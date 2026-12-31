<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\NewsletterSubscriber;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NewsletterController extends Controller
{
    /**
     * Public: Subscribe to newsletter
     */
    public function subscribe(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email:rfc,dns', 'max:255'],
            'name' => ['nullable', 'string', 'max:100'],
        ], [
            'email.required' => 'ایمیل الزامی است.',
            'email.email' => 'فرمت ایمیل معتبر نیست.',
            'name.max' => 'نام نباید بیشتر از ۱۰۰ کاراکتر باشد.',
        ]);

        $subscriber = NewsletterSubscriber::updateOrCreate(
            ['email' => $validated['email']],
            [
                'name' => $validated['name'] ?? null,
                'is_active' => true,
            ]
        );

        return response()->json([
            'message' => 'عضویت شما در خبرنامه با موفقیت ثبت شد.',
            'data' => [
                'email' => $subscriber->email,
                'name' => $subscriber->name,
            ],
        ], 201);
    }

    /**
     * Admin: List all subscribers
     */
    public function index(Request $request): JsonResponse
    {
        $query = NewsletterSubscriber::query();

        // Search by email or name
        if ($search = $request->query('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('email', 'like', "%{$search}%")
                  ->orWhere('name', 'like', "%{$search}%");
            });
        }

        // Filter by status
        if ($request->has('is_active') && $request->query('is_active') !== '') {
            $query->where('is_active', filter_var($request->query('is_active'), FILTER_VALIDATE_BOOLEAN));
        }

        $subscribers = $query->orderBy('created_at', 'desc')
            ->paginate($request->query('per_page', 20));

        return response()->json($subscribers);
    }

    /**
     * Admin: Update subscriber (toggle active/inactive)
     */
    public function update(Request $request, int $id): JsonResponse
    {
        $subscriber = NewsletterSubscriber::findOrFail($id);

        $validated = $request->validate([
            'name' => ['nullable', 'string', 'max:100'],
            'is_active' => ['boolean'],
        ]);

        $subscriber->update($validated);

        return response()->json([
            'message' => 'مشترک با موفقیت به‌روزرسانی شد.',
            'data' => $subscriber,
        ]);
    }

    /**
     * Admin: Delete subscriber
     */
    public function destroy(int $id): JsonResponse
    {
        $subscriber = NewsletterSubscriber::findOrFail($id);
        $subscriber->delete();

        return response()->json([
            'message' => 'مشترک با موفقیت حذف شد.',
        ]);
    }

    /**
     * Admin: Bulk delete subscribers
     */
    public function bulkDestroy(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'ids' => ['required', 'array'],
            'ids.*' => ['integer', 'exists:newsletter_subscribers,id'],
        ]);

        $count = NewsletterSubscriber::whereIn('id', $validated['ids'])->delete();

        return response()->json([
            'message' => "{$count} مشترک با موفقیت حذف شدند.",
            'deleted_count' => $count,
        ]);
    }

    /**
     * Admin: Export subscribers as CSV
     */
    public function export(Request $request): JsonResponse
    {
        $query = NewsletterSubscriber::query();

        if ($request->has('is_active') && $request->query('is_active') !== '') {
            $query->where('is_active', filter_var($request->query('is_active'), FILTER_VALIDATE_BOOLEAN));
        }

        $subscribers = $query->orderBy('created_at', 'desc')->get(['email', 'name', 'is_active', 'created_at']);

        return response()->json([
            'data' => $subscribers,
            'count' => $subscribers->count(),
        ]);
    }
}