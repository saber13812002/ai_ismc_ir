import axios from "axios";
import { getErrorMessage, isUnauthorized } from "@/lib/api-error";

/** انتشار اعلان سراسری بدون وابستگی به کامپوننت (جلوگیری از چرخه import) */
function showToast(type: "error" | "success", message: string) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent("app:toast", { detail: { type, message } })
  );
}

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api",
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

// Attach token to requests
api.interceptors.request.use((config) => {
  // برای آپلود فایل (FormData)، Content-Type را مرورگر تعیین می‌کند
  if (typeof FormData !== "undefined" && config.data instanceof FormData) {
    delete config.headers["Content-Type"];
  }
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("auth_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// Handle responses and errors globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (typeof window === "undefined") return Promise.reject(error);

    const status = error.response?.status;
    const isNetworkError =
      error.code === "ERR_NETWORK" || error.code === "ECONNABORTED";

    // نشست منقضی → پاک‌سازی و هدایت به صفحه ورود
    if (isUnauthorized(error)) {
      localStorage.removeItem("auth_token");
      localStorage.removeItem("auth_user");
      document.cookie = "auth_token=; path=/; max-age=0";
      if (!window.location.pathname.startsWith("/login")) {
        window.location.href = "/login";
      }
      return Promise.reject(error);
    }

    // خطاهای سراسری: 5xx، قطع اتصال و 429 → اعلان سراسری
    // (خطاهای 4xx معمولاً در خود فرم‌ها با پیغام مناسب نمایش داده می‌شوند)
    const isGlobal = status === 429 || (status ?? 0) >= 500 || isNetworkError;
    if (isGlobal) {
      showToast("error", getErrorMessage(error));
    }

    return Promise.reject(error);
  }
);

export default api;
