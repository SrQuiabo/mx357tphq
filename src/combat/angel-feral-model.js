/* The fallen angel hunts with its body. All committed targets remain dodgeable. */
(()=>{'use strict';
const Base=globalThis.HimikoAngelSovereignModel||(typeof require==='function'?require('./angel-sovereign-model'):null),clamp=t=>Math.max(0,Math.min(1,t)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>{t=clamp(t);return t*t*(3-2*t)};
const deck=['rend','pounce','hunt','roar','rake','ambush','devour'];
const labels={rend:'DILACERAR',pounce:'BOTES EM CADEIA',hunt:'CAÇADA RAIVOSA',roar:'RUGIDO DA QUEDA',rake:'RASGAR O CHÃO',ambush:'SALTO DE FLANCO',devour:'MANDÍBULAS VORAZES'};
class Feral extends Base{
 constructor(options={}){super(options);this.rest=.3;this.action='berserk-run';this.rage=0;this.leap=null;this.scars=[];this.motionTime=0;this.intro=0;this.landedAge=10;}
 begin(kind,p){const target=this.target(p);this.facing=p.x>=this.x?1:-1;this.attack={kind,age:0,step:0,next:0,target,origin:{x:this.x,y:this.y},fired:false};this.action='frenzy';this.frame=0;this.events.push({kind:'prepare',attack:kind});}
 claw(p,{warning=.32,side=1,r=125,wide=1.18,bite=false}={}){const angle=Math.atan2(p.y-this.y,p.x-this.x);this.hazard({kind:bite?'bite':'claw',x:this.x,y:this.y,angle,side,spread:bite?.43:wide,r:bite?105:r,warning,life:.18,power:bite?1.02:.75});}
 leapTo(p,{warning=.37,duration=.23,height=65,stop=34,max=340}={}){const a=this.attack,target=this.target(p),angle=Math.atan2(target.y-this.y,target.x-this.x),distance=Math.max(0,Math.min(max,Math.hypot(target.x-this.x,target.y-this.y)-stop));let end={x:this.x+Math.cos(angle)*distance,y:this.y+Math.sin(angle)*distance};if(!this.valid(end.x,end.y))end=target;
  this.leap={age:0,warning,duration,height,from:{x:this.x,y:this.y},to:end};this.facing=end.x>=this.x?1:-1;
  this.hazard({kind:'landing',x:end.x,y:end.y,r:59,warning:warning+duration,life:.2,power:.85});
  a.target=target;
 }
 tickLeap(dt){const l=this.leap;if(!l)return;l.age+=dt;this.action='pounce';if(l.age<l.warning){this.frame=0;return;}const t=clamp((l.age-l.warning)/l.duration);this.moveTo(mix(l.from.x,l.to.x,ease(t)),mix(l.from.y,l.to.y,ease(t)));this.lift=Math.sin(t*Math.PI)*l.height;this.frame=t<.25?1:t<.8?2:3;
  if(t===1){this.leap=null;this.lift=0;this.frame=3;this.landedAge=0;this.scars.push({x:this.x,y:this.y,age:0,angle:Math.atan2(l.to.y-l.from.y,l.to.x-l.from.x)});this.events.push({kind:'land'});if(this.attack?.kind==='devour')this.claw(this.attack.target,{warning:.16,bite:true});}
 }
 update(dt,p,hpRatio=.33){if(this.done)return;dt=Math.max(0,Math.min(.05,dt));this.rage=clamp(1-hpRatio/.33);const tempo=1+this.rage*.16,clock=dt*tempo;this.time+=dt;this.motionTime+=clock;this.landedAge+=clock;for(const s of this.scars)s.age+=dt;this.scars=this.scars.filter(s=>s.age<2.2);
  for(const h of this.hazards)h.age+=clock;this.hazards=this.hazards.filter(h=>h.age<h.warning+h.life);
  if(!this.attack){this.rest-=clock;this.action='berserk-run';this.frame=Math.floor(this.motionTime*11)%6;this.facing=p.x>=this.x?1:-1;const d=Math.hypot(p.x-this.x,p.y-this.y);if(d>72){const k=Math.min(d-72,dt*(225+this.rage*35))/d;this.moveTo(this.x+(p.x-this.x)*k,this.y+(p.y-this.y)*k);}if(this.rest<=0)this.begin(deck[this.index++%deck.length],p);return;}
  const a=this.attack;a.age+=clock;this.tickLeap(clock);const t=a.age;let end=2.2;
  if(a.kind==='rend'){
   end=2.35;if(!a.started){a.started=true;if(Math.hypot(p.x-this.x,p.y-this.y)>110){this.leapTo(p,{warning:.3,height:25});a.next=.57;end=2.8;a.extended=true;}}
   if(a.extended)end=2.9;
   if(t>=a.next&&a.step<4&&!this.leap){this.claw(p,{warning:a.step?.26:.36,side:a.step%2?-1:1,bite:a.step===3,r:138});this.frame=a.step%2?2:0;a.step++;a.next=t+.45;}
  }else if(a.kind==='pounce'){
   end=2.35;if(t>=a.next&&a.step<2){this.leapTo(p,{warning:a.step?.31:.44,height:a.step?82:65});a.step++;a.next=t+.87;}if(t>1.68&&!a.fired&&!this.leap){a.fired=true;this.claw(p,{warning:.27,bite:true});}
  }else if(a.kind==='hunt'){
   end=2.65;if(t>=a.next&&a.step<3){const angle=Math.atan2(p.y-this.y,p.x-this.x),side=a.step%2?-1:1,target={x:p.x+Math.cos(angle+Math.PI/2)*side*36,y:p.y+Math.sin(angle+Math.PI/2)*side*36};this.leapTo(target,{warning:a.step?.26:.4,height:12,stop:0,duration:.2});a.step++;a.next=t+.67;}if(t>2&&!a.fired){a.fired=true;this.claw(p,{warning:.28,r:148,wide:1.5});}
  }else if(a.kind==='roar'){
   end=2.25;this.action='roar';this.frame=t<.25?0:t<.55?1:t<.95?2:t<1.2?3:4;
   if(!a.step){this.hazard({kind:'roar',x:this.x,y:this.y,r:205,warning:.65,life:.58,power:.65});a.step=1;}
   if(t>=1.12&&!a.fired){a.fired=true;this.leapTo(p,{warning:.32,height:36});}
   if(this.leap){this.action='pounce';this.frame=this.leap.age<this.leap.warning?0:2;}
  }else if(a.kind==='rake'){
   end=1.8;this.action='roar';this.frame=t<.35?1:t<.65?3:4;if(!a.fired){a.fired=true;const angle=Math.atan2(p.y-this.y,p.x-this.x);for(let ray=-1;ray<=1;ray++)for(let n=1;n<=4;n++){const z=angle+ray*.3;const x=this.x+Math.cos(z)*n*65,y=this.y+Math.sin(z)*n*65;if(this.valid(x,y))this.hazard({kind:'rend',x,y,r:30,angle:z,warning:.53+n*.11,life:.3,power:.67});}}
  }else if(a.kind==='ambush'){
   end=2.2;if(!a.step){const angle=Math.atan2(p.y-this.y,p.x-this.x);let target={x:p.x+Math.cos(angle+Math.PI/2)*90,y:p.y+Math.sin(angle+Math.PI/2)*90};if(!this.valid(target.x,target.y))target=this.target(p);this.leapTo(target,{warning:.38,stop:0,height:92});a.step=1;}
   if(t>.75&&a.step===1){this.claw(p,{warning:.27,side:1,r:152});a.step=2;}if(t>1.22&&a.step===2){this.claw(p,{warning:.27,side:-1,r:152});a.step=3;}
  }else if(a.kind==='devour'){
   end=2.15;if(t>=a.next&&a.step<2){this.leapTo(p,{warning:a.step?.27:.35,height:12,stop:45,duration:.16});a.step++;a.next=t+.64;}if(t>1.48&&!a.fired&&!this.leap){a.fired=true;this.claw(p,{warning:.28,r:150,wide:1.5,side:-1});}this.action=this.leap?'pounce':'frenzy';if(!this.leap)this.frame=t>1.55?4:0;
  }
  if(!this.leap&&this.action==='pounce')this.frame=this.landedAge<.12?3:this.landedAge<.24?4:5;if(!this.leap){const hit=this.hazards.findLast(h=>h.kind==='claw'||h.kind==='bite');if(hit&&hit.age<hit.warning+hit.life){this.action='frenzy';this.frame=hit.kind==='bite'?(hit.age<hit.warning?3:4):(hit.side>0?(hit.age<hit.warning?0:1):(hit.age<hit.warning?2:3));}}
  if(t>=end){this.attack=null;this.leap=null;this.lift=0;this.rest=.1;this.frame=5;}
 }
 hits(h,p,r=14){if(h.kind==='claw'||h.kind==='bite')return super.hits({...h,kind:'arc'},p,r);if(h.kind==='roar')return super.hits({...h,kind:'ring'},p,r);return super.hits(h,p,r);}
 stop(){super.stop();this.leap=null;this.scars=[];}
}
Feral.deck=deck;Feral.labels=labels;globalThis.HimikoAngelFeralModel=Feral;if(typeof module!=='undefined')module.exports=Feral;
})();
