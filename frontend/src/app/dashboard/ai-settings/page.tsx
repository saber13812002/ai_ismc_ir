"use client";

import { useState, useEffect } from "react";
import api from "@/lib/api";
import { getErrorMessage } from "@/lib/api-error";

interface AiProvider {
  id: number;
  name: string;
  base_url: string;
  endpoint: string;
  auth_method: "none" | "bearer" | "header";
  auth_header_name?: string;
  default_model?: string;
  is_active: boolean;
}

export default function AiSettingsPage() {
  const [providers, setProviders] = useState<AiProvider[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [fetchingModels, setFetchingModels] = useState(false);
  const [testingId, setTestingId] = useState<number | null>(null);

  const [form, setForm] = useState({
    name: "",
    base_url: "",
    endpoint: "/chat/completions",
    api_key: "",
    auth_method: "none" as "none" | "bearer" | "header",
    auth_header_name: "",
    default_model: "",
    is_active: false,
  });

  useEffect(() => {
    fetchProviders();
  }, []);

  const fetchProviders = async () => {
    try {
      const res = await api.get("/ai-providers");
      setProviders(res.data.data ?? []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setForm({
      name: "",
      base_url: "",
      endpoint: "/chat/completions",
      api_key: "",
      auth_method: "bearer",
      auth_header_name: "",
      default_model: "",
      is_active: false,
    });
    setEditingId(null);
    setShowForm(false);
    setAvailableModels([]);
  };

  const handleEdit = (provider: AiProvider) => {
    setForm({
      name: provider.name,
      base_url: provider.base_url,
      endpoint: provider.endpoint,
      api_key: "",
      auth_method: provider.auth_method,
      auth_header_name: provider.auth_header_name || "",
      default_model: provider.default_model || "",
      is_active: provider.is_active,
    });
    setEditingId(provider.id);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const payload: Record<string, unknown> = { ...form };
      if (!payload.api_key) {
        delete payload.api_key;
      }

      if (editingId) {
        await api.put(`/ai-providers/${editingId}`, payload);
        setSuccess("ارائه‌دهنده با موفقیت به‌روزرسانی شد.");
      } else {
        await api.post("/ai-providers", payload);
        setSuccess("ارائه‌دهنده جدید با موفقیت ایجاد شد.");
      }

      resetForm();
      fetchProviders();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("آیا از حذف این ارائه‌دهنده مطمئن هستید؟")) return;

    try {
      await api.delete(`/ai-providers/${id}`);
      setSuccess("ارائه‌دهنده با موفقیت حذف شد.");
      fetchProviders();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleSetActive = async (id: number) => {
    try {
      await api.put(`/ai-providers/${id}`, { is_active: true });
      setSuccess("ارائه‌دهنده فعال با موفقیت تنظیم شد.");
      fetchProviders();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleFetchModels = async (providerId: number) => {
    setFetchingModels(true);
    setError("");

    try {
      const res = await api.get(`/ai-providers/${providerId}/fetch-models`);
      const models = res.data.data ?? [];
      setAvailableModels(models);
      if (models.length > 0) {
        setSuccess(`${models.length} مدل یافت شد.`);
      } else {
        setError("هیچ مدلی از ارائه‌دهنده دریافت نشد.");
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setFetchingModels(false);
    }
  };

  const handleTestConnection = async (providerId: number) => {
    setTestingId(providerId);
    setError("");
    setSuccess("");

    try {
      const res = await api.post(`/ai-providers/${providerId}/test`);
      setSuccess(res.data.message || "اتصال با موفقیت برقرار شد.");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setTestingId(null);
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/4"></div>
          <div className="h-64 bg-gray-200 dark:bg-gray-700 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100">
          تنظیمات هوش مصنوعی
        </h1>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          {showForm ? "بستن فرم" : "افزودن ارائه‌دهنده"}
        </button>
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {success && (
        <div className="mb-4 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg text-green-700 dark:text-green-300">
          {success}
        </div>
      )}

      {showForm && (
        <form onSubmit={handleSubmit} className="mb-8 p-6 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold mb-4 text-gray-800 dark:text-gray-100">
            {editingId ? "ویرایش ارائه‌دهنده" : "ارائه‌دهنده جدید"}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                نام ارائه‌دهنده *
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100"
                placeholder="مثال: OpenAI"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Base URL *
              </label>
              <input
                type="url"
                value={form.base_url}
                onChange={(e) => setForm({ ...form, base_url: e.target.value })}
                required
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100"
                placeholder="https://api.openai.com/v1"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Endpoint *
              </label>
              <input
                type="text"
                value={form.endpoint}
                onChange={(e) => setForm({ ...form, endpoint: e.target.value })}
                required
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100"
                placeholder="/chat/completions"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                API Key {editingId ? "(خالی = بدون تغییر)" : ""}
              </label>
              <input
                type="password"
                value={form.api_key}
                onChange={(e) => setForm({ ...form, api_key: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100"
                placeholder="sk-... (اختیاری برای LiteLLM محلی)"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                روش احراز هویت
              </label>
              <select
                value={form.auth_method}
                onChange={(e) => setForm({ ...form, auth_method: e.target.value as "none" | "bearer" | "header" })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100"
              >
                <option value="none">بدون احراز هویت</option>
                <option value="bearer">Bearer Token</option>
                <option value="header">Custom Header</option>
              </select>
            </div>

            {form.auth_method === "header" && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  نام هدر *
                </label>
                <input
                  type="text"
                  value={form.auth_header_name}
                  onChange={(e) => setForm({ ...form, auth_header_name: e.target.value })}
                  required
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100"
                  placeholder="X-API-Key"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                مدل پیش‌فرض
              </label>
              <input
                type="text"
                value={form.default_model}
                onChange={(e) => setForm({ ...form, default_model: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100"
                placeholder="gpt-4"
              />
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2">
            <input
              type="checkbox"
              id="is_active"
              checked={form.is_active}
              onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
              className="w-4 h-4"
            />
            <label htmlFor="is_active" className="text-sm text-gray-700 dark:text-gray-300">
              تنظیم به عنوان ارائه‌دهنده فعال
            </label>
          </div>

          <div className="mt-6 flex gap-3">
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
            >
              {saving ? "در حال ذخیره..." : "ذخیره"}
            </button>
            <button
              type="button"
              onClick={resetForm}
              className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
            >
              انصراف
            </button>
          </div>
        </form>
      )}

      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-100">
          ارائه‌دهندگان موجود
        </h2>

        {providers.length === 0 ? (
          <div className="p-8 text-center bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
            <p className="text-gray-500 dark:text-gray-400">
              هیچ ارائه‌دهنده‌ای تعریف نشده است.
            </p>
          </div>
        ) : (
          providers.map((provider) => (
            <div
              key={provider.id}
              className={`p-4 rounded-lg border ${
                provider.is_active
                  ? "bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800"
                  : "bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700"
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-medium text-gray-800 dark:text-gray-100">
                      {provider.name}
                    </h3>
                    {provider.is_active && (
                      <span className="px-2 py-0.5 text-xs bg-blue-100 dark:bg-blue-800 text-blue-700 dark:text-blue-200 rounded-full">
                        فعال
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    {provider.base_url}
                    {provider.default_model && ` • ${provider.default_model}`}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {!provider.is_active && (
                    <button
                      onClick={() => handleSetActive(provider.id)}
                      className="px-3 py-1.5 text-sm bg-green-600 text-white rounded hover:bg-green-700 transition-colors"
                    >
                      فعال‌سازی
                    </button>
                  )}
                  <button
                    onClick={() => handleTestConnection(provider.id)}
                    disabled={testingId === provider.id}
                    className="px-3 py-1.5 text-sm bg-gray-600 text-white rounded hover:bg-gray-700 disabled:opacity-50 transition-colors"
                  >
                    {testingId === provider.id ? "..." : "تست اتصال"}
                  </button>
                  <button
                    onClick={() => handleFetchModels(provider.id)}
                    disabled={fetchingModels}
                    className="px-3 py-1.5 text-sm bg-purple-600 text-white rounded hover:bg-purple-700 disabled:opacity-50 transition-colors"
                  >
                    {fetchingModels ? "..." : "دریافت مدل‌ها"}
                  </button>
                  <button
                    onClick={() => handleEdit(provider)}
                    className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
                  >
                    ویرایش
                  </button>
                  <button
                    onClick={() => handleDelete(provider.id)}
                    className="px-3 py-1.5 text-sm bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
                  >
                    حذف
                  </button>
                </div>
              </div>

              {availableModels.length > 0 && editingId === provider.id && (
                <div className="mt-4 p-3 bg-gray-50 dark:bg-gray-700 rounded">
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    مدل‌های موجود:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {availableModels.slice(0, 20).map((model) => (
                      <button
                        key={model}
                        onClick={() => setForm({ ...form, default_model: model })}
                        className={`px-2 py-1 text-xs rounded ${
                          form.default_model === model
                            ? "bg-blue-600 text-white"
                            : "bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-300"
                        }`}
                      >
                        {model}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}