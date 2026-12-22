/* Raised heads cannot receive damage; a fallen head can. */
(()=>{'use strict';
 const records=new WeakMap(),handles=e=>!!(e?.boss&&e.bossIdentity===1&&!e.finalDuel&&e.type),frozen=()=>paused||P.bonus||P.freeze>0;
 function record(e){let q=records.get(e);if(q)return q;
  q={model:new HimikoHydraModel.Hydra(e.max,globalThis.HimikoHydraEditor?.settings()),target:null,done:false,px:P.x,py:P.y,laser:null};records.set(e,q);
  Object.defineProperty(e,'hp',{enumerable:true,configurable:true,get(){return q.model.hp},set(value){if(!Number.isFinite(value))return;const damage=q.model.hp-value;if(damage>0){if(globalThis.HimikoBossResolve?.inDamageScope?.())q.model.damage(damage,q.target);else q.model.debugHealth(value)}q.target=null;e.identityStage=q.model.stage}});
  e.contact=0;e.tele=0;e.identityCharge=0;e.organicPulse=0;return q;
 }
 function hit(e,b){const q=record(e);q.target=null;if(q.model.intro||q.model.transition||q.model.dying)return false;for(const h of q.model.heads)if(h.alive&&h.exposed){const p=q.model.pose(h.id);if(projectilePathHits(b,{x:p.x,y:p.y,r:45*q.model.layout.size})){q.target=h.id;return true}}return false}
 function damagePoint(e){const q=record(e),h=q.model.heads.find(h=>h.alive&&h.exposed);return h?q.model.pose(h.id):{x:q.model.layout.x,y:q.model.layout.y-75*q.model.layout.size}}
 function applyLayout(value){for(const e of enemies)if(handles(e)&&!e.dead){const q=record(e);q.model.setLayout(value);const p=damagePoint(e);e.x=p.x;e.y=p.y;e.r=45*q.model.layout.size}}
 function carryPlatform(dx,dy){for(const e of enemies)if(handles(e)){const q=record(e);q.px+=dx;q.py+=dy}}
 function feedback(kind,point){globalThis.HimikoSoundDesign?.play?.(kind,0,point)}
 function segmentDistance(a,b,px,py){const vx=b.x-a.x,vy=b.y-a.y,length=vx*vx+vy*vy,t=length?Math.max(0,Math.min(1,((px-a.x)*vx+(py-a.y)*vy)/length)):0;return Math.hypot(px-(a.x+vx*t),py-(a.y+vy*t))}
 function groundPoint(){const feet=globalThis.HimikoPlayerHitbox?.feet?.()||[{x:P.x,y:P.y+28}];return{x:feet.reduce((sum,p)=>sum+p.x,0)/feet.length,y:feet.reduce((sum,p)=>sum+p.y,0)/feet.length}}
 function endLaser(q){if(q.laser)q.model.heads[q.laser.head].laserActive=false;q.laser=null}
 function updateLaser(e,q,dt){const beam=q.laser;if(!beam)return;const h=q.model.heads[beam.head];if(q.model.dying||!h?.alive){endLaser(q);return}beam.age+=dt;const pose=q.model.pose(beam.head);beam.origin=HimikoHydraAnimation.mouthPose(pose,beam.target.x-pose.x);
  // The aim point lives on the floor. It stays locked during the warning, then
  // follows at walking pace so a dash or a quick sidestep can escape the sweep.
  if(beam.age>=beam.windup){const feet=groundPoint(),dx=feet.x-beam.target.x,dy=feet.y-beam.target.y,distance=Math.hypot(dx,dy),travel=Math.min(distance,92*dt);if(distance>0){beam.target.x+=dx/distance*travel;beam.target.y+=dy/distance*travel}}
  beam.angle=Math.atan2(beam.target.y-beam.origin.y,beam.target.x-beam.origin.x);beam.damageClock-=dt;if(beam.age>=beam.duration){endLaser(q);return}if(beam.age<beam.windup)return;
  if(beam.damageClock<=0){beam.damageClock+=.46;const feet=groundPoint();if(segmentDistance(beam.origin,beam.target,feet.x,feet.y)<10*q.model.layout.size+5){const apply=()=>hurt(Math.max(1,e.shot*.3));if(typeof withFeedbackDamageContext==='function')withFeedbackDamageContext({kind:'hydra-laser',actor:e},apply);else apply();particles.push({x:feet.x,y:feet.y,r:7,life:.2,ring:true,c:'#e7a7ff'})}}
 }
 function events(e,q,list,velocity){for(const ev of list||[]){
  if(ev.kind==='entry-warning')feedback('boss.intro',{x:q.model.layout.x,y:q.model.layout.y});
  if(ev.kind==='entry-impact'){const p=q.model.paws()[ev.paw],power=ev.paw===0?7.8:6.2;particles.push({x:p.x,y:p.y-14*q.model.layout.size,r:26*q.model.layout.size,life:.65,ring:true,c:'#8b4bda'},{x:p.x,y:p.y-12*q.model.layout.size,r:8*q.model.layout.size,life:.38,ring:true,c:'#e3baff'});for(let i=0;i<5;i++)particles.push({x:p.x+(i-2)*13*q.model.layout.size,y:p.y-6*q.model.layout.size,r:3+i%2,life:.3+i%2*.08,ring:true,c:i%2?'#d7b3ff':'#8e5ad9'});if(globalThis.HimikoSettings?.get?.().screenShake!==false){HimikoCamera.impact(power);screenShake=Math.max(screenShake,3.25)}feedback('impact.explosion',p)}
  if(ev.kind==='entry-reveal')feedback('boss.special',{x:q.model.layout.x,y:q.model.layout.y-75*q.model.layout.size});
  if(ev.kind==='laser-start'){const target=groundPoint(),m=HimikoHydraAnimation.mouthPose(ev.origin,target.x-ev.origin.x);q.laser={head:ev.head,origin:m,target,angle:Math.atan2(target.y-m.y,target.x-m.x),age:0,windup:ev.windup,duration:ev.duration,damageClock:.2,combined:ev.combined};feedback('boss.special',m)}
  if(ev.kind==='shot'){let m=HimikoHydraAnimation.mouthPose(ev.origin,ev.targeting?P.x-ev.origin.x:0);const dx=ev.targeting?P.x-m.x:0,dy=ev.targeting?P.y-m.y:1;let aimX=dx,aimY=dy;if(ev.targeting&&ev.prediction){const lead=Math.hypot(dx,dy)/ev.speed*ev.prediction;aimX+=velocity.x*lead;aimY+=velocity.y*lead}const a=Math.atan2(aimY,aimX)+ev.angle*Math.PI/180;bossProjectile(e,m.x,m.y,a,ev.speed,e.shot,7*q.model.layout.size,'#b86aff',0,0);const b=enemyBullets[enemyBullets.length-1];b.hydraOwner=e;b.hydraHead=ev.head;b.hydraSize=q.model.layout.size;b.hydraCombined=!!ev.combined;feedback('impact.explosion',m)}
  if(ev.kind==='impact'){const p=ev.target;particles.push({x:p.x,y:p.y,r:45*q.model.layout.size,life:.45,ring:true,c:'#b38ae8'});if(globalThis.HimikoSettings?.get?.().screenShake!==false)screenShake=Math.max(screenShake,4);feedback('impact.explosion',p)}
  if(ev.kind==='stage'){endLaser(q);for(const h of q.model.heads)h.laserActive=false;e.identityStage=ev.stage;e.presentationStageFlash=1.8;notice=e.bossFormName+' · '+bossPantheon[1].stages[ev.stage-1];enemyBullets=enemyBullets.filter(b=>b.hydraOwner!==e);feedback('boss.phase',e)}
  if(ev.kind==='head-death'){if(q.laser?.head===ev.head)endLaser(q);feedback('impact.explosion',q.model.pose(ev.head))}if(ev.kind==='death'){endLaser(q);for(const h of q.model.heads)h.laserActive=false;feedback('boss.death',e)}
 }}
 const oldUpdate=updateEnemy;updateEnemy=function(e,dt){if(!handles(e))return oldUpdate(e,dt);if(e.dead||frozen())return;const q=record(e),step=Math.max(0,Math.min(.1,dt));
  HimikoCamera.carryPlayer();
  e.entering=false;e.r=45*q.model.layout.size;e.contact=0;e.tele=0;e.identityCharge=0;e.hit=Math.max(0,(e.hit||0)-step);e.touch=Math.max(0,(e.touch||0)-step);e.presentationIntro=Math.max(0,(e.presentationIntro||0)-step);e.presentationStageFlash=Math.max(0,(e.presentationStageFlash||0)-step);
  const velocity={x:(P.x-q.px)/Math.max(.001,step),y:(P.y-q.py)/Math.max(.001,step)};q.px=P.x;q.py=P.y;
  events(e,q,q.model.update(step,{x:P.x,y:P.y,random:Math.random()}),velocity);updateLaser(e,q,step);e.identityStage=q.model.stage;
  const anchor=damagePoint(e);e.x=anchor.x;e.y=anchor.y;
  for(const h of q.model.heads)if(h.alive&&h.down&&h.clip==='SlamC'&&!h.exposed){const p=q.model.pose(h.id);if(Math.hypot(P.x-p.x,P.y-p.y)<48*q.model.layout.size)hurt(e.shot)}
  if(q.model.done&&!q.done){q.done=true;kill(e)}
 };
 const oldShoot=enemyShoot;enemyShoot=function(e){if(!handles(e))return oldShoot(e);const q=record(e);if(frozen()||q.model.intro||q.model.transition)return;const h=q.model.heads.find(h=>h.alive&&!h.exposed&&!h.queued);if(h)q.model.fire(h,q.model.stage===3?'SuperFireC':'FireC')};
 const oldSignature=executeBossSignature;executeBossSignature=function(e){if(!handles(e))return oldSignature(e);const q=record(e);if(frozen()||q.model.intro||q.model.transition)return;const h=q.model.heads.find(h=>h.alive&&!h.queued);if(h)q.model.fire(h,'MultiFireC')};
 const oldStage=updateBossStage;updateBossStage=function(e){if(!handles(e))return oldStage(e);e.identityStage=record(e).model.stage};
 const oldKill=kill;kill=function(e){if(!handles(e))return oldKill(e);const q=record(e);if(q.done||q.model.done)return oldKill(e)};
 globalThis.HimikoHydraBattle=Object.freeze({handles,record,hit,damagePoint,applyLayout,carryPlatform,snapshot:e=>record(e).model.snapshot()});
})();
