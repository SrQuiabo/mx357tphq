/* Neon presentation only. No combat timers, input, hitboxes or damage are changed. */
(() => {
 'use strict';
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,Number(v)||0));
 const enabled=()=>globalThis.HimikoSkins?.currentId()==='neon_v2'&&!!globalThis.HimikoNeonArt;
 const effectImage=new Image();let effectLoaded=false;
 function specialState(){
  if(!enabled())return null;
  if(state==='opening')return 'arrival';
  if(!(P.himikoV3Dying||state==='dying'||P.himikoV3HurtClock>0||P.himikoV3DashClock>0||P.himikoV3CastClock>0)&&+(P.school||P.magic||P.classId||1)===2&&P.himikoV3ShootClock>0)return 'melee';
  return null;
 }
 function frameAt(name,p,config,extra={}){
  if(name==='idle'){
   const durations=config.assets?.idle?.durations||Array(8).fill(.2);
   let time=(p.himikoV3Clock||0)%durations.reduce((a,b)=>a+b,0);
   for(let f=0;f<durations.length;f++){if(time<durations[f])return f;time-=durations[f];}return 0;
  }
  if(name==='run'||name==='run_shoot'){
   const meta=config.assets?.[name],frames=meta?.frames||8;
   // One shared distance clock: toggling fire never resets the planted foot.
   const travel=(p.neonGaitClock??p.runTime??0)*150;
   const cycles=meta?.cycleDistance?travel/meta.cycleDistance:travel/100;
   return ((Math.floor(cycles*frames+1e-9)%frames)+frames)%frames;
  }
  if(name==='arrival')return Math.min(7,Math.floor(clamp(extra.arrival)*8));
  if(name==='sleep')return Math.min(7,Math.floor(clamp(extra.sleep)*8));
  if(name==='shoot'){
   if(!(p.himikoV3ShootClock>0))return 2;
   const t=p.himikoV3ShootElapsed||0;
   return t<.05?3:t<.11?4:t<.23?5:t<config.shootDuration-.08?6:7;
  }
  if(name==='melee')return Math.min(7,3+Math.floor(clamp((p.himikoV3ShootElapsed||0)/config.shootDuration)*5));
  if(name==='cast'){
   const t=p.himikoV3CastElapsed||0;
   if(!p.himikoV3CastReleased)return Math.min(3,Math.floor(clamp(t/config.castReleaseAt)*4));
   return Math.min(7,4+Math.floor(clamp((t-config.castReleaseAt)/(config.castDuration-config.castReleaseAt))*4));
  }
  if(name==='dash'&&extra.dash?.active)return Math.min(5,1+Math.floor(clamp(extra.dash.elapsed/extra.dash.duration)*5));
  if(name==='dash')return p.himikoV3DashClock>0?Math.min(7,6+Math.floor(clamp(1-p.himikoV3DashClock/config.dashDuration)*2)):7;
  const duration=name==='hurt'?config.hurtDuration:config.deathDuration;
  const t=name==='hurt'?duration-(p.himikoV3HurtClock||0):(p.himikoV3DeathClock||0);
  const frames=config.assets?.[name]?.frames||8;
  return Math.min(frames-1,Math.floor(clamp(t/duration)*frames));
 }
 function frame(name){
  const opening=state==='opening'?globalThis.HimikoOpeningSequence?.snapshot?.():null;
  return frameAt(name,P,himikoV3Config(),{arrival:opening?(opening.elapsed-opening.himikoHiddenUntil)/(opening.controlAt-opening.himikoHiddenUntil):0,dash:globalThis.HimikoDash?.snapshot?.()});
 }
 function tick(dt,oldX,oldY){
  if(!enabled()||state!=='play'||paused)return;
  const distance=Math.hypot(P.x-oldX,P.y-oldY);
  if(P.moving&&distance<Math.max(80,P.speed*dt*2)&&!globalThis.HimikoDash?.active?.())P.neonGaitClock=(P.neonGaitClock||0)+distance/150;
 }
 function effect(row,phase,px,py,size,alpha=1,angle=0){
  const vfx=globalThis.HimikoNeonArt?.vfx;if(!vfx)return false;
  if(!effectLoaded){effectImage.src=vfx.src;effectLoaded=true;}
  if(!effectImage.complete||effectImage.naturalWidth!==1024||phase>=1||phase<0)return false;
  x.save();x.globalAlpha*=alpha;x.translate(px,py);x.rotate(angle);
  x.drawImage(effectImage,Math.min(3,Math.floor(phase*4))*256,row*256,256,256,-size/2,-size/2,size,size);x.restore();return true;
 }
 function drawBehind(name,f){
  if(!enabled())return;
  const settings=globalThis.HimikoSettings?.get?.()||{};
  const low=settings.graphics==='performance';
  if(name==='hurt'&&!low)effect(2,(himikoV3Config().hurtDuration-P.himikoV3HurtClock)/.3,0,-14,94,.35);
  if(name==='arrival'&&!low){const opening=globalThis.HimikoOpeningSequence?.snapshot?.();if(opening)effect(3,(opening.elapsed-opening.himikoHiddenUntil)/1.1,0,20,95,.5);}
 }
 function drawFront(name,f){
  if(!enabled())return;
  const muzzle=himikoV3Muzzle(name,f);if(!muzzle)return;
  if((name==='shoot'||name==='run_shoot')&&P.himikoV3ShootClock>0&&P.himikoV3ShootElapsed<.12){
   if(!muzzle.embedded)effect(0,P.himikoV3ShootElapsed/.12,muzzle.x,muzzle.y,24,.8,muzzle.angle);
  }
  if(name==='cast'&&P.himikoV3BazookaFx>0){
   effect(0,(.42-P.himikoV3BazookaFx)/.2,muzzle.x,muzzle.y,35,.8,-Math.PI/2);
  }
 }
 function clipDeath(){
  const t=clamp((P.himikoV3DeathClock/himikoV3Config().deathDuration-.34)/.66);
  if(!t)return;
  x.beginPath();
  for(let row=0;row<12;row++)for(let col=0;col<12;col++){
   const delay=((col*17+row*31)%29)/29*.3+(1-row/12)*.7;
   if(delay>=t)x.rect(-64+col*11,-92+row*11,11,11);
  }
  x.clip();
 }
 function drawBits(){
  if(!enabled())return;
  const t=clamp(P.himikoV3DeathClock/himikoV3Config().deathDuration),fade=Math.min(1,t*5)*clamp((1-t)*4);
  if(t<.34)return;
  x.save();x.textAlign='center';x.font='bold 6px monospace';x.globalAlpha*=fade*.8;
  for(let i=0;i<22;i++){
   const rise=(t-.34)*(20+i%5*5);x.fillStyle=i%3?'#53b9ff':'#a8deff';
   x.fillText(i%2?'1':'0',(i*29%55)-27,15-(i*17%40)-rise);
  }
  x.restore();
 }
 function sleepPose(progress){
  const p=clamp(progress),position=p*8,frame=Math.min(7,Math.floor(position)),local=position-frame;
  // A 140 ms scan bridges each pose change within the existing 5.2 second intro.
  const transition=frame>0?clamp(local/.22):1;
  const wave=Math.sin(Math.PI*transition),rest=clamp(1-p/.42);
  return {progress:p,frame,transition,glitch:frame>=2?wave*(frame>=4?1:.45):0,
   breath:Math.sin(p*5.2*3.2)*.016*rest,settle:frame>=4?Math.sin(local*Math.PI)*.012:0};
 }
 function drawSleep(px,py,progress){
  if(!enabled()||!himikoV3Ready('sleep'))return false;
  const pose=sleepPose(progress),p=pose.progress,side=P.facing||1;
  const low=globalThis.HimikoSettings?.get?.().graphics==='performance';
  x.save();x.translate(px,py);
  // Ground stays fixed while the breathing body rises very slightly.
  x.save();x.globalAlpha*=.24;x.fillStyle='#120d20';x.beginPath();x.ellipse(0,29,26-9*clamp((p-.5)*2),4,0,0,Math.PI*2);x.fill();x.restore();
  const wake=clamp((p-.72)/.28);
  if(wake>0&&wake<1){x.save();x.globalAlpha*=Math.sin(wake*Math.PI)*.4;x.strokeStyle='#7ddfff';x.lineWidth=1.5;x.beginPath();x.ellipse(0,29,12+wake*35,3+wake*9,0,0,Math.PI*2);x.stroke();x.restore();}
  x.save();x.translate(0,29);x.scale(1-pose.breath*.4,1+pose.breath+pose.settle);x.translate(0,-29);
  const split=40-120*pose.transition;
  if(pose.transition<1){
   // Complementary clips keep one silhouette, avoiding a doubled face or body.
   x.save();x.beginPath();x.rect(-76,-90,152,Math.max(0,split+90));x.clip();drawHimikoV3Frame('sleep',pose.frame-1);x.restore();
   x.save();x.beginPath();x.rect(-76,split,152,140);x.clip();drawHimikoV3Frame('sleep',pose.frame);x.restore();
  }else drawHimikoV3Frame('sleep',pose.frame);
  if(pose.glitch>.01){
   const clock=Math.floor(p*5.2*60),strips=low?2:5;
   for(let i=0;i<strips;i++){
    const top=split-13+i*5,shift=side*((clock+i*3)%5-2)*pose.glitch*1.5;
    x.save();x.beginPath();x.rect(-65,top,130,3);x.clip();x.translate(shift,0);x.globalCompositeOperation='screen';
    if(!low)x.filter=i%2?'hue-rotate(75deg) saturate(1.6)':'hue-rotate(285deg) saturate(1.6)';
    drawHimikoV3Frame('sleep',pose.frame,.23*pose.glitch);x.restore();
   }
   x.save();x.globalAlpha*=pose.glitch*.45;x.fillStyle='#8beaff';x.fillRect(-26,split,52,1);x.restore();
  }
  x.restore();
  if(p<.34){
   x.save();x.textAlign='center';x.font='bold 7px monospace';x.fillStyle='#acbaff';
   for(let i=0;i<3;i++){const t=(p*2.2+i/3)%1;x.globalAlpha=.55*Math.sin(t*Math.PI)*clamp((.34-p)/.08);x.fillText('z',side*(19+t*12),-32-t*19);}
   x.restore();
  }
  if(!low&&p>.22&&p<.98){
   x.save();const alpha=Math.sin(clamp((p-.22)/.76)*Math.PI);
   for(let i=0;i<9;i++){const t=(p*1.7+i*.137)%1,px=Math.sin(i*2.4)*32,py=24-t*69;
    x.globalAlpha=alpha*Math.sin(t*Math.PI)*.42;x.fillStyle=i%3?'#75dfff':'#b19bff';x.fillRect(px,py,2,2);
   }x.restore();
  }
  x.restore();return true;
 }
 globalThis.HimikoNeonMotion=Object.freeze({enabled,specialState,frameAt,frame,tick,drawBehind,drawFront,clipDeath,drawBits,drawSleep,sleepPose,effect});
})();
