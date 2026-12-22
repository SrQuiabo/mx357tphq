/* Pure battle controller. The host owns damage, enemies, audio and drawing. */
(function(root){'use strict';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
class TrojanConquest {
 constructor(options={}){this.valid=options.valid||(()=>true);this.random=options.random||Math.random;this.time=0;this.stage=1;this.cells=[];this.events=[];this.cooldown=1.8;this.serial=0;this.safeTime=8;this.ended=false;this.turn=0;
 this.horse={x:options.x||480,y:options.y||180,facing:1,mode:'walk',timer:1.5,age:0,aim:null,kickCd:6};
 this.intro={elapsed:0,duration:options.intro||0};
 this.sludge={pressure:0,cooldown:1.8,serial:0,hazards:[],casting:null,transition:1.6};
 for(let row=0;row<5;row++)for(let col=0;col<6;col++){const c={id:row*6+col,row,col,x:180+col*120,y:125+row*70,state:'free',timer:0,kind:'rook',attack:null,rest:1,damage:0};
 if(!(row===0&&col<2)&&[[-48,-26],[48,-26],[-48,26],[48,26],[0,0]].every(([dx,dy])=>this.valid(c.x+dx,c.y+dy)))this.cells.push(c)}
 }
 emit(kind,data={}){this.events.push({kind,...data})}
 takeEvents(){return this.events.splice(0)}
 setMode(mode,timer){this.horse.mode=mode;this.horse.timer=timer;this.horse.age=0}
 stop(){this.ended=true;this.horse.mode='death';this.horse.age=0;this.sludge.hazards=[];this.sludge.casting=null;for(const c of this.cells){c.state='free';c.attack=null}this.events=[]}
 destroy(id){const c=this.cells.find(c=>c.id===id);if(!c||c.state!=='occupied'||this.ended)return false;c.state='safe';c.timer=this.safeTime;c.attack=null;this.emit('liberate',{cell:c});this.setMode('overload',.65);return true}
 reserve(player){let active=this.cells.filter(c=>c.state==='occupied'||c.state==='growing');if(active.length>=[0,2,4,5][this.stage]||active.some(c=>c.state==='growing'))return false;
 let candidates=this.cells.filter(c=>c.state==='free'&&dist(c,player)>110&&dist(c,this.horse)>75).sort((a,b)=>a.row-b.row||dist(a,player)-dist(b,player));if(!candidates.length)return false;
 let c=candidates[(this.serial++)%Math.min(4,candidates.length)];c.state='growing';c.timer=3;c.kind=this.stage===1?'rook':['rook','bishop','knight'][this.serial%3];this.emit('conquer',{cell:c});return true}
 cancelAttacks(){for(const c of this.cells)c.attack=null}
 updateSludge(dt,player,ratio){const s=this.sludge,h=this.horse;s.pressure=clamp(1-ratio/.33,0,1);h.moving=false;h.sludgeCast=s.casting;
  if(s.transition>0){s.transition=Math.max(0,s.transition-dt);h.mode='sludgeMelt';return}
  for(const a of s.hazards){a.age+=dt;if(a.type==='wave'){a.previousRadius=a.radius;if(a.age>=a.delay)a.radius+=dt*a.speed}}
  s.hazards=s.hazards.filter(a=>a.age<a.duration);
  if(s.casting){const c=s.casting;c.time-=dt;if(c.time<=0){
   if(c.type==='wave'){const count=s.pressure>.7?2:1;for(let i=0;i<count;i++)s.hazards.push({type:'wave',x:c.x,y:c.y,radius:40,previousRadius:40,width:15,age:-i*.6,delay:0,speed:170+s.pressure*35,duration:6.2,id:++s.serial});}
   else s.hazards.push({type:'area',x:c.x,y:c.y,radius:138,age:0,duration:.48,id:++s.serial});
   this.emit('sludgeRelease',{type:c.type,x:c.x,y:c.y});s.casting=null;h.sludgeCast=null;this.setMode(c.type==='wave'?'sludgeWave':'sludgeSlam',.5);s.cooldown=3.4-s.pressure*1.15;
  }return}
  s.cooldown-=dt;h.timer-=dt;if(h.timer>0&&(h.mode==='sludgeWave'||h.mode==='sludgeSlam'))return;
  if(h.mode!=='sludgeRest')this.setMode('sludgeRest',0);
  const dx=player.x-h.x,dy=player.y+31-h.y,len=Math.hypot(dx,dy)||1;if(len>145){const nx=h.x+dx/len*19*dt,ny=h.y+dy/len*19*dt;if(this.valid(nx,ny)){h.x=nx;h.y=ny;h.moving=true}}
  if(s.cooldown<=0){const type=(this.turn++%2===0)?'wave':'area';s.casting={type,x:type==='wave'?h.x:player.x,y:type==='wave'?h.y:player.y+31,time:type==='wave'?1.2:1.45,max:type==='wave'?1.2:1.45};h.sludgeCast=s.casting;this.setMode(type==='wave'?'sludgeWavePrep':'sludgeAreaPrep',s.casting.max);this.emit('sludgePrepare',{type})}
 }
 update(dt,player,ratio=1){if(this.ended)return;dt=clamp(dt,0,.05);this.time+=dt;const h=this.horse;h.age+=dt;h.kickCd-=dt;
 if(this.intro.elapsed<this.intro.duration){this.intro.elapsed=Math.min(this.intro.duration,this.intro.elapsed+dt);h.mode='invocation';h.moving=false;if(this.intro.elapsed>=this.intro.duration){this.setMode('walk',1.4);this.emit('battleStart')}return}
 const stage=ratio<=.33?3:ratio<=.67?2:1;if(stage>this.stage){this.stage=Math.min(stage,this.stage+1);this.cancelAttacks();this.setMode('overload',1.1);this.cooldown=Math.max(this.cooldown,1.1);h.corrupted=true;h.corruptAge=0;if(this.stage===3){h.slime=true;for(const c of this.cells){c.state='free';c.attack=null}}this.emit('stage',{stage:this.stage})}
 if(this.stage===3){this.updateSludge(dt,player,ratio);return}
 const aggressive=this.stage===2;
 for(const c of this.cells){if(c.state==='safe'||c.state==='growing'){c.timer-=dt;if(c.timer<=0){if(c.state==='safe')c.state='free';else{c.state='occupied';c.rest=1.5;c.damage=0;this.emit('spawn',{cell:c})}}}}
 this.cooldown-=dt;h.timer-=dt;
 if(h.mode==='walk'){
  const dx=player.x-h.x,dy=player.y-h.y,len=Math.hypot(dx,dy)||1;if(len>145&&Math.abs(dx)>10)h.facing=dx<0?-1:1;
  h.moving=false;if(len>145){const speed=aggressive?86:54,nx=h.x+dx/len*speed*dt,ny=h.y+dy/len*speed*dt;if(this.valid(nx,ny)){h.x=nx;h.y=ny;h.moving=true}}
  if(len<92&&(player.x-h.x)*h.facing<-15&&h.kickCd<=0&&!this.cells.some(c=>c.attack||c.state==='landing')){h.aim={x:h.x-h.facing*62,y:h.y};h.kickCd=7;this.setMode('kickPrep',.85)}
  else if(h.timer<=0&&!this.cells.some(c=>c.attack||c.state==='landing')){
   if(this.cooldown<=0&&this.reserve(player)){this.cooldown=aggressive?3.6:5.2;this.setMode('plant',1.1)}
   else{h.aim={x:player.x,y:player.y};h.start={x:h.x,y:h.y};h.direction=Math.atan2(player.y-h.y,player.x-h.x);this.setMode('chargePrep',aggressive?.95:1.15)}
  }
 }else if(h.mode==='chargePrep'&&h.timer<=0){this.setMode('charge',.7);this.emit('charge')}
 else if(h.mode==='charge'){
  const speed=aggressive?480:380;let nx=h.x+Math.cos(h.direction)*speed*dt,ny=h.y+Math.sin(h.direction)*speed*dt;if(this.valid(nx,ny)){h.x=nx;h.y=ny}else h.timer=0;
  if(h.timer<=0)this.setMode('recover',aggressive?.95:1.15);
 }else if(h.mode==='kickPrep'&&h.timer<=0){this.emit('kick',{x:h.aim.x,y:h.aim.y,r:48});this.setMode('kick',.3)}
 else if(h.mode!=='walk'&&h.timer<=0)this.setMode('walk',aggressive?.8:1.4);
 let preparing=this.cells.filter(c=>c.attack).length;
 for(const c of this.cells){if(c.state!=='occupied')continue;if(c.attack){const a=c.attack;a.time-=dt;
   if(a.time<=0){c.attack=null;c.rest=c.kind==='knight'?4.8:3.2;preparing--;if(c.kind==='knight')this.emit('jump',{cell:c,from:{x:c.x,y:c.y},to:a.target});else this.emit('fire',{cell:c,angles:a.angles});}
  }else{c.rest-=dt;const cap=this.stage===1?1:2;if(c.rest<=0&&preparing<cap&&h.mode==='walk'){
   if(c.kind==='knight'){const targets=this.cells.filter(t=>t.state==='free'&&!this.cells.some(other=>other.attack?.target?.id===t.id)&&((Math.abs(t.col-c.col)===2&&Math.abs(t.row-c.row)===1)||(Math.abs(t.col-c.col)===1&&Math.abs(t.row-c.row)===2))).sort((a,b)=>dist(a,player)-dist(b,player));if(!targets.length){c.rest=1;continue}c.attack={time:1.35,max:1.35,target:{x:targets[0].x,y:targets[0].y,id:targets[0].id}}}
   else{let angle=c.kind==='rook'?(Math.abs(player.x-c.x)>Math.abs(player.y-c.y)?0:Math.PI/2):((player.x-c.x)*(player.y-c.y)>=0?Math.PI/4:-Math.PI/4);c.attack={time:1.1,max:1.1,angles:[angle,angle+Math.PI]}}
   preparing++;
  }}
 }
 }
}
if(typeof module!=='undefined')module.exports=TrojanConquest;else root.TrojanConquest=TrojanConquest;
})(globalThis);
