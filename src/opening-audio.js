/* Paisagem sonora gravada da abertura: falha, colapso e transição para a arena. */
(() => {
  'use strict';

  const VERSION = '1.1.0';
  const MUSIC_TIMING = Object.freeze({ silentUntil: 6.42, fullAt: 9.35 });
  const CUES = Object.freeze({
    siren: Object.freeze({
      label: 'SIRENE DE FALHA',
      src: 'sounds/freesound_community-siren-alert-96052.mp3',
      volume: .28,
      loop: true,
      startAt: 1.60,
      endAt: 4.15,
      fadeIn: .16,
      fadeOut: .34
    }),
    earthquake: Object.freeze({
      label: 'RUPTURA DO QUARTO',
      src: 'sounds/themediaguy-earthquake-rumble-amp-cracking-379298.mp3',
      volume: .32,
      loop: true,
      startAt: 3.08,
      endAt: 7.02,
      fadeIn: .62,
      fadeOut: .78
    }),
    explosion: Object.freeze({
      label: 'PRIMEIRO COLAPSO',
      src: 'sounds/freesound_community-medium-explosion-40472.mp3',
      volume: .48,
      loop: false,
      startAt: 4.15
    }),
    glass: Object.freeze({
      label: 'VIDRO E FRAGMENTOS',
      src: 'sounds/daviddumaisaudio-explosive-glass-shattering-09-190267.mp3',
      volume: .34,
      loop: false,
      startAt: 4.55
    })
  });
  const state = {
    active: false,
    elapsed: 0,
    lastFlicker: -1,
    lastImpact: -1,
    sirenPulseUntil: 0,
    triggered: new Set(),
    played: new Set(),
    failed: new Set()
  };
  const tracks = Object.create(null);
  let prepared = false;

  function enabled() {
    return typeof audioEnabled === 'undefined' || audioEnabled;
  }

  function prepare() {
    if (prepared || typeof Audio === 'undefined') return;
    prepared = true;
    Object.entries(CUES).forEach(([id, cue]) => {
      const media = new Audio(cue.src);
      media.preload = 'auto';
      media.loop = cue.loop;
      media.volume = 0;
      media.hidden = true;
      if (media.dataset) media.dataset.openingCue = id;
      media.setAttribute?.('aria-hidden', 'true');
      media.addEventListener?.('error', () => state.failed.add(id));
      if (typeof document !== 'undefined') document.body?.appendChild?.(media);
      tracks[id] = media;
    });
  }

  function rewind(media) {
    if (!media) return;
    media.pause?.();
    try { media.currentTime = 0; } catch (_) { /* metadados ainda não carregados */ }
    media.volume = 0;
  }

  function stopAll(rewindTracks = false) {
    Object.values(tracks).forEach(media => {
      media.pause?.();
      if (rewindTracks) rewind(media);
    });
  }

  function begin() {
    prepare();
    stopAll(true);
    state.active = true;
    state.elapsed = 0;
    state.lastFlicker = -1;
    state.lastImpact = -1;
    state.sirenPulseUntil = 0;
    state.triggered.clear();
    state.played.clear();
    state.failed.clear();
    applyMusicDuck(0);
  }

  function playMedia(id, restart = false) {
    const media = tracks[id];
    const cue = CUES[id];
    if (!media || !cue || !enabled() || state.failed.has(id)) return false;
    if (restart) {
      try { media.currentTime = 0; } catch (_) { /* início será aplicado quando possível */ }
    }
    const mediaVolume = globalThis.HimikoAudioMix?.media?.('sfx', cue.loop ? .001 : cue.volume);
    media.volume = Number.isFinite(mediaVolume) ? mediaVolume : (cue.loop ? .001 : cue.volume);
    const promise = media.play?.();
    promise?.catch?.(() => state.failed.add(id));
    return true;
  }

  function trigger(id) {
    if (!CUES[id] || state.triggered.has(id)) return false;
    state.triggered.add(id);
    if (!CUES[id].loop) {
      state.played.add(id);
      playMedia(id, true);
    }
    return true;
  }

  function envelope(cue, elapsed) {
    if (elapsed < cue.startAt || elapsed >= cue.endAt) return 0;
    const fadeIn = Math.min(1, (elapsed - cue.startAt) / Math.max(.01, cue.fadeIn || .01));
    const fadeOut = Math.min(1, (cue.endAt - elapsed) / Math.max(.01, cue.fadeOut || .01));
    return Math.max(0, Math.min(fadeIn, fadeOut));
  }

  function updateLoop(id, elapsed) {
    const cue = CUES[id];
    const media = tracks[id];
    if (!cue || !media) return;
    const gain = enabled() && state.triggered.has(id) ? envelope(cue, elapsed) : 0;
    if (gain > 0 && media.paused) playMedia(id, false);
    const pulse = id === 'siren' && elapsed < state.sirenPulseUntil ? 1.08 : 1;
    const level = globalThis.HimikoAudioMix?.media?.('sfx', cue.volume * gain * pulse);
    media.volume = Number.isFinite(level) ? level : Math.max(0, Math.min(1, cue.volume * gain * pulse));
    if (gain <= 0 && !media.paused) media.pause?.();
  }

  function musicDuckAt(elapsed) {
    if (elapsed <= MUSIC_TIMING.silentUntil) return 0;
    if (elapsed >= MUSIC_TIMING.fullAt) return 1;
    const progress = (elapsed - MUSIC_TIMING.silentUntil) / (MUSIC_TIMING.fullAt - MUSIC_TIMING.silentUntil);
    return progress * progress * (3 - 2 * progress);
  }

  function applyMusicDuck(elapsed) {
    const factor = musicDuckAt(elapsed);
    if (typeof audioMusicBus !== 'undefined' && audioMusicBus?.gain?.setTargetAtTime && typeof audio !== 'undefined' && audio) {
      const level = globalThis.HimikoAudioMix?.bus?.('music', .18, factor) ?? (.18 * factor);
      audioMusicBus.gain.setTargetAtTime(level, audio.currentTime, .035);
    }
    if (typeof recordedScoreTracks !== 'undefined' && Array.isArray(recordedScoreTracks)) {
      recordedScoreTracks.forEach(track => {
        if (!track?.media || !(track.target > 0)) return;
        if (factor <= 0) {
          track.media.volume = 0;
          track.media.pause?.();
          try { track.media.currentTime = 0; } catch (_) { /* aguarda metadados */ }
          return;
        }
        const level = globalThis.HimikoAudioMix?.media?.('music', track.target * factor);
        track.media.volume = Number.isFinite(level) ? level : Math.max(0, Math.min(1, track.target * factor));
        if (track.media.paused && enabled()) track.media.play?.().catch?.(() => {});
      });
    }
  }

  function update(elapsed) {
    if (!state.active) return;
    state.elapsed = Math.max(0, Number(elapsed) || 0);
    if (!enabled()) {
      stopAll(false);
      return;
    }
    if (state.elapsed >= CUES.earthquake.startAt) trigger('earthquake');
    updateLoop('siren', state.elapsed);
    updateLoop('earthquake', state.elapsed);
    applyMusicDuck(state.elapsed);
  }

  function flicker(index, dark, elapsed = state.elapsed) {
    if (!state.active || index <= state.lastFlicker) return;
    state.elapsed = Math.max(state.elapsed, Number(elapsed) || 0);
    state.lastFlicker = index;
    if (index === 0) trigger('siren');
    if (dark) state.sirenPulseUntil = state.elapsed + .14;
  }

  function impact(index, elapsed = state.elapsed) {
    if (!state.active || index <= state.lastImpact) return;
    state.elapsed = Math.max(state.elapsed, Number(elapsed) || 0);
    state.lastImpact = index;
    if (index === 0) trigger('explosion');
    if (index === 1) trigger('glass');
  }

  function restoreMusic() {
    if (typeof audioMusicBus !== 'undefined' && audioMusicBus?.gain?.setTargetAtTime && typeof audio !== 'undefined' && audio) {
      const level = globalThis.HimikoAudioMix?.bus?.('music', .18) ?? .18;
      audioMusicBus.gain.setTargetAtTime(level, audio.currentTime, .08);
    }
    if (typeof recordedScoreTick === 'function' && typeof scoreScene === 'function') recordedScoreTick(scoreScene(), true);
  }

  function end() {
    if (!state.active) return;
    state.active = false;
    stopAll(false);
    restoreMusic();
  }

  const previousToggleAudio = typeof toggleAudio === 'function' ? toggleAudio : null;
  if (previousToggleAudio) {
    toggleAudio = function () {
      const result = previousToggleAudio();
      if (!enabled()) stopAll(false);
      else if (state.active) update(state.elapsed);
      return result;
    };
    const audioToggleButton = typeof document !== 'undefined' ? document.querySelector?.('#audioToggle') : null;
    if (audioToggleButton) audioToggleButton.onclick = toggleAudio;
  }

  globalThis.HimikoOpeningSoundscape = Object.freeze({
    version: VERSION,
    begin,
    update,
    flicker,
    impact,
    end,
    snapshot: () => ({
      version: VERSION,
      active: state.active,
      elapsed: state.elapsed,
      prepared,
      cues: Object.fromEntries(Object.entries(CUES).map(([id, cue]) => [id, {
        label: cue.label,
        src: cue.src,
        volume: cue.volume,
        loop: cue.loop,
        startAt: cue.startAt,
        endAt: cue.endAt ?? null
      }])),
      triggered: [...state.triggered],
      played: [...state.played],
      failed: [...state.failed],
      lastFlicker: state.lastFlicker,
      lastImpact: state.lastImpact,
      musicDuck: musicDuckAt(state.elapsed),
      music: { ...MUSIC_TIMING, fade: 'smoothstep' }
    })
  });
})();
