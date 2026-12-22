/*
 * Ciclos curtos das Classes 2.0.
 * Cada recurso recompensa o comportamento central da classe, possui uma
 * contrapartida clara e nunca regenera vida ou mana por conta própria.
 */
(() => {
  'use strict';

  const VERSION = '1.2.0-class-protocol-hooks';
  const MAXIMUM = 100;
  let readyPulse = 0;

  function classId() { return +(P.school || P.magic || P.classId || 1); }
  function active() { return Boolean(P.classProfileApplied && P.school); }
  function clamp(value) { return Math.max(0, Math.min(MAXIMUM, Number(value) || 0)); }
  function ratio(value) { return clamp(value) / MAXIMUM; }

  function field(id = classId()) {
    return ({ 1: 'classCircuit', 2: 'classResolve', 4: 'classMomentum', 5: 'classFocus' })[+id] || null;
  }

  function value(id = classId()) {
    const key = field(id);
    if (+id === 3) return Math.max(0, Math.min(2, P.classFaith || 0)) / Math.max(1, P.classFaithMax || 2) * 100;
    return key ? clamp(P[key]) : 0;
  }

  function setValue(amount, id = classId()) {
    const key = field(id);
    if (!key) return value(id);
    const before = clamp(P[key]);
    P[key] = clamp(amount);
    if (before < MAXIMUM && P[key] >= MAXIMUM && (P.classResourceNoticeCooldown || 0) <= 0) {
      const message = ({ 1: 'OVERCLOCK PRONTO · CONJURE COM Q', 2: 'RUPTURA PRONTA · PRÓXIMO CORTE', 4: 'IMPULSO MÁXIMO · PERFURAÇÃO PRONTA', 5: 'FOCO TOTAL · PERFURAÇÃO PRONTA' })[+id];
      if (message) notice = message;
      P.classResourceNoticeCooldown = 4.5;
      readyPulse = .5;
      sfx('card');
      const color = ({ 1: '#ae8cff', 2: '#ff8b68', 4: '#c9a8ff', 5: '#ffe29a' })[+id] || '#d8ceea';
      globalThis.HimikoFeedback?.player?.(message || 'RECURSO PRONTO', color, { key: 'class-resource-ready-' + id, icon: '◎', gate: .4, life: 1, sound: 'card', soundVolume: .05 });
    }
    return P[key];
  }

  function add(amount, id = classId()) { return setValue(value(id) + amount, id); }

  function resourceHud(id = classId()) {
    const current = value(id), ready = current >= 99.999;
    const specs = {
      1: { name: ready ? 'OVERCLOCK PRONTO' : 'CIRCUITO', color: '#ae8cff' },
      2: { name: ready ? 'RUPTURA PRONTA' : 'RUPTURA', color: '#ff8b68' },
      3: { name: 'FÉ', color: '#80dfff' },
      4: { name: ready ? 'IMPULSO MÁXIMO' : 'IMPULSO', color: '#c9a8ff' },
      5: { name: ready ? 'FOCO TOTAL' : 'FOCO', color: '#ffe29a' }
    };
    const spec = specs[+id] || specs[1];
    return { ratio: current / MAXIMUM, value: current, ready, color: spec.color, text: `${spec.name} ${Math.round(current)}%` };
  }

  function syncHud() {
    const wrap = document.querySelector('#classresourcewrap'), bar = document.querySelector('#classresource'), text = document.querySelector('#classresourcetext');
    const visible = active() && classId() !== 3;
    if (wrap) wrap.style.display = visible ? 'block' : 'none';
    if (text) text.style.display = visible ? 'inline' : 'none';
    if (!visible) return;
    const hud = resourceHud();
    if (wrap) { wrap.style.setProperty?.('--class-resource-color', hud.color); wrap.classList?.toggle('resource-ready', hud.ready); }
    if (bar) { bar.style.width = `${hud.ratio * 100}%`; bar.style.setProperty?.('--class-resource-color', hud.color); }
    if (text) { text.textContent = hud.text; text.style.color = hud.color; }
  }

  function vanguardReady() { return active() && classId() === 2 && value(2) >= MAXIMUM; }

  function onVanguardOutcome(hits, cuts, empowered, kills = 0) {
    if (!(hits > 0 || cuts > 0)) return;
    if (empowered) {
      setValue(0, 2);
      globalThis.HimikoClassSynergies?.onRuptureOutcome?.(true, kills);
      notice = 'RUPTURA DE CHROME · CORTE CIRCULAR';
      readyPulse = .38;
      return;
    }
    add(Math.min(24, Math.max(0, hits) * 7) + Math.min(12, Math.max(0, cuts) * 4), 2);
  }

  const resourceUpdateBullets = updateBullets;
  updateBullets = function (dt) {
    const observed = classId() === 1 && active()
      ? P.bullets.map(projectile => ({ projectile, hits: projectile.hitEnemies?.size || 0 }))
      : [];
    const result = resourceUpdateBullets(dt);
    if (classId() === 1 && active()) {
      for (const entry of observed) {
        const gainedHits = Math.max(0, (entry.projectile.hitEnemies?.size || 0) - entry.hits);
        if (gainedHits && entry.projectile.visual === 'arcaneConduitShot') add(gainedHits * 6.5, 1);
      }
    }
    return result;
  };

  const resourceShoot = shoot;
  shoot = function () {
    const before = P.bullets.length, resourceBefore = value(), result = resourceShoot(), made = P.bullets.slice(before);
    if (!active() || !made.length) return result;
    if (classId() === 4) {
      const scale = 1 + ratio(resourceBefore) * .16, ready = resourceBefore >= MAXIMUM;
      for (const projectile of made) {
        if (projectile.classMeleeMarker) continue;
        projectile.damage *= scale;
        projectile.classMomentumScale = scale;
        if (ready) projectile.p = Math.max(0, projectile.p || 0) + 1;
      }
      setValue(resourceBefore - (ready ? 18 : 6), 4);
      globalThis.HimikoClassSynergies?.onMomentumShot?.(made, ready);
    }
    if (classId() === 5) {
      const scale = 1 + ratio(resourceBefore) * .12, ready = resourceBefore >= MAXIMUM;
      for (const projectile of made) {
        if (projectile.classMeleeMarker) continue;
        projectile.classFocusScale = scale;
        if (ready) projectile.p = Math.max(0, projectile.p || 0) + 1;
      }
      setValue(resourceBefore - (ready ? 20 : 6), 5);
      globalThis.HimikoClassSynergies?.armFocusShot?.(made, ready);
    }
    return result;
  };

  const resourceCast = cast;
  cast = function () {
    const overclock = active() && classId() === 1 && value(1) >= MAXIMUM, manaBefore = P.mana;
    const result = resourceCast();
    if (overclock && P.mana < manaBefore && P.executionBeam) {
      P.executionBeam.power *= 1.28;
      P.executionBeam.radius *= 1.1;
      P.executionBeam.life += .4;
      P.executionBeam.max += .4;
      P.executionBeam.overclocked = true;
      setValue(0, 1);
      notice = 'OVERCLOCK · RAIO AMPLIFICADO EM 28%';
      readyPulse = .45;
    }
    return result;
  };

  const resourceUpdate = update;
  update = function (dt) {
    const result = resourceUpdate(dt);
    P.classResourceNoticeCooldown = Math.max(0, (P.classResourceNoticeCooldown || 0) - Math.max(0, dt || 0));
    readyPulse = Math.max(0, readyPulse - Math.max(0, dt || 0));
    if (active() && state === 'play' && !paused && !P.bonus) {
      if (classId() === 4) {
        const gain = P.moving ? (P.dashGhost ? 37 : 22) : -34;
        setValue(value(4) + gain * dt, 4);
      }
      if (classId() === 5) {
        const living = enemies.filter(enemy => !enemy.dead && !enemy.entering);
        const nearest = living.length ? Math.min(...living.map(enemy => Math.hypot(enemy.x - P.x, enemy.y - P.y))) : 0;
        const gain = !living.length ? -8 : nearest >= 190 ? 25 : nearest >= 135 ? 5 : -42;
        setValue(value(5) + gain * dt, 5);
      }
    }
    syncHud();
    return result;
  };

  /* Bosses consultam o dano sustentado da build para não virarem esponjas
     nem morrerem antes de mostrar seus ataques. Estes fatores representam o
     uso normal dos ciclos já aquecidos, não o pico perfeito de 100 pontos. */
  const resourceSustainedDpsEstimate = typeof himikoSustainedDpsEstimate === 'function' ? himikoSustainedDpsEstimate : null;
  if (resourceSustainedDpsEstimate) himikoSustainedDpsEstimate = function () {
    const base = resourceSustainedDpsEstimate(), multiplier = ({ 2: 1.035, 4: 1.12, 5: 1.09 })[classId()] || 1;
    return Math.max(24, base * multiplier);
  };

  const resourceMagicDamageBudget = typeof himikoMagicDamageBudget === 'function' ? himikoMagicDamageBudget : null;
  if (resourceMagicDamageBudget) himikoMagicDamageBudget = function () {
    const base = resourceMagicDamageBudget();
    /* Em uma reserva cheia, o Circuito costuma amplificar uma entre três ou
       quatro conjurações. Usar 10% no orçamento captura esse ciclo sem cobrar
       do jogador um Overclock que ele talvez ainda não tenha carregado. */
    return classId() === 1 ? base * 1.10 : base;
  };

  function drawWorld() {
    if (!active() || classId() === 3 || value() < MAXIMUM) return;
    const hud = resourceHud(), now = performance.now() / 1000, pulse = 1 + Math.sin(now * 9) * .08;
    x.save();
    x.globalAlpha = .38 + Math.min(.18, readyPulse * .35);
    x.strokeStyle = hud.color;
    x.lineWidth = 2;
    x.setLineDash([4, 4]);
    x.beginPath(); x.ellipse(P.x, P.y + 24, 23 * pulse, 7 * pulse, 0, 0, Math.PI * 2); x.stroke();
    x.setLineDash([]);
    x.restore();
  }

  globalThis.HimikoClassResources = Object.freeze({
    version: VERSION,
    value,
    setValue,
    add,
    resourceHud,
    vanguardReady,
    onVanguardOutcome,
    drawWorld,
    snapshot: () => ({ id: classId(), ...resourceHud(), circuit: P.classCircuit || 0, resolve: P.classResolve || 0, faith: P.classFaith || 0, momentum: P.classMomentum || 0, focus: P.classFocus || 0 })
  });
})();
