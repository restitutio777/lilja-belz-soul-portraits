// Pure helpers used by the Eleventy build. Kept apart from .eleventy.js so they
// can be tested without running a build (see tests/).

const PHASEN = ["vorstellung", "geplant", "offen"];

// Stock photos and drawn placeholders. As long as one of them is in the
// gallery, the site says so instead of passing it off as the photographer's work.
function istPlatzhalter(src) {
  return /unsplash|placeholder/i.test(String(src || ""));
}

// Split the gallery into rows of equal height without cropping a single
// picture: each item gets the share of the row its aspect ratio asks for.
// The order chosen in the admin is kept; only the line breaks are computed.
function galleryRows(items, uniform) {
  const TARGET = 2.2; // sum of aspect ratios that gives a calm row height
  const list = (items || [])
    .filter((it) => it && it.image)
    .map((it, index) => {
      const w = Number(it.width) || 4;
      const h = Number(it.height) || 5;
      return { ...it, index, ratio: Math.round((w / h) * 1000) / 1000 };
    });
  const n = list.length;
  if (!n) return [];
  // Same frame for everyone: one flat list, four across, two on phones.
  if (uniform) return [{ sum: n, items: list.map((it) => ({ ...it, wide: false, sizes: "(min-width: 700px) 23vw, 46vw" })) }];

  // best[i]: cheapest way to lay out the first i pictures
  const best = [{ cost: 0, from: 0 }];
  for (let i = 1; i <= n; i++) {
    best[i] = { cost: Infinity, from: i - 1 };
    let sum = 0;
    for (let j = i - 1; j >= 0 && i - j <= 6; j--) {
      sum += list[j].ratio;
      const cost = best[j].cost + (sum - TARGET) ** 2;
      if (cost < best[i].cost) best[i] = { cost, from: j };
    }
  }
  const rows = [];
  for (let i = n; i > 0; i = best[i].from) rows.unshift(list.slice(best[i].from, i));

  // On phones the rows dissolve into two columns: landscapes span both,
  // portraits pair up. A last unpaired portrait gets the full width.
  const upright = list.filter((it) => it.ratio < 1);
  const lonely = upright.length % 2 ? upright[upright.length - 1].index : -1;

  return rows.map((row) => {
    const sum = Math.round(row.reduce((s, it) => s + it.ratio, 0) * 1000) / 1000;
    return {
      sum,
      items: row.map((it) => {
        const wide = it.ratio >= 1 || it.index === lonely;
        const share = Math.round((it.ratio / sum) * 92);
        return { ...it, wide, sizes: `(min-width: 700px) ${share}vw, ${wide ? 92 : 46}vw` };
      }),
    };
  });
}

// The studio grows with the project: first an idea ("vorstellung"), then a
// place with an opening date ("geplant"), then an address ("offen").
// Everything on the site that depends on the phase is derived here.
function studioInfo(studio) {
  const s = studio || {};
  const phase = PHASEN.includes(s.phase) ? s.phase : "vorstellung";
  const city = (s.city || "").trim();
  const opening = (s.opening || "").trim();
  const street = (s.street || "").trim();
  const zip = (s.zip || "").trim();

  let status = s.status_vorstellung || "Termine nach Absprache";
  if (phase === "geplant") {
    status = `${city ? `Studio in ${city}` : "Eigenes Studio"}, ${opening ? `ab ${opening}` : "in Vorbereitung"}`;
  } else if (phase === "offen") {
    status = s.status_offen || (city ? `Studio in ${city}` : "Im eigenen Studio");
  }

  const hasAddress = phase === "offen" && Boolean(street && city);
  const place = [street, [zip, city].filter(Boolean).join(" ")].filter(Boolean).join(", ");
  return {
    phase,
    status,
    city,
    opening,
    street,
    zip,
    hasAddress,
    route: hasAddress ? s.map_url || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}` : "",
    waitlist: phase !== "offen" && s.interest_enabled !== false,
  };
}

// JSON for a <script type="application/ld+json">; "<" escaped so content can
// never close the script element.
function jsonScript(value) {
  return JSON.stringify(value, null, 2).replace(/</g, "\\u003c");
}

function escapeAttr(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

module.exports = { galleryRows, studioInfo, istPlatzhalter, jsonScript, escapeAttr, PHASEN };
