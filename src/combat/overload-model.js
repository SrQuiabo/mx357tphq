/* Combat and telegraphs share immutable attack geometry. */
(()=>{'use strict';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
const tuning=[null,
 {rest:1.05,speed:68,warning:{punch:1.05,stomp:1.1,slab:1.35},range:700,crackSpeed:420,crackRadius:32,spread:[0],slabRadius:64,burstRadius:42,bursts:2},
 {rest:.6,speed:84,warning:{punch:.9,stomp:.95,slab:1.15},range:760,crackSpeed:470,crackRadius:36,spread:[-.22,0,.22],slabRadius:70,burstRadius:50,bursts:3},
 {rest:.28,speed:98,warning:{punch:.78,stomp:.82,slab:1.0},range:820,crackSpeed:520,crackRadius:40,spread:[-.32,0,.32],slabRadius:76,burstRadius:56,bursts:4}];
class OverloadModel{
 constructor({x=480,y=290,valid=()=>true}={}){Object.assign(this,{x,y,valid,stage:1,time:0,mode:'rest',age:0,rest:1.05,serial:0,attack:null,arms:[],hazards:[],scars:[],events:[],core:null,ended:false,moving:false,walkDistance:0,facing:1});}
 get tuning(){return tuning[this.stage]}
 emit(kind,data={}){this.events.push({kind,...data})}
 takeEvents(){return this.events.splice(0)}
 socket(side){return globalThis.HimikoOverloadFrames?.socket(this,side)||{x:this.x+side*78*(this.facing||1),y:this.y-102}}
 cancel(){this.attack=null;this.arms=[];this.hazards=[];this.mode='rest';this.age=0;this.rest=this.tuning.rest;this.moving=false}
 setStage(stage){this.stage=stage;this.cancel();this.emit('transform',{stage})}
 begin(kind,player){this.moving=false;if(Math.abs(player.x-this.x)>20)this.facing=Math.sign(player.x-this.x);
  const t=this.tuning,ox=this.x+(kind==='stomp'?45*this.facing:0),oy=this.y-(kind==='stomp'?10:0),angle=Math.atan2(player.y-oy,player.x-ox);
  const targets=[{x:player.x,y:player.y}];if(kind==='slab'&&this.stage>1)for(const side of (this.stage===2?[1]:[-1,1])){const x=player.x+Math.sin(angle)*side*105,y=player.y-Math.cos(angle)*side*105;if(this.valid(x,y))targets.push({x,y})}
  this.mode='prepare';this.age=0;this.attack={kind,age:0,warning:t.warning[kind],x:player.x,y:player.y,ox,oy,angle,released:false,pressure:false,range:t.range,r:t.crackRadius,angles:t.spread.map(v=>angle+v),targets,slabRadius:t.slabRadius};this.emit('prepare',{attack:kind});
 }
 pool(x,y,r=30){if(this.valid(x,y))this.hazards.push({kind:'pool',x,y,r,age:-.55,life:this.stage===3?3.4:1.8,stage:this.stage})}
 pressure(player){const t=this.tuning,angle=Math.atan2(player.y-this.y,player.x-this.x);
  for(let i=0;i<t.bursts;i++){const offset=(i===0?0:(i%2?1:-1)*Math.ceil(i/2)*105),x=player.x+Math.sin(angle)*offset,y=player.y-Math.cos(angle)*offset;
   if(this.valid(x,y))this.hazards.push({kind:'burst',x,y,r:t.burstRadius,age:-(.85+i*.18),warning:.85+i*.18,life:.48,stage:this.stage,impact:false});
  }this.emit('pressure',{stage:this.stage});
 }
 release(){const a=this.attack,t=this.tuning;a.released=true;this.mode=a.kind;this.age=0;this.emit(a.kind,{x:a.ox,y:a.oy,r:a.kind==='stomp'?72:50});
  if(a.kind==='punch')for(const side of [-1,1]){const o=this.socket(side),dx=a.x-o.x,dy=a.y-o.y,len=Math.hypot(dx,dy)||1;this.arms.push({side,age:0,x:o.x,y:o.y,px:o.x,py:o.y,ox:o.x,oy:o.y,tx:o.x+dx/len*Math.min(t.range,len+130),ty:o.y+dy/len*Math.min(t.range,len+130),trail:0,stage:this.stage,r:32+(this.stage-1)*3});}
  if(a.kind==='stomp')for(const angle of a.angles){this.hazards.push({kind:'crack',x:a.ox,y:a.oy,px:a.ox,py:a.oy,ox:a.ox,oy:a.oy,angle,age:0,life:a.range/t.crackSpeed,r:a.r,speed:t.crackSpeed,stage:this.stage,trail:0});this.scars.push({x:a.ox,y:a.oy,angle,age:0,kind:'crack',stage:this.stage,range:a.range,speed:t.crackSpeed,r:a.r});}
  if(a.kind==='slab'){a.targets.forEach((p,i)=>this.hazards.push({kind:'slab',x:this.x,y:this.y,ox:this.x,oy:this.y,tx:p.x,ty:p.y,age:-i*.12,life:.95,r:a.slabRadius,stage:this.stage}));this.scars.push({x:this.x+65,y:this.y+10,age:0,kind:'pit',stage:this.stage});}
 }
 startCore(){if(this.core)return;this.cancel();this.mode='core';this.core={x:this.x,y:this.y-145,age:0,beep:0,locked:false,exploded:false,r:150};this.emit('eject')}
 update(dt,player){if(this.ended)return;dt=clamp(dt,0,.05);this.time+=dt;this.age+=dt;
  if(this.core){const c=this.core;c.age+=dt;c.flash=Math.max(0,(c.flash||0)-dt);c.beep-=dt;if(c.beep<=0&&c.age<6.3){this.emit('beep',{pitch:1+c.age*.18});c.beep=Math.max(.10,.85-c.age*.13)}
   if(c.age>=.22&&c.age<5){const dx=player.x-c.x,dy=player.y-c.y,len=Math.hypot(dx,dy)||1,speed=Math.min(150,Math.max(65,(player.speed||200)*.65));if(len>5){const nx=c.x+dx/len*speed*dt,ny=c.y+dy/len*speed*dt;if(this.valid(nx,ny)){c.x=nx;c.y=ny}}}
   else if(c.age>=5&&!c.locked){c.locked=true;this.emit('lock')}
   if(c.age>=6.3&&!c.exploded){c.exploded=true;this.emit('explode',{x:c.x,y:c.y,r:c.r})}
   if(c.age>=7.2){this.ended=true;this.emit('defeated')}return;
  }
  this.scars.forEach(s=>s.age+=dt);this.scars=this.scars.filter(s=>s.age<12).slice(-18);
  for(const arm of this.arms){arm.age+=dt;arm.px=arm.x;arm.py=arm.y;const t=arm.age<.95?clamp(arm.age/.8):clamp((arm.age-.95)/.85),o=this.socket(arm.side);arm.x=arm.age<.95?mix(arm.ox,arm.tx,t):mix(arm.tx,o.x,t);arm.y=arm.age<.95?mix(arm.oy,arm.ty,t):mix(arm.ty,o.y,t);arm.trail+=dt;if(this.stage>1&&arm.trail>.24){arm.trail=0;this.pool(arm.x,arm.y,26)}}
  this.arms=this.arms.filter(a=>a.age<1.8);
  for(const h of [...this.hazards]){h.age+=dt;
   if(h.kind==='crack'){h.px=h.x;h.py=h.y;h.x+=Math.cos(h.angle)*h.speed*dt;h.y+=Math.sin(h.angle)*h.speed*dt;if(!this.valid(h.x,h.y))h.age=h.life;h.trail+=dt;if(h.trail>.2){h.trail=0;if(h.stage>1)this.pool(h.x,h.y,30);this.emit('chip',{x:h.x,y:h.y})}}
   if(h.kind==='slab'){const t=clamp(h.age/h.life);h.x=mix(h.ox,h.tx,t);h.y=mix(h.oy,h.ty,t);if(t>=1&&!h.impact){h.impact=true;this.emit('slam',{x:h.tx,y:h.ty,r:h.r,source:'slab'});this.scars.push({kind:'impact',x:h.tx,y:h.ty,r:h.r*.85,age:0,stage:h.stage});if(h.stage>1)this.pool(h.tx,h.ty,h.r*.8)}}
   if(h.kind==='burst'&&h.age>=0&&!h.impact){h.impact=true;this.emit('slam',{x:h.x,y:h.y,r:h.r,source:'burst'});this.scars.push({kind:'impact',x:h.x,y:h.y,r:h.r*.7,age:0,stage:h.stage});if(h.stage>1)this.pool(h.x,h.y,h.r*.75)}
  }
  this.hazards=this.hazards.filter(h=>h.age<h.life).slice(-96);
  if(this.attack){const a=this.attack;a.age+=dt;if(!a.released&&a.age>=a.warning)this.release();const elapsed=a.age-a.warning;
   if(a.released&&!a.pressure&&elapsed>=.55){a.pressure=true;this.pressure(player)}
   const recovery=a.kind==='punch'?1.88:a.kind==='slab'?1.25:.85;
   if(a.released&&elapsed>recovery&&!this.arms.length){this.attack=null;this.mode='rest';this.age=0;this.rest=this.tuning.rest;this.emit('recover')}return;
  }
  this.rest-=dt;const dx=player.x-this.x,dy=player.y-this.y,len=Math.hypot(dx,dy)||1,speed=this.tuning.speed;
  const orbit=this.serial%2?1:-1,ux=len>200?dx/len:len<125?-dx/len:-dy/len*orbit,uy=len>200?dy/len:len<125?-dy/len:dx/len*orbit;
  this.moving=false;for(const [vx,vy]of [[ux,uy],[ux,0],[0,uy]]){const nx=this.x+vx*speed*dt,ny=this.y+vy*speed*dt;if(Math.hypot(nx-this.x,ny-this.y)>.01&&this.valid(nx,ny)){this.walkDistance+=Math.hypot(nx-this.x,ny-this.y);this.x=nx;this.y=ny;this.moving=true;if(Math.abs(vx)>.15)this.facing=Math.sign(vx);break}}
  if(this.rest<=0)this.begin(['punch','stomp','slab'][this.serial++%3],player);
 }
}
 globalThis.HimikoOverloadModel=OverloadModel;if(typeof module!=='undefined')module.exports=OverloadModel;
})();
