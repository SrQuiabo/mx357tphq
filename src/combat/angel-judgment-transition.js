/* Phase two leaves real, boss-owned weapons in the room for the final judgment. */
(()=>{'use strict';
 const records=new WeakMap(),duration=5.4;
 const record=e=>records.get(e);
 const activeFor=e=>!!(e&&!e.dead&&record(e)?.transition);
 const current=()=>state==='play'?enemies.find(activeFor):null;
 function lock(){P.moving=false;mouse.down=false;P.bullets=[];enemyBullets=[];traps=[];meteors=[];screenShake=screenFlash=0;notice='';}
 function begin(e){
  if(state!=='play'||e.dead||records.has(e)||!HimikoAngelSovereign.handles(e))return false;
  const m=HimikoAngelSovereign.record(e).model,side=m.facing||1;
  m.attack=null;m.hazards=[];m.events=[];m.lift=0;m.hidden=false;
  const ground=dx=>{let s=1;while(s>.01&&!HimikoPlayerHitbox.circleInsideFloor(m.x+dx*s,m.y,12))s*=.8;return{x:m.x+dx*s,y:m.y};};
  const left=ground(-28*side),right=ground(62*side);
  const weapons={
   sword:Object.freeze({x:left.x,y:left.y-37,groundY:left.y,height:126,angle:0,alpha:1}),
   shield:Object.freeze({x:right.x,y:right.y-46,groundY:right.y,height:104,angle:.06*side,alpha:1})
  };
  const scene={age:0,x:m.x,y:m.y,facing:side,kind:'transition',fired:new Set(),weapons};
  records.set(e,{weapons,transition:scene});
  e.x=m.x;e.y=m.y-55;e.r=0;e.contact=0;e.bulletArmor=e.identityArmorBase=1;
  globalThis.HimikoDash?.cancel?.();P.dashGhost=false;
  P.himikoV3ShootClock=P.himikoV3CastClock=P.himikoV3DashClock=0;P.himikoV3CastPending=false;
  if(typeof scoreState!=='undefined')scoreState.titleClock=0;
  lock();return true;
 }
 function tick(e,dt){
  const q=record(e),f=q?.transition;if(!f||paused||state!=='play'||!enemies.includes(e)||e.dead)return;
  f.age+=Math.max(0,Math.min(.05,Number(dt)||0));lock();
  for(const [at,event]of [[1.46,'swordPlant'],[1.58,'shieldPlant'],[2.25,'release'],[3.1,'wingsBreak']])if(f.age>=at)f.fired.add(event);
  if(f.age<duration)return;
  HimikoAngelSovereign.record(e).model.stop();
  e.identityStage=3;e.identityCooldown=.8;e.x=f.x;e.y=f.y-55;e.r=46;e.bulletArmor=e.identityArmorBase=0;
  const feral=HimikoAngelFeral.record(e);feral.intro=0;feral.model.facing=f.facing;feral.model.action='roar';feral.model.frame=5;
  q.transition=null;P.inv=Math.max(P.inv,1);notice='ASAS CAÍDAS · INSTINTO DESPERTO';
 }
 const enemyBase=updateEnemy;updateEnemy=function(e,dt){if(activeFor(e))return tick(e,dt);return enemyBase(e,dt);};
 const updateBase=update;update=function(dt){const e=current();if(e){tick(e,dt);return;}const result=updateBase(dt);if(current())lock();return result;};
 const shootBase=shoot;shoot=function(...a){if(!current())return shootBase(...a);};
 const castBase=cast;cast=function(...a){if(!current())return castBase(...a);};
 const hurtBase=hurt;hurt=function(...a){if(!current())return hurtBase(...a);};
 const dash=globalThis.HimikoDash;if(dash)globalThis.HimikoDash=Object.freeze({...dash,start(...a){return current()?false:dash.start(...a);}});
 globalThis.HimikoAngelJudgment=Object.freeze({begin,tick,current,activeFor,record,duration,weapons:e=>record(e)?.weapons||null});
})();
