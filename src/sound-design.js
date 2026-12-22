/* Identidade sonora procedural: magia digital da Himiko contra vírus mecânicos. */
(() => {
  'use strict';

  const VERSION = '1.1.0-glitch-samples';
  const MAX_VOICES = 58;
  const MIX = Object.freeze({
    player: .76,
    enemy: .64,
    impact: .82,
    magic: .86,
    companion: .62,
    ui: .68,
    ambience: .24
  });
  const CATALOG = Object.freeze({
    'player.shot': { label: 'DISPARO PRISMÁTICO', family: 'himiko', group: 'player', gate: 42, priority: 1 },
    'player.dash': { label: 'CORTE DE DADOS', family: 'himiko', group: 'player', gate: 90, priority: 2 },
    'player.hit': { label: 'GLITCH DE IMPACTO', family: 'himiko', group: 'impact', gate: 78, priority: 3 },
    'player.death': { label: 'DISSOLUÇÃO BINÁRIA', family: 'himiko', group: 'impact', gate: 600, priority: 4 },
    'player.critical': { label: 'RUPTURA CRÍTICA', family: 'himiko', group: 'impact', gate: 48, priority: 2 },
    'shield.break': { label: 'VIDRO LUNAR', family: 'defense', group: 'impact', gate: 95, priority: 3 },
    'spell.arcane': { label: 'RAIO DE EXECUÇÃO', family: 'magic', group: 'magic', gate: 180, priority: 3 },
    'spell.flame': { label: 'INVESTIDA DE KERNEL', family: 'magic', group: 'magic', gate: 180, priority: 3 },
    'spell.seraph': { label: 'SANTUÁRIO DE DADOS', family: 'magic', group: 'magic', gate: 180, priority: 3 },
    'spell.stone': { label: 'ECOS PREDATÓRIOS', family: 'magic', group: 'magic', gate: 180, priority: 3 },
    'spell.star': { label: 'SATÉLITE DE MIRA', family: 'magic', group: 'magic', gate: 180, priority: 3 },
    'enemy.tank': { label: 'PACOTE PESADO', family: 'virus', group: 'enemy', gate: 82, priority: 2 },
    'enemy.sentinel': { label: 'PULSO SENTINELA', family: 'virus', group: 'enemy', gate: 68, priority: 1 },
    'enemy.duelist': { label: 'LÂMINA DE PACOTE', family: 'virus', group: 'enemy', gate: 58, priority: 1 },
    'enemy.sniper': { label: 'ESTALO DE LATÊNCIA', family: 'virus', group: 'enemy', gate: 130, priority: 3 },
    'enemy.generic': { label: 'DISPARO CORROMPIDO', family: 'virus', group: 'enemy', gate: 62, priority: 1 },
    'enemy.kill': { label: 'PROCESSO ENCERRADO', family: 'impact', group: 'impact', gate: 34, priority: 1 },
    'sniper.lock': { label: 'TRAVA DE ALVO', family: 'virus', group: 'enemy', gate: 900, priority: 3 },
    'trap.plant': { label: 'MINA COMPILADA', family: 'virus', group: 'enemy', gate: 110, priority: 2 },
    'projectile.cancel': { label: 'ANTIPACOTE', family: 'impact', group: 'impact', gate: 38, priority: 1 },
    'impact.explosion': { label: 'COLAPSO DE DADOS', family: 'impact', group: 'impact', gate: 78, priority: 3 },
    'companion.drone': { label: 'AGULHA SERAFIM', family: 'seraph', group: 'companion', gate: 62, priority: 1 },
    'companion.mecha': { label: 'CANHÃO URSINE', family: 'seraph', group: 'companion', gate: 88, priority: 2 },
    'companion.spell': { label: 'RESSONÂNCIA SERAFIM', family: 'seraph', group: 'companion', gate: 125, priority: 2 },
    'companion.fusion': { label: 'FUSÃO URSINE', family: 'seraph', group: 'companion', gate: 700, priority: 4 },
    'card.select': { label: 'FRAGMENTO SELECIONADO', family: 'ui', group: 'ui', gate: 70, priority: 1 },
    'card.applied': { label: 'PROTOCOLO INTEGRADO', family: 'ui', group: 'ui', gate: 90, priority: 2 },
    'card.awaken': { label: 'DESPERTAR ARCANO', family: 'ui', group: 'ui', gate: 240, priority: 4 },
    'card.glitch': { label: 'ANOMALIA GLITCH', family: 'glitch', group: 'ui', gate: 420, priority: 4 },
    'dice.tick': { label: 'DADO EM MOVIMENTO', family: 'fate', group: 'ui', gate: 28, priority: 1 },
    'dice.result': { label: 'DESTINO SELADO', family: 'fate', group: 'ui', gate: 220, priority: 3 },
    'fragment.collect': { label: 'DADO RECUPERADO', family: 'pickup', group: 'ui', gate: 36, priority: 1 },
    'phase.start': { label: 'PORTA DO LIMBO', family: 'world', group: 'ambience', gate: 450, priority: 3 },
    'boss.intro': { label: 'ASSINATURA DE CHEFE', family: 'boss', group: 'enemy', gate: 700, priority: 4 },
    'boss.pattern': { label: 'PADRÃO HOSTIL', family: 'boss', group: 'enemy', gate: 95, priority: 3 },
    'boss.special': { label: 'PROTOCOLO DE EXTERMÍNIO', family: 'boss', group: 'enemy', gate: 180, priority: 4 },
    'boss.stage': { label: 'MUTAÇÃO DE ESTÁGIO', family: 'boss', group: 'enemy', gate: 350, priority: 4 },
    'boss.death': { label: 'NÚCLEO DESINTEGRADO', family: 'boss', group: 'impact', gate: 800, priority: 4 },
    'boss.warning': { label: 'ALERTA DE SOBRECARGA', family: 'boss', group: 'enemy', gate: 160, priority: 3 },
    'boss.heartbeat': { label: 'CORAÇÃO DA METAMORFOSE', family: 'boss', group: 'enemy', gate: 700, priority: 4 },
    'boss.cable-lock': { label: 'ANCORAGEM DO CASULO', family: 'boss', group: 'enemy', gate: 150, priority: 3 },
    'boss.metamorphosis-shock': { label: 'DESCARGA DA METAMORFOSE', family: 'boss', group: 'enemy', gate: 700, priority: 4 },
    'bonus.start': { label: 'SONHO DOS CRISTAIS', family: 'dream', group: 'ui', gate: 450, priority: 3 },
    'bonus.perfect': { label: 'CAÇADA PERFEITA', family: 'dream', group: 'ui', gate: 500, priority: 4 },
    'bonus.fail': { label: 'CRISTAIS PERDIDOS', family: 'dream', group: 'ui', gate: 500, priority: 3 },
    'discovery': { label: 'MEMÓRIA DESCOBERTA', family: 'ui', group: 'ui', gate: 260, priority: 3 },
    'ui.hover': { label: 'CURSOR ARCANO', family: 'ui', group: 'ui', gate: 72, priority: 0 },
    'ui.glitch': { label: 'FALHA DE SINAL', family: 'glitch', group: 'ui', gate: 1450, priority: 2 },
    'ambient.data': { label: 'PC DE AZARATH', family: 'world', group: 'ambience', gate: 1600, priority: 0 },
    'ambient.limbo': { label: 'RESPIRAÇÃO DO LIMBO', family: 'world', group: 'ambience', gate: 2600, priority: 0 }
  });

  let mixerContext = null;
  let compressor = null;
  let buses = {};
  let activeVoices = 0;
  let peakVoices = 0;
  let noiseBuffer = null;
  let noiseContext = null;
  let eventContext = null;
  let duckUntil = 0;
  let duckDepth = 0;
  let ambientStep = 0;
  const gates = Object.create(null);

  function nowMs() { return typeof performance !== 'undefined' ? performance.now() : Date.now(); }
  function ready() { return Boolean(audio && audioEnabled && audio.state === 'running'); }
  function clamp(value, low, high) { return Math.max(low, Math.min(high, value)); }
  function midi(note) { return 440 * Math.pow(2, (note - 69) / 12); }
  function panFor(x) {
    if (!Number.isFinite(x) || typeof W !== 'number') return 0;
    return clamp((x / W) * 1.5 - .75, -.75, .75);
  }

  function setupMixer() {
    if (!audio || mixerContext === audio) return;
    mixerContext = audio;
    buses = {};
    compressor = typeof audio.createDynamicsCompressor === 'function' ? audio.createDynamicsCompressor() : audio.createGain();
    if (compressor.threshold) {
      compressor.threshold.value = -19;
      compressor.knee.value = 10;
      compressor.ratio.value = 5;
      compressor.attack.value = .004;
      compressor.release.value = .17;
    }
    compressor.connect(audioSfxBus || master);
    Object.entries(MIX).forEach(([name, volume]) => {
      const bus = audio.createGain();
      bus.gain.value = volume;
      bus.connect(compressor);
      buses[name] = bus;
    });
    createRoomBed();
  }

  function destination(group, pan = 0) {
    setupMixer();
    const bus = buses[group] || buses.impact || audioSfxBus || master;
    if (!audio || typeof audio.createStereoPanner !== 'function') return bus;
    const panner = audio.createStereoPanner();
    panner.pan.value = clamp(pan, -.85, .85);
    panner.connect(bus);
    return panner;
  }

  function reserve(priority = 1) {
    if (activeVoices >= MAX_VOICES && priority < 3) return false;
    activeVoices++;
    peakVoices = Math.max(peakVoices, activeVoices);
    return true;
  }

  function releaseVoice() { activeVoices = Math.max(0, activeVoices - 1); }

  function tone(options = {}) {
    if (!ready()) return false;
    const priority = options.priority || 1;
    if (!reserve(priority)) return false;
    setupMixer();
    const start = audio.currentTime + (options.delay || 0);
    const duration = Math.max(.018, options.duration || .1);
    const attack = Math.min(duration * .45, Math.max(.002, options.attack || .006));
    const oscillator = audio.createOscillator();
    const filter = audio.createBiquadFilter();
    const gain = audio.createGain();
    oscillator.type = options.wave || 'triangle';
    oscillator.frequency.setValueAtTime(Math.max(32, options.freq || 440), start);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(32, options.end || options.freq || 440), start + duration);
    if (oscillator.detune) oscillator.detune.value = options.detune || 0;
    filter.type = options.filterType || 'lowpass';
    filter.frequency.value = options.filter || 6800;
    filter.Q.value = options.q || .8;
    gain.gain.setValueAtTime(.0001, start);
    gain.gain.exponentialRampToValueAtTime(Math.max(.0002, options.volume || .025), start + attack);
    gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
    oscillator.connect(filter);
    filter.connect(gain);
    gain.connect(destination(options.group || 'impact', options.pan || 0));
    oscillator.onended = releaseVoice;
    oscillator.start(start);
    oscillator.stop(start + duration + .025);
    return true;
  }

  function getNoiseBuffer() {
    if (noiseBuffer && noiseContext === audio) return noiseBuffer;
    noiseContext = audio;
    const length = Math.max(1, Math.floor(audio.sampleRate * 1.2));
    noiseBuffer = audio.createBuffer(1, length, audio.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let previous = 0;
    for (let index = 0; index < length; index++) {
      const white = Math.random() * 2 - 1;
      previous = previous * .34 + white * .66;
      data[index] = previous;
    }
    return noiseBuffer;
  }

  function noise(options = {}) {
    if (!ready()) return false;
    const priority = options.priority || 1;
    if (!reserve(priority)) return false;
    setupMixer();
    const start = audio.currentTime + (options.delay || 0);
    const duration = Math.max(.018, Math.min(1.1, options.duration || .08));
    const source = audio.createBufferSource();
    const filter = audio.createBiquadFilter();
    const gain = audio.createGain();
    source.buffer = getNoiseBuffer();
    filter.type = options.filterType || 'bandpass';
    filter.frequency.value = options.filter || 1100;
    filter.Q.value = options.q || .9;
    gain.gain.setValueAtTime(Math.max(.0002, options.volume || .02), start);
    gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(destination(options.group || 'impact', options.pan || 0));
    source.onended = releaseVoice;
    source.start(start, Math.random() * .12, duration);
    return true;
  }

  function notes(root, intervals, options = {}) {
    intervals.forEach((interval, index) => tone({
      ...options,
      freq: midi(root + interval),
      end: midi(root + interval + (options.rise || 0)),
      delay: (options.delay || 0) + index * (options.spacing || .035),
      volume: (options.volume || .025) * (index ? .78 : 1)
    }));
  }

  function duck(depth = .28, duration = .32) {
    if (!audio) return;
    duckDepth = Math.max(duckDepth, depth);
    duckUntil = Math.max(duckUntil, nowMs() + duration * 1000);
    if (audioMusicBus?.gain?.setTargetAtTime) {
      const bus = globalThis.HimikoAudioMix?.bus;
      const at = factor => bus ? bus('music', .18, factor) : .18 * factor;
      audioMusicBus.gain.setTargetAtTime(at(1 - depth), audio.currentTime, .018);
      audioMusicBus.gain.setTargetAtTime(at(1), audio.currentTime + duration, .09);
    }
  }

  function createRoomBed() {
    if (!audio || !buses.ambience || buses.ambience._bed) return;
    buses.ambience._bed = true;
    const hum = audio.createOscillator();
    const overtone = audio.createOscillator();
    const gain = audio.createGain();
    const filter = audio.createBiquadFilter();
    hum.type = 'sine'; hum.frequency.value = 49;
    overtone.type = 'triangle'; overtone.frequency.value = 98;
    filter.type = 'lowpass'; filter.frequency.value = 190; filter.Q.value = .7;
    gain.gain.value = .008;
    hum.connect(filter); overtone.connect(filter); filter.connect(gain); gain.connect(buses.ambience);
    hum.start(); overtone.start();
  }

  function resolve(name, extra = 0, context = eventContext || {}) {
    const enemy = context.enemy || null;
    if (name === 'shot') return 'player.shot';
    if (name === 'dash') return 'player.dash';
    if (name === 'hit') return 'player.hit';
    if (name === 'critical') return 'player.critical';
    if (name === 'enemy') return enemy?.boss ? 'boss.pattern' : `enemy.${['tank', 'sentinel', 'duelist', 'sniper'].includes(enemy?.type) ? enemy.type : 'generic'}`;
    if (name === 'kill') return 'enemy.kill';
    if (name === 'card') return context.action === 'phaseStart' ? 'phase.start' : context.action === 'hurt' ? 'shield.break' : 'card.select';
    if (name === 'upgrade') return 'card.applied';
    if (name === 'secret') return 'card.awaken';
    if (name === 'glitch') return 'card.glitch';
    if (name === 'glitchFlicker') return 'ui.glitch';
    if (name === 'dice') return 'dice.tick';
    if (name === 'diceResult') return 'dice.result';
    if (name === 'fragment') return 'fragment.collect';
    if (name === 'cancel') return 'projectile.cancel';
    if (name === 'spell') return ['spell.arcane', 'spell.arcane', 'spell.flame', 'spell.seraph', 'spell.stone', 'spell.star'][context.school || P.magic || 1];
    if (name === 'droneSpell') return 'companion.spell';
    if (name === 'droneShot') return 'companion.drone';
    if (name === 'mechaShot') return 'companion.mecha';
    if (name === 'mechaFusion') return 'companion.fusion';
    if (name === 'warning') return 'boss.warning';
    if (name === 'bossPattern') return 'boss.pattern';
    if (name === 'bossSpecial') return 'boss.special';
    if (name === 'bossStage') return 'boss.stage';
    if (name === 'boss') return context.action === 'phaseStart' ? 'boss.intro' : context.action === 'kill' && enemy?.boss ? 'boss.death' : 'impact.explosion';
    if (name === 'bonusStart') return 'bonus.start';
    if (name === 'bonusPerfect') return 'bonus.perfect';
    if (name === 'bonusFail') return 'bonus.fail';
    if (name === 'discovery') return 'discovery';
    if (name === 'trapPlant') return 'trap.plant';
    if (name === 'sniperLock') return 'sniper.lock';
    if (name === 'uiHover') return 'ui.hover';
    return 'projectile.cancel';
  }

  function gate(event) {
    const definition = CATALOG[event] || { gate: 40, priority: 1 };
    const time = nowMs();
    if (time - (gates[event] || 0) < definition.gate) return false;
    gates[event] = time;
    return activeVoices < MAX_VOICES || definition.priority >= 3;
  }

  function render(event, extra = 0, context = eventContext || {}) {
    const definition = CATALOG[event];
    if (!definition || !gate(event) || !ready()) return false;
    const pan = panFor(context.x ?? context.enemy?.x ?? P.x);
    const jitter = () => (Math.random() - .5) * 28;
    const common = { group: definition.group, pan, priority: definition.priority };

    if (event === 'player.shot') {
      tone({ ...common, freq: 760, end: 1280, duration: .052, wave: 'triangle', volume: .034, filter: 5400, detune: jitter() });
      tone({ ...common, freq: 310, end: 185, duration: .046, wave: 'square', volume: .011, delay: .004, filter: 2100 });
    } else if (event === 'player.dash') {
      noise({ ...common, duration: .15, volume: .034, filterType: 'highpass', filter: 1050, q: .4 });
      tone({ ...common, freq: 125, end: 1420, duration: .13, wave: 'sawtooth', volume: .028, filter: 2800 });
    } else if (event === 'player.hit') {
      noise({ ...common, duration: .15, volume: .07, filter: 780, q: 1.2 });
      tone({ ...common, freq: 118, end: 42, duration: .19, wave: 'sawtooth', volume: .052, filter: 1350 });
      tone({ ...common, freq: 1460, end: 210, duration: .075, wave: 'square', volume: .018, delay: .012, filter: 2300 });
      duck(.2, .18);
    } else if (event === 'player.death') {
      noise({ ...common, duration: .72, volume: .065, filterType: 'bandpass', filter: 950, q: .55 });
      [0, 1, 3, 6, 10].forEach((step, index) => tone({ ...common, freq: 520 - step * 22, end: 72, duration: .18 + index * .035, wave: index % 2 ? 'square' : 'sawtooth', volume: .026, delay: index * .075, filter: 1800 }));
      duck(.55, .95);
    } else if (event === 'player.critical') {
      tone({ ...common, freq: 1760, end: 470, duration: .105, wave: 'square', volume: .032, filter: 4100 });
      noise({ ...common, duration: .045, volume: .026, filterType: 'highpass', filter: 3100 });
    } else if (event === 'shield.break') {
      notes(86, [0, 7, 12], { ...common, duration: .17, wave: 'triangle', volume: .027, spacing: .018, rise: -12, filter: 6200 });
      noise({ ...common, duration: .12, volume: .035, filterType: 'highpass', filter: 2900 });
    } else if (event.startsWith('spell.')) {
      const school = ['arcane', 'flame', 'seraph', 'stone', 'star'].indexOf(event.split('.')[1]) + 1;
      if (school === 1) { notes(57, [0, 3, 7, 12], { ...common, duration: .34, wave: 'triangle', volume: .038, spacing: .035, rise: 7, filter: 5200 }); noise({ ...common, duration: .28, volume: .025, filter: 1600 }); }
      if (school === 2) { noise({ ...common, duration: .38, volume: .075, filterType: 'lowpass', filter: 950 }); notes(41, [0, 7, 13], { ...common, duration: .32, wave: 'sawtooth', volume: .034, spacing: .055, rise: -2, filter: 1300 }); }
      if (school === 3) notes(72, [0, 4, 7, 11, 16], { ...common, duration: .48, wave: 'sine', volume: .038, spacing: .06, rise: 0, filter: 7200 });
      if (school === 4) { noise({ ...common, duration: .17, volume: .085, filterType: 'lowpass', filter: 380 }); notes(38, [0, 5, 12], { ...common, duration: .42, wave: 'triangle', volume: .045, spacing: .035, rise: -2, filter: 740 }); }
      if (school === 5) notes(76, [0, 7, 12, 19, 24], { ...common, duration: .3, wave: 'triangle', volume: .032, spacing: .07, rise: 5, filter: 7600 });
      duck(.24, .42);
    } else if (event.startsWith('enemy.') && event !== 'enemy.kill') {
      const type = event.split('.')[1];
      if (type === 'tank') { noise({ ...common, duration: .14, volume: .055, filterType: 'lowpass', filter: 420 }); tone({ ...common, freq: 102, end: 61, duration: .18, wave: 'sawtooth', volume: .048, filter: 650 }); }
      else if (type === 'sentinel') { tone({ ...common, freq: 510, end: 226, duration: .09, wave: 'square', volume: .026, filter: 1900 }); tone({ ...common, freq: 920, end: 640, duration: .045, wave: 'triangle', volume: .014, delay: .045 }); }
      else if (type === 'duelist') { tone({ ...common, freq: 238, end: 690, duration: .095, wave: 'sawtooth', volume: .034, filter: 2300 }); noise({ ...common, duration: .035, volume: .018, filterType: 'highpass', filter: 2600 }); }
      else if (type === 'sniper') { noise({ ...common, duration: .075, volume: .07, filterType: 'highpass', filter: 3300 }); tone({ ...common, freq: 1880, end: 370, duration: .12, wave: 'square', volume: .046, filter: 4100 }); duck(.17, .14); }
      else { tone({ ...common, freq: 190, end: 360, duration: .09, wave: 'square', volume: .025, filter: 1800, detune: jitter() }); }
    } else if (event === 'enemy.kill') {
      noise({ ...common, duration: .07, volume: .032, filter: 640 + Math.random() * 420 });
      tone({ ...common, freq: 128 + Math.random() * 28, end: 210, duration: .085, wave: 'square', volume: .018, filter: 1200 });
    } else if (event === 'sniper.lock') {
      tone({ ...common, freq: 880, end: 880, duration: .08, wave: 'square', volume: .028, filter: 2600 });
      tone({ ...common, freq: 1175, end: 1175, duration: .11, wave: 'square', volume: .03, delay: .12, filter: 3200 });
    } else if (event === 'trap.plant') {
      tone({ ...common, freq: 330, end: 175, duration: .08, wave: 'square', volume: .025, filter: 1400 });
      tone({ ...common, freq: 660, end: 330, duration: .045, wave: 'triangle', volume: .013, delay: .07 });
    } else if (event === 'projectile.cancel') {
      noise({ ...common, duration: .045, volume: .021, filterType: 'highpass', filter: 2500 });
      tone({ ...common, freq: 520, end: 260, duration: .052, wave: 'square', volume: .012, filter: 1700 });
    } else if (event === 'impact.explosion') {
      noise({ ...common, duration: .3, volume: .078, filterType: 'lowpass', filter: 760 });
      tone({ ...common, freq: 84, end: 38, duration: .32, wave: 'sawtooth', volume: .052, filter: 520 });
      duck(.3, .34);
    } else if (event === 'companion.drone') {
      tone({ ...common, freq: 1120, end: 720, duration: .055, wave: 'triangle', volume: .018, filter: 4600 });
    } else if (event === 'companion.mecha') {
      tone({ ...common, freq: 148, end: 78, duration: .13, wave: 'square', volume: .032, filter: 850 });
      tone({ ...common, freq: 570, end: 860, duration: .085, wave: 'triangle', volume: .022, delay: .018, filter: 3100 });
    } else if (event === 'companion.spell') {
      notes(65 + ((extra | 0) - 1) * 2, [0, 7, 12], { ...common, duration: .22, wave: 'sine', volume: .023, spacing: .035, rise: 3, filter: 6200 });
    } else if (event === 'companion.fusion') {
      noise({ ...common, duration: .5, volume: .055, filter: 740 });
      notes(45, [0, 3, 7, 12, 19], { ...common, duration: .48, wave: 'sawtooth', volume: .035, spacing: .085, rise: 5, filter: 1900 });
      duck(.42, .8);
    } else if (event === 'card.select') {
      notes(69, [0, 7], { ...common, duration: .13, wave: 'triangle', volume: .028, spacing: .055, rise: 2, filter: 5900 });
    } else if (event === 'card.applied') {
      notes(67, [0, 4, 7], { ...common, duration: .2, wave: 'triangle', volume: .03, spacing: .05, rise: 0, filter: 6000 });
    } else if (event === 'card.awaken') {
      notes(57, [0, 3, 7, 12, 16, 19], { ...common, duration: .42, wave: 'triangle', volume: .038, spacing: .075, rise: 5, filter: 6600 });
      noise({ ...common, duration: .5, volume: .025, filterType: 'highpass', filter: 2400 });
      duck(.36, .75);
    } else if (event === 'card.glitch') {
      noise({ ...common, duration: .34, volume: .065, filterType: 'highpass', filter: 1720, q: 1.7 });
      tone({ ...common, freq: 1420, end: 190, duration: .19, wave: 'square', volume: .038, filter: 3900, detune: -35 });
      notes(43, [0, 6, -3, 11], { ...common, duration: .28, wave: 'sawtooth', volume: .026, spacing: .055, rise: -9, filter: 2300 });
      globalThis.HimikoAudioSamples?.play?.('glitch', .38);
      duck(.42, .7);
    } else if (event === 'dice.tick') {
      const value = 210 + Math.random() * 110;
      tone({ ...common, freq: value, end: value * .86, duration: .034, wave: 'square', volume: .018, filter: 1500 });
    } else if (event === 'dice.result') {
      const result = clamp(extra || 1, 1, 20), root = result === 20 ? 76 : result >= 15 ? 69 : result >= 10 ? 64 : result >= 5 ? 60 : 53;
      notes(root, result === 20 ? [0, 4, 7, 12, 16] : result >= 10 ? [0, 3, 7, 12] : [0, 3, 6], { ...common, duration: .3, wave: result >= 15 ? 'triangle' : 'square', volume: .033, spacing: .055, rise: result >= 10 ? 2 : -3, filter: 5200 });
      if (result === 20) duck(.26, .5);
    } else if (event === 'fragment.collect') {
      tone({ ...common, freq: 820 + Math.random() * 90, end: 1180, duration: .07, wave: 'triangle', volume: .022, filter: 6200 });
    } else if (event === 'phase.start') {
      noise({ ...common, duration: .32, volume: .028, filter: 520 });
      notes(50, [0, 7, 12], { ...common, duration: .28, wave: 'triangle', volume: .02, spacing: .07, rise: 2, filter: 1600 });
    } else if (event.startsWith('boss.')) {
      const identity = context.enemy?.bossIdentity ?? (Number.isInteger(extra) ? extra : 0), root = 35 + (identity % 10) * 2;
      const royalEntrance=identity===0&&context.action==='rootkitEntrance';
      if(event==='boss.heartbeat'){
        tone({...common,freq:104,end:42,duration:.19,wave:'sine',volume:.13,filter:290});
        tone({...common,freq:78,end:36,duration:.21,wave:'sine',volume:.095,delay:.23,filter:240});
        noise({...common,duration:.065,volume:.027,filterType:'lowpass',filter:190});
        noise({...common,duration:.055,volume:.018,delay:.23,filterType:'lowpass',filter:160});
        duck(.8,1.08);
      }
      if(event==='boss.cable-lock'){
        noise({...common,duration:.075,volume:.05,filterType:'bandpass',filter:1250,q:.7});
        tone({...common,freq:1460,end:310,duration:.07,wave:'triangle',volume:.025,filter:2600});
        tone({...common,freq:140,end:70,duration:.16,wave:'sine',volume:.035,delay:.045,filter:350});
      }
      if(event==='boss.metamorphosis-shock'){
        const force=1+.12*clamp(context.stage||0,0,2);
        tone({...common,freq:480,end:1720,duration:.52,wave:'triangle',volume:.020,filter:3300});
        noise({...common,duration:.20,volume:.065*force,delay:.56,filterType:'bandpass',filter:2100,q:.8});
        tone({...common,freq:1720,end:240,duration:.15,wave:'sawtooth',volume:.025,delay:.57,filter:3600});
        noise({...common,duration:.10,volume:.032,delay:.76,filterType:'highpass',filter:3400});
        tone({...common,freq:104,end:40,duration:.23,wave:'sine',volume:.11*force,delay:.63,filter:290});
        tone({...common,freq:76,end:34,duration:.22,wave:'sine',volume:.08,delay:.87,filter:240});
        duck(.72,1.4);
      }
      if(royalEntrance&&event==='boss.warning'){
        tone({...common,freq:120,end:72,duration:.48,wave:'sawtooth',volume:.044,filter:480});
        tone({...common,freq:660,end:740,duration:.4,wave:'triangle',volume:.012,delay:.12,filter:1700});
        duck(.78,.85);
      }
      if(royalEntrance&&event==='boss.intro'){
        tone({...common,freq:58,end:32,duration:.72,wave:'sine',volume:.10,filter:320});
        noise({...common,duration:.48,volume:.075,filterType:'lowpass',filter:380});
        notes(35,[0,7,12,19],{...common,duration:.74,wave:'triangle',volume:.037,spacing:.13,rise:-3,filter:1200});
        duck(.78,1.2);
      }
      if(royalEntrance&&event==='boss.special'){
        notes(71,[7,5,3,1,0],{...common,duration:.38,wave:'triangle',volume:.027,spacing:.12,rise:-1,filter:4200});
        notes(35,[0,7,12],{...common,duration:.7,wave:'sawtooth',volume:.025,spacing:.09,filter:860});
        duck(.58,.85);
      }
      if (event === 'boss.intro'&&!royalEntrance) { noise({ ...common, duration: .7, volume: .075, filterType: 'lowpass', filter: 480 }); notes(root, [0, 1, 7, 12], { ...common, duration: .62, wave: 'sawtooth', volume: .046, spacing: .09, rise: -2, filter: 980 }); duck(.55, 1); }
      if (event === 'boss.pattern') { tone({ ...common, freq: midi(root + 12), end: midi(root + 19), duration: .13, wave: 'square', volume: .032, filter: 1700 }); tone({ ...common, freq: midi(root), end: midi(root - 3), duration: .18, wave: 'sawtooth', volume: .026, delay: .045, filter: 920 }); }
      if (event === 'boss.special'&&!royalEntrance) { noise({ ...common, duration: .34, volume: .07, filter: 620 }); notes(root, [0, 3, 6, 10], { ...common, duration: .36, wave: 'sawtooth', volume: .04, spacing: .065, rise: -5, filter: 1300 }); duck(.46, .72); }
      if (event === 'boss.stage') { notes(root, [0, 5, 8, 12, 17], { ...common, duration: .45, wave: 'square', volume: .04, spacing: .075, rise: 2, filter: 1800 }); noise({ ...common, duration: .45, volume: .052, filterType: 'lowpass', filter: 520 }); duck(.5, .85); }
      if (event === 'boss.death') { noise({ ...common, duration: .95, volume: .09, filterType: 'lowpass', filter: 680 }); notes(root + 12, [12, 7, 3, 0, -5, -12], { ...common, duration: .52, wave: 'sawtooth', volume: .045, spacing: .1, rise: -7, filter: 1450 }); duck(.65, 1.25); }
      if (event === 'boss.warning'&&!royalEntrance) { tone({ ...common, freq: 118, end: 94, duration: .16, wave: 'sawtooth', volume: .04, filter: 900 }); tone({ ...common, freq: 88, end: 72, duration: .18, wave: 'square', volume: .027, delay: .11, filter: 700 }); }
    } else if (event === 'bonus.start') {
      notes(72, [0, 4, 7, 12], { ...common, duration: .34, wave: 'sine', volume: .033, spacing: .11, rise: 2, filter: 7200 });
    } else if (event === 'bonus.perfect') {
      notes(72, [0, 4, 7, 12, 16, 19], { ...common, duration: .38, wave: 'triangle', volume: .039, spacing: .075, rise: 2, filter: 7400 });
      duck(.3, .62);
    } else if (event === 'bonus.fail') {
      notes(60, [7, 3, 0, -5], { ...common, duration: .34, wave: 'triangle', volume: .03, spacing: .085, rise: -2, filter: 3300 });
    } else if (event === 'discovery') {
      notes(62, [0, 4, 7, 11, 14], { ...common, duration: .27, wave: 'triangle', volume: .027, spacing: .07, rise: 1, filter: 6600 });
    } else if (event === 'ui.hover') {
      tone({ ...common, freq: 940, end: 1030, duration: .025, wave: 'triangle', volume: .008, filter: 5200 });
    } else if (event === 'ui.glitch') {
      noise({ ...common, duration: .07, volume: .028, filterType: 'highpass', filter: 3550 });
      tone({ ...common, freq: 980, end: 630, duration: .055, wave: 'square', volume: .014, filter: 4600 });
      globalThis.HimikoAudioSamples?.play?.('flicker', .18);
    } else if (event === 'ambient.data') {
      tone({ ...common, pan: -.68, freq: 1260, end: 1540, duration: .035, wave: 'sine', volume: .008, filter: 6500 });
      tone({ ...common, pan: -.68, freq: 1680, end: 1310, duration: .045, wave: 'sine', volume: .006, delay: .08, filter: 6500 });
    } else if (event === 'ambient.limbo') {
      noise({ ...common, pan: ambientStep % 2 ? -.72 : .72, duration: .8, volume: .011, filterType: 'lowpass', filter: 260 });
      tone({ ...common, pan: ambientStep % 2 ? -.72 : .72, freq: 46, end: 39, duration: .9, wave: 'sine', volume: .012, filter: 190 });
    }
    return true;
  }

  // Recorded accents share cooldowns across poses: no per-projectile playback.
  const royalSamples = Object.freeze({
    laugh: {src:'sounds/alesiadavina-dark-witch-evil-laugh-sound-effect-sinister-cackle-553609.mp3',volume:.28,gate:24000,duration:4,group:'voice'},
    rage: {src:'sounds/alesiadavina-disturbing-laughter-2-513979.mp3',volume:.24,gate:24000,duration:4,group:'voice'},
    wings: {src:'sounds/freesound_community-mosquito-buzz-70605.mp3',volume:.12,gate:9000,duration:1.4,group:'flight'},
    claw: {src:'sounds/freesound_community-sword-schwing-40520.mp3',volume:.3,gate:5000,duration:.8,group:'strike'},
    power: {src:'sounds/alexis_gaming_cam-anime-shine-sound-effect-346114.mp3',volume:.24,gate:10000,duration:1.8,group:'energy'},
    thunder: {src:'sounds/u_q2hb2391vb-thunder-clap-521194.mp3',volume:.34,gate:10000,duration:2.4,group:'impact'},
    throne: {src:'sounds/daviddumaisaudio-explosive-glass-shattering-09-190267.mp3',volume:.28,gate:10000,duration:1.8,group:'impact'},
    dizzy: {src:'sounds/freesound_community-anime-46068.mp3',volume:.2,gate:12000,duration:.9,group:'comic'}
  });
  const royalTracks = {}, royalGates = {}, royalGroups = {};
  function prepareRoyal() {
    if(typeof Audio==='undefined')return;
    for(const [id,cue] of Object.entries(royalSamples))if(!royalTracks[id]){
      const media=new Audio(cue.src);media.preload='auto';media.loop=false;
      royalTracks[id]=media;
    }
  }
  function stopRoyal() {
    for(const media of Object.values(royalTracks)){media.pause();try{media.currentTime=0;}catch(_){}}
  }
  function royalSample(id) {
    const cue=royalSamples[id],time=nowMs();
    if(!cue||!ready()||state!=='play'||paused||P.freeze>0)return false;
    prepareRoyal();const media=royalTracks[id];
    if(!media||time<(royalGates[id]??-Infinity)||time<(royalGroups[cue.group]??-Infinity))return false;
    // A different voice cannot overlap a laugh, nor immediately follow it.
    royalGates[id]=time+cue.gate;royalGroups[cue.group]=time+(cue.group==='voice'?24000:cue.duration*1000+500);
    media.currentTime=0;media.volume=globalThis.HimikoAudioMix?.media?.('sfx',cue.volume)??cue.volume;
    media.play()?.catch?.(()=>{});
    setTimeout(()=>media.pause(),cue.duration*1000);
    return true;
  }
  setInterval(()=>{
    if(!ready()||state!=='play'||paused||P.freeze>0||!enemies.some(e=>e.bossIdentity===0&&!e.dead&&!e.rootkitDying)){stopRoyal();return;}
    for(const [id,media]of Object.entries(royalTracks))media.volume=globalThis.HimikoAudioMix?.media?.('sfx',royalSamples[id].volume)??royalSamples[id].volume;
  },120);
  function play(name, extra = 0, context = eventContext || {}) {
    if(name.startsWith('rootkit.'))return royalSample(name.slice(8));
    if(context.action==='rootkitEntrance'&&name==='boss.intro')royalSample('laugh');
    if(context.action==='rootkitFuriousGaze')royalSample('rage');
    if(context.action==='rootkitThroneUnmade')royalSample('throne');
    if (name === 'enemy' && context.muteLegacyEnemy) return false;
    return render(resolve(name, extra, context), extra, context);
  }

  function withContext(context, callback) {
    const previous = eventContext;
    eventContext = context;
    try { return callback(); }
    finally { eventContext = previous; }
  }

  const baseInitAudio = initAudio;
  initAudio = function () {
    const result = baseInitAudio();
    setupMixer();
    prepareRoyal();
    return result;
  };

  sfx = play;

  if (typeof shoot === 'function') {
    const baseShoot = shoot;
    shoot = function () { return withContext({ action: 'playerShot', x: P.x, y: P.y }, () => baseShoot()); };
  }

  if (typeof cast === 'function') {
    const baseCast = cast;
    cast = function () { return withContext({ action: 'cast', school: P.magic || P.school || 1, x: P.x, y: P.y }, () => baseCast()); };
  }

  if (typeof enemyShoot === 'function') {
    const baseEnemyShoot = enemyShoot;
    enemyShoot = function (enemy) {
      const context = { action: 'enemyShoot', enemy, x: enemy.x, y: enemy.y, muteLegacyEnemy: true };
      render(resolve('enemy', enemy.bossIdentity || 0, { ...context, muteLegacyEnemy: false }), enemy.bossIdentity || 0, context);
      return withContext(context, () => baseEnemyShoot(enemy));
    };
  }

  if (typeof kill === 'function') {
    const baseKill = kill;
    kill = function (enemy) { return withContext({ action: 'kill', enemy, x: enemy.x, y: enemy.y }, () => baseKill(enemy)); };
  }

  if (typeof hurt === 'function') {
    const baseHurt = hurt;
    hurt = function (damage) {
      const beforeState = state;
      const result = withContext({ action: 'hurt', x: P.x, y: P.y }, () => baseHurt(damage));
      if (beforeState !== 'dead' && state === 'dead') render('player.death', 0, { x: P.x, y: P.y });
      return result;
    };
  }

  if (typeof spawnWave === 'function') {
    const baseSpawnWave = spawnWave;
    spawnWave = function () { return withContext({ action: 'phaseStart', x: W / 2, y: H / 2 }, () => baseSpawnWave()); };
  }

  if (typeof updateEnemy === 'function') {
    const baseUpdateEnemy = updateEnemy;
    updateEnemy = function (enemy, dt) {
      const trapCount = traps.length;
      const sniperCharge = enemy.sniperCharge;
      const result = baseUpdateEnemy(enemy, dt);
      if (traps.length > trapCount) play('trapPlant', 0, { enemy, x: enemy.x, y: enemy.y });
      if (enemy.type === 'sniper' && enemy.sniperCharge > 2.82 && !(sniperCharge > 2.82)) play('sniperLock', 0, { enemy, x: enemy.x, y: enemy.y });
      return result;
    };
  }

  if (typeof updateDrones === 'function') {
    const baseUpdateDrones = updateDrones;
    updateDrones = function (dt) {
      const before = P.bullets.length;
      const result = baseUpdateDrones(dt);
      const created = P.bullets.slice(before).find(bullet => bullet.sourceType === 'drone');
      if (created) play('droneShot', 0, { x: created.x, y: created.y });
      return result;
    };
  }

  if (typeof updateSeraphRobot === 'function') {
    const baseUpdateRobot = updateSeraphRobot;
    updateSeraphRobot = function (dt) {
      const before = P.bullets.length;
      const result = baseUpdateRobot(dt);
      const created = P.bullets.slice(before).find(bullet => bullet.sourceType === 'mecha');
      if (created) play('mechaShot', 0, { x: created.x, y: created.y });
      return result;
    };
  }

  if (typeof formSeraphRobot === 'function') {
    const baseFusion = formSeraphRobot;
    formSeraphRobot = function () {
      const hadRobot = Boolean(P.robot);
      const result = baseFusion();
      if (!hadRobot && P.robot) play('mechaFusion', 0, { x: P.robot.x, y: P.robot.y });
      return result;
    };
  }

  if (typeof markCriticalDamage === 'function') {
    const baseCritical = markCriticalDamage;
    markCriticalDamage = function (enemy, amount) {
      if (enemy && amount > 0) play('critical', amount, { enemy, x: enemy.x, y: enemy.y });
      return baseCritical(enemy, amount);
    };
  }

  if (typeof showDiceResult === 'function') {
    const baseDiceResult = showDiceResult;
    showDiceResult = function () {
      const result = baseDiceResult();
      play('diceResult', rolled || 1, { x: W / 2, y: H / 2 });
      return result;
    };
  }

  if (typeof applyCard === 'function') {
    const baseApplyCard = applyCard;
    applyCard = function (card, multiplier, die) {
      const count = P.cards[card[0]] || 0;
      const result = baseApplyCard(card, multiplier, die);
      if (count !== 4) play('upgrade', die || 0, { x: W / 2, y: H / 2 });
      return result;
    };
  }

  if (typeof recordedScoreTick === 'function') {
    const baseRecordedTick = recordedScoreTick;
    recordedScoreTick = function (scene, immediate = false) {
      /* A trilha gravada não é multiplicada aqui. Antes, cada ataque especial
         reaplicava o duck sobre o volume já reduzido e fazia a música oscilar. */
      if (duckUntil <= nowMs()) duckDepth = 0;
      return baseRecordedTick(scene, immediate);
    };
  }

  if (O?.addEventListener) {
    let lastButton = null;
    O.addEventListener('pointerover', event => {
      const button = event.target?.closest?.('button');
      if (!button || button === lastButton) return;
      lastButton = button;
      play('uiHover', 0, { x: W / 2, y: H / 2 });
    });
    O.addEventListener('pointerleave', () => { lastButton = null; });
  }

  setInterval(() => {
    if (!ready() || state !== 'play' || paused) return;
    ambientStep++;
    render(ambientStep % 3 ? 'ambient.data' : 'ambient.limbo', ambientStep, { x: ambientStep % 3 ? 105 : ambientStep % 2 ? 0 : W });
  }, 2350);

  globalThis.HimikoSoundDesign = Object.freeze({
    version: VERSION,
    procedural: true,
    positional: true,
    dynamicDucking: true,
    maxVoices: MAX_VOICES,
    mix: { ...MIX },
    catalog: Object.entries(CATALOG).map(([id, entry]) => ({ id, ...entry })),
    resolve: (name, extra = 0, context = {}) => resolve(name, extra, context),
    play,
    royalSamples,
    snapshot: () => ({ ready: Boolean(mixerContext), activeVoices, peakVoices, ducking: duckUntil > nowMs(), buses: Object.keys(buses) })
  });
})();
