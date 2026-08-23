<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SecuritySettingResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'login_rate_limit' => $this->login_rate_limit,
            'login_rate_decay' => $this->login_rate_decay,
            'twofa_rate_limit' => $this->twofa_rate_limit,
            'upload_rate_limit' => $this->upload_rate_limit,
            'api_rate_limit' => $this->api_rate_limit,
            'recaptcha_enabled' => $this->recaptcha_enabled,
            'recaptcha_site_key' => $this->recaptcha_site_key,
            'recaptcha_secret_key' => $this->recaptcha_secret_key ? '••••••••' . substr($this->recaptcha_secret_key, -4) : null,
            'recaptcha_min_score' => $this->recaptcha_min_score,
            'ip_block_max_attempts' => $this->ip_block_max_attempts,
            'ip_block_duration' => $this->ip_block_duration,
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
