"use client";

import { useRef, useState, useEffect } from "react";
import api from "@/lib/api";
import { getErrorMessage } from "@/lib/api-error";
import { useDialog } from "@/components/DialogProvider";
import { toRelativeMediaUrl, toPreviewUrl } from "@/lib/media-url";

interface CoverImageUploaderProps {
  value: string | null;
  onChange: (url: string | null) => void;
}

export default function CoverImageUploader({ value, onChange }: CoverImageUploaderProps) {
  const { confirm } = useDialog();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState("");

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError("");
    setUploading(true);

    try {
      const fd = new FormData();
      fd.append("image", file);
      const res = await api.post("/uploads/cover", fd);
      // Store the relative path so it works on both admin and public sites
      onChange(toRelativeMediaUrl(res.data.url));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setUploading(false);
      // اجازه انتخاب مجدد همان فایل
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const handleRemove = async () => {
    if (!value) return;
    const ok = await confirm({
      title: "حذف تصویر",
      message: "آیا از حذف این تصویر مطمئن هستید؟",
      confirmText: "حذف",
      danger: true,
    });
    if (!ok) return;

    setError("");
    setRemoving(true);

    try {
      await api.delete("/uploads/cover", { data: { url: value } });
      onChange(null);
    } catch {
      setError("خطا در حذف تصویر");
    } finally {
      setRemoving(false);
    }
  };

  return (
    <div>
      <div className="flex items-start gap-4">
        {/* پیش‌نمایش */}
        <div className="w-40 h-28 rounded-lg border border-dashed border-gray-300 bg-gray-50 flex items-center justify-center overflow-hidden shrink-0">
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={toPreviewUrl(value, window.location.origin) || value} alt="پیش‌نمایش کاور" className="w-full h-full object-cover" />
          ) : (
            <span className="text-gray-400 text-xs text-center px-2">
              تصویری انتخاب نشده
            </span>
          )}
        </div>

        {/* دکمه‌ها */}
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="block px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 text-sm font-medium"
          >
            {uploading ? "در حال آپلود..." : value ? "تغییر تصویر" : "انتخاب تصویر"}
          </button>

          {value && (
            <button
              type="button"
              onClick={handleRemove}
              disabled={removing}
              className="block px-4 py-2 text-red-600 border border-red-200 rounded-lg hover:bg-red-50 disabled:opacity-50 text-sm"
            >
              {removing ? "در حال حذف..." : "حذف تصویر"}
            </button>
          )}

          <p className="text-xs text-gray-400">
            فرمت‌های مجاز: jpeg، png، gif، webp، svg — حداکثر ۱۰ مگابایت؛
            تصاویر به‌صورت خودکار فشرده و به WebP تبدیل می‌شوند (فایل اصلی نگه‌داری می‌شود).
          </p>
        </div>
      </div>

      {error && (
        <p className="text-xs text-red-600 mt-2">{error}</p>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/gif,image/webp,image/svg+xml"
        onChange={handleFileChange}
        className="hidden"
      />
    </div>
  );
}
