<?php

namespace App\Exceptions;

class ValidationException extends ApiException
{
    public function __construct(string $message = 'اطلاعات وارد شده نامعتبر است.', array $errors = [])
    {
        parent::__construct($message, 422, $errors);
    }
}
