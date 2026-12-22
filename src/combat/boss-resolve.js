/* Brief, visible phase protection. Mandatory phases cannot be skipped.
 * HP is fixed by encounter, never by player DPS. Only fresh damage can win.
 * Direct developer setup remains possible outside combat/input execution. */
(()=>{'use strict';
 const records=new WeakMap();let damageDepth=0;
 const handles=e=>!!(e?.boss&&!e.finalDuel&&e.bossIdentity!==9);
 const scope=fn=>{damageDepth++;try{return fn()}finally{damageDepth--}};
 const metamorphosing=e=>e.bossIdentity===0&&!!globalThis.HimikoRootkitBattle?.metamorphosing?.(e);
 function stageOf(e){
  if(e.bossIdentity===4)return HimikoBotnetBattle.model(e).stage;
  if(e.bossIdentity===5)return HimikoTrojanBattle.record(e).model.stage;
  if(e.bossIdentity===6)return HimikoOverloadBattle.record(e).model.stage;
  return Math.max(1,Math.min(3,e.identityStage||1));
 }
 function cinematic(e){
  if(e.bossIdentity===0&&globalThis.HimikoRootkitBeeBattle?.presenting(e))return true;
  if(e.rootkitDying||e.rootkitIntroTime>0||e.rootkitTransitionTime>0)return true;
  if(globalThis.HimikoHydraBattle?.handles(e)){const m=HimikoHydraBattle.record(e).model;return m.intro>0||m.transition>0||m.dying;}
  if(e.bossIdentity===8)return !!globalThis.HimikoKrakenBattle?.record(e)?.transition;
  if(e.bossIdentity===4)return ['drain','forming','won'].includes(HimikoBotnetBattle.model(e).mode);
  if(e.bossIdentity===5){const q=HimikoTrojanBattle.record(e);return !!q.dying||!HimikoTrojanBattle.ready(e)||HimikoTrojanDrama.active();}
  if(e.bossIdentity===6){const q=HimikoOverloadBattle.record(e);return !q.intro||q.done||!!q.model.core||HimikoOverloadBattle.active();}
  if(e.bossIdentity===7){
   if(HimikoAngelJudgment.activeFor(e))return true;
   if(e.identityStage===3){const q=HimikoAngelFeral.record(e);return q.intro>0||!!q.dying||q.done;}
  }
  return false;
 }
 function sync(e,q){
  const stage=stageOf(e);if(stage!==q.stage){q.history.push({stage:q.stage,seconds:q.age,attacks:q.attacks,blocked:q.blocked-q.stageBlockedStart});q.stageBlockedStart=q.blocked;q.stage=stage;q.age=0;q.attacks=0;q.lastAttack=-10;}
  return q;
 }
 function prepare(e){
  if(!handles(e)||e.dead)return null;
  // Initialize custom HP models before wrapping their descriptors, so their
  // own shield, segment and phase rules always receive the permitted damage.
  if(e.bossIdentity===4)HimikoBotnetBattle.model(e);
  if(e.bossIdentity===7)HimikoAngelGuard.record(e);
  if(e.bossIdentity===8)HimikoKrakenBattle.record(e);
  if(globalThis.HimikoHydraBattle?.handles(e))HimikoHydraBattle.record(e);
  let q=records.get(e);
  if(!q){q={stage:stageOf(e),age:0,guardAge:0,attacks:0,lastAttack:-10,history:[],blocked:0,temporalBlocked:0,boundaryBlocked:0,shieldBlocked:0,stageBlockedStart:0,activeSeconds:0,protectedSeconds:0,flash:0};records.set(e,q);}
  const old=Object.getOwnPropertyDescriptor(e,'hp');
  if(q.getter&&old?.get===q.getter)return q;
  if(old?.configurable===false)return q;
  let health=e.hp;const get=old?.get?()=>old.get.call(e):()=>health;
  const getter=()=>get();q.getter=getter;
  Object.defineProperty(e,'hp',{configurable:true,enumerable:true,get:getter,set(value){
   const current=get(),next=limit(e,Number(value),current);
   if(old?.set)old.set.call(e,next);else health=next;
  }});
  return q;
 }
 function limit(e,value,current){
  const q=records.get(e);
  if(damageDepth&&e.bossIdentity===0&&globalThis.HimikoRootkitBeeBattle?.invulnerable(e)&&Number.isFinite(value)&&value<current)return current;
  if(damageDepth&&e.bossIdentity===0&&Number.isFinite(value))value=globalThis.HimikoRootkitBeeBattle?.limitDamage(e,value,current)??value;
  if(damageDepth&&(e.rootkitIntroTime>0||e.rootkitTransitionTime>0||metamorphosing(e))&&Number.isFinite(value)&&value<current)return current;
  if(!q||!damageDepth||!Number.isFinite(value)||!(value<current)||cinematic(e)||e.dead)return value;
  sync(e,q);
  const threshold=q.stage===1?(e.bossIdentity===4?2/3:.67):q.stage===2?(e.bossIdentity===4?1/3:.33):0;
  const ready=q.age>=BALANCE_CONFIG.bossPhaseSeconds(P.gameDifficulty,q.stage);
  const epsilon=Math.max(.00001,e.max*1e-7);
  // A ready phase can cross exactly one boundary, never skip the next phase.
  const floor=ready?Math.max(0,e.max*threshold-epsilon):e.max*threshold+epsilon;
  const next=Math.max(value,Math.min(current,floor));
  if(next>value){const lost=next-value;q.blocked+=lost;if(ready)q.boundaryBlocked+=lost;else q.temporalBlocked+=lost;q.flash=.35;}
  return next;
 }
 function tick(e,dt){
  const q=prepare(e);if(!q)return;sync(e,q);q.flash=Math.max(0,q.flash-dt);
  if(state!=='play'||paused||P.bonus||P.freeze>0||e.entering||cinematic(e)||metamorphosing(e))return;
  const step=Math.max(0,Math.min(.05,dt)),minimum=BALANCE_CONFIG.bossPhaseSeconds(P.gameDifficulty,q.stage);
  q.protectedSeconds+=Math.min(step,Math.max(0,minimum-q.age));q.activeSeconds+=step;q.age+=step;
  if(e.bossIdentity===7)q.guardAge=HimikoAngelGuard.record(e).model.mode==='guard'?q.guardAge+step:0;
 }
 function shieldLimit(e,m,value){
  const q=records.get(e);if(!q||!damageDepth||m.mode!=='guard')return value;
  if(!Number.isFinite(value)||value>=m.shieldHP)return value;
  const minimum=BALANCE_CONFIG.bossShieldSeconds(P.gameDifficulty);
  if(q.guardAge>=minimum)return value;
  const allowed=Math.max(value,Math.min(m.shieldHP,m.shieldMax*.08));
  if(allowed>value){q.shieldBlocked+=allowed-value;q.flash=.35;}return allowed;
 }
 function attack(e){const q=records.get(e);if(!q||e.dead||cinematic(e))return;sync(e,q);if(q.age-q.lastAttack<.3)return;q.lastAttack=q.age;q.attacks++;}
 function modelUpdate(e,dt,callback){
  // Models cap their own timestep at .05. Substeps preserve the chosen tempo
  // at 30/60/120 FPS without accelerating cinematic or player clocks.
  let remaining=Math.max(0,Math.min(.1,dt))*BALANCE_CONFIG.bossModelTempo(P.gameDifficulty);
  if(remaining===0){callback(0);return;}
  const stage=stageOf(e);
  while(remaining>1e-9){const step=Math.min(1/60,remaining);callback(step);remaining-=step;if(stageOf(e)!==stage)break;}
 }
 const spawn=spawnWave;spawnWave=function(...args){const r=spawn(...args);enemies.forEach(prepare);return r;};
 const updateBase=update;update=function(dt){
  const active=state==='play'&&!paused&&!P.bonus&&!(P.freeze>0);
  if(active)for(const e of enemies)tick(e,dt);
  const result=scope(()=>updateBase(dt));
  if(active)for(const e of enemies){const q=records.get(e);if(q&&!e.dead)sync(e,q);}
  return result;
 };
 // Melee and magic may execute directly from input, outside the main frame.
 for(const key of ['shoot','cast']){const original=globalThis[key];globalThis[key]=function(...args){return scope(()=>original(...args));};}
 const shot=enemyShoot;enemyShoot=function(e){const count=enemyBullets.length,r=shot(e);if(enemyBullets.length>count)attack(e);return r;};
 const special=executeBossSignature;executeBossSignature=function(e){const r=special(e);attack(e);return r;};
 const projectile=bossProjectile;bossProjectile=function(e,...args){attack(e);return projectile(e,...args);};
 function protection(e,q){
  if(e.bossIdentity===0&&globalThis.HimikoRootkitBeeBattle?.active(e)&&HimikoRootkitBeeBattle.invulnerable(e))return 'airborne';
  if(e.dead)return 'defeated';if(cinematic(e))return 'cinematic';if(e.entering)return 'entering';if(metamorphosing(e))return 'metamorphosis';
  if(e.bossIdentity===7){const m=HimikoAngelGuard.record(e).model;if(m.mode==='guard'&&q.guardAge<BALANCE_CONFIG.bossShieldSeconds(P.gameDifficulty))return 'shield-forming';}
  if(q.age<BALANCE_CONFIG.bossPhaseSeconds(P.gameDifficulty,q.stage))return 'phase-forming';
  return 'vulnerable';
 }
 const identity=drawBossIdentity;drawBossIdentity=function(e){identity(e);const q=records.get(e);if(!q||cinematic(e)||metamorphosing(e)||e.dead||e.entering)return;
  if(globalThis.HimikoHydraBattle?.handles(e))return;
  const status=protection(e,q),forming=status==='phase-forming'||status==='shield-forming';if(!forming&&!q.flash)return;
  if(e.bossIdentity===8&&!e.finalDuel)globalThis.HimikoKrakenArt?.guardFlash?.(x,e,forming?.35:q.flash);
  x.save();x.strokeStyle='#fff0bb';x.lineWidth=3;
  // Four brackets and text remain readable without relying on hue or a hit flash.
  const r=(e.r||38)+10;for(let i=0;i<4;i++){const a=i*Math.PI/2+.2;x.beginPath();x.arc(e.x,e.y,r,a,a+.65);x.stroke();}
  x.font='bold 12px system-ui';x.textAlign='center';x.textBaseline='middle';
  const label=status==='shield-forming'?'ESCUDO SE FORMANDO':forming?'FASE SE ESTABILIZANDO':'LIMITE DE FASE';
  const width=x.measureText(label).width+16,cx=Math.max(width/2+4,Math.min(W-width/2-4,e.x)),cy=Math.max(110,Math.min(H-24,e.y+r+23));
  x.fillStyle='#100d20';x.fillRect(cx-width/2,cy-11,width,22);x.fillStyle='#fff5cf';x.fillText(label,cx,cy);x.restore();
 };
 globalThis.HimikoBossResolve=Object.freeze({prepare,scope,attack,modelUpdate,limit,shieldLimit,inDamageScope:()=>damageDepth>0,
  snapshot(e){const q=records.get(e);if(!q)return null;const status=protection(e,q);return {stage:q.stage,seconds:q.age,minimum:BALANCE_CONFIG.bossPhaseSeconds(P.gameDifficulty,q.stage),protection:status,remainingProtection:status==='metamorphosis'?null:status==='shield-forming'?Math.max(0,BALANCE_CONFIG.bossShieldSeconds(P.gameDifficulty)-q.guardAge):Math.max(0,BALANCE_CONFIG.bossPhaseSeconds(P.gameDifficulty,q.stage)-q.age),active:state==='play'&&!paused&&!P.bonus&&!(P.freeze>0)&&!e.entering&&!e.dead&&!cinematic(e)&&!metamorphosing(e),attacks:q.attacks,blocked:q.blocked,temporalBlocked:q.temporalBlocked,boundaryBlocked:q.boundaryBlocked,shieldBlocked:q.shieldBlocked,activeSeconds:q.activeSeconds,protectedSeconds:q.protectedSeconds,history:q.history.map(h=>({...h}))};}
 });
})();
