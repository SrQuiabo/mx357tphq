/* Campo de Testes: sandbox holografico isolado da progressao da run. */
(() => {
  'use strict';

  const VERSION = '1.2.0-class-playtest';
  const MANUAL_LIMIT = 10;
  const LEVEL_LIMIT = 200;
  const BOUNDS = Object.freeze({ left: 66, top: 86, right: 894, bottom: 492 });
  const FLOOR = Object.freeze([
    Object.freeze([BOUNDS.left, BOUNDS.top]), Object.freeze([BOUNDS.right, BOUNDS.top]),
    Object.freeze([BOUNDS.right, BOUNDS.bottom]), Object.freeze([BOUNDS.left, BOUNDS.bottom])
  ]);
  const TARGETS = Object.freeze([
    ['horde', 'HORDA COERENTE', 'O diretor monta a mesma infestacao que existiria nesse nivel.'],
    ['duelist', 'DUELISTA', 'Pressao equilibrada de contato e projeteis.'],
    ['assassin', 'ASSASSINO', 'Movimento veloz e dano fisico elevado.'],
    ['sentinel', 'SENTINELA', 'Movimento erratico e armadilhas.'],
    ['tank', 'TANQUE', 'Blindagem, contato pesado e projetil perseguidor.'],
    ['sniper', 'SNIPER', 'Tiro anunciado de alto dano e reposicionamento.'],
    ['ddos', 'NO DDoS', 'Muralhas periodicas de pacotes.'],
    ['threadlock', 'THREADLOCK', 'Trava mobilidade e amplifica o dano recebido.'],
    ['boss', 'BOSS DO CICLO', 'Chefe correspondente ao ciclo selecionado.']
  ]);

  const lab = {
    open: false, active: false, complete: false, prepared: false,
    mode: 'manual', level: 10, target: 'duelist', cardsApplied: [],
    startedAt: 0, elapsed: 0, totalDamage: 0, damageTaken: 0, kills: 0,
    attacks: 0, projectiles: 0, magicCasts: 0, dashes: 0, resourceActivations: 0,
    resourceReadySeconds: 0, resourceCombatSeconds: 0, resourceIntegral: 0,
    outcome: '', scenarioSerial: 0
  };
  let resourceWasReady = false;
  let lastDashCompleted = 0;

  const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  const clampLevel = value => Math.max(1, Math.min(LEVEL_LIMIT, Math.floor(Number(value) || 1)));
  const cardIsSpecial = card => specialCardKeys.has(card[3]);
  const targetDefinition = () => TARGETS.find(target => target[0] === lab.target) || TARGETS[1];
  const totalThreats = () => enemies.length + (Array.isArray(enemyQueue) ? enemyQueue.length : 0);
  const formatNumber = value => Math.round(value).toLocaleString('pt-BR');
  const anaglyphEnabled = () => globalThis.HimikoSettings?.get?.().anaglyph !== false;
  /* Passagem compartilhada pelo holograma da Himiko, dos companheiros e dos
     bosses. Ela precisa existir fora dos blocos condicionais: a Rootkit é
     desenhada depois da inicialização do Ursine e antes disso ela tentava usar
     uma função local que não existia. */
  const hologramPass = (paint, offset, filter, alpha) => {
    /* O gato é desenhado dentro do passe da Himiko. Este marcador permite que
       o familiar permaneça limpo no campo de testes até uma carta de ajuda
       ser liberada, sem desligar o holograma dos demais personagens. */
    const previousPass = globalThis.__himikoTrainingAnaglyphPass;
    globalThis.__himikoTrainingAnaglyphPass = true;
    try {
      x.save(); x.translate(offset, 0); x.globalAlpha = alpha; x.globalCompositeOperation = 'screen'; x.filter = filter; paint(); x.restore();
    } finally {
      globalThis.__himikoTrainingAnaglyphPass = previousPass;
    }
  };

  function titleBlock(kicker, title, copy = '') {
    return `<div class="training-title"><div><p class="sub cyan">${kicker}</p><h1>${title}</h1></div>${copy ? `<p>${copy}</p>` : ''}</div>`;
  }

  function modeButton(id, label, copy) {
    return `<button class="training-mode ${lab.mode === id ? 'selected' : ''}" onclick="HimikoTraining.setMode('${id}')">
      <strong>${label}</strong><span>${copy}</span></button>`;
  }

  function targetButton(target) {
    const [id, name, copy] = target;
    return `<button class="training-target ${lab.target === id ? 'selected' : ''}" onclick="HimikoTraining.setTarget('${id}')">
      <strong>${name}</strong><span>${copy}</span></button>`;
  }

  function selectedSchoolCopy() {
    const id = +(globalThis.HimikoMeta?.getLoadout?.().school || 1);
    return `${magicBook[id]?.icon || '✦'} ${magicBook[id]?.name || 'NOVA ARCANA'}`;
  }

  function renderConfig() {
    lab.open = true; lab.active = false; state = 'training_setup'; paused = true;
    O.style.display = 'flex';
    O.innerHTML = `<div class="panel training-panel training-config">
      ${titleBlock('SIMULADOR PRE-RUN', 'CAMPO DE TESTES', 'Construa uma hipotese, materialize ameacas reais e teste sem alterar memorias, recordes ou recursos.')}
      <div class="training-status-row"><span>CLASSE <b>${escapeHtml(selectedSchoolCopy())}</b></span><span>PROGRESSO <b>ISOLADO</b></span><span>ARENA <b>HOLOGRAFICA</b></span></div>
      <section class="training-section"><h2>1 · MONTE A SIMULACAO</h2><div class="training-mode-grid">
        ${modeButton('manual', 'MONTAGEM MANUAL', `Escolha exatamente ${MANUAL_LIMIT} cartas, uma por vez. Cada carta comum recebe seu proprio D20.`)}
        ${modeButton('random', 'MEMORIA ALEATORIA', 'O nivel escolhido tambem define quantas cartas validas serao geradas automaticamente.')}
      </div></section>
      <section class="training-section training-level"><div><h2>2 · DEFINA O NIVEL</h2><p>Vida, dano, velocidade, blindagem e composicao usam o balanceamento verdadeiro desse ponto da run.</p></div>
        <label>LVL <input aria-label="Nivel da simulacao" type="number" min="1" max="${LEVEL_LIMIT}" value="${lab.level}" onchange="HimikoTraining.setLevel(this.value)"></label>
        <div class="training-level-note">${lab.mode === 'random' ? `<b>${lab.level} CARTAS</b> serao aplicadas` : `<b>${MANUAL_LIMIT} CARTAS</b> serao escolhidas`}</div>
      </section>
      <section class="training-section"><h2>3 · ESCOLHA O ALVO</h2><div class="training-target-grid">${TARGETS.map(targetButton).join('')}</div></section>
      <div class="training-actions">
        <button class="btn danger-quiet" onclick="HimikoTraining.exit()">VOLTAR AO MENU</button>
        <button class="btn training-primary" onclick="${lab.mode === 'manual' ? 'HimikoTraining.beginManual()' : 'HimikoTraining.launchRandom()'}">${lab.mode === 'manual' ? 'ESCOLHER AS 10 CARTAS' : `GERAR ${lab.level} CARTAS E MATERIALIZAR`}</button>
      </div>
    </div>`;
  }

  function cardEligibility(card) {
    const key = card[3], count = P.cards[card[0]] || 0;
    if (cardIsSpecial(card) && count >= 5) return 'PROTOCOLO JA COMPLETO';
    if ((key === 'cat_attack_unlock' || key === 'cat_support_unlock') && count >= 1) return 'PROTOCOLO JA LIBERADO';
    if (key === 'cat_attack' && !P.catAttackEnabled) return 'EXIGE ATAQUE DO GATO';
    if (key === 'cat_support' && !P.catSupportEnabled) return 'EXIGE GATO SUPORTE';
    return '';
  }

  function cardTile(card, index) {
    const special = cardIsSpecial(card), lock = cardEligibility(card), family = globalThis.HimikoCardPresentation?.familyFor?.(card);
    const color = special ? '#ffd56b' : family?.color || '#75e9ff';
    const presentation = globalThis.HimikoCardPresentation?.copyFor?.(card);
    const effect = presentation?.effect === 'Aprimora Himiko.' ? card[2] : (presentation?.effect || card[2]);
    return `<button class="training-card ${special ? 'special' : ''}" style="--training-card:${color}" ${lock ? 'disabled' : ''} onclick="HimikoTraining.takeCard(${index})">
      <span class="training-card-count">${P.cards[card[0]] || 0}</span><span class="training-card-icon">${card[1]}</span>
      <strong>${card[0]}</strong><small>${special ? 'ESPECIAL · SEM D20' : 'D20 AO ADQUIRIR'}</small>
      ${lock ? `<em>${lock}</em>` : ''}<span class="training-card-effect"><b>EFEITO</b>${escapeHtml(effect)}</span></button>`;
  }

  function renderManual() {
    state = 'training_setup'; paused = true; O.style.display = 'flex';
    const last = lab.cardsApplied.at(-1);
    O.innerHTML = `<div class="panel training-panel training-deck">
      ${titleBlock('MONTAGEM MANUAL', `CARTA ${Math.min(MANUAL_LIMIT, lab.cardsApplied.length + 1)} / ${MANUAL_LIMIT}`, 'As cartas usam os sistemas reais: copias despertam, especiais nao rolam D20 e dependencias continuam valendo.')}
      <div class="training-build-readout"><span>NIVEL <b>${lab.level}</b></span><span>ALVO <b>${targetDefinition()[1]}</b></span><span>SELECIONADAS <b>${lab.cardsApplied.length}/${MANUAL_LIMIT}</b></span></div>
      ${last ? `<div class="training-last-roll ${last.special ? 'special' : ''}"><span>${last.special ? 'PROTOCOLO FIXO' : `D20 ${last.die} · x${last.power}`}</span><strong>${last.name}</strong></div>` : '<div class="training-last-roll"><span>AGUARDANDO</span><strong>ESCOLHA A PRIMEIRA CARTA</strong></div>'}
      <div class="training-card-grid">${cards.map(cardTile).join('')}</div>
      <div class="training-actions"><button class="btn danger-quiet" onclick="HimikoTraining.exit()">CANCELAR TESTE</button>
        <button class="btn training-primary" ${lab.cardsApplied.length < MANUAL_LIMIT ? 'disabled' : ''} onclick="HimikoTraining.launch()">MATERIALIZAR ${targetDefinition()[1]}</button></div>
    </div>`;
  }

  function prepareBuild() {
    if (lab.prepared) return;
    lab.prepared = true;
    phase = lab.level;
    P.training = true;
    P.cyclesCleared = Math.floor((lab.level - 1) / BALANCE_CONFIG.cycleLength);
    P.gameDifficulty = BALANCE_CONFIG.defaultDifficultyProfile;
    P.phaseDifficulty = BALANCE_CONFIG.phaseDifficulty(P.cyclesCleared, phase, P.gameDifficulty);
    const school = +(globalThis.HimikoMeta?.getLoadout?.().school || 1);
    if (globalThis.HimikoClasses?.reset) HimikoClasses.reset(school);
    else { P.magic = school; P.school = school; P.spell = school; }
    P.x = 480; P.y = 290; P.inv = 1;
  }

  function applyTrainingCard(card) {
    const special = cardIsSpecial(card);
    const die = special ? 0 : 1 + (Math.random() * 20 | 0);
    const power = special ? 1 : multiplier(die);
    const before = P.cards[card[0]] || 0;
    chosenAspect = cardAspects.pure;
    applyCard(card, power, die);
    if (before === 4 && globalThis.HimikoCardPresentation?.revealAwakening) HimikoCardPresentation.revealAwakening();
    state = 'training_setup'; paused = true;
    return { name: card[0], key: card[3], die, power, special };
  }

  function takeCard(index) {
    if (!lab.prepared || lab.cardsApplied.length >= MANUAL_LIMIT) return false;
    const card = cards[index];
    if (!card || cardEligibility(card)) return false;
    lab.cardsApplied.push(applyTrainingCard(card));
    renderManual();
    return true;
  }

  function weightedSpecial() {
    const eligible = cards.filter(card => cardIsSpecial(card) && !cardEligibility(card));
    if (!eligible.length) return null;
    const total = eligible.reduce((sum, card) => sum + (specialCardWeights[card[3]] || .1), 0);
    let roll = Math.random() * total;
    for (const card of eligible) {
      roll -= specialCardWeights[card[3]] || .1;
      if (roll <= 0) return card;
    }
    return eligible.at(-1);
  }

  function randomCard() {
    if (Math.random() < .09) {
      const special = weightedSpecial();
      if (special) return special;
    }
    let eligible = cards.filter(card => !cardIsSpecial(card) && !cardEligibility(card));
    if (!eligible.length) eligible = cards.filter(card => !cardIsSpecial(card));
    return eligible[Math.random() * eligible.length | 0];
  }

  function launchRandom() {
    lab.mode = 'random'; lab.cardsApplied = []; prepareBuild();
    const savedRenderInventory = renderInventory;
    renderInventory = function () {};
    try {
      for (let index = 0; index < lab.level; index++) {
        const card = randomCard();
        if (card) lab.cardsApplied.push(applyTrainingCard(card));
      }
    } finally {
      renderInventory = savedRenderInventory;
      renderInventory();
    }
    return launch();
  }

  function clearCombat() {
    enemies = []; enemyQueue = []; enemyBullets = []; traps = []; fragments = []; meteors = [];
    P.bullets = []; particles = []; crystal = null; seals = [];
    encounterDirector.active = false; aliveTarget = 0;
  }

  function markHologram(enemy) {
    if (!enemy) return enemy;
    enemy.trainingHologram = true;
    enemy.entering = false;
    return enemy;
  }

  function spawnSpecific() {
    clearCombat();
    const isBoss = lab.target === 'boss';
    // The selected level belongs to the cycle ending at this boss. Build its
    // identity and attributes together; changing only bossIdentity left the
    // previous boss's name, armor and HP on non-boss levels.
    const selectedPhase = phase;
    let enemy;
    try {
      if (isBoss) phase = Math.ceil(lab.level / BALANCE_CONFIG.cycleLength) * BALANCE_CONFIG.cycleLength;
      enemy = markHologram(makeEnemy(isBoss ? 'boss' : lab.target, isBoss));
    } finally { phase = selectedPhase; }
    enemy.x = isBoss ? 700 : 730; enemy.y = isBoss ? 245 : 290;
    enemies = [enemy]; aliveTarget = 1;
    objective = { kind: 'training', text: `ANALISE: ${targetDefinition()[1]}` };
  }

  function spawnScenario() {
    phase = lab.level; P.cyclesCleared = Math.floor((lab.level - 1) / BALANCE_CONFIG.cycleLength);
    P.gameDifficulty = BALANCE_CONFIG.defaultDifficultyProfile;
    P.phaseDifficulty = BALANCE_CONFIG.phaseDifficulty(P.cyclesCleared, phase, P.gameDifficulty);
    P.x = 480; P.y = 290; P.hp = P.maxHp; P.mana = P.maxMana; P.inv = 1;
    if (lab.target === 'horde') {
      clearCombat();
      if (phase % BALANCE_CONFIG.cycleLength === 0) spawnInfestation();
      else spawnWave();
      enemies.forEach(markHologram); enemyQueue.forEach(markHologram);
      objective = { kind: 'training', text: `HORDA DE CALIBRACAO · LVL ${lab.level}` };
    } else spawnSpecific();
    lab.scenarioSerial++;
    notice = `SIMULACAO ${String(lab.scenarioSerial).padStart(2, '0')} · ${targetDefinition()[1]}`;
  }

  function resetTelemetry() {
    lab.elapsed = 0; lab.totalDamage = 0; lab.damageTaken = 0; lab.kills = 0;
    lab.attacks = 0; lab.projectiles = 0; lab.magicCasts = 0; lab.dashes = 0; lab.resourceActivations = 0;
    lab.resourceReadySeconds = 0; lab.resourceCombatSeconds = 0; lab.resourceIntegral = 0;
    const resource = globalThis.HimikoClassResources?.resourceHud?.();
    resourceWasReady = Boolean(resource?.ready);
    lastDashCompleted = globalThis.HimikoDash?.snapshot?.().completed || 0;
  }

  function resourceReport() {
    return {
      average: lab.resourceCombatSeconds ? lab.resourceIntegral / lab.resourceCombatSeconds : 0,
      readyPercent: lab.resourceCombatSeconds ? lab.resourceReadySeconds / lab.resourceCombatSeconds * 100 : 0,
      activations: lab.resourceActivations
    };
  }

  function launch() {
    if (lab.mode === 'manual' && lab.cardsApplied.length !== MANUAL_LIMIT) return false;
    prepareBuild();
    initAudio();
    lab.active = true; lab.open = false; lab.complete = false; lab.outcome = '';
    resetTelemetry(); lab.startedAt = performance.now();
    state = 'play'; paused = false; inspectGrimoire = false; O.style.display = 'none';
    spawnScenario(); renderInventory();
    return true;
  }

  function showResult(outcome = 'alvo eliminado') {
    if (!lab.active || lab.complete) return;
    lab.complete = true; lab.outcome = outcome; paused = true;
    const dps = lab.elapsed > 0 ? lab.totalDamage / lab.elapsed : 0;
    const resource = resourceReport();
    O.style.display = 'flex';
    O.innerHTML = `<div class="panel training-panel training-result">
      ${titleBlock('RELATORIO HOLOGRAFICO', outcome === 'himiko desmaterializada' ? 'SIMULACAO INTERROMPIDA' : 'TESTE CONCLUIDO', 'Nada deste teste alterou a run, memorias ou recordes.')}
      <div class="training-result-grid"><div><small>TEMPO</small><strong>${lab.elapsed.toFixed(1)}s</strong></div><div><small>DANO TOTAL</small><strong>${formatNumber(lab.totalDamage)}</strong></div><div><small>DPS MEDIO</small><strong>${formatNumber(dps)}</strong></div><div><small>DANO RECEBIDO</small><strong>${formatNumber(lab.damageTaken)}</strong></div><div><small>ABATES</small><strong>${lab.kills}</strong></div><div><small>CARTAS</small><strong>${lab.cardsApplied.length}</strong></div><div><small>ATAQUES</small><strong>${lab.attacks}</strong></div><div><small>MAGIAS</small><strong>${lab.magicCasts}</strong></div><div><small>DASHES</small><strong>${lab.dashes}</strong></div><div><small>RECURSO MÉDIO</small><strong>${resource.average.toFixed(0)}%</strong></div><div><small>RECURSO PRONTO</small><strong>${resource.readyPercent.toFixed(0)}%</strong></div><div><small>ATIVAÇÕES</small><strong>${resource.activations}</strong></div></div>
      <div class="training-actions"><button class="btn danger-quiet" onclick="HimikoTraining.exit()">VOLTAR AO MENU</button><button class="btn training-primary" onclick="HimikoTraining.respawn()">REPETIR O MESMO TESTE</button></div>
    </div>`;
  }

  function respawn() {
    if (!lab.prepared) return false;
    lab.complete = false; lab.outcome = ''; resetTelemetry();
    state = 'play'; paused = false; O.style.display = 'none';
    spawnScenario();
    return true;
  }

  function showPause() {
    paused = true; inspectGrimoire = true; renderInventory(); O.style.display = 'flex';
    O.innerHTML = `<div class="panel training-panel training-pause">${titleBlock('TREINO PAUSADO', `NÍVEL ${lab.level} · ${targetDefinition()[1]}`, 'A build é mantida ao reiniciar o alvo.')}
      <div class="training-actions"><button class="btn danger-quiet" onclick="HimikoTraining.exit()">ENCERRAR TESTE</button><button class="btn" onclick="HimikoSettings.open()">CONFIGURAÇÕES</button><button class="btn" onclick="HimikoTraining.respawn()">REINICIAR ALVO</button><button class="btn training-primary" onclick="HimikoTraining.resume()">CONTINUAR</button></div></div>`;
  }

  function resume() { paused = false; inspectGrimoire = false; O.style.display = 'none'; }
  function exit() { location.reload(); }

  function drawTrainingArena() {
    const time = performance.now() / 1000;
    x.save();
    x.fillStyle = '#08111d'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#101e2d'; x.fillRect(32, 54, W - 64, H - 34);
    x.fillStyle = '#17283a'; x.fillRect(BOUNDS.left, BOUNDS.top, BOUNDS.right - BOUNDS.left, BOUNDS.bottom - BOUNDS.top);
    x.strokeStyle = '#70e8ff'; x.lineWidth = 2; x.strokeRect(BOUNDS.left, BOUNDS.top, BOUNDS.right - BOUNDS.left, BOUNDS.bottom - BOUNDS.top);
    x.globalAlpha = .38; x.lineWidth = 1;
    for (let gx = BOUNDS.left; gx <= BOUNDS.right; gx += 46) {
      x.strokeStyle = gx === 480 ? '#ff648f' : '#6ddcf4'; x.beginPath(); x.moveTo(gx, BOUNDS.top); x.lineTo(gx, BOUNDS.bottom); x.stroke();
    }
    for (let gy = BOUNDS.top; gy <= BOUNDS.bottom; gy += 46) {
      x.strokeStyle = gy === 270 ? '#ff648f' : '#6ddcf4'; x.beginPath(); x.moveTo(BOUNDS.left, gy); x.lineTo(BOUNDS.right, gy); x.stroke();
    }
    x.globalAlpha = .7;
    for (let gx = BOUNDS.left + 23; gx < BOUNDS.right; gx += 92) for (let gy = BOUNDS.top + 23; gy < BOUNDS.bottom; gy += 92) {
      x.strokeStyle = '#a8edff'; x.beginPath(); x.moveTo(gx - 4, gy); x.lineTo(gx + 4, gy); x.moveTo(gx, gy - 4); x.lineTo(gx, gy + 4); x.stroke();
    }
    const pulse = .12 + Math.sin(time * 2.2) * .05;
    x.globalAlpha = pulse; x.fillStyle = '#51ddff'; x.fillRect(BOUNDS.left, BOUNDS.top, BOUNDS.right - BOUNDS.left, 4);
    x.fillStyle = '#ff4f87'; x.fillRect(BOUNDS.left, BOUNDS.bottom - 4, BOUNDS.right - BOUNDS.left, 4);
    x.globalAlpha = .82; x.fillStyle = '#9feeff'; x.font = '7px "Press Start 2P"'; x.textAlign = 'left';
    x.fillText('HIMIKO // SANDBOX 01', 72, 76); x.textAlign = 'right'; x.fillText(`CALIBRACAO LVL ${lab.level}`, 888, 76);
    x.globalAlpha = .18;
    for (let scan = BOUNDS.top + (performance.now() / 18 % 24); scan < BOUNDS.bottom; scan += 24) { x.fillStyle = '#d7f8ff'; x.fillRect(BOUNDS.left, scan, BOUNDS.right - BOUNDS.left, 1); }
    x.restore();
  }

  function drawTrainingHud() {
    const dps = lab.elapsed > 0 ? lab.totalDamage / lab.elapsed : 0;
    x.save(); x.fillStyle = '#07111ee8'; x.fillRect(286, 8, 388, 38); x.strokeStyle = '#63e7ff'; x.lineWidth = 1; x.strokeRect(286.5, 8.5, 387, 37);
    x.textAlign = 'center'; x.fillStyle = '#e7fbff'; x.font = '9px "Press Start 2P"'; x.fillText(`CAMPO DE TESTES · LVL ${lab.level}`, 480, 23);
    x.fillStyle = '#79e9ff'; x.font = '6px "Press Start 2P"'; x.fillText(`${targetDefinition()[1]} · DPS ${formatNumber(dps)} · CARTAS ${lab.cardsApplied.length}`, 480, 37);
    x.textAlign = 'left'; x.fillStyle = '#b7dce5'; x.fillText('ESC: PAUSA  ·  SHIFT+R: REINICIAR ALVO', 70, 516); x.restore();
    const phaseNode = document.querySelector('#phase'), objectiveNode = document.querySelector('#objective'), enemyNode = document.querySelector('#enemy');
    if (phaseNode) phaseNode.textContent = `TESTE LVL ${lab.level}`;
    if (objectiveNode) objectiveNode.textContent = `SIMULACAO · ${targetDefinition()[1]}`;
    if (enemyNode) enemyNode.textContent = `HOLOGRAMAS ${totalThreats()}`;
  }

  const roomDrawBase = drawLivingRoom;
  drawLivingRoom = function () { if (lab.active) return drawTrainingArena(); return roomDrawBase(); };

  const wallBase = wall;
  wall = function (subject) {
    if (!lab.active || !subject) return wallBase(subject);
    const radius = Number(subject.r) || 0;
    return subject.x - radius < BOUNDS.left || subject.x + radius > BOUNDS.right || subject.y - radius < BOUNDS.top || subject.y + radius > BOUNDS.bottom;
  };

  const himikoDrawBase = drawHimikoSprite;
  drawHimikoSprite = function () {
    if (!anaglyphEnabled()) return himikoDrawBase();
    const ghost = (offset, filter, alpha) => {
      const previousPass = globalThis.__himikoTrainingAnaglyphPass;
      globalThis.__himikoTrainingAnaglyphPass = true;
      try {
        x.save(); x.translate(offset, 0); x.globalAlpha = alpha; x.globalCompositeOperation = 'screen'; x.filter = filter; himikoDrawBase(); x.restore();
      } finally {
        globalThis.__himikoTrainingAnaglyphPass = previousPass;
      }
    };
    ghost(-3, 'grayscale(1) sepia(1) saturate(9) hue-rotate(300deg) brightness(1.3)', .46);
    ghost(3, 'grayscale(1) sepia(1) saturate(9) hue-rotate(145deg) brightness(1.35)', .46);
    x.save(); x.globalAlpha = .9; himikoDrawBase(); x.restore();
  };

  const virusDrawBase = drawDetailedVirus;
  drawDetailedVirus = function (enemy) {
    if (!anaglyphEnabled()) return virusDrawBase(enemy);
    x.save(); x.translate(-2, 0); x.globalAlpha = .32; x.filter = 'grayscale(1) sepia(1) saturate(7) hue-rotate(300deg)'; virusDrawBase(enemy); x.restore();
    x.save(); x.translate(2, 0); x.globalAlpha = .34; x.filter = 'grayscale(1) sepia(1) saturate(7) hue-rotate(145deg)'; virusDrawBase(enemy); x.restore();
    x.save(); x.globalAlpha = .72; x.filter = 'saturate(.72) brightness(1.18)'; virusDrawBase(enemy); x.restore();
  };

  /* Projéteis podem chegar às centenas nas builds infinitas. Fazer três
     passagens com filtros para cada tiro era o maior pico de GPU do jogo.
     O anáglifo fica nos seres holográficos (Himiko, aliados e vírus); tiros
     preservam suas paletas próprias em uma única passagem, mais legível. */

  /* O Ursine desenha drones e mecha através de uma API congelada. Recriamos
     apenas a fachada, mantendo o contrato original e aplicando os dois ecos
     sem tocar no chão, nos obstáculos ou na interface física. */
  const companionArtBase = globalThis.UrsineCompanionArt;
  if (companionArtBase) {
    const companionDronesBase = companionArtBase.drawDrones;
    const companionRobotBase = companionArtBase.drawRobot;
    globalThis.UrsineCompanionArt = Object.freeze({
      ...companionArtBase,
      drawDrones() {
        if (!anaglyphEnabled()) return companionDronesBase();
        hologramPass(companionDronesBase, -3, 'grayscale(1) sepia(1) saturate(8) hue-rotate(300deg) brightness(1.3)', .42);
        hologramPass(companionDronesBase, 3, 'grayscale(1) sepia(1) saturate(8) hue-rotate(145deg) brightness(1.35)', .42);
        return companionDronesBase();
      },
      drawRobot() {
        if (!anaglyphEnabled()) return companionRobotBase();
        hologramPass(companionRobotBase, -3, 'grayscale(1) sepia(1) saturate(8) hue-rotate(300deg) brightness(1.3)', .42);
        hologramPass(companionRobotBase, 3, 'grayscale(1) sepia(1) saturate(8) hue-rotate(145deg) brightness(1.35)', .42);
        return companionRobotBase();
      }
    });
  }

  const rootkitBase = globalThis.HimikoRootkitRenderer;
  if (rootkitBase) {
    globalThis.HimikoRootkitRenderer = Object.freeze({
      ...rootkitBase,
      draw(enemy) {
        if (!anaglyphEnabled()) return rootkitBase.draw(enemy);
        hologramPass(() => rootkitBase.draw(enemy), -3, 'grayscale(1) sepia(1) saturate(8) hue-rotate(300deg) brightness(1.3)', .42);
        hologramPass(() => rootkitBase.draw(enemy), 3, 'grayscale(1) sepia(1) saturate(8) hue-rotate(145deg) brightness(1.35)', .42);
        return rootkitBase.draw(enemy);
      }
    });
  }

  const worldDrawBase = draw;
  draw = function () { const result = worldDrawBase(); if (lab.active) drawTrainingHud(); return result; };

  const trainingShootBase = shoot;
  shoot = function () {
    const beforeBullets = P.bullets.length, beforeAttacks = P.classAttackCount || 0;
    const result = trainingShootBase();
    if (!lab.active) return result;
    const projectiles = P.bullets.slice(beforeBullets).filter(projectile => !projectile.classMeleeMarker).length;
    if (projectiles > 0 || (P.classAttackCount || 0) > beforeAttacks || result === true) {
      lab.attacks++;
      lab.projectiles += projectiles;
    }
    return result;
  };

  const trainingCastBase = cast;
  cast = function () {
    const result = trainingCastBase();
    /* A animação libera o efeito real alguns quadros depois. O retorno true é
       o aceite do comando e, por isso, representa uma única decisão do player. */
    if (lab.active && result === true) lab.magicCasts++;
    return result;
  };

  const updateBase = update;
  update = function (dt) {
    if (!lab.active || paused || state !== 'play') return updateBase(dt);
    const healthSamples = enemies.map(enemy => [enemy, Math.max(0, enemy.hp)]);
    const hpBefore = P.hp;
    lab.elapsed += dt;
    const result = updateBase(dt);
    for (const [enemy, before] of healthSamples) lab.totalDamage += Math.max(0, before - Math.max(0, enemy.hp));
    lab.damageTaken += Math.max(0, hpBefore - Math.max(0, P.hp));
    const resource = globalThis.HimikoClassResources?.resourceHud?.();
    if (resource) {
      const sample = Math.max(0, Math.min(100, Number(resource.value) || 0));
      lab.resourceCombatSeconds += Math.max(0, dt || 0);
      lab.resourceIntegral += sample * Math.max(0, dt || 0);
      if (resource.ready) lab.resourceReadySeconds += Math.max(0, dt || 0);
      if (resource.ready && !resourceWasReady) lab.resourceActivations++;
      resourceWasReady = Boolean(resource.ready);
    }
    const dashCompleted = globalThis.HimikoDash?.snapshot?.().completed;
    if (Number.isFinite(dashCompleted) && dashCompleted > lastDashCompleted) {
      lab.dashes += dashCompleted - lastDashCompleted;
      lastDashCompleted = dashCompleted;
    }
    enemies.forEach(markHologram); enemyQueue.forEach(markHologram);
    return result;
  };

  const killBase = kill;
  kill = function (enemy) { const wasAlive = enemy && !enemy.dead; const result = killBase(enemy); if (lab.active && wasAlive) lab.kills++; return result; };

  const levelCardBase = levelCard;
  levelCard = function () {
    if (!lab.active) return levelCardBase();
    if (enemyQueue.length) { releaseQueuedEnemies(Math.max(1, activeEnemyCap()), true); return; }
    showResult('alvo eliminado');
  };

  const hurtBase = hurt;
  hurt = function (amount) {
    const result = hurtBase(amount);
    if (lab.active && P.hp <= 0) {
      /* A animação de morte guarda a tela normal da run para mostrá-la alguns
         segundos depois. No sandbox ela precisa ser cancelada, ou sobrescreve
         o relatório holográfico mesmo após o teste já ter terminado. */
      P.himikoV3Dying = false; P.himikoDying = false;
      P.himikoV3DeathClock = 0; P.himikoDeathClock = 0;
      state = 'play';
      showResult('himiko desmaterializada');
    }
    return result;
  };

  const pauseBase = pause;
  pause = function () {
    if (!lab.active) return pauseBase();
    if (lab.complete) return;
    if (paused) resume(); else showPause();
  };

  window.addEventListener('keydown', event => {
    if (!lab.active || state !== 'play' || paused) return;
    const key = String(event.key || '').toLowerCase();
    if (key === 'r' && event.shiftKey && !event.repeat) { event.preventDefault(); event.stopImmediatePropagation?.(); respawn(); }
  }, true);

  function open() { lab.mode = 'manual'; lab.level = 10; lab.target = 'duelist'; renderConfig(); }
  function setMode(mode) { if (mode === 'manual' || mode === 'random') lab.mode = mode; renderConfig(); }
  function setLevel(value) { lab.level = clampLevel(value); renderConfig(); }
  function setTarget(target) { if (TARGETS.some(entry => entry[0] === target)) lab.target = target; renderConfig(); }
  function beginManual() { lab.mode = 'manual'; lab.cardsApplied = []; prepareBuild(); renderManual(); }
  function floorPolygon() { return FLOOR.map(point => [...point]); }
  function snapshot() {
    const resource = resourceReport();
    return {
      version: VERSION, active: lab.active, complete: lab.complete, outcome: lab.outcome, mode: lab.mode, level: lab.level, target: lab.target,
      cardsApplied: lab.cardsApplied.length, manualLimit: MANUAL_LIMIT, enemies: enemies.length, queued: enemyQueue.length,
      isolated: !globalThis.HimikoMeta?.getRun?.().started, anaglyphOffsets: [-3, 3], arena: { ...BOUNDS },
      metrics: {
        elapsed: lab.elapsed, totalDamage: lab.totalDamage, damageTaken: lab.damageTaken, kills: lab.kills,
        attacks: lab.attacks, projectiles: lab.projectiles, magicCasts: lab.magicCasts, dashes: lab.dashes,
        resourceActivations: lab.resourceActivations, resourceAverage: resource.average, resourceReadyPercent: resource.readyPercent
      }
    };
  }

  globalThis.HimikoTraining = Object.freeze({
    version: VERSION, open, setMode, setLevel, setTarget, beginManual, takeCard, launch, launchRandom, respawn, resume, exit,
    floorPolygon, snapshot, active: () => lab.active
  });
})();
