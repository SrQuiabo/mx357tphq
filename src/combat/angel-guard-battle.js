/* All damage sources pass through the HP descriptors, including direct damage spells. */
(()=>{'use strict';
const records=new WeakMap(),handles=e=>!!(e?.boss&&e.bossIdentity===7&&!e.finalDuel);
function record(e){let q=records.get(e);if(q)return q;const descriptor=Object.getOwnPropertyDescriptor(e,'hp');q={model:new HimikoAngelGuardModel({max:e.max,x:480,y:345}),raw:e.hp,shield:null,fx:[],touch:0};records.set(e,q);
 Object.defineProperty(e,'hp',{configurable:true,enumerable:true,get:()=>q.raw,set(value){value=Number(value);if(!Number.isFinite(value))return;const loss=q.raw-value;if(q.model.done){q.raw=globalThis.HimikoAngelSovereign?.damage(e,value,q.raw)??value;descriptor?.set?.call(e,q.raw);return}if(loss>0){const actual=q.model.hitBody(loss);q.raw-=actual;if(actual)descriptor?.set?.call(e,q.raw);else q.blockFlash=.15;}}});
 q.model.owner=e;e.bulletArmor=e.identityArmorBase=0;e.pierceGuard=0;return q;}
function spawnShield(e,q){const m=q.model,p=makeEnemy('sentinel');Object.assign(p,{type:'angelShield',angelShield:true,angelOwner:e,boss:false,elite:false,entering:false,dead:false,x:m.shield.x,y:m.shield.y,r:34,max:m.shieldMax,spd:0,shot:0,contact:0,bulletArmor:0,pierceGuard:0,reflect:0,color:'#8beaff',tele:0});
 Object.defineProperty(p,'hp',{configurable:true,enumerable:true,get:()=>m.shieldHP,set(v){if(p.dead||e.dead)return;const value=globalThis.HimikoBossResolve?HimikoBossResolve.shieldLimit(e,m,Number(v)):Number(v);const loss=m.shieldHP-value;if(loss>0){m.hitShield(loss);p.hit=.13;if(m.mode!=='guard')p.dead=true;}}});q.shield=p;enemies.push(p);}
function owns(e){return !!e?.angelShield||(handles(e)&&!record(e).model.done)}
const wave=spawnWave;spawnWave=function(){const r=wave();for(const e of enemies)if(handles(e))record(e);return r};
const updateBase=updateEnemy;updateEnemy=function(e,dt){
 if(e.angelShield){if(e.angelOwner.dead||!enemies.includes(e.angelOwner)||record(e.angelOwner).model.done)e.dead=true;return}
 if(!handles(e))return updateBase(e,dt);const q=record(e),m=q.model;if(m.done)return updateBase(e,dt);if(paused||P.freeze>0||e.dead)return;
 e.entering=false;e.tele=e.identityCharge=e.identityShield=0;e.identityStage=1;e.hit=Math.max(0,(e.hit||0)-dt);q.blockFlash=Math.max(0,(q.blockFlash||0)-dt);q.touch-=dt;
 if(m.mode==='guard'&&globalThis.HimikoBossResolve)HimikoBossResolve.modelUpdate(e,dt,t=>m.update(t,P,P.bullets));else m.update(dt,P,P.bullets);e.x=m.x;e.y=m.y-100;e.r=46;
 if(m.mode==='guard'&&(!q.shield||q.shield.dead))spawnShield(e,q);
 if(q.shield){q.shield.x=m.shield.x;q.shield.y=m.shield.y;q.shield.hit=Math.max(0,(q.shield.hit||0)-dt);if(m.mode!=='guard')q.shield.dead=true;}
 const s=m.sword;if(s.active&&q.lastSwordHit!==s.strikeId&&!P.dashGhost&&s.intersects(P,P.r)){hurt(e.shot*(s.attack.kind==='thrust'?.95:.8));q.lastSwordHit=s.strikeId;}
 if(s.active&&q.lastSwordSound!==s.strikeId){q.lastSwordSound=s.strikeId;globalThis.HimikoBossResolve?.attack(e);sfx('enemy',.12)}
 if(q.touch<=0&&!P.dashGhost){const target=m.mode==='guard'?q.shield:e;if(target&&!target.dead&&Math.hypot(P.x-target.x,P.y-target.y)<P.r+target.r+3){target.hp-=P.physical||0;q.touch=.6;}}
 for(const event of m.takeEvents()){
  if(event==='break'){q.fx.push({kind:'break',x:m.shield.x,y:m.shield.y,age:0});screenShake=Math.max(screenShake||0,5);sfx('boss',.25);}
  if(event==='open'){notice='ESCUDO CAÍDO · ATAQUE O ANJO';sfx('secret',.16)}
  if(event==='guard')notice='ESCUDO RECONSTITUÍDO · DERRUBE A PROTEÇÃO';
  if(event==='phase2'){if(q.shield)q.shield.dead=true;e.identityStage=2;e.identityCooldown=1.8;e.spd*=1.05;e.shot*=1.065;e.rate=Math.max(.58,e.rate*.94);notice='O SERAFIM ABANDONA A ARROGÂNCIA · FASE 2';sfx('boss',.3)}
 }
 for(const f of q.fx)f.age+=dt;q.fx=q.fx.filter(f=>f.age<1.3);aliveTarget=enemies.filter(t=>!t.dead).length+enemyQueue.length;
};
const killBase=kill;kill=function(e){if(e.angelShield){if(e.dead)return;const q=record(e.angelOwner);q.model.hitShield(q.model.shieldHP);e.dead=true;return}if(handles(e)&&!record(e).model.done)return;return killBase(e)};
const shoot=enemyShoot;enemyShoot=function(e){if(!owns(e))return shoot(e)};
const signature=executeBossSignature;executeBossSignature=function(e){if(!owns(e))return signature(e)};
const identity=drawBossIdentity;drawBossIdentity=function(e){if(!owns(e))return identity(e)};
const theme=drawBossChargeTheme;drawBossChargeTheme=function(e,f){if(!owns(e))return theme(e,f)};
// Called after projectile movement and before generic enemy collisions. A shield consumes
// the intercepted shot even when it has piercing, with exactly one critical roll.
function interceptShots(){for(const e of enemies){if(!handles(e)||e.dead)continue;const q=record(e),m=q.model,p=q.shield;if(m.mode!=='guard'||!p||p.dead)continue;
 for(let i=P.bullets.length-1;i>=0;i--){if(p.dead)break;const b=P.bullets[i];if(b.hitEnemies?.has(p))continue;const previous=m.shield.previous||m.shield,shieldPath={x:p.x,y:p.y,previousX:previous.x,previousY:previous.y,r:p.r};if(!projectilePathHits(b,shieldPath))continue;
  const crit=rollCritical(Math.max(0,P.crit||0)),damage=b.damage*crit.multiplier;if(crit.layers&&typeof markCriticalDamage==='function')markCriticalDamage(p,damage);p.hp-=damage;p.hit=.13;P.bullets.splice(i,1);q.fx.push({kind:'intercept',x:p.x,y:p.y,age:0});q.intercepts=(q.intercepts||0)+1;
 }
}}
globalThis.HimikoAngelGuard={handles,owns,record,interceptShots,active:()=>enemies.filter(e=>handles(e)&&!e.dead&&!record(e).model.done),snapshot:e=>{const q=record(e),m=q.model;return{mode:m.mode,hp:e.hp,max:e.max,shieldHP:m.shieldHP,shieldMax:m.shieldMax,cycles:m.cycles,breaks:m.breaks,remaining:m.remaining,done:m.done,intercepts:q.intercepts||0,swordStage:m.sword.stage,pattern:m.sword.patternIndex,strike:m.sword.strikeId}}};
})();
