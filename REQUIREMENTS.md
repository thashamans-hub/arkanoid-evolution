# Requirements – Arkanoid Evolution

## Runtime
- Modern webbläsare med HTML5 Canvas, ES6+, localStorage och Web Audio.
- Ingen backend krävs (statisk sajt).

## Lokal utveckling
- Node.js 18+ (för `node --check` och enkel lokal server), eller
- Python 3 (för `python -m http.server`), eller
- valfri statisk filserver (`npx serve .`).

## Projektstruktur
- `index.html` – UI
- `style.css` – styling
- `data.js` – speldata
- `progression.js` – save/progression/quests/items
- `game.js` – spelmotor

## Deploy (Render Static Site)
- Root Directory: `arkanoid`
- Build Command: *(tom)*
- Publish Directory: `.`

## Ingen extern build/dependency
Projektet använder inga npm-beroenden för runtime.