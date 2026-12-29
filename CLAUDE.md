# CLAUDE.md

Orientation for an AI session working in this repo. Read this first, then the
doc it points you to for the task at hand.

## What this repo is (read this carefully)

It plays **two roles at once**:

1. **A live demo site** — "Soul Portraits One", an invented portrait photographer,
   at https://soulportraits-six.vercel.app. It shows photographers what their own
   website could look like and is advertised on `site-web-intuitif.fr/photographes`.
   Never put a real person's name, face or data into it.
2. **A reseller template** — the same code is marked as a GitHub *template*, so
   each new client photographer gets an isolated copy (own repo, Vercel project,
   domain, login). See `RESELLER.md`.

**This is the right repo.** `restitutio777/lilja-belz-soul-portraits` is the source of
Soul Portraits One and of the template, deployed by the Vercel project `soulportraits`.
The repo name is a leftover from an earlier draft and stays as it is (operator's decision,
29 December 2026): it is internal, nobody visits it. Don't rename it and don't raise it
again. What counts is the website: no name, e-mail address or portrait of the earlier
photographer may appear in the pages, the admin, the meta texts or the preview card.

Because of role 2, keep the **engine** (Eleventy build, `api/` backend, admin
UI) generic and configurable; only `src/_data/site.json`, `src/marke.css`,
`src/_data/marke.json` and a few assets are client-specific. Don't hardcode the brand name into the engine.

### Template vs. clients — how changes propagate

- Improvements committed here flow to **new** clients the moment they click
  "Use this template" (they get a snapshot of `main` at that time).
- **Existing** client copies are independent repos. They do **not** auto-update.
  An engine fix is carried over with `node tools/motor.js ../kunde --kopieren`
  (`RESELLER.md`), never by itself. So engine changes are most valuable *before* clients are
  created; afterwards, treat propagation as a deliberate step.

## Architecture

- **Static site**, built by **Eleventy** from a single content file
  `src/_data/site.json` into `_site/`. Layout: `src/_includes/base.njk`; pages:
  `src/index.njk` (home), `src/anfragen.njk` (inquiry in three steps), `danke`,
  `impressum`, `datenschutz`, `404`, `llms.txt`. Pure helpers (gallery rows,
  studio phase): `tools/site-helpers.js`. Fixed words of the layout, once for du
  and once for Sie (`brand.ansprache`): `tools/texte.js`. Brand (fonts, colours,
  measures): `src/marke.css` + `src/_data/marke.json`; layout: `src/styles.css`. Progressive-enhancement JS: `src/script.js`; everything, including
  the inquiry, must keep working without it.
- **Studio phases**: `studio.phase` (`vorstellung` | `geplant` | `offen`) decides
  what hero, studio section, footer and JSON-LD show. See `STUDIO.md`.
- **Demo mode**: while `meta.demo_note` is filled, the site shows it as a line on
  top, claims no business in its JSON-LD, keeps test inquiries in the visitor's
  browser and offers a trial admin at `/admin/?demo` (no login, never calls the
  API). Sample inquiries: `src/_data/beispielanfragen.json` (optional). On here and in the
  sister repo `studio-demo` ("Korn & Licht"), which runs the same engine. **A real client
  copy must empty `meta.demo_note`**, otherwise inquiries never arrive (`RESELLER.md`).
- **Inquiries**: `/api/anfrage` (public) writes to Upstash/KV, `/api/postfach`
  (session) reads them for the admin inbox. **Never write inquiry data into the
  repository, it is public.** Without a store the form falls back to a
  ready-made mail.
- **Editing backend** (no DB, no third-party CMS): Vercel serverless functions
  in `api/` + a branded admin at `/admin` (`src/admin/`). Saving commits
  `site.json` back to the repo via the GitHub API → Vercel rebuilds. GitHub *is*
  the datastore for content. Details in `BACKEND.md`.
- **Hosting**: Vercel. Push to `main` → production deploy. `vercel.json` sets the
  build command, caching, and security headers.

## Commands

```bash
npm install
npm run dev      # Eleventy dev server on http://localhost:8080 (site only)
npm run build    # build to _site/
npm run dev:full # after a build: site + admin + api/ locally, store simulated
npm test         # unit tests (helpers, inquiries, inbox, save conflicts)
node --check <file.js>   # syntax-check a function/admin script

# Link-Preview-Bild neu bauen (nach Font- oder Textwechsel), braucht fonttools:
python3 tools/build-og-image.py
```

> `npm run dev` serves the static site only. `npm run dev:full` runs the `api/`
> functions locally (login test@example.com / test). **Saving in the local admin
> changes `src/_data/site.json`**, so check `git diff` afterwards. Every PR also
> gets a Vercel **preview**.

## Documentation map

| File | What it covers |
| --- | --- |
| `CLAUDE.md` | this orientation |
| `README.md` | site overview, stack, local preview, launch checklist |
| `PRODUCT.md` | brand purpose, audience, tone, anti-references |
| `DESIGN.md` | design system / visual language |
| `BACKEND.md` | editing backend, env vars, security, image upload |
| `STUDIO.md` | from presenting the idea to an open studio: phases, what to measure |
| `RESELLER.md` | per-client onboarding checklist (the product) |
| `NEXT_SESSION.md` | rolling handover: current state + open points |

When you finish a chunk of work, update `NEXT_SESSION.md` so the next session
starts cleanly.

## Security model (summary; full detail in BACKEND.md)

- Single admin from env vars (`ADMIN_EMAIL`, `ADMIN_PASSWORD`); session is an
  HMAC-signed, HttpOnly/Secure/SameSite=Lax cookie (`AUTH_SECRET`, 8 h).
- **Fails closed**: missing env vars → login refused (503), no defaults, no
  backdoor. Never reintroduce default credentials or a fallback secret.
- `/api/login` is **rate-limited** per IP (`api/_lib.js`). Global when a shared
  store is configured (Vercel KV / Upstash via `KV_REST_API_URL` +
  `KV_REST_API_TOKEN`), otherwise an in-memory per-instance fallback; either way
  it degrades to in-memory rather than blocking a legit login if the store fails.
- `CONTENT_GITHUB_TOKEN` is **server-side only**; never expose it to the browser.
  Use a fine-grained token scoped to the single repo (Contents: read & write).
- Every `api/` route that reads/writes content or reads inquiries checks
  `getSession(req)` first. The only public write is `/api/anfrage`: validated,
  length-limited, rate-limited, with expiry.
- `vercel.json` sets a strict **CSP**. A new external service is blocked until its
  host is added there (and named in the privacy notice).

## Conventions & gotchas

- **Branches/PRs**: never commit straight to `main`; branch, push, open a PR.
  Match the squash-merge `(#N)` history. Commits are co-authored by Claude with
  committer email `noreply@anthropic.com` (run `git config user.email
  noreply@anthropic.com && git config user.name Claude` if a commit shows as
  unverified).
- **UI strings are German.** Keep new admin/UI copy in German.
- **New content field**: add it to `site.json`, to `SCHEMA` in
  `src/admin/admin.js` and to the template. Optional sections stay invisible
  while empty (`formate`, `stimmen`).
- **Nothing invented** in the content: no made-up testimonials, prices, numbers.
  Files with `unsplash` or `placeholder` in their name count as stock pictures;
  the site labels them as examples and the admin asks to replace them.
- **Images**: the admin optimises on upload (downscale to 2400 px long edge,
  re-encode to WebP) and stores the resulting width/height in `site.json`. If
  you touch image handling, keep stored dimensions matching the actual file or
  the layout's aspect-ratio boxes break.
- **Env auto-detection**: `repo()`/`branch()` in `api/_lib.js` default to
  Vercel's Git system vars so forked client copies need no `CONTENT_REPO`/
  `CONTENT_BRANCH`. Preserve this zero-config behaviour.

## Fonts

Zwei Familien, lokal als WOFF2 in `src/fonts/`, per `@font-face` in
`src/marke.css` eingebunden. Im übrigen CSS wird nie der Fontname benutzt,
sondern die Tokens aus `marke.css`:

| Token | Font | Einsatz |
|---|---|---|
| `--font-display` | Fraunces (330, `opsz` 100) | nur h1/h2, die Ablauf-Ziffern und die Wortmarke |
| `--font-serif` | Fraunces (variabel, 300–400) | h3, große Aussagen, Zitate, FAQ-Fragen, Mobile-Nav, Admin-Überschriften |
| `--font-body` | Hanken Grotesk (300–600) | Leads, Fließtext, Fakten, Labels, Buttons |

Beide haben einen `unicode-range`-Split (latin / latin-ext). Die Trennung
display/serif bleibt Absicht, auch wenn beide gerade auf Fraunces zeigen: eine
Kundin kann so eine Schmuckschrift nur für die großen Zeilen bekommen. Alles, was
ein ganzer Satz ist, bleibt auf `--font-serif`.

**Marke tauschen heißt:** `src/marke.css` (Schriften, Farben, Maße),
`src/_data/marke.json` (Preload, Farben und Schriften der Link-Vorschau) und
`src/favicon.svg`. `styles.css` und der Admin lesen nur die Tokens und bleiben in
allen Kopien gleich. Danach `python3 tools/build-og-image.py`, sonst bleibt die
Vorschaukarte auf der alten Schrift stehen.

**Lizenz ist hier kritischer als in anderen Projekten.** Dieses Repo ist ein
GitHub-Template: jede Client-Kopie liefert die Font-Datei an ihre eigenen
Besucher aus, also auf kommerziellen Kundenseiten. Fraunces und Hanken sind
OFL (`src/fonts/OFL.txt`) und deshalb unproblematisch.

Bis Dezember 2026 standen die Überschriften in **Acheria**. Die Datei war die
Gratis-Demo („NO COMMERCIAL USE ALLOWED!"), deshalb ist sie vor der Bewerbung der
Seite entfernt worden. Wer sie zurück will, braucht den Extended-Tier (500 $,
Stand Juli 2026) und findet die Einzelheiten in `src/fonts/README.txt`.

Weitere Schriften liegen zentral in `~/Desktop/Sanity-Websites/Organic-fonts/`
(`webfonts/*.woff2`, `webfonts/fonts.css` als `@font-face`-Vorlage,
`README-Webfonts.md` mit Zeichensatz- und Lizenzstatus, `convert-fonts.py` für
neue OTF/TTF). Nur WOFF2, kein WOFF/TTF-Fallback.

**Lizenz ist hier kritischer als in anderen Projekten.** Dieses Repo ist ein
GitHub-Template: jede Client-Kopie liefert die Font-Datei an ihre eigenen
Besucher aus, also auf kommerziellen Kundenseiten. Fraunces und Hanken sind
OFL (`src/fonts/OFL.txt`) und deshalb unproblematisch.

⚠️ **Acheria ist die kostenlose Demo — „ONLY for PERSONAL USE. NO COMMERCIAL
USE ALLOWED!"** (Muflieart / Nur Habib Muflihin; Stand der Recherche
2026-07-27, Quelle: fontspace.com/acheria-font-f152843 und muflieart.com).
Die Datei in `src/fonts/` stammt aus diesem Gratis-Download, deshalb liegt
auch keine Lizenzdatei dabei.

Für den aktuellen Vorschau-Deploy (nicht beworben, kein Kundenbetrieb) läuft
das mit. **Vor jedem kommerziellen Live-Gang muss eine Lizenz gekauft werden.**
Preise bei muflieart.com/product/acheria-modern-soft-serif/:

| Tier | Preis | Deckt |
|---|---|---|
| Standard | 19 $ | 1 Brand, Websites — Webfont-Einbettung *nicht* ausdrücklich genannt, vorher beim Foundry nachfragen |
| Logo | 250 $ | nur Logo / Brand Identity |
| Extended | 500 $ | „Web & app embedding" + „paid digital templates", multi-project — **das ist der Tier, den das Reseller-Template braucht** |
| Corporate | 2.500 $ | unbegrenzte Brands |

Enthalten sind OTF/TTF/WOFF; WOFF2 selbst konvertieren mit `convert-fonts.py`.

Solange nicht gekauft ist, gibt es zwei Rückwege:

1. **Fallback auf Fraunces** (Ein-Zeilen-Rückbau, keine weiteren Änderungen —
   Fraunces steht schon im Fallback-Stack). In `src/styles.css`:
   `--font-display: "Fraunces", Georgia, "Times New Roman", serif;`
   Danach den Acheria-`@font-face`-Block, `src/fonts/acheria-regular.woff2`
   und den Preload in `src/_includes/base.njk` entfernen.
2. Headlines in Pfade umwandeln und als SVG ausliefern — dann wird keine
   Font-Datei ausgeliefert. Die Demo-EULA deckt aber auch das nicht
   ausdrücklich ab.

Aus der Organic-fonts-Sammlung sind **Ambar Pearl** (non-commercial) und
**Aylia** (Demo) hier ausgeschlossen; bei Natacha, Rollandio und Antesa lag
ebenfalls keine Lizenzdatei bei. Im Zweifel Google Fonts, Fontshare oder
Velvetyne.

Zeichensatz prüfen: Natacha und Rollandio haben kein ß, Antesa und Aylia keine
Umlaute. Fehlt ein Zeichen, mischt der Browser wortlos eine Ersatzschrift dazu.
Da die UI-Texte deutsch sind, betrifft das hier fast jede Headline.

Wird eine Schrift getauscht, diesen Abschnitt mitpflegen.

<!-- cloud-local-sync -->
## Cloud ↔ Local: immer überall up to date

Der Betreiber arbeitet in diesem und anderen Projekten mal lokal, mal als Cloud-Session (Claude Code on the web). Beide Seiten sollen immer denselben Stand haben:

- Am Session-Start `git pull` — auf dem neuesten Stand beginnen.
- Am Ende jeder Arbeitsphase / vor Sessionende alles committen und pushen. Nichts Wichtiges nur uncommitted lokal liegen lassen.
- Cloud-Sessions sehen NUR den Git-Stand: keine uncommitteten Änderungen, NICHT das lokale Auto-Memory unter `~/.claude/`. Was die andere Seite wissen muss, gehört committet in versionierte Dateien (CLAUDE.md, ggf. `memory/`, Docs, Code).

## Websites: Story first

Für jede Arbeit an Texten, Aufbau oder Gestaltung dieser Website gilt der Rahmen in
`.claude/skills/story-first-web/SKILL.md` (Skill `story-first-web`). Vor einem Entwurf
lesen. Kern: erst die Geschichte klären (Kunde ist der Held, wir sind der Wegbegleiter),
dann den Text aus den Wörtern der Kunden schreiben, erst danach gestalten. Ein Rahmen,
kein Zwang: die Regeln dieses Projekts gehen vor.
