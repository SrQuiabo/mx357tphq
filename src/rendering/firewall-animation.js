/* Cérebro Firewall: 36 drawn poses, fixed reactor anchor and local VFX.
   No changes to damage, armor, projectile counts, cadence or collision size. */
(() => {
 'use strict';
 const ROOT='assets/bosses/firewall/rebuild-v1/',STATES=['idle','move','attack','special','hurt','death'];
 const image=new Image();image.src=ROOT+'atlas.png';
 const records=new WeakMap(),SIZE=168,DEATH=1.8,SHOT=.36,SPECIAL=.48,HURT=.36;
 const handles=e=>Boolean(e?.boss&&e.bossIdentity===2&&!e.finalDuel);
 const ready=()=>image.complete&&image.naturalWidth===3072&&image.naturalHeight===3072;
 const clamp=v=>Math.max(0,Math.min(1,v));
 const frozen=()=>paused||P.freeze>0;
 const detail=()=>Math.max(.35,Math.min(1,globalThis.HimikoDisplay?.snapshot?.().detail??1));
 function rec(e){let q=records.get(e);if(!q){q={clock:0,hp:e.hp,speed:0,hurt:0,hurtGate:0,shot:0,special:0,events:[],stage:e.identityStage||1,shield:e.identityShield||0,dying:false,death:0,done:false};records.set(e,q)}return q}
 function cue(e,kind){const q=rec(e);q.events.push({kind,age:0,duration:kind==='death'?DEATH:kind==='shot'?SHOT:kind==='break'?.42:.8});if(q.events.length>8)q.events.shift();
  if(globalThis.HimikoSettings?.get?.().screenShake!==false)screenShake=Math.max(screenShake,{shot:1.2,special:2.8,stage:3,death:3.6,break:1}[kind]||0);
  if(kind==='shot'||kind==='break')globalThis.HimikoSoundDesign?.play?.('impact.explosion',0,{x:e.x,y:e.y});
 }
 function progress(e,special){const left=special?e.identityCharge:e.tele,max=special?(e.presentationChargeMax||1.25):(e.presentationTeleMax||.94);return clamp(1-left/Math.max(.01,max))}
 function pose(e){const q=rec(e);let state='idle',frame=0;
  if(q.dying){state='death';frame=Math.min(5,Math.floor(q.death/DEATH*6))}
  else if(e.identityCharge>0){state='special';frame=Math.min(2,Math.floor(progress(e,true)*3))}
  else if(q.special>0){state='special';frame=3+Math.min(2,Math.floor((1-q.special/SPECIAL)*3))}
  else if(e.tele>0){state='attack';frame=Math.min(2,Math.floor(progress(e,false)*3))}
  else if(q.shot>0){state='attack';frame=3+Math.min(2,Math.floor((1-q.shot/SHOT)*3))}
  else if(q.hurt>0&&!(e.identityShield>0)){state='hurt';frame=Math.min(5,Math.floor((1-q.hurt/HURT)*6))}
  else if(e.identityShield>0){state='special';frame=4+Math.floor(q.clock*4)%2}
  else {state=q.speed>5||e.entering?'move':'idle';frame=Math.floor(q.clock*(state==='move'?7:5))%6}
  return{state,frame,row:STATES.indexOf(state),anchor:[256,248],size:SIZE};
 }
 function tick(e,dt){if(frozen())return;const q=rec(e),step=Math.max(0,Math.min(.1,Number(dt)||0));q.clock+=step;
  for(const name of ['shot','special','hurt','hurtGate'])q[name]=Math.max(0,q[name]-step);
  q.events.forEach(a=>a.age+=step);q.events=q.events.filter(a=>a.age<a.duration);
  if(!q.dying&&e.hp<q.hp&&q.hurtGate<=0){q.hurt=HURT;q.hurtGate=.6}q.hp=e.hp;
 }
 function release(e,special=false){const q=rec(e);if(q.dying)return;if(special)q.special=SPECIAL;else q.shot=SHOT;q.hurt=0;cue(e,special?'special':'shot')}
 const oldShoot=enemyShoot;
 enemyShoot=function(e){if(!handles(e))return oldShoot(e);if(rec(e).dying)return;const result=oldShoot(e);release(e);return result};
 const oldSignature=executeBossSignature;
 executeBossSignature=function(e){if(!handles(e))return oldSignature(e);if(rec(e).dying)return;const result=oldSignature(e);release(e,true);return result};
 const oldUpdateEnemy=updateEnemy;
 updateEnemy=function(e,dt){if(!handles(e))return oldUpdateEnemy(e,dt);if(frozen())return;const q=rec(e);tick(e,dt);
  if(q.dying){q.death=Math.min(DEATH,q.death+Math.max(0,Math.min(.1,dt)));q.done=q.death>=DEATH-1e-8;e.tele=0;e.identityCharge=0;e.identityShield=0;e.contact=0;e.hp=q.done?0:.001;return}
  const ox=e.x,oy=e.y;const result=oldUpdateEnemy(e,dt);q.speed=Math.hypot(e.x-ox,e.y-oy)/Math.max(.001,dt);
  if((e.identityStage||1)>q.stage){q.stage=e.identityStage;cue(e,'stage')}
  if(q.shield>0&&!(e.identityShield>0))cue(e,'break');q.shield=e.identityShield||0;
  return result;
 };
 // Outer interception prevents rewards/kill counters firing during collapse.
 const oldKill=kill;
 kill=function(e){if(!handles(e))return oldKill(e);if(e.dead)return;const q=rec(e);if(q.done)return oldKill(e);
  if(!q.dying){q.dying=true;q.death=0;q.shot=q.special=q.hurt=0;q.events.length=0;e.tele=e.identityCharge=e.identityShield=e.contact=0;cue(e,'death');globalThis.HimikoSoundDesign?.play?.('boss.death',0,{x:e.x,y:e.y})}e.hp=.001;
 };
 // Replaced by the four local panels, not stacked over the legacy global box.
 const oldTheme=drawBossChargeTheme;
 drawBossChargeTheme=function(e,form){if(!handles(e))return oldTheme(e,form)};
 const oldIdentity=drawBossIdentity;
 drawBossIdentity=function(e){if(!handles(e))return oldIdentity(e)};
 function ring(cx,cy,r,alpha,ratio=1,rotation=0){x.save();x.globalAlpha*=alpha;x.strokeStyle='#ffae4d';x.lineWidth=1.5;
  for(let i=0;i<8;i++){const a=i*Math.PI/4+rotation;x.beginPath();x.ellipse(cx,cy,r,r*ratio,0,a,a+.56);x.stroke()}x.restore();
 }
 function spark(cx,cy,r,a){x.save();x.globalAlpha*=a;x.fillStyle='#ffe7ae';x.beginPath();x.moveTo(cx-r,cy);x.lineTo(cx-1.5,cy-1.5);x.lineTo(cx,cy-r);x.lineTo(cx+1.5,cy-1.5);x.lineTo(cx+r,cy);x.lineTo(cx+1.5,cy+1.5);x.lineTo(cx,cy+r);x.lineTo(cx-1.5,cy+1.5);x.closePath();x.fill();x.restore()}
 function panels(e,amount,alpha){const q=rec(e),r=64+amount*5;
  x.save();x.strokeStyle='#ffb957';x.lineWidth=1.5;
  for(let i=0;i<4;i++){
   const a=i*Math.PI/2+Math.PI/4,cx=e.x+Math.cos(a)*r,cy=e.y+Math.sin(a)*r*.76;
   x.save();x.translate(cx,cy);x.rotate(a+Math.PI/2);x.globalAlpha*=alpha;
   x.beginPath();x.moveTo(-18,-7);x.lineTo(-13,-12);x.lineTo(13,-12);x.lineTo(18,-7);x.lineTo(18,7);x.lineTo(13,12);x.lineTo(-13,12);x.lineTo(-18,7);x.closePath();x.stroke();
   x.fillStyle='#ff9630';x.globalAlpha*=.11;x.fill();x.restore();
   if(detail()>.6){x.save();x.globalAlpha*=alpha*.5;x.beginPath();x.moveTo(e.x+Math.cos(a)*45,e.y+Math.sin(a)*30);x.lineTo(cx,cy);x.stroke();x.restore()}
   spark(cx,cy,2+Math.sin(q.clock*6+i)*.6,alpha*.6);
  }x.restore();
 }
 function vfx(e,front){const q=rec(e),dtl=detail(),charging=e.identityCharge>0||e.tele>0,p=charging?progress(e,e.identityCharge>0):0;
  x.save();x.globalCompositeOperation='source-over';
  if(!front){
   if(e.identityCharge>0)panels(e,p,.2+p*.5);
   else if(e.identityShield>0&&!q.dying)panels(e,1,.6*Math.min(1,e.identityShield/.4));
   if(charging){
    ring(e.x,e.y+50,54+p*12,.24+p*.35,.3,-q.clock*.7);
    if(e.identityCharge>0)ring(e.x,e.y,84-p*24,.2+p*.2,1,q.clock*.4);
    else if(e.attack==='spiral'){for(let i=0;i<3;i++){const a=q.clock*2+i*2.094;spark(e.x+Math.cos(a)*(40-p*26),e.y+Math.sin(a)*(40-p*26),3,.7)}}
    else if(e.attack==='nova')ring(e.x,e.y,42-p*24,.55);
    else if(e.attack==='sweep'){x.save();x.strokeStyle='#ffb957';x.globalAlpha*=.5;x.lineWidth=2;x.beginPath();x.arc(e.x,e.y,28,Math.PI*p,Math.PI*p+Math.PI*.75);x.stroke();x.restore()}
    else if(e.attack==='seekers')for(let i=0;i<3;i++)spark(e.x+(i-1)*11,e.y-16-p*5,3+p,.7);
   }
   for(const event of q.events){const t=event.age/event.duration,fade=1-t;
    if(event.kind==='break'){panels(e,1+t*3,fade*.6);continue}
    if(event.kind==='shot')continue;
    ring(e.x,e.y+45,20+t*90,fade*.7,.32,t);
    if(event.kind==='special')ring(e.x,e.y,20+t*72,fade*.35,1,-t);
    const n=Math.round(12*dtl);
    for(let i=0;i<n;i++){const a=i*Math.PI*2/n,dist=26+t*65;spark(e.x+Math.cos(a)*dist,e.y+Math.sin(a)*dist*.6-t*18,2*fade+.5,fade*.75)}
   }
  }else{
   if(charging&&!q.dying){ring(e.x,e.y,17-p*10,.5);spark(e.x,e.y,2+p*4,.65)}
   for(const event of q.events){const t=event.age/event.duration,fade=1-t;
    if(event.kind==='shot'||event.kind==='special'){
     spark(e.x,e.y,(event.kind==='special'?16:11)*fade,fade*.85);ring(e.x,e.y,4+t*25,fade*.5);
     if(event.kind==='special'&&dtl>.5)for(const dx of[-53,53])for(const dy of[-23,29])spark(e.x+dx,e.y+dy,8*fade,fade*.65);
    }
    if(event.kind==='death'&&t<.45){ring(e.x,e.y,24*(1-t/.45),.5);spark(e.x,e.y,8*(1-t/.45),.7)}
   }
  }x.restore();
 }
 const oldDraw=drawDetailedVirus;
 function draw(e){if(e.dead)return;const q=rec(e),p=pose(e);vfx(e,false);
  if(ready()){
   x.save();x.imageSmoothingEnabled=false;x.globalAlpha*=q.dying?Math.min(1,(DEATH-q.death)/.2):1;
   // The same fixed center is also the projectile origin and damage center.
   x.drawImage(image,p.frame*512,p.row*512,512,512,e.x-SIZE/2,e.y-SIZE*248/512,SIZE,SIZE);x.restore();
  }else oldDraw(e); // Keep the old approved game art while the atlas loads.
  vfx(e,true);
 }
 drawDetailedVirus=function(e){return handles(e)?draw(e):oldDraw(e)};
 const oldHas=hasDetailedVirus;
 hasDetailedVirus=function(e){return handles(e)?ready()||oldHas(e):oldHas(e)};
 if(globalThis.HimikoEnemyArt)globalThis.HimikoEnemyArt=Object.freeze({...HimikoEnemyArt,willDraw:hasDetailedVirus});
 globalThis.HimikoFirewallAnimation=Object.freeze({handles,ready,pose,tick,release,draw,states:STATES,assets:ROOT+'atlas.png',deathDuration:DEATH,
  snapshot:e=>{const q=rec(e);return{...pose(e),clock:q.clock,speed:q.speed,dying:q.dying,death:q.death,done:q.done,shield:e.identityShield>0,events:q.events.map(a=>a.kind),layer:'boss-world-before-player'}}});
})();
