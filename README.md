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
- **Permanent progression**: Uppgraderingar som bevaras över save-slots (större paddel från start, extra liv, poängmultiplicator).
- **Poängmultiplikatorer**: Permanenta multiplier-uppgradering som adderas till varje poäng-session.
- **Utmaningskort (Challenge Cards)**: 3 mål per bana som ger permanenta belöningar när de fullföljs.
- **Variabla brickor**: 6 olika brickatyper med unika beteenden (flyttande, exploderande, healing, genomtränglig, styv).
- **Focus-meter**: Resurshantering som långsammare bollen och strategiska drag när den är aktiv.
- **Powerup-kombos**: Samlar man 2 olika powerups triggers en temporär synergieffekt.
- **Boss Phase Progression**: Bossen har 3 faser - Phase 1 (single shot), Phase 2 (spread/guld glow), Phase 3 (triple shot + charged, röd plasma).
- **Dynamic Endless Difficulty**: Bollhastighet och boss-Hp skalar med Void Wave + personligt rekord (bestWave).
- **Ball Trail**: Partikelförekomst med hastighetsbaserad fade.
- **Achievement → Quest Chain**: Nya achievements lanskar uppmaningar till nya quests.

## Kontroll

- **Mus / Touch / ← → / A D**: flytta paddel
- **Space / klick / LAUNCH**: skjut boll / laser
- **P**: pausa (öppnar meny: Fortsätt, Starta om, Avsluta)
- **C**: Focus (om aktiv) – långsammare boll, använder focus-meter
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
- `data.js` – banor, items, quests, achievements, brick types, unlockables
- `progression.js` – save, progression, loot, crafting, settings, permanent progression
- `game.js` – spelmotor, fysik, AI/fiender, rendering
- `MEGA_PLAN.md` – plan och genomförande
- `REQUIREMENTS.md` – krav/deploy

## Save-data

Sparas i `localStorage`. 3 profiler finns tillgängliga. Export/import finns i meny.

## Permanent progression-system

Progressiva upgrades som lagras i localStorage och gäller för alla save-slots:

- **paddleStartSize**: 1=normal, 2=större från start
- **extraStartLives**: Antal extra liv vid ny game
- **focusChance**: Chans % för focus-powerup att droppa
- **permanentMultiplier**: Permanent poäng-multiplikator (standard 1.0)
- **unlockedPaddles**: Namn på låsta paddlar
- **unlockedBalls**: Namn på låtta bollar
- **unlockedEffects**: Namn på låsta visuelle effekter

## Utmaningskort (Challenge Cards)

Varje bana har 3 utmaningarna som kan uppfyllas under spelets gång:

- "Bryt ingen bricka med mindre än 3 träffar"
- "Fånga 3 power-ups"
- "Klarar banan utan att förlora liv"

Fullfölj en utmaning → permanent bonus (+5% score multiplier permanent).

## Permanent Score Multiplier

Den permanenta multipliern adderas till varje poäng-session:

```
const mult = Math.max(1, 1 + Math.floor(combo / 4) * 0.25) * (1 + (fx.scoreBoost || 0)) * permanentScoreMultiplier * scoreMult;
```

Multipliern visas i HUD:en som "×X.X Multi" och ökar genom att:

- Uppgradera permanentMultiplier via permanent progression-systemet
- Följa challenge cards för permanenta belöningar
- Uppnå specifika mål under spelet