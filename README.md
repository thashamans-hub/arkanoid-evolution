# Arkanoid Evolution

En proffsig, webbaserad Arkanoid-klon inspirerad av klassiska arkadspel – byggd som en statisk HTML5 Canvas-app utan build-steg.

> Fristående fan-/demo-projekt. Inga upphovsrättsskyddade originalassets används.

## Highlights

- **Kampanj**: 32 banor, 8 världar, bossar, stjärnor (1–3), story/map-noder.
- **Modes**: Kampanj, Endless/Void, **Daily Challenge** (seedad), **Boss Rush**.
- **Progression**: XP, nivå, coins, quests (aktiva/dagliga/veckans), achievements.
- **Loot & Items**: Common/Rare/Epic/Legendary/Mythic, 3 utrustningsslots, set-bonus.
- **Crafting**: smält items till material och crafta nya.
- **Kosmetik**: upplåsbara paddelskins.
- **Powerups**: W, M, S, L, F, C, P (Pierce), B (Fireball), T (Magnet), H (Shield), X (2X Score).
- **QoL**: ljud/musik, CRT, reduced motion, export/import save, lokal leaderboard, mobilkontroller, pausmeny, HUD-effekter.

## Kontroll

- **Mus / Touch / ← → / A D**: flytta paddel
- **Space / klick / LAUNCH**: skjut boll / laser
- **P**: pausa (resume/restart/quit)
- **Mobil**: on-screen knappar

## Kör lokalt

```bash
cd arkanoid
npx serve .
# eller
python -m http.server 8080
```

Öppna sedan `http://localhost:8080`.

## Deploy på Render (Static Site)

1. Pusha repot till GitHub.
2. Render → **New** → **Static Site**.
3. Inställningar:
   - **Root Directory**: `arkanoid`
   - **Build Command**: *(tomt)*
   - **Publish Directory**: `.`
4. Deploy.

Blueprint finns i `render.yaml`.

## Projektstruktur

- `index.html` – UI
- `style.css` – stil/CRT/responsivitet
- `data.js` – banor, items, quests, achievements
- `progression.js` – save, progression, loot, crafting, settings
- `game.js` – spelmotor, fysik, AI/fiender, rendering
- `MEGA_PLAN.md` – plan och genomförande
- `REQUIREMENTS.md` – krav/deploy

## Save-data

Sparas i `localStorage`. Export/import finns i **Stats & Settings**.