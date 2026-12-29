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

### 4. Switch the demo off, then brand the front end
- **Demo off, first of all:** the template ships as the demo "Soul Portraits One". Empty
  the *Demo-Hinweis* in the admin (*Suche und Teilen*) and delete
  `src/_data/beispielanfragen.json`. While the note is filled, inquiries stay in the
  visitor's browser and never arrive. *Vor dem Start* reminds you.
- **Legal pages:** write Impressum and Datenschutz for the client, the demo texts only
  explain the demo. The Datenschutz names hosting, the store for inquiries and the mail
  service. Have both checked.
- **Colours, fonts, measures:** `src/marke.css` is the only stylesheet that differs
  between clients: `--paper*` (background), `--ink*` (text), `--accent`, `--night*`
  (footer), `--font-display`, `--font-serif`, `--font-body` and the `@font-face`
  blocks. Website and admin both read it. (Colours are OKLCH.) `meta.theme_color`
  follows `--paper`.
- **Preload and link preview:** `src/_data/marke.json` names the fonts to preload and
  the fonts and colours of the preview card. Run `python3 tools/build-og-image.py`
  afterwards.
- **Font licence:** fonts are self-hosted, so no visitor data goes to Google, and every
  client site serves the files. Only use fonts whose licence covers that
  (`src/fonts/README.txt`).
- **Address:** `brand.ansprache` is `du` or `sie` and switches the fixed words of the
  form and the error pages (`tools/texte.js`).
- **Demo copy:** fill `meta.demo_note` to run a copy as a labelled demo with a trial
  admin at `/admin/?demo`. `meta.demo_link_url` and `meta.demo_link_label` add a link to
  the offer behind it. Leave all three empty for a real client.
- **Name, logo, copy, images, email, phone:** all in `/admin` (or
  `src/_data/site.json`). Without a logo file the name is set in type.
- **Studio:** choose the phase (`STUDIO.md`). A photographer with a room starts
  with *Offen*.
- **Testimonials and prices:** only real ones. Both sections stay invisible until
  something is entered.
- **Favicon:** replace `src/favicon.svg`, `src/apple-touch-icon.png`.
- **Social image:** `src/og.jpg` is generated, not photographed. The words come
  from the hero headline and the brand fields in `site.json`; run
  `python3 tools/build-og-image.py` after changing them. It sets every glyph as an SVG outline from
  the fonts in `src/fonts/`, so the card always matches the client's typeface
  without a design tool. Also update `meta.og_image_alt` in the admin.

### 5. Domain
Add the client’s custom domain in Vercel (free). Update `meta.site_url` in the
admin; robots.txt, sitemap.xml and the preview card follow it.

### 6. Hand over
Give the photographer their `/admin` URL plus the `ADMIN_EMAIL` and password.
They edit; every save commits and redeploys automatically. The first page in the
admin, *Übersicht*, is their onboarding: it lists what is still missing before
the launch (own pictures, legal pages, domain, store) and links to the
right place. Hand over when *Vor dem Start* reads *Startklar*.

## Bring an existing copy up to date

Copies do not update themselves. From a checkout of this repo:

```bash
node tools/motor.js ../kunde              # what differs from the template
node tools/motor.js ../kunde --kopieren   # take over the engine
```

It never touches the content, the brand files, pictures or docs of the copy. Do it on a
branch of the copy, run `npm ci && npm test && npm run build` there, look at the preview,
then merge. When a release adds keys to `site.json`, add them by hand (`git diff` of this
repo's `src/_data/site.json` shows which).

## What changes per client (summary)

| Concern | Where |
| --- | --- |
| Content (text, images) | `/admin` → `src/_data/site.json` |
| Colours & fonts | `src/marke.css`, `src/_data/marke.json` |
| Studio phase, address, hours | `/admin` (Studio) |
| Inquiries | Upstash store of the client's own Vercel project |
| Brand name / email | `/admin` (brand.*) |
| Favicon / OG image | `src/favicon.svg`, `src/apple-touch-icon.png`, `src/og.jpg` |
| Domain & SEO URLs | Vercel domain, `meta.site_url` |
| Login & token | Vercel environment variables |

Everything else — the editor, the build, the deploy flow — is shared and needs
no per-client code changes.
