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
- `style.css` – stil/CRT/responsivitet
- `data.js` – banor, items, quests, achievements
- `progression.js` – save, progression, loot, crafting, settings
- `game.js` – spelmotor, fysik, AI/fiender, rendering
- `MEGA_PLAN.md` – plan och genomförande
- `REQUIREMENTS.md` – krav/deploy

## Deploy (Render Static Site)
- Root Directory: `arkanoid`
- Build Command: *(tom)*
- Publish Directory: `.`

## Deploy (Netlify Static Site)
- Dra mappen `arkanoid` till [netlify.com/drop](https://netlify.com/drop) eller wählen Sie **New Site → Deploy from Git**.
- **Build Command**: *(tom)*
- **Publish Directory**: `.`

## Inga externa build-dependencies
Projektet använder inga npm-beroenden för runtime.