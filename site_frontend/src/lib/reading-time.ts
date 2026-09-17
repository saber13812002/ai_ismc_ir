const WORDS_PER_MINUTE = 250;

/** Converts an article's HTML body to an accessible, Persian reading-time label. */
export function estimateReadingTime(html?: string | null, fallback?: string | null): string {
  if (!html?.trim()) return fallback || "۱ دقیقه مطالعه";

  const text = html
    .replace(/<[^>]*>/g, " ")
    .replace(/&(nbsp|zwnj|#160|#8204);/gi, " ")
    .replace(/&[a-z0-9#]+;/gi, " ")
    .replace(/[\u200c\u200f]/g, " ")
    .trim();
  const wordCount = text ? text.split(/\s+/u).filter(Boolean).length : 0;
  const minutes = Math.max(1, Math.ceil(wordCount / WORDS_PER_MINUTE));

  return `${minutes.toLocaleString("fa-IR")} دقیقه مطالعه`;
}
