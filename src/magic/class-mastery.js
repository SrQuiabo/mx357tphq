/*
 * Maestria de classe.
 *
 * O grau nasce do avanço total da build, e não apenas do dano. Assim uma
 * Noviça defensiva e uma Tecnomante de controle evoluem no mesmo ritmo que
 * uma Atiradora ofensiva. Os marcos 3, 6 e 9 mudam o comportamento da magia.
 */
(() => {
  'use strict';

  const VERSION = '1.0.0-three-milestones';
  const effects = [];

  function id() { return +(P.school || P.magic || P.classId || 1); }
  function active() { return Boolean(P.classProfileApplied && P.school); }
  function clamp(value, minimum, maximum) { return Math.max(minimum, Math.min(maximum, value)); }
  function cardCopies() { return Object.values(P.cards || {}).reduce((total, count) => total + Math.max(0, Number(count) || 0), 0); }

  const masterySpellPower = schoolSpellPower;
  schoolSpellPower = function () {
    const base = masterySpellPower();
    if (!active()) return base;
    let support = 0;
    if (id() === 1) support = Math.max(0, (P.maxMana || 0) - 85) * .025;
    if (id() === 2) support = Math.max(0, P.armor || 0) * .55 + Math.max(0, (P.maxHp || 0) - 78) * .035;
    if (id() === 3) support = Math.max(0, (P.maxHp || 0) - 68) * .055 + Math.max(0, P.lunarShieldCapacity || 0) * .55 + (P.drones?.length || 0) * .45;
    if (id() === 4) support = Math.max(0, (P.speed || 0) - 220) * .018 + Math.max(0, (P.crit || 0) - .12) * 7;
    if (id() === 5) support = Math.max(0, P.pierce || 0) * .6 + Math.max(0, (P.crit || 0) - .12) * 8;
    return base + support;
  };

  function progress() {
    if (!active()) return 0;
    const advancement = cardCopies() + Math.max(0, P.evolution || 0) * 2 + Math.min(4, Math.max(0, P.classAffinityPicks || 0) * .2);
    const powerEquivalent = schoolSpellPower() / 16;
    P.classMasteryProgress = Math.max(P.classMasteryProgress || 0, advancement, powerEquivalent);
    return P.classMasteryProgress;
  }

  function rank() {
    const value = active() ? clamp(1 + Math.floor(progress() / 4), 1, 10) : 1;
    P.classMasteryRank = value;
    return value;
  }

  const legacySchoolRank = schoolRank;
  schoolRank = function () { return active() ? rank() : legacySchoolRank(); };

  function tier(value = rank()) { return value >= 9 ? 3 : value >= 6 ? 2 : value >= 3 ? 1 : 0; }

  function spellSpec(classId = id(), value = rank()) {
    const level = tier(value);
    const specs = {
      1: {
        level, radius: [30, 36, 41, 46][level], duration: [3.1, 3.2, 3.35, 3.6][level],
        chains: [0, 1, 2, 2][level], chainScale: [0, .28, .32, .38][level], purgePierce: [1, 1, 2, 3][level], endBurst: level >= 3 ? 2.35 : 0
      },
      2: {
        level, cutPower: [0, 2, 3, 4][level], cutRadius: [0, 42, 48, 54][level],
        endBurst: [0, 0, 1.35, 1.65][level], trailScale: [1, 1, 1.12, 1.38][level], trailRadius: [1, 1, 1.08, 1.24][level]
      },
      3: {
        level, radius: [106, 112, 120, 132][level], duration: [6.8, 7.1, 7.5, 8.2][level],
        purgePierce: [0, 1, 1, 3][level], pulseDamage: [0, 0, .44, .68][level], faithPulse: [0, 0, .14, .23][level], pulseInterval: [9, 9, 1.35, 1.08][level]
      },
      4: {
        level, markScale: [0, .11, .14, .18][level], bounces: [0, 0, 1, 2][level], bounceScale: [1, 1, .70, .74][level], lifetime: [4, 4.2, 5.1, 6.2][level]
      },
      5: {
        level, copyScale: [.48, .55, .62, .70][level], duration: [8, 8.5, 9.1, 10][level],
        railInterval: [0, 0, 2.35, 1.85][level], railScale: [0, 0, 1.55, 1.92][level], railPierce: [0, 0, 2, 3][level]
      }
    };
    return specs[+classId] || specs[1];
  }

  function evolutionName(classId = id(), value = rank()) {
    const level = tier(value), entries = schoolBuilds[classId]?.evolutions || [];
    return level ? entries[level - 1]?.split(':')[0] || `MARCO ${level}` : 'NÚCLEO DA CLASSE';
  }

  function nextRank(value = rank()) { return value < 3 ? 3 : value < 6 ? 6 : value < 9 ? 9 : null; }

  function hudText() {
    const value = rank(), next = nextRank(value), current = Math.floor(progress()), goal = next ? (next - 1) * 4 : null;
    return `MAGIA GRAU ${value} · ${evolutionName(id(), value)}${next ? ` · PRÓXIMO G${next} (${current}/${goal})` : ' · MAESTRIA COMPLETA'}`;
  }

  function pushLine(x1, y1, x2, y2, color, life = .11) { effects.push({ type: 'line', x1, y1, x2, y2, color, life, max: life }); }
  function pushRing(x, y, radius, color, life = .32) { effects.push({ type: 'ring', x, y, radius, color, life, max: life }); }

  function purgeProjectiles(cx, cy, radius, power) {
    if (!(power > 0)) return 0;
    let removed = 0;
    enemyBullets = enemyBullets.filter(projectile => {
      if (Math.hypot(projectile.x - cx, projectile.y - cy) > radius + (projectile.r || 0)) return true;
      if ((projectile.p || 0) >= power) { projectile.p -= power; return true; }
      removed++;
      return false;
    });
    return removed;
  }

  function enhanceCast(classId, value) {
    const spec = spellSpec(classId, value);
    if (classId === 1 && P.executionBeam) Object.assign(P.executionBeam, { radius: spec.radius, life: spec.duration, max: spec.duration, mastery: spec, masteryVfx: 0 });
    if (classId === 2 && P.kernelRush) Object.assign(P.kernelRush, { mastery: spec, masteryCut: new Set(), masteryLastX: P.x, masteryLastY: P.y });
    if (classId === 3 && P.sanctuary) {
      Object.assign(P.sanctuary, { radius: spec.radius, life: spec.duration, max: spec.duration, mastery: spec, masteryPulse: .72 });
      const removed = purgeProjectiles(P.sanctuary.x, P.sanctuary.y, spec.radius, spec.purgePierce);
      if (removed) notice = `PURIFICAÇÃO · ${removed} PROJÉTEIS APAGADOS`;
    }
    if (classId === 4) for (const echo of P.predatorEchoes || []) Object.assign(echo, { life: spec.lifetime, max: spec.lifetime, mastery: spec, masteryBounces: spec.bounces });
    if (classId === 5 && P.aimSatellite) Object.assign(P.aimSatellite, { life: spec.duration, max: spec.duration, mastery: spec, damageScale: spec.copyScale, pierceBonus: spec.level, masteryRail: spec.railInterval || 0 });
  }

  const masteryChooseMagic = chooseMagic;
  chooseMagic = function (classId) {
    effects.length = 0;
    return masteryChooseMagic(classId);
  };

  const masteryCast = cast;
  cast = function () {
    const manaBefore = P.mana, result = masteryCast();
    if (active() && P.mana < manaBefore) enhanceCast(id(), rank());
    return result;
  };

  const masteryShoot = shoot;
  shoot = function () {
    const before = P.bullets.length, result = masteryShoot();
    if (active() && id() === 5 && P.aimSatellite?.mastery?.level > 0) {
      for (const projectile of P.bullets.slice(before)) if (projectile.satellite) projectile.p = Math.max(projectile.p || 0, P.aimSatellite.pierceBonus || 0);
    }
    return result;
  };

  function processBeam(dt, previous) {
    const beam = P.executionBeam;
    if (beam?.mastery?.chains) {
      const direct = enemies.filter(enemy => !enemy.dead && Math.hypot(enemy.x - beam.x, enemy.y - beam.y) <= beam.radius + enemy.r)
        .sort((a, b) => Math.hypot(a.x - beam.x, a.y - beam.y) - Math.hypot(b.x - beam.x, b.y - beam.y))[0];
      if (direct) {
        const chained = enemies.filter(enemy => !enemy.dead && enemy !== direct && Math.hypot(enemy.x - direct.x, enemy.y - direct.y) < 132 + enemy.r)
          .sort((a, b) => Math.hypot(a.x - direct.x, a.y - direct.y) - Math.hypot(b.x - direct.x, b.y - direct.y))
          .slice(0, beam.mastery.chains);
        for (const enemy of chained) classMagicImpact(enemy, beam.power * beam.mastery.chainScale * dt);
        beam.masteryVfx = Math.max(0, (beam.masteryVfx || 0) - dt);
        if (beam.masteryVfx <= 0 && chained.length) {
          beam.masteryVfx = .075;
          let source = direct;
          for (const target of chained) { pushLine(source.x, source.y, target.x, target.y, '#d7bcff'); source = target; }
        }
      }
      purgeProjectiles(beam.x, beam.y, beam.radius * .58, beam.mastery.purgePierce);
    }
    if (previous && !beam && previous.mastery?.endBurst && !previous.masteryEnded) {
      previous.masteryEnded = true;
      const radius = previous.radius * 2.25;
      for (const enemy of enemies) if (!enemy.dead && Math.hypot(enemy.x - previous.x, enemy.y - previous.y) < radius + enemy.r) classMagicImpact(enemy, previous.power * previous.mastery.endBurst);
      pushRing(previous.x, previous.y, radius, '#e5d4ff', .46);
      notice = 'QUEDA DO SISTEMA · SETOR DETONADO';
    }
  }

  function processRush(previous) {
    const rush = P.kernelRush;
    const cutting = previous?.mastery?.cutPower ? previous : rush;
    if (cutting?.mastery?.cutPower) {
      const x1 = cutting.masteryLastX ?? P.x, y1 = cutting.masteryLastY ?? P.y, x2 = P.x, y2 = P.y;
      const vx = x2 - x1, vy = y2 - y1, lengthSq = vx * vx + vy * vy || 1;
      let removed = 0;
      enemyBullets = enemyBullets.filter(projectile => {
        const t = clamp(((projectile.x - x1) * vx + (projectile.y - y1) * vy) / lengthSq, 0, 1);
        const distance = Math.hypot(projectile.x - (x1 + vx * t), projectile.y - (y1 + vy * t));
        if (distance > cutting.mastery.cutRadius + (projectile.r || 0) || cutting.masteryCut.has(projectile)) return true;
        cutting.masteryCut.add(projectile);
        if ((projectile.p || 0) >= cutting.mastery.cutPower) { projectile.p -= cutting.mastery.cutPower; return true; }
        removed++;
        return false;
      });
      if (removed) P.classGuard = Math.max(P.classGuard || 0, .28 + Math.min(.4, removed * .035));
      cutting.masteryLastX = P.x; cutting.masteryLastY = P.y;
    }
    for (const trail of P.kernelTrails || []) if (!trail.masteryAdjusted && previous?.mastery) {
      trail.masteryAdjusted = true;
      trail.power *= previous.mastery.trailScale;
      trail.radius *= previous.mastery.trailRadius;
    }
    if (previous && !rush && previous.mastery?.endBurst && !previous.masteryEnded) {
      previous.masteryEnded = true;
      const radius = 74 + previous.mastery.level * 9;
      for (const enemy of enemies) if (!enemy.dead && Math.hypot(enemy.x - P.x, enemy.y - P.y) < radius + enemy.r) classMagicImpact(enemy, previous.power * previous.mastery.endBurst);
      pushRing(P.x, P.y, radius, '#ffb07f', .34);
      notice = 'FALHA SÍSMICA · IMPACTO DE KERNEL';
    }
  }

  function processSanctuary(dt) {
    const sanctuary = P.sanctuary;
    if (!sanctuary?.mastery?.pulseDamage) return;
    sanctuary.masteryPulse -= dt;
    if (sanctuary.masteryPulse > 0) return;
    sanctuary.masteryPulse += sanctuary.mastery.pulseInterval;
    for (const enemy of enemies) if (!enemy.dead && Math.hypot(enemy.x - sanctuary.x, enemy.y - sanctuary.y) < sanctuary.radius + enemy.r) classMagicImpact(enemy, sanctuary.power * sanctuary.mastery.pulseDamage);
    P.classFaith = Math.min(P.classFaithMax || 2, (P.classFaith || 0) + sanctuary.mastery.faithPulse);
    purgeProjectiles(sanctuary.x, sanctuary.y, sanctuary.radius, sanctuary.mastery.level >= 3 ? sanctuary.mastery.purgePierce : 0);
    pushRing(sanctuary.x, sanctuary.y, sanctuary.radius, '#bdfbff', .4);
  }

  function processEchoes(previousEchoes, targetLife) {
    for (const echo of previousEchoes) {
      if (!echo.dead || !echo.mastery) continue;
      const struck = echo.target;
      if (struck && echo.mastery.markScale > 0 && !struck.dead) {
        struck.ghostMark = Math.max(struck.ghostMark || 0, 2.4);
        struck.ghostPower = Math.max(struck.ghostPower || 0, echo.power * echo.mastery.markScale);
      }
      if (!(echo.masteryBounces > 0)) continue;
      const candidates = enemies.filter(enemy => !enemy.dead && enemy !== struck)
        .sort((a, b) => Math.hypot(a.x - echo.x, a.y - echo.y) - Math.hypot(b.x - echo.x, b.y - echo.y));
      if (!candidates.length) continue;
      echo.dead = false;
      echo.masteryBounces--;
      echo.power *= echo.mastery.bounceScale;
      echo.target = candidates[0];
      echo.delay = .18;
      echo.life = Math.max(echo.life, 1.35);
      echo.index++;
      P.predatorEchoes.push(echo);
      pushLine(struck?.x || echo.x, struck?.y || echo.y, echo.target.x, echo.target.y, '#c9a8ff', .18);
    }
  }

  function processSatellite(dt) {
    const satellite = P.aimSatellite;
    if (!satellite?.mastery?.railInterval) return;
    satellite.masteryRail -= dt;
    if (satellite.masteryRail > 0) return;
    satellite.masteryRail += satellite.mastery.railInterval;
    const target = classMagicTarget(0);
    if (!target) return;
    const angle = Math.atan2(target.y - satellite.y, target.x - satellite.x);
    const rail = bullet('p', satellite.x, satellite.y, angle, P.projSpeed * 1.42, P.damage * satellite.mastery.railScale, 5, '#fff0a8', Math.max(P.pierce || 0, satellite.mastery.railPierce));
    rail.visual = 'satelliteRail'; rail.satellite = true; rail.classBaseDamage = rail.damage;
    P.bullets.push(rail);
    satellite.masteryRails = (satellite.masteryRails || 0) + 1;
    pushLine(satellite.x, satellite.y, target.x, target.y, '#fff0a8', .15);
    sfx('shot');
  }

  const masteryUpdate = update;
  update = function (dt) {
    const previousBeam = P.executionBeam, previousRush = P.kernelRush, previousEchoes = [...(P.predatorEchoes || [])];
    const result = masteryUpdate(dt);
    if (active() && state === 'play' && !paused && !P.bonus) {
      rank();
      processBeam(dt, previousBeam);
      processRush(previousRush);
      processSanctuary(dt);
      processEchoes(previousEchoes);
      processSatellite(dt);
    }
    for (const effect of effects) effect.life -= dt;
    for (let index = effects.length - 1; index >= 0; index--) if (effects[index].life <= 0) effects.splice(index, 1);
    return result;
  };

  function drawWorld() {
    x.save();
    for (const effect of effects) {
      const alpha = clamp(effect.life / effect.max, 0, 1);
      x.globalAlpha = alpha * .88;
      x.strokeStyle = effect.color;
      x.lineWidth = effect.type === 'line' ? 2.2 : 3;
      if (effect.type === 'line') {
        x.setLineDash([4, 3]); x.beginPath(); x.moveTo(effect.x1, effect.y1); x.lineTo(effect.x2, effect.y2); x.stroke(); x.setLineDash([]);
      } else {
        const expansion = 1 + (1 - alpha) * .22;
        x.beginPath(); x.arc(effect.x, effect.y, effect.radius * expansion, 0, Math.PI * 2); x.stroke();
      }
    }
    x.restore();
  }

  globalThis.HimikoClassMastery = Object.freeze({
    version: VERSION,
    progress,
    rank,
    tier,
    spellSpec,
    hudText,
    evolutionName,
    drawWorld,
    snapshot: () => ({ id: id(), rank: rank(), tier: tier(), progress: progress(), label: hudText(), effects: effects.length, spec: spellSpec() })
  });
})();
