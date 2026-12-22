/*
 * Classes 2.0: regras que mudam o verbo principal de cada classe.
 * O módulo fica antes da apresentação de cartas para que conversões apareçam
 * no resultado real do D20 e antes do dash, que consulta estas regras em uso.
 */
(() => {
  'use strict';

  const VERSION = '2.2.0-melee-defense';
  const swings = [];
  let blockedNoticeClock = 0;

  function classId() { return +(P.school || P.magic || P.classId || 1); }
  function profileActive() { return Boolean(P.classProfileApplied && (P.school || P.magic || P.classId)); }
  function clamp(value, minimum, maximum) { return Math.max(minimum, Math.min(maximum, value)); }
  function angleDifference(a, b) { return Math.atan2(Math.sin(a - b), Math.cos(a - b)); }
  function format(value, decimals = 1) {
    const rounded = Math.round(value * (10 ** decimals)) / (10 ** decimals);
    return String(Number.isInteger(rounded) ? rounded : rounded.toFixed(decimals)).replace('.', ',');
  }

  function dashRules(id = classId()) {
    if (!profileActive()) return { enabled: true, max: 2, delay: 2, fullRechargeSeconds: 1, distance: 118, duration: .22, landingInvulnerability: .5, label: 'DASH' };
    if (+id === 3) return { enabled: false, max: 0, delay: 0, fullRechargeSeconds: 0, distance: 0, duration: 0, landingInvulnerability: 0, label: 'FÉ' };
    if (+id === 4) return { enabled: true, max: 3, delay: 1.6, fullRechargeSeconds: 1.15, distance: 128, duration: .20, landingInvulnerability: .42, label: 'DASH FANTASMA' };
    return { enabled: true, max: 2, delay: 2, fullRechargeSeconds: 1, distance: 118, duration: .22, landingInvulnerability: .5, label: 'DASH' };
  }

  function resourceHud() {
    if (!profileActive() || classId() !== 3) return null;
    const maximum = Math.max(1, P.classFaithMax || 2), current = clamp(P.classFaith || 0, 0, maximum);
    return {
      ratio: current / maximum,
      text: `FÉ ${current.toFixed(1)} / ${maximum}${P.classFaithDelay > 0 && current < maximum ? ' · RECARREGA EM BREVE' : ''}`,
      color: '#80dfff'
    };
  }

  function cardRule(card) {
    if (!profileActive() || !card || specialCardKeys.has(card[3])) return null;
    const id = classId(), key = card[3];
    if (id === 1 && key === 'shots') return { converted: true, label: 'CONVERSÃO · SOBRECARGA', effectText: 'Mantém um único projétil e converte a rajada em potência para todas as magias da classe.' };
    if (id === 1 && key === 'physical') return { converted: true, label: 'CONVERSÃO · CAPACITOR', effectText: 'Converte o bônus de dano de contato da carta em mana máxima e potência mágica.' };
    if (id === 2 && key === 'shots') return { converted: true, label: 'ADAPTAÇÃO · ARCO MAIOR', effectText: 'Amplia o cone do Corte de Chrome e aumenta sua força contra grupos.' };
    if (id === 2 && key === 'projectile') return { converted: true, label: 'ADAPTAÇÃO · RITMO DE CORTE', effectText: 'Reduz o intervalo entre os golpes corpo a corpo da Vanguarda.' };
    if (id === 2 && key === 'pierce') return { converted: true, label: 'ADAPTAÇÃO · QUEBRA-FIREWALL', effectText: 'O corte atravessa mais blindagem e neutraliza projéteis inimigos com maior perfuração.' };
    if (id === 2 && key === 'size') return { converted: true, label: 'ADAPTAÇÃO · LÂMINA LONGA', effectText: 'Aumenta o alcance físico e a largura do Corte de Chrome.' };
    if (id === 5 && key === 'physical') return { converted: true, label: 'CONVERSÃO · CALIBRAÇÃO', effectText: 'Converte dano de contato em dano de disparo e chance crítica.' };
    return null;
  }

  function projectedGain(card, baseMultiplier, die, aspect) {
    const rule = cardRule(card);
    if (!rule) return null;
    const affinity = globalThis.HimikoClasses?.affinity?.(card) || 1;
    const power = Math.max(0, baseMultiplier || 1) * affinity * (aspect?.mult || 1);
    if (classId() === 1 && card[3] === 'shots') return `+${format((.07 + .018 * power) * 100)}% de potência mágica; projéteis permanecem em 1`;
    if (classId() === 1 && card[3] === 'physical') {
      const physical = 2.5 * power + baseMultiplier * affinity * phase * .009;
      return `+${format(physical * 1.35)} de mana máxima e +${format(physical * 1.2)}% de potência mágica`;
    }
    if (classId() === 2 && card[3] === 'shots') return '+1 nível de arco: mais alcance, largura e dano de grupo';
    if (classId() === 2 && card[3] === 'projectile') return `${format((1-Math.max(1,P.fire*(1-.03*power))/Math.max(1,P.fire))*100)}% menos intervalo entre cortes`;
    if (classId() === 2 && card[3] === 'pierce') return '+1 quebra de perfuração e mais penetração de blindagem';
    if (classId() === 2 && card[3] === 'size') return `+${format((Math.sqrt((Math.max(.35,P.size||1)+.075*power)/Math.max(.35,P.size||1))-1)*100)}% de alcance do corte`;
    if (classId() === 5 && card[3] === 'physical') {
      const physical = 2.5 * power + baseMultiplier * affinity * phase * .009;
      return `+${format(physical * .42)} de dano de disparo e +${format(physical * .4)} p.p. de crítico`;
    }
    return null;
  }

  function actualGain(card, before, after) {
    const rule = cardRule(card);
    if (!rule) return null;
    if (classId() === 1 && card[3] === 'shots') return `+${format((after.spellAmp - before.spellAmp) * 100)}% de potência mágica · condutor mantido em 1 projétil`;
    if (classId() === 1 && card[3] === 'physical') return `+${format(after.maxMana - before.maxMana)} de mana máxima · +${format((after.spellAmp - before.spellAmp) * 100)}% de potência mágica`;
    if (classId() === 2 && card[3] === 'shots') return `+${after.shots - before.shots} nível de arco do Corte de Chrome`;
    if (classId() === 2 && card[3] === 'projectile') return `${format((1 - after.fire / Math.max(1, before.fire)) * 100)}% menos intervalo entre cortes`;
    if (classId() === 2 && card[3] === 'pierce') return `+${after.pierce - before.pierce} quebra de perfuração`;
    if (classId() === 2 && card[3] === 'size') return `+${format((Math.sqrt(Math.max(.35,after.size)/Math.max(.35,before.size))-1)*100)}% de alcance do corte`;
    if (classId() === 5 && card[3] === 'physical') return `+${format(after.damage - before.damage)} de dano de disparo · +${format((after.crit - before.crit) * 100)} p.p. de crítico`;
    return null;
  }

  function convertTecnomancerShots(extra, volleyGain = 0) {
    if (!(extra > 0 || volleyGain > 0)) return;
    P.classConvertedShots = (P.classConvertedShots || 0) + Math.max(0, extra);
    P.classSpellAmp = (P.classSpellAmp || 1) + Math.max(0, extra) * .07 + Math.max(0, volleyGain) * 2;
  }

  function convertTecnomancerPhysical(amount) {
    if (!(amount > 0)) return;
    P.classConvertedPhysical = (P.classConvertedPhysical || 0) + amount;
    P.maxMana += amount * 1.35;
    P.mana = Math.min(P.maxMana, P.mana + amount * 1.35);
    P.classSpellAmp = (P.classSpellAmp || 1) + amount * .012;
  }

  function convertSharpshooterPhysical(amount) {
    if (!(amount > 0)) return;
    P.classConvertedPhysical = (P.classConvertedPhysical || 0) + amount;
    P.damage += amount * .42;
    P.crit += amount * .004;
  }

  function enforceRestrictions(convertOverflow = true) {
    if (!profileActive()) return;
    const id = classId();
    if (id === 1) {
      if (P.shots > 1 && convertOverflow) convertTecnomancerShots(P.shots - 1);
      if (P.physical > 0 && convertOverflow) convertTecnomancerPhysical(P.physical);
      P.shots = 1;
      P.physical = 0;
    } else if (id === 5) {
      if (P.physical > 0 && convertOverflow) convertSharpshooterPhysical(P.physical);
      P.physical = 0;
    }
  }

  function applyProfile(id = classId()) {
    P.classId = +id;
    P.classSpellAmp = 1;
    P.classGuard = 0;
    P.classAttackCount = 0;
    P.classAttackBlockedClock = 0;
    P.classConvertedShots = 0;
    P.classConvertedPhysical = 0;
    swings.length = 0;
    if (+id === 2) P.armor = Math.max(P.armor || 0, 2);
    if (+id === 3) {
      P.classFaithMax = 2;
      P.classFaith = 2;
      P.classFaithDelay = 0;
    } else {
      P.classFaithMax = 0;
      P.classFaith = 0;
      P.classFaithDelay = 0;
    }
    if (+id === 5) P.pierce = Math.max(1, P.pierce || 0);
    P.dashStamina = dashRules(id).max;
    enforceRestrictions(true);
  }

  const archetypeChooseMagic = chooseMagic;
  chooseMagic = function (id) {
    const result = archetypeChooseMagic(+id);
    applyProfile(+id);
    return result;
  };

  const archetypeSpellPower = schoolSpellPower;
  schoolSpellPower = function () {
    const capacitorAwake=classId()===1&&P.cometFist?1.12:1;
    return archetypeSpellPower() * Math.max(.1, P.classSpellAmp || 1) * capacitorAwake;
  };

  const archetypeApplyCard = applyCard;
  applyCard = function (card, multiplier, die) {
    const countBefore = P.cards[card?.[0]] || 0;
    const before = { shots: P.shots, physical: P.physical, volley: P.volleyFortune || 0, drones: P.drones.length };
    const result = archetypeApplyCard(card, multiplier, die);
    if (!card || (P.cards[card[0]] || 0) <= countBefore) return result;
    const id = classId(), key = card[3];
    if (id === 1 && key === 'shots') {
      convertTecnomancerShots(Math.max(1, P.shots - before.shots), Math.max(0, (P.volleyFortune || 0) - before.volley));
      P.shots = 1;
      P.volleyFortune = before.volley;
    }
    if (id === 1 && key === 'physical') {
      convertTecnomancerPhysical(Math.max(0, P.physical - before.physical));
      P.physical = 0;
    }
    if (id === 5 && key === 'physical') {
      convertSharpshooterPhysical(Math.max(0, P.physical - before.physical));
      P.physical = 0;
    }
    if (id === 3 && key === 'drone') {
      for (let index = before.drones; index < P.drones.length; index++) {
        P.drones[index].d += .025 * Math.max(0, multiplier || 1);
        P.drones[index].s += .015 * Math.max(0, multiplier || 1);
      }
    }
    enforceRestrictions(false);
    return result;
  };

  function convertExternalGain(before) {
    if (!profileActive()) return;
    if (classId() === 1) {
      convertTecnomancerShots(Math.max(0, P.shots - before.shots));
      convertTecnomancerPhysical(Math.max(0, P.physical - before.physical));
    }
    if (classId() === 5) convertSharpshooterPhysical(Math.max(0, P.physical - before.physical));
    enforceRestrictions(false);
  }

  if (typeof takeRelic === 'function') {
    const archetypeTakeRelic = takeRelic;
    takeRelic = function (index) {
      const before = { shots: P.shots, physical: P.physical };
      const result = archetypeTakeRelic(index);
      convertExternalGain(before);
      return result;
    };
  }

  function rangedScale(distance) {
    if (distance <= 70) return .65;
    if (distance >= 230) return 1.25;
    return .65 + (distance - 70) / 160 * .60;
  }

  function triggerShootAnimation() {
    if (!globalThis.HimikoAnimationV3) return;
    P.himikoV3ShootClock = Math.max(P.himikoV3ShootClock || 0, HimikoAnimationV3.config?.shootDuration || .22);
    P.himikoV3ShootElapsed = 0;
  }

  function vanguardAttack() {
    if (state !== 'play' || paused || P.bonus || P.threadSuppressed > 0) return false;
    const angle = Math.atan2(mouse.y - P.y, mouse.x - P.x);
    const arcLevel = Math.max(1, P.shots || 1);
    const crescentReady=!!P.crescentAwake&&((P.classAttackCount||0)+1)%4===0;
    const radius = (76 + (arcLevel - 1) * 6) * Math.sqrt(Math.max(.35, P.size || 1)) * (crescentReady?1.18:1);
    const halfArc = clamp(.76 + (arcLevel - 1) * .035, .76, 1.18) * (crescentReady?1.4:1);
    const echoLayers = typeof rollChanceLayers === 'function' ? rollChanceLayers(P.echo || 0) : 0;
    const critical = typeof critDamageMultiplier === 'function' ? critDamageMultiplier(P.crit || 0) : (Math.random() < (P.crit || 0) ? 2 : 1);
    const ruptureReady = Boolean(globalThis.HimikoClassResources?.vanguardReady?.());
    P.classAttackCount = (P.classAttackCount || 0) + 1;
    let damage = (P.physical * 1.40 + P.damage * .65) * (1 + echoLayers * .55) * critical;
    if (ruptureReady) damage *= 1.45;
    if (P.endShot !== undefined && P.classAttackCount % 7 === 0) damage *= 1.7;
    if (P.doctrines?.arsenal && P.classAttackCount % 10 === 0) damage *= 1.8;
    if (P.cadenceAwake && P.classAttackCount % 6 === 0) damage *= 1.45;
    if (P.rapidAwake && P.classAttackCount % 10 === 0) damage *= 1.35;
    const radial = ruptureReady || Boolean(P.starSalvo && P.classAttackCount % 5 === 0);
    let hits = 0, kills = 0;
    for (const enemy of enemies) {
      if (enemy.dead) continue;
      const dx = enemy.x - P.x, dy = enemy.y - P.y, distance = Math.hypot(dx, dy);
      if (distance > radius + enemy.r) continue;
      if (!radial && Math.abs(angleDifference(Math.atan2(dy, dx), angle)) > halfArc) continue;
      const armorFactor = 1 - Math.min(.42, Math.max(0, (enemy.armor || 0) - (P.pierce || 0)) * .055);
      const hpBefore = enemy.hp;
      enemy.hp -= damage * armorFactor * (enemy.boss ? .82 : 1);
      if (hpBefore > 0 && enemy.hp <= 0) enemy.classMeleeDefeated = true;
      enemy.hit = Math.max(enemy.hit || 0, .16);
      if (hpBefore > 0 && enemy.hp <= 0) kills++;
      hits++;
    }
    const guard = 1 + Math.floor(Math.max(0, P.pierce || 0) / 2);
    let cuts = 0;
    enemyBullets = enemyBullets.filter(projectile => {
      const dx = projectile.x - P.x, dy = projectile.y - P.y, distance = Math.hypot(dx, dy);
      if (distance > radius + projectile.r) return true;
      if (!radial && Math.abs(angleDifference(Math.atan2(dy, dx), angle)) > halfArc) return true;
      if ((projectile.p || 0) < guard) { cuts++; return false; }
      projectile.p -= guard;
      cuts++;
      return true;
    });
    if (hits) P.classGuard = Math.max(P.classGuard || 0, .34);
    globalThis.HimikoClassResources?.onVanguardOutcome?.(hits, cuts, ruptureReady, kills);
    swings.push({ x: P.x, y: P.y, angle, radius, halfArc, life: .20, max: .20, radial, hits });
    if (swings.length > 7) swings.splice(0, swings.length - 7);
    /* Marcador de um frame: permite que Despertares Glitch reconheçam o
       ataque, sem transformar o corte normal em um projétil. */
    const marker = bullet('p', P.x, P.y, angle, 0, 0, 0, '#ff8b68', -1);
    marker.life = .001;
    marker.classMeleeMarker = true;
    P.bullets.push(marker);
    shotTimer = P.fire;
    P.angle = angle;
    triggerShootAnimation();
    particles.push({ x: P.x + Math.cos(angle) * radius * .58, y: P.y + Math.sin(angle) * radius * .58, r: 4, life: .16, c: '#ff9b72' });
    sfx('shot');
    return true;
  }

  const archetypeShoot = shoot;
  shoot = function () {
    if (!profileActive()) return archetypeShoot();
    const id = classId();
    if (id === 2) return vanguardAttack();
    if (id === 4 && !P.moving) {
      shotTimer = Math.max(shotTimer, 90);
      P.classAttackBlockedClock = .14;
      if (blockedNoticeClock <= 0) {
        notice = 'INFILTRADORA · MOVA-SE PARA DISPARAR';
        blockedNoticeClock = .9;
      }
      return false;
    }
    const before = P.bullets.length;
    const result = archetypeShoot();
    const made = P.bullets.slice(before);
    if (id === 1) {
      made.forEach(projectile => {
        projectile.damage *= .78;
        projectile.classBaseDamage = projectile.damage;
        projectile.visual = projectile.visual || 'arcaneConduitShot';
      });
    }
    if (id === 4) {
      made.forEach(projectile => {
        projectile.damage *= 1.18;
        projectile.speed *= 1.08;
        projectile.vx *= 1.08;
        projectile.vy *= 1.08;
        projectile.classInfiltrator = true;
      });
    }
    if (id === 5) {
      made.forEach(projectile => {
        if(P.cometFist)projectile.damage*=1.12;
        projectile.classBaseDamage = projectile.damage;
        projectile.classOriginX = P.x;
        projectile.classOriginY = P.y;
        projectile.classPulseRifle = true;
        projectile.visual = projectile.visual || 'pulseRifleShot';
      });
    }
    return result;
  };

  const archetypeUpdateBullets = updateBullets;
  updateBullets = function (dt) {
    for (const projectile of P.bullets) {
      if (!projectile.classPulseRifle || projectile.classMeleeMarker) continue;
      const travelled = Math.hypot(projectile.x - projectile.classOriginX, projectile.y - projectile.classOriginY) + Math.max(0, projectile.speed || 0) * Math.max(0, dt || 0);
      projectile.damage = projectile.classBaseDamage * rangedScale(travelled) * (projectile.classFocusScale || 1);
      projectile.classRangeScale = rangedScale(travelled);
    }
    return archetypeUpdateBullets(dt);
  };

  const archetypeHurt = hurt;
  hurt = function (damage) {
    let adjusted = damage, faithSpent = false;
    if (profileActive() && classId() === 2 && P.classGuard > 0 && P.inv <= 0) adjusted *= .65;
    if (profileActive() && classId() === 3 && P.inv <= 0 && (P.shield || 0) <= 0 && adjusted > 0 && (P.classFaith || 0) >= 1) {
      P.classFaith -= 1;
      faithSpent = true;
      P.classFaithDelay = 2.5;
      adjusted *= .62;
      particles.push({ x: P.x, y: P.y, r: 11, life: .36, ring: true, c: '#80dfff' });
      notice = `FÉ SERAFIM · IMPACTO REDUZIDO · ${Math.floor(P.classFaith)} RESTANTE`;
      sfx('card');
    }
    const result = archetypeHurt(adjusted);
    if (faithSpent) globalThis.HimikoClassSynergies?.onFaithSpent?.();
    return result;
  };

  const archetypeKill = kill;
  kill = function (enemy) {
    if (profileActive() && classId() === 2 && enemy?.classMeleeDefeated && enemy.explode) {
      enemy.explode = false;
      enemy.classExplosionDisarmed = true;
      particles.push({ x: enemy.x, y: enemy.y, r: 12, life: .28, ring: true, c: '#ffb487' });
      globalThis.HimikoFeedback?.signal?.('vanguard-disarm', 'EXPLOSIVO DESARMADO', '#ffb487',
        { x: enemy.x, y: enemy.y - (enemy.r || 12) }, { icon: '◇', life: .55, gate: .12 });
    }
    return archetypeKill(enemy);
  };

  const archetypeUpdate = update;
  update = function (dt) {
    enforceRestrictions(false);
    const result = archetypeUpdate(dt);
    blockedNoticeClock = Math.max(0, blockedNoticeClock - dt);
    P.classAttackBlockedClock = Math.max(0, (P.classAttackBlockedClock || 0) - dt);
    P.classGuard = Math.max(0, (P.classGuard || 0) - dt);
    for (const swing of swings) swing.life -= dt;
    for (let index = swings.length - 1; index >= 0; index--) if (swings[index].life <= 0) swings.splice(index, 1);
    if (profileActive() && classId() === 3 && state === 'play' && !paused && !P.bonus) {
      if (P.classFaithDelay > 0) P.classFaithDelay = Math.max(0, P.classFaithDelay - dt);
      else P.classFaith = Math.min(P.classFaithMax || 2, (P.classFaith || 0) + dt * .5);
    }
    enforceRestrictions(false);
    return result;
  };

  function drawWorld() {
    const now = performance.now() / 1000;
    x.save();
    for (const swing of swings) {
      const progress = 1 - swing.life / swing.max, alpha = Math.max(0, 1 - progress) * .82;
      x.globalAlpha = alpha;
      x.strokeStyle = swing.radial ? '#ffe2b2' : '#ff8b68';
      x.lineWidth = 5 - progress * 2.5;
      x.beginPath();
      if (swing.radial) x.arc(swing.x, swing.y, swing.radius * (.72 + progress * .28), 0, Math.PI * 2);
      else x.arc(swing.x, swing.y, swing.radius * (.70 + progress * .30), swing.angle - swing.halfArc, swing.angle + swing.halfArc);
      x.stroke();
      x.globalAlpha = alpha * .35;
      x.strokeStyle = '#fff1df';
      x.lineWidth = 1.5;
      x.beginPath();
      if (swing.radial) x.arc(swing.x, swing.y, swing.radius * (.55 + progress * .28), 0, Math.PI * 2);
      else x.arc(swing.x, swing.y, swing.radius * (.54 + progress * .30), swing.angle - swing.halfArc * .86, swing.angle + swing.halfArc * .86);
      x.stroke();
    }
    if (classId() === 2 && P.classGuard > 0) {
      x.globalAlpha = .28 + Math.sin(now * 18) * .06;
      x.strokeStyle = '#ffb487';
      x.lineWidth = 2;
      x.beginPath(); x.arc(P.x, P.y, 24, Math.PI * .12, Math.PI * .88); x.stroke();
    }
    x.restore();
  }

  const archetypeCardTotal = cardTotal;
  cardTotal = function (card) {
    const base = archetypeCardTotal(card), count = P.cards[card?.[0]] || 0;
    if (classId() === 1 && card?.[3] === 'shots') return `${count}${count >= 5 ? ' · DESPERTA' : '/5'} · CONDUTOR 1 · MAGIA +${Math.round(((P.classSpellAmp || 1) - 1) * 100)}%`;
    if (classId() === 1 && card?.[3] === 'physical') return `${count}${count >= 5 ? ' · DESPERTA' : '/5'} · MANA ${Math.ceil(P.maxMana)} · MAGIA +${Math.round(((P.classSpellAmp || 1) - 1) * 100)}%`;
    if (classId() === 2 && card?.[3] === 'shots') return `${count}${count >= 5 ? ' · DESPERTA' : '/5'} · ARCO DO CORTE NÍVEL ${P.shots}`;
    if (classId() === 5 && card?.[3] === 'physical') return `${count}${count >= 5 ? ' · DESPERTA' : '/5'} · CONVERTIDA · DANO ${Math.ceil(P.damage)} · CRÍTICO ${Math.round((P.crit || 0) * 100)}%`;
    return base;
  };

  const archetypeDpsEstimate = typeof himikoSustainedDpsEstimate === 'function' ? himikoSustainedDpsEstimate : null;
  if (archetypeDpsEstimate) himikoSustainedDpsEstimate = function () {
    const base = archetypeDpsEstimate(), id = classId();
    if (id === 1) {
      /* O redutor pertence ao tiro-condutor, não aos raios e vírus. Repor a
         fração dos protocolos evita subestimar builds arcanas nos bosses. */
      const protocols = typeof himikoProtocolDpsEstimate === 'function' ? himikoProtocolDpsEstimate() : 0;
      return Math.max(24, base * .84 + protocols * .16);
    }
    if (id === 2) {
      const rate = 1000 / Math.max(1, P.fire), crit = typeof expectedCritMultiplier === 'function' ? expectedCritMultiplier(P.crit || 0) : 1 + (P.crit || 0);
      const melee = (P.physical * 1.40 + P.damage * .65) * rate * crit * (1 + (P.echo || 0) * .55) * (1 + Math.max(0, (P.shots || 1) - 1) * .08);
      return Math.max(24, melee * 1.18 + (P.drones?.length || 0) * P.damage * .12);
    }
    if (id === 4) return Math.max(24, base * 1.14);
    if (id === 5) return Math.max(24, base * 1.08);
    return base;
  };

  globalThis.HimikoClassArchetypes = Object.freeze({
    version: VERSION,
    dashRules,
    resourceHud,
    cardRule,
    projectedGain,
    actualGain,
    awakeningText(key){
      if(classId()===1&&key==='physical')return 'CAPACITOR DESPERTO: suas magias causam 12% mais dano. O bônus de contato continua convertido em mana e potência mágica.';
      if(classId()===5&&key==='physical')return 'CALIBRAÇÃO DESPERTA: seus disparos causam 12% mais dano. O bônus de contato continua convertido em dano e crítico.';
      if(classId()===2&&key==='echo')return 'ECO DE CHROME: a cada 10 cortes, o corte causa 35% mais dano, sem criar projéteis.';
      if(classId()===2&&key==='size')return 'CRESCENTE DE CHROME: a cada 4 cortes, alcance +18% e abertura +40%, sem criar projéteis.';
      if(classId()===2&&key==='projectile')return 'RITMO DE CHROME: a cada 6 cortes, o corte causa 45% mais dano.';
      return null;
    },
    rangedScale,
    applyProfile,
    enforceRestrictions,
    drawWorld,
    snapshot: () => ({
      id: classId(),
      name: schoolBuilds[classId()]?.name,
      primary: schoolBuilds[classId()]?.primary,
      restriction: schoolBuilds[classId()]?.restriction,
      compensation: schoolBuilds[classId()]?.compensation,
      spellAmp: P.classSpellAmp || 1,
      faith: P.classFaith || 0,
      faithMax: P.classFaithMax || 0,
      guard: P.classGuard || 0,
      convertedShots: P.classConvertedShots || 0,
      convertedPhysical: P.classConvertedPhysical || 0,
      swings: swings.length,
      rangedScale70: rangedScale(70),
      rangedScale230: rangedScale(230),
      dash: dashRules()
    })
  });
})();
