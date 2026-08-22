<?php

namespace App\Exceptions;

class ForbiddenException extends ApiException
{
    public function __construct(string $message = 'شما اجازه انجام این عملیات را ندارید.')
    {
        parent::__construct($message, 403);
    }
}
