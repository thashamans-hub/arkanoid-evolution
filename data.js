/* Game data: levels, upgrades, quest templates, items. */
(() => {
  'use strict';

  const LEVELS = [
    { id:'1-1', world:1, name:'Första kontakten', rows:['0000000000','0011111100','0112222110','0113333110','0112222110','0011111100']},
    { id:'1-2', world:1, name:'Neonvalv', rows:['0011111100','0123333210','1234444321','0123333210','0012222100','0001111000']},
    { id:'1-3', world:1, name:'Kaskad', rows:['1111111111','1222222221','1233333321','1222222221','1111111111','0011111100']},
    { id:'1-4', world:1, name:'Väktaren', boss:true, rows:['00S2222S00','0113333110','012X44X210','0113333110','0012222100','0001111000']},

    { id:'2-1', world:2, name:'Kristallfält', rows:['S1S1S1S1S1','1212121212','2323232323','1212121212','0101010101']},
    { id:'2-2', world:2, name:'Explosiv zon', rows:['0033333300','02X2222X20','0334444330','02X2222X20','0033333300','0011111100']},
    { id:'2-3', world:2, name:'Guldväggen', rows:['1111GG1111','1222332221','1234444321','1222332221','1111GG1111']},
    { id:'2-4', world:2, name:'Kärnreaktor', boss:true, rows:['S3S4G4S3S0','4555GG5554','4X333333X4','4222GG2224','4111111114','0S1S1S1S10']},

    { id:'3-1', world:3, name:'Stormfront', rows:['X44444444X','4333333334','4322222234','4311111134','4322222234','4333333334']},
    { id:'3-2', world:3, name:'Labyrint', rows:['SGS1111SGS','1G12221G1S','S12X3X21S1','1G12221G1S','SGS1111SGS','0011111100']},
    { id:'3-3', world:3, name:'Röd alarm', rows:['55S55S55S5','4X44444X44','333G33G333','4X44444X44','55S55S55S5','2222222222']},
    { id:'3-4', world:3, name:'Finalen', boss:true, rows:['G5SX55XS5G','55X4444X55','S44G33G44S','4333XX3334','S44G33G44S','55X4444X55','G5SX55XS5G']},

    { id:'4-1', world:4, name:'Iskatedral', rows:['S2S3G3S2S0','2334444332','21S2222S12','2334444332','S2S3G3S2S0','0011111100']},
    { id:'4-2', world:4, name:'Spegelhav', rows:['4X4G44G4X4','3444554443','2333SS3332','3444554443','4X4G44G4X4']},
    { id:'4-3', world:4, name:'Frostkärna', rows:['5S5G55G5S5','4544XX4454','4333553334','4544XX4454','5S5G55G5S5','2222GG2222']},
    { id:'4-4', world:4, name:'Isfursten', boss:true, rows:['G5S5GG5S5G','55X4444X55','S4G3XX3G4S','4443553444','S4G3XX3G4S','55X4444X55']},

    { id:'5-1', world:5, name:'Inferno', rows:['X5X5X5X5X5','5454545454','4343434343','5454545454','3232323232']},
    { id:'5-2', world:5, name:'Lavabro', rows:['GG555555GG','4X43334X44','34S5GG5S43','4X43334X44','GG555555GG']},
    { id:'5-3', world:5, name:'Askreign', rows:['5S5X5X5S5S','454G44G454','3434XX4343','454G44G454','5S5X5X5S5S','3333333333']},
    { id:'5-4', world:5, name:'Eldkungen', boss:true, rows:['X5G5SS5G5X','55X4GG4X55','S454XX454S','44G3553G44','S454XX454S','55X4GG4X55']},

    { id:'6-1', world:6, name:'Void Gate', rows:['G5X5G5X5G5','5454545454','S4G4XX4G4S','5454545454','G5X5G5X5G5']},
    { id:'6-2', world:6, name:'Stjärnfall', rows:['X5S5GG5S5X','5544XX4455','4G33SS33G4','5544XX4455','X5S5GG5S5X','3334444333']},
    { id:'6-3', world:6, name:'Singularitet', rows:['G5G5XX5G5G','5S545545S5','454G55G454','5S545545S5','G5G5XX5G5G','4444SS4444']},
    { id:'6-4', world:6, name:'Arkanoid Prime', boss:true, rows:['XG5S55S5GX','55X4GG4X55','S4G5XX5G4S','45G4SS4G54','S4G5XX5G4S','55X4GG4X55','XG5S55S5GX']},

    { id:'7-1', world:7, name:'Astral Gate', rows:['G4S5XX5S4G','4554GG4554','3S3X44X3S3','4554GG4554','G4S5XX5S4G']},
    { id:'7-2', world:7, name:'Stjärnväv', rows:['5X5G55G5X5','4S444444S4','3G3XSSX3G3','4S444444S4','5X5G55G5X5','2223333222']},
    { id:'7-3', world:7, name:'Riftstorm', rows:['X5G5SS5G5X','5S4XGGX4S5','4544334454','5S4XGGX4S5','X5G5SS5G5X','3333GG3333']},
    { id:'7-4', world:7, name:'Rift Wächter', boss:true, rows:['GX5S55S5XG','5X44GG44X5','S5G4XX4G5S','4554SS4554','S5G4XX4G5S','5X44GG44X5']},

    { id:'8-1', world:8, name:'Eternal Dawn', rows:['5G5SXXS5G5','X544GG445X','4S4X55X4S4','X544GG445X','5G5SXXS5G5']},
    { id:'8-2', world:8, name:'Core Spiral', rows:['G5X5SS5X5G','55G4XX4G55','4S45GG54S4','55G4XX4G55','G5X5SS5X5G','3444GG4443']},
    { id:'8-3', world:8, name:'Last Wall', rows:['XG5X55X5GX','5S5G44G5S5','45X4SS4X54','5S5G44G5S5','XG5X55X5GX','4G444444G4']},
    { id:'8-4', world:8, name:'The Eternal', boss:true, rows:['XG5SXXS5GX','5X5G55G5X5','S4GX44XG4S','55S4GG4S55','S4GX44XG4S','5X5G55G5X5','XG5SXXS5GX']},
  ];

  const WORLDS = [
    { id: 1, name: 'Neon Dawn', color: '#53d7ff' },
    { id: 2, name: 'Crystal Core', color: '#b388ff' },
    { id: 3, name: 'Void Storm', color: '#ff6f91' },
    { id: 4, name: 'Ice Cathedral', color: '#7fe7ff' },
    { id: 5, name: 'Inferno', color: '#ff8a4c' },
    { id: 6, name: 'Singularity', color: '#ffe06b' },
    { id: 7, name: 'Astral Rift', color: '#7affc7' },
    { id: 8, name: 'Eternal Core', color: '#ffffff' },
  ];

  const UPGRADES = [
    { id: 'paddleSize', name: 'Bredare startpaddle', desc: 'Starta varje bana med större paddel.', max: 3, costs: [80,160,280], effect: [10,20,32] },
    { id: 'startLives', name: 'Extra startliv', desc: 'Börja med fler liv.', max: 2, costs: [120,260], effect: [1,2] },
    { id: 'powerDuration', name: 'Längre power-ups', desc: 'Power-up-effekter varar längre.', max: 3, costs: [90,170,260], effect: [0.2,0.4,0.7] },
    { id: 'coinBoost', name: 'Coin-magnet', desc: 'Få fler coins efter banor.', max: 3, costs: [100,180,300], effect: [0.15,0.3,0.5] },
    { id: 'laserAmmo', name: 'Laserpaket', desc: 'Laser-power-up ger fler skott.', max: 2, costs: [130,240], effect: [4,8] },
    { id: 'slowBall', name: 'Stabil boll', desc: 'Bollen startar lite långsammare.', max: 2, costs: [70,150], effect: [0.08,0.15] },
    { id: 'comboHold', name: 'Kombo-fokus', desc: 'Kombo varar längre innan den nollställs.', max: 2, costs: [90,170], effect: [0.8,1.6] },
    { id: 'luckyDrops', name: 'Tur-dropp', desc: 'Högre chans att power-ups droppar.', max: 2, costs: [110, 210], effect: [0.05, 0.1] },
    { id: 'shieldStart', name: 'Startsköld', desc: 'Börja varje bana med sköld.', max: 2, costs: [150, 300], effect: [1, 2] },
    { id: 'doubleScore', name: 'Dubbelpoäng', desc: 'Dubbelt poäng per träff och combo.', max: 1, costs: [400], effect: [2] },
    { id: 'magnetStrong', name: 'Magnetsten', desc: 'Större magnetisk dragkraft.', max: 2, costs: [120, 240], effect: [60, 120] },
  ];

  const QUEST_TEMPLATES = [
    { id:'break_bricks', name:'Blockkrossare', desc:'Förstör {target} block.', type:'bricksBroken', targets:[30,60,100], rewardXp:[40,70,120], rewardCoins:[20,35,60] },
    { id:'clear_levels', name:'Banmästare', desc:'Klara {target} banor.', type:'levelsCleared', targets:[1,2,3], rewardXp:[50,90,140], rewardCoins:[25,45,70] },
    { id:'catch_powerups', name:'Power-samlare', desc:'Fånga {target} power-ups.', type:'powerUpsCaught', targets:[3,6,10], rewardXp:[35,60,100], rewardCoins:[15,30,55] },
    { id:'score_points', name:'Poängjägare', desc:'Få {target} poäng totalt.', type:'scoreEarned', targets:[1500,4000,8000], rewardXp:[45,80,130], rewardCoins:[20,40,65] },
    { id:'no_life_loss', name:'Perfekt försvar', desc:'Klara {target} bana utan att tappa liv.', type:'perfectLevels', targets:[1,1,2], rewardXp:[70,70,150], rewardCoins:[40,40,80] },
    { id:'combo', name:'Kombo-kung', desc:'Nå kombo x{target}.', type:'maxCombo', targets:[6,10,15], rewardXp:[40,75,120], rewardCoins:[20,35,60] },
  ];

  const DAILY_TEMPLATES = [
    { id:'d_bricks', name:'Daglig: Blockrush', desc:'Förstör {target} block idag.', type:'dailyBricks', targets:[40,70,120], rewardXp:[50,80,130], rewardCoins:[30,50,80] },
    { id:'d_score', name:'Daglig: Poängsprint', desc:'Få {target} poäng idag.', type:'dailyScore', targets:[2000,5000,9000], rewardXp:[60,90,140], rewardCoins:[35,55,90] },
  ];

  const WEEKLY_TEMPLATES = [
    { id:'w_levels', name:'Veckans: Kampanj', desc:'Klara {target} banor denna vecka.', type:'weeklyLevels', targets:[3,5,8], rewardXp:[120,180,260], rewardCoins:[80,120,180] },
    { id:'w_stars', name:'Veckans: Stjärnjakt', desc:'Tjäna {target} stjärnor denna vecka.', type:'weeklyStars', targets:[3,6,10], rewardXp:[140,200,300], rewardCoins:[90,140,210] },
  ];

  const ACHIEVEMENTS = [
    { id:'first_clear', name:'Första segern', desc:'Klara din första bana.', check:s=>s.stats.levelsCleared>=1 },
    { id:'boss_slayer', name:'Bossjägare', desc:'Besegra en boss.', check:s=>s.stats.bossesCleared>=1 },
    { id:'combo_10', name:'Kombo x10', desc:'Nå kombo x10.', check:s=>s.stats.maxCombo>=10 },
    { id:'stars_12', name:'Stjärnsamlare', desc:'Samla 12 stjärnor.', check:s=>Object.values(s.campaign.stars).reduce((a,b)=>a+b,0)>=12 },
    { id:'rich', name:'Myntkung', desc:'Ha 500 coins.', check:s=>s.coins>=500 },
    { id:'world_3', name:'Void Storm', desc:'Lås upp värld 3.', check:s=>s.campaign.unlocked>=9 },
    { id:'world_6', name:'Singularity', desc:'Lås upp värld 6.', check:s=>s.campaign.unlocked>=21 },
    { id:'world_8', name:'Eternal Core', desc:'Lås upp värld 8.', check:s=>s.campaign.unlocked>=29 },
    { id:'campaign_done', name:'Kampanjmästare', desc:'Klara alla 32 banor.', check:s=>s.stats.levelsCleared>=32 && s.campaign.unlocked>=32 },
    { id:'mythic_find', name:'Mytisk', desc:'Hitta ett mytiskt item.', check:s=> (s.inventory||[]).some(i=>i.rarity==='mythic') || Object.values(s.equipment||{}).some(i=>i&&i.rarity==='mythic') },
    { id:'legendary_find', name:'Legendarisk', desc:'Hitta ett legendariskt eller mytiskt item.', check:s=> (s.inventory||[]).some(i=>i.rarity==='legendary'||i.rarity==='mythic') || Object.values(s.equipment||{}).some(i=>i&& (i.rarity==='legendary'||i.rarity==='mythic')) },
  ];

  
  const BRICK_TYPES = [
    { id: "common", name: "Vanlig", color: "#9fb0c9", actions: [], hp: 1, points: 10 },
    { id: "moving", name: "Flyttande", color: "#53d7ff", actions: ["moveHorizontal"], hp: 1, points: 15, moveSpeed: 20 },
    { id: "explosive", name: "Exploderande", color: "#ff5f6d", actions: ["explodeOnDestroy"], hp: 1, points: 20, explodeRadius: 40 },
    { id: "healing", name: "Healing", color: "#7fe7ff", actions: ["restoreFocus"], hp: 1, points: 10, restoreAmount: 20 },
    { id: "pierce", name: "Genomtränglig", color: "#b388ff", actions: ["pierce"], hp: 1, points: 12 },
    { id: "stubborn", name: "Styv", color: "#ffcc5c", actions: ["extraPoints"], hp: 2, points: 25, extraMultiplier: 1.5 },
  ];const RARITIES = {
    common:    { name:'Common',    color:'#9fb0c9', weight:58, mult:1.0 },
    rare:      { name:'Rare',      color:'#53d7ff', weight:25, mult:1.5 },
    epic:      { name:'Epic',      color:'#b388ff', weight:12, mult:2.2 },
    legendary: { name:'Legendary', color:'#ffcc5c', weight:4,  mult:3.5 },
    mythic:    { name:'Mythic',    color:'#ff5fd7', weight:1,  mult:5.0 },
  };

  
// Unlockable content
const UNLOCKABLES = {
    paddles: [
        { id: "default", name: "Standard", cost: 0, bought: true },
        { id: "steel", name: "Stålpaddel", cost: 5000, bought: false },
        { id: "laser", name: "Laserpaddel", cost: 3000, bought: false },
        { id: "wider", name: "Bredare", cost: 2000, bought: false },
        { id: "flame", name: "Flampaddel", cost: 7000, bought: false }
    ],
    balls: [
        { id: "default", name: "Standardboll", cost: 0, bought: true },
        { id: "fast", name: "Snabnboll", cost: 4000, bought: false },
        { id: "slow", name: "Långsamboll", cost: 2000, bought: false },
        { id: "pierce", name: "Genomträngningsboll", cost: 3500, bought: false }
    ],
    effects: [
        { id: "none", name: "Ingen effekt", cost: 0, bought: true },
        { id: "trail", name: "Spår-effekt", cost: 2500, bought: false },
        { id: "glow", name: "Glöde", cost: 3500, bought: false }
    ]
};
const ITEM_POOL = [
    { id:'core_paddle', name:'Paddelkärna', slot:'core', stat:'paddleWidth', base:6, desc:'+paddelbredd' },
    { id:'core_ball', name:'Bollmotor', slot:'core', stat:'ballSpeed', base:-0.03, desc:'långsammare bollstart', format:'pctInv' },
    { id:'core_life', name:'Hjärtsköld', slot:'core', stat:'startLives', base:1, desc:'+startliv' },
    { id:'core_coin', name:'Guldkompass', slot:'core', stat:'coinBoost', base:0.08, desc:'+coins', format:'pct' },
    { id:'core_armor', name:'Titanplåt', slot:'core', stat:'shield', base:1, desc:'+sköld per bana' },
    { id:'mod_laser', name:'Laserchip', slot:'mod', stat:'laserAmmo', base:2, desc:'+laserskott' },
    { id:'mod_combo', name:'Komboklocka', slot:'mod', stat:'comboHold', base:0.5, desc:'+kombo-tid' },
    { id:'mod_luck', name:'Turkristall', slot:'mod', stat:'dropChance', base:0.03, desc:'+droppchans', format:'pct' },
    { id:'mod_power', name:'Powerförstärkare', slot:'mod', stat:'powerDuration', base:0.12, desc:'+power-up-tid', format:'pct' },
    { id:'mod_magnet', name:'Magnetspole', slot:'mod', stat:'magnet', base:20, desc:'+magneträckvidd' },
    { id:'mod_pierce', name:'Borrspets', slot:'mod', stat:'pierce', base:1, desc:'+pierce-träffar' },
    { id:'aura_score', name:'Poängruna', slot:'aura', stat:'scoreBoost', base:0.06, desc:'+poäng', format:'pct' },
    { id:'aura_shield', name:'Skyddssigil', slot:'aura', stat:'shield', base:1, desc:'+sköld per bana' },
    { id:'aura_fire', name:'Eldember', slot:'aura', stat:'fireBall', base:1, desc:'+eldboll-chans' },
    { id:'aura_fortune', name:'Ödesmynt', slot:'aura', stat:'coinBoost', base:0.10, desc:'+coins', format:'pct' },
    { id:'aura_storm', name:'Stormögat', slot:'aura', stat:'scoreBoost', base:0.08, desc:'+poäng', format:'pct' },
  ];

  const ACHIEVEMENT_QUEST_TEMPLATES = [
    { id:'ach_boss_slayer', achievementId:'boss_slayer', name:'Bosskrossaren', desc:'Besegra {target} bossar totalt.', type:'bossesCleared', targets:[3,5,8], rewardXp:[60,90,140], rewardCoins:[40,60,90] },
    { id:'ach_combo_10', achievementId:'combo_10', name:'Kombo-kung II', desc:'Nå kombo x{target}.', type:'maxCombo', targets:[20,30,45], rewardXp:[60,90,130], rewardCoins:[30,45,70] },
    { id:'ach_mythic_find', achievementId:'mythic_find', name:'Mytisk upptäckt', desc:'Hitta {target} mytiska föremål.', type:'mythicFinds', targets:[2,4,6], rewardXp:[80,120,180], rewardCoins:[50,80,120] },
  ];

  window.GameData = { LEVELS, WORLDS, UPGRADES, QUEST_TEMPLATES, DAILY_TEMPLATES, WEEKLY_TEMPLATES, ACHIEVEMENTS, ACHIEVEMENT_QUEST_TEMPLATES, RARITIES, ITEM_POOL };
})();
