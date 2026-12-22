/*
 * Metaprogressão versionada de Himiko: Last Stand.
 * Este arquivo é um script clássico porque o protótipo ainda mantém o estado
 * da run no escopo global de index.html. Ele só decora pontos públicos do jogo.
 */
(() => {
  'use strict';

  const STORAGE_KEY = 'himiko_last_stand_meta_v1';
  const RUN_CHECKPOINT_KEY = 'himiko_last_stand_run_v1';
  const SAVE_VERSION = 1;
  const RUN_CHECKPOINT_VERSION = 1;
  const defaults = () => ({
    version: SAVE_VERSION,
    memories: 0,
    lifetimeMemories: 0,
    runs: 0,
    bestPhase: 1,
    totalKills: 0,
    bossesDefeated: 0,
    perfectDreams: 0,
    constellations: { resolve: 0, cache: 0, pursuit: 0, dream: 0, fate: 0 },
    ownedMementos: ['none'],
    equippedMemento: 'none',
    // A Neon V2 é a identidade única da Himiko. Saves antigos são migrados.
    loadout: { skin: 'neon_v2', school: 1 },
    bosses: {}
  });

  function loadSave() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (!raw || typeof raw !== 'object') return defaults();
      const clean = defaults();
      return {
        ...clean,
        ...raw,
        version: SAVE_VERSION,
        constellations: { ...clean.constellations, ...(raw.constellations || {}) },
        ownedMementos: Array.from(new Set(['none', ...(raw.ownedMementos || [])])),
        loadout: { ...clean.loadout, ...(raw.loadout || {}) },
        bosses: { ...(raw.bosses || {}) }
      };
    } catch (_) {
      return defaults();
    }
  }

  let save = loadSave();
  save.loadout.school = magicBook[save.loadout.school] ? +save.loadout.school : 1;
  save.loadout.skin = HimikoSkins.select(save.loadout.skin).id;
  let viewOrigin = 'title';
  let activeMenuTab = 'home';
  let run = freshRun();
  let titleHeroTimer = null;
  let titlePoseResetTimer = null;
  let titleExitFallbackTimer = null;
  let restoringCheckpoint = false;

  // Cada item do menu revela uma pose própria da Himiko. As imagens ficam
  // apenas no menu inicial; nenhuma delas interfere na cena de jogo.
  const titlePoseSources = Object.freeze({
    play: 'assets/menu/title-pose-play.png',
    training: 'assets/menu/title-pose-training.png',
    skins: 'assets/menu/title-pose-skins.png',
    nexus: 'assets/menu/title-pose-nexus.png',
    settings: 'assets/menu/title-pose-settings.png',
    exit: 'assets/menu/title-pose-exit.png'
  });

  function clearTitleHero() {
    globalThis.HimikoMenuPortrait?.unmount?.();
    if (!titleHeroTimer) return;
    clearInterval(titleHeroTimer);
    titleHeroTimer = null;
  }

  function freshRun() {
    return {
      started: false,
      closed: false,
      cheated: false,
      earned: 0,
      kills: 0,
      bosses: 0,
      perfectDreams: 0,
      seenBosses: new Set(),
      defeatedBosses: new Map(),
      perfectPhases: new Set(),
      summary: null
    };
  }

  function persist() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(save)); } catch (_) {}
  }

  const transientPlayerFields = new Set([
    'x', 'y', 'angle', 'moving', 'runTime', 'inv', 'hit', 'freeze', 'bullets',
    'dashGhost', 'lastDamageCause'
  ]);

  function checkpointPlayer() {
    const clean = {};
    for (const [key, value] of Object.entries(P)) {
      if (transientPlayerFields.has(key) || typeof value === 'function') continue;
      try {
        const copy = JSON.parse(JSON.stringify(value, (_, item) => {
          if (typeof item === 'function' || typeof item === 'undefined') return undefined;
          if (typeof item === 'number' && !Number.isFinite(item)) return 0;
          return item;
        }));
        if (copy !== undefined) clean[key] = copy;
      } catch (_) {}
    }
    return clean;
  }

  function checkpointRun() {
    return {
      difficulty: run.difficulty || P.gameDifficulty || BALANCE_CONFIG.defaultDifficultyProfile,
      earned: run.earned || 0,
      kills: run.kills || 0,
      bosses: run.bosses || 0,
      perfectDreams: run.perfectDreams || 0,
      seenBosses: [...run.seenBosses],
      defeatedBosses: [...run.defeatedBosses],
      perfectPhases: [...run.perfectPhases]
    };
  }

  function clearRunCheckpoint() {
    try { localStorage.removeItem(RUN_CHECKPOINT_KEY); } catch (_) {}
  }

  function loadRunCheckpoint() {
    try {
      const raw = JSON.parse(localStorage.getItem(RUN_CHECKPOINT_KEY) || 'null');
      if (!raw || raw.version !== RUN_CHECKPOINT_VERSION || !raw.player || !raw.run) return null;
      let savedPhase = Math.max(1, Math.floor(Number(raw.phase) || 0));
      const classId = +(raw.player.school || raw.player.magic || raw.player.spell || 0);
      if (!savedPhase || !magicBook[classId] || !(raw.player.cards && typeof raw.player.cards === 'object')) return null;
      // Pre-migration checkpoints had twenty phases per boss. Keep the build
      // and completed bosses; compact only phase addresses, once on load.
      const oldLength=Number(raw.cycleLength)||20;
      if(oldLength!==BALANCE_CONFIG.cycleLength){
        const map=p=>p>0?Math.max(1,Math.ceil(p*BALANCE_CONFIG.cycleLength/oldLength)):p;
        savedPhase=map(savedPhase);
        for(const name of Object.keys(raw.player))if(/Phase$/.test(name)&&Number.isFinite(raw.player[name]))raw.player[name]=map(raw.player[name]);
        if(Array.isArray(raw.run.perfectPhases))raw.run.perfectPhases=[...new Set(raw.run.perfectPhases.map(map))];
      }
      return { ...raw, phase: savedPhase, classId, cycleLength:BALANCE_CONFIG.cycleLength };
    } catch (_) {
      return null;
    }
  }

  function saveRunCheckpoint() {
    if (!run.started || run.closed || run.cheated || restoringCheckpoint || state !== 'play') return false;
    const checkpoint = {
      version: RUN_CHECKPOINT_VERSION,
      cycleLength: BALANCE_CONFIG.cycleLength,
      savedAt: Date.now(),
      phase: Math.max(1, phase | 0),
      player: checkpointPlayer(),
      run: checkpointRun()
    };
    try {
      localStorage.setItem(RUN_CHECKPOINT_KEY, JSON.stringify(checkpoint));
      return true;
    } catch (_) {
      return false;
    }
  }

  function esc(value) {
    return String(value).replace(/[&<>'"]/g, char => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
    })[char]);
  }

  const constellationDefs = [
    {
      id: 'resolve', icon: '♥', name: 'FIO DA RESOLUÇÃO', max: 3,
      prices: [8, 18, 35], effect: rank => `Himiko inicia cada run com +${rank * 4} de vida máxima.`,
      hint: '+4 de vida máxima por grau.'
    },
    {
      id: 'cache', icon: '✦', name: 'CACHE DE FRAGMENTOS', max: 3,
      prices: [10, 22, 42], effect: rank => `Cada run começa com ${rank * 2} fragmentos.`,
      hint: '+2 fragmentos iniciais por grau.'
    },
    {
      id: 'pursuit', icon: '»', name: 'PASSOS RECORDADOS', max: 3,
      prices: [12, 26, 48], effect: rank => `Velocidade inicial +${rank * 1.5}%.`,
      hint: '+1,5% de velocidade por grau.'
    },
    {
      id: 'dream', icon: '◇', name: 'ECO DO SONHO', max: 3,
      prices: [15, 32, 58], effect: rank => `Fases bônus recebem +${(rank * .5).toFixed(1)}s.`,
      hint: '+0,5 segundo na caçada por grau.'
    },
    {
      id: 'fate', icon: '◈', name: 'DADO PARTIDO', max: 1,
      prices: [70], effect: rank => rank ? 'Começa cada run com 1 rerrolagem de D20.' : 'Ainda adormecido.',
      hint: 'Uma rerrolagem inicial. Grau único.'
    }
  ];

  const uniqueBossCount = () => Object.values(save.bosses).filter(record => record.kills > 0).length;
  const mementoDefs = [
    { id: 'none', icon: '·', name: 'SEM MEMENTO', price: 0, req: () => true, reqText: 'Sempre disponível.', desc: 'A run começa sem vantagem ou sacrifício.' },
    { id: 'moon', icon: '◒', name: 'FIO LUNAR', price: 14, req: () => save.bestPhase >= 5, reqText: 'Alcance a fase 5.', desc: '+12 vida e 1 escudo inicial.' },
    { id: 'glass', icon: '◆', name: 'CORAÇÃO DE VIDRO', price: 32, req: () => (save.bossesDefeated >= 1 || save.bestPhase >= 20), reqText: 'Derrote o primeiro boss.', desc: '+12% dano e contato, mas -12% vida máxima.' },
    { id: 'battery', icon: '∞', name: 'BATERIA PROIBIDA', price: 42, req: () => save.bossesDefeated >= 2, reqText: 'Derrote 2 bosses.', desc: '+20 mana e +10% poder mágico, mas -4% velocidade.' },
    { id: 'feather', icon: '⌁', name: 'PENA DO SONHO', price: 38, req: () => save.perfectDreams >= 1, reqText: 'Conclua 1 caçada perfeita.', desc: '+10% velocidade e dash mais rápido, mas -15% contato.' },
    { id: 'prism', icon: '△', name: 'PRISMA PERFURADO', price: 55, req: () => uniqueBossCount() >= 3, reqText: 'Derrote 3 bosses diferentes.', desc: '+1 perfuração; tiros causam -5% dano.' },
    { id: 'seraph', icon: '♜', name: 'NÚCLEO SERAFIM', price: 75, req: () => save.bestPhase >= 80, reqText: 'Alcance a fase 80.', desc: 'Começa com um drone; Himiko causa -5% dano de tiro.' }
  ];

  function rankMarks(rank, max) {
    return `<span class="meta-rank">${'◆'.repeat(rank)}${'◇'.repeat(max - rank)}</span>`;
  }

  function metaHeader() {
    return `<div class="meta-topline">
      <span class="meta-chip">MEMÓRIAS <strong>${save.memories}</strong></span>
      <span class="meta-chip">MELHOR FASE <strong>${save.bestPhase}</strong></span>
      <span class="meta-chip">RUNS <strong>${save.runs}</strong></span>
      <span class="meta-chip">BOSSES <strong>${save.bossesDefeated}</strong></span>
    </div>`;
  }

  function menuTabs() {
    const tab = (id, label) => `<button class="meta-nav-btn ${activeMenuTab === id ? 'active' : ''}" onclick="HimikoMeta.openMenu('${id}')">${label}</button>`;
    return `<div class="meta-nav">
      ${tab('home', 'INÍCIO')}${tab('skins', 'SKINS')}${tab('schools', 'CLASSES')}${tab('grimoire', 'GRIMÓRIO')}
      <button class="meta-nav-btn" onclick="HimikoMeta.openLegacy('title')">LEGADO</button>
      <button class="meta-nav-btn" onclick="HimikoMeta.openBossArchive('title')">BOSSES</button>
    </div>`;
  }

  function menuShell(content, className = '') {
    if (className.includes('menu-home')) {
      const crtClass = globalThis.HimikoSettings?.get?.().crtMenu === false ? ' crt-off' : '';
      return `<div class="title-menu-scene ${className}${crtClass}">
      <video class="title-menu-video" autoplay muted loop playsinline preload="auto" aria-hidden="true"><source src="assets/menu/himiko-title-loop.mp4" type="video/mp4"></video>
      <canvas class="title-menu-portrait" data-menu-portrait width="1672" height="941" tabindex="0" role="button" aria-label="Interagir com Himiko"></canvas>
      <img class="title-menu-pose" data-title-pose-image alt="" aria-hidden="true">
      <div class="title-crt-overlay" aria-hidden="true"></div><div class="title-menu-vignette" aria-hidden="true"></div><p class="title-portrait-speech" data-portrait-speech role="status" aria-live="polite" hidden></p><div class="title-portrait-controls" aria-label="Artes da Himiko"><button type="button" onclick="HimikoMenuPortrait.cycle(-1)" aria-label="Arte anterior">‹</button><span data-portrait-label>Comunicação</span><button type="button" onclick="HimikoMenuPortrait.cycle(1)" aria-label="Próxima arte">›</button></div>${content}</div>`;
    }
    return `<div class="title-menu-scene ${className}"><div class="title-city-noise" aria-hidden="true"></div><div class="panel meta-panel main-menu-panel">
      <div class="main-menu-header"><div><h1 class="logo">HIMIKO</h1><p class="sub">SERAPH'S LAST STAND</p></div>${metaHeader()}</div>
      <button class="menu-return" onclick="HimikoMeta.openMenu('home')">← MENU PRINCIPAL</button>
      <div class="main-menu-content">${content}</div>
    </div></div>`;
  }

  function skinCanvas(id, selected = false) {
    return `<div class="skin-preview ${selected ? 'selected' : ''}"><canvas width="300" height="308" data-skin-preview="${esc(id)}"></canvas></div>`;
  }

  function paintSkinPreviews() {
    if (!O.querySelectorAll) return;
    for (const canvas of O.querySelectorAll('[data-skin-preview]')) {
      const skin = HimikoSkins.get(canvas.dataset.skinPreview);
      const frame = skin.animation.assets.idle;
      const image = new Image();
      const paint = () => {
        if (!image.naturalWidth || !canvas.getContext) return;
        const context = canvas.getContext('2d');
        const sw = Math.round(frame.width / frame.cols), sh = Math.round(frame.height / frame.rows);
        // A prévia usa exatamente duas vezes a escala lógica do jogo. Assim,
        // folhas com células largas para cajado/cabelo não encolhem a personagem.
        const gameScale = Math.min(frame.boxW / sw, frame.boxH / sh);
        const scale = Math.min(2 * gameScale, (canvas.width - 8) / sw, (canvas.height - 8) / sh);
        const dw = Math.round(sw * scale), dh = Math.round(sh * scale);
        context.imageSmoothingEnabled = false;
        context.clearRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, sw, sh, Math.round((canvas.width - dw) / 2), canvas.height - dh - 4, dw, dh);
      };
      image.onload = paint;
      image.src = frame.src;
      if (image.complete) paint();
    }
  }

  function paintTitleHero() {
    clearTitleHero();
    const canvas = O.querySelector?.('[data-title-hero]');
    if (!canvas?.getContext) return;
    const skin = HimikoSkins.get('neon_v2');
    const frame = skin.animation.assets.idle;
    const image = new Image();
    let tick = 0;
    const paint = () => {
      if (!image.naturalWidth) return;
      const context = canvas.getContext('2d');
      const sw = Math.round(frame.width / frame.cols), sh = Math.round(frame.height / frame.rows);
      const index = tick++ % frame.frames, col = index % frame.cols, row = Math.floor(index / frame.cols);
      const scale = Math.min(1.62, canvas.width / sw * 1.12, canvas.height / sh);
      const dw = Math.round(sw * scale), dh = Math.round(sh * scale);
      const dx = Math.round((canvas.width - dw) / 2), dy = Math.round(canvas.height - frame.ground * scale);
      context.imageSmoothingEnabled = false;
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.globalAlpha = .18;
      context.globalCompositeOperation = 'screen';
      context.drawImage(image, col * sw, row * sh, sw, sh, dx - 8, dy + 2, dw, dh);
      context.globalAlpha = 1;
      context.globalCompositeOperation = 'source-over';
      context.drawImage(image, col * sw, row * sh, sw, sh, dx, dy, dw, dh);
    };
    image.onload = () => { paint(); titleHeroTimer = setInterval(paint, 170); };
    image.src = frame.src;
    if (image.complete) image.onload();
  }

  function titleHome() {
    const action = (label, command, index, note = '', pose = '') => `<button class="title-main-action" style="--action-index:${index}" data-title-pose="${pose}" onmouseenter="HimikoMeta.menuHover(this)" onmouseleave="HimikoMeta.clearMenuPose()" onfocus="HimikoMeta.menuHover(this)" onblur="HimikoMeta.clearMenuPose()" onclick="${command}"><span class="title-action-index">0${index}</span><span>${label}</span>${note ? `<small>${note}</small>` : ''}</button>`;
    const checkpoint = loadRunCheckpoint();
    const offset = checkpoint ? 1 : 0;
    return `<main class="title-minimal-menu" aria-label="Menu principal de Himiko">
      <header class="title-minimal-brand"><p>AZARATH // LINK EMERGENCIAL</p><h1>HIMIKO</h1><strong>SERAPH'S LAST STAND</strong></header>
      <p class="title-minimal-mission">PROTEJA A ÚLTIMA TELA</p>
      <nav class="title-main-actions" aria-label="Ações principais">
        ${checkpoint ? action('CONTINUAR', 'HimikoMeta.resumeRun()', 1, `FASE ${checkpoint.phase}`, 'play') : ''}
        ${action('JOGAR', 'HimikoMeta.startSelectedRun()', 1 + offset, '', 'play')}
        ${action('TREINO', 'HimikoMeta.openTraining()', 2 + offset, '', 'training')}
        ${action('COLEÇÃO', "HimikoMeta.openMenu('nexus')", 3 + offset, '', 'nexus')}
        ${action('CONFIGURAÇÕES', 'HimikoSettings.open()', 4 + offset, '', 'settings')}
        ${action('SAIR', 'HimikoMeta.exitGame()', 5 + offset, '', 'exit')}
      </nav>
      <footer class="title-minimal-footer">MEMÓRIAS ${save.memories} · MELHOR FASE ${save.bestPhase}</footer>
    </main>`;
  }

  function titleNexus() {
    return `<div class="menu-section-head"><div><p class="sub gold">COLEÇÃO</p><h2>SEU PROGRESSO</h2></div><p>Melhorias e descobertas.</p></div>
      <div class="meta-grid nexus-grid">
        <button class="meta-card" onclick="HimikoMeta.openLegacy('title')"><div class="meta-icon">◈</div><h2>LEGADO</h2><p>Melhorias permanentes.</p><small>ENTRE RUNS</small></button>
        <button class="meta-card" onclick="HimikoMeta.openMenu('grimoire')"><div class="meta-icon">✦</div><h2>GRIMÓRIO</h2><p>Cartas e evoluções.</p><small>CARTAS</small></button>
        <button class="meta-card" onclick="HimikoMeta.openBossArchive('title')"><div class="meta-icon">♛</div><h2>BOSSES</h2><p>Vírus encontrados.</p><small>INIMIGOS</small></button>
        <button class="meta-card" onclick="HimikoPlaytest.open()"><div class="meta-icon">⌁</div><h2>HISTÓRICO</h2><p>Suas partidas.</p><small>DADOS LOCAIS</small></button>
      </div>`;
  }

  function titleSkins() {
    return `<div class="menu-section-head"><div><p class="sub gold">APARÊNCIAS</p><h2>ESCOLHA SUA HIMIKO</h2></div><p>Só muda o visual.</p></div>
      <div class="skin-grid">${HimikoSkins.list().map(skin => {
        const selected = skin.id === save.loadout.skin;
        return `<button class="skin-card ${selected ? 'equipped' : ''}" onclick="HimikoMeta.selectSkin('${skin.id}')" aria-pressed="${selected}">
          ${skinCanvas(skin.id, selected)}<span class="skin-status">${selected ? '✓ EM USO' : 'SELECIONAR'}</span>
          <h2 style="color:${skin.accent}">${skin.name}</h2><small>${skin.subtitle}</small><p>${skin.description}</p>
        </button>`;
      }).join('')}</div>`;
  }

  function titleSchools() {
    return `<div class="menu-section-head"><div><p class="sub gold">ESCOLAS</p><h2>ESCOLHA SEU ESTILO</h2></div><p>Gire, compare e confirme.</p></div>${HimikoSchoolCarousel.markup('loadout', save.loadout.school)}`;
  }

  function difficultyMathLine(id) {
    return { stable:'MAIS MARGEM PARA ERRAR', standard:'BUILD E ESQUIVA OBRIGATÓRIAS', overload:'MENOS TEMPO PARA REAGIR', collapse:'PRESSÃO MÁXIMA' }[id] || 'PRESSÃO MODERADA';
  }

  function difficultySelection() {
    const profiles = Object.values(BALANCE_CONFIG.difficultyProfiles);
    return `<div class="menu-section-head difficulty-head"><div><p class="sub cyan">NOVA PARTIDA</p><h2>ESCOLHA A DIFICULDADE</h2></div><p>Comece do seu jeito.</p></div>
      <div class="difficulty-grid">${profiles.map(profile => {
        const math = BALANCE_CONFIG.difficultyProfileMath(profile.id);
        return `<button class="difficulty-card" style="--difficulty-color:${profile.color}" onclick="HimikoMeta.selectDifficulty('${profile.id}')">
          <span class="difficulty-rank">NÍVEL ${profile.rank + 2}/4</span><span class="difficulty-symbol">${['◇', '◈', '✦', '⚠'][profile.rank + 1]}</span>
          <h2>${profile.name}</h2><p>${profile.description}</p>
          <strong>${difficultyMathLine(profile.id)}</strong>
        </button>`;
      }).join('')}</div>
      <div class="training-actions difficulty-actions"><button class="btn danger-quiet" onclick="HimikoMeta.cancelDifficultySelection()">VOLTAR AO MENU</button></div>`;
  }

  function titleGrimoire() {
    return `<div class="menu-section-head"><div><p class="sub gold">GRIMÓRIO</p><h2>${cards.length} CARTAS</h2></div><p>Junte 5 para evoluir uma carta.</p></div>
      <div class="grimoire-grid">${cards.map(card => {
        const special = specialCardKeys.has(card[3]), presentation = globalThis.HimikoCardPresentation,
          family = presentation?.familyFor(card) || { name: special ? 'ESPECIAL' : 'ARCANO', color: special ? '#ffd45c' : '#b58aff' },
          effect = presentation?.copyFor(card)?.effect || card[2].replace(/\s*D20:.*$/i, '');
        return `<article class="grimoire-card ${special ? 'rare' : ''}" style="--card-color:${family.color}"><div class="grimoire-icon"><span>${card[1]}</span></div><div><span class="grimoire-family">${family.name}</span><h2>${card[0]}</h2>
          ${special ? '<span class="rare-tag">ESPECIAL · RARA</span>' : ''}<p>${effect}</p>
          <small><b>DESPERTAR</b><br>${uniqueAwakeningText[card[3]] || 'Poder singular ainda não registrado.'}</small></div></article>`;
      }).join('')}</div>`;
  }

  function showTitle(tab = 'home') {
    clearTitleHero();
    viewOrigin = 'title';
    activeMenuTab = ['home', 'skins', 'schools', 'grimoire', 'nexus'].includes(tab) ? tab : 'home';
    state = 'meta';
    paused = false;
    inspectGrimoire = false;
    if (titlePoseResetTimer) clearTimeout(titlePoseResetTimer);
    if (titleExitFallbackTimer) clearTimeout(titleExitFallbackTimer);
    titlePoseResetTimer = null;
    titleExitFallbackTimer = null;
    O.style.display = 'flex';
    const content = activeMenuTab === 'skins' ? titleSkins() : activeMenuTab === 'schools' ? titleSchools() : activeMenuTab === 'grimoire' ? titleGrimoire() : activeMenuTab === 'nexus' ? titleNexus() : titleHome();
    O.innerHTML = menuShell(content, `menu-${activeMenuTab}`);
    paintSkinPreviews();
    if (activeMenuTab === 'home') globalThis.HimikoMenuPortrait?.mount?.(O.querySelector?.('.title-menu-scene.menu-home'));
  }

  function openMenu(tab = 'home') { showTitle(tab); }

  function selectSkin(id) {
    const skin = HimikoSkins.select(id);
    save.loadout.skin = skin.id;
    persist();
    sfx('card');
    showTitle('skins');
  }

  function selectSchool(id) {
    id = +id;
    if (!magicBook[id]) return;
    save.loadout.school = id;
    persist();
    sfx('spell', .08);
    showTitle('schools');
  }

  function startSelectedRun(confirmed = false) {
    if (!confirmed && loadRunCheckpoint()) {
      O.innerHTML = `<div class="panel pause-panel"><h1>COMEÇAR DE NOVO?</h1><p class="reward">Existe uma partida salva. Ela será substituída ao confirmar sua classe.</p><div class="shop"><button class="btn" onclick="HimikoMeta.startSelectedRun(true)">NOVA PARTIDA</button><button class="btn" onclick="HimikoMeta.showTitle()">VOLTAR</button></div></div>`;
      return;
    }
    clearTitleHero();
    showDifficultySelection();
  }

  function showDifficultySelection() {
    clearTitleHero();
    activeMenuTab = 'difficulty';
    state = 'start';
    O.style.display = 'flex';
    O.innerHTML = menuShell(difficultySelection(), 'menu-difficulty');
  }

  function cancelDifficultySelection() {
    showTitle('home');
  }

  function backFromMenu() {
    if (state === 'start' && activeMenuTab === 'classes') { showDifficultySelection(); return true; }
    if (state === 'start' && activeMenuTab === 'difficulty') { showTitle(); return true; }
    if (state === 'meta') { closeView(); return true; }
    return false;
  }

  function selectDifficulty(id) {
    const profile = BALANCE_CONFIG.difficultyProfile(id);
    try { initAudio(); sfx('dice', .04); } catch (_) {}
    globalThis.HimikoMeta.beginRun(profile.id);
  }

  function openTraining() {
    clearTitleHero();
    globalThis.HimikoTraining?.open?.();
  }

  function menuHover(button) {
    if (!button) return;
    showTitlePose(button);
    if (button.dataset.hovered === '1') return;
    button.dataset.hovered = '1';
    try { initAudio(); sfx('uiHover', -.03); } catch (_) {}
    setTimeout(() => { if (button?.dataset) delete button.dataset.hovered; }, 90);
  }

  function showTitlePose(button) {
    const pose = titlePoseSources[button?.dataset?.titlePose];
    const scene = O.querySelector?.('.title-menu-scene.menu-home');
    if (scene?.classList?.contains?.('title-portrait-ready')) {
      if (scene.dataset.exiting !== '1') globalThis.HimikoMenuPortrait?.setPose?.(button?.dataset?.titlePose);
      return;
    }
    const image = scene?.querySelector?.('[data-title-pose-image]');
    if (!pose || !scene || !image || scene.dataset.exiting === '1') return;
    if (titlePoseResetTimer) clearTimeout(titlePoseResetTimer);
    titlePoseResetTimer = null;
    if (image.dataset.pose !== pose) {
      image.dataset.pose = pose;
      image.src = pose;
    }
    scene.classList.add('title-pose-active');
  }

  function clearMenuPose() {
    // Keep the selected animated pose while the pointer travels to the character.
    if (O.querySelector?.('.title-portrait-ready')) return;
    if (titlePoseResetTimer) clearTimeout(titlePoseResetTimer);
    titlePoseResetTimer = setTimeout(() => {
      const scene = O.querySelector?.('.title-menu-scene.menu-home');
      if (!scene || scene.dataset.exiting === '1') return;
      if (scene.querySelector('.title-main-action:hover') || document.activeElement?.classList?.contains('title-main-action')) return;
      scene.classList.remove('title-pose-active');
    }, 115);
  }

  function closeGameWindow() {
    if (typeof globalThis.close === 'function') globalThis.close();
    else if (typeof window?.close === 'function') window.close();
  }

  function exitGame() {
    globalThis.HimikoMenuPortrait?.unmount?.();
    const scene = O.querySelector?.('.title-menu-scene.menu-home');
    if (!scene) {
      closeGameWindow();
      return;
    }
    if (scene.dataset.exiting === '1') return;
    try { initAudio(); sfx('secret', .08); } catch (_) {}
    scene.dataset.exiting = '1';
    scene.classList.add('title-exiting');
    if (titlePoseResetTimer) clearTimeout(titlePoseResetTimer);

    const exitVideo = document.createElement('video');
    exitVideo.className = 'title-exit-video';
    exitVideo.src = 'assets/menu/title-exit-shot.mp4';
    exitVideo.autoplay = true;
    exitVideo.playsInline = true;
    exitVideo.preload = 'auto';
    exitVideo.setAttribute('aria-label', 'Animação de saída');

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      if (titleExitFallbackTimer) clearTimeout(titleExitFallbackTimer);
      try { closeGameWindow(); } catch (_) {}
      // Browsers may refuse window.close. Never strand the player on a frozen video.
      setTimeout(() => {
        if (!scene.isConnected) return;
        exitVideo.pause();
        O.innerHTML = `<div class="panel pause-panel"><h1>ATÉ A PRÓXIMA</h1><p class="reward">Você pode fechar esta aba.</p><button class="btn" onclick="HimikoMeta.showTitle()">VOLTAR AO MENU</button></div>`;
      }, 200);
    };

    exitVideo.addEventListener('ended', finish, { once: true });
    exitVideo.addEventListener('error', () => setTimeout(finish, 450), { once: true });
    scene.append(exitVideo);
    const playAttempt = exitVideo.play();
    if (playAttempt?.catch) playAttempt.catch(() => {
      exitVideo.muted = true;
      exitVideo.play().catch(() => setTimeout(finish, 450));
    });
    titleExitFallbackTimer = setTimeout(finish, 12000);
  }

  function openLegacy(origin = 'title') {
    viewOrigin = origin;
    state = 'meta';
    O.style.display = 'flex';
    O.innerHTML = `<div class="panel meta-panel">
      <p class="sub gold">CONSTELAÇÃO DAS MEMÓRIAS</p>
      ${metaHeader()}
      <p class="reward">Aprimoramentos são pequenos e limitados. O poder principal continua vindo das decisões dentro da run.</p>
      <div class="meta-grid">${constellationDefs.map(node => {
        const rank = save.constellations[node.id] || 0;
        const full = rank >= node.max;
        const price = full ? 0 : node.prices[rank];
        const affordable = save.memories >= price;
        return `<button class="meta-card" ${full || !affordable ? 'disabled' : ''} onclick="HimikoMeta.buyConstellation('${node.id}')">
          <div class="meta-icon">${node.icon}</div><h2>${node.name}</h2>${rankMarks(rank, node.max)}
          <p>${node.effect(rank)}</p><small>${full ? 'COMPLETA' : `PRÓXIMO GRAU: ${node.hint}<br>CUSTO ${price} MEMÓRIAS`}</small>
        </button>`;
      }).join('')}</div>
      <div class="meta-section-title">MEMENTOS · EQUIPE APENAS UM</div>
      <div class="meta-grid">${mementoDefs.map(item => mementoCard(item)).join('')}</div>
      <div class="shop" style="margin-top:18px"><button class="btn" onclick="HimikoMeta.closeView()">VOLTAR</button></div>
    </div>`;
  }

  function mementoCard(item) {
    const owned = save.ownedMementos.includes(item.id);
    const equipped = save.equippedMemento === item.id;
    const available = item.req();
    const affordable = save.memories >= item.price;
    const disabled = !available || (!owned && !affordable);
    const action = owned ? `HimikoMeta.equipMemento('${item.id}')` : `HimikoMeta.buyMemento('${item.id}')`;
    const label = equipped ? 'EQUIPADO' : owned ? 'CLIQUE PARA EQUIPAR' : available ? `DESBLOQUEAR · ${item.price} MEMÓRIAS` : item.reqText;
    return `<button class="meta-card ${equipped ? 'equipped' : ''} ${available ? '' : 'locked'}" ${disabled || equipped ? 'disabled' : ''} onclick="${action}">
      <div class="meta-icon">${item.icon}</div><h2>${item.name}</h2><p>${item.desc}</p><small>${label}</small>
    </button>`;
  }

  function openBossArchive(origin = 'title') {
    viewOrigin = origin;
    state = 'meta';
    O.style.display = 'flex';
    O.innerHTML = `<div class="panel meta-panel">
      <p class="sub gold">ARQUIVO DA INFESTAÇÃO</p>
      ${metaHeader()}
      <p class="reward">Cada entidade reaparece em ciclos Ω mais perigosos. Registros de cheats não entram no arquivo.</p>
      <div class="meta-grid boss-codex">${bossPantheon.map((boss, index) => {
        const record = save.bosses[index] || {};
        const seen = !!record.seen;
        return `<div class="meta-card ${seen ? '' : 'locked'}">
          <div class="meta-icon" style="color:${seen ? boss.color : '#51495d'}">${seen ? bossGlyph(index) : '?'}</div>
          <h2>${seen ? boss.name : 'DADO CORROMPIDO'}</h2>
          <p>${seen ? `${boss.title}<br><br>ABATES ${record.kills || 0}<br>MELHOR Ω${record.bestAscension || 0}` : `ENCONTRE NO CICLO ${index + 1}.`}</p>
        </div>`;
      }).join('')}</div>
      <div class="shop" style="margin-top:18px"><button class="btn" onclick="HimikoMeta.closeView()">VOLTAR</button></div>
    </div>`;
  }

  function bossGlyph(index) {
    return ['♛', '≋', '▣', '◉', '⌇', '♞', '⬟', '♢', '∞', '█'][index] || '◆';
  }

  function buyConstellation(id) {
    const node = constellationDefs.find(item => item.id === id);
    if (!node) return;
    const rank = save.constellations[id] || 0;
    if (rank >= node.max) return;
    const price = node.prices[rank];
    if (save.memories < price) return;
    save.memories -= price;
    save.constellations[id] = rank + 1;
    persist();
    sfx('secret', .12);
    openLegacy(viewOrigin);
  }

  function buyMemento(id) {
    const item = mementoDefs.find(entry => entry.id === id);
    if (!item || !item.req() || save.ownedMementos.includes(id) || save.memories < item.price) return;
    save.memories -= item.price;
    save.ownedMementos.push(id);
    save.equippedMemento = id;
    persist();
    sfx('secret', .16);
    openLegacy(viewOrigin);
  }

  function equipMemento(id) {
    if (!save.ownedMementos.includes(id)) return;
    save.equippedMemento = id;
    persist();
    sfx('card');
    openLegacy(viewOrigin);
  }

  const baseMagicMenu = magicMenu;
  const baseChooseMagic = chooseMagic;

  function beginRun(difficultyId = BALANCE_CONFIG.defaultDifficultyProfile) {
    const profile = BALANCE_CONFIG.difficultyProfile(difficultyId);
    run = freshRun();
    run.difficulty = profile.id;
    P.gameDifficulty = profile.id;
    P.phaseDifficulty = BALANCE_CONFIG.phaseDifficulty(P.cyclesCleared || 0, phase, profile.id);
    if (globalThis.HimikoFragmentShop) globalThis.HimikoFragmentShop.resetRun();
    state = 'start';
    activeMenuTab = 'classes';
    baseMagicMenu();
  }

  function applyPermanentLoadout() {
    if (P.metaApplied) return;
    P.metaApplied = true;
    const ranks = save.constellations;
    P.maxHp += (ranks.resolve || 0) * 4;
    P.hp = P.maxHp;
    P.fragments += (ranks.cache || 0) * 2;
    P.speed *= 1 + (ranks.pursuit || 0) * .015;
    P.rerolls += ranks.fate || 0;
    P.metaBonusSeconds = (ranks.dream || 0) * .5;
    P.metaMagicPower = 1;

    switch (save.equippedMemento) {
      case 'moon':
        P.maxHp += 12; P.hp = P.maxHp; P.shield += 1;
        break;
      case 'glass':
        P.maxHp = Math.max(30, Math.floor(P.maxHp * .88)); P.hp = P.maxHp; P.damage *= 1.12; P.physical *= 1.12;
        break;
      case 'battery':
        P.maxMana += 20; P.mana = P.maxMana; P.metaMagicPower = 1.10; P.speed *= .96;
        break;
      case 'feather':
        P.speed *= 1.10; P.dashCd *= .86; P.physical *= .85;
        break;
      case 'prism':
        P.pierce += 1; P.damage *= .95;
        break;
      case 'seraph':
        P.drones.push({ d: .12, s: 1.1, c: 0 }); P.damage *= .95;
        break;
    }
  }

  chooseMagic = function (id) {
    id = +id;
    if (magicBook[id]) {
      /* A classe escolhida para a run vira também a seleção lembrada para o
         próximo acesso ao menu e para o campo de testes. */
      save.loadout.school = id;
      persist();
    }
    if (!run.started) {
      run.started = true;
      if (!restoringCheckpoint) {
        clearRunCheckpoint();
        save.runs++;
        persist();
      }
      const profile = BALANCE_CONFIG.difficultyProfile(run.difficulty);
      P.gameDifficulty = profile.id;
      P.phaseDifficulty = BALANCE_CONFIG.phaseDifficulty(P.cyclesCleared || 0, phase, profile.id);
      applyPermanentLoadout();
    }
    baseChooseMagic(id);
  };

  const baseSchoolPower = schoolSpellPower;
  schoolSpellPower = function () {
    return baseSchoolPower() * (P.metaMagicPower || 1);
  };

  const baseStartBonus = startBonus;
  startBonus = function () {
    baseStartBonus();
    const extra = P.metaBonusSeconds || 0;
    if (extra) {
      P.bonusTimer += extra;
      if (bonusRun) bonusRun.totalTime = P.bonusTimer;
    }
  };

  const baseKill = kill;
  kill = function (enemy) {
    const valid = !enemy.dead;
    const boss = !!enemy.boss;
    const identity = enemy.bossIdentity;
    const ascension = enemy.bossAscension || 0;
    baseKill(enemy);
    if (!valid || !enemy.dead || !run.started) return;
    run.kills++;
    if (boss && !run.cheated) {
      run.bosses++;
      run.earned += 8 + ascension * 2;
      const previous = run.defeatedBosses.get(identity) || { kills: 0, bestAscension: 0 };
      previous.kills++;
      previous.bestAscension = Math.max(previous.bestAscension, ascension);
      run.defeatedBosses.set(identity, previous);
    }
  };

  const baseSpawnWave = spawnWave;
  spawnWave = function () {
    baseSpawnWave();
    if (!run.started || run.cheated) return;
    save.bestPhase = Math.max(save.bestPhase, phase);
    const boss = enemies.find(enemy => enemy.boss);
    if (boss) run.seenBosses.add(boss.bossIdentity);
    saveRunCheckpoint();
  };

  const baseFinishBonus = finishBonus;
  finishBonus = function () {
    const perfect = P.bonus && bonusCrystals.length === 0;
    const currentPhase = phase;
    baseFinishBonus();
    if (perfect && run.started && !run.cheated && !run.perfectPhases.has(currentPhase)) {
      run.perfectPhases.add(currentPhase);
      run.perfectDreams++;
      run.earned += 3;
    }
  };

  function commitRun() {
    if (run.closed) return run.summary;
    run.closed = true;
    clearRunCheckpoint();
    const phaseReward = run.cheated ? 0 : Math.floor(Math.max(0, phase - 1) / 2);
    if (!run.cheated) run.earned += phaseReward;

    if (!run.cheated) {
      save.memories += run.earned;
      save.lifetimeMemories += run.earned;
      save.bestPhase = Math.max(save.bestPhase, phase);
      save.totalKills += run.kills;
      save.bossesDefeated += run.bosses;
      save.perfectDreams += run.perfectDreams;
      for (const identity of run.seenBosses) {
        const old = save.bosses[identity] || { seen: false, kills: 0, bestAscension: 0 };
        old.seen = true;
        save.bosses[identity] = old;
      }
      for (const [identity, gained] of run.defeatedBosses) {
        const old = save.bosses[identity] || { seen: true, kills: 0, bestAscension: 0 };
        old.seen = true;
        old.kills += gained.kills;
        old.bestAscension = Math.max(old.bestAscension || 0, gained.bestAscension);
        save.bosses[identity] = old;
      }
      persist();
    }

    run.summary = {
      phase,
      earned: run.cheated ? 0 : run.earned,
      kills: run.kills,
      bosses: run.bosses,
      perfectDreams: run.perfectDreams,
      cheated: run.cheated
    };
    return run.summary;
  }

  function showDeathSummary(commit = true) {
    const summary = commit ? commitRun() : run.summary;
    if (!summary) return;
    viewOrigin = 'death';
    state = 'dead';
    O.style.display = 'flex';
    const damageCause = P.lastDamageCause?.label ? `<p class="sub death-cause">CAUSA · ${P.lastDamageCause.label}</p>` : '';
    const advice = typeof feedbackDeathAdvice==='function' ? feedbackDeathAdvice() : '';
    O.innerHTML = `<div class="panel meta-panel">
      <p class="sub ${summary.cheated ? '' : 'gold'}">${summary.cheated ? 'RUN DE DESENVOLVEDOR' : 'AS MEMÓRIAS RETORNAM'}</p>
      <h1 class="logo">FIM DO RITUAL</h1>
      <p class="reward">HIMIKO ALCANÇOU A FASE ${summary.phase}</p>
      ${damageCause}
      ${advice ? `<p class="reward death-advice">PRÓXIMA TENTATIVA · ${advice}</p>` : ''}
      <div class="bonus-summary">
        <div class="bonus-stat">ABATES<br><span class="gold">${summary.kills}</span></div>
        <div class="bonus-stat">BOSSES<br><span class="gold">${summary.bosses}</span></div>
        <div class="bonus-stat">SONHOS<br><span class="gold">${summary.perfectDreams}</span></div>
        <div class="bonus-stat">MEMÓRIAS<br><span class="gold">+${summary.earned}</span></div>
      </div>
      <p class="reward">${summary.cheated ? 'Cheats foram usados; esta run não alterou o progresso permanente.' : `SALDO PERMANENTE: <span class="gold">${save.memories}</span>`}</p>
      <div class="shop">
        <button class="btn" onclick="location.reload()">NOVA RUN</button>
        <button class="btn" onclick="HimikoMeta.openLegacy('death')">INVESTIR MEMÓRIAS</button>
        <button class="btn" onclick="HimikoMeta.openBossArchive('death')">ARQUIVO DE BOSSES</button>
      </div>
    </div>`;
  }

  const baseHurt = hurt;
  hurt = function (damage) {
    const wasClosed = run.closed;
    baseHurt(damage);
    if (!wasClosed && run.started && state === 'dead') showDeathSummary(true);
  };

  const baseDevAction = devAction;
  devAction = function (action) {
    if (run.started) { run.cheated = true; clearRunCheckpoint(); }
    baseDevAction(action);
  };

  function resumeRun() {
    const checkpoint = loadRunCheckpoint();
    if (!checkpoint) { clearRunCheckpoint(); showTitle('home'); return false; }
    try {
      restoringCheckpoint = true;
      run = freshRun();
      Object.assign(run, {
        started: false,
        difficulty: checkpoint.run.difficulty,
        earned: checkpoint.run.earned || 0,
        kills: checkpoint.run.kills || 0,
        bosses: checkpoint.run.bosses || 0,
        perfectDreams: checkpoint.run.perfectDreams || 0,
        seenBosses: new Set(checkpoint.run.seenBosses || []),
        defeatedBosses: new Map(checkpoint.run.defeatedBosses || []),
        perfectPhases: new Set(checkpoint.run.perfectPhases || [])
      });
      /* Evita a abertura cinematográfica da fase 1. A seleção percorre todas
         as camadas da classe para reinicializar seus módulos; logo depois a
         build salva substitui os valores iniciais e a fase real é recriada. */
      phase = Math.max(2, checkpoint.phase);
      state = 'start';
      chooseMagic(checkpoint.classId);
      phase = checkpoint.phase;
      Object.assign(P, checkpoint.player);
      P.x = 480; P.y = 270; P.angle = 0; P.moving = false; P.runTime = 0;
      P.inv = 1.1; P.hit = 0; P.freeze = 0; P.bullets = []; P.dashGhost = false;
      enemies = []; enemyBullets = []; traps = []; fragments = []; meteors = []; particles = [];
      if (typeof enemyQueue !== 'undefined') enemyQueue = [];
      paused = false; inspectGrimoire = false; state = 'play'; O.style.display = 'none';
      restoringCheckpoint = false;
      spawnWave();
      notice = `RUN RETOMADA · FASE ${phase}`;
      setTimeout(() => { if (state === 'play' && notice.startsWith('RUN RETOMADA')) notice = ''; }, 1800);
      return true;
    } catch (_) {
      restoringCheckpoint = false;
      clearRunCheckpoint();
      showTitle('home');
      return false;
    }
  }

  const basePausePanel = showPolishedPause;
  showPolishedPause = function () {
    basePausePanel();
    const shop = O.querySelector('.shop');
    if (!shop || shop.querySelector('[data-end-run]')) return;
    const button = document.createElement('button');
    button.className = 'btn';
    button.dataset.endRun = '1';
    button.textContent = 'ENCERRAR RUN';
    button.onclick = requestAbandonRun;
    shop.appendChild(button);
    if (loadRunCheckpoint()) {
      const suspend = document.createElement('button');
      suspend.className = 'btn';
      suspend.textContent = 'GUARDAR E SAIR';
      suspend.onclick = requestSuspendRun;
      shop.insertBefore(suspend, button);
    }
  };

  function requestSuspendRun() {
    const checkpoint = loadRunCheckpoint();
    if (!checkpoint) returnToPause();
    else O.innerHTML = `<div class="panel pause-panel"><h1>GUARDAR PARTIDA?</h1><p class="reward">Você voltará ao início da fase ${checkpoint.phase}, com a build salva naquele momento.</p><div class="shop"><button class="btn" onclick="HimikoMeta.showTitle()">GUARDAR E IR AO MENU</button><button class="btn" onclick="HimikoMeta.returnToPause()">VOLTAR À PAUSA</button></div></div>`;
  }

  function requestAbandonRun() {
    O.innerHTML = `<div class="panel"><p class="sub gold">ENCERRAR ESTA RUN?</p><p class="reward">O progresso desta tentativa será convertido em Memórias.<br>Esta ação não pode ser desfeita.</p><div class="shop"><button class="btn" onclick="HimikoMeta.abandonRun()">ENCERRAR E GUARDAR</button><button class="btn" onclick="HimikoMeta.returnToPause()">CONTINUAR JOGANDO</button></div></div>`;
  }

  function abandonRun() {
    paused = false;
    P.hp = 0;
    state = 'dead';
    showDeathSummary(true);
  }

  function returnToPause() {
    paused = true;
    showPolishedPause();
  }

  function closeView() {
    if (viewOrigin === 'death') showDeathSummary(false);
    else showTitle();
  }

  function confirmReset() {
    O.innerHTML = `<div class="panel"><p class="sub">APAGAR TODAS AS MEMÓRIAS?</p><p class="reward">Constelações, Mementos, recordes e o Arquivo de Bosses voltarão ao início.</p><div class="shop"><button class="btn" onclick="HimikoMeta.resetSave()">SIM, APAGAR</button><button class="btn" onclick="HimikoMeta.showTitle()">CANCELAR</button></div></div>`;
  }

  function resetSave() {
    const loadout = { ...save.loadout };
    save = defaults();
    clearRunCheckpoint();
    save.loadout = loadout;
    HimikoSkins.select(loadout.skin);
    persist();
    sfx('hit');
    showTitle();
  }

  globalThis.HimikoMeta = {
    beginRun,
    startSelectedRun,
    selectDifficulty,
    cancelDifficultySelection,
    backFromMenu,
    openTraining,
    menuHover,
    clearMenuPose,
    exitGame,
    openMenu,
    selectSkin,
    selectSchool,
    openLegacy,
    openBossArchive,
    buyConstellation,
    buyMemento,
    equipMemento,
    closeView,
    confirmReset,
    resetSave,
    showTitle,
    abandonRun,
    returnToPause,
    requestSuspendRun,
    resumeRun,
    clearRunCheckpoint,
    hasRunCheckpoint: () => Boolean(loadRunCheckpoint()),
    getRunCheckpoint: () => loadRunCheckpoint(),
    getSave: () => JSON.parse(JSON.stringify(save)),
    getLoadout: () => ({ ...save.loadout }),
    getRun: () => ({ ...run, seenBosses: [...run.seenBosses], defeatedBosses: [...run.defeatedBosses] })
  };

  showTitle();
})();
