/* Efeitos de disparo em pixel art.
   Mantém o custo previsível: um sprite por projétil do jogador e no máximo
   16 impactos animados. Todos são desenhados antes do primeiro plano da
   Himiko, portanto jamais encobrem a personagem. */
(() => {
  'use strict';

  const VERSION = '1.0.0-warped-shots';
  const ROOT = 'VFX/Warped shooting fx files/Warped shooting fx files/Assets/Pixelart/';
  const MAX_IMPACTS = 16;
  const IMPACT_LIFETIME = .24;
  const impactQueue = [];
  let impactSerial = 0;

  const sources = Object.freeze({
    bolt: `${ROOT}Bolt/spritesheet.png`,
    charged: `${ROOT}charged/spritesheet.png`,
    impact: `${ROOT}hits/Hits-6/spritesheet.png`,
    waveform: `${ROOT}waveform/spritesheet.png`
  });
  const images = Object.fromEntries(Object.entries(sources).map(([key, src]) => {
    const image = new Image();
    image.src = src;
    return [key, image];
  }));

  function ready(key) {
    const image = images[key];
    return Boolean(image && image.complete && image.naturalWidth > 0 && image.naturalHeight > 0);
  }

  function frameAt(key, count, speed) {
    return Math.floor(performance.now() / 1000 * speed) % count;
  }

  function drawSheet(key, count, frame, xPos, yPos, width, height, angle = 0, alpha = 1) {
    const image = images[key];
    if (!ready(key)) return false;
    const sourceWidth = image.naturalWidth / count;
    x.save();
    x.translate(Math.round(xPos), Math.round(yPos));
    x.rotate(angle);
    x.globalAlpha = alpha;
    x.imageSmoothingEnabled = false;
    x.drawImage(image, Math.floor(frame % count) * sourceWidth, 0, sourceWidth, image.naturalHeight, -width / 2, -height / 2, width, height);
    x.restore();
    return true;
  }

  function isHimikoShot(projectile) {
    return projectile?.owner === 'p' && !projectile.visual;
  }

  function drawHimikoShot(projectile) {
    const angle = Math.atan2(projectile.vy || 0, projectile.vx || 1);
    const charged = projectile.r >= 6 || projectile.p >= 2;
    if (charged) {
      return drawSheet('charged', 6, frameAt('charged', 6, 16), projectile.x, projectile.y, 29, 22, angle, .96);
    }
    return drawSheet('bolt', 4, frameAt('bolt', 4, 19), projectile.x, projectile.y, 23, 15, angle, .94);
  }

  function observeImpact(enemy) {
    if (!enemy || !(enemy.hit > 0) || enemy.dead) return false;
    const now = performance.now();
    /* Ataques de alta cadência não criam uma animação por bala: amostramos
       no máximo uma a cada 85 ms por inimigo, mantendo a leitura clara. */
    if (now - (enemy._projectileVfxAt || 0) < 85) return false;
    enemy._projectileVfxAt = now;
    const radius = Math.max(10, Math.min(24, (enemy.r || 12) * .75));
    impactQueue.push({
      x: enemy.x,
      y: enemy.y - Math.min(10, (enemy.r || 12) * .35),
      radius,
      life: IMPACT_LIFETIME,
      max: IMPACT_LIFETIME,
      id: ++impactSerial
    });
    if (impactQueue.length > MAX_IMPACTS) impactQueue.splice(0, impactQueue.length - MAX_IMPACTS);
    return true;
  }

  function updateImpacts(delta = 1 / 60) {
    for (const enemy of enemies) observeImpact(enemy);
    const safeDelta = Math.min(.05, Math.max(.001, Number(delta) || 1 / 60));
    for (const impact of impactQueue) impact.life -= safeDelta;
    for (let index = impactQueue.length - 1; index >= 0; index--) if (impactQueue[index].life <= 0) impactQueue.splice(index, 1);
  }

  function drawImpacts() {
    for (const impact of impactQueue) {
      const progress = 1 - impact.life / impact.max;
      const frame = Math.min(6, Math.floor(progress * 7));
      drawSheet('impact', 7, frame, impact.x, impact.y, impact.radius * 2, impact.radius * 2, 0, Math.min(1, impact.life * 7));
    }
  }

  const baseDrawBullet = drawBullet;
  function isReinforcedThreat(projectile) {
    return projectile?.owner === 'e' && projectilePierceLevel(projectile) > Math.max(0, Math.floor(P.pierce || 0));
  }

  // Two small trailing chevrons mean this shot outmatches a fresh player shot.
  // No glow, enlarged hitbox or additional particles; strength updates after clashes.
  function drawThreatMark(projectile) {
    if (projectile?.owner !== 'e') return;
    x.save();
    x.translate(projectile.x, projectile.y);
    x.rotate(Math.atan2(projectile.vy || 0, projectile.vx || 1));
    // Circular rim at the logical radius: hostile shots remain identifiable
    // in grayscale, without changing their hitbox or adding particles.
    x.globalAlpha = 1;
    x.beginPath();x.arc(0,0,Math.max(1,projectile.r||2),0,Math.PI*2);
    x.strokeStyle='#100d18';x.lineWidth=3;x.stroke();
    x.strokeStyle='#fff4dc';x.lineWidth=1;x.stroke();
    if (!isReinforcedThreat(projectile)) {x.restore();return;}
    x.strokeStyle = '#ffe6a3';
    x.lineWidth = 1.2;
    x.beginPath();
    const rear = Math.max(5, projectile.r || 0) + 3;
    for (let i = 0; i < 2; i++) {
      const at = -rear - i * 4;
      x.moveTo(at - 3, -3); x.lineTo(at, 0); x.lineTo(at - 3, 3);
    }
    x.strokeStyle='#100d18';x.lineWidth=3.5;x.stroke();
    x.strokeStyle='#fff4dc';x.lineWidth=1.2;x.stroke();x.restore();
  }

  drawBullet = function (projectile) {
    if (isHimikoShot(projectile) && drawHimikoShot(projectile)) return;
    const result = baseDrawBullet(projectile);
    drawThreatMark(projectile);
    return result;
  };

  const baseUpdate = update;
  update = function (delta) {
    const result = baseUpdate(delta);
    /* A animação usa o mesmo delta do combate e permanece correta mesmo
       quando a taxa de quadros cai momentaneamente. */
    updateImpacts(delta);
    return result;
  };

  const baseDraw = draw;
  draw = function () {
    const result = baseDraw();
    drawImpacts();
    return result;
  };

  globalThis.HimikoProjectileVfx = Object.freeze({
    version: VERSION,
    sources,
    observeImpact,
    isReinforcedThreat,
    snapshot: () => ({
      version: VERSION,
      maxImpacts: MAX_IMPACTS,
      activeImpacts: impactQueue.length,
      loaded: Object.fromEntries(Object.keys(images).map(key => [key, ready(key)])),
      playerShotPolicy: 'single-pass-bolt-or-charged'
    })
  });
})();
