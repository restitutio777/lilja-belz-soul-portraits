# Übergabe

Stand: Umbau vom 28./29. Dezember 2026, Branch `claude/wonderful-babbage-jr6c8p`,
Entwurfs-PR #36. Ältere Übergaben stehen in der Git-Historie dieser Datei.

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

## Offen, braucht den Betreiber

1. **Speicher verbinden** (Upstash, `BACKEND.md`, „Anfragen"). Erst damit wird die
   Nachfrage zählbar. Optional Resend für E-Mails.
2. **Eigene Bilder.** Alle sechs sind Stockfotos und auf der Seite als Beispiele
   gekennzeichnet. Das Bild unter Über mich ist zudem sehr klein.
3. **Impressum und Datenschutz** ausfüllen und prüfen lassen.
4. **Schriftlizenz Acheria** kaufen oder auf Fraunces wechseln (`CLAUDE.md`, Fonts).
5. **E-Mail-Adresse:** `hallo@liljabelz.de` gegen den Namen „Lilia" prüfen.
6. **Neue Antwort bestätigen:** „Wer bekommt meine Bilder zu sehen?" verspricht,
   dass Bilder nur mit Zustimmung gezeigt werden.
7. **Preise und Stimmen**, beides nur echt. Die Bereiche erscheinen, sobald etwas
   eingetragen ist.
8. **Schwelle fürs Studio** festlegen (`STUDIO.md`, Phase 1).
9. **Eigene Domain**, danach `meta.site_url` im Admin.

## Für die nächste Sitzung

- Die Geschichte und die DNA in `PRODUCT.md` sind aus den vorhandenen Texten
  abgeleitet. Mit echten Kundenworten nachschärfen.
- Bestehende Kundenkopien bekommen den Umbau nicht von selbst. `site.json` hat
  neue Schlüssel (`studio` ersetzt `raum`, `anfrage`, `formate`, getrennte
  Rechtstexte), eine Übernahme braucht also eine Umstellung der Inhalte.
