/*
 * Classes de Himiko.
 * Mantemos P.school por compatibilidade com os sistemas antigos, mas a escolha
 * agora define um perfil completo de combate, uma magia e uma sintonia de
 * cartas. O bônus de sintonia entra antes do D20 e nunca altera quantidades.
 */
(() => {
  'use strict';

  const CLASS_VERSION = '2.0.0-archetypes';
  const BASE_FIRE = BALANCE_CONFIG.startingPlayer.fireIntervalMs;
  const isSpecial = card => specialCardKeys.has(card?.[3]);

  function info(id = P.school || P.magic || 1) {
    return schoolBuilds[+id] || schoolBuilds[1];
  }

  function affinity(card, id = P.school || P.magic || 1) {
    if (!card || isSpecial(card) || !info(id).keys.includes(card[3])) return 1;
    return 1.10;
  }

  function magicCost(id = P.school || P.magic || 1) {
    const base = info(id).stats.spellCost;
    return Math.max(8, Math.round(base * (P.manaDiscount || 1) * 10) / 10);
  }

  function resetClassState(id) {
    const classInfo = info(id), stats = classInfo.stats;
    /* Estado que pertence somente à run. A metaprogressão é aplicada depois
       desta função pelo wrapper já existente do menu inicial. */
    Object.assign(P, {
      classId: +id,
      classProfileApplied: true,
      school: +id,
      magic: +id,
      spell: +id,
      maxHp: stats.maxHp,
      hp: stats.maxHp,
      maxMana: stats.maxMana,
      mana: stats.maxMana,
      speed: stats.speed,
      fire: stats.fire || BASE_FIRE,
      damage: stats.damage,
      physical: stats.physical,
      crit: stats.crit,
      shots: 1,
      pierce: 0,
      projSpeed: 430,
      armor: 0,
      shield: 0,
      lunarShieldCapacity: 0,
      lunarShieldPower: 0,
      lunarShieldHp: 0,
      lunarShieldMaxHp: 0,
      lunarShieldBaseHp: 0,
      leech: 0,
      dash: 0,
      dashCd: .9,
      inv: 0,
      bullets: [],
      cards: {},
      order: [],
      drones: [],
      dronePierce: 0,
      regen: 0,
      echo: 0,
      size: 1,
      fragments: 0,
      rerolls: 0,
      diceBonus: 0,
      relics: [],
      combos: {},
      evolution: 0,
      magicCooldown: 0,
      magicCooldownDuration: .62,
      flame: 0,
      blessing: 0,
      stone: 0,
      ghostProtocol: 0,
      ghostPower: 0,
      executionBeam: null,
      kernelRush: null,
      kernelTrails: [],
      sanctuary: null,
      sanctuaryInside: false,
      predatorEchoes: [],
      aimSatellite: null,
      schoolResonance: 0,
      classAffinityPicks: 0,
      classLastAffinity: 1,
      classSpellAmp: 1,
      classFaith: 0,
      classFaithMax: 0,
      classFaithDelay: 0,
      classGuard: 0,
      classAttackCount: 0,
      classAttackBlockedClock: 0,
      classConvertedShots: 0,
      classConvertedPhysical: 0,
      classMasteryProgress: 0,
      classMasteryRank: 1,
      classMasteryEffects: [],
      classCircuit: 0,
      classResolve: 0,
      classMomentum: 0,
      classFocus: 0,
      classResourceNoticeCooldown: 0,
      awakened: [],
      convergences: [],
      pendingConvergence: null,
      pendingConvergenceCard: null,
      doctrines: {},
      runeWard: false,
      runeWardTimer: 8,
      huntBuff: 0,
      arsenalCount: 0,
      volleyFortune: 0,
      lightningPower: 0,
      lightningClock: 0,
      lightningOrdinal: 0,
      lightningStrikes: [],
      virusPower: 0,
      fragmentShards: [],
      awakeningDice: Object.create(null),
      awakeningKinds: Object.create(null),
      glitchModes: Object.create(null),
      glitchAwakenings: [],
      glitchRifts: [],
      glitchEchoes: [],
      glitchCounters: Object.create(null),
      glitchTimers: Object.create(null),
      metaApplied: false
    });
    /* Estes campos são adicionados por cartas e precisam iniciar limpos. */
    ['gravity', 'thorns', 'chaos', 'lastBreath', 'lastBreathPower', 'library', 'librarySacrifice', 'libraryAwake',
      'volleyFortune', 'armorPierce', 'cursePower', 'bloodAwake', 'contactShock', 'gravityAwake', 'thornsAwake',
      'chaosAwake', 'lastBreathAwake', 'fragmentationAwake', 'lightningAwake', 'virusAwake',
      'robot', 'shadow', 'himikoShadow', 'catAttackEnabled', 'catSupportEnabled'].forEach(key => { delete P[key]; });
  }

  const classChooseMagic = chooseMagic;
  chooseMagic = function (id) {
    resetClassState(+id);
    return classChooseMagic(+id);
  };

  const classSpellPowerBase = schoolSpellPower;
  schoolSpellPower = function () {
    return classSpellPowerBase() * (info().stats.spellPower || 1);
  };

  /* A multiplicação acontece antes das camadas de aspecto e D20. As cartas
     discretas (drone, perfuração, escudo e rajada) só usam o excedente
     numérico do efeito: jamais geram uma unidade extra. */
  const classApplyCard = applyCard;
  applyCard = function (card, multiplier, die) {
    const bonus = affinity(card);
    P.classLastAffinity = bonus;
    if (bonus > 1) P.classAffinityPicks = (P.classAffinityPicks || 0) + 1;
    return classApplyCard(card, multiplier * bonus, die);
  };

  globalThis.classMagicCost = magicCost;
  globalThis.HimikoClasses = Object.freeze({
    version: CLASS_VERSION,
    get: info,
    affinity,
    magicCost,
    reset: resetClassState,
    snapshot: () => {
      const current = info(), stats = current.stats;
      return {
        id: P.school || P.magic || 1,
        name: current.name,
        magic: magicBook[P.school || P.magic || 1].name,
        cost: magicCost(),
        affinityPicks: P.classAffinityPicks || 0,
        stats: { ...stats }
      };
    }
  });
})();
