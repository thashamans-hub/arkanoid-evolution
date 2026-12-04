(() => {
  'use strict';

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  const { LEVELS } = window.GameData;
  const P = window.Progression;

  const ui = {
    score: document.getElementById('score'),
    lives: document.getElementById('lives'),
    level: document.getElementById('level'),
    combo: document.getElementById('combo'),
    overlay: document.getElementById('overlay'),
    overlayKicker: document.getElementById('overlayKicker'),
    overlayTitle: document.getElementById('overlayTitle'),
    overlayText: document.getElementById('overlayText'),
    overlayRewards: document.getElementById('overlayRewards'),
    startBtn: document.getElementById('startBtn'),
    resumeBtn: document.getElementById('resumeBtn'),
    restartBtn: document.getElementById('restartBtn'),
    quitBtn: document.getElementById('quitBtn'),
    soundBtn: document.getElementById('soundBtn'),
    musicBtn: document.getElementById('musicBtn'),
  };

  const PADDLE_BASE_W = 112;
  const PADDLE_H = 16;
  const PADDLE_Y = H - 42;
  const BALL_R = 8;
  const BASE_BALL_SPEED = 430;
  const MAX_BOUNCE_ANGLE = (70 * Math.PI) / 180;

  const COLORS = {
    1: { fill: '#58d8ff', stroke: '#c8f4ff' },
    2: { fill: '#8cff7a', stroke: '#dfffd8' },
    3: { fill: '#ffcc5c', stroke: '#fff0c2' },
    4: { fill: '#ff6f91', stroke: '#ffd2dd' },
    5: { fill: '#b388ff', stroke: '#e3d4ff' },
    silver: { fill: '#aeb9cc', stroke: '#eef3ff' },
    gold: { fill: '#d4a017', stroke: '#fff1a8' },
    explosive: { fill: '#ff5f6d', stroke: '#ffd0d4' },
  };

  const POWERUPS = {
    W: { color: '#53d7ff', label: 'W', name: 'Bred paddel' },
    M: { color: '#8cff7a', label: 'M', name: 'Multi-boll' },
    S: { color: '#ffcc5c', label: 'S', name: 'Långsam boll' },
    L: { color: '#ff6fb7', label: 'L', name: 'Extra liv' },
    F: { color: '#ff5f6d', label: 'F', name: 'Laser' },
    C: { color: '#b388ff', label: 'C', name: 'Klibb' },
    P: { color: '#d59cff', label: 'P', name: 'Pierce' },
    B: { color: '#ffb347', label: 'B', name: 'Fireball' },
    T: { color: '#7affc7', label: 'T', name: 'Magnet' },
    H: { color: '#7fe7ff', label: 'H', name: 'Sköld' },
    X: { color: '#ffe06b', label: '2X', name: 'Dubbel poäng' },
  };

  let state = 'menu';
  let mode = 'campaign';
  let score = 0;
  let lives = 3;
  let levelIndex = 0;
  let selectedLevelIndex = 0;
  let campaignContinue = false;
  let endlessWave = 1;
  let soundEnabled = true;
  let lastTime = 0;
  let focusMeter = 0;
  let maxFocus = 300;
  let isFocused = false;
  let paddle = { x: W / 2 - PADDLE_BASE_W / 2, w: PADDLE_BASE_W, targetX: W / 2, laser: 0, catch: 0, magnet: 0 };
  let balls = [];
  let bricks = [];
  let powerUps = [];
  let particles = [];
  let ballTrail = [];
  let lasers = [];
  let hazards = [];
  let boss = null;
  let drones = [];
  let shake = 0;
  let levelClearTimer = 0;
  let launchReady = true;
  let audioCtx = null;
  let musicEnabled = false;
  let musicTimer = null;
  let musicStep = 0;
  let combo = 0;
  let comboTimer = 0;
  let comboFlash = 0;
  let comboSafePoints = [0, 0, 0];
  let lastSafePoint = 0;
  let runScore = 0;
  let runNoLifeLost = true;
  let runComboMax = 0;
  let shield = 0;
  let scoreMult = 1;
  let permanentScoreMultiplier = 1.0;
  let scoreMultTimer = 0;

  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

  function ensureAudio() {
    if (!soundEnabled) return null;
    if (!audioCtx) { const Ctx = window.AudioContext || window.webkitAudioContext; if (Ctx) audioCtx = new Ctx(); }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  }
  function beep(freq = 440, duration = 0.08, type = 'square', gain = 0.03, slide = 0) {
    const ac = ensureAudio(); if (!ac) return;
    const now = ac.currentTime; const osc = ac.createOscillator(); const g = ac.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, now);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), now + duration);
    g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(gain, now + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g).connect(ac.destination); osc.start(now); osc.stop(now + duration + 0.02);
  }
  function sfx(name) {
    if (!soundEnabled) return;
    if (name === 'brick') beep(520 + Math.random() * 120, 0.05, 'square', 0.025);
    else if (name === 'wall') beep(220, 0.04, 'triangle', 0.02);
    else if (name === 'paddle') beep(320, 0.05, 'square', 0.02, 60);
    else if (name === 'power') { beep(660, 0.08, 'sine', 0.03, 220); beep(880, 0.1, 'sine', 0.02, 180); }
    else if (name === 'life') beep(500, 0.07, 'triangle', 0.03, 300);
    else if (name === 'lose') beep(180, 0.18, 'sawtooth', 0.03, -80);
    else if (name === 'launch') beep(440, 0.07, 'square', 0.02, 160);
    else if (name === 'laser') beep(900, 0.04, 'sawtooth', 0.015, -300);
    else if (name === 'explode') { beep(120, 0.12, 'sawtooth', 0.04, -40); beep(80, 0.15, 'square', 0.02, -20); }
    else if (name === 'win') [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, 0.12, 'triangle', 0.03), i * 90));
  }

  function startMusic() {
    if (!musicEnabled || musicTimer) return;
    ensureAudio();
    const notes = [220, 262, 330, 262, 196, 247, 294, 247];
    musicTimer = setInterval(() => {
      if (!musicEnabled || !audioCtx) return;
      const f = notes[musicStep % notes.length];
      musicStep++;
      beep(f, 0.12, 'triangle', 0.008, 0);
      if (musicStep % 4 === 0) beep(f / 2, 0.18, 'sine', 0.006, 0);
    }, 240);
  }
  function stopMusic() { if (musicTimer) { clearInterval(musicTimer); musicTimer = null; } }
  function setMusic(on) { musicEnabled = on; if (on) startMusic(); else stopMusic(); }

  function updateHUD() {
    ui.score.textContent = String(score);
    ui.lives.textContent = String(lives) + (shield > 0 ? `+${shield}` : '');
    ui.level.textContent = mode === 'endless' ? `E${endlessWave}` : mode === 'daily' ? 'DAY' : mode === 'bossrush' ? `B${bossRushPos+1}` : (LEVELS[levelIndex] ? LEVELS[levelIndex].id : String(levelIndex + 1));
    const fx = [];
    if (scoreMult > 1) fx.push('2X');
    if (paddle.magnet > 0) fx.push('MAG');
    if (paddle.laser > 0) fx.push('LZR');
    const anyPierce = balls.some(b=>b.pierce>0); const anyFire = balls.some(b=>b.fire>0);
    if (anyPierce) fx.push('PRC');
    if (anyFire) fx.push('FIR');
    ui.combo.textContent = fx.length ? fx.join(' ') : `x${Math.max(1, combo)}`;
  }

  function setOverlay(show, kicker, title, text, btnText = 'Starta bana', rewards = '') {
    ui.overlay.classList.toggle('hidden', !show);
    ui.overlay.classList.toggle('show', !!show);
    ui.overlayKicker.textContent = kicker;
    ui.overlayTitle.textContent = title;
    ui.overlayText.textContent = text;
    ui.startBtn.textContent = btnText;
    ui.overlayRewards.textContent = rewards;
    ui.startBtn.hidden = false;
    if (ui.resumeBtn) ui.resumeBtn.hidden = true;
    if (ui.restartBtn) ui.restartBtn.hidden = true;
    if (ui.quitBtn) ui.quitBtn.hidden = true;
  }
  function showPauseMenu() {
    ui.overlay.classList.remove('hidden');
    ui.overlayKicker.textContent = 'PAUS';
    ui.overlayTitle.textContent = 'PAUSAD';
    ui.overlayText.textContent = 'Ta en paus. Fortsätt, starta om eller avsluta.';
    ui.overlayRewards.textContent = '';
    ui.startBtn.hidden = true;
    ui.resumeBtn.hidden = false; ui.restartBtn.hidden = false; ui.quitBtn.hidden = false;
  }
  function resumeGame() { if (state === 'paused') { state='playing'; ui.overlay.classList.add('hidden'); } }
  function restartRun() {
    ui.overlay.classList.add('hidden');
    if (mode === 'endless') startEndless();
    else if (mode === 'daily') startDaily();
    else if (mode === 'bossrush') startBossRush();
    else startLevel(selectedLevelIndex);
  }
  function quitToMenu() {
    state='menu'; campaignContinue=false;
    setOverlay(true,'KAMPANJ','ARKANOID EVOLUTION','Välj en bana i kampanjen eller starta direkt.','Starta bana');
  }

  function getEndlessDifficulty() {
    const saved = P.save && P.save();
    const bestWave = (saved && saved.endless && saved.endless.bestWave) || endlessPlayerStats.bestWave || 0;
    const diff = 1 + (Math.min(endlessWave, 25) / 25) * 0.4 + Math.max(0, bestWave - 5) * 0.04;
    return { mult: diff };
  }

  function currentBallSpeed() {
    const slow = P.getUpgradeEffect('slowBall');
    const fx = P.getItemEffects();
    let sp = BASE_BALL_SPEED * (1 - slow) * (1 + (fx.ballSpeed || 0));
    if (mode === 'endless') sp *= getEndlessDifficulty().mult;
    return sp;
  }

  function resetBall(stuck = true) {
    balls = [{
      x: paddle.x + paddle.w / 2, y: PADDLE_Y - BALL_R - 1,
      vx: 0, vy: 0, r: BALL_R, stuck, speed: currentBallSpeed(), offset: 0, pierce: 0, fire: 0,
    }];
    launchReady = stuck;
  }

  function makeEndlessLevel(wave) {
    const cols = 10;
    const rows = Math.min(8, 4 + Math.floor(wave / 2));
    const chars = ['1','2','3','4','5','S','X','G'];
    const out = [];
    for (let r = 0; r < rows; r++) {
      let row = '';
      for (let c = 0; c < cols; c++) {
        const roll = Math.random();
        const tough = Math.min(0.75, 0.35 + wave * 0.03);
        if (roll > tough) { row += '0'; continue; }
        if (wave > 3 && Math.random() < 0.08) row += 'X';
        else if (wave > 5 && Math.random() < 0.08) row += 'G';
        else if (wave > 2 && Math.random() < 0.12) row += 'S';
        else row += String(1 + ((r + c + wave) % 5));
      }
      out.push(row);
    }
    return { id: `E-${wave}`, world: 0, name: `Void Wave ${wave}`, rows: out, boss: wave % 5 === 0 };
  }

  function makeBricks(level) {
    const rows = level.rows;
    const cols = Math.max(...rows.map(r => r.length));
    const pad = 8;
    const marginX = 36;
    const top = 62;
    const gridW = W - marginX * 2;
    const bw = Math.floor((gridW - pad * (cols - 1)) / cols);
    const bh = 22;
    const out = [];
    // Rarity-order och vikter för slumpning
    const RARITY_ORDER = ['common','rare','epic','legendary','mythic'];
    const RARITY_WEIGHTS = { common: 58, rare: 25, epic: 12, legendary: 4, mythic: 1 };
    function rollRarity() {
      let total = 0;
      for (const r of Object.values(RARITY_WEIGHTS)) total += r;
      let roll = Math.random() * total;
      for (const [k, w] of Object.entries(RARITY_WEIGHTS)) { roll -= w; if (roll <= 0) return k; }
      return 'common';
    }
    for (let r = 0; r < rows.length; r++) {
      const row = rows[r];
      for (let c = 0; c < cols; c++) {
        const ch = row[c] || '0';
        if (ch === '0') continue;
        let hp = 1, type = 'normal', baseColor = COLORS[Math.min(5, (r % 5) + 1)], scoreValue = 50 + r * 10, unbreakable = false;
        // Slumpad rarity till varje tegel (Common → Mythic)
        const rarity = rollRarity();
        // Räritets-baserad färgton
        const rarityColors = {
          common:    '#9fb0c9',
          rare:      '#53d7ff',
          epic:      '#b388ff',
          legendary: '#ffcc5c',
          mythic:    '#ff5fd7'
        };
        // Lätt färgvariation baserad på rarity
        const colorIntensity = { common: 1, rare: 1.2, epic: 1.3, legendary: 1.5, mythic: 1.7 }[rarity];
        let colorFill = rarityColors[rarity];
        // Gör så att legendary/mythete tegelns har guld/rosen färg mer synlig ut
        if (rarity === 'legendary') colorFill = '#ffd700';
        else if (rarity === 'mythic') colorFill = '#a020f0';
        // Unikt ID till varje tegel
        const brickId = `brick_${r}_${c}_${rarity}`;
        // Poängjustering baserad på rarity
        const rarityMult = { common: 1, rare: 1.2, epic: 1.4, legendary: 1.7, mythic: 2.0 }[rarity];
        scoreValue = Math.floor((50 + r * 10) * rarityMult);
        if (/[1-5]/.test(ch)) { hp = Number(ch); scoreValue = Math.floor((40 + hp * 20) * rarityMult); }
        else if (ch === 'S') { hp = 2; scoreValue = Math.floor(120 * rarityMult); }
        else if (ch === 'G') { hp = 999; scoreValue = Math.floor(0 * rarityMult); unbreakable = true; }
        else if (ch === 'X') { hp = 1; type = 'explosive'; scoreValue = Math.floor(90 * rarityMult); }
        // Lagrings-data för drops
        const dropChance = { common: 0.05, rare: 0.15, epic: 0.3, legendary: 0.5, mythic: 0.7 }[rarity];
        out.push({ id: brickId, x: marginX + c * (bw + pad), y: top + r * (bh + pad), w: bw, h: bh, hp, maxHp: hp, type, color: { fill: colorFill, stroke: rarityColors[rarity] }, scoreValue, alive: true, unbreakable, rarity, dropChance });
      }
    }
    return out;
  }

  function spawnParticles(x, y, color, count = 10, brickType = 'normal') {
    const colorMap = {
      normal: color,
      explosive: '#fff',
      moving: '#53d7ff',
      healing: '#7fe7ff',
      pierce: '#b388ff',
      stubborn: '#ffcc5c'
    };
    const particleColor = colorMap[brickType] || color;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 40 + Math.random() * 180;
      const size = 2 + Math.random() * 3;
      let life;
      if (brickType === 'healing') life = 0.5 + Math.random() * 0.5;
      else if (brickType === 'stubborn') life = 0.2 + Math.random() * 0.3;
      else life = 0.35 + Math.random() * 0.45;
      particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life, max: life + 0.2, size, color: particleColor });
    }
    if (particles.length > 400) particles.splice(0, particles.length - 400);
  }

  function maybeSpawnPowerUp(brick) {
    if (brick.unbreakable || brick.type === 'silver') return;
    const fx = P.getItemEffects();
    const chance = 0.16 + P.getUpgradeEffect('luckyDrops') + (fx.dropChance || 0);
    if (Math.random() > chance) return;
    const types = ['W','M','S','L','F','C','P','B','T','H','X','W','M','S'];
    powerUps.push({ x: brick.x + brick.w / 2, y: brick.y + brick.h / 2, vy: 150, w: 28, h: 18, type: types[Math.floor(Math.random() * types.length)] });
  }

  function startLevel(idx, opts = {}) {
    ensureAudio();
    mode = 'campaign';
    const keepRun = !!opts.keepRun;
    levelIndex = clamp(idx, 0, LEVELS.length - 1);
    selectedLevelIndex = levelIndex;
    const fx = P.getItemEffects();
    if (!keepRun) {
      score = 0; runScore = 0; combo = 0; comboTimer = 0; runComboMax = 0; runNoLifeLost = true;
      lives = 3 + P.getUpgradeEffect('startLives') + (fx.startLives || 0);
    }
    campaignContinue = false;
    paddle.w = PADDLE_BASE_W + P.getUpgradeEffect('paddleSize') + (fx.paddleWidth || 0);
    paddle.laser = 0; paddle.catch = 0; paddle.magnet = 0;
    const ush = P.getUpgradeEffect('shieldStart');
    shield = Math.max(shield, fx.shield || 0, ush || 0);
    loadLevel();
    state = 'playing';
    if (!keepRun) P.onGameStart();
    setOverlay(false, '', '', '');
    updateHUD();
  }

  function startEndless() {
    ensureAudio();
    mode = 'endless';
    endlessWave = 1;
    const fx = P.getItemEffects();
    score = 0; runScore = 0; combo = 0; comboTimer = 0; runComboMax = 0; runNoLifeLost = true;
    lives = 3 + P.getUpgradeEffect('startLives') + (fx.startLives || 0);
    campaignContinue = false;
    paddle.w = PADDLE_BASE_W + P.getUpgradeEffect('paddleSize') + (fx.paddleWidth || 0);
    paddle.laser = 0; paddle.catch = 0; paddle.magnet = 0;
    shield = fx.shield || 0;
    scoreMult = 1; scoreMultTimer = 0;
    // Dynamic difficulty tracking
    endlessPlayerStats = { bestWave: (P.save && P.save().endless && P.save().endless.bestWave) || 0, totalScore: 0, gamesPlayed: 0 };
    loadLevel();
    state = 'playing';
    P.onGameStart();
    setOverlay(false, '', '', '');
    updateHUD();
  }

  // Dynamic difficulty scaling for endless mode
  let endlessPlayerStats = { bestWave: 0, totalScore: 0, gamesPlayed: 0 };
  function recordEndlessStats(scoreRun, wave) {
    endlessPlayerStats.totalScore += scoreRun;
    if (wave > endlessPlayerStats.bestWave) endlessPlayerStats.bestWave = wave;
  }

  function createBoss(level) {
    if (!level.boss) return null;
    const world = level.world || 1;
    const diff = mode === 'endless' ? getEndlessDifficulty().mult : 1;
    const hp = Math.floor((10 + world * 6 + (mode === 'endless' ? endlessWave * 2 : 0)) * diff);
    return {
      x: W / 2 - 55, y: 56, w: 110, h: 28, hp, maxHp: hp,
      dir: 1, speed: 70 + world * 18, shootTimer: 1.8, phase: 1, hitCooldown: 0,
    };
  }

  function currentLevel() {
    return mode === 'endless' ? makeEndlessLevel(endlessWave) : LEVELS[levelIndex];
  }

  function loadLevel() {
    const lvl = currentLevel();
    const fx = P.getItemEffects();
    bricks = makeBricks(lvl);
    powerUps = []; particles = []; lasers = []; hazards = [];
    boss = createBoss(lvl);
    drones = [];
    const droneCount = mode === 'endless' ? Math.min(4, Math.floor(endlessWave / 3)) : Math.max(0, (lvl.world || 1) - 3);
    for (let i = 0; i < droneCount; i++) {
      drones.push({ x: 120 + i * 160, y: 110 + (i%2)*26, w: 34, h: 16, hp: 2, dir: i%2?1:-1, speed: 55 + i*8, shoot: 1 + Math.random()*1.5 });
    }
    paddle.w = PADDLE_BASE_W + P.getUpgradeEffect('paddleSize') + (fx.paddleWidth || 0);
    paddle.x = clamp(W / 2 - paddle.w / 2, 0, W - paddle.w);
    paddle.targetX = paddle.x + paddle.w / 2;
    paddle.laser = 0; paddle.catch = 0; paddle.magnet = 0;
    shield = fx.shield || 0;
    resetBall(true);
    updateHUD();
  }

  function launchBall() {
    if (state === 'menu' || state === 'gameover' || state === 'win') { startLevel(selectedLevelIndex); return; }
    if (state !== 'playing') return;
    let launched = false;
    for (const b of balls) {
      if (!b.stuck) continue;
      const offset = (b.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2 || 1);
      const angle = clamp(offset, -1, 1) * MAX_BOUNCE_ANGLE;
      b.speed = currentBallSpeed();
      b.vx = Math.sin(angle) * b.speed;
      b.vy = -Math.cos(angle) * b.speed;
      b.stuck = false;
      b.pierce = P.getItemEffects().pierce || 0;
      b.fire = P.getItemEffects().fireBall || 0;
      launched = true;
    }
    if (launched) { launchReady = false; sfx('launch'); }
    if (paddle.laser > 0) fireLaser();
  }

  function fireLaser() {
    if (paddle.laser <= 0 || state !== 'playing') return;
    paddle.laser -= 1;
    lasers.push({ x: paddle.x + 12, y: PADDLE_Y - 8, vy: -520, w: 4, h: 12 });
    lasers.push({ x: paddle.x + paddle.w - 16, y: PADDLE_Y - 8, vy: -520, w: 4, h: 12 });
    sfx('laser');
  }

  function loseLife() {
    if (shield > 0) {
      shield -= 1;
      combo = 0; comboTimer = 0;
      spawnParticles(paddle.x + paddle.w / 2, PADDLE_Y, '#7fe7ff', 16);
      sfx('power');
      updateHUD();
      return;
    }
    lives -= 1;
    runNoLifeLost = false;
    combo = 0; comboTimer = 0;
    updateHUD();
    sfx('lose');
    if (lives <= 0) {
      state = 'gameover';
      campaignContinue = false;
      if (mode === 'endless') {
        P.recordEndless(endlessWave, score);
      recordEndlessStats(score, endlessWave);
        if (P.recordLeaderboard) P.recordLeaderboard('endless', score, endlessWave);
        const msg = [...P.drainToasts(), `Våg ${endlessWave}`, `Poäng ${score}`].filter(Boolean).join(' • ');
        setOverlay(true, 'ENDLESS OVER', 'VOID FALL', `Du nådde våg ${endlessWave} med ${score} poäng.`, 'Kör Endless igen', msg);
        return;
      }
      if (mode === 'daily') {
        if (P.recordLeaderboard) P.recordLeaderboard('daily', score, 0);
        const msg = [...P.drainToasts(), 'Ingen belöning – klara banan för daily reward.'].filter(Boolean).join(' • ');
        setOverlay(true,'DAILY CHALLENGE','FÖRSÖK IGEN',`Poäng: ${score}. Försök igen för dagens belöning.`, 'Spela Daily igen', msg);
        return;
      }
      if (mode === 'bossrush') {
        if (P.recordLeaderboard) P.recordLeaderboard('bossrush', score, bossRushPos);
        const msg = [...P.drainToasts(), `Bossar: ${bossRushPos}/${bossRushList.length}`].filter(Boolean).join(' • ');
        setOverlay(true,'BOSS RUSH','SLUT',`Du tog ner ${bossRushPos} bossar. Poäng: ${score}`, 'Kör Boss Rush igen', msg);
        return;
      }
      const reward = P.onGameOver({ scoreRun: runScore });
      const msg = [`+${reward.xp} XP`, `+${reward.coins} coins`, ...reward.messages].join(' • ');
      setOverlay(true, 'GAME OVER', 'SPELET ÄR SLUT', `Du nådde bana ${LEVELS[levelIndex].id} och fick ${score} poäng.`, 'Spela igen', msg);
      return;
    }
    paddle.w = PADDLE_BASE_W + P.getUpgradeEffect('paddleSize');
    paddle.laser = 0; paddle.catch = 0; paddle.magnet = 0;
    powerUps = []; lasers = [];
    resetBall(true);
  }

  function awardScore(base) {
    const fx = P.getItemEffects();
    const mult = Math.max(1, 1 + Math.floor(combo / 4) * 0.25) * (1 + (fx.scoreBoost || 0)) * (1 + (P.getUpgradeEffect('doubleScore') || 0)) * permanentScoreMultiplier * scoreMult;
    const gained = Math.floor(base * mult);
    score += gained;
    runScore += gained;
    updateHUD();
  }

  function addCombo() {
    combo += 1;
    const fx = P.getItemEffects();
    comboTimer = 2.6 + P.getUpgradeEffect('comboHold') + (fx.comboHold || 0);
    if (combo > runComboMax) runComboMax = combo;
    P.onCombo(combo);
    updateHUD();
  }

  function destroyBrick(brick, causeExplosion = false) {
    if (!brick.alive || brick.unbreakable) return;
    brick.alive = false;
    awardScore(brick.scoreValue);
    addCombo();
    P.onBrickBroken();
    // Typ-specifika partiklar vid destruction
    let particleColor = brick.color.fill;
    if (brick.type === 'explosive') particleColor = '#fff';
    else if (brick.type === 'moving') particleColor = '#53d7ff';
    else if (brick.type === 'healing') particleColor = '#7fe7ff';
    else if (brick.type === 'pierce') particleColor = '#b388ff';
    else if (brick.type === 'stubborn') particleColor = '#ffcc5c';
    spawnParticles(brick.x + brick.w / 2, brick.y + brick.h / 2, particleColor, 16, brick.type);
    maybeSpawnPowerUp(brick);
    // !! NYT: Slumpmässig rarity-drop baserad på brickans rarity
    if (brick.rarity && Math.random() < brick.dropChance) {
      const rarity = brick.rarity;
      const dropIds = { common: 'i_common', rare: 'i_rare', epic: 'i_epic', legendary: 'i_legendary', mythic: 'i_mythic' };
      P.addLoot(rarity === 'mythic' ? 1 : 0, 'drop'); // Mythic alltid 1, annars chans
      // Lägg till item i inventory med rät rarity
      const itemMap = {
        common: { id: 'core_coin', name: 'Mynt (Common)', slot: 'core', stat: 'coinBoost', base: 0.05, format: 'pct' },
        rare:     { id: 'core_coin', name: 'Mynt (Rare)',     slot: 'core', stat: 'coinBoost', base: 0.10, format: 'pct' },
        epic:     { id: 'core_life', name: 'Hjärtdel (Epic)', slot: 'core', stat: 'startLives', base: 1, desc: '+1 liv' },
        legendary:{ id: 'core_armor', name: 'Plating (Leg)', slot: 'core', stat: 'shield', base: 2, desc: '+2 sköld/bana' },
        mythic:   { id: 'aura_score', name: 'Poängruna (Myth)', slot: 'aura', stat: 'scoreBoost', base: 0.15, format: 'pct' }
      };
      const item = itemMap[rarity] || itemMap.common;
      item.rarity = rarity;
      item.uid = 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
      save.inventory.push(item);
      pendingToasts.push(`Loot: ${rarity.charAt(0).toUpperCase() + rarity.slice(1)} item föll!`);
    }
    // Extra partikelburst för vissa typer
    if (brick.type === 'stubborn') {
      for (let i = 0; i < 8; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 50 + Math.random() * 100;
        particles.push({ x: brick.x + brick.w / 2, y: brick.y + brick.h / 2, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.5 + Math.random() * 0.5, max: 1, size: 3, color: '#ffcc5c' });
      }
    }
  }

  function damageBrick(brick) {
    if (!brick.alive) return;
    if (brick.unbreakable) { spawnParticles(brick.x + brick.w / 2, brick.y + brick.h / 2, '#fff1a8', 4, brick.type); sfx('wall'); return; }
    brick.hp -= 1;
    brick.hitFlash = 0.3; // Temporary flash duration
    // Focus gain from healing bricks
    if (brick.type === 'healing') focusMeter = Math.min(maxFocus, focusMeter + 20);
    if (brick.hp <= 0) destroyBrick(brick);
    else { awardScore(15); spawnParticles(brick.x + brick.w / 2, brick.y + brick.h / 2, brick.color.stroke, 4, brick.type); sfx('wall'); }
  }

  function explodeAt(src) {
    const cx = src.x + src.w / 2, cy = src.y + src.h / 2, radius = 70;
    for (const b of bricks) {
      if (!b.alive || b === src || b.unbreakable) continue;
      const bx = b.x + b.w / 2, by = b.y + b.h / 2;
      if (Math.hypot(bx - cx, by - cy) <= radius) {
        b.hp -= 1;
        if (b.hp <= 0) destroyBrick(b, true);
        else { spawnParticles(bx, by, b.color.stroke, 3); }
      }
    }
  }

  function completeLevel() {
    state = 'levelclear';
    levelClearTimer = 1.2;
    sfx('win');
  }

  function nextLevelOrWin() {
    if (mode === 'endless') {
      P.recordEndless(endlessWave, score);
      P.addLoot(1 + (endlessWave % 5 === 0 ? 1 : 0));
      const msg = [...P.drainToasts(), `Våg ${endlessWave} klar!`].filter(Boolean).join(' • ');
      endlessWave += 1;
      runScore = 0; runNoLifeLost = true; runComboMax = 0; combo = 0; comboTimer = 0;
      loadLevel();
      campaignContinue = true;
      state = 'menu';
      setOverlay(true, 'ENDLESS', `VÅG ${endlessWave}`, 'Nästa void-våg är redo. Svårigheten ökar.', 'Nästa våg', msg);
      return;
    }
    if (mode === 'daily') {
      if (P.completeDailyChallenge) P.completeDailyChallenge(score);
      if (P.recordLeaderboard) P.recordLeaderboard('daily', score, 1);
      const msg = [...P.drainToasts()].filter(Boolean).join(' • ');
      state='win'; campaignContinue=false;
      setOverlay(true,'DAILY CHALLENGE','KLAR!','Du klarade dagens utmaning. Kom tillbaka imorgon för en ny seed.', 'Spela igen', msg);
      return;
    }
    if (mode === 'bossrush') {
      bossRushPos += 1;
      P.addLoot(1);
      if (bossRushPos >= bossRushList.length) {
        if (P.recordLeaderboard) P.recordLeaderboard('bossrush', score, bossRushList.length);
        const msg = [...P.drainToasts(), 'Boss Rush avklarad!'].filter(Boolean).join(' • ');
        state='win'; campaignContinue=false;
        setOverlay(true,'BOSS RUSH','ALLA BOSSAR FALLNA!',`Du besegrade ${bossRushList.length} bossar. Poäng: ${score}`, 'Spela igen', msg);
        return;
      }
      levelIndex = bossRushList[bossRushPos];
      runScore=0; runNoLifeLost=true; runComboMax=0; combo=0; comboTimer=0;
      loadLevel(); campaignContinue=true; state='menu';
      const msg = [...P.drainToasts(), `Boss ${bossRushPos}/${bossRushList.length} klar`].filter(Boolean).join(' • ');
      setOverlay(true,'BOSS RUSH',`BOSS ${bossRushPos+1}`, 'Nästa boss väntar.', 'Nästa boss', msg);
      return;
    }
    const reward = P.onLevelClear({ levelIndex, scoreRun: runScore, livesLeft: lives, noLifeLost: runNoLifeLost, comboMax: runComboMax });
    P.addLoot(reward.stars >= 3 ? 2 : 1);
    const rewardMsg = [...reward.messages, ...P.drainToasts()].filter(Boolean).join(' • ');
    if (levelIndex + 1 >= LEVELS.length) {
      state = 'win';
      campaignContinue = false;
      if (P.recordLeaderboard) P.recordLeaderboard('campaign', score, levelIndex + 1);
      setOverlay(true, 'KAMPANJ KLAR', 'DU VANN!', `Alla ${LEVELS.length} banor avklarade! Slutpoäng: ${score}.`, 'Spela igen', rewardMsg);
      return;
    }
    const clearedId = LEVELS[levelIndex].id;
    const clearedName = LEVELS[levelIndex].name;
    selectedLevelIndex = levelIndex + 1;
    levelIndex = selectedLevelIndex;
    runScore = 0;
    runNoLifeLost = true;
    runComboMax = 0;
    combo = 0;
    comboTimer = 0;
    loadLevel();
    campaignContinue = true;
    state = 'menu';
    setOverlay(true, 'BANA KLAR', clearedName.toUpperCase(), `Bana ${clearedId} avklarad. Gör dig redo för nästa!`, 'Nästa bana', rewardMsg);
  }

  function applyPowerUp(type) {
    sfx(type === 'L' ? 'life' : 'power');
    const fx = P.getItemEffects();
    const durBonus = 1 + P.getUpgradeEffect('powerDuration') + (fx.powerDuration || 0);
    if (type === 'W') { paddle.w = Math.min(210, paddle.w + 34); paddle.x = clamp(paddle.x, 0, W - paddle.w); }
    else if (type === 'M') {
      if (balls.length < 5) {
        const src = balls.find(b => !b.stuck) || balls[0];
        const baseAngle = Math.atan2(-src.vy, src.vx || 0.001) || -Math.PI / 2;
        for (const delta of [-0.35, 0.35]) {
          const a = baseAngle + delta;
          const sp = src.speed || currentBallSpeed();
          balls.push({ x: src.x, y: src.y, r: BALL_R, stuck: false, speed: sp, vx: Math.cos(a) * sp, vy: -Math.abs(Math.sin(a) * sp) || -sp, offset: 0 });
        }
      }
    } else if (type === 'S') {
      for (const b of balls) { b.speed = Math.max(260, b.speed * 0.82); const mag = Math.hypot(b.vx, b.vy) || 1; b.vx = (b.vx / mag) * b.speed; b.vy = (b.vy / mag) * b.speed; }
    } else if (type === 'L') { lives += 1; updateHUD(); }
    else if (type === 'F') { paddle.laser = Math.max(paddle.laser, 8 + P.getUpgradeEffect('laserAmmo') + (fx.laserAmmo || 0)); }
    else if (type === 'C') { paddle.catch = Math.max(paddle.catch, 6 + Math.floor(4 * durBonus)); }
    else if (type === 'P') { for (const b of balls) b.pierce = Math.max(b.pierce || 0, 3); }
    else if (type === 'B') { for (const b of balls) b.fire = Math.max(b.fire || 0, 4); }
    else if (type === 'T') { paddle.magnet = Math.max(paddle.magnet || 0, 8); }
    else if (type === 'H') { shield += 1; updateHUD(); }
    else if (type === 'X') { scoreMult = 2; scoreMultTimer = 10; updateHUD(); }
    P.onPowerUpCaught();
  }

  function rectCircleCollide(ball, rect) {
    const cx = clamp(ball.x, rect.x, rect.x + rect.w);
    const cy = clamp(ball.y, rect.y, rect.y + rect.h);
    const dx = ball.x - cx, dy = ball.y - cy;
    return dx * dx + dy * dy <= ball.r * ball.r;
  }

  function update(dt) {
    if (state === 'levelclear') {
      levelClearTimer -= dt;
      updateParticles(dt);
      if (levelClearTimer <= 0) nextLevelOrWin();
      return;
    }
    if (state !== 'playing') { updateParticles(dt); return; }
    if (ballTrail.length) { for (const t of ballTrail) { t.life -= dt; } ballTrail = ballTrail.filter(t => t.life > 0); }

    if (comboTimer > 0) { comboTimer -= dt; if (comboTimer <= 0) { combo = 0; updateHUD(); } }
    // Combo med checkpoints
    if (combo > comboSafePoints[lastSafePoint]) {
        comboSafePoints[lastSafePoint] = combo;
        lastSafePoint = (lastSafePoint + 1) % 3;
        score += Math.floor(combo * 10);
        comboFlash = 0.4; // Combo flash duration
        updateHUD();
    }
    // Combo visuell feedback
    if (comboFlash > 0) { comboFlash = Math.max(0, comboFlash - dt); }
    // Powerup combo system
    let comboPowerupCount = 0;
    const powerupTypes = [];
    for (const p of powerUps) { if (!p.collected) { powerupTypes.push(p.type); } }
    const uniqueTypes = [...new Set(powerupTypes)];
    if (uniqueTypes.length >= 2) { comboPowerupCount = 2; }
    if (comboPowerupCount >= 2) { score += 500; updateHUD(); }
    if (scoreMultTimer > 0) { scoreMultTimer -= dt; if (scoreMultTimer <= 0) { scoreMult = 1; updateHUD(); } }
    if (paddle.magnet > 0) paddle.magnet = Math.max(0, paddle.magnet - dt);
    if (isFocused && focusMeter > 0) focusMeter -= dt * 1.5;
    else if (focusMeter > 0) focusMeter = Math.max(0, focusMeter - dt);
    shake = Math.max(0, shake - dt);

    // paddle
    const target = clamp(paddle.targetX - paddle.w / 2, 0, W - paddle.w);
    paddle.x += (target - paddle.x) * Math.min(1, dt * 18);
    paddle.x = clamp(paddle.x, 0, W - paddle.w);

    // balls
    for (const b of balls) {
      if (b.stuck) {
        b.x = clamp(paddle.x + paddle.w / 2 + (b.offset || 0), paddle.x + b.r, paddle.x + paddle.w - b.r);
        b.y = PADDLE_Y - b.r - 1;
        continue;
      }
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (state === 'playing' && !b.stuck) { ballTrail.push({ x: b.x, y: b.y, life: 0.28, color: b.fire > 0 ? '#ffb347' : (b.pierce > 0 ? '#d59cff' : '#53d7ff') }); if (ballTrail.length > 16) ballTrail.shift(); }
      if (b.x - b.r < 0) { b.x = b.r; b.vx = Math.abs(b.vx); sfx('wall'); }
      if (b.x + b.r > W) { b.x = W - b.r; b.vx = -Math.abs(b.vx); sfx('wall'); }
      if (b.y - b.r < 0) { b.y = b.r; b.vy = Math.abs(b.vy); sfx('wall'); }

      const paddleRect = { x: paddle.x, y: PADDLE_Y, w: paddle.w, h: PADDLE_H };
      if (b.vy > 0 && rectCircleCollide(b, paddleRect)) {
        if (paddle.catch > 0) {
          b.stuck = true; b.offset = clamp(b.x - (paddle.x + paddle.w / 2), -paddle.w / 2 + 8, paddle.w / 2 - 8);
          b.vx = 0; b.vy = 0; paddle.catch -= 1; launchReady = true; sfx('paddle');
        } else {
          const rel = clamp((b.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2 || 1), -1, 1);
          const angle = rel * MAX_BOUNCE_ANGLE;
          b.speed = Math.min(720, (b.speed || currentBallSpeed()) + 4);
          b.vx = Math.sin(angle) * b.speed;
          b.vy = -Math.cos(angle) * b.speed;
          b.y = PADDLE_Y - b.r - 1;
          sfx('paddle');
        }
      }
    }

    const before = balls.length;
    balls = balls.filter(b => b.y - b.r <= H + 20);
    if (balls.length === 0 && before > 0) { loseLife(); return; }
    if (balls.every(b => b.stuck)) launchReady = true;

    // lasers
    for (const l of lasers) {
      l.y += l.vy * dt;
      for (const brick of bricks) {
        if (!brick.alive) continue;
        if (l.x < brick.x + brick.w && l.x + l.w > brick.x && l.y < brick.y + brick.h && l.y + l.h > brick.y) {
          l.dead = true;
          damageBrick(brick);
          break;
        }
      }
      if (l.y + l.h < 0) l.dead = true;
    }
    lasers = lasers.filter(l => !l.dead);

    // boss
    if (boss && boss.hp > 0) {
      boss.hitCooldown = Math.max(0, boss.hitCooldown - dt);
      boss.phase = boss.hp <= boss.maxHp * 0.35 ? 3 : boss.hp <= boss.maxHp * 0.7 ? 2 : 1;
      const speed = boss.speed * (boss.phase === 3 ? 1.6 : boss.phase === 2 ? 1.25 : 1);
      boss.x += boss.dir * speed * dt;
      if (boss.x < 20) { boss.x = 20; boss.dir = 1; }
      if (boss.x + boss.w > W - 20) { boss.x = W - 20 - boss.w; boss.dir = -1; }
      boss.shootTimer -= dt;
      if (boss.shootTimer <= 0) {
        boss.shootTimer = boss.phase === 3 ? 0.7 : boss.phase === 2 ? 1.1 : 1.6;
        const baseVy = 180 + boss.phase * 35;
        if (boss.phase === 1) {
          // Phase 1: Single shot
          hazards.push({ x: boss.x + boss.w / 2, y: boss.y + boss.h, vy: baseVy, r: 6 });
        } else if (boss.phase === 2) {
          // Phase 2: Aimed + spread (3 bullets)
          hazards.push({ x: boss.x + boss.w / 2, y: boss.y + boss.h, vy: baseVy, r: 5 });
          hazards.push({ x: boss.x + 18, y: boss.y + boss.h, vy: baseVy * 0.9, r: 4 });
          hazards.push({ x: boss.x + boss.w - 18, y: boss.y + boss.h, vy: baseVy * 0.9, r: 4 });
        } else if (boss.phase === 3) {
          // Phase 3: Triple shot + charged (faster)
          hazards.push({ x: boss.x + boss.w / 2, y: boss.y + boss.h, vy: baseVy * 0.85, r: 6 });
          hazards.push({ x: boss.x + 18, y: boss.y + boss.h, vy: baseVy * 0.8, r: 5 });
          hazards.push({ x: boss.x + boss.w - 18, y: boss.y + boss.h, vy: baseVy * 0.8, r: 5 });
          // Charged shot
          hazards.push({ x: boss.x + boss.w / 2, y: boss.y + boss.h, vy: baseVy * 2.2, r: 8, charged: true });
        }
        sfx('wall');
      }
      // ball-boss collision
      for (const b of balls) {
        if (b.stuck) continue;
        const rect = { x: boss.x, y: boss.y, w: boss.w, h: boss.h };
        if (rectCircleCollide(b, rect) && boss.hitCooldown <= 0) {
          boss.hp -= 1;
          boss.hitCooldown = 0.08;
          awardScore(120);
          addCombo();
          spawnParticles(b.x, b.y, '#ff6f91', 10);
          sfx('brick');
          const overlapLeft = (b.x + b.r) - rect.x;
          const overlapRight = (rect.x + rect.w) - (b.x - b.r);
          const overlapTop = (b.y + b.r) - rect.y;
          const overlapBottom = (rect.y + rect.h) - (b.y - b.r);
          if (Math.min(overlapLeft, overlapRight) < Math.min(overlapTop, overlapBottom)) b.vx *= -1; else b.vy *= -1;
          if (boss.hp <= 0 && !boss.defeated) {
            boss.defeated = true; boss.hp = 0;
            awardScore(1000 + levelIndex * 120);
            P.addLoot(1);
            spawnParticles(boss.x + boss.w / 2, boss.y + boss.h / 2, '#ffd36f', 40);
            shake = 0.35;
            sfx('explode'); sfx('win');
          }
        }
      }
      // laser-boss collision
      for (const l of lasers) {
        if (l.dead) continue;
        if (l.x < boss.x + boss.w && l.x + l.w > boss.x && l.y < boss.y + boss.h && l.y + l.h > boss.y) {
          l.dead = true;
          if (boss.hitCooldown <= 0) { boss.hp -= 1; boss.hitCooldown = 0.05; awardScore(60); spawnParticles(l.x, l.y, '#ff8b94', 5); }
          if (boss.hp <= 0 && !boss.defeated) { boss.defeated = true; boss.hp = 0; awardScore(1000 + levelIndex * 120); P.addLoot(1); spawnParticles(boss.x + boss.w / 2, boss.y + boss.h / 2, '#ffd36f', 40); shake = 0.35; sfx('explode'); sfx('win'); }
        }
      }
    }

    // drones
    for (const d of drones) {
      if (d.hp <= 0) continue;
      d.x += d.dir * d.speed * dt;
      if (d.x < 30 || d.x + d.w > W - 30) d.dir *= -1;
      d.shoot -= dt;
      if (d.shoot <= 0) { d.shoot = 1.8 + Math.random()*1.2; hazards.push({ x: d.x + d.w/2, y: d.y + d.h, vy: 170, r: 5 }); }
      for (const b of balls) {
        if (b.stuck || d.hp <= 0) continue;
        if (rectCircleCollide(b, {x:d.x,y:d.y,w:d.w,h:d.h})) { d.hp -= 1; b.vy *= -1; awardScore(80); spawnParticles(d.x+d.w/2,d.y+d.h/2,'#ff8a4c',8); sfx('brick'); if (d.hp<=0) { awardScore(150); P.addLoot(Math.random()<0.25?1:0); } }
      }
      for (const l of lasers) {
        if (l.dead || d.hp <= 0) continue;
        if (l.x < d.x+d.w && l.x+l.w > d.x && l.y < d.y+d.h && l.y+l.h > d.y) { l.dead = true; d.hp -= 1; awardScore(50); if (d.hp<=0){ awardScore(150); spawnParticles(d.x+d.w/2,d.y+d.h/2,'#ff8a4c',10); } }
      }
    }
    drones = drones.filter(d => d.hp > 0);

    // hazards
    for (const h of hazards) {
      h.y += h.vy * dt;
      if (h.y - h.r > H) h.dead = true;
      const hitPaddle = h.y + h.r >= PADDLE_Y && h.y - h.r <= PADDLE_Y + PADDLE_H && h.x >= paddle.x && h.x <= paddle.x + paddle.w;
      if (hitPaddle) { h.dead = true; shake = 0.2; loseLife(); return; }
    }
    hazards = hazards.filter(h => !h.dead);

    // ball-brick collisions
    for (const b of balls) {
      if (b.stuck) continue;
      for (const brick of bricks) {
        if (!brick.alive || !rectCircleCollide(b, brick)) continue;
        if (b.fire > 0 && Math.random() < 0.35) { if (!brick.unbreakable) { brick.hp = 0; destroyBrick(brick); } else { damageBrick(brick); } }
        else damageBrick(brick);
        if (b.pierce > 0 && !brick.unbreakable) { b.pierce -= 1; spawnParticles(b.x,b.y,'#ffb3ff',4); }
        else {
          const overlapLeft = (b.x + b.r) - brick.x;
          const overlapRight = (brick.x + brick.w) - (b.x - b.r);
          const overlapTop = (b.y + b.r) - brick.y;
          const overlapBottom = (brick.y + brick.h) - (b.y - b.r);
          const minOverlapX = Math.min(overlapLeft, overlapRight);
          const minOverlapY = Math.min(overlapTop, overlapBottom);
          if (minOverlapX < minOverlapY) b.vx *= -1; else b.vy *= -1;
        }
        break;
      }
    }

    // powerups
    const magnetFx = (P.getItemEffects().magnet || 0) + (paddle.magnet > 0 ? 120 : 0) + (P.getUpgradeEffect('magnetStrong') || 0);
    for (const p of powerUps) {
      p.y += p.vy * dt;
      if (magnetFx > 0) {
        const dx = (paddle.x + paddle.w / 2) - p.x;
        if (Math.abs(dx) < 80 + magnetFx && p.y > H * 0.35) p.x += Math.sign(dx) * (60 + magnetFx) * dt;
      }
    }
    for (const p of powerUps) {
      if (p.y - p.h > H) p.dead = true;
      const caught = p.y + p.h / 2 >= PADDLE_Y && p.y - p.h / 2 <= PADDLE_Y + PADDLE_H && p.x >= paddle.x - 10 && p.x <= paddle.x + paddle.w + 10;
      if (caught) { p.dead = true; applyPowerUp(p.type); }
    }
    powerUps = powerUps.filter(p => !p.dead);

    updateParticles(dt);

    const anyBreakable = bricks.some(br => br.alive && !br.unbreakable);
    if (!anyBreakable && (!boss || boss.hp <= 0)) completeLevel();
  }

  function updateParticles(dt) {
    for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 180 * dt; p.life -= dt; }
    particles = particles.filter(p => p.life > 0);
  }

  function drawBackground() {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0a1328'); g.addColorStop(0.5, '#07101f'); g.addColorStop(1, '#040810');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.strokeStyle = 'rgba(83,215,255,0.07)'; ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y <= H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    ctx.restore();
    ctx.save(); ctx.strokeStyle = 'rgba(83,215,255,0.22)'; ctx.lineWidth = 2; ctx.strokeRect(8, 8, W - 16, H - 16); ctx.restore();
  }

  function roundRect(x, y, w, h, r, fill, stroke) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
  }

  function drawBricks() {
    for (const brick of bricks) {
      if (!brick.alive) continue;
      ctx.save();
      // Hit flash animation
      if (brick.hitFlash > 0) {
        brick.hitFlash = Math.max(0, brick.hitFlash - dt);
        ctx.globalAlpha = 0.95 + brick.hitFlash * 0.5;
      } else {
        ctx.globalAlpha = 0.95;
      }
      // Rita tegel med unikt mönster beroende på rarity
      // Använd tegelns rarity-färg som dominerande färg
      ctx.fillStyle = brick.color.fill;
      ctx.strokeStyle = brick.color.stroke;
      ctx.lineWidth = 2;
      roundRect(brick.x, brick.y, brick.w, brick.h, 6, brick.color.fill, 'rgba(255,255,255,0.22)');
      ctx.globalAlpha = 0.22; ctx.fillStyle = '#fff'; ctx.fillRect(brick.x + 4, brick.y + 3, brick.w - 8, 4);
      // Rita ett litet "R"-tecken i övre vänstra hörnet för att markera rarity
      const rarityIcons = { common: 'C', rare: 'R', epic: 'E', legendary: 'L', mythic: 'M' };
      ctx.globalAlpha = 0.8; ctx.fillStyle = '#000'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'left'; ctx.fillText(`│${rarityIcons[brick.rarity] || 'C'}│`, brick.x + 3, brick.y + 11);
      if (brick.type === 'gold') {
        ctx.globalAlpha = 0.9; ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(brick.x + 8, brick.y + brick.h - 6); ctx.lineTo(brick.x + brick.w - 8, brick.y + 6); ctx.stroke();
      } else if (brick.maxHp > 1 && brick.hp < brick.maxHp) {
        ctx.globalAlpha = 0.35; ctx.fillStyle = '#000'; ctx.fillRect(brick.x, brick.y + brick.h * (brick.hp / brick.maxHp), brick.w, brick.h * (1 - brick.hp / brick.maxHp));
      }
      if (brick.type === 'explosive') {
        ctx.globalAlpha = 0.9; ctx.fillStyle = '#fff'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('X', brick.x + brick.w / 2, brick.y + brick.h / 2 + 1);
      }
      // Visar tegel-identifikator i debug-läge (F3)
      if (window.showBrickIds && brick.id) {
        ctx.globalAlpha = 0.5; ctx.fillStyle = '#00f'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(brick.id.slice(0,8), brick.x + brick.w / 2, brick.y + 12);
      }
      // Brick type indicator small markers
      if (brick.type === 'moving') {
        ctx.globalAlpha = 0.7; ctx.strokeStyle = '#53d7ff'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(brick.x + brick.w - 6, brick.y + 6, 3, 0, Math.PI * 2); ctx.stroke();
      } else if (brick.type === 'healing') {
        ctx.globalAlpha = 0.7; ctx.fillStyle = '#7fe7ff'; ctx.beginPath(); ctx.arc(brick.x + brick.w - 6, brick.y + 6, 3, 0, Math.PI * 2); ctx.fill();
      } else if (brick.type === 'pierce') {
        ctx.globalAlpha = 0.7; ctx.strokeStyle = '#b388ff'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(brick.x + brick.w - 6, brick.y + 6); ctx.lineTo(brick.x + brick.w - 2, brick.y + 12); ctx.lineTo(brick.x + brick.w - 2, brick.y); ctx.stroke();
      } else if (brick.type === 'stubborn') {
        ctx.globalAlpha = 0.7; ctx.fillStyle = '#ffcc5c'; ctx.fillRect(brick.x + brick.w - 6, brick.y + 3, 5, brick.h);
      }
      ctx.restore();
    }
  }

  function drawPaddle() {
    const x = paddle.x, y = PADDLE_Y, w = paddle.w;
    ctx.save();
    const cos = (P.save().cosmetics?.equipped) || 'default';
    const skins = { default:['#9cf1ff','#49cfff','#2a62ff'], neon:['#b7ffb0','#53ff9b','#00a86b'], gold:['#fff0a8','#ffcc5c','#b8860b'], void:['#e0b3ff','#b388ff','#5a2ca0'], inferno:['#ffd0a0','#ff8a4c','#c0392b'] };
    const sc = skins[cos] || skins.default;
    const grad = ctx.createLinearGradient(x, y, x, y + PADDLE_H);
    grad.addColorStop(0, sc[0]); grad.addColorStop(0.45, sc[1]); grad.addColorStop(1, sc[2]);
    roundRect(x, y, w, PADDLE_H, 8, grad, 'rgba(255,255,255,0.35)');
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x + 8, y + 3, w - 16, 3);
    if (paddle.laser > 0) {
      ctx.fillStyle = '#ff5f6d';
      ctx.fillRect(x + 8, y - 8, 4, 10); ctx.fillRect(x + w - 12, y - 8, 4, 10);
    }
    if (paddle.catch > 0) {
      ctx.strokeStyle = '#b388ff'; ctx.lineWidth = 2; ctx.strokeRect(x + 2, y - 1, w - 4, PADDLE_H + 2);
    }
    ctx.restore();
  }

  function drawBalls() {
    for (const b of balls) {
      ctx.save();
      const grad = ctx.createRadialGradient(b.x - 2, b.y - 3, 1, b.x, b.y, b.r + 2);
      if (b.fire > 0) { grad.addColorStop(0, '#fff4d6'); grad.addColorStop(0.4, '#ffb347'); grad.addColorStop(1, '#ff5f6d'); }
      else if (b.pierce > 0) { grad.addColorStop(0, '#f5e6ff'); grad.addColorStop(0.4, '#d59cff'); grad.addColorStop(1, '#8a4dff'); }
      else { grad.addColorStop(0, '#ffffff'); grad.addColorStop(0.4, '#dff7ff'); grad.addColorStop(1, '#53d7ff'); }
      ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  function drawPowerUps() {
    for (const p of powerUps) {
      const def = POWERUPS[p.type];
      ctx.save();
      roundRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, 7, def.color, 'rgba(255,255,255,0.5)');
      ctx.fillStyle = '#08111e'; ctx.font = 'bold 12px "Space Grotesk", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(def.label, p.x, p.y + 0.5);
      ctx.restore();
    }
  }

  function drawLasers() {
    ctx.save(); ctx.fillStyle = '#ff8b94';
    for (const l of lasers) { roundRect(l.x, l.y, l.w, l.h, 2, '#ff5f6d', '#ffd0d4'); }
    ctx.restore();
  }

  function drawParticles() {
    for (const p of particles) { ctx.save(); ctx.globalAlpha = Math.max(0, p.life / p.max); ctx.fillStyle = p.color; ctx.fillRect(p.x, p.y, p.size, p.size); ctx.restore(); }
  }

  function drawTextCentered(text, y, size, color, alpha = 1) {
    ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.font = `${size}px "Press Start 2P", monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, W / 2, y); ctx.restore();
  }

  function drawBoss() {
    if (!boss || boss.hp <= 0) return;
    ctx.save();
    const grad = ctx.createLinearGradient(boss.x, boss.y, boss.x, boss.y + boss.h);
    grad.addColorStop(0, '#ff8ba0'); grad.addColorStop(1, '#7a1030');
    roundRect(boss.x, boss.y, boss.w, boss.h, 10, grad, 'rgba(255,255,255,0.35)');
    ctx.fillStyle = '#fff'; ctx.fillRect(boss.x + 16, boss.y + 8, 10, 6); ctx.fillRect(boss.x + boss.w - 26, boss.y + 8, 10, 6);
    ctx.fillStyle = '#ffccd5'; ctx.fillRect(boss.x + 20, boss.y + 20, boss.w - 40, 4);
    // hp bar
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(boss.x, boss.y - 10, boss.w, 5);
    ctx.fillStyle = boss.phase === 3 ? '#ff5f6d' : boss.phase === 2 ? '#ffcc5c' : '#8cff7a';
    ctx.fillRect(boss.x, boss.y - 10, boss.w * Math.max(0, boss.hp / boss.maxHp), 5);
    // Phase-baserad visuell effekt
    if (boss.phase === 2) {
      // Phase 2: Guld glow
      ctx.save();
      ctx.shadowColor = '#ffcc5c';
      ctx.shadowBlur = 20;
      ctx.strokeStyle = '#ffcc5c';
      ctx.lineWidth = 3;
      roundRect(boss.x - 4, boss.y - 4, boss.w + 8, boss.h + 8, 12, 'rgba(255,204,92,0.2)', '#ffcc5c');
      ctx.restore();
    }
    if (boss.phase === 3) {
      // Phase 3: Röd plasma glow
      ctx.save();
      ctx.shadowColor = '#ff2222';
      ctx.shadowBlur = 40;
      ctx.strokeStyle = '#ff2222';
      ctx.lineWidth = 4;
      roundRect(boss.x - 6, boss.y - 6, boss.w + 12, boss.h + 12, 14, 'rgba(255,34,34,0.25)', '#ff2222');
      ctx.restore();
    }
    ctx.restore();
  }

  function drawDrones() {
    for (const d of drones) {
      if (d.hp <= 0) continue;
      ctx.save();
      roundRect(d.x, d.y, d.w, d.h, 6, '#ff8a4c', '#ffe0c2');
      ctx.fillStyle = '#1b0e08'; ctx.fillRect(d.x+7,d.y+5,5,4); ctx.fillRect(d.x+d.w-12,d.y+5,5,4);
      ctx.restore();
    }
  }

  function drawHazards() {
    for (const h of hazards) {
      ctx.save();
      const g = ctx.createRadialGradient(h.x - 1, h.y - 2, 1, h.x, h.y, h.r);
      g.addColorStop(0, '#fff3b0'); g.addColorStop(1, '#ff5f6d');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  function render() {
    ctx.save();
    if (shake > 0 && !(P.getSettings && P.getSettings().reducedMotion)) {
      const mag = shake * 8;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }
    drawBackground();
    drawBricks();
    drawBoss();
    drawDrones();
    drawPowerUps();
    drawHazards();
    drawLasers();
    if (ballTrail.length) {
      for (const t of ballTrail) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, (t.life / 0.28) * 0.35);
        ctx.fillStyle = t.color;
        ctx.beginPath(); ctx.arc(t.x, t.y, BALL_R * 0.7, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }
    drawPaddle();
    drawBalls();
    drawParticles();
    if (state === 'paused') { ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(0, 0, W, H); ctx.restore(); drawTextCentered('PAUS', H / 2 - 10, 34, '#eef4ff'); drawTextCentered('Tryck P för att fortsätta', H / 2 + 34, 12, '#93a4c4'); }
    if (state === 'levelclear') { drawTextCentered('BANA KLAR!', H / 2 - 10, 30, '#8cff7a'); }
    if (launchReady && state === 'playing') { drawTextCentered('SPACE / KLICKA: SKJUT', H - 74, 11, '#93a4c4', 0.9); }
    ctx.restore();
  }

  const keys = new Set();
  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', ' ', 'Spacebar', 'p', 'P'].includes(e.key)) e.preventDefault();
    keys.add(e.key.toLowerCase());
    if (e.key === ' ' || e.key === 'Spacebar') launchBall();
    if (e.key.toLowerCase() === 'p') {
      if (state === 'playing') { state='paused'; showPauseMenu(); }
      else if (state === 'paused') { resumeGame(); }
    }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

  function handlePointer(clientX) {
    const rect = canvas.getBoundingClientRect();
    const x = (clientX - rect.left) * (W / rect.width);
    paddle.targetX = clamp(x, paddle.w / 2, W - paddle.w / 2);
  }
  canvas.addEventListener('mousemove', (e) => handlePointer(e.clientX));
  canvas.addEventListener('touchmove', (e) => { if (e.touches[0]) { handlePointer(e.touches[0].clientX); e.preventDefault(); } }, { passive: false });
  canvas.addEventListener('touchstart', (e) => { if (e.touches[0]) { handlePointer(e.touches[0].clientX); ensureAudio(); if (state === 'playing') launchBall(); } }, { passive: true });
  canvas.addEventListener('click', () => { ensureAudio(); if (state === 'playing') launchBall(); });
  const mcLeft = document.getElementById('mcLeft'), mcRight = document.getElementById('mcRight'), mcLaunch = document.getElementById('mcLaunch');
  let mcDir = 0;
  const setMc = (dir) => { mcDir = dir; };
  ['pointerdown','mousedown','touchstart'].forEach(ev=>{ if(mcLeft) mcLeft.addEventListener(ev,(e)=>{e.preventDefault(); setMc(-1);}); if(mcRight) mcRight.addEventListener(ev,(e)=>{e.preventDefault(); setMc(1);}); });
  ['pointerup','pointerleave','mouseup','mouseleave','touchend','touchcancel'].forEach(ev=>{ if(mcLeft) mcLeft.addEventListener(ev,()=>setMc(0)); if(mcRight) mcRight.addEventListener(ev,()=>setMc(0)); });
  if (mcLaunch) mcLaunch.addEventListener('click', ()=>{ ensureAudio(); launchBall(); });
  const _updateKeyboard = updateKeyboard;
  updateKeyboard = function(dt){ _updateKeyboard(dt); if (mcDir !== 0) { paddle.targetX += mcDir * 560 * dt; paddle.targetX = clamp(paddle.targetX, paddle.w/2, W - paddle.w/2); } };

  function updateKeyboard(dt) {
    const speed = 560;
    if (keys.has('arrowleft') || keys.has('a')) paddle.targetX -= speed * dt;
    if (keys.has('arrowright') || keys.has('d')) paddle.targetX += speed * dt;
    paddle.targetX = clamp(paddle.targetX, paddle.w / 2, W - paddle.w / 2);
  }

  function loop(ts) {
    const dt = Math.min(0.033, (ts - lastTime) / 1000 || 0);
    lastTime = ts;
    updateKeyboard(dt);
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  ui.startBtn.addEventListener('click', () => {
    ensureAudio();
    if (campaignContinue) {
      campaignContinue = false;
      state = 'playing';
      setOverlay(false, '', '', '');
      return;
    }
    if (mode === 'endless') { startEndless(); return; }
    if (mode === 'daily') { startDaily(); return; }
    if (mode === 'bossrush') { startBossRush(); return; }
    startLevel(selectedLevelIndex);
  });
  ui.resumeBtn.addEventListener('click', resumeGame);
  ui.restartBtn.addEventListener('click', restartRun);
  ui.quitBtn.addEventListener('click', quitToMenu);
  ui.soundBtn.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    ui.soundBtn.textContent = `Ljud: ${soundEnabled ? 'På' : 'Av'}`;
    ui.soundBtn.setAttribute('aria-pressed', String(soundEnabled));
    if (P.setSetting) P.setSetting('sfx', soundEnabled);
    if (soundEnabled) ensureAudio();
  });
  ui.musicBtn.addEventListener('click', () => {
    setMusic(!musicEnabled);
    ui.musicBtn.textContent = `Musik: ${musicEnabled ? 'På' : 'Av'}`;
    ui.musicBtn.setAttribute('aria-pressed', String(musicEnabled));
    if (P.setSetting) P.setSetting('music', musicEnabled);
  });

  window.addEventListener('arkanoid:select-level', (e) => {
    const idx = e.detail?.index ?? 0;
    selectedLevelIndex = clamp(idx, 0, LEVELS.length - 1);
    startLevel(selectedLevelIndex);
  });
  function seeded(seed){ let t=seed>>>0; return function(){ t += 0x6D2B79F5; let r=Math.imul(t^t>>>15,1|t); r^=r+Math.imul(r^r>>>7,61|r); return ((r^r>>>14)>>>0)/4294967296; }; }
  function dateSeed(){ const d=new Date(); return Number(d.getFullYear()+''+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0')); }
  function startDaily() {
    ensureAudio(); mode='daily'; campaignContinue=false;
    dailySeed = dateSeed();
    const rng = seeded(dailySeed);
    levelIndex = Math.floor(rng()*LEVELS.length);
    const fx = P.getItemEffects();
    score=0; runScore=0; combo=0; comboTimer=0; runComboMax=0; runNoLifeLost=true;
    lives = 3 + P.getUpgradeEffect('startLives') + (fx.startLives||0);
    paddle.w = PADDLE_BASE_W + P.getUpgradeEffect('paddleSize') + (fx.paddleWidth||0);
    paddle.laser=0; paddle.catch=0; paddle.magnet=0; const _ush = P.getUpgradeEffect('shieldStart'); shield = Math.max(shield, fx.shield || 0, _ush || 0); scoreMult=1; scoreMultTimer=0;
    loadLevel(); state='playing'; P.onGameStart(); setOverlay(false,'','',''); updateHUD();
  }
  function startBossRush() {
    ensureAudio(); mode='bossrush'; campaignContinue=false;
    bossRushList = LEVELS.map((l,i)=>({l,i})).filter(x=>x.l.boss).map(x=>x.i);
    bossRushPos = 0; levelIndex = bossRushList[0] || 0;
    const fx = P.getItemEffects();
    score=0; runScore=0; combo=0; comboTimer=0; runComboMax=0; runNoLifeLost=true;
    lives = 3 + P.getUpgradeEffect('startLives') + (fx.startLives||0);
    paddle.w = PADDLE_BASE_W + P.getUpgradeEffect('paddleSize') + (fx.paddleWidth||0);
    paddle.laser=0; paddle.catch=0; paddle.magnet=0; const _ush = P.getUpgradeEffect('shieldStart'); shield = Math.max(shield, fx.shield || 0, _ush || 0);
    loadLevel(); state='playing'; P.onGameStart(); setOverlay(false,'','',''); updateHUD();
  }
  window.addEventListener('arkanoid:start-endless', () => startEndless());
  window.addEventListener('arkanoid:start-daily', () => startDaily());
  window.addEventListener('arkanoid:start-bossrush', () => startBossRush());

  function applySettings() {
    const st = P.getSettings ? P.getSettings() : {};
    soundEnabled = st.sfx !== false;
    ui.soundBtn.textContent = `Ljud: ${soundEnabled ? 'På' : 'Av'}`;
    ui.soundBtn.setAttribute('aria-pressed', String(soundEnabled));
    setMusic(!!st.music);
    ui.musicBtn.textContent = `Musik: ${musicEnabled ? 'På' : 'Av'}`;
    ui.musicBtn.setAttribute('aria-pressed', String(musicEnabled));
    const crt = document.getElementById('crtOverlay');
    if (crt) crt.classList.toggle('on', !!st.crt);
  }
  window.addEventListener('arkanoid:settings', applySettings);

  P.init();
  applySettings();
  window.getFocusMeter = () => focusMeter;
  bricks = makeBricks(LEVELS[0]);
  resetBall(true);
  updateHUD();
  setOverlay(true, 'KAMPANJ', 'ARKANOID EVOLUTION', 'Välj en bana i kampanjen eller starta direkt. Klara quests, tjäna coins och köp uppgraderingar.', 'Starta bana');
  requestAnimationFrame(loop);
})();
