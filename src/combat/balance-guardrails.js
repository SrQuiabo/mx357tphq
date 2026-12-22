/* Sanidade de runs infinitas: cartas comuns crescem sem teto de acumulação. */
function grantEndlessMastery(points) {
  if (!(points > 0)) return;
  P.endlessMastery = (P.endlessMastery || 0) + points;
  P.damage += points * (2 + phase * .015);
}

function normalizeInfiniteBuild() {
  /* Cartas comuns escalam infinitamente. Estas correções só impedem NaN,
     Infinity ou valores negativos de quebrar o loop, sem impor teto de poder. */
  const finite = (value, fallback) => Number.isFinite(value) ? value : fallback;
  P.fire = Math.max(1, finite(P.fire, BALANCE_CONFIG.startingPlayer.fireIntervalMs));
  P.shots = Math.max(1, Math.floor(finite(P.shots, 1)));
  P.crit = Math.max(0, finite(P.crit, 0));
  P.speed = Math.max(0, finite(P.speed, BALANCE_CONFIG.startingPlayer.speed));
  P.size = Math.max(.1, finite(P.size, 1));
  P.pierce = Math.max(0, Math.floor(finite(P.pierce, 0)));
  P.echo = Math.max(0, finite(P.echo, 0));
  P.shield = Math.max(0, Math.floor(finite(P.shield, 0)));
  P.damage = Math.max(0, finite(P.damage, 10));
  P.physical = Math.max(0, finite(P.physical, 8));
  P.projSpeed = Math.max(1, finite(P.projSpeed, 430));
  /* Sifão Lilás é uma carta especial e mantém sua regra própria de 5%. */
  P.leech = Math.max(0, Math.min(BALANCE_CONFIG.statCaps.maxLeech, finite(P.leech, 0)));
}

const balancedCardApply = applyCard;
applyCard = function (card, multiplier, die) {
  const damageBefore = P.damage;
  const robotBefore = Boolean(P.robot);
  const curseGain = card[3] === 'curse' ? 1.2 * multiplier * (1 + phase * .005) : 0;
  if (curseGain) P.cursePower = (P.cursePower || 0) + curseGain;
  balancedCardApply(card, multiplier, die);
  if (curseGain) P.damage = damageBefore + curseGain;
  if (card[3] === 'damage') P.damage += multiplier * phase * .006;
  if (card[3] === 'physical') P.physical += multiplier * phase * .009;
  if (card[3] === 'drone' && robotBefore && P.robot) {
    P.robot.power += .0275 * multiplier;
    P.robot.haste += .0175 * multiplier;
    P.robot.spd += multiplier * .225;
  }
  normalizeInfiniteBuild(true);
};

const balancedCardTotal = cardTotal;
cardTotal = function (card) {
  if (card[3] === 'curse') return `${P.cards[card[0]] || 0}${(P.cards[card[0]] || 0) >= 5 ? ' · DESPERTA' : '/5'} · DANO AMALDIÇOADO +${Math.round(P.cursePower || 0)}`;
  if (card[3] === 'echo') return `${P.cards[card[0]] || 0}${(P.cards[card[0]] || 0) >= 5 ? ' · DESPERTA' : '/5'} · ECO ${Math.round((P.echo || 0) * 100)}%`;
  return balancedCardTotal(card);
};

const balancedMakeOffers = makeOffers;
makeOffers = function () {
  balancedMakeOffers();
  const offenseKeys = new Set(P.magic === 2 ? ['physical', 'projectile', 'crit'] :
    P.magic === 1 ? ['damage', 'lightning', 'virus'] :
    P.magic === 3 ? ['damage', 'drone', 'echo'] : ['damage', 'projectile', 'crit']);
  const defenseKeys = new Set(['health', 'armor', 'shield']);
  const expectedDps = BALANCE_CONFIG.referenceDps(phase) * .75;
  const armorReduction = Math.max(0, (P.armor || 0) / ((P.armor || 0) + 18));
  const shieldIntegrity = P.lunarShieldTotalHp || P.shield * 16;
  const effectiveHp = P.maxHp / Math.max(.28, 1 - armorReduction) + shieldIntegrity;
  const expectedHp = BALANCE_CONFIG.startingPlayer.hitPoints + phase * 1.1;
  const injected = new Set();
  function inject(keys) {
    const protectedOffers = offers.filter(card => keys.has(card[3]));
    if (protectedOffers.length) {
      protectedOffers.forEach(card => injected.add(card));
      return;
    }
    const pool = cards.filter(card => keys.has(card[3]) && !offers.includes(card));
    if (!pool.length) return;
    const card = pool[Math.random() * pool.length | 0];
    let slot = offers.length - 1;
    /* Em uma run muito fraca, uma oferta especial não pode bloquear a única
       carta de sobrevivência. Mantemos a primeira proteção inserida e, se
       necessário, substituímos inclusive uma especial aleatória. */
    while (slot >= 0 && injected.has(offers[slot])) slot--;
    if (slot < 0) return;
    offers[slot] = card;
    injected.add(card);
    if (typeof offerAspects !== 'undefined') offerAspects.set(cards.indexOf(card), rollCardAspect(card));
  }
  if (himikoSustainedDpsEstimate() < expectedDps) inject(offenseKeys);
  if (P.hp < P.maxHp * .35) inject(new Set(['health']));
  else if (effectiveHp < expectedHp) inject(defenseKeys);
};

const balancedEnemyFactory = makeEnemy;
makeEnemy = function (type, boss = false, mini = false) {
  const enemy = balancedEnemyFactory(type, boss, mini);
  const speedCap = BALANCE_CONFIG.enemySpeedCaps[enemy.type] || BALANCE_CONFIG.enemySpeedCaps.duelist;
  enemy.spd = Math.min(enemy.spd, speedCap);
  if (boss) {
    const cycle = Math.max(1, Math.floor(phase / BALANCE_CONFIG.cycleLength));
    const window = BALANCE_CONFIG.bossWindow(cycle, P.gameDifficulty);
    const dps = BALANCE_CONFIG.referenceDps(phase);
    const form = bossPantheon[enemy.bossIdentity];
    enemy.dpsTarget=dps;
    enemy.hp = Math.ceil(dps * window.target * (form?.hp||1) * (1-Math.min(.6,enemy.bulletArmor||0)));
    enemy.max = enemy.hp;
    enemy.balanceWindow = window;
    enemy.expectedDuration = enemy.hp / (dps * (1-Math.min(.6,enemy.bulletArmor||0)));
  }
  return enemy;
};

const balancedHurt = hurt;
hurt = function (damage) {
  if (P.inv > 0) return balancedHurt(damage);
  const hpBefore = P.hp;
  const armor = Math.max(0, P.armor || 0);
  const reduction = Math.max(0, armor / (armor + 18));
  const actor=typeof feedbackDamageContext!=='undefined'?feedbackDamageContext?.actor:null;
  // Model-driven boss hazards bypass the legacy enemy wrapper. Unattributed
  // hits in their arena still use the boss limit; identified minions do not.
  const bossHit=!!(actor?.boss||actor?.sourceType==='boss'||(!actor&&enemies.some(e=>e.boss&&!e.dead)));
  const hpBudget = Math.max(1, P.maxHp * BALANCE_CONFIG.hitFraction(P.gameDifficulty,bossHit));
  const adjusted = Math.min(Math.max(0, damage) * (1 - reduction), hpBudget);
  P.armor = 0;
  try {
    balancedHurt(adjusted);
    if (P.hp < hpBefore) {
      const pressure = BALANCE_CONFIG.earlyPressure(Math.floor((phase - 1) / BALANCE_CONFIG.cycleLength), (phase - 1) % BALANCE_CONFIG.cycleLength + 1, P.gameDifficulty);
      P.inv = Math.max(P.inv, pressure.hitInvulnerability);
    }
  } finally {
    P.armor = armor;
  }
};

const balancedUpdate = update;
update = function (dt) {
  normalizeInfiniteBuild(false);
  balancedUpdate(dt);
};

globalThis.HimikoBalance = Object.freeze({
  config: BALANCE_CONFIG,
  normalizeBuild: normalizeInfiniteBuild,
  snapshot() {
    const cycle = Math.floor((phase - 1) / BALANCE_CONFIG.cycleLength);
    return {
      phase,
      cycle,
      difficulty: P.phaseDifficulty || BALANCE_CONFIG.phaseDifficulty(P.cyclesCleared, phase, P.gameDifficulty),
      multipliers: BALANCE_CONFIG.difficultyMultipliers(P.phaseDifficulty || BALANCE_CONFIG.phaseDifficulty(P.cyclesCleared, phase, P.gameDifficulty)),
      activeCap: BALANCE_CONFIG.activeCap(cycle, (phase - 1) % BALANCE_CONFIG.cycleLength + 1, P.gameDifficulty),
      dps: himikoDpsEstimate()
    };
  }
});
