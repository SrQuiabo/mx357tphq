/* Câmera fixa 3/4: enquadramento estável, impacto controlado e entradas curtas de boss. */
(() => {
  'use strict';

  const VERSION = '1.0.0';
  const MAX_SHAKE = 3.25;
  const MAX_INTRO_ZOOM = 1.055;
  const MAX_STAGE_ZOOM = 1.026;
  const HYDRA_TRANSITION_SECONDS = 1.25;
  const normalView = () => ({ distance: 1, platformX: 0, platformY: 0 });
  let view = normalView(), from = normalView(), target = normalView(), elapsed = HYDRA_TRANSITION_SECONDS;
  let carriedX = 0, carriedY = 0, impactTime = 0, impactPower = 0;

  const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
  const smooth = value => {
    value = clamp(value);
    return value * value * (3 - 2 * value);
  };

  function activeBoss() {
    if (typeof enemies === 'undefined' || P.bonus) return null;
    return enemies.find(enemy => enemy.boss && !enemy.dead) || null;
  }

  function hydraSubject() {
    if (P.bonus || globalThis.HimikoTraining?.active?.()) return null;
    return enemies.find(enemy => globalThis.HimikoHydraBattle?.handles(enemy)) || null;
  }
  function desiredView() {
    const enemy = hydraSubject(), layout = enemy && HimikoHydraBattle.record(enemy).model.layout;
    return layout ? { distance: layout.cameraDistance, platformX: layout.platformX, platformY: layout.platformY } : normalView();
  }
  function editing() { return !!globalThis.HimikoHydraEditor?.snapshot().open; }
  function platformOffset() {
    if (P.bonus || globalThis.HimikoTraining?.active?.()) return { x: 0, y: 0 };
    const current = editing() ? desiredView() : view;
    return { x: Math.round(current.platformX * 1000000) / 1000000, y: Math.round(current.platformY * 1000000) / 1000000 };
  }
  function reset() {
    view = normalView(); from = normalView(); target = normalView();
    elapsed = HYDRA_TRANSITION_SECONDS; carriedX = carriedY = 0; impactTime = impactPower = 0;
  }
  function syncHydraLayout() {
    if (!hydraSubject()) return;
    view = desiredView(); from = { ...view }; target = { ...view }; elapsed = HYDRA_TRANSITION_SECONDS;
  }
  function carryPlayer() {
    if (paused || P.bonus || globalThis.HimikoTraining?.active?.()) return;
    const offset = platformOffset(), dx = offset.x - carriedX, dy = offset.y - carriedY;
    if (dx || dy) {
      P.x = Math.round((P.x + dx) * 1000000) / 1000000; P.y = Math.round((P.y + dy) * 1000000) / 1000000;
      globalThis.HimikoHydraBattle?.carryPlatform(dx, dy);
      carriedX = offset.x; carriedY = offset.y;
    }
  }
  function update(delta) {
    if (!['play', 'cards'].includes(state) || P.bonus || globalThis.HimikoTraining?.active?.()) { reset(); return; }
    if (paused || P.freeze > 0 || editing()) return;
    const next = desiredView(), before = frame(0), cursor = project(mouse, before);
    if (Object.keys(next).some(key => next[key] !== target[key])) { from = { ...view }; target = next; elapsed = 0; }
    elapsed = Math.min(HYDRA_TRANSITION_SECONDS, elapsed + Math.max(0, Math.min(.1, Number(delta) || 0)));
    impactTime = Math.max(0, impactTime - Math.max(0, Math.min(.1, Number(delta) || 0)));
    const amount = smooth(elapsed / HYDRA_TRANSITION_SECONDS);
    for (const key of Object.keys(view)) view[key] = from[key] + (target[key] - from[key]) * amount;
    carryPlayer();
    if (before.hydra || frame(0).hydra) Object.assign(mouse, unproject(cursor, frame(0)));
  }

  function bossWeights(enemy) {
    if (!enemy) return { intro: 0, stage: 0 };
    let intro = 0;
    if (enemy.rootkitIntroTime > 0 && globalThis.HimikoRootkitBattle) {
      const elapsed = HimikoRootkitBattle.introDuration - enemy.rootkitIntroTime;
      intro = smooth(elapsed / 1.5) * smooth(enemy.rootkitIntroTime / 1.3);
    }
    if (enemy.presentationIntro > 0 && enemy.presentationIntroMax > 0) {
      const elapsed = enemy.presentationIntroMax - enemy.presentationIntro;
      const enter = smooth(elapsed / .46);
      const leave = smooth(enemy.presentationIntro / .72);
      intro = Math.min(enter, leave);
    }
    if (globalThis.HimikoHydraBattle?.handles(enemy)) {
      const model = HimikoHydraBattle.record(enemy).model;
      if (model.intro > 0) {
        const elapsed = HimikoHydraModel.entry.duration - model.intro;
        intro = Math.max(intro, smooth(elapsed / 1.4) * smooth(model.intro / 1.2));
      }
    }
    const stage = enemy.presentationStageFlash > 0
      ? smooth(clamp(enemy.presentationStageFlash / 1.45))
      : 0;
    return { intro, stage };
  }

  function frame(requestedShake = 0, now = performance.now() / 1000) {
    const boss = activeBoss();
    const weights = bossWeights(boss);
    const focusWeight = Math.max(weights.intro, weights.stage * .62);
    const current = editing() ? desiredView() : view;
    const hydra=!!hydraSubject()||current.distance!==1||current.platformX!==0||current.platformY!==0;
    const distance=current.distance;
    const zoom = (1
      + (MAX_INTRO_ZOOM - 1) * weights.intro
      + (MAX_STAGE_ZOOM - 1) * weights.stage)/distance;
    const focusX = boss ? (boss.x - W / 2) * .12 * focusWeight : 0;
    const focusY = boss ? (boss.y - H / 2) * .08 * focusWeight : 0;
    const shake = clamp(Number(requestedShake) || 0, 0, MAX_SHAKE), impact = hydra && impactTime > 0 ? impactPower * impactTime / .48 : 0;
    const shakeX = (Math.sin(now * 71 + phase * .31) * .67 + Math.sin(now * 113) * .33) * shake + Math.sin(now * 91) * impact;
    const shakeY = (Math.cos(now * 83 + phase * .23) * .72 + Math.sin(now * 127) * .28) * shake * .72 + Math.sin(now * 107 + .4) * impact * .62;
    return {
      zoom,
      hydra,
      focusX,
      focusY,
      shake: Math.max(shake, impact),
      shakeX: Math.round(shakeX * 4) / 4,
      shakeY: Math.round(shakeY * 4) / 4,
      cinematic: weights.intro > 0 ? 'boss-intro' : weights.stage > 0 ? 'boss-stage' : 'none',
      bossId: boss ? boss.bossIdentity : null
    };
  }

  function apply(context, cameraFrame = frame()) {
    context.translate(W / 2 + cameraFrame.shakeX, H / 2 + cameraFrame.shakeY);
    context.scale(cameraFrame.zoom, cameraFrame.zoom);
    context.translate(-W / 2 - cameraFrame.focusX, -H / 2 - cameraFrame.focusY);
    return cameraFrame;
  }
  function project(point,cameraFrame=frame(0)){return {x:W/2+cameraFrame.shakeX+(point.x-W/2-cameraFrame.focusX)*cameraFrame.zoom,y:H/2+cameraFrame.shakeY+(point.y-H/2-cameraFrame.focusY)*cameraFrame.zoom}}
  function unproject(point,cameraFrame=frame(0)){return {x:W/2+cameraFrame.focusX+(point.x-W/2-cameraFrame.shakeX)/cameraFrame.zoom,y:H/2+cameraFrame.focusY+(point.y-H/2-cameraFrame.shakeY)/cameraFrame.zoom}}

  globalThis.HimikoCamera = Object.freeze({
    version: VERSION,
    mode: 'fixed-low-top-down-3-4',
    maxShake: MAX_SHAKE,
    maxIntroZoom: MAX_INTRO_ZOOM,
    maxStageZoom: MAX_STAGE_ZOOM,
    frame,
    apply,
    project,
    unproject,
    update,
    platformOffset,
    carryPlayer,
    syncHydraLayout,
    reset,
    hydraTransitionSeconds: HYDRA_TRANSITION_SECONDS,
    impact(power = 6.8) { impactPower = Math.max(impactPower, Math.min(8, Math.max(0, Number(power) || 0))); impactTime = .48; },
    snapshot: () => ({
      version: VERSION,
      mode: 'fixed-low-top-down-3-4',
      logicalWidth: W,
      logicalHeight: H,
      maxShake: MAX_SHAKE,
      maxIntroZoom: MAX_INTRO_ZOOM,
      maxStageZoom: MAX_STAGE_ZOOM,
      ...frame(0)
    })
  });
})();
