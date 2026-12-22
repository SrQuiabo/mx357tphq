/* Silhuetas exclusivas para Sniper Phishing, Nó DDoS e Threadlock. */
(() => {
  'use strict';

  const VERSION = '1.0.0';
  const previousDetailedVirus = drawDetailedVirus;
  const previousBullet = drawBullet;
  let sniperFrames = 0;
  let ddosFrames = 0;
  let threadlockFrames = 0;

  /* Cada ameaça tem dois estados visuais curtos: deslocamento e disparo.
     O pivô permanece no centro do corpo para que a animação não deslize nem
     altere a hitbox. A fase é determinística por inimigo, sem flicker entre
     instâncias. */
  const FRAME_COUNT = 8;
  function spriteState(enemy) {
    if (enemy.type === 'sniper') return enemy.sniperDash > 0 || enemy.tele > 0 || String(enemy.attackLabel || '').includes('MIRA') ? 'shoot' : 'move';
    if (enemy.type === 'ddos') return enemy.ddosCharge > 0 || enemy.ddosRows > 0 ? 'shoot' : 'move';
    if (enemy.type === 'threadlock') return enemy.threadState === 'tracking' || enemy.threadState === 'locked' ? 'shoot' : 'move';
    return 'move';
  }
  function spriteFrame(enemy, state) {
    if (!Number.isFinite(enemy._spritePhase)) enemy._spritePhase = Math.abs((enemy.x * 13 + enemy.y * 7) | 0) % FRAME_COUNT;
    const fps = state === 'shoot' ? 11 : 8;
    const frame = Math.floor(performance.now() / 1000 * fps + enemy._spritePhase) % FRAME_COUNT;
    enemy.spriteState = state;
    enemy.spriteFrame = frame;
    return frame;
  }
  function poly(points, color) {
    x.fillStyle = color;
    x.beginPath();
    x.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) x.lineTo(points[i][0], points[i][1]);
    x.closePath();
    x.fill();
  }
  function strokePoly(points, color, width = 1) {
    x.strokeStyle = color;
    x.lineWidth = width;
    x.beginPath();
    x.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) x.lineTo(points[i][0], points[i][1]);
    x.closePath();
    x.stroke();
  }
  function pixelLine(x1, y1, x2, y2, color, width = 2) {
    x.strokeStyle = color;
    x.lineWidth = width;
    x.beginPath(); x.moveTo(x1, y1); x.lineTo(x2, y2); x.stroke();
  }

  function rect(px, py, width, height, color) {
    x.fillStyle = color;
    x.fillRect(Math.round(px), Math.round(py), Math.round(width), Math.round(height));
  }

  function palette(enemy, primary, glow) {
    return {
      dark: '#080914',
      shell: enemy.hit > 0 ? '#fff7ff' : primary,
      glow: enemy.hit > 0 ? '#ffffff' : glow,
      ink: '#171126'
    };
  }

  function drawSniper(enemy) {
    sniperFrames++;
    const state = spriteState(enemy);
    const frame = spriteFrame(enemy, state);
    const colors = palette(enemy, '#8e2f83', '#ff65c8');
    const targetAngle = Math.atan2(P.y - enemy.y, P.x - enemy.x);
    const facing = Math.cos(targetAngle) < 0 ? -1 : 1;
    const stride = state === 'move' ? Math.sin(frame / FRAME_COUNT * Math.PI * 2) : 0;
    const bob = state === 'move' ? Math.round(Math.sin(frame / FRAME_COUNT * Math.PI * 2) * .8) : 0;
    const charge = state === 'shoot' ? Math.max(0, Math.min(1, 1 - (enemy.sniperCharge || 0) / 3)) : 0;
    x.save();
    x.translate(Math.round(enemy.x), Math.round(enemy.y + bob));
    x.scale(facing, 1);

    /* Corpo estreito de phishing: carcaça, visor e cauda de dados. */
    rect(-13, -17, 25, 28, colors.dark);
    poly([[-15, -13], [-7, -23], [7, -22], [14, -10], [10, 8], [-13, 9]], colors.shell);
    rect(-9, -14, 17, 15, '#24122f');
    rect(-6, -11, 12, 5, colors.glow);
    rect(-3, -10, 6, 2, '#fff0fb');
    rect(-13, -3, 5, 11, '#421442');
    rect(8, -4, 5, 12, '#421442');
    rect(-10, 8, 7, 9 + Math.round(stride * 2), colors.ink);
    rect(4, 8, 7, 9 - Math.round(stride * 2), colors.ink);
    rect(-12, 16 + Math.round(stride * 2), 10, 3, colors.shell);
    rect(3, 16 - Math.round(stride * 2), 10, 3, colors.shell);
    /* Antena-anzol e fragmentos, a assinatura visual do Sniper. */
    rect(-2, -30, 3, 10, colors.shell);
    rect(-2, -31, 9, 3, colors.shell);
    rect(5, -30, 3, 7, colors.shell);
    rect(3, -24, 4, 3, colors.glow);
    rect(-21, 4, 4, 3, colors.glow);
    rect(-24, 8, 3, 2, colors.shell);

    /* Rifle longo e bipé: o cano fica no mesmo pivô em todos os frames. */
    x.save();
    x.translate(5, -2);
    const weaponLean = state === 'move' ? stride * .035 : charge * .08;
    x.rotate(weaponLean);
    rect(0, -3, 31, 6, colors.ink);
    rect(3, -5, 11, 3, colors.glow);
    rect(25, -2, 18, 3, colors.shell);
    rect(41, -1, 7, 2, '#fff0fb');
    rect(10, 3, 4, 10, colors.shell);
    rect(28, 2, 3, 13, colors.shell);
    rect(38, 2, 3, 13, colors.shell);
    rect(16, -8, 8, 3, colors.shell);
    rect(18, -7, 4, 2, colors.glow);
    if (state === 'shoot') {
      const pulse = Math.max(0, Math.sin((frame + 1) / FRAME_COUNT * Math.PI));
      x.globalAlpha = .35 + pulse * .55;
      rect(46, -3, 6 + Math.round(pulse * 5), 6, colors.glow);
      rect(49, -1, 5 + Math.round(pulse * 4), 2, '#fff0fb');
    }
    x.restore();

    if (enemy.sniperDash > 0) {
      x.globalAlpha = .42;
      rect(-34, -8, 16, 4, colors.glow);
      rect(-28, 2, 13, 3, colors.shell);
      rect(-37, 7, 8, 2, colors.glow);
    }
    if (enemy.tele > 0) {
      x.globalAlpha = .35 + charge * .5;
      x.strokeStyle = colors.glow;
      x.lineWidth = 2;
      x.strokeRect(-16, -28, 31, 50);
      x.setLineDash([3, 3]);
      pixelLine(17, -2, 38, -2, colors.glow, 1);
      x.setLineDash([]);
    }
    x.restore();
  }

  function drawDdos(enemy) {
    ddosFrames++;
    const state = spriteState(enemy);
    const frame = spriteFrame(enemy, state);
    const colors = palette(enemy, '#9b3154', '#ff6b70');
    const pulse = state === 'shoot' ? Math.sin(frame / FRAME_COUNT * Math.PI) : Math.sin(performance.now() / 160) * .5 + .5;
    const bob = state === 'move' ? Math.round(Math.sin(frame / FRAME_COUNT * Math.PI * 2) * .7) : 0;
    x.save();
    x.translate(Math.round(enemy.x), Math.round(enemy.y + bob));

    /* Rack-servidor com três canais: agora a silhueta é própria do DDoS. */
    poly([[-22, -24], [0, -30], [22, -24], [27, 17], [15, 25], [-16, 25], [-27, 17]], colors.dark);
    rect(-22, -22, 44, 8, colors.shell);
    rect(-20, -11, 40, 8, '#3b1021');
    rect(-20, 1, 40, 8, '#3b1021');
    rect(-17, 13, 34, 8, colors.shell);
    rect(-7, -19, 14, 5, '#ffb05c');
    rect(-5, -18, 10, 2, colors.glow);
    for (let row = 0; row < 3; row++) {
      const yy = -18 + row * 11;
      rect(-16, yy, 4, 3, row === 1 ? '#65f0d0' : colors.glow);
      rect(-9, yy, 11, 3, '#ffc15c');
      rect(5, yy, 4, 3, row % 2 ? '#65f0d0' : '#301525');
      rect(12, yy, 4, 3, colors.glow);
    }
    /* Portas laterais e cabos de rede, com balanço mínimo no deslocamento. */
    rect(-30, -13, 6, 25, colors.shell);
    rect(24, -13, 6, 25, colors.shell);
    rect(-36, -8 + Math.round(bob), 7, 5, '#ffb05c');
    rect(29, 4 - Math.round(bob), 7, 5, '#ffb05c');
    pixelLine(-22, 22, -31, 30 + bob, colors.glow, 2);
    pixelLine(22, 22, 31, 30 - bob, colors.glow, 2);
    rect(-18, 23, 8, 5, colors.ink);
    rect(10, 23, 8, 5, colors.ink);

    if (state === 'shoot') {
      x.globalAlpha = .28 + pulse * .55;
      x.strokeStyle = colors.glow;
      x.lineWidth = 2;
      x.strokeRect(-29, -29, 58, 58);
      for (let slot = -2; slot <= 2; slot++) {
        const lead = Math.round(pulse * 8);
        rect(slot * 9 - 2 - lead, -34, 5, 3, colors.glow);
        rect(slot * 9 - 2 - lead * .5, 31, 5, 3, '#65f0d0');
      }
      /* três portas acendem em sequência durante a muralha de pacotes. */
      const lit = frame % 3;
      rect(-17 + lit * 12, -1, 7, 3, '#fff0bd');
    }
    x.restore();
  }

  function drawThreadlock(enemy) {
    threadlockFrames++;
    const state = spriteState(enemy);
    const frame = spriteFrame(enemy, state);
    const colors = palette(enemy, '#1b827a', '#65f0d0');
    const hover = state === 'move' ? Math.round(Math.sin(frame / FRAME_COUNT * Math.PI * 2) * 1.2) : 0;
    const jitter = enemy.threadInterrupted > 0 ? (Math.floor(performance.now() / 38) % 3) - 1 : 0;
    x.save();
    x.translate(Math.round(enemy.x + jitter * 2), Math.round(enemy.y + hover));

    /* Cursor angular com cadeado e dois anéis de thread. */
    poly([[-2, -30], [15, -16], [11, 5], [4, 21], [-12, 18], [-15, -5]], colors.dark);
    poly([[-1, -25], [9, -15], [7, 1], [1, 14], [-8, 11], [-10, -4]], colors.shell);
    rect(-7, -11, 14, 13, '#0d2d2b');
    rect(-4, -8, 8, 8, colors.glow);
    rect(-2, -6, 4, 6, colors.dark);
    rect(-1, -5, 2, 7, '#eaffff');
    rect(-11, 13, 6, 13, colors.shell);
    rect(5, 10, 6, 16, colors.shell);
    rect(-13, 25, 9, 4, colors.glow);
    rect(5, 25, 9, 4, colors.glow);

    x.strokeStyle = colors.shell;
    x.lineWidth = 3;
    x.beginPath(); x.moveTo(-10, -8); x.lineTo(-23, -17); x.lineTo(-29, -6); x.stroke();
    x.beginPath(); x.moveTo(9, -10); x.lineTo(23, -19); x.lineTo(30, -8); x.stroke();
    rect(-32, -8, 6, 6, colors.glow);
    rect(27, -11, 6, 6, colors.glow);
    x.globalAlpha = .6;
    x.strokeStyle = colors.glow;
    x.lineWidth = 1.5;
    x.beginPath(); x.arc(-2, -1, 18 + (frame % 3), 0, Math.PI * 2); x.stroke();
    x.beginPath(); x.arc(4, 1, 24 - (frame % 3), 0, Math.PI * 2); x.stroke();

    if (state === 'shoot') {
      x.globalAlpha = .4 + Math.sin(frame / FRAME_COUNT * Math.PI) * .45;
      x.strokeStyle = colors.glow;
      x.lineWidth = 2;
      x.strokeRect(-16, -31, 32, 63);
      const wave = 12 + (frame % 4) * 3;
      pixelLine(13, -2, 13 + wave, -2, '#eaffff', 2);
      rect(13 + wave, -4, 4, 4, colors.glow);
    }
    x.restore();
  }

  drawDetailedVirus = function (enemy) {
    if (enemy.type === 'sniper') return drawSniper(enemy);
    if (enemy.type === 'ddos') return drawDdos(enemy);
    if (enemy.type === 'threadlock') return drawThreadlock(enemy);
    return previousDetailedVirus(enemy);
  };

  drawBullet = function (projectile) {
    if (projectile.visual !== 'ddosPacket') return previousBullet(projectile);
    const angle = Math.atan2(projectile.vy || 0, projectile.vx || 1);
    x.save();
    x.translate(projectile.x, projectile.y);
    x.rotate(angle);
    rect(-8, -5, 16, 10, '#47121e');
    rect(-6, -3, 12, 6, '#ff6b70');
    rect(-3, -2, 3, 2, '#fff0bd');
    rect(2, 1, 3, 2, '#65f0d0');
    rect(-10, -1, 3, 3, '#a52e48');
    x.restore();
  };

  function drawThreadlockWorld() {
    const virusApi = globalThis.HimikoAdvancedViruses;
    const domes = virusApi?.domes?.() || [virusApi?.dome?.()].filter(dome => dome?.active);
    for (const dome of domes) {
      if(globalThis.HimikoDeadlockJammerArt?.drawDome?.(dome))continue;
      const pulse = .7 + Math.sin(performance.now() / 130) * .18;
      x.save();
      /* Somente o contorno é desenhado aqui: a leitura do domo não cobre a
         Himiko nem transforma sua silhueta em um efeito visual. */
      x.globalAlpha = .55 + pulse * .2;
      x.strokeStyle = '#65f0d0';
      x.lineWidth = 3;
      x.setLineDash([10, 6]);
      x.beginPath();
      x.arc(dome.x, dome.y, dome.radius, -Math.PI / 2, Math.PI * 1.5);
      x.stroke();
      x.setLineDash([2, 8]);
      x.globalAlpha = .26 + pulse * .12;
      x.lineWidth = 1;
      x.beginPath();
      x.arc(dome.x, dome.y, Math.max(8, dome.radius - 10), 0, Math.PI * 2);
      x.stroke();
      x.setLineDash([]);
      x.globalAlpha = 1;
      x.fillStyle = '#eaffff';
      x.font = '7px "Press Start 2P"';
      x.textAlign = 'center';
      x.fillText(`DOMO DEADLOCK · DETONA EM ${Math.ceil(dome.life)}s`, dome.x, dome.y - dome.radius - 9);
      x.restore();
    }
    const shocks = virusApi?.shocks?.() || [virusApi?.shock?.()].filter(shock => shock?.active);
    for (const shock of shocks) {
      if(globalThis.HimikoDeadlockJammerArt?.drawShock?.(shock))continue;
      const progress = 1 - shock.life / shock.maxLife;
      x.save();
      x.globalAlpha = Math.max(0, .85 - progress * .72);
      x.strokeStyle = shock.caught ? '#ff77cc' : '#65f0d0';
      x.lineWidth = 4 - progress * 2;
      x.setLineDash([5, 4]);
      x.beginPath();
      x.arc(shock.x, shock.y, shock.radius * (.12 + progress * .88), 0, Math.PI * 2);
      x.stroke();
      x.setLineDash([]);
      x.globalAlpha *= .7;
      x.lineWidth = 2;
      x.beginPath();
      x.arc(shock.x, shock.y, shock.radius * (.06 + progress * .62), 0, Math.PI * 2);
      x.stroke();
      x.restore();
    }
    for (const enemy of enemies) {
      if (enemy.type !== 'threadlock' || (enemy.threadState !== 'tracking' && enemy.threadState !== 'locked')) continue;
      const locked = enemy.threadState === 'locked';
      const targetX = locked ? enemy.threadTargetX : P.x;
      const targetY = locked ? enemy.threadTargetY : P.y;
      x.save();
      x.strokeStyle = locked ? '#ff77cc' : '#65f0d0';
      x.lineWidth = locked ? 3 : 2;
      x.setLineDash(locked ? [3, 2] : [8, 6]);
      x.beginPath();
      x.moveTo(enemy.x, enemy.y - 8);
      x.lineTo(targetX, targetY + 18);
      x.stroke();
      x.setLineDash([]);
      x.globalAlpha = .62;
      x.beginPath();
      x.arc(targetX, targetY + 20, locked ? 20 : 14, 0, Math.PI * 2);
      x.stroke();
      x.restore();
    }
    if (P.threadSlow > 0 || P.threadVulnerable > 0 || P.threadSuppressed > 0) {
      x.save();
      x.globalAlpha = .55;
      x.strokeStyle = P.threadSuppressed > 0 ? '#ff77cc' : '#65f0d0';
      x.lineWidth = 2;
      x.setLineDash([3, 4]);
      x.beginPath();
      x.ellipse(P.x, P.y + 27, 24, 8, 0, 0, Math.PI * 2);
      x.stroke();
      x.restore();
    }
    if (P.threadSuppressed > 0) {
      const time = Math.floor(performance.now() / 54);
      const ratio = P.threadSuppressed / Math.max(.01, P.threadSuppressionMax || P.threadSuppressed);
      x.save();
      x.globalAlpha = .54 + Math.sin(performance.now() / 45) * .18;
      for (let index = 0; index < 8; index++) {
        const angle = (time * .31 + index * Math.PI * 2 / 8) % (Math.PI * 2);
        const distance = 20 + (index % 3) * 5;
        x.fillStyle = index % 2 ? '#65f0d0' : '#ff77cc';
        x.fillRect(Math.round(P.x + Math.cos(angle) * distance - 2), Math.round(P.y + Math.sin(angle) * distance - 7), 4 + index % 2 * 3, 3);
      }
      x.strokeStyle = '#eaffff';
      x.lineWidth = 1;
      x.beginPath();
      x.moveTo(P.x - 16, P.y - 19);x.lineTo(P.x - 7, P.y - 13);x.lineTo(P.x - 14, P.y - 6);x.lineTo(P.x - 2, P.y + 2);
      x.stroke();
      x.globalAlpha = 1;
      x.fillStyle = '#ff9bdd';
      x.font = '7px "Press Start 2P"';
      x.textAlign = 'center';
      x.fillText(`SUPRIMIDA ${Math.ceil(P.threadSuppressed)}s`, P.x, P.y - 38);
      x.restore();
    }
  }

  const advancedVirusWorldBase = draw;
  function drawDdosPassages() {
    for (const enemy of enemies) {
      if (enemy.type !== 'ddos' || !enemy.ddosStableGap || enemy.dead || enemy.entering || !(enemy.ddosCharge > 0 || enemy.ddosRows > 0)) continue;
      const edge = (enemy.ddosSlotSpacing || 36) - 6;
      const length = Math.min(380, Math.max(100, Math.hypot(enemy.ddosTargetX-enemy.x, enemy.ddosTargetY-enemy.y) + 65));
      x.save();x.translate(enemy.x,enemy.y);x.rotate(enemy.ddosAim);
      x.translate(0,enemy.ddosGapOffset || 0);
      x.globalAlpha = enemy.ddosCharge > 0 ? .6 : .3;
      x.strokeStyle = '#ffe6a3';x.lineWidth = 1;x.setLineDash([6,8]);
      x.beginPath();
      x.moveTo(24,-edge);x.lineTo(length,-edge);
      x.moveTo(24,edge);x.lineTo(length,edge);
      x.stroke();x.restore();
    }
  }
  draw = function () {
    const result = advancedVirusWorldBase();
    drawDdosPassages();
    return result;
  };

  const keyLegend = document.querySelector('.key');
  if (keyLegend && !keyLegend.innerHTML.includes('W DDOS')) keyLegend.innerHTML = keyLegend.innerHTML.replace('N SNIPER', 'N SNIPER · W DDOS · L THREADLOCK');

  globalThis.HimikoAdvancedVirusArt = Object.freeze({
    drawWorld: drawThreadlockWorld,
    version: VERSION,
    styles: Object.freeze({ sniper: 'phishing-rifle', ddos: 'congested-server-rack', threadlock: 'deadlock-cursor' }),
    animation: Object.freeze({ states: Object.freeze(['move', 'shoot']), framesPerState: FRAME_COUNT, pivot: 'centered', damageState: 'fallback-to-current-state' }),
    oneSpritePerEnemy: true,
    effectsBelowPlayer: true,
    snapshot: () => ({ sniperFrames, ddosFrames, threadlockFrames })
  });
})();
