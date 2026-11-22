# ISMC public site — image repair & premium editorial theme

## Scope

This changes only the public `site_frontend` Next.js UI and adds a tracked copy
of the independently served `/services/` static page. The CMS admin (`frontend`),
Laravel backend, database, and Docker Compose are unchanged.

### Images

The API currently returns persisted URLs such as
`http://nginx:8000/storage/covers/.../image.webp`. `nginx` is a **private Docker
hostname**, not accessible to public browsers. The public Nginx host already has
`/storage/` configured to proxy to `127.0.0.1:8000` and it was verified to
respond `200 image/webp` on 2026-11-22.

`site_frontend/src/lib/public-media.ts` rewrites only media fields with known
private hosts and a `/storage/` path to same-origin `/storage/...`. It also
rewrites old private storage URLs inside article rich-text bodies. The
transformation runs once in `getApi()`, preserving external media links.

This fixes display in the public Next.js site, including cards, featured
categories, article pages, metadata, the logo and dossiers. **It does not
rewrite database records or change API responses for other clients.** If
external API clients need normalized URLs, add a separately reviewed Laravel
`PublicMediaUrl` resource/serializer change and a public media origin setting.

### Design

`ismc-refresh.css` layers on top of existing `globals.css`: dark ink surfaces,
muted gold accents, restrained hover lighting, responsive cards, readable hero
headline, and a services CTA. The existing locally installed IRANYekan and Pinar
fonts are retained; no font files are included in the delivery package. New
visitors default to dark mode, while the existing theme toggle and previously
saved preference continue to work.

The `/services/` directory is committed for traceability; the production host
currently serves a copy from `/www/wwwroot/ai.ismc.ir/services/` through a
separate Nginx location. A GitLab merge alone does **not** deploy this directory
or reload host Nginx. Keep the current location configuration under operations
change control, and arrange for tracked assets to be copied during deployment.

## Validation

```bash
# Node.js 22+ (only unit tests, does not start the server)
node --experimental-strip-types --test site_frontend/tests/public-media.test.mjs

# Full checks inside the actual project (dependencies must be installed)
cd site_frontend
npm run lint
npm run build
```

Before deployment, check `/`, `/articles`, an article detail, a category, a
featured category with an image, `/services/`, `/storage/covers/.../image.webp`,
responsive breakpoints, both themes, bookmarks and navigation.

Host Nginx smoke test (read-only):

```bash
curl -ksS --resolve ai.ismc.ir:443:127.0.0.1 -o /dev/null \
  -w '%{http_code} %{content_type}\n' \
  'https://ai.ismc.ir/storage/covers/31ef113f-71ef-45bc-a3ab-f20cedc8b6bd/image.webp'
```

Expected: `200 image/webp`.

## Rollback

Revert the merge commit, rebuild only the `site` Docker service and deploy that
previous image. No migration is needed. The Nginx storage mapping can remain
because it supports the site's public assets.
