/* Configuracoes locais: acessibilidade e mixagem sem qualquer dado online. */
(() => {
  'use strict';

  const STORAGE_KEY = 'himiko_last_stand_settings_v1';
  const reticlePresets = {cross:{shape:'cross',size:16,gap:5,width:3,color:'#ffffff',dot:true},ring:{shape:'ring',size:15,gap:5,width:3,color:'#ffffff',dot:true},diamond:{shape:'diamond',size:17,gap:5,width:3,color:'#ffe45c',dot:true},compact:{shape:'cross',size:11,gap:4,width:2,color:'#65ffff',dot:true}};
  function cleanReticle(value={}) {
    const number=(key,min,max,fallback)=>Number.isFinite(Number(value[key]))?Math.max(min,Math.min(max,Number(value[key]))):fallback;
    return {shape:['cross','ring','diamond'].includes(value.shape)?value.shape:'cross',size:number('size',8,32,16),gap:number('gap',2,12,5),width:number('width',1,6,3),color:/^#[0-9a-f]{6}$/i.test(value.color)?value.color:'#ffffff',dot:value.dot!==false};
  }
  const defaultBindings = Object.freeze({ up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', dash: 'Space', cast: 'KeyQ', pause: 'KeyP', autoFire: 'KeyR' });
  const defaults = Object.freeze({ master: .78, music: .78, sfx: .82, anaglyph: true, crtMenu: true, screenShake: true, cinematicCamera: true, damageNumbers: true, graphics: 'auto', uiScale: 1, textScale: 1, fastRewards: false, moveDeadZone: .18, aimDeadZone: .18, padIcons: 'auto', bindings: defaultBindings });
  const interfaceScales = Object.freeze({ uiScale: [1, 1.1, 1.2], textScale: [1, 1.15, 1.3] });
  const interfaceScale = (key, value) => interfaceScales[key].includes(Number(value)) ? Number(value) : defaults[key];
  const deadZone = (value, fallback = .18) => Number.isFinite(Number(value)) ? Math.max(.05, Math.min(.5, Number(value))) : fallback;
  const iconStyles = ['auto', 'xbox', 'playstation', 'nintendo', 'generic'];
  let padMove = {x:0,y:0}, movementBlock = false, verticalBlock = false;
  function movement() {
    if (movementBlock) return {x:0,y:0};
    let dx=(key.d||key.arrowright?1:0)-(key.a||key.arrowleft?1:0), dy=(key.s||key.arrowdown?1:0)-(key.w||key.arrowup?1:0);
    if (!dx && !dy) { dx=padMove.x; dy=padMove.y; }
    if (verticalBlock) dy=0;
    const length=Math.max(1,Math.hypot(dx,dy)); return {x:dx/length,y:dy/length};
  }
  function activate(action) {
    if(action==='pause') return pause();
    if(state!=='play'||paused) return false;
    if(action==='cast') return cast();
    if(action==='dash'&&!P.bonus&&!(P.threadSuppressed>0)) {
      if(globalThis.HimikoClassArchetypes?.dashRules?.().enabled===false&&!globalThis.HimikoTrojanChess?.active?.()) return cast();
      return globalThis.HimikoDash?.start?.();
    }
    if(action==='autoFire') return globalThis.HimikoAutoFire?.toggle?.();
    return false;
  }
  const clamp = value => Math.max(0, Math.min(1, Number(value) || 0));
  let settings = { ...defaults, bindings: { ...defaultBindings } };
  let pendingBinding = '';
  let activeTab = 'sound', returnState = null, bindingError = '';
  const reservedCodes = new Set(['Escape', 'Enter', 'Tab', 'KeyM', 'F5', 'F11', 'F12', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5']);
  const validCode = code => typeof code === 'string' && /^(Key[A-Z]|Digit[0-9]|Arrow(Up|Down|Left|Right)|Space)$/.test(code) && !reservedCodes.has(code);
  const volumeOrDefault = (value, fallback) => typeof value === 'number' && Number.isFinite(value) ? clamp(value) : fallback;
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (saved && typeof saved === 'object') settings = {
      ...settings,
      master: volumeOrDefault(saved.master, defaults.master), music: volumeOrDefault(saved.music, defaults.music), sfx: volumeOrDefault(saved.sfx, defaults.sfx),
      anaglyph: saved.anaglyph !== false, crtMenu: saved.crtMenu !== false, screenShake: saved.screenShake !== false, cinematicCamera: saved.cinematicCamera !== false, damageNumbers: saved.damageNumbers !== false,
      graphics: ['auto', 'quality', 'balanced', 'performance'].includes(saved.graphics) ? saved.graphics : 'auto',
      uiScale: interfaceScale('uiScale', saved.uiScale), textScale: interfaceScale('textScale', saved.textScale),
      fastRewards: saved.fastRewards === true,
      moveDeadZone: deadZone(saved.moveDeadZone ?? defaults.moveDeadZone), aimDeadZone: deadZone(saved.aimDeadZone ?? defaults.aimDeadZone), padIcons: iconStyles.includes(saved.padIcons) ? saved.padIcons : 'auto',
      bindings: { ...defaultBindings, ...(saved.bindings || {}) }
    };
  } catch (_) {}
  try { settings.reticle=cleanReticle(JSON.parse(localStorage.getItem(STORAGE_KEY)||'null')?.reticle); } catch (_) { settings.reticle=cleanReticle(); }
  // Repair incomplete/invalid older bindings without accepting markup or reserved shortcuts.
  const repairedBindings = { ...defaultBindings };
  for (const action of Object.keys(defaultBindings)) {
    const code = settings.bindings[action];
    if (!validCode(code)) continue;
    const other = Object.keys(repairedBindings).find(name => name !== action && repairedBindings[name] === code);
    if (other) repairedBindings[other] = repairedBindings[action];
    repairedBindings[action] = code;
  }
  settings.bindings = repairedBindings;

  function persist() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(settings)); } catch (_) {} }
  function applyAudio() {
    if (typeof audio === 'undefined' || !audio) return;
    const mix = globalThis.HimikoAudioMix;
    if (master?.gain) master.gain.value = mix?.master?.(.72) ?? (.72 * settings.master);
    if (audioSfxBus?.gain) audioSfxBus.gain.value = mix?.bus?.('sfx', .82) ?? (.82 * settings.sfx);
    if (audioMusicBus?.gain) audioMusicBus.gain.value = mix?.bus?.('music', .72) ?? (.72 * settings.music);
    if (globalThis.HimikoScore?.refreshMix) globalThis.HimikoScore.refreshMix();
    else if (Array.isArray(recordedScoreTracks)) recordedScoreTracks.forEach(track => {
      if (track?.media && Number.isFinite(track.target)) track.media.volume = Math.max(0, Math.min(1, track.target * settings.master * settings.music));
    });
  }
  function applyGraphics() {
    return globalThis.HimikoDisplay?.setQuality?.(settings.graphics);
  }
  function applyInterface() {
    // Only DOM presentation changes: canvas size, world coordinates and input
    // conversion remain owned by HimikoDisplay.
    const wrap = document.querySelector('#wrap');
    wrap?.style.setProperty?.('--hm-ui-scale', String(settings.uiScale));
    wrap?.style.setProperty?.('--hm-text-scale', String(settings.textScale));
  }
  function set(key, value) {
    if (key === 'master' || key === 'music' || key === 'sfx') settings[key] = clamp(value);
    else if (key === 'anaglyph' || key === 'crtMenu' || key === 'screenShake' || key === 'cinematicCamera' || key === 'damageNumbers' || key === 'fastRewards') settings[key] = Boolean(value);
    else if (key === 'moveDeadZone' || key === 'aimDeadZone') settings[key] = deadZone(value);
    else if (key === 'padIcons') settings[key] = iconStyles.includes(value) ? value : 'auto';
    else if (key === 'graphics') settings.graphics = ['auto', 'quality', 'balanced', 'performance'].includes(value) ? value : 'auto';
    else if (Object.hasOwn(interfaceScales, key)) settings[key] = interfaceScale(key, value);
    persist(); applyAudio();
    if (key === 'graphics') applyGraphics();
    if (Object.hasOwn(interfaceScales, key)) applyInterface();
    updateReadouts();
    return settings[key];
  }
  function reset() { settings = { ...defaults, reticle:cleanReticle(), bindings: { ...defaultBindings } }; pendingBinding = ''; bindingError = ''; persist(); applyAudio(); applyGraphics(); applyInterface(); open(); }
  function setReticle(key,value) { settings.reticle=cleanReticle({...settings.reticle,[key]:value});persist();previewReticle(); }
  function presetReticle(name) { if(!reticlePresets[name])return;settings.reticle=cleanReticle(reticlePresets[name]);persist();open(); }
  function drawReticle(ctx,px,py,config=settings.reticle) {
    const q=cleanReticle(config),s=q.size,g=Math.min(q.gap,s-2);
    ctx.save();ctx.translate(px,py);ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();
    if(q.shape==='ring')ctx.arc(0,0,s,0,Math.PI*2);
    else if(q.shape==='diamond'){ctx.moveTo(0,-s);ctx.lineTo(s,0);ctx.lineTo(0,s);ctx.lineTo(-s,0);ctx.closePath();}
    else {for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ctx.moveTo(dx*g,dy*g);ctx.lineTo(dx*s,dy*s);}}
    // A dark border remains visible on bright effects; the inner stroke on dark floors.
    ctx.strokeStyle='#05050b';ctx.lineWidth=q.width+4;ctx.stroke();ctx.strokeStyle=q.color;ctx.lineWidth=q.width;ctx.stroke();
    if(q.dot){ctx.beginPath();ctx.arc(0,0,2+q.width/2,0,Math.PI*2);ctx.fillStyle='#05050b';ctx.fill();ctx.beginPath();ctx.arc(0,0,Math.max(1,q.width/2),0,Math.PI*2);ctx.fillStyle=q.color;ctx.fill();}ctx.restore();
  }
  function previewReticle(){const canvas=document.querySelector('#reticle-preview');const ctx=canvas?.getContext?.('2d');if(!ctx)return;ctx.clearRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#111324';ctx.fillRect(0,0,120,90);ctx.fillStyle='#dedbd0';ctx.fillRect(120,0,120,90);drawReticle(ctx,60,45);drawReticle(ctx,180,45);}
  function reticleSection(){const q=settings.reticle;return `<h2>RETÍCULA</h2><p class="settings-section-hint">Contorno de contraste em todas as opções. Escolha uma pronta ou personalize abaixo.</p><div class="settings-controls">${Object.entries({cross:'CRUZ',ring:'ANEL',diamond:'LOSANGO',compact:'COMPACTA'}).map(([id,label])=>`<button class="btn reticle-preset" onclick="HimikoSettings.presetReticle('${id}')">${label}</button>`).join('')}</div><canvas id="reticle-preview" width="240" height="90" style="width:240px;height:90px;max-width:100%;margin:12px auto;cursor:default" aria-label="Prévia em fundo claro e escuro"></canvas><label class="settings-slider"><span>FORMA</span><select aria-label="Forma da retícula" onchange="HimikoSettings.setReticle('shape',this.value)">${[['cross','CRUZ'],['ring','ANEL'],['diamond','LOSANGO']].map(([id,label])=>`<option value="${id}" ${q.shape===id?'selected':''}>${label}</option>`).join('')}</select></label>${[['size','TAMANHO',8,32],['width','ESPESSURA',1,6],['gap','ABERTURA DA CRUZ',2,12]].map(([id,label,min,max])=>`<label class="settings-slider"><span>${label}</span><input aria-label="${label}" type="range" min="${min}" max="${max}" step="1" value="${q[id]}" oninput="HimikoSettings.setReticle('${id}',this.value)"></label>`).join('')}<label class="settings-slider"><span>CORES PRONTAS</span><select aria-label="Cores prontas" onchange="HimikoSettings.setReticle('color',this.value)">${[['#ffffff','BRANCO'],['#ffe45c','AMARELO'],['#65ffff','CIANO'],['#ff82dc','ROSA'],['#8cff65','VERDE'],[q.color,'COR ATUAL']].map(([id,label])=>`<option value="${id}" ${q.color===id?'selected':''}>${label}</option>`).join('')}</select></label><label class="settings-slider"><span>COR PERSONALIZADA</span><input aria-label="Cor da retícula" type="color" value="${q.color}" oninput="HimikoSettings.setReticle('color',this.value)"></label><label class="settings-toggle"><input type="checkbox" ${q.dot?'checked':''} onchange="HimikoSettings.setReticle('dot',this.checked)"><span>PONTO CENTRAL</span></label>`;}
  function updateReadouts() {
    for (const key of ['master', 'music', 'sfx', 'moveDeadZone', 'aimDeadZone']) {
      const node = document.querySelector(`#setting-${key}-value`);
      if (node) node.textContent = `${Math.round(settings[key] * 100)}%`;
    }
  }
  function rowSlider(key, label, hint) {
    return `<label class="settings-slider"><span><b>${label}</b><small>${hint}</small></span><input type="range" min="${key.endsWith('DeadZone') ? .05 : 0}" max="${key.endsWith('DeadZone') ? .5 : 1}" step=".01" value="${settings[key]}" oninput="HimikoSettings.set('${key}',this.value)"><output id="setting-${key}-value">${Math.round(settings[key] * 100)}%</output></label>`;
  }
  function toggle(key, label, hint) {
    return `<label class="settings-toggle"><input type="checkbox" ${settings[key] ? 'checked' : ''} onchange="HimikoSettings.set('${key}',this.checked)"><span><b>${label}</b><small>${hint}</small></span></label>`;
  }
  function graphicsRow() {
    const choices = [['auto', 'AUTOMÁTICO'], ['quality', 'QUALIDADE'], ['balanced', 'EQUILIBRADO'], ['performance', 'DESEMPENHO']];
    return `<label class="settings-slider"><span><b>QUALIDADE</b><small>Automático ajuda se o jogo ficar lento.</small></span><select onchange="HimikoSettings.set('graphics',this.value)">${choices.map(([value,label]) => `<option value="${value}" ${settings.graphics === value ? 'selected' : ''}>${label}</option>`).join('')}</select></label>`;
  }
  function interfaceRow(key, label, hint) {
    return `<label class="settings-slider settings-choice"><span><b>${label}</b><small>${hint}</small></span><select aria-label="${label}" onchange="HimikoSettings.set('${key}',this.value)">${interfaceScales[key].map(value => `<option value="${value}" ${settings[key] === value ? 'selected' : ''}>${Math.round(value * 100)}%${value === 1 ? ' · PADRÃO' : ''}</option>`).join('')}</select></label>`;
  }
  function interfaceSection() {
    return `<h2>LEITURA E INTERFACE</h2>${interfaceRow('textScale', 'TAMANHO DO TEXTO', 'Amplia as letras. Os textos se reorganizam para caber.')}${interfaceRow('uiScale', 'ESCALA DA INTERFACE', 'Amplia textos, botões e espaçamentos. A arena mantém o tamanho.')}<div class="settings-reading-preview"><strong>PRÉVIA DE LEITURA</strong><p>Vitalidade aumenta sua vida e recupera vida agora.</p><small>As alterações aparecem imediatamente e ficam salvas.</small></div>`;
  }
  function performanceStatus() {
    const status = globalThis.HimikoDisplay?.snapshot?.();
    if (!status) return '';
    return `<p class="settings-performance-status">RENDER ${status.renderScale.toFixed(1)}× · EFEITOS ${Math.round(status.detail * 100)}% · ~${status.averageFps} FPS</p>`;
  }
  const bindingNames = Object.freeze({ up: 'CIMA', down: 'BAIXO', left: 'ESQUERDA', right: 'DIREITA', dash: 'DASH', cast: 'HABILIDADE', pause: 'PAUSA', autoFire: 'AUTO TIRO' });
  const keyNames = Object.freeze({ Space: 'ESPAÇO', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Escape: 'ESC', Enter: 'ENTER' });
  function keyLabel(code) {
    if (keyNames[code]) return keyNames[code];
    return String(code || '?').replace(/^Key/, '').replace(/^Digit/, '');
  }
  function controlsGrid() {
    return `<div class="settings-controls">${Object.keys(bindingNames).map(action => `<button class="settings-control ${pendingBinding === action ? 'listening' : ''}" onclick="HimikoSettings.beginBinding('${action}')"><span>${bindingNames[action]}</span><b>${pendingBinding === action ? 'PRESSIONE UMA TECLA' : keyLabel(settings.bindings[action])}</b></button>`).join('')}</div>`;
  }
  function beginBinding(action) {
    if (!bindingNames[action]) return;
    activeTab = 'controls'; bindingError = '';
    pendingBinding = action;
    open();
  }
  function setBinding(action, code) {
    if (!bindingNames[action]) return false;
    if (!validCode(code)) { bindingError = 'Tecla reservada. Escolha outra.'; open(); return false; }
    const occupied = Object.entries(settings.bindings).find(([other, current]) => other !== action && current === code);
    if (occupied) settings.bindings[occupied[0]] = settings.bindings[action];
    settings.bindings[action] = code;
    pendingBinding = '';
    bindingError = '';
    persist();
    open();
    return true;
  }
  function open() {
    if (!isOpen()) returnState = state === 'play' ? 'play' : null;
    clearHeldInput();
    state = 'meta'; paused = returnState === 'play'; O.style.display = 'flex';
    O.innerHTML = `<div class="panel settings-panel" data-settings-panel><div class="settings-heading"><div><p class="sub cyan">OPÇÕES</p><h1>CONFIGURAÇÕES</h1></div><p>Salvo automaticamente.</p></div>
      <nav class="settings-tabs" aria-label="Categorias de configurações">${[['sound','SOM'],['image','IMAGEM'],['controls','CONTROLES'],['save','PROGRESSO']].map(([id,label]) => `<button class="settings-tab" aria-pressed="${activeTab === id}" onclick="HimikoSettings.selectTab('${id}')">${label}</button>`).join('')}</nav>
      <div class="settings-content">
      <section class="settings-section" ${activeTab !== 'sound' ? 'hidden' : ''}><h2>SOM</h2>${rowSlider('master', 'VOLUME GERAL', 'Todo o som do jogo.')}${rowSlider('music', 'MÚSICA', 'Trilhas e abertura.')}${rowSlider('sfx', 'EFEITOS', 'Tiros, impactos e magia.')}</section>
      <section class="settings-section" ${activeTab !== 'image' ? 'hidden' : ''}>${interfaceSection()}<h2>IMAGEM</h2>${graphicsRow()}${performanceStatus()}${toggle('anaglyph', 'EFEITO 3D', 'Contornos vermelho e ciano.')}${toggle('crtMenu', 'EFEITO CRT NO MENU', 'Linhas e distorção retrô.')}${toggle('screenShake', 'TREMOR DE TELA', 'Reação a golpes e explosões.')}${toggle('damageNumbers', 'DANO NA TELA', 'Valores acima dos inimigos.')}${toggle('cinematicCamera', 'CÂMERA CINEMÁTICA', 'Zoom nas cenas do boss final.')}</section>
      <section class="settings-section" ${activeTab !== 'controls' ? 'hidden' : ''}><h2>TECLADO E MOUSE</h2><p class="settings-section-hint">Escolha um comando e pressione a tecla. ESC cancela.</p>${controlsGrid()}${reticleSection()}<h2>CONTROLE</h2><p class="settings-section-hint">Analógico esquerdo: mover · direito: mirar · RT/R2: ataque · RB/R1: habilidade · LB/L1: dash (habilidade nas classes sem dash) · Menu/Options: pausa. Direcional: menus, CAPTCHA e Tetris. Botão inferior: confirmar; direito: voltar.</p>${rowSlider('moveDeadZone', 'ZONA MORTA · MOVIMENTO', 'Aumente se Himiko andar com o analógico parado.')}${rowSlider('aimDeadZone', 'ZONA MORTA · MIRA', 'Aumente se a mira se mover sozinha.')}<label class="settings-slider"><span>ÍCONES DO CONTROLE</span><select onchange="HimikoSettings.set('padIcons',this.value)">${iconStyles.map(id => `<option value="${id}" ${settings.padIcons === id ? 'selected' : ''}>${id.toUpperCase()}</option>`).join('')}</select></label><h2>CARTAS E D20</h2>${toggle('fastRewards', 'MODO RÁPIDO', 'Encurta a animação do D20. Você ainda decide quando pegar, rerrolar, arriscar e aceitar o despertar.')}<p class="settings-section-hint" role="status">${bindingError || 'ESC: pausa · M: som · ALT+ENTER: tela cheia'}</p></section>
      <section class="settings-section" ${activeTab !== 'save' ? 'hidden' : ''}>${globalThis.HimikoSaveTransfer?.panel?.() || ''}</section>
      </div><div class="training-actions settings-actions"><button class="btn danger-quiet" onclick="HimikoSettings.reset()">RESTAURAR PADROES</button><button class="btn" onclick="HimikoSettings.back()">${returnState === 'play' ? 'VOLTAR À PAUSA' : 'VOLTAR AO MENU'}</button></div></div>`;
    updateReadouts();previewReticle();
  }
  function isOpen() { return state === 'meta' && O.innerHTML.includes('data-settings-panel'); }
  function selectTab(tab) {
    if (!['sound', 'image', 'controls', 'save'].includes(tab)) return;
    activeTab = tab; pendingBinding = ''; bindingError = ''; open();
    O.querySelector?.('.settings-tab[aria-pressed="true"]')?.focus?.();
  }
  function back() {
    pendingBinding = ''; bindingError = ''; clearHeldInput();
    if (returnState === 'play') {
      returnState = null; state = 'play'; paused = false; pause();
    } else if (globalThis.HimikoMeta?.openMenu) HimikoMeta.openMenu('home');
  }
  function get() { return { ...settings, reticle:{...settings.reticle}, bindings: { ...settings.bindings } }; }

  function clearHeldInput() {
    for (const name of Object.keys(key)) key[name] = false;
    mouse.down = false; padMove = {x:0,y:0}; globalThis.HimikoGamepad?.release?.();
  }
  function pauseOnFocusLoss() {
    clearHeldInput();
    if (state === 'play' && !paused) pause();
  }
  window.addEventListener('blur', pauseOnFocusLoss);
  document.addEventListener?.('visibilitychange', () => { if (document.hidden) pauseOnFocusLoss(); });
  const pauseBase = pause;
  pause = function () { clearHeldInput(); return pauseBase(); };

  function actionForEvent(event) {
    return Object.keys(bindingNames).find(action => settings.bindings[action] === event.code) || '';
  }
  function matches(event, action) { return Boolean(event && settings.bindings[action] === event.code); }
  function handleKeyDown(event) {
    const action = actionForEvent(event);
    if (!action) return false;
    if (['up', 'down', 'left', 'right'].includes(action)) {
      const canonical = { up: 'w', down: 's', left: 'a', right: 'd' }[action];
      key[canonical] = true;
      event.preventDefault?.();
      return true;
    }
    if (event.repeat) return true;
    if (action === 'cast') cast();
    else if (action === 'pause') pause();
    else if (action === 'autoFire') globalThis.HimikoAutoFire?.toggle?.();
    /* O dash é executado pelo módulo próprio para respeitar stamina,
       supressão e a fase bônus; aqui apenas reconhecemos a tecla. */
    event.preventDefault?.();
    return true;
  }
  function handleKeyUp(event) {
    const action = actionForEvent(event);
    if (!['up', 'down', 'left', 'right'].includes(action)) return false;
    const canonical = { up: 'w', down: 's', left: 'a', right: 'd' }[action];
    key[canonical] = false;
    event.preventDefault?.();
    return true;
  }

  window.addEventListener('keydown', event => {
    if(globalThis.HimikoGamepad?.blocked?.()){
      event.preventDefault?.();event.stopImmediatePropagation?.();
      if(event.code==='Enter'&&!event.repeat)HimikoGamepad.resumeWithKeyboard();
      return;
    }
    if (isOpen()) {
      event.stopImmediatePropagation?.();
      if (pendingBinding) {
        event.preventDefault?.();
        if (event.code === 'Escape') { pendingBinding = ''; bindingError = ''; open(); return; }
        if (!event.repeat && !event.ctrlKey && !event.altKey && !event.metaKey) setBinding(pendingBinding, event.code);
      } else if (event.code === 'Escape') { event.preventDefault?.(); back(); }
      return;
    }
    if (event.code === 'Escape' && state === 'play') {
      event.preventDefault?.(); event.stopImmediatePropagation?.();
      if (!event.repeat) { clearHeldInput(); pause(); }
    } else if (event.code === 'Escape' && !event.repeat && globalThis.HimikoMeta?.backFromMenu?.()) {
      event.preventDefault?.(); event.stopImmediatePropagation?.();
    }
  }, true);

  const initAudioBase = initAudio;
  initAudio = function () { const result = initAudioBase(); applyAudio(); return result; };
  const toggleAudioBase = toggleAudio;
  toggleAudio = function () { const result = toggleAudioBase(); applyAudio(); return result; };

  const cameraBase = globalThis.HimikoCamera;
  if (cameraBase) globalThis.HimikoCamera = Object.freeze({
    ...cameraBase,
    frame(requestedShake = 0, now) { return cameraBase.frame(settings.screenShake ? requestedShake : 0, now); }
  });

  const drawBase = draw;
  draw = function () {
    if (settings.damageNumbers || typeof damageNumbers === 'undefined') return drawBase();
    const saved = damageNumbers; damageNumbers = [];
    try { return drawBase(); } finally { damageNumbers = saved; }
  };

  applyGraphics();
  applyInterface();
  globalThis.HimikoControls = Object.freeze({ version: '2.0.0', label: action => globalThis.HimikoGamepad?.using?.() ? HimikoGamepad.icon(action) : keyLabel(settings.bindings[action]), movement, activate, setPadMovement: (x,y) => {padMove={x,y};}, blockMovement: value => {const previous=movementBlock;movementBlock=value;return previous;}, blockVertical: value => {const previous=verticalBlock;verticalBlock=value;return previous;}, matches, actionForEvent, handleKeyDown, handleKeyUp, clearHeldInput, keyLabel, bindings: () => ({ ...settings.bindings }) });
  globalThis.HimikoSettings = Object.freeze({ version: '1.9.0-reticles', open, back, set, reset, get, drawReticle, setReticle, presetReticle, beginBinding, setBinding, selectTab, isOpen, defaults: () => ({ ...defaults, reticle:cleanReticle(), bindings: { ...defaultBindings } }) });
})();
