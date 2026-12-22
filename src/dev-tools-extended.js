/* Extensões do modo desenvolvedor: atalhos de teste sem recompensas automáticas. */
const baseDevAction=devAction;
devAction=function(a){
 if(['auditCommon','auditElite','auditBoss'].includes(a)){
  // The outer meta-progression action marks this run as cheated.
  globalThis.HimikoOpeningSequence?.skip();
  screenFlash=0;screenShake=0;
  HimikoDash.cancel();HimikoAutoFire.set(false);P.bonus=false;P.bonusReady=false;
  P.x=480;P.y=340;P.hp=P.maxHp;P.inv=0;P.freeze=0;P.bullets=[];
  enemyQueue=[];enemyBullets=[];traps=[];meteors=[];fragments=[];particles=[];bonusCrystals=[];
  phase=a==='auditBoss'?BALANCE_CONFIG.cycleLength:BALANCE_CONFIG.eliteStep;state='play';enemies=[];
  const add=(type,x,y)=>{const e=makeEnemy(type);Object.assign(e,{x,y,entering:false,organicObserved:true,organicShotClock:2,clock:2,tele:0,touch:0});enemies.push(e);return e;};
  if(a==='auditBoss'){
   const e=makeEnemy('tank',true);Object.assign(e,{x:260,y:250,entering:false,identityCooldown:4,tele:.58,teleX:480,teleY:340,attack:'common',presentationTeleMax:.58});enemies=[e];
   bossProjectile(e,390,310,.25,245,e.shot,5);bossProjectile(e,440,285,.1,245,e.shot,5);
  }else{
   const tank=add('tank',270,235),sniper=add('sniper',700,235);add('sentinel',700,365);
   tank.tele=.5;tank.teleX=480;tank.teleY=340;tank.organicShotPending=true;
   sniper.tele=1;sniper.teleX=480;sniper.teleY=340;sniper.sniperCharge=.32;sniper.sniperAimLocked=true;
   if(a==='auditElite'){tank.elite=true;tank.pierceGuard=4;}
   const arrival=add('assassin',-20,300);arrival.entering=true;arrival.entryTarget={x:110,y:300};
   for(const [px,arm] of [[390,.5],[550,0]])traps.push({x:px,y:390,r:10,life:6.5,d:30,arm,armTotal:.7,sourceType:'sentinel'});
   enemyBullets.push(Object.assign(bullet('e',340,290,.2,230,12,4,'#ff765e',0),{sourceType:'duelist'}),Object.assign(bullet('e',580,310,2.7,170,20,5,'#ff765e',4),{sourceType:'tank',visual:'tankShot'}));
  }
  aliveTarget=enemies.length;objective={kind:'clear',text:'AUDITORIA · '+(a==='auditBoss'?'CHEFE':a==='auditElite'?'ELITE':'COMUNS')};
  notice='CENA PAUSADA · P PARA JOGAR · SHIFT + D PARA REPETIR';paused=true;inspectGrimoire=false;devMode=false;O.style.display='none';return;
 }
 if(a==='virusPreview'){
  phase=Math.max(31,phase);P.bonus=false;P.bonusReady=false;bonusCrystals=[];enemyQueue=[];
  enemyBullets=[];traps=[];meteors=[];fragments=[];state='play';P.x=480;P.y=330;P.inv=99;
  let sniper=makeEnemy('sniper'),ddos=makeEnemy('ddos'),threadlock=makeEnemy('threadlock');
  sniper.x=275;sniper.y=245;sniper.entering=false;sniper.tele=1;sniper.teleX=P.x;sniper.teleY=P.y;sniper.sniperCharge=1.4;
  ddos.x=480;ddos.y=205;ddos.entering=false;ddos.ddosCharge=.45;ddos.ddosRows=0;ddos.attackLabel='MURALHA DE PACOTES';
  threadlock.x=685;threadlock.y=245;threadlock.entering=false;threadlock.threadState='locked';threadlock.threadTimer=.22;threadlock.threadTargetX=P.x;threadlock.threadTargetY=P.y;threadlock.attackLabel='DEADLOCK';
  enemies=[sniper,ddos,threadlock];aliveTarget=3;objective={kind:'clear',text:'VITRINE DE AMEAÇAS'};
  notice='SNIPER · NÓ DDOS · THREADLOCK';paused=true;inspectGrimoire=false;devMode=false;O.style.display='none';return;
 }
 if(a==='skip10'){
  phase+=10; P.bonus=false; P.bonusReady=false; bonusCrystals=[]; enemyQueue=[];
  enemies=[]; enemyBullets=[]; traps=[]; meteors=[]; fragments=[];
  paused=false; inspectGrimoire=false; state='play'; O.style.display='none';
  P.x=480; P.y=270; P.inv=1; notice='CHEAT: AVANÇOU PARA A FASE '+phase;
  spawnWave(); return;
 }
 if(a==='life'){
  P.maxHp+=50; P.hp=Math.min(P.maxHp,P.hp+50);
  notice='CHEAT: +50 VIDA MÁXIMA'; devPanel(); return;
 }
 if(a==='drone'){
  let droneCard=cards.find(card=>card[3]==='drone');if(!droneCard)return;
  if(typeof cardAspects!=='undefined')chosenAspect=cardAspects.pure;
  let hadRobot=!!P.robot;applyCard(droneCard,1,10);
  notice=!hadRobot&&P.robot?'CHEAT: URSINE ARTILLERY FORMADO':'CHEAT: +1 CARTA DRONE SERAFIM';
  paused=true;inspectGrimoire=true;devPanel();return;
 }
 if(a==='catAttack'||a==='catSupport'){
  const attack=a==='catAttack',enabled=attack?P.catAttackEnabled:P.catSupportEnabled;
  const key=attack?(enabled?'cat_attack':'cat_attack_unlock'):(enabled?'cat_support':'cat_support_unlock');
  const card=cards.find(entry=>entry[3]===key);if(!card)return;
  if(typeof cardAspects!=='undefined')chosenAspect=cardAspects.pure;
  const before=P.cards[card[0]]||0,special=specialCardKeys.has(key);
  applyCard(card,special?1:multiplier(10),special?0:10);
  if(!special&&before===4&&globalThis.HimikoCardPresentation)HimikoCardPresentation.revealAwakening();
  notice=`CHEAT: ${card[0]} ${before===4?'DESPERTADA':'ADQUIRIDA'}`;
  paused=true;inspectGrimoire=true;devPanel();return;
 }
 baseDevAction(a);
};
devPanel=function(){
 if(!devMode){O.style.display='none';return}
 paused=true;inspectGrimoire=true;renderInventory();O.style.display='flex';
 let droneCard=cards.find(card=>card[3]==='drone'),droneCount=droneCard?(P.cards[droneCard[0]]||0):0,droneStatus=P.robot?'URSINE ATIVO':`${droneCount}/5 · ${P.drones.length}/4 DRONES`;
 let catStats=globalThis.HimikoCat?.combatStats?.(),catStatus=catStats?`ATAQUE ${catStats.enabled?'ATIVO':'BLOQUEADO'} · SUPORTE ${catStats.supportEnabled?'ATIVO':'BLOQUEADO'}`:'AGUARDANDO';
 O.innerHTML=`<div class="panel"><div class="paused gold">MODO DESENVOLVEDOR</div><p class="sub">FASE ${phase} · INIMIGOS ${enemies.length} · FRAGMENTOS ${P.fragments}<br>DRONE: ${droneStatus}<br>GATO: ${catStatus}</p><div class="shop"><button class="btn" onclick="devAction('auditCommon')">AUDITAR COMUNS</button><button class="btn" onclick="devAction('auditElite')">AUDITAR ELITE</button><button class="btn" onclick="devAction('auditBoss')">AUDITAR CHEFE</button><button class="btn" onclick="devAction('skip')">PULAR FASE</button><button class="btn" onclick="devAction('skip10')">+10 FASES</button><button class="btn" onclick="devAction('boss')">PRÓXIMO BOSS</button><button class="btn" onclick="HimikoHydraEditor.open()">EDITAR HYDRA · POSIÇÃO / TAMANHO / CÂMERA</button><button class="btn" onclick="devAction('virusPreview')">TESTAR NOVOS VÍRUS</button><button class="btn" onclick="devAction('heal')">CURAR TUDO</button><button class="btn" onclick="devAction('life')">+50 VIDA MÁX.</button><button class="btn" onclick="devAction('mana')">MANA TOTAL</button><button class="btn" onclick="devAction('gold')">+50 FRAGMENTOS</button><button class="btn" onclick="devAction('damage')">+25 DANO</button><button class="btn" onclick="devAction('drone')">+1 CARTA DRONE</button><button class="btn" onclick="devAction('catAttack')">GATO: ATAQUE / +</button><button class="btn" onclick="devAction('catSupport')">GATO: SUPORTE / +</button><button class="btn" onclick="devAction('card')">ESCOLHER CARTA</button></div><p class="sub" style="font-size:7px">SHIFT + D: FECHAR PAINEL · CHEATS SÓ VALEM NESTA PARTIDA</p></div>`;
};
