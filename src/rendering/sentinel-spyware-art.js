/* Sentinela Spyware: patrulha mecânica, implantação legível e mina própria. */
(() => {
  'use strict';

  const VERSION = '1.1.0-explosive-trap-layer';
  const ROOT = 'assets/viruses/sentinel-spyware-v1/';
  const config = Object.freeze({
    walk: Object.freeze({ file: 'sentinel-walk-8frames-rgba-v1.png', frames: 8, durations: [88, 88, 88, 88, 88, 88, 88, 88], loop: true }),
    plant: Object.freeze({ file: 'sentinel-plant-6frames-rgba-v1.png', frames: 6, durations: [85, 95, 105, 110, 120, 135], loop: false }),
    hurt: Object.freeze({ file: 'sentinel-hurt-3frames-rgba-v1.png', frames: 3, durations: [58, 72, 90], loop: false })
  });
  const art = Object.fromEntries(Object.entries(config).map(([state, value]) => {
    const image = new Image();
    image.src = ROOT + value.file;
    return [state, image];
  }));
  const deathArt = new Image();
  deathArt.src = ROOT + 'sentinel-death-6frames-rgba-v1.png';
  const mineArt = new Image();
  mineArt.src = ROOT + 'sentinel-mine-rgba-v1.png';
  const explosionArt = new Image();
  explosionArt.src = ROOT + 'sentinel-mine-explosion-8frames-rgba-v1.png';
  const deaths = [];
  const trapExplosions = [];
  const previousDetailedVirus = drawDetailedVirus;
  const PLANT_DURATION = config.plant.durations.reduce((sum, value) => sum + value, 0) / 1000;

  function ready(image) {
    return Boolean(image?.complete && image.naturalWidth > 0 && image.naturalHeight > 0);
  }

  function frameFromDurations(settings, elapsed) {
    const total = settings.durations.reduce((sum, value) => sum + value, 0) / 1000;
    let cursor = settings.loop ? ((elapsed % total) + total) % total : Math.min(Math.max(0, elapsed), total - .0001);
    for (let index = 0; index < settings.durations.length; index++) {
      cursor -= settings.durations[index] / 1000;
      if (cursor < 0) return index;
    }
    return settings.frames - 1;
  }

  function visualState(enemy, now) {
    if (enemy.hit > 0) return 'hurt';
    if ((enemy.sentinelPlantVisualUntil || 0) > now) return 'plant';
    return 'walk';
  }

  function stateElapsed(enemy, state, now) {
    if (state === 'plant') return Math.max(0, now - (enemy.sentinelPlantVisualSince || now));
    if (enemy._sentinelArtState !== state) {
      enemy._sentinelArtState = state;
      enemy._sentinelArtSince = now;
    }
    return Math.max(0, now - (enemy._sentinelArtSince || now));
  }

  function horizontalFacing(enemy) {
    const targetX = Number.isFinite(P?.x) ? P.x : enemy.x;
    if (targetX > enemy.x + 9) enemy.sentinelArtMirror = -1;
    else if (targetX < enemy.x - 9) enemy.sentinelArtMirror = 1;
    return enemy.sentinelArtMirror === -1 ? -1 : 1;
  }

  function drawShadow(enemy, alpha = 1) {
    x.save();
    x.globalAlpha = .3 * alpha;
    x.fillStyle = '#050609';
    x.beginPath();
    x.ellipse(Math.round(enemy.x), Math.round(enemy.y + 27), 27, 7, 0, 0, Math.PI * 2);
    x.fill();
    x.restore();
  }

  function drawSentinel(enemy) {
    const arrival = enemy.rootkitSummonOwner ? HimikoRootkitBattle.minionPose(enemy) : { alpha: 1, y: 0 };
    const now = performance.now() / 1000;
    let state = visualState(enemy, now);
    if (!ready(art[state])) state = ready(art.walk) ? 'walk' : null;
    if (!state) return previousDetailedVirus(enemy);
    const settings = config[state];
    const elapsed = stateElapsed(enemy, state, now);
    const frame = frameFromDurations(settings, elapsed);
    const image = art[state];
    const sourceWidth = image.naturalWidth / settings.frames;
    const size = 84;
    const mirror = horizontalFacing(enemy);
    drawShadow(enemy, arrival.alpha);

    x.save();
    x.imageSmoothingEnabled = false;
    x.globalAlpha = arrival.alpha;
    x.translate(Math.round(enemy.x), Math.round(enemy.y) + arrival.y);
    x.scale(mirror, 1);
    if (enemy.hit > 0) x.filter = 'brightness(1.34) saturate(.7)';
    else if (enemy.elite) x.filter = 'brightness(1.08) saturate(1.2)';
    x.drawImage(image, frame * sourceWidth, 0, sourceWidth, image.naturalHeight, -size / 2, -size / 2, size, size);
    x.restore();

    if (enemy.elite && !(enemy.rootkitSummonTime > 0)) {
      x.save();
      x.globalAlpha = .55 + Math.sin(now * 7) * .12;
      x.strokeStyle = '#ffe47d';
      x.lineWidth = 1.5;
      x.beginPath();
      x.ellipse(enemy.x, enemy.y + 26, 30, 8, 0, 0, Math.PI * 2);
      x.stroke();
      x.restore();
    }
    enemy.sentinelSpriteState = state;
    enemy.sentinelSpriteFrame = frame;
  }

  function drawDeath(death) {
    if (!ready(deathArt)) return;
    const now = performance.now() / 1000;
    const durations = [75, 88, 100, 115, 145, 190];
    const elapsed = now - death.since;
    const frame = frameFromDurations({ durations, frames: 6, loop: false }, elapsed);
    const sourceWidth = deathArt.naturalWidth / 6;
    const total = durations.reduce((sum, value) => sum + value, 0) / 1000;
    const fade = elapsed > total - .18 ? Math.max(0, (total - elapsed) / .18) : 1;
    x.save();
    x.imageSmoothingEnabled = false;
    x.globalAlpha = fade;
    x.translate(Math.round(death.x), Math.round(death.y));
    x.scale(death.mirror, 1);
    x.drawImage(deathArt, frame * sourceWidth, 0, sourceWidth, deathArt.naturalHeight, -42, -42, 84, 84);
    x.restore();
  }

  function drawMine(trap) {
    if (trap?.sourceType !== 'sentinel') return false;
    const now = performance.now() / 1000;
    const revealed = now >= (trap.sentinelVisibleAt || 0);
    const armed = !(trap.arm > 0);
    const pulse = .5 + Math.sin(now * (armed ? 11 : 6)) * .5;
    x.save();
    x.globalAlpha = .25;
    x.fillStyle = '#050609';
    x.beginPath();
    x.ellipse(trap.x, trap.y + 3, 13, 4, 0, 0, Math.PI * 2);
    x.fill();
    x.restore();
    if (revealed && ready(mineArt)) {
      x.save();
      x.imageSmoothingEnabled = false;
      x.drawImage(mineArt, trap.x - 14, trap.y - 7, 28, 14);
      x.restore();
    } else if (revealed) {
      x.save();
      x.fillStyle = '#30281c';
      x.beginPath();
      x.ellipse(trap.x, trap.y, 12, 5, 0, 0, Math.PI * 2);
      x.fill();
      x.restore();
    }
    x.save();
    x.globalAlpha = 1;
    x.setLineDash(armed ? [] : [3, 3]);
    x.beginPath();
    x.arc(trap.x, trap.y, trap.r, 0, Math.PI * 2);
    x.strokeStyle = '#100d18';x.lineWidth = 4;x.stroke();
    x.strokeStyle = armed ? '#fff1c9' : '#c7ddd0';x.lineWidth = 1.5;x.stroke();
    x.setLineDash([]);x.beginPath();
    if(armed){
      x.moveTo(trap.x-3,trap.y-3);x.lineTo(trap.x+3,trap.y+3);
      x.moveTo(trap.x+3,trap.y-3);x.lineTo(trap.x-3,trap.y+3);
    }else{
      const progress=1-Math.max(0,Math.min(1,trap.arm/(trap.armTotal||.7)));
      x.arc(trap.x,trap.y,trap.r+4,-Math.PI/2,-Math.PI/2+Math.PI*2*progress);
    }
    x.strokeStyle='#100d18';x.lineWidth=4;x.stroke();
    x.strokeStyle='#fff1c9';x.lineWidth=1.5;x.stroke();
    x.restore();
    return true;
  }

  const EXPLOSION_DURATIONS = [50, 55, 58, 62, 68, 76, 88, 105];
  const EXPLOSION_TOTAL = EXPLOSION_DURATIONS.reduce((sum, value) => sum + value, 0) / 1000;

  function triggerTrapExplosion(trap) {
    if (trap?.sourceType !== 'sentinel') return false;
    trapExplosions.push({ x: trap.x, y: trap.y, since: performance.now() / 1000 });
    return true;
  }

  function drawTrapExplosions() {
    if (!ready(explosionArt)) return;
    const now = performance.now() / 1000;
    const settings = { durations: EXPLOSION_DURATIONS, frames: 8, loop: false };
    const sourceWidth = explosionArt.naturalWidth / 8;
    const size = 66;
    for (const blast of trapExplosions) {
      const elapsed = now - blast.since;
      if (elapsed >= EXPLOSION_TOTAL) continue;
      const frame = frameFromDurations(settings, elapsed);
      const tail = elapsed > EXPLOSION_TOTAL - .12
        ? Math.max(0, (EXPLOSION_TOTAL - elapsed) / .12)
        : 1;
      x.save();
      x.imageSmoothingEnabled = false;
      x.globalAlpha = tail;
      x.drawImage(
        explosionArt,
        frame * sourceWidth, 0, sourceWidth, explosionArt.naturalHeight,
        Math.round(blast.x - size / 2), Math.round(blast.y + 7 - size * (392 / 512)), size, size
      );
      x.restore();
    }
    for (let index = trapExplosions.length - 1; index >= 0; index--) {
      if (now - trapExplosions[index].since >= EXPLOSION_TOTAL) trapExplosions.splice(index, 1);
    }
  }

  drawDetailedVirus = function (enemy) {
    if (enemy?.type === 'sentinel' && !enemy.boss) return drawSentinel(enemy);
    return previousDetailedVirus(enemy);
  };

  const previousUpdateEnemy = updateEnemy;
  updateEnemy = function (enemy, dt) {
    if (enemy?.type === 'sentinel' && !enemy.boss && enemy.sentinelPlantLock > 0) {
      enemy.sentinelPlantLock = Math.max(0, enemy.sentinelPlantLock - dt);
      enemy.hit -= dt;
      enemy.touch -= dt;
      enemy.stuckTime = 0;
      return;
    }
    const trapCount = traps.length;
    const result = previousUpdateEnemy(enemy, dt);
    if (enemy?.type === 'sentinel' && !enemy.boss && traps.length > trapCount) {
      const now = performance.now() / 1000;
      enemy.sentinelPlantVisualSince = now;
      enemy.sentinelPlantVisualUntil = now + PLANT_DURATION;
      enemy.sentinelPlantLock = PLANT_DURATION;
      for (let index = trapCount; index < traps.length; index++) {
        const trap = traps[index];
        trap.sourceType = 'sentinel';
        trap.sentinelVisibleAt = now + .405;
      }
    }
    return result;
  };

  const previousKill = kill;
  kill = function (enemy) {
    const aliveSentinel = enemy?.type === 'sentinel' && !enemy.boss && !enemy.dead;
    if (aliveSentinel) deaths.push({
      x: enemy.x,
      y: enemy.y,
      mirror: enemy.sentinelArtMirror === -1 ? -1 : 1,
      since: performance.now() / 1000
    });
    return previousKill(enemy);
  };

  const previousFactory = makeEnemy;
  makeEnemy = function (type, boss = false, mini = false) {
    const enemy = previousFactory(type, boss, mini);
    if (enemy?.type === 'sentinel' && !enemy.boss) {
      enemy.r = Math.max(enemy.r, 15);
      enemy.color = enemy.elite ? enemy.color : '#d9a43f';
      enemy.sentinelCollisionProfile = 'centered-camera-core-15';
      enemy.sentinelArtMirror = 1;
      enemy.sentinelPlantLock = 0;
    }
    return enemy;
  };

  const previousGameUpdate = update;
  update = function (dt) {
    const armedBefore = traps
      .filter(trap => trap?.sourceType === 'sentinel' && !(trap.arm > 0))
      .map(trap => ({ trap, life: trap.life }));
    const result = previousGameUpdate(dt);
    for (const snapshot of armedBefore) {
      if (snapshot.life > dt && snapshot.trap.life <= 0) triggerTrapExplosion(snapshot.trap);
    }
    return result;
  };

  const previousDraw = draw;
  draw = function () {
    previousDraw();
    const now = performance.now() / 1000;
    for (const death of deaths) drawDeath(death);
    for (let index = deaths.length - 1; index >= 0; index--) {
      if (now - deaths[index].since >= .713) deaths.splice(index, 1);
    }
  };

  globalThis.HimikoSentinelSpywareArt = Object.freeze({
    version: VERSION,
    assets: Object.freeze(Object.fromEntries(Object.entries(config).map(([state, value]) => [state, ROOT + value.file]))),
    deathAsset: ROOT + 'sentinel-death-6frames-rgba-v1.png',
    mineAsset: ROOT + 'sentinel-mine-rgba-v1.png',
    explosionAsset: ROOT + 'sentinel-mine-explosion-8frames-rgba-v1.png',
    plantDuration: PLANT_DURATION,
    collisionProfile: 'centered-camera-core-15',
    drawTrap: drawMine,
    triggerTrapExplosion,
    drawTrapExplosions,
    stateFor: visualState
  });
})();
