/* Deadlock: grounded gait, antenna deployment and sustained dome channeling. */
(() => {
 'use strict';
 const ROOT='assets/viruses/deadlock-jammer-v1/',SIZE=112,PX=256,PY=365,GROUND=460;
 const art={},records=new WeakMap(),defeated=new WeakSet(),wrecks=[];
 for(const n of ['walk','deploy','channel','death']){art[n]=new Image();art[n].src=ROOT+n+'.png?v=1';}
 const area={};for(const n of ['dome-charge','ground-pulse']){area[n]=new Image();area[n].src=ROOT+n+'.png?v=1';}
 const areaReady=n=>area[n]?.complete&&area[n].naturalWidth===1536&&area[n].naturalHeight===1024;
 function areaFrame(n,frame,cx,cy,r,alpha){const im=area[n];if(!areaReady(n))return false;
  x.save();x.globalCompositeOperation='screen';x.globalAlpha=alpha;
  // Eight cells, four columns/two rows. Black is neutral under screen blending.
  x.drawImage(im,(frame%4)*384,Math.floor(frame/4)*512,384,512,cx-r*1.08,cy-r*1.34,r*2.16,r*2.16);x.restore();return true;
 }
 function drawDome(d){if(!areaReady('dome-charge'))return false;const progress=Math.max(0,Math.min(.999,1-d.life/d.maxLife));
  areaFrame('dome-charge',Math.floor(progress*8),d.x,d.y,d.radius,.88);
  // The art is perspective-drawn; this contour remains the exact gameplay boundary.
  x.save();x.strokeStyle='#8cfbd9';x.fillStyle='#65f0d0';x.globalAlpha=.045;x.beginPath();x.arc(d.x,d.y,d.radius,0,Math.PI*2);x.fill();x.globalAlpha=.75;x.lineWidth=2;x.stroke();
  x.lineWidth=4;x.strokeStyle='#e9fff8';x.beginPath();x.arc(d.x,d.y,d.radius,-Math.PI/2,-Math.PI/2+Math.PI*2*progress);x.stroke();x.restore();return true;
 }
 function drawShock(s){return areaFrame('ground-pulse',Math.min(7,Math.floor((1-s.life/s.maxLife)*8)),s.x,s.y,s.radius,.95);}
 const ready=im=>!!(im?.complete&&im.naturalWidth===4096&&im.naturalHeight===512);
 const handles=e=>e?.type==='threadlock'&&!e.boss;
 function record(e){if(!records.has(e))records.set(e,{travel:0,moving:false,mirror:P.x>e.x?-1:1,age:0,state:e.threadState});return records.get(e);}
 function pose(e){
  const d=record(e),clamp=f=>Math.max(0,Math.min(7,f));
  if(e.threadState==='tracking')return{state:'deploy',frame:clamp(Math.floor((1-e.threadTimer/.7)*7))};
  if(e.threadState==='locked')return{state:'deploy',frame:7};
  if(e.threadState==='dome')return{state:'channel',frame:Math.floor(d.age*8)%8};
  if(e.threadState==='recovery')return{state:'deploy',frame:clamp(7-Math.floor(d.age/.65*8))};
  return{state:'walk',frame:d.moving?((Math.floor(d.travel/4)%8)+8)%8:0};
 }
 const oldUpdate=updateEnemy;
 updateEnemy=function(e,dt){
  if(!handles(e)||e.dead)return oldUpdate(e,dt);
  const d=record(e),ox=e.x,oy=e.y,previous=e.threadState;
  const result=oldUpdate(e,dt);
  if(P.freeze>0)return result;
  if(previous!==e.threadState){d.age=0;d.state=e.threadState;}else d.age+=Math.max(0,dt);
  const dx=e.x-ox,dy=e.y-oy,dist=Math.hypot(dx,dy);d.moving=dist>.01;
  if(d.moving)d.travel+=Math.min(dist,20)*((P.x-ox)*dx+(P.y-oy)*dy<0?-1:1);
  // Only horizontal reflection; never rotate this illustrated body upside down.
  if(e.threadState==='idle'||e.entering){if(P.x>e.x+12)d.mirror=-1;else if(P.x<e.x-12)d.mirror=1;}
  return result;
 };
 function paint(im,frame,px,py,mirror){x.translate(px,py);x.scale(mirror,1);x.imageSmoothingEnabled=false;x.drawImage(im,frame*512,0,512,512,-SIZE*PX/512,-SIZE*PY/512,SIZE,SIZE);}
 const oldDraw=drawDetailedVirus;
 drawDetailedVirus=function(e){
  if(!handles(e))return oldDraw(e);if(e.dead)return;
  const p=pose(e);let im=art[p.state],frame=p.frame;
  if(!ready(im)){im=art.walk;frame=0;}if(!ready(im))return oldDraw(e);
  x.save();if(e.hit>0||e.threadInterrupted>0)x.filter='brightness(1.5) saturate(.6)';
  paint(im,frame,e.x,e.y,record(e).mirror);x.restore();
 };
 const oldGround=drawEnemyGrounding;
 drawEnemyGrounding=function(e){
  if(!handles(e)||!ready(art.walk))return oldGround(e);if(e.dead||e.entering)return;
  x.save();x.globalAlpha=.25;x.fillStyle='#050609';x.beginPath();x.ellipse(e.x,e.y+(GROUND-PY)*SIZE/512,25,5,0,0,Math.PI*2);x.fill();x.restore();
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
  for(let i=wrecks.length-1;i>=0;i--){const w=wrecks[i];if(!paused)w.age+=Math.max(0,Number(dt)||0);if(w.age>=1.6||w.phase!==phase||state==='start')wrecks.splice(i,1);}
  return oldGameUpdate(dt);
 };
 const oldSpawn=spawnWave;spawnWave=function(...args){wrecks.length=0;return oldSpawn(...args);};
 function drawDefeats(){
  const im=ready(art.death)?art.death:ready(art.walk)?art.walk:null;if(!im)return;
  for(const w of wrecks){if(w.phase!==phase)continue;x.save();x.globalAlpha=Math.min(1,Math.max(0,(1.6-w.age)/.3));paint(im,im===art.death?Math.min(7,Math.floor(w.age/.16)):0,w.x,w.y,w.mirror);x.restore();}
 }
 globalThis.HimikoDeadlockJammerArt=Object.freeze({version:'1.1.0',pose,drawDefeats,drawDome,drawShock,areaReady,snapshot:e=>({...record(e),pose:pose(e)}),defeatSnapshot:()=>({count:wrecks.length,ages:wrecks.map(w=>w.age)}),assets:Object.freeze(Object.fromEntries([...Object.keys(art),...Object.keys(area)].map(n=>[n,ROOT+n+'.png'])))});
})();
