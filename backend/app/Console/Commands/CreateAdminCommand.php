<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Support\AccessControl;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;

class CreateAdminCommand extends Command
{
    protected $signature = 'admin:create
                            {--email= : ایمیل مدیر}
                            {--name=مدیر سیستم : نام نمایشی}
                            {--username= : نام کاربری اختیاری}
                            {--password= : رمز عبور؛ برای کاربر جدید اگر خالی باشد تولید می‌شود}
                            {--update : اگر کاربر وجود داشت نقش مدیر بده و در صورت نیاز رمز را عوض کن}';

    protected $description = 'ایجاد یا به‌روزرسانی کاربر با نقش مدیر';

    public function handle(): int
    {
        $this->call('permissions:sync');

        $email = $this->option('email') ?: $this->ask('ایمیل مدیر');
        $name = $this->option('name') ?: 'مدیر سیستم';
        $username = $this->option('username') ?: null;
        $passwordOption = $this->option('password');

        $validator = Validator::make(
            [
                'email' => $email,
                'name' => $name,
                'username' => $username,
            ],
            [
                'email' => ['required', 'email', 'max:255'],
                'name' => ['required', 'string', 'max:255'],
                'username' => ['nullable', 'string', 'max:50', 'regex:/^[a-zA-Z0-9_.]+$/'],
            ],
            [
                'email.required' => 'ایمیل الزامی است.',
                'email.email' => 'فرمت ایمیل نامعتبر است.',
            ],
        );

        if ($validator->fails()) {
            foreach ($validator->errors()->all() as $message) {
                $this->error($message);
            }

            return self::FAILURE;
        }

        if (is_string($passwordOption) && $passwordOption !== '' && strlen($passwordOption) < 8) {
            $this->error('رمز عبور باید حداقل ۸ کاراکتر باشد.');

            return self::FAILURE;
        }

        $user = User::query()->where('email', $email)->first();

        if ($user && ! $this->option('update')) {
            $this->error("کاربری با ایمیل {$email} از قبل وجود دارد. برای به‌روزرسانی --update بدهید.");

            return self::FAILURE;
        }

        if ($user) {
            $user->fill([
                'name' => $name,
                'status' => 'فعال',
            ]);
            if ($username) {
                $user->username = $username;
            }
            if (is_string($passwordOption) && $passwordOption !== '') {
                $user->password = $passwordOption;
            }
            $user->save();
            $this->info("کاربر موجود به‌روز شد: {$email}");
        } else {
            $generated = false;
            $password = $passwordOption;
            if (! is_string($password) || $password === '') {
                $password = Str::password(16);
                $generated = true;
            }

            $user = User::create([
                'name' => $name,
                'email' => $email,
                'username' => $username,
                'password' => $password,
                'status' => 'فعال',
            ]);

            $this->info("مدیر ساخته شد: {$email}");
            if ($generated) {
                $this->warn("رمز عبور تولیدشده (فقط یک‌بار نمایش داده می‌شود): {$password}");
            }
        }

        $user->syncRoles([AccessControl::ROLE_ADMIN]);

        return self::SUCCESS;
    }
}
