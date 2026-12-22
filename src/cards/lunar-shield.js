/* Escudo Lunar: capacidade permanente, integridade por camada e restauração por fase. */
(() => {
  'use strict';

  const VERSION = '2.2.0-infinite-common-stacks';
  const MAX_LAYERS = Infinity;
  const FULL_RATE_LIMIT = 1.5;
  const ENDLESS_RATE = .25;

  function activeThreats() {
    const queued = typeof enemyQueue !== 'undefined' && Array.isArray(enemyQueue) ? enemyQueue : [];
    return [...enemies, ...queued].filter(enemy => enemy && !enemy.dead);
  }

  function weakestEnemyDamage() {
    const values = [];
    for (const enemy of activeThreats()) {
      if (enemy.shot > 0) values.push(enemy.shot);
      if ((enemy.type === 'assassin' || enemy.type === 'tank' || enemy.type === 'duelist' || enemy.boss) && enemy.contact > 0) values.push(enemy.contact);
    }
    if (values.length) return Math.max(1, Math.min(...values));
    if (P.lunarShieldBaseHp > 0) return P.lunarShieldBaseHp;
    return Math.max(1, 7 * (1 + Math.max(0, phase - 1) * .15));
  }

  function durabilityBonus(raw = P.lunarShieldPower || 0) {
    const safe = Math.max(0, raw);
    return Math.min(FULL_RATE_LIMIT, safe) + Math.max(0, safe - FULL_RATE_LIMIT) * ENDLESS_RATE;
  }

  function permanentCapacity() {
    return Math.max(0, (P.lunarShieldCapacity || 0) + (P.lunarShieldMetaCapacity || 0));
  }

  function restoredCapacity() {
    return permanentCapacity() + (P.phaseShield ? 1 : 0);
  }

  function refreshIntegrity(useCurrentThreats = false) {
    const base = useCurrentThreats ? weakestEnemyDamage() : (P.lunarShieldBaseHp || weakestEnemyDamage());
    P.lunarShieldBaseHp = Math.max(1, base);
    P.lunarShieldMaxHp = P.lunarShieldBaseHp * (1 + durabilityBonus());
    if (!(P.lunarShieldHp > 0) && P.shield > 0) P.lunarShieldHp = P.lunarShieldMaxHp;
    updateTotalIntegrity();
    return P.lunarShieldMaxHp;
  }

  function updateTotalIntegrity() {
    P.lunarShieldTotalHp = P.shield > 0
      ? Math.max(0, P.lunarShieldHp || 0) + Math.max(0, P.shield - 1) * Math.max(0, P.lunarShieldMaxHp || 0)
      : 0;
  }

  function syncExternalLayers() {
    P.shield = Math.max(0, P.shield | 0);
    if (!(P.lunarShieldMaxHp > 0) && P.shield > 0) refreshIntegrity(false);
    const tracked = Number.isFinite(P.lunarShieldTrackedLayers) ? P.lunarShieldTrackedLayers : P.shield;
    if (P.shield > tracked) P.lunarShieldHp = P.lunarShieldMaxHp;
    if (P.shield === 0) P.lunarShieldHp = 0;
    P.lunarShieldTrackedLayers = P.shield;
    updateTotalIntegrity();
  }

  function restoreForPhase() {
    if (!P.lunarShieldInitialized) {
      P.lunarShieldMetaCapacity = Math.max(0, (P.shield || 0) - (P.lunarShieldCapacity || 0));
      P.lunarShieldInitialized = true;
    }
    refreshIntegrity(true);
    const nextPhaseBonus = Math.max(0, P.lunarShieldNextPhaseBonus || 0);
    P.lunarShieldNextPhaseBonus = 0;
    P.shield = Math.max(0, restoredCapacity() + nextPhaseBonus);
    P.lunarShieldHp = P.shield > 0 ? P.lunarShieldMaxHp : 0;
    P.lunarShieldTrackedLayers = P.shield;
    updateTotalIntegrity();
  }

  function impactFx(broken, absorbed) {
    P.lunarShieldImpactSerial = (P.lunarShieldImpactSerial || 0) + 1;
    P.lunarShieldLastAbsorbed = absorbed;
    P.lunarShieldLastBreak = Boolean(broken);
    if (globalThis.HimikoCardVfx?.shieldImpact) HimikoCardVfx.shieldImpact({ broken, absorbed });
    if (typeof addPolishFx === 'function') addPolishFx(P.x, P.y, broken ? '#e9f9ff' : '#79cfff', broken ? 10 : 6);
    if (typeof screenShake !== 'undefined') screenShake = Math.max(screenShake, broken ? 2.5 : 1.2);
  }

  const lunarSpawnBase = spawnWave;
  spawnWave = function () {
    const result = lunarSpawnBase();
    restoreForPhase();
    return result;
  };

  const lunarApplyBase = applyCard;
  applyCard = function (card, multiplier, die) {
    const result = lunarApplyBase(card, multiplier, die);
    if (card[3] === 'shield') {
      refreshIntegrity(false);
      P.shield = Math.max(P.shield, Math.min(restoredCapacity(), P.lunarShieldCapacity));
      P.lunarShieldHp = P.shield > 0 ? P.lunarShieldMaxHp : 0;
      P.lunarShieldTrackedLayers = P.shield;
      updateTotalIntegrity();
      renderInventory();
    }
    return result;
  };

  const lunarHurtBase = hurt;
  hurt = function (damage) {
    syncExternalLayers();
    if (P.inv > 0 || !(damage > 0) || P.shield <= 0 || !(P.lunarShieldMaxHp > 0)) return lunarHurtBase(damage);
    if (P.doctrines?.bastion && P.runeWard) return lunarHurtBase(damage);

    let remaining = Math.max(0, damage), absorbed = 0, broken = 0;
    while (remaining > 1e-6 && P.shield > 0) {
      if (!(P.lunarShieldHp > 0)) P.lunarShieldHp = P.lunarShieldMaxHp;
      const blocked = Math.min(remaining, P.lunarShieldHp);
      remaining -= blocked;
      absorbed += blocked;
      P.lunarShieldHp -= blocked;
      if (P.lunarShieldHp <= 1e-6) {
        P.shield--;
        broken++;
        P.lunarShieldHp = P.shield > 0 ? P.lunarShieldMaxHp : 0;
      }
    }
    P.lunarShieldTrackedLayers = P.shield;
    updateTotalIntegrity();
    impactFx(broken, absorbed);
    if (broken && P.moonAwake) {
      enemyBullets = [];
      particles.push({ x: P.x, y: P.y, r: 13, life: .35, c: '#b9d9ff' });
    }
    if (remaining <= 1e-6) {
      P.inv = Math.max(P.inv, .14);
      sfx('card');
      return;
    }
    return lunarHurtBase(remaining);
  };

  const lunarUpdateBase = update;
  update = function (dt) {
    syncExternalLayers();
    return lunarUpdateBase(dt);
  };

  const lunarCardTotalBase = cardTotal;
  cardTotal = function (card) {
    if (card[3] !== 'shield') return lunarCardTotalBase(card);
    const count = P.cards[card[0]] || 0;
    const bonus = Math.round(durabilityBonus() * 100);
    const hp = Math.ceil(P.lunarShieldHp || 0), max = Math.ceil(P.lunarShieldMaxHp || 0);
    return `${count}${count >= 5 ? ' · DESPERTA' : '/5'} · CAMADAS ${P.shield || 0}/${restoredCapacity()} · HP ${hp}/${max} · DURABILIDADE +${bonus}%`;
  };

  globalThis.HimikoLunarShield = Object.freeze({
    version: VERSION,
    maxLayers: MAX_LAYERS,
    weakestEnemyDamage,
    durabilityBonus,
    permanentCapacity,
    restoredCapacity,
    restoreForPhase,
    refreshIntegrity,
    snapshot: () => ({
      capacity: P.lunarShieldCapacity || 0,
      permanent: permanentCapacity(),
      restored: restoredCapacity(),
      layers: P.shield || 0,
      hp: P.lunarShieldHp || 0,
      maxHp: P.lunarShieldMaxHp || 0,
      baseHp: P.lunarShieldBaseHp || 0,
      rawPower: P.lunarShieldPower || 0,
      durabilityBonus: durabilityBonus(),
      totalHp: P.lunarShieldTotalHp || 0
    })
  });
})();
