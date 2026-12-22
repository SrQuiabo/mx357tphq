/*
 * Protocolos de Sintonia.
 *
 * Cartas afins continuam recebendo somente os 10% anteriores ao D20. Este
 * módulo adiciona uma interação pequena e qualitativa ao ciclo da classe. A
 * escala é logarítmica: nunca para numa run infinita, mas também não transforma
 * centenas de cópias em multiplicadores explosivos.
 */
(() => {
  'use strict';

  const VERSION = '1.0.0-signature-card-protocols';
  const precisionMarks = [];
  let observedShield = 0;
  let lightningGate = 0;
  let virusGate = 0;
  let afterimages = 0;
  let precisionExecutions = 0;
  let ruptureRefunded = 0;
  let faithHealed = 0;
  let shieldChoirTriggers = 0;

  function classId() { return +(P.school || P.magic || P.classId || 1); }
  function active() { return Boolean(P.classProfileApplied && P.school); }
  function picks() { return Math.max(0, P.classAffinityPicks || 0); }
  function resonance() { return picks() > 0 ? Math.log2(1 + picks()) : 0; }
  function aligned(card, id = classId()) {
    return Boolean(active() && card && !specialCardKeys.has(card[3]) && schoolBuilds[id]?.keys?.includes(card[3]));
  }

  const protocolSpecs = Object.freeze({
    1: Object.freeze({
      label: 'FEEDBACK ARCANO',
      effectText: 'Raios e Vírus devolvem pequenas cargas ao Circuito; mais cartas afins fortalecem lentamente essa reciclagem.'
    }),
    2: Object.freeze({
      label: 'FOME DA LÂMINA',
      effectText: 'Abates causados pela Ruptura preservam parte da carga para preparar o próximo corte circular.'
    }),
    3: Object.freeze({
      label: 'CORO SERAFIM',
      effectText: 'Fé consumida restaura um pouco de vida; uma camada lunar rompida adianta a recuperação da Fé.'
    }),
    4: Object.freeze({
      label: 'PÓS-IMAGEM CINÉTICA',
      effectText: 'O disparo de Impulso Máximo deixa uma réplica-sombra de dano reduzido seguindo a mesma trajetória.'
    }),
    5: Object.freeze({
      label: 'SENTENÇA DE PULSO',
      effectText: 'O primeiro alvo atingido por Foco Total recebe uma marca que detona um disparo de precisão atrasado.'
    })
  });

  function cardRule(card) {
    if (!aligned(card)) return null;
    const spec = protocolSpecs[classId()];
    return spec ? { ...spec, resonance: resonance(), picks: picks() } : null;
  }

  function reset() {
    precisionMarks.length = 0;
    observedShield = Math.max(0, P.shield || 0);
    lightningGate = 0;
    virusGate = 0;
    afterimages = 0;
    precisionExecutions = 0;
    ruptureRefunded = 0;
    faithHealed = 0;
    shieldChoirTriggers = 0;
  }

  const synergyChooseMagic = chooseMagic;
  chooseMagic = function (id) {
    const result = synergyChooseMagic(id);
    reset();
    return result;
  };

  function onProtocolDamage(source) {
    if (!active() || classId() !== 1 || !(resonance() > 0) || !globalThis.HimikoClassResources) return 0;
    const strength = resonance();
    if (source === 'lightning' && lightningGate <= 0) {
      const gain = 4.5 + strength * .35;
      HimikoClassResources.add(gain, 1);
      lightningGate = .18;
      return gain;
    }
    if (source === 'virus' && virusGate <= 0) {
      const gain = .9 + strength * .12;
      HimikoClassResources.add(gain, 1);
      virusGate = .34;
      return gain;
    }
    return 0;
  }

  function onRuptureOutcome(empowered, kills) {
    if (!empowered || !(kills > 0) || !active() || classId() !== 2 || !(resonance() > 0) || !globalThis.HimikoClassResources) return 0;
    const refund = Math.min(3, kills) * (6 + resonance() * 1.15);
    HimikoClassResources.add(refund, 2);
    ruptureRefunded += refund;
    particles.push({ x: P.x, y: P.y, r: 8, life: .34, ring: true, c: '#ffbd8c' });
    return refund;
  }

  function onFaithSpent() {
    if (!active() || classId() !== 3 || !(resonance() > 0) || P.hp <= 0 || state !== 'play') return 0;
    const heal = Math.max(1, P.maxHp * (.008 + resonance() * .0007));
    const before = P.hp;
    P.hp = Math.min(P.maxHp, P.hp + heal);
    const restored = Math.max(0, P.hp - before);
    faithHealed += restored;
    if (restored > 0) particles.push({ x: P.x, y: P.y - 8, r: 5, life: .28, ring: true, c: '#bff8ff' });
    return restored;
  }

  function onShieldBroken() {
    if (!active() || classId() !== 3 || !(resonance() > 0)) return 0;
    const advance = .11 + resonance() * .012;
    P.classFaith = Math.min(P.classFaithMax || 2, (P.classFaith || 0) + advance);
    P.classFaithDelay = Math.max(0, (P.classFaithDelay || 0) - (.3 + resonance() * .04));
    shieldChoirTriggers++;
    particles.push({ x: P.x, y: P.y + 12, r: 7, life: .3, ring: true, c: '#78dfff' });
    return advance;
  }

  function onMomentumShot(projectiles, ready) {
    if (!ready || !active() || classId() !== 4 || !(resonance() > 0) || !Array.isArray(projectiles)) return null;
    const source = projectiles.find(projectile => projectile && !projectile.classMeleeMarker && !projectile.classSynergyEcho);
    if (!source) return null;
    const angle = Math.atan2(source.vy || 0, source.vx || 1), speed = Math.max(1, source.speed || Math.hypot(source.vx || 0, source.vy || 0));
    const ratio = .11 + resonance() * .01;
    const echo = bullet('p', P.x - Math.cos(angle) * 13, P.y - Math.sin(angle) * 13, angle, speed * .94, source.damage * ratio, Math.max(3, source.r * .82), '#9a67ff', Math.max(0, (source.p || 0) - 1));
    echo.visual = 'kineticAfterimage';
    echo.classSynergyEcho = true;
    echo.classAfterimageRatio = ratio;
    P.bullets.push(echo);
    afterimages++;
    return echo;
  }

  function armFocusShot(projectiles, ready) {
    if (!ready || !active() || classId() !== 5 || !(resonance() > 0) || !Array.isArray(projectiles)) return null;
    const projectile = projectiles.find(entry => entry && !entry.classMeleeMarker && !entry.satellite && !entry.classPrecisionReady);
    if (!projectile) return null;
    projectile.classPrecisionReady = true;
    return projectile;
  }

  const synergyUpdateBullets = updateBullets;
  updateBullets = function (dt) {
    const observed = classId() === 5 && active()
      ? P.bullets.filter(projectile => projectile.classPrecisionReady && !projectile.classPrecisionConsumed)
        .map(projectile => ({ projectile, hits: new Set(projectile.hitEnemies || []) }))
      : [];
    const result = synergyUpdateBullets(dt);
    for (const entry of observed) {
      const target = [...(entry.projectile.hitEnemies || [])].find(enemy => !entry.hits.has(enemy));
      if (!target) continue;
      entry.projectile.classPrecisionConsumed = true;
      const ratio = .18 + resonance() * .012;
      precisionMarks.push({ enemy: target, x: target.x, y: target.y, life: .46, max: .46, damage: Math.max(1, entry.projectile.damage * ratio), ratio });
      if (precisionMarks.length > 10) precisionMarks.splice(0, precisionMarks.length - 10);
    }
    return result;
  };

  const synergyUpdate = update;
  update = function (dt) {
    const result = synergyUpdate(dt);
    const safeDt = Math.max(0, Number(dt) || 0);
    lightningGate = Math.max(0, lightningGate - safeDt);
    virusGate = Math.max(0, virusGate - safeDt);
    if (active() && classId() === 3) {
      const shield = Math.max(0, P.shield || 0);
      if (shield < observedShield) onShieldBroken();
      observedShield = shield;
    } else observedShield = Math.max(0, P.shield || 0);
    if (state === 'play' && !paused && !P.bonus) {
      for (const mark of precisionMarks) {
        mark.life -= safeDt;
        if (mark.enemy && !mark.enemy.dead) { mark.x = mark.enemy.x; mark.y = mark.enemy.y; }
        if (mark.life > 0 || mark.resolved) continue;
        mark.resolved = true;
        const enemy = mark.enemy;
        if (!enemy || enemy.dead) continue;
        enemy.hp -= mark.damage * (enemy.boss ? .72 : 1);
        enemy.hit = Math.max(enemy.hit || 0, .2);
        precisionExecutions++;
        particles.push({ x: enemy.x, y: enemy.y, r: 9, life: .3, ring: true, c: '#fff0a8' });
        if (enemy.hp <= 0 && !enemy.dead) kill(enemy);
      }
    }
    for (let index = precisionMarks.length - 1; index >= 0; index--) if (precisionMarks[index].resolved || !precisionMarks[index].enemy || precisionMarks[index].enemy.dead) precisionMarks.splice(index, 1);
    return result;
  };

  const synergySustainedDps = typeof himikoSustainedDpsEstimate === 'function' ? himikoSustainedDpsEstimate : null;
  if (synergySustainedDps) himikoSustainedDpsEstimate = function () {
    const base = synergySustainedDps(), rank = resonance();
    if (!(rank > 0)) return base;
    if (classId() === 2) return base * (1 + rank * .008);
    if (classId() === 4) return base * (1.07 + rank * .005);
    if (classId() === 5) return base * (1.06 + rank * .004);
    return base;
  };

  const synergyMagicBudget = typeof himikoMagicDamageBudget === 'function' ? himikoMagicDamageBudget : null;
  if (synergyMagicBudget) himikoMagicDamageBudget = function () {
    const base = synergyMagicBudget(), rank = resonance();
    return classId() === 1 && rank > 0 ? base * (1 + rank * .015) : base;
  };

  function drawWorld() {
    if (!precisionMarks.length) return;
    const now = performance.now() / 1000;
    x.save();
    for (const mark of precisionMarks) {
      const progress = 1 - mark.life / mark.max, radius = 18 - progress * 6;
      x.globalAlpha = .34 + progress * .5;
      x.strokeStyle = '#ffe29a';
      x.lineWidth = 1.5;
      x.setLineDash([3, 3]);
      x.beginPath(); x.arc(mark.x, mark.y, radius + Math.sin(now * 14) * 1.5, 0, Math.PI * 2); x.stroke();
      x.setLineDash([]);
      x.beginPath(); x.moveTo(mark.x - radius - 4, mark.y); x.lineTo(mark.x - radius + 2, mark.y); x.moveTo(mark.x + radius - 2, mark.y); x.lineTo(mark.x + radius + 4, mark.y); x.stroke();
    }
    x.restore();
  }

  globalThis.HimikoClassSynergies = Object.freeze({
    version: VERSION,
    aligned,
    resonance,
    cardRule,
    onProtocolDamage,
    onRuptureOutcome,
    onFaithSpent,
    onShieldBroken,
    onMomentumShot,
    armFocusShot,
    drawWorld,
    reset,
    snapshot: () => ({
      id: classId(), picks: picks(), resonance: resonance(), protocol: protocolSpecs[classId()]?.label || '',
      marks: precisionMarks.length, afterimages, precisionExecutions, ruptureRefunded, faithHealed, shieldChoirTriggers,
      lightningGate, virusGate
    })
  });
})();
