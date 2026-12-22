/* Progressão pós-boss: recompensa única e dificuldade por ciclo de 10 fases. */
P.cyclesCleared=P.cyclesCleared||0;P.gameDifficulty=BALANCE_CONFIG.difficultyProfile(P.gameDifficulty).id;P.difficulty=P.difficulty||BALANCE_CONFIG.cycleDifficulty(P.cyclesCleared);P.bossRewardShownPhase=P.bossRewardShownPhase||0;P.bossRelicTakenPhase=P.bossRelicTakenPhase||0;P.bossRamp=P.bossRamp||0;
const guardedBossReward=bossReward;
bossReward=function(){if(P.bossRewardShownPhase===phase)return;P.bossRewardShownPhase=phase;guardedBossReward()};
const difficultyEnemy=makeEnemy;
makeEnemy=function(type,boss=false,mini=false){
 let e=difficultyEnemy(type,boss,mini),profilePressure=BALANCE_CONFIG.difficultyProfileMath(P.gameDifficulty),effectiveDifficulty=BALANCE_CONFIG.phaseDifficulty(P.cyclesCleared,phase,P.gameDifficulty),stats=BALANCE_CONFIG.difficultyMultipliers(effectiveDifficulty),legacyScale=BALANCE_CONFIG.legacyEnemyScale(phase),phaseStats=BALANCE_CONFIG.enemyPhaseMultipliers(phase);
 /* Normaliza a escala linear antiga antes de aplicar a curva central. A vida
    continua crescendo sem teto; contato e projéteis passam a usar uma curva
    menor, para que uma fase alta castigue erro, não um único toque inevitável. */
 let healthCorrection=phaseStats.health/legacyScale,damageCorrection=phaseStats.damage/legacyScale;
 e.hp*=healthCorrection*stats.health;e.max*=healthCorrection*stats.health;e.spd*=stats.speed*profilePressure.enemySpeed;e.contact*=damageCorrection*stats.damage*profilePressure.enemyDamage;e.shot*=damageCorrection*stats.damage*profilePressure.enemyDamage;
 /* A ameaça escolhida também muda o intervalo real dos ataques. Sniper,
    DDoS e Threadlock continuam com suas telemetrias próprias e legíveis;
    seus construtores posteriores preservam as janelas fixas de reação. */
 if(e.rate>0)e.rate/=profilePressure.attackTempo;
 if(e.clock>0)e.clock/=profilePressure.attackTempo;
 e.difficultyAttackTempo=profilePressure.attackTempo;e.difficultyProfilePressure=profilePressure;
 e.balancePressure=stats;e.phaseStats=phaseStats;e.phaseDifficulty=effectiveDifficulty;return e
};
const difficultySpawn=spawnWave;
spawnWave=function(){difficultySpawn();let effectiveDifficulty=BALANCE_CONFIG.phaseDifficulty(P.cyclesCleared,phase,P.gameDifficulty);P.phaseDifficulty=effectiveDifficulty;if(phase%BALANCE_CONFIG.cycleLength!==0){let extra=Math.min(14,Math.floor(Math.max(0,effectiveDifficulty-1)*14));for(let i=0;i<extra;i++)enemies.push(makeEnemy(enemyType()));aliveTarget=enemies.length}let profile=BALANCE_CONFIG.difficultyProfile(P.gameDifficulty);notice=(phase%BALANCE_CONFIG.cycleLength===0?'BOSS: '+profile.shortName:'FASE '+phase+' · '+profile.shortName+' · AMEAÇA x'+effectiveDifficulty.toFixed(2));setTimeout(()=>notice='',1300)};
const guardedTakeRelic=takeRelic;
takeRelic=function(i){if(P.bossRelicTakenPhase===phase)return;P.bossRelicTakenPhase=phase;if(phase%BALANCE_CONFIG.cycleLength===0){P.cyclesCleared++;P.difficulty=BALANCE_CONFIG.cycleDifficulty(P.cyclesCleared);P.bossRamp=+(P.difficulty-1).toFixed(3);let nextThreat=BALANCE_CONFIG.phaseDifficulty(P.cyclesCleared,phase+1,P.gameDifficulty),profile=BALANCE_CONFIG.difficultyProfile(P.gameDifficulty);notice='CICLO CONCLUÍDO · '+profile.shortName+' · CICLO +'+Math.round(P.bossRamp*100)+'% · TRANSIÇÃO +'+Math.round(BALANCE_CONFIG.postBossDifficultyBonus*100)+'% · AMEAÇA x'+nextThreat.toFixed(2)}guardedTakeRelic(i)};
