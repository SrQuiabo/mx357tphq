/* Backing canvas Full HD. O mundo continua em 960×540 para não alterar gameplay. */
(() => {
  'use strict';

  const VERSION = '1.2.0-adaptive-vfx-budget';
  const MAX_RENDER_SCALE = 2;
  const MIN_RENDER_SCALE = 1;
  const QUALITY_SCALE = Object.freeze({ quality: 2, balanced: 1.5, performance: 1 });
  const QUALITY_DETAIL = Object.freeze({ quality: 1, balanced: .72, performance: .45 });
  let renderScale = MAX_RENDER_SCALE;
  let quality = 'auto';
  let detail = 1;
  let lastFrameAt = performance.now();
  let slowTime = 0;
  let fastTime = 0;
  let nextAdjustmentAt = 0;
  let frameSamples = [];
  let lastReason = 'qualidade máxima';

  function normalizeScale(value) {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return MAX_RENDER_SCALE;
    return Math.max(MIN_RENDER_SCALE, Math.min(MAX_RENDER_SCALE, Math.round(numeric * 2) / 2));
  }

  function configure(scale = renderScale) {
    renderScale = normalizeScale(scale);
    const backingWidth = Math.round(W * renderScale);
    const backingHeight = Math.round(H * renderScale);
    if (C.width !== backingWidth) C.width = backingWidth;
    if (C.height !== backingHeight) C.height = backingHeight;
    x.setTransform(renderScale, 0, 0, renderScale, 0, 0);
    x.imageSmoothingEnabled = false;
    C.dataset.renderScale = String(renderScale);
    C.dataset.logicalWidth = String(W);
    C.dataset.logicalHeight = String(H);
    return snapshot();
  }

  function clientToWorld(clientX, clientY, rect = C.getBoundingClientRect()) {
    const point={
      x: (clientX - rect.left) * W / Math.max(1, rect.width),
      y: (clientY - rect.top) * H / Math.max(1, rect.height)
    };
    const camera=globalThis.HimikoCamera?.frame(0);
    return camera?.hydra?HimikoCamera.unproject(point,camera):point;
  }

  function snapshot() {
    return {
      version: VERSION,
      logicalWidth: W,
      logicalHeight: H,
      backingWidth: C.width,
      backingHeight: C.height,
      renderScale,
      detail,
      quality,
      smoothing: x.imageSmoothingEnabled,
      averageFps: averageFps(),
      lowestFps: lowestFps(),
      reason: lastReason
    };
  }

  function averageFps() {
    if (!frameSamples.length) return 60;
    const averageMs = frameSamples.reduce((sum, value) => sum + value, 0) / frameSamples.length;
    return Math.round(1000 / Math.max(1, averageMs));
  }

  function lowestFps() {
    if (!frameSamples.length) return 60;
    return Math.round(1000 / Math.max(...frameSamples));
  }

  function visualLimit(category = 'ambient') {
    const maximum = category === 'particles' ? 180 : category === 'damage' ? 80 : 72;
    return Math.max(18, Math.round(maximum * detail));
  }

  function trimVisuals() {
    if (typeof particles !== 'undefined' && particles.length > visualLimit('particles')) particles.splice(0, particles.length - visualLimit('particles'));
    if (typeof polishFx !== 'undefined' && polishFx.length > visualLimit('ambient')) polishFx.splice(0, polishFx.length - visualLimit('ambient'));
    if (typeof damageNumbers !== 'undefined' && damageNumbers.length > visualLimit('damage')) damageNumbers.splice(0, damageNumbers.length - visualLimit('damage'));
  }

  function setQuality(value = 'auto') {
    const nextQuality = Object.prototype.hasOwnProperty.call(QUALITY_SCALE, value) ? value : 'auto';
    if (quality === nextQuality) return snapshot();
    quality = nextQuality;
    slowTime = 0;
    fastTime = 0;
    if (quality === 'auto') {
      detail = Math.min(1, Math.max(.72, detail));
      lastReason = 'ajuste automático ativo';
      return configure(renderScale);
    }
    detail = QUALITY_DETAIL[quality];
    lastReason = `perfil ${quality}`;
    return configure(QUALITY_SCALE[quality]);
  }

  /* Em máquinas que não sustentam a cena, cai gradualmente 2× → 1,5× → 1×.
     A área lógica continua 960×540: controles, colisões e hitboxes não mudam. */
  function observePerformance() {
    const now = performance.now();
    const elapsed = Math.max(0, Math.min(250, now - lastFrameAt));
    lastFrameAt = now;
    if (elapsed > 0 && elapsed < 250) {
      frameSamples.push(elapsed);
      if (frameSamples.length > 180) frameSamples.shift();
    }
    trimVisuals();
    if (quality !== 'auto' || now < nextAdjustmentAt) return;
    if (elapsed > 1000 / 48) {
      slowTime += elapsed;
      fastTime = Math.max(0, fastTime - elapsed * .5);
    } else if (elapsed < 1000 / 57) {
      fastTime += elapsed;
      slowTime = Math.max(0, slowTime - elapsed * .8);
    }
    if (slowTime >= 650 && renderScale > MIN_RENDER_SCALE) {
      configure(renderScale - .5);
      lastReason = 'resolução reduzida para proteger o FPS';
      slowTime = 0;
      fastTime = 0;
      nextAdjustmentAt = now + 900;
    } else if (slowTime >= 800 && renderScale <= MIN_RENDER_SCALE && detail > .45) {
      detail = detail > .72 ? .72 : .45;
      lastReason = 'efeitos decorativos reduzidos para proteger o FPS';
      slowTime = 0;
      fastTime = 0;
      nextAdjustmentAt = now + 1800;
    } else if (fastTime >= 24000 && (renderScale < MAX_RENDER_SCALE || detail < 1)) {
      if (detail < 1) detail = detail < .72 ? .72 : 1;
      else configure(renderScale + .5);
      lastReason = 'qualidade recuperada após estabilidade';
      slowTime = 0;
      fastTime = 0;
      nextAdjustmentAt = now + 9000;
    }
  }

  function performanceLoop() {
    observePerformance();
    requestAnimationFrame(performanceLoop);
  }

  configure();
  globalThis.HimikoDisplay = Object.freeze({
    version: VERSION,
    logicalWidth: W,
    logicalHeight: H,
    maxRenderScale: MAX_RENDER_SCALE,
    minRenderScale: MIN_RENDER_SCALE,
    configure,
    setQuality,
    clientToWorld,
    visualLimit,
    snapshot
  });
  requestAnimationFrame(performanceLoop);
})();
