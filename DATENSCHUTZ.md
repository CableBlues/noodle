# Datenschutz- und Sicherheitsübersicht (Noodle Studio)

Stand: 3.12.2026 (ergänzt am selben Tag um Feedback-Formular, weitere Standortdienste und OCR). Diese Übersicht beschreibt, was im Quellcode belegt ist. Sie ist keine Rechtsberatung.

## Grundprinzip
Noodle Studio ist eine Local-first-App: Aufgaben, Notizen, Einstellungen und Statistik liegen im Browser des Geräts (localStorage/IndexedDB). Ohne Anmeldung verlassen diese Inhalte das Gerät nicht.

## Optionale Cloud-Synchronisation und Räume (Supabase)
- Nur nach Anmeldung. Gespeichert werden der Spielstand (Tabelle `flow_sync`) und Raum-Mitgliedschaften (`room_members`).
- Zugriff ist über Row-Level-Security auf das eigene Konto beziehungsweise auf Räume begrenzt (`supabase-policies.sql`). Räume werden über einen zufälligen Raumcode betreten.
- Optionale Ende-zu-Ende-Verschlüsselung: PBKDF2-SHA256 (600.000 Iterationen) + AES-GCM 256 Bit. Die Passphrase bleibt im Tab (sessionStorage) und wird nicht übertragen. Wer die Passphrase vergisst, kann die verschlüsselten Daten nicht wiederherstellen.
- Konto löschen: Funktion `delete_own_account` entfernt das Konto samt Cloud-Daten (muss im Supabase-SQL-Editor eingerichtet sein).
- Im öffentlichen Client steht nur der anon-Schlüssel; der Schutz liegt in den RLS-Regeln.

## Externe Verbindungen (je nach genutzter Funktion)
| Funktion | Dienst | Hinweis |
| --- | --- | --- |
| Wetter | api.open-meteo.com, geocoding-api.open-meteo.com | Ortsname/Koordinaten werden gesendet |
| Standort-Name | nominatim.openstreetmap.org und api-bdc.net (Koordinaten), ipwho.is und freeipapi.com (Rückfall über die IP-Adresse) | nur bei Standortermittlung |
| Feedback-Formular | formsubmit.co | Nur was du selbst eintippst (Nachricht, Kontakt, Zeit) geht an den Entwickler per E-Mail. Keine App-Daten. |
| Handschrift-Erkennung (OCR) | Skript von cdn.jsdelivr.net (Tesseract) | wird erst beim Start der Funktion geladen |
| Nachrichten | RSS-Quellen verschiedener Medien, teils über api.rss2json.com | Abruf durch den Browser |
| Radio | Stream-Server der Sender, Verzeichnis radio-browser.info | Abspielen verbindet dich mit dem Sender |
| Musik/Video | Spotify, YouTube (eingebettete Frames) | nur bei Nutzung |
| Statistik | Umami Cloud (cloud.umami.is) | siehe unten |
| Releases | api.github.com | Versionsinformationen |

## Anonyme Nutzungsstatistik (Umami)
- Wird nur auf *.github.io geladen, nicht lokal.
- Nicht geladen bei Do-Not-Track, Global Privacy Control oder Opt-out in den Einstellungen (`noodle_analytics_optout`, `umami.disabled`).

## Content-Security-Policy
Die CSP erlaubt `unsafe-inline` für Skripte und Stile und `connect-src https: wss:`. Grund: Inline-Handler in der Oberfläche und frei wählbare Radio-/Nachrichtenquellen. Eine strengere CSP wurde bewusst nicht umgesetzt, weil sie bestehende Funktionen brechen würde.

## Prüfskript
`node scripts/audit-innerhtml.cjs` listet Stellen, an denen `innerHTML` mit `${…}` aufgebaut wird, als **Prüfkandidaten** (Heuristik, keine bewiesenen Lücken). Nutzereingaben werden über `escapeHtml` abgesichert.


## Einwilligung beim ersten Start (neu)

Beim ersten Öffnen zeigt Noodle ein Fenster mit **Wetter & Standort**, **Nachrichten** und **Anonymer Statistik**
(alle vorausgewählt; Knöpfe „Alles erlauben“, „Auswahl speichern“, „Nichts erlauben“). Bis zur Antwort werden
keine dieser Dienste kontaktiert. **Radio/Musik-Streams, Cloud-Sync, Texterkennung (jsDelivr) und Feedback (formsubmit.co)**
werden einmalig beim ersten Gebrauch gefragt. Die Auswahl liegt lokal (`noodle_consent_v1`) und ist in den Optionen unter
„Datenschutz-Auswahl ändern“ wieder änderbar. Die Durchsetzung erfolgt zentral in `app-consent.js` (fetch-Wächter).
Bestandsnutzer mit Cloud-Anmeldung gelten für Sync als bereits einverstanden. Nicht erfasst vom Wächter sind
WebSocket-Verbindungen (Sync-Echtzeit) und eingebettete Spotify/YouTube-Player; diese werden über die Fragen „Cloud-Sync“
bzw. „Radio & Musik“ abgesichert.
