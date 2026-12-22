/*
 * Despertares por trajetória do D20.
 *
 * Cinco cópias continuam sendo o gatilho. A diferença agora é a história da
 * carta: três resultados abaixo de 10 provocam um Glitch; qualquer outra
 * sequência (incluindo o empate com um 10 neutro) preserva o Despertar.
 * Glitch não é um bônus em cima do Despertar: ele substitui aquela evolução
 * por uma anomalia exclusiva, mais estranha e mais difícil de prever.
 */
(() => {
  'use strict';

  const VERSION = '1.0.0-d20-glitch-awakenings';
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const isSpecial = card => specialCardKeys.has(card?.[3]);
  const now = () => performance.now() / 1000;

  const PROFILES = Object.freeze({
    damage: { name: 'CASCATA DE SEGFAULT', desc: 'A cada 6 ataques, o alvo mais próximo é marcado por três cortes de código que explodem em uma fenda de erro.' },
    lightning: { name: 'TEMPESTADE 0x00', desc: 'Raios corrompidos deixam para trás zonas estáticas: projéteis inimigos somem e uma segunda queda persegue a falha.' },
    health: { name: 'BACKUP IMPOSSÍVEL', desc: 'Ao cair abaixo de 30% da vida, o sistema restaura um ponto seguro, recupera vida e paralisa ameaças próximas. Recarga longa.' },
    shots: { name: 'COMPILADOR DE BALAS', desc: 'A cada 5 ataques, as bordas da arena imprimem uma salva circular que avança para o centro da batalha.' },
    echo: { name: 'FANTASMA DE CACHE', desc: 'A cada 8 ataques, uma Himiko atrasada reaparece na última posição e repete a rajada como um erro temporal.' },
    pierce: { name: 'GEOMETRIA ILEGAL', desc: 'A cada 4 ataques, a rajada se divide em duas rotas impossíveis e surge dos flancos do alvo.' },
    speed: { name: 'TRILHA DE BUFFER', desc: 'Enquanto corre, Himiko deixa fissuras atrasadas. Elas prendem inimigos, trituram projéteis e detonam depois de um instante.' },
    crit: { name: 'EXCEÇÃO FATAL', desc: 'A cada 5 ataques, uma agulha vermelha ignora a lógica normal: busca o alvo mais perigoso e abre uma ruptura crítica.' },
    projectile: { name: 'LOOP DE DISPARO', desc: 'A cada 5 ataques, a rajada é gravada e volta de trás do inimigo após um atraso, atacando-o pela retaguarda.' },
    armor: { name: 'FIREWALL REVERSO', desc: 'Ao sofrer dano, o impacto é recompilado: projéteis hostis próximos são apagados e retornam como estilhaços aliados.' },
    shield: { name: 'LUA ESTILHAÇADA', desc: 'Quando uma camada lunar quebra, seus fragmentos ficam orbitando Himiko antes de dispararem contra ameaças próximas.' },
    gravity: { name: 'SINGULARIDADE NULA', desc: 'Periodicamente, o mapa dobra em um ponto: inimigos e disparos são puxados, comprimidos e expulsos em uma explosão.' },
    thorns: { name: 'DOR RECURSIVA', desc: 'Ser atingida planta uma mina de estática sob a ameaça. Ela cresce, trava a área e explode em pulsos consecutivos.' },
    size: { name: 'BURACO DE PACOTE', desc: 'A cada 6 ataques, um pacote colossal falha ao existir: encolhe inimigos na área e explode em fragmentos perfurantes.' },
    curse: { name: 'COLETOR DE PROCESSOS', desc: 'A cada 7 abates, o cadáver é reciclado em uma anomalia que puxa as criaturas próximas para a própria execução.' },
    virus: { name: 'WORM DE LOOP', desc: 'Uma infecção com 8 acúmulos se reproduz em outro alvo, converte projéteis próximos em dados inofensivos e deixa uma fenda viral.' },
    physical: { name: 'IMPACTO DE KERNEL', desc: 'O dash abandona uma sombra congelada. Depois de um breve atraso ela corta a direção do avanço e rasga tudo no caminho.' },
    drone: { name: 'SERAFIM DESYNC', desc: 'Drones e Mecha deixam de focar o mesmo alvo: montam um triângulo de execução e disparam de ângulos simultâneos.' },
    cat_attack: { name: 'NOVE VIDAS 0x9', desc: 'A cada 7 ataques, um gato fantasma atravessa o mapa, atravessa inimigos e termina em uma explosão de garras.' },
    cat_support: { name: 'CACHE MISTERIOSO', desc: 'Periodicamente o gato encontra um pacote impossível: cura, mana, invencibilidade breve e uma anomalia protetora.' }
  });

  function ensureState() {
    P.awakeningDice = P.awakeningDice && typeof P.awakeningDice === 'object' ? P.awakeningDice : Object.create(null);
    P.awakeningKinds = P.awakeningKinds && typeof P.awakeningKinds === 'object' ? P.awakeningKinds : Object.create(null);
    P.glitchModes = P.glitchModes && typeof P.glitchModes === 'object' ? P.glitchModes : Object.create(null);
    P.glitchAwakenings = Array.isArray(P.glitchAwakenings) ? P.glitchAwakenings : [];
    P.glitchRifts = Array.isArray(P.glitchRifts) ? P.glitchRifts : [];
    P.glitchEchoes = Array.isArray(P.glitchEchoes) ? P.glitchEchoes : [];
    P.glitchCounters = P.glitchCounters && typeof P.glitchCounters === 'object' ? P.glitchCounters : Object.create(null);
    P.glitchTimers = P.glitchTimers && typeof P.glitchTimers === 'object' ? P.glitchTimers : Object.create(null);
  }

  function diceFor(card) {
    ensureState();
    return (P.awakeningDice[card?.[3]] || []).slice(0, 5);
  }

  function resolve(card) {
    if (!card || isSpecial(card)) return { kind: 'awake', high: 0, low: 0, neutral: 0, rolls: [] };
    const rolls = diceFor(card);
    const high = rolls.filter(value => value > 10).length;
    const low = rolls.filter(value => value < 10).length;
    const neutral = rolls.length - high - low;
    /* Um 10 não é vitória nem falha. Sem três falhas, a carta se estabiliza
       no Despertar para que cinco cópias nunca produzam um estado morto. */
    return { kind: low >= 3 ? 'glitch' : 'awake', high, low, neutral, rolls };
  }

  function nearestEnemy(px = P.x, py = P.y) {
    return enemies.filter(enemy => !enemy.dead).sort((a, b) => Math.hypot(a.x - px, a.y - py) - Math.hypot(b.x - px, b.y - py))[0] || null;
  }

  function remotePoint() {
    const target = nearestEnemy();
    if (target) return { x: target.x, y: target.y };
    const angle = Math.random() * Math.PI * 2;
    return { x: clamp(P.x + Math.cos(angle) * 95, 28, W - 28), y: clamp(P.y + Math.sin(angle) * 78, 74, H - 28) };
  }

  function clearEnemyShots(px, py, radius) {
    const before = enemyBullets.length;
    enemyBullets = enemyBullets.filter(shot => Math.hypot(shot.x - px, shot.y - py) > radius + shot.r);
    return before - enemyBullets.length;
  }

  function createRift(px, py, radius = 48, life = 1.35, power = .18, color = '#ff54d7', mode = 'jam') {
    ensureState();
    const rift = { x: clamp(px, 24, W - 24), y: clamp(py, 72, H - 24), radius, life, maxLife: life, power, tick: .05, color, mode, cleared: false, angle: Math.random() * Math.PI * 2 };
    P.glitchRifts.push(rift);
    if (P.glitchRifts.length > 8) P.glitchRifts.splice(0, P.glitchRifts.length - 8);
    clearEnemyShots(rift.x, rift.y, radius * .8);
    particles.push({ x: rift.x, y: rift.y, r: 7, life: .28, ring: true, c: color });
    return rift;
  }

  function fireGlitchShot(px, py, angle, damage, radius = 4, pierce = P.pierce + 1, color = '#ff54d7') {
    const shot = bullet('p', px, py, angle, P.projSpeed * .96, Math.max(1, damage), radius, color, pierce);
    shot.visual = 'glitchShot';
    shot.sourceType = 'glitch';
    P.bullets.push(shot);
    return shot;
  }

  function queueEcho(delay, angle, damage, pierce = P.pierce, radius = 4, color = '#ff7ee9') {
    ensureState();
    P.glitchEchoes.push({ at: now() + delay, x: P.x, y: P.y, angle, damage, pierce, radius, color });
    if (P.glitchEchoes.length > 14) P.glitchEchoes.splice(0, P.glitchEchoes.length - 14);
  }

  function cardShot(key) {
    P.glitchCounters[key] = (P.glitchCounters[key] || 0) + 1;
    return P.glitchCounters[key];
  }

  function targetOrCursor() {
    return nearestEnemy() || { x: mouse.x, y: mouse.y, r: 0 };
  }

  function fireAt(origin, target, damage, radius = 4, pierce = P.pierce + 1, color = '#ff54d7') {
    return fireGlitchShot(origin.x, origin.y, Math.atan2(target.y - origin.y, target.x - origin.x), damage, radius, pierce, color);
  }

  function radialBurst(center, amount, damage, radius = 3.5, pierce = P.pierce, color = '#b88cff') {
    const start = Math.random() * Math.PI * 2;
    for (let index = 0; index < amount; index++) fireGlitchShot(center.x, center.y, start + index * Math.PI * 2 / amount, damage, radius, pierce, color);
  }

  function activateGlitch(card) {
    ensureState();
    const key = card[3];
    P.glitchModes[key] = true;
    P.awakeningKinds[key] = 'glitch';
    if (!P.glitchAwakenings.includes(key)) P.glitchAwakenings.push(key);
    const point = remotePoint();
    createRift(point.x, point.y, 42, 1.05, .14, '#55e9ff');
    notice = `GLITCH DESPERTADO · ${PROFILES[key]?.name || card[0]}`;
    sfx('glitch', .55);
  }

  function markGlitchAwakened(card) {
    const key = card?.[3];
    if (!key) return;
    if (!P.awakened.includes(key)) {
      P.awakened.push(key);
      /* Glitches também contam para as Convergências, mas sem ligar os
         comportamentos estáveis da carta original. */
      if (P.awakened.length % 5 === 0) P.pendingConvergence = P.awakened.slice(-5);
    }
    P.evolution = 4;
    renderInventory();
  }

  /* Despertada = comportamento estável de unique-awakenings.js.
     Glitch = caminho mutuamente exclusivo: não ativa nenhum flag do Despertar. */
  const secretBeforeGlitch = secret;
  secret = function (card) {
    const verdict = resolve(card);
    if (verdict.kind === 'glitch') {
      activateGlitch(card);
      markGlitchAwakened(card);
      return;
    } else {
      ensureState();
      P.awakeningKinds[card?.[3]] = 'awake';
    }
    return secretBeforeGlitch(card);
  };

  const applyBeforeGlitch = applyCard;
  applyCard = function (card, multiplier, die) {
    const before = P.cards[card?.[0]] || 0;
    const result = applyBeforeGlitch(card, multiplier, die);
    const after = P.cards[card?.[0]] || 0;
    if (card && !isSpecial(card) && before < 5 && after > before) {
      ensureState();
      const history = P.awakeningDice[card[3]] || (P.awakeningDice[card[3]] = []);
      if (history.length < 5) history.push(clamp(Math.round(Number.isFinite(die) ? die : 10), 1, 20));
    }
    return result;
  };

  const shootBeforeGlitch = shoot;
  shoot = function () {
    const before = P.bullets.length;
    const result = shootBeforeGlitch();
    if (state !== 'play' || P.bullets.length <= before) return result;
    ensureState();
    const angle = Number.isFinite(P.angle) ? P.angle : Math.atan2(mouse.y - P.y, mouse.x - P.x);
    const made = P.bullets.slice(before);

    if (P.glitchModes.damage && cardShot('damage') % 6 === 0) {
      const target = targetOrCursor();
      createRift(target.x, target.y, 54, 1.16, .34, '#ff4f96', 'cascade');
      [-.34, 0, .34].forEach(offset => fireGlitchShot(P.x, P.y, angle + offset, P.damage * .68, 4.5, P.pierce + 2, '#ff5d8f'));
    }
    if (P.glitchModes.shots && cardShot('shots') % 5 === 0) {
      const target = targetOrCursor(), span = 126;
      for (let index = 0; index < 8; index++) {
        const side = index * Math.PI * 2 / 8, origin = { x: clamp(target.x + Math.cos(side) * span, 22, W - 22), y: clamp(target.y + Math.sin(side) * span, 74, H - 22) };
        fireAt(origin, target, P.damage * .48, 3.6, P.pierce + 1, '#ae83ff');
      }
    }
    if (P.glitchModes.echo && cardShot('echo') % 8 === 0) queueEcho(.52, angle, P.damage * .95, P.pierce + 1, 4, '#8ff5ff');
    if (P.glitchModes.pierce && cardShot('pierce') % 4 === 0) {
      const target = targetOrCursor(), perpendicular = angle + Math.PI / 2;
      [-1, 1].forEach(side => {
        const origin = { x: clamp(target.x + Math.cos(perpendicular) * 112 * side, 22, W - 22), y: clamp(target.y + Math.sin(perpendicular) * 112 * side, 74, H - 22) };
        fireAt(origin, target, P.damage * .92, 4.5, P.pierce + 5, '#f4c6ff');
      });
      made.forEach(shot => { shot.color = '#f4c6ff'; });
    }
    if (P.glitchModes.crit && cardShot('crit') % 5 === 0) {
      const target = targetOrCursor();
      const shot = fireAt({ x: P.x, y: P.y }, target, P.damage * 2.25, 5, P.pierce + 2, '#ff3f58');
      shot.glitchCritical = true;
      createRift(target.x, target.y, 34, .68, .25, '#ff3f58', 'cascade');
    }
    if (P.glitchModes.projectile && cardShot('projectile') % 5 === 0) {
      const target = targetOrCursor(), behind = { x: clamp(target.x + Math.cos(angle) * 96, 22, W - 22), y: clamp(target.y + Math.sin(angle) * 96, 74, H - 22) };
      P.glitchEchoes.push({ at: now() + .34, x: behind.x, y: behind.y, angle: angle + Math.PI, damage: P.damage * .98, pierce: P.pierce + 2, radius: 4.5, color: '#61ddff' });
    }
    if (P.glitchModes.size && cardShot('size') % 6 === 0) {
      const target = targetOrCursor();
      createRift(target.x, target.y, 68, 1.22, .3, '#8c5cff', 'singularity');
      fireAt({ x: P.x, y: P.y }, target, P.damage * 1.25, Math.max(8, 8 * P.size), P.pierce + 2, '#8c5cff');
    }
    if (P.glitchModes.cat_attack && cardShot('cat_attack') % 7 === 0) {
      const target = nearestEnemy();
      if (target) {
        const origin = { x: clamp(target.x - Math.cos(angle) * 170, 22, W - 22), y: clamp(target.y - Math.sin(angle) * 170, 74, H - 22) };
        const shot = fireAt(origin, target, P.damage * 1.18, 5, P.pierce + 4, '#ff9bcf');
        shot.visual = 'catClaw';
        createRift(target.x, target.y, 42, .8, .22, '#ff9bcf', 'cascade');
      }
    }
    return result;
  };

  const hurtBeforeGlitch = hurt;
  hurt = function (damage) {
    ensureState();
    const hpBefore = P.hp, shieldBefore = P.shield, result = hurtBeforeGlitch(damage);
    const lostHp = Math.max(0, hpBefore - P.hp), brokeShield = P.shield < shieldBefore;
    const point = remotePoint();
    if (P.glitchModes.health && P.hp <= P.maxHp * .3 && now() >= (P.glitchTimers.healthBackup || 0)) {
      P.glitchTimers.healthBackup = now() + 18;
      P.hp = Math.max(Math.ceil(P.maxHp * .48), P.hp);
      P.inv = Math.max(P.inv || 0, 1.1);
      state = 'play'; O.style.display = 'none';
      enemyBullets = enemyBullets.filter(shot => Math.hypot(shot.x - P.x, shot.y - P.y) > 150);
      createRift(P.x, P.y, 82, 1.45, .26, '#7fffd6', 'singularity');
      notice = 'BACKUP IMPOSSÍVEL: ESTADO RESTAURADO';
    }
    if (state !== 'play') return result;
    if (P.glitchModes.armor && lostHp > 0 && now() >= (P.glitchTimers.armorHurt || 0)) {
      P.glitchTimers.armorHurt = now() + 5.5;
      const absorbed = enemyBullets.filter(shot => Math.hypot(shot.x - P.x, shot.y - P.y) < 170).slice(0, 7);
      const absorbedSet = new Set(absorbed);
      enemyBullets = enemyBullets.filter(shot => !absorbedSet.has(shot));
      for (const shot of absorbed) fireGlitchShot(P.x, P.y, Math.atan2(shot.y - P.y, shot.x - P.x), Math.max(P.damage * .5, shot.damage * 1.1), 3.5, P.pierce + 1, '#9fc9ff');
      createRift(point.x, point.y, 56, 1.15, .26, '#9fc9ff', 'repulse');
    }
    if (P.glitchModes.shield && brokeShield) {
      radialBurst({ x: P.x, y: P.y }, 7, P.damage * .58, 3.7, P.pierce + 1, '#d8f6ff');
      createRift(P.x, P.y, 58, 1.08, .16, '#d8f6ff', 'repulse');
    }
    if (P.glitchModes.thorns && lostHp > 0) {
      createRift(point.x, point.y, 58, 1.25, .38, '#ff8bdc', 'mine');
    }
    return result;
  };

  const killBeforeGlitch = kill;
  kill = function (enemy) {
    const alive = Boolean(enemy && !enemy.dead);
    const result = killBeforeGlitch(enemy);
    if (alive && enemy.dead && P.glitchModes?.curse) {
      ensureState();
      if (cardShot('curse') % 7 === 0) createRift(enemy.x, enemy.y, 76, 1.62, .34, '#ff627d', 'singularity');
    }
    return result;
  };

  const enemyBeforeGlitch = updateEnemy;
  updateEnemy = function (enemy, dt) {
    const originalSpeed = enemy.spd;
    if (enemy.glitchJammed > 0) {
      enemy.glitchJammed = Math.max(0, enemy.glitchJammed - dt);
      enemy.spd *= .64;
    }
    const result = enemyBeforeGlitch(enemy, dt);
    enemy.spd = originalSpeed;
    return result;
  };

  function advanceRifts(dt) {
    for (const rift of P.glitchRifts) {
      rift.life -= dt;
      rift.tick -= dt;
      rift.angle += dt * 5;
      if (rift.delay > 0) { rift.delay -= dt; continue; }
      for (const enemy of enemies) {
        if (enemy.dead) continue;
        const dx = rift.x - enemy.x, dy = rift.y - enemy.y, distance = Math.hypot(dx, dy) || 1;
        if (distance > rift.radius + enemy.r) continue;
        enemy.glitchJammed = Math.max(enemy.glitchJammed || 0, rift.mode === 'mine' ? .32 : .16);
        if (rift.mode === 'singularity') move(enemy, dx / distance * 54 * dt, dy / distance * 54 * dt, enemy.r);
        if (rift.mode === 'repulse') move(enemy, -dx / distance * 70 * dt, -dy / distance * 70 * dt, enemy.r);
      }
      if (rift.mode === 'singularity' || rift.mode === 'mine') enemyBullets = enemyBullets.filter(shot => Math.hypot(shot.x - rift.x, shot.y - rift.y) > rift.radius * .78 + shot.r);
      if (rift.tick > 0) continue;
      rift.tick += .28;
      for (const enemy of enemies) {
        if (enemy.dead || Math.hypot(enemy.x - rift.x, enemy.y - rift.y) > rift.radius + enemy.r) continue;
        const multiplier = rift.mode === 'mine' ? 1.3 : rift.mode === 'singularity' ? 1.15 : 1;
        enemy.hp -= Math.max(.5, P.damage * rift.power * multiplier);
        enemy.hit = Math.max(enemy.hit || 0, .11);
      }
    }
    P.glitchRifts = P.glitchRifts.filter(rift => rift.life > 0);
  }

  function advanceEchoes() {
    const moment = now();
    for (const echo of P.glitchEchoes) {
      if (echo.at > moment) continue;
      fireGlitchShot(echo.x, echo.y, echo.angle, echo.damage, echo.radius, echo.pierce, echo.color);
      echo.fired = true;
    }
    P.glitchEchoes = P.glitchEchoes.filter(echo => !echo.fired);
  }

  function tickTimer(key, dt, delay, callback) {
    P.glitchTimers[key] = (Number.isFinite(P.glitchTimers[key]) ? P.glitchTimers[key] : delay) - dt;
    if (P.glitchTimers[key] > 0) return;
    P.glitchTimers[key] += delay;
    callback();
  }

  function seraphDesync() {
    const target = nearestEnemy();
    if (!target) return;
    const origins = P.robot ? [{ x: P.robot.x, y: P.robot.y }] : P.drones.map((_, index) => {
      const angle = performance.now() / 850 + index * Math.PI * 2 / Math.max(1, P.drones.length);
      return { x: P.x + Math.cos(angle) * 31, y: P.y + Math.sin(angle) * 31 };
    });
    (origins.length ? origins : [{ x: P.x, y: P.y }]).slice(0, 4).forEach(origin => fireGlitchShot(origin.x, origin.y, Math.atan2(target.y - origin.y, target.x - origin.x), P.damage * .56, 3.5, P.dronePierce + 1, '#63efff'));
  }

  let dashWasActive = false;
  const updateBeforeGlitch = update;
  update = function (dt) {
    const result = updateBeforeGlitch(dt);
    ensureState();
    if (state !== 'play' || paused || P.bonus) { dashWasActive = Boolean(P.dashGhost); return result; }
    advanceRifts(dt);
    advanceEchoes();
    if (P.glitchModes.speed && P.moving) tickTimer('speedTrail', dt, .72, () => {
      const angle = P.angle || 0;
      createRift(P.x - Math.cos(angle) * 46, P.y - Math.sin(angle) * 46, 42, .92, .2, '#7affe4', 'mine');
    });
    if (P.glitchModes.gravity) tickTimer('gravityRift', dt, 5, () => {
      const point = remotePoint(); createRift(point.x, point.y, 82, 1.8, .29, '#b28cff', 'singularity');
    });
    if (P.glitchModes.drone) tickTimer('seraphDesync', dt, 5, seraphDesync);
    if (P.glitchModes.cat_support) tickTimer('catCache', dt, 9, () => {
      P.hp = Math.min(P.maxHp, P.hp + Math.max(3, P.maxHp * .06));
      P.mana = Math.min(P.maxMana, P.mana + Math.max(4, P.maxMana * .1));
      P.inv = Math.max(P.inv || 0, .42);
      enemyBullets = enemyBullets.filter(shot => Math.hypot(shot.x - P.x, shot.y - P.y) > 105);
      createRift(P.x, P.y, 52, 1.05, .14, '#ff9fdf', 'repulse');
    });
    const dashingNow = Boolean(P.dashGhost);
    if (P.glitchModes.physical && dashingNow && !dashWasActive) {
      const target = nearestEnemy(P.x + Math.cos(P.angle || 0) * 70, P.y + Math.sin(P.angle || 0) * 70);
      const point = target || { x: P.x + Math.cos(P.angle || 0) * 78, y: P.y + Math.sin(P.angle || 0) * 78 };
      const shadow = createRift(point.x, point.y, 62, 1.18, .32, '#ff986b', 'cascade');
      shadow.delay = .28;
    }
    dashWasActive = dashingNow;
    return result;
  };

  function drawWorld() {
    if (state !== 'play' || P.bonus || !Array.isArray(P.glitchRifts)) return;
    const assets = globalThis.HimikoVfxAssets;
    for (const rift of P.glitchRifts) {
      const alpha = clamp(rift.life / rift.maxLife, 0, 1), pulse = 1 + Math.sin((rift.maxLife - rift.life) * 13) * .08;
      /* As folhas são desenhadas no mundo, antes de inimigos e Himiko. Elas
         nunca tapam a protagonista e tornam cada tipo de anomalia legível. */
      if (assets) {
        const progress = 1 - alpha;
        const frame = Math.min(59, Math.floor(progress * 60));
        const sheet = rift.mode === 'singularity' ? 'glitchNebula'
          : rift.mode === 'mine' || rift.mode === 'cascade' ? 'glitchVortex'
            : rift.mode === 'repulse' ? 'glitchCircle' : 'glitchPhantom';
        const size = Math.max(54, rift.radius * 2.18) * pulse;
        x.save(); x.globalCompositeOperation = 'lighter';
        assets.drawSheet(sheet, frame, rift.x, rift.y, size, size, alpha * .56);
        x.restore();
      }
      x.save();
      x.translate(rift.x, rift.y); x.rotate(rift.angle);
      x.globalCompositeOperation = 'lighter';
      x.globalAlpha = alpha * .22; x.fillStyle = rift.color; x.fillRect(-rift.radius * .72 * pulse, -rift.radius * .72 * pulse, rift.radius * 1.44 * pulse, rift.radius * 1.44 * pulse);
      x.globalAlpha = alpha * .9; x.strokeStyle = rift.color; x.lineWidth = 1.5;
      x.strokeRect(-rift.radius * .52, -rift.radius * .52, rift.radius * 1.04, rift.radius * 1.04);
      x.rotate(Math.PI / 4); x.globalAlpha = alpha * .55; x.strokeStyle = '#bffaff';
      x.strokeRect(-rift.radius * .34, -rift.radius * .34, rift.radius * .68, rift.radius * .68);
      x.restore();
    }
  }

  function describe(card) {
    const verdict = resolve(card), profile = PROFILES[card?.[3]];
    if (verdict.kind === 'glitch' && P.glitchModes?.[card?.[3]]) {
      return { kind: 'GLITCH', title: 'GLITCH', color: '#ff5bd6', text: `${profile?.name || 'FALHA DESCONHECIDA'}: ${profile?.desc || 'O protocolo falhou de uma forma extremamente poderosa.'}`, verdict };
    }
    return { kind: 'DESPERTAR', title: 'DESPERTADA', color: '#ffd45c', text: globalThis.HimikoClassArchetypes?.awakeningText?.(card?.[3]) || uniqueAwakeningText[card?.[3]] || 'PODER ÚNICO DESPERTADO.', verdict };
  }

  const totalBeforeGlitch = cardTotal;
  cardTotal = function (card) {
    const total = totalBeforeGlitch(card), kind = P.awakeningKinds?.[card?.[3]];
    if ((P.cards?.[card?.[0]] || 0) < 5 || !kind) return total;
    return `${total} · ${kind === 'glitch' ? 'GLITCH ATIVO' : 'DESPERTADA'}`;
  };

  ensureState();
  globalThis.HimikoGlitchAwakenings = Object.freeze({
    version: VERSION,
    profiles: PROFILES,
    resolve,
    describe,
    drawWorld,
    snapshot: card => ({ ...resolve(card), glitches: [...P.glitchAwakenings], rifts: P.glitchRifts.length })
  });
})();
