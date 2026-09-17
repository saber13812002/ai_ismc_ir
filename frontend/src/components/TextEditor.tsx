"use client";

import dynamic from "next/dynamic";
import { useMemo, useRef, useCallback } from "react";
import { useDialog } from "@/components/DialogProvider";
import api from "@/lib/api";

// بارگذاری داینامیک چون ویرایشگر فقط روی کلاینت اجرا می‌شود.
const ReactQuill = dynamic(
  async () => {
    const { Quill, default: ReactQuillComponent } = await import("react-quill-new");
    const BlockEmbed = Quill.import("blots/block/embed") as any;

    class AudioBlot extends BlockEmbed {
      static blotName = "audio";
      static tagName = "AUDIO";
      static create(url: string) {
        const node = super.create();
        node.setAttribute("src", url);
        node.setAttribute("controls", "true");
        node.setAttribute("preload", "metadata");
        return node;
      }
      static value(node: HTMLElement) {
        return node.getAttribute("src");
      }
    }

    Quill.register(AudioBlot as any, true);
    return ReactQuillComponent;
  },
  {
    ssr: false,
    loading: () => <p className="text-gray-400 p-4">در حال بارگذاری ویرایشگر...</p>,
  }
);

// ایمپورت استایل Quill
import "react-quill-new/dist/quill.snow.css";

const formats = [
  "header", "font", "bold", "italic", "underline", "strike",
  "color", "background", "align", "list", "indent",
  "link", "image", "video", "audio", "blockquote", "code-block", "direction",
];

interface TextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

// فرمت‌های مجاز صوتی
const AUDIO_MIMES = "audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/aac,audio/flac,audio/x-m4a,audio/mp4";
const AUDIO_EXTENSIONS = ".mp3,.wav,.ogg,.aac,.flac,.m4a";

// فرمت‌های مجاز ویدیویی
const VIDEO_MIMES = "video/mp4,video/webm,video/ogg,video/quicktime,video/x-matroska";
const VIDEO_EXTENSIONS = ".mp4,.webm,.ogv,.mov,.mkv";

export default function TextEditor({ value, onChange, placeholder }: TextEditorProps) {
  const { prompt } = useDialog();
  const audioInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  // آپلود فایل رسانه
  const uploadMedia = useCallback(async (file: File, type: "audio" | "video"): Promise<string | null> => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("type", type);

    try {
      const res = await api.post("/uploads/media", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      return res.data.url;
    } catch {
      return null;
    }
  }, []);

  // درج رسانه در ویرایشگر (از طریق input مخفی کلیک شده)
  const insertMedia = useCallback((url: string, type: "audio" | "video") => {
    // پیدا کردن Quill instance از DOM
    const editorEl = document.querySelector('.quill-rtl .ql-editor');
    if (!editorEl) return;
    
    // استفاده از Quill instance از طریق data attribute
    const quillEl = (editorEl as any).__quill;
    if (!quillEl) return;
    
    const range = quillEl.getSelection(true);
    if (type === "audio") {
      quillEl.insertEmbed(range.index, "audio", url, "user");
    } else {
      quillEl.insertEmbed(range.index, "video", url, "user");
    }
    quillEl.setSelection(range.index + 1, 0);
  }, []);

  // انتخاب فایل صوتی
  const handleAudioSelect = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const url = await uploadMedia(file, "audio");
    if (url) {
      insertMedia(url, "audio");
    }
    e.target.value = "";
  }, [uploadMedia, insertMedia]);

  // انتخاب فایل ویدیویی
  const handleVideoSelect = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const url = await uploadMedia(file, "video");
    if (url) {
      insertMedia(url, "video");
    }
    e.target.value = "";
  }, [uploadMedia, insertMedia]);

  const modules = useMemo(
    () => ({
      toolbar: {
        container: [
          [{ header: [1, 2, 3, 4, 5, 6, false] }],
          [{ font: [] }],
          ["bold", "italic", "underline", "strike"],
          [{ color: [] }, { background: [] }],
          [{ align: [] }],
          [{ list: "ordered" }, { list: "bullet" }],
          [{ indent: "-1" }, { indent: "+1" }],
          ["link", "image", "video", "audio"],
          ["blockquote", "code-block"],
          [{ direction: "rtl" }],
          ["clean"],
        ],
        handlers: {
          // آپلود مستقیم تصویر
          image: function (this: any) {
            const input = document.createElement("input");
            input.setAttribute("type", "file");
            input.setAttribute("accept", "image/*");
            input.click();
            input.onchange = async () => {
              const file = input.files?.[0];
              if (!file) return;

              const formData = new FormData();
              formData.append("file", file);

              try {
                const res = await api.post("/uploads/media", formData, {
                  headers: { "Content-Type": "multipart/form-data" },
                });
                const range = this.quill.getSelection(true);
                this.quill.insertEmbed(range.index, "image", res.data.url, "user");
                this.quill.setSelection(range.index + 1, 0);
              } catch {
                // خطا نادیده گرفته میشه
              }
            };
          },

          // آپلود مستقیم ویدیو
          video: function (this: any) {
            videoInputRef.current?.click();
          },

          // آپلود مستقیم صوت
          audio: function (this: any) {
            audioInputRef.current?.click();
          },

          // افزودن لینک با دیالوگ
          link: function (this: any) {
            const toolbar = this;
            const quill = toolbar.quill;
            const range = quill.getSelection();

            if (!range) return;

            const existingUrl = range.length > 0
              ? quill.getFormat(range).link || ""
              : "";

            prompt({
              title: "افزودن لینک",
              message: "آدرس لینک را وارد کنید",
              placeholder: "https://example.com",
              initialValue: existingUrl,
              confirmText: "افزودن",
            }).then((url) => {
              if (!url) return;

              if (range.length > 0) {
                quill.formatText(range.index, range.length, "link", url);
              } else {
                quill.insertText(range.index, url, "link", url);
                quill.setSelection(range.index + url.length, 0);
              }
            });
          },
        },
      },
    }),
    [prompt]
  );

  return (
    <div className="quill-rtl">
      {/* فایل‌های مخفی برای آپلود */}
      <input
        ref={audioInputRef}
        type="file"
        accept={AUDIO_MIMES}
        className="hidden"
        onChange={handleAudioSelect}
      />
      <input
        ref={videoInputRef}
        type="file"
        accept={VIDEO_MIMES}
        className="hidden"
        onChange={handleVideoSelect}
      />

      <ReactQuill
        theme="snow"
        value={value}
        onChange={onChange}
        modules={modules}
        formats={formats}
        placeholder={placeholder || "متن محتوا را وارد کنید..."}
      />
    </div>
  );
}
