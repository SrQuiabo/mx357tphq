/* Five-head Teju/Jagua adaptation. Unity curves stay in local Y-up units;
 * only the room anchor and the original artwork change in the renderer. */
(()=>{'use strict';
 const clips=globalThis.HimikoHydraClips,transitions=globalThis.HimikoHydraTransitions,scale=32,INTRO_DURATION=7.3,PAW_PLANT_SECONDS=1.55,PAW_STAGGER_SECONDS=.5,HEAD_RISE_SECONDS=5,clamp=t=>Math.max(0,Math.min(1,t));
 const lerp=(a,b,t)=>a+(b-a)*t,tend=(a,b,dt)=>lerp(a,b,1-Math.pow(.95,dt*60));
 const smooth=t=>{t=clamp(t);return t*t*(3-2*t)},HEAD_RISE_DELAY=PAW_PLANT_SECONDS+PAW_STAGGER_SECONDS,headEntry=intro=>smooth((INTRO_DURATION-intro-HEAD_RISE_DELAY)/HEAD_RISE_SECONDS),pawEntry=(intro,delay=0)=>smooth((INTRO_DURATION-intro-delay)/PAW_PLANT_SECONDS);
 const defaultLayout=Object.freeze({"x":492,"y":315,"size":1.91,"cameraDistance":1.6,"platformX":0,"platformY":217});
 const layoutRevision=1;
 function normalizeLayout(value={}){value=value&&typeof value==='object'?value:{};const legacy=['x','y','size','cameraDistance'].every(key=>Object.hasOwn(value,key)),result={};for(const [key,min,max] of[['x',-240,1200],['y',-100,640],['size',.35,2],['cameraDistance',.6,1.7],['platformX',-360,360],['platformY',-240,240]]){const n=typeof value[key]==='number'?value[key]:NaN;result[key]=Number.isFinite(n)?Math.round(Math.max(min,Math.min(max,n))*1000)/1000:legacy&&key.startsWith('platform')?0:defaultLayout[key]}return result}
 function sample(keys,time){if(!keys.length)return 0;let key=keys[0];for(const k of keys){if(k[0]>time)break;key=k}const t=Math.max(0,time-key[0]);return ((key[1]*t+key[2])*t+key[3])*t+key[4]}
 function animation(name,time){const c=clips[name],q={root:[0,0],head:[0,0],frame:0,hunch:3,wave:1};
  for(const b of c.bindings){if(b.type===4)q[b.path===0?'root':'head']=b.curves.slice(0,2).map(k=>sample(k,time));else if(b.type===212)q.frame=c.sprites[Math.round(sample(b.curves[0],time))]||0;else if(b.attribute==='hunch')q.hunch=sample(b.curves[0],time);else if(b.attribute==='waveEffect')q.wave=sample(b.curves[0],time)}return q;
 }
 class Hydra{
  constructor(max=1000,layout=defaultLayout){
   this.layout=normalizeLayout(layout);
   Object.assign(this,{max,stage:1,time:0,intro:INTRO_DURATION,entryCue:0,pawAnchors:[null,null],transition:0,queue:0,cooldown:.5,fireClock:.65,specialClock:9,specialIndex:0,sequence:0,next:0,waiting:false,dying:false,done:false,death:0,volley:0,follow:0,followTarget:0,reslot:0,events:[],handX:[0,0]});
   // Compress seven reference lanes into five, leaving the skulls clear of UI.
   const slots=[-8.05,-4.2,0,4.2,8.05],rootY=[.2,-.1,0,-.1,.2];
   this.heads=Array.from({length:5},(_,id)=>({id,alive:true,hp:id===0||id===4?0:max*.11,clip:['IdleS3','IdleS2','IdleC','IdleS2','IdleS3'][id],age:id*.23,eventIndex:0,exposed:false,queued:false,wait:0,hold:0,target:null,down:false,retreating:false,background:false,targeting:true,attackMode:null,attackLaserStarted:false,laserActive:false,slot:slots[id]*scale,rootY:rootY[id]*scale,baseHunch:id===0||id===4?2.75:id===2?3:3.09,blend:null}));
  }
  setLayout(value){const before=this.layout,after=normalizeLayout(value);for(const h of this.heads)if(h.target){h.target.x=after.x+(h.target.x-before.x)*after.size/before.size;h.target.y=after.y+(h.target.y-before.y)*after.size/before.size}this.layout=after;return {...after}}
  get hp(){if(this.dying)return this.done?0:.00001;const live=this.heads.filter(h=>h.alive);if(this.stage===1)return this.max*.67+this.heads.slice(1,4).reduce((s,h)=>s+Math.max(0,h.hp),0);if(this.stage===2)return this.max*.33+Math.min(...live.map(h=>h.hp));return live[0]?.hp||0}
  idle(h){return this.stage===1?(h.id===2?'IdleC':h.id===1||h.id===3?'IdleS2':'IdleS3'):'IdleC'}
  rig(h){
   const q=animation(h.clip,Math.min(h.age,clips[h.clip].duration));
   if(!clips[h.clip].bindings.some(b=>b.attribute==='hunch'))q.hunch=h.baseHunch;
   if(h.blend&&h.blendDuration>0){const t=clamp(h.age/h.blendDuration),from=h.blend;for(const key of['root','head'])q[key]=q[key].map((v,i)=>lerp(from[key][i],v,t));q.hunch=lerp(from.hunch,q.hunch,t);q.wave=lerp(from.wave,q.wave,t)}
   const back=transitions[h.clip]?.find(t=>t.to===this.idle(h)&&t.exit!==null);
   if(back){const at=back.exit*clips[h.clip].duration;if(h.age>at){const next=animation(back.to,h.age-at),t=clamp((h.age-at)/back.duration);for(const key of['root','head'])q[key]=q[key].map((v,i)=>lerp(v,next[key][i],t));q.hunch=lerp(q.hunch,h.baseHunch,t);q.wave=lerp(q.wave,next.wave,t)}}
   return q;
  }
  start(h,name){h.blend=this.rig(h);h.blendDuration=name==='DeathC'?0:transitions[h.clip]?.find(t=>t.to===name)?.duration||0;h.clip=name;h.age=0;h.eventIndex=0;const events=clips[name].events;while(h.eventIndex<events.length&&events[h.eventIndex][0]===0)this.event(h,events[h.eventIndex++])}
  fire(h,kind='FireC',mode=null){if(!h?.alive||h.queued||h.laserActive&&!mode||this.dying||this.transition)return;h.attackMode=mode;h.attackLaserStarted=false;h.laserActive=Boolean(mode);this.start(h,kind);this.events.push({kind:'charge',head:h.id})}
  slam(h,player,wait){
   if(!h?.alive||h.laserActive||this.queue||this.transition||this.dying)return false;
   h.wait=wait;h.queued=true;h.down=false;h.exposed=false;h.holding=false;h.hold=0;this.queue++;
   // The original attack is a vertical lane, not an IK neck chasing the player.
   const end=animation('SlamC',clips.SlamC.duration);
   h.target={x:this.layout.x+(h.slot+this.follow)*this.layout.size,y:this.layout.y-(h.rootY+(end.root[1]+end.head[1])*scale)*this.layout.size};
   this.start(h,'SlamC');this.events.push({kind:'warning',head:h.id,target:{...h.target}});return true;
  }
  event(h,[,name,value,int]){
   if(name==='ReleaseProjectile'||name==='ReleaseMultiFire'){
    this.volley++;
    if(h.attackMode&&!h.attackLaserStarted){h.laserActive=true;this.events.push({kind:'laser-start',head:h.id,origin:this.pose(h.id),windup:.82,duration:h.attackMode==='combo'?2.8:2.65,combined:h.attackMode==='combo'});h.attackLaserStarted=true}
    if(h.attackMode!=='beam')this.events.push({kind:'shot',head:h.id,origin:this.pose(h.id),angle:name==='ReleaseMultiFire'?value:0,targeting:h.targeting,speed:[0,112,224,288][this.stage],prediction:this.stage===2?.6:0,combined:h.attackMode==='combo'});
   }
   if(name==='SetTargetingPlayer')h.targeting=int>0;
   if(name==='OnSlamStart'){h.down=true;this.events.push({kind:'impact',head:h.id,target:{...h.target}})}
   if(name==='OnSlamEnd'){h.exposed=h.wait>0;h.hold=h.wait;h.holding=true;this.events.push({kind:'fallen',head:h.id})}
   if(name==='OnUnslam')h.exposed=false;
   if(name==='SendToBackground')h.retreating=true;
   if(name==='AllowSlam'&&h.queued){h.queued=false;this.queue=Math.max(0,this.queue-1);this.cooldown=.5;h.down=false}
  }
  damage(amount,id){
   if(!(amount>0)||this.intro>0||this.transition||this.dying)return 0;
   const h=this.heads[id]||this.heads.find(h=>h.alive&&h.exposed);if(!h?.alive||!h.exposed)return 0;
   const lost=Math.min(amount,h.hp);h.hp=Math.max(0,h.hp-lost);
   if(h.hp<.000001){h.hp=0;h.deathFollow=this.follow;h.alive=false;h.exposed=false;h.retreating=true;this.start(h,'DeathC');this.events.push({kind:'head-death',head:h.id});const alive=this.heads.filter(h=>h.alive);
    if(this.stage===1&&!this.heads.slice(1,4).some(h=>h.alive))this.advance(2);
    else if(this.stage===2&&alive.length===1)this.advance(3);
    else if(this.stage===3){this.dying=true;this.death=0;this.events.push({kind:'death'})}
   }return lost;
  }
  advance(stage){
   this.stage=stage;this.transition=4;this.sequence=0;this.next=0;this.waiting=false;this.queue=0;this.fireClock=3;this.reslot=0;
   const live=this.heads.filter(h=>h.alive);
   for(const h of this.heads){h.queued=false;h.exposed=false;if(h.alive){h.hp=this.max*(stage===2?.34:.33);h.targeting=true;h.target=null;h.down=false;h.slotFrom=h.slot;h.slotTo=(live.indexOf(h)-(live.length-1)/2)*128;h.rootYFrom=h.rootY;h.baseHunch=3;this.start(h,'IdleC')}}
   this.events.push({kind:'stage',stage});
  }
  debugHealth(value){
   const stage=value<=this.max*.33?3:value<=this.max*.67?2:1;
   if(stage>this.stage){for(const h of this.heads)if(stage===2?(h.id>0&&h.id<4):h.id!==4){if(h.alive){h.alive=false;h.retreating=true;this.start(h,'DeathC')}}this.advance(stage)}
   if(stage===3&&value>=0){const h=this.heads.find(h=>h.alive);if(h){h.hp=value;if(value===0){h.alive=false;h.retreating=true;this.start(h,'DeathC');this.dying=true;this.death=0;this.events.push({kind:'death'})}}}
  }
  step(dt,player){
   if(!(dt>0)||this.done)return;this.time+=dt;
   for(const h of this.heads){
    // Exposure starts during the clip; the remaining Slam curve keeps running.
    if(h.clip==='SlamC'&&h.holding){h.hold-=dt;if(h.hold<=0){h.holding=false;this.start(h,'UnslamC')}}
    h.age+=dt;const c=clips[h.clip];
    // A cursor makes each Unity event run exactly once, including boundary frames.
    while(h.eventIndex<c.events.length&&c.events[h.eventIndex][0]<=h.age+1e-9)this.event(h,c.events[h.eventIndex++]);
    if(h.age+1e-6>=c.duration){if(h.clip==='DeathC'){h.age=c.duration;h.background=true;h.retreating=false}else if(h.clip.startsWith('Idle')){h.age%=c.duration;h.blend=null;h.eventIndex=0}else if(!h.clip.startsWith('Death')&&h.clip!=='SlamC'){const back=transitions[h.clip]?.find(t=>t.to===this.idle(h)&&t.exit!==null),age=back?h.age-back.exit*c.duration:0;this.start(h,this.idle(h));h.age=age;h.blend=null;h.attackMode=null;h.attackLaserStarted=false}}
   }
   if(this.dying){this.death+=dt;this.done=this.death>=clips.DeathC.duration;return}
   if(this.stage>1){
    this.reslot=Math.min(3,this.reslot+dt);const t=(1-Math.cos(Math.PI*this.reslot/3))/2;
    for(const h of this.heads)if(h.alive&&h.slotFrom!==undefined){h.slot=lerp(h.slotFrom,h.slotTo,t);h.rootY=lerp(h.rootYFrom,0,t)}
    if(!this.queue&&!this.transition){const limit=288-(this.heads.filter(h=>h.alive).length-1)*64;this.followTarget=Math.max(-limit,Math.min(limit,(player.x-this.layout.x)/this.layout.size))}
    this.follow=tend(this.follow,this.followTarget,dt);
   }
   this.handX=this.handX.map((v,i)=>tend(v,Math.round((this.follow/scale+(i? .5:-.5))/2)*2,dt));
   if(this.intro>0){this.intro=Math.max(0,this.intro-dt);const elapsed=INTRO_DURATION-this.intro;if(this.entryCue===0&&elapsed>=.35){this.events.push({kind:'entry-warning'});this.entryCue=1}if(this.entryCue===1&&elapsed>=PAW_PLANT_SECONDS){this.pawAnchors[0]=this.pawPose(0,1);this.events.push({kind:'entry-impact',paw:0});this.entryCue=2}if(this.entryCue===2&&elapsed>=PAW_PLANT_SECONDS+PAW_STAGGER_SECONDS){this.pawAnchors[1]=this.pawPose(1,1);this.events.push({kind:'entry-impact',paw:1});this.entryCue=3}if(this.entryCue===3&&this.intro<=.2){this.events.push({kind:'entry-reveal'});this.entryCue=4}return}if(this.transition>0){this.transition=Math.max(0,this.transition-dt);return}
   const live=this.heads.filter(h=>h.alive);
   this.specialClock-=dt;
   if(this.specialClock<=0&&!this.queue&&live.length){
    const candidates=live.filter(h=>!h.queued&&!['FireC','FireS1','FireS3','SuperFireC','MultiFireC'].includes(h.clip));
    const h=candidates[this.specialIndex%candidates.length]||live[this.specialIndex%live.length];
    const mode=this.specialIndex%2===0?'beam':'combo';this.specialIndex++;this.specialClock=12;
    this.fire(h,mode==='combo'?'MultiFireC':'FireC',mode);
   }
   if(this.stage===1){
    this.fireClock-=dt;if(this.fireClock<=0){this.fire(this.heads[0],'FireS3');this.fire(this.heads[4],'FireS3');this.fireClock+=2.2}
    if(!this.queue){this.cooldown-=dt;if(this.cooldown<=0){const candidates=this.heads.slice(1,4).filter(h=>h.alive);candidates.sort((a,b)=>Math.abs(this.layout.x+a.slot*this.layout.size-player.x)-Math.abs(this.layout.x+b.slot*this.layout.size-player.x));if(candidates[0])this.slam(candidates[0],player,2)}}return;
   }
   if(this.waiting){if(this.queue)return;this.waiting=false;this.sequence=0;this.next=this.time}
   if(this.time+1e-9<this.next)return;
   if(this.stage===2){const n=live.length,total=n*3;if(this.sequence<total){const sweep=Math.floor(this.sequence/n),i=this.sequence%n;this.fire(live[sweep%2?n-1-i:i]);this.sequence++;this.next=this.time+.5+(this.sequence%n===0?1:0)}else if(this.sequence===total){live.forEach(h=>this.fire(h));this.sequence++;this.next=this.time+1}else{this.slam(live[Math.min(live.length-1,Math.floor(player.random*live.length))],player,2);this.waiting=true}}
   else{const h=live[0];if(this.sequence<6){this.fire(h,'SuperFireC');this.sequence++;this.next=this.time+.5+(this.sequence===6?.5:0)}else if(this.sequence===6){this.fire(h,'MultiFireC');this.sequence++;this.next=this.time+6}else{this.slam(h,player,1.8);this.waiting=true}}
  }
  update(dt,player){let left=Math.max(0,Math.min(.1,dt));while(left>1e-9){const step=Math.min(1/120,left);this.step(step,player);left-=step}const events=this.events;this.events=[];return events}
  pose(id){const h=this.heads[id],q=this.rig(h),mirror=id>2?-1:1,s=this.layout.size,root={x:this.layout.x+(h.slot+(h.alive?this.follow:h.deathFollow||0)+mirror*q.root[0]*scale)*s,y:this.layout.y-(h.rootY+q.root[1]*scale)*s};
   const entry=this.intro>0?headEntry(this.intro):1;root.y+=(1-entry)*150*s;
   return {x:root.x+mirror*q.head[0]*scale*s,y:root.y-q.head[1]*scale*s,root,local:q.head,size:178*s,mirror,angle:0,frame:!h.alive&&h.background?3:h.laserActive?1:h.exposed?2:q.frame,hunch:q.hunch,wave:h.alive?q.wave:0,entry};
  }
  neck(id){const p=this.pose(id),points=[],unit=scale*this.layout.size;for(let i=0;i<12;i++){const t=i/11;points.push({x:p.root.x+p.mirror*t*p.local[0]*unit,y:p.root.y-(4*p.hunch*t*(1-t)+t*p.local[1]+p.wave*.2*Math.sin(i-3*this.time))*unit,scale:.9,rotation:0})}return points}
  pawPose(i,entry){const v=this.handX[i],f=((v/2)%1+1)%1,t=clamp((f-.321)/(1-2*.321)),movement=t*t*(3-2*t),s=this.layout.size,rise=clamp(entry/.82);return {x:this.layout.x+(2*(Math.floor(v/2)+movement)+(i?3.5:-3.5))*scale*s,y:this.layout.y+(-5-(1-Math.cos(2*Math.PI*t))/2*scale)*s+(1-rise)*150*s,size:134*s,frame:i?7:6,entry}}
  paws(){return this.handX.map((_,i)=>{const planted=this.pawAnchors[i];if(planted)return {...planted,entry:1};const delay=i?PAW_STAGGER_SECONDS:0,entry=this.intro>0?pawEntry(this.intro,delay):1;return this.pawPose(i,entry)})}
  snapshot(){return {stage:this.stage,heads:this.heads.filter(h=>h.alive).length,active:this.heads.map(h=>h.alive),fallen:this.heads.filter(h=>h.alive&&h.exposed).map(h=>h.id),dying:this.dying,death:this.death,clock:this.time,volley:this.volley,intro:this.intro,transition:this.transition,queue:this.queue,clips:this.heads.map(h=>({name:h.clip,age:h.age})),layout:{...this.layout},hp:this.hp}}
 }
 globalThis.HimikoHydraModel=Object.freeze({Hydra,sample,animation,defaultLayout,layoutRevision,entry:{duration:INTRO_DURATION,paws:PAW_PLANT_SECONDS,headRise:HEAD_RISE_SECONDS},normalizeLayout});
})();
