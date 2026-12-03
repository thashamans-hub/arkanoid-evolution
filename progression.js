(() => {
  'use strict';

  const SAVE_KEY = 'arkanoid_evolution_save_v1';
  const { LEVELS, WORLDS, UPGRADES, QUEST_TEMPLATES, DAILY_TEMPLATES, WEEKLY_TEMPLATES, ACHIEVEMENTS, ACHIEVEMENT_QUEST_TEMPLATES, RARITIES, ITEM_POOL } = window.GameData;

  function dayKey(d = new Date()) { return d.toISOString().slice(0, 10); }
  function weekKey(d = new Date()) {
    const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const day = date.getUTCDay() || 7;
    date.setUTCDate(date.getUTCDate() + 4 - day);
    const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
    const week = Math.ceil((((date - yearStart) / 86400000) + 1) / 7);
    return `${date.getUTCFullYear()}-W${week}`;
  }
  function xpForLevel(level) {
    return Math.floor(100 + level * 60 + level * level * 12);
  }

  function defaultSave() {
    return {
      version: 3,
      xp: 0,
      level: 1,
      coins: 0,
      upgrades: {},
      campaign: { unlocked: 1, stars: {} },
      stats: {
        totalScore: 0, bricksBroken: 0, levelsCleared: 0, gamesPlayed: 0,
        powerUpsCaught: 0, perfectLevels: 0, maxCombo: 0, bossesCleared: 0,
      },
      daily: { key: dayKey(), stats: { bricksBroken: 0, scoreEarned: 0 } },
      weekly: { key: weekKey(), stats: { levelsCleared: 0, starsEarned: 0 } },
      quests: { active: [], daily: [], weekly: [], seq: 1 },
      achievements: {},
      saveSlot: 1,
      saves: [
        { slot: 1, world: 1, level: 1, score: 0, xp: 0, coins: 0, unlockedWorlds: [1], stars: {} },
        { slot: 2, world: 1, level: 1, score: 0, xp: 0, coins: 0, unlockedWorlds: [1], stars: {} },
        { slot: 3, world: 1, level: 1, score: 0, xp: 0, coins: 0, unlockedWorlds: [1], stars: {} }
      ],
      inventory: [],
      equipment: { core: null, mod: null, aura: null },
      materials: 0,
      cosmetics: { owned: ['default'], equipped: 'default' },
      endless: { bestWave: 0, bestScore: 0 },
      dailyChallenge: { key: dayKey(), completed: false, bestScore: 0 },
      permanentProgression: {
        paddleStartSize: 1,
        extraStartLives: 0,
        focusChance: 0.1,
        permanentMultiplier: 1.0,
        unlockedPaddles: ['default'],
        unlockedBalls: ['default']
      },
      settings: { sfx: true, music: false, crt: false, reducedMotion: false },
      leaderboard: [],
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return defaultSave();
      const parsed = JSON.parse(raw);
      const base = defaultSave();
      return {
        ...base, ...parsed,
        upgrades: { ...base.upgrades, ...(parsed.upgrades || {}) },
        campaign: { ...base.campaign, ...(parsed.campaign || {}), stars: { ...(parsed.campaign?.stars || {}) } },
        stats: { ...base.stats, ...(parsed.stats || {}) },
        daily: { ...base.daily, ...(parsed.daily || {}), stats: { ...base.daily.stats, ...(parsed.daily?.stats || {}) } },
        weekly: { ...base.weekly, ...(parsed.weekly || {}), stats: { ...base.weekly.stats, ...(parsed.weekly?.stats || {}) } },
        quests: { ...base.quests, ...(parsed.quests || {}), active: parsed.quests?.active || base.quests.active, daily: parsed.quests?.daily || base.quests.daily, weekly: parsed.quests?.weekly || base.quests.weekly },
        achievements: { ...base.achievements, ...(parsed.achievements || {}) },
        inventory: Array.isArray(parsed.inventory) ? parsed.inventory : [],
        equipment: { ...base.equipment, ...(parsed.equipment || {}) },
        materials: Number(parsed.materials || 0),
        cosmetics: { ...base.cosmetics, ...(parsed.cosmetics || {}), owned: Array.isArray(parsed.cosmetics?.owned) ? parsed.cosmetics.owned : base.cosmetics.owned },
        endless: { ...base.endless, ...(parsed.endless || {}) },
        dailyChallenge: { ...base.dailyChallenge, ...(parsed.dailyChallenge || {}) },
        settings: { ...base.settings, ...(parsed.settings || {}) },
        leaderboard: Array.isArray(parsed.leaderboard) ? parsed.leaderboard : [],
      };
    } catch {
      return defaultSave();
    }
  }

  let save = load();
  let pendingToasts = [];

  function persist() { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); }

  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }

  function getUpgradeLevel(id) { return save.upgrades[id] || 0; }
  function getUpgradeEffect(id) {
    const def = UPGRADES.find(u => u.id === id);
    if (!def) return 0;
    const lvl = getUpgradeLevel(id);
    return lvl > 0 ? def.effect[lvl - 1] : 0;
  }

  function rollRarity() {
    let total = 0;
    for (const r of Object.values(RARITIES)) total += r.weight;
    let roll = Math.random() * total;
    for (const [k, r] of Object.entries(RARITIES)) { roll -= r.weight; if (roll <= 0) return k; }
    return 'common';
  }

  function generateItem() {
    if (!ITEM_POOL.length) return null;
    const base = ITEM_POOL[Math.floor(Math.random() * ITEM_POOL.length)];
    const rarity = rollRarity();
    const mult = RARITIES[rarity]?.mult || 1;
    const val = base.format === 'pct' || base.format === 'pctInv' ? base.base * mult : Math.round(base.base * mult * 10) / 10;
    return {
      uid: 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      baseId: base.id, name: base.name, slot: base.slot, stat: base.stat, desc: base.desc, format: base.format || 'num',
      rarity, value: val,
    };
  }

  function addLoot(count = 1, source = 'drop') {
    const items = [];
    for (let i = 0; i < count; i++) {
      const it = generateItem();
      if (it) { save.inventory.push(it); items.push(it); pendingToasts.push(`Loot: ${RARITIES[it.rarity]?.name || it.rarity} ${it.name}`); }
    }
    persist();
    renderAll();
    return items;
  }

  function getItemEffects() {
    const out = { paddleWidth: 0, ballSpeed: 0, startLives: 0, coinBoost: 0, laserAmmo: 0, comboHold: 0, dropChance: 0, powerDuration: 0, scoreBoost: 0, shield: 0, magnet: 0, pierce: 0, fireBall: 0 };
    let equippedCount = 0;
    for (const slot of ['core', 'mod', 'aura']) {
      const it = save.equipment?.[slot];
      if (!it) continue;
      equippedCount++;
      if (out[it.stat] !== undefined) out[it.stat] += it.value || 0;
    }
    if (equippedCount === 3) { out.scoreBoost += 0.05; out.dropChance += 0.03; }
    return out;
  }

  function equipItem(uid) {
    const idx = save.inventory.findIndex(i => i.uid === uid);
    if (idx < 0) return false;
    const item = save.inventory[idx];
    if (!item.slot) return false;
    const prev = save.equipment[item.slot];
    save.inventory.splice(idx, 1);
    save.equipment[item.slot] = item;
    if (prev) save.inventory.push(prev);
    persist();
    renderAll();
    return true;
  }

  function unequipItem(slot) {
    const it = save.equipment[slot];
    if (!it) return false;
    save.equipment[slot] = null;
    save.inventory.push(it);
    persist();
    renderAll();
    return true;
  }

  const RARITY_ORDER = ['common','rare','epic','legendary','mythic'];
  function salvageItem(uid) {
    const idx = save.inventory.findIndex(i => i.uid === uid);
    if (idx < 0) return false;
    const [it] = save.inventory.splice(idx, 1);
    const gain = { common: 2, rare: 5, epic: 12, legendary: 25 }[it.rarity] || 2;
    save.materials += gain;
    pendingToasts.push(`Smält ${it.name}: +${gain} material`);
    persist(); renderAll(); return true;
  }

  function craftRandom() {
    const cost = 20;
    if (save.materials < cost) return { ok:false, reason:'Inte tillräckligt material' };
    save.materials -= cost;
    const it = generateItem();
    // small chance to upgrade rarity
    const ri = RARITY_ORDER.indexOf(it.rarity);
    if (Math.random() < 0.18 && ri < RARITY_ORDER.length - 1) it.rarity = RARITY_ORDER[ri + 1];
    it.value = (ITEM_POOL.find(p=>p.id===it.baseId)?.base || it.value) * (RARITIES[it.rarity]?.mult || 1);
    save.inventory.push(it);
    pendingToasts.push(`Craft: ${RARITIES[it.rarity]?.name} ${it.name}`);
    persist(); renderAll(); return { ok:true, item: it };
  }

  function equipCosmetic(id) {
    if (!save.cosmetics.owned.includes(id)) return false;
    save.cosmetics.equipped = id;
    persist(); renderAll(); return true;
  }

  function maybeUnlockCosmetics() {
    const stars = totalStars();
    const unlocks = [];
    if (stars >= 8 && !save.cosmetics.owned.includes('neon')) unlocks.push('neon');
    if (stars >= 20 && !save.cosmetics.owned.includes('gold')) unlocks.push('gold');
    if (stars >= 40 && !save.cosmetics.owned.includes('void')) unlocks.push('void');
    if ((save.stats.bossesCleared||0) >= 6 && !save.cosmetics.owned.includes('inferno')) unlocks.push('inferno');
    unlocks.forEach(id => { save.cosmetics.owned.push(id); pendingToasts.push(`Kosmetik upplåst: ${id}`); });
    if (unlocks.length) persist();
  }

  function completeDailyChallenge(scoreRun) {
    refreshPeriods();
    if (scoreRun > save.dailyChallenge.bestScore) save.dailyChallenge.bestScore = scoreRun;
    if (!save.dailyChallenge.completed) {
      save.dailyChallenge.completed = true;
      const coins = addCoins(120); const xp = 120; addXp(xp); addLoot(2);
      pendingToasts.push(`Daily Challenge klar! +${xp} XP, +${coins} coins, loot`);
    } else {
      pendingToasts.push('Daily Challenge uppdaterad (redan belönad idag).');
    }
    persist(); renderAll();
  }

  function recordEndless(wave, scoreRun) {
    let improved = false;
    if (wave > save.endless.bestWave) { save.endless.bestWave = wave; improved = true; }
    if (scoreRun > save.endless.bestScore) { save.endless.bestScore = scoreRun; improved = true; }
    if (improved) { pendingToasts.push(`Endless rekord: våg ${save.endless.bestWave}, ${save.endless.bestScore}p`); }
    persist(); renderAll();
  }

  function addXp(amount) {
    if (amount <= 0) return [];
    save.xp += amount;
    const leveled = [];
    while (save.xp >= xpForLevel(save.level)) {
      save.xp -= xpForLevel(save.level);
      save.level += 1;
      const bonus = 25 + save.level * 5;
      save.coins += bonus;
      leveled.push({ level: save.level, bonus });
    }
    persist();
    return leveled;
  }

  function addCoins(amount) {
    const itemBoost = getItemEffects().coinBoost || 0;
    const bonus = Math.floor(amount * (1 + getUpgradeEffect('coinBoost') + itemBoost));
    save.coins += Math.max(0, bonus);
    persist();
    return Math.max(0, bonus);
  }

  function totalStars() {
    return Object.values(save.campaign.stars).reduce((a, b) => a + b, 0);
  }

  function refreshPeriods() {
    const dk = dayKey(); const wk = weekKey();
    if (save.daily.key !== dk) { save.daily = { key: dk, stats: { bricksBroken: 0, scoreEarned: 0 } }; save.quests.daily = []; }
    if (save.weekly.key !== wk) { save.weekly = { key: wk, stats: { levelsCleared: 0, starsEarned: 0 } }; save.quests.weekly = []; }
    if (save.dailyChallenge.key !== dk) { save.dailyChallenge = { key: dk, completed: false, bestScore: 0 }; }
  }

  function makeQuestFrom(templates, existing, period) {
    const used = new Set(existing.map(q => q.templateId));
    const pool = templates.filter(t => !used.has(t.id));
    const tpl = (pool.length ? pool : templates)[Math.floor(Math.random() * (pool.length ? pool.length : templates.length))];
    const tier = clamp(Math.floor((save.level - 1) / 4), 0, tpl.targets.length - 1);
    return {
      uid: 'q' + (save.quests.seq++), templateId: tpl.id, period,
      name: tpl.name, desc: tpl.desc.replace('{target}', tpl.targets[tier]), type: tpl.type,
      target: tpl.targets[tier], progress: 0, rewardXp: tpl.rewardXp[tier], rewardCoins: tpl.rewardCoins[tier],
      done: false, claimed: false,
    };
  }

  function ensureQuests() {
    refreshPeriods();
    if (!Array.isArray(save.quests.active)) save.quests.active = [];
    if (!Array.isArray(save.quests.daily)) save.quests.daily = [];
    if (!Array.isArray(save.quests.weekly)) save.quests.weekly = [];
    while (save.quests.active.length < 3) save.quests.active.push(makeQuestFrom(QUEST_TEMPLATES, save.quests.active, 'active'));
    while (save.quests.daily.length < 2) save.quests.daily.push(makeQuestFrom(DAILY_TEMPLATES, save.quests.daily, 'daily'));
    while (save.quests.weekly.length < 1) save.quests.weekly.push(makeQuestFrom(WEEKLY_TEMPLATES, save.quests.weekly, 'weekly'));
    persist();
  }

  function questProgressValue(type) {
    switch (type) {
      case 'bricksBroken': return save.stats.bricksBroken;
      case 'levelsCleared': return save.stats.levelsCleared;
      case 'powerUpsCaught': return save.stats.powerUpsCaught;
      case 'scoreEarned': return save.stats.totalScore;
      case 'perfectLevels': return save.stats.perfectLevels;
      case 'maxCombo': return save.stats.maxCombo;
      case 'dailyBricks': return save.daily.stats.bricksBroken;
      case 'dailyScore': return save.daily.stats.scoreEarned;
      case 'weeklyLevels': return save.weekly.stats.levelsCleared;
      case 'weeklyStars': return save.weekly.stats.starsEarned;
      case 'bossesCleared': return save.stats.bossesCleared || 0;
      case 'mythicFinds': return ((save.inventory || []).filter(i => i.rarity === 'mythic').length) + Object.values(save.equipment || {}).filter(i => i && i.rarity === 'mythic').length;
      default: return 0;
    }
  }

  function syncQuestList(list, templates, period) {
    let changed = false;
    for (const q of list) {
      if (q.done) continue;
      const value = questProgressValue(q.type);
      if (q.baseline === undefined) { q.baseline = value; changed = true; }
      const prog = Math.max(0, value - q.baseline);
      if (prog !== q.progress) { q.progress = prog; changed = true; }
      if (q.progress >= q.target && !q.done) {
        q.done = true; q.claimed = true; changed = true;
        const lvlUps = addXp(q.rewardXp);
        const coinsGot = addCoins(q.rewardCoins);
        pendingToasts.push(`Quest klar: ${q.name} (+${q.rewardXp} XP, +${coinsGot} coins)`);
        lvlUps.forEach(l => pendingToasts.push(`Nivå upp! Du är nu nivå ${l.level} (+${l.bonus} coins)`));
      }
    }
    const remaining = list.filter(q => !q.claimed);
    if (remaining.length !== list.length) {
      list.length = 0; remaining.forEach(q => list.push(q));
      const want = period === 'active' ? 3 : period === 'daily' ? 2 : 1;
      while (list.length < want) list.push(makeQuestFrom(templates, list, period));
      changed = true;
    }
    return changed;
  }

  function checkAchievements() {
    let changed = false;
    for (const a of ACHIEVEMENTS) {
      if (save.achievements[a.id]) continue;
      if (a.check(save)) {
        save.achievements[a.id] = { unlockedAt: Date.now() };
        addXp(60); addCoins(40);
        pendingToasts.push(`Achievement: ${a.name} (+60 XP, +40 coins)`);
        changed = true;
        const achQuest = ACHIEVEMENT_QUEST_TEMPLATES.find(t => t.achievementId === a.id);
        if (achQuest) {
          save.quests.active.push(makeQuestFrom([achQuest], save.quests.active, 'active'));
          save.quests.active = save.quests.active.slice(0, 3);
          pendingToasts.push(`Ny quest upplåst: ${a.name} – ${achQuest.name}`);
        }
      }
    }
    maybeUnlockCosmetics();
    return changed;
  }

  function syncQuests() {
    refreshPeriods();
    let changed = false;
    changed = syncQuestList(save.quests.active, QUEST_TEMPLATES, 'active') || changed;
    changed = syncQuestList(save.quests.daily, DAILY_TEMPLATES, 'daily') || changed;
    changed = syncQuestList(save.quests.weekly, WEEKLY_TEMPLATES, 'weekly') || changed;
    changed = checkAchievements() || changed;
    if (changed) persist();
  }

  function onGameStart() { save.stats.gamesPlayed += 1; persist(); syncQuests(); renderAll(); }
  function onBrickBroken() { save.stats.bricksBroken += 1; save.daily.stats.bricksBroken += 1; persist(); syncQuests(); }
  function onPowerUpCaught() { save.stats.powerUpsCaught += 1; persist(); syncQuests(); }
  function onCombo(combo) { if (combo > save.stats.maxCombo) { save.stats.maxCombo = combo; persist(); syncQuests(); } }

  function onLevelClear({ levelIndex, scoreRun, livesLeft, noLifeLost, comboMax }) {
    const level = LEVELS[levelIndex];
    save.stats.levelsCleared += 1;
    save.weekly.stats.levelsCleared += 1;
    if (noLifeLost) save.stats.perfectLevels += 1;
    if (level?.boss) save.stats.bossesCleared += 1;
    save.stats.totalScore += scoreRun;
    save.daily.stats.scoreEarned += scoreRun;

    // stars: 1 clear, 2 no life lost, 3 high score/combo
    const prev = save.campaign.stars[level.id] || 0;
    let stars = 1;
    if (noLifeLost) stars = 2;
    if (noLifeLost && (comboMax >= 8 || scoreRun >= 2500)) stars = 3;
    const starGain = Math.max(0, stars - prev);
    if (stars > prev) save.campaign.stars[level.id] = stars;
    save.weekly.stats.starsEarned += starGain;

    const unlockedIdx = levelIndex + 2; // 1-based count
    if (unlockedIdx > save.campaign.unlocked) save.campaign.unlocked = Math.min(LEVELS.length, unlockedIdx);

    const baseXp = 40 + levelIndex * 15 + (level?.boss ? 60 : 0);
    const baseCoins = 20 + levelIndex * 8 + stars * 10 + (level?.boss ? 30 : 0);
    const lvlUps = addXp(baseXp + stars * 15);
    const coinsGot = addCoins(baseCoins);
    persist();
    syncQuests();
    renderAll();

    const msgs = [`+${baseXp + stars * 15} XP`, `+${coinsGot} coins`, `${stars} stjärna${stars > 1 ? 'or' : ''}`];
    lvlUps.forEach(l => msgs.push(`Nivå ${l.level}!`));
    const questMsgs = drainToasts();
    return { xp: baseXp + stars * 15, coins: coinsGot, stars, levelUps: lvlUps, messages: [...msgs, ...questMsgs] };
  }

  function onGameOver({ scoreRun }) {
    save.stats.totalScore += scoreRun;
    save.daily.stats.scoreEarned += scoreRun;
    const xp = Math.floor(scoreRun / 120);
    const coins = Math.floor(scoreRun / 200);
    const lvlUps = addXp(xp);
    const coinsGot = addCoins(coins);
    persist();
    syncQuests();
    renderAll();
    return { xp, coins: coinsGot, levelUps: lvlUps, messages: drainToasts() };
  }

  function drainToasts() { const t = [...pendingToasts]; pendingToasts = []; return t; }

  function buyUpgrade(id) {
    const def = UPGRADES.find(u => u.id === id);
    if (!def) return { ok: false, reason: 'Finns inte' };
    const lvl = getUpgradeLevel(id);
    if (lvl >= def.max) return { ok: false, reason: 'Maxad' };
    const cost = def.costs[lvl];
    if (save.coins < cost) return { ok: false, reason: 'Inte tillräckligt med coins' };
    save.coins -= cost;
    save.upgrades[id] = lvl + 1;
    persist();
    renderAll();
    return { ok: true };
  }

  function resetSave() {
    save = defaultSave();
    persist();
    ensureQuests();
    renderAll();
  }

  // UI
  const el = id => document.getElementById(id);
  function renderProfile() {
    const next = xpForLevel(save.level);
    el('playerLevel').textContent = String(save.level);
    el('xpText').textContent = `${save.xp} / ${next} XP`;
    el('coinText').textContent = `${save.coins} coins`;
    el('coinsHud').textContent = String(save.coins);
    el('starsHud').textContent = `${totalStars()}/${LEVELS.length * 3}`;
    el('focusHud').textContent = `${Math.round(window.getFocusMeter ? window.getFocusMeter() : 0)} Focus`;
    const allQ = [...save.quests.active, ...save.quests.daily, ...save.quests.weekly];
    const completed = allQ.filter(q => q.done).length;
    el('questsHud').textContent = `${completed}/${allQ.length}`;
    const pct = clamp((save.xp / next) * 100, 0, 100);
    const fill = el('xpFill');
    fill.style.width = pct + '%';
    fill.parentElement.setAttribute('aria-valuenow', String(Math.floor(pct)));
  }

  function renderCampaign() {
    const list = el('campaignList');
    const sum = el('campaignSummary');
    sum.textContent = `${totalStars()}/${LEVELS.length * 3} stjärnor • ${Math.min(save.campaign.unlocked, LEVELS.length)}/${LEVELS.length} upplåsta`;
    list.innerHTML = '';
    let currentWorld = 0;
    for (let i = 0; i < LEVELS.length; i++) {
      const level = LEVELS[i];
      if (level.world !== currentWorld) {
        currentWorld = level.world;
        const w = WORLDS.find(x => x.id === currentWorld);
        const stories={1:'Neonruinerna vaknar.',2:'Kristallkärnan pulserar.',3:'Voidstormen sliter rymden.',4:'Iskatedralen testar din kontroll.',5:'Inferno bränner allt.',6:'Singulariteten väntar på Arkanoid Prime.'};
        const h = document.createElement('div');
        h.className = 'card';
        h.innerHTML = `<div class="card-head"><div><div class="card-title" style="color:${w.color}">Värld ${w.id}: ${w.name}</div><div class="card-sub">${stories[w.id]||''}</div></div><span class="badge">Map</span></div>`;
        list.appendChild(h);
      }
      const unlocked = i < save.campaign.unlocked;
      const stars = save.campaign.stars[level.id] || 0;
      const card = document.createElement('div');
      card.className = 'card' + (unlocked ? '' : ' locked');
      card.innerHTML = `
        <div class="card-head">
          <div>
            <div class="card-title">${level.id} ${level.name}${level.boss ? ' 👑' : ''}</div>
            <div class="card-sub">${level.boss ? 'Bossbana' : 'Bana'} • Värld ${level.world}</div>
          </div>
          <span class="badge ${unlocked ? (stars > 0 ? 'done' : '') : 'lock'}">${unlocked ? (stars > 0 ? 'Klar' : 'Öppen') : 'Låst'}</span>
        </div>
        <div class="stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>
        <div class="row">
          <span class="card-sub">${unlocked ? 'Redo att spela' : 'Klara föregående bana'}</span>
          <button class="btn small-btn ${unlocked ? 'primary' : ''}" data-level="${i}" ${unlocked ? '' : 'disabled'}>${unlocked ? 'Spela' : 'Låst'}</button>
        </div>`;
      list.appendChild(card);
    }
    const daily = save.dailyChallenge;
    const dailyCard = document.createElement('div');
    dailyCard.className = 'card';
    dailyCard.innerHTML = `<div class="card-head"><div><div class="card-title">📅 Daily Challenge</div><div class="card-sub">Seedad dagens bana. ${daily.completed ? 'Belöning tagen' : 'Belöning redo'} • Bäst: ${daily.bestScore}p</div></div><span class="badge ${daily.completed?'done':'amber'}">${daily.completed?'Klar':'Idag'}</span></div><div class="row"><span class="card-sub">${daily.key}</span><button class="btn small-btn primary" id="dailyBtn">Spela</button></div>`;
    const bossRushCard = document.createElement('div');
    bossRushCard.className = 'card';
    bossRushCard.innerHTML = `<div class="card-head"><div><div class="card-title">👑 Boss Rush</div><div class="card-sub">Möt bossarna i rad. Få loot och ära.</div></div><span class="badge amber">Mode</span></div><div class="row"><span class="card-sub">3 liv • boss-sekvens</span><button class="btn small-btn primary" id="bossRushBtn">Starta</button></div>`;
    const endlessCard = document.createElement('div');
    endlessCard.className = 'card';
    endlessCard.innerHTML = `<div class="card-head"><div><div class="card-title">∞ Endless / Void Mode</div><div class="card-sub">Skalande vågor, lokalt rekord. Bästa: våg ${save.endless.bestWave} • ${save.endless.bestScore}p</div></div><span class="badge amber">Endless</span></div><div class="row"><span class="card-sub">Hur långt klarar du?</span><button class="btn small-btn primary" id="endlessBtn">Starta</button></div>`;
    list.prepend(endlessCard);
    list.prepend(bossRushCard);
    list.prepend(dailyCard);
    list.querySelectorAll('button[data-level]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.level);
        window.dispatchEvent(new CustomEvent('arkanoid:select-level', { detail: { index: idx } }));
      });
    });
    const eBtn = list.querySelector('#endlessBtn');
    if (eBtn) eBtn.addEventListener('click', () => window.dispatchEvent(new CustomEvent('arkanoid:start-endless')));
    const dBtn = list.querySelector('#dailyBtn');
    if (dBtn) dBtn.addEventListener('click', () => window.dispatchEvent(new CustomEvent('arkanoid:start-daily')));
    const bBtn = list.querySelector('#bossRushBtn');
    if (bBtn) bBtn.addEventListener('click', () => window.dispatchEvent(new CustomEvent('arkanoid:start-bossrush')));
  }

  function questCard(q) {
    const pct = clamp((q.progress / q.target) * 100, 0, 100);
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `
      <div class="card-head">
        <div><div class="card-title">${q.name}</div><div class="card-sub">${q.desc}</div></div>
        <span class="badge ${q.done ? 'done' : 'amber'}">${q.done ? 'Klar' : 'Aktiv'}</span>
      </div>
      <div class="progress"><span style="width:${pct}%"></span></div>
      <div class="row"><span class="card-sub">${Math.min(q.progress, q.target)} / ${q.target}</span><span class="card-sub">+${q.rewardXp} XP • +${q.rewardCoins}c</span></div>`;
    return card;
  }

  function renderQuests() {
    const list = el('questList');
    list.innerHTML = '';
    const groups = [
      ['Aktiva', save.quests.active],
      ['Dagliga', save.quests.daily],
      ['Veckans', save.quests.weekly],
    ];
    for (const [label, items] of groups) {
      const h = document.createElement('div');
      h.className = 'card-sub';
      h.style.cssText = 'font-weight:700;color:var(--text);margin:4px 2px 0;letter-spacing:.04em;';
      h.textContent = label;
      list.appendChild(h);
      items.forEach(q => list.appendChild(questCard(q)));
    }
  }

  function renderShop() {
    const list = el('shopList');
    list.innerHTML = '';
    for (const u of UPGRADES) {
      const lvl = getUpgradeLevel(u.id);
      const maxed = lvl >= u.max;
      const cost = maxed ? 0 : u.costs[lvl];
      const card = document.createElement('div');
      card.className = 'card';
      card.innerHTML = `
        <div class="card-head">
          <div>
            <div class="card-title">${u.name}</div>
            <div class="card-sub">${u.desc}</div>
          </div>
          <span class="badge ${maxed ? 'done' : ''}">${maxed ? 'MAX' : `Lvl ${lvl}/${u.max}`}</span>
        </div>
        <div class="row">
          <span class="card-sub">${maxed ? 'Fullt uppgraderad' : `Kostnad: ${cost} coins`}</span>
          <button class="btn small-btn ${(!maxed && save.coins >= cost) ? 'primary' : ''}" data-upgrade="${u.id}" ${maxed || save.coins < cost ? 'disabled' : ''}>${maxed ? 'Klar' : 'Köp'}</button>
        </div>`;
      list.appendChild(card);
    }
    list.querySelectorAll('button[data-upgrade]').forEach(btn => {
      btn.addEventListener('click', () => { buyUpgrade(btn.dataset.upgrade); });
    });
  }

  function renderStats() {
    const list = el('statsList');
    const s = save.stats;
    const rows = [
      ['Spelarnivå', save.level],
      ['XP', `${save.xp} / ${xpForLevel(save.level)}`],
      ['Coins', save.coins],
      ['Stjärnor', `${totalStars()} / ${LEVELS.length * 3}`],
      ['Banor avklarade', s.levelsCleared],
      ['Bossar besegrade', s.bossesCleared],
      ['Block förstörda', s.bricksBroken],
      ['Power-ups fångade', s.powerUpsCaught],
      ['Perfekta banor', s.perfectLevels],
      ['Bästa kombo', `x${s.maxCombo}`],
      ['Total poäng', s.totalScore],
      ['Spelade rundor', s.gamesPlayed],
    ];
    const ach = ACHIEVEMENTS.map(a => {
      const got = !!save.achievements[a.id];
      return `<div class="stat-row"><span>${got ? '🏆' : '🔒'} ${a.name}</span><strong>${got ? 'Upplåst' : a.desc}</strong></div>`;
    }).join('');
    list.innerHTML = rows.map(([k, v]) => `<div class="stat-row"><span>${k}</span><strong>${v}</strong></div>`).join('')
      + `<div class="card-sub" style="font-weight:700;color:var(--text);margin:12px 2px 4px;">Achievements</div>` + ach;
  }

  function rarityColor(r) { return RARITIES[r]?.color || '#9fb0c9'; }
  function fmtItemVal(it) {
    if (it.format === 'pct' || it.format === 'pctInv') return `${Math.round(it.value * 100)}%`;
    return `${it.value}`;
  }

  function renderItems() {
    const equipList = el('equipList');
    const invList = el('invList');
    const craftBar = el('craftBar');
    const cosmeticList = el('cosmeticList');
    if (!equipList || !invList) return;
    if (craftBar) craftBar.innerHTML = `<div class="card-head"><div><div class="card-title">Crafting</div><div class="card-sub">Material: <strong style="color:var(--amber)">${save.materials}</strong> • Craft kostar 20</div></div><button class="btn small-btn primary" id="craftBtn" ${save.materials<20?'disabled':''}>Crafta item</button></div><div class="card-sub">Smält items för material. Craft ger slumpitem med chans till bättre rarity.</div>`;
    equipList.innerHTML = '';
    invList.innerHTML = '';
    for (const slot of ['core','mod','aura']) {
      const it = save.equipment[slot];
      const card = document.createElement('div'); card.className = 'card';
      if (it) {
        card.innerHTML = `<div class="card-head"><div><div class="card-title" style="color:${rarityColor(it.rarity)}">${it.name}</div><div class="card-sub">${slot.toUpperCase()} • ${it.desc} ${it.format==='pctInv'?'':'+'}${fmtItemVal(it)}</div></div><span class="badge" style="color:${rarityColor(it.rarity)};background:rgba(255,255,255,.06)">${RARITIES[it.rarity]?.name||it.rarity}</span></div><div class="row"><span class="card-sub">Utrustad</span><button class="btn small-btn" data-uneq="${slot}">Ta av</button></div>`;
      } else {
        card.innerHTML = `<div class="card-head"><div><div class="card-title">${slot.toUpperCase()} slot</div><div class="card-sub">Tom slot</div></div><span class="badge lock">Tom</span></div>`;
      }
      equipList.appendChild(card);
    }
    const inv = [...save.inventory].sort((a,b)=> (RARITIES[b.rarity]?.mult||0)-(RARITIES[a.rarity]?.mult||0));
    if (!inv.length) { invList.innerHTML = '<div class="card"><div class="card-sub">Inga items ännu. Spela banor och besegra bossar för loot.</div></div>'; }
    for (const it of inv.slice(0,30)) {
      const card = document.createElement('div'); card.className = 'card';
      card.innerHTML = `<div class="card-head"><div><div class="card-title" style="color:${rarityColor(it.rarity)}">${it.name}</div><div class="card-sub">${it.slot.toUpperCase()} • ${it.desc} ${it.format==='pctInv'?'':'+'}${fmtItemVal(it)}</div></div><span class="badge" style="color:${rarityColor(it.rarity)};background:rgba(255,255,255,.06)">${RARITIES[it.rarity]?.name||it.rarity}</span></div><div class="row"><span class="card-sub">Inventory</span><div style="display:flex;gap:6px"><button class="btn small-btn primary" data-equip="${it.uid}">Utrusta</button><button class="btn small-btn" data-salv="${it.uid}">Smält</button></div></div>`;
      invList.appendChild(card);
    }
    if (cosmeticList) {
      cosmeticList.innerHTML = '';
      const allCos = ['default','neon','gold','void','inferno'];
      for (const id of allCos) {
        const owned = save.cosmetics.owned.includes(id);
        const eq = save.cosmetics.equipped === id;
        const card = document.createElement('div'); card.className = 'card' + (owned?'':' locked');
        card.innerHTML = `<div class="card-head"><div><div class="card-title">Paddel: ${id}</div><div class="card-sub">${owned?'Kosmetisk stil':'Lås upp via stjärnor/bossar'}</div></div><span class="badge ${eq?'done':owned?'':'lock'}">${eq?'Vald':owned?'Ägd':'Låst'}</span></div><div class="row"><span class="card-sub"></span><button class="btn small-btn ${owned&&!eq?'primary':''}" data-cos="${id}" ${(!owned||eq?'disabled':'')}>${eq?'Aktiv':'Välj'}</button></div>`;
        cosmeticList.appendChild(card);
      }
    }
    const craftBtn = el('craftBtn'); if (craftBtn) craftBtn.addEventListener('click', ()=>craftRandom());
    equipList.querySelectorAll('[data-uneq]').forEach(b=>b.addEventListener('click',()=>unequipItem(b.dataset.uneq)));
    invList.querySelectorAll('[data-equip]').forEach(b=>b.addEventListener('click',()=>equipItem(b.dataset.equip)));
    invList.querySelectorAll('[data-salv]').forEach(b=>b.addEventListener('click',()=>salvageItem(b.dataset.salv)));
    if (cosmeticList) cosmeticList.querySelectorAll('[data-cos]').forEach(b=>b.addEventListener('click',()=>equipCosmetic(b.dataset.cos)));
  }

  function renderAll() { renderProfile(); renderCampaign(); renderQuests(); renderShop(); renderItems(); renderSettings(); renderStats(); }

  function setupTabs() {
    document.querySelectorAll('.tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.tab').forEach(t => { t.classList.remove('active'); t.setAttribute('aria-selected', 'false'); });
        tab.classList.add('active');
        tab.setAttribute('aria-selected', 'true');
        const name = tab.dataset.tab;
        document.querySelectorAll('.panel').forEach(p => { p.hidden = p.id !== `panel-${name}`; p.classList.toggle('active', p.id === `panel-${name}`); });
      });
    });
  }

  function init() {
    ensureQuests();
    syncQuests();
    setupTabs();
    el('resetSaveBtn').addEventListener('click', () => { if (confirm('Nollställ all progression? Detta går inte att ångra.')) resetSave(); });
    const ex = el('exportSaveBtn'); if (ex) ex.addEventListener('click', exportSave);
    const imp = el('importSaveBtn'); const impF = el('importSaveFile');
    if (imp && impF) { imp.addEventListener('click', ()=>impF.click()); impF.addEventListener('change', async ()=>{ if(impF.files[0]){ try{ await importSave(impF.files[0]); alert('Save importerad.'); }catch(e){ alert('Kunde inte importera save.'); } impF.value=''; } }); }
    renderAll();
  }

  function getSettings() { return save.settings; }
  function setSetting(key, value) { if (key in save.settings) { save.settings[key]=!!value; persist(); renderAll(); } }
  function exportSave() {
    const blob = new Blob([JSON.stringify(save, null, 2)], {type:'application/json'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'arkanoid-evolution-save.json'; a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href), 500);
  }
  async function importSave(file) {
    const text = await file.text();
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object') throw new Error('Ogiltig save');
    save = { ...defaultSave(), ...parsed, settings: { ...defaultSave().settings, ...(parsed.settings||{}) } };
    persist(); ensureQuests(); syncQuests(); renderAll();
  }
  function recordLeaderboard(mode, scoreVal, wave) {
    save.leaderboard.unshift({ mode, score: scoreVal, wave: wave||0, at: Date.now() });
    save.leaderboard = save.leaderboard.sort((a,b)=>b.score-a.score).slice(0,10);
    persist();
  }

  function renderSettings() {
    const list = el('settingsList');
    if (!list) return;
    const s = save.settings;
    const rows = [
      ['sfx','Ljudeffekter','SFX vid träffar/powerups', s.sfx],
      ['music','Musik','Enkel bakgrundsloop', s.music],
      ['crt','CRT-effekt','Retro scanlines över canvas', s.crt],
      ['reducedMotion','Reduced motion','Mindre skak/effekter', s.reducedMotion],
    ];
    list.innerHTML = rows.map(([k,label,desc,val]) => `<div class="card"><div class="toggle-row"><div><label>${label}</label><small>${desc}</small></div><button class="switch ${val?'on':''}" data-setting="${k}" aria-pressed="${val}"></button></div></div>`).join('') +
      `<div class="card"><div class="card-title">Leaderboard (lokal)</div><div class="card-sub">${save.leaderboard.length? save.leaderboard.map((r,i)=>`#${i+1} ${r.mode} – ${r.score}p ${r.wave?('(våg '+r.wave+')'):''}`).join('<br>') : 'Inga runs ännu.'}</div></div>`;
    list.querySelectorAll('[data-setting]').forEach(btn => btn.addEventListener('click', () => {
      const k = btn.dataset.setting; setSetting(k, !save.settings[k]);
      window.dispatchEvent(new CustomEvent('arkanoid:settings', { detail: { ...save.settings } }));
    }));
  }

  window.Progression = {
    init, renderAll, save: () => save, getUpgradeLevel, getUpgradeEffect, getItemEffects, getSettings, setSetting, exportSave, importSave, recordLeaderboard,
    addLoot, equipItem, unequipItem, salvageItem, craftRandom, equipCosmetic, recordEndless, completeDailyChallenge,
    onGameStart, onBrickBroken, onPowerUpCaught, onCombo, onLevelClear, onGameOver,
    drainToasts, totalStars, LEVELS, WORLDS,
  };
})();
