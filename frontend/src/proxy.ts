import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * محافظت از پنل مدیریت — دسترسی به داشبورد فقط با نشست معتبر.
 * پنل مدیریت آدرس عمومی ندارد؛ بدون ورود، همه به صفحه لاگین هدایت می‌شوند.
 */
export default function proxy(request: NextRequest) {
  const token = request.cookies.get("auth_token")?.value;
  const { pathname } = request.nextUrl;

  // اگر صفحه لاگین است و نشست معتبر داریم → هدایت به داشبورد
  if (pathname === "/login" && token) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // مسیرهای داشبورد: بدون توکن → لاگین
  if (pathname.startsWith("/dashboard") && !token) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("from", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  // پنل مدیریت فقط: مسیرهای لاگین و داشبورد
  matcher: ["/login", "/dashboard/:path*"],
};
