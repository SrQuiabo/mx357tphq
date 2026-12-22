/* Métricas locais de playtest. Nenhum dado sai do computador do jogador. */
const HIMIKO_PLAYTEST_VERSION = 2;
const PLAYTEST_STORAGE_KEY = 'himiko_playtest_metrics_v1';
const PLAYTEST_RUN_LIMIT = 60;

function ptUpgradeDatabase(database) {
  if (!database || !Array.isArray(database.runs)) return null;
  database.version = HIMIKO_PLAYTEST_VERSION;
  for (const run of database.runs) {
    for (const field of ['attacks', 'projectiles', 'magicCasts', 'dashes', 'resourceActivations', 'resourceReadySeconds', 'resourceCombatSeconds', 'resourceIntegral']) {
      if (!Number.isFinite(run[field])) run[field] = 0;
    }
    if (!Number.isFinite(run.classId)) run.classId = 0;
    for (const entry of run.phases || []) {
      for (const field of ['attacks', 'projectiles', 'magicCasts', 'dashes', 'resourceActivations', 'resourceReadySeconds', 'resourceCombatSeconds', 'resourceIntegral']) {
        if (!Number.isFinite(entry[field])) entry[field] = 0;
      }
    }
  }
  return database;
}

function ptLoadDatabase() {
  try {
    const parsed = JSON.parse(localStorage.getItem(PLAYTEST_STORAGE_KEY) || 'null');
    if (parsed && Array.isArray(parsed.runs) && (parsed.version === 1 || parsed.version === HIMIKO_PLAYTEST_VERSION)) return ptUpgradeDatabase(parsed);
  } catch (_) {}
  return { version: HIMIKO_PLAYTEST_VERSION, runs: [] };
}

const ptDatabase = ptLoadDatabase();
let ptActiveRun = null;
let ptActivePhase = null;
let ptActiveBonus = null;
let ptResourceWasReady = false;
let ptLastDashCompleted = 0;

function ptPersist() {
  try { localStorage.setItem(PLAYTEST_STORAGE_KEY, JSON.stringify(ptDatabase)); } catch (_) {}
}

function ptCloseInterruptedRuns() {
  let changed = false;
  for (const run of ptDatabase.runs) {
    if (run.endedAt) continue;
    run.endedAt = new Date().toISOString();
    run.outcome = run.outcome || 'interrompida';
    changed = true;
  }
  if (changed) ptPersist();
}

function ptNewRun(difficultyId = BALANCE_CONFIG.defaultDifficultyProfile) {
  if (ptActiveRun && !ptActiveRun.endedAt) ptFinalizeRun('reiniciada');
  ptActiveRun = {
    id: `${Date.now()}-${Math.floor(Math.random() * 100000)}`,
    startedAt: new Date().toISOString(),
    endedAt: null,
    outcome: 'em andamento',
    difficulty: BALANCE_CONFIG.difficultyProfile(difficultyId).id,
    classId: 0,
    school: '',
    cheated: false,
    maxPhase: 1,
    kills: 0,
    damageTaken: 0,
    shieldHits: 0,
    attacks: 0,
    projectiles: 0,
    magicCasts: 0,
    dashes: 0,
    resourceActivations: 0,
    resourceReadySeconds: 0,
    resourceCombatSeconds: 0,
    resourceIntegral: 0,
    cards: [],
    phases: [],
    bonuses: []
  };
  ptDatabase.runs.push(ptActiveRun);
  if (ptDatabase.runs.length > PLAYTEST_RUN_LIMIT) ptDatabase.runs.splice(0, ptDatabase.runs.length - PLAYTEST_RUN_LIMIT);
  ptActivePhase = null;
  ptActiveBonus = null;
  ptResourceWasReady = false;
  ptLastDashCompleted = globalThis.HimikoDash?.snapshot?.().completed || 0;
  ptPersist();
}

function ptFinalizePhase(outcome = 'concluída') {
  if (!ptActivePhase || ptActivePhase.ended) return;
  ptActivePhase.ended = true;
  ptActivePhase.outcome = outcome;
  ptActivePhase.duration = Math.round(ptActivePhase.elapsed * 100) / 100;
  ptActivePhase.hpEnd = Math.ceil(P.hp);
  ptActivePhase.manaEnd = Math.ceil(P.mana);
  ptActivePhase.resourceAverage = ptActivePhase.resourceCombatSeconds ? Math.round(ptActivePhase.resourceIntegral / ptActivePhase.resourceCombatSeconds * 10) / 10 : 0;
  ptActivePhase.resourceReadyPercent = ptActivePhase.resourceCombatSeconds ? Math.round(ptActivePhase.resourceReadySeconds / ptActivePhase.resourceCombatSeconds * 1000) / 10 : 0;
  ptActivePhase = null;
  ptPersist();
}

function ptBeginPhase() {
  if (!ptActiveRun || P.bonus || state !== 'play') return;
  if (ptActivePhase && !ptActivePhase.ended) ptFinalizePhase('transição');
  const roster = [...enemies, ...(typeof enemyQueue === 'undefined' ? [] : enemyQueue)];
  const types = {};
  roster.forEach(enemy => { types[enemy.boss ? 'boss' : enemy.mini ? 'mini' : enemy.type] = (types[enemy.boss ? 'boss' : enemy.mini ? 'mini' : enemy.type] || 0) + 1; });
  ptActivePhase = {
    phase,
    cycle: Math.floor((phase - 1) / BALANCE_CONFIG.cycleLength) + 1,
    cycleLength: BALANCE_CONFIG.cycleLength,
    boss: phase % BALANCE_CONFIG.cycleLength === 0,
    difficultyProfile: BALANCE_CONFIG.difficultyProfile(P.gameDifficulty).id,
    difficulty: Number((P.phaseDifficulty || P.difficulty || 1).toFixed(3)),
    enemies: roster.length,
    peakActive: enemies.length,
    types,
    elapsed: 0,
    duration: 0,
    kills: 0,
    damageTaken: 0,
    attacks: 0,
    projectiles: 0,
    magicCasts: 0,
    dashes: 0,
    resourceActivations: 0,
    resourceReadySeconds: 0,
    resourceCombatSeconds: 0,
    resourceIntegral: 0,
    hpStart: Math.ceil(P.hp),
    hpEnd: Math.ceil(P.hp),
    manaStart: Math.ceil(P.mana),
    manaEnd: Math.ceil(P.mana),
    reward: null,
    ended: false,
    outcome: 'em andamento'
  };
  ptActiveRun.phases.push(ptActivePhase);
  ptActiveRun.maxPhase = Math.max(ptActiveRun.maxPhase, phase);
  ptResourceWasReady = Boolean(globalThis.HimikoClassResources?.resourceHud?.().ready);
  ptLastDashCompleted = globalThis.HimikoDash?.snapshot?.().completed || ptLastDashCompleted;
  ptPersist();
}

function ptFinalizeRun(outcome) {
  if (!ptActiveRun || ptActiveRun.endedAt) return;
  if (ptActivePhase && !ptActivePhase.ended) ptFinalizePhase(outcome === 'morte' ? 'morte' : 'interrompida');
  if (globalThis.HimikoMeta) {
    try { ptActiveRun.cheated = !!HimikoMeta.getRun().cheated; } catch (_) {}
  }
  ptActiveRun.outcome = outcome;
  ptActiveRun.endedAt = new Date().toISOString();
  ptActiveRun = null;
  ptActivePhase = null;
  ptActiveBonus = null;
  ptResourceWasReady = false;
  ptLastDashCompleted = 0;
  ptPersist();
}

function ptRecordAction(field, amount = 1) {
  if (!ptActiveRun || !(amount > 0)) return;
  ptActiveRun[field] = (ptActiveRun[field] || 0) + amount;
  if (ptActivePhase) ptActivePhase[field] = (ptActivePhase[field] || 0) + amount;
}

function ptSampleClassLoop(dt) {
  if (!ptActiveRun || !ptActivePhase || !(dt > 0)) return;
  const resource = globalThis.HimikoClassResources?.resourceHud?.();
  if (resource) {
    const value = Math.max(0, Math.min(100, Number(resource.value) || 0));
    ptRecordAction('resourceCombatSeconds', dt);
    ptRecordAction('resourceIntegral', value * dt);
    if (resource.ready) ptRecordAction('resourceReadySeconds', dt);
    if (resource.ready && !ptResourceWasReady) ptRecordAction('resourceActivations', 1);
    ptResourceWasReady = Boolean(resource.ready);
  }
  const dashCompleted = globalThis.HimikoDash?.snapshot?.().completed;
  if (Number.isFinite(dashCompleted) && dashCompleted > ptLastDashCompleted) {
    ptRecordAction('dashes', dashCompleted - ptLastDashCompleted);
    ptLastDashCompleted = dashCompleted;
  }
}

function ptSummary() {
  const runs = ptDatabase.runs;
  const legitimate = runs.filter(run => !run.cheated);
  const phases = legitimate.flatMap(run => run.phases || []).filter(entry => entry.ended);
  const bonuses = legitimate.flatMap(run => run.bonuses || []);
  const cards = {};
  legitimate.forEach(run => (run.cards || []).forEach(card => { cards[card.name] = (cards[card.name] || 0) + 1; }));
  const topCards = Object.entries(cards).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const sum = (list, field) => list.reduce((total, entry) => total + (Number(entry[field]) || 0), 0);
  const classMap = new Map();
  for (const run of legitimate) {
    /* Runs gravadas antes da telemetria de classes não possuem classId nem
       contadores de ações. Elas continuam nos totais históricos, mas não
       entram numa comparação que produziria linhas falsas com tudo zerado. */
    if (![1, 2, 3, 4, 5].includes(+run.classId)) continue;
    const name = run.school || 'CLASSE NÃO IDENTIFICADA';
    const entry = classMap.get(name) || { name, runs: 0, phases: 0, duration: 0, damage: 0, magicCasts: 0, dashes: 0, attacks: 0, resourceActivations: 0, resourceReadySeconds: 0, resourceCombatSeconds: 0, resourceIntegral: 0 };
    const completed = (run.phases || []).filter(phaseEntry => phaseEntry.ended);
    entry.runs++;
    entry.phases += completed.length;
    entry.duration += sum(completed, 'duration');
    entry.damage += sum(completed, 'damageTaken');
    for (const field of ['magicCasts', 'dashes', 'attacks', 'resourceActivations', 'resourceReadySeconds', 'resourceCombatSeconds', 'resourceIntegral']) entry[field] += Number(run[field]) || 0;
    classMap.set(name, entry);
  }
  const classes = [...classMap.values()].map(entry => ({
    ...entry,
    averagePhase: entry.phases ? entry.duration / entry.phases : 0,
    damagePerPhase: entry.phases ? entry.damage / entry.phases : 0,
    magicPerPhase: entry.phases ? entry.magicCasts / entry.phases : 0,
    dashesPerPhase: entry.phases ? entry.dashes / entry.phases : 0,
    resourceReadyPercent: entry.resourceCombatSeconds ? entry.resourceReadySeconds / entry.resourceCombatSeconds * 100 : 0,
    resourceAverage: entry.resourceCombatSeconds ? entry.resourceIntegral / entry.resourceCombatSeconds : 0
  })).sort((a, b) => b.phases - a.phases || a.name.localeCompare(b.name));
  const isSlow = entry => {
    const cycle = Math.max(0, (entry.cycle || Math.floor((entry.phase - 1) / (entry.cycleLength || 20)) + 1) - 1);
    const step = (entry.phase - 1) % (entry.cycleLength || 20) + 1;
    const profileId = entry.difficultyProfile || BALANCE_CONFIG.defaultDifficultyProfile;
    const pace = BALANCE_CONFIG.wavePacing(cycle, step, profileId);
    return entry.duration > pace.max * BALANCE_CONFIG.difficultyProfileMath(profileId).endurance;
  };
  return {
    runs: runs.length,
    legitimate: legitimate.length,
    cheated: runs.length - legitimate.length,
    deaths: legitimate.filter(run => run.outcome === 'morte').length,
    phases: phases.length,
    averagePhase: phases.length ? sum(phases, 'duration') / phases.length : 0,
    averageDamage: phases.length ? sum(phases, 'damageTaken') / phases.length : 0,
    attacks: sum(legitimate, 'attacks'),
    magicCasts: sum(legitimate, 'magicCasts'),
    dashes: sum(legitimate, 'dashes'),
    resourceActivations: sum(legitimate, 'resourceActivations'),
    crystals: sum(bonuses, 'caught'),
    perfectDreams: bonuses.filter(bonus => bonus.perfect).length,
    slowPhases: phases.filter(isSlow).length,
    topCards,
    classes,
    recentPhases: phases.slice(-10).reverse().map(entry => ({ ...entry, slow: isSlow(entry) }))
  };
}

function ptDashboardMarkup() {
  const summary = ptSummary();
  const top = summary.topCards.length ? summary.topCards.map(([name, count]) => `<tr><td>${name}</td><td>${count}</td></tr>`).join('') : '<tr><td>NENHUMA CARTA REGISTRADA</td><td>0</td></tr>';
  const recent = summary.recentPhases.length ? summary.recentPhases.map(entry => `<tr${entry.slow?' class="metric-warning"':''}><td>${entry.phase}</td><td>${entry.duration.toFixed(1)}s</td><td>${Number(entry.damageTaken || 0).toFixed(1)}</td><td>${entry.slow?'RITMO LENTO':entry.outcome}</td></tr>`).join('') : '<tr><td colspan="4">NENHUMA FASE REGISTRADA</td></tr>';
  const classes = summary.classes.length ? summary.classes.map(entry => `<tr><td>${entry.name}</td><td>${entry.phases}</td><td>${entry.averagePhase.toFixed(1)}s</td><td>${entry.damagePerPhase.toFixed(1)}</td><td>${entry.magicPerPhase.toFixed(1)}</td><td>${entry.dashesPerPhase.toFixed(1)}</td><td>${entry.resourceAverage.toFixed(0)}% · PRONTO ${entry.resourceReadyPercent.toFixed(0)}%</td></tr>`).join('') : '<tr><td colspan="7">JOGUE UMA RUN PARA CALIBRAR AS CLASSES</td></tr>';
  return `<div class="panel metrics-panel"><p class="sub gold">MÉTRICAS LOCAIS DE PLAYTEST</p><p class="metrics-note">ARMAZENADAS SOMENTE NESTE COMPUTADOR · RUNS COM CHEAT SÃO SEPARADAS</p><div class="metrics-grid"><div class="metric-box">RUNS<br><strong>${summary.runs}</strong></div><div class="metric-box">FASES<br><strong>${summary.phases}</strong></div><div class="metric-box">MORTES<br><strong>${summary.deaths}</strong></div><div class="metric-box">RITMO LENTO<br><strong>${summary.slowPhases}</strong></div><div class="metric-box">TEMPO MÉDIO<br><strong>${summary.averagePhase.toFixed(1)}s</strong></div><div class="metric-box">DANO/FASE<br><strong>${summary.averageDamage.toFixed(1)}</strong></div></div><div class="metrics-columns"><div class="metrics-card"><h3>CARTAS MAIS ESCOLHIDAS</h3><table class="metrics-table">${top}</table><p class="metrics-note">RUNS COM CHEAT: ${summary.cheated} · CRISTAIS: ${summary.crystals} · SONHOS PERFEITOS: ${summary.perfectDreams}<br>ATAQUES: ${summary.attacks} · MAGIAS: ${summary.magicCasts} · DASHES: ${summary.dashes}</p></div><div class="metrics-card"><h3>FASES RECENTES</h3><table class="metrics-table"><tr><td>FASE</td><td>TEMPO</td><td>DANO</td><td>RESULTADO</td></tr>${recent}</table></div></div><div class="metrics-card metrics-class-card"><h3>COMPARAÇÃO ENTRE CLASSES</h3><table class="metrics-table"><tr><td>CLASSE</td><td>FASES</td><td>TEMPO</td><td>DANO</td><td>MAGIA</td><td>DASH</td><td>RECURSO</td></tr>${classes}</table></div><div class="shop" style="margin-top:10px"><button class="btn" onclick="HimikoPlaytest.back()">VOLTAR</button><button class="btn" onclick="HimikoPlaytest.confirmClear()">APAGAR MÉTRICAS</button></div></div>`;
}

function ptOpenDashboard() {
  state = 'metrics';
  paused = false;
  O.style.display = 'flex';
  O.innerHTML = ptDashboardMarkup();
}

function ptAttachTitleButton() {
  if (state !== 'meta') return;
  const shop = O.querySelector('.shop');
  if (!shop || shop.querySelector('[data-playtest-metrics]')) return;
  const button = document.createElement('button');
  button.className = 'btn';
  button.dataset.playtestMetrics = '1';
  button.textContent = 'MÉTRICAS LOCAIS';
  button.onclick = ptOpenDashboard;
  shop.appendChild(button);
}

function ptConfirmClear() {
  O.innerHTML = `<div class="panel"><p class="sub gold">APAGAR MÉTRICAS LOCAIS?</p><p class="reward">ISSO REMOVE O HISTÓRICO DE PLAYTEST DESTE COMPUTADOR.<br>NÃO ALTERA MEMÓRIAS, MEMENTOS OU RECORDES.</p><div class="shop"><button class="btn" onclick="HimikoPlaytest.clear()">SIM, APAGAR</button><button class="btn" onclick="HimikoPlaytest.open()">CANCELAR</button></div></div>`;
}

function ptClearDatabase() {
  ptDatabase.runs.length = 0;
  ptActiveRun = null;
  ptActivePhase = null;
  ptActiveBonus = null;
  try { localStorage.removeItem(PLAYTEST_STORAGE_KEY); } catch (_) {}
  ptOpenDashboard();
}

ptCloseInterruptedRuns();

const ptBeginRunBase = HimikoMeta.beginRun;
HimikoMeta.beginRun = function (...args) { ptNewRun(args[0]); return ptBeginRunBase(...args); };

const ptChooseMagicBase = chooseMagic;
chooseMagic = function (id) {
  const result = ptChooseMagicBase(id);
  if (ptActiveRun) {
    ptActiveRun.classId = +id;
    ptActiveRun.school = schoolBuilds[id]?.name || magicBook[id]?.name || String(id);
    ptPersist();
  }
  return result;
};

const ptSpawnWaveBase = spawnWave;
spawnWave = function () { const result = ptSpawnWaveBase(); ptBeginPhase(); return result; };

const ptShootBase = shoot;
shoot = function () {
  const beforeBullets = P.bullets.length, beforeAttacks = P.classAttackCount || 0;
  const result = ptShootBase();
  const created = P.bullets.slice(beforeBullets).filter(projectile => !projectile.classMeleeMarker).length;
  if (created > 0 || (P.classAttackCount || 0) > beforeAttacks || result === true) {
    ptRecordAction('attacks', 1);
    ptRecordAction('projectiles', created);
  }
  return result;
};

const ptCastBase = cast;
cast = function () {
  const manaBefore = P.mana;
  const result = ptCastBase();
  if (P.mana < manaBefore) ptRecordAction('magicCasts', 1);
  return result;
};

const ptUpdateBase = update;
update = function (dt) {
  let sampleDt = 0;
  if (ptActiveRun && state === 'play' && !paused) {
    if (P.bonus && ptActiveBonus) ptActiveBonus.elapsed += dt;
    else if (ptActivePhase && !ptActivePhase.ended) {
      ptActivePhase.elapsed += dt;
      ptActivePhase.peakActive = Math.max(ptActivePhase.peakActive, enemies.length);
      sampleDt = Math.max(0, Number(dt) || 0);
    }
  }
  const result = ptUpdateBase(dt);
  if (sampleDt > 0) ptSampleClassLoop(sampleDt);
  return result;
};

const ptLevelCardBase = levelCard;
levelCard = function () {
  const result = ptLevelCardBase();
  if (ptActivePhase && state !== 'play') ptFinalizePhase('concluída');
  return result;
};

const ptHurtBase = hurt;
hurt = function (damage) {
  const hp = P.hp, shield = P.shield;
  const result = ptHurtBase(damage);
  if (ptActiveRun) {
    const taken = Math.max(0, hp - P.hp);
    ptActiveRun.damageTaken += taken;
    if (ptActivePhase) ptActivePhase.damageTaken += taken;
    if (P.shield < shield) ptActiveRun.shieldHits++;
    if (state === 'dead') ptFinalizeRun('morte');
  }
  return result;
};

const ptKillBase = kill;
kill = function (enemy) {
  const valid = !enemy.dead;
  const result = ptKillBase(enemy);
  if (valid && enemy.dead && ptActiveRun) {
    ptActiveRun.kills++;
    if (ptActivePhase) ptActivePhase.kills++;
  }
  return result;
};

const ptApplyCardBase = applyCard;
applyCard = function (card, power, die) {
  const result = ptApplyCardBase(card, power, die);
  if (ptActiveRun) {
    const entry = { phase, name: card[0], key: card[3], die, power: Number(power.toFixed ? power.toFixed(2) : power), aspect: typeof chosenAspect === 'object' ? chosenAspect.name : 'PURA' };
    ptActiveRun.cards.push(entry);
    const lastPhase = ptActiveRun.phases[ptActiveRun.phases.length - 1];
    if (lastPhase && lastPhase.phase === phase) lastPhase.reward = entry;
    ptPersist();
  }
  return result;
};

const ptStartBonusBase = startBonus;
startBonus = function () {
  if (ptActivePhase && !ptActivePhase.ended) ptFinalizePhase('concluída');
  const result = ptStartBonusBase();
  if (ptActiveRun) {
    ptActiveBonus = { phase, elapsed: 0, caught: 0, perfect: false, rewards: { mana: 0, health: 0, fragment: 0 } };
    ptActiveRun.bonuses.push(ptActiveBonus);
    ptPersist();
  }
  return result;
};

const ptCollectCrystalBase = collectCrystal;
collectCrystal = function (crystal) {
  /* O slime agora é chutado e permanece visível por alguns quadros. Contar
     somente quando ele ficava `dead` fazia toda captura parecer perdida nas
     métricas locais. */
  const valid = !crystal.dead && !crystal.captured;
  const result = ptCollectCrystalBase(crystal);
  if (valid && (crystal.captured || crystal.dead) && ptActiveBonus) {
    ptActiveBonus.caught++;
    ptActiveBonus.rewards[crystal.k] = (ptActiveBonus.rewards[crystal.k] || 0) + 1;
  }
  return result;
};

const ptFinishBonusBase = finishBonus;
finishBonus = function () {
  const result = ptFinishBonusBase();
  if (ptActiveBonus) {
    ptActiveBonus.duration = Math.round(ptActiveBonus.elapsed * 100) / 100;
    /* A caçada só é perfeita se a própria fase a confirmou — isto inclui
       recuperar cartas que caíram no chão antes de sair. */
    ptActiveBonus.perfect = Boolean(bonusRun?.perfect);
    ptActiveBonus = null;
    ptPersist();
  }
  return result;
};

const ptDevActionBase = devAction;
devAction = function (action) {
  if (ptActiveRun) ptActiveRun.cheated = true;
  const result = ptDevActionBase(action);
  ptPersist();
  return result;
};

const ptAbandonBase = HimikoMeta.abandonRun;
HimikoMeta.abandonRun = function () { ptFinalizeRun('abandonada'); return ptAbandonBase(); };

const ptShowTitleBase = HimikoMeta.showTitle;
HimikoMeta.showTitle = function () { const result = ptShowTitleBase(); ptAttachTitleButton(); return result; };

globalThis.HimikoPlaytest = Object.freeze({
  open: ptOpenDashboard,
  back: () => HimikoMeta.showTitle(),
  confirmClear: ptConfirmClear,
  clear: ptClearDatabase,
  summary: () => JSON.parse(JSON.stringify(ptSummary())),
  snapshot: () => JSON.parse(JSON.stringify(ptDatabase))
});

ptAttachTitleButton();
