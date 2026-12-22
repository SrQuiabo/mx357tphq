/* Continuous sword choreography: readable preparation, accelerating cuts, follow-through. */
(()=>{'use strict';
const clamp=t=>Math.max(0,Math.min(1,t)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t);return t*t*t*(t*(t*6-15)+10)},turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const PATTERNS=[['slash','backhand'],['thrust'],['rising','cleave'],['slash','thrust','backhand'],['cleave','thrust']];
const LABELS={slash:'CORTE DIAGONAL',backhand:'CORTE REVERSO',rising:'CORTE ASCENDENTE',cleave:'GUILHOTINA',thrust:'ESTOCADA'};
class AngelSword{
 constructor(x,y){Object.assign(this,{x,y,angle:Math.PI/2,vx:0,vy:0,av:0,active:false,stage:'approach',age:0,patternIndex:0,step:0,strikeId:0,trail:[],motion:[],trailClock:0});this.previous={x,y,angle:this.angle};}
 start(player){
  this.pattern=PATTERNS[this.patternIndex%PATTERNS.length];const kind=this.pattern[this.step],base=Math.atan2(player.y-this.y,player.x-this.x);
  const a={kind,label:LABELS[kind],target:{x:player.x,y:player.y},warning:this.step?.43:.63,duration:kind==='thrust'?.26:kind==='cleave'?.38:.34,from:{x:this.x,y:this.y,angle:this.angle},side:1};
  if(kind==='thrust'||kind==='cleave'){
   a.base=kind==='cleave'?Math.PI/2:base;a.origin={x:player.x-Math.cos(a.base)*(kind==='cleave'?143:130),y:player.y-Math.sin(a.base)*(kind==='cleave'?143:130)};a.end={x:player.x+Math.cos(a.base)*48,y:player.y+Math.sin(a.base)*48};a.shape='line';
  }else{
   const config={slash:[-76,26,-.33,1,1.2],backhand:[76,12,Math.PI+.16,-1,1.25],rising:[-34,75,-1.14,1,1.38]}[kind];
   a.pivot={x:player.x+config[0],y:player.y+config[1]};a.base=config[2];a.side=config[3];a.a0=a.base-a.side*config[4];a.a1=a.base+a.side*config[4];a.shape='arc';
  }
  this.av=0;this.attack=a;this.stage='windup';this.age=0;this.strikeId++;this.telegraph={...a,progress:0,ordinal:this.step+1,total:this.pattern.length};
 }
 at(progress){const a=this.attack,p=clamp(progress);if(a.shape==='arc'){const angle=mix(a.a0,a.a1,p),advance=Math.sin(p*Math.PI)*14;return{x:a.pivot.x+Math.cos(angle)*48+Math.cos(a.base)*advance,y:a.pivot.y+Math.sin(angle)*48+Math.sin(a.base)*advance,angle};}
  return{x:mix(a.origin.x,a.end.x,p),y:mix(a.origin.y,a.end.y,p),angle:a.base+(a.kind==='cleave'?mix(-.48,.16,p):0)};
 }
 place(p){this.x=p.x;this.y=p.y;this.angle+=turn(this.angle,p.angle);}
 tick(dt,player){this.age+=dt;
  if(this.stage==='approach'){
   const radial=Math.atan2(this.y-player.y,this.x-player.x),flank=radial+(this.patternIndex%2?-.22:.22),tx=player.x+Math.cos(flank)*112,ty=player.y+Math.sin(flank)*112;
   this.vx+=(tx-this.x)*32*dt-this.vx*11*dt;this.vy+=(ty-this.y)*32*dt-this.vy*11*dt;const speed=Math.hypot(this.vx,this.vy);if(speed>420){this.vx*=420/speed;this.vy*=420/speed;}this.x+=this.vx*dt;this.y+=this.vy*dt;this.av+=turn(this.angle,Math.atan2(player.y-this.y,player.x-this.x))*45*dt-this.av*12*dt;this.av=Math.max(-8,Math.min(8,this.av));this.angle+=this.av*dt;
   if(this.age>=.36&&Math.hypot(tx-this.x,ty-this.y)<30)this.start(player);
  }else if(this.stage==='windup'){
   const a=this.attack,t=clamp(this.age/a.warning),p=smooth(Math.min(1,t/.86)),end=this.at(0),dx=end.x-a.from.x,dy=end.y-a.from.y,length=Math.hypot(dx,dy)||1,bend=Math.sin(p*Math.PI)*Math.min(24,length*.14)*a.side;
   this.x=mix(a.from.x,end.x,p)-dy/length*bend;this.y=mix(a.from.y,end.y,p)+dx/length*bend;this.angle=a.from.angle+turn(a.from.angle,end.angle)*p;this.telegraph.progress=t;
   if(t===1){this.place(end);this.stage='strike';this.age=0;this.telegraph=null;}
  }else if(this.stage==='strike'){
   this.place(this.at(smooth(this.age/this.attack.duration)));this.active=true;
   if(this.age>=this.attack.duration){this.stage='recover';this.age=0;this.follow={x:this.x,y:this.y,angle:this.angle};}
  }else if(this.stage==='recover'){
   const a=this.attack,p=smooth(this.age/.19),f=this.follow,dir=a.shape==='arc'?f.angle+a.side*Math.PI/2:a.base;this.place({x:f.x+Math.cos(dir)*12*p,y:f.y+Math.sin(dir)*12*p,angle:f.angle+(a.shape==='arc'?a.side*.13:0)*p});
   if(this.age>=.19){this.vx=this.vy=this.av=0;this.step++;if(this.step<this.pattern.length)this.start(player);else{this.step=0;this.patternIndex++;this.stage='approach';this.age=0;}}
  }
 }
 update(dt,player,enabled){this.previous={x:this.x,y:this.y,angle:this.angle};this.motion=[];this.active=false;for(const f of this.trail)f.age+=dt;this.trail=this.trail.filter(f=>f.age<.16);
  if(!enabled){this.stage='suspended';this.telegraph=null;this.vx=this.vy=this.av=0;return;}
  if(this.stage==='suspended'){this.stage='approach';this.age=0;this.step=0;}
  const steps=Math.max(1,Math.ceil(dt*120)),h=dt/steps;
  for(let i=0;i<steps;i++){const before={x:this.x,y:this.y,angle:this.angle};this.active=false;this.tick(h,player);if(this.active){this.motion.push({from:before,to:{x:this.x,y:this.y,angle:this.angle}});this.trailClock+=h;if(this.trailClock>=1/120){this.trailClock=0;this.trail.push({x:this.x,y:this.y,angle:this.angle,age:(steps-i-1)*h,id:this.strikeId});}}}
  this.active=this.motion.length>0;this.trail=this.trail.slice(-24);
 }
 // Collision follows the exact substep paths used by the animation, including rotation.
 intersects(player,radius){if(!this.active)return false;for(const segment of this.motion){const p=segment.from,q=segment.to,da=turn(p.angle,q.angle),steps=Math.max(1,Math.ceil(Math.hypot(q.x-p.x,q.y-p.y)/8+Math.abs(da)/.09));
   for(let i=0;i<=steps;i++){const t=i/steps,a=p.angle+da*t,cx=mix(p.x,q.x,t),cy=mix(p.y,q.y,t),ux=Math.cos(a),uy=Math.sin(a),along=Math.max(-23,Math.min(62,(player.x-cx)*ux+(player.y-cy)*uy));if(Math.hypot(player.x-cx-ux*along,player.y-cy-uy*along)<radius+9)return true;}}
  return false;
 }
}
globalThis.HimikoAngelSword=AngelSword;if(typeof module!=='undefined')module.exports=AngelSword;
})();
