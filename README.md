# Soul Portraits One

Demo website of an invented portrait photographer, and the template for real ones
(`RESELLER.md`). Live: https://soulportraits-six.vercel.app, trial admin without
login: https://soulportraits-six.vercel.app/admin?demo

It presents the offer, takes inquiries in three short steps, and shows in the
admin where the demand comes from. The studio grows with it: from presenting the
idea, to a planned room, to an open one (`STUDIO.md`).

## Run it

```bash
npm install
npm run dev                          # site only, http://localhost:8080
npm run build && npm run dev:full    # site, admin and inquiries, simulated locally
npm test                             # unit tests, under a second
```

`dev:full` signs in with test@example.com / test. Saving there changes
`src/_data/site.json` in the working copy.

## Structure

```
src/
  _data/site.json     all content (German)
  _includes/base.njk  layout: head, header, menu, footer
  index.njk           home page
  anfragen.njk        inquiry in three steps, danke.njk thanks page
  impressum.njk, datenschutz.njk, 404.njk
  styles.css          design system (DESIGN.md)
  script.js           menu, picture viewer, forms; the site works without it
  admin/              editor, inbox and overview at /admin
  images/, fonts/
api/                  Vercel functions (BACKEND.md)
tools/                site helpers, local server, link preview card
tests/                node --test
.eleventy.js          build config (src to _site)
vercel.json           build command, caching, security headers
```

Stack: [Eleventy](https://www.11ty.dev/), plain CSS and JavaScript, Vercel
functions, Upstash Redis for inquiries. No front-end framework, no tracking, no
request to third parties.

## Before a client copy goes public

The admin lists it live under *Übersicht*, *Vor dem Start*:

0. Demo mode off: empty the *Demo-Hinweis* (`meta.demo_note`), otherwise inquiries are
   not sent.
1. Own pictures instead of the stock photos.
2. A portrait of the photographer with at least 800 px width.
3. Impressum and Datenschutz: replace every `[placeholder]`, have it checked.
4. An own domain, then `meta.site_url` in the admin.
5. The store for inquiries (`BACKEND.md`, *Anfragen*).

## Deploy

Pushing to `main` deploys to production. Every pull request gets a preview.
