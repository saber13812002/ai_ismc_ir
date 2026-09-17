import { cookies } from "next/headers";
import { redirect } from "next/navigation";

/**
 * پنل مدیریت آدرس عمومی ندارد.
 * ریشه به صفحه ورود (یا داشبورد در صورت نشست معتبر) هدایت می‌شود.
 */
export default async function RootPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get("auth_token")?.value;

  redirect(token ? "/dashboard" : "/login");
}
