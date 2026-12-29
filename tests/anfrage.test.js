const test = require("node:test");
const assert = require("node:assert/strict");
const { Readable } = require("node:stream");
const { parse } = require("../api/_anfragen");
const anfrage = require("../api/anfrage");
const postfach = require("../api/postfach");
const content = require("../api/content");
const { sign } = require("../api/_lib");

const good = { name: "Anna", email: "anna@example.org", ort: "Aachen", anlass: "Einfach für mich" };

function call(handler, { method = "POST", body, type = "application/json", headers = {} } = {}) {
  const raw = body == null ? "" : typeof body === "string" ? body : JSON.stringify(body);
  const req = Object.assign(Readable.from(raw ? [Buffer.from(raw)] : []), {
    method, headers: { "content-type": type, ...headers }, socket: { remoteAddress: "127.0.0.1" },
  });
  return new Promise((resolve) => {
    const res = { headers: {}, setHeader(k, v) { this.headers[k] = v; }, end(b) { resolve({ status: this.statusCode, headers: this.headers, body: b ? JSON.parse(b) : null }); } };
    handler(req, res);
  });
}

const realFetch = globalThis.fetch;
const KEYS = ["KV_REST_API_URL", "KV_REST_API_TOKEN", "RESEND_API_KEY", "ADMIN_EMAIL", "AUTH_SECRET", "CONTENT_GITHUB_TOKEN"];
test.beforeEach(() => { KEYS.forEach((k) => delete process.env[k]); globalThis.fetch = () => { throw new Error("unexpected request"); }; });
test.after(() => { globalThis.fetch = realFetch; });
const reply = (body, status = 200) => new Response(JSON.stringify(body), { status });

test("parse cleans, limits and validates", () => {
  const { entry } = parse({ ...good, name: "  An\r\nna  ", nachricht: "a\r\nb\u0000", fremd: "x", ort: "x".repeat(500) });
  assert.equal(entry.name, "An na");
  assert.equal(entry.nachricht, "a\nb");
  assert.equal(entry.ort.length, 120);
  assert.equal(entry.fremd, undefined);
  assert.equal(parse({ ...good, email: "falsch" }).field, "email");
  assert.equal(parse({ ...good, name: "" }).field, "name");
  assert.equal(parse({ art: "interesse", email: good.email }).field, "ort");
  assert.equal(parse({ ...good, email: ["a@b.de"] }).field, "email");
  assert.ok(parse(null).error);
});

test("honeypot and too-fast submissions count as spam", () => {
  assert.ok(parse({ ...good, website: "http://x" }).spam);
  assert.ok(parse({ ...good, dauer: 300 }).spam);
  assert.ok(parse({ ...good, dauer: 9000 }).entry);
});

test("without storage and mail the endpoint says so, so the page can fall back", async () => {
  const r = await call(anfrage, { body: good });
  assert.equal(r.status, 503);
  assert.equal(r.body.code, "nicht_eingerichtet");
});

test("a stored inquiry carries an expiry and goes nowhere near GitHub", async () => {
  process.env.KV_REST_API_URL = "http://kv.test"; process.env.KV_REST_API_TOKEN = "t";
  const commands = [];
  globalThis.fetch = async (url, o) => {
    assert.match(String(url), /^http:\/\/kv\.test/);
    const cmds = JSON.parse(o.body); commands.push(...cmds);
    return reply(cmds.map(() => ({ result: 1 })));
  };
  assert.equal((await call(anfrage, { body: good })).status, 200);
  const set = commands.find((c) => c[0] === "SET");
  assert.deepEqual(set.slice(3), ["EX", String(365 * 86400)]);
  assert.equal(JSON.parse(set[2]).name, "Anna");
  assert.ok(!JSON.stringify(commands).includes("127.0.0.1"), "no raw IP address is stored");
});

test("one working channel is enough; two broken ones are an error", async () => {
  Object.assign(process.env, { KV_REST_API_URL: "http://kv.test", KV_REST_API_TOKEN: "t", RESEND_API_KEY: "k", ADMIN_EMAIL: "a@example.org" });
  let mailOk = true;
  globalThis.fetch = async (url) => (String(url).includes("resend") ? reply({}, mailOk ? 200 : 500) : reply([{ error: "down" }]));
  assert.equal((await call(anfrage, { body: good, headers: { "x-forwarded-for": "10.0.0.1" } })).status, 200);
  mailOk = false;
  assert.equal((await call(anfrage, { body: good, headers: { "x-forwarded-for": "10.0.0.2" } })).status, 502);
});

test("plain HTML form posts are answered with a redirect", async () => {
  Object.assign(process.env, { RESEND_API_KEY: "k", ADMIN_EMAIL: "a@example.org" });
  let mail;
  globalThis.fetch = async (_url, o) => { mail = JSON.parse(o.body); return reply({}); };
  const r = await call(anfrage, { body: new URLSearchParams(good).toString(), type: "application/x-www-form-urlencoded", headers: { "x-forwarded-for": "10.0.0.3" } });
  assert.equal(r.status, 303);
  assert.equal(r.headers.Location, "/danke");
  assert.equal(mail.reply_to, good.email);
  assert.deepEqual(mail.to, ["a@example.org"]);
});

test("too many submissions from one address are slowed down", async () => {
  Object.assign(process.env, { RESEND_API_KEY: "k", ADMIN_EMAIL: "a@example.org" });
  globalThis.fetch = async () => reply({});
  const codes = [];
  for (let i = 0; i < 7; i++) codes.push((await call(anfrage, { body: good, headers: { "x-forwarded-for": "10.0.0.9" } })).status);
  assert.deepEqual(codes, [200, 200, 200, 200, 200, 200, 429]);
});

test("the inbox is closed without a session", async () => {
  for (const method of ["GET", "PATCH", "DELETE"]) assert.equal((await call(postfach, { method, body: {} })).status, 401);
});

test("saving refuses to overwrite newer content unless forced", async () => {
  Object.assign(process.env, { AUTH_SECRET: "s", CONTENT_GITHUB_TOKEN: "t" });
  const cookie = `sp_session=${sign({ email: "a@example.org", exp: Date.now() / 1000 + 60 })}`;
  let puts = 0;
  globalThis.fetch = async (_url, o) => {
    if ((o.method || "GET") === "GET") return reply({ content: Buffer.from("{}").toString("base64"), sha: "neu" });
    puts++; return reply({ content: { sha: "neuer" }, commit: { sha: "c" } });
  };
  const save = (extra) => call(content, { method: "PUT", body: { content: { a: 1 }, ...extra }, headers: { cookie } });
  assert.equal((await save({ sha: "alt" })).status, 409);
  assert.equal(puts, 0);
  assert.equal((await save({ sha: "neu" })).body.sha, "neuer");
  assert.equal((await save({ sha: "alt", force: true })).status, 200);
  assert.equal((await save({ content: null })).status, 400);
});
