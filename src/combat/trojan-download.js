/*
 * A carga do Cavalo de Troia é uma ameaça narrativa: ela nasce durante o
 * combate contra ele e termina apenas quando o Nó Terminal se abre. Não
 * altera vida, dano ou quantidade de inimigos.
 */
(() => {
  'use strict';

  const VERSION = '1.0.0-hidden-payload';
  const TROJAN_ID = 5;
  const TROJAN_PHASE = (TROJAN_ID + 1) * BALANCE_CONFIG.cycleLength;
  const FINAL_PHASE = 10 * BALANCE_CONFIG.cycleLength;
  const triggerHealth = .58;
  const ui = document.querySelector('#trojanDownload');
  const fill = ui?.querySelector?.('i');
  const percent = ui?.querySelector?.('b');
  let payload = fresh();

  function fresh() { return { active: false, complete: false, startedPhase: 0, progress: 0, announced: false, forced: false }; }
  function clamp(value) { return Math.max(0, Math.min(1, value)); }
  function setUi() {
    if (!ui) return;
    ui.hidden = !payload.active;
    const value = Math.round(payload.progress * 100);
    if (fill) fill.style.width = value + '%';
    if (percent) percent.textContent = value + '%';
    ui.classList.toggle('complete', payload.complete);
  }
  function signal(text, color, options) {
    if (globalThis.HimikoFeedback?.screen) HimikoFeedback.screen(text, color, options);
    else notice = text;
  }
  function begin() {
    if (payload.active || phase !== TROJAN_PHASE) return false;
    payload = { active: true, complete: false, startedPhase: phase, progress: 0, announced: true, forced: false };
    setUi();
    signal('CAVALO DE TROIA · CARGA OCULTA INICIADA', '#ffc080', { icon: '⇩', gate: 'trojan-payload-start', life: 1.15, sound: 'warning' });
    return true;
  }
  function advance() {
    if (!payload.active || payload.complete) return false;
    const previous = payload.progress;
    payload.progress = clamp((phase - payload.startedPhase) / (FINAL_PHASE - payload.startedPhase));
    if (payload.progress > previous + .0001) {
      const value = Math.round(payload.progress * 100);
      signal('CARGA OCULTA · ' + value + '%', '#ffc080', { icon: '⇩', gate: 'trojan-payload-' + phase, life: .7, sound: 'fragment' });
    }
    setUi();
    return payload.progress > previous;
  }
  function complete(forced = false) {
    if (payload.complete) return true;
    if (!payload.active) payload = { active: true, complete: false, startedPhase: TROJAN_PHASE, progress: 0, announced: true, forced: Boolean(forced) };
    payload.progress = 1; payload.complete = true; payload.forced ||= Boolean(forced);
    setUi();
    signal('DOWNLOAD CONCLUÍDO · ACESSO REMOTO LIBERADO', '#ffe6a4', { icon: '✓', gate: 'trojan-payload-complete-' + phase, life: 1.3, sound: 'boss' });
    return true;
  }
  function observeTrojan() {
    if (phase !== TROJAN_PHASE || payload.active) return;
    const trojan = enemies.find(enemy => enemy?.boss && enemy.bossIdentity === TROJAN_ID && !enemy.dead);
    if (trojan && trojan.max > 0 && trojan.hp / trojan.max <= triggerHealth) begin();
  }
  function resetForNewRun() {
    if (phase < TROJAN_PHASE && (payload.active || payload.complete)) { payload = fresh(); setUi(); }
  }

  const payloadSpawnWave = spawnWave;
  spawnWave = function () {
    resetForNewRun();
    /* O décimo chefe só pode abrir depois da carga. Cheats continuam úteis: se a
       run saltou o Cavalo de Troia, o jogo fecha a carga no instante final. */
    if (phase === FINAL_PHASE && !payload.complete) complete(!payload.active);
    const result = payloadSpawnWave();
    if (payload.active && phase < FINAL_PHASE) advance();
    return result;
  };

  const payloadDraw = draw;
  draw = function () {
    const result = payloadDraw();
    observeTrojan();
    return result;
  };

  setUi();
  globalThis.HimikoTrojanDownload = Object.freeze({
    version: VERSION,
    bossIdentity: TROJAN_ID,
    startPhase: TROJAN_PHASE,
    finalPhase: FINAL_PHASE,
    isComplete: () => payload.complete,
    snapshot: () => ({ ...payload, percent: Math.round(payload.progress * 100) }),
    test: { begin, advance, complete, reset: () => { payload = fresh(); setUi(); } }
  });
})();
