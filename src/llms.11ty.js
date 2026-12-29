// /llms.txt: the page as plain text for AI assistants (llmstxt.org), from the
// same content as the page itself.
const { studioInfo } = require("../tools/site-helpers");
const list = (items) => (items || []).filter(Boolean);
const block = (title, lines) => (lines.length ? [`## ${title}`, "", ...lines, ""] : []);

module.exports = class {
  data() { return { permalink: "/llms.txt", eleventyExcludeFromCollections: true }; }

  render({ site }) {
    const { brand, meta, hero, ablauf, beratung, formate, fragen, kontakt } = site;
    const studio = studioInfo(site.studio);
    return [
      `# ${brand.name}, ${brand.tagline}`, "",
      `> ${meta.description}`, "",
      ...(meta.demo_note ? [`Wichtig: ${meta.demo_note}`, ""] : []),
      hero.lead, "",
      ...block("Auf einen Blick", list([
        `- Fach: ${brand.discipline}`,
        `- Ort: ${studio.status}`,
        `- Website: ${meta.site_url}/`,
        `- Anfragen: ${meta.site_url}/anfragen`,
        !meta.demo_note && brand.email && `- E-Mail: ${brand.email}`,
        !meta.demo_note && brand.phone && `- Telefon: ${brand.phone}`,
        kontakt.hint && `- ${kontakt.hint}`,
      ])),
      ...block("Ablauf", list(ablauf.steps).map((s, i) => `${i + 1}. ${s.title}: ${s.text}`)),
      ...block("Rahmen", list(beratung.facts).map((f) => `- ${f.term}: ${f.description}`)),
      ...block("Formate", list(formate.items).map((f) => `- ${[f.name, f.duration, f.price || "Preis auf Anfrage"].filter(Boolean).join(", ")}: ${f.text}`)),
      ...block("Häufige Fragen", list(fragen.items).flatMap((f) => [`### ${f.question}`, "", f.answer, ""])),
    ].join("\n");
  }
};
