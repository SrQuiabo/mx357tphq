/* Apresentação de Glitch: uma revelação de carta deve parecer uma pequena
   falha do jogo, e não somente uma carta dourada com texto diferente. */
(() => {
  'use strict';

  let pulseTimer = null;
  let pulseEndTimer = null;

  function stop() {
    if (pulseTimer) clearInterval(pulseTimer);
    if (pulseEndTimer) clearTimeout(pulseEndTimer);
    pulseTimer = null;
    pulseEndTimer = null;
  }

  function pulse(panel, sound = false) {
    if (!panel?.isConnected) return stop();
    const horizontal = Math.round((Math.random() * 2 - 1) * 7);
    const vertical = Math.round((Math.random() * 2 - 1) * 2);
    const hue = Math.random() > .5 ? '#5cf4ff' : '#ff4fbd';
    panel.style.setProperty('--glitch-offset-x', `${horizontal}px`);
    panel.style.setProperty('--glitch-offset-y', `${vertical}px`);
    panel.style.setProperty('--glitch-flare', hue);
    panel.classList.remove('glitch-pulse');
    void panel.offsetWidth;
    panel.classList.add('glitch-pulse');
    if (sound) sfx('glitchFlicker', .25);
    pulseEndTimer = setTimeout(() => panel?.classList?.remove('glitch-pulse'), 110);
  }

  function start(panel) {
    stop();
    if (!panel) return;
    panel.classList.add('glitch-presentation-active');
    pulse(panel, false);
    /* Não é um pisca-pisca constante: há silêncio suficiente entre as falhas
       para que a descrição e os cinco D20 continuem confortáveis de ler. */
    pulseTimer = setInterval(() => {
      if (!panel.isConnected) return stop();
      const loud = Math.random() < .32;
      pulse(panel, loud);
    }, 1500 + Math.floor(Math.random() * 1200));
  }

  globalThis.HimikoGlitchPresentation = Object.freeze({ start, stop, pulse });
})();
