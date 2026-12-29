/**
 * مدیریت خطاهای اعتبارسنجی (422) از سرور
 * استخراج خطاهای فیلد به صورت ساختاریافته برای نمایش در فرم‌ها
 */

export interface ValidationErrors {
  [field: string]: string[];
}

/**
 * استخراج خطاهای اعتبارسنجی از پاسخ 422
 * @param error - خطای axios یا object با ساختار استاندارد
 * @returns آبجکت خطاهای فیلد یا null اگر خطای اعتبارسنجی نیست
 */
export function getValidationErrors(error: unknown): ValidationErrors | null {
  if (!error || typeof error !== "object") return null;

  const err = error as {
    response?: {
      status?: number;
      data?: {
        errors?: Record<string, string[]>;
      };
    };
  };

  // فقط خطاهای 422 را پردازش کن
  if (err.response?.status !== 422) return null;

  const errors = err.response?.data?.errors;
  if (!errors || typeof errors !== "object") return null;

  return errors as ValidationErrors;
}

/**
 * استخراج اولین پیام خطا برای یک فیلد خاص
 * @param errors - آبجکت خطاهای اعتبارسنجی
 * @param field - نام فیلد
 * @returns پیام خطا یا null اگر خطایی برای این فیلد نیست
 */
export function getFieldError(
  errors: ValidationErrors | null,
  field: string
): string | null {
  if (!errors || !errors[field] || errors[field].length === 0) {
    return null;
  }
  return errors[field][0];
}

/**
 * استخراج تمام خطاهای اعتبارسنجی به صورت لیست برای نمایش در بنر خلاصه
 * @param errors - آبجکت خطاهای اعتبارسنجی
 * @returns لیست از آبجکت‌های {field, message}
 */
export function getAllFieldErrors(
  errors: ValidationErrors | null
): Array<{ field: string; message: string }> {
  if (!errors) return [];

  return Object.entries(errors).map(([field, messages]) => ({
    field,
    message: messages[0] || "خطای نامعتبر",
  }));
}

/**
 * نگاشت نام فیلد انگلیسی به نام فارسی برای نمایش
 */
export const FIELD_LABELS: Record<string, string> = {
  title: "عنوان",
  slug: "نامک",
  body: "محتوای متن",
  excerpt: "خلاصه",
  meta_title: "عنوان متا",
  meta_description: "توضیحات متا",
  canonical_url: "آدرس Canonical",
  og_image: "تصویر Open Graph",
  category_id: "دسته‌بندی",
  tags: "کلیدواژه‌ها",
  status: "وضعیت",
  type: "نوع محتوا",
};