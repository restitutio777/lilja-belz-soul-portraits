// Admin: overview, inbox and a schema-driven editor for src/_data/site.json.
// Talks to /api/login, /api/logout, /api/content, /api/upload, /api/postfach.

// Field types: text, textarea, checkbox, select, lines (array of short strings),
// listText (array of paragraphs), objectList (array of objects), image (path +
// auto width/height/placeholder), greetingLinkTool (helper, not persisted).
// `help` explains a field, `showIf(obj)` hides it when it does not apply.
const PHASES = [
  { value: "vorstellung", label: "Vorstellung", text: "Noch kein fester Raum. Die Website fragt, wo er entstehen soll." },
  { value: "geplant", label: "Geplant", text: "Ort und Eröffnung stehen fest. Interessierte tragen sich ein." },
  { value: "offen", label: "Offen", text: "Adresse, Zeiten und Anfahrt erscheinen auf der Website." },
];
// /admin/?demo on a demo site: everything works, but in this browser only.
const DEMO = new URLSearchParams(location.search).has("demo");
const api = DEMO ? demoApi : (...args) => fetch(...args);

const inPhase = (...phases) => (o) => phases.includes(o.phase || "vorstellung");

const SCHEMA = [
  { title: "Startbereich", key: "hero", group: "Seite", fields: [
    { key: "title_line1", label: "Überschrift, Zeile 1", type: "text" },
    { key: "title_line2", label: "Überschrift, Zeile 2", type: "text" },
    { key: "lead", label: "Einleitung", type: "textarea", help: "Was bekommt der Mensch, der hier landet? Zwei Sätze genügen." },
    { key: "image", label: "Bild (optional)", type: "image", widthKey: "image_width", heightKey: "image_height", removable: true, help: "Ohne Bild steht die Überschrift allein, und die Portraits folgen direkt darunter." },
    { key: "image_alt", label: "Bildbeschreibung", type: "text", help: "Ein Satz, was zu sehen ist. Wird Blinden vorgelesen und von Suchmaschinen gelesen." },
    { key: "cta_label", label: "Text der Anfrage-Knöpfe", type: "text", help: "Gilt überall auf der Website." },
    { key: "cta_note", label: "Zeile unter dem Knopf", type: "text" },
    { key: "greeting_enabled", label: "Persönliche Begrüßung per Link", type: "checkbox" },
    { key: "greeting_template", label: "Begrüßung ({name} wird ersetzt)", type: "text", showIf: (o) => o.greeting_enabled },
    { key: "greeting_link_tool", label: "Persönlichen Link erstellen", type: "greetingLinkTool", showIf: (o) => o.greeting_enabled },
  ]},
  { title: "Worum es geht", key: "intro", group: "Seite", fields: [
    { key: "paragraphs", label: "Absätze (der erste erscheint groß)", type: "listText" },
  ]},
  { title: "Portraits", key: "portfolio", group: "Seite", fields: [
    { key: "title", label: "Überschrift", type: "text" },
    { key: "note", label: "Text daneben", type: "textarea", help: "Solange Stockfotos in der Auswahl sind, steht dort stattdessen „Beispielbilder“." },
    { key: "einheitlich", label: "Alle Bilder im gleichen Ausschnitt zeigen", type: "checkbox", help: "Hochformat 4:5, vier nebeneinander. Gut für Teams und Business-Porträts." },
    { key: "schwarzweiss", label: "Alle Fotos der Website in Schwarz-Weiß zeigen", type: "checkbox", help: "Die Dateien bleiben farbig, du kannst jederzeit zurück." },
    { key: "items", label: "Bilder", type: "objectList", itemLabel: "alt", addLabel: "Bild hinzufügen", help: "Ohne gleichen Ausschnitt wird kein Bild beschnitten. Die Reihenfolge bestimmst du, die Zeilen ergeben sich daraus. Am schönsten wirkt ein Wechsel aus Hoch- und Querformat.", item: [
      { key: "image", label: "Bild", type: "image", widthKey: "width", heightKey: "height", placeholderKey: "placeholder" },
      { key: "alt", label: "Bildbeschreibung", type: "text" },
    ]},
  ]},
  { title: "Ablauf", key: "ablauf", group: "Seite", fields: [
    { key: "title", label: "Überschrift", type: "text" },
    { key: "steps", label: "Schritte", type: "objectList", itemLabel: "title", addLabel: "Schritt hinzufügen", item: [
      { key: "title", label: "Titel", type: "text" },
      { key: "text", label: "Text", type: "textarea" },
    ]},
  ]},
  { title: "Rahmen", key: "beratung", group: "Seite", fields: [
    { key: "title", label: "Überschrift", type: "text" },
    { key: "intro", label: "Einleitung", type: "textarea" },
    { key: "facts", label: "Eckdaten", type: "objectList", itemLabel: "term", addLabel: "Eckdatum hinzufügen", item: [
      { key: "term", label: "Begriff", type: "text" },
      { key: "description", label: "Beschreibung", type: "textarea" },
    ]},
  ]},
  { title: "Formate", key: "formate", group: "Seite", intro: "Verschiedene Arten von Begegnungen mit Dauer und Preis. Ohne Eintrag bleibt der Bereich unsichtbar. Ab zwei Formaten kann man im Anfrage-Formular eines wählen.", fields: [
    { key: "title", label: "Überschrift", type: "text" },
    { key: "intro", label: "Einleitung (optional)", type: "textarea" },
    { key: "items", label: "Formate", type: "objectList", itemLabel: "name", addLabel: "Format hinzufügen", item: [
      { key: "name", label: "Name", type: "text" },
      { key: "text", label: "Was ist enthalten?", type: "textarea" },
      { key: "duration", label: "Dauer", type: "text" },
      { key: "price", label: "Preis", type: "text", help: "Zum Beispiel „ab 290 €“. Leer heißt: Preis auf Anfrage." },
    ]},
  ]},
  { title: "Stimmen", key: "stimmen", group: "Seite", intro: "Nur echte Worte, nur mit schriftlichem Einverständnis. Ohne Eintrag bleibt der Bereich unsichtbar.", fields: [
    { key: "title", label: "Überschrift", type: "text" },
    { key: "items", label: "Stimmen", type: "objectList", itemLabel: "name", addLabel: "Stimme hinzufügen", item: [
      { key: "quote", label: "Zitat", type: "textarea" },
      { key: "name", label: "Name (Vorname genügt)", type: "text" },
      { key: "context", label: "Zusammenhang (optional)", type: "text" },
    ]},
  ]},
  { title: "Fragen", key: "fragen", group: "Seite", fields: [
    { key: "title", label: "Überschrift", type: "text" },
    { key: "items", label: "Fragen und Antworten", type: "objectList", itemLabel: "question", addLabel: "Frage hinzufügen", item: [
      { key: "question", label: "Frage", type: "text" },
      { key: "answer", label: "Antwort", type: "textarea" },
    ]},
  ]},
  { title: "Über mich", key: "about", group: "Seite", fields: [
    { key: "title", label: "Überschrift", type: "text" },
    { key: "image", label: "Bild", type: "image", widthKey: "image_width", heightKey: "image_height", help: "Wird nie größer gezeigt, als es Pixel hat. Ab 1200 px füllt es die Spalte." },
    { key: "image_alt", label: "Bildbeschreibung", type: "text" },
    { key: "paragraphs", label: "Absätze", type: "listText" },
    { key: "quote", label: "Großer Schlusssatz", type: "textarea" },
  ]},
  { title: "Studio", key: "studio", group: "Seite", intro: "Der Raum wächst mit dem Projekt. Die Phase bestimmt, was auf der Website steht: im Startbereich, im Abschnitt Studio, in der Fußzeile und bei Google.", fields: [
    { key: "phase", label: "Phase", type: "phase" },
    { key: "city", label: "Stadt", type: "text", showIf: inPhase("geplant", "offen") },
    { key: "opening", label: "Eröffnung", type: "text", showIf: inPhase("geplant"), help: "Zum Beispiel „Frühjahr 2027“. Auf der Website steht dann „ab Frühjahr 2027“." },
    { key: "street", label: "Straße und Hausnummer", type: "text", showIf: inPhase("offen") },
    { key: "zip", label: "Postleitzahl", type: "text", showIf: inPhase("offen") },
    { key: "hours", label: "Zeiten", type: "objectList", itemLabel: "days", addLabel: "Zeit hinzufügen", showIf: inPhase("offen"), item: [
      { key: "days", label: "Tage", type: "text" },
      { key: "time", label: "Uhrzeit", type: "text" },
    ]},
    { key: "directions", label: "Anfahrt", type: "lines", addLabel: "Hinweis hinzufügen", showIf: inPhase("offen"), help: "Eine Zeile je Hinweis: Eingang, Parken, Bus, Barrierefreiheit." },
    { key: "map_url", label: "Kartenlink (optional)", type: "text", showIf: inPhase("offen"), help: "Leer: Der Link wird aus der Adresse gebildet." },
    { key: "title", label: "Überschrift", type: "text" },
    { key: "paragraphs", label: "Absätze", type: "listText" },
    { key: "status_vorstellung", label: "Kurzzeile im Startbereich", type: "text", showIf: inPhase("vorstellung") },
    { key: "status_offen", label: "Kurzzeile im Startbereich (optional)", type: "text", showIf: inPhase("offen"), help: "Leer: „Studio in“ und die Stadt." },
    { key: "note_vorstellung", label: "Stand der Dinge", type: "textarea", showIf: inPhase("vorstellung") },
    { key: "note_geplant", label: "Stand der Dinge", type: "textarea", showIf: inPhase("geplant") },
    { key: "note_offen", label: "Zusatz (optional)", type: "textarea", showIf: inPhase("offen") },
    { key: "image", label: "Bild", type: "image", widthKey: "image_width", heightKey: "image_height" },
    { key: "image_alt", label: "Bildbeschreibung", type: "text" },
    { key: "interest_enabled", label: "Interessierte können ihren Ort eintragen", type: "checkbox", showIf: inPhase("vorstellung", "geplant") },
    { key: "interest_title", label: "Überschrift der Liste", type: "text", showIf: inPhase("vorstellung") },
    { key: "interest_title_geplant", label: "Überschrift der Liste", type: "text", showIf: inPhase("geplant") },
    { key: "interest_text", label: "Text der Liste", type: "textarea", showIf: inPhase("vorstellung") },
    { key: "interest_text_geplant", label: "Text der Liste", type: "textarea", showIf: inPhase("geplant") },
    { key: "interest_button", label: "Knopf der Liste", type: "text", showIf: inPhase("vorstellung") },
    { key: "interest_button_geplant", label: "Knopf der Liste", type: "text", showIf: inPhase("geplant") },
  ]},
  { title: "Kontakt", key: "kontakt", group: "Seite", fields: [
    { key: "title", label: "Überschrift", type: "text" },
    { key: "text", label: "Text", type: "textarea" },
    { key: "hint", label: "Wann antwortest du?", type: "text", help: "Steht auch auf der Danke-Seite." },
    { key: "channels", label: "Weitere Wege (optional)", type: "objectList", itemLabel: "label", addLabel: "Weg hinzufügen", item: [
      { key: "label", label: "Beschriftung, z. B. Signal", type: "text" },
      { key: "url", label: "Link", type: "text" },
    ]},
  ]},
  { title: "Anfrage-Formular", key: "anfrage", group: "Seite", intro: "Die Antworten erscheinen unter Anfragen und in der Übersicht. Ändere Auswahlmöglichkeiten lieber selten, sonst lässt sich die Nachfrage schlecht vergleichen.", fields: [
    { key: "title", label: "Überschrift", type: "text" },
    { key: "text", label: "Einleitung", type: "textarea" },
    { key: "anlass_question", label: "Frage 1", type: "text" },
    { key: "anlass_options", label: "Antworten zu Frage 1", type: "lines", addLabel: "Antwort hinzufügen" },
    { key: "raum_question", label: "Frage 2", type: "text" },
    { key: "raum_options", label: "Antworten zu Frage 2", type: "lines", addLabel: "Antwort hinzufügen" },
    { key: "zeit_question", label: "Frage 3", type: "text" },
    { key: "zeit_options", label: "Antworten zu Frage 3", type: "lines", addLabel: "Antwort hinzufügen" },
    { key: "ort_question", label: "Frage nach dem Ort (optional)", type: "text" },
    { key: "danke_title", label: "Danke-Seite, Überschrift", type: "text" },
    { key: "danke_text", label: "Danke-Seite, Text", type: "textarea" },
  ]},
  { title: "Marke", key: "brand", group: "Grundlagen", fields: [
    { key: "name", label: "Name", type: "text" },
    { key: "tagline", label: "Untertitel", type: "text" },
    { key: "logo", label: "Logo (optional)", type: "image", help: "Ersetzt den Schriftzug oben auf der Seite. Am besten eine SVG-Datei. Zum Entfernen das Bild löschen." },
    { key: "discipline", label: "Fach", type: "text", help: "Zum Beispiel Porträtfotografie." },
    { key: "role", label: "Berufsbezeichnung", type: "text" },
    { key: "email", label: "E-Mail", type: "text", help: "Steht auf der Website. Schick dir einmal selbst eine Nachricht, um zu prüfen, ob sie ankommt." },
    { key: "phone", label: "Telefon (optional)", type: "text" },
    { key: "ansprache", label: "Deine Besucher mit Sie ansprechen", type: "checkbox", on: "sie", off: "du", help: "Gilt für die festen Texte in Formular und Fehlerseite. Deine eigenen Texte änderst du selbst." },
  ]},
  { title: "Suche und Teilen", key: "meta", group: "Grundlagen", fields: [
    { key: "title", label: "Seitentitel", type: "text" },
    { key: "description", label: "Beschreibung für Suchmaschinen", type: "textarea", help: "Etwa 150 Zeichen." },
    { key: "site_url", label: "Adresse der Website", type: "text", help: "Mit https:// und ohne Schrägstrich am Ende." },
    { key: "theme_color", label: "Farbe der Browserleiste", type: "text" },
    { key: "og_title", label: "Titel der Vorschaukarte", type: "text" },
    { key: "og_description", label: "Text der Vorschaukarte", type: "textarea" },
    { key: "og_image_alt", label: "Beschreibung des Vorschaubilds", type: "text" },
    { key: "demo_note", label: "Demo-Hinweis", type: "text", help: "Nur für Vorführseiten. Solange hier etwas steht, werden Anfragen nicht verschickt. Für eine echte Website leer lassen." },
  ]},
  { title: "Rechtliches", key: "footer", group: "Grundlagen", intro: "Alles in [eckigen Klammern] sind Platzhalter. Die Texte sind ein Gerüst und keine Rechtsberatung, lass sie prüfen.", fields: [
    { key: "impressum_html", label: "Impressum (HTML)", type: "textarea", tall: true },
    { key: "datenschutz_html", label: "Datenschutz (HTML)", type: "textarea", tall: true },
    { key: "credit", label: "Bildnachweis (optional)", type: "text" },
  ]},
  { title: "Fehlerseite", key: "notfound", group: "Grundlagen", fields: [
    { key: "title", label: "Überschrift", type: "text" },
    { key: "text", label: "Text", type: "text" },
    { key: "link_label", label: "Knopf", type: "text" },
  ]},
];

const state = { content: null, sha: null, dirty: false, inbox: null, filter: "alle" };
const $ = (id) => document.getElementById(id);

// h("p", { class: "x", onclick: fn }, "text", node, …)
function h(tag, props, ...children) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k === "class") e.className = v;
    else if (k in e && k !== "list" && k !== "style") e[k] = v;
    else e.setAttribute(k, v === true ? "" : v);
  }
  e.append(...children.flat().filter((c) => c != null && c !== false));
  return e;
}

function touch() {
  state.dirty = true;
  setStatus("Nicht gespeicherte Änderungen");
  $("savebar").hidden = false;
}

// Uploaded images are committed right away but only served after the next
// deploy. Until then previews come from this per-session cache.
const uploadedThumbs = {};
function thumbSrc(path) {
  const p = String(path || "");
  return p ? uploadedThumbs[p] || "/" + p.replace(/^\//, "") : "";
}
const isPlaceholder = (p) => /unsplash|placeholder/i.test(String(p || ""));

// --- editor ----------------------------------------------------------------
function renderEditor(group) {
  if (state.content[group.key] == null) state.content[group.key] = {};
  const obj = state.content[group.key];
  return [
    h("h1", null, group.title),
    group.intro && h("p", { class: "lead" }, group.intro),
    h("div", { class: "fields" }, renderFields(group.fields, obj)),
  ];
}

function renderFields(specs, obj) {
  return specs.filter((s) => !s.showIf || s.showIf(obj)).map((s) => renderField(s, obj));
}

const help = (spec) => spec.help && h("span", { class: "help" }, spec.help);

function renderField(spec, obj) {
  switch (spec.type) {
    case "text":
    case "textarea": {
      const input = h(spec.type === "textarea" ? "textarea" : "input", { value: obj[spec.key] ?? "", class: spec.tall ? "tall" : null });
      input.addEventListener("input", () => { obj[spec.key] = input.value; touch(); });
      return h("label", { class: "field" }, spec.label, input, help(spec));
    }
    case "checkbox": {
      const input = h("input", { type: "checkbox", checked: spec.on ? obj[spec.key] === spec.on : !!obj[spec.key] });
      input.addEventListener("change", () => { obj[spec.key] = spec.on ? (input.checked ? spec.on : spec.off) : input.checked; touch(); renderPanel(); });
      return h("label", { class: "check" }, input, h("span", null, spec.label, help(spec)));
    }
    case "phase":
      return h("fieldset", { class: "phases" }, h("legend", null, spec.label), PHASES.map((p) => {
        const input = h("input", { type: "radio", name: "phase", value: p.value, checked: (obj.phase || "vorstellung") === p.value });
        input.addEventListener("change", () => { obj.phase = p.value; touch(); renderPanel(); });
        return h("label", null, input, h("span", null, h("strong", null, p.label), p.text));
      }));
    case "greetingLinkTool": return renderGreetingLinkTool(spec);
    case "image": return renderImage(spec, obj);
    case "lines":
    case "listText": return renderTextList(spec, obj);
    case "objectList": return renderObjectList(spec, obj);
  }
}

// Move / remove controls shared by all lists.
function listTools(arr, i, onlyRemove) {
  const change = (fn) => () => { fn(); touch(); renderPanel(); };
  return h("div", { class: "tools" },
    !onlyRemove && h("button", { type: "button", class: "mini", title: "Nach oben", disabled: i === 0, "aria-label": "Nach oben", onclick: change(() => arr.splice(i - 1, 0, arr.splice(i, 1)[0])) }, "↑"),
    !onlyRemove && h("button", { type: "button", class: "mini", title: "Nach unten", disabled: i === arr.length - 1, "aria-label": "Nach unten", onclick: change(() => arr.splice(i + 1, 0, arr.splice(i, 1)[0])) }, "↓"),
    h("button", { type: "button", class: "mini danger", onclick: () => { if (window.confirm("Diesen Eintrag entfernen?")) change(() => arr.splice(i, 1))(); } }, "Entfernen"));
}

function renderTextList(spec, obj) {
  if (!Array.isArray(obj[spec.key])) obj[spec.key] = [];
  const arr = obj[spec.key];
  const long = spec.type === "listText";
  return h("fieldset", { class: "list" }, h("legend", null, spec.label), help(spec),
    arr.map((val, i) => {
      const input = h(long ? "textarea" : "input", { value: val ?? "", "aria-label": `${spec.label}, ${i + 1}` });
      input.addEventListener("input", () => { arr[i] = input.value; touch(); });
      return h("div", { class: "line" }, input, listTools(arr, i));
    }),
    h("button", { type: "button", class: "mini add", onclick: () => { arr.push(""); touch(); renderPanel(); } }, spec.addLabel || "Absatz hinzufügen"));
}

const openItems = new WeakSet(); // list entries that stay unfolded across re-renders
function renderObjectList(spec, obj) {
  if (!Array.isArray(obj[spec.key])) obj[spec.key] = [];
  const arr = obj[spec.key];
  const img = spec.item.find((s) => s.type === "image");
  return h("fieldset", { class: "list" }, h("legend", null, spec.label), help(spec),
    arr.map((item, i) => {
      const box = h("details", { class: "item", open: openItems.has(item) },
        h("summary", null,
          img && (item[img.key] ? h("img", { class: "item-thumb", alt: "", src: thumbSrc(item[img.key]) }) : h("span", { class: "item-thumb" })),
          h("span", { class: "item-title" }, item[spec.itemLabel] || `Eintrag ${i + 1}`)),
        h("div", { class: "fields" }, renderFields(spec.item, item), listTools(arr, i)));
      box.addEventListener("toggle", () => { if (box.open) openItems.add(item); else openItems.delete(item); });
      return box;
    }),
    h("button", { type: "button", class: "mini add", onclick: () => {
      const fresh = {};
      for (const s of spec.item) {
        fresh[s.key] = "";
        if (s.widthKey) fresh[s.widthKey] = 0;
        if (s.heightKey) fresh[s.heightKey] = 0;
        if (s.placeholderKey) fresh[s.placeholderKey] = "";
      }
      arr.push(fresh); openItems.add(fresh); touch(); renderPanel();
    } }, spec.addLabel || "Hinzufügen"));
}

function renderImage(spec, obj) {
  const cur = obj[spec.key];
  const w = spec.widthKey && obj[spec.widthKey], ht = spec.heightKey && obj[spec.heightKey];
  const ui = {
    thumb: h("img", { class: "thumb" + (cur ? "" : " empty"), alt: "", src: cur ? thumbSrc(cur) : null }),
    path: h("p", { class: "image-path" }, cur || "Noch kein Bild"),
    info: h("p", { class: "help", hidden: !(w && ht) }, w && ht ? `${w} × ${ht} px` : ""),
    status: h("p", { class: "image-status", role: "status" }),
  };
  const file = h("input", { type: "file", accept: "image/*", hidden: true });
  file.addEventListener("change", () => handleImage(file, spec, obj, ui));
  return h("div", { class: "field" }, h("span", null, spec.label),
    h("div", { class: "image-row" }, ui.thumb, h("div", null, ui.path, ui.info,
      isPlaceholder(cur) && h("p", { class: "help" }, "Stockfoto, noch zu ersetzen."),
      h("div", { class: "tools" },
        h("button", { type: "button", class: "mini", onclick: () => file.click() }, cur ? "Bild ersetzen" : "Bild wählen"),
        cur && (spec.removable || !spec.widthKey) && h("button", { type: "button", class: "mini danger", onclick: () => { obj[spec.key] = ""; touch(); renderPanel(); } }, "Entfernen")),
      ui.status, file)),
    help(spec));
}

async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
  throw new Error("Kopieren nicht möglich");
}

// Builds a "?für=Name" link from site_url, to hand out after meeting someone.
function renderGreetingLinkTool(spec) {
  const input = h("input", { placeholder: "Name, z. B. Anna", "aria-label": "Name" });
  const status = h("p", { class: "help", role: "status" });
  const copy = async () => {
    const name = input.value.trim();
    if (!name) { status.textContent = "Bitte zuerst einen Namen eingeben."; return; }
    const base = ((state.content.meta && state.content.meta.site_url) || location.origin).replace(/\/+$/, "");
    const link = `${base}/?für=${encodeURIComponent(name)}`;
    try { await copyText(link); status.textContent = `Kopiert: ${link}`; } catch { status.textContent = link; }
  };
  return h("div", { class: "field" }, h("span", null, spec.label), h("div", { class: "line" }, input, h("button", { type: "button", class: "mini", onclick: copy }, "Link kopieren")), status);
}

// --- image processing ------------------------------------------------------
const IMG_MAX_EDGE = 2400;   // longest side in px — anything larger is downscaled
const IMG_MIN_EDGE = 1200;   // below this we warn (may look soft when enlarged)
const IMG_QUALITY = 0.82;    // re-encode quality for lossy formats
// Vector and animated formats are uploaded untouched (a canvas would rasterise
// or flatten them).
const IMG_PASSTHROUGH = ["image/svg+xml", "image/gif"];

function fmtBytes(n) {
  if (n == null) return "";
  if (n < 1024) return n + " B";
  if (n < 1048576) return Math.round(n / 1024) + " KB";
  return (n / 1048576).toFixed(1) + " MB";
}
function dataURLBytes(u) {
  const i = u.indexOf(",");
  const b64 = i >= 0 ? u.slice(i + 1) : u;
  return Math.floor((b64.length * 3) / 4);
}
function extForType(type) {
  return type === "image/webp" ? "webp"
    : type === "image/png" ? "png"
    : type === "image/gif" ? "gif"
    : type === "image/svg+xml" ? "svg" : "jpg";
}
function withExt(name, ext) {
  const dot = name.lastIndexOf(".");
  return (dot > 0 ? name.slice(0, dot) : name) + "." + ext;
}
function readAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error || new Error("Datei konnte nicht gelesen werden."));
    r.readAsDataURL(file);
  });
}
function loadImage(src) {
  return new Promise((resolve, reject) => {
    const im = new Image();
    im.onload = () => resolve(im);
    im.onerror = () => reject(new Error("Bild konnte nicht gelesen werden."));
    im.src = src;
  });
}

// ~24px wide blurred LQIP as a JPEG data URL (the front-end blur-up source).
function dataURLtoSmall(img) {
  const w = 32, h = Math.max(1, Math.round((img.naturalHeight / img.naturalWidth) * w));
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  c.getContext("2d").drawImage(img, 0, 0, w, h);
  try { return c.toDataURL("image/jpeg", 0.4); } catch { return ""; }
}

// Downscale to IMG_MAX_EDGE and re-encode (WebP, JPEG fallback) via canvas.
function reencode(img) {
  const sw = img.naturalWidth, sh = img.naturalHeight;
  const scale = Math.min(1, IMG_MAX_EDGE / Math.max(sw, sh));
  const w = Math.max(1, Math.round(sw * scale));
  const h = Math.max(1, Math.round(sh * scale));
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, w, h);
  let type = "image/webp";
  let dataURL = c.toDataURL(type, IMG_QUALITY);
  if (dataURL.slice(0, 15) !== "data:image/webp") { // browser can't encode WebP
    type = "image/jpeg";
    dataURL = c.toDataURL(type, IMG_QUALITY);
  }
  return { dataURL, width: w, height: h, type, bytes: dataURLBytes(dataURL) };
}

async function handleImage(fileInput, spec, obj, ui) {
  const f = fileInput.files && fileInput.files[0];
  if (!f) return;
  ui.status.className = "image-status";
  ui.status.textContent = "Verarbeite Bild …";
  try {
    const srcURL = await readAsDataURL(f);
    const img = await loadImage(srcURL);
    const srcW = img.naturalWidth, srcH = img.naturalHeight, srcBytes = f.size;

    if (spec.placeholderKey) obj[spec.placeholderKey] = dataURLtoSmall(img);

    // Optimise raster images; pass vectors/GIFs (and undecodable files) through.
    let up = { dataURL: srcURL, width: srcW, height: srcH, type: f.type || "image/jpeg", bytes: srcBytes, optimized: false };
    if (!IMG_PASSTHROUGH.includes(f.type) && srcW && srcH) {
      const opt = reencode(img);
      const downscaled = Math.max(srcW, srcH) > IMG_MAX_EDGE;
      // Keep the optimised version only when it helps (smaller, or resized).
      if (downscaled || opt.bytes < srcBytes) up = Object.assign(opt, { optimized: true });
    }

    ui.status.textContent = "Lädt hoch …";
    const res = await api("/api/upload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ filename: withExt(f.name, extForType(up.type)), dataBase64: up.dataURL }),
    });
    const out = await res.json().catch(() => ({}));
    if (res.status === 401) return showLogin();
    if (!res.ok) { ui.status.textContent = out.error || "Upload fehlgeschlagen."; ui.status.classList.add("err"); return; }

    obj[spec.key] = out.path;
    touch();
    if (spec.widthKey) obj[spec.widthKey] = up.width;
    if (spec.heightKey) obj[spec.heightKey] = up.height;

    // Show the local image right away — /images/<name> isn't deployed yet.
    uploadedThumbs[out.path] = up.dataURL;
    ui.thumb.src = up.dataURL;
    ui.thumb.classList.remove("empty");
    ui.path.textContent = out.path;

    // Dimensions / size (with before→after when optimised, plus a small warning).
    let line = `${up.width} × ${up.height} px · ${extForType(up.type).toUpperCase()} · ${fmtBytes(up.bytes)}`;
    if (up.optimized && (up.width !== srcW || up.height !== srcH || up.bytes < srcBytes)) {
      line += `  (von ${srcW} × ${srcH} px, ${fmtBytes(srcBytes)})`;
    }
    if (f.type !== "image/svg+xml" && up.width && Math.max(up.width, up.height) < IMG_MIN_EDGE) {
      line += "  Klein: auf großen Bildschirmen evtl. unscharf";
    }
    ui.info.textContent = line;
    ui.info.hidden = false;

    ui.status.textContent = up.optimized ? "Optimiert und hochgeladen" : "Hochgeladen";
    ui.status.classList.add("ok");
  } catch (err) {
    ui.status.textContent = (err && err.message) || "Fehler beim Verarbeiten des Bildes.";
    ui.status.classList.add("err");
  }
}

// --- overview --------------------------------------------------------------
const go = (id) => { location.hash = id; };
const linkTo = (id, label) => h("a", { href: `#${id}` }, label);

// A phase that promises a place has to name it.
function studioTodo(s) {
  if (s.phase === "geplant") return [{ ok: !!s.city, title: "Stadt des Studios", todo: "Das Studio steht auf „Geplant“, aber die Stadt fehlt.", id: "studio" }];
  if (s.phase === "offen") return [{ ok: !!(s.street && s.zip && s.city), title: "Adresse des Studios", todo: "Das Studio steht auf „Offen“. Ohne Straße, Postleitzahl und Stadt erscheint keine Adresse.", id: "studio" }];
  return [];
}

// What still separates this copy of the site from a real launch.
function checklist() {
  const c = state.content;
  const images = [
    ["hero", [c.hero && c.hero.image]],
    ["portfolio", ((c.portfolio && c.portfolio.items) || []).map((i) => i.image)],
    ["about", [c.about && c.about.image]],
    ["studio", [c.studio && c.studio.image]],
  ];
  const stock = images.map(([id, list]) => [id, list.filter(isPlaceholder).length]).filter(([, n]) => n);
  const stockCount = stock.reduce((s, [, n]) => s + n, 0);
  const legal = c.footer || {};
  const gaps = `${legal.impressum_html || ""}${legal.datenschutz_html || ""}`.match(/\[[^\]]+\]/g) || [];
  const url = (c.meta && c.meta.site_url) || "";
  const box = state.inbox || {};
  const priced = ((c.formate && c.formate.items) || []).some((f) => f.price);
  const must = [
    ...(c.meta && c.meta.demo_note && !DEMO ? [{ ok: false, title: "Demo-Modus beenden", todo: "Die Website läuft als Demo, Anfragen kommen nicht an. Leere dafür den Demo-Hinweis.", id: "meta" }] : []),
    { ok: !stockCount, title: "Eigene Bilder", todo: `${stockCount} Stockfoto${stockCount === 1 ? "" : "s"} noch auf der Website.`, id: stock.length ? stock[0][0] : "portfolio" },
    { ok: !!(c.about && c.about.image) && Number(c.about.image_width) >= 800, title: "Porträt von dir", todo: "Unter Über mich fehlt ein Bild, oder es ist zu klein.", id: "about" },
    { ok: !gaps.length, title: "Impressum und Datenschutz", todo: `${gaps.length} Platzhalter in eckigen Klammern. Ohne vollständige Angaben darf die Website nicht beworben werden.`, id: "footer" },
    { ok: !!url && !/vercel\.app/.test(url), title: "Eigene Adresse", todo: "Die Website läuft noch unter einer Vercel-Adresse.", id: "meta" },
    ...studioTodo(c.studio || {}),
    { ok: !!box.speicher, title: "Speicher für Anfragen", todo: "Ohne Speicher müssen Besucher ihre Anfrage selbst als E-Mail abschicken.", id: "anfragen" },
  ];
  const should = [
    { ok: !!box.mail, title: "E-Mail bei neuer Anfrage", todo: "Neue Anfragen siehst du bisher nur hier.", id: "anfragen" },
    { ok: priced, title: "Preise", todo: "Wer keinen Preis findet, fragt seltener. Ein „ab“-Preis genügt.", id: "formate" },
    { ok: ((c.stimmen && c.stimmen.items) || []).length > 0, title: "Stimmen", todo: "Zwei, drei echte Sätze von Menschen, die schon vor deiner Kamera waren.", id: "stimmen" },
  ];
  return { must, should };
}

function renderChecklist(items) {
  return h("ul", { class: "checks" }, items.map((i) => h("li", { class: i.ok ? "ok" : "" },
    h("span", { class: "check-state" }, i.ok ? "Erledigt" : "Offen"),
    h("div", null, h("strong", null, i.title), !i.ok && h("p", null, i.todo)),
    !i.ok && linkTo(i.id, "Öffnen"))));
}

const DAY = 864e5;
function tally(entries, key) {
  const counts = new Map();
  for (const e of entries) {
    // "52062 Aachen", "Aachen" and "aachen" are one place
    const raw = (e[key] || "").trim();
    const label = key === "ort" ? raw.replace(/^\d{4,5}\s+(?=\S)/, "") : raw;
    if (!label) continue;
    const id = label.toLowerCase();
    const rec = counts.get(id) || { label: label[0].toUpperCase() + label.slice(1), n: 0 };
    rec.n += 1;
    counts.set(id, rec);
  }
  return [...counts.values()].sort((a, b) => b.n - a.n);
}

// Ranked bars, one hue, every value written out: reads as a list without colour.
function bars(title, rows, max = 6) {
  const shown = rows.slice(0, max);
  const rest = rows.slice(max).reduce((s, r) => s + r.n, 0);
  if (rest) shown.push({ label: "Weitere", n: rest });
  const top = Math.max(1, ...shown.map((r) => r.n));
  return h("section", { class: "bars" }, h("h3", null, title), shown.length
    ? h("dl", null, shown.map((r) => h("div", null, h("dt", null, r.label), h("dd", null, h("span", { class: "bar", style: `width:${(r.n / top) * 100}%` }), h("span", null, String(r.n))))))
    : h("p", { class: "muted" }, "Noch keine Angaben."));
}

function weekColumns(entries) {
  const WEEKS = 12;
  const monday = new Date(); monday.setHours(0, 0, 0, 0); monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const weeks = Array.from({ length: WEEKS }, (_, i) => {
    const from = new Date(monday); from.setDate(from.getDate() - 7 * (WEEKS - 1 - i));
    const to = new Date(from); to.setDate(to.getDate() + 7);
    return { from, n: entries.filter((e) => e.ts >= +from && e.ts < +to).length };
  });
  const top = Math.max(1, ...weeks.map((w) => w.n));
  const fmt = (d) => d.toLocaleDateString("de-DE", { day: "numeric", month: "numeric" });
  return h("section", { class: "weeks" }, h("h3", null, "Anfragen je Woche"),
    h("ol", null, weeks.map((w, i) => h("li", { title: `Woche ab ${fmt(w.from)}: ${w.n}` },
      h("span", { class: "week-n" }, w.n ? String(w.n) : ""),
      h("span", { class: "week-bar", style: `height:${(w.n / top) * 6}rem` }),
      h("span", { class: "week-label" }, i % 3 === 2 ? fmt(w.from) : "\u00a0")))));
}

function renderDemand() {
  const box = state.inbox;
  if (!box) return h("p", { class: "muted" }, "Die Anfragen konnten nicht geladen werden.");
  if (!box.speicher) return setupHint();
  const all = box.eintraege;
  if (!all.length) return h("p", { class: "muted" }, "Noch keine Anfragen. Sobald jemand das Formular abschickt, siehst du hier, woher die Menschen kommen und was sie suchen.");
  const inquiries = all.filter((e) => e.art !== "interesse");
  const interest = all.filter((e) => e.art === "interesse");
  const recent = inquiries.filter((e) => e.ts > Date.now() - 28 * DAY).length;
  const stat = (n, label) => h("div", null, h("dd", null, n), h("dt", null, label));
  return h("div", { class: "demand" },
    h("dl", { class: "stats" },
      stat(String(recent), "Anfragen in vier Wochen"),
      stat((recent / 4).toLocaleString("de-DE", { maximumFractionDigits: 1 }), "im Schnitt pro Woche"),
      stat(String(interest.length), "warten auf ein Studio")),
    weekColumns(inquiries),
    h("div", { class: "bar-grid" },
      bars("Woher sie kommen", tally(all, "ort")),
      bars("Was sie herführt", tally(inquiries, "anlass")),
      bars("Wo sie fotografiert werden möchten", tally(inquiries, "raum")),
      bars("Wann es passt", tally(inquiries, "zeitraum"))));
}

function setupHint() {
  return h("div", { class: "hint" },
    h("p", null, "Es ist noch kein Speicher verbunden. Bis dahin öffnet das Formular das Mailprogramm der Besucher, und hier lässt sich keine Nachfrage zählen."),
    h("ol", null,
      h("li", null, "In Vercel das Projekt öffnen, dann Storage, Create Database, Upstash for Redis. Region Frankfurt, Gratis-Tarif genügt."),
      h("li", null, "Mit diesem Projekt verbinden und einmal neu veröffentlichen."),
      h("li", null, "Unter Rechtliches den Anbieter im Datenschutztext eintragen.")));
}

function renderOverview() {
  const studio = state.content.studio || {};
  const phase = studio.phase || "vorstellung";
  const { must, should } = checklist();
  const open = must.filter((i) => !i.ok).length;
  return [
    h("h1", null, "Übersicht"),
    h("section", null,
      h("h2", null, "Wo das Studio steht"),
      h("ol", { class: "track" }, PHASES.map((p) => h("li", { class: p.value === phase ? "current" : "", "aria-current": p.value === phase ? "step" : null }, h("strong", null, p.label), h("p", null, p.text)))),
      h("p", null, linkTo("studio", "Studio bearbeiten"))),
    h("section", null, h("h2", null, "Nachfrage"), renderDemand()),
    h("section", null, h("h2", null, open ? `Vor dem Start: noch ${open} offen` : "Startklar"), renderChecklist(must)),
    h("section", null, h("h2", null, "Danach lohnend"), renderChecklist(should)),
  ];
}

// --- inbox -----------------------------------------------------------------
const STATUS = { neu: "Neu", in_kontakt: "In Kontakt", erledigt: "Erledigt" };
const ROWS = [["anlass", "Anlass"], ["format", "Format"], ["raum", "Raum"], ["zeitraum", "Zeitraum"], ["ort", "Ort"], ["telefon", "Telefon"], ["email", "E-Mail"], ["nachricht", "Nachricht"]];

async function inboxCall(method, body) {
  const res = await api("/api/postfach", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (res.status === 401) { showLogin(); return false; }
  if (!res.ok) { window.alert((await res.json().catch(() => ({}))).error || "Das hat nicht geklappt."); return false; }
  return true;
}

function exportCsv(entries) {
  const cols = ["ts", "art", "status", "name", ...ROWS.map(([k]) => k)];
  // A leading = + - @ would be run as a formula by spreadsheet programs.
  const cell = (v) => `"${String(v ?? "").replace(/^([=+\-@\t])/, "'$1").replace(/"/g, '""')}"`;
  const lines = entries.map((e) => cols.map((k) => cell(k === "ts" ? new Date(e.ts).toLocaleString("de-DE") : e[k])).join(";"));
  const url = URL.createObjectURL(new Blob(["\ufeff" + [cols.join(";"), ...lines].join("\r\n")], { type: "text/csv;charset=utf-8" }));
  h("a", { href: url, download: "anfragen.csv" }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function renderInbox() {
  const box = state.inbox;
  const head = h("h1", null, "Anfragen");
  if (!box) return [head, h("p", { class: "muted" }, "Die Anfragen konnten nicht geladen werden."), h("button", { type: "button", class: "btn", onclick: async () => { await loadInbox(); renderPanel(); } }, "Noch einmal versuchen")];
  if (!box.speicher) return [head, setupHint(), box.mail && h("p", { class: "muted" }, "Benachrichtigungen per E-Mail sind eingerichtet, neue Anfragen kommen dort an.")];
  const filters = [["alle", "Alle"], ...Object.entries(STATUS), ["interesse", "Studio-Liste"]];
  const match = (e, f) => f === "alle" || (f === "interesse" ? e.art === "interesse" : e.art !== "interesse" && e.status === f);
  const shown = box.eintraege.filter((e) => match(e, state.filter));
  return [
    head,
    h("div", { class: "filters" },
      filters.map(([id, label]) => h("button", { type: "button", class: "mini", "aria-pressed": String(state.filter === id), onclick: () => { state.filter = id; renderPanel(); } }, `${label} ${box.eintraege.filter((e) => match(e, id)).length}`)),
      shown.length > 0 && h("button", { type: "button", class: "link", onclick: () => exportCsv(shown) }, "Als Tabelle sichern")),
    shown.length ? shown.map(renderEntry) : h("p", { class: "muted" }, "Hier ist gerade nichts."),
    h("p", { class: "help" }, `Anfragen löschen sich nach zwölf Monaten von selbst, Einträge der Studio-Liste nach 24. ${box.mail ? "Neue Anfragen kommen zusätzlich per E-Mail." : "Eine E-Mail bei neuen Anfragen ist noch nicht eingerichtet (RESEND_API_KEY, siehe BACKEND.md)."}`),
  ];
}

function renderEntry(e) {
  const interest = e.art === "interesse";
  const date = new Date(e.ts).toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" });
  const formal = (state.content.brand || {}).ansprache === "sie";
  const greeting = formal ? `Guten Tag ${e.name || ""},\n\n` : `Hallo ${(e.name || "").split(" ")[0]},\n\n`;
  const reply = `mailto:${e.email}?subject=${encodeURIComponent(interest ? "Das Studio" : formal ? "Ihre Anfrage" : "Dein Vorgespräch")}&body=${encodeURIComponent(interest ? (formal ? "Guten Tag,\n\n" : "Hallo,\n\n") : greeting)}`;
  const select = h("select", { "aria-label": "Stand" }, Object.entries(STATUS).map(([v, l]) => h("option", { value: v, selected: v === e.status }, l)));
  select.addEventListener("change", async () => {
    const before = e.status;
    if (await inboxCall("PATCH", { id: e.id, status: select.value })) { e.status = select.value; renderNav(); renderPanel(); } else select.value = before;
  });
  const box = h("details", { class: "item entry", open: openItems.has(e) },
    h("summary", null,
      h("span", { class: "item-title" }, interest ? e.ort : e.name),
      h("span", { class: "entry-meta" }, [interest ? "Studio-Liste" : e.anlass, date].filter(Boolean).join(", ")),
      !interest && h("span", { class: "tag" + (e.status === "neu" ? " new" : "") }, STATUS[e.status])),
    h("div", { class: "fields" },
      h("dl", { class: "entry-rows" }, ROWS.filter(([k]) => e[k]).map(([k, l]) => h("div", null, h("dt", null, l), h("dd", null, e[k])))),
      h("div", { class: "tools" },
        h("a", { class: "mini", href: reply }, "Antworten"),
        e.telefon && h("a", { class: "mini", href: `tel:${e.telefon.replace(/[^\d+]/g, "")}` }, "Anrufen"),
        !interest && select,
        h("button", { type: "button", class: "mini danger", onclick: async () => {
          if (!window.confirm("Endgültig löschen? Das lässt sich nicht rückgängig machen.")) return;
          if (await inboxCall("DELETE", { id: e.id })) { state.inbox.eintraege = state.inbox.eintraege.filter((x) => x !== e); renderNav(); renderPanel(); }
        } }, "Löschen"))));
  box.addEventListener("toggle", () => { if (box.open) openItems.add(e); else openItems.delete(e); });
  return box;
}

// --- trial mode -------------------------------------------------------------
// Stands in for the server. Content and sample inquiries come from the static
// /admin/demo.json, which only exists on demo sites; changes stay in the
// browser. The real API is never called, so this opens nothing.
async function demoApi(path, options = {}) {
  const reply = (status, body) => new Response(JSON.stringify(body), { status });
  const read = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
  const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* full or blocked: the tab still works */ } };
  const method = options.method || "GET";
  const body = options.body ? JSON.parse(options.body) : null;
  const sample = async () => (demoApi.data ||= fetch("/admin/demo.json").then((r) => (r.ok ? r.json() : Promise.reject(new Error("no demo")))));

  if (path === "/api/content") {
    const demo = await sample();
    if (method === "GET") { const mine = read("demo-inhalt"); return reply(200, { content: mine && mine.stand === demo.stand ? mine.content : demo.content, sha: "demo" }); }
    write("demo-inhalt", { stand: demo.stand, content: body.content });
    return reply(200, { ok: true, sha: "demo" });
  }
  if (path === "/api/postfach") {
    const demo = await sample();
    const changes = read("demo-postfach") || {};
    if (method === "GET") {
      const all = [...(read("demo-anfragen") || []), ...demo.anfragen.map(({ vor, ...e }) => ({ ...e, ts: Date.now() - vor * DAY }))];
      return reply(200, { speicher: true, mail: true, eintraege: all.filter((e) => changes[e.id] !== "geloescht").map((e) => ({ ...e, status: changes[e.id] || e.status })) });
    }
    write("demo-postfach", { ...changes, [body.id]: method === "DELETE" ? "geloescht" : body.status });
    if (method === "DELETE") write("demo-anfragen", (read("demo-anfragen") || []).filter((e) => e.id !== body.id));
    return reply(200, { ok: true });
  }
  if (path === "/api/upload") return reply(200, { ok: true, path: `images/${body.filename}` });
  return reply(200, { ok: true });
}

function resetDemo() {
  ["demo-inhalt", "demo-postfach", "demo-anfragen"].forEach((k) => localStorage.removeItem(k));
  state.dirty = false;
  location.reload();
}

// --- shell -----------------------------------------------------------------
const PANELS = [
  { id: "uebersicht", title: "Übersicht", group: "", render: renderOverview },
  { id: "anfragen", title: "Anfragen", group: "", render: renderInbox },
  ...SCHEMA.map((s) => ({ id: s.key, title: s.title, group: s.group, render: () => renderEditor(s) })),
];
const currentPanel = () => PANELS.find((p) => p.id === decodeURIComponent(location.hash.slice(1))) || PANELS[0];

function renderNav() {
  const active = currentPanel();
  const fresh = state.inbox ? state.inbox.eintraege.filter((e) => e.art !== "interesse" && e.status === "neu").length : 0;
  const groups = [...new Set(PANELS.map((p) => p.group))];
  const label = (p) => (p.id === "anfragen" && fresh ? `${p.title} (${fresh})` : p.title);
  $("nav").replaceChildren(...groups.flatMap((g) => [
    g ? h("p", { class: "nav-group" }, g) : null,
    h("ul", null, PANELS.filter((p) => p.group === g).map((p) => h("li", null, h("a", { href: `#${p.id}`, "aria-current": p === active ? "page" : null }, label(p))))),
  ]).filter(Boolean));
  $("nav-select").replaceChildren(...PANELS.map((p) => h("option", { value: p.id, selected: p === active }, label(p))));
}

function renderPanel() { $("panel").replaceChildren(...currentPanel().render().flat().filter(Boolean)); }

function showLogin() {
  $("boot").hidden = true; $("app").hidden = true; $("login").hidden = false;
  if (state.dirty) $("login-note").textContent = "Deine Sitzung ist abgelaufen. Melde dich noch einmal an, deine Änderungen sind noch da.";
}

function showApp() {
  $("boot").hidden = true; $("login").hidden = true; $("app").hidden = false;
  $("demo-note").hidden = !DEMO;
  const name = (state.content.brand && state.content.brand.name) || "Website";
  $("brand-name").textContent = name;
  document.title = `Verwaltung, ${name}`;
  renderNav(); renderPanel();
}

function setStatus(msg, kind) { const s = $("status"); s.textContent = msg; s.className = kind || ""; }

async function loadInbox() {
  try {
    const res = await api("/api/postfach", { headers: { Accept: "application/json" } });
    state.inbox = res.ok ? await res.json() : null;
  } catch { state.inbox = null; }
}

async function loadContent() {
  try {
    const [res] = await Promise.all([api("/api/content", { headers: { Accept: "application/json" } }), loadInbox()]);
    if (res.status === 401) return showLogin();
    if (!res.ok) throw new Error();
    // After an expired session the unsaved edits in memory win.
    if (!state.dirty) {
      const data = await res.json();
      state.content = data.content; state.sha = data.sha;
    }
    showApp();
  } catch { $("login").hidden = true; $("boot").hidden = false; $("boot").textContent = "Die Inhalte konnten nicht geladen werden. Bitte lade die Seite neu."; }
}

async function onLogin(e) {
  e.preventDefault();
  const err = $("login-error"); err.hidden = true;
  const form = e.target; const btn = form.querySelector("button"); btn.disabled = true;
  try {
    const res = await api("/api/login", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: form.email.value, password: form.password.value }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { err.textContent = data.error || "Anmeldung fehlgeschlagen."; err.hidden = false; return; }
    form.password.value = "";
    await loadContent();
  } catch { err.textContent = "Keine Verbindung."; err.hidden = false; }
  finally { btn.disabled = false; }
}

async function onSave(force) {
  const btn = $("save"); btn.disabled = true; setStatus("Speichert …");
  const sent = JSON.stringify(state.content);
  try {
    const res = await api("/api/content", {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: `{"content":${sent},"sha":${JSON.stringify(state.sha)},"force":${force === true}}`,
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) return showLogin();
    if (res.status === 409) {
      setStatus("Nicht gespeichert: Die Inhalte wurden an anderer Stelle geändert. Seite neu laden zeigt die neue Fassung.", "err");
      if (window.confirm("Die Inhalte wurden inzwischen an anderer Stelle geändert, zum Beispiel in einem zweiten Fenster.\n\nMit deiner Fassung überschreiben?")) return await onSave(true);
      return;
    }
    if (!res.ok) { setStatus(data.error || "Speichern fehlgeschlagen.", "err"); return; }
    if (data.sha) state.sha = data.sha;
    if (JSON.stringify(state.content) === sent) {
      state.dirty = false;
      setStatus(DEMO ? "Demo: in diesem Browser gespeichert. Auf einer echten Website wäre es in ein bis zwei Minuten online." : "Gespeichert. In ein bis zwei Minuten ist es online.", "ok");
    } else touch(); // edited while saving
  } catch { setStatus("Keine Verbindung. Deine Änderungen sind noch da.", "err"); }
  finally { btn.disabled = false; }
}

$("login-form").addEventListener("submit", onLogin);
$("save").addEventListener("click", () => onSave());
$("logout").addEventListener("click", async () => {
  if (state.dirty && !window.confirm("Es gibt nicht gespeicherte Änderungen. Trotzdem abmelden?")) return;
  await api("/api/logout", { method: "POST" });
  state.dirty = false;
  if (DEMO) location.assign("/"); else location.reload();
});
$("demo-reset").addEventListener("click", resetDemo);
$("nav-select").addEventListener("change", (e) => go(e.target.value));
window.addEventListener("hashchange", () => {
  if (!state.content) return;
  renderNav(); renderPanel();
  window.scrollTo(0, 0);
  $("panel").focus({ preventScroll: true });
});
window.addEventListener("beforeunload", (e) => { if (state.dirty) e.preventDefault(); });
loadContent();
