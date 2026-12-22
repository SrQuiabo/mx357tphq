/* Phase 140: the reactor survives lethal damage until its announced explosion. */
(()=>{'use strict';
const records=new WeakMap(),handles=e=>!!(e?.boss&&e.bossIdentity===6&&!e.finalDuel);
let scene=null;
const active=()=>!!scene&&state==='play'&&!scene.e.dead&&enemies.includes(scene.e);
function record(e){let q=records.get(e);if(q)return q;const valid=(x,y)=>HimikoPlayerHitbox.circleInsideFloor(x,y,35);q={model:new HimikoOverloadModel({x:valid(e.x,e.y+55)?e.x:480,y:valid(e.x,e.y+55)?e.y+55:285,valid}),fx:[],intro:false,done:false};records.set(e,q);e.r=60;e.bossFormName='COLOSSO DE SOBRECARGA';e.color='#ff9c4c';e.bulletArmor=.25;e.identityArmorBase=.25;e.pierceGuard=0;return q;}
function sound(name,e){globalThis.HimikoSoundDesign?.play?.(name,0,{x:e.x,y:e.y});}
function beep(pitch){if(typeof audio==='undefined'||!audio||!audioEnabled||audio.state!=='running')return;const t=audio.currentTime,o=audio.createOscillator(),g=audio.createGain();o.type='sine';o.frequency.setValueAtTime(640*pitch,t);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.12,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+.085);o.connect(g);g.connect(audioSfxBus||master);o.start(t);o.stop(t+.09);o.onended=()=>{o.disconnect();g.disconnect()};}
function begin(e,stage){const q=record(e);scene={e,stage,age:0,duration:stage===1?3.6:stage===2?6:7,released:false,before:q.model.stage};q.model.cancel();P.moving=false;globalThis.HimikoDash?.cancel();enemyBullets=enemyBullets.filter(b=>b.overloadOwner!==e);sound('boss.warning',e);}
function tickScene(dt){if(!active()){scene=null;return}if(paused)return;const s=scene,q=record(s.e);s.age+=Math.max(0,Math.min(.05,dt));if(!s.released&&s.age>=1.7){s.released=true;q.model.setStage(s.stage);q.intro=true;s.e.identityStage=s.stage;s.e.bulletArmor=s.stage===1?.25:s.stage===2?.10:0;s.e.identityArmorBase=s.e.bulletArmor;s.e.hp=Math.max(s.e.hp,s.e.max*(s.stage===1?1:s.stage===2?.34:.01));q.fx.push({kind:'transform',age:0,life:3,stage:s.stage,x:q.model.x,y:q.model.y});sound('shield.break',s.e);}
 for(const f of q.fx)f.age+=dt;q.fx=q.fx.filter(f=>f.age<f.life);
 if(s.age>=s.duration){q.model.cancel();P.inv=Math.max(P.inv,1.5);scene=null;}}
function damage(e,x,y,r){if(!P.dashGhost&&P.inv<=0&&HimikoPlayerHitbox.intersectsCircle({x,y,r}))hurt(e.shot*.85);}
function sweep(e,a,r){const dx=a.x-a.px,dy=a.y-a.py,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/10));for(let i=0;i<=n;i++)damage(e,a.px+dx*i/n,a.py+dy*i/n,r);}
const oldUpdateEnemy=updateEnemy;updateEnemy=function(e,dt){if(!handles(e))return oldUpdateEnemy(e,dt);if(paused||P.freeze>0||active())return;const q=record(e),m=q.model;if(!q.intro)return;
 e.entering=false;e.tele=e.identityCharge=e.identityShield=0;e.presentationIntro=0;e.hit=Math.max(0,(e.hit||0)-dt);
 if(!m.core&&globalThis.HimikoBossResolve)HimikoBossResolve.modelUpdate(e,dt,t=>m.update(t,{x:P.x,y:P.y+20,speed:P.speed}));else m.update(dt,{x:P.x,y:P.y+20,speed:P.speed});e.x=m.x+12*(m.facing||1);e.y=m.y-132;e.r=m.stage===3?48:70;e.identityStage=m.stage;
 for(const a of m.takeEvents()){if(['punch','stomp','slab','slam'].includes(a.kind))globalThis.HimikoBossResolve?.attack(e);if(['punch','stomp','slab','slam','transform','eject','explode'].includes(a.kind)){q.fx.push({...a,x:a.x??m.x,y:a.y??m.y,age:0,life:a.kind==='explode'?1.1:a.kind==='slam'?1.25:1.05,stage:m.stage});sound(a.kind==='explode'?'impact.explosion':'boss.stage',e);screenShake=Math.max(screenShake||0,a.kind==='explode'?7:3)}
  if(a.kind==='beep'){beep(a.pitch);m.core.flash=.12;}
  if(a.kind==='slam'||a.kind==='explode')damage(e,a.x,a.y,a.r);
  if(a.kind==='chip')q.fx.push({...a,age:0,life:.65,stage:m.stage});
  if(a.kind==='defeated'){q.done=true;kill(e);return;}}
 q.fx.forEach(f=>f.age+=dt);q.fx=q.fx.filter(f=>f.age<f.life).slice(-70);
 if(m.core){e.hp=.001;return;}
 for(const a of m.arms)if(a.age>=0){const o=m.socket(a.side),angle=Math.atan2(a.y-o.y,a.x-o.x),dx=Math.cos(angle)*43,dy=Math.sin(angle)*43;sweep(e,{x:a.x+dx,y:a.y+dy,px:a.px+dx,py:a.py+dy},a.r);}
 for(const h of m.hazards){if(h.kind==='crack')sweep(e,h,h.r);if(h.kind==='pool'&&h.age>=0)damage(e,h.x,h.y,h.r);}
 if(!P.dashGhost&&Math.hypot(P.x-m.x,P.y-(m.y-45))<P.r+70){damage(e,m.x,m.y-25,55);q.contact=(q.contact||0)-dt;if(q.contact<=0){e.hp-=P.physical||0;q.contact=.65}}
};
const oldKill=kill;kill=function(e){if(!handles(e))return oldKill(e);const q=record(e),m=q.model;if(q.done)return oldKill(e);if(!q.intro){e.hp=e.max;return;}if(m.stage<3){e.hp=e.max*(m.stage===1?.65:.32);return;}e.hp=.001;if(!m.core){m.startCore();e.bulletArmor=1;enemyBullets=enemyBullets.filter(b=>b.overloadOwner!==e);}};
const oldUpdate=update;update=function(dt){if(scene){if(!active()){scene=null;return oldUpdate(dt)}tickScene(dt);return;}const e=state==='play'&&!paused&&!(P.freeze>0)?enemies.find(e=>handles(e)&&!e.dead):null;if(e){const q=record(e),m=q.model;if(!q.intro){begin(e,1);return;}if(!m.core&&m.stage<3&&e.hp/e.max<=(m.stage===1?.67:.33)){begin(e,m.stage+1);return;}}return oldUpdate(dt);};
const oldShoot=shoot;shoot=function(...a){if(!active())return oldShoot(...a)};
const oldCast=cast;cast=function(...a){if(!active())return oldCast(...a)};
const dash=HimikoDash;globalThis.HimikoDash=Object.freeze({...dash,start(...a){return active()?false:dash.start(...a)}});
const oldEnemyShoot=enemyShoot;enemyShoot=function(e){if(!handles(e))return oldEnemyShoot(e)};
const oldSignature=executeBossSignature;executeBossSignature=function(e){if(!handles(e))return oldSignature(e)};
const oldIdentity=drawBossIdentity;drawBossIdentity=function(e){if(!handles(e))return oldIdentity(e)};
const oldTheme=drawBossChargeTheme;drawBossChargeTheme=function(e,f){if(!handles(e))return oldTheme(e,f)};
globalThis.HimikoOverloadBattle=Object.freeze({handles,record,active,scene:()=>active()?scene:null,all:()=>enemies.filter(e=>handles(e)&&!e.dead)});
})();

