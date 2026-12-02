# T1T MUSIC

Zuhause des Musikprojekts T1T MUSIC von Thomas Malyska, Deggendorf.

Mobile-first, installierbar als PWA, auf Deutsch. Keine Konten, keine Zahlungen, kein Tracking.

## Lokal starten

```bash
npm install
npm run dev
```

Produktionsbuild:

```bash
npm run build
npm start
```

## Stück hinzufügen

Alles liegt in [`src/data/tracks.json`](src/data/tracks.json). Ein Eintrag reicht.

1. Audiodatei nach `public/audio/` legen, zum Beispiel `public/audio/neues-stueck.mp3`.
2. Cover optional nach `public/brand/` legen (SVG oder JPG).
3. In `tracks.json` ein Objekt anfügen:

```json
{
  "id": "neues-stueck",
  "title": "Titel",
  "artist": "T1T CORE MUSIC",
  "audio": "/audio/neues-stueck.mp3",
  "cover": "/brand/t1t-core-music-square.jpg",
  "duration": 180,
  "available": true
}
```

`duration` ist die Länge in Sekunden. Der Player ersetzt sie durch die echte Länge, sobald die Datei geladen ist.

Stück ohne Datei, mit Hinweis:

```json
{
  "id": "arbeitstitel",
  "title": "Arbeitstitel",
  "artist": "T1T CORE MUSIC",
  "audio": null,
  "cover": "/brand/t1t-core-music-square.jpg",
  "duration": null,
  "available": false,
  "note": "bald verfügbar",
  "externalUrl": "https://example.com/vorschau"
}
```

Reihenfolge in der Datei ist die Reihenfolge in der Liste und im Player (vor / zurück).

## Bedienung

Play, Pause, Zeitleiste, vor und zurück. Auf dem Sperrbildschirm steuert die Media Session API das Stück, soweit Safari das hergibt. Die Wiedergabe läuft über ein normales Audio-Element, damit sie auf dem iPhone im Hintergrund weiterlaufen kann.

Hell und Dunkel stehen oben rechts. Ohne eigene Wahl folgt die App der Systemeinstellung.

## Lyrics

Texte liegen in [`src/data/lyrics.json`](src/data/lyrics.json), Schlüssel ist die `id` aus `tracks.json`. Zeiten sind Sekunden ab Start. Fehlt ein Eintrag, zeigt der Player „Lyrics folgen“.

```json
{
  "signal-schlaegt-rauschen": [
    { "t": 0.0, "text": "Erste Zeile" },
    { "t": 8.4, "text": "Nächste Zeile" }
  ]
}
```

Im Player öffnet „Text“ die Ansicht. Die Zeile zur aktuellen Zeit wird hervorgehoben.

## Offline

„Sichern“ legt das Stück im Cache der App ab. Danach steht „Offline“ am Stück, und es spielt auch ohne Netz, sobald die Seite einmal geladen war. „Entfernen“ löscht die Kopie.

## Fanpost

Das Formular öffnet eine E-Mail an info@fotomek.de. Es speichert nichts.
