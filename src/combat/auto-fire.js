/* Alternância de auto-disparo: reduz esforço físico sem criar uma cadência extra. */
(() => {
  'use strict';

  let enabled = false;
  const button = document.createElement('button');
  button.id = 'autoFireToggle';
  button.type = 'button';
  button.className = 'autofire-toggle';
  button.title = 'Ativa ou desativa o disparo contínuo';

  function sync() {
    button.textContent = enabled ? 'AUTO TIRO: ON' : 'AUTO TIRO: OFF';
    button.classList?.toggle?.('active', enabled);
    button.setAttribute?.('aria-pressed', String(enabled));
  }

  function set(next) {
    enabled = Boolean(next);
    sync();
    return enabled;
  }

  function toggle() {
    const active = set(!enabled);
    if (typeof sfx === 'function') sfx(active ? 'card' : 'cancel', .16);
    if (state === 'play' && !paused && !P.bonus) notice = active ? 'AUTO TIRO ATIVADO' : 'AUTO TIRO DESATIVADO';
    return active;
  }

  button.addEventListener('click', event => {
    event.preventDefault?.();
    event.stopPropagation?.();
    toggle();
  });
  document.querySelector('#wrap').appendChild(button);
  sync();

  globalThis.HimikoAutoFire = Object.freeze({
    version: '1.0.0',
    active: () => enabled,
    set,
    toggle,
    snapshot: () => ({ active: enabled, label: button.textContent })
  });
})();
