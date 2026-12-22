/* The sovereign's choreography and throne hazards. Shared damage, projectile,
 * navigation and player hitbox contracts remain authoritative. */
(()=>{'use strict';
 const records=new WeakMap(),INTRO=7.6,TRANSITION=4.8,FURY=6.8,COCOON=11.6;let serial=0;
 const cocoonBeats=Object.freeze([.72,2.02,3.32,4.62]);
 const metamorphosisBeats=Object.freeze([3.2,10.6,18]),metamorphosisRepeat=9.4;
 const cinematic=q=>q?.transition?.kind==='fury'||q?.transition?.kind==='cocoon';
 const entryCues=[{at:.15,sound:'boss.warning'},{at:2.25,sound:'boss.intro'},{at:4.9,sound:'boss.special'}];
 const presenting=()=>typeof enemies!=='undefined'&&enemies.some(e=>e.boss&&e.bossIdentity===0&&!e.dead&&(e.entering||e.rootkitIntroTime>0||cinematic(records.get(e))||globalThis.HimikoRootkitBeeBattle?.presenting(e)));
 const minionHeld=m=>!!m.rootkitSummonOwner&&enemies.some(e=>!e.dead&&records.get(e)?.id===m.rootkitSummonOwner&&cinematic(records.get(e)));
 const deck=[['throneSentence','SENTENÇA',.82],['throneSweep','VARREDURA',1.25],['thronePincer','PINÇA IMPERIAL',1.2],['royalHell','ÉDITO RUBRO',.7]];
 const laterDeck=[['royalFan','ÉDITO RUBRO',.76],['royalCross','COSTURA REAL',.88],['royalSeek','AUDIÊNCIA',.94],['royalBurst','REVOGAÇÃO',.82]];
 const floatingDeck=[laterDeck[0],laterDeck[1],['throneLasers','REGÊNCIA LASER',.95],['royalSummon','CORTE DOS LACAIOS',1.65],laterDeck[2],laterDeck[3]];
 const TAU=Math.PI*2,clamp=t=>Math.max(0,Math.min(1,t)),ease=t=>{t=clamp(t);return t*t*(3-2*t)};
 function record(e){let q=records.get(e);if(!q){q={id:++serial,index:0,cooldown:Number.isFinite(e.clock)?Math.max(0,e.clock):1.1,side:1,sweepSide:1,hellSide:1,dash:0,aim:null,queued:[],introPending:true,casts:0,scene:null,orbitClock:0,stage:e.identityStage||1};records.set(e,q)}return q;}
 function hand(e){return record(e).cocoon?{x:e.x,y:e.y+17}:globalThis.HimikoRootkitAnimation?.hand?.(e)||{x:e.x+29,y:e.y-27}}
 // Suspended body coordinates never replace the projection onto the arena floor.
 function floorAnchor(e){const c=records.get(e)?.cocoon;return c?{x:c.x,y:c.floorY}:{x:e.x,y:e.y};}
 const metamorphosing=e=>!!(e&&!e.dead&&!e.rootkitDying&&records.get(e)?.cocoon?.metamorphosing);
 function aim(e){const q=record(e);return q.aim||{x:e.teleX??P.x,y:e.teleY??P.y};}
 function emit(e,offset,speed,damage=.67,homing=0){
  const a=aim(e),p=hand(e),px=p.x,py=p.y,angle=Math.atan2(a.y-py,a.x-px)+offset;
  bossProjectile(e,px,py,angle,speed,e.shot*damage,4.5,'#f97ab9',e.pierce,homing);
  enemyBullets[enemyBullets.length-1].rootkitThroneOwner=record(e).id;
 }
 function shoot(e){
  if(record(e).bee)return;
  if(e.dead||e.rootkitDying||e.rootkitIntroTime>0||e.rootkitTransitionTime>0)return;
  const q=record(e),stage=e.identityStage||1;q.casts++;
  if(q.scene){q.scene.released=true;if(q.scene.kind!=='royalSummon')sfx('enemy');return;}
  if(q.cocoon)return;
  switch(e.attack){
   case 'royalCross':
    for(const side of[-1,1])for(let i=0;i<3;i++)emit(e,side*(.15+i*.13),215+i*18);
    q.queued.push({time:.23,kind:'cross'});break;
   case 'royalSeek':for(const a of[-.44,0,.44])emit(e,a,175+stage*9,.68,.3);break;
   case 'royalBurst':emit(e,0,300,.78);q.queued.push({time:.16,kind:'burst'},{time:.32,kind:'burst'});break;
   default:for(let i=0,n=5+2*(stage-1);i<n;i++)emit(e,(i-(n-1)/2)*.12,235+stage*9);break;
  }
  q.side*=-1;q.dash=.46;q.cooldown=Math.max(.9,1.8-stage*.16)*(e.progressiveAttackInterval||1)/(e.difficultyAttackTempo||1);
  e.clock=q.cooldown;sfx('enemy');
 }
 function signature(e){
  if(record(e).bee)return;
  if(e.dead||e.rootkitDying||e.rootkitIntroTime>0||e.rootkitTransitionTime>0)return;
  if(record(e).cocoon){beginSummon(e);return;}
  if((e.identityStage||1)===1){begin(e,'thronePincer');e.identityCooldown=8;return;}
  if(e.identityStage===2){beginNetwork(e);return;}
  const stage=e.identityStage||1;
  if(beginSummon(e)){e.identityCooldown=7.8*(e.progressiveAttackInterval||1)/(e.difficultyAttackTempo||1);return;}
  // A readable paired fan leaves a corridor through the centre.
  for(const side of[-1,1])for(let i=0;i<3+stage;i++)emit(e,side*(.22+i*.14),190+i*11,.58);
  e.identityCooldown=Math.max(5.5,8-stage*.55)*(e.progressiveAttackInterval||1)*(e.firstBossPressure?.specialInterval||1)/(e.difficultyAttackTempo||1);
  const q=record(e);q.cooldown=1.2;e.clock=q.cooldown;q.dash=0;q.queued.length=0;sfx('boss',.12);
 }
 // Phase one owns one finite choreography at a time. Telegraphs, damage and
 // painted props read this same clock; rendering never advances the encounter.
 function cancel(e,clearShots=true){
  const q=records.get(e);if(!q)return;
  q.scene=null;q.queued.length=0;q.dash=0;e.tele=0;e.identityCharge=0;
  q.transition=null;e.rootkitTransitionTime=0;
  if(clearShots&&q.cocoon)q.cocoon.bolts.length=0;
  if(clearShots)enemyBullets=enemyBullets.filter(b=>b.rootkitThroneOwner!==q.id);
 }
 function mark(e,s,index){
  const feet=globalThis.HimikoPlayerHitbox?.feet?.(),f=feet?.length?{x:P.x,y:feet.reduce((n,a)=>n+a.y,0)/feet.length}:{x:P.x,y:P.y+31.5};
  // Stationary targets get a readable cluster rather than three identical rings.
  if(s.marks.some(m=>Math.hypot(m.x-f.x,m.y-f.y)<25)){
   const tx=f.x+(index%2?-1:1)*46;
   if(!globalThis.HimikoPlayerHitbox||HimikoPlayerHitbox.circleInsideFloor(tx,f.y,8))f.x=tx;
  }
  s.marks.push({x:f.x,y:f.y,r:40,born:index*.36,fire:index*.36+.82,hit:false,sounded:false});
 }
 function blocks(e,s,time=s.age){
  const deploy=ease(time/.52),close=ease((time-1.2)/.36),back=ease((time-1.83)/.82);
  return [-1,1].map(side=>{
   const socket={x:e.x+(side<0?-55:40),y:e.y+(side<0?4:29)},open={x:s.aim.x+side*s.span,y:s.aim.y};
   const targetX=open.x-side*(s.span-27)*close;
   return {side,x:(socket.x+(targetX-socket.x)*deploy)*(1-back)+socket.x*back,
    y:(socket.y+(open.y-socket.y)*deploy)*(1-back)+socket.y*back,
    floorY:open.y,r:25,scale:(.62+.38*deploy)*(1-.38*back),alpha:ease(time/.12)*(1-ease((time-2.52)/.15))};
  });
 }
 function beamLength(origin,angle){
  const limit=Math.hypot(W,H),dx=Math.cos(angle),dy=Math.sin(angle),inside=globalThis.HimikoPlayerHitbox?.pointInFloor;
  if(!inside||!inside(origin.x,origin.y))return limit;
  // Stop the visible beam and its hitbox together at the irregular floor edge.
  let last=0;
  for(let distance=24;distance<=limit+24;distance+=24){
   const next=Math.min(limit,distance);
   if(!inside(origin.x+dx*next,origin.y+dy*next)){
    let lo=last,hi=next;for(let i=0;i<8;i++){const mid=(lo+hi)/2;if(inside(origin.x+dx*mid,origin.y+dy*mid))lo=mid;else hi=mid;}return lo;
   }
   last=next;if(next===limit)break;
  }
  return limit;
 }
 function beam(e,s,time=s.age){
  const deploy=ease(time/.65),back=ease((time-s.beamStop)/.6);
  const origin={x:s.socketX+(s.emitterX-s.socketX)*deploy*(1-back),y:s.socketY+(s.emitterY-s.socketY)*deploy*(1-back)};
  const progress=clamp((time-s.windup)/(s.beamStop-s.windup)),angle=s.beamStart+s.beamTurn*progress;
  const length=beamLength(origin,angle),active=time>=s.windup&&time<s.beamStop;
  return {origin,angle,length,end:{x:origin.x+Math.cos(angle)*length,y:origin.y+Math.sin(angle)*length},width:12,
   active,progress,charge:ease((time-.3)/.8)*(1-ease((time-s.beamStop)/.12)),
   alpha:ease(time/.15)*(1-ease((time-s.beamStop-.45)/.2)),deploy,back,
   limits:[s.beamStart,s.beamStart+s.beamTurn].map(a=>({angle:a,length:beamLength(origin,a)}))};
 }
 function sweepHits(e,s,before,after){
  const first=beam(e,s,before),last=beam(e,s,after),origin=first.origin;
  return rayHits(origin,first.angle,last.angle,first.width);
 }
 function rayHits(origin,firstAngle,lastAngle,width){
  const lo=Math.min(firstAngle,lastAngle),hi=Math.max(firstAngle,lastAngle),middle=(lo+hi)/2;
  const hitbox=globalThis.HimikoPlayerHitbox;
  const bodies=hitbox?.hurtboxes?.()||[{x:P.x,y:P.y}];
  // Test the endpoints and the closest ray through every anatomical hurtbox.
  // This covers the entire swept sector even when one frame spans the turn.
  const angles=[lo,hi,...bodies.map(p=>{
   const raw=Math.atan2(p.y-origin.y,p.x-origin.x),near=middle+Math.atan2(Math.sin(raw-middle),Math.cos(raw-middle));
   return Math.max(lo,Math.min(hi,near));
  })];
  return angles.some(angle=>{
   const length=beamLength(origin,angle),end={x:origin.x+Math.cos(angle)*length,y:origin.y+Math.sin(angle)*length};
   if(hitbox)return hitbox.intersectsProjectile({x:end.x,y:end.y,previousX:origin.x,previousY:origin.y,r:width/2});
   const dx=end.x-origin.x,dy=end.y-origin.y,t=clamp(((P.x-origin.x)*dx+(P.y-origin.y)*dy)/(length*length||1));
   return Math.hypot(P.x-origin.x-dx*t,P.y-origin.y-dy*t)<P.r+width/2;
  });
 }
 function begin(e,id){
  const pattern=deck.find(p=>p[0]===id);if(!pattern||e.dead||e.rootkitDying||e.rootkitIntroTime>0||e.rootkitTransitionTime>0||(e.identityStage||1)!==1)return false;
  if(globalThis.HimikoRootkitAnimation?.combatReady&&!HimikoRootkitAnimation.combatReady(id))return false;
  const q=record(e);cancel(e,false);q.introPending=false;
  q.aim={x:P.x,y:P.y};e.teleX=P.x;e.teleY=P.y;e.rootkitFacing=P.x>=e.x?1:-1;
  e.attack=id;e.attackLabel=pattern[1];e.tele=pattern[2];e.presentationTeleMax=e.tele;
  const span=Math.max(105,Math.min(164,W*.18)),cx=Math.max(span+38,Math.min(W-span-38,P.x));
  const s=q.scene={kind:id,age:0,windup:pattern[2],duration:id==='throneSentence'?2.22:id==='thronePincer'?2.68:id==='throneSweep'?3.6:2.65,released:false,marks:[],wave:0,hit:false,impact:false,side:q.side,
   aim:{x:cx,y:Math.max(95,Math.min(H-65,P.y+25))},span,gap:Math.atan2(P.y-e.y,P.x-e.x)};
  if(id==='throneSentence')mark(e,s,0);
  if(id==='royalHell'){s.side=q.hellSide;q.hellSide*=-1;s.age=s.windup;const muzzle=hand(e);s.gap=Math.atan2(P.y-muzzle.y,P.x-muzzle.x);s.age=0;}
  if(id==='throneSweep'){
   const side=P.x<e.x?-1:1;s.emitterSide=side;s.socketX=e.x+side*49;s.socketY=e.y+6;
   s.emitterX=e.x+side*94;s.emitterY=e.y-34;s.beamStop=2.95;
   const direction=Math.atan2(P.y+14-s.emitterY,P.x-s.emitterX);
   s.beamStart=direction-.58*q.sweepSide;s.beamTurn=1.16*q.sweepSide;q.sweepSide*=-1;
  }
  sfx('bossPattern',0);
  if(typeof feedbackSignal==='function')feedbackSignal('rootkit-throne-'+id,pattern[1],id==='thronePincer'||id==='throneSweep'?'#78e3ef':'#ff719f',{x:e.x,y:e.y},{life:.8,gate:.45});
  return true;
 }
 function startTransition(e){
  const q=record(e);cancel(e);q.orbitClock=0;q.transition={age:0,duration:TRANSITION,x:e.x,y:e.y,cue:0};e.rootkitTransitionTime=TRANSITION;
  e.rootkitAttackRecovery=e.rootkitSpecialRecovery=e.rootkitHurtClock=0;e.navAgent=false;notice='';
  globalThis.HimikoSoundDesign?.play?.('boss.warning',0,{x:e.x,y:e.y,action:'rootkitThroneBreaking'});
 }
 function transitionView(e){const t=records.get(e)?.transition;return t?{...t}:null;}
 // The protected collapse hands off to the four painted cocoon reveals.
 const furyCues=[{at:.85,sound:'impact.explosion',action:'rootkitKnees',shake:3.4},{at:1.52,sound:'impact.explosion',action:'rootkitPalms',shake:1.8},{at:2.75,sound:'boss.warning',action:'rootkitRage',shake:0},{at:4.12,sound:'boss.special',action:'rootkitFuriousGaze',shake:2.7},{at:5.12,sound:'impact.explosion',action:'rootkitThroneUnmade',shake:3.1}];
 function startFury(e){
  const q=record(e);cancel(e);
  let floorX=e.x,floorY=e.y;
  const inside=globalThis.HimikoPlayerHitbox?.circleInsideFloor;
  if(inside)for(let i=0;i<=20;i++){
   const f=i/20,px=e.x+(W*.5-e.x)*f,py=e.y+(H*.5-e.y)*f;
   if([[-4,52],[15,68],[61,66]].every(([dx,dy])=>inside(px+dx,py+dy,5))){floorX=px;floorY=py;break;}
  }
  q.transition={kind:'fury',age:0,duration:FURY,x:e.x,y:e.y,floorX,floorY,cue:0,clock:e.rootkitAnimClock||0};
  e.rootkitTransitionTime=FURY;P.inv=Math.max(P.inv,.2);e.rootkitAttackRecovery=e.rootkitSpecialRecovery=e.rootkitHurtClock=0;
  e.navAgent=false;e.rootkitCastReleaseClock=-100;e.rootkitCastWindupSide=0;notice='';
  globalThis.HimikoSoundDesign?.play?.('boss.warning',0,{x:e.x,y:e.y,action:'rootkitLevitationFails'});
 }
 function advanceFury(e,dt){
  const q=record(e),t=q.transition;e.tele=e.identityCharge=0;P.inv=Math.max(P.inv,.2);
  if(globalThis.HimikoRootkitAnimation&&!HimikoRootkitAnimation.furyReady())return;
  t.age=Math.min(FURY,t.age+dt);e.rootkitTransitionTime=Math.max(0,FURY-t.age);
  const settle=ease(t.age/.65);e.x=t.x+(t.floorX-t.x)*settle;e.y=t.y+(t.floorY-t.y)*settle;
  // Its surviving weapons disintegrate during the last grounded rage pose.
  q.orbitClock+=dt;
  if(t.age>=6.35)q.throneDiscarded=true;
  while(t.cue<furyCues.length&&t.age+1e-8>=furyCues[t.cue].at){
   const c=furyCues[t.cue++];globalThis.HimikoSoundDesign?.play?.(c.sound,0,{x:e.x,y:e.y+52,action:c.action});
   if(c.shake&&globalThis.HimikoSettings?.get?.().screenShake!==false)screenShake=Math.max(screenShake,c.shake);
  }
  if(t.age+1e-8<FURY)return;
  startCocoon(e);
 }
 function startCocoon(e){
  const q=record(e);cancel(e);q.throneDiscarded=true;q.cocoon={x:e.x,floorY:e.y,ceilingY:18,bodyY:98,lift:Math.max(0,e.y-98),metamorphosing:true,clock:0,metamorphosisCue:0,battleClock:0,courtCooldown:.2,lightningCooldown:4.4,bolts:[]};
  q.transition={kind:'cocoon',age:0,duration:COCOON,x:e.x,y:e.y,cue:0,latch:0};
  e.rootkitTransitionTime=COCOON;e.navAgent=false;P.inv=Math.max(P.inv,.2);
  P.bullets=[];enemyBullets=[];traps=[];meteors=[];particles=[];polishFx=[];feedbackSignals.length=0;screenFlash=0;notice='';
 }
 function advanceCocoon(e,dt){
  const q=record(e),t=q.transition;e.tele=e.identityCharge=0;P.inv=Math.max(P.inv,.2);
  if(globalThis.HimikoRootkitAnimation&&!HimikoRootkitAnimation.cocoonReady())return;
  t.age=Math.min(COCOON,t.age+dt);q.cocoon.clock=t.age;
  const lift=clamp((t.age-8.6)/2.1),hoist=lift*lift*lift*(lift*(lift*6-15)+10);
  e.y=q.cocoon.floorY-q.cocoon.lift*hoist;
  e.rootkitTransitionTime=Math.max(0,COCOON-t.age);q.orbitClock+=dt;
  while(t.cue<cocoonBeats.length&&t.age+1e-8>=cocoonBeats[t.cue]){
   globalThis.HimikoSoundDesign?.play?.('boss.heartbeat',0,{x:e.x,y:e.y,action:'rootkitCocoonBeat',frame:++t.cue});
   if(globalThis.HimikoSettings?.get?.().screenShake!==false)screenShake=Math.max(screenShake,1.15);
  }
  while(t.latch<3&&t.age+1e-8>=7.65+t.latch*.3){
   globalThis.HimikoSoundDesign?.play?.('boss.cable-lock',0,{x:e.x+(t.latch-1)*100,y:q.cocoon.ceilingY,action:'rootkitCocoonLatch',cable:t.latch++});
  }
  // Feet stay on the floor until every overhead connector has latched.
  if(t.age+1e-8<COCOON)return;
  e.x=q.cocoon.x;e.y=q.cocoon.floorY-q.cocoon.lift;e.r=62;
  q.transition=null;e.rootkitTransitionTime=0;e.identityStage=q.stage=3;
  e.spd*=1.05;e.shot*=1.065;e.rate=Math.max(.58,e.rate*.94);
  e.identityCooldown=3.2;q.cooldown=e.clock=.9;q.index=0;notice='RAINHA ROOTKIT · METAMORFOSE';sfx('bossStage',0);
 }
 function advanceTransition(e,dt){
  if(record(e).transition?.kind==='fury'){advanceFury(e,dt);return;}
  if(record(e).transition?.kind==='cocoon'){advanceCocoon(e,dt);return;}
  const q=record(e),t=q.transition;if(!t)return;
  e.tele=e.identityCharge=0;P.inv=Math.max(P.inv,.2);
  if(globalThis.HimikoRootkitAnimation&&!HimikoRootkitAnimation.phaseTwoReady())return;
  t.age=Math.min(t.duration,t.age+dt);e.rootkitTransitionTime=Math.max(0,t.duration-t.age);
  q.orbitClock=Math.max(0,t.age-2.7);
  if(t.cue<1&&t.age>=.72){t.cue=1;globalThis.HimikoSoundDesign?.play?.('boss.special',0,{x:e.x,y:e.y});}
  if(t.cue<2&&t.age>=1.4){t.cue=2;impact(e,e);if(globalThis.HimikoSettings?.get?.().screenShake!==false)screenShake=Math.max(screenShake,4.2);}
  if(t.age+1e-8<t.duration)return;
  q.transition=null;e.identityStage=2;q.stage=2;e.spd*=1.05;e.shot*=1.065;e.rate=Math.max(.58,e.rate*.94);
  e.identityCooldown=3.2;q.cooldown=.85;e.clock=q.cooldown;q.index=0;e.rootkitThroneDestroyed=true;e.rootkitTransitionTime=0;
  notice='RAINHA ROOTKIT · SOBERANIA SEM TRONO';sfx('bossStage',0);
 }
 function advanceMetamorphosis(e,dt){
  const c=record(e).cocoon;if(!c)return;
  // Missing shadow art delays only this visual sequence, never the player's
  // controls, the guards, or the cocoon's existing damage protection.
  if(globalThis.HimikoRootkitAnimation&&!HimikoRootkitAnimation.metamorphosisReady())return;
  c.clock+=dt;const elapsed=c.clock-COCOON;
  if(elapsed>=22&&globalThis.HimikoRootkitBeeBattle?.ready()){
   const q=record(e),origin={x:c.x,floorY:c.floorY,bodyY:c.bodyY,shellPose:globalThis.HimikoRootkitAnimation?.cocoonPose(e),cables:[0,1,2].map(i=>globalThis.HimikoRootkitAnimation?.cocoonCable(e,i))};cancel(e);q.cocoon=null;q.bee=true;
   for(const guard of enemies)if(guard.rootkitSummonOwner===q.id){guard.dead=true;guard.hp=0;}
   HimikoRootkitBeeBattle.start(e,origin);return;
  }
  if(elapsed>=1.8&&notice==='RAINHA ROOTKIT · METAMORFOSE')notice='';
  for(;;){
   const cue=c.metamorphosisCue,at=cue<3?metamorphosisBeats[cue]:metamorphosisBeats[2]+(cue-2)*metamorphosisRepeat;
   if(elapsed+1e-8<at)break;
   c.metamorphosisCue++;
   globalThis.HimikoSoundDesign?.play?.('boss.metamorphosis-shock',0,{x:e.x,y:e.y,action:'rootkitMetamorphosis',stage:Math.min(2,cue)});
   if(globalThis.HimikoSettings?.get?.().screenShake!==false)screenShake=Math.max(screenShake,2.8+Math.min(2,cue)*.45);
  }
 }
 function beginCocoonLightning(e){
  const c=records.get(e)?.cocoon;
  if(!c||e.dead||e.rootkitDying||e.rootkitTransitionTime>0||c.bolts.length||!globalThis.HimikoRootkitAnimation?.cocoonHazardsReady?.())return false;
  const feet=globalThis.HimikoPlayerHitbox?.feet?.(),p={x:P.x,y:feet?.length?feet.reduce((n,f)=>n+f.y,0)/feet.length:P.y+31.5};
  if(globalThis.HimikoPlayerHitbox&&!HimikoPlayerHitbox.circleInsideFloor(p.x,p.y,8))return false;
  // Lock once. The warning never follows Himiko as she leaves this position.
  c.bolts.push({...p,age:0,fire:1.1,duration:1.75,r:28,struck:false,hit:false});
  globalThis.HimikoSoundDesign?.play?.('boss.warning',0,{...p,action:'rootkitCeilingCharge'});return true;
 }
 function advanceCocoonBattle(e,dt){
  const q=record(e),c=q.cocoon;c.battleClock+=dt;
  advanceMetamorphosis(e,dt);e.navAgent=false;e.tele=0;e.identityCharge=0;
  if(q.bee)return;
  // Only floor guards and occasional warned ceiling strikes protect the shell.
  for(const b of c.bolts){
   const before=b.age;b.age+=dt;
   if(!b.struck&&b.age+1e-8>=b.fire){b.struck=true;impact(e,b);}
   if(!b.hit&&b.age+1e-8>=b.fire&&before<b.fire+.2){
    const feet=globalThis.HimikoPlayerHitbox?.feet?.()||[{x:P.x,y:P.y+31.5,r:5}];
    if(feet.some(f=>((f.x-b.x)/(b.r+f.r))**2+((f.y-b.y)/(b.r*.55+f.r))**2<=1))b.hit=damage(e,e.shot*.78);
   }
  }
  c.bolts=c.bolts.filter(b=>b.age<b.duration);
  c.lightningCooldown-=dt;
  if(c.lightningCooldown<=0&&beginCocoonLightning(e))c.lightningCooldown=Math.max(5.8,8.6*(e.progressiveAttackInterval||1)/(e.difficultyAttackTempo||1));
  if(q.scene){advance(e,dt);return;}
  c.courtCooldown-=dt;
  if(c.courtCooldown<=0){
   if(beginSummon(e))c.courtCooldown=5.8;
   else c.courtCooldown=.65;
  }
 }
 function beginNetwork(e){
  if(e.dead||e.rootkitDying||e.rootkitTransitionTime>0||e.identityStage!==2||!globalThis.HimikoRootkitAnimation?.phaseTwoReady?.())return false;
  const q=record(e);cancel(e,false);q.aim={x:P.x,y:P.y};e.teleX=P.x;e.teleY=P.y;e.attack='rootNetwork';e.attackLabel='COROA PARTIDA';e.tele=1.15;e.presentationTeleMax=1.15;
  q.scene={kind:'rootNetwork',age:0,windup:1.15,duration:3.05,released:false,marks:[],wave:0,hit:false,impact:false,side:q.side,aim:{x:P.x,y:P.y},origin:{x:e.x,y:e.y},nodes:fragments(e)};
  e.identityCooldown=7.2*(e.progressiveAttackInterval||1)*(e.firstBossPressure?.specialInterval||1)/(e.difficultyAttackTempo||1);
  if(typeof feedbackSignal==='function')feedbackSignal('rootkit-corona','COROA PARTIDA','#78e3ef',{x:e.x,y:e.y},{life:.8,gate:.45});
  sfx('bossPattern',0);return true;
 }
 // These are the surviving throne pieces, rather than newly spawned weapons.
 // Their gem coordinates are authoritative for both art and projectile origins.
 function fitFragment(e,p){
  const anchor=floorAnchor(e);
  const inside=globalThis.HimikoPlayerHitbox?.circleInsideFloor;
  if(!inside||inside(p.x,p.y,8))return p;
  let lo=0,hi=1;for(let i=0;i<10;i++){const t=(lo+hi)/2;if(inside(anchor.x+(p.x-anchor.x)*t,anchor.y+(p.y-anchor.y)*t,8))lo=t;else hi=t;}
  return{x:anchor.x+(p.x-anchor.x)*lo,y:anchor.y+(p.y-anchor.y)*lo};
 }
 function fragments(e){
  const q=records.get(e),fury=q?.transition?.kind==='fury'?q.transition:null,t=cinematic(q)?null:q?.transition,s=q?.scene;
  if(q?.throneDiscarded||q?.cocoon)return[];
  if(e.dead||e.rootkitDying||(!t&&(e.identityStage||1)<2)||t&&t.age<1.4)return[];
  const clock=q?.orbitClock||0,anchor=floorAnchor(e);
  const nodes=s?.nodes||[Math.PI,0,Math.PI/2].map((phase,index)=>{
   const angle=phase+clock*.24,depth=Math.sin(angle),p=fitFragment(e,{x:anchor.x+Math.cos(angle)*138,y:anchor.y-62+depth*62});
   const node={index,x:p.x,y:p.y,depth,rotation:.07*Math.sin(clock*.8+index),width:index<2?112:78,height:index<2?134:78,alpha:1};
   if(t){const start={x:t.x+(index===0?-51.8:index===1?54.8:0),y:t.y+(index<2?-68.2:32)},rise=ease((t.age-1.4)/1.3);
    node.x=start.x+(node.x-start.x)*rise;node.y=start.y+(node.y-start.y)*rise-Math.sin(rise*Math.PI)*24;node.rotation*=rise;
    if(index===2)node.alpha=ease((t.age-1.7)/.35);
   }return node;
  });
  return nodes.map(n=>{
   let charge=t&&t.age>=1.4 ? .18 : 0;
   if(s?.kind==='rootNetwork')charge=ease(s.age/s.windup)*(1-ease((s.age-1.9)/.8));
   if(s?.kind==='throneLasers'){const laser=s.lasers[n.index];if(laser.aim&&s.age>=laser.warningAt&&s.age<laser.stopAt)charge=ease((s.age-laser.warningAt)/.95);}
   if(fury){
    const pressure=ease(fury.age/.65)*(1-ease((fury.age-5.65)/1.15));
    const ruin=ease((fury.age-5.12)/1.12),side=n.index===0?-1:1;
    return{...n,x:n.x+(n.x-e.x)*.38*pressure+side*28*ruin,y:n.y-45*pressure+42*ruin,rotation:n.rotation+side*.55*ruin,depth:n.depth-2*pressure,alpha:n.alpha*(1-.25*pressure)*(1-ruin),charge:charge+.85*Math.sin(ruin*Math.PI)};
   }
   return{...n,charge};
  });
 }
 function lockLaser(laser,node){laser.aim={x:P.x,y:P.y+14};laser.angle=Math.atan2(laser.aim.y-node.y,laser.aim.x-node.x);}
 function beginLasers(e){
  if(e.dead||e.rootkitDying||e.rootkitIntroTime>0||e.rootkitTransitionTime>0||record(e).cocoon||(e.identityStage||1)<2||!globalThis.HimikoRootkitAnimation?.phaseTwoReady?.())return false;
  const q=record(e);cancel(e,false);q.introPending=false;q.aim={x:P.x,y:P.y};e.teleX=P.x;e.teleY=P.y;
  e.attack='throneLasers';e.attackLabel='REGÊNCIA LASER';e.tele=.95;e.presentationTeleMax=.95;
  const nodes=fragments(e),lasers=nodes.map(n=>({index:n.index,warningAt:n.index*.7,fireAt:.95+n.index*.7,stopAt:1.43+n.index*.7,aim:null,angle:0,hit:false,fired:false,side:n.index%2?-1:1}));
  lockLaser(lasers[0],nodes[0]);q.scene={kind:'throneLasers',age:0,windup:.95,duration:3.18,released:false,marks:[],wave:0,hit:false,impact:false,side:q.side,aim:{...q.aim},origin:{x:e.x,y:e.y},nodes,lasers};
  if(typeof feedbackSignal==='function')feedbackSignal('rootkit-regency','REGÊNCIA LASER','#78e3ef',{x:e.x,y:e.y},{life:.8,gate:.45});
  sfx('bossPattern',0);return true;
 }
 function fragmentBeam(s,laser,time=s.age){
  if(!laser.aim)return null;
  const origin={x:s.nodes[laser.index].x,y:s.nodes[laser.index].y},progress=clamp((time-laser.fireAt)/(laser.stopAt-laser.fireAt)),angle=laser.angle+(-.12+.24*progress)*laser.side,length=beamLength(origin,angle);
  return{origin,angle,length,aimLength:beamLength(origin,laser.angle),end:{x:origin.x+Math.cos(angle)*length,y:origin.y+Math.sin(angle)*length},width:12,active:time+1e-8>=laser.fireAt&&time<laser.stopAt,progress,
   limits:[-.12,.12].map(offset=>({angle:laser.angle+offset,length:beamLength(origin,laser.angle+offset)}))};
 }
 const summonTypes=['duelist','tank','assassin','sentinel'];
 const summonLimit=()=>phase===BALANCE_CONFIG.cycleLength?3:4;
 const liveSummons=()=>enemies.filter(a=>!a.dead&&a.bossSummon).length;
 function summonClear(p,minDistance=155){
  return Math.hypot(p.x-P.x,p.y-P.y)>=minDistance&&!wall({x:p.x,y:p.y,r:28})&&(!globalThis.HimikoPlayerHitbox||HimikoPlayerHitbox.circleInsideFloor(p.x,p.y+20,36));
 }
 function summonMarks(e,count){
  const anchor=floorAnchor(e),marks=[],away=Math.atan2(P.y-anchor.y,P.x-anchor.x)+Math.PI,order=[0,4,8,2,6,10,1,5,9,3,7,11],q=record(e);
  for(const radius of[225,175,130])for(const turn of order){
   if(marks.length>=count)return marks;
   const angle=away+turn*TAU/12,p={x:anchor.x+Math.cos(angle)*radius,y:anchor.y+Math.sin(angle)*radius*.68};
   if(!summonClear(p)||marks.some(m=>Math.hypot(m.x-p.x,m.y-p.y)<110)||enemies.some(m=>!m.dead&&m!==e&&Math.hypot(m.x-p.x,m.y-p.y)<70))continue;
   const index=marks.length,type=summonTypes[((q.summonIndex||0)+index)%summonTypes.length];
   marks.push({...p,type,floorY:p.y+(type==='tank'?14:23),born:.35+index*.15,fire:1.65+index*.28,done:false,skipped:false});
  }return marks;
 }
 function beginSummon(e){
  if(e.dead||e.rootkitDying||e.rootkitIntroTime>0||e.rootkitTransitionTime>0||(e.identityStage||1)<2||!globalThis.HimikoRootkitAnimation?.summonReady?.())return false;
  const count=Math.min(3,summonLimit()-liveSummons());if(count<=0)return false;
  const marks=summonMarks(e,count);if(!marks.length)return false;
  const q=record(e);cancel(e,false);q.introPending=false;q.aim={x:P.x,y:P.y};e.teleX=P.x;e.teleY=P.y;
  e.attack='royalSummon';e.attackLabel='CORTE DOS LACAIOS';e.tele=1.65;e.presentationTeleMax=1.65;
  q.scene={kind:'royalSummon',age:0,windup:1.65,duration:3.55,released:false,marks,wave:0,hit:false,impact:false,side:q.side,aim:{...q.aim},origin:{x:e.x,y:e.y}};
  q.summonIndex=(q.summonIndex||0)+marks.length;
  globalThis.HimikoSoundDesign?.play?.('boss.warning',0,{x:e.x,y:e.y,action:'rootkitInvocation'});
  if(typeof feedbackSignal==='function')feedbackSignal('rootkit-court','CORTE DOS LACAIOS','#e7a0ff',{x:e.x,y:e.y},{life:1,gate:.45});
  return true;
 }
 function minionStep(m,dt){
  if(!(m.rootkitSummonTime>0))return dt;
  if(paused||P.freeze>0||m.dead)return 0;
  const before=m.rootkitSummonTime;m.rootkitSummonTime=Math.max(0,before-dt);m.tele=0;m.clock=Math.max(m.clock||0,.65);m.touch=Math.max(m.touch||0,.2);
  return Math.max(0,dt-before);
 }
 function minionPose(m){const rise=ease(1-(m.rootkitSummonTime||0)/.5);return{alpha:m.rootkitSummonOwner&&m.dead?0:rise,y:14*(1-rise)};}
 function damage(e,amount,kind='impact'){
  if(P.dashGhost||P.inv>0)return false;
  if(typeof withFeedbackDamageContext==='function')withFeedbackDamageContext({kind,actor:e},()=>hurt(amount));else hurt(amount);
  // A lunar layer can absorb a hit without losing a layer or player HP.
  // That still resolves this strike once, rather than draining it every frame.
  return true;
 }
 function impact(e,point){
  globalThis.HimikoSoundDesign?.play?.('impact.explosion',0,{x:point.x,y:point.y});
  if(globalThis.HimikoSettings?.get?.().screenShake!==false)screenShake=Math.max(screenShake,2.4);
 }
 function wave(e,s,index){
  const q=record(e),offset=index*.095*s.side,opening=s.gap+index*.08*s.side;
  let count=enemyBullets.filter(b=>b.rootkitThroneOwner===q.id).length;
  for(let i=0;i<20&&count<150;i++){
   const angle=i*TAU/20+offset,difference=Math.atan2(Math.sin(angle-opening),Math.cos(angle-opening));
   if(Math.abs(difference)<.43)continue;
   const muzzle=hand(e);bossProjectile(e,muzzle.x,muzzle.y,angle,164+index%3*12,e.shot*.57,4,index%2?'#78e3ef':'#ff719f',e.pierce,0);
   const shot=enemyBullets[enemyBullets.length-1];shot.rootkitThroneOwner=q.id;shot.rootkitHellWave=index;count++;
  }
  if(index%2===0)sfx('enemy');
 }
 function advance(e,dt){
  const q=record(e),s=q.scene;if(!s)return;
  const before=s.age;s.age+=dt;
  e.tele=Math.max(0,s.windup-s.age);
  if(!s.released&&s.age>=s.windup){e.tele=0;enemyShoot(e);}
  if(s.kind==='throneSentence'){
   while(s.marks.length<3&&s.age>=s.marks.length*.36)mark(e,s,s.marks.length);
   for(const m of s.marks){
    if(s.age>=m.fire&&!m.sounded){m.sounded=true;impact(e,m);}
    if(m.hit||s.age<m.fire||before>m.fire+.2)continue;
    const feet=globalThis.HimikoPlayerHitbox?.feet?.()||[{x:P.x,y:P.y+31.5,r:5}];
    if(feet.some(f=>((f.x-m.x)/(m.r+f.r))**2+((f.y-m.y)/(m.r*.55+f.r))**2<=1))m.hit=damage(e,e.shot*.85);
   }
  }else if(s.kind==='thronePincer'){
   if(!s.impact&&s.age>=1.56){s.impact=true;impact(e,s.aim);}
   // Only the closing stroke hurts. Sweep its path, including frames which
   // cross the entire closure, so low frame rates cannot tunnel through Himiko.
   if(!s.hit&&s.age>=1.2&&before<=1.56){
    const old=blocks(e,s,Math.max(1.2,before)),next=blocks(e,s,Math.min(1.56,s.age));
    const hit=next.some((b,i)=>globalThis.HimikoPlayerHitbox?HimikoPlayerHitbox.intersectsProjectile({x:b.x,y:b.y-25,previousX:old[i].x,previousY:old[i].y-25,r:25}):Math.abs(P.y-(b.y-25))<P.r+25&&P.x>=Math.min(old[i].x,b.x)-25-P.r&&P.x<=Math.max(old[i].x,b.x)+25+P.r);
    if(hit)s.hit=damage(e,e.shot*.95);
   }
  }else if(s.kind==='throneSweep'){
   if(!s.impact&&s.age>=s.windup){s.impact=true;impact(e,{x:s.emitterX,y:s.emitterY});}
   if(!s.hit&&s.age>=s.windup&&before<s.beamStop&&sweepHits(e,s,Math.max(before,s.windup),Math.min(s.age,s.beamStop)))s.hit=damage(e,e.shot*.9);
  }else if(s.kind==='rootNetwork'){
   while(s.wave<2&&s.age>=s.windup+s.wave*.42){
    for(const node of s.nodes)for(const offset of[-.16,0,.16]){
     bossProjectile(e,node.x,node.y,Math.atan2(s.aim.y-node.y,s.aim.x-node.x)+offset,215+s.wave*25,e.shot*.62,4.5,'#78e3ef',e.pierce,0);
     enemyBullets[enemyBullets.length-1].rootkitThroneOwner=q.id;
    }s.wave++;sfx('enemy');
   }
  }else if(s.kind==='throneLasers'){
   for(const laser of s.lasers){
    if(!laser.aim&&s.age+1e-8>=laser.warningAt)lockLaser(laser,s.nodes[laser.index]);
    if(!laser.fired&&s.age+1e-8>=laser.fireAt){laser.fired=true;s.wave++;globalThis.HimikoSoundDesign?.play?.('boss.special',0,{...s.nodes[laser.index],action:'rootkitFragmentLaser'});}
    if(laser.hit||!laser.aim||s.age<laser.fireAt||before>=laser.stopAt)continue;
    const first=fragmentBeam(s,laser,Math.max(before,laser.fireAt)),last=fragmentBeam(s,laser,Math.min(s.age,laser.stopAt));
    if(rayHits(first.origin,first.angle,last.angle,first.width))laser.hit=damage(e,e.shot*.78);
   }
  }else if(s.kind==='royalSummon'){
   for(const mark of s.marks){
    if(mark.done||s.age+1e-8<mark.fire)continue;mark.done=true;
    // A player who enters a marked location makes that seal collapse. Never
    // relocate a previously warned arrival onto a different, unmarked spot.
    if(liveSummons()>=summonLimit()||!summonClear(mark,115)){mark.skipped=true;continue;}
    const minion=summonBossMinion(mark.type,.48,.72,mark);minion.rootkitSummonOwner=q.id;minion.rootkitSummonTime=.5;s.wave++;
    globalThis.HimikoSoundDesign?.play?.('boss.special',0,{x:mark.x,y:mark.floorY,action:'rootkitMinionArrival'});
   }
  }else if(s.kind==='royalHell')while(s.wave<7&&s.age>=s.windup+s.wave*.24)wave(e,s,s.wave++);
  if(s.age>=s.duration){q.scene=null;q.side*=-1;q.cooldown=.78*(e.progressiveAttackInterval||1)/(e.difficultyAttackTempo||1);e.clock=q.cooldown;e.tele=0;}
 }
 function view(e){const q=records.get(e),s=q?.scene;if(!s)return null;
  return {...s,aim:{...s.aim},marks:s.marks.map(m=>({...m})),nodes:s.nodes?.map(n=>({...n})),lasers:s.lasers?.map(l=>({...l,aim:l.aim&&{...l.aim},beam:fragmentBeam(s,l)})),origin:s.origin&&{...s.origin},blocks:s.kind==='thronePincer'?blocks(e,s):[],beam:s.kind==='throneSweep'?beam(e,s):null};
 }
 function update(e,dt){
  if(paused||P.freeze>0||!(dt>0)||e.dead||e.rootkitDying)return;
  const q=record(e);e.rootkitOwnPattern=true;
  if(q.introPending){
   q.introPending=false;
   // Real encounters arrive from outside; training callers can explicitly skip
   // that entrance with entering=false, preserving their instant restart.
   if(e.entering){
    const target=e.entryTarget||{x:P.x<W/2?W*.65:W*.35,y:H*.5};
    const framed={x:Math.max(140,Math.min(W-140,target.x)),y:Math.max(H*.46,Math.min(H*.57,target.y))};
    const spot=!wall({x:framed.x,y:framed.y,r:e.r+3})?framed:safeEnemySpot(e,230);
    e.x=spot.x;e.y=spot.y;e.entering=false;e.rootkitIntroTime=INTRO;e.presentationIntro=0;e.rootkitFacing=P.x>=e.x?1:-1;notice='';q.cooldown=1.1;e.clock=q.cooldown;
    e.rootkitEntryCue=0;
   }
  }
  if(e.rootkitIntroTime>0){
   e.tele=0;e.identityCharge=0;P.inv=Math.max(P.inv,.2);
   // The presentation clock begins only when the new artwork is available.
   if(globalThis.HimikoRootkitAnimation&&!HimikoRootkitAnimation.ready())return;
   e.rootkitIntroTime=Math.max(0,e.rootkitIntroTime-dt);
   const elapsed=INTRO-e.rootkitIntroTime;
   while((e.rootkitEntryCue||0)<entryCues.length&&elapsed>=entryCues[e.rootkitEntryCue||0].at){
    const cue=entryCues[e.rootkitEntryCue||0];e.rootkitEntryCue=(e.rootkitEntryCue||0)+1;
    globalThis.HimikoSoundDesign?.play?.(cue.sound,0,{x:e.x,y:e.y,action:'rootkitEntrance'});
    if(cue.at===2.25&&globalThis.HimikoSettings?.get?.().screenShake!==false)screenShake=Math.max(screenShake,3.2);
   }
   return;
  }
  if(Number.isFinite(e.clock)&&Math.abs(e.clock-q.cooldown)>.001)q.cooldown=Math.max(0,e.clock);
  if(q.bee||globalThis.HimikoRootkitBeeBattle?.active(e)){HimikoRootkitBeeBattle.update(e,dt);return;}
  if(q.transition){advanceTransition(e,dt);return;}
  // Phase two is committed only after the throne has broken and she has risen.
  if((e.identityStage||1)===1&&e.hp<=e.max*.67){startTransition(e);return;}
  if(e.identityStage===2&&e.hp<=e.max*.33){startFury(e);return;}
  updateBossStage(e);e.hit=Math.max(0,(e.hit||0)-dt);e.touch=Math.max(0,(e.touch||0)-dt);
  if(q.cocoon){advanceCocoonBattle(e,dt);return;}
  if(q.stage!==(e.identityStage||1)){cancel(e);q.stage=e.identityStage||1;q.index=0;q.cooldown=.9;e.clock=q.cooldown;}
  if((e.identityStage||1)===1){
   e.navAgent=false;
   if(q.scene)advance(e,dt);
   else if(e.tele>0){e.tele=Math.max(0,e.tele-dt);if(!e.tele)enemyShoot(e);}
   else{q.cooldown-=dt;e.clock=q.cooldown;if(q.cooldown<=0&&begin(e,deck[q.index%deck.length][0]))q.index++;}
   const touching=globalThis.HimikoPlayerHitbox?HimikoPlayerHitbox.intersectsCircle(e,2):Math.hypot(P.x-e.x,P.y-e.y)<P.r+e.r+2;
   if(!P.dashGhost&&touching&&e.touch<=0){damage(e,e.contact,'contact');e.hp-=P.physical;e.touch=.65;}
   return;
  }
  if(e.identityStage===2&&globalThis.HimikoRootkitAnimation&&!HimikoRootkitAnimation.phaseTwoReady())return;
  if(!q.scene||q.scene.kind==='royalSummon')q.orbitClock+=dt;
  if(q.scene){advance(e,dt);return;}
  for(const shot of q.queued){shot.time-=dt;if(shot.time<=0&&!shot.done){shot.done=true;if(shot.kind==='cross')for(const a of[-.32,.32])emit(e,a,280,.62);else emit(e,0,335,.7);}}
  q.queued=q.queued.filter(a=>!a.done);
  if(e.identityCharge>0){e.identityCharge=Math.max(0,e.identityCharge-dt);if(!e.identityCharge)executeBossSignature(e);return;}
  if(e.tele>0){e.tele=Math.max(0,e.tele-dt);if(!e.tele)enemyShoot(e);return;}
  // The cast reads first; then the Queen glides, with no walking cycle.
  if(e.rootkitAttackRecovery>.2||e.rootkitSpecialRecovery>0)return;
  const dx=P.x-e.x,dy=P.y-e.y,d=Math.hypot(dx,dy)||1;
  const radial=d>255?.68:d<165?-.85:0,tangent=q.dash>0?1:.62;
  const vx=dx/d*radial-dy/d*q.side*tangent,vy=dy/d*radial+dx/d*q.side*tangent;
  const length=Math.hypot(vx,vy)||1,speed=e.spd*(q.dash>0?3.2:1.45);
  e.navAgent=!q.cocoon;if(!q.cocoon)move(e,vx/length*speed*dt,vy/length*speed*dt,e.r);
  q.dash=Math.max(0,q.dash-dt);e.identityCooldown-=dt;q.cooldown-=dt;e.clock=q.cooldown;
  if(Math.abs(dx)>24&&q.dash<=0)e.rootkitFacing=Math.sign(dx);
  if(e.identityCooldown<=0&&q.queued.length===0){
   if(e.identityStage===2){beginNetwork(e);return;}
   q.aim={x:P.x,y:P.y};e.teleX=P.x;e.teleY=P.y;e.identityCharge=1.15;e.presentationChargeMax=1.15;return;
  }
  if(q.cooldown<=0&&q.dash<=0&&q.queued.length===0){
   const pattern=floatingDeck[q.index++%floatingDeck.length];if(pattern[0]==='throneLasers'){beginLasers(e);return;}if(pattern[0]==='royalSummon'){beginSummon(e);return;}
   e.attack=pattern[0];e.attackLabel=pattern[1];e.tele=pattern[2];e.presentationTeleMax=e.tele;
   e.teleX=P.x;e.teleY=P.y;q.aim={x:P.x,y:P.y};e.rootkitFacing=P.x>=e.x?1:-1;sfx('bossPattern',0);
  }
  const touching=globalThis.HimikoPlayerHitbox?HimikoPlayerHitbox.intersectsCircle(e,2):Math.hypot(P.x-e.x,P.y-e.y)<P.r+e.r+2;
  if(!q.cocoon&&!P.dashGhost&&touching&&e.touch<=0){hurt(e.contact);e.hp-=P.physical;e.touch=.65;}
 }
 // Keep input outside the entrance too: direct magic and auto-fire share these
 // entry points. No cooldown is spent while she is being introduced.
 const playerShoot=globalThis.shoot,playerCast=globalThis.cast;
 globalThis.shoot=function(...args){if(!presenting())return playerShoot(...args)};
 globalThis.cast=function(...args){if(!presenting())return playerCast(...args)};
 globalThis.HimikoRootkitBattle=Object.freeze({update,shoot,signature,begin,beginNetwork,beginLasers,beginSummon,beginCocoonLightning,minionStep,minionPose,minionHeld,fragments,cancel,view,metamorphosing,transition:transitionView,transitionDuration:TRANSITION,furyDuration:FURY,cocoonDuration:COCOON,cocoonBeats,metamorphosisBeats,metamorphosisRepeat,cocoon:e=>{const q=records.get(e);return q?.cocoon?{...q.cocoon,bolts:q.cocoon.bolts.map(b=>({...b}))}:null},introDuration:INTRO,presenting,deck,
  snapshot:e=>{const q=record(e);return {casts:q.casts,index:q.index,queued:q.queued.length,dash:q.dash,cooldown:q.cooldown,intro:e.rootkitIntroTime||0,aim:q.aim&&{...q.aim},scene:view(e)}}});
})();
