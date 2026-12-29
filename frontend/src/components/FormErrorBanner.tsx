"use client";

import { ValidationErrors, getAllFieldErrors, FIELD_LABELS } from "@/lib/validation-error";

interface FormErrorBannerProps {
  errors: ValidationErrors | null;
  onClose?: () => void;
}

/**
 * بنر خلاصه خطا در بالای فرم
 * نمایش لیست فیلدهای نیازمند اصلاح وقتی انتشار به دلیل چند خطا متوقف می‌شود
 */
export function FormErrorBanner({ errors, onClose }: FormErrorBannerProps) {
  if (!errors) return null;

  const errorList = getAllFieldErrors(errors);
  if (errorList.length === 0) return null;

  return (
    <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <h3 className="text-sm font-medium text-red-800 mb-2">
            ❌ لطفاً خطاهای زیر را برطرف کنید:
          </h3>
          <ul className="space-y-1 text-sm text-red-700">
            {errorList.map((error, index) => (
              <li key={index} className="flex items-start gap-2">
                <span className="mt-0.5">•</span>
                <span>
                  <strong>{FIELD_LABELS[error.field] || error.field}:</strong>{" "}
                  {error.message}
                </span>
              </li>
            ))}
          </ul>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="text-red-400 hover:text-red-600 ml-2"
            aria-label="بستن"
          >
            ✕
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * کامپوننت نمایش خطا زیر یک فیلد خاص
 */
interface FieldErrorProps {
  error: string | null;
}

export function FieldError({ error }: FieldErrorProps) {
  if (!error) return null;

  return (
    <p className="mt-1.5 text-sm text-red-600 flex items-start gap-1">
      <span className="mt-0.5">⚠</span>
      <span>{error}</span>
    </p>
  );
}