/* Curva central de balanceamento. Funções puras para jogo, testes e simulador. */
const BALANCE_CONFIG = (() => {
  /* Uma referência compartilhada para os quatro perfis e para a progressão. */
  const baseDifficulty = 1.00;
  /* O Padrão é a referência de justiça. Os demais modos variam a mesma
     curva sem esconder um segundo multiplicador dentro do perfil-base. */
  const overallDifficultyMultiplier = 1;
  const difficultyProfiles = Object.freeze({
    stable: Object.freeze({
      id: 'stable', rank: -1, name: 'SINAL ESTÁVEL', shortName: 'ESTÁVEL', color: '#82dcff',
      description: 'O mais acessível. Ainda exige uma build funcional.'
    }),
    standard: Object.freeze({
      id: 'standard', rank: 0, name: 'INFESTAÇÃO PADRÃO', shortName: 'PADRÃO', color: '#d9d3ea',
      description: 'Combate exigente. Prepare sua build e aprenda os ataques.'
    }),
    overload: Object.freeze({
      id: 'overload', rank: 1, name: 'SOBRECARGA', shortName: 'SOBRECARGA', color: '#ffb06e',
      description: 'Pressão intensa. Pouco espaço para builds incompletas.'
    }),
    collapse: Object.freeze({
      id: 'collapse', rank: 2, name: 'COLAPSO TOTAL', shortName: 'COLAPSO', color: '#ff6fbe',
      description: 'O desafio máximo. Bosses resistentes e ataques implacáveis.'
    })
  });
  const defaultDifficultyProfile = 'standard';

  function difficultyProfile(id = defaultDifficultyProfile) {
    return difficultyProfiles[id] || difficultyProfiles[defaultDifficultyProfile];
  }

  const difficultyMath = Object.freeze({
    stable: Object.freeze({threat:.84,crowd:.86,endurance:.82,bossDuration:1.15,spawnTempo:.86,enemyDamage:.80,enemySpeed:.94,attackTempo:.88,openingPressure:.92}),
    standard: Object.freeze({threat:1,crowd:1,endurance:1,bossDuration:1.55,spawnTempo:1,enemyDamage:1,enemySpeed:1,attackTempo:1,openingPressure:1}),
    overload: Object.freeze({threat:1.20,crowd:1.14,endurance:1.22,bossDuration:2.05,spawnTempo:1.16,enemyDamage:1.18,enemySpeed:1.08,attackTempo:1.14,openingPressure:1.08}),
    collapse: Object.freeze({threat:1.42,crowd:1.28,endurance:1.48,bossDuration:2.70,spawnTempo:1.32,enemyDamage:1.36,enemySpeed:1.15,attackTempo:1.28,openingPressure:1.16})
  });

  function difficultyProfileMath(id = defaultDifficultyProfile) {
    return difficultyMath[difficultyProfile(id).id];
  }
  /* Com ciclos de 10 fases, 2,71% preserva aproximadamente os antigos 5,5%
     a cada 20 fases: dois ciclos novos equivalem a um ciclo antigo. */
  const cycleLength = 10, eliteStep = 5;
  const cycleRampStep = .0271;
  const postBossStartPhase = cycleLength + 1;
  const postBossDifficultyBonus = .04;
  const lateGameStartPhase = 61;
  const lateGameInitialBonus = .04;
  const lateGameBandStep = .025;
  const lateGameBandSize = 20;
  /* Densidade visível: o pós-boss cresce gradualmente até a fase
     20, chega a 30 ameaças simultâneas na fase 200 e depois segue uma curva
     infinita suave. O crescimento lento protege legibilidade e GPU, sem
     estabelecer um teto escondido para a run infinita. */
  const visibleEnemyCapTargetPhase = 200;
  const visibleEnemyCapTarget = 30;
  /* Compatibilidade: o ensino inicial agora vem de earlyPressure, sem empilhar
     reduções globais que desaparecem de uma vez depois do primeiro boss. */
  const firstCycleThreatFactor = 1;
  const firstCycleDifficultyMultiplier = 1;
  const startingPlayer = Object.freeze({
    hitPoints: 60,
    /* 310 ms era a cadência anterior. 1033,33 ms entrega exatamente 30%
       daqueles disparos por segundo, sem alterar velocidade do projétil. */
    fireIntervalMs: 310 / .30,
    previousFireIntervalMs: 310,
    fireRateRatio: .30
  });

  function cycleDifficulty(cyclesCleared = 0) {
    const cycles = Math.max(0, Math.floor(cyclesCleared));
    return +(baseDifficulty * Math.pow(1 + cycleRampStep, cycles)).toFixed(4);
  }

  function lateGameMultiplier(phase = 1) {
    const safePhase = Math.max(1, Math.floor(Number(phase) || 1));
    if (safePhase < lateGameStartPhase) return 1;
    const progress = safePhase - lateGameStartPhase + 1;
    return +(1 + lateGameInitialBonus * Math.min(1, progress / lateGameBandSize)
      + Math.max(0, progress - lateGameBandSize) / lateGameBandSize * lateGameBandStep).toFixed(4);
  }

  function postBossMultiplier(phase = 1) {
    const safePhase = Math.max(1, Math.floor(Number(phase) || 1));
    return 1 + postBossDifficultyBonus * Math.max(0, Math.min(1, (safePhase - cycleLength) / cycleLength));
  }

  function phaseDifficulty(cyclesCleared = 0, phase = 1, profileId = defaultDifficultyProfile) {
    const profile = difficultyProfileMath(profileId);
    return +(cycleDifficulty(cyclesCleared) * postBossMultiplier(phase) * lateGameMultiplier(phase) * profile.threat).toFixed(4);
  }

  function difficultyMultipliers(difficulty = baseDifficulty) {
    /* Aceita valores abaixo de 1 para que Sinal Estável reduza também vida,
       velocidade e dano dos vírus, em vez de só reduzir a quantidade deles. */
    const value = Math.max(baseDifficulty * .35, Number(difficulty) || baseDifficulty);
    const ratio = value / baseDifficulty;
    const pressure = Math.log2(ratio);
    return {
      health: Math.pow(ratio, .62),
      speed: Math.max(.65, Math.min(1.68, 1 + pressure * .115)),
      damage: Math.max(.72, Math.min(1.42, 1 + pressure * .06))
    };
  }

  /* A fábrica original aplicava a mesma escala linear (+15% por fase) a
     vida, contato e projéteis. Isso fazia o dano crescer muito antes que a
     run pudesse compensar com cartas. Mantemos uma escala infinita, porém
     separamos resistência e dano: o primeiro continua sustentando hordas;
     o segundo cresce mais devagar para preservar janelas reais de reação. */
  function legacyEnemyScale(phase = 1) {
    const safePhase = Math.max(1, Math.floor(Number(phase) || 1));
    return 1 + (safePhase - 1) * .15;
  }

  function enemyPhaseMultipliers(phase = 1) {
    const progress = Math.max(0, Math.floor(Number(phase) || 1) - 1);
    return {
      health: +(1 + progress * .105 + .0015 * Math.pow(progress, 1.35)).toFixed(4),
      damage: +(1 + progress * .038 + .0009 * Math.pow(progress, 1.3)).toFixed(4)
    };
  }

  function encounterPhase(cycle = 0, step = 1) {
    return Math.max(1, Math.floor(Number(cycle) || 0) * cycleLength + Math.max(1, Math.min(cycleLength, Math.floor(Number(step) || 1))));
  }

  function encounterBeat(cycle = 0, step = 1) {
    const safeCycle=Math.max(0,Math.floor(Number(cycle)||0));
    const safeStep=Math.max(1,Math.min(cycleLength,Math.floor(Number(step)||1)));
    if(safeStep===cycleLength)return Object.freeze({id:'boss',label:'CHEFE',opening:1,initialRest:1});
    if(safeStep===eliteStep)return Object.freeze({id:'midboss',label:'NÚCLEO DE ELITE',opening:.86,initialRest:1.12});
    if(safeStep===cycleLength-1)return Object.freeze({id:'climax',label:'PICO DE INFESTAÇÃO',opening:1.08,initialRest:.92});
    /* A primeira partida abre normalmente. Depois de boss ou fase bônus, a
       volta oferece tempo de reler a arena sem remover inimigos da onda. */
    if((safeStep===1&&safeCycle>0)||safeStep===eliteStep+1)return Object.freeze({id:'reentry',label:'REENTRADA',opening:.7,initialRest:1.38});
    return Object.freeze({id:'pressure',label:'INFESTAÇÃO',opening:1,initialRest:1});
  }

  function postBossVisibleCap(phase) {
    /* O segundo ciclo interpola 7→14, sem um salto ao entrar no terceiro.
       A partir daí a curva é contínua até 30 na fase 200. */
    if (phase <= 2*cycleLength) return 7 + 7 * Math.max(0, Math.min(1, (phase - cycleLength - 1) / (cycleLength - 1)));
    if (phase <= visibleEnemyCapTargetPhase) return 14 + (visibleEnemyCapTarget - 14) * (phase - 2*cycleLength) / (visibleEnemyCapTargetPhase - 2*cycleLength);
    /* Depois da fase 200, raiz fracionária: não para de crescer, mas cada
       novo salto exige mais fases e não desmonta a leitura da arena. */
    return visibleEnemyCapTarget + Math.pow((phase - visibleEnemyCapTargetPhase) / 20, .72);
  }

  function activeCap(cycle, step, profileId = defaultDifficultyProfile) {
    const crowd = difficultyProfileMath(profileId).crowd;
    const phase = encounterPhase(cycle, step);
    let cap;
    /* O primeiro ciclo ensina uma ameaça de cada vez. A quantidade total da
       fase continua igual; só evitamos que os reforços lotem a arena antes
       que o jogador consiga ler o primeiro grupo. */
    if (cycle === 0 && step < cycleLength) {
      if (step === 1) cap = 2;
      else if (step <= 3) cap = 3;
      else if (step <= 6) cap = 4;
      else cap = 5;
    } else {
      cap = postBossVisibleCap(phase);
    }
    /* Até a fase 200, 30 é o teto absoluto solicitado. Após ela, o próprio
       valor-base passa a ser o teto crescente; dificuldades altas chegam a
       ele antes, mas nunca o ultrapassam. */
    const hardCap = phase <= visibleEnemyCapTargetPhase ? visibleEnemyCapTarget : Math.floor(cap);
    const firstCycleFactor = cycle === 0 && step <= cycleLength ? firstCycleDifficultyMultiplier : 1;
    return Math.max(2, Math.min(hardCap, Math.round(cap * crowd * firstCycleFactor)));
  }

  function encounterTotal(cap, cycle, step, profileId = defaultDifficultyProfile) {
    const crowd = difficultyProfileMath(profileId).crowd;
    const phase = encounterPhase(cycle, step);
    let total;
    if (cycle === 0 && step <= cycleLength) total = 5 + Math.ceil(step * .9);
    else {
      /* A fila acompanha o limite visual. Até 200 mantemos a proteção de 52;
         depois, ela cresce junto da arena para a curva infinita ser real. */
      const queueCap = phase <= visibleEnemyCapTargetPhase ? 52 : Math.max(52, Math.ceil(cap * 1.55));
      total = Math.min(queueCap, cap + 4 + Math.floor(step * .42) + Math.min(12, Math.floor(cycle * 1.25)));
      return Math.max(cap, Math.min(queueCap, Math.round(total * crowd)));
    }
    const firstCycleFactor = cycle === 0 && step <= cycleLength ? firstCycleDifficultyMultiplier : 1;
    return Math.max(cap, Math.min(52, Math.round(total * crowd * firstCycleFactor)));
  }

  function openingCount(cap, cycle, step, profileId = defaultDifficultyProfile) {
    const crowd = difficultyProfileMath(profileId).crowd;
    const base = cycle === 0 && step <= 10 ? 2 + Math.floor((step + 1) / 3) : 3 + Math.floor(step / 5) + Math.min(3, Math.floor(cycle / 2));
    const firstCycleFactor = cycle === 0 && step <= cycleLength ? firstCycleDifficultyMultiplier : 1;
    const beat=encounterBeat(cycle,step);
    const phase=encounterPhase(cycle,step);
    const lateOpening=Math.max(0,(phase-30)/15);
    const openingBase=phase>30?Math.max(base,Math.min(cap*.7,base+lateOpening)):base;
    const amount = openingBase * crowd * firstCycleFactor * beat.opening;
    return Math.min(cap, Math.max(1, beat.id === 'reentry' ? Math.floor(amount) : Math.round(amount)));
  }

  /* Respiro gradual conforme a arena enche. Os perfis usam a mesma base;
     sua diferença vem dos eixos de dano e reforços, sem um segundo salto. */
  function postOpeningRelief(value, profileId = defaultDifficultyProfile) {
    const progress = Math.max(0, Math.min(1, (value - cycleLength) / cycleLength));
    return { damage: 1 - progress * .1, reinforcementInterval: 1 + progress * .12 };
  }

  function reinforcementRest(cycle, step, profileId = defaultDifficultyProfile) {
    const tempo = difficultyProfileMath(profileId).spawnTempo;
    let rest;
    if (cycle === 0 && step <= cycleLength) rest = 2.65 - (step - 1) * .08;
    else rest = Math.max(.78, 1.95 - cycle * .05 - step * .02);
    const firstCycleFactor = cycle === 0 && step <= cycleLength ? firstCycleDifficultyMultiplier : 1;
    const phase=encounterPhase(cycle,step);
    return rest / tempo / firstCycleFactor * postOpeningRelief(phase, profileId).reinforcementInterval / progressionPressure(phase);
  }

  function initialReinforcementRest(cycle, step, profileId = defaultDifficultyProfile) {
    const tempo = difficultyProfileMath(profileId).spawnTempo;
    let rest;
    if (cycle === 0 && step <= cycleLength) rest = 2.45 - (step - 1) * .075;
    else rest = Math.max(.92, 1.1 - Math.min(.2, cycle * .01));
    const firstCycleFactor = cycle === 0 && step <= cycleLength ? firstCycleDifficultyMultiplier : 1;
    const phase=encounterPhase(cycle,step);
    return rest / tempo / firstCycleFactor * encounterBeat(cycle,step).initialRest * postOpeningRelief(phase, profileId).reinforcementInterval / progressionPressure(phase);
  }

  function earlyPressure(cycle = 0, step = 1, profileId = defaultDifficultyProfile) {
    const p=encounterPhase(cycle,step),t=Math.max(0,Math.min(1,(p-1)/19));
    const opening=Math.pow(difficultyProfileMath(profileId).openingPressure,.35);
    return {health:(.62+.38*t)*opening,speed:(.68+.32*t)*opening,damage:(.65+.35*t)*opening,
      attackInterval:(1.4-.4*t)/opening,phaseInvulnerability:1.2-.25*t,hitInvulnerability:.62-.1*t};
  }

  function firstBossPressure(cycle = 1) {
    if(cycle!==1)return {health:1,speed:1,damage:1,attackInterval:1,specialInterval:1};
    return {health:1,speed:1,damage:1,attackInterval:1,specialInterval:1};
  }

  /* Referência por fase, incluindo o amadurecimento de cartas e relíquias.
     Até o Cérebro Firewall a curva permanece igual. Depois disso a referência
     acompanha builds com Despertares; nunca consulta o poder da run atual. */
  const powerMilestones=Object.freeze([[1,24],[10,32],[20,44],[30,Math.sqrt(44*76)],[40,130],[60,235],[80,390],[100,580],[120,820],[140,1150],[160,1570],[180,2120],[200,2800],[320,10500],[400,20000]].map(Object.freeze));
  /* Perfuração, explosões e aliados crescem mais contra grupos que contra
     um alvo único. Separar as referências mantém hordas presentes sem
     transformar cada chefe em uma luta de vários minutos. */
  const wavePowerMilestones=Object.freeze([[1,24],[10,32],[20,44],[30,Math.sqrt(44*76)],[40,130],[60,400],[80,780],[100,1400],[120,2250],[140,3400],[160,5000],[180,7100],[200,10000],[320,60000],[400,135000]].map(Object.freeze));
  function interpolatePower(value,milestones,exponent){
    const p=Math.max(1,Number(value)||1);
    for(let i=1;i<milestones.length;i++){const [a,x]=milestones[i-1],[b,y]=milestones[i];if(p<=b)return x*Math.pow(y/x,(p-a)/(b-a));}
    const [lastPhase,lastDps]=milestones[milestones.length-1];
    return lastDps*Math.pow(p/lastPhase,exponent);
  }
  function referenceDps(value=1){return interpolatePower(value,powerMilestones,2.9);}
  function referenceWaveDps(value=1){return interpolatePower(value,wavePowerMilestones,3.6);}
  /* Reforços progressivamente mais próximos, sem acelerar os avisos de golpe
     nem depender de vitórias, DPS, cartas ou vida do jogador. */
  function progressionPressure(value=1){
    const progress=Math.max(0,(Number(value)||1)-30);
    return 1+.24*(1-Math.exp(-progress/60));
  }
  function waveHealthBudget(value=1,profileId=defaultDifficultyProfile){
    const p=Math.max(1,Math.floor(value)),cycle=Math.floor((p-1)/cycleLength),step=(p-1)%cycleLength+1,m=difficultyProfileMath(profileId);
    return referenceWaveDps(p)*(4.8+step*.15+Math.min(4,cycle*.35))*m.endurance*Math.sqrt(m.crowd);
  }
  function hitFraction(profileId=defaultDifficultyProfile,boss=false){
    return (boss?{stable:.40,standard:.56,overload:.64,collapse:.72}:{stable:.28,standard:.44,overload:.50,collapse:.58})[difficultyProfile(profileId).id];
  }

  function bossPhaseSeconds(profileId=defaultDifficultyProfile,stage=1){
    // Brief phase establishment, not a minimum fight duration. Native boss
    // cinematics and required shield/segment cycles own their longer clocks.
    return ({stable:.6,standard:.7,overload:.8,collapse:.9})[difficultyProfile(profileId).id];
  }
  function bossShieldSeconds(profileId=defaultDifficultyProfile){
    return ({stable:.4,standard:.45,overload:.5,collapse:.55})[difficultyProfile(profileId).id];
  }
  function bossModelTempo(profileId=defaultDifficultyProfile){
    return 1+(difficultyProfileMath(profileId).attackTempo-1)*.5;
  }

  function wavePacing(cycle = 0, step = 1, profileId = defaultDifficultyProfile) {
    const endurance = difficultyProfileMath(profileId).endurance;
    const safeCycle = Math.max(0, Math.floor(cycle));
    const safeStep = Math.max(1, Math.min(cycleLength, Math.floor(step)));
    if (safeCycle === 0) {
      return {
        min: 6.5 + safeStep * .08,
        target: 11 + safeStep * .72,
        max: 20 + safeStep * 1.15,
        /* Metadados de ritmo para ferramentas antigas; a vida real usa
           waveHealthBudget e independe dos atributos atuais da Himiko. */
        integrityShare: (.18 + safeStep * .0085) * firstCycleThreatFactor * firstCycleDifficultyMultiplier * endurance
      };
    }
    return {
      min: 6.5 + Math.min(6, safeCycle * .35) + safeStep * .08,
      target: 13 + Math.min(5, safeCycle * .3) + safeStep * .35,
      max: 25 + safeStep * .6 + Math.min(10, safeCycle * .8),
      integrityShare: (.42 + Math.min(.06, safeCycle * .01)) * endurance
    };
  }

  function bossWindow(cycle = 1, profileId = defaultDifficultyProfile) {
    const scale=difficultyProfileMath(profileId).bossDuration,target=(19+Math.min(11,Math.max(0,cycle-1)*1.5))*scale;
    return {min:target*.7,target,max:target*1.45};
  }

  const statCaps = Object.freeze({
    /* Cartas comuns não têm teto de acumulação; estes valores são apenas
       mantidos no contrato para compatibilidade com ferramentas antigas. */
    minFireMs: 1,
    maxShots: Infinity,
    maxCrit: Infinity,
    maxMoveSpeed: Infinity,
    maxProjectileSize: Infinity,
    maxPierce: Infinity,
    maxEcho: Infinity,
    maxLeech: .05,
    maxShield: Infinity,
    maxArmorReduction: Infinity,
    /* Limites de um impacto no Padrão; os demais perfis usam hitFraction. */
    commonHitHpFraction: .44,
    bossHitHpFraction: .56
  });

  const enemySpeedCaps = Object.freeze({
    tank: 105,
    sentinel: 220,
    duelist: 175,
    assassin: 265,
    sniper: 215,
    boss: 155
  });

  function companionCadenceSeconds(playerFireIntervalMs = startingPlayer.fireIntervalMs) {
    const interval = Number(playerFireIntervalMs) || startingPlayer.fireIntervalMs;
    /* A cadência comum não tem teto; 1 ms é apenas uma proteção técnica. */
    return Math.max(1, interval) / 1000;
  }


  function companionShotDamage(playerDamage = 0, companionPower = 0) {
    return Math.max(0, Number(playerDamage) || 0) * Math.max(0, Number(companionPower) || 0);
  }

  function rescaleCompanionCooldown(remaining = 0, previousInterval = 0, currentInterval = 0) {
    if (!(remaining > 0) || !(previousInterval > 0) || !(currentInterval > 0)) return Math.max(0, remaining || 0);
    return Math.max(0, Math.min(currentInterval, remaining / previousInterval * currentInterval));
  }

  return Object.freeze({
    version: '4.2.0-post-firewall-progression',
    cycleLength, eliteStep,
    bossPhaseSeconds,
    bossShieldSeconds,
    bossModelTempo,
    referenceDps,
    referenceWaveDps,
    wavePowerMilestones,
    progressionPressure,
    waveHealthBudget,
    hitFraction,
    powerMilestones,
    postOpeningRelief,
    baseDifficulty,
    overallDifficultyMultiplier,
    difficultyProfiles,
    difficultyMath,
    defaultDifficultyProfile,
    difficultyProfile,
    difficultyProfileMath,
    cycleRampStep,
    postBossStartPhase,
    postBossDifficultyBonus,
    lateGameStartPhase,
    lateGameInitialBonus,
    lateGameBandStep,
    lateGameBandSize,
    visibleEnemyCapTargetPhase,
    visibleEnemyCapTarget,
    firstCycleThreatFactor,
    firstCycleDifficultyMultiplier,
    startingPlayer,
    cycleDifficulty,
    lateGameMultiplier,
    postBossMultiplier,
    phaseDifficulty,
    difficultyMultipliers,
    legacyEnemyScale,
    enemyPhaseMultipliers,
    encounterPhase,
    encounterBeat,
    activeCap,
    encounterTotal,
    openingCount,
    reinforcementRest,
    initialReinforcementRest,
    earlyPressure,
    firstBossPressure,
    wavePacing,
    bossWindow,
    companionCadenceSeconds,
    companionShotDamage,
    rescaleCompanionCooldown,
    statCaps,
    enemySpeedCaps
  });
})();

if (typeof module !== 'undefined' && module.exports) module.exports = BALANCE_CONFIG;
