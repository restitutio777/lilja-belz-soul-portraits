// Inbox for the admin. Requires a valid session.
// GET    /api/postfach                  -> { speicher, mail, eintraege }
// PATCH  /api/postfach { id, status }   -> neu | in_kontakt | erledigt
// DELETE /api/postfach { id }
const { json, getSession, readBody, kvCreds } = require("./_lib");
const { list, setStatus, remove, mailConfig } = require("./_anfragen");

module.exports = async (req, res) => {
  if (!getSession(req)) return json(res, 401, { error: "Nicht angemeldet." });
  const speicher = Boolean(kvCreds());
  try {
    if (req.method === "GET") {
      return json(res, 200, { speicher, mail: Boolean(mailConfig()), eintraege: speicher ? await list() : [] });
    }
    if (!speicher) return json(res, 503, { error: "Es ist kein Speicher verbunden." });
    if (req.method === "PATCH") {
      const { id, status } = await readBody(req);
      return (await setStatus(id, status)) ? json(res, 200, { ok: true }) : json(res, 404, { error: "Eintrag nicht gefunden." });
    }
    if (req.method === "DELETE") {
      const { id } = await readBody(req);
      return (await remove(id)) ? json(res, 200, { ok: true }) : json(res, 404, { error: "Eintrag nicht gefunden." });
    }
    return json(res, 405, { error: "Method not allowed" });
  } catch (err) {
    console.error("postfach", err);
    return json(res, 502, { error: "Der Speicher ist gerade nicht erreichbar." });
  }
};
