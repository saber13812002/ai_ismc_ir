<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ServiceResource;
use App\Http\Resources\ServiceSectionResource;
use App\Models\Service;
use App\Models\ServiceSection;
use Illuminate\Http\JsonResponse;

class PublicServiceController extends Controller
{
    /**
     * Return optimized page data for services page (services + sections).
     * This endpoint is designed for SSR and returns all data in one response.
     */
    public function pageData(): JsonResponse
    {
        // Get all active services ordered by sort_order.
        // Unpublished (is_published=false) services are intentionally included
        // so the site can render their «به زودی» / «پابلیک نیست» state with the
        // scheduled published_at date and the notify-me CTA. The ServiceResource
        // exposes is_published/published_at/access_mode; links of unpublished
        // services are hidden for privacy (see below).
        $services = Service::active()
            ->ordered()
            ->get()
            ->map(function (Service $service) {
                if (! $service->is_published) {
                    $service->link = null;
                }

                return $service;
            });

        // Get all active sections grouped by type
        $sections = ServiceSection::active()
            ->ordered()
            ->get()
            ->groupBy('section_type');

        return response()->json([
            'services' => ServiceResource::collection($services),
            'sections' => $sections->map(function ($group) {
                return ServiceSectionResource::collection($group);
            }),
        ]);
    }
}