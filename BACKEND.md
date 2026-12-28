# Backend

Two parts, both small and self-hosted:

1. **Editing.** No third-party CMS: the admin UI writes the single content file
   (`src/_data/site.json`) back to the repository via the GitHub API, and Vercel
   rebuilds the site.
2. **Inquiries.** The form on `/anfragen` and the studio list on the home page
   post to `/api/anfrage`. Entries live in a Redis store (Upstash / Vercel KV)
   and are read in the admin under *Anfragen*. **They never go into the
   repository**, which may be public.

```
src/admin/            our own admin UI (login + editor), served at /admin
  index.html
  admin.css
  admin.js
api/                  Vercel serverless functions
  _lib.js             shared helpers (session signing, GitHub read/write)
  login.js            POST /api/login   email + password -> session cookie
  logout.js           POST /api/logout
  content.js          GET/PUT /api/content   read & commit site.json
  upload.js           POST /api/upload   commit an optimised image
  _anfragen.js        validation, spam checks, storage, notification mail
  anfrage.js          POST /api/anfrage   public, receives inquiries
  postfach.js         GET/PATCH/DELETE /api/postfach   inbox, session required
```

Auth is a single admin (email + password) held in environment variables; the
session is a signed, HttpOnly cookie (HMAC, 8 h). Saving commits to the
configured branch, which triggers a Vercel deploy.

**Two windows, one file.** The admin sends the version (`sha`) it loaded. If
someone else saved in the meantime, `/api/content` answers `409` and the admin
asks before overwriting. Unsaved edits survive an expired session: after signing
in again they are still there.

Failed logins are **rate-limited per IP** (6 tries per 15 min, then a 15 min
lockout with `429` + `Retry-After`), implemented in `api/_lib.js`.

- **With `KV_REST_API_URL` + `KV_REST_API_TOKEN` set** (Vercel KV / Upstash
  Redis), the throttle is backed by that shared store, so the limit is enforced
  **globally** across all serverless instances and survives cold starts. Add it
  via Vercel → Storage → KV (or the Upstash integration); the vars are injected
  automatically, then redeploy. No code or extra dependency needed — the
  functions call the Redis REST API directly.
- **Without KV**, it falls back to an in-memory limiter, per warm serverless
  instance rather than global. This needs zero infrastructure and still raises
  brute-force cost a lot, so a fresh client clone works out of the box.
- If a KV call ever errors, the request **degrades to the in-memory limiter**
  rather than failing the login — the store is best-effort, never a hard
  dependency for signing in.

## Environment variables (set in Vercel)

[Vercel → Project → Settings → Environment Variables](https://vercel.com/bolteds-projects/soulportraits/settings/environment-variables)

| Variable | Purpose |
| --- | --- |
| `ADMIN_EMAIL` | login email of the single admin (**required**) |
| `ADMIN_PASSWORD` | login password (**required**) |
| `AUTH_SECRET` | random string for signing the session cookie, e.g. `openssl rand -hex 32` (**required**) |
| `CONTENT_GITHUB_TOKEN` | GitHub token with **Contents: read & write** on this repo (**required to save**) |
| `CONTENT_BRANCH` | optional. Defaults to the deployed branch (Vercel `VERCEL_GIT_COMMIT_REF`), i.e. `main` in production |
| `CONTENT_REPO` | optional. Defaults to this project's repo (Vercel `VERCEL_GIT_REPO_OWNER/SLUG`) |
| `KV_REST_API_URL` | optional. Vercel KV / Upstash Redis REST endpoint — enables the inbox and the **global** login throttle. Injected automatically by the Vercel KV / Upstash integration |
| `KV_REST_API_TOKEN` | optional. Token for the KV REST endpoint. `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` are accepted as aliases. **Required for the inbox** |
| `RESEND_API_KEY` | optional. Sends a mail for every new inquiry via [Resend](https://resend.com) |
| `ANFRAGE_TO` | optional. Recipient of that mail, defaults to `ADMIN_EMAIL` |
| `MAIL_FROM` | optional. Sender, e.g. `Studio <anfrage@example.de>`. Needs a domain verified at Resend. Without it, Resend's test sender only delivers to the Resend account's own address |

Without `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `AUTH_SECRET` the backend fails closed:
login is refused. `CONTENT_REPO` / `CONTENT_BRANCH` rarely need setting — they are
auto-detected from Vercel, which makes forked client copies work with no config.

Create a fine-grained GitHub token (scoped to just this repo, Contents:
read & write): [github.com/settings/personal-access-tokens/new](https://github.com/settings/personal-access-tokens/new)

After setting or changing variables, **redeploy** so the functions pick them up.

## Anfragen

### Einrichten (einmal je Projekt)

1. Vercel, Projekt öffnen, **Storage**, *Create Database*, **Upstash for Redis**.
   Region Frankfurt, der Gratis-Tarif genügt. Mit dem Projekt verbinden
   (Production und Preview). Die Variablen setzt Vercel selbst.
2. Neu veröffentlichen (Deployments, *Redeploy*).
3. Admin, Rechtliches: im Datenschutztext den Anbieter des Speichers eintragen
   und mit ihm den Vertrag zur Auftragsverarbeitung schließen.
4. Wer eine E-Mail bei jeder Anfrage möchte: `RESEND_API_KEY` und `MAIL_FROM`
   setzen.

Ohne Speicher und ohne Resend antwortet `/api/anfrage` mit `503`. Die Website
öffnet dann eine fertig ausgefüllte E-Mail. Es geht nichts verloren, aber der
Mensch muss sie selbst abschicken.

### Was gespeichert wird und wie lange

| Art | Felder | Löschung |
| --- | --- | --- |
| Anfrage | Anlass, Format, Raum, Zeitraum, Ort, Name, E-Mail, Telefon, Nachricht | nach 12 Monaten von selbst |
| Studio-Liste | Ort, E-Mail | nach 24 Monaten von selbst |

Die IP-Adresse wird nur als Prüfsumme und nur für eine Stunde gehalten, um
Missbrauch zu bremsen. Wer diese Fristen ändert (`TTL` in `api/_anfragen.js`),
muss auch den Datenschutztext ändern.

### Schutz vor Spam

Ein unsichtbares Feld, eine Mindestzeit von 1,5 Sekunden und höchstens sechs
Einsendungen pro Stunde und Anschluss. Kein Captcha, kein fremder Dienst.
Erkannter Spam bekommt dieselbe Antwort wie eine echte Anfrage und wird
verworfen.

## Using it

Open `/admin` on the deployed site, sign in, edit, Save. Saving commits to
`CONTENT_BRANCH`; the site redeploys automatically (one to two minutes).

> `npm run dev` serves the static site only. To run everything locally:
> `npm run build && npm run dev:full` (http://localhost:8080, sign in with
> test@example.com / test). It simulates the store in memory and GitHub on the
> working copy: **saving in the local admin changes `src/_data/site.json`.**
> `OHNE_SPEICHER=1` shows how the site behaves without a store.

## What's editable

Everything on the site, one area at a time: brand (name, logo, phone), search
and sharing, all sections, formats with prices, testimonials, the studio with its
phase (see `STUDIO.md`), the questions of the inquiry form, and the legal pages.
The field list is `SCHEMA` at the top of `src/admin/admin.js`; a new content
field needs one line there and its place in the template.

**Images** are uploaded straight from the editor: the browser reads the file,
derives its pixel dimensions and a tiny blur-up placeholder automatically, and
the file is committed to `src/images/` via `POST /api/upload`. The new path is
stored in `site.json`. (Endpoint: `api/upload.js`.)

Before upload the browser **optimises** the image on a canvas: it downscales
anything larger than 2400 px on the long edge and re-encodes to WebP (≈82 %
quality, JPEG fallback), so full-resolution camera files don't bloat the repo
or the page. Already-small images are kept as-is, and SVG/GIF pass through
untouched. The editor shows the resulting dimensions, format and size (and a
warning if the source is under 1200 px); the stored width/height reflect the
optimised image so the layout stays correct.

## Tests

`npm test` covers the parts that must not break silently: validation, spam and
rate limits, storage and expiry, the mail fallback, the closed inbox, save
conflicts, gallery rows and studio phases. No network, no dependencies.

## Security headers

`vercel.json` sends a Content Security Policy that only allows the site's own
scripts, styles, fonts and images (plus `vercel.live` for the preview toolbar).
**An embedded service (map, video, booking, analytics) will be blocked until its
host is added there**, and then belongs in the privacy notice as well.
