/* Diretor infinito de encontros: linha inicial, respiros e reforços estratégicos. */
let encounterDirector={active:false,cycle:0,step:1,wave:0,rest:0,elapsed:0,reinforcement:1,threshold:2};
function encounterCycle(){return Math.floor((phase-1)/BALANCE_CONFIG.cycleLength)}
function encounterStep(){return (phase-1)%BALANCE_CONFIG.cycleLength+1}
activeEnemyCap=function(){return BALANCE_CONFIG.activeCap(encounterCycle(),encounterStep(),P.gameDifficulty)};
function encounterTotal(cap,cycle,step){return BALANCE_CONFIG.encounterTotal(cap,cycle,step,P.gameDifficulty)}
function encounterRoster(total,cycle,step){
 let roster=[],tankCount=Math.max(1,Math.min(5,1+Math.floor(total/10)));
 for(let i=0;i<tankCount;i++)roster.push(makeEnemy('tank'));
 /* Snipers ficam completamente bloqueados no primeiro ciclo e entram após o primeiro boss. */
 let sniperLimit=cycle===0?0:Math.min(3,1+Math.floor((step-1)/7)+Math.floor(Math.max(0,cycle-1)/4)),snipers=0;
 while(roster.length<total){
  let roll=Math.random(),type;
  if(snipers<sniperLimit&&roll<.1+Math.min(.09,cycle*.012)){type='sniper';snipers++}
  else if(roll<.27)type='sentinel';
  else if(roll<.58)type='duelist';
  else if(roll<.84)type='assassin';
  else type='tank';
  roster.push(makeEnemy(type))
 }
 if(step===BALANCE_CONFIG.eliteStep){let mini=makeEnemy('tank',false,true);roster.splice(Math.max(tankCount,Math.floor(roster.length*.58)),0,mini)}
 return roster
}
function stabilizeEncounterHealth(roster,cycle,step){
 if(!roster.length)return 1;
 /* Blindagem faz parte da vida efetiva. Ignorá-la deixava a mesma onda até
    12,5× mais longa quando os vírus se aproximavam de 92% de proteção. */
 let current=roster.reduce((sum,e)=>{
  const armor=Math.max(0,Math.min(.92,e.bulletArmor||0));
  return sum+e.hp/Math.max(.08,1-armor)
 },0),target=BALANCE_CONFIG.waveHealthBudget(cycle*BALANCE_CONFIG.cycleLength+step,P.gameDifficulty),factor=current>0?target/current:1;
 /* A referência pertence à fase. Dano, perfuração, mana e sacrifícios do
    jogador não alteram a vida: investir na build precisa fazer diferença. */
 if(factor===1)return 1;
 roster.forEach(e=>{e.hp*=factor;e.max=e.hp;e.adaptiveIntegrity=factor});
 return factor
}
releaseQueuedEnemies=function(count=1,force=false){
 if(!enemyQueue.length)return;
 let cap=activeEnemyCap();
 if(!force&&(encounterDirector.rest>0||enemies.length>encounterDirector.threshold))return;
 let amount=force?Math.min(count,cap-enemies.length):Math.min(encounterDirector.reinforcement,cap-enemies.length,enemyQueue.length);
 for(let i=0;i<amount&&enemyQueue.length;i++)deployStrategicEnemy(enemyQueue.shift());
 if(!force&&amount){encounterDirector.wave++;encounterDirector.rest=BALANCE_CONFIG.reinforcementRest(encounterDirector.cycle,encounterDirector.step,P.gameDifficulty);notice='REFORÇOS '+encounterDirector.wave+' · RESTAM '+(enemies.length+enemyQueue.length)}
 aliveTarget=enemies.length+enemyQueue.length
};
const legacyEncounterSpawn=spawnWave;
spawnWave=function(){
 if(globalThis.HimikoClassMagic?.clear)HimikoClassMagic.clear();
 if(phase%BALANCE_CONFIG.cycleLength===0){encounterDirector.active=false;legacyEncounterSpawn();objective={kind:'clear',text:'DERROTE O CHEFE DO CICLO '+(phase/BALANCE_CONFIG.cycleLength)};return}
 spawnInfestation();
};
/* Also used by the isolated training field when a horde is requested at a
   level that belongs to a boss in the campaign. */
function spawnInfestation(){
 P.x=480;P.y=270;P.bullets=[];enemies=[];enemyBullets=[];traps=[];fragments=[];meteors=[];crystal=null;seals=[];enemyQueue=[];
 let cycle=encounterCycle(),step=encounterStep(),effectiveDifficulty=BALANCE_CONFIG.phaseDifficulty(P.cyclesCleared,phase,P.gameDifficulty);P.phaseDifficulty=effectiveDifficulty;let pressure=BALANCE_CONFIG.earlyPressure(cycle,step,P.gameDifficulty);P.inv=pressure.phaseInvulnerability;let cap=activeEnemyCap(),total=encounterTotal(cap,cycle,step);
 /* O mini-chefe do meio do ciclo substitui parte da pressão da horda. Antes,
    ele era acrescentado à formação completa e a fase 30 ficava muito mais
    mortal que a 39. O total final continua pelo menos igual ao limite ativo. */
 if(cycle>0&&step===BALANCE_CONFIG.eliteStep)total=Math.max(cap-1,Math.round(total*.78)-1);
 let roster=encounterRoster(total,cycle,step),hard=P.nextHard||1;P.nextHard=1;let adaptiveIntegrity=stabilizeEncounterHealth(roster,cycle,step);if(hard>1)roster.forEach(e=>{e.hp*=hard;e.max=e.hp});
 if(cycle>0&&step===BALANCE_CONFIG.eliteStep){roster.forEach(e=>{e.hp*=.82;e.max=e.hp;e.midcycleEscort=true});adaptiveIntegrity*=.82}
 enemyQueue=roster;spawnTicker=0;encounterDirector={active:true,cycle,step,wave:1,rest:BALANCE_CONFIG.initialReinforcementRest(cycle,step,P.gameDifficulty),elapsed:0,reinforcement:Math.min(5,1+Math.floor(step/6)+Math.floor(cycle/2)),threshold:Math.max(2,Math.ceil(cap*.68))};
 encounterDirector.adaptiveIntegrity=adaptiveIntegrity;let opening=BALANCE_CONFIG.openingCount(cap,cycle,step,P.gameDifficulty);releaseQueuedEnemies(opening,true);
 aliveTarget=enemies.length+enemyQueue.length;objective={kind:'clear',text:'ELIMINE A INFESTAÇÃO · RESTAM '+aliveTarget};
 let profile=BALANCE_CONFIG.difficultyProfile(P.gameDifficulty),beat=BALANCE_CONFIG.encounterBeat(cycle,step);notice=cycle?`${beat.label} · CICLO ${cycle+1} · FASE ${step}/${BALANCE_CONFIG.cycleLength} · ${profile.shortName}`:`${beat.label} · FASE ${phase} · ${profile.shortName}`;
 setTimeout(()=>{if(state==='play'&&!P.bonus)notice=''},1500)
}
const encounterPacedUpdate=update;
update=function(dt){if(encounterDirector.active&&state==='play'&&!paused&&!P.bonus){let urgency=enemies.length<=encounterDirector.threshold?1.28:1;encounterDirector.rest=Math.max(0,encounterDirector.rest-dt*urgency);encounterDirector.elapsed+=dt}encounterPacedUpdate(dt);if(encounterDirector.active&&state==='play'&&!P.bonus){let remaining=enemies.length+enemyQueue.length;aliveTarget=remaining;if(objective)objective.text='ELIMINE A INFESTAÇÃO · RESTAM '+remaining}};
const encounterDevAction=devAction;
devAction=function(a){if(['skip','skip10','boss','card'].includes(a))devMode=false;if(a==='skip'){enemyQueue=[];encounterDirector.active=false}if(a==='boss'){phase=Math.ceil((phase+1)/BALANCE_CONFIG.cycleLength)*BALANCE_CONFIG.cycleLength;P.bonus=false;P.bonusReady=false;bonusCrystals=[];enemyQueue=[];enemies=[];enemyBullets=[];traps=[];meteors=[];fragments=[];paused=false;inspectGrimoire=false;state='play';O.style.display='none';P.x=480;P.y=270;P.inv=1;spawnWave();return}if(a==='card'){paused=false;inspectGrimoire=false;state='cards';O.style.display='flex';makeOffers();showCards();return}encounterDevAction(a)};
