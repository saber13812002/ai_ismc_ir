<?php

namespace App\Exceptions;

class UnauthorizedException extends ApiException
{
    public function __construct(string $message = 'احراز هویت ناموفق بود.')
    {
        parent::__construct($message, 401);
    }
}
