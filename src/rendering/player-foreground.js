/* Mantém a Himiko acima de todas as camadas do mundo sem desenhá-la duas vezes. */
(() => {
  'use strict';

  const VERSION = '1.3.0-shield-overlay';
  const paintPlayer = drawHimikoSprite;
  const paintWorld = draw;
  let collecting = false;
  let queued = null;
  let queuedCalls = 0;
  let flushedFrames = 0;
  let physicalOcclusionFrames = 0;
  let playerOverlayFrames = 0;
  let lastOcclusionCorrection = { x: 0, y: 0 };

  function currentTransform() {
    if (typeof x.getTransform !== 'function') return null;
    try {
      const matrix = x.getTransform();
      if (!matrix || ![matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f].every(Number.isFinite)) return null;
      return { a: matrix.a, b: matrix.b, c: matrix.c, d: matrix.d, e: matrix.e, f: matrix.f };
    } catch (_) {
      return null;
    }
  }

  drawHimikoSprite = function () {
    if (!collecting) return paintPlayer();
    queuedCalls++;
    queued = {
      transform: currentTransform(),
      x: P.x,
      y: P.y,
      phase,
      state
    };
    return true;
  };

  function flushPlayer() {
    if (!queued) return false;
    const entry = queued;
    queued = null;
    x.save();
    if (entry.transform) {
      const matrix = entry.transform;
      x.setTransform(matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f);
    } else {
      x.translate(entry.x, entry.y);
    }
    paintPlayer();
    /* Efeitos que pertencem à Himiko (como a quebra do Escudo Lunar) usam a
       mesma origem do sprite e vêm logo após ela. Assim acompanham o dash e
       podem ficar à frente sem desenhar uma cópia no espaço do mundo. */
    if (entry.state === 'play' && globalThis.HimikoCardVfx?.drawAbovePlayer) {
      playerOverlayFrames += Number(HimikoCardVfx.drawAbovePlayer({ x: entry.x, y: entry.y })) > 0;
    }
    if (entry.state === 'play' && !globalThis.HimikoKrakenColossus?.active() && !(globalThis.HimikoKrakenArt?.view()>0) && globalThis.HimikoLivingRoom?.drawPlayerOcclusion) {
      // A transformação capturada já inclui a translação local da Himiko.
      // A mobília usa coordenadas do mundo, portanto removemos somente essa
      // translação antes de redesenhar o trecho que deve passar à frente dela.
      x.translate(-entry.x, -entry.y);
      lastOcclusionCorrection = { x: -entry.x, y: -entry.y };
      physicalOcclusionFrames += Number(HimikoLivingRoom.drawPlayerOcclusion({ x: entry.x, y: entry.y })) > 0;
    }
    x.restore();
    flushedFrames++;
    return true;
  }

  draw = function () {
    queued = null;
    collecting = true;
    let result;
    try {
      result = paintWorld();
    } finally {
      collecting = false;
    }
    flushPlayer();
    return result;
  };

  globalThis.HimikoPlayerForeground = Object.freeze({
    version: VERSION,
    flush: flushPlayer,
    snapshot: () => ({
      collecting,
      queued: Boolean(queued),
      queuedCalls,
      flushedFrames,
      physicalOcclusionFrames,
      playerOverlayFrames,
      occlusionSpace: 'world',
      lastOcclusionCorrection: { ...lastOcclusionCorrection },
      rule: 'player-last-except-physical-occluders',
      effectsAbovePlayer: true
    })
  });
})();
