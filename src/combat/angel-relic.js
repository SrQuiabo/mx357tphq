/* Pact output follows the primary attack; no copied leech, procs or extra critical rolls. */
(()=>{'use strict';
 const balance=Object.freeze({swordDpsRatio:.65,swordReserveSeconds:1.4,swordStrikeSeconds:1.1,swordRange:300,cleave:Object.freeze([1,.35,.2]),shieldHealthRatio:1.2,shieldArmorCap:.2,shieldBlockInterval:.18,shieldRebuild:8,shieldSpeed:420});
 const positive=n=>Number.isFinite(n)?Math.max(0,n):0;
 let owner=null,model=null,shield=null,target=null,lastStrike=-1,hits=new WeakMap(),energy=0,strikePower=0,strikeHits=0;
 const playing=()=>state==='play'&&!paused&&!P.bonus&&!HimikoAngelPact.current()&&!HimikoAngelFinale.active()&&!HimikoAngelJudgment.current();
 function capacity(){const hp=positive(P.maxHp);return Math.max(1,hp*balance.shieldHealthRatio+Math.min(hp*balance.shieldArmorCap,positive(P.armor)*1.5));}
 function primaryDps(){
  const d=positive(P.damage)+positive(P.angelPact?.attackSacrifice),physical=positive(P.physical)+positive(P.angelPact?.physicalSacrifice),rate=1000/Math.max(1,positive(P.fire)),crit=typeof expectedCritMultiplier==='function'?expectedCritMultiplier(positive(P.crit)):1+positive(P.crit),extra=Math.max(0,positive(P.shots)-1),echo=positive(P.echo);
  const shot=(P.classId||P.school)===2?(physical*1.4+d*.65)*(1+echo*.55)*(1+extra*.08):d*(1+extra+echo+positive(P.volleyFortune)*.72);
  return positive(shot*rate*crit);
 }
 const dpsBudget=()=>primaryDps()*balance.swordDpsRatio,power=()=>dpsBudget()*balance.swordStrikeSeconds;
 function rememberShield(){if(owner&&shield)owner.guard={fraction:shield.max?shield.hp/shield.max:0,down:shield.down,cooldown:shield.cooldown};}
 function reset(){owner=P.angelPact;model=owner?.choice==='sword'?new HimikoAngelSword(P.x+48,P.y-58):null;shield=null;
  if(owner?.choice==='shield'){const max=capacity(),saved=owner.guard;shield={x:P.x+48,y:P.y-22,previousX:P.x+48,previousY:P.y-22,r:22,max,hp:max*Math.min(1,saved?positive(saved.fraction):1),down:Math.min(balance.shieldRebuild,positive(saved?.down)),cooldown:Math.min(balance.shieldBlockInterval,positive(saved?.cooldown)),flash:0};if(!shield.hp&&!shield.down)shield.down=balance.shieldRebuild;}
  target=null;lastStrike=-1;hits=new WeakMap();energy=strikePower=strikeHits=0;
 }
 function reachable(e){return !e.dead&&!e.entering&&!e.invulnerable&&!e.airborne&&e.hp>0&&Math.hypot(e.x-P.x,e.y-P.y)<=balance.swordRange;}
 function tick(dt){if(owner!==P.angelPact)reset();if(!owner||!playing())return;dt=Math.max(0,Math.min(.05,Number(dt)||0));
  if(model){
   const candidates=enemies.filter(reachable),aimed=candidates.reduce((best,e)=>!best||Math.hypot(e.x-mouse.x,e.y-mouse.y)<Math.hypot(best.x-mouse.x,best.y-mouse.y)?e:best,null);
   if(!target||!candidates.includes(target)||(model.stage==='approach'&&aimed&&Math.hypot(aimed.x-mouse.x,aimed.y-mouse.y)<80))target=aimed;
   if(!target){energy=0;strikePower=0;model.active=false;model.trail=[];model.motion=[];model.telegraph=null;model.stage='approach';model.age=0;model.step=0;model.x+=(P.x+48-model.x)*Math.min(1,dt*5);model.y+=(P.y-58-model.y)*Math.min(1,dt*5);return;}
   const budget=dpsBudget();energy=Math.min(budget*balance.swordReserveSeconds,energy+budget*dt);model.update(dt,target,true);
   if(model.active){if(lastStrike!==model.strikeId){lastStrike=model.strikeId;strikePower=Math.min(power(),energy);energy-=strikePower;strikeHits=0;HimikoAngelSceneAudio.play(model.attack?.kind==='thrust'?'draw':'slash',{x:model.x,volume:.6,duration:.6});}
    const contacts=candidates.filter(e=>model.intersects(e,e.r)).sort((a,b)=>a===target?-1:b===target?1:Math.hypot(a.x-model.x,a.y-model.y)-Math.hypot(b.x-model.x,b.y-model.y));
    for(const e of contacts){if(strikeHits>=balance.cleave.length)break;if(hits.get(e)===model.strikeId)continue;hits.set(e,model.strikeId);const amount=strikePower*balance.cleave[strikeHits++];e.hp-=amount*(1-Math.min(1,positive(e.bulletArmor)));e.hit=.16;if(e.hp<=0)kill(e);}
   }
  }
  if(shield){const s=shield;s.previousX=s.x;s.previousY=s.y;s.flash=Math.max(0,s.flash-dt);s.cooldown=Math.max(0,s.cooldown-dt);const max=capacity();if(max!==s.max){s.hp*=max/s.max;s.max=max;}
   if(s.down>0){s.down=Math.max(0,s.down-dt);if(!s.down){s.hp=s.max;HimikoAngelSceneAudio.play('draw',{x:s.x,volume:.5,duration:.7});}rememberShield();return;}
   let incoming=null,best=Infinity;
   for(const b of enemyBullets){const vx=b.vx||0,vy=b.vy||0,v2=vx*vx+vy*vy;if(v2<1||!(b.damage>0))continue;const t=((P.x-b.x)*vx+(P.y-b.y)*vy)/v2;if(t<0||t>1.25)continue;const d=Math.hypot(b.x+vx*t-P.x,b.y+vy*t-P.y);if(d<P.r+(b.r||4)+12&&t<best){incoming=b;best=t;}}
   const angle=incoming?Math.atan2(-incoming.vy,-incoming.vx):Math.atan2(mouse.y-P.y,mouse.x-P.x),tx=P.x+Math.cos(angle)*48,ty=P.y+Math.sin(angle)*40-5,dx=tx-s.x,dy=ty-s.y,k=Math.min(1,balance.shieldSpeed*dt/(Math.hypot(dx,dy)||1));s.x+=dx*k;s.y+=dy*k;rememberShield();
  }
 }
 function interceptShots(){if(!shield||!playing()||shield.down>0||shield.cooldown>0)return;const s=shield;
  for(let i=enemyBullets.length-1;i>=0;i--){const b=enemyBullets[i];if(!(b.damage>0)||!projectilePathHits(b,s))continue;const absorbed=Math.min(s.hp,b.damage);s.hp=Math.max(0,s.hp-absorbed);b.damage-=absorbed;if(b.damage<=1e-8)enemyBullets.splice(i,1);s.flash=.15;s.cooldown=balance.shieldBlockInterval;HimikoAngelSceneAudio.play(s.hp?'clash':'glass',{x:s.x,volume:.5,duration:.45});if(!s.hp)s.down=balance.shieldRebuild;rememberShield();break;}
 }
 const updateBase=update;update=function(dt){tick(dt);return updateBase(dt);};
 const init=chooseMagic;chooseMagic=function(...a){const r=init(...a);owner=null;model=null;shield=null;target=null;return r;};
 globalThis.HimikoAngelRelic=Object.freeze({balance,tick,reset,interceptShots,primaryDps,dpsBudget,power,capacity,sword:()=>model,shield:()=>shield,active:()=>!!P.angelPact&&playing()});
})();
