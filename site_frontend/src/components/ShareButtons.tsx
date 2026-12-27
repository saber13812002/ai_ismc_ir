"use client";
import { useState } from "react";

export function ShareButtons({ id, slug }: { id: number; slug: string }) {
  const [copied, setCopied] = useState<string | null>(null);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://ai.ismc.ir";

  const copyToClipboard = async (text: string, type: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(type);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <div className="share-buttons">
      <button
        className="share-button share-button--short"
        onClick={() => copyToClipboard(`${siteUrl}/p/${id}`, "short")}
        title="کپی لینک کوتاه"
      >
        {copied === "short" ? "✓ کپی شد" : "🔗 لینک کوتاه"}
      </button>
      <button
        className="share-button share-button--slug"
        onClick={() => copyToClipboard(`${siteUrl}/articles/${slug}`, "slug")}
        title="کپی لینک مقاله"
      >
        {copied === "slug" ? "✓ کپی شد" : "📄 لینک مقاله"}
      </button>
    </div>
  );
}