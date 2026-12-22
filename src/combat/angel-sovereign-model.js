/* Phase two: armed pursuit, committed attacks and visible recovery windows. */
(()=>{'use strict';
const clamp=t=>Math.max(0,Math.min(1,t)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>{t=clamp(t);return t*t*(3-2*t)},TAU=Math.PI*2;
const deck=['verdict','bash','feathers','pursuit','seals','dive'];
const labels={verdict:'VEREDITO · TRÊS CORTES',bash:'QUEBRA DE DEFESA',feathers:'PENAS EXECUTORAS',pursuit:'CAÇADA CELESTIAL',seals:'ACESSO NEGADO',dive:'EXPURGO CELESTIAL'};
class Sovereign{
 constructor({x=480,y=345,valid=()=>true}={}){Object.assign(this,{x,y,valid,time:0,rest:.5,index:0,attack:null,hazards:[],events:[],serial:0,frame:0,action:'sovereign-combo',lift:0,hidden:false,facing:1,done:false});}
 moveTo(x,y){if(this.valid(x,y)){this.x=x;this.y=y;return;}if(this.valid(x,this.y))this.x=x;if(this.valid(this.x,y))this.y=y;}
 target(p){if(this.valid(p.x,p.y))return{x:p.x,y:p.y};return{x:this.x,y:this.y};}
 begin(kind,p){this.facing=p.x>=this.x?1:-1;const target=this.target(p);this.attack={kind,age:0,step:0,next:0,target,origin:{x:this.x,y:this.y},fired:false};this.action=kind==='dive'?'sovereign-dive':'sovereign-combo';this.frame=0;this.events.push({kind:'prepare',attack:kind});}
 hazard(h){this.hazards.push({id:++this.serial,age:0,hit:false,...h});}
 cut(p,{warning=.4,side=1,wide=1.2,radius=132}={}){const a=Math.atan2(p.y-this.y,p.x-this.x);this.hazard({kind:'arc',x:this.x,y:this.y,angle:a,side,spread:wide,r:radius,warning,life:.25,power:.78});}
 rush(p,warning=.46){const a=this.attack;a.target=this.target(p);a.from={x:this.x,y:this.y};const angle=Math.atan2(a.target.y-this.y,a.target.x-this.x),d=Math.max(0,Math.hypot(a.target.x-this.x,a.target.y-this.y)-48);a.to={x:this.x+Math.cos(angle)*Math.min(d,330),y:this.y+Math.sin(angle)*Math.min(d,330)};a.rushAge=0;a.rushWarning=warning;a.rushHit=false;this.hazard({kind:'lane',x:a.from.x,y:a.from.y,tx:a.to.x,ty:a.to.y,r:34,warning,life:.25,power:.85});}
 tickRush(dt){const a=this.attack;if(a.rushAge===undefined)return;a.rushAge+=dt;const t=clamp((a.rushAge-a.rushWarning)/.25);if(t>0){this.moveTo(mix(a.from.x,a.to.x,ease(t)),mix(a.from.y,a.to.y,ease(t)));this.frame=2;}if(t===1)a.rushAge=undefined;}
 update(dt,p){if(this.done)return;dt=Math.max(0,Math.min(.05,dt));this.time+=dt;if(!this.attack)this.facing=p.x>=this.x?1:-1;
  for(const h of this.hazards){h.age+=dt;if(h.kind==='bolt'&&h.age>=h.warning){h.px=h.x;h.py=h.y;h.x+=h.vx*dt;h.y+=h.vy*dt;}}this.hazards=this.hazards.filter(h=>h.age<h.warning+h.life);
  if(!this.attack){this.rest-=dt;const d=Math.hypot(p.x-this.x,p.y-this.y);if(d>98){const k=Math.min(d-98,dt*155)/d;this.moveTo(this.x+(p.x-this.x)*k,this.y+(p.y-this.y)*k);}this.frame=Math.floor(this.time*5)%2;this.action='sovereign-combo';if(this.rest<=0)this.begin(deck[this.index++%deck.length],p);return;}
  const a=this.attack;a.age+=dt;this.tickRush(dt);const t=a.age;let end=3;
  if(a.kind==='verdict'){
   end=2.8;if(!a.approached){a.approached=true;if(Math.hypot(p.x-this.x,p.y-this.y)>115){this.rush(p,.35);a.next=.65;}}if(t>=a.next&&a.step<3){this.cut(p,{warning:a.step?.3:.48,side:a.step%2?-1:1,wide:a.step===2?1.65:1.1,radius:a.step===2?150:130});this.frame=a.step%2?3:0;a.step++;a.next=t+.56;}else if(t>a.next-.25)this.frame=4;
  }else if(a.kind==='bash'){
   end=1.85;if(!a.step){this.rush(p,.5);a.step=1;this.frame=1;}if(t>.85&&a.step===1){this.cut(p,{warning:.33,side:-1,radius:145,wide:1.45});a.step=2;this.frame=3;}if(t>1.18)this.frame=4;
  }else if(a.kind==='pursuit'){
   end=2.5;if(t>=a.next&&a.step<2){this.rush(p,a.step?.36:.46);a.step++;a.next=t+.9;this.frame=3;}if(t>1.72&&!a.fired){a.fired=true;this.cut(p,{warning:.3,radius:152,side:1});}if(t>2.03)this.frame=4;
  }else if(a.kind==='feathers'){
   end=2.4;if(t>=a.next&&a.step<3){const aim=Math.atan2(p.y-this.y,p.x-this.x);for(let i=-2;i<=2;i++){const z=aim+i*.18;this.hazard({kind:'bolt',x:this.x,y:this.y-20,px:this.x,py:this.y-20,vx:Math.cos(z)*330,vy:Math.sin(z)*330,angle:z,r:8,warning:a.step?.32:.5,life:1.35,power:.58});}a.step++;a.next=t+.64;this.frame=3;}if(t>a.next-.25)this.frame=4;
  }else if(a.kind==='seals'){
   end=2.5;if(t>=a.next&&a.step<3){const target=this.target(p);this.hazard({kind:'seal',x:target.x,y:target.y,r:65,warning:.72,life:.3,power:.85});a.step++;a.next=t+.48;this.frame=1;}if(t>1.5)this.frame=4;
  }else if(a.kind==='dive'){
   end=3.05;this.action='sovereign-dive';this.frame=t<.35?0:t<.72?1:t<1.6?2:t<1.84?3:t<2.17?4:5;
   if(t<.72)this.lift=ease((t-.35)/.37)*650;
   this.hidden=t>=.72&&t<1.6;
   if(t>=.72&&t<1.15)a.target=this.target(p);
   if(t>=1.15&&!a.fired){a.fired=true;this.hazard({kind:'impact',x:a.target.x,y:a.target.y,r:86,warning:.69,life:.26,power:1.1});}
   if(t>=1.6&&t<1.84){const u=ease((t-1.6)/.24);this.moveTo(mix(a.origin.x,a.target.x,u),mix(a.origin.y,a.target.y,u));this.lift=650*(1-u);}
   if(t>=1.84){this.lift=0;this.moveTo(a.target.x,a.target.y);if(!a.landed){a.landed=true;this.events.push({kind:'impact'});this.hazard({kind:'ring',x:this.x,y:this.y,r:175,warning:.25,life:.55,power:.72});}}
  }
  if(a.kind!=='dive'){const cut=this.hazards.findLast(h=>h.kind==='arc');if(cut&&cut.age<cut.warning+cut.life)this.frame=cut.age<cut.warning?3:4;else if(a.rushAge!==undefined)this.frame=a.rushAge<a.rushWarning?1:2;}if(t>=end){this.attack=null;this.lift=0;this.hidden=false;this.rest=.22;this.frame=5;}
 }
 get airborne(){return this.attack?.kind==='dive'&&this.attack.age>=.35&&this.attack.age<1.84;}
 hits(h,p,r=14){if(h.hit||h.age<h.warning||h.age>=h.warning+h.life)return false;const d=Math.hypot(p.x-h.x,p.y-h.y);
  if(h.kind==='arc'){const a=Math.atan2(p.y-h.y,p.x-h.x),delta=Math.abs(Math.atan2(Math.sin(a-h.angle),Math.cos(a-h.angle)));return d<h.r+r&&delta<h.spread+Math.asin(Math.min(1,r/Math.max(r,d)));}
  if(h.kind==='lane'||h.kind==='bolt'){const ax=h.kind==='lane'?h.x:h.px,ay=h.kind==='lane'?h.y:h.py,bx=h.kind==='lane'?h.tx:h.x,by=h.kind==='lane'?h.ty:h.y,dx=bx-ax,dy=by-ay,t=clamp(((p.x-ax)*dx+(p.y-ay)*dy)/(dx*dx+dy*dy||1));return Math.hypot(p.x-ax-dx*t,p.y-ay-dy*t)<h.r+r;}
  if(h.kind==='ring'){const radius=(h.age-h.warning)/h.life*h.r,previous=Math.max(0,(h.age-h.warning-.05)/h.life*h.r);return d>=previous-12-r&&d<=radius+12+r;}
  return d<h.r+r;
 }
 stop(){this.done=true;this.hazards=[];this.attack=null;this.hidden=false;this.lift=0;}
}
Sovereign.deck=deck;Sovereign.labels=labels;globalThis.HimikoAngelSovereignModel=Sovereign;if(typeof module!=='undefined')module.exports=Sovereign;
})();
