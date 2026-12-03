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
- `data.js` – banor, items, quests, achievements, brick types, unlockables
- `progression.js` – save, progression, loot, crafting, settings, permanent progression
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

## Spelfunktioner och krav

### Permanent progression-system
- Uppgrades lagras i `localStorage` och gäller för alla save-slots
- Uppdateras automatiskt när nya mål uppnås
- Påverkar startvillkor och poängberäkning

### Poängmultiplikatorer
- `permanentScoreMultiplier` multiplicerar varje poäng-session
- Startvärde: 1.0
- Ökas genom permanent progression-uppgradering och challenge card-belöningar
- Visas i HUD:en som "×X.X Multi"

### Variabla brickor (6 typer)
- **Vanlig** – hp 1, poäng 10
- **Flyttande** – rör sig horisontellt, hp 1, poäng 15
- **Exploderande** – spränger när den förstörs, hp 1, poäng 20
- **Healing** – återställer focus-meter vid destruction, hp 1, poäng 10
- **Genomtränglig** – bollen passerar genom men ger pierce-count, hp 1, poäng 12
- **Styv** – ger extra poäng vid träff (1.5x), hp 2, poäng 25

### Focus-meter
- Resurs som långsammare bollen och möjliggör strategiska drag
- Laddas genom healing-brickor eller powerups
- Tör långsamt över tid när den inte används
- Aktiveras via tangent C (om tillgänglig)

### Challenge Cards (3 mål per bana)
- Visas i stats-vy under spelsession
- Fullfölj en för permanent +5% score multiplier
- Varje fullföljd utmaning ger toast-meddelande

### Save-system
- 3 spelslots (Slot 1-3) med separat progression
- Varje slot har sin own world-framsteg, highscore och statistik
- Export/import funktioner finns i meny

### Unlockable content
- 5 paddlar att låsa upp (Standard, Stålpaddel, Laserpaddel, Bredare, Flampaddel)
- 4 bollar att låsa upp (Standard, Snabnboll, Långsamboll, Genomträngningsboll)
- 3 visuella effekter (Ingen, Spår-effekt, Glöde)
- Låsas via: slutföra 10 challenge cards, nå viss poäng, etc.

### Uppgradera systemet
- Uppgrades köps med coins i shoppan
- Varje upgrade har flera nivåer med stigande kostnad
- Vissa uppgrades påverkar permanent progression och score multiplier
## Senaste iterationer (status)

### Boss Phase Progression
- Bossen har 3 faser baserat på HP: Phase 1 (single shot), Phase 2 (spread shots + guld glow), Phase 3 (triple shot + charged shot + rod plasma glow).
- Phase 3 ar snabbare och mer aggressiv.

### Dynamic Endless Difficulty
- Bollhastighet skalar med 1 + (min(wave,25)/25)*0.4 + max(0, bestWave-5)*0.04.
- Boss-Hp skalar med samma factor i endless mode.
- Stats sparas i save.endless (bestWave, bestScore).

### Ball Trail
- Bollar lagar ljusspår (trail) med livslängd 0.28s och hastighetsbaserad alpha.

### Achievement -> Quest Chain
- Nya achievements kan lansa quests via ACHIEVEMENT_QUEST_TEMPLATES.
- Quest-typer: bossesCleared, mythicFinds, maxCombo etc.

### Shop Tier 2+ Upgrades
- shieldStart (Startskold), doubleScore (Dubbelpoang), magnetStrong (Magnetsten).

### Prestanda
- Partikel-array kapad till 400 element.

### Bugfixar (QA 2026-12-03)
- focusMeter accessorn la till (window.getFocusMeter) - fixade startkrasch.
- Combo-state deklarerade (comboFlash, comboSafePoints, lastSafePoint) - fixade runtime-krasch i update().
