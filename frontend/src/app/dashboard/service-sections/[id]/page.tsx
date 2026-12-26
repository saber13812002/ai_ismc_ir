"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import api from "@/lib/api";
import { getErrorMessage } from "@/lib/api-error";
import { showToast } from "@/components/Toast";

interface AdvantageItem {
  title: string;
  description: string;
  icon?: string;
}

interface WorkflowStep {
  title: string;
  description: string;
}

interface ServiceSection {
  id: number;
  section_type: string;
  title: string;
  subtitle: string | null;
  content: any;
  is_active: boolean;
  sort_order: number;
}

const sectionTypeOptions = [
  { value: "hero", label: "بخش قهرمان" },
  { value: "advantages", label: "مزایا" },
  { value: "workflow", label: "روند کار" },
  { value: "cta", label: "فراخوان به اقدام" },
];

export default function EditServiceSectionPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    section_type: "hero",
    title: "",
    subtitle: "",
    is_active: true,
    sort_order: 0,
  });

  const [content, setContent] = useState<any>({});
  const [advantageItems, setAdvantageItems] = useState<AdvantageItem[]>([]);
  const [workflowSteps, setWorkflowSteps] = useState<WorkflowStep[]>([]);

  useEffect(() => {
    if (id === "new") {
      setLoading(false);
      return;
    }

    api
      .get(`/admin/service-sections/${id}`)
      .then((res) => {
        const section = res.data.data;
        setForm({
          section_type: section.section_type,
          title: section.title,
          subtitle: section.subtitle || "",
          is_active: section.is_active,
          sort_order: section.sort_order,
        });
        setContent(section.content || {});

        if (section.section_type === "advantages") {
          setAdvantageItems(section.content?.items || []);
        } else if (section.section_type === "workflow") {
          setWorkflowSteps(section.content?.steps || []);
        }

        setLoading(false);
      })
      .catch((err) => {
        showToast("error", getErrorMessage(err));
        router.push("/dashboard/service-sections");
      });
  }, [id, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");

    try {
      let sectionContent: any = {};

      if (form.section_type === "hero") {
        sectionContent = {
          description: content.description || "",
        };
      } else if (form.section_type === "advantages") {
        sectionContent = {
          items: advantageItems,
        };
      } else if (form.section_type === "workflow") {
        sectionContent = {
          steps: workflowSteps,
        };
      } else if (form.section_type === "cta") {
        sectionContent = {
          description: content.description || "",
          button_text: content.button_text || "",
          button_link: content.button_link || "",
        };
      }

      const payload = {
        section_type: form.section_type,
        title: form.title,
        subtitle: form.subtitle,
        content: sectionContent,
        is_active: form.is_active,
        sort_order: form.sort_order,
      };

      if (id === "new") {
        await api.post("/admin/service-sections", payload);
        showToast("success", "بخش با موفقیت ایجاد شد.");
      } else {
        await api.put(`/admin/service-sections/${id}`, payload);
        showToast("success", "بخش با موفقیت به‌روزرسانی شد.");
      }
      router.push("/dashboard/service-sections");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const addAdvantageItem = () => {
    setAdvantageItems([
      ...advantageItems,
      { title: "", description: "", icon: "" },
    ]);
  };

  const removeAdvantageItem = (index: number) => {
    setAdvantageItems(advantageItems.filter((_, i) => i !== index));
  };

  const updateAdvantageItem = (index: number, field: keyof AdvantageItem, value: string) => {
    const updated = [...advantageItems];
    updated[index] = { ...updated[index], [field]: value };
    setAdvantageItems(updated);
  };

  const addWorkflowStep = () => {
    setWorkflowSteps([...workflowSteps, { title: "", description: "" }]);
  };

  const removeWorkflowStep = (index: number) => {
    setWorkflowSteps(workflowSteps.filter((_, i) => i !== index));
  };

  const updateWorkflowStep = (index: number, field: keyof WorkflowStep, value: string) => {
    const updated = [...workflowSteps];
    updated[index] = { ...updated[index], [field]: value };
    setWorkflowSteps(updated);
  };

  if (loading) {
    return <div className="p-8 text-gray-400">در حال بارگذاری...</div>;
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100">
            {id === "new" ? "ایجاد بخش جدید" : "ویرایش بخش"}
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1 text-sm">
            {id === "new" ? "اطلاعات بخش را وارد کنید" : form.title}
          </p>
        </div>
        <Link
          href="/dashboard/service-sections"
          className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-lg text-sm"
        >
          بازگشت به لیست
        </Link>
      </div>

      {error && (
        <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-700 dark:text-red-300 text-sm">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 space-y-5"
      >
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
            نوع بخش *
          </label>
          <select
            required
            value={form.section_type}
            onChange={(e) => {
              setForm({ ...form, section_type: e.target.value });
              setContent({});
              setAdvantageItems([]);
              setWorkflowSteps([]);
            }}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
          >
            {sectionTypeOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
            عنوان *
          </label>
          <input
            type="text"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            placeholder="عنوان بخش"
          />
        </div>

        {form.section_type === "hero" && (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                زیرعنوان
              </label>
              <input
                type="text"
                value={form.subtitle}
                onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                placeholder="زیرعنوان بخش"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                توضیحات
              </label>
              <textarea
                rows={4}
                value={content.description || ""}
                onChange={(e) => setContent({ ...content, description: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                placeholder="توضیحات..."
              />
            </div>
          </>
        )}

        {form.section_type === "advantages" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                مزایا
              </label>
              <button
                type="button"
                onClick={addAdvantageItem}
                className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700"
              >
                + افزودن مزیت
              </button>
            </div>
            {advantageItems.map((item, index) => (
              <div
                key={index}
                className="p-4 border border-gray-200 dark:border-gray-600 rounded-lg space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    مزیت {index + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeAdvantageItem(index)}
                    className="px-2 py-1 text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                  >
                    حذف
                  </button>
                </div>
                <input
                  type="text"
                  value={item.title}
                  onChange={(e) => updateAdvantageItem(index, "title", e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  placeholder="عنوان مزیت"
                  required
                />
                <textarea
                  rows={2}
                  value={item.description}
                  onChange={(e) => updateAdvantageItem(index, "description", e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  placeholder="توضیحات مزیت"
                  required
                />
                <input
                  type="text"
                  value={item.icon || ""}
                  onChange={(e) => updateAdvantageItem(index, "icon", e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  placeholder="آیکون (اختیاری)"
                />
              </div>
            ))}
          </div>
        )}

        {form.section_type === "workflow" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                مراحل
              </label>
              <button
                type="button"
                onClick={addWorkflowStep}
                className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700"
              >
                + افزودن مرحله
              </button>
            </div>
            {workflowSteps.map((step, index) => (
              <div
                key={index}
                className="p-4 border border-gray-200 dark:border-gray-600 rounded-lg space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    مرحله {index + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeWorkflowStep(index)}
                    className="px-2 py-1 text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                  >
                    حذف
                  </button>
                </div>
                <input
                  type="text"
                  value={step.title}
                  onChange={(e) => updateWorkflowStep(index, "title", e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  placeholder="عنوان مرحله"
                  required
                />
                <textarea
                  rows={2}
                  value={step.description}
                  onChange={(e) => updateWorkflowStep(index, "description", e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  placeholder="توضیحات مرحله"
                  required
                />
              </div>
            ))}
          </div>
        )}

        {form.section_type === "cta" && (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                توضیحات
              </label>
              <textarea
                rows={3}
                value={content.description || ""}
                onChange={(e) => setContent({ ...content, description: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                placeholder="توضیحات فراخوان به اقدام..."
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                متن دکمه
              </label>
              <input
                type="text"
                value={content.button_text || ""}
                onChange={(e) => setContent({ ...content, button_text: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                placeholder="مثال: شروع کنید"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                لینک دکمه
              </label>
              <input
                type="url"
                dir="ltr"
                value={content.button_link || ""}
                onChange={(e) => setContent({ ...content, button_link: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                placeholder="https://example.com"
              />
            </div>
          </>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) =>
                  setForm({ ...form, is_active: e.target.checked })
                }
                className="w-4 h-4"
              />
              <span className="text-sm text-gray-700 dark:text-gray-300">
                فعال
              </span>
            </label>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              ترتیب نمایش
            </label>
            <input
              type="number"
              min="0"
              value={form.sort_order}
              onChange={(e) =>
                setForm({ ...form, sort_order: parseInt(e.target.value) || 0 })
              }
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            />
          </div>
        </div>

        <div className="flex gap-3 pt-4">
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? "در حال ذخیره..." : "ذخیره"}
          </button>
          <Link
            href="/dashboard/service-sections"
            className="px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg text-sm hover:bg-gray-200 dark:hover:bg-gray-600"
          >
            انصراف
          </Link>
        </div>
      </form>
    </div>
  );
}