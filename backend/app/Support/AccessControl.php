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

    public const ROLE_MEMBER = 'member';

    /**
     * @return list<string>
     */
    public static function roles(): array
    {
        return [
            self::ROLE_ADMIN,
            self::ROLE_EDITOR,
            self::ROLE_AUTHOR,
            self::ROLE_MEMBER,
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
            'content.suggest' => [self::ROLE_MEMBER, self::ROLE_AUTHOR, self::ROLE_EDITOR, self::ROLE_ADMIN],
        ];
    }
    
    /**
     * Check if a user is a member (regular site user, not staff)
     */
    public static function isMemberRole(string $roleName): bool
    {
        return $roleName === self::ROLE_MEMBER;
    }
    
    /**
     * Check if a user is staff (admin, editor, or author)
     */
    public static function isStaffRole(string $roleName): bool
    {
        return in_array($roleName, [self::ROLE_ADMIN, self::ROLE_EDITOR, self::ROLE_AUTHOR], true);
    }
}
