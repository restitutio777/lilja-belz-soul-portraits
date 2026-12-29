Self-hosted web fonts
======================

These WOFF2 files are served locally (instead of via Google Fonts) so no
visitor data is sent to Google when the page loads.

fraunces-*.woff2, hanken-*.woff2 — serif text and body
------------------------------------------------------
Subsetted to the "latin" and "latin-ext" Unicode ranges, variable fonts
(weight axis; the Fraunces files also carry the optical-size and italic axes).
Both are licensed under the SIL Open Font License, Version 1.1 (full text in
OFL.txt):

- Fraunces — Copyright 2018 The Fraunces Project Authors
  https://github.com/undercasetype/Fraunces
- Hanken Grotesk — Copyright 2021 The Hanken Grotesk Project Authors
  https://github.com/marcologous/hanken-grotesk

To regenerate / change weights, request the variable CSS from Google Fonts with
a modern-browser User-Agent, keep the latin + latin-ext @font-face blocks, and
download the referenced WOFF2 files into this folder (see the @font-face block
at the top of ../marke.css).

Everything in this folder is OFL and may be shipped with commercial client
sites. Before adding a font, check that its licence covers webfont embedding
and templates: each client copy serves the file to its own visitors.

Until December 2026 the headings used Acheria (Muflieart). That file was the
free demo, "ONLY for PERSONAL USE. NO COMMERCIAL USE ALLOWED!", so it was taken
out before the site was advertised. To bring it back, buy the "Extended"
licence (web embedding + paid templates, 500 USD in July 2026) at
https://muflieart.com/product/acheria-modern-soft-serif/ and change
--font-display in ../marke.css.
