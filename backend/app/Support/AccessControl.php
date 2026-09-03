<?php

namespace App\Support;

/**
 * منبع واحد نقش‌ها و دسترسی‌ها — با مسیرهای api.php هم‌خوان است.
 */
final class AccessControl
{
    public const ROLE_ADMIN = 'مدیر';

    public const ROLE_EDITOR = 'ویراستار';

    public const ROLE_AUTHOR = 'نویسنده';

    /**
     * @return list<string>
     */
    public static function roles(): array
    {
        return [
            self::ROLE_ADMIN,
            self::ROLE_EDITOR,
            self::ROLE_AUTHOR,
        ];
    }

    /**
     * دسترسی → نقش‌هایی که آن را دارند.
     *
     * @return array<string, list<string>>
     */
    public static function permissions(): array
    {
        return [
            'users.manage' => [self::ROLE_ADMIN],
            'settings.manage' => [self::ROLE_ADMIN],
            'security.manage' => [self::ROLE_ADMIN],
            'comments.manage' => [self::ROLE_ADMIN],
            'analytics.view' => [self::ROLE_ADMIN],

            'menus.manage' => [self::ROLE_ADMIN, self::ROLE_EDITOR],
            'categories.manage' => [self::ROLE_ADMIN, self::ROLE_EDITOR],
            'tags.manage' => [self::ROLE_ADMIN, self::ROLE_EDITOR],
            'contents.publish' => [self::ROLE_ADMIN, self::ROLE_EDITOR],

            'uploads.manage' => [self::ROLE_ADMIN, self::ROLE_EDITOR, self::ROLE_AUTHOR],
            'contents.manage' => [self::ROLE_ADMIN, self::ROLE_EDITOR, self::ROLE_AUTHOR],
        ];
    }
}
