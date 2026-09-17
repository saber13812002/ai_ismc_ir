/**
 * مدیریت متمرکز خطاهای API
 *
 * تمام خطاهای 4xx و 5xx از اینجا پیغام فارسی و قابل‌فهم می‌گیرند.
 * پیغام‌های خام سرور (مثل stack trace یا جزئیات داخلی) هرگز به کاربر نمایش داده نمی‌شوند.
 */

/** پیغام پیش‌فرض فارسی برای هر کد وضعیت HTTP */
const STATUS_MESSAGES: Record<number, string> = {
  400: "درخواست نامعتبر است. لطفاً اطلاعات وارد شده را بررسی کنید.",
  401: "نشست شما منقضی شده است. لطفاً دوباره وارد شوید.",
  403: "شما اجازه انجام این عملیات را ندارید.",
  404: "مورد مورد نظر یافت نشد.",
  405: "این عملیات پشتیبانی نمی‌شود.",
  409: "این عملیات با داده‌های موجود تداخل دارد.",
  413: "حجم فایل ارسالی بیش از حد مجاز است.",
  419: "نشست شما نامعتبر است. لطفاً صفحه را رفرش کنید.",
  422: "اطلاعات وارد شده نامعتبر است.",
  429: "تعداد درخواست‌ها بیش از حد مجاز است. لطفاً کمی بعد تلاش کنید.",
  500: "خطای سرور رخ داده است. لطفاً بعداً تلاش کنید.",
  502: "سرور به‌درستی پاسخ نداد. لطفاً بعداً تلاش کنید.",
  503: "سرویس موقتاً در دسترس نیست. لطفاً بعداً تلاش کنید.",
  504: "زمان پاسخگویی سرور به پایان رسید. لطفاً دوباره تلاش کنید.",
};

/** پیغام پیش‌فرض برای خطاهای شبکه (اتصال برقرار نشد) */
const NETWORK_MESSAGE = "ارتباط با سرور برقرار نشد. لطفاً اتصال اینترنت خود را بررسی کنید.";

const DEFAULT_MESSAGE = "خطایی رخ داده است. لطفاً دوباره تلاش کنید.";

interface ErrorData {
  message?: string;
  errors?: Record<string, string[]>;
  retry_after?: number;
}

/**
 * استخراج پیغام خطا از خطای axios به‌صورت امن.
 * - خطاهای اعتبارسنجی (422): اولین پیغام فیلد نمایش داده می‌شود.
 * - خطاهای دیگر: پیغام سرور (اگر فارسی و معقول باشد) یا پیغام پیش‌فرض کد وضعیت.
 */
export function getErrorMessage(err: unknown): string {
  if (!err || typeof err !== "object") return DEFAULT_MESSAGE;

  const error = err as {
    response?: {
      status?: number;
      data?: ErrorData;
    };
    code?: string;
    message?: string;
  };

  const status = error.response?.status;
  const data = error.response?.data;

  // خطای شبکه / قطع اتصال
  if (error.code === "ERR_NETWORK" || error.code === "ECONNABORTED") {
    return NETWORK_MESSAGE;
  }

  // بدون پاسخ از سمت سرور (و نه خطای شبکه)
  if (!status) return DEFAULT_MESSAGE;

  // خطای اعتبارسنجی — اولین پیغام فیلد (پیغام‌های سرور فارسی هستند)
  if (status === 422 && data?.errors) {
    const firstField = Object.values(data.errors)[0];
    if (Array.isArray(firstField) && firstField.length > 0) {
      return firstField[0];
    }
  }

  // فقط برای کدهای مشخص، پیغام سرور نمایش داده می‌شود:
  // - 401: «ایمیل یا رمز عبور اشتباه است» (معنادار و فارسی)
  // - 403/404: پیغام‌های عمومی فارسی سرور
  // برای بقیه (5xx، 429 و...) همیشه پیغام پیش‌فرض فارسی استفاده می‌شود
  // تا جزئیات داخلی سرور به کاربر نشت نکند.
  const TRUSTED_STATUSES = new Set([403, 404, 422]);
  const serverMessage = typeof data?.message === "string" ? data.message.trim() : "";

  // 401: پیغام سرور فقط اگر فارسی باشد نمایش داده می‌شود
  // (مثل «ایمیل یا رمز عبور اشتباه است») — پیغام‌های انگلیسی مثل
  // «Unauthenticated» هرگز به کاربر نشان داده نمی‌شوند.
  const isPersian = /[\u0600-\u06FF]/.test(serverMessage);
  if (
    status === 401 &&
    isPersian &&
    serverMessage.length <= 300
  ) {
    return serverMessage;
  }

  if (
    TRUSTED_STATUSES.has(status) &&
    serverMessage &&
    serverMessage.length > 0 &&
    serverMessage.length <= 300
  ) {
    return serverMessage;
  }

  return STATUS_MESSAGES[status] ?? DEFAULT_MESSAGE;
}

/** تعیین اینکه آیا خطا از نوع 401 (نشست منقضی) است */
export function isUnauthorized(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    (err as { response?: { status?: number } }).response?.status === 401
  );
}

/** زمان انتظار (ثانیه) برای خطای 429 محدودیت نرخ */
export function getRetryAfter(err: unknown): number | null {
  if (!err || typeof err !== "object") return null;

  const response = (err as { response?: { status?: number; data?: ErrorData } })
    .response;

  if (response?.status !== 429) return null;

  const retry = response.data?.retry_after;
  if (typeof retry === "number" && retry > 0) {
    return Math.ceil(retry);
  }
  return null;
}
