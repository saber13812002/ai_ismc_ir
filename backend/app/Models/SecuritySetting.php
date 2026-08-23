<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SecuritySetting extends Model
{
    protected $fillable = [
        'login_rate_limit',
        'login_rate_decay',
        'twofa_rate_limit',
        'upload_rate_limit',
        'api_rate_limit',
        'recaptcha_enabled',
        'recaptcha_site_key',
        'recaptcha_secret_key',
        'recaptcha_min_score',
        'ip_block_max_attempts',
        'ip_block_duration',
    ];

    protected $casts = [
        'login_rate_limit' => 'integer',
        'login_rate_decay' => 'integer',
        'twofa_rate_limit' => 'integer',
        'upload_rate_limit' => 'integer',
        'api_rate_limit' => 'integer',
        'recaptcha_enabled' => 'boolean',
        'recaptcha_min_score' => 'float',
        'ip_block_max_attempts' => 'integer',
        'ip_block_duration' => 'integer',
    ];

    /**
     * دریافت تنظیمات امنیتی به صورت singleton
     */
    public static function getSettings(): self
    {
        return self::first() ?? self::create([]);
    }
}
