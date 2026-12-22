/* Tanque: esteiras no chão e canhão retrátil sincronizado ao tiro real. */
(() => {
  'use strict';
  const ROOT = 'assets/viruses/tank-bastion-v1/';
  const art = {};
  for (const name of ['walk', 'shoot', 'death']) {
    art[name] = new Image();
    art[name].src = ROOT + name + '.png?v=1';
  }
  const ready = image => !!(image?.complete && image.naturalWidth === 4096 && image.naturalHeight === 512);
  const handles = e => e?.type === 'tank' && !e.boss;
  const records = new WeakMap();
  const defeated = new WeakSet();
  const wrecks = [];
  const DEATH_DURATIONS = [80,90,110,120,140,150,190,320];
  const DEATH_SECONDS = DEATH_DURATIONS.reduce((sum,ms)=>sum+ms,0)/1000;
  function deathFrame(age) {
    let time = Math.max(0,age)*1000;
    for (let i=0;i<DEATH_DURATIONS.length;i++) {
      time-=DEATH_DURATIONS[i];
      if(time<0)return i;
    }
    return 7;
  }
  function record(e) {
    if (!records.has(e)) records.set(e, { travel: 0, moving: false, mirror: 1, teleTotal: 0, recovery: -1 });
    return records.get(e);
  }
  function facing(e, data) {
    const targetX = e.tele > 0 && Number.isFinite(e.teleX) ? e.teleX : P.x;
    if (data.recovery < 0 && Number.isFinite(targetX)) {
      if (targetX > e.x + 9) data.mirror = -1;
      else if (targetX < e.x - 9) data.mirror = 1;
    }
  }
  function pose(e) {
    const data = record(e);
    if (e.tele > 0) {
      const total = Math.max(e.tele, data.teleTotal || .52);
      return { state: 'shoot', frame: Math.min(3, Math.floor((1-e.tele/total)*4)) };
    }
    if (data.recovery >= 0) {
      const t = data.recovery;
      return { state: 'shoot', frame: t < .08 ? 4 : t < .18 ? 5 : t < .29 ? 6 : 7 };
    }
    return { state: 'walk', frame: data.moving ? Math.floor(data.travel/3.5)%8 : 0 };
  }
  const oldUpdate = updateEnemy;
  updateEnemy = function(e, dt) {
    if (!handles(e)) return oldUpdate(e, dt);
    const data = record(e), px = e.x, py = e.y, teleBefore = e.tele || 0;
    if (!(P.freeze > 0) && data.recovery >= 0) {
      data.recovery += Math.max(0, dt);
      if (data.recovery >= .43) data.recovery = -1;
    }
    const result = oldUpdate(e, dt);
    const distance = Math.hypot(e.x-px, e.y-py);
    data.moving = distance > .01 && !(e.tele > 0);
    if (data.moving) data.travel += distance;
    if (e.tele > 0 && (teleBefore <= 0 || e.tele > teleBefore)) data.teleTotal = e.tele;
    facing(e, data);
    return result;
  };
  const oldShoot = enemyShoot;
  enemyShoot = function(e) {
    const before = enemyBullets.length;
    const result = oldShoot(e);
    if (handles(e) && enemyBullets.length > before) {
      const data = record(e);
      facing(e, data);
      data.recovery = 0;
      for (const shot of enemyBullets.slice(before)) {
        if (shot.sourceType !== 'tank') continue;
        shot.x = e.x - 35*data.mirror;
        shot.y = e.y + e.r*.72 - 5;
        if (Number.isFinite(e.teleX) && Number.isFinite(e.teleY) && Number.isFinite(shot.speed)) {
          const angle = Math.atan2(e.teleY-shot.y, e.teleX-shot.x);
          shot.vx = Math.cos(angle)*shot.speed;
          shot.vy = Math.sin(angle)*shot.speed;
        }
      }
    }
    return result;
  };
  const oldDetailed = drawDetailedVirus;
  drawDetailedVirus = function(e) {
    if (!handles(e)) return oldDetailed(e);
    if (e.dead) return;
    const data = record(e), selected = pose(e);
    let image = art[selected.state], frame = selected.frame;
    if (!ready(image)) { image = art.walk; frame = 0; }
    if (!ready(image)) return oldDetailed(e);
    // Same coordinate used by the existing ground shadow and collision core.
    const size = 104, groundY = e.y + e.r*.72;
    x.save();
    x.imageSmoothingEnabled = false;
    if(e.rootkitSummonOwner){const arrival=HimikoRootkitBattle.minionPose(e);x.globalAlpha*=arrival.alpha;x.translate(0,arrival.y);}
    x.translate(e.x, groundY);
    x.scale(data.mirror, 1); // Never rotate the three-quarter sprite upside down.
    if (e.hit > 0) x.filter = 'brightness(1.45) saturate(.65)';
    x.drawImage(image, frame*512, 0, 512, 512, -size/2, -size*412/512, size, size);
    x.restore();
  };
  const oldHasDetailed = hasDetailedVirus;
  hasDetailedVirus = function(e) {
    return handles(e) && ready(art.walk) ? true : oldHasDetailed(e);
  };
  const priorArt = globalThis.HimikoEnemyArt;
  if (priorArt) globalThis.HimikoEnemyArt = Object.freeze({ ...priorArt, willDraw: hasDetailedVirus });
  const oldKill = kill;
  kill = function(e) {
    const candidate = handles(e) && !e.dead && !defeated.has(e);
    const snapshot = candidate ? {x:e.x,y:e.y,r:e.r,mirror:record(e).mirror,age:0,phase} : null;
    const result = oldKill(e); // Rewards and removal remain immediate and unchanged.
    if(snapshot && e.dead && !defeated.has(e)) {
      defeated.add(e);
      wrecks.push(snapshot);
      if(wrecks.length>64)wrecks.shift();
    }
    return result;
  };
  const oldGameUpdate = update;
  update = function(dt) {
    for(let i=wrecks.length-1;i>=0;i--) {
      const wreck=wrecks[i];
      if(!paused)wreck.age+=Math.max(0,Number(dt)||0);
      if(wreck.age>=DEATH_SECONDS || wreck.phase!==phase || state==='start')wrecks.splice(i,1);
    }
    return oldGameUpdate(dt);
  };
  const oldSpawnWave = spawnWave;
  spawnWave = function(...args) {
    wrecks.length=0; // New simulation/run must not inherit old wrecks.
    return oldSpawnWave(...args);
  };
  function drawDefeats() {
    const image=ready(art.death)?art.death:ready(art.walk)?art.walk:null;
    if(!image)return;
    for(const wreck of wrecks) {
      if(wreck.phase!==phase || wreck.age>=DEATH_SECONDS)continue;
      const frame=image===art.death?deathFrame(wreck.age):0;
      const size=104;
      x.save();
      x.imageSmoothingEnabled=false;
      x.globalAlpha=Math.min(1,Math.max(0,(DEATH_SECONDS-wreck.age)/.24));
      if(image===art.walk)x.filter='brightness(.45) saturate(.3)';
      x.translate(wreck.x,wreck.y+wreck.r*.72);
      x.scale(wreck.mirror,1);
      x.drawImage(image,frame*512,0,512,512,-size/2,-size*412/512,size,size);
      x.restore();
    }
  }
  globalThis.HimikoTankBastionArt = Object.freeze({ version: '1.1.0', pose, drawDefeats, deathFrame,
    defeatSnapshot:()=>({count:wrecks.length,ages:wrecks.map(w=>w.age),duration:DEATH_SECONDS}),
    assets: Object.freeze({walk:ROOT+'walk.png',shoot:ROOT+'shoot.png',death:ROOT+'death.png'}) });
})();
