/* Shogun presentation only: clocks/poses never apply damage or alter combat cadence. */
(() => {
 'use strict';
 const art=globalThis.HimikoShogunArt;
 if(!art)return;
 let scene='',sceneTime=0,line=-1,lineTime=0;
 const clip=(value,min,max)=>Math.max(min,Math.min(max,value));
 function frameAt(meta,seconds,loop=meta.loop){
  const total=meta.durations.reduce((a,b)=>a+b,0);
  let time=Math.max(0,seconds||0);
  if(loop)time%=total;else if(time>=total)return meta.frames-1;
  for(let i=0;i<meta.frames;i++){if(time+1e-9<meta.durations[i])return i;time-=meta.durations[i];}
  return meta.frames-1;
 }
 function tickScene(dt,conversation,isPaused){
  const next=conversation?.active?conversation.scene:'';
  if(scene!==next){scene=next;sceneTime=0;line=-1;lineTime=0;}
  if(line!==conversation?.index){line=conversation?.index??-1;lineTime=0;}
  if(!isPaused){sceneTime+=clip(dt||0,0,.1);lineTime+=clip(dt||0,0,.1);}
 }
 function tickActor(e,dt){
  const before=e.shogunLastPosition;
  const distance=before?Math.hypot(e.x-before.x,e.y-before.y):0;
  e.shogunLastPosition={x:e.x,y:e.y};
  e.shogunIdleTime=(e.shogunIdleTime||0)+dt;
  if(e.animMoving)e.shogunGait=(e.shogunGait||0)+Math.min(distance/136,dt*3);
  e.shogunRetreat=Boolean(before&&((e.x-before.x)*(e.facing||1)<-.01));
  if(e.dashTime>0){
   e.shogunTrailClock=(e.shogunTrailClock||0)+dt;
   if(e.shogunTrailClock>=.035){
    e.shogunTrailClock=0;
    (e.shogunTrail||(e.shogunTrail=[])).push({x:e.x,y:e.y,facing:e.facing,frame:activeDashFrame(e)});
    if(e.shogunTrail.length>3)e.shogunTrail.shift();
   }
  }else {e.shogunTrail=[];e.shogunTrailClock=0;}
 }
 function activeDashFrame(e){return 2+Math.min(2,Math.floor(clip(1-(e.dashTime||0)/.19,0,.999)*3));}
 function pose(e,conversation){
  const flipX=(e.facing||1)<0;
  const result=(name,frame)=>({name,frame,flipX});
  if(e.shogunDefeated){
   if(conversation?.scene==='shogun-defeat'&&conversation.index===4)return result('defeat',lineTime<.85?5:7);
   return result('defeat',frameAt(art.sheets.defeat,e.shogunDefeatTime||0,false));
  }
  if(conversation?.active&&conversation.scene==='final-enter')return result('taunt',sceneTime<3?frameAt(art.sheets.taunt,sceneTime,false):3);
  if(e.kickTime>0)return result('capoeira',frameAt(art.sheets.capoeira,clip(.48-e.kickTime,0,.48),false));
  if(e.dashTime>0)return result('dash',activeDashFrame(e));
  if(e.dashAnim>0)return result('dash',5+Math.min(2,Math.floor(clip(1-e.dashAnim/.34,0,.999)*3)));
  // Damage must never hide a kick/dash which still has active collision.
  if(e.hurtAnim>0)return result('hurt',frameAt(art.sheets.hurt,clip(.34-e.hurtAnim,0,.34),false));
  const shooting=e.shootAnim>0||(e.fireClock>0&&e.fireClock<.12);
  if(e.animMoving){
   const meta=art.sheets[shooting?'run-shoot':'run'];
   const total=meta.durations.reduce((a,b)=>a+b,0),gait=(e.shogunGait||0)%total;
   return result(shooting?'run-shoot':'run',frameAt(meta,e.shogunRetreat?total-gait:gait,true));
  }
  if(e.shootAnim>0){
   // A projectile already exists on this tick: start at recoil, not draw-weapon preparation.
   const age=.5-e.shootAnim;
   return result('shoot',age<.045?3:age<.1?4:age<.22?5:age<.34?6:7);
  }
  if(e.fireClock>0&&e.fireClock<.12)return result('shoot',e.fireClock>.06?1:2);
  if(e.dashClock>0&&e.dashClock<.10)return result('dash',e.dashClock>.05?0:1);
  return result('idle',frameAt(art.sheets.idle,e.shogunIdleTime||0,true));
 }
 globalThis.HimikoShogunAnimation=Object.freeze({version:'2.0.0',frameAt,tickActor,tickScene,pose,sceneClock:()=>sceneTime,art});
})();
