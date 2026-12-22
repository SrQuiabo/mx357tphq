/* Abertura da run: o quarto intacto perde energia, desaba e revela a arena real. */
(() => {
  'use strict';

  const VERSION = '3.6.0';
  const MISSION_TEXT = 'PROTEJA AZARATH';
  const TIMING = Object.freeze({
    calmEnd: 1.60,
    flickerEnd: 4.15,
    collapseEnd: 7.05,
    teleportStart: 6.42,
    materializeStart: 7.10,
    titleStart: 7.55,
    controlAt: 9.35
  });

  const litRoom = new Image();
  const darkRoom = new Image();
  const wallSmokeHorizontal = new Image();
  const wallSmokeBurst = new Image();
  litRoom.src = 'assets/room/opening-bedroom-lit-v3.png?v=3';
  darkRoom.src = 'assets/room/opening-bedroom-dark-v3.png?v=3';
  wallSmokeHorizontal.src = 'assets/room/vfx/wall-smoke-horizontal-v1.png?v=1';
  wallSmokeBurst.src = 'assets/room/vfx/wall-smoke-burst-v1.png?v=1';

  const wallSmokeEmitters = Object.freeze([
    Object.freeze({ kind: 'wide', x: 83, y: 176, scale: .78, delay: 0, flip: false }),
    Object.freeze({ kind: 'burst', x: 202, y: 158, scale: .62, delay: .16, flip: false }),
    Object.freeze({ kind: 'wide', x: 322, y: 174, scale: .92, delay: .27, flip: true }),
    Object.freeze({ kind: 'burst', x: 445, y: 165, scale: .68, delay: .4, flip: true }),
    Object.freeze({ kind: 'wide', x: 565, y: 174, scale: .84, delay: .5, flip: false }),
    Object.freeze({ kind: 'burst', x: 688, y: 158, scale: .64, delay: .62, flip: false }),
    Object.freeze({ kind: 'wide', x: 804, y: 177, scale: .76, delay: .72, flip: true }),
    Object.freeze({ kind: 'burst', x: 901, y: 205, scale: .58, delay: .82, flip: true })
  ]);

  /* Uma grade completa: nenhuma região usa recorte ou deixa o cenário de baixo vazar. */
  const collapsePieces = Object.freeze([
    Object.freeze({ layer: 'wall', x: 0, y: 0, w: 240, h: 170, vx: -42, vy: 255, turn: -.09, delay: 0 }),
    Object.freeze({ layer: 'wall', x: 240, y: 0, w: 240, h: 170, vx: -18, vy: 292, turn: -.035, delay: .025 }),
    Object.freeze({ layer: 'wall', x: 480, y: 0, w: 240, h: 170, vx: 18, vy: 292, turn: .035, delay: .055 }),
    Object.freeze({ layer: 'wall', x: 720, y: 0, w: 240, h: 170, vx: 42, vy: 255, turn: .09, delay: .085 }),
    Object.freeze({ layer: 'room', x: 0, y: 170, w: 240, h: 190, vx: -115, vy: 260, turn: -.15, delay: .09 }),
    Object.freeze({ layer: 'room', x: 240, y: 170, w: 240, h: 190, vx: -35, vy: 320, turn: -.055, delay: .13 }),
    Object.freeze({ layer: 'room', x: 480, y: 170, w: 240, h: 190, vx: 35, vy: 320, turn: .055, delay: .16 }),
    Object.freeze({ layer: 'room', x: 720, y: 170, w: 240, h: 190, vx: 115, vy: 260, turn: .15, delay: .12 }),
    Object.freeze({ layer: 'floor', x: 0, y: 360, w: 240, h: 180, vx: -145, vy: 350, turn: -.2, delay: .2 }),
    Object.freeze({ layer: 'floor', x: 240, y: 360, w: 240, h: 180, vx: -40, vy: 400, turn: -.07, delay: .25 }),
    Object.freeze({ layer: 'floor', x: 480, y: 360, w: 240, h: 180, vx: 40, vy: 400, turn: .07, delay: .28 }),
    Object.freeze({ layer: 'floor', x: 720, y: 360, w: 240, h: 180, vx: 145, vy: 350, turn: .2, delay: .23 })
  ]);
  const flickers = Object.freeze([
    { at: 1.60, dark: true }, { at: 1.76, dark: false }, { at: 1.91, dark: true },
    { at: 2.18, dark: false }, { at: 2.29, dark: true }, { at: 2.63, dark: false },
    { at: 2.72, dark: true }, { at: 3.02, dark: false }, { at: 3.10, dark: true },
    { at: 3.38, dark: false }, { at: 3.45, dark: true }, { at: 3.76, dark: false },
    { at: 3.84, dark: true }
  ].map(Object.freeze));
  const impactMoments = Object.freeze([4.15, 4.55, 5.03, 5.62, 6.28]);

  const opening = {
    active: false, pendingStart: false, completed: false, elapsed: 0,
    flickerIndex: -1, impactIndex: -1, collapseTriggered: false,
    teleportTriggered: false, playerVisible: false, drawFrames: 0, lastStage: 'idle'
  };
  const actualChooseMagic = chooseMagic;
  const actualSpawnWave = spawnWave;
  const actualUpdate = update;
  const actualDraw = draw;

  function assetsReady() {
    return Boolean(litRoom.complete && litRoom.naturalWidth && darkRoom.complete && darkRoom.naturalWidth);
  }
  function setInterfaceVisible(visible) {
    document.querySelector('#wrap')?.classList.toggle('opening-cinematic', !visible);
  }
  function beginOpening() {
    opening.active = true; opening.completed = false; opening.elapsed = 0;
    opening.flickerIndex = -1; opening.impactIndex = -1;
    opening.collapseTriggered = false; opening.teleportTriggered = false;
    opening.playerVisible = false; opening.lastStage = 'room-lit';
    state = 'opening'; paused = false; O.style.display = 'none';
    P.x = 480; P.y = 270; P.moving = false; P.bullets = [];
    enemies = []; enemyBullets = []; traps = []; fragments = []; meteors = []; particles = [];
    if (typeof enemyQueue !== 'undefined') enemyQueue = [];
    aliveTarget = 0; objective = { kind: 'opening', text: 'SINAL INSTAVEL' }; notice = '';
    setInterfaceVisible(false);
    globalThis.HimikoOpeningSoundscape?.begin();
  }
  chooseMagic = function (id) {
    if (phase === 1 && state === 'start' && !opening.active) opening.pendingStart = true;
    return actualChooseMagic(id);
  };
  spawnWave = function () {
    if (opening.pendingStart && phase === 1) {
      opening.pendingStart = false;
      if (assetsReady()) { beginOpening(); return; }
    }
    return actualSpawnWave();
  };

  function stageAt(elapsed = opening.elapsed) {
    if (!opening.active) return opening.completed ? 'complete' : 'idle';
    if (elapsed < TIMING.calmEnd) return 'room-lit';
    if (elapsed < TIMING.flickerEnd) return 'power-failure';
    if (elapsed < TIMING.collapseEnd) return 'room-collapse';
    if (elapsed < TIMING.materializeStart) return 'teleport-charge';
    return 'himiko-materialize';
  }
  function flickerIsDark(elapsed) {
    let dark = false;
    for (const entry of flickers) { if (elapsed < entry.at) break; dark = entry.dark; }
    return dark;
  }
  function collapseProgress() {
    return Math.max(0, Math.min(1, (opening.elapsed - TIMING.flickerEnd) / (TIMING.collapseEnd - TIMING.flickerEnd)));
  }
  function holdAzarathErrorState() {
    if (opening.elapsed < TIMING.calmEnd || opening.elapsed >= TIMING.materializeStart) return;
    if (typeof roomLife === 'undefined' || typeof roomTime !== 'function') return;
    const now = roomTime();
    roomLife.errorUntil = Math.max(roomLife.errorUntil || 0, now + .24);
    roomLife.monitorMode = 'error';
  }
  function triggerTimelineEvents() {
    let flickerIndex = -1;
    for (let i = 0; i < flickers.length; i++) if (opening.elapsed >= flickers[i].at) flickerIndex = i;
    if (flickerIndex !== opening.flickerIndex && flickerIndex >= 0) {
      opening.flickerIndex = flickerIndex;
      if (globalThis.HimikoOpeningSoundscape) {
        globalThis.HimikoOpeningSoundscape.flicker(flickerIndex, flickers[flickerIndex].dark, opening.elapsed);
      } else sfx(flickerIndex % 2 ? 'card' : 'warning', flickerIndex % 2 ? .02 : .07);
    }
    let impactIndex = -1;
    for (let i = 0; i < impactMoments.length; i++) if (opening.elapsed >= impactMoments[i]) impactIndex = i;
    if (impactIndex !== opening.impactIndex && impactIndex >= 0) {
      opening.impactIndex = impactIndex;
      if (typeof screenShake !== 'undefined') screenShake = Math.max(screenShake, 7 + impactIndex * .7);
      if (typeof screenFlash !== 'undefined') screenFlash = Math.max(screenFlash, impactIndex === 0 ? .26 : .1);
      if (globalThis.HimikoOpeningSoundscape) globalThis.HimikoOpeningSoundscape.impact(impactIndex, opening.elapsed);
      else sfx(impactIndex === 0 ? 'bossSpecial' : 'explosion', impactIndex === 0 ? 0 : .08);
    }
    if (!opening.collapseTriggered && opening.elapsed >= TIMING.flickerEnd) opening.collapseTriggered = true;
    if (!opening.teleportTriggered && opening.elapsed >= TIMING.teleportStart) {
      opening.teleportTriggered = true; sfx('spell', .2);
    }
    opening.playerVisible = opening.elapsed >= TIMING.materializeStart;
  }
  function maintainTremor() {
    if (typeof screenShake === 'undefined') return;
    if (opening.elapsed >= TIMING.calmEnd && opening.elapsed < TIMING.flickerEnd) {
      screenShake = Math.max(screenShake, flickerIsDark(opening.elapsed) ? 1.8 : .7);
    } else if (opening.elapsed >= TIMING.flickerEnd && opening.elapsed < TIMING.collapseEnd) {
      const p = collapseProgress();
      screenShake = Math.max(screenShake, 3.4 + Math.abs(Math.sin(opening.elapsed * 24)) * 4.8 * (1 - p * .35));
    }
  }
  function finishOpening() {
    if (!opening.active) return;
    opening.active = false; opening.completed = true; opening.lastStage = 'complete';
    globalThis.HimikoOpeningSoundscape?.end();
    setInterfaceVisible(true); state = 'play'; O.style.display = 'none';
    P.x = 480; P.y = 270; P.inv = Math.max(P.inv || 0, 1.1);
    actualSpawnWave();
    if (typeof screenFlash !== 'undefined') screenFlash = Math.max(screenFlash, .24);
    notice = MISSION_TEXT; sfx('secret', .16);
    setTimeout(() => { if (notice === MISSION_TEXT) notice = ''; }, 1250);
  }
  update = function (dt) {
    const result = actualUpdate(dt);
    if (!opening.active) return result;
    opening.elapsed += Math.max(0, Math.min(.05, Number(dt) || 0));
    opening.lastStage = stageAt(); holdAzarathErrorState();
    globalThis.HimikoOpeningSoundscape?.update(opening.elapsed);
    triggerTimelineEvents(); maintainTremor();
    if (opening.elapsed >= TIMING.controlAt) finishOpening();
    return result;
  };

  function drawImageRegion(image, sx, sy, sw, sh, dx = sx, dy = sy, dw = sw, dh = sh) {
    if (!image.complete || !image.naturalWidth) return false;
    const sourceX = sx / W * image.naturalWidth;
    const sourceY = sy / H * image.naturalHeight;
    const sourceW = sw / W * image.naturalWidth;
    const sourceH = sh / H * image.naturalHeight;
    x.imageSmoothingEnabled = false;
    x.drawImage(image, sourceX, sourceY, sourceW, sourceH, dx, dy, dw, dh);
    return true;
  }
  function drawWholeRoom(image) {
    if (!image.complete || !image.naturalWidth) return false;
    x.save(); drawImageRegion(image, 0, 0, W, H); x.restore();
    return true;
  }
  function drawWallSmoke() {
    const smokeStart = 2.2;
    for (const emitter of wallSmokeEmitters) {
      const burst = emitter.kind === 'burst';
      const image = burst ? wallSmokeBurst : wallSmokeHorizontal;
      if (!image.complete || !image.naturalWidth) continue;
      const frameW = burst ? 64 : 48;
      const frameH = burst ? 64 : 32;
      const frames = burst ? 13 : 9;
      const fps = burst ? 12 : 11;
      const duration = frames / fps;
      const local = opening.elapsed - smokeStart - emitter.delay;
      if (local < 0 || local >= duration) continue;
      const frame = Math.min(frames - 1, Math.floor(local * fps));
      const fadeIn = Math.min(1, local / .1);
      const fadeOut = Math.min(1, (duration - local) / .2);
      const dw = frameW * emitter.scale;
      const dh = frameH * emitter.scale;
      x.save(); x.imageSmoothingEnabled = false;
      x.globalCompositeOperation = 'screen';
      x.globalAlpha = .5 * fadeIn * fadeOut;
      x.translate(Math.round(emitter.x), Math.round(emitter.y));
      if (emitter.flip) x.scale(-1, 1);
      x.drawImage(image, frame * frameW, 0, frameW, frameH, -dw / 2, -dh + 3, dw, dh);
      x.restore();
    }
  }
  function drawMonitorError(t) {
    const pulse = .72 + Math.sin(t * 19) * .22;
    const stationOffset = typeof ROOM_STATION_OFFSET !== 'undefined' ? ROOM_STATION_OFFSET : { x: 0, y: 0 };
    x.save(); x.translate(stationOffset.x, stationOffset.y); x.imageSmoothingEnabled = false;
    x.globalCompositeOperation = 'screen'; x.globalAlpha = pulse * .34;
    x.fillStyle = '#ff174f'; x.fillRect(153, 83, 111, 42);
    x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
    x.fillStyle = '#25030c'; x.fillRect(157, 87, 52, 34); x.fillRect(217, 84, 43, 31);
    x.strokeStyle = '#ff3a64'; x.lineWidth = 1; x.strokeRect(157.5, 87.5, 51, 33); x.strokeRect(217.5, 84.5, 42, 30);
    x.fillStyle = '#fff2f5'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'bold 7px monospace';
    x.fillText('ERRO', 183, 98); x.fillText('INVASAO', 238, 95);
    x.fillStyle = '#ff4268'; x.font = 'bold 5px monospace';
    x.fillText('SISTEMA CORROMPIDO', 183, 110); x.fillText('AMEACA ATIVA', 238, 106);
    for (let i = 0; i < 5; i++) {
      const gy = 88 + ((i * 11 + Math.floor(t * 28) * 3) % 29);
      x.globalAlpha = .28 + (i % 2) * .2; x.fillStyle = i % 2 ? '#ff174f' : '#fff0f4';
      x.fillRect(158 + (i * 17) % 83, gy, 11 + i * 3, 1);
    }
    x.restore();
  }
  function drawAzarathStation(error = false, dark = false) {
    if (typeof drawStreamerStation !== 'function') return;
    const t = typeof roomTime === 'function' ? roomTime() : opening.elapsed;
    const bounds = typeof ROOM_STATION_BOUNDS !== 'undefined' ? ROOM_STATION_BOUNDS : { x: 127, y: 77, w: 178, h: 100 };
    /* A falha vermelha pertence aos monitores. Ela precisa ficar atrás de
     * Azarath, nunca cobrir seu cabelo ou fazer a mesa engolir a personagem. */
    if (error) drawMonitorError(t);
    x.save(); drawStreamerStation(t, error);
    if (dark) { x.globalAlpha = .3; x.fillStyle = '#02030c'; x.fillRect(bounds.x, bounds.y, bounds.w, bounds.h); }
    x.restore();
  }
  function pieceProgress(progress, delay) {
    return Math.max(0, Math.min(1, (progress - delay) / Math.max(.001, 1 - delay)));
  }
  function drawPiece(image, piece, progress) {
    if (!image.complete || !image.naturalWidth) return;
    const local = pieceProgress(progress, piece.delay);
    const fall = local * local;
    const alpha = local < .8 ? 1 : Math.max(0, (1 - local) / .2);
    if (!alpha) return;
    x.save(); x.globalAlpha = alpha;
    x.translate(piece.x + piece.w / 2 + piece.vx * fall, piece.y + piece.h / 2 + piece.vy * fall);
    x.rotate(piece.turn * fall);
    drawImageRegion(image, piece.x, piece.y, piece.w, piece.h, -piece.w / 2, -piece.h / 2, piece.w, piece.h);
    x.globalAlpha = alpha * (.55 + local * .35); x.strokeStyle = piece.layer === 'floor' ? '#65dcff' : '#d957ff';
    x.lineWidth = 2; x.beginPath(); x.moveTo(-piece.w / 2, piece.h / 2 - 1); x.lineTo(piece.w / 2, piece.h / 2 - 1); x.stroke();
    x.restore();
  }
  function drawCollapse(progress) {
    const image = darkRoom.complete && darkRoom.naturalWidth ? darkRoom : litRoom;
    if (progress < .018) {
      drawWholeRoom(image);
      return;
    }
    for (const piece of collapsePieces) drawPiece(image, piece, progress);
    x.save(); x.imageSmoothingEnabled = false;
    for (let i = 0; i < 28; i++) {
      const seedX = (i * 137 + 43) % W;
      const seedY = 82 + (i * 71) % 400;
      if (seedX < 225 && seedY < 155) continue;
      const side = seedX < W / 2 ? -1 : 1; const fall = progress * progress;
      x.globalAlpha = Math.max(0, .56 - progress * .48);
      x.fillStyle = i % 4 === 0 ? '#a94ce5' : i % 4 === 1 ? '#3ebbd8' : i % 4 === 2 ? '#343047' : '#171825';
      x.fillRect(Math.round(seedX + side * fall * (28 + i % 6 * 10)), Math.round(seedY + fall * (55 + i % 9 * 18)), 2 + i % 5, 2 + (i * 3) % 5);
    }
    x.restore();
  }
  function drawDestroyedPlatformForeground(error = true) {
    if (typeof roomHeroArt === 'undefined' || !roomHeroArt.complete || !roomHeroArt.naturalWidth) return false;
    if (typeof roomContextPoly !== 'function' || typeof ROOM_FLOATING_ISLAND_OVERLAY_POLYGON === 'undefined') return false;
    const t = typeof roomTime === 'function' ? roomTime() : opening.elapsed;
    x.save(); x.imageSmoothingEnabled = false;
    roomContextPoly(x, ROOM_FLOATING_ISLAND_OVERLAY_POLYGON); x.clip();
    x.drawImage(roomHeroArt, 0, 0, W, H);
    if (typeof roomEnergyFloorReady === 'function' && roomEnergyFloorReady()) {
      x.globalAlpha = Math.max(0, Math.min(1, roomLife?.floorBreathOpacity || 0));
      x.drawImage(roomEnergyFloorArt, 0, 0, W, H);
    }
    x.restore();
    /* Os objetos pertencem à laje, portanto também ficam à frente das paredes. */
    if (typeof drawFurnitureLayer === 'function') drawFurnitureLayer(t, error);
    return true;
  }
  function drawCollapseVeil(progress) {
    /* O primeiro impacto cobre a troca de placas; quando a poeira abre, a arena
       destruída já está inteira. Não existe recorte geométrico entre as artes. */
    const rise = Math.min(1, progress / .055);
    const clear = progress < .1 ? 1 : Math.max(0, 1 - (progress - .1) / .2);
    const alpha = rise * clear;
    if (alpha <= 0) return;
    x.save();
    x.globalAlpha = alpha * .24; x.fillStyle = '#020106'; x.fillRect(0, 0, W, H);
    x.globalCompositeOperation = 'screen';
    x.globalAlpha = alpha * .065; x.fillStyle = '#ff245d'; x.fillRect(0, 0, W, H);
    x.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 10; i++) {
      const drift = progress * (55 + i * 4);
      const px = ((i * 149 + 37) % 1060) - 50 + (i % 2 ? drift : -drift);
      const py = 90 + (i * 61) % 410 + progress * (20 + i % 7 * 9);
      x.globalAlpha = alpha * (.07 + (i % 4) * .035);
      x.fillStyle = i % 3 === 0 ? '#2d153d' : i % 3 === 1 ? '#071827' : '#09050f';
      x.beginPath(); x.ellipse(px, py, 24 + i % 5 * 9, 9 + i % 3 * 5, 0, 0, Math.PI * 2); x.fill();
    }
    x.restore();
  }
  function drawFailureOverlay() {
    const strength = stageAt() === 'power-failure' ? .05 : .04 * (1 - collapseProgress() * .8);
    if (strength <= 0) return;
    x.save(); x.globalCompositeOperation = 'screen'; x.globalAlpha = strength;
    x.fillStyle = '#ff174f'; x.fillRect(0, 0, W, H);
    x.globalAlpha = strength * 2.2;
    for (let i = 0; i < 8; i++) {
      const gy = (i * 83 + Math.floor(opening.elapsed * 22) * 17) % H;
      x.fillStyle = i % 2 ? '#ff315d' : '#5920ff'; x.fillRect((i * 109) % 270, gy, 390 + i * 27, 1 + i % 2);
    }
    x.restore();
  }
  function openingShake() {
    if (opening.elapsed < TIMING.calmEnd) return { x: 0, y: 0 };
    let power = stageAt() === 'power-failure' ? (flickerIsDark(opening.elapsed) ? 1.7 : .7) : 0;
    if (stageAt() === 'room-collapse') power = 3 + (1 - collapseProgress()) * 4.5;
    return { x: Math.round(Math.sin(opening.elapsed * 63) * power), y: Math.round(Math.cos(opening.elapsed * 47) * power * .62) };
  }
  function drawTeleport(progress) {
    const grow = Math.min(1, progress * 2.2);
    const fade = progress > .76 ? Math.max(0, (1 - progress) / .24) : 1;
    const pulse = .72 + Math.sin(opening.elapsed * 11) * .16;
    x.save(); x.translate(480, 270); x.globalAlpha = fade; x.globalCompositeOperation = 'screen';
    for (let i = 0; i < 4; i++) {
      const radius = (20 + i * 12) * grow;
      x.strokeStyle = i % 2 ? '#ff55d8' : '#67e8ff'; x.lineWidth = i === 3 ? 1 : 2;
      x.setLineDash([5 + i * 2, 5]); x.lineDashOffset = (i % 2 ? -1 : 1) * opening.elapsed * (34 + i * 4);
      x.beginPath(); x.ellipse(0, 30, radius, radius * .28, 0, 0, Math.PI * 2); x.stroke();
    }
    x.setLineDash([]); x.globalAlpha = fade * .24 * pulse;
    const beam = x.createLinearGradient(0, -100, 0, 38);
    beam.addColorStop(0, 'rgba(90,220,255,0)'); beam.addColorStop(.55, '#7867ff'); beam.addColorStop(1, '#ff62dc');
    x.fillStyle = beam; x.beginPath(); x.moveTo(-24 * grow, 34); x.lineTo(-5, -100); x.lineTo(5, -100); x.lineTo(24 * grow, 34); x.closePath(); x.fill();
    x.restore();
  }
  function drawMaterializedHimiko(progress) {
    if (!opening.playerVisible) return;
    const reveal = Math.min(1, Math.max(0, (progress - .3) / .34));
    x.save(); x.globalAlpha = reveal; x.translate(P.x, P.y);
    if (reveal < .86) x.translate(Math.round(Math.sin(opening.elapsed * 52) * (1 - reveal) * 5), 0);
    drawHimikoSprite(); x.restore();
  }
  function drawMissionTitle() {
    if (opening.elapsed < TIMING.titleStart) return;
    const entry = Math.min(1, (opening.elapsed - TIMING.titleStart) / .38);
    const exit = opening.elapsed > TIMING.controlAt - .38 ? Math.max(0, (TIMING.controlAt - opening.elapsed) / .38) : 1;
    const alpha = entry * exit; const y = 55 - (1 - entry) * 12;
    x.save(); x.globalAlpha = alpha; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = 'rgba(3,2,12,.88)'; x.fillRect(205, y - 27, 550, 62);
    x.strokeStyle = '#ff3e70'; x.lineWidth = 2; x.strokeRect(205.5, y - 26.5, 549, 61);
    x.font = 'bold 31px monospace'; x.lineWidth = 7; x.strokeStyle = '#08030e'; x.strokeText(MISSION_TEXT, 480, y);
    x.fillStyle = '#fff5ff'; x.fillText(MISSION_TEXT, 480, y);
    x.globalAlpha = alpha * .92; x.fillStyle = '#ff4775'; x.font = 'bold 8px monospace';
    x.fillText('AMEACA DIGITAL DETECTADA', 480, y + 24);
    x.fillStyle = '#61e5ff'; x.fillRect(236, y + 32, 206, 2); x.fillStyle = '#f05ee7'; x.fillRect(518, y + 32, 206, 2);
    x.restore();
  }

  draw = function () {
    if (!opening.active) return actualDraw();
    const px = P.x, py = P.y; P.x = -500; P.y = -500;
    const result = actualDraw(); P.x = px; P.y = py; opening.drawFrames++;
    const stage = stageAt(); const shake = openingShake();
    x.save(); x.translate(shake.x, shake.y);
    if (stage === 'room-lit' || stage === 'power-failure') {
      const dark = stage === 'power-failure' && flickerIsDark(opening.elapsed);
      drawWholeRoom(dark && darkRoom.complete && darkRoom.naturalWidth ? darkRoom : litRoom);
      if (stage === 'power-failure') drawWallSmoke();
    } else if (stage === 'room-collapse') {
      const progress = collapseProgress();
      drawCollapse(progress);
      drawDestroyedPlatformForeground(true);
      drawCollapseVeil(progress);
    }
    if (stage === 'power-failure' || stage === 'room-collapse') drawFailureOverlay();
    x.restore();

    /* Azarath fica ancorada fora da transformação e nenhum destroço cruza sua área. */
    if (stage === 'room-lit') drawAzarathStation(false, false);
    else if (stage === 'power-failure') drawAzarathStation(true, flickerIsDark(opening.elapsed));
    else if (stage === 'room-collapse') drawAzarathStation(true, false);

    if (opening.elapsed >= TIMING.teleportStart) {
      const progress = Math.min(1, (opening.elapsed - TIMING.teleportStart) / (TIMING.controlAt - TIMING.teleportStart));
      drawTeleport(progress); drawMaterializedHimiko(progress);
    }
    drawMissionTitle();
    return result;
  };

  globalThis.HimikoOpeningSequence = Object.freeze({
    version: VERSION, missionText: MISSION_TEXT,
    assets: Object.freeze({ lit: 'assets/room/opening-bedroom-lit-v3.png', dark: 'assets/room/opening-bedroom-dark-v3.png' }),
    timing: { ...TIMING }, start: beginOpening, skip: finishOpening,
    snapshot: () => ({
      version: VERSION, active: opening.active, completed: opening.completed,
      elapsed: opening.elapsed, stage: stageAt(), assetsReady: assetsReady(),
      himikoHiddenUntil: TIMING.materializeStart, controlAt: TIMING.controlAt,
      fragments: collapsePieces.length, collapseLayers: [...new Set(collapsePieces.map(piece => piece.layer))],
      flickers: flickers.length, impacts: impactMoments.length, hardClip: false,
      transitionMask: 'impact-blackout-and-debris', monitorError: true, azarathProtected: true,
      destroyedPlatformLayer: 'foreground-over-collapse',
      wallSmoke: { emitters: wallSmokeEmitters.length, variants: 2, frames: [9, 13], beforeCollapse: true },
      azarathPresent: true, azarathPlacement: 'protected-upper-left', missionClearance: true,
      missionText: MISSION_TEXT, enemiesDelayed: true, drawFrames: opening.drawFrames,
      soundscape: globalThis.HimikoOpeningSoundscape?.snapshot?.() || null
    })
  });
})();
