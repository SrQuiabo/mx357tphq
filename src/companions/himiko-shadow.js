/* Eco Umbral: companheira espectral autônoma, com mira, navegação e disparo próprios. */
(() => {
  'use strict';

  const VERSION = '1.2.0-stacking-relic';
  const DAMAGE_SCALE = .2;
  const CADENCE_SCALE = .2;
  const STACK_DAMAGE_SCALE = .1;
  const STACK_CADENCE_SCALE = .1;
  const PROJECTILE_SPEED_SCALE = 1;

  function shadowState() {
    if (!P.himikoShadow?.active) return null;
    return P.himikoShadow;
  }

  function summonHimikoShadow() {
    if (!P.himikoShadow) {
      P.himikoShadow = {
        active: true,
        relicStacks: 1,
        damageScale: DAMAGE_SCALE,
        cadenceScale: CADENCE_SCALE,
        projectileSpeedScale: PROJECTILE_SPEED_SCALE,
        cooldown: .24,
        cadenceInterval: 0,
        shotAnim: 0,
        shotAnimDuration: 0,
        retarget: 0,
        target: null,
        facing: P.facing || 1,
        x: P.x - (P.facing || 1) * 13,
        y: P.y + 2,
        r: 13,
        spd: Math.max(145, (P.speed || 180) * .92),
        moving: false,
        runTime: 0,
        idleTime: 0,
        navAgent: true,
        navAttempted: false,
        stuckTime: 0,
        shotsFired: 0,
        drawCount: 0
      };
    } else {
      P.himikoShadow.active = true;
      /* Cópias da relíquia melhoram a mesma companheira. Criar outra sombra
         duplicaria sprites, IA e projéteis sem trazer uma decisão interessante. */
      P.himikoShadow.relicStacks = Math.max(1, P.himikoShadow.relicStacks || 1) + 1;
      P.himikoShadow.damageScale = Number((Math.max(DAMAGE_SCALE, P.himikoShadow.damageScale || DAMAGE_SCALE) + STACK_DAMAGE_SCALE).toFixed(3));
      P.himikoShadow.cadenceScale = Number((Math.max(CADENCE_SCALE, P.himikoShadow.cadenceScale || CADENCE_SCALE) + STACK_CADENCE_SCALE).toFixed(3));
      P.himikoShadow.projectileSpeedScale = PROJECTILE_SPEED_SCALE;
      P.himikoShadow.cooldown = Math.min(P.himikoShadow.cooldown || .24, .24);
      if (!Number.isFinite(P.himikoShadow.x)) P.himikoShadow.x = P.x - (P.facing || 1) * 13;
      if (!Number.isFinite(P.himikoShadow.y)) P.himikoShadow.y = P.y + 2;
      P.himikoShadow.r = 13;
      P.himikoShadow.navAgent = true;
    }
    const stackLabel = P.himikoShadow.relicStacks > 1 ? ` ×${P.himikoShadow.relicStacks}` : '';
    notice = `ECO UMBRAL${stackLabel} · A SOMBRA DE HIMIKO DESPERTOU`;
    particles.push({ x: P.x, y: P.y, r: 13, life: .5, ring: true, c: '#8d5cff' });
    sfx('secret', .2);
    return P.himikoShadow;
  }

  function himikoShadowPosition() {
    const shadow = shadowState();
    if (!shadow) return { x: P.x, y: P.y };
    const gait = shadow.moving ? Math.sin((shadow.runTime || 0) * 12) * .8 : Math.sin((shadow.idleTime || 0) * 3) * .35;
    return { x: shadow.x, y: shadow.y + gait };
  }

  function livingShadowTargets() {
    return enemies.filter(enemy => !enemy.dead && !enemy.entering && enemy.hp > 0);
  }

  function chooseShadowTarget(shadow) {
    const candidates = livingShadowTargets();
    if (!candidates.length) { shadow.target = null; return null; }
    const currentValid = shadow.target && candidates.includes(shadow.target);
    if (currentValid && shadow.retarget > 0) return shadow.target;
    /* A escolha não usa a mira da Himiko nem se limita ao inimigo mais próximo. */
    shadow.target = candidates[Math.floor(Math.random() * candidates.length)];
    shadow.retarget = .9 + Math.random() * 1.5;
    return shadow.target;
  }

  function himikoShadowCadenceSeconds(shadow) {
    return BALANCE_CONFIG.companionCadenceSeconds(P.fire) / Math.max(.01, shadow.cadenceScale);
  }

  function moveHimikoShadow(shadow, destinationX, destinationY, dt) {
    const dx = destinationX - shadow.x, dy = destinationY - shadow.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 2) { shadow.moving = false; return false; }
    shadow.spd = Math.max(145, (P.speed || 180) * .92);
    const step = Math.min(distance, shadow.spd * dt);
    const beforeX = shadow.x, beforeY = shadow.y;
    shadow.navAgent = true;
    shadow.navAttempted = false;
    shadow.navDesiredX = dx;
    shadow.navDesiredY = dy;
    move(shadow, dx / distance * step, dy / distance * step, shadow.r);
    const moved = Math.hypot(shadow.x - beforeX, shadow.y - beforeY);
    shadow.moving = moved > .04;
      if (shadow.moving) {
        shadow.runTime = (shadow.runTime || 0) + dt;
        shadow.neonGaitClock = (shadow.neonGaitClock || 0) + moved / 150;
      shadow.idleTime = 0;
      shadow.stuckTime = 0;
    } else {
      shadow.idleTime = (shadow.idleTime || 0) + dt;
      if (shadow.navAttempted) {
        shadow.stuckTime = (shadow.stuckTime || 0) + dt;
        if (shadow.stuckTime > .5 && typeof beginNavigationEscape === 'function') {
          beginNavigationEscape(shadow, dx, dy);
          shadow.stuckTime = 0;
        }
      }
    }
    return shadow.moving;
  }

  function updateShadowNavigation(shadow, target, dt) {
    if (target) {
      const dx = target.x - shadow.x, dy = target.y - shadow.y;
      const distance = Math.hypot(dx, dy) || 1;
      /* A sombra caça seu próprio alvo, mas mantém espaço para continuar
         atirando e não colide/causa dano de contato. */
      const idealRange = Math.max(92, target.r + shadow.r + 64);
      if (distance > idealRange + 16) return moveHimikoShadow(shadow, target.x - dx / distance * idealRange, target.y - dy / distance * idealRange, dt);
      if (distance < idealRange - 34) return moveHimikoShadow(shadow, target.x - dx / distance * idealRange, target.y - dy / distance * idealRange, dt);
      shadow.moving = false;
      shadow.idleTime = (shadow.idleTime || 0) + dt;
      return false;
    }
    /* Sem ameaças, ela se reúne à Himiko, porém sem ficar colada nela. */
    const side = shadow.facing || P.facing || 1;
    return moveHimikoShadow(shadow, P.x - side * 38, P.y + 10, dt);
  }

  function fireHimikoShadow(shadow, target) {
    const origin = himikoShadowPosition();
    const angle = Math.atan2(target.y - origin.y, target.x - origin.x);
    const damage = BALANCE_CONFIG.companionShotDamage(P.damage, shadow.damageScale);
    const projectile = bullet(
      'p', origin.x, origin.y, angle,
      P.projSpeed * shadow.projectileSpeedScale,
      damage, Math.max(3, 3 * (P.size || 1)), '#8d5cff', P.pierce
    );
    projectile.visual = 'shadowShot';
    projectile.sourceType = 'himikoShadow';
    projectile.shadowRelic = true;
    P.bullets.push(projectile);
    shadow.facing = target.x >= origin.x ? 1 : -1;
    shadow.shotAnimDuration = Math.min(.62, Math.max(.28, himikoV3Config().shootDuration));
    shadow.shotAnim = shadow.shotAnimDuration;
    shadow.shotsFired++;
    sfx('shot');
    return projectile;
  }

  function updateHimikoShadow(dt) {
    const shadow = shadowState();
    if (!shadow) return false;
    shadow.shotAnim = Math.max(0, (shadow.shotAnim || 0) - dt);
    shadow.retarget = Math.max(0, (shadow.retarget || 0) - dt);
    if (state !== 'play' || paused || P.bonus || P.himikoV3Dying) return false;

    const cadence = himikoShadowCadenceSeconds(shadow);
    if (shadow.cadenceInterval && Math.abs(shadow.cadenceInterval - cadence) > .0001) {
      shadow.cooldown = BALANCE_CONFIG.rescaleCompanionCooldown(shadow.cooldown, shadow.cadenceInterval, cadence);
    }
    shadow.cadenceInterval = cadence;
    shadow.cooldown = (shadow.cooldown || 0) - dt;
    const target = chooseShadowTarget(shadow);
    updateShadowNavigation(shadow, target, dt);
    if (!target || shadow.cooldown > 0) return false;
    fireHimikoShadow(shadow, target);
    shadow.cooldown = cadence;
    return true;
  }

  function himikoShadowAnimationState(shadow) {
    if (shadow.shotAnim > 0) return shadow.moving ? 'run_shoot' : 'shoot';
    return shadow.moving ? 'run' : 'idle';
  }

  function himikoShadowFrame(shadow, animState) {
    const asset = himikoV3Config().assets[animState];
    if(asset.rebuild)return HimikoNeonMotion.frameAt(animState,{
      himikoV3Clock:shadow.idleTime||0,neonGaitClock:shadow.neonGaitClock||0,
      himikoV3ShootClock:shadow.shotAnim||0,himikoV3ShootElapsed:Math.max(0,shadow.shotAnimDuration-shadow.shotAnim)
    },{...himikoV3Config(),shootDuration:shadow.shotAnimDuration||himikoV3Config().shootDuration});
    if (animState === 'shoot') {
      const elapsed = shadow.shotAnimDuration - shadow.shotAnim;
      return Math.min(asset.frames - 1, Math.max(0, Math.floor(himikoV3Clamp(elapsed / Math.max(.01, shadow.shotAnimDuration)) * asset.frames)));
    }
    if (animState === 'run' || animState === 'run_shoot') return Math.floor((shadow.runTime || 0) * 12) % asset.frames;
    if (animState === 'idle') return Math.floor((shadow.idleTime || 0) * 4) % asset.frames;
    return himikoV3Frame(animState);
  }

  function drawHimikoShadow() {
    const shadow = shadowState();
    if (!shadow || P.bonus || state === 'dead' || state === 'dying' || P.neonEasterActive) return false;
    const animState = himikoShadowAnimationState(shadow);
    if (!himikoV3Ready(animState)) return false;
    const frame = himikoShadowFrame(shadow, animState);
    const position = himikoShadowPosition();
    const offsetX = position.x - P.x;
    const offsetY = position.y - P.y;
    const originalFacing = P.facing;
    x.save();
    try {
      x.translate(offsetX, offsetY);
      x.globalAlpha = .34;
      x.fillStyle = '#090516';
      x.beginPath(); x.ellipse(0, himikoV3Config().assets[animState].rebuild?29:40, shadow.moving ? 20 : 17, 3.5, 0, 0, Math.PI * 2); x.fill();
      // The new renderer preserves incoming alpha; do not multiply the old shadow opacity twice.
      if(himikoV3Config().assets[animState].rebuild)x.globalAlpha=1;
      P.facing = shadow.facing || originalFacing || 1;
      x.filter = 'brightness(.34) saturate(1.7) hue-rotate(18deg) contrast(1.15)';
      drawHimikoV3Frame(animState, frame, .48);
      /* Segundo passe deslocado: contorno digital discreto, sempre atrás da original. */
      x.translate(-2 * P.facing, 0);
      x.globalCompositeOperation = 'screen';
      x.filter = 'brightness(.5) saturate(2.1) hue-rotate(55deg)';
      drawHimikoV3Frame(animState, frame, .12);
    } finally {
      P.facing = originalFacing;
      x.restore();
    }
    shadow.drawCount++;
    return true;
  }

  const shadowUpdateBase = update;
  update = function (dt) {
    const result = shadowUpdateBase(dt);
    updateHimikoShadow(dt);
    return result;
  };

  const shadowDrawBase = drawHimikoSprite;
  drawHimikoSprite = function () {
    drawHimikoShadow();
    return shadowDrawBase();
  };

  globalThis.summonHimikoShadow = summonHimikoShadow;
  globalThis.HimikoShadow = Object.freeze({
    version: VERSION,
    summon: summonHimikoShadow,
    update: updateHimikoShadow,
    draw: drawHimikoShadow,
    position: himikoShadowPosition,
    snapshot: () => {
      const shadow = shadowState();
      return shadow ? {
        active: shadow.active,
        relicStacks: shadow.relicStacks || 1,
        damageScale: shadow.damageScale,
        cadenceScale: shadow.cadenceScale,
        projectileSpeedScale: shadow.projectileSpeedScale,
        cooldown: shadow.cooldown,
        cadenceInterval: shadow.cadenceInterval,
        shotAnim: shadow.shotAnim,
        shotsFired: shadow.shotsFired,
        drawCount: shadow.drawCount,
        targetType: shadow.target?.type || null,
        position: himikoShadowPosition(),
        speed: shadow.spd,
        moving: shadow.moving,
        layer: 'autonomous-world-companion',
        detailEffect: 'dim-original-colors+violet-digital-echo'
      } : null;
    }
  });
})();
