import { toJalaali as jToJalaali, toGregorian as jToGregorian } from "jalaali-js";

/**
 * Convert ISO/JS Date to Jalali (Shamsi) date string.
 * Format options: 'full' = ۱۴۰۳/۰۶/۰۵ ۱۴:۳۰
 *                 'date' = ۱۴۰۳/۰۶/۰۵
 *                 'time' = ۱۴:۳۰
 *                 'relative' = ۲ ساعت پیش
 */
export function toJalali(
  date: string | Date | null | undefined,
  format: "full" | "date" | "time" | "datetime" | "relative" = "full"
): string {
  if (!date) return "—";

  const d = typeof date === "string" ? new Date(date) : date;

  if (isNaN(d.getTime())) return "—";

  const j = jToJalaali(d);

  const faDate = `${j.jy}/${pad(j.jm)}/${pad(j.jd)}`;

  const time = `${pad(d.getHours())}:${pad(d.getMinutes())}`;

  if (format === "date") return faDate;
  if (format === "time") return time;
  if (format === "datetime") return `${faDate} - ${time}`;
  if (format === "relative") return relativeTime(d);

  return `${faDate} - ${time}`;
}

function pad(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

function relativeTime(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (seconds < 60) return "لحظاتی پیش";
  if (minutes < 60) return `${minutes} دقیقه پیش`;
  if (hours < 24) return `${hours} ساعت پیش`;
  if (days < 30) return `${days} روز پیش`;

  return toJalali(date, "date");
}

/** Convert Jalali date string (1403/06/05) to Gregorian ISO for API submission */
export function jalaliToGregorian(jalaliStr: string): string | null {
  const parts = jalaliStr.split("/").map(Number);
  if (parts.length !== 3) return null;
  const g = jToGregorian(parts[0], parts[1], parts[2]);
  return new Date(g.gy, g.gm - 1, g.gd).toISOString().split("T")[0];
}

/** Today's date in Jalali format for date inputs */
export function todayJalali(): string {
  const j = jToJalaali(new Date());
  return `${j.jy}/${pad(j.jm)}/${pad(j.jd)}`;
}
