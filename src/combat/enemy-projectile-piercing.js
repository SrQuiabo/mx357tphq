/* Progressão infinita dos inimigos.
   A cada bloco de vinte fases a perfuração dobra: 1, 2, 4, 8, 16, 32, 64…
   Velocidade, cadência e blindagem seguem curvas suaves de crescimento (com
   retorno decrescente na defesa), para a pressão continuar evoluindo sem
   transformar cada nova fase em um degrau impossível. */
(() => {
  'use strict';

  const VERSION = '1.3.0-readable-clash-layers';
  const baseFactory = makeEnemy;
  const profileByType = Object.freeze({
    tank: Object.freeze({ base: 1, role: 'blindado' }),
    duelist: Object.freeze({ base: 0, role: 'comum' }),
    assassin: Object.freeze({ base: 0, role: 'comum' }),
    sentinel: Object.freeze({ base: 0, role: 'comum' }),
    sniper: Object.freeze({ base: 0, role: 'comum' }),
    ddos: Object.freeze({ base: 2, role: 'muralha' }),
    threadlock: Object.freeze({ base: 0, role: 'controle' }),
    boss: Object.freeze({ base: 2, role: 'boss' })
  });

  function phaseForPierce(value = phase) {
    return Math.max(1, Math.floor(Number(value) || 1));
  }

  function tierForPhase(value = phase) {
    const current = phaseForPierce(value);
    return Math.floor((current - 1) / 20);
  }

  function pierceForPhase(value = phase) {
    const tier = tierForPhase(value);
    /* Math.pow mantém a sequência legível depois de 64 e o teto evita perda
       de precisão numérica em runs absurdamente longas. */
    return Math.min(Number.MAX_SAFE_INTEGER, Math.pow(2, tier));
  }

  /* A potência viral continua dobrando e pode ser usada pela interface e pelo
     diretor. Na colisão entre tiros, porém, cada bloco de vinte fases acrescenta uma camada
     concreta. Isso preserva a progressão infinita sem transformar 512 em 512
     impactos obrigatórios para neutralizar um único projétil. */
  function clashPierceForPhase(value = phase) {
    return 1 + tierForPhase(value);
  }

  function progressionForPhase(value = phase) {
    const current = phaseForPierce(value);
    /* O primeiro ciclo preserva a curva de aprendizado já balanceada. A
       pressão infinita começa após as primeiras 20 fases e cresce por potência fracionária
       para continuar legível mesmo em runs muito longas. */
    const lateLevels = Math.max(0, current - 20);
    const cycles = lateLevels / 20;
    const curve = Math.pow(cycles, .55);
    const attackCurve = Math.pow(cycles, .6);
    const armorCurve = Math.pow(cycles, .58);
    return {
      phase: current,
      cycles,
      speed: 1 + .07 * curve,
      /* Intervalo menor = ataques mais frequentes. A assíntota .56 mantém
         sempre uma janela mínima de reação sem congelar a progressão. */
      attackInterval: .56 + .44 * Math.exp(-.065 * attackCurve),
      armorGain: 1 - Math.exp(-.12 * armorCurve)
    };
  }

  function profileFor(enemy) {
    if (enemy.boss) return profileByType.boss;
    return profileByType[enemy.type] || null;
  }

  function applyArmorProgression(enemy, progression) {
    const base = Number.isFinite(enemy.bulletArmor) ? Math.max(0, enemy.bulletArmor) : 0;
    /* Antes da fase 21 inimigos sem blindagem continuam sem blindagem. Depois
       disso, todos recebem uma camada viral pequena; tanques e bosses mantêm
       sua identidade com a base maior. A função nunca chega a 100%. */
    if (progression.phase <= 20 && base <= 0) return;
    const armor = base + (1 - base) * progression.armorGain;
    enemy.bulletArmor = Math.min(.92, armor);
    if (enemy.boss && Number.isFinite(enemy.identityArmorBase)) enemy.identityArmorBase = enemy.bulletArmor;
  }

  makeEnemy = function (type, boss = false, mini = false) {
    const enemy = baseFactory(type, boss, mini);
    if (!enemy) return enemy;
    const profile = profileFor(enemy);
    if (!profile) return enemy;
    const progression = progressionForPhase();
    const tier = tierForPhase();
    const ladderValue = pierceForPhase();
    const clashValue = clashPierceForPhase();
    /* A camada prática é comum a todos. O pequeno deslocamento por função
       conserva a identidade: tanque recebe uma carga extra e DDoS continua
       sendo a maior ameaça de perfuração quando entra na run. */
    enemy.pierce = clashValue + profile.base;
    enemy.projectilePierceTier = tier;
    enemy.projectilePierceValue = ladderValue;
    enemy.projectileClashPierce = clashValue;
    enemy.projectilePierceRole = profile.role;
    enemy.progressiveSpeedMultiplier = progression.speed;
    enemy.progressiveAttackInterval = progression.attackInterval;
    enemy.progressiveArmorGain = progression.armorGain;
    enemy.spd *= progression.speed;
    /* A pressão de velocidade continua crescendo nos metadados, mas o corpo
       visível respeita a velocidade máxima legível de cada arquétipo. O
       restante da progressão segue em cadência, blindagem e densidade. */
    if (typeof BALANCE_CONFIG !== 'undefined') {
      const speedCap = BALANCE_CONFIG.enemySpeedCaps[enemy.type] || BALANCE_CONFIG.enemySpeedCaps.duelist;
      enemy.spd = Math.min(enemy.spd, speedCap);
    }
    if (enemy.rate > 0) enemy.rate *= progression.attackInterval;
    if (enemy.clock > 0) enemy.clock *= progression.attackInterval;
    if (enemy.boss && enemy.identityCooldown > 0) enemy.identityCooldown *= progression.attackInterval;
    if (enemy.type === 'sniper') {
      const baseCharge = Number.isFinite(enemy.sniperCharge) ? enemy.sniperCharge : 3;
      enemy.sniperChargeDuration = baseCharge * progression.attackInterval;
      enemy.sniperCharge = enemy.sniperChargeDuration;
    }
    if (enemy.type === 'ddos') enemy.ddosCooldown = 4.5 * progression.attackInterval;
    if (enemy.type === 'threadlock') {
      const baseCooldown = Number.isFinite(enemy.threadCooldown) ? enemy.threadCooldown : 6;
      enemy.threadCooldownDuration = baseCooldown * progression.attackInterval;
      enemy.threadCooldown = enemy.threadCooldownDuration;
    }
    applyArmorProgression(enemy, progression);
    const relief = BALANCE_CONFIG.postOpeningRelief(progression.phase, P.gameDifficulty);
    enemy.contact *= relief.damage;
    enemy.shot *= relief.damage;
    return enemy;
  };

  globalThis.HimikoEnemyProjectilePiercing = Object.freeze({
    version: VERSION,
    tierForPhase,
    pierceForPhase,
    clashPierceForPhase,
    progressionForPhase,
    profile: type => ({ ...(profileByType[type] || profileByType.duelist) }),
    snapshot: (value = phase) => {
      const ladderValue = pierceForPhase(value);
      return Object.fromEntries(Object.entries(profileByType).map(([type, profile]) => [type, profile.base + ladderValue]));
    },
    clashSnapshot: (value = phase) => {
      const clashValue = clashPierceForPhase(value);
      return Object.fromEntries(Object.entries(profileByType).map(([type, profile]) => [type, profile.base + clashValue]));
    },
    progressionSnapshot: (value = phase) => progressionForPhase(value)
  });
})();
