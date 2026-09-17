import type { Metadata } from "next";
import StaticPage, { generateMetadata as generateStaticPageMetadata } from "../pages/[slug]/page";

// The CMS stores static-page menu URLs as root-level slugs (for example
// /drbarh-ma-505). Reuse the editorial static-page renderer for those links.
export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  return generateStaticPageMetadata({ params });
}

export default StaticPage;
