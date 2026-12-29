// Compares the engine of this repo with a copy, or carries it over.
//   node tools/motor.js ../kunde            what differs
//   node tools/motor.js ../kunde --kopieren take over the engine files
// Content, brand, pictures and docs of the copy are never touched. Run it on a
// branch of the copy and look at the diff before you push.
const fs = require("fs");
const path = require("path");

const MOTOR = [
  ".eleventy.js", ".gitignore", "package.json", "package-lock.json", "vercel.json",
  "api", "tools", "tests",
  "src/_includes", "src/admin", "src/styles.css", "src/script.js",
  "src/index.njk", "src/anfragen.njk", "src/danke.njk", "src/impressum.njk", "src/datenschutz.njk",
  "src/404.njk", "src/robots.njk", "src/sitemap.njk", "src/llms.11ty.js", "src/demo.11ty.js",
];
const HIER = path.join(__dirname, "..");
const files = (root, rel) => {
  const full = path.join(root, rel);
  if (!fs.existsSync(full)) return [];
  if (fs.statSync(full).isFile()) return rel.endsWith("og.svg") ? [] : [rel];
  return fs.readdirSync(full).flatMap((name) => files(root, path.join(rel, name)));
};

function vergleich(ziel) {
  const alle = new Set(MOTOR.flatMap((rel) => [...files(HIER, rel), ...files(ziel, rel)]));
  return [...alle].sort().flatMap((rel) => {
    const [a, b] = [HIER, ziel].map((r) => { try { return fs.readFileSync(path.join(r, rel)); } catch { return null; } });
    if (a && b && a.equals(b)) return [];
    return [{ rel, art: !b ? "fehlt dort" : !a ? "nur dort" : "anders" }];
  });
}

if (require.main === module) {
  const [ziel, wahl] = process.argv.slice(2);
  if (!ziel || !fs.existsSync(path.join(ziel, "src/_data/site.json"))) {
    console.error("Aufruf: node tools/motor.js <Ordner der Kopie> [--kopieren]");
    process.exit(2);
  }
  const liste = vergleich(ziel);
  for (const { rel, art } of liste) {
    console.log(`${art.padEnd(11)} ${rel}`);
    if (wahl !== "--kopieren" || art === "nur dort") continue;
    fs.mkdirSync(path.dirname(path.join(ziel, rel)), { recursive: true });
    fs.copyFileSync(path.join(HIER, rel), path.join(ziel, rel));
  }
  console.log(liste.length ? `${liste.length} Dateien${wahl === "--kopieren" ? " bearbeitet, Einträge mit „nur dort“ bitte selbst prüfen" : ""}` : "Motor ist gleich.");
}

module.exports = { MOTOR, vergleich };
