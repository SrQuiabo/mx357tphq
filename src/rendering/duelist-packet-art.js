/* Duelista de Pacotes: animações alinhadas a partir dos frames com alfa real.
   O sprite decide seu estado visual sem mudar a lógica de combate nem a hitbox. */
(() => {
  'use strict';

  const VERSION = '1.2.0';
  const ROOT = 'assets/viruses/duelist-packet-v2/';
  const config = Object.freeze({
    idle: Object.freeze({ file: 'duelist-idle-4frames-rgba-v1.png', frames: 4, duration: .16, loop: true }),
    walk: Object.freeze({ file: 'duelist-walk-6frames-rgba-v1.png', frames: 6, duration: .082, loop: true }),
    attack: Object.freeze({ file: 'duelist-attack-5frames-rgba-v1.png', frames: 5, duration: .10, loop: false }),
    hurt: Object.freeze({ file: 'duelist-hurt-3frames-rgba-v1.png', frames: 3, duration: .055, loop: false })
  });
  const art = Object.fromEntries(Object.entries(config).map(([state, value]) => {
    const image = new Image();
    image.src = ROOT + value.file;
    return [state, image];
  }));
  const deathArt = new Image();
  deathArt.src = ROOT + 'duelist-death-6frames-rgba-v1.png';
  const deathBursts = [];
  const previousDetailedVirus = drawDetailedVirus;

  function ready(state) {
    const image = art[state];
    return Boolean(image?.complete && image.naturalWidth > 0 && image.naturalHeight > 0);
  }

  function visualState(enemy) {
    const now = performance.now() / 1000;
    if (enemy.hit > 0) return 'hurt';
    if (enemy.touch > .02 || enemy.tele > .02 || (enemy.duelistShotVisualUntil || 0) > now) return 'attack';
    const previous = enemy._duelistPacketPoint;
    const moved = previous && Math.hypot(enemy.x - previous.x, enemy.y - previous.y) > .03;
    enemy._duelistPacketPoint = { x: enemy.x, y: enemy.y };
    return moved ? 'walk' : 'idle';
  }

  function cardinalDirection(enemy, state) {
    const previous = enemy._duelistPacketDirectionPoint || { x: enemy.x, y: enemy.y };
    let dx = enemy.x - previous.x;
    let dy = enemy.y - previous.y;
    if (state === 'attack') {
      dx = (enemy.teleX ?? P.x) - enemy.x;
      dy = (enemy.teleY ?? P.y) - enemy.y;
    }
    if (Math.hypot(dx, dy) > .025) {
      if (Math.abs(dx) > Math.abs(dy)) {
        enemy.duelistSpriteDirection = dx >= 0 ? 'east' : 'west';
        enemy.duelistHorizontalFacing = enemy.duelistSpriteDirection;
      }
      else enemy.duelistSpriteDirection = dy >= 0 ? 'south' : 'north';
    }
    enemy._duelistPacketDirectionPoint = { x: enemy.x, y: enemy.y };
    const direction = enemy.duelistSpriteDirection || 'south';
    const horizontal = enemy.duelistHorizontalFacing || 'west';
    const verticalMirror = horizontal === 'east' ? -1 : 1;
    const transforms = {
      /* A arte original olha para sudoeste. As variações preservam o topo do
         corpo para cima e simulam profundidade, sem nunca tombar o sprite. */
      south: { mirror: verticalMirror, scaleX: 1, scaleY: 1.03, skew: -.035 * verticalMirror, tilt: .018 * verticalMirror, y: 1, back: false },
      north: { mirror: verticalMirror, scaleX: .96, scaleY: .92, skew: .06 * verticalMirror, tilt: -.018 * verticalMirror, y: -3, back: true },
      east: { mirror: -1, scaleX: 1.04, scaleY: .98, skew: -.075, tilt: -.045, y: 0, back: false },
      west: { mirror: 1, scaleX: 1.04, scaleY: .98, skew: .075, tilt: .045, y: 0, back: false }
    };
    return { direction, ...transforms[direction] };
  }

  function drawMovementCue(enemy, facing, state, frame) {
    if (state !== 'walk') return;
    const vector = {
      north: { x: 0, y: -1 }, south: { x: 0, y: 1 },
      east: { x: 1, y: 0 }, west: { x: -1, y: 0 }
    }[facing.direction];
    const side = frame % 2 ? 1 : -1;
    const backX = enemy.x - vector.x * 27;
    const backY = enemy.y - vector.y * 20 + 27;
    x.save();
    x.globalAlpha = .2;
    x.fillStyle = '#c0ca78';
    x.fillRect(Math.round(backX - vector.y * side * 4) - 2, Math.round(backY + vector.x * side * 3) - 1, 4, 2);
    x.globalAlpha = .11;
    x.fillRect(Math.round(backX - vector.x * 8 + vector.y * side * 6) - 1, Math.round(backY - vector.y * 6) - 1, 3, 2);
    x.restore();
  }

  function animationFrame(enemy, state, now) {
    const settings = config[state];
    if (enemy._duelistPacketState !== state) {
      enemy._duelistPacketState = state;
      enemy._duelistPacketSince = now;
    }
    const elapsed = Math.max(0, now - enemy._duelistPacketSince);
    const index = Math.floor(elapsed / settings.duration);
    return settings.loop ? index % settings.frames : Math.min(settings.frames - 1, index);
  }

  function drawPacketDuelist(enemy) {
    const arrival = enemy.rootkitSummonOwner ? HimikoRootkitBattle.minionPose(enemy) : { alpha: 1, y: 0 };
    const now = performance.now() / 1000;
    const state = visualState(enemy);
    const selected = ready(state) ? state : ready('idle') ? 'idle' : null;
    if (!selected) return previousDetailedVirus(enemy);
    const image = art[selected];
    const settings = config[selected];
    const frame = animationFrame(enemy, selected, now);
    const sourceWidth = image.naturalWidth / settings.frames;
    const sourceHeight = image.naturalHeight;
    const width = 92;
    const height = 92;
    const facing = cardinalDirection(enemy, selected);

    x.save();
    x.imageSmoothingEnabled = false;
    x.globalAlpha = .34 * arrival.alpha;
    x.fillStyle = '#05050d';
    x.beginPath();
    x.ellipse(enemy.x, enemy.y + 30, 23, 6, 0, 0, Math.PI * 2);
    x.fill();
    x.restore();
    if (!(enemy.rootkitSummonTime > 0)) drawMovementCue(enemy, facing, selected, frame);

    x.save();
    x.imageSmoothingEnabled = false;
    x.globalAlpha = arrival.alpha;
    x.translate(Math.round(enemy.x), Math.round(enemy.y + facing.y) + arrival.y);
    x.rotate(facing.tilt);
    x.scale(facing.mirror * facing.scaleX, facing.scaleY);
    x.transform(1, 0, facing.skew, 1, 0, 0);
    if (enemy.hit > 0) x.filter = 'brightness(1.26) saturate(.76)';
    else if (facing.back) x.filter = 'brightness(.84) saturate(.88)';
    x.drawImage(
      image,
      frame * sourceWidth, 0, sourceWidth, sourceHeight,
      -width / 2, -height / 2, width, height
    );
    x.restore();
    enemy.duelistSpriteState = selected;
    enemy.duelistSpriteFrame = frame;
    enemy.duelistSpriteFacing = facing;
  }

  function drawDeathBurst(burst) {
    if (!deathArt.complete || deathArt.naturalWidth < 1 || deathArt.naturalHeight < 1) return;
    const duration = .54;
    const progress = Math.min(1, Math.max(0, (performance.now() / 1000 - burst.since) / duration));
    const frame = Math.min(5, Math.floor(progress * 6));
    const sourceWidth = deathArt.naturalWidth / 6;
    const width = 92;
    const height = 92;
    x.save();
    x.imageSmoothingEnabled = false;
    x.globalAlpha = Math.min(1, (1 - progress) * 2.2);
    const storedFacing = burst.facing || {};
    const facing = {
      mirror: storedFacing.mirror ?? 1,
      scaleX: storedFacing.scaleX ?? 1,
      scaleY: storedFacing.scaleY ?? 1,
      skew: storedFacing.skew ?? 0,
      tilt: storedFacing.tilt ?? 0,
      y: storedFacing.y ?? 0
    };
    x.translate(Math.round(burst.x), Math.round(burst.y + facing.y));
    x.rotate(facing.tilt);
    x.scale(facing.mirror * facing.scaleX, facing.scaleY);
    x.transform(1, 0, facing.skew, 1, 0, 0);
    x.drawImage(
      deathArt,
      frame * sourceWidth, 0, sourceWidth, deathArt.naturalHeight,
      -width / 2, -height / 2, width, height
    );
    x.restore();
  }

  drawDetailedVirus = function (enemy) {
    if (enemy?.type === 'duelist' && !enemy.boss) return drawPacketDuelist(enemy);
    return previousDetailedVirus(enemy);
  };

  const previousKill = kill;
  kill = function (enemy) {
    const aliveDuelist = enemy?.type === 'duelist' && !enemy.boss && !enemy.dead;
    if (aliveDuelist) deathBursts.push({ x: enemy.x, y: enemy.y, facing: { ...(enemy.duelistSpriteFacing || {}) }, since: performance.now() / 1000 });
    return previousKill(enemy);
  };

  const previousEnemyShoot = enemyShoot;
  enemyShoot = function (enemy) {
    if (enemy?.type === 'duelist' && !enemy.boss) enemy.duelistShotVisualUntil = performance.now() / 1000 + .42;
    return previousEnemyShoot(enemy);
  };

  const previousEnemyFactory = makeEnemy;
  makeEnemy = function (type, boss = false, mini = false) {
    const enemy = previousEnemyFactory(type, boss, mini);
    if (enemy?.type === 'duelist' && !enemy.boss) {
      /* O raio cobre o núcleo, não as garras: mira e colisão coincidem com o corpo. */
      enemy.r = Math.max(enemy.r, 19);
      enemy.duelistCollisionProfile = 'centered-core-19';
      enemy.duelistSpriteDirection = 'south';
      enemy.duelistHorizontalFacing = 'west';
    }
    return enemy;
  };

  const previousDraw = draw;
  draw = function () {
    previousDraw();
    const now = performance.now() / 1000;
    for (const burst of deathBursts) drawDeathBurst(burst);
    for (let index = deathBursts.length - 1; index >= 0; index--) {
      if (now - deathBursts[index].since >= .54) deathBursts.splice(index, 1);
    }
  };

  globalThis.HimikoDuelistPacketArt = Object.freeze({
    version: VERSION,
    assets: Object.freeze(Object.fromEntries(Object.entries(config).map(([state, value]) => [state, ROOT + value.file]))),
    deathAsset: ROOT + 'duelist-death-6frames-rgba-v1.png',
    deathDuration: .54,
    ready: () => Object.fromEntries(Object.keys(config).map(state => [state, ready(state)])),
    stateFor: visualState
  });
})();
