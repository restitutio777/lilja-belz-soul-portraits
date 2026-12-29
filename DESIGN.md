# DESIGN.md

Functional minimalism. The photographs carry the page, the interface is quiet and exact.
Every rule below serves one of three things: see the picture, understand the offer, ask
for a conversation.

## Principles

1. **The picture is never touched.** No filter, no grain, no overlay, no hover effect, no
   cropping in the gallery. A portrait keeps its own colours and its own edges.
2. **Order instead of ornament.** One grid, one hairline, one accent. If a section needs a
   decoration to work, its text or its picture is not right yet.
3. **Nothing moves by itself.** No scroll reveals, no parallax, no breathing images. Content
   is there when you get there.
4. **One action.** "Vorgespräch anfragen" (`hero.cta_label`), the same words everywhere.

## Color (OKLCH, tokens in `src/marke.css`)

| Role | Token | Value |
|---|---|---|
| Wall (background) | --paper | oklch(0.985 0.004 80) |
| Band (studio section) | --paper-2 | oklch(0.955 0.007 75) |
| Text, primary button | --ink | oklch(0.235 0.012 55) |
| Secondary text | --ink-soft | oklch(0.42 0.014 55) |
| Fine print | --ink-faint | oklch(0.5 0.014 55) |
| Hairline | --line | oklch(0.87 0.008 70) |
| Accent (clay) | --accent | oklch(0.5 0.092 42) |
| Footer | --night, --night-soft, --night-line | |

The wall is light and nearly neutral so that skin tones are judged against white, not
against cream. Clay is rare: status line, focus ring, button hover.

## Typography

- **Fraunces, fine cut** (`--font-display`, weight 330, optical size 100): h1, h2, step
  numerals and the wordmark. Nothing else.
- **Fraunces, text cut** (`--font-serif`): h3, statements, FAQ questions, quotes.
- **Hanken Grotesk** (`--font-body`): everything else, 400 to 600.
- Body 17 to 19px, line height 1.6, measure at most about 60ch.
- No uppercase labels, no letter-spaced eyebrows. A heading says what the section is.

## Layout

- Shell max 1360px, fluid side padding, `--gutter` between columns.
- Two recurring splits: text left with picture right (hero, studio), and heading left with
  content right (facts, questions, about, contact).
- The hero headline is sized by its container (`cqi`), so its two lines stay two lines.
- **Gallery rows** (`tools/site-helpers.js`, `galleryRows`): consecutive pictures form rows
  of equal height, each as wide as its format asks. The order is the owner's. On phones,
  landscape pictures take the full width and portraits sit in pairs.
- Formats and facts are rows with hairlines, not cards.
- Below 1020px the navigation folds into a full-screen `<dialog>`.
- Below 860px the header holds only the name and the menu, no inquiry button. People read
  first; the button waits under the lead, in the menu and at the end of the page.

- Options the owner can switch in the admin: all portraits in the same 4:5 frame
  (`portfolio.einheitlich`), all photographs in black and white
  (`portfolio.schwarzweiss`), no hero picture (the portraits then follow the headline).
  Off by default here, on in the sister demo "Korn & Licht".

## Forms

- Real labels above the fields, 16px text so phones do not zoom, 44px minimum height.
- Choices are large buttons with a filled selected state (native radios underneath).
- The inquiry shows one step at a time. The browser's back button goes one step back.
- Errors stand under the field, in words, and move the focus there.
- Without JavaScript the whole form is one page and still works.

## Motion

Only as feedback: colour changes on hover and focus (150 to 300ms), and the blurred preview
gives way to the loaded picture. `prefers-reduced-motion` turns off smooth scrolling and
all transitions.

## Picture viewer

A click on a gallery picture opens it full screen on the same light wall: native
`<dialog>`, arrow keys, swipe, Esc, counter. Without JavaScript the link opens the file.

## Admin

Same type and colours. One area at a time, a sidebar on desktop, a select on phones. Charts
use a single hue with every value written out. Status is always a word, never only a colour.

## Not here

Cards with shadows, gradients, icon grids, badges, carousels, counters, sticky banners,
custom cursors, em dashes in copy.
