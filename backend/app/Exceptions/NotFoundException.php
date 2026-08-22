<?php

namespace App\Exceptions;

class NotFoundException extends ApiException
{
    public function __construct(string $message = 'مورد مورد نظر یافت نشد.')
    {
        parent::__construct($message, 404);
    }
}
