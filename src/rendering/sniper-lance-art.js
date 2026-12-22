/* Sniper A: patas apoiadas, disparo com amortecimento e fuga após o recuo. */
(() => {
  'use strict';
  const ROOT='assets/viruses/sniper-lance-v1/';
  const SIZE=100, PIVOT=270, GROUND=420;
  const RECOVERY=.42;
  const TELEPORT_SECONDS=.28;
  /* O sétimo quadro do atlas veio 26 px acima da base registrada. A correção
     usa coordenadas da folha e elimina o salto sem alterar o desenho. */
  const WALK_GROUND_OFFSETS=[0,1,2,2,2,1,26,-1];
  const DURATIONS={hurt:[55,70,80,95],death:[65,90,120,140,150,180,220,320]};
  const DEATH_SECONDS=DURATIONS.death.reduce((a,b)=>a+b,0)/1000;
  const defeated=new WeakSet(),wrecks=[];
  function reactionFrame(name,age) {
    let ms=Math.max(0,age)*1000;
    for(let i=0;i<DURATIONS[name].length;i++){ms-=DURATIONS[name][i];if(ms<0)return i;}
    return DURATIONS[name].length-1;
  }
  const art={};
  for(const name of ['walk','shoot','hurt','death','teleport']) {art[name]=new Image();art[name].src=ROOT+name+'.png?v=1';}
  const ready=image=>!!(image?.complete&&image.naturalWidth===(image===art.hurt?2048:4096)&&image.naturalHeight===512);
  const handles=e=>e?.type==='sniper'&&!e.boss;
  const records=new WeakMap();
  function record(e) {
    if(!records.has(e))records.set(e,{recoil:-1,tp:null,hurt:e.hit>0?0:-1,lastHp:e.hp,travel:0,moving:false,mirror:P.x>e.x?-1:1});
    return records.get(e);
  }
  function facing(e,data) {
    if(data.recoil>=0||e.sniperDash>0)return;
    const target=Number.isFinite(e.teleX)&&e.tele>0?e.teleX:P.x;
    if(target>e.x+10)data.mirror=-1;
    else if(target<e.x-10)data.mirror=1;
  }
  function pose(e) {
    const d=record(e);
    if(d.recoil>=0) {
      const t=d.recoil;
      return {state:'shoot',frame:t<.045?3:t<.12?4:t<.215?5:t<.32?6:7};
    }
    if(d.tp)return {state:'teleport',frame:Math.min(7,Math.floor(d.tp.age/TELEPORT_SECONDS*8))};
    if(e.entering||d.moving)return {state:'walk',frame:Math.floor(d.travel/9)%8};
    if(d.hurt>=0)return {state:'hurt',frame:reactionFrame('hurt',d.hurt)};
    const total=Math.max(.001,e.sniperChargeDuration||3);
    const progress=Math.max(0,Math.min(1,1-(e.sniperCharge??total)/total));
    return {state:'shoot',frame:progress<.1?0:progress<.28?1:2};
  }
  function muzzle(e) {
    return {x:e.x-25*record(e).mirror,y:e.y+10};
  }
  const oldShoot=enemyShoot;
  enemyShoot=function(e) {
    if(!handles(e))return oldShoot(e);
    const data=record(e);facing(e,data);
    const count=enemyBullets.length;
    const result=oldShoot(e);
    if(enemyBullets.length>count) {
      data.recoil=0;data.moving=false;
      const point=muzzle(e);
      for(const b of enemyBullets.slice(count)) {
        if(b.sourceType!=='sniper')continue;
        b.x=point.x;b.y=point.y;
        if(Number.isFinite(e.teleX)&&Number.isFinite(e.teleY)&&Number.isFinite(b.speed)) {
          const a=Math.atan2(e.teleY-b.y,e.teleX-b.x);
          b.vx=Math.cos(a)*b.speed;b.vy=Math.sin(a)*b.speed;
        }
      }
    }
    return result;
  };
  const oldUpdate=updateEnemy;
  updateEnemy=function(e,dt) {
    if(!handles(e)||e.dead)return oldUpdate(e,dt);
    const data=record(e);
    // Navigation's escape branch previously bypassed the freeze check.
    if(!e.entering&&P.freeze>0) {e.hit-=dt;e.touch-=dt;return;}
    // HP tracking includes bullets, virus, melee and companions. Never stun the AI.
    if(data.hurt>=0){data.hurt+=Math.max(0,dt);if(data.hurt>=.3)data.hurt=-1;}
    if(Number.isFinite(e.hp)&&e.hp<data.lastHp&&data.hurt<0)data.hurt=0;
    data.lastHp=e.hp;
    if(data.recoil>=0) {
      const held=Math.min(Math.max(0,dt),RECOVERY-data.recoil);
      data.recoil+=held;e.hit-=held;e.touch-=held;data.moving=false;
      if(data.recoil<RECOVERY-1e-8)return;
      data.recoil=-1;dt=Math.max(0,dt-held);
      if(dt===0)return;
    }
    // Depart at the old position, relocate only at the wireframe frame, then
    // materialize at the destination. No invisible hitbox travelling across the map.
    if(e.sniperDash>0&&e.sniperDashTarget&&!data.tp){
      data.tp={age:0,moved:false,target:{...e.sniperDashTarget}};data.moving=false;
    }
    if(data.tp){
      const tp=data.tp,held=Math.min(Math.max(0,dt),TELEPORT_SECONDS-tp.age);
      tp.age+=held;e.hit-=held;e.touch-=held;
      e.sniperDash=Math.max(0,TELEPORT_SECONDS-tp.age);e.tele=0;
      if(!tp.moved&&tp.age>=TELEPORT_SECONDS/2){
        let target=tp.target;
        const safe=q=>q&&Number.isFinite(q.x)&&Number.isFinite(q.y)&&!wall({x:q.x,y:q.y,r:e.r+2});
        if(!safe(target))target=safeEnemySpot(e,245);
        if(safe(target)){e.x=target.x;e.y=target.y;}
        tp.moved=true;
      }
      if(tp.age<TELEPORT_SECONDS-1e-8)return;
      data.tp=null;data.hurt=-1;data.lastHp=e.hp;
      e.sniperDash=0;e.sniperDashTarget=null;e.sniperCharge=e.sniperChargeDuration||3;e.tele=1;
      facing(e,data);dt=Math.max(0,dt-held);if(dt===0)return;
    }
    const ox=e.x,oy=e.y,wasDashing=e.sniperDash>0;
    const result=oldUpdate(e,dt);
    const moved=Math.hypot(e.x-ox,e.y-oy);
    data.moving=moved>.01;
    if(data.moving)data.travel+=Math.min(moved,24); // Final safe-spot snap cannot skip an entire cycle.
    if(wasDashing&&!(e.sniperDash>0)&&Number.isFinite(e.sniperChargeDuration))e.sniperCharge=e.sniperChargeDuration;
    facing(e,data);
    return result;
  };
  const oldDetailed=drawDetailedVirus;
  drawDetailedVirus=function(e) {
    if(!handles(e))return oldDetailed(e);
    if(e.dead)return;
    const data=record(e),selected=pose(e);
    let image=art[selected.state],frame=selected.frame;
    if(!ready(image)){image=art.shoot;frame=0;}
    if(!ready(image))return oldDetailed(e);
    x.save();x.imageSmoothingEnabled=false;
    x.translate(e.x,e.y);x.scale(data.mirror,1);
    if(e.hit>0&&selected.state!=='teleport')x.filter='brightness(1.45) saturate(.6)';
    if(selected.state==='teleport')x.globalAlpha*=selected.frame===3||selected.frame===4?.55:1;
    const groundOffset=selected.state==='walk'?(WALK_GROUND_OFFSETS[frame]||0)*SIZE/512:0;
    x.drawImage(image,frame*512,0,512,512,-SIZE*PIVOT/512,-SIZE*PIVOT/512+groundOffset,SIZE,SIZE);
    x.restore();
  };
  const oldGround=drawEnemyGrounding;
  drawEnemyGrounding=function(e) {
    if(!handles(e)||!ready(art.shoot))return oldGround(e);
    if(e.dead||e.entering)return;
    const tp=record(e).tp,shadow=tp?Math.abs(1-2*tp.age/TELEPORT_SECONDS):1;
    x.save();x.globalAlpha=.25*shadow;x.fillStyle='#050609';x.beginPath();
    x.ellipse(e.x+4,e.y+(GROUND-PIVOT)*SIZE/512,21,5,0,0,Math.PI*2);x.fill();x.restore();
  };
  const oldLayout=drawSniperLayout;
  drawSniperLayout=function(e) {
    if(!handles(e)||!ready(art.shoot))return oldLayout(e);
    // The new body already contains the rifle: do not paint the old floating one.
  };
  const oldKill=kill;
  kill=function(e) {
    const snapshot=handles(e)&&!e.dead&&!defeated.has(e)?{x:e.x,y:e.y,mirror:record(e).mirror,age:0,phase}:null;
    const result=oldKill(e);
    if(snapshot&&e.dead&&!defeated.has(e)){
      defeated.add(e);wrecks.push(snapshot);if(wrecks.length>64)wrecks.shift();
    }
    return result;
  };
  const oldGameUpdate=update;
  update=function(dt) {
    for(let i=wrecks.length-1;i>=0;i--){
      const w=wrecks[i];if(!paused)w.age+=Math.max(0,Number(dt)||0);
      if(w.age>=DEATH_SECONDS||w.phase!==phase||state==='start')wrecks.splice(i,1);
    }
    return oldGameUpdate(dt);
  };
  const oldSpawnWave=spawnWave;
  spawnWave=function(...args){wrecks.length=0;return oldSpawnWave(...args);};
  function drawDefeats() {
    const image=ready(art.death)?art.death:ready(art.shoot)?art.shoot:null;
    if(!image)return;
    for(const w of wrecks){
      if(w.phase!==phase||w.age>=DEATH_SECONDS)continue;
      const frame=image===art.death?reactionFrame('death',w.age):0;
      x.save();x.imageSmoothingEnabled=false;
      x.globalAlpha=Math.min(1,Math.max(0,(DEATH_SECONDS-w.age)/.25));
      if(image===art.shoot)x.filter='brightness(.4) saturate(.25)';
      x.translate(w.x,w.y);x.scale(w.mirror,1);
      x.drawImage(image,frame*512,0,512,512,-SIZE*PIVOT/512,-SIZE*PIVOT/512,SIZE,SIZE);x.restore();
    }
  }
  globalThis.HimikoSniperLanceArt=Object.freeze({
    version:'1.3.0-ground-registered',pose,muzzle,recoverySeconds:RECOVERY,teleportSeconds:TELEPORT_SECONDS,drawDefeats,reactionFrame,
    walkGroundOffsets:Object.freeze([...WALK_GROUND_OFFSETS]),
    defeatSnapshot:()=>({count:wrecks.length,ages:wrecks.map(w=>w.age),duration:DEATH_SECONDS}),
    assets:Object.freeze({walk:ROOT+'walk.png',shoot:ROOT+'shoot.png',hurt:ROOT+'hurt.png',death:ROOT+'death.png',teleport:ROOT+'teleport.png'}),
    snapshot:e=>({...record(e),pose:pose(e)})
  });
})();
