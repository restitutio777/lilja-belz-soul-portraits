// Inquiries: validation, storage and notification. Not a route (leading "_").
//
// Personal data never goes into the Git repository (it may be public). It lives
// in the optional KV store (Vercel KV / Upstash) and/or is mailed to the
// photographer via Resend. With neither configured the site falls back to a
// prefilled e-mail in the visitor's own mail program.
const crypto = require("crypto");
const { kvCreds, kvPipe } = require("./_lib");

const DAY = 60 * 60 * 24;
const TTL = { anfrage: 365 * DAY, interesse: 730 * DAY }; // automatic deletion
const STATUS = ["neu", "in_kontakt", "erledigt"];
const INDEX = "anfragen";
const RATE_MAX = 6; // submissions per IP and hour
const RATE_WINDOW = 60 * 60;

const FIELDS = {
  anlass: 120, format: 120, raum: 120, zeitraum: 120, ort: 120,
  name: 120, email: 200, telefon: 60, nachricht: 4000,
};
const LABELS = {
  name: "Name", email: "E-Mail", telefon: "Telefon", anlass: "Anlass", format: "Format",
  raum: "Raum", zeitraum: "Zeitraum", ort: "Ort", nachricht: "Nachricht",
};

function text(value, max, multiline) {
  const s = typeof value === "string" ? value : "";
  const cleaned = multiline
    ? s.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, " ")
    : s.replace(/[\u0000-\u001f\u007f]+/g, " ");
  return cleaned.trim().slice(0, max);
}

// -> { entry } | { spam: true } | { error, field }
function parse(body) {
  const b = body && typeof body === "object" ? body : {};
  // Honeypot plus a minimum fill time (only sent when scripts run).
  if (text(b.website, 200)) return { spam: true };
  if (b.dauer != null && Number(b.dauer) < 1500) return { spam: true };

  const entry = { art: b.art === "interesse" ? "interesse" : "anfrage" };
  for (const [key, max] of Object.entries(FIELDS)) {
    const v = text(b[key], max, key === "nachricht");
    if (v) entry[key] = v;
  }
  if (!entry.email || !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>".]{2,}$/.test(entry.email)) {
    return { error: "Bitte gib eine gültige E-Mail-Adresse an.", field: "email" };
  }
  if (entry.art === "anfrage" && !entry.name) return { error: "Bitte gib deinen Namen an.", field: "name" };
  if (entry.art === "interesse" && !entry.ort) return { error: "Bitte nenne deinen Ort.", field: "ort" };
  return { entry };
}

// kvPipe reports per-command errors inside a 200 response; surface them.
async function kv(commands) {
  const out = await kvPipe(kvCreds(), commands);
  const failed = Array.isArray(out) ? out.find((r) => r && r.error) : { error: "unexpected response" };
  if (failed) throw new Error(`KV: ${failed.error}`);
  return out.map((r) => r.result);
}

const memRate = new Map();
async function rateLimited(ip) {
  const key = crypto.createHash("sha256").update(`${process.env.AUTH_SECRET || ""}:${ip}`).digest("hex").slice(0, 24);
  if (kvCreds()) {
    try {
      const [count] = await kv([
        ["INCR", `anfrage:rate:${key}`],
        ["EXPIRE", `anfrage:rate:${key}`, RATE_WINDOW, "NX"],
      ]);
      return Number(count) > RATE_MAX;
    } catch { /* fall through to memory */ }
  }
  const now = Date.now();
  if (memRate.size > 5000) memRate.clear();
  const rec = memRate.get(key);
  if (!rec || now - rec.first > RATE_WINDOW * 1000) { memRate.set(key, { first: now, count: 1 }); return false; }
  rec.count += 1;
  return rec.count > RATE_MAX;
}

async function store(entry) {
  const ts = Date.now();
  const id = ts.toString(36) + crypto.randomBytes(5).toString("hex");
  const record = { id, ts, status: "neu", ...entry };
  await kv([
    ["SET", `anfrage:${id}`, JSON.stringify(record), "EX", TTL[entry.art]],
    ["ZADD", INDEX, ts, id],
  ]);
  return record;
}

async function list(limit = 500) {
  const [ids] = await kv([["ZREVRANGE", INDEX, 0, limit - 1]]);
  if (!ids || !ids.length) return [];
  const [rows] = await kv([["MGET", ...ids.map((id) => `anfrage:${id}`)]]);
  const gone = ids.filter((_, i) => !rows[i]); // expired records
  if (gone.length) await kv([["ZREM", INDEX, ...gone]]);
  return rows.filter(Boolean).map((r) => (typeof r === "string" ? JSON.parse(r) : r));
}

const validId = (id) => typeof id === "string" && /^[a-z0-9]{10,40}$/.test(id);

async function setStatus(id, status) {
  if (!validId(id) || !STATUS.includes(status)) return false;
  const [raw] = await kv([["GET", `anfrage:${id}`]]);
  if (!raw) return false;
  const record = typeof raw === "string" ? JSON.parse(raw) : raw;
  record.status = status;
  await kv([["SET", `anfrage:${id}`, JSON.stringify(record), "KEEPTTL"]]);
  return true;
}

async function remove(id) {
  if (!validId(id)) return false;
  await kv([["DEL", `anfrage:${id}`], ["ZREM", INDEX, id]]);
  return true;
}

function mailConfig() {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.ANFRAGE_TO || process.env.ADMIN_EMAIL;
  return key && to ? { key, to, from: process.env.MAIL_FROM || "onboarding@resend.dev" } : null;
}

async function notify(entry) {
  const cfg = mailConfig();
  const subject = entry.art === "interesse"
    ? `Studio-Interesse aus ${entry.ort}`
    : `Neue Anfrage von ${entry.name}`;
  const lines = Object.keys(LABELS).filter((k) => entry[k]).map((k) => `${LABELS[k]}: ${entry[k]}`);
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${cfg.key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: cfg.from, to: [cfg.to], reply_to: entry.email, subject, text: lines.join("\n") }),
  });
  if (!res.ok) throw new Error(`Mail failed: ${res.status}`);
}

module.exports = { parse, rateLimited, store, list, setStatus, remove, notify, mailConfig, STATUS };
