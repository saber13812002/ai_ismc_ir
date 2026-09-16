export type Author = { id: number; name: string; avatar?: string | null };

export type Category = {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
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

export type Article = {
  id: number;
  title: string;
  slug: string;
  excerpt?: string | null;
  body?: string | null;
  cover_image?: string | null;
  published_at?: string | null;
  reading_time?: string | null;
  author?: Author | null;
  category?: Category | null;
};

export type SiteSettings = {
  site_name: string;
  description?: string | null;
  footer_text?: string | null;
};

export type HomePayload = {
  contents: Article[];
  featured: Article[];
  categories: Category[];
  menus: MenuItem[];
  settings: SiteSettings | null;
};

export type CategoryArchivePayload = {
  category: Category;
  contents: Article[];
};

export type TagArchivePayload = {
  tag: Tag;
  contents: Article[];
};
