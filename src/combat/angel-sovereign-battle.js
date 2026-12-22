(()=>{'use strict';
const records=new WeakMap(),eligible=e=>HimikoAngelGuard.handles(e)&&HimikoAngelGuard.record(e).model.done;
function record(e){let q=records.get(e);if(q)return q;q={model:new HimikoAngelSovereignModel({x:e.x,y:e.y+100,valid:(x,y)=>HimikoPlayerHitbox.circleInsideFloor(x,y,32)}),touch:0};records.set(e,q);return q;}
const handles=e=>eligible(e)&&e.identityStage<3&&!record(e).model.done;
function damage(e,value,current){if(globalThis.HimikoAngelJudgment?.activeFor(e))return current;if(!handles(e))return value;const m=record(e).model;if(value>=current)return current;if(m.airborne)return current;return Math.max(e.max*.33,value);}
const updateBase=updateEnemy;updateEnemy=function(e,dt){if(!handles(e))return updateBase(e,dt);const q=record(e),m=q.model;if(paused||P.freeze>0||e.dead)return;
 if(e.hp<=e.max*.33+1e-7){HimikoAngelJudgment.begin(e);return;}
 e.entering=false;e.tele=e.identityCharge=e.identityShield=0;e.identityStage=2;e.bulletArmor=e.identityArmorBase=0;e.hit=Math.max(0,(e.hit||0)-dt);if(globalThis.HimikoBossResolve)HimikoBossResolve.modelUpdate(e,dt,t=>m.update(t,{x:P.x,y:P.y+20}));else m.update(dt,{x:P.x,y:P.y+20});e.x=m.x;e.y=m.y-55;e.r=43;q.touch-=dt;
 for(const h of m.hazards){if(h.age>=h.warning&&!h.resolveReleased){h.resolveReleased=true;globalThis.HimikoBossResolve?.attack(e);}}
 for(const h of m.hazards)if(!P.dashGhost&&m.hits(h,{x:P.x,y:P.y+20},P.r)){h.hit=true;hurt(e.shot*h.power);}
 if(!m.airborne&&q.touch<=0&&!P.dashGhost&&Math.hypot(P.x-e.x,P.y-e.y)<P.r+e.r){e.hp-=P.physical||0;q.touch=.6;}
 for(const event of m.events.splice(0)){if(event.kind==='impact'){screenShake=Math.max(screenShake||0,7);sfx('boss',.22);}else sfx('enemy',.12);}
};
const killBase=kill;kill=function(e){if(handles(e))return;return killBase(e)};
const shoot=enemyShoot;enemyShoot=function(e){if(!handles(e))return shoot(e)};
const signature=executeBossSignature;executeBossSignature=function(e){if(!handles(e))return signature(e)};
const identity=drawBossIdentity;drawBossIdentity=function(e){if(!handles(e))return identity(e)};
const charge=drawBossChargeTheme;drawBossChargeTheme=function(e,f){if(!handles(e))return charge(e,f)};
globalThis.HimikoAngelSovereign={handles,record,damage,snapshot:e=>{const m=record(e).model;return{attack:m.attack?.kind||'pursuit',age:m.attack?.age||0,hazards:m.hazards.length,airborne:m.airborne,done:m.done}}};
})();
