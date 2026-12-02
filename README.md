# Arkanoid Evolution

En proffsig, webbaserad Arkanoid-klon inspirerad av klassiska arkadspel – byggd som en statisk HTML5 Canvas-app utan build-steg.

> Fristående fan-/demo-projekt. Inga upphovsrättsskyddade originalassets används.

## Highlights

- **Kampanj**: 32 banor, 8 världar, bossar, stjärnor (1–3), story/map-noder.
- **Endless / Void Mode**: procedurgenererade vågor, skalande svårighet, lokala rekord.
- **Daily Challenge**: Seedad utmaning per dag, engångsbelöning.
- **Boss Rush**: Möt bossarna i raden. Få loot och ära.
- **Progression**: XP, nivå, quests (aktiva/dagliga/veckans), achievements.
- **Loot & Items**: Common, Rare, Epic, Legendary, Mythic, 3 utrustningsslots, set-bonus.
- **Crafting**: Smält items till material och crafta nya.
- **Kosmetik**: Upplåsbara paddelskins.
- **Powerups**: W, M, S, L, F (Laser), T (Magnet), C (Pierce), X (2X Score).
- **QoL**: ljud/musik, CRT-toggle, reduced motion, export/import save, lokal leaderboard, mobilkontroller, pausmeny, HUD-effekter.
- **Save-system**: 3 spelslots med separat progression.
- **Pussel-läge**: Pre-set utmaningar med unika mål.

## Kontroll

- **Mus / Touch / ← → / A D**: flytta paddel
- **Space / klick / LAUNCH**: skjut boll / laser
- **P**: pausa (öppnar meny: Fortsätt, Starta om, Avsluta)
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

1. Gå till [Render](https://dashboard.render.com/) och skapa ny **Static Site**.
2. Välj repo: `thashamans-hub/arkanoid-evolution`.
3. **Build Command**: *(tom)*
4. **Publish Directory**: `.`
5. Klicka **Create Static Site**.

Din länk blir: `https://arkanoid-evolution.onrender.com`

## Deploy på Netlify

1. Gå till [netlify.com/drop](https://netlify.com/drop) eller **[New Site → Deploy from Git](https://app.netlify.com/drop)**.
2. Dra mappen `arkanoid/` och släpp på sidan.
3. Eller: **New Site → Deploy from Git** → Välj repo: `thashamans-hub/arkanoid-evolution`.
4. **Build Command**: *(tom)*
5. **Publish Directory**: `.`
6. Deployera.

Din länk blir: `https://arkanoid-evolution.netlify.app` (eller `gaggo-projects.netlify.app` om du delar platsen).

## Projektstruktur

- `index.html` – UI
- `style.css` – stil/CRT/responsivitet
- `data.js` – banor, items, quests, achievements
- `progression.js` – save, progression, loot, crafting, settings
- `game.js` – spelmotor, fysik, rendering
- `MEGA_PLAN.md` – plan och genomförande
- `REQUIREMENTS.md` – krav/deploy

## Save-data

Sparas i `localStorage`. 3 profiler finns tillgängliga. Export/import finns i meny.
