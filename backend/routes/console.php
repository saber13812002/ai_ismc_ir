<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;
use App\Models\SiteSetting;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Nightly job for finding related articles and suggesting tags
// Reads the hour from site_settings (ai_nightly_job_hour), defaults to 3 AM
$hour = 3;
try {
    $settings = SiteSetting::getSettings();
    $hour = $settings->ai_nightly_job_hour ?? 3;
} catch (\Throwable $e) {
    // If settings not available yet (e.g., during migration), use default
}

Schedule::command('content:find-related')
    ->dailyAt(sprintf('%02d:00', $hour))
    ->name('find-related-content');
