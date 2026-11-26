import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizePublicMediaUrl, normalizePublicMediaPayload, normalizeArticleHtml } from "../src/lib/public-media.ts";

test("rewrites only internal Docker storage URLs", () => {
  assert.equal(normalizePublicMediaUrl("http://nginx:8000/storage/covers/x/image.webp"), "/storage/covers/x/image.webp");
  assert.equal(normalizePublicMediaUrl("https://nginx:8000/storage/x.png?size=2"), "/storage/x.png?size=2");
  assert.equal(normalizePublicMediaUrl("http://127.0.0.1:8000/storage/x.png"), "/storage/x.png");
});

test("preserves external URLs and non-storage paths", () => {
  assert.equal(normalizePublicMediaUrl("https://images.example.com/storage/x.jpg"), "https://images.example.com/storage/x.jpg");
  assert.equal(normalizePublicMediaUrl("https://ai.ismc.ir/storage/x.webp"), "https://ai.ismc.ir/storage/x.webp");
  assert.equal(normalizePublicMediaUrl("http://nginx:8000/api/v1/health"), "http://nginx:8000/api/v1/health");
  assert.equal(normalizePublicMediaUrl("/storage/x.webp"), "/storage/x.webp");
  assert.equal(normalizePublicMediaUrl("javascript:alert(1)"), "javascript:alert(1)");
});

test("recursively normalizes home, article, category, metadata and rich-text media", () => {
  const input = { data: {
    contents: [{ cover_image: "http://nginx:8000/storage/covers/x/image.webp", body: '<p><img src="http://nginx:8000/storage/x.png"></p>' }],
    home: { featured_categories: [{ image: "http://nginx:8000/storage/cats/a.webp" }] },
    settings: { logo: "http://nginx:8000/storage/brand/logo.webp" },
    menus: [{ url: "https://ai.ismc.ir/services/" }],
  }};
  const result = normalizePublicMediaPayload(input);
  assert.equal(result.data.contents[0].cover_image, "/storage/covers/x/image.webp");
  assert.ok(result.data.contents[0].body.includes('src="/storage/x.png"'));
  assert.equal(result.data.home.featured_categories[0].image, "/storage/cats/a.webp");
  assert.equal(result.data.settings.logo, "/storage/brand/logo.webp");
  assert.equal(result.data.menus[0].url, "https://ai.ismc.ir/services/");
  assert.equal(input.data.contents[0].cover_image, "http://nginx:8000/storage/covers/x/image.webp", "no input mutation");
});

test("keeps non-private links in article HTML intact", () => {
  assert.equal(normalizeArticleHtml('<a href="https://example.com/storage/a">link</a>'), '<a href="https://example.com/storage/a">link</a>');
});
