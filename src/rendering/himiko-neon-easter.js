/* Easter egg de idle da Himiko Neon: três keyframes autorais, física local e transições em glitch. */
(() => {
  'use strict';

  const VERSION = '1.0.0';
  const ASSET = Object.freeze({
    src: 'assets/himiko/easter-eggs/jack-o-v1/himiko_neon_easter_pose_v1.png?v=1.0.0',
    width: 2048, height: 2304, cols: 4, rows: 6, frames: 24,
    cellW: 512, cellH: 384, anchorX: 256, groundY: 356,
    boxW: 144, boxH: 108, baseline: 37
  });
  const ENTER_TIME = 1.2;
  const HOLD_TIME = 1.44;
  const EXIT_TIME = 1.2;
  const DURATION = ENTER_TIME + HOLD_TIME + EXIT_TIME;
  const FRAME_TIME = .12;
  const GLITCH_FRAMES = new Set([3, 4, 7, 8, 15, 16, 19, 20]);
  const image = new Image();
  image.src = ASSET.src;

  P.neonEasterActive = false;
  P.neonEasterClock = 0;
  P.neonEasterIdle = 0;
  P.neonEasterUsedPhase = 0;
  P.neonEasterObservedPhase = phase;
  P.neonEasterDelay = 7 + Math.random() * 5;
  P.neonEasterShieldSerial = P.lunarShieldImpactSerial || 0;

  function ready() {
    return image.complete && image.naturalWidth === ASSET.width && image.naturalHeight === ASSET.height;
  }

  function frameAt(clock = P.neonEasterClock) {
    if (clock < ENTER_TIME) return Math.min(9, Math.floor(clock / FRAME_TIME));
    if (clock < ENTER_TIME + HOLD_TIME) return 10 + Math.floor((clock - ENTER_TIME) / FRAME_TIME) % 4;
    return Math.min(23, 14 + Math.floor((clock - ENTER_TIME - HOLD_TIME) / FRAME_TIME));
  }

  function source(frame) {
    const index = Math.max(0, Math.min(ASSET.frames - 1, frame | 0));
    return { sx: (index % ASSET.cols) * ASSET.cellW, sy: Math.floor(index / ASSET.cols) * ASSET.cellH };
  }

  function eligible() {
    return HimikoSkins.currentId() === 'neon_v2' && state === 'play' && !paused && !P.bonus && !P.moving && !mouse.down &&
      !P.himikoV3Dying && !(P.himikoV3HurtClock > 0) && !(P.himikoV3DashClock > 0) && !(P.himikoV3CastClock > 0) &&
      !(P.himikoV3ShootClock > 0) && !Object.values(key).some(Boolean);
  }

  function resetIdle() {
    P.neonEasterIdle = 0;
    P.neonEasterDelay = 7 + Math.random() * 5;
  }

  function stop() {
    P.neonEasterActive = false;
    P.neonEasterClock = 0;
    resetIdle();
  }

  function trigger(force = false) {
    if (!force && (!eligible() || P.neonEasterUsedPhase === phase)) return false;
    if (!ready()) return false;
    P.neonEasterActive = true;
    P.neonEasterClock = 0;
    P.neonEasterUsedPhase = phase;
    P.neonEasterShieldSerial = P.lunarShieldImpactSerial || 0;
    return true;
  }

  function drawFrame(frame, alpha = 1, offsetX = 0) {
    if (!ready()) return false;
    const cell = source(frame);
    const scale = Math.min(ASSET.boxW / ASSET.cellW, ASSET.boxH / ASSET.cellH);
    const facing = P.facing || 1;
    x.save(); x.globalAlpha = alpha; x.scale(facing, 1);
    x.drawImage(image, cell.sx, cell.sy, ASSET.cellW, ASSET.cellH,
      -ASSET.anchorX * scale + offsetX * facing, ASSET.baseline - ASSET.cellH * scale,
      ASSET.cellW * scale, ASSET.cellH * scale);
    x.restore(); return true;
  }

  function drawGlitch(frame) {
    if (!GLITCH_FRAMES.has(frame)) return;
    const tick = Math.floor(P.neonEasterClock * 90);
    const strips = [[-66, 8], [-49, 7], [-31, 9], [-12, 8], [7, 7], [23, 6]];
    for (let index = 0; index < strips.length; index++) {
      const [top, height] = strips[index];
      const shift = ((tick + index * 3) % 7 - 3) * .9;
      x.save(); x.beginPath(); x.rect(-76, top, 152, height); x.clip();
      x.globalCompositeOperation = 'screen'; x.filter = index % 2 ? 'hue-rotate(75deg) saturate(2)' : 'hue-rotate(285deg) saturate(1.8)';
      drawFrame(frame, .28, shift); x.restore();
    }
    x.save(); x.globalCompositeOperation = 'screen';
    for (let index = 0; index < 11; index++) {
      const side = index % 2 ? 1 : -1;
      x.globalAlpha = .34 + (index % 3) * .11;
      x.fillStyle = index % 3 === 0 ? '#ffffff' : index % 2 ? '#24e5ff' : '#715cff';
      x.fillRect(side * (18 + (tick * 5 + index * 13) % 48), -57 + (tick * 7 + index * 19) % 91, 2 + index % 4, 2 + index % 2);
    }
    x.restore();
  }

  function drawEaster() {
    const frame = frameAt();
    const wide = frame >= 8 && frame <= 15;
    x.save(); x.globalAlpha = .25; x.fillStyle = '#120d20';
    x.beginPath(); x.ellipse(0, 40, wide ? 45 : frame >= 4 && frame <= 19 ? 28 : 17, 3.5, 0, 0, Math.PI * 2); x.fill(); x.restore();
    drawFrame(frame);
    drawGlitch(frame);
  }

  const easterDrawBase = drawHimikoSprite;
  drawHimikoSprite = function () {
    if (P.neonEasterActive && ready()) { drawEaster(); return; }
    easterDrawBase();
  };

  const easterUpdateBase = update;
  update = function (dt) {
    const result = easterUpdateBase(dt);
    if (phase !== P.neonEasterObservedPhase) {
      P.neonEasterObservedPhase = phase;
      P.neonEasterUsedPhase = 0;
      stop();
      return result;
    }
    const shieldHit = (P.lunarShieldImpactSerial || 0) !== P.neonEasterShieldSerial;
    if (P.neonEasterActive) {
      if (!eligible() || shieldHit) { stop(); return result; }
      P.neonEasterClock += dt;
      if (P.neonEasterClock >= DURATION) stop();
      return result;
    }
    P.neonEasterShieldSerial = P.lunarShieldImpactSerial || 0;
    if (!eligible()) { resetIdle(); return result; }
    P.neonEasterIdle += dt;
    if (P.neonEasterIdle >= P.neonEasterDelay) trigger();
    return result;
  };

  const easterDevActionBase = devAction;
  devAction = function (action) {
    if (action !== 'easter') return easterDevActionBase(action);
    HimikoSkins.select('neon_v2');
    paused = false; inspectGrimoire = false; devMode = false; state = 'play'; O.style.display = 'none';
    P.hp = P.maxHp; P.inv = Math.max(P.inv || 0, DURATION + 5);
    P.moving = false; mouse.down = false; P.himikoV3ShootClock = 0; P.himikoV3HurtClock = 0; P.himikoV3DashClock = 0; P.himikoV3CastClock = 0;
    if (trigger(true)) notice = 'CHEAT: EASTER EGG NEON';
  };

  const easterDevPanelBase = devPanel;
  devPanel = function () {
    easterDevPanelBase();
    if (!devMode) return;
    const shop = O.querySelector?.('.shop');
    if (!shop || shop.querySelector?.('[data-easter-test]')) return;
    const button = document.createElement('button');
    button.className = 'btn'; button.dataset.easterTest = '1'; button.textContent = 'TESTAR EASTER EGG';
    button.onclick = () => devAction('easter'); shop.appendChild(button);
  };

  globalThis.HimikoNeonEaster = Object.freeze({
    version: VERSION, asset: ASSET, ready, trigger, stop, frameAt,
    snapshot: () => ({ active: P.neonEasterActive, clock: P.neonEasterClock, idle: P.neonEasterIdle, delay: P.neonEasterDelay, frame: frameAt(), duration: DURATION, skin: HimikoSkins.currentId() })
  });
})();
