# Klartext Tone Crafter

Ich möchte ein Web App erstellen , die App soll mir eingegebene Texte neu formulieren, Auswahl zwischen Nachricht oder E Mail, Empfänger, Betreff, Nachricht, der eingegebene Text soll unter bestimmten Auswahl Möglichkeit neu formuliert werden: kurz, lang, Höflichkeitsformel, persönlich, liebevoll, amtlich….., Frage nach ob emoli hinzugefügt werden soll, ermögliche das kopieren der Nachricht, bei e Mail kopiere Empfänger Betreff und Nachricht zeperat. 3 Varianten generieren. Im Nachrichten-Modus Betreff und E-Mail-Empfänger ausblenden. Beim Empfänger Frau oder Herr auswählbar machen. Schnelle Auswahl zwischen Du und Sie ergänzen, damit die Ansprache in allen drei Varianten passt. Für mobile Nutzung optimieren.

### Locked
- **Modi-Umschalter**: Wechsel zwischen 'E-Mail' und 'Nachricht'.
- **E-Mail-Modus**:
  - Empfängerzeile: Anrede [Frau | Herr | Ohne], Namensfeld (z. B. 'Müller') und E-Mail-Adressfeld.
  - Anredeform: Umschalter [Du | Sie].
  - Betreff-Eingabefeld (optional mit automatischem Betreff-Vorschlag der KI).
  - Mehrzeiliges Textfeld für Inhalt / Stichpunkte.
  - Tonalitäten als Chips: Kurz & Prägnant, Ausführlich / Lang, Formell / Höflich, Persönlich, Liebevoll, Amtlich / Behörde.
  - Emoji-Option: Toggle für Emojis hinzufügen (Ja / Nein).
  - Ergebnis: Immer 3 unterschiedliche Varianten zur Auswahl (per Tabs oder Karten).
  - Kopier-Aktionen: Getrennte Kopier-Buttons für [Empfänger kopieren], [Betreff kopieren], [Nachricht kopieren] sowie [Alles kopieren] mit gut sichtbarem Feedback (z. B. Häkchen / 'Kopiert!').
- **Nachrichten-Modus**:
  - Schlankes Layout ohne Betreff und ohne E-Mail-Adresse.
  - Textfeld für den Rohtext / die Nachricht.
  - Tonalitäts-Auswahl, Du/Sie-Umschalter und Emoji-Schalter.
  - 3 Varianten mit Ein-Klick-Button zum Kopieren des fertigen Nachrichtentextes.
- **Mobile Optimierung**:
  - Voll responsiv für Smartphone-Bildschirme (Touch-Ziele mindestens 44px, klare Stapelung von Eingabe und Varianten-Vorschau, leicht erreichbare Kopier-Tasten).

### Open
- **Design & Look**: Modernes, klares, professionelles UI mit Tailwind und shadcn/ui. Freundliche Typografie, dezente Kontraste und klare visuelle Hierarchie.
- **KI-Logik & Formulierung**: Hochwertige deutsche Neuformulierung mit spürbaren Stilunterschieden zwischen den 3 Varianten. Exakte Berücksichtigung von Frau/Herr und Du/Sie in der Anredeformel.
- **Zusatzfunktionen**: Zeichenzähler, 'Eingabe leeren'-Button, und Kopier-Erfolgs-Animation.

build a real working app, not a clickable prototype; the screen files show layout, content and look (a wireframe's, structure only) and are never code to copy. The screens are the moments the user designed, not the whole product. Before building, walk through each flow as its user would and design what the pictures leave out, as a product designer would for this product: the steps a flow needs to finish and how the app responds to what the user does, including the moments its users will actually run into, like waiting on something or finding nothing yet. Add nothing a user of this product would never meet, and keep an app the user wants simple, simple. Never leave a step the product's core flows need as "coming soon", unless the brief says the user chose to. Where such a step needs an outside service, build every part up to it and say in your reply what's left to connect. Fill product gaps only, never a look the design set: an added step reuses the UI kit's tokens, chrome and parts and the nearest designed screen's layout, with no new visual direction. Look at every screen's picture before writing code. Build and check each screen at the canvas it was drawn at: phone 393×764, tablet landscape 1133×744, tablet portrait 744×1133, desktop 1280×832. After building, screenshot the app at those sizes and states, compare each finished screen with its picture, and fix every visual difference you didn't choose; check a wireframe's screen against its structure, never its grey look. End your reply with "Changed from the mockups": each deliberate change and why, and "Added beyond the mockups": each step, state or interaction you built that no screen shows.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://klartext-tone-crafter.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/e6290e63-c4ea-45e9-8471-7da6ce993096).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
