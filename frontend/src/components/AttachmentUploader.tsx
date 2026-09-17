"use client";

import { useState, useRef } from "react";
import api from "@/lib/api";
import { getErrorMessage } from "@/lib/api-error";
import { showToast } from "@/components/Toast";
import { useDialog } from "@/components/DialogProvider";
import {
  Paperclip,
  Upload,
  X,
  FileText,
  Image,
  File,
  Loader2,
} from "lucide-react";

interface Attachment {
  id: number;
  url: string;
  original_name: string;
  mime_type: string;
  file_size: number;
  human_size: string;
}

interface AttachmentUploaderProps {
  contentId: number;
  attachments: Attachment[];
  onUpdate: (attachments: Attachment[]) => void;
}

const ACCEPTED_TYPES =
  ".pdf,.jpg,.jpeg,.png,.gif,.webp,.zip,.rar,.doc,.docx,.xls,.xlsx";

function getIcon(mimeType: string) {
  if (mimeType.startsWith("image/"))
    return <Image className="w-5 h-5 text-purple-500" />;
  if (mimeType === "application/pdf")
    return <FileText className="w-5 h-5 text-red-500" />;
  return <File className="w-5 h-5 text-blue-500" />;
}

export default function AttachmentUploader({
  contentId,
  attachments,
  onUpdate,
}: AttachmentUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const { confirm } = useDialog();

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("content_id", String(contentId));

      const res = await api.post("/uploads/attachment", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      showToast("success", "فایل پیوست آپلود شد.");
      onUpdate([...attachments, res.data.data]);
    } catch (err) {
      showToast("error", getErrorMessage(err));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const handleDelete = async (id: number) => {
    const ok = await confirm({
      title: "حذف پیوست",
      message: "آیا از حذف این فایل اطمینان دارید؟",
      confirmText: "حذف",
      danger: true,
    });
    if (!ok) return;

    try {
      await api.delete("/uploads/attachment", { data: { id } });
      showToast("success", "فایل حذف شد.");
      onUpdate(attachments.filter((a) => a.id !== id));
    } catch (err) {
      showToast("error", getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-3">
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-2">
        <Paperclip className="w-4 h-4" />
        پیوست‌ها (فایل PDF، تصویر، ZIP، Word، Excel)
      </label>

      {/* لیست فایل‌های موجود */}
      {attachments.length > 0 && (
        <div className="space-y-2">
          {attachments.map((att) => (
            <div
              key={att.id}
              className="flex items-center justify-between gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-100 dark:border-gray-700"
            >
              <div className="flex items-center gap-3 min-w-0">
                {getIcon(att.mime_type)}
                <div className="min-w-0">
                  <p className="text-sm text-gray-800 dark:text-gray-100 truncate">
                    {att.original_name}
                  </p>
                  <p className="text-xs text-gray-400">{att.human_size}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={att.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
                >
                  دانلود
                </a>
                <button
                  type="button"
                  onClick={() => handleDelete(att.id)}
                  className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                  title="حذف"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* دکمه آپلود */}
      <div>
        <input
          ref={fileRef}
          type="file"
          accept={ACCEPTED_TYPES}
          onChange={handleUpload}
          className="hidden"
          id="attachment-upload"
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="flex items-center gap-2 px-4 py-2 border border-dashed border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors disabled:opacity-50"
        >
          {uploading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Upload className="w-4 h-4" />
          )}
          {uploading ? "در حال آپلود..." : "انتخاب فایل پیوست"}
        </button>
        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
          حداکثر ۱۰ مگابایت · PDF، تصویر، ZIP، Word، Excel
        </p>
      </div>
    </div>
  );
}
