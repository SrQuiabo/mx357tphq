/* Dash físico da Himiko: impulso percorrido, i-frames e poeira deixada no chão. */
(() => {
  'use strict';

  const VERSION = '2.0.0-class-rules';
  const NORMAL_DISTANCE = 118;
  const NORMAL_DURATION = .22;
  const LANDING_INVULNERABILITY = .5;
  const STAMINA_MAX = 2;
  const STAMINA_RECHARGE_DELAY = 2;
  /* A barra inteira leva exatamente um segundo para voltar: 2 cargas/s. */
  const STAMINA_RECHARGE_PER_SECOND = STAMINA_MAX;
  const SMOKE_PATH = 'assets/Smoke N Dust 03/SmokeNDust P03 VFX 1.png';
  const SMOKE_FRAMES = 10;
  const SMOKE_FRAME_WIDTH = 72;
  const SMOKE_FRAME_HEIGHT = 64;
  const smokeSheet = new Image();
  smokeSheet.src = `${SMOKE_PATH}?v=1`;

  const impulse = {
    active: false,
    elapsed: 0,
    duration: NORMAL_DURATION,
    distance: NORMAL_DISTANCE,
    progress: 0,
    dx: 1,
    dy: 0,
    startX: 0,
    startY: 0,
    travelled: 0,
    emittedMidSmoke: false
  };
  const smoke = [];
  let completed = 0;
  let ghostTime = 0;
  /* A stamina usa tempo absoluto, não o delta de frames. Isso preserva o
     intervalo prometido mesmo quando a máquina perde frames ou o jogo muda
     temporariamente de taxa de atualização. */
  let rechargeReadyAt = 0;
  let rechargeStartsAt = 0;
  let rechargeFrom = STAMINA_MAX;

  function activeRules() {
    const base = globalThis.HimikoClassArchetypes?.dashRules?.() || {
      enabled: true, max: STAMINA_MAX, delay: STAMINA_RECHARGE_DELAY,
      fullRechargeSeconds: 1, distance: NORMAL_DISTANCE, duration: NORMAL_DURATION,
      landingInvulnerability: LANDING_INVULNERABILITY, label: 'DASH'
    };
    return globalThis.HimikoTrojanChess?.dashRules(base) || base;
  }

  function nowSeconds() {
    return performance.now() / 1000;
  }

  function ensureStamina() {
    const rules = activeRules(), maximum = Math.max(0, rules.max || 0);
    if (!Number.isFinite(P.dashStamina)) P.dashStamina = maximum;
    P.dashStamina = Math.max(0, Math.min(maximum, P.dashStamina));
    if (!Number.isFinite(P.dashRechargeDelay)) P.dashRechargeDelay = 0;
    P.dashGhost = ghostTime > 0;
  }

  function inputDirection() {
    if(globalThis.HimikoKrakenColossus?.active()){
      const direction=globalThis.HimikoControls?.movement?.().x??((key.d||key.arrowright?1:0)-(key.a||key.arrowleft?1:0));
      return {x:direction||P.facing||1,y:0};
    }
    let dx = (key.d || key.arrowright ? 1 : 0) - (key.a || key.arrowleft ? 1 : 0);
    let dy = (key.s || key.arrowdown ? 1 : 0) - (key.w || key.arrowup ? 1 : 0);
    if(globalThis.HimikoControls){const v=HimikoControls.movement();dx=v.x;dy=v.y;}
    if (!dx && !dy) { dx = P.dashMoveX || 0; dy = P.dashMoveY || 0; }
    if (!dx && !dy) { dx = Math.cos(P.angle || 0); dy = Math.sin(P.angle || 0); }
    const length = Math.hypot(dx, dy) || 1;
    return { x: dx / length, y: dy / length };
  }

  function addSmoke(px, py, scale = 1, delay = 0) {
    smoke.push({ x: px, y: py, life: .42 + delay, maxLife: .42, delay, scale, flip: impulse.dx < 0 ? -1 : 1 });
    if (smoke.length > 8) smoke.splice(0, smoke.length - 8);
  }

  function start() {
    /* A caça aos cristais é uma fase sem combate: nenhum caminho pode acionar dash/teleporte. */
    ensureStamina();
    const rules = activeRules();
    if (!rules.enabled) { notice = `${rules.label || 'RECURSO'} · ESTA CLASSE NÃO USA DASH`; return false; }
    if (impulse.active || P.dashStamina < 1 || state !== 'play' || paused || P.bonus || P.threadSuppressed > 0) return false;
    let direction = inputDirection();
    const plan = globalThis.HimikoTrojanChess?.dashPlan(direction);
    if (plan === false) return false;
    impulse.chessPlan = plan || null;
    if (plan) direction = plan;
    impulse.active = true;
    impulse.elapsed = 0;
    impulse.progress = 0;
    impulse.dx = direction.x;
    impulse.dy = direction.y;
    impulse.duration = rules.duration || NORMAL_DURATION;
    impulse.distance = plan?.distance || rules.distance || NORMAL_DISTANCE;
    impulse.startX = P.x;
    impulse.startY = P.y;
    impulse.travelled = 0;
    impulse.emittedMidSmoke = false;
    P.dashMoveX = direction.x;
    P.dashMoveY = direction.y;
    if (Math.abs(direction.x) > .08) P.facing = Math.sign(direction.x);
    P.dashStamina -= 1;
    P.dashRechargeDelay = 0;
    rechargeReadyAt = 0;
    rechargeStartsAt = 0;
    rechargeFrom = P.dashStamina;
    /* P.dash agora existe apenas para a animação legada reconhecer o gesto;
       a disponibilidade real vem exclusivamente da stamina. */
    P.dash = Math.max(P.dash || 0, .36);
    ghostTime = impulse.duration + rules.landingInvulnerability;
    P.dashGhost = true;
    P.inv = Math.max(P.inv, impulse.duration + rules.landingInvulnerability);
    P.moving = true;
    addSmoke(P.x - direction.x * 5, P.y + 13 - direction.y * 3, 1.05);
    if (globalThis.HimikoAnimationV3?.triggerDash) HimikoAnimationV3.triggerDash();
    if (typeof screenShake !== 'undefined') screenShake = Math.max(screenShake || 0, 1.4);
    sfx('dash');
    return true;
  }

  function finish() {
    if (!impulse.active) return;
    globalThis.HimikoTrojanChess?.dashFinish(impulse.chessPlan, false);
    impulse.chessPlan = null;
    impulse.active = false;
    impulse.progress = 1;
    completed++;
    rechargeFrom = P.dashStamina;
    const rules = activeRules();
    rechargeReadyAt = nowSeconds() + rules.delay;
    rechargeStartsAt = rechargeReadyAt;
    P.dashRechargeDelay = rules.delay;
    ghostTime = Math.max(ghostTime, rules.landingInvulnerability);
    P.dashGhost = true;
    P.inv = Math.max(P.inv, rules.landingInvulnerability);
  }

  function cancel() {
    if (!impulse.active) return false;
    globalThis.HimikoTrojanChess?.dashFinish(impulse.chessPlan, true);
    impulse.chessPlan = null;
    impulse.active = false;
    impulse.elapsed = 0;
    impulse.progress = 1;
    impulse.travelled = 0;
    impulse.emittedMidSmoke = false;
    smoke.length = 0;
    ghostTime = 0;
    P.dashGhost = false;
    P.moving = false;
    return true;
  }

  function advance(dt) {
    if (!impulse.active || paused || state !== 'play') return;
    impulse.elapsed = Math.min(impulse.duration, impulse.elapsed + dt);
    const time = Math.min(1, impulse.elapsed / impulse.duration);
    /* Um impulso deve arrancar rápido e perder força, sem saltar posições. */
    const eased = 1 - Math.pow(1 - time, 2.35);
    const step = Math.max(0, eased - impulse.progress) * impulse.distance;
    const beforeX = P.x, beforeY = P.y;
    if (!impulse.chessPlan || !globalThis.HimikoTrojanChess?.dashAdvance(impulse.chessPlan, eased)) move(P, impulse.dx * step, impulse.dy * step, P.r);
    impulse.travelled += Math.hypot(P.x - beforeX, P.y - beforeY);
    impulse.progress = eased;
    P.inv = Math.max(P.inv, Math.max(.055, impulse.duration - impulse.elapsed + activeRules().landingInvulnerability));
    P.moving = true;
    if (!impulse.emittedMidSmoke && time >= .32) {
      impulse.emittedMidSmoke = true;
      addSmoke(P.x - impulse.dx * 8, P.y + 13 - impulse.dy * 3, .72);
    }
    if (time >= 1) finish();
  }

  function rechargeStamina() {
    ensureStamina();
    const rules = activeRules(), maximum = Math.max(0, rules.max || 0);
    if (!rules.enabled || state !== 'play' || paused || P.bonus || impulse.active || P.dashStamina >= maximum) return;
    if (rechargeReadyAt <= 0) return;
    const currentTime = nowSeconds();
    if (currentTime < rechargeReadyAt) {
      P.dashRechargeDelay = rechargeReadyAt - currentTime;
      return;
    }
    P.dashRechargeDelay = 0;
    const rate = maximum / Math.max(.01, rules.fullRechargeSeconds || 1);
    P.dashStamina = Math.min(maximum, rechargeFrom + (currentTime - rechargeStartsAt) * rate);
    if (P.dashStamina >= maximum) {
      rechargeReadyAt = 0;
      rechargeStartsAt = 0;
      rechargeFrom = maximum;
    }
  }

  function updateGhostState(dt) {
    if (state !== 'play' || paused || P.bonus) {
      ghostTime = 0;
      P.dashGhost = false;
      return;
    }
    ghostTime = Math.max(0, ghostTime - dt);
    P.dashGhost = ghostTime > 0;
  }

  function syncStaminaHud() {
    const bar = document.querySelector('#stamina');
    const text = document.querySelector('#staminatext');
    const classResource = globalThis.HimikoTrojanChess?.active() ? null : globalThis.HimikoClassArchetypes?.resourceHud?.();
    if (classResource) {
      if (bar) { bar.style.width = `${clampRatio(classResource.ratio) * 100}%`; bar.style.background = classResource.color; }
      if (text) text.textContent = classResource.text;
      return;
    }
    const rules = activeRules(), maximum = Math.max(1, rules.max || STAMINA_MAX);
    if (bar) { bar.style.width = `${Math.max(0, Math.min(1, P.dashStamina / maximum)) * 100}%`; bar.style.background = ''; }
    if (!text) return;
    if (P.dashRechargeDelay > 0 && P.dashStamina < maximum) text.textContent = `${rules.label} ${P.dashStamina.toFixed(1)} / ${maximum} · RECARGA`;
    else text.textContent = `${rules.label} ${P.dashStamina.toFixed(1)} / ${maximum}`;
  }

  function clampRatio(value) { return Math.max(0, Math.min(1, Number(value) || 0)); }

  function updateSmoke(dt) {
    for (const puff of smoke) {
      if (puff.delay > 0) { puff.delay -= dt; continue; }
      puff.life -= dt;
    }
    for (let index = smoke.length - 1; index >= 0; index--) if (smoke[index].life <= 0) smoke.splice(index, 1);
  }

  function drawSmokeAtPlayerOrigin() {
    if (!smoke.length || (state !== 'play' && state !== 'dying')) return;
    for (const puff of smoke) {
      if (puff.delay > 0) continue;
      const elapsed = puff.maxLife - puff.life;
      const progress = Math.max(0, Math.min(.999, elapsed / puff.maxLife));
      const frame = Math.min(SMOKE_FRAMES - 1, Math.floor(progress * SMOKE_FRAMES));
      const alpha = Math.min(1, puff.life * 6) * .78;
      const width = 38 * puff.scale, height = 34 * puff.scale;
      x.save();
      x.translate(Math.round(puff.x - P.x), Math.round(puff.y - P.y));
      x.scale(puff.flip, 1);
      x.globalAlpha = alpha;
      x.imageSmoothingEnabled = false;
      if (globalThis.HimikoNeonMotion?.enabled() && HimikoNeonMotion.effect(1, progress, 0, -height / 2 + 8, width, 1)) {
        // Same world-space puffs and lifetime; only the Neon smoke art changes.
      } else if (smokeSheet.complete && smokeSheet.naturalWidth >= SMOKE_FRAME_WIDTH * SMOKE_FRAMES) {
        x.drawImage(smokeSheet, frame * SMOKE_FRAME_WIDTH, 0, SMOKE_FRAME_WIDTH, SMOKE_FRAME_HEIGHT, -width / 2, -height + 8, width, height);
      } else {
        x.fillStyle = '#c9d7dc';
        x.fillRect(-10 - progress * 5, -5, 14, 5);
        x.globalAlpha *= .55;
        x.fillRect(-4, -10, 10, 6);
      }
      x.restore();
    }
  }

  const baseUpdate = update;
  update = function (dt) {
    /* A bonus pode começar logo após uma escolha; nunca carregue um impulso
       da fase normal para a arena de cristais. */
    if (P.bonus && impulse.active) cancel();
    let savedInput = null;
    if (impulse.active) {
      savedInput = { a: key.a, d: key.d, w: key.w, s: key.s, left: key.arrowleft, right: key.arrowright, up: key.arrowup, down: key.arrowdown };
      key.a = key.d = key.w = key.s = key.arrowleft = key.arrowright = key.arrowup = key.arrowdown = false;
      P.inv = Math.max(P.inv, dt + .06);
    }
    let result;
    const previousBlock=impulse.active ? globalThis.HimikoControls?.blockMovement(true) : null;
    try { result = baseUpdate(dt); }
    finally {
      if(previousBlock!==null) globalThis.HimikoControls?.blockMovement(previousBlock);
      if (savedInput) {
        key.a = savedInput.a; key.d = savedInput.d; key.w = savedInput.w; key.s = savedInput.s;
        key.arrowleft = savedInput.left; key.arrowright = savedInput.right; key.arrowup = savedInput.up; key.arrowdown = savedInput.down;
      }
    }
    /* O frame de simulação ainda enxerga o estado fantasma anterior; depois
       atualizamos relógios e só então movemos. Assim o fim do impulso recebe
       os 0,5 s completos de proteção e os 2 s completos de atraso. */
    updateGhostState(dt);
    rechargeStamina();
    advance(dt);
    updateSmoke(dt);
    syncStaminaHud();
    return result;
  };

  const baseDrawHimiko = drawHimikoSprite;
  drawHimikoSprite = function () {
    drawSmokeAtPlayerOrigin();
    return baseDrawHimiko();
  };

  globalThis.HimikoDash = Object.freeze({
    version: VERSION,
    start,
    cancel,
    active: () => impulse.active,
    smokeAsset: SMOKE_PATH,
    snapshot: () => ({
      active: impulse.active,
      elapsed: impulse.elapsed,
      duration: impulse.duration,
      distance: impulse.distance,
      progress: impulse.progress,
      travelled: impulse.travelled,
      direction: { x: impulse.dx, y: impulse.dy },
      origin: { x: impulse.startX, y: impulse.startY },
      smoke: smoke.length,
      completed,
      invulnerability: P.inv,
      stamina: P.dashStamina,
      staminaMax: activeRules().max,
      enabled: activeRules().enabled,
      label: activeRules().label,
      rechargeDelay: P.dashRechargeDelay,
      ghostTime,
      ghost: P.dashGhost
    })
  });
})();
