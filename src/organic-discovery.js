/* Descoberta orgânica: o combate apresenta as regras e o arquivo registra o que foi observado. */
const ORGANIC_DISCOVERY_VERSION = '1.2.0';
const DISCOVERY_SAVE_KEY = 'himiko_threat_archive_v1';

const organicThreats = Object.freeze({
  duelist: { name: 'DUELISTA DE PACOTES', glyph: 'D', color: '#c68fff', phase: 1, trace: 'Pressão de contato · disparos velozes em intervalos curtos.' },
  assassin: { name: 'ASSASSINO DE PROCESSOS', glyph: 'A', color: '#ff80cb', phase: 4, trace: 'Pouca integridade · velocidade extrema · contato devastador.' },
  sentinel: { name: 'SENTINELA SPYWARE', glyph: 'S', color: '#d9a43f', phase: 7, trace: 'Circula o alvo · para para instalar minas no próprio caminho.' },
  tank: { name: 'TANQUE DE CACHE', glyph: 'T', color: '#ffd18b', phase: 8, trace: 'Blindagem alta · avança para contato · orbe lento perseguidor.' },
  elite: { name: 'VÍRUS MUTANTE', glyph: 'E', color: '#ffe47d', phase: 5, trace: 'Uma mutação altera atributos e deixa uma assinatura dourada.' },
  mini: { name: 'NÚCLEO BLINDADO', glyph: 'M', color: '#ffe29a', phase: 5, trace: 'Integridade elevada · versão ampliada de uma ameaça conhecida.' },
  sniper: { name: 'SNIPER PHISHING', glyph: 'N', color: '#ff5ea8', phase: 11, trace: 'Mira por 3 segundos · tiro crítico · reposiciona após disparar.' },
  ddos: { name: 'NÓ DDOS', glyph: 'W', color: '#ff6b70', phase: 25, trace: 'Ergue três muralhas de pacotes · encontre a abertura ou perfure a rajada.' },
  threadlock: { name: 'THREADLOCK', glyph: 'L', color: '#65f0d0', phase: 31, trace: 'Trava a posição · dash, cobertura ou dano concentrado interrompem o vínculo.' }
});

function loadThreatArchive() {
  try {
    const parsed = JSON.parse(localStorage.getItem(DISCOVERY_SAVE_KEY) || '{}');
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (_) {
    return {};
  }
}

const threatArchive = loadThreatArchive();
P.discoveredThreats = threatArchive;

function saveThreatArchive() {
  try { localStorage.setItem(DISCOVERY_SAVE_KEY, JSON.stringify(threatArchive)); } catch (_) {}
}

function threatDefinition(key) {
  if (!key.startsWith('boss:')) return organicThreats[key];
  const index = Math.max(0, Math.min(bossPantheon.length - 1, Number(key.split(':')[1]) || 0));
  const boss = bossPantheon[index];
  return {
    name: boss.name,
    glyph: 'B',
    color: boss.color,
    phase: (index + 1) * BALANCE_CONFIG.cycleLength,
    trace: `${boss.title} · assinatura: ${boss.special}.`
  };
}

function threatKeysForEnemy(enemy) {
  if (enemy.boss) return [`boss:${enemy.bossIdentity || 0}`];
  const keys = organicThreats[enemy.type] ? [enemy.type] : [];
  if (enemy.elite) keys.push('elite');
  if (enemy.mini) keys.push('mini');
  return keys;
}

function registerEnemyDiscovery(enemy) {
  if (!enemy || enemy.organicObserved || enemy.entering) return false;
  enemy.organicObserved = true;
  let found = false;
  for (const key of threatKeysForEnemy(enemy)) {
    const definition = threatDefinition(key);
    if (!definition) continue;
    if (!threatArchive[key]) {
      threatArchive[key] = { firstPhase: phase, sightings: 0, kills: 0 };
      found = true;
    }
    threatArchive[key].sightings = (threatArchive[key].sightings || 0) + 1;
  }
  if (found && !enemy.rootkitSummonOwner) {
    enemy.organicPulse = 2.8;
    enemy.organicDiscoveryColor = enemy.color;
    particles.push({ x: enemy.x, y: enemy.y, r: enemy.r + 5, life: .55, ring: true, c: enemy.color });
    sfx('discovery');
  }
  saveThreatArchive();
  return found;
}

function recordThreatKill(enemy) {
  for (const key of threatKeysForEnemy(enemy)) {
    if (!threatArchive[key]) continue;
    threatArchive[key].kills = (threatArchive[key].kills || 0) + 1;
  }
  saveThreatArchive();
}

function demotePrematureElite(enemy) {
  if (!enemy.elite) return enemy;
  for (const mod of enemy.mods || []) {
    if (mod === 'RÁPIDO') enemy.spd /= 1.45;
    if (mod === 'BLINDADO') { enemy.hp /= 1.85; enemy.max = enemy.hp; }
    if (mod === 'VAMPÍRICO') delete enemy.vamp;
    if (mod === 'EXPLOSIVO') delete enemy.explode;
    if (mod === 'REFLETOR') delete enemy.reflect;
  }
  const colors = { tank: '#ffd18b', sentinel: '#d9a43f', duelist: '#c68fff', assassin: '#ff80cb', sniper: '#ff5ea8', ddos: '#ff6b70', threadlock: '#65f0d0' };
  enemy.elite = false;
  enemy.mods = [];
  enemy.color = colors[enemy.type] || enemy.color;
  return enemy;
}

const organicEnemyFactory = makeEnemy;
makeEnemy = function (type, boss = false, mini = false) {
  const enemy = organicEnemyFactory(type, boss, mini);
  /* As mutações também entram em três passos: 1, 2 e 3 elites nas fases 13–15. */
  if (!boss && encounterCycle() === 0 && encounterStep() <= organicThreats.elite.phase + 2) demotePrematureElite(enemy);
  if (!boss) {
    const attackInterval = enemy.earlyAttackInterval || 1;
    enemy.organicShotClock = r(2.2, 4.4) * attackInterval;
  } else if (phase === BALANCE_CONFIG.cycleLength) {
    /* O primeiro chefe usa a referência fixa da fase com margem extra
       para aprender seus padrões e gerenciar os invocados. */
    const pressure = BALANCE_CONFIG.firstBossPressure(1);
    enemy.hp *= pressure.health || 1;
    enemy.max = enemy.hp;
    enemy.spd *= pressure.speed;
    enemy.contact *= pressure.damage;
    enemy.shot *= pressure.damage;
    enemy.rate *= pressure.attackInterval;
    enemy.identityCooldown *= pressure.specialInterval;
    enemy.firstBossPressure = pressure;
  }
  return enemy;
};

function softenFirstEncounter(enemy, key) {
  if (!enemy) return enemy;
  enemy.discoveryIntro = key;
  enemy.hp *= key === 'mini' ? .58 : .84;
  enemy.max = enemy.hp;
  enemy.contact *= key === 'mini' ? .58 : .72;
  enemy.shot *= key === 'mini' ? .58 : .72;
  enemy.spd *= .88;
  enemy.clock = Math.max(enemy.clock || 0, 1.6);
  enemy.trap = Math.max(enemy.trap || 0, 2.4);
  if (enemy.type === 'sniper') enemy.sniperCharge = 3;
  return enemy;
}

function promoteFirstElite(enemy) {
  demotePrematureElite(enemy);
  enemy.elite = true;
  enemy.mods = ['RÁPIDO'];
  enemy.color = organicThreats.elite.color;
  enemy.spd *= 1.12;
  enemy.hp *= 1.12;
  enemy.max = enemy.hp;
  return enemy;
}

function earlyThreatPool(step) {
  if (step <= 3) return ['duelist'];
  if (step <= 6) return ['duelist', 'assassin'];
  if (step <= 9) return ['duelist', 'assassin', 'sentinel'];
  return ['tank', 'duelist', 'assassin', 'sentinel'];
}

function addThreats(roster, type, amount) {
  for (let index = 0; index < amount; index++) roster.push(makeEnemy(type));
}

function fillThreatRoster(roster, total, pool) {
  while (roster.length < total) roster.push(makeEnemy(pick(pool)));
  return roster;
}

function firstCycleRoster(total, step) {
  const roster = [];
  if (step <= 3) return fillThreatRoster(roster, total, ['duelist']);

  if (step <= 6) {
    addThreats(roster, 'assassin', step - 3);
    return fillThreatRoster(roster, total, ['duelist']);
  }

  if (step <= 9) {
    if (step >= 8) addThreats(roster, 'tank', step - 7);
    addThreats(roster, 'sentinel', step - 6);
    addThreats(roster, 'assassin', Math.min(3, total - roster.length));
    return fillThreatRoster(roster, total, ['duelist', 'assassin']);
  }

  if (step <= 12) {
    addThreats(roster, 'tank', step - 9);
    addThreats(roster, 'sentinel', Math.min(3, total - roster.length));
    addThreats(roster, 'assassin', Math.min(3, total - roster.length));
    return fillThreatRoster(roster, total, ['duelist', 'assassin', 'sentinel']);
  }

  const tankCount = Math.min(5, 3 + Math.floor((step - 13) / 3));
  addThreats(roster, 'tank', tankCount);
  addThreats(roster, 'sentinel', Math.min(3, total - roster.length));
  addThreats(roster, 'assassin', Math.min(3, total - roster.length));
  fillThreatRoster(roster, total, earlyThreatPool(step));
  return roster;
}

function enforceSniperIntroduction(roster, desired) {
  let sniperIndexes = roster.map((enemy, index) => enemy.type === 'sniper' ? index : -1).filter(index => index >= 0);
  while (sniperIndexes.length > desired) {
    const index = sniperIndexes.pop();
    roster[index] = makeEnemy('duelist');
  }
  while (sniperIndexes.length < desired) {
    let index = -1;
    for (let candidate = roster.length - 1; candidate >= 0; candidate--) {
      if (!roster[candidate].boss && !roster[candidate].mini && roster[candidate].type !== 'tank' && roster[candidate].type !== 'sniper') { index = candidate; break; }
    }
    if (index < 0) break;
    roster[index] = makeEnemy('sniper');
    sniperIndexes.push(index);
  }
  /* Tanques preservam a dianteira, mas os novos Snipers entram no primeiro reforço visível. */
  const snipers = roster.filter(enemy => enemy.type === 'sniper');
  const remaining = roster.filter(enemy => enemy.type !== 'sniper');
  let tankFront = 0;
  while (tankFront < remaining.length && remaining[tankFront].type === 'tank' && !remaining[tankFront].mini) tankFront++;
  roster.splice(0, roster.length, ...remaining.slice(0, tankFront), ...snipers, ...remaining.slice(tankFront));
  return roster;
}

const organicRosterBase = encounterRoster;
encounterRoster = function (total, cycle, step) {
  if (cycle !== 0) {
    const roster = organicRosterBase(total, cycle, step);
    if (cycle === 1 && step <= 3) {
      enforceSniperIntroduction(roster, step);
      if (step === 1) softenFirstEncounter(roster.find(enemy => enemy.type === 'sniper'), 'sniper');
    }
    return roster;
  }

  const debut = { 1: 'duelist', 4: 'assassin', 7: 'sentinel', 5: 'mini', 8: 'tank' }[step];
  const roster = firstCycleRoster(total, step);
  if (step <= organicThreats.elite.phase + 2) roster.forEach(demotePrematureElite);

  let debutEnemy = debut && !['elite', 'mini'].includes(debut)
    ? roster.find(enemy => enemy.type === debut)
    : null;
  if (step === organicThreats.elite.phase) {
    const eliteCount = step - organicThreats.elite.phase + 1;
    const candidates = [
      ...roster.filter(enemy => enemy.type === 'duelist'),
      ...roster.filter(enemy => enemy.type !== 'duelist' && !enemy.mini)
    ];
    const promoted = candidates.slice(0, eliteCount);
    for (const enemy of promoted) promoteFirstElite(enemy);
    const remaining = roster.filter(enemy => !promoted.includes(enemy));
    let tankFront = 0;
    while (tankFront < remaining.length && remaining[tankFront].type === 'tank' && !remaining[tankFront].mini) tankFront++;
    roster.splice(0, roster.length, ...remaining.slice(0, tankFront), ...promoted, ...remaining.slice(tankFront));
    if (debut === 'elite') debutEnemy = candidates[0];
  }
  if (step === organicThreats.mini.phase) {
    const mini = softenFirstEncounter(makeEnemy('tank', false, true), 'mini');
    roster.splice(Math.min(1, roster.length), 0, mini);
    debutEnemy = mini;
  }
  if (debutEnemy && debut !== 'mini') softenFirstEncounter(debutEnemy, debut);
  return roster;
};

const organicReleaseBase = releaseQueuedEnemies;
releaseQueuedEnemies = function (count = 1, force = false) {
  if (force && encounterCycle() === 0) {
    const presentationSize = { 4: 3, 5: 3, 7: 3, 8: 3 }[encounterStep()];
    if (presentationSize) count = Math.min(count, presentationSize);
  }
  return organicReleaseBase(count, force);
};

const organicSpawnBase = spawnWave;
spawnWave = function () {
  organicSpawnBase();
  if (encounterCycle() === 0 && phase < BALANCE_CONFIG.cycleLength && encounterDirector.active) {
    const introductions = { 1: 'PRIMEIRO CONTATO · DUELISTAS', 4: 'NOVA AMEAÇA · ASSASSINO', 7: 'NOVA AMEAÇA · SENTINELA', 5: 'NÚCLEO BLINDADO DETECTADO', 8: 'NOVA AMEAÇA · TANQUE' };
    const presentationRest = introductions[encounterStep()] ? 1.45 : 1.05;
    encounterDirector.rest = Math.max(encounterDirector.rest, presentationRest);
    notice = introductions[encounterStep()] || `FASE ${phase}`;
  } else if (phase === BALANCE_CONFIG.cycleLength + 1 && encounterDirector.active) {
    encounterDirector.rest = 1.45;
    notice = 'NOVA AMEAÇA · SNIPER';
  }
};

const organicEnemyUpdateBase = updateEnemy;
updateEnemy = function (enemy, dt) {
  // The Queen's painted seals own this arrival. Keep the supplemental shot
  // clock asleep while the shared update consumes the materialization grace.
  if (enemy.rootkitSummonTime > 0) { organicEnemyUpdateBase(enemy, dt); return; }
  // These two mobs are treated as melee units by an older AI layer. Own the
  // ranged wind-up here so that layer cannot swallow or change the shot type.
  if (enemy.organicShotPending && !enemy.entering && !enemy.dead) {
    if (P.freeze > 0) return;
    enemy.hit -= dt;
    enemy.touch -= dt;
    enemy.tele = Math.max(0, enemy.tele - dt);
    if (enemy.tele <= 0) {
      enemy.organicShotPending = false;
      enemyShoot(enemy);
    }
    return;
  }
  const wasEntering = !!enemy.entering;
  const trapStart = traps.length;
  organicEnemyUpdateBase(enemy, dt);
  if (!enemy.boss && encounterCycle() === 0 && encounterStep() < 20 && traps.length > trapStart) {
    const pressure = BALANCE_CONFIG.earlyPressure(0, encounterStep(), P.gameDifficulty);
    const difficulty = BALANCE_CONFIG.difficultyMultipliers(BALANCE_CONFIG.phaseDifficulty(P.cyclesCleared, phase, P.gameDifficulty));
    traps.slice(trapStart).forEach(trap => {
      if (trap.bossTrap) return;
      trap.d *= pressure.damage * difficulty.damage;
      const warningGrace = Math.max(0, pressure.attackInterval - 1) * .55;
      trap.arm = (trap.arm || 0) + warningGrace;
      trap.armTotal = Math.max(trap.armTotal || 0, trap.arm);
    });
  }
  if ((wasEntering && !enemy.entering) || (!enemy.entering && !enemy.organicObserved)) registerEnemyDiscovery(enemy);
  enemy.organicPulse = Math.max(0, (enemy.organicPulse || 0) - dt);
  if (enemy.entering || enemy.dead || enemy.boss || P.freeze > 0) return;

  if (enemy.type === 'tank' || enemy.type === 'duelist') {
    enemy.organicShotClock = (enemy.organicShotClock || 0) - dt;
    const distance = Math.hypot(P.x - enemy.x, P.y - enemy.y);
    const interval = (enemy.type === 'tank' ? r(3.65, 4.35) : r(2.25, 2.85)) * (enemy.earlyAttackInterval || 1) / (enemy.difficultyAttackTempo || 1);
    if (enemy.organicShotClock <= 0 && distance < 440 && !(enemy.tele > 0)) {
      enemy.teleX = P.x;
      enemy.teleY = P.y;
      // The supplemental shot obeys the same visible, locked-aim preparation.
      // Never fire invisibly over a warning already in progress.
      enemy.tele = .52;
      enemy.organicShotPending = true;
      enemy.organicShotClock = interval;
    }
  }
};

const organicKillBase = kill;
kill = function (enemy) {
  const valid = !enemy.dead;
  if (valid) registerEnemyDiscovery(enemy);
  organicKillBase(enemy);
  if (valid && enemy.dead) recordThreatKill(enemy);
};

function threatArchiveMarkup() {
  const entries = Object.entries(threatArchive)
    .map(([key, record]) => ({ key, record, definition: threatDefinition(key) }))
    .filter(entry => entry.definition)
    .sort((a, b) => a.record.firstPhase - b.record.firstPhase || a.definition.phase - b.definition.phase);
  if (!entries.length) return '<div class="threat-archive"><div class="threat-archive-title">AMEAÇAS OBSERVADAS · 0</div></div>';
  return `<div class="threat-archive"><div class="threat-archive-title">AMEAÇAS OBSERVADAS · ${entries.length}</div><div class="threat-list">${entries.map(({ record, definition }) => `<div class="threat-entry" style="--threat-color:${definition.color}"><strong>${definition.glyph} · ${definition.name}</strong><br>${definition.trace}<br><small>PRIMEIRO CONTATO: FASE ${record.firstPhase} · ABATES ${record.kills || 0}</small></div>`).join('')}</div></div>`;
}

function compactThreatLegend() {
  return Object.entries(organicThreats)
    .filter(([key]) => threatArchive[key] && !['elite', 'mini'].includes(key))
    .map(([, definition]) => `<span class="threat-glyph">${definition.glyph}</span> ${definition.name.split(' ')[0]}`)
    .join(' · ');
}

function drawOrganicCues() {
  const now = performance.now();
  x.save();
  for (const enemy of enemies) {
    if(enemy.rootkitSummonOwner || enemy.boss&&enemy.bossIdentity===0)continue; // Her authored seals own the arrival cue.
    if (enemy.entering && enemy.entryTarget) {
      const pulse = 9 + Math.sin(now / 100) * 3;
      x.globalAlpha = .7;
      x.strokeStyle = enemy.color;
      x.lineWidth = 2;
      x.setLineDash([3, 4]);
      x.beginPath();
      x.arc(enemy.entryTarget.x, enemy.entryTarget.y, pulse, 0, Math.PI * 2);
      x.stroke();
      x.setLineDash([]);
    }
    if (enemy.organicPulse > 0 && !enemy.entering) {
      const progress = 1 - enemy.organicPulse / 2.8;
      x.globalAlpha = Math.max(0, enemy.organicPulse / 2.8) * .8;
      x.strokeStyle = enemy.organicDiscoveryColor || enemy.color;
      x.lineWidth = 3;
      x.beginPath();
      x.arc(enemy.x, enemy.y, enemy.r + 10 + progress * 28, 0, Math.PI * 2);
      x.stroke();
    }
  }
  for (const projectile of enemyBullets) {
    if (!projectile.homing) continue;
    x.globalAlpha = .72;
    x.strokeStyle = '#ffe29a';
    x.lineWidth = 1;
    x.beginPath();
    x.arc(projectile.x, projectile.y, projectile.r + 4 + Math.sin(now / 85) * 1.5, 0, Math.PI * 2);
    x.stroke();
  }
  for (const trap of traps) {
    if (!(trap.arm > 0)) continue;
    const ratio = 1 - trap.arm / (trap.armTotal || .7);
    x.globalAlpha = .85;
    x.strokeStyle = ratio > .72 ? '#ff75bb' : '#8edfff';
    x.lineWidth = 2;
    x.setLineDash([2, 3]);
    x.beginPath();
    x.arc(trap.x, trap.y, trap.r + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
    x.stroke();
    x.setLineDash([]);
  }
  x.restore();
}

let lastThreatLegend = '';
const organicDrawBase = draw;
draw = function () {
  organicDrawBase();
  drawOrganicCues();
  const legend = state === 'play' && !P.bonus ? compactThreatLegend() : '';
  if (legend !== lastThreatLegend) {
    lastThreatLegend = legend;
    const node = document.querySelector('.key');
    if (node) node.innerHTML = legend;
  }
};

const organicPauseBase = showPolishedPause;
showPolishedPause = function () {
  organicPauseBase();
  const shop = O.querySelector('.shop');
  if (!shop || O.querySelector('.threat-archive')) return;
  const archive = document.createElement('details');
  archive.className = 'pause-build pause-threats';
  archive.innerHTML = `<summary>ARQUIVO DE INIMIGOS</summary>${threatArchiveMarkup()}`;
  shop.parentNode.insertBefore(archive, shop.nextSibling);
};

const persistentHint = document.querySelector('.hint');
if (persistentHint) persistentHint.style.display = 'none';

if (globalThis.HimikoMeta && HimikoMeta.resetSave) {
  const organicResetSave = HimikoMeta.resetSave;
  HimikoMeta.resetSave = function () {
    for (const key of Object.keys(threatArchive)) delete threatArchive[key];
    try { localStorage.removeItem(DISCOVERY_SAVE_KEY); } catch (_) {}
    lastThreatLegend = '';
    return organicResetSave();
  };
}
