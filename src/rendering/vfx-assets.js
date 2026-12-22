/* Biblioteca de VFX externos. Mantém os atlas isolados para que o combate
   decida quando usá-los sem acoplar efeitos ao sprite da Himiko. */
(() => {
  'use strict';

  const VERSION = '1.2.0-glitch-anomaly-sheets';
  const ROOT = 'VFX/';
  const image = path => {
    const asset = new Image();
    asset.src = `${ROOT}${path}?v=${VERSION}`;
    return asset;
  };
  const sheet = (path, cols = 5, rows = 3, count = cols * rows) => ({ image: image(path), cols, rows, count: Math.min(cols * rows, count) });

  const sheets = Object.freeze({
    /* A versão 208 se desfaz em fragmentos: ela entra somente quando uma
       camada realmente quebra, nunca em um bloqueio parcial. */
    /* O HexShield possui 5 colunas por 4 linhas reais (20 quadros de
       192×192). Três linhas cortavam quadros no meio e faziam a animação
       saltar verticalmente. */
    shieldBreak: sheet('Pipoya VFX HEXShield/192x192/pipo-btleffect208_192.png', 5, 4),
    bell: sheet('PIPOYA FREE VFX Bell/192x192/pipo-btleffect217_192.png'),
    /* Folhas novas conferidas: grade fixa 8×8 de 100 px. Os quatro últimos
       quadros da última linha são vazios, por isso a animação usa 60 quadros. */
    glitchNebula: sheet('vfx novos/12_nebula_spritesheet.png', 8, 8, 60),
    glitchVortex: sheet('vfx novos/13_vortex_spritesheet.png', 8, 8, 60),
    glitchPhantom: sheet('vfx novos/14_phantom_spritesheet.png', 8, 8, 60),
    glitchCircle: sheet('vfx novos/8_protectioncircle_spritesheet.png', 8, 8, 60)
  });

  const sequences = Object.freeze({
    lightning: Object.freeze([
      image('Effects pack/10 - lightning spark/comp_0004.png'),
      image('Effects pack/10 - lightning spark/comp_0008.png'),
      image('Effects pack/10 - lightning spark/comp_0013.png')
    ]),
    flame: Object.freeze([
      image('Effects pack/8 - flame/comp_0004.png'),
      image('Effects pack/8 - flame/comp_0012.png'),
      image('Effects pack/8 - flame/comp_0021.png')
    ]),
    burst: Object.freeze([
      image('Effects pack/3 - particle splash/comp_0002.png'),
      image('Effects pack/3 - particle splash/comp_0005.png'),
      image('Effects pack/3 - particle splash/comp_0008.png')
    ])
  });

  const ready = asset => Boolean(asset && asset.complete && asset.naturalWidth > 0 && asset.naturalHeight > 0);

  function drawSheet(name, frame, cx, cy, width, height, alpha = 1) {
    const asset = sheets[name];
    if (!asset || !ready(asset.image) || !(alpha > 0)) return false;
    const index = Math.max(0, Math.min(asset.count - 1, frame | 0));
    const sourceWidth = asset.image.naturalWidth / asset.cols;
    const sourceHeight = asset.image.naturalHeight / asset.rows;
    const sx = (index % asset.cols) * sourceWidth;
    const sy = Math.floor(index / asset.cols) * sourceHeight;
    x.save();
    x.imageSmoothingEnabled = false;
    x.globalAlpha = Math.max(0, Math.min(1, alpha));
    x.drawImage(asset.image, sx, sy, sourceWidth, sourceHeight, cx - width / 2, cy - height / 2, width, height);
    x.restore();
    return true;
  }

  function drawSequence(name, frame, cx, cy, width, height, alpha = 1) {
    const list = sequences[name];
    if (!list || !(alpha > 0)) return false;
    const asset = list[Math.max(0, frame | 0) % list.length];
    if (!ready(asset)) return false;
    x.save();
    x.imageSmoothingEnabled = false;
    x.globalAlpha = Math.max(0, Math.min(1, alpha));
    x.drawImage(asset, cx - width / 2, cy - height / 2, width, height);
    x.restore();
    return true;
  }

  globalThis.HimikoVfxAssets = Object.freeze({
    version: VERSION,
    drawSheet,
    drawSequence,
    sheetLayout: name => {
      const asset = sheets[name];
      return asset ? { cols: asset.cols, rows: asset.rows, count: asset.count } : null;
    },
    ready: () => ({
      shieldBreak: ready(sheets.shieldBreak.image), bell: ready(sheets.bell.image),
      glitchNebula: ready(sheets.glitchNebula.image), glitchVortex: ready(sheets.glitchVortex.image),
      glitchPhantom: ready(sheets.glitchPhantom.image), glitchCircle: ready(sheets.glitchCircle.image),
      lightning: sequences.lightning.every(ready), flame: sequences.flame.every(ready), burst: sequences.burst.every(ready)
    })
  });
})();
