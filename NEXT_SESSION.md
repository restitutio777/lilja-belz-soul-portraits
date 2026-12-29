# Übergabe

Stand: Umbau vom 28./29. Dezember 2026, **live seit 29. Dezember 2026** (PR #36).
Ebenfalls live: `studio-demo` (PR #5) und das Angebot unter
`site-web-intuitif.fr/photographes` (`site-web-intuitiv`, PR #15). Ältere
Übergaben stehen in der Git-Historie dieser Datei.

## Was jetzt da ist

- **Website** neu aufgebaut (`DESIGN.md`): große, unbeschnittene Porträts, festes
  Raster, keine Filter, kein Korn, keine Einblendungen. Texte gestrafft.
- **Anfrage** auf `/anfragen` in drei Schritten (Anlass, Ort und Zeit, Kontakt).
  Läuft ohne JavaScript und fällt ohne Speicher auf eine fertige E-Mail zurück.
- **Studio in drei Phasen** (`STUDIO.md`), umschaltbar im Admin. Aktuell
  `vorstellung`, mit Liste „Wo soll der Raum entstehen?".
- **Admin** mit Übersicht (Phase, Nachfrage, Startklar-Liste), Postfach (Status,
  Antworten, Löschen, CSV) und Bereichen statt eines langen Formulars. Zwei
  Fenster überschreiben sich nicht mehr, Änderungen überleben eine abgelaufene
  Sitzung.
- **Marke getrennt vom Motor:** `src/marke.css` und `src/_data/marke.json` sind je
  Kopie verschieden, alles andere ist gleich. Schwesterprojekt `studio-demo`
  („Korn & Licht") läuft mit demselben Motor, in Sie-Form und mit offenem Studio.
- **Überschriften in Fraunces.** Acheria war nur privat frei und ist entfernt.
- **Probierverwaltung** `/admin/?demo`, nur wenn `meta.demo_note` gefüllt ist.
- **Abgleich mit Kopien:** `node tools/motor.js ../kopie [--kopieren]` zeigt oder
  überträgt Unterschiede am Motor (`RESELLER.md`).
- **Angebot:** Site Web Intuitif bewirbt beide Projekte unter `/photographes`
  (Repo `site-web-intuitiv`). Ändert sich die Gestaltung hier, dort die
  Bildschirmfotos erneuern.
- **Technik:** CSP und Permissions-Policy, `npm test`, `npm run dev:full`.

Von portraitonly.com übernommen: Ort und Stand gleich im Startbereich, Formate
als Zeilen mit Dauer und Preis, Anfrage in kurzen Schritten, praktische Angaben
zum Raum. Nicht übernommen: Preisaktionen, Karussells, Zähler.

## Geprüft

Lokal im Browser: kompletter Anfrageweg, Studio-Liste, Bildansicht, Menü, ohne
JavaScript, ohne Speicher, alle drei Phasen, Formate und Stimmen mit
Testeinträgen, Grußlink, Admin samt Speichern, Konflikt und Sitzungsablauf, 320
bis 1440 px. Auf der Vercel-Vorschau: alle Seiten, Postfach ohne Anmeldung
gesperrt, Formular meldet fehlenden Speicher und nimmt den E-Mail-Weg.

Noch nicht geprüft, weil dafür etwas fehlt: echter Upstash-Speicher, Versand über
Resend, Speichern im Admin auf Vercel mit dem neuen Editor.

## Demo seit dem 29. Dezember 2026

Entscheidung des Betreibers: Die Seite ist eine Demo für Fotografinnen und heißt
„Soul Portraits One". Name, Porträt und Adresse der früher gezeigten Fotografin sind
aus Website und Doku entfernt; sie stehen nur noch in der Git-Historie und im Namen
des Repos. Eine Zusammenarbeit ist später möglich, dann als eigene Kopie
(`RESELLER.md`).

- Demo-Modus an: Hinweis oben, Probierverwaltung `/admin?demo`, Anfragen bleiben im
  Browser. **Upstash ist hier deshalb nicht nötig.**
- Beispielanfragen in `src/_data/beispielanfragen.json`, alle erfunden.
- Kopien für echte Kundinnen: zuerst den Demo-Hinweis leeren, sonst kommt keine
  Anfrage an. Die Startliste im Admin erinnert daran.

## Offen

1. **Upstash und Resend** erst beim ersten echten Kundenprojekt, dort dann vom
   Absenden bis zum Löschen prüfen.
2. **Speichern in der echten Verwaltung** auf Vercel mit dem neuen Editor testen.
3. **Repo umbenennen?** Der Name des Repos enthält noch den früheren Namen. GitHub
   leitet alte Adressen weiter, danach die Verbindung in Vercel prüfen.

## Für die nächste Sitzung

- Die Geschichte und die DNA in `PRODUCT.md` sind aus den vorhandenen Texten
  abgeleitet. Mit echten Kundenworten nachschärfen.
- Bestehende Kundenkopien bekommen den Umbau nicht von selbst. `site.json` hat
  neue Schlüssel (`studio` ersetzt `raum`, `anfrage`, `formate`, getrennte
  Rechtstexte), eine Übernahme braucht also eine Umstellung der Inhalte.
