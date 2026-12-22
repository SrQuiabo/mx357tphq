/* Folhas de sprites geradas para as três ameaças avançadas.
   Cada atlas contém 8 quadros de movimento, 8 de disparo e 8 de dano.
   Caso um arquivo ainda esteja carregando, a arte procedural anterior é usada
   temporariamente: a batalha nunca fica sem inimigo visível. */
(() => {
  'use strict';

  const VERSION = '1.0.0';
  const COLUMNS = 8;
  const ROWS = Object.freeze({ move: 0, shoot: 1, hurt: 2 });
  const previousDetailedVirus = drawDetailedVirus;
  const sheets = Object.freeze({
    /* Estes dois inimigos usam uma pose fixa. Isso elimina o vazamento do
       rifle do Sniper e deixa a leitura da muralha de tiros do DDoS mais
       limpa; os projéteis e telegraphias continuam animados pelo combate. */
    sniper: {
      file: 'assets/viruses/sniper-phishing-sprite-rgba-v1.png', width: 86, height: 115, anchor: .69, fps: 8,
      staticPose: true,
      sourceRows: Object.freeze({ move: 0, shoot: 0, hurt: 0 }),
      offsets: Object.freeze({
        move: Object.freeze([[-9.6, 0], [.2, 0], [.2, 0], [.2, .7], [.2, 0], [.2, 0], [.2, 0], [4.7, .3]]),
        shoot: Object.freeze([[-9.6, 0], [.2, 0], [.2, 0], [.2, .7], [.2, 0], [.2, 0], [.2, 0], [4.7, .3]]),
        hurt: Object.freeze([[-9.6, 0], [.2, 0], [.2, 0], [.2, .7], [.2, 0], [.2, 0], [.2, 0], [4.7, .3]])
      })
    },
    ddos: {
      file: 'assets/viruses/ddos-node-sprite-rgba-v1.png', width: 122, height: 144, anchor: .68, fps: 7,
      staticPose: true,
      sourceRows: Object.freeze({ move: 0, shoot: 0, hurt: 0 })
    },
    threadlock: { file: 'assets/viruses/threadlock-sprite-rgba-v1.png', width: 104, height: 142, anchor: .69, fps: 9 }
  });

  const art = {};
  for (const [type, config] of Object.entries(sheets)) {
    const image = new Image();
    image.src = config.file;
    art[type] = image;
  }

  function isReady(image) {
    return Boolean(image && image.complete && image.naturalWidth > 0 && image.naturalHeight > 0);
  }

  function stateFor(enemy) {
    if (enemy.hit > 0) return 'hurt';
    if (enemy.type === 'sniper') return enemy.sniperDash > 0 || enemy.tele > 0 || String(enemy.attackLabel || '').includes('MIRA') ? 'shoot' : 'move';
    if (enemy.type === 'ddos') return enemy.ddosCharge > 0 || enemy.ddosRows > 0 ? 'shoot' : 'move';
    return enemy.threadState === 'tracking' || enemy.threadState === 'locked' ? 'shoot' : 'move';
  }

  function frameFor(enemy, state, config) {
    if (config.staticPose) {
      enemy.spriteState = 'static';
      enemy.spriteFrame = 0;
      return 0;
    }
    if (!Number.isFinite(enemy._generatedSpritePhase)) enemy._generatedSpritePhase = Math.abs(((enemy.x * 17 + enemy.y * 11) | 0)) % COLUMNS;
    const rate = state === 'hurt' ? 18 : state === 'shoot' ? config.fps + 3 : config.fps;
    const frame = Math.floor(performance.now() / 1000 * rate + enemy._generatedSpritePhase) % COLUMNS;
    enemy.spriteState = state;
    enemy.spriteFrame = frame;
    return frame;
  }

  function drawSheet(enemy, config, image) {
    const state = stateFor(enemy);
    const frame = frameFor(enemy, state, config);
    const sourceWidth = image.naturalWidth / COLUMNS;
    const sourceHeight = image.naturalHeight / 3;
    const [offsetX, offsetY] = config.offsets?.[state]?.[frame] || [0, 0];
    const drawY = Math.round(enemy.y - config.height * config.anchor + offsetY);

    x.save();
    x.imageSmoothingEnabled = false;
    x.drawImage(
      image,
      frame * sourceWidth,
      (config.sourceRows?.[state] ?? ROWS[state]) * sourceHeight,
      sourceWidth,
      sourceHeight,
      Math.round(enemy.x - config.width / 2 + offsetX),
      drawY,
      config.width,
      config.height
    );
    x.restore();
  }

  drawDetailedVirus = function (enemy) {
    const config = sheets[enemy.type];
    const image = art[enemy.type];
    if (!config || !isReady(image)) return previousDetailedVirus(enemy);
    drawSheet(enemy, config, image);
  };

  globalThis.HimikoGeneratedVirusArt = Object.freeze({
    version: VERSION,
    assets: Object.freeze(Object.fromEntries(Object.entries(sheets).map(([type, config]) => [type, config.file]))),
    animation: Object.freeze({ states: Object.freeze(['move', 'shoot', 'hurt']), framesPerState: COLUMNS, pivot: 'centered', transparentAlpha: true }),
    snapshot: () => Object.fromEntries(Object.entries(art).map(([type, image]) => [type, isReady(image)]))
  });
})();
