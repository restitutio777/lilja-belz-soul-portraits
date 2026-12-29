# STUDIO.md: vom Vorstellen zum eigenen Raum

Der Fahrplan für das Studio. Im Moment gibt es keinen festen Raum. Die Website
stellt das Angebot vor und misst, ob und wo Menschen es wollen. Trägt sich das,
wird daraus Schritt für Schritt ein Studio, ohne dass die Website neu gebaut
werden muss.

## Drei Phasen, ein Schalter

Im Admin unter **Studio** steht die Phase (`studio.phase` in `site.json`). Sie
ändert Startbereich, Abschnitt Studio, Fußzeile und die Google-Daten zugleich.

| Phase | Wann | Was die Website zeigt |
| --- | --- | --- |
| `vorstellung` | heute | „Begegnungen nach Absprache". Fragt, wo der Raum entstehen soll |
| `geplant` | Mietvertrag unterschrieben | Stadt und Eröffnung. Interessierte lassen sich benachrichtigen |
| `offen` | erster Tag im Studio | Adresse, Zeiten, Anfahrt, Route. Adresse auch für Google |

Eine Adresse erscheint erst in `offen`, auch wenn sie vorher schon eingetragen
ist. Die Felder lassen sich also in Ruhe vorbereiten.

## Phase 1: Vorstellung

Was gemessen wird, steht im Admin unter **Übersicht**:

- **Anfragen je Woche:** Gibt es Nachfrage, und bleibt sie?
- **Woher sie kommen:** In welcher Stadt lohnt ein Raum?
- **Wo sie fotografiert werden möchten:** Wollen sie überhaupt einen Raum, oder
  lieber draußen und zu Hause?
- **Was sie herführt, wann es passt:** Welches Angebot trägt, wie eilig ist es?
- **Warten auf ein Studio:** die Studio-Liste, mit Ort und E-Mail.

Voraussetzung ist ein verbundener Speicher (siehe `BACKEND.md`, „Anfragen").
Ohne ihn kommen Anfragen als E-Mail, und es lässt sich nichts zählen.

**Bevor die Zahlen etwas sagen**, die Schwelle selbst festlegen und hier
eintragen, damit die Entscheidung später nicht nach Gefühl fällt:

- Ab wie vielen Anfragen im Monat, wie viele Monate in Folge? `[offen]`
- Wie viele davon müssen gebucht haben? `[offen]`
- Was darf der Raum im Monat kosten, und wie viele Begegnungen decken das? `[offen]`

Ein günstiger Zwischenschritt ist ein Raum auf Zeit: ein Tag pro Woche zur
Miete. Dafür bleibt die Phase `vorstellung`, nur der Satz „Stand der Dinge" im
Admin ändert sich.

## Phase 2: Geplant

1. Admin, Studio: Phase „Geplant", Stadt und Eröffnung eintragen.
2. „Stand der Dinge" prüfen.
3. Eigene Fotos vom Raum, sobald es sie gibt, auch von der Baustelle.
4. Rahmen, Zeile „Ort": anpassen.

## Phase 3: Offen

1. Admin, Studio: Phase „Offen", Straße, Postleitzahl, Zeiten und Anfahrt.
2. Anfrage-Formular, Frage 2: aus „In einem ruhigen Raum" wird „Im Studio".
3. Rahmen, Zeile „Ort", und die passenden Fragen anpassen.
4. Impressum: neue Anschrift.
5. Studio-Liste anschreiben (Anfragen, Studio-Liste, „Als Tabelle sichern").
   Versprochen ist genau eine Nachricht. Danach die Einträge löschen.
6. Google-Unternehmensprofil mit derselben Adresse anlegen.

## Wer das Studio führt

Marke, Name, Rolle, Logo, E-Mail und Telefon stehen im Admin unter **Marke**.
Im Code steht kein Name. Übernimmt jemand anderes das Studio oder bekommt es
einen eigenen Namen, reicht es, Marke, Über mich und Rechtliches zu ändern und
`tools/build-og-image.py` (Vorschaukarte) sowie das Favicon anzupassen.

Für ein zweites, unabhängiges Studio gibt es den Weg über die Vorlage:
`RESELLER.md`.
