"use client";

import { useState, useEffect, useCallback } from "react";
import api from "@/lib/api";
import { getErrorMessage } from "@/lib/api-error";
import { toJalali } from "@/lib/jalali";
import Pagination from "@/components/Pagination";
import { showToast } from "@/components/Toast";
import { useDialog } from "@/components/DialogProvider";

interface User {
  id: number;
  name: string;
  username: string | null;
  email: string;
  phone: string | null;
  status: string;
  two_factor_enabled?: boolean;
  last_login_at?: string | null;
  roles: string[];
  created_at: string;
}

const allRoles = ["مدیر", "ویراستار", "نویسنده"];

const statusConfig: Record<string, { label: string; class: string }> = {
  "فعال": { label: "فعال", class: "bg-green-100 text-green-700" },
  "غیرفعال": { label: "غیرفعال", class: "bg-gray-100 text-gray-500" },
  "مسدود": { label: "مسدود", class: "bg-red-100 text-red-700" },
};

export default function UsersPage() {
  const { confirm } = useDialog();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [meta, setMeta] = useState({
    current_page: 1, last_page: 1, total: 0, from: 0, to: 0, per_page: 15,
  });

  const [filters, setFilters] = useState({ search: "", status: "", role: "" });
  const [page, setPage] = useState(1);

  // مودال
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState({
    name: "", username: "", email: "", password: "", phone: "", status: "فعال", roles: [] as string[],
  });

  const fetchData = useCallback(async () => {
    setLoading(true);
    const params: any = { page, per_page: 15, ...filters };
    Object.keys(params).forEach((k) => {
      if (params[k] === "") delete params[k];
    });
    const res = await api.get("/users", { params });
    setUsers(res.data.data);
    setMeta(res.data.meta);
    setLoading(false);
  }, [page, filters]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const openCreate = () => {
    setEditId(null);
    setForm({ name: "", username: "", email: "", password: "", phone: "", status: "فعال", roles: [] });
    setShowModal(true);
  };

  const openEdit = (user: User) => {
    setEditId(user.id);
    setForm({
      name: user.name,
      username: user.username || "",
      email: user.email,
      password: "",
      phone: user.phone || "",
      status: user.status,
      roles: user.roles || [],
    });
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editId) {
        const data: any = { ...form };
        if (!data.password) delete data.password;
        await api.put(`/users/${editId}`, data);
      } else {
        await api.post("/users", form);
      }
      setShowModal(false);
      fetchData();
    } catch (err) {
      showToast("error", getErrorMessage(err));
    }
  };

  const handleDelete = async (id: number) => {
    const ok = await confirm({
      title: "حذف کاربر",
      message: "آیا از حذف این کاربر مطمئن هستید؟",
      confirmText: "حذف",
      danger: true,
    });
    if (!ok) return;
    try {
      const res = await api.delete(`/users/${id}`);
      setUsers((prev) => prev.filter((item) => item.id !== id));
      showToast("success", res.data?.message || "کاربر با موفقیت حذف شد.");
      fetchData();
    } catch (err) {
      showToast("error", getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">مدیریت کاربران</h1>
          <p className="text-gray-500 mt-1 text-sm">مدیریت کاربران و نقش‌ها</p>
        </div>
        <button
          onClick={openCreate}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium"
        >
          + کاربر جدید
        </button>
      </div>

      <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            placeholder="جستجو..."
            value={filters.search}
            onChange={(e) => { setFilters({ ...filters, search: e.target.value }); setPage(1); }}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
          />
          <select
            value={filters.status}
            onChange={(e) => { setFilters({ ...filters, status: e.target.value }); setPage(1); }}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">همه وضعیت‌ها</option>
            <option value="فعال">فعال</option>
            <option value="غیرفعال">غیرفعال</option>
            <option value="مسدود">مسدود</option>
          </select>
          <select
            value={filters.role}
            onChange={(e) => { setFilters({ ...filters, role: e.target.value }); setPage(1); }}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">همه نقش‌ها</option>
            {allRoles.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="px-4 py-3 text-sm font-medium text-gray-600">نام</th>
                <th className="px-4 py-3 text-sm font-medium text-gray-600">نام کاربری</th>
                <th className="px-4 py-3 text-sm font-medium text-gray-600">ایمیل</th>
                <th className="px-4 py-3 text-sm font-medium text-gray-600">تلفن</th>
                <th className="px-4 py-3 text-sm font-medium text-gray-600">نقش</th>
                <th className="px-4 py-3 text-sm font-medium text-gray-600">وضعیت</th>
                <th className="px-4 py-3 text-sm font-medium text-gray-600">آخرین ورود</th>
                <th className="px-4 py-3 text-sm font-medium text-gray-600">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-gray-400">در حال بارگذاری...</td></tr>
              ) : users.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-gray-400">موردی یافت نشد</td></tr>
              ) : (
                users.map((user) => {
                  const s = statusConfig[user.status] || { label: user.status, class: "bg-gray-100 text-gray-500" };
                  return (
                    <tr key={user.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm font-medium text-gray-800">
                        <div className="flex items-center gap-2">
                          {user.name}
                          {user.two_factor_enabled && (
                            <span className="text-xs bg-purple-50 text-purple-700 rounded px-1.5 py-0.5" title="ورود دومرحله‌ای فعال">۲FA</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-500" dir="ltr">{user.username || "—"}</td>
                      <td className="px-4 py-3 text-sm text-gray-500" dir="ltr">{user.email}</td>
                      <td className="px-4 py-3 text-sm text-gray-500" dir="ltr">{user.phone || "—"}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {user.roles?.map((r) => (
                            <span key={r} className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded text-xs">
                              {r}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${s.class}`}>
                          {s.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-500">
                        {user.last_login_at ? toJalali(user.last_login_at, "datetime") : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1">
                          <button onClick={() => openEdit(user)} className="px-2 py-1 text-xs text-blue-600 hover:bg-blue-50 rounded">ویرایش</button>
                          <button onClick={() => handleDelete(user.id)} className="px-2 py-1 text-xs text-red-600 hover:bg-red-50 rounded">حذف</button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        {!loading && users.length > 0 && (
          <div className="p-4">
            <Pagination
              currentPage={meta.current_page}
              lastPage={meta.last_page}
              total={meta.total}
              from={meta.from}
              to={meta.to}
              perPage={meta.per_page}
              onPageChange={setPage}
            />
          </div>
        )}
      </div>

      {/* مودال */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setShowModal(false)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-gray-800 mb-4">
              {editId ? "ویرایش کاربر" : "کاربر جدید"}
            </h2>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">نام *</label>
                <input
                  type="text" required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">نام کاربری (اختیاری)</label>
                <input
                  type="text" dir="ltr"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="فقط حروف انگلیسی، عدد، نقطه و زیرخط"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">ایمیل *</label>
                <input
                  type="email" required dir="ltr"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  رمز عبور {editId ? "(خالی = بدون تغییر)" : "*"}
                </label>
                <input
                  type="password" required={!editId} dir="ltr"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">تلفن</label>
                <input
                  type="text" dir="ltr"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">وضعیت</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="فعال">فعال</option>
                  <option value="غیرفعال">غیرفعال</option>
                  <option value="مسدود">مسدود</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">نقش‌ها</label>
                <div className="flex flex-wrap gap-2">
                  {allRoles.map((r) => (
                    <label
                      key={r}
                      className={`px-3 py-1.5 rounded-lg text-sm cursor-pointer transition-colors ${
                        form.roles.includes(r)
                          ? "bg-blue-600 text-white"
                          : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                      }`}
                    >
                      <input
                        type="checkbox"
                        className="hidden"
                        checked={form.roles.includes(r)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setForm({ ...form, roles: [...form.roles, r] });
                          } else {
                            setForm({ ...form, roles: form.roles.filter((x) => x !== r) });
                          }
                        }}
                      />
                      {r}
                    </label>
                  ))}
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium">ذخیره</button>
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm">انصراف</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
