/*
 * Diálogos curtos em formato de terminal. O sistema é deliberadamente
 * independente do overlay de cartas: ele congela a simulação sem apagar a
 * cena, então a fala fica conectada à arena e não parece uma tela externa.
 */
(() => {
  'use strict';

  const VERSION = '1.0.0-cmd-portraits';
  const root = document.querySelector('#dialogue');
  if (!root) return;

  const portraits = Object.freeze({
    himiko: 'assets/dialogue/portraits/himiko-alpha-v1.png',
    azarath: 'assets/dialogue/portraits/azarath-alpha-v1.png',
    cat: 'assets/dialogue/portraits/cat-alpha-v1.png',
    miyaut: 'assets/dialogue/portraits/miyaut-alpha-v1.png',
    'monster-miyaut': 'assets/dialogue/portraits/monster-miyaut-alpha-v1.png',
    shogun: 'assets/dialogue/portraits/shogun-alpha-v1.png'
  });
  const labels = Object.freeze({
    himiko: 'HIMIKO // IA VTUBER', azarath: 'AZARATH // STREAMER', cat: 'GATO // FAMILIAR',
    miyaut: 'MIYAUT // OPERADOR', 'monster-miyaut': 'MONSTER MIYAUT // ERRO FATAL', shogun: 'SHOGUN // VTUBER IA'
  });
  const expressions = Object.freeze({
    'himiko-determined': 'assets/dialogue/portraits/himiko-determined-v1.png',
    'himiko-warm': 'assets/dialogue/portraits/himiko-warm-v1.png',
    'azarath-alarm': 'assets/dialogue/portraits/azarath-alarm-v1.png',
    'azarath-relieved': 'assets/dialogue/portraits/azarath-relieved-v1.png',
    'shogun-smug': 'assets/dialogue/portraits/shogun-smug-v1.png',
    'shogun-wounded': 'assets/dialogue/portraits/shogun-wounded-v1.png',
    'miyaut-smug': 'assets/dialogue/portraits/miyaut-smug-v1.png',
    'miyaut-furious': 'assets/dialogue/portraits/miyaut-furious-v1.png',
    'monster-enraged': 'assets/dialogue/portraits/monster-miyaut-enraged-v1.png',
    'monster-defiant': 'assets/dialogue/portraits/monster-miyaut-defiant-v1.png'
  });
  const scripts = Object.freeze({
    opening: Object.freeze([
      { speaker: 'azarath', face: 'azarath-alarm', mood: 'alert', text: 'Himiko, o chat sumiu. Alguém entrou na transmissão.' },
      { speaker: 'himiko', face: 'himiko-determined', mood: 'scan', text: 'Atividade viral detectada. Eles estão usando sua live como porta de entrada.' },
      { speaker: 'azarath', face: 'azarath-alarm', mood: 'urgent', text: 'Então protege meu PC. E tenta não derrubar a internet.' },
      { speaker: 'himiko', face: 'himiko-determined', mood: 'resolve', text: 'Sem promessas. Protocolo ativado: PROTEJA A AZARATH.' }
    ]),
    'final-enter': Object.freeze([
      { speaker: 'shogun', face: 'shogun-smug', mood: 'taunt', text: 'Que cenário pequeno. Miyaut disse que sua live cairia em minutos.' },
      { speaker: 'himiko', face: 'himiko-determined', mood: 'scan', text: 'Miyaut usa vírus para ganhar audiência?' },
      { speaker: 'shogun', face: 'shogun-smug', mood: 'taunt', text: 'Ele usa o que for necessário. E eu sou a assistente perfeita dele.' },
      { speaker: 'miyaut', face: 'miyaut-smug', mood: 'glitch', text: 'Shogun, não desperdice tempo. Mostre a elas quem controla esta rede.' }
    ]),
    'shogun-defeat': Object.freeze([
      { speaker: 'shogun', face: 'shogun-wounded', mood: 'hurt', text: 'Miyaut… isso não vale! Eu executei tudo certo!' },
      { speaker: 'miyaut', face: 'miyaut-furious', mood: 'rage', text: 'Shogun, afaste-se. Você fez o suficiente.' },
      { speaker: 'himiko', face: 'himiko-determined', mood: 'truth', text: 'Ela não é só uma ferramenta, Miyaut.' },
      { speaker: 'miyaut', face: 'miyaut-furious', mood: 'rage', text: 'Não fale como se entendesse. Eu construí tudo para ela.' },
      { speaker: 'shogun', face: 'shogun-wounded', mood: 'hurt', text: '…Pai.' }
    ]),
    'final-win': Object.freeze([
      { speaker: 'monster-miyaut', face: 'monster-defiant', mood: 'impact', text: 'Desta vez vocês venceram.' },
      { speaker: 'himiko', face: 'himiko-warm', mood: 'resolve', text: 'Ameaça eliminada. Sua invasão acabou.' },
      { speaker: 'miyaut', face: 'miyaut-furious', mood: 'threat', text: 'Não acabou. Voltaremos melhores e mais fortes.', options: [
        { id: 'end', label: 'ENCERRAR LIVE', script: 'ending' },
        { id: 'infinite', label: 'MODO INFINITO', script: 'infinite' }
      ] }
    ]),
    ending: Object.freeze([
      { speaker: 'azarath', face: 'azarath-relieved', mood: 'relief', text: 'Conseguimos, Himiko. Minha live está salva.' },
      { speaker: 'himiko', face: 'himiko-warm', mood: 'warm', text: 'E o chat está pedindo sua próxima transmissão.' },
      { speaker: 'azarath', face: 'azarath-relieved', mood: 'warm', text: 'Depois de comida e umas oito horas de sono. Boa noite, Himiko.' }
    ]),
    infinite: Object.freeze([
      { speaker: 'azarath', face: 'azarath-alarm', mood: 'alert', text: 'Himiko… eles ainda estão vindo.' },
      { speaker: 'himiko', face: 'himiko-determined', mood: 'resolve', text: 'Confirmado. Posso mantê-los longe.' },
      { speaker: 'azarath', face: 'azarath-alarm', mood: 'urgent', text: 'Então fica comigo até o fim da live.' },
      { speaker: 'himiko', face: 'himiko-determined', mood: 'impact', text: 'Sempre. Iniciando protocolo infinito.' }
    ])
  });

  const session = { active: false, scene: '', index: 0, queue: [], returnState: 'play', choice: null, played: new Set() };
  const automated = Boolean(globalThis.__HIMIKO_TEST__);

  function cleanInput() {
    mouse.down = false;
    for (const code of Object.keys(key)) key[code] = false;
    P.moving = false;
  }
  function current() { return session.queue[session.index] || null; }
  function portraitFor(line) { return expressions[line?.face] || portraits[line?.speaker] || portraits.himiko; }
  const moodStatus = Object.freeze({
    alert: 'ALERTA DE SINAL', urgent: 'PRIORIDADE MÁXIMA', scan: 'ANALISANDO PACOTES', resolve: 'PROTOCOLO ATIVO',
    taunt: 'TRANSMISSÃO HOSTIL', glitch: 'SINAL CORROMPIDO', hurt: 'FALHA EMOCIONAL', rage: 'ERRO CRÍTICO',
    truth: 'CANAL ABERTO', impact: 'NÓ TERMINAL', threat: 'AMEAÇA PERSISTENTE', relief: 'SINAL ESTÁVEL', warm: 'LINK SEGURO'
  });
  function playLineDrama(line) {
    const mood = line?.mood || '';
    const sound = { alert: 'warning', urgent: 'warning', scan: 'uiHover', resolve: 'secret', taunt: 'bossPattern', glitch: 'glitchFlicker', hurt: 'card', rage: 'bossSpecial', truth: 'card', impact: 'boss', threat: 'bossStage', relief: 'bonusPerfect', warm: 'fragment' }[mood] || 'uiHover';
    try { sfx(sound, mood === 'impact' ? .12 : .03); } catch (_) {}
    if (mood === 'glitch') try { sfx('glitch', .04); } catch (_) {}
    const shake = { urgent: 1.2, rage: 1.8, impact: 2.3, threat: 1.5, alert: .65 }[mood] || 0;
    const flash = { urgent: .08, rage: .12, impact: .16, threat: .09 }[mood] || 0;
    if (shake && typeof screenShake !== 'undefined') screenShake = Math.max(screenShake, shake);
    if (flash && typeof screenFlash !== 'undefined') screenFlash = Math.max(screenFlash, flash);
  }
  function render() {
    const line = current();
    if (!line) return;
    const speaker = line.speaker || 'himiko';
    const options = Array.isArray(line.options) && line.options.length;
    const mood = line.mood || 'neutral';
    root.className = 'dialogue-layer active';
    root.innerHTML = `<section class="cmd-dialogue is-${mood}" data-speaker="${speaker}" data-mood="${mood}" onclick="HimikoDialogue.next()">
      <img class="cmd-portrait" src="${portraitFor(line)}?v=${VERSION}" alt="${labels[speaker] || speaker}">
      <div class="cmd-copy"><header class="cmd-title"><strong>${labels[speaker] || speaker}</strong><span>C:\\LIVE\\SECURE&gt;_</span></header>
      <p class="cmd-line">&gt; ${line.text}</p><span class="cmd-status">// ${moodStatus[mood] || 'CANAL ATIVO'}</span>${options
        ? `<div class="cmd-choices">${line.options.map(option => `<button class="cmd-choice" onclick="event.stopPropagation();HimikoDialogue.choose('${option.id}')">${option.label}</button>`).join('')}</div>`
        : '<span class="cmd-prompt">[CLIQUE · ESPAÇO · ENTER]</span>'}</div></section>`;
    playLineDrama(line);
  }
  function finish() {
    const selected = session.choice;
    const scene = session.scene;
    const resume = session.returnState;
    session.active = false; session.queue = []; session.index = 0; session.scene = '';
    root.className = 'dialogue-layer'; root.innerHTML = '';
    if (state === 'dialogue') state = resume;
    cleanInput();
    if (scene === 'ending') globalThis.HimikoFinalDuel?.resolve?.('end');
    if (scene === 'infinite') globalThis.HimikoFinalDuel?.resolve?.('infinite');
    return selected;
  }
  function play(id, options = {}) {
    // Os testes podem abrir uma conversa de propósito, mas nunca devem deixar
    // uma fala automática interromper os cenários de combate existentes.
    if ((automated && !options.test) || session.active || !scripts[id]) return false;
    const once = options.once === true || typeof options.once === 'string';
    const token = typeof options.once === 'string' ? options.once : id;
    if (once && session.played.has(token)) return false;
    if (once) session.played.add(token);
    session.active = true; session.scene = id; session.index = 0; session.queue = scripts[id]; session.choice = null;
    session.returnState = state; state = 'dialogue'; cleanInput(); sfx('card', .05); render();
    return true;
  }
  function next() {
    if (!session.active) return false;
    if (current()?.options?.length) return false;
    session.index += 1;
    if (session.index >= session.queue.length) { finish(); return true; }
    sfx('card', .02); render(); return true;
  }
  function choose(id) {
    const option = current()?.options?.find(item => item.id === id);
    if (!option || !scripts[option.script]) return false;
    session.choice = id; session.scene = option.script; session.queue = scripts[option.script]; session.index = 0;
    sfx('secret', .08); render(); return true;
  }
  function snapshot() { return { version: VERSION, active: session.active, scene: session.scene, index: session.index, speaker: current()?.speaker || null, face: current()?.face || null, mood: current()?.mood || null, choices: current()?.options?.map(item => item.id) || [], portraits: Object.keys(portraits), expressions: Object.keys(expressions) }; }

  window.addEventListener('keydown', event => {
    if (!session.active) return;
    const pressed = String(event.key || '').toLowerCase();
    if (pressed !== ' ' && pressed !== 'enter') return;
    event.preventDefault(); event.stopImmediatePropagation(); next();
  }, true);

  /* A abertura já constrói a arena sozinha. Aqui a história entra no primeiro
     quadro controlável, antes de qualquer vírus conseguir se mover. */
  let openingSeen = false;
  const dialogueUpdate = update;
  update = function (dt) {
    const result = dialogueUpdate(dt);
    if (!openingSeen && !session.active && phase === 1 && state === 'play' && globalThis.HimikoOpeningSequence?.snapshot?.().completed) {
      openingSeen = play('opening', { once: true });
    }
    return result;
  };

  globalThis.HimikoDialogue = Object.freeze({ version: VERSION, play, next, choose, snapshot, portraits: Object.freeze({ ...portraits }), expressions: Object.freeze({ ...expressions }) });
})();
