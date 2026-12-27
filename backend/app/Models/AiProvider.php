<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AiProvider extends Model
{
    protected $fillable = [
        'name', 'base_url', 'endpoint', 'api_key',
        'auth_method', 'auth_header_name', 'default_model', 'is_active'
    ];

    protected $hidden = ['api_key'];

    protected $casts = ['is_active' => 'boolean'];

    public function getDecryptedApiKey(): ?string
    {
        return $this->api_key ? decrypt($this->api_key) : null;
    }

    public static function getActiveProvider(): ?self
    {
        return static::where('is_active', true)->first();
    }
}