# Reselling this as a product

Each client is a fully isolated copy: own repository, own Vercel project, own
domain, own login. You brand the front end; the editing backend (`/admin` +
`api/`) works the same everywhere. No shared infrastructure, no per-client CMS
fees.

## Per-client checklist

### 1. Create the client repository
Make this repo a **GitHub template** (Settings → *Template repository*), then use
*“Use this template”* for each client. (Fork or duplicate works too.) Private
repos are supported — the backend reads via the API when a token is set.

### 2. Import to Vercel
Vercel → *Add New Project* → import the client repo → Deploy. Build command and
output directory are already set in `vercel.json`. Nothing else to configure:
the backend auto-detects the repo and branch from Vercel’s Git variables.

### 3. Environment variables (per project)
Set in the new Vercel project → Settings → Environment Variables (scope: at
least **Production**):

| Variable | Value |
| --- | --- |
| `ADMIN_EMAIL` | the photographer’s login email |
| `ADMIN_PASSWORD` | a strong password |
| `AUTH_SECRET` | random string (`openssl rand -hex 32`) |
| `CONTENT_GITHUB_TOKEN` | token with **Contents: read & write** on the client repo |

`CONTENT_REPO` and `CONTENT_BRANCH` are optional — they default to the project’s
own repo and deployed branch. Redeploy once after setting the variables.

> Without these the admin fails closed (no login), which is the safe default.

### 3b. Store for inquiries
Vercel → Storage → *Create Database* → **Upstash for Redis** (region Frankfurt,
free tier), connect it to the project, redeploy. Without it the form falls back
to the visitor's mail program and the admin cannot count demand. Mail
notifications are optional (`RESEND_API_KEY`). Details: `BACKEND.md`, *Anfragen*.

### 4. Brand the front end
- **Colours & fonts:** `src/styles.css` `:root` tokens: `--paper*` (background),
  `--ink*` (text), `--clay` (accent), `--night*` (footer), `--font-display`,
  `--font-serif`, `--font-body`. (Colours are OKLCH.) The admin has its own small
  set at the top of `src/admin/admin.css`; `meta.theme_color` follows `--paper`.
- **Font licence:** Acheria is a demo for personal use only. Buy the licence or
  switch to Fraunces before a client goes live (`CLAUDE.md`, *Fonts*).
- **Fonts (loading):** fonts are **self-hosted** (WOFF2 in `src/fonts/`,
  `@font-face` at the top of `src/styles.css`, mirrored in `src/admin/admin.css`)
  so no visitor data goes to Google. To swap typefaces, replace the WOFF2 files
  and those `@font-face` blocks plus the `<link rel="preload">` in
  `src/_includes/base.njk` (see `src/fonts/README.txt` for how to fetch them).
- **Name, logo, copy, images, email, phone:** all in `/admin` (or
  `src/_data/site.json`). Without a logo file the name is set in type.
- **Studio:** choose the phase (`STUDIO.md`). A photographer with a room starts
  with *Offen*.
- **Testimonials and prices:** only real ones. Both sections stay invisible until
  something is entered.
- **Favicon:** replace `src/favicon.svg`, `src/apple-touch-icon.png`.
- **Social image:** `src/og.jpg` is generated, not photographed — edit the
  `CONTENT` block in `tools/build-og-image.py` (claim, name, sub line) and run
  `python3 tools/build-og-image.py`. It sets every glyph as an SVG outline from
  the fonts in `src/fonts/`, so the card always matches the client's typeface
  without a design tool. Also update `meta.og_image_alt` in the admin.

### 5. Domain
Add the client’s custom domain in Vercel (free). Update `meta.site_url` in the
admin; robots.txt, sitemap.xml and the preview card follow it.

### 6. Hand over
Give the photographer their `/admin` URL plus the `ADMIN_EMAIL` and password.
They edit; every save commits and redeploys automatically. The first page in the
admin, *Übersicht*, is their onboarding: it lists what is still missing before
the launch (own pictures, legal pages, licence, domain, store) and links to the
right place. Hand over when *Vor dem Start* reads *Startklar*.

## What changes per client (summary)

| Concern | Where |
| --- | --- |
| Content (text, images) | `/admin` → `src/_data/site.json` |
| Colours & fonts | `src/styles.css` `:root`, preload in `src/_includes/base.njk` |
| Studio phase, address, hours | `/admin` (Studio) |
| Inquiries | Upstash store of the client's own Vercel project |
| Brand name / email | `/admin` (brand.*) |
| Favicon / OG image | `src/favicon.svg`, `src/apple-touch-icon.png`, `src/og.jpg` |
| Domain & SEO URLs | Vercel domain, `meta.site_url` |
| Login & token | Vercel environment variables |

Everything else — the editor, the build, the deploy flow — is shared and needs
no per-client code changes.
