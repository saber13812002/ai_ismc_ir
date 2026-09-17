export type Author = { id: number; name: string; avatar?: string | null };

export type Comment = {
  id: number;
  content_id?: number;
  name: string;
  email?: string | null;
  body: string;
  is_approved: boolean;
  /** پاسخ‌های تحریریه یا nested replies */
  replies?: Comment[];
  /** true اگر این نظر از طرف تیم تحریریه باشد */
  is_editorial?: boolean;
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
  author?: Author | null;
  category?: Category | null;
  reactions?: ArticleReactions;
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
  home?: { hero_content?: HeroContent | null; featured_categories?: Category[] };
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
