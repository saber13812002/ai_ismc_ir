export type Author = { id: number; name: string; avatar?: string | null };

export type Comment = {
  id: number;
  content_id?: number;
  name: string;
  email?: string | null;
  body: string;
  is_approved: boolean;
  /** وضعیت تأیید نظر: pending, approved, rejected */
  status?: "pending" | "approved" | "rejected";
  /** شناسه کاربر صاحب نظر */
  user_id?: number;
  /** پاسخ‌های تحریریه یا nested replies */
  replies?: Comment[];
  /** true اگر این نظر از طرف تیم تحریریه باشد */
  is_editorial?: boolean;
  /** تعداد لایک‌های این دیدگاه */
  likes_count?: number;
  /** آیا کاربر فعلی این دیدگاه را لایک کرده است */
  user_liked?: boolean;
  created_at: string;
  updated_at?: string;
};

export type Category = {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  image?: string | null;
  contents_count?: number;
};

export type Tag = {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  contents_count?: number;
};

export type MenuItem = {
  id: number;
  title: string;
  url: string;
  type: "link" | "external";
};

export type ArticleReactions = {
  thoughtful: number;
  inspiring: number;
  informative: number;
};

export type RelatedArticle = {
  id: number;
  title: string;
  slug: string;
  excerpt?: string | null;
  cover_image?: string | null;
  published_at?: string | null;
  reading_time?: string | null;
  category?: { id: number; name: string; slug: string } | null;
  author?: { id: number; name: string } | null;
};

export type ContentSuggestion = {
  id: number;
  content: { id: number; title: string; slug: string } | null;
  type: "related_article" | "suggested_tag";
  suggested_type: "content" | "tag";
  suggested: {
    id: number;
    title?: string;
    slug?: string;
    name?: string;
    cover_image?: string;
  } | null;
  confidence: number | null;
  status: "pending" | "approved" | "rejected";
  created_at: string;
};

export type Article = {
  id: number;
  title: string;
  slug: string;
  excerpt?: string | null;
  body?: string | null;
  meta_title?: string | null;
  meta_description?: string | null;
  canonical_url?: string | null;
  cover_image?: string | null;
  published_at?: string | null;
  reading_time?: string | null;
  /** timestamp تیک «کوتاه‌خوان» در باکس نبض امروز */
  short_read_at?: string | null;
  /** timestamp تیک «روایت عمیق» در باکس نبض امروز */
  deep_read_at?: string | null;
  /** timestamp تیک «شنیدنی» در باکس نبض امروز */
  audio_at?: string | null;
  /** timestamp تیک «پیشنهاد روز» در باکس نبض امروز */
  featured_at?: string | null;
  audio_file_path?: string | null;
  has_audio?: boolean;
  author?: Author | null;
  category?: Category | null;
  reactions?: ArticleReactions;
  related_articles?: RelatedArticle[];
};

/**
 * بلوک «نبض امروز» — صفحهٔ اصلی
 * برای هر تب: آخرین پستی که ادمین تیک خورده (بزرگترین timestamp).
 * اگر پستی تیک نخورده باشد، جدیدترین پست (فال‌بک سمت API).
 * اگر هیچ پست منتشرشده‌ای نباشد، article = null.
 */
export type PulseArticle = Article | null;

export type PulseBlock = {
  has_content: boolean;
  short: PulseArticle;
  deep: PulseArticle;
  audio: PulseArticle;
  featured: PulseArticle;
};

export type SiteSettings = {
  site_name: string;
  logo?: string | null;
  default_cover_image?: string | null;
  favicon?: string | null;
  description?: string | null;
  keywords?: string | null;
  footer_text?: string | null;
  hero_content?: HeroContent | null;
  featured_category_ids?: number[];
  /** کد CSS اختصاصی سوپرادمین — تزریق در head */
  custom_css?: string | null;
  /** عنوان صفحه خدمات */
  services_title?: string | null;
  /** زیرعنوان صفحه خدمات */
  services_subtitle?: string | null;
  /** آیکون/تصویر صفحه خدمات */
  services_icon?: string | null;
  /** متن کامل (HTML) صفحه خدمات */
  services_body?: string | null;
  /** کد JS اختصاصی سوپرادمین — تزریق خام (raw) انتهای body */
  custom_js?: string | null;
};

export type HeroContent = {
  title?: string;
  subtitle?: string;
  button_label?: string;
  button_url?: string;
  pulse_title?: string;
  pulse_tag?: string;
};

export type HomePayload = {
  contents: Article[];
  featured: Article[];
  categories: Category[];
  menus: MenuItem[];
  settings: SiteSettings | null;
  home?: {
    hero_content?: HeroContent | null;
    featured_categories?: Category[];
    pulse?: PulseBlock | null;
  };
};

export type CategoryArchivePayload = {
  category: Category;
  contents: Article[];
};

export type TagArchivePayload = {
  tag: Tag;
  contents: Article[];
};

export type Dossier = {
  id: number;
  title: string;
  subtitle?: string | null;
  slug: string;
  description?: string | null;
  editor_note?: string | null;
  cover_image?: string | null;
};

export type DossierPayload = {
  dossier: Dossier;
  contents: Article[];
};

export type SearchPayload = {
  query: string;
  contents: Article[];
};
