/* DDoS B: distance-driven gait and recoil triggered by real packet rows. */
(() => {
 'use strict';
 const ROOT='assets/viruses/ddos-fan-v1/',SIZE=116,PIVOT_X=256,PIVOT_Y=335,GROUND=420;
 const SHOT_SECONDS=.2,CLOSE_SECONDS=.32,DEATH_SECONDS=1.37;
 const art={},records=new WeakMap(),defeated=new WeakSet(),wrecks=[];
 for(const name of ['walk','deploy','shoot','death']){art[name]=new Image();art[name].src=ROOT+name+'.png?v=1';}
 const ready=im=>!!(im?.complete&&im.naturalWidth===4096&&im.naturalHeight===512);
 const handles=e=>e?.type==='ddos'&&!e.boss;
 function record(e){
  if(!records.has(e))records.set(e,{travel:0,moving:false,mirror:P.x>e.x?-1:1,shot:-1,close:-1,volleys:0});
  return records.get(e);
 }
 function pose(e){
  const d=record(e);
  if(e.ddosCharge>0)return{state:'deploy',frame:Math.max(0,Math.min(7,Math.floor((1-e.ddosCharge/.55)*8)))};
  if(d.shot>=0)return{state:'shoot',frame:Math.min(7,Math.floor(d.shot/SHOT_SECONDS*8))};
  if(e.ddosRows>0)return{state:'deploy',frame:7};
  if(d.close>=0)return{state:'deploy',frame:Math.max(0,7-Math.floor(d.close/CLOSE_SECONDS*8))};
  return{state:'walk',frame:d.moving?((Math.floor(d.travel/5)%8)+8)%8:0};
 }
 function onVolley(e){if(handles(e)){const d=record(e);d.shot=0;d.close=-1;d.volleys++;}}
 const oldUpdate=updateEnemy;
 updateEnemy=function(e,dt){
  if(!handles(e)||e.dead)return oldUpdate(e,dt);
  const d=record(e),ox=e.x,oy=e.y;
  if(!(P.freeze>0)){
   if(d.close>=0){d.close+=Math.max(0,dt);if(d.close>=CLOSE_SECONDS)d.close=-1;}
   if(d.shot>=0){d.shot+=Math.max(0,dt);if(d.shot>=SHOT_SECONDS-1e-8){d.shot=-1;if(!(e.ddosRows>0))d.close=0;}}
  }
  const result=oldUpdate(e,dt);
  const dx=e.x-ox,dy=e.y-oy,distance=Math.hypot(dx,dy);
  d.moving=distance>.01;
  if(d.moving)d.travel+=Math.min(distance,20)*((P.x-ox)*dx+(P.y-oy)*dy<0?-1:1);
  // Never turn the isometric body upside down. Lock aim during the full burst.
  const tx=e.ddosCharge>0||e.ddosRows>0||d.shot>=0?e.ddosTargetX:P.x;
  if(Number.isFinite(tx)){if(tx>e.x+12)d.mirror=-1;else if(tx<e.x-12)d.mirror=1;}
  return result;
 };
 const oldDraw=drawDetailedVirus;
 drawDetailedVirus=function(e){
  if(!handles(e))return oldDraw(e);if(e.dead)return;
  const selected=pose(e),d=record(e);
  let im=art[selected.state],frame=selected.frame;
  if(!ready(im)){im=art.walk;frame=0;}if(!ready(im))return oldDraw(e);
  x.save();x.imageSmoothingEnabled=false;x.translate(e.x,e.y);x.scale(d.mirror,1);
  if(e.hit>0)x.filter='brightness(1.45) saturate(.65)';
  x.drawImage(im,frame*512,0,512,512,-SIZE*PIVOT_X/512,-SIZE*PIVOT_Y/512,SIZE,SIZE);x.restore();
 };
 const oldGround=drawEnemyGrounding;
 drawEnemyGrounding=function(e){
  if(!handles(e)||!ready(art.walk))return oldGround(e);if(e.dead||e.entering)return;
  x.save();x.globalAlpha=.25;x.fillStyle='#050609';x.beginPath();
  x.ellipse(e.x,e.y+(GROUND-PIVOT_Y)*SIZE/512,30,6,0,0,Math.PI*2);x.fill();x.restore();
 };
 const oldKill=kill;
 kill=function(e){
  const w=handles(e)&&!e.dead&&!defeated.has(e)?{x:e.x,y:e.y,mirror:record(e).mirror,age:0,phase}:null;
  const result=oldKill(e);
  if(w&&e.dead&&!defeated.has(e)){defeated.add(e);wrecks.push(w);if(wrecks.length>64)wrecks.shift();}
  return result;
 };
 const oldGameUpdate=update;
 update=function(dt){
  for(let i=wrecks.length-1;i>=0;i--){const w=wrecks[i];if(!paused)w.age+=Math.max(0,Number(dt)||0);
   if(w.age>=DEATH_SECONDS||w.phase!==phase||state==='start')wrecks.splice(i,1);}
  return oldGameUpdate(dt);
 };
 const oldSpawn=spawnWave;
 spawnWave=function(...args){wrecks.length=0;return oldSpawn(...args);};
 function deathFrame(age){let t=Math.max(0,age)*1000;for(const [i,ms]of [70,90,120,140,170,190,240,350].entries()){t-=ms;if(t<0)return i;}return 7;}
 function drawDefeats(){
  const im=ready(art.death)?art.death:ready(art.walk)?art.walk:null;if(!im)return;
  for(const w of wrecks){if(w.phase!==phase)continue;
   x.save();x.imageSmoothingEnabled=false;x.globalAlpha=Math.min(1,Math.max(0,(DEATH_SECONDS-w.age)/.25));
   x.translate(w.x,w.y);x.scale(w.mirror,1);
   if(im===art.walk)x.filter='brightness(.4)';
   x.drawImage(im,(im===art.death?deathFrame(w.age):0)*512,0,512,512,-SIZE*PIVOT_X/512,-SIZE*PIVOT_Y/512,SIZE,SIZE);x.restore();
  }
 }
 globalThis.HimikoDdosFanArt=Object.freeze({version:'1.0.0',pose,onVolley,drawDefeats,deathFrame,
  snapshot:e=>({...record(e),pose:pose(e)}),defeatSnapshot:()=>({count:wrecks.length,ages:wrecks.map(w=>w.age)}),
  assets:Object.freeze(Object.fromEntries(Object.keys(art).map(n=>[n,ROOT+n+'.png']))) });
})();
