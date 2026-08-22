<?php

namespace App\Exceptions;

class ConflictException extends ApiException
{
    public function __construct(string $message = 'تعارود داده‌ای رخ داده است.')
    {
        parent::__construct($message, 409);
    }
}
