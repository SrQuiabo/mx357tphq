/* Ameaças de contrajogo: pressão contra cadência infinita sem invalidar builds. */
(() => {
  'use strict';

  const VERSION = '1.3.0-continuous-reaction';
  const DDOS_PHASE = 25;
  const THREADLOCK_PHASE = 31;
  const DDOS_ROWS = 3;
  const DDOS_SLOTS = 7;
  const DDOS_COOLDOWN = 4.5;
  const THREAD_TRACK = .7;
  const THREAD_LOCK_WINDOW = .25;
  const THREAD_COOLDOWN = 6;
  const THREAD_INTERRUPT_RATIO = .12;
  const THREAD_DOME_AREA_RATIO = .30;
  const THREAD_DOME_DURATION = 3.25;
  const THREAD_DOME_MOBILITY = .55;
  const THREAD_SUPPRESSION_DURATION = 2.75;
  const ddosVolleyOwners = new Set();
  const threadlockOwners = new Set();
  let threadDomes = [];
  let threadShocks = [];
  let windupRest = 0;

  // Smoothstep has zero slope at both boundaries: level 41 cannot suddenly
  // remove the rules learned in 21–40. Reaction floors persist in endless mode;
  // enemy stats and simultaneous owner limits still follow their own growth.
  function reactionProfile(stage = phase) {
    const level = Math.max(1, Math.floor(Number(stage) || 1));
    const t = Math.max(0, Math.min(1, (level - 40) / 40));
    const pressure = t * t * (3 - 2 * t);
    return {
      active: level >= 21,
      pressure,
      sniperLock: .32 - .10 * pressure,
      warningGap: Math.max(.25, .45 - difficultyRank() * .1) * (1 - .45 * pressure),
      wallSpacing: level >= 21 ? 36 : 17,
      wallShift: level >= 21 ? 36 * pressure : 0
    };
  }
  function reserveWindup() {
    const profile = reactionProfile();
    if (!profile.active || phase % BALANCE_CONFIG.cycleLength === 0) return true;
    if (windupRest > 0) return false;
    windupRest = profile.warningGap;
    return true;
  }

  P.threadSlow = P.threadSlow || 0;
  P.threadVulnerable = P.threadVulnerable || 0;
  P.threadStutter = P.threadStutter || 0;
  P.threadDomeActive = Boolean(P.threadDomeActive);
  P.threadSuppressed = Math.max(0, Number(P.threadSuppressed) || 0);
  P.threadSuppressionMax = Math.max(0, Number(P.threadSuppressionMax) || 0);

  function domeRadius() {
    /* πr² = 30% da área jogável, desconsiderando a faixa do HUD. */
    return Math.round(Math.sqrt(W * Math.max(1, H - 51) * THREAD_DOME_AREA_RATIO / Math.PI));
  }

  function playerInsideThreadDome(dome) {
    return Boolean(dome && Math.hypot(P.x - dome.x, P.y - dome.y) <= dome.radius - (P.r || 0) * .35);
  }

  function clearThreadDome(owner = null) {
    threadDomes = owner ? threadDomes.filter(dome => dome.owner !== owner) : [];
    P.threadDomeActive = threadDomes.length > 0;
  }

  function clearThreadSuppression() {
    P.threadSuppressed = 0;
    P.threadSuppressionMax = 0;
  }

  function ownerActive(owner) {
    return Boolean(owner && !owner.dead && owner.hp > 0 && enemies.includes(owner));
  }

  function difficultyRank() {
    /* BALANCE_CONFIG é uma constante de escopo global (não uma propriedade
       de window em todos os ambientes de teste), por isso usamos os dois
       caminhos de leitura. */
    const config = typeof BALANCE_CONFIG !== 'undefined' ? BALANCE_CONFIG : globalThis.BALANCE_CONFIG;
    return Number(config?.difficultyProfile?.(P.gameDifficulty)?.rank) || 0;
  }

  function encounterStage() { return Math.max(1, Math.floor(Number(phase) || 1)); }

  function simultaneousAttackLimit(type, stage = encounterStage()) {
    const rank = Math.max(0, difficultyRank());
    if (type === 'ddos') {
      const lateGrowth = Math.floor(Math.max(0, stage - 180) / 120);
      return 1 + rank + lateGrowth;
    }
    /* Dois domos já pedem muita leitura. Sobrecarga e Colapso liberam mais
       de um; Padrão só recebe a segunda ameaça bem tarde na run. */
    const rankBonus = rank >= 1 ? 1 : 0;
    const lateGrowth = Math.floor(Math.max(0, stage - 220) / 160);
    return 1 + rankBonus + lateGrowth;
  }

  function rosterThreatAmount(type, stage = encounterStage()) {
    if (type === 'ddos' && stage <= DDOS_PHASE) return 1;
    if (type === 'threadlock' && stage <= THREADLOCK_PHASE) return 1;
    const rank = Math.max(0, difficultyRank());
    const lateGrowth = Math.floor(Math.max(0, stage - 160) / 120);
    return 1 + rank + lateGrowth;
  }

  function clearOrphanOwners() {
    for (const owner of ddosVolleyOwners) if (!ownerActive(owner)) ddosVolleyOwners.delete(owner);
    for (const owner of threadlockOwners) if (!ownerActive(owner)) {
      threadlockOwners.delete(owner);
      clearThreadDome(owner);
    }
    threadDomes = threadDomes.filter(dome => ownerActive(dome.owner));
    P.threadDomeActive = threadDomes.length > 0;
  }

  const advancedVirusFactory = makeEnemy;
  makeEnemy = function (type, boss = false, mini = false) {
    if (type !== 'ddos' && type !== 'threadlock') return advancedVirusFactory(type, boss, mini);
    const enemy = advancedVirusFactory('duelist', false, mini);
    enemy.type = type;
    enemy.navAgent = true;
    enemy.elite = false;
    enemy.mods = [];
    delete enemy.vamp;
    delete enemy.explode;
    delete enemy.reflect;

    if (type === 'ddos') {
      enemy.mark = 'W';
      enemy.color = '#ff6b70';
      enemy.r = 16;
      enemy.hp *= 1.05;
      enemy.max = enemy.hp;
      enemy.spd *= .68;
      enemy.contact *= .25;
      enemy.shot *= .42;
      enemy.rate = DDOS_COOLDOWN;
      enemy.clock = r(1.35, 2.15);
      enemy.ddosCharge = 0;
      enemy.ddosRows = 0;
      enemy.ddosRowClock = 0;
      enemy.ddosGapSeed = Math.random() < .5 ? -1 : 1;
      enemy.pierce = 1;
    } else {
      enemy.mark = 'L';
      enemy.color = '#65f0d0';
      enemy.r = 13;
      /* Controlador de elite: antes possuía só 60% da vida de um Duelista e
         desaparecia antes de conseguir ler/ameaçar a arena. A resistência
         sobe por dificuldade, mas ele ainda pode ser interrompido por dano
         concentrado, dash ou quebra de linha de visão. */
      const rank = difficultyRank();
      enemy.hp *= 1.4 + Math.max(-1, rank) * .2;
      enemy.max = enemy.hp;
      enemy.bulletArmor = Math.max(enemy.bulletArmor || 0, .10 + Math.max(0, rank) * .035);
      enemy.spd *= 1.12;
      enemy.contact *= .16;
      enemy.shot = 0;
      enemy.rate = THREAD_COOLDOWN;
      enemy.threadCooldown = r(2.6, 3.8);
      enemy.threadState = 'idle';
      enemy.threadInterruptRatio = .17 + Math.max(-1, rank) * .02;
      enemy.threadTimer = 0;
      enemy.threadRecovery = 0;
      enemy.threadTargetX = enemy.x;
      enemy.threadTargetY = enemy.y;
    }
    return enemy;
  };

  function eligibleRosterIndex(roster) {
    for (let index = roster.length - 1; index >= 0; index--) {
      const enemy = roster[index];
      if (!enemy.boss && !enemy.mini && enemy.type !== 'tank' && enemy.type !== 'sniper' && enemy.type !== 'ddos' && enemy.type !== 'threadlock') return index;
    }
    return -1;
  }

  function injectThreat(roster, type, amount) {
    for (let count = 0; count < amount; count++) {
      const index = eligibleRosterIndex(roster);
      if (index < 0) break;
      roster[index] = makeEnemy(type);
    }
  }

  function scheduledDdos(stage) {
    if (stage < DDOS_PHASE || stage === THREADLOCK_PHASE) return false;
    if (stage === DDOS_PHASE) return true;
    return (stage - DDOS_PHASE) % 3 === 0 || (stage - DDOS_PHASE) % 7 === 0 || Math.random() < .2;
  }

  function scheduledThreadlock(stage) {
    if (stage < THREADLOCK_PHASE) return false;
    if (stage === THREADLOCK_PHASE) return true;
    return (stage - THREADLOCK_PHASE) % 4 === 0 || Math.random() < .18;
  }

  const advancedRosterBase = encounterRoster;
  encounterRoster = function (total, cycle, step) {
    const roster = advancedRosterBase(total, cycle, step);
    if (cycle === 0 || roster.some(enemy => enemy.boss)) return roster;
    const stage = cycle * BALANCE_CONFIG.cycleLength+step;
    if (scheduledDdos(stage)) injectThreat(roster, 'ddos', rosterThreatAmount('ddos', stage));
    if (scheduledThreadlock(stage)) injectThreat(roster, 'threadlock', rosterThreatAmount('threadlock', stage));
    return roster;
  };

  function lineClear(x1, y1, x2, y2, radius = 4) {
    return globalThis.HimikoNavigation?.segmentClear
      ? HimikoNavigation.segmentClear(x1, y1, x2, y2, radius)
      : true;
  }

  function moveAtRange(enemy, dt, desired, speedScale = 1) {
    const dx = P.x - enemy.x, dy = P.y - enemy.y, distance = Math.hypot(dx, dy) || 1;
    const side = enemy.tacticalSide || (enemy.tacticalSide = Math.random() < .5 ? -1 : 1);
    let vx = 0, vy = 0;
    if (distance < desired - 42) { vx -= dx / distance; vy -= dy / distance; }
    else if (distance > desired + 54) { vx += dx / distance; vy += dy / distance; }
    vx += -dy / distance * side * .34;
    vy += dx / distance * side * .34;
    const length = Math.hypot(vx, vy) || 1;
    enemy.navDesiredX = vx;
    enemy.navDesiredY = vy;
    move(enemy, vx / length * enemy.spd * speedScale * dt, vy / length * enemy.spd * speedScale * dt, enemy.r);
  }

  function applyContact(enemy) {
    const contact = globalThis.HimikoPlayerHitbox
      ? HimikoPlayerHitbox.intersectsCircle(enemy, 1)
      : Math.hypot(P.x - enemy.x, P.y - enemy.y) < P.r + enemy.r + 1;
    if (!contact || enemy.touch > 0 || P.dashGhost) return;
    hurt(enemy.contact);
    enemy.hp -= P.physical;
    enemy.touch = .58;
    const angle = Math.atan2(enemy.y - P.y, enemy.x - P.x);
    move(enemy, Math.cos(angle) * 18, Math.sin(angle) * 18, enemy.r);
  }

  function beginDdosWall(enemy) {
    if (!ddosVolleyOwners.has(enemy) && ddosVolleyOwners.size >= simultaneousAttackLimit('ddos')) return false;
    if (!reserveWindup()) return false;
    ddosVolleyOwners.add(enemy);
    enemy.ddosCharge = .55;
    enemy.ddosRows = 0;
    enemy.ddosAim = Math.atan2(P.y - enemy.y, P.x - enemy.x);
    enemy.ddosTargetX = P.x;
    enemy.ddosTargetY = P.y;
    // 72px between the two packets bordering the opening, minus their 12px
    // diameter = 60px clearance. The waist-to-boots hitbox is ~55px tall.
    const reaction = reactionProfile();
    enemy.ddosSlotSpacing = reaction.wallSpacing;
    enemy.ddosStableGap = reaction.active;
    enemy.ddosGapOffset = (enemy.ddosGapSeed || 1) * reaction.wallShift;
    // Alternate BETWEEN volleys, never between the three rows of one volley.
    // Store the offset at charge time so rendering and collision agree.
    enemy.ddosGapSeed = -(enemy.ddosGapSeed || 1);
    enemy.attackLabel = 'MURALHA DE PACOTES';
    globalThis.HimikoFeedback?.signal?.('ddos-wall', 'MURALHA DE PACOTES', '#ff6b70', { x: enemy.x, y: enemy.y }, { icon: '▦', gate: .35, life: .9, notice: true });
    return true;
  }

  function fireDdosRow(enemy) {
    const angle = enemy.ddosAim;
    const perpendicularX = -Math.sin(angle), perpendicularY = Math.cos(angle);
    const forwardX = Math.cos(angle), forwardY = Math.sin(angle);
    const row = DDOS_ROWS - enemy.ddosRows;
    const gap = enemy.ddosStableGap ? 0 : Math.max(-2, Math.min(2, enemy.ddosGapSeed * (row - 1)));
    for (let slot = -3; slot <= 3; slot++) {
      if (slot === gap) continue;
      const offset = slot * (enemy.ddosSlotSpacing || 17) + (enemy.ddosGapOffset || 0);
      const startX = enemy.x + forwardX * 20 + perpendicularX * offset;
      const startY = enemy.y + forwardY * 20 + perpendicularY * offset;
      /* A muralha herda a perfuração progressiva do DDoS. Assim, no jogo
         avançado ela não é apagada por uma única rajada da Himiko. */
      const packet = bullet('e', startX, startY, angle, 168, Math.max(1, enemy.shot), 6, '#ff6b70', enemy.pierce, 0);
      packet.visual = 'ddosPacket';
      packet.sourceType = 'ddos';
      packet.packetIntegrity = 2;
      packet.row = row;
      enemyBullets.push(packet);
    }
    globalThis.HimikoDdosFanArt?.onVolley?.(enemy);
    particles.push({ x: enemy.x, y: enemy.y, r: 7, life: .2, ring: true, c: '#ff6b70' });
    sfx('enemy');
  }

  function updateDdos(enemy, dt) {
    enemy.hit -= dt;
    enemy.touch -= dt;
    if (P.freeze > 0) return;
    if (typeof rescueStuckEnemy === 'function') rescueStuckEnemy(enemy);

    if (enemy.ddosCharge > 0) {
      enemy.ddosCharge -= dt;
      if (enemy.ddosCharge <= 0) {
        enemy.ddosRows = DDOS_ROWS;
        enemy.ddosRowClock = 0;
      }
      applyContact(enemy);
      return;
    }
    if (enemy.ddosRows > 0) {
      enemy.ddosRowClock -= dt;
      if (enemy.ddosRowClock <= 0) {
        fireDdosRow(enemy);
        enemy.ddosRows--;
        enemy.ddosRowClock = .2;
        if (enemy.ddosRows <= 0) {
          enemy.clock = enemy.ddosCooldown || DDOS_COOLDOWN;
          enemy.attackLabel = '';
          ddosVolleyOwners.delete(enemy);
        }
      }
      applyContact(enemy);
      return;
    }

    enemy.clock -= dt;
    moveAtRange(enemy, dt, 290, .78);
    if (enemy.clock <= 0) {
      if (!beginDdosWall(enemy)) enemy.clock = .45;
    }
    applyContact(enemy);
  }

  function interruptThreadlock(enemy, reason = 'damage') {
    threadlockOwners.delete(enemy);
    clearThreadDome(enemy);
    enemy.threadState = 'recovery';
    enemy.threadRecovery = 1;
    enemy.threadTimer = 0;
    enemy.threadCooldown = enemy.threadCooldownDuration || THREAD_COOLDOWN;
    enemy.threadInterrupted = .45;
    particles.push({ x: enemy.x, y: enemy.y, r: 8, life: .32, ring: true, c: '#65f0d0' });
    if (reason === 'damage') notice = 'THREADLOCK INTERROMPIDO';
  }

  function beginThreadlock(enemy) {
    if (!threadlockOwners.has(enemy) && threadlockOwners.size >= simultaneousAttackLimit('threadlock')) return false;
    if (!reserveWindup()) return false;
    threadlockOwners.add(enemy);
    enemy.threadState = 'tracking';
    enemy.threadTimer = THREAD_TRACK;
    enemy.threadStartHp = enemy.hp;
    enemy.threadTargetX = P.x;
    enemy.threadTargetY = P.y;
    enemy.attackLabel = 'DEADLOCK';
    return true;
  }

  function resolveThreadlock(enemy) {
    const dome = {
      owner: enemy,
      x: enemy.threadTargetX,
      y: enemy.threadTargetY,
      radius: domeRadius(),
      life: THREAD_DOME_DURATION,
      maxLife: THREAD_DOME_DURATION
    };
    threadDomes.push(dome);
    enemy.threadState = 'dome';
    enemy.threadRecovery = THREAD_DOME_DURATION;
    enemy.threadTimer = 0;
    enemy.attackLabel = 'DOMO DEADLOCK';
    /* Durante a carga o domo não pune: a Himiko ainda pode sair da área. */
    P.threadDomeActive = true;
    particles.push({ x: dome.x, y: dome.y, r: 18, life: .52, ring: true, c: '#65f0d0' });
    notice = 'DOMO DEADLOCK · SAIA DA ÁREA';
    globalThis.HimikoFeedback?.signal?.('deadlock-dome', 'DOMO DEADLOCK · SAIA', '#65f0d0', { x: dome.x, y: dome.y }, { icon: '⌾', gate: .25, life: 1, screen: true, screenY: 190, notice: true });
  }

  function resolveThreadDome(dome) {
    const caught = playerInsideThreadDome(dome);
    const owner = dome.owner;
    threadShocks.push({ x: dome.x, y: dome.y, radius: dome.radius, life: .58, maxLife: .58, caught, fresh: true });
    particles.push({ x: dome.x, y: dome.y, r: dome.radius * .18, life: .42, ring: true, c: caught ? '#ff77cc' : '#65f0d0' });
    if (caught) {
      const alreadySuppressed = P.threadSuppressed > 0;
      // A second dome can catch a free player, but cannot extend an ongoing
      // action lock. This remains true after the introductory levels.
      if (!alreadySuppressed) {
        P.threadSuppressed = Math.max(P.threadSuppressed, THREAD_SUPPRESSION_DURATION);
        P.threadSuppressionMax = Math.max(P.threadSuppressionMax, THREAD_SUPPRESSION_DURATION);
      }
      /* Ser atingida interrompe ações em curso; não existe dash ou magia
         "atravessando" o instante da supressão. */
      globalThis.HimikoDash?.cancel?.();
      P.himikoV3CastClock = 0;
      P.himikoV3CastPending = false;
      P.himikoV3CastReleased = false;
      P.himikoV3MagicCircleBurst = 0;
      particles.push({ x: P.x, y: P.y, r: 12, life: .44, ring: true, c: '#ff77cc' });
      if (!alreadySuppressed) {
        notice = 'SUPRESSÃO DEADLOCK · DISPARO BLOQUEADO';
        globalThis.HimikoFeedback?.player?.('SUPRESSÃO · AÇÕES BLOQUEADAS', '#ff77cc', { key: 'deadlock-suppression', icon: '⚠', gate: .2, life: 1.1, screen: true, screenY: 190, notice: true });
      }
    }
    if (owner && !owner.dead) {
      owner.threadState = 'recovery';
      owner.threadRecovery = 1;
      owner.threadCooldown = owner.threadCooldownDuration || THREAD_COOLDOWN;
      owner.attackLabel = '';
    }
    threadlockOwners.delete(owner);
  }

  function updateThreadDomes(dt) {
    const pending = threadDomes;
    threadDomes = [];
    for (const dome of pending) {
      if (!ownerActive(dome.owner)) { threadlockOwners.delete(dome.owner); continue; }
      dome.life = Math.max(0, dome.life - dt);
      if (dome.life > 0) threadDomes.push(dome);
      else resolveThreadDome(dome);
    }
    P.threadDomeActive = threadDomes.length > 0;
  }

  function updateThreadlock(enemy, dt) {
    enemy.hit -= dt;
    enemy.touch -= dt;
    enemy.threadInterrupted = Math.max(0, (enemy.threadInterrupted || 0) - dt);
    if (P.freeze > 0) return;
    if (typeof rescueStuckEnemy === 'function') rescueStuckEnemy(enemy);

    if (enemy.threadState === 'tracking') {
      if (enemy.hp <= enemy.threadStartHp - enemy.max * (enemy.threadInterruptRatio || THREAD_INTERRUPT_RATIO)) {
        interruptThreadlock(enemy, 'damage');
        return;
      }
      if (globalThis.HimikoDash?.active?.()) {
        interruptThreadlock(enemy, 'escape');
        return;
      }
      enemy.threadTimer -= dt;
      if (enemy.threadTimer > THREAD_LOCK_WINDOW) {
        enemy.threadTargetX = P.x;
        enemy.threadTargetY = P.y;
      } else {
        enemy.threadState = 'locked';
      }
      if (enemy.threadTimer <= 0) resolveThreadlock(enemy);
      applyContact(enemy);
      return;
    }
    if (enemy.threadState === 'locked') {
      if (enemy.hp <= enemy.threadStartHp - enemy.max * (enemy.threadInterruptRatio || THREAD_INTERRUPT_RATIO)) {
        interruptThreadlock(enemy, 'damage');
        return;
      }
      if (globalThis.HimikoDash?.active?.()) {
        interruptThreadlock(enemy, 'escape');
        return;
      }
      enemy.threadTimer -= dt;
      if (enemy.threadTimer <= 0) resolveThreadlock(enemy);
      applyContact(enemy);
      return;
    }
    if (enemy.threadState === 'dome') {
      /* O domo persiste no mundo; o Threadlock só vigia a própria criação. */
      applyContact(enemy);
      return;
    }
    if (enemy.threadState === 'recovery') {
      enemy.threadRecovery -= dt;
      if (enemy.threadRecovery <= 0) enemy.threadState = 'idle';
      applyContact(enemy);
      return;
    }

    enemy.threadCooldown -= dt;
    moveAtRange(enemy, dt, 315, .92);
    if (enemy.threadCooldown <= 0) {
      if (!beginThreadlock(enemy)) enemy.threadCooldown = .5;
    }
    applyContact(enemy);
  }

  const advancedEnemyUpdateBase = updateEnemy;
  updateEnemy = function (enemy, dt) {
    clearOrphanOwners();
    if (enemy.type !== 'ddos' && enemy.type !== 'threadlock') return advancedEnemyUpdateBase(enemy, dt);
    if (enemy.entering) return advancedEnemyUpdateBase(enemy, dt);
    if (!enemy.organicObserved && typeof registerEnemyDiscovery === 'function') registerEnemyDiscovery(enemy);
    enemy.organicPulse = Math.max(0, (enemy.organicPulse || 0) - dt);
    if (enemy.type === 'ddos') return updateDdos(enemy, dt);
    return updateThreadlock(enemy, dt);
  };

  const threadStatusHurtBase = hurt;
  hurt = function (damage) {
    const amplified = P.threadVulnerable > 0 ? damage * 1.2 : damage;
    return threadStatusHurtBase(amplified);
  };

  const threadStatusUpdateBase = update;
  update = function (dt) {
    const active = state === 'play' && !paused && !P.bonus;
    if (active) windupRest = Math.max(0, windupRest - dt);
    const originalSpeed = P.speed;
    if (active && (P.threadSlow > 0 || P.threadSuppressed > 0)) P.speed *= P.threadSuppressed > 0 ? THREAD_DOME_MOBILITY : .6;
    if (active && P.threadStutter > 0) P.speed = 0;
    let result;
    try { result = threadStatusUpdateBase(dt); }
    finally { P.speed = originalSpeed; }
    if (active) {
      const suppressionBeforeDome = P.threadSuppressed;
      updateThreadDomes(dt);
      /* Uma supressão recém-aplicada pelo impacto recebe sua duração inteira;
         ela não pode ser consumida pelo mesmo frame que detonou o domo. */
      if (suppressionBeforeDome > 0) P.threadSuppressed = Math.max(0, P.threadSuppressed - dt);
      if (!P.threadSuppressed) P.threadSuppressionMax = 0;
      threadShocks = threadShocks.filter(shock => {
        /* O primeiro desenho do choque não pode ser consumido pelo mesmo
           frame que resolveu o domo. */
        if (shock.fresh) { shock.fresh = false; return true; }
        shock.life = Math.max(0, shock.life - dt);
        return shock.life > 0;
      });
      P.threadSlow = Math.max(0, P.threadSlow - dt);
      P.threadVulnerable = Math.max(0, P.threadVulnerable - dt);
      P.threadStutter = Math.max(0, P.threadStutter - dt);
    }
    return result;
  };

  const advancedSpawnBase = spawnWave;
  spawnWave = function () {
    windupRest = 0;
    ddosVolleyOwners.clear();
    threadlockOwners.clear();
    clearThreadDome();
    clearThreadSuppression();
    threadShocks = [];
    P.threadSlow = 0;
    P.threadVulnerable = 0;
    P.threadStutter = 0;
    const result = advancedSpawnBase();
    if (phase === DDOS_PHASE && encounterDirector?.active) {
      encounterDirector.rest = Math.max(encounterDirector.rest, 1.45);
      notice = 'NOVA AMEAÇA · NÓ DDOS';
    } else if (phase === THREADLOCK_PHASE && encounterDirector?.active) {
      encounterDirector.rest = Math.max(encounterDirector.rest, 1.45);
      notice = 'NOVA AMEAÇA · THREADLOCK';
    }
    return result;
  };

  const publicDome = dome => dome ? ({ active: true, x: dome.x, y: dome.y, radius: dome.radius, life: dome.life, maxLife: dome.maxLife, containsPlayer: playerInsideThreadDome(dome) }) : ({ active: false });
  const publicShock = shock => shock ? ({ active: true, x: shock.x, y: shock.y, radius: shock.radius, life: shock.life, maxLife: shock.maxLife, caught: shock.caught }) : ({ active: false });

  globalThis.HimikoAdvancedViruses = Object.freeze({
    version: VERSION,
    reserveWindup,
    reactionProfile,
    warningSchedule: () => ({ active: reactionProfile().active && phase % BALANCE_CONFIG.cycleLength !== 0, remaining: windupRest }),
    introductions: Object.freeze({ ddos: DDOS_PHASE, threadlock: THREADLOCK_PHASE }),
    ddos: Object.freeze({ rows: DDOS_ROWS, slots: DDOS_SLOTS, packetIntegrity: 2, cooldown: DDOS_COOLDOWN, simultaneousAttacks: 'difficulty-driven' }),
    threadlock: Object.freeze({ track: THREAD_TRACK, lockWindow: THREAD_LOCK_WINDOW, cooldown: THREAD_COOLDOWN, interruptRatio: THREAD_INTERRUPT_RATIO, domeAreaRatio: THREAD_DOME_AREA_RATIO, domeDuration: THREAD_DOME_DURATION, suppressionDuration: THREAD_SUPPRESSION_DURATION, domeMobility: THREAD_DOME_MOBILITY, disablesFire: true, simultaneousAttacks: 'difficulty-driven' }),
    limits: () => ({ ddos: simultaneousAttackLimit('ddos'), threadlock: simultaneousAttackLimit('threadlock') }),
    dome: () => publicDome(threadDomes[0]),
    domes: () => threadDomes.map(publicDome),
    shock: () => publicShock(threadShocks[0]),
    shocks: () => threadShocks.map(publicShock),
    snapshot: () => ({
      ddosOwner: ddosVolleyOwners.size ? 'ddos' : null,
      threadlockOwner: threadlockOwners.size ? 'threadlock' : null,
      activeAttacks: { ddos: ddosVolleyOwners.size, threadlock: threadlockOwners.size },
      limits: { ddos: simultaneousAttackLimit('ddos'), threadlock: simultaneousAttackLimit('threadlock') },
      status: { slow: P.threadSlow, vulnerable: P.threadVulnerable, stutter: P.threadStutter, dome: P.threadDomeActive, suppressed: P.threadSuppressed },
      counts: {
        ddos: enemies.filter(enemy => enemy.type === 'ddos').length,
        threadlock: enemies.filter(enemy => enemy.type === 'threadlock').length
      }
    })
  });
})();
