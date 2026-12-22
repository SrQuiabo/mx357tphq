(()=>{'use strict';
const records=new WeakMap(),handles=e=>HimikoAngelGuard.handles(e)&&e.identityStage===3&&HimikoAngelGuard.record(e).model.done;
function record(e){let q=records.get(e);if(q)return q;q={model:new HimikoAngelFeralModel({x:e.x,y:e.y+55,valid:(x,y)=>HimikoPlayerHitbox.circleInsideFloor(x,y,32)}),intro:1.25,touch:0,dying:0,done:false};records.set(e,q);e.bulletArmor=e.identityArmorBase=0;e.pierceGuard=0;return q;}
const updateBase=updateEnemy;updateEnemy=function(e,dt){if(!handles(e))return updateBase(e,dt);const q=record(e),m=q.model;if(paused||P.freeze>0||e.dead)return;dt=Math.max(0,Math.min(.05,dt));
 if(q.dying){if(q.finale)return;q.dying+=dt;if(q.dying>=.75){q.done=true;kill(e);}return;}
 e.entering=false;e.tele=e.identityCharge=e.identityShield=0;e.hit=Math.max(0,(e.hit||0)-dt);q.touch-=dt;
 if(q.intro>0){q.intro=Math.max(0,q.intro-dt);m.time+=dt;m.action='roar';m.frame=Math.min(5,Math.floor((1.25-q.intro)/1.25*6));if(q.intro===0){sfx('boss',.25);screenShake=Math.max(screenShake||0,5);}}else if(globalThis.HimikoBossResolve)HimikoBossResolve.modelUpdate(e,dt,t=>m.update(t,{x:P.x,y:P.y+20},e.hp/e.max));else m.update(dt,{x:P.x,y:P.y+20},e.hp/e.max);
 e.x=m.x;e.y=m.y-35;e.r=46;
 for(const h of m.hazards){if(h.age>=h.warning&&!h.resolveReleased){h.resolveReleased=true;globalThis.HimikoBossResolve?.attack(e);}}
 for(const h of m.hazards)if(!P.dashGhost&&m.hits(h,{x:P.x,y:P.y+20},P.r)){h.hit=true;hurt(e.shot*h.power);}
 if(q.touch<=0&&!P.dashGhost&&Math.hypot(P.x-e.x,P.y-e.y)<P.r+e.r){e.hp-=P.physical||0;q.touch=.55;}
 for(const event of m.events.splice(0)){if(event.kind==='land'){screenShake=Math.max(screenShake||0,3);sfx('enemy',.13);}else sfx('boss',.1);}
};
const killBase=kill;kill=function(e){if(!handles(e))return killBase(e);const q=record(e);if(q.done)return killBase(e);if(q.dying||e.dead)return;q.model.stop();q.dying=.001;e.hp=.001;sfx('boss',.2);};
const shoot=enemyShoot;enemyShoot=function(e){if(!handles(e))return shoot(e)};const signature=executeBossSignature;executeBossSignature=function(e){if(!handles(e))return signature(e)};const identity=drawBossIdentity;drawBossIdentity=function(e){if(!handles(e))return identity(e)};const charge=drawBossChargeTheme;drawBossChargeTheme=function(e,f){if(!handles(e))return charge(e,f)};
globalThis.HimikoAngelFeral={handles,record,snapshot:e=>{const q=record(e),m=q.model;return{attack:m.attack?.kind||'hunt',hazards:m.hazards.length,rage:m.rage,intro:q.intro,dying:!!q.dying,done:q.done}}};
})();
