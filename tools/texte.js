// Fixed words of the pages, once per form of address. Everything a photographer
// would want to change lives in site.json; this is only what the layout needs.
// Chosen by brand.ansprache: "du" (default) or "sie".
const TEXTE = {
  du: {
    frageOrt: "Woher kommst du?",
    frageKontakt: "Wie erreiche ich dich?",
    angaben: "Deine Angaben nutze ich nur, um dir zu antworten.",
    danke: "Deine Nachricht ist da.",
    fehlt: "Aber dich gibt es.",
    beispiel: "Beispielbilder, noch nicht aus eigenen Begegnungen. Dein Porträt entsteht ganz neu, gemeinsam.",
    demoForm: "Demo: Deine Angaben bleiben in diesem Browser und werden nicht verschickt.",
  },
  sie: {
    frageOrt: "Wo sind Sie zu Hause?",
    frageKontakt: "Wie erreiche ich Sie?",
    angaben: "Ihre Angaben nutze ich nur, um Ihnen zu antworten.",
    danke: "Ihre Nachricht ist da.",
    fehlt: "Vielleicht ist der Link veraltet.",
    beispiel: "Beispielbilder, noch keine eigenen Aufnahmen.",
    demoForm: "Demo: Ihre Angaben bleiben in diesem Browser und werden nicht verschickt.",
  },
};

const texte = (ansprache) => TEXTE[ansprache === "sie" ? "sie" : "du"];

module.exports = { texte, TEXTE };
