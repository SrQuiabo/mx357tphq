/* Tela cheia 16:9 com atalho seguro para navegadores e fallback local. */
(() => {
  'use strict';

  const app = document.querySelector('#app');
  const wrap = document.querySelector('#wrap');
  let fallbackFullscreen = false;
  const desktop = globalThis.HimikoDesktop;
  let desktopFullscreen = false;

  const button = document.createElement('button');
  button.id = 'fullscreenToggle';
  button.type = 'button';
  button.className = 'fullscreen-toggle';
  button.title = 'Alternar tela cheia (Alt+Enter)';

  function nativeElement() {
    return document.fullscreenElement || document.webkitFullscreenElement || null;
  }

  function active() {
    return desktop ? desktopFullscreen : nativeElement() === app || fallbackFullscreen;
  }

  function sync() {
    app.classList.toggle('fullscreen-fallback', fallbackFullscreen);
    button.textContent = (active() ? 'JANELA' : 'TELA') + (globalThis.HimikoGamepad?.using?.() ? '' : ' [ALT+ENTER]');
    button.dataset.active = active() ? '1' : '0';
  }

  async function enter() {
    if (desktop) { desktopFullscreen = await desktop.setFullscreen(true); sync(); return active(); }
    const request = app.requestFullscreen || app.webkitRequestFullscreen;
    if (request) {
      try {
        await request.call(app, { navigationUI: 'hide' });
        fallbackFullscreen = false;
      } catch (_) {
        fallbackFullscreen = true;
      }
    } else {
      fallbackFullscreen = true;
    }
    sync();
    return active();
  }

  async function exit() {
    if (desktop) { desktopFullscreen = await desktop.setFullscreen(false); sync(); return active(); }
    const leave = document.exitFullscreen || document.webkitExitFullscreen;
    if (nativeElement() && leave) {
      try { await leave.call(document); } catch (_) {}
    }
    fallbackFullscreen = false;
    sync();
    return active();
  }

  function toggle() {
    return active() ? exit() : enter();
  }

  button.onclick = toggle;
  wrap.appendChild(button);
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape' && active() && !desktop) {
      exit();
      return;
    }
    if (!event.altKey || event.key !== 'Enter') return;
    event.preventDefault();
    event.stopImmediatePropagation();
    toggle();
  }, true);

  if (document.addEventListener) {
    document.addEventListener('fullscreenchange', () => {
      if (!nativeElement()) fallbackFullscreen = false;
      sync();
    });
    document.addEventListener('webkitfullscreenchange', () => {
      if (!nativeElement()) fallbackFullscreen = false;
      sync();
    });
  }

  if (desktop) {
    desktop.onFullscreenChange(value => { desktopFullscreen = value; sync(); });
    desktop.isFullscreen().then(value => { desktopFullscreen = value; sync(); });
  }
  sync();
  globalThis.HimikoFullscreen = Object.freeze({
    version: '1.0.0', refreshLabel: sync, active, enter, exit, toggle,
    snapshot: () => ({ active: active(), fallback: fallbackFullscreen, label: button.textContent })
  });
})();
