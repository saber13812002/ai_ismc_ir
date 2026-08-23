<?php

namespace App\Services;

/**
 * پیاده‌سازی استاندارد TOTP (RFC 6238) — سازگار با Google Authenticator / Authy
 * کد ۶ رقمی چرخان با دوره ۶۰ ثانیه‌ای.
 */
class TotpService
{
    /** دوره چرخش کد (ثانیه) */
    private int $period = 60;

    /** پنجره مجاز برای جبران اختلاف ساعت دستگاه‌ها (±۱ دوره) */
    private int $window = 1;

    /** کاراکترهای Base32 (RFC 4648) */
    private const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

    /**
     * تولید سکرت تصادفی Base32 (۳۲ کاراکتر / ۲۰ بایت)
     */
    public function generateSecret(): string
    {
        $bytes = random_bytes(20);

        return $this->base32Encode($bytes);
    }

    /**
     * ساخت آدرس otpauth برای اسکن با Google Authenticator
     */
    public function otpUrl(string $secret, string $account, string $issuer = 'سامانه محتوا'): string
    {
        $label = rawurlencode($issuer . ':' . $account);

        return 'otpauth://totp/' . $label
            . '?secret=' . rawurlencode($secret)
            . '&issuer=' . rawurlencode($issuer)
            . '&algorithm=SHA1&digits=6&period=' . $this->period;
    }

    /**
     * تأیید کد واردشده (با پنجره ±۱ دوره برای جبران ساعت)
     */
    public function verify(string $secret, string $code): bool
    {
        $secret = strtoupper(trim($secret));
        $code = trim($code);

        if ($secret === '' || !preg_match('/^[0-9]{6}$/', $code)) {
            return false;
        }

        $counter = (int) floor(time() / $this->period);

        for ($i = -$this->window; $i <= $this->window; $i++) {
            $expected = $this->generateCode($secret, $counter + $i);
            if (hash_equals($expected, $code)) {
                return true;
            }
        }

        return false;
    }

    /**
     * تولید کد ۶ رقمی برای یک شمارنده مشخص (برای تست)
     */
    public function generateCode(string $secret, ?int $counter = null): string
    {
        $counter ??= (int) floor(time() / $this->period);

        $key = $this->base32Decode(strtoupper(trim($secret)));
        $binaryCounter = pack('N*', 0, $counter); // 8 بایت big-endian

        $hash = hash_hmac('sha1', $binaryCounter, $key, true);

        // پویانمایی پویا (dynamic truncation) طبق RFC 4226
        $offset = ord($hash[19]) & 0x0f;
        $binary = ((ord($hash[$offset]) & 0x7f) << 24)
            | ((ord($hash[$offset + 1]) & 0xff) << 16)
            | ((ord($hash[$offset + 2]) & 0xff) << 8)
            | (ord($hash[$offset + 3]) & 0xff);

        return str_pad((string) ($binary % 1000000), 6, '0', STR_PAD_LEFT);
    }

    /**
     * رمزگشایی Base32 به بایت (RFC 4648، بدون padding)
     */
    private function base32Decode(string $input): string
    {
        $input = rtrim(strtoupper($input), "=\n\r\t ");

        $output = '';
        $buffer = 0;
        $bitsLeft = 0;

        foreach (str_split($input) as $char) {
            $value = strpos(self::BASE32_ALPHABET, $char);
            if ($value === false) {
                continue;
            }
            $buffer = ($buffer << 5) | $value;
            $bitsLeft += 5;

            if ($bitsLeft >= 8) {
                $output .= chr(($buffer >> ($bitsLeft - 8)) & 0xff);
                $bitsLeft -= 8;
            }
        }

        return $output;
    }

    /**
     * رمزگذاری بایت به Base32 (بدون padding)
     */
    private function base32Encode(string $bytes): string
    {
        $output = '';
        $buffer = 0;
        $bitsLeft = 0;

        foreach (str_split($bytes) as $byte) {
            $buffer = ($buffer << 8) | ord($byte);
            $bitsLeft += 8;

            while ($bitsLeft >= 5) {
                $output .= self::BASE32_ALPHABET[($buffer >> ($bitsLeft - 5)) & 0x1f];
                $bitsLeft -= 5;
            }
        }

        if ($bitsLeft > 0) {
            $output .= self::BASE32_ALPHABET[($buffer << (5 - $bitsLeft)) & 0x1f];
        }

        return $output;
    }
}
