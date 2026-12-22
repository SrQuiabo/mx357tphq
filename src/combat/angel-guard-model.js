/* Phase one: independent guardian, finite damage windows, no timed HP loss. */
(()=>{'use strict';
const Sword=globalThis.HimikoAngelSword||(typeof require==='function'?require('./angel-sword-model'):null);
class AngelGuardModel{
 constructor({max=900,x=480,y=330}={}){Object.assign(this,{max,x,y,time:0,mode:'guard',age:0,shieldMax:max*.065,shieldHP:max*.065,damage:0,windowDamage:0,cycles:0,breaks:0,windowCounted:false,done:false,events:[]});this.shield={x:x+110,y:y-45};this.sword=new Sword(x-115,y-90);}
 get hp(){return this.max-this.damage}
 get quota(){return this.max*.33}
 get remaining(){return Math.max(0,this.quota-this.damage)}
 hitShield(amount){if(this.mode!=='guard'||!(amount>0)||!Number.isFinite(amount))return 0;const loss=Math.min(amount,this.shieldHP);this.shieldHP-=loss;if(this.shieldHP<=.000001){this.shieldHP=0;this.mode='fall';this.age=0;this.breaks++;this.sword.active=false;this.events.push('break')}return loss;}
 hitBody(amount){if(this.mode!=='open'||!(amount>0)||!Number.isFinite(amount))return 0;const loss=Math.max(0,Math.min(amount,this.quota/3-this.windowDamage,this.remaining));if(loss>0){this.damage+=loss;this.windowDamage+=loss;if(!this.windowCounted){this.cycles++;this.windowCounted=true;this.events.push('wound')}}return loss;}
 updateShield(dt,shots){const s=this.shield;s.previous={x:s.x,y:s.y};s.target=null;if(this.mode!=='guard')return;
  let best=null;for(const b of shots){if(!(b.life>0)||b.hitEnemies?.has?.(this.owner))continue;const dx=b.x-this.x,dy=b.y-(this.y-100),speed2=b.vx*b.vx+b.vy*b.vy;if(!(speed2>1))continue;const dot=dx*b.vx+dy*b.vy,t=-dot/speed2,miss2=dx*dx+dy*dy-dot*dot/speed2,r=46+(b.r||0);if(t<0||t>1.5||t>b.life||miss2>r*r)continue;const arrival=t-Math.sqrt(Math.max(0,r*r-miss2)/speed2);if(!best||arrival<best.arrival){const intercept=Math.max(0,t-Math.sqrt(Math.max(0,10000-miss2)/speed2));best={x:b.x+b.vx*intercept,y:b.y+b.vy*intercept,arrival,shot:b};}}
  if(best){s.target=best;const dx=best.x-s.x,dy=best.y-s.y,d=Math.hypot(dx,dy),travel=Math.min(d,dt*1000);if(d){s.x+=dx/d*travel;s.y+=dy/d*travel;}}
 }
 update(dt,player,shots=[]){dt=Math.max(0,Math.min(.05,dt));this.time+=dt;this.age+=dt;this.updateShield(dt,shots);this.sword.update(dt,player,this.mode==='guard');
  if(this.mode!=='guard'){
   if(this.mode==='fall'&&this.age>=.42){this.mode='open';this.age=0;this.windowDamage=0;this.windowCounted=false;this.events.push('open')}
   else if(this.mode==='open'&&(this.age>=4.2||(this.windowDamage>=this.quota/3-1e-7&&this.age>=1.3))){this.mode=this.cycles>=3&&this.remaining<1e-6?'release':'reform';this.age=0;this.events.push(this.mode)}
   else if(this.mode==='reform'&&this.age>=.85){this.mode='guard';this.age=0;this.shieldHP=this.shieldMax;this.events.push('guard')}
   else if(this.mode==='release'&&this.age>=1.1){this.done=true;this.mode='done';this.events.push('phase2')}
  }
 }
 takeEvents(){return this.events.splice(0)}
}
globalThis.HimikoAngelGuardModel=AngelGuardModel;if(typeof module!=='undefined')module.exports=AngelGuardModel;
})();
