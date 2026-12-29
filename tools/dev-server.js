// Local stand-in for Vercel: serves _site/ with clean URLs, runs the functions
// in api/ and keeps everything else on this machine. Inquiries live in memory,
// "saving" in the admin writes src/_data/site.json, uploads go to src/images/.
// Nothing here is deployed. Usage: npm run build && npm run dev:full
//   PORT=8080  OHNE_SPEICHER=1 (simulate a deployment without KV)
const http = require("http");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const SITE = path.join(ROOT, "_site");
const PORT = Number(process.env.PORT || 8080);
const env = process.env;

env.ADMIN_EMAIL = env.ADMIN_EMAIL || "test@example.com";
env.ADMIN_PASSWORD = env.ADMIN_PASSWORD || "test";
env.AUTH_SECRET = env.AUTH_SECRET || "nur-lokal";
env.CONTENT_GITHUB_TOKEN = "lokal";
delete env.RESEND_API_KEY;
delete env.KV_REST_API_URL;
if (!env.OHNE_SPEICHER) { env.KV_REST_API_URL = "http://kv.lokal"; env.KV_REST_API_TOKEN = "lokal"; }

// --- in-memory Redis, just the commands the functions use ---
const kv = new Map();
const expiry = new Map();
const alive = (k) => { if (expiry.has(k) && expiry.get(k) <= Date.now()) { kv.delete(k); expiry.delete(k); } return kv.get(k); };
function redis([cmd, key, ...a]) {
  switch (cmd) {
    case "SET": {
      kv.set(key, a[0]);
      const ex = a.indexOf("EX"), px = a.indexOf("PX");
      if (ex > 0) expiry.set(key, Date.now() + a[ex + 1] * 1000);
      else if (px > 0) expiry.set(key, Date.now() + Number(a[px + 1]));
      else if (!a.includes("KEEPTTL")) expiry.delete(key);
      return "OK";
    }
    case "GET": return alive(key) ?? null;
    case "MGET": return [key, ...a].map((k) => alive(k) ?? null);
    case "DEL": return [key, ...a].filter((k) => kv.delete(k)).length;
    case "INCR": { const n = Number(alive(key) || 0) + 1; kv.set(key, String(n)); return n; }
    case "EXPIRE": case "PEXPIRE": {
      if (a.includes("NX") && expiry.has(key)) return 0;
      expiry.set(key, Date.now() + a[0] * (cmd === "EXPIRE" ? 1000 : 1));
      return 1;
    }
    case "PTTL": return alive(key) === undefined ? -2 : expiry.has(key) ? expiry.get(key) - Date.now() : -1;
    case "ZADD": { const z = kv.get(key) || new Map(); z.set(a[1], Number(a[0])); kv.set(key, z); return 1; }
    case "ZREM": { const z = kv.get(key) || new Map(); return a.filter((m) => z.delete(m)).length; }
    case "ZREVRANGE": return [...(kv.get(key) || new Map())].sort((x, y) => y[1] - x[1]).map((e) => e[0]).slice(Number(a[0]), Number(a[1]) + 1);
    default: throw new Error(`unknown command ${cmd}`);
  }
}

// --- GitHub contents API, answered from the working copy ---
const sha = (buf) => require("crypto").createHash("sha1").update(buf).digest("hex");
function github(url, options) {
  const rel = decodeURI(url.pathname.split("/contents/")[1] || "");
  const file = path.join(ROOT, rel);
  if (!file.startsWith(path.join(ROOT, "src") + path.sep)) return [403, { message: "outside src/" }];
  if ((options.method || "GET") === "GET") {
    const buf = fs.readFileSync(file);
    return [200, { content: buf.toString("base64"), sha: sha(buf) }];
  }
  const buf = Buffer.from(JSON.parse(options.body).content, "base64");
  fs.writeFileSync(file, buf);
  return [200, { content: { sha: sha(buf) }, commit: { sha: "lokal" } }];
}

const realFetch = globalThis.fetch;
globalThis.fetch = async (input, options = {}) => {
  const url = new URL(String(input));
  const reply = (status, body) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
  if (url.host === "kv.lokal") {
    return reply(200, JSON.parse(options.body).map((c) => { try { return { result: redis(c) }; } catch (e) { return { error: e.message }; } }));
  }
  if (url.host === "api.github.com") return reply(...github(url, options));
  return realFetch(input, options);
};

const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".woff2": "font/woff2", ".xml": "application/xml", ".txt": "text/plain; charset=utf-8" };
const headers = JSON.parse(fs.readFileSync(path.join(ROOT, "vercel.json"), "utf8")).headers;

const server = http.createServer(async (req, res) => {
  const { pathname } = new URL(req.url, "http://localhost");
  for (const rule of headers) {
    if (new RegExp(`^${rule.source}$`).test(pathname)) rule.headers.forEach((h) => h.key !== "Strict-Transport-Security" && res.setHeader(h.key, h.value));
  }
  const api = pathname.match(/^\/api\/([a-z]+)$/);
  if (api && fs.existsSync(path.join(ROOT, "api", `${api[1]}.js`))) return require(path.join(ROOT, "api", api[1]))(req, res);

  const base = path.join(SITE, decodeURIComponent(pathname));
  const file = [base, `${base}.html`, path.join(base, "index.html")]
    .find((f) => f.startsWith(SITE) && fs.existsSync(f) && fs.statSync(f).isFile());
  res.statusCode = file ? 200 : 404;
  const target = file || path.join(SITE, "404.html");
  res.setHeader("Content-Type", TYPES[path.extname(target)] || "application/octet-stream");
  fs.createReadStream(target).pipe(res);
});
server.listen(PORT, () => console.log(`http://localhost:${PORT}  (Admin: ${env.ADMIN_EMAIL})`));
