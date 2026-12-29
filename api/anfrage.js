// POST /api/anfrage  -> public endpoint for the inquiry form and the studio
// waiting list. Accepts JSON (script) and form-encoded bodies (no script).
//   200 { ok }            stored and/or mailed
//   400 { error, field }  invalid input
//   429                   too many submissions from one address
//   503 { code }          neither KV nor mail configured -> client falls back
//                         to a prefilled e-mail
const { json, readBody, clientIp, kvCreds } = require("./_lib");
const { parse, rateLimited, store, notify, mailConfig } = require("./_anfragen");

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return json(res, 405, { error: "Method not allowed" });
  }
  const isForm = String(req.headers["content-type"] || "").includes("application/x-www-form-urlencoded");
  const answer = (status, body, target) => {
    if (!isForm) return json(res, status, body);
    res.statusCode = 303;
    res.setHeader("Location", target);
    return res.end();
  };

  if (Number(req.headers["content-length"] || 0) > 32 * 1024) {
    return answer(413, { error: "Die Nachricht ist zu lang." }, "/anfragen#direkt");
  }
  let body;
  try {
    body = await readBody(req);
  } catch {
    return answer(400, { error: "Ungültige Anfrage." }, "/anfragen#direkt");
  }

  const { entry, spam, error, field } = parse(body);
  if (spam) return answer(200, { ok: true }, "/danke"); // tell bots nothing
  if (error) return answer(400, { error, field }, "/anfragen#direkt");

  const canStore = Boolean(kvCreds());
  const canMail = Boolean(mailConfig());
  if (!canStore && !canMail) {
    return answer(503, { error: "Der direkte Versand ist noch nicht eingerichtet.", code: "nicht_eingerichtet" }, "/anfragen#direkt");
  }
  if (await rateLimited(clientIp(req))) {
    return answer(429, { error: "Das waren viele Nachrichten hintereinander. Bitte in einer Stunde noch einmal versuchen oder direkt eine E-Mail schreiben." }, "/anfragen#direkt");
  }

  // One working channel is enough; a mail outage must not lose a stored inquiry.
  const results = await Promise.allSettled([
    canStore ? store(entry) : Promise.reject(new Error("no store")),
    canMail ? notify(entry) : Promise.reject(new Error("no mail")),
  ]);
  if (results.some((r) => r.status === "fulfilled")) return answer(200, { ok: true }, "/danke");
  console.error("anfrage failed", results.map((r) => r.reason && r.reason.message));
  return answer(502, { error: "Das Absenden hat nicht geklappt." }, "/anfragen#direkt");
};
