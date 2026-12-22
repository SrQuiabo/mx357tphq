/*
 * Duelo final do ciclo infinito.
 * O Monólito Tela Azul é substituído por Miyaut e Shogun: uma dupla que
 * mistura leitura de arena, minijogos e pressão de projéteis sem encerrar a
 * run. A cada dez ciclos de chefes o encontro retorna mais forte.
 */
(() => {
  'use strict';

  const VERSION = '1.9.0-shogun-rebuild';
  const FINAL_BOSS_ID = 9;
  const TETRIS_ARENA_RIGHT = 676;
  const TETRIS_COLUMNS = 10;
  const TETRIS_ROWS = 16;
  const TETRIS_CELL = 14;
  const TETRIS_X = 770;
  const TETRIS_Y = 117;
  const TETRIS_DANGER_ROW = 4;
  const TETRIS_DURATION = 15;
  const TETRIS_READY_TIME = .9;
  const TETRIS_DROP_INTERVAL = .68;
  const TETRIS_LOCK_DELAY = .78;
  const TETRIS_SOFT_DROP_INTERVAL = .11;
  const TETRIS_LOCK_RESETS = 8;
  const CAPTCHA_HEALTH_THRESHOLDS = Object.freeze([.82, .63, .46]);
  /* Alturas visuais calibradas contra a Himiko Full HD (~108 px). A leitura
     da dupla precisa ser imediata: Shogun ágil e menor, Miyaut do mesmo
     porte, Monster Miyaut inequivocamente maior. */
  const FINAL_DUEL_SPRITE_SIZES = Object.freeze({
    shogun: Object.freeze({ width: 116, height: 84 }),
    miyaut: Object.freeze({ width: 122, height: 106 }),
    monster: Object.freeze({ width: 196, height: 142 })
  });
  const FINAL_COLORS = Object.freeze({ miyaut: '#75efff', shogun: '#ff78c9', monster: '#b8ff69', danger: '#ff6d8c', accent: '#ffd36b', panel: '#090b18' });
  /* A estação de Azarath fica no canto superior esquerdo. Miyaut nunca usa
     aquele canto: ele invade os três restantes, opera o notebook e sai antes
     que Himiko consiga cercá-lo. */
  const MIYAUT_CORNERS = Object.freeze([
    Object.freeze({ x: 852, y: 94 }),
    Object.freeze({ x: 105, y: 438 }),
    Object.freeze({ x: 855, y: 438 })
  ]);
  const MIYAUT_APPEAR_TIME = .26;
  const MIYAUT_LAPTOP_TIME = 3;
  const MIYAUT_SMOKE_TIME = 1.05;
  const MIYAUT_VANISH_TIME = .34;
  const MIYAUT_HACK_FRAME = 12;
  const asset = path => { const image = new Image(); image.src = path + '?v=' + VERSION; return image; };
  // Built from the approved RGBA frames by tools/repair-miyaut-animations.py.
  // Shared 768×640 canvas, feet pivot (384,560), constant body reference 360.
  // Pose height and VFX bounds NEVER change the physical scale.
  const miyautSheets = Object.freeze({
    laptop: { image: asset("assets/bosses/bruno-miyauti/laptop-attack-v5-chroma-mask/laptop-rgba.png"), "cols":4,"rows":4,"frames":16,"normalized":true,"family":"miyaut","anchorX":384,"baseline":560,"referenceHeight":360,"frameBounds":[[290,199,195,361],[296,199,197,361],[296,204,188,356],[296,201,226,359],[303,213,196,347],[302,224,209,336],[304,214,218,346],[302,224,242,336],[303,219,236,341],[302,224,240,336],[302,223,242,337],[301,226,256,334],[302,219,250,341],[302,219,181,341],[296,218,208,342],[297,217,182,343]],"allowOverflow":true,"durations":[0.1875,0.1875,0.1875,0.1875,0.1875,0.1875,0.1875,0.1875,0.1875,0.1875,0.1875,0.1875,0.1875,0.1875,0.1875,0.1875],"loop":false },
    smoking: { image: asset("assets/bosses/bruno-miyauti/animation-repair-v1/smoking-rgba.png"), "cols":4,"rows":4,"frames":16,"normalized":true,"family":"miyaut","anchorX":384,"baseline":560,"referenceHeight":360,"frameBounds":[[289,200,193,360],[288,200,195,360],[291,200,188,360],[291,200,187,360],[291,197,187,363],[293,197,184,362],[293,197,182,363],[293,197,184,362],[293,194,185,366],[295,194,180,366],[293,195,185,365],[291,192,188,368],[293,188,185,372],[286,190,198,369],[277,163,215,397],[276,163,217,397]],"allowOverflow":true,"durations":[0.065625,0.065625,0.065625,0.065625,0.065625,0.065625,0.065625,0.065625,0.065625,0.065625,0.065625,0.065625,0.065625,0.065625,0.065625,0.065625],"loop":false }
  });
  const monsterSheets = Object.freeze({
    idle: { image: asset("assets/bosses/bruno-miyauti/animation-repair-v1/idle-rgba.png"), "cols":3,"rows":2,"frames":6,"normalized":true,"family":"monster","anchorX":384,"baseline":560,"referenceHeight":360,"frameBounds":[[264,201,278,359],[261,201,284,359],[263,195,278,365],[264,204,278,356],[264,214,279,346],[264,201,278,359]],"allowOverflow":true,"durations":[0.1,0.18,0.18,0.18,0.18,0.04],"loopFrames":5 },
    walk: { image: asset("assets/bosses/bruno-miyauti/animation-repair-v1/walk-rgba.png"), "cols":4,"rows":2,"frames":8,"normalized":true,"family":"monster","anchorX":384,"baseline":560,"referenceHeight":360,"frameBounds":[[279,201,212,360],[274,202,220,364],[279,209,211,352],[279,201,212,360],[274,212,219,367],[279,201,212,360],[279,206,211,355],[279,201,212,360]],"allowOverflow":true,"durations":[0.08,0.17,0.11,0.09,0.17,0.11,0.09,0.04],"loopFrames":7 },
    dropkick: { image: asset("assets/bosses/bruno-miyauti/animation-repair-v1/dropkick-rgba.png"), "cols":3,"rows":3,"frames":9,"normalized":true,"family":"monster","anchorX":384,"baseline":560,"referenceHeight":360,"frameBounds":[[264,201,278,359],[239,297,289,264],[261,214,245,292],[182,245,402,212],[144,246,479,187],[140,269,487,182],[268,191,232,315],[257,301,253,260],[264,201,278,359]],"allowOverflow":true,"durations":[0.1,0.18,0.08,0.1,0.16,0.14,0.1,0.1,0.06],"loop":false },
    lariat: { image: asset("assets/bosses/bruno-miyauti/animation-repair-v1/lariat-rgba.png"), "cols":3,"rows":3,"frames":9,"normalized":true,"family":"monster","anchorX":384,"baseline":560,"referenceHeight":360,"frameBounds":[[264,201,278,359],[309,204,169,357],[165,198,435,363],[195,200,386,361],[185,194,401,367],[213,193,355,368],[167,193,435,368],[271,194,246,367],[264,201,278,359]],"allowOverflow":true,"durations":[0.1,0.22,0.14413793103448277,0.14413793103448277,0.1703448275862069,0.14413793103448277,0.15724137931034485,0.1,0.08],"loop":false },
    charge: { image: asset("assets/bosses/bruno-miyauti/animation-repair-v1/charge-rgba.png"), "cols":3,"rows":3,"frames":9,"normalized":true,"family":"monster","anchorX":384,"baseline":560,"referenceHeight":360,"frameBounds":[[264,201,278,359],[282,270,227,290],[247,234,333,326],[236,224,361,336],[217,247,421,313],[225,227,402,333],[272,250,300,310],[271,197,277,363],[264,201,278,359]],"allowOverflow":true,"durations":[0.1,0.44,0.09,0.11,0.12,0.1,0.06,0.05,0.05],"loop":false },
    instinct: { image: asset("assets/bosses/bruno-miyauti/animation-repair-v1/instinct-rgba.png"), "cols":4,"rows":3,"frames":12,"normalized":true,"family":"monster","anchorX":384,"baseline":560,"referenceHeight":360,"frameBounds":[[284,202,212,360],[290,202,203,360],[283,201,212,361],[287,199,209,364],[285,201,211,362],[263,202,234,360],[289,202,227,360],[276,202,228,360],[282,198,210,364],[288,208,199,354],[265,202,249,359],[285,201,211,362]],"allowOverflow":true,"durations":[0.12,0.1,0.09,0.09,0.12,0.075,0.075,0.075,0.095,0.085,0.075,0.04],"introFrames":4,"loopStart":4,"loopFrames":7 }
  });
  const monsterCanSheet = Object.freeze({ image: asset("assets/bosses/bruno-miyauti/animation-repair-v1/can-rgba.png"), "cols":4,"rows":4,"frames":13,"normalized":true,"family":"miyaut","anchorX":384,"baseline":560,"referenceHeight":360,"frameBounds":[[277,201,215,360],[269,198,232,363],[261,198,247,363],[284,194,201,367],[280,194,207,367],[284,194,203,367],[287,194,194,367],[288,192,192,369],[275,188,220,373],[273,190,224,371],[232,199,306,362],[280,201,310,360],[277,201,215,360]],"allowOverflow":true,"durations":[0.09,0.07,0.07,0.07,0.13,0.13,0.1,0.08,0.07,0.07,0.07,0.08,0.07],"loop":false });
  const monsterTransformSheet = Object.freeze({ image: asset("assets/bosses/bruno-miyauti/animation-repair-v1/transform-rgba.png"), "cols":4,"rows":4,"frames":16,"normalized":true,"family":"monster","anchorX":384,"baseline":560,"referenceHeight":360,"frameBounds":[[304,293,159,268],[304,291,158,270],[309,285,152,276],[306,336,169,225],[126,181,524,379],[196,206,400,354],[196,206,400,354],[196,206,400,354],[281,202,231,358],[255,181,273,379],[271,200,223,385],[283,201,219,384],[272,201,224,384],[272,201,221,384],[264,201,278,359],[264,201,278,359]],"allowOverflow":true,"durations":[0.08,0.08,0.12,0.14,0.18,0.14,0.14,0.14,0.07,0.12,0.07,0.07,0.07,0.07,0.07,0.1],"loop":false });
  const legacyShogunSheets = globalThis.HimikoShogunArt ? null : Object.freeze({
    idle: { image: asset('assets/shogun/animations/armed-idle/character-sheet.png'), cols: 2, rows: 2, frames: 4, fps: 4, normalized: true, anchorX: 193, baseline: 479, frameHeights: [436, 436, 437, 437], frameBounds: [[112,44,166,436],[113,44,164,436],[112,43,166,437],[112,43,165,437]], allowOverflow: true },
    run: { image: asset('assets/shogun/animations/run/character-sheet.png'), cols: 4, rows: 2, frames: 8, fps: 8, normalized: true, anchorX: [198, 193, 207, 199, 196, 190, 192, 200], baseline: 429, frameHeights: [297, 250, 278, 281, 296, 250, 284, 245], frameBounds: [[1,133,320,297],[18,180,304,250],[77,152,246,278],[10,129,313,281],[8,134,314,296],[18,180,306,250],[66,146,259,284],[28,130,295,245]], allowOverflow: true },
    shoot: { image: asset('assets/shogun/animations/shoot/character-sheet.png'), cols: 5, rows: 1, frames: 5, fps: 10, normalized: true, anchorX: 146, baseline: 494, frameHeights: [441, 441, 441, 441, 442], frameBounds: [[57,54,167,441],[67,54,189,441],[73,54,221,441],[72,54,227,441],[74,53,220,442]], allowOverflow: true },
    capoeira: { image: asset('assets/shogun/animations/capoeira-kick/character-sheet.png'), cols: 4, rows: 1, frames: 4, fps: 9, normalized: true, anchorX: [236, 239, 258, 283], baseline: 494, referenceHeight: 438, frameBounds: [[125,56,223,438],[78,109,322,385],[45,160,425,334],[53,105,460,389]], allowOverflow: true, loop: false },
    dash: { image: asset('assets/shogun/animations/dash/character-sheet.png'), cols: 8, rows: 1, frames: 8, fps: 15, normalized: true, anchorX: [275, 355, 57, 229, 314, 55, 68, 142], baseline: 494, frameHeights: [454, 342, 393, 301, 354, 415, 408, 433], frameBounds: [[145,40,228,454],[243,153,141,342],[0,102,384,393],[0,129,355,301],[74,140,310,354],[0,80,384,415],[0,80,181,408],[15,61,264,433]], allowOverflow: true },
    hurt: { image: asset('assets/shogun/animations/take-damage/character-sheet.png'), cols: 4, rows: 1, frames: 4, fps: 12, normalized: true, anchorX: [246, 341, 21, 119], baseline: 497, frameHeights: [441, 437, 430, 441], frameBounds: [[169,57,164,441],[254,62,130,437],[0,62,87,430],[41,57,165,441]], allowOverflow: true }
  });
  const shogunCapoeiraVfxSheet = globalThis.HimikoShogunArt ? null : Object.freeze({ image: asset('assets/shogun/animations/capoeira-kick/vfx-sheet.png'), cols: 4, rows: 1, frames: 4, normalized: true, anchorX: [236, 239, 258, 283], baseline: 494, referenceHeight: 438, frameBounds: [null,[191,289,218,184],[174,146,308,337],[162,75,413,415]], allowOverflow: true });
  const shogunArt = globalThis.HimikoShogunArt;
  const shogunSheets = shogunArt ? Object.freeze(Object.fromEntries(Object.entries(shogunArt.sheets).map(([name, meta]) => [name, { ...meta, image: asset(meta.path) }]))) : legacyShogunSheets;
  const shogunVfxImage = shogunArt ? asset(shogunArt.vfx.path) : null;
  const shogunBaseImage = shogunArt ? asset('assets/shogun/model/base-transparent.png') : null;
  const captchaBusImages = [new Image(), new Image(), new Image()];
  const captchaCheckboxImage = new Image();
  captchaBusImages[0].src = 'assets/final-duel/captcha/bus-front-livery.jpg?v=1';
  captchaBusImages[1].src = 'assets/final-duel/captcha/bus-amphibus.jpg?v=1';
  captchaBusImages[2].src = 'assets/final-duel/captcha/car-front.jpg?v=1';
  captchaCheckboxImage.src = 'assets/final-duel/captcha/checkbox-cc0.svg?v=1';
  const TETROMINOES = Object.freeze([
    Object.freeze([[0, 1], [1, 1], [2, 1], [3, 1]]),
    Object.freeze([[0, 0], [1, 0], [0, 1], [1, 1]]),
    Object.freeze([[1, 0], [0, 1], [1, 1], [2, 1]]),
    Object.freeze([[1, 0], [2, 0], [0, 1], [1, 1]]),
    Object.freeze([[0, 0], [1, 0], [1, 1], [2, 1]]),
    Object.freeze([[0, 0], [0, 1], [1, 1], [2, 1]]),
    Object.freeze([[2, 0], [0, 1], [1, 1], [2, 1]])
  ]);

  let duel = null;

  function live() { return Boolean(duel && duel.active && state === 'play' && !P.bonus); }
  function fighter(role) { return enemies.find(enemy => enemy.finalDuel && enemy.finalRole === role && !enemy.dead); }
  function combatants() { return enemies.filter(enemy => enemy.finalDuel && !enemy.dead); }
  function feedback(text, color, options = {}) {
    if (globalThis.HimikoFeedback?.screen) HimikoFeedback.screen(text, color, options);
    else notice = text;
  }
  function playerFeedback(text, color, options = {}) {
    if (globalThis.HimikoFeedback?.player) HimikoFeedback.player(text, color, options);
    else notice = text;
  }
  function makeBoard() { return Array.from({ length: TETRIS_ROWS }, () => Array(TETRIS_COLUMNS).fill(null)); }
  function seededBoard() {
    const board = makeBoard();
    /* Metade inferior ocupada, mas com folgas irregulares para que a grade
       pareça viva e o jogador consiga escolher onde encaixar cada peça. */
    for (let row = Math.floor(TETRIS_ROWS / 2); row < TETRIS_ROWS; row++) {
      let filled = 0;
      for (let column = 0; column < TETRIS_COLUMNS; column++) {
        if (Math.random() < .56) { board[row][column] = ['#4d87d8', '#7b58c7', '#c9579f', '#4fc4c4'][Math.floor(Math.random() * 4)]; filled += 1; }
      }
      while (filled < 4) { const column = Math.floor(Math.random() * TETRIS_COLUMNS); if (!board[row][column]) { board[row][column] = '#4d87d8'; filled += 1; } }
    }
    return board;
  }
  function cloneCells(cells) { return cells.map(cell => [cell[0], cell[1]]); }
  function refillBag(game) {
    game.bag = [...TETROMINOES.keys()].sort(() => Math.random() - .5);
  }
  function piece(game) {
    if (!game.bag?.length) refillBag(game);
    const id = game.bag.pop();
    return { id, cells: cloneCells(TETROMINOES[id]), x: 3, y: -1, color: ['#72eaff', '#ff74c9', '#a88cff', '#ffe17a', '#8bffb6', '#ff9e68', '#b48cff'][id] };
  }
  function canPlace(game, candidate) {
    return candidate.cells.every(([cx, cy]) => {
      const px = candidate.x + cx, py = candidate.y + cy;
      return px >= 0 && px < TETRIS_COLUMNS && py < TETRIS_ROWS && (py < 0 || !game.board[py][px]);
    });
  }
  function grounded(game, candidate = game.piece) {
    return !canPlace(game, { ...candidate, y: candidate.y + 1 });
  }
  function refreshLock(game) {
    if (!grounded(game)) { game.lockTimer = null; return; }
    if (game.lockTimer !== null && game.lockResets < TETRIS_LOCK_RESETS) {
      game.lockTimer = TETRIS_LOCK_DELAY;
      game.lockResets += 1;
    }
  }
  function clearTetrisLines(game) {
    let cleared = 0;
    for (let row = TETRIS_ROWS - 1; row >= 0; row--) {
      if (!game.board[row].every(Boolean)) continue;
      game.board.splice(row, 1);
      game.board.unshift(Array(TETRIS_COLUMNS).fill(null));
      cleared += 1;
      row += 1;
    }
    if (!cleared) return;
    game.lines += cleared;
    particles.push({ x: TETRIS_ARENA_RIGHT + 125, y: 300, r: 12 + cleared * 4, life: .35, c: '#8cfff0', ring: true });
    playerFeedback(cleared === 4 ? 'TETRIS! LINHAS LIMPAS' : `LINHA${cleared > 1 ? 'S' : ''} LIMPA${cleared > 1 ? 'S' : ''}: +${cleared}`, '#8cfff0', { icon: '▦', gate: 'tetris-line-' + cleared, life: .55, sound: 'card' });
  }
  function randomHackKind() {
    const kinds = ['LENTIDÃO', 'JAM DE DISPARO', 'CURSOR CORROMPIDO'];
    const last = duel?.lastHack || '';
    return kinds.find(kind => kind !== last && Math.random() < .58) || kinds.find(kind => kind !== last) || kinds[0];
  }
  function applyHack(kind = randomHackKind()) {
    if (!live()) return;
    duel.lastHack = kind;
    if (kind === 'LENTIDÃO') duel.slow = Math.max(duel.slow, 1.55);
    else if (kind === 'JAM DE DISPARO') duel.jam = Math.max(duel.jam, 1.38);
    else duel.scramble = Math.max(duel.scramble, 1.7);
    playerFeedback('HACK: ' + kind, FINAL_COLORS.miyaut, { icon: '⌘', gate: 'miyaut-hack-' + kind, life: .9, sound: 'card' });
    particles.push({ x: P.x, y: P.y, r: 9, life: .34, c: FINAL_COLORS.miyaut, vfx: 'burst', vfxMax: .34 });
  }
  function playerHit(circle) {
    if (globalThis.HimikoPlayerHitbox?.intersectsCircle) return HimikoPlayerHitbox.intersectsCircle(circle);
    return Math.hypot(circle.x - P.x, circle.y - P.y) < circle.r + P.r;
  }
  function moveToward(enemy, targetX, targetY, speed, dt) {
    const dx = targetX - enemy.x, dy = targetY - enemy.y, length = Math.hypot(dx, dy) || 1;
    move(enemy, dx / length * speed * dt, dy / length * speed * dt, enemy.r);
  }
  function shogunShot(enemy) {
    const aim = Math.atan2(P.y - enemy.y, P.x - enemy.x);
    for (const spread of [-.115, 0, .115]) {
      const bulletShot = bullet('e', enemy.x, enemy.y, aim + spread, 265, Math.max(3, enemy.shot), 3.6, FINAL_COLORS.shogun, 1);
      bulletShot.visual = 'shogunShot';
      bulletShot.finalDuel = true;
      enemyBullets.push(bulletShot);
    }
    enemy.fireClock = .62;
    /* A janela visual é independente do relógio de recarga. Antes, a
       animação era escolhida por um intervalo de fireClock e podia começar
       no meio do atlas ou ser interrompida cedo demais. */
    enemy.shootAnim = .5;
    enemy.animState = 'shoot';
    enemy.animTime = 0;
    particles.push({ x: enemy.x, y: enemy.y, r: 5, life: .17, c: FINAL_COLORS.shogun });
    sfx('shot', .28);
  }
  function miyautShot(enemy) {
    const aim = Math.atan2(P.y - enemy.y, P.x - enemy.x);
    const packet = bullet('e', enemy.x, enemy.y, aim, 205, Math.max(3, enemy.shot), 5.2, FINAL_COLORS.miyaut, 0, .35);
    packet.visual = 'miyautHack';
    packet.finalDuel = true;
    packet.hackKind = randomHackKind();
    enemyBullets.push(packet);
    enemy.fireClock = 1.48;
    particles.push({ x: enemy.x, y: enemy.y, r: 7, life: .24, c: FINAL_COLORS.miyaut, vfx: 'burst', vfxMax: .24 });
    sfx('shot', .25);
  }
  function createMiyautOperator(base) {
    const first = MIYAUT_CORNERS[0];
    return {
      active: true, invulnerable: true, x: first.x, y: first.y, r: 26,
      corner: 0, state: 'appear', clock: 0, frame: 0, fired: false,
      shot: Math.max(5, base.shot * .42), shieldFlash: 0, shieldFrame: 0,
      smoke: [], sequence: 0
    };
  }
  function miyautSmoke(miyaut, amount = 9) {
    for (let index = 0; index < amount; index++) {
      const angle = Math.PI * 2 * index / amount + Math.random() * .32;
      const speed = 16 + Math.random() * 34;
      miyaut.smoke.push({ x: miyaut.x, y: miyaut.y + 13, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 8, life: .42 + Math.random() * .26, max: .68, r: 4 + Math.random() * 5 });
    }
    particles.push({ x: miyaut.x, y: miyaut.y + 10, r: 8, life: .26, c: FINAL_COLORS.miyaut, vfx: 'burst', vfxMax: .26 });
  }
  function updateMiyautOperator(dt) {
    const miyaut = duel?.miyaut;
    if (!miyaut?.active) return;
    miyaut.shieldFlash = Math.max(0, miyaut.shieldFlash - dt);
    miyaut.smoke.forEach(puff => { puff.life -= dt; puff.x += puff.vx * dt; puff.y += puff.vy * dt; puff.vy -= 6 * dt; puff.r += 12 * dt; });
    miyaut.smoke = miyaut.smoke.filter(puff => puff.life > 0);
    miyaut.clock += dt;
    if (miyaut.state === 'appear') {
      if (miyaut.clock >= MIYAUT_APPEAR_TIME) { miyaut.state = 'laptop'; miyaut.clock = 0; miyaut.frame = 0; miyaut.fired = false; }
      return;
    }
    if (miyaut.state === 'laptop') {
      miyaut.frame = Math.min(15, Math.floor(miyaut.clock * (16 / MIYAUT_LAPTOP_TIME)));
      if (!miyaut.fired && miyaut.frame >= MIYAUT_HACK_FRAME) {
        miyaut.fired = true;
        miyautShot(miyaut);
        playerFeedback('MIYAUT: PACOTE MALICIOSO', FINAL_COLORS.miyaut, { icon: '⌘', gate: 'miyaut-laptop-shot-' + miyaut.sequence, life: .7 });
      }
      if (miyaut.clock >= MIYAUT_LAPTOP_TIME) { miyaut.state = 'smoke'; miyaut.clock = 0; miyaut.frame = 0; }
      return;
    }
    if (miyaut.state === 'smoke') {
      miyaut.frame = Math.min(15, Math.floor(miyaut.clock * (16 / MIYAUT_SMOKE_TIME)));
      if (miyaut.clock >= MIYAUT_SMOKE_TIME) { miyaut.state = 'vanish'; miyaut.clock = 0; miyaut.frame = 15; miyautSmoke(miyaut); }
      return;
    }
    if (miyaut.clock < MIYAUT_VANISH_TIME) return;
    miyaut.corner = (miyaut.corner + 1) % MIYAUT_CORNERS.length;
    const destination = MIYAUT_CORNERS[miyaut.corner];
    miyaut.x = destination.x; miyaut.y = destination.y;
    miyaut.state = 'appear'; miyaut.clock = 0; miyaut.frame = 0; miyaut.fired = false; miyaut.sequence += 1;
    miyautSmoke(miyaut, 7);
  }
  function deflectMiyautShot(shot) {
    const miyaut = duel?.miyaut;
    if (!miyaut?.active || Math.hypot(shot.x - miyaut.x, shot.y - miyaut.y) >= shot.r + miyaut.r) return false;
    miyaut.shieldFlash = .42;
    miyaut.shieldFrame = (miyaut.shieldFrame + 1) % 10;
    particles.push({ x: shot.x, y: shot.y, r: 7, life: .26, c: '#d8faff', vfx: 'burst', vfxMax: .26 });
    sfx('card', .22);
    return true;
  }
  function shogunContactKick(enemy) {
    const dx = P.x - enemy.x, dy = P.y - enemy.y, distance = Math.hypot(dx, dy) || 1;
    /* É uma ferramenta de espaço, não um stun-lock: o golpe só conecta muito
       perto, causa dano reduzido e abre distância para a próxima troca. */
    if (P.dashGhost || P.inv > 0 || distance > enemy.r + P.r + 27) return;
    hurt(Math.max(2, enemy.contact * .56));
    const shove = 66;
    move(P, dx / distance * shove, dy / distance * shove, P.r);
    P.inv = Math.max(P.inv, .18);
    particles.push({ x: P.x, y: P.y, r: 19, life: .3, c: FINAL_COLORS.shogun, ring: true });
    playerFeedback('CAPOEIRA · AFASTADA', FINAL_COLORS.shogun, { icon: '↗', gate: 'shogun-capoeira-hit-' + Math.floor((duel?.clock || 0) * 10), life: .62, sound: 'hit' });
  }
  function updateShogun(enemy, dt) {
    const dx = P.x - enemy.x, dy = P.y - enemy.y, distance = Math.hypot(dx, dy) || 1;
    // Os atlas da Shogun olham para a direita. Ela deve sempre encarar a Himiko
    // enquanto se aproxima, recua ou inicia o chute.
    if (Math.abs(dx) > 1) enemy.facing = dx >= 0 ? 1 : -1;
    enemy.fireClock -= dt;
    enemy.shootAnim = Math.max(0, (enemy.shootAnim || 0) - dt);
    enemy.dashAnim = Math.max(0, (enemy.dashAnim || 0) - dt);
    enemy.hurtAnim = Math.max(0, (enemy.hurtAnim || 0) - dt);
    enemy.kickClock = Math.max(0, (enemy.kickClock || 0) - dt);
    enemy.animTime = (enemy.animTime || 0) + dt;
    enemy.dashClock -= dt;
    if (enemy.hit > 0 && !enemy.hitLatch) { enemy.hitLatch = true; enemy.hurtAnim = .34; }
    if (enemy.hit <= 0) enemy.hitLatch = false;
    if (enemy.kickTime > 0) {
      enemy.kickTime -= dt;
      enemy.animMoving = false;
      if (!enemy.kickHit && enemy.kickTime <= .16) { enemy.kickHit = true; shogunContactKick(enemy); }
      if (enemy.kickTime <= 0) { enemy.kickTime = 0; enemy.animTime = 0; }
      return;
    }
    if (distance < enemy.r + P.r + 34 && enemy.kickClock <= 0 && enemy.dashTime <= 0) {
      enemy.kickClock = 4.6;
      enemy.kickTime = .48;
      enemy.kickHit = false;
      enemy.animState = 'capoeira';
      enemy.animTime = 0;
      playerFeedback('SHOGUN · CAPOEIRA', FINAL_COLORS.shogun, { icon: '◒', gate: 'shogun-capoeira-start-' + Math.floor((duel?.clock || 0) * 10), life: .55 });
      return;
    }
    if (enemy.dashTime > 0) {
      enemy.animMoving = true;
      enemy.dashTime -= dt;
      move(enemy, enemy.dashX * enemy.spd * 3.8 * dt, enemy.dashY * enemy.spd * 3.8 * dt, enemy.r);
    } else {
      const desired = distance > 168 ? 1 : distance < 110 ? -1 : 0;
      enemy.animMoving = desired !== 0;
      move(enemy, dx / distance * enemy.spd * desired * dt, dy / distance * enemy.spd * desired * dt, enemy.r);
    }
    if (enemy.fireClock <= 0) shogunShot(enemy);
    if (enemy.dashClock <= 0 && enemy.dashTime <= 0) {
      enemy.dashX = dx / distance; enemy.dashY = dy / distance; enemy.dashTime = .19; enemy.dashAnim = .53; enemy.dashClock = 3.1;
      particles.push({ x: enemy.x, y: enemy.y, r: 8, life: .26, c: FINAL_COLORS.shogun, vfx: 'burst', vfxMax: .26 });
      playerFeedback('SHOGUN: INVESTIDA', FINAL_COLORS.shogun, { icon: '✦', gate: 'shogun-dash', life: .55 });
    }
  }
  function circleStrike(enemy, target, radius, damage, label, color = FINAL_COLORS.monster) {
    particles.push({ x: target.x, y: target.y, r: radius, life: .34, c: color, ring: true });
    if (!P.dashGhost && P.inv <= 0 && Math.hypot(P.x - target.x, P.y - target.y) < radius + P.r) hurt(damage);
    feedback(label, color, { icon: '✦', gate: 'monster-' + label + '-' + Math.floor((duel?.clock || 0) * 10), life: .48 });
  }
  function monsterAction(enemy, kind, time, target = null) {
    enemy.action = kind; enemy.actionTime = time; enemy.actionTarget = target || { x: P.x, y: P.y };
    enemy.actionHit = false; enemy.animTime = 0; enemy.animState = kind;
  }
  function startSuperiorInstinct(enemy) {
    globalThis.HimikoFinalDrama?.cue?.('instinct', enemy);
    enemy.superInstinct = 5;
    enemy.instinctAnimTime = 0;
    enemy.superTeleportCooldown = 0;
    enemy.action = '';
    enemy.actionTime = 0;
    playerFeedback('INSTINTO SUPERIOR · 5s', FINAL_COLORS.monster, { icon: '◈', gate: 'monster-instinct-' + phase, life: 1.15, sound: 'boss' });
    particles.push({ x: enemy.x, y: enemy.y, r: 58, life: .55, c: FINAL_COLORS.monster, ring: true });
  }
  function clampMonsterSpot(enemy, point) {
    return { x: Math.max(enemy.r + 18, Math.min(W - enemy.r - 18, point.x)), y: Math.max(78 + enemy.r, Math.min(H - enemy.r - 20, point.y)) };
  }
  function monsterSafeTeleport(enemy) {
    const source = { x: enemy.x, y: enemy.y };
    const candidates = [];
    for (const radius of [150, 205, 265]) for (let step = 0; step < 8; step++) {
      const angle = step * Math.PI / 4 + .18;
      candidates.push(clampMonsterSpot(enemy, { x: source.x + Math.cos(angle) * radius, y: source.y + Math.sin(angle) * radius }));
    }
    const safe = candidates.filter(candidate => Math.hypot(candidate.x - P.x, candidate.y - P.y) > 142)
      .sort((left, right) => Math.hypot(left.x - source.x, left.y - source.y) - Math.hypot(right.x - source.x, right.y - source.y))[0] || clampMonsterSpot(enemy, { x: W - source.x, y: H - source.y });
    particles.push({ x: source.x, y: source.y, r: 22, life: .2, c: FINAL_COLORS.monster, vfx: 'burst', vfxMax: .2 });
    enemy.x = safe.x; enemy.y = safe.y; enemy.superFlash = .18;
    particles.push({ x: enemy.x, y: enemy.y, r: 27, life: .25, c: FINAL_COLORS.monster, vfx: 'burst', vfxMax: .25 });
    sfx('dash', .28);
  }
  function beginExecution(enemy) {
    const dx = P.x - enemy.x, dy = P.y - enemy.y, distance = Math.hypot(dx, dy) || 1;
    const behind = clampMonsterSpot(enemy, { x: P.x - dx / distance * 64, y: P.y - dy / distance * 64 });
    particles.push({ x: enemy.x, y: enemy.y, r: 22, life: .2, c: FINAL_COLORS.monster, vfx: 'burst', vfxMax: .2 });
    enemy.x = behind.x; enemy.y = behind.y;
    globalThis.HimikoFinalDrama?.cue?.('execution', enemy);
    enemy.execution = { phase: 'telegraph', time: .66, hit: false };
    enemy.action = 'execution'; enemy.actionTime = .66; enemy.animTime = 0;
    playerFeedback('ATRÁS DE VOCÊ · DASH!', FINAL_COLORS.danger, { icon: '!', gate: 'monster-execution-' + Math.floor((duel?.clock || 0) * 10), life: .72, sound: 'boss' });
  }
  function executionDodge() {
    const dashActive = Boolean(globalThis.HimikoDash?.active?.());
    return dashActive || Boolean(duel?.lastDashAt !== undefined && duel.clock - duel.lastDashAt <= .24);
  }
  function updateMonsterExecution(enemy, dt) {
    const execution = enemy.execution;
    execution.time -= dt;
    if (execution.phase === 'telegraph') {
      if (execution.time > 0) return;
      execution.phase = 'strike'; execution.time = .12; enemy.animTime = 0;
      circleStrike(enemy, { x: P.x, y: P.y }, 48, Math.max(24, enemy.contact * 2.25), 'CORTE FANTASMA', FINAL_COLORS.danger);
      if (executionDodge()) {
        globalThis.HimikoFinalDrama?.cue?.('perfect', P);
        execution.dodged = true; enemy.stun = .72;
        playerFeedback('DASH PERFEITO', '#9dffea', { icon: '✓', gate: 'monster-perfect-dash', life: .65, sound: 'card' });
      }
      return;
    }
    if (execution.time > 0) return;
    enemy.execution = null; enemy.action = ''; enemy.actionTime = 0; enemy.animTime = 0;
  }
  function updateMonsterAction(enemy, dt) {
    if (enemy.execution) { updateMonsterExecution(enemy, dt); return true; }
    if (!enemy.action) return false;
    enemy.actionTime -= dt;
    if (enemy.action === 'dropkick') {
      enemy.airborne = true;
      if (Math.abs(enemy.dropkickX || 0) > .01) enemy.facing = enemy.dropkickX >= 0 ? 1 : -1;
      move(enemy, enemy.dropkickX * enemy.dropkickSpeed * dt, enemy.dropkickY * enemy.dropkickSpeed * dt, enemy.r);
      if (!enemy.actionHit && !P.dashGhost && P.inv <= 0 && playerHit({ x: enemy.x, y: enemy.y, r: enemy.r + 8 })) {
        hurt(Math.max(18, enemy.contact * 1.42));
        enemy.actionHit = true;
        enemy.touch = .72;
        particles.push({ x: P.x, y: P.y, r: 24, life: .3, c: FINAL_COLORS.monster, ring: true });
        playerFeedback('VOADORA DUPLA', FINAL_COLORS.danger, { icon: '!', gate: 'monster-dropkick-hit-' + Math.floor((duel?.clock || 0) * 10), life: .62, sound: 'hit' });
      }
    }
    if (enemy.action === 'rush') {
      if (Math.abs(enemy.rushX || 0) > .01) enemy.facing = enemy.rushX >= 0 ? 1 : -1;
      move(enemy, enemy.rushX * enemy.spd * 4.35 * dt, enemy.rushY * enemy.spd * 4.35 * dt, enemy.r);
      // Pós-imagens discretas tornam a ombrada legível antes mesmo do impacto.
      // Elas não são partículas globais: ficam presas ao golpe e desaparecem logo após ele.
      enemy.rushTrailClock = Math.max(0, (enemy.rushTrailClock || 0) - dt);
      if (enemy.rushTrailClock <= 0) {
        enemy.rushTrailClock = .052;
        enemy.rushTrail.push({ x: enemy.x, y: enemy.y, facing: enemy.facing, frame: monsterAnimation(enemy).frame, life: .26, max: .26 });
        if (enemy.rushTrail.length > 6) enemy.rushTrail.shift();
      }
      if (!enemy.actionHit && !P.dashGhost && P.inv <= 0 && Math.hypot(P.x - enemy.x, P.y - enemy.y) < P.r + enemy.r + 9) {
        hurt(Math.max(16, enemy.contact * 1.32)); enemy.actionHit = true;
      }
    }
    if (enemy.action === 'lariat') {
      /* O golpe tem uma única janela de dano no auge da volta. Em vez de uma
         parede de dano constante, ele premia sair do círculo ou atravessá-lo
         com dash, e deixa uma chance clara de reposicionamento depois. */
      const progress = Math.max(0, Math.min(1, 1 - enemy.actionTime / .76));
      const radius = 56 + Math.sin(Math.PI * progress) * 62;
      if (!enemy.actionHit && progress >= .48 && !P.dashGhost && P.inv <= 0 && Math.hypot(P.x - enemy.x, P.y - enemy.y) < radius + P.r) {
        hurt(Math.max(17, enemy.contact * 1.2));
        enemy.actionHit = true;
        const dx = P.x - enemy.x, dy = P.y - enemy.y, distance = Math.hypot(dx, dy) || 1;
        move(P, dx / distance * 38, dy / distance * 38, P.r);
        P.inv = Math.max(P.inv || 0, .16);
        particles.push({ x: P.x, y: P.y, r: 20, life: .24, c: FINAL_COLORS.monster, ring: true });
        playerFeedback('TORNADO DE BRAÇOS', FINAL_COLORS.danger, { icon: '!', gate: 'monster-lariat-hit-' + Math.floor((duel?.clock || 0) * 10), life: .54, sound: 'hit' });
      }
    }
    if (enemy.actionTime > 0) return true;
    if (['slam','rush','dropkick','lariat'].includes(enemy.action)) globalThis.HimikoFinalDrama?.cue?.('impact', enemy.action === 'slam' ? enemy.actionTarget : enemy);
    if (enemy.action === 'swipe') circleStrike(enemy, enemy.actionTarget, 74, Math.max(14, enemy.contact * 1.1), 'GARRA', FINAL_COLORS.danger);
    if (enemy.action === 'slam') circleStrike(enemy, enemy.actionTarget, 108, Math.max(18, enemy.contact * 1.42), 'IMPACTO', FINAL_COLORS.danger);
    if (enemy.action === 'rushWindup') {
      const dx = P.x - enemy.x, dy = P.y - enemy.y, distance = Math.hypot(dx, dy) || 1;
      enemy.rushX = dx / distance; enemy.rushY = dy / distance;
      enemy.facing = enemy.rushX >= 0 ? 1 : -1;
      enemy.rushTrail = []; enemy.rushTrailClock = 0;
      enemy.action = 'rush'; enemy.actionTime = .42; enemy.actionHit = false; enemy.animTime = 0;
      return true;
    }
    if (enemy.action === 'dropkickWindup') {
      const target = enemy.actionTarget || { x: P.x, y: P.y };
      const dx = target.x - enemy.x, dy = target.y - enemy.y, distance = Math.hypot(dx, dy) || 1;
      enemy.dropkickX = dx / distance; enemy.dropkickY = dy / distance;
      enemy.dropkickSpeed = Math.min(690, Math.max(285, distance / .58));
      enemy.action = 'dropkick'; enemy.actionTime = .58; enemy.actionHit = false; enemy.animTime = 0;
      return true;
    }
    if (enemy.action === 'lariatWindup') {
      enemy.action = 'lariat'; enemy.actionTime = .76; enemy.actionHit = false;
      enemy.animTime = 0;
      particles.push({ x: enemy.x, y: enemy.y + 16, r: 42, life: .42, c: FINAL_COLORS.monster, ring: true });
      sfx('boss', .32);
      return true;
    }
    if (enemy.action === 'dropkick') {
      enemy.airborne = false;
      particles.push({ x: enemy.x, y: enemy.y + 18, r: 34, life: .38, c: FINAL_COLORS.monster, ring: true });
      particles.push({ x: enemy.x, y: enemy.y + 18, r: 10, life: .24, c: '#e8ffd0', vfx: 'burst', vfxMax: .24 });
    }
    // Recovery is stationary: do not slide through the final guard frames.
    if (['rush', 'dropkick', 'lariat'].includes(enemy.action)) {
      enemy.action += 'Recovery'; enemy.actionTime = enemy.action === 'lariatRecovery' ? .18 : .16;
      enemy.animTime = 0;
      return true;
    }
    enemy.action = ''; enemy.actionTime = 0; enemy.animTime = 0;
    return true;
  }
  function updateMonsterMiyaut(enemy, dt) {
    enemy.hit -= dt; enemy.touch -= dt; enemy.animTime = (enemy.animTime || 0) + dt; enemy.moving = false;
    enemy.rushTrail = (enemy.rushTrail || []).map(echo => ({ ...echo, life: echo.life - dt })).filter(echo => echo.life > 0);
    const facingDx = P.x - enemy.x;
    if (!enemy.action && Math.abs(facingDx) > 1) enemy.facing = facingDx >= 0 ? 1 : -1;
    enemy.superFlash = Math.max(0, (enemy.superFlash || 0) - dt);
    enemy.stun = Math.max(0, (enemy.stun || 0) - dt);
    if (enemy.stun > 0) return;
    if (enemy.superInstinct > 0) {
      enemy.instinctAnimTime = (enemy.instinctAnimTime || 0) + dt;
      enemy.superInstinct = Math.max(0, enemy.superInstinct - dt);
      enemy.superTeleportCooldown = Math.max(0, enemy.superTeleportCooldown - dt);
      const beforeX = enemy.x, beforeY = enemy.y;
      moveToward(enemy, P.x, P.y, enemy.spd * .78, dt);
      enemy.moving = Math.hypot(enemy.x - beforeX, enemy.y - beforeY) > .01;
      if (enemy.superInstinct <= 0) beginExecution(enemy);
      return;
    }
    if (updateMonsterAction(enemy, dt)) return;
    const dx = P.x - enemy.x, dy = P.y - enemy.y, distance = Math.hypot(dx, dy) || 1;
    const desired = distance > 86 ? 1 : distance < 58 ? -.36 : 0;
    const beforeX = enemy.x, beforeY = enemy.y;
    move(enemy, dx / distance * enemy.spd * desired * dt, dy / distance * enemy.spd * desired * dt, enemy.r);
    enemy.moving = Math.hypot(enemy.x - beforeX, enemy.y - beforeY) > .01;
    const locomotion = enemy.moving ? 'walk' : 'idle';
    if (enemy.animState !== locomotion) { enemy.animState = locomotion; enemy.animTime = 0; }
    enemy.swipeClock -= dt; enemy.slamClock -= dt; enemy.rushClock -= dt; enemy.dropkickClock -= dt; enemy.lariatClock -= dt; enemy.instinctClock -= dt;
    if (enemy.instinctClock <= 0) { enemy.instinctClock = 10.5; startSuperiorInstinct(enemy); return; }
    if (enemy.dropkickClock <= 0 && distance > 148 && distance < 420) {
      enemy.dropkickClock = 6.1;
      monsterAction(enemy, 'dropkickWindup', .28, { x: P.x, y: P.y });
      playerFeedback('MIYAUT · VOADORA DUPLA', FINAL_COLORS.monster, { icon: '↗', gate: 'monster-dropkick-start-' + Math.floor((duel?.clock || 0) * 10), life: .62 });
      return;
    }
    if (enemy.lariatClock <= 0 && distance < 158) {
      enemy.lariatClock = 7.6;
      monsterAction(enemy, 'lariatWindup', .32, { x: enemy.x, y: enemy.y });
      playerFeedback('MIYAUT · TORNADO DE BRAÇOS', FINAL_COLORS.monster, { icon: '◌', gate: 'monster-lariat-start-' + Math.floor((duel?.clock || 0) * 10), life: .72 });
      return;
    }
    if (enemy.slamClock <= 0) { enemy.slamClock = 5.2; monsterAction(enemy, 'slam', .66, { x: P.x, y: P.y }); return; }
    if (enemy.rushClock <= 0) { enemy.rushClock = 6.4; monsterAction(enemy, 'rushWindup', .54); return; }
    if (distance < 86 && enemy.swipeClock <= 0) { enemy.swipeClock = 1.24; monsterAction(enemy, 'swipe', .4, { x: P.x, y: P.y }); }
  }
  function deflectSuperiorInstinctShot(shot) {
    const monster = fighter('monsterMiyaut');
    if (!monster || monster.superInstinct <= 0 || Math.hypot(shot.x - monster.x, shot.y - monster.y) >= shot.r + monster.r) return false;
    if (monster.superTeleportCooldown <= 0) { monsterSafeTeleport(monster); monster.superTeleportCooldown = .075; }
    particles.push({ x: shot.x, y: shot.y, r: 8, life: .18, c: FINAL_COLORS.monster, vfx: 'burst', vfxMax: .18 });
    return true;
  }
  function updateDuelEnemy(enemy, dt) {
    if (enemy.finalRole === 'monsterMiyaut') { updateMonsterMiyaut(enemy, dt); return; }
    enemy.hit -= dt; enemy.touch -= dt;
    updateShogun(enemy, dt);
    const distance = Math.hypot(P.x - enemy.x, P.y - enemy.y);
    if (!enemy.airborne && !P.dashGhost && distance < P.r + enemy.r + 2 && enemy.touch <= 0) {
      hurt(enemy.contact);
      enemy.touch = .62;
    }
  }
  function healthRatio() {
    const shogun = fighter('shogun');
    return shogun ? Math.max(0, shogun.hp) / Math.max(1, shogun.max) : 0;
  }
  function shogunChallengePending() {
    if (!duel?.active || duel.stage >= 3) return false;
    return duel.captchas < 3 || duel.stage === 1 || Boolean(duel.tetris?.active);
  }
  function holdShogunForChallenge(enemy) {
    if (enemy?.finalRole !== 'shogun' || !shogunChallengePending()) return false;
    const captchaRatio = CAPTCHA_HEALTH_THRESHOLDS[Math.min(duel.captchas, CAPTCHA_HEALTH_THRESHOLDS.length - 1)];
    const floorRatio = duel.tetris?.active ? .08 : duel.captchas >= 3 ? .43 : captchaRatio;
    enemy.dead = false;
    enemy.hp = Math.max(1, enemy.max * floorRatio);
    enemy.hit = Math.max(enemy.hit || 0, .16);
    if (!duel.captcha && duel.captchaCooldown <= 0) {
      if (duel.captchas < 3) startCaptcha(duel.captchas);
      else if (duel.stage === 1) startTetris();
    }
    const gate = duel.tetris?.active ? 'tetris' : duel.captcha ? 'captcha-' + duel.captchas : 'cooldown-' + duel.captchas;
    if (duel.lastGateHold !== gate) {
      duel.lastGateHold = gate;
      playerFeedback(duel.tetris?.active ? 'SHOGUN PROTEGIDA · SOBREVIVA AO TETRIS' : 'SHOGUN PROTEGIDA · ROMPA O CAPTCHA', FINAL_COLORS.accent, { icon: '▣', gate: 'final-gate-' + gate, life: .78, sound: 'card' });
    }
    return true;
  }
  function captchaData(index) {
    if (index === 0) {
      const symbols = ['△', '◇', '○', '×'];
      const answer = Math.floor(Math.random() * symbols.length);
      return { kind: 'glyph', index, symbols, answer, time: 0, timeout: 7.2, lock: .2 };
    }
    if (index === 1) {
      const target = Math.floor(Math.random() * 6);
      const targetSource = Math.random() < .5 ? 0 : 1;
      const choices = Array.from({ length: 6 }, (_, choiceIndex) => ({ source: choiceIndex === target ? targetSource : 2, crop: choiceIndex }));
      return { kind: 'bus', index, choices, target, targetSource, time: 0, timeout: 8.8, lock: .2 };
    }
    return { kind: 'robot', index, checked: false, verify: 0, time: 0, timeout: 7.5, lock: .2 };
  }
  function startCaptcha(index) {
    if (!live() || duel.captcha || duel.captchaCooldown > 0) return;
    duel.captcha = captchaData(index);
    globalThis.HimikoFinalDrama?.cue?.('hack', duel.miyaut);
    /* Não deixa um clique/tiro iniciado antes do desafio vazar para dentro do CAPTCHA. */
    mouse.down = false;
    P.bullets = [];
    duel.lastGateHold = '';
    feedback('CAPTCHA ' + (index + 1) + '/3 · INTRUSÃO DETECTADA', FINAL_COLORS.accent, { icon: '!', gate: 'captcha-start-' + index, life: 1.2, sound: 'card' });
  }
  function captchaFail(message = 'CAPTCHA REJEITADO') {
    if (!duel?.captcha) return;
    applyHack('LENTIDÃO');
    duel.captcha = null;
    duel.captchaCooldown = 1.15;
    feedback(message + ' · TENTE NOVAMENTE', '#ff829d', { icon: '×', gate: 'captcha-fail', life: 1.05, sound: 'boss' });
  }
  function captchaSolved() {
    if (!duel?.captcha) return;
    duel.captchas += 1;
    duel.captcha = null;
    duel.captchaCooldown = 1.35;
    duel.lastGateHold = '';
    enemyBullets = enemyBullets.filter(bulletShot => !bulletShot.finalDuel || bulletShot.visual !== 'miyautHack');
    feedback('CAPTCHA RESOLVIDO · ' + duel.captchas + '/3', '#8cffcb', { icon: '✓', gate: 'captcha-solved-' + duel.captchas, life: 1.1, sound: 'card' });
  }
  function startTetris() {
    if (!live() || duel.tetris) return;
    duel.stage = 2;
    const game = { board: seededBoard(), active: true, bag: [], piece: null, next: null, drop: TETRIS_DROP_INTERVAL, elapsed: 0, ready: TETRIS_READY_TIME, lockTimer: null, lockResets: 0, softDropTimer: 0, pieces: 0, lines: 0, duration: TETRIS_DURATION, inputAt: 0 };
    refillBag(game);
    game.piece = piece(game);
    game.next = piece(game);
    duel.tetris = game;
    globalThis.HimikoFinalDrama?.cue?.('hack', duel.miyaut);
    enemyBullets = enemyBullets.filter(bulletShot => !bulletShot.finalDuel);
    feedback('FALHA CRÍTICA · SOBREVIVA 15s · TIRO LIBERADO', FINAL_COLORS.accent, { icon: '▦', gate: 'tetris-start', life: 1.35, sound: 'boss' });
  }
  function tetrisMove(dx, dy) {
    const game = duel?.tetris;
    if (!game?.active || !game.piece) return false;
    const candidate = { ...game.piece, x: game.piece.x + dx, y: game.piece.y + dy };
    if (!canPlace(game, candidate)) return false;
    game.piece = candidate;
    if (!dy) refreshLock(game);
    return true;
  }
  function tetrisRotate() {
    const game = duel?.tetris;
    if (!game?.active || !game.piece) return false;
    const rotated = game.piece.cells.map(([cx, cy]) => [1 - cy, cx]);
    for (const kick of [0, -1, 1, -2, 2]) {
      const candidate = { ...game.piece, x: game.piece.x + kick, cells: rotated };
      if (!canPlace(game, candidate)) continue;
      game.piece = candidate;
      refreshLock(game);
      return true;
    }
    return false;
  }
  function tetrisLock() {
    const game = duel?.tetris;
    if (!game?.active || !game.piece) return;
    game.lockTimer = null;
    for (const [cx, cy] of game.piece.cells) {
      const px = game.piece.x + cx, py = game.piece.y + cy;
      if (py < 0) { tetrisLose('PILHA CRUZOU A LINHA'); return; }
      game.board[py][px] = game.piece.color;
    }
    if (game.board.slice(0, TETRIS_DANGER_ROW + 1).some(row => row.some(Boolean))) { tetrisLose('PILHA CRUZOU A LINHA'); return; }
    clearTetrisLines(game);
    game.pieces += 1;
    game.piece = game.next;
    game.next = piece(game);
    game.drop = TETRIS_DROP_INTERVAL;
    game.lockResets = 0;
    if (!canPlace(game, game.piece)) tetrisLose('NOVA PEÇA SEM ESPAÇO');
  }
  function tetrisLose(reason = 'FALHA NO TETRIS') {
    const game = duel?.tetris;
    if (!game) return;
    game.active = false; duel.active = false; duel.tetris = null; enemyBullets = [];
    P.hp = 0; state = 'dead'; paused = false;
    O.style.display = 'flex';
    O.innerHTML = `<div class="panel"><h1 class="logo">FIM DO RITUAL</h1><p class="sub">${reason}<br>HIMIKO FOI SUPERADA NA FALHA CRÍTICA.</p><button class="btn" onclick="location.reload()">COMEÇAR DO ZERO</button></div>`;
    sfx('boss', .55);
  }
  function finishTetris() {
    if (!duel?.tetris) return;
    duel.tetris.active = false;
    duel.tetris = null;
    duel.stage = 3;
    globalThis.HimikoFinalDrama?.cue?.('restore', P);
    feedback('SISTEMA RECUPERADO · PODERES RESTAURADOS', '#8cffcb', { icon: '✓', gate: 'tetris-complete', life: 1.15, sound: 'boss' });
    enemyBullets = enemyBullets.filter(bulletShot => !bulletShot.finalDuel);
  }
  function updateTetris(dt) {
    const game = duel?.tetris;
    if (!game?.active) return;
    if (game.ready > 0) { game.ready = Math.max(0, game.ready - dt); return; }
    game.elapsed += dt;
    if (game.elapsed >= game.duration) { finishTetris(); return; }
    game.softDropTimer -= dt;
    if (key.s && game.softDropTimer <= 0) {
      game.softDropTimer = TETRIS_SOFT_DROP_INTERVAL;
      if (!tetrisMove(0, 1) && game.lockTimer === null) game.lockTimer = TETRIS_LOCK_DELAY;
    }
    if (game.lockTimer !== null) {
      game.lockTimer -= dt;
      if (game.lockTimer <= 0) { tetrisLock(); return; }
    }
    game.drop -= dt;
    if (game.drop <= 0) {
      game.drop = TETRIS_DROP_INTERVAL;
      if (!tetrisMove(0, 1) && game.lockTimer === null) game.lockTimer = TETRIS_LOCK_DELAY;
    }
  }
  function updateCaptcha(dt) {
    if (!duel) return;
    duel.captchaCooldown = Math.max(0, duel.captchaCooldown - dt);
    const challenge = duel.captcha;
    if (!challenge) return;
    challenge.time += dt;
    challenge.lock = Math.max(0, challenge.lock - dt);
    if (challenge.time >= challenge.timeout) captchaFail('TEMPO ESGOTADO');
    if (challenge.kind === 'robot' && challenge.checked && challenge.lock <= 0) {
      challenge.verify += dt;
      if (challenge.verify >= .62) captchaSolved();
    }
  }
  function updateEncounter(dt) {
    if (!live()) return;
    duel.clock = (duel.clock || 0) + dt;
    duel.slow = Math.max(0, duel.slow - dt);
    duel.jam = Math.max(0, duel.jam - dt);
    duel.scramble = Math.max(0, duel.scramble - dt);
    updateCaptcha(dt);
    if (duel.stage === 1 && !duel.captcha && duel.captchaCooldown <= 0 && duel.captchas < 3) {
      if (healthRatio() <= CAPTCHA_HEALTH_THRESHOLDS[duel.captchas]) startCaptcha(duel.captchas);
    }
    if (duel.stage === 1 && duel.captchas === 3 && !duel.captcha && duel.captchaCooldown <= 0 && healthRatio() <= .43) startTetris();
    updateTetris(dt);
    if (duel.transition) {
      const before = duel.transition.time;
      duel.transition.time += dt;
      if (before < animationDuration(monsterCanSheet) && duel.transition.time >= animationDuration(monsterCanSheet)) globalThis.HimikoFinalDrama?.cue?.('transform', duel.transition);
      if (duel.transition.time >= duel.transition.duration) finishMonsterTransformation();
    }
  }
  function createMonsterMiyaut(base) {
    const scale = 1 + (base.bossAscension || 0) * .08;
    return {
      ...base, x: base.x, y: base.y, r: 37, max: Math.max(1, base.max * .82), hp: Math.max(1, base.max * .82),
      /* A base é a Shogun recém-derrotada. Nunca propague `dead:true` para
         a segunda forma, ou o loop a removerá antes do primeiro quadro. */
      dead: false, entering: false, boss: false, finalDuel: true, finalRole: 'monsterMiyaut', finalName: 'MONSTER MIYAUT', color: FINAL_COLORS.monster, facing: -1,
      mark: 'M', spd: 148 * scale, contact: Math.max(14, base.contact * .94), shot: 0, hit: 0, touch: 0,
      animTime: 0, moving: false, airborne: false, action: '', actionTime: 0, actionTarget: null, rushTrail: [], rushTrailClock: 0, swipeClock: .72, slamClock: 3.2, rushClock: 5.15, dropkickClock: 2.7, lariatClock: 4.15,
      instinctClock: 7.4, superInstinct: 0, superTeleportCooldown: 0, superFlash: 0, execution: null, stun: 0
    };
  }
  function beginMonsterTransformation(source) {
    if (!duel || duel.transition || duel.monster) return;
    duel.fallenShogun = { ...source, shogunDefeated: true, shogunDefeatTime: 0, hurtAnim: 0, animTime: 0, shootAnim: 0, dashAnim: 0, dashTime: 0, kickTime: 0, animMoving: false, shogunTrail: [] };
    globalThis.HimikoFinalDrama?.cue?.('loss', source);
    const origin = duel.miyaut?.active ? { x: duel.miyaut.x, y: duel.miyaut.y } : { x: source.x, y: source.y };
    // The top corner fits the regular form, but not the larger silhouette.
    // Stage the cinematic inside the arena, then lock its ground throughout.
    origin.y = Math.max(origin.y, FINAL_DUEL_SPRITE_SIZES.monster.height + 60 - 29);
    if (duel.miyaut) duel.miyaut.active = false;
    enemyBullets = enemyBullets.filter(bulletShot => !bulletShot.finalDuel);
    duel.stage = 4;
    duel.transition = { x: origin.x, y: origin.y, groundY: origin.y + 29, base: { ...source }, time: 0, duration: animationDuration(monsterCanSheet) + animationDuration(monsterTransformSheet) };
    objective = { kind: 'clear', text: 'SOBREVIVA · MONSTER MIYAUT DESPERTA' };
    feedback('SHOGUN CAIU · MIYAUT BEBE MONSTER', FINAL_COLORS.accent, { icon: '!', gate: 'monster-can-' + phase, life: 1.25, sound: 'boss' });
    sfx('boss', .48);
    globalThis.HimikoDialogue?.play?.('shogun-defeat', { once: 'shogun-defeat-' + phase });
  }
  function finishMonsterTransformation() {
    const transition = duel?.transition;
    if (!transition) return;
    const monster = createMonsterMiyaut(transition.base);
    monster.x = transition.x; monster.y = transition.groundY - 56;
    enemies = [monster]; aliveTarget = 1;
    duel.monster = monster; duel.transition = null;
    globalThis.HimikoFinalDrama?.cue?.('arrival', monster);
    objective = { kind: 'clear', text: 'DERROTE MONSTER MIYAUT' };
    feedback('MONSTER MIYAUT · SEM DISPAROS · SEM PIEDADE', FINAL_COLORS.monster, { icon: '✦', gate: 'monster-enter-' + phase, life: 1.4, sound: 'boss' });
    particles.push({ x: monster.x, y: monster.y, r: 66, life: .55, c: FINAL_COLORS.monster, ring: true });
  }
  function spawnFinalDuel(base) {
    const scale = 1 + (base.bossAscension || 0) * .08;
    const shogun = {
      ...base, x: 688, y: 332, r: 30, max: base.max * 1.14, hp: base.max * 1.14,
      boss: false, finalDuel: true, finalRole: 'shogun', finalName: 'SHOGUN', color: FINAL_COLORS.shogun,
      mark: 'S', spd: 136 * scale, contact: Math.max(10, base.contact * .64), shot: Math.max(6, base.shot * .48), hit: 0, touch: 0, fireClock: .46, shootAnim: 0, hurtAnim: 0, hitLatch: false, animState: 'idle', animTime: 0, animMoving: false, facing: -1, dashClock: 2.25, dashTime: 0, dashAnim: 0, kickClock: 2.5, kickTime: 0, kickHit: false
    };
    enemies = [shogun];
    enemyBullets = [];
    aliveTarget = 1;
    objective = { kind: 'clear', text: 'DERRUBE SHOGUN · EVITE O HACKER' };
    notice = 'NÓ TERMINAL · SHOGUN & MIYAUT';
    duel = { active: true, stage: 1, clock: 0, captchas: 0, captcha: null, captchaCooldown: 1.15, tetris: null, slow: 0, jam: 0, scramble: 0, lastHack: '', miyaut: createMiyautOperator(base) };
    globalThis.HimikoFinalDrama?.cue?.('entrance', shogun);
    feedback('NÓ TERMINAL · SHOGUN NA ARENA · MIYAUT INATINGÍVEL', FINAL_COLORS.accent, { icon: '⌘', gate: 'final-duel-enter-' + phase, life: 1.45, sound: 'boss' });
    globalThis.HimikoDialogue?.play?.('final-enter', { once: 'final-enter-' + phase });
  }
  function drawLabel(enemy) {
    const width = enemy.finalRole === 'miyaut' ? 104 : enemy.finalRole === 'monsterMiyaut' ? 96 : 66;
    const labelGap = enemy.finalRole === 'monsterMiyaut' ? 56 : enemy.finalRole === 'shogun' ? 46 : 31;
    const y = enemy.y - enemy.r - labelGap;
    x.save(); x.textAlign = 'center'; x.fillStyle = '#05050cdd'; x.fillRect(enemy.x - width / 2, y - 9, width, 15);
    x.strokeStyle = enemy.color; x.lineWidth = 1; x.strokeRect(enemy.x - width / 2 + .5, y - 8.5, width - 1, 14);
    x.fillStyle = '#fff'; x.font = '5px "Press Start 2P"'; x.fillText(enemy.finalName, enemy.x, y + 1); x.restore();
  }
  function imageReady(image) { return Boolean(image?.complete && image.naturalWidth > 0 && image.naturalHeight > 0); }
  const animationFrameCache = new WeakMap();
  const animationFrameFailures = new WeakSet();
  function inspectSheet(sheet) {
    if (!sheet?.normalized || !imageReady(sheet.image) || typeof document === 'undefined' || animationFrameFailures.has(sheet)) return null;
    const width = sheet.image.naturalWidth, height = sheet.image.naturalHeight;
    const cached = animationFrameCache.get(sheet);
    if (cached?.width === width && cached.height === height) return cached;
    try {
      const frameWidth = Math.floor(width / sheet.cols), frameHeight = Math.floor(height / sheet.rows);
      const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) return null;
      context.clearRect(0, 0, width, height); context.drawImage(sheet.image, 0, 0);
      const bounds = [];
      for (let index = 0; index < sheet.frames; index++) {
        const sourceX = (index % sheet.cols) * frameWidth, sourceY = Math.floor(index / sheet.cols) * frameHeight;
        const pixels = context.getImageData(sourceX, sourceY, frameWidth, frameHeight).data;
        let minX = frameWidth, minY = frameHeight, maxX = -1, maxY = -1;
        for (let py = 0; py < frameHeight; py++) for (let px = 0; px < frameWidth; px++) {
          if (pixels[(py * frameWidth + px) * 4 + 3] <= 8) continue;
          if (px < minX) minX = px; if (px > maxX) maxX = px;
          if (py < minY) minY = py; if (py > maxY) maxY = py;
        }
        bounds.push(maxX < 0 ? { x: 0, y: 0, w: frameWidth, h: frameHeight } : { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 });
      }
      const result = { width, height, frameWidth, frameHeight, bounds, referenceHeight: Math.max(...bounds.map(frame => frame.h)), maxWidth: Math.max(...bounds.map(frame => frame.w)) };
      animationFrameCache.set(sheet, result);
      return result;
    } catch (error) {
      /* Ao abrir pelo .bat, o jogo usa file://. Alguns navegadores permitem
         desenhar PNG local, mas bloqueiam getImageData por segurança. Antes,
         essa exceção interrompia o draw inteiro: Shogun, Miyaut e todos os
         CAPTCHAs desapareciam juntos. Marque a folha e use o quadro RGBA
         completo; no servidor local a normalização precisa continua ativa. */
      animationFrameFailures.add(sheet);
      return null;
    }
  }
  function drawSheet(sheet, frame, centerX, baselineY, width, height, alpha = 1, flipX = false) {
    if (!imageReady(sheet?.image)) return false;
    const index = Math.max(0, Math.min(sheet.frames - 1, frame | 0));
    const sourceWidth = sheet.image.naturalWidth / sheet.cols, sourceHeight = sheet.image.naturalHeight / sheet.rows;
    const sx = (index % sheet.cols) * sourceWidth, sy = Math.floor(index / sheet.cols) * sourceHeight;
    x.save(); x.imageSmoothingEnabled = false; x.globalAlpha = alpha;
    // Espelha em torno do pivô do ator, nunca em torno do canto do canvas.
    // Assim o chão e os recortes calibrados não deslizam ao mudar de direção.
    if (flipX) { x.translate(centerX * 2, 0); x.scale(-1, 1); }
    try {
      /* As folhas dos chefes já possuem recortes calibrados. Não tente ler
         pixels do canvas nesses casos: ao abrir o jogo pelo atalho (file://),
         alguns navegadores bloqueiam essa leitura e todos os sprites podiam
         falhar no mesmo frame. A leitura automática fica apenas como plano B
         para uma folha sem calibração. */
      const hasCalibratedFrames = Array.isArray(sheet.frameBounds) && sheet.frameBounds.length >= sheet.frames;
      const metrics = hasCalibratedFrames ? null : inspectSheet(sheet);
      // Os atlas calibrados são salvos de forma compacta como [x, y, largura, altura].
      // O renderizador, porém, trabalha com campos nomeados. Sem essa conversão a largura
      // e a altura viravam undefined, o drawImage falhava e os chefes desapareciam.
      const rawBounds = hasCalibratedFrames ? sheet.frameBounds[index] : metrics?.bounds[index];
      const bounds = Array.isArray(rawBounds)
        ? { x: rawBounds[0], y: rawBounds[1], w: rawBounds[2], h: rawBounds[3] }
        : rawBounds;
      if (sheet.normalized && bounds) {
      /* Os atlas têm margens transparentes diferentes por pose. Recortar
         apenas o conteúdo e ancorar todos os quadros pelos pés elimina o
         “salto” lateral/vertical sem alterar a arte original. A escala usa a
         altura da pose idle como referência, então corrida e dash podem ser
         naturalmente mais baixos, mas nunca mudam de tamanho por margem. */
      const calibratedHeight = Array.isArray(sheet.frameHeights) ? sheet.frameHeights[index] : sheet.referenceHeight;
      const referenceHeight = Math.max(1, calibratedHeight || sheet.referenceHeight || metrics?.referenceHeight || sourceHeight);
      let scale = height / referenceHeight * (sheet.scaleBoost || 1);
      /* O limite horizontal usa a maior pose do atlas inteiro. Assim um
         braço aberto não reduz somente aquele quadro e cria a impressão de
         que o personagem encolheu no meio da animação. */
      if (!sheet.allowOverflow && metrics?.maxWidth && metrics.maxWidth * scale > width) scale = width / metrics.maxWidth;
      const drawWidth = bounds.w * scale, drawHeight = bounds.h * scale;
      const configuredAnchor = Array.isArray(sheet.anchorX) ? sheet.anchorX[index] : sheet.anchorX;
      const anchorX = Number.isFinite(configuredAnchor) ? configuredAnchor : bounds.x + bounds.w / 2;
      const configuredBaseline = Array.isArray(sheet.baseline) ? sheet.baseline[index] : sheet.baseline;
      const anchorBaseline = Number.isFinite(configuredBaseline) ? configuredBaseline : bounds.y + bounds.h;
      const drawX = centerX - (anchorX - bounds.x) * scale;
      const drawY = baselineY - (anchorBaseline - bounds.y) * scale;
        x.drawImage(sheet.image, sx + bounds.x, sy + bounds.y, bounds.w, bounds.h, drawX, drawY, drawWidth, drawHeight);
      } else {
        x.drawImage(sheet.image, sx, sy, sourceWidth, sourceHeight, centerX - width / 2, baselineY - height, width, height);
      }
      return true;
    } catch (error) {
      return false;
    } finally {
      x.restore();
    }
  }
  function drawMiyaut() {
    const miyaut = duel?.miyaut;
    if (!miyaut?.active) return;
    const vanish = miyaut.state === 'vanish' ? Math.max(0, 1 - miyaut.clock / MIYAUT_VANISH_TIME) : 1;
    const appear = miyaut.state === 'appear' ? Math.min(1, miyaut.clock / MIYAUT_APPEAR_TIME) : 1;
    const alpha = Math.max(.08, vanish * appear);
    const smoking = miyaut.state === 'smoke' || miyaut.state === 'vanish';
    const frame = miyaut.state === 'laptop' || miyaut.state === 'smoke' ? miyaut.frame : (miyaut.state === 'vanish' ? 15 : 0);
    const sheet = smoking ? miyautSheets.smoking : miyautSheets.laptop;
    const size = FINAL_DUEL_SPRITE_SIZES.miyaut;
    if (!drawSheet(sheet, frame, miyaut.x, miyaut.y + 29, size.width, size.height, alpha)) {
      x.save(); x.globalAlpha = alpha; x.fillStyle = '#0c1424'; x.fillRect(miyaut.x - 22, miyaut.y - 18, 44, 44); x.strokeStyle = FINAL_COLORS.miyaut; x.strokeRect(miyaut.x - 22, miyaut.y - 18, 44, 44); x.restore();
    }
    for (const puff of miyaut.smoke) { const fade = Math.max(0, puff.life / puff.max); x.save(); x.globalAlpha = fade * .42; x.fillStyle = '#8beeff'; x.beginPath(); x.arc(puff.x, puff.y, puff.r, 0, Math.PI * 2); x.fill(); x.restore(); }
    if (miyaut.shieldFlash > 0) {
      const progress = 1 - miyaut.shieldFlash / .42;
      const assets = globalThis.HimikoVfxAssets;
      const drawn = assets?.drawSheet?.('shieldBreak', 10 + Math.min(9, Math.floor(progress * 10)), miyaut.x, miyaut.y, 88 + progress * 20, 88 + progress * 20, Math.min(.62, miyaut.shieldFlash * 1.75));
      if (!drawn) { x.save(); x.globalAlpha = miyaut.shieldFlash * 1.5; x.strokeStyle = '#c5f9ff'; x.lineWidth = 2; x.beginPath(); x.arc(miyaut.x, miyaut.y, miyaut.r + 10, 0, Math.PI * 2); x.stroke(); x.restore(); }
    }
    drawLabel({ x: miyaut.x, y: miyaut.y, r: miyaut.r, finalRole: 'miyaut', finalName: 'BRUNO MIYAUT', color: FINAL_COLORS.miyaut });
  }
  function drawShogun(enemy) {
    const animation = globalThis.HimikoShogunAnimation;
    if (animation && shogunArt) {
      const conversation = globalThis.HimikoDialogue?.snapshot?.();
      const pose = animation.pose(enemy, conversation);
      const sheet = shogunSheets[pose.name], size = FINAL_DUEL_SPRITE_SIZES.shogun;
      const low = globalThis.HimikoSettings?.get?.().graphics === 'low';
      const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
      const scale = size.height / 360, ground = enemy.y + 41;
      if (!low && !reduced && enemy.dashTime > 0) for (const [index, trail] of (enemy.shogunTrail || []).entries()) {
        drawSheet(shogunSheets.dash, trail.frame, trail.x, trail.y + 41, size.width, size.height, .09 + index * .05, (trail.facing || 1) < 0);
      }
      if (pose.name === 'capoeira' && pose.frame >= 2 && pose.frame <= 5) {
        const fx = pose.frame === 2 ? 0 : pose.frame === 3 ? 1 : pose.frame === 4 ? 2 : 3;
        drawShogunEffect(1, fx, enemy.x + (pose.flipX ? -24 : 24), ground - 30, 76, 70, .58, 0, pose.flipX);
      }
      if (enemy.hurtAnim > 0 && !reduced) drawShogunEffect(2, Math.min(3, Math.floor((.34 - enemy.hurtAnim) / .085)), enemy.x, enemy.y, 62, 68, .46);
      if (enemy.shogunDefeated && enemy.shogunDefeatTime < 1.2) drawShogunEffect(3, Math.min(3, Math.floor(enemy.shogunDefeatTime / .3)), enemy.x, ground - 22, 70, 75, .46);
      if (conversation?.scene === 'final-enter' && animation.sceneClock() < .8) drawShogunEffect(3, Math.min(3, Math.floor(animation.sceneClock() / .2)), enemy.x, ground - 24, 70, 82, .42);
      if (!drawSheet(sheet, pose.frame, enemy.x, ground, size.width, size.height, 1, pose.flipX)) {
        // Loading failure must not make the boss invisible. The canonical model is a safe fallback.
        if (imageReady(shogunBaseImage)) {
          const w = size.height * shogunBaseImage.naturalWidth / shogunBaseImage.naturalHeight;
          x.save(); x.translate(enemy.x, ground); if (pose.flipX) x.scale(-1, 1);
          x.drawImage(shogunBaseImage, -w / 2, -size.height, w, size.height); x.restore();
        }
      }
      if (enemy.shootAnim > .34 && ['shoot', 'run-shoot'].includes(pose.name)) {
        const meta = shogunArt.sheets[pose.name];
        const gun = meta.muzzles?.[pose.frame];
        const mx = gun ? (gun[0] - 256) * scale : 25;
        const my = gun ? (gun[1] - 464) * scale : -58;
        drawShogunEffect(0, Math.min(3, Math.floor((.5 - enemy.shootAnim) / .04)), enemy.x + (pose.flipX ? -mx : mx), ground + my, 28, 25, .72, 0, pose.flipX);
      }
      if (!enemy.shogunDefeated) drawLabel(enemy);
      return;
    }
    const moving = enemy.dashAnim > 0 || enemy.animMoving;
    const stateName = enemy.kickTime > 0 ? 'capoeira' : enemy.hurtAnim > 0 ? 'hurt' : enemy.dashAnim > 0 ? 'dash' : enemy.shootAnim > 0 ? 'shoot' : moving ? 'run' : 'idle';
    if (enemy.animState !== stateName) { enemy.animState = stateName; enemy.animTime = 0; }
    const sheet = shogunSheets[stateName];
    const rawFrame = Math.floor((enemy.animTime || 0) * sheet.fps);
    const frame = sheet.loop === false ? Math.min(sheet.frames - 1, rawFrame) : rawFrame % sheet.frames;
    const size = FINAL_DUEL_SPRITE_SIZES.shogun;
    /* O VFX veio no mesmo grid da capoeira e é desenhado antes da personagem,
       preservando leitura das pernas e sem cobrir a Shogun. */
    const flipX = (enemy.facing || 1) < 0;
    if (stateName === 'capoeira' && frame > 0) drawSheet(shogunCapoeiraVfxSheet, frame, enemy.x, enemy.y + 41, size.width, size.height, .92, flipX);
    if (!drawSheet(sheet, frame, enemy.x, enemy.y + 41, size.width, size.height, enemy.hurtAnim > 0 ? .86 : 1, flipX)) {
      x.save(); x.translate(enemy.x, enemy.y); x.fillStyle = '#21112b'; x.fillRect(-18, -24, 36, 49); x.strokeStyle = FINAL_COLORS.shogun; x.strokeRect(-18, -24, 36, 49); x.restore();
    }
    if (enemy.dashTime > 0) { x.save(); x.globalAlpha = .38; x.strokeStyle = FINAL_COLORS.shogun; x.setLineDash([4, 3]); x.beginPath(); x.arc(enemy.x, enemy.y, 35, 0, Math.PI * 2); x.stroke(); x.setLineDash([]); x.restore(); }
    drawLabel(enemy);
  }
  function drawShogunEffect(row, frame, px, py, width, height, alpha, angle = 0, flipX = false) {
    if (!imageReady(shogunVfxImage)) return false;
    x.save();
    // VFX may sit over Shogun but never obscure the playable character.
    if (state === 'play') { x.beginPath(); x.rect(-W, -H, W * 3, H * 3); x.rect(P.x - 22, P.y - 62, 44, 106); x.clip('evenodd'); }
    x.translate(px, py); x.rotate(angle); if (flipX) x.scale(-1, 1);
    x.globalAlpha = alpha; x.imageSmoothingEnabled = false;
    x.drawImage(shogunVfxImage, Math.max(0, Math.min(3, frame)) * 256, row * 256, 256, 256, -width / 2, -height / 2, width, height);
    x.restore(); return true;
  }
  function animationDuration(sheet) {
    return sheet.durations.reduce((total, duration) => total + duration, 0);
  }
  function timedFrame(sheet, elapsed) {
    elapsed = Math.max(0, Number.isFinite(elapsed) ? elapsed : 0);
    if (!sheet.durations?.length) {
      const raw = Math.floor(elapsed * (sheet.fps || 1));
      return sheet.loop === false ? Math.min(sheet.frames - 1, raw) : raw % sheet.frames;
    }
    const pick = (start, count, time, loop) => {
      const sequence = Array.from({ length: count }, (_, offset) => start + offset);
      const total = sequence.reduce((sum, frameIndex) => sum + sheet.durations[frameIndex], 0);
      let cursor = loop && total > 0 ? time % total : Math.min(time, Math.max(0, total - .0001));
      for (const frameIndex of sequence) { const duration = sheet.durations[frameIndex]; if (cursor < duration) return frameIndex; cursor -= duration; }
      return sequence[sequence.length - 1];
    };
    if (sheet.introFrames) {
      const introTime = sheet.durations.slice(0, sheet.introFrames).reduce((sum, duration) => sum + duration, 0);
      if (elapsed < introTime) return pick(0, sheet.introFrames, elapsed, false);
      return pick(sheet.loopStart, sheet.loopFrames, elapsed - introTime, true);
    }
    return pick(0, sheet.loopFrames || sheet.durations.length, elapsed, sheet.loop !== false);
  }
  function phaseFrame(sheet, first, count, remaining, duration) {
    const progress = Math.max(0, Math.min(.999999, 1 - remaining / duration));
    const weights = sheet.durations.slice(first, first + count);
    let cursor = progress * weights.reduce((a, b) => a + b, 0);
    for (let i = 0; i < count; i++) {
      if (cursor < weights[i]) return first + i;
      cursor -= weights[i];
    }
    return first + count - 1;
  }
  function monsterAnimation(enemy) {
    if (enemy.superInstinct > 0) return { sheet: monsterSheets.instinct, frame: timedFrame(monsterSheets.instinct, enemy.instinctAnimTime || 0) };
    const action = enemy.action || '';
    const kind = action.startsWith('dropkick') ? 'dropkick' : action.startsWith('lariat') ? 'lariat' : action.startsWith('rush') || enemy.execution ? 'charge' : '';
    if (!kind) {
      const sheet = enemy.moving ? monsterSheets.walk : monsterSheets.idle;
      return { sheet, frame: timedFrame(sheet, enemy.animTime || 0) };
    }
    const sheet = monsterSheets[kind];
    const activeCount = kind === 'charge' ? 4 : 5;
    if (enemy.execution) {
      const preparing = enemy.execution.phase === 'telegraph';
      return { sheet, frame: phaseFrame(sheet, preparing ? 0 : 2, preparing ? 2 : activeCount, enemy.execution.time, preparing ? .66 : .12) };
    }
    if (action.endsWith('Windup')) return { sheet, frame: phaseFrame(sheet, 0, 2, enemy.actionTime, kind === 'charge' ? .54 : kind === 'dropkick' ? .28 : .32) };
    if (action.endsWith('Recovery')) return { sheet, frame: phaseFrame(sheet, 2 + activeCount, sheet.frames - 2 - activeCount, enemy.actionTime, kind === 'lariat' ? .18 : .16) };
    return { sheet, frame: phaseFrame(sheet, 2, activeCount, enemy.actionTime, kind === 'charge' ? .42 : kind === 'dropkick' ? .58 : .76) };
  }
  function drawMonsterMiyaut(enemy) {
    const { sheet, frame } = monsterAnimation(enemy);
    if (enemy.execution?.phase === 'telegraph') {
      const progress = 1 - enemy.execution.time / .66;
      x.save(); x.globalAlpha = .35 + progress * .45; x.strokeStyle = FINAL_COLORS.danger; x.lineWidth = 2; x.setLineDash([5, 4]); x.beginPath(); x.moveTo(enemy.x, enemy.y); x.lineTo(P.x, P.y); x.stroke(); x.setLineDash([]); x.restore();
    }
    if (enemy.action === 'slam' || enemy.action === 'swipe') {
      const radius = enemy.action === 'slam' ? 108 : 74;
      const progress = 1 - enemy.actionTime / (enemy.action === 'slam' ? .66 : .4);
      x.save(); x.globalAlpha = .22 + progress * .45; x.strokeStyle = FINAL_COLORS.danger; x.lineWidth = 2; x.setLineDash([4, 3]); x.beginPath(); x.arc(enemy.actionTarget.x, enemy.actionTarget.y, radius * (1 - progress * .08), 0, Math.PI * 2); x.stroke(); x.setLineDash([]); x.restore();
    }
    if (enemy.action === 'rushWindup') { x.save(); x.globalAlpha = .58; x.strokeStyle = FINAL_COLORS.monster; x.lineWidth = 2; x.setLineDash([3, 3]); x.beginPath(); x.moveTo(enemy.x, enemy.y); x.lineTo(P.x, P.y); x.stroke(); x.setLineDash([]); x.restore(); }
    if (enemy.action === 'dropkickWindup') {
      const target = enemy.actionTarget || P;
      x.save(); x.globalAlpha = .62; x.strokeStyle = '#e8ffd0'; x.lineWidth = 2; x.setLineDash([6, 3]); x.beginPath(); x.moveTo(enemy.x, enemy.y); x.lineTo(target.x, target.y); x.stroke(); x.setLineDash([]); x.beginPath(); x.arc(target.x, target.y, 18, 0, Math.PI * 2); x.stroke(); x.restore();
    }
    if (enemy.action === 'lariatWindup' || enemy.action === 'lariat') {
      const windup = enemy.action === 'lariatWindup';
      const duration = windup ? .32 : .76;
      const progress = Math.max(0, Math.min(1, 1 - enemy.actionTime / duration));
      const radius = windup ? 58 + progress * 48 : 56 + Math.sin(Math.PI * progress) * 62;
      x.save();
      x.globalAlpha = windup ? .26 + progress * .38 : .34;
      x.strokeStyle = windup ? '#eaffcb' : FINAL_COLORS.monster;
      x.lineWidth = windup ? 1.5 : 2;
      x.setLineDash(windup ? [4, 3] : []);
      x.beginPath(); x.arc(enemy.x, enemy.y + 14, radius, windup ? 0 : progress * Math.PI * 5, windup ? Math.PI * 2 : progress * Math.PI * 5 + Math.PI * 1.25); x.stroke();
      if (!windup) {
        x.globalAlpha = .18;
        x.strokeStyle = '#efffd9';
        x.beginPath(); x.arc(enemy.x, enemy.y + 14, Math.max(32, radius - 16), -progress * Math.PI * 5, -progress * Math.PI * 5 + Math.PI * .92); x.stroke();
      }
      x.setLineDash([]); x.restore();
    }
    const size = FINAL_DUEL_SPRITE_SIZES.monster;
    // Desenhar do mais antigo ao mais recente preserva uma fila clara de silhuetas
    // atrás da ombrada, sem cobrir a versão atual do personagem.
    if (enemy.rushTrail?.length) for (const echo of enemy.rushTrail) {
      const fade = Math.max(0, echo.life / echo.max);
      drawSheet(monsterSheets.charge, echo.frame, echo.x, echo.y + 56, size.width, size.height, .06 + fade * .25, (echo.facing || 1) < 0);
    }
    if (!drawSheet(sheet, frame, enemy.x, enemy.y + 56, size.width, size.height, enemy.hit > 0 ? .86 : 1, (enemy.facing || 1) < 0)) {
      x.save(); x.translate(enemy.x, enemy.y); x.fillStyle = '#29361e'; x.fillRect(-24, -32, 48, 64); x.strokeStyle = FINAL_COLORS.monster; x.lineWidth = 2; x.strokeRect(-24, -32, 48, 64); x.restore();
    }
    if (enemy.superFlash > 0) { x.save(); x.globalAlpha = enemy.superFlash * 2.7; x.fillStyle = '#efffd9'; x.beginPath(); x.arc(enemy.x, enemy.y, enemy.r + 8, 0, Math.PI * 2); x.fill(); x.restore(); }
    drawLabel(enemy);
    if (enemy.superInstinct > 0) { x.save(); x.fillStyle = FINAL_COLORS.monster; x.font = '5px "Press Start 2P"'; x.textAlign = 'center'; x.fillText('INSTINTO ' + enemy.superInstinct.toFixed(1) + 's', enemy.x, enemy.y - enemy.r - 43); x.restore(); }
  }
  function drawMonsterTransformation() {
    const transition = duel?.transition;
    if (!transition) return;
    const progress = Math.min(1, transition.time / transition.duration);
    const canDuration = animationDuration(monsterCanSheet);
    if (transition.time < canDuration) {
      const frame = timedFrame(monsterCanSheet, transition.time);
      drawSheet(monsterCanSheet, frame, transition.x, transition.groundY, FINAL_DUEL_SPRITE_SIZES.miyaut.width, FINAL_DUEL_SPRITE_SIZES.miyaut.height);
    } else {
      const frame = timedFrame(monsterTransformSheet, transition.time - canDuration);
      drawSheet(monsterTransformSheet, frame, transition.x, transition.groundY, FINAL_DUEL_SPRITE_SIZES.monster.width, FINAL_DUEL_SPRITE_SIZES.monster.height);
    }
    x.save(); x.globalAlpha = .2 + progress * .2; x.strokeStyle = progress < .54 ? FINAL_COLORS.accent : FINAL_COLORS.monster; x.lineWidth = 2; x.beginPath(); x.arc(transition.x, transition.y, 32 + progress * 42, 0, Math.PI * 2); x.stroke(); x.restore();
  }
  function drawFinalBullets() {
    for (const bulletShot of enemyBullets) {
      if (!bulletShot.finalDuel) continue;
      x.save(); x.translate(bulletShot.x, bulletShot.y);
      if (bulletShot.visual === 'miyautHack') { x.fillStyle = '#061724'; x.fillRect(-6, -6, 12, 12); x.strokeStyle = FINAL_COLORS.miyaut; x.strokeRect(-6, -6, 12, 12); x.fillStyle = '#dfffff'; x.font = '5px "Press Start 2P"'; x.textAlign = 'center'; x.fillText('?', 0, 2); }
      else { x.fillStyle = '#ff76c8'; x.fillRect(-5, -2, 10, 4); x.fillStyle = '#fff0fb'; x.fillRect(1, -1, 6, 2); }
      x.restore();
    }
  }
  function drawCaptcha() {
    const challenge = duel?.captcha;
    if (!challenge) return;
    const panelX = 682, panelY = challenge.kind === 'bus' ? 82 : 119, panelW = 250, panelH = challenge.kind === 'bus' ? 176 : 94;
    x.save(); x.fillStyle = '#07111ddd'; x.fillRect(panelX, panelY, panelW, panelH); x.strokeStyle = FINAL_COLORS.accent; x.lineWidth = 2; x.strokeRect(panelX + 1, panelY + 1, panelW - 2, panelH - 2);
    x.fillStyle = '#fff'; x.font = '6px "Press Start 2P"'; x.textAlign = 'left'; x.fillText('CAPTCHA ' + (challenge.index + 1) + '/3', panelX + 13, panelY + 17);
    x.fillStyle = '#8db2c8'; x.font = '5px "Press Start 2P"'; x.fillText('TEMPO ' + Math.max(0, challenge.timeout - challenge.time).toFixed(1), panelX + 13, panelY + 29);
    if (challenge.kind === 'glyph') {
      x.fillText('SELECIONE: ' + challenge.symbols[challenge.answer], panelX + 13, panelY + 43);
      challenge.symbols.forEach((symbol, index) => { const px = 704 + index * 47, py = 174; x.fillStyle = '#10172a'; x.fillRect(px, py, 35, 26); x.strokeStyle = index === challenge.answer ? '#75efff' : '#715184'; x.strokeRect(px, py, 35, 26); x.fillStyle = '#fff'; x.font = '12px sans-serif'; x.textAlign = 'center'; x.fillText(symbol, px + 17, py + 18); });
    } else if (challenge.kind === 'bus') {
      x.fillText('SELECIONE O ÔNIBUS', panelX + 13, panelY + 43);
      x.fillStyle = '#8db2c8'; x.font = '5px "Press Start 2P"'; x.fillText('FOTOS DE TRÂNSITO · ' + Math.max(0, challenge.timeout - challenge.time).toFixed(1), panelX + 13, panelY + 55);
      challenge.choices.forEach((choice, index) => {
        const tileX = 700 + (index % 3) * 73, tileY = 151 + Math.floor(index / 3) * 43, image = captchaBusImages[choice.source];
        x.fillStyle = '#070a13'; x.fillRect(tileX, tileY, 67, 37);
        if (image.complete && image.naturalWidth) { x.save(); x.beginPath(); x.rect(tileX, tileY, 67, 37); x.clip(); const iw = image.naturalWidth, ih = image.naturalHeight; const crop = choice.crop / 6; x.drawImage(image, iw * crop * .28, ih * crop * .16, iw * .72, ih * .84, tileX, tileY, 67, 37); x.restore(); }
        else { x.fillStyle = choice.source === 0 ? '#ca343b' : '#314c66'; x.fillRect(tileX + 5, tileY + 6, 57, 19); x.fillStyle = '#d8ecf4'; x.fillRect(tileX + 13, tileY + 10, 13, 7); x.fillRect(tileX + 41, tileY + 10, 13, 7); }
        x.strokeStyle = '#8a6a9f'; x.strokeRect(tileX, tileY, 67, 37);
      });
    } else {
      const checked = challenge.checked; x.fillText('VERIFICAÇÃO DE SEGURANÇA', panelX + 13, panelY + 45);
      if (checked && captchaCheckboxImage.complete && captchaCheckboxImage.naturalWidth) x.drawImage(captchaCheckboxImage, 704, 164, 28, 28);
      else { x.fillStyle = '#fff'; x.fillRect(704, 164, 28, 28); x.strokeStyle = checked ? '#65e7aa' : '#a7b5c1'; x.lineWidth = 2; x.strokeRect(705, 165, 26, 26); if (checked) { x.strokeStyle = '#0a8f66'; x.lineWidth = 3; x.beginPath(); x.moveTo(710, 178); x.lineTo(716, 185); x.lineTo(727, 171); x.stroke(); } }
      x.fillStyle = '#f3f7fb'; x.font = '8px Arial'; x.textAlign = 'left'; x.fillText('Não sou um robô', 742, 181);
      x.fillStyle = '#8db2c8'; x.font = '5px "Press Start 2P"'; x.fillText(checked ? 'ANALISANDO SESSÃO...' : 'CLIQUE PARA CONFIRMAR', 704, 207);
      x.fillStyle = '#4c6074'; x.font = '4px Arial'; x.fillText('verificação local · privacidade preservada', 704, 219);
    }
    if(globalThis.HimikoGamepad?.using?.()) {
      const i=challenge.padIndex||0, bus=challenge.kind==='bus', glyph=challenge.kind==='glyph';
      if(challenge.kind!=='sequence') {
        const px=bus?700+(i%3)*73:glyph?704+i*47:704,py=bus?151+Math.floor(i/3)*43:glyph?174:164;
        x.strokeStyle='#fff';x.lineWidth=3;x.strokeRect(px-3,py-3,bus?73:glyph?41:34,bus?43:glyph?32:34);
        x.fillStyle='#fff';x.font='8px sans-serif';x.textAlign='left';x.fillText('▶ '+(i+1),px,py-5);
      }
    }
    x.restore();
  }
  function drawTetrisBlock(px, py, color, alpha = 1) { x.globalAlpha = alpha; x.fillStyle = '#060713'; x.fillRect(px, py, TETRIS_CELL - 1, TETRIS_CELL - 1); x.fillStyle = color; x.fillRect(px + 2, py + 2, TETRIS_CELL - 5, TETRIS_CELL - 5); x.fillStyle = '#fff'; x.globalAlpha = alpha * .55; x.fillRect(px + 3, py + 3, TETRIS_CELL - 7, 2); }
  function ghostPiece(game) {
    const ghost = { ...game.piece, cells: cloneCells(game.piece.cells) };
    while (canPlace(game, { ...ghost, y: ghost.y + 1 })) ghost.y += 1;
    return ghost;
  }
  function drawMiniPiece(pieceData, left, top) {
    if (!pieceData) return;
    for (const [cx, cy] of pieceData.cells) drawTetrisBlock(left + cx * 8, top + cy * 8, pieceData.color, .78);
  }
  function drawTetris() {
    const game = duel?.tetris;
    if (!game?.active) return;
    x.save(); x.fillStyle = '#03040de8'; x.fillRect(TETRIS_ARENA_RIGHT, 48, W - TETRIS_ARENA_RIGHT, H - 48); x.strokeStyle = '#ffd36b'; x.lineWidth = 2; x.beginPath(); x.moveTo(TETRIS_ARENA_RIGHT + .5, 51); x.lineTo(TETRIS_ARENA_RIGHT + .5, H); x.stroke();
    x.fillStyle = '#10152a'; x.fillRect(TETRIS_X - 11, TETRIS_Y - 34, 164, 283); x.strokeStyle = FINAL_COLORS.accent; x.strokeRect(TETRIS_X - 11, TETRIS_Y - 34, 164, 283);
    x.fillStyle = '#fff'; x.font = '7px "Press Start 2P"'; x.textAlign = 'center'; x.fillText('TETRIS // NÓ DE EMERGÊNCIA', TETRIS_X + 70, TETRIS_Y - 19); x.fillStyle = game.ready > 0 ? '#ffe29a' : '#86f7ff'; x.font = '5px "Press Start 2P"'; x.fillText(game.ready > 0 ? 'PREPARE-SE · COMEÇA EM ' + game.ready.toFixed(1) + 's' : 'SOBREVIVA ' + Math.max(0, game.duration - game.elapsed).toFixed(1) + 's · LINHAS ' + game.lines, TETRIS_X + 70, TETRIS_Y - 8);
    x.strokeStyle = '#ff557d'; x.lineWidth = 1; x.setLineDash([5, 4]); x.beginPath(); x.moveTo(TETRIS_X - 2, TETRIS_Y + TETRIS_DANGER_ROW * TETRIS_CELL - 1); x.lineTo(TETRIS_X + TETRIS_COLUMNS * TETRIS_CELL + 2, TETRIS_Y + TETRIS_DANGER_ROW * TETRIS_CELL - 1); x.stroke(); x.setLineDash([]); x.fillStyle = '#ff8aa4'; x.font = '4px "Press Start 2P"'; x.fillText('LINHA DE FALHA', TETRIS_X + 70, TETRIS_Y + TETRIS_DANGER_ROW * TETRIS_CELL - 4);
    for (let row = 0; row < TETRIS_ROWS; row++) for (let column = 0; column < TETRIS_COLUMNS; column++) { const px = TETRIS_X + column * TETRIS_CELL, py = TETRIS_Y + row * TETRIS_CELL; x.fillStyle = '#101326'; x.fillRect(px, py, TETRIS_CELL - 1, TETRIS_CELL - 1); if (game.board[row][column]) drawTetrisBlock(px, py, game.board[row][column]); }
    if (game.piece) {
      const ghost = ghostPiece(game);
      for (const [cx, cy] of ghost.cells) { const py = ghost.y + cy; if (py >= 0) drawTetrisBlock(TETRIS_X + (ghost.x + cx) * TETRIS_CELL, TETRIS_Y + py * TETRIS_CELL, ghost.color, .20); }
      for (const [cx, cy] of game.piece.cells) { const py = game.piece.y + cy; if (py >= 0) drawTetrisBlock(TETRIS_X + (game.piece.x + cx) * TETRIS_CELL, TETRIS_Y + py * TETRIS_CELL, game.piece.color); }
    }
    x.fillStyle = '#11182d'; x.fillRect(TETRIS_X + 153, TETRIS_Y - 34, 65, 60); x.strokeStyle = '#5e6a91'; x.strokeRect(TETRIS_X + 153, TETRIS_Y - 34, 65, 60); x.fillStyle = '#c7d5ff'; x.font = '4px "Press Start 2P"'; x.textAlign = 'center'; x.fillText('PRÓXIMA', TETRIS_X + 185, TETRIS_Y - 24); drawMiniPiece(game.next, TETRIS_X + 174, TETRIS_Y - 12);
    x.fillStyle = '#ffe9b1'; x.font = '5px "Press Start 2P"'; x.textAlign = 'center'; x.fillText('TIRO ATIVO · MAGIA E DASH BLOQUEADOS', TETRIS_ARENA_RIGHT / 2, 72); x.restore();
  }
  function drawDuelHud() {
    if (!live()) return;
    const roster = combatants();
    x.save(); x.textAlign = 'left'; x.font = '5px "Press Start 2P"';
    roster.forEach((enemy, index) => { const yy = 85 + index * 14; x.fillStyle = '#07050ddd'; x.fillRect(22, yy, 178, 10); x.strokeStyle = enemy.color; x.strokeRect(22.5, yy + .5, 177, 9); x.fillStyle = enemy.color; x.fillRect(24, yy + 4, 150 * Math.max(0, enemy.hp / enemy.max), 3); x.fillStyle = '#fff'; x.fillText(enemy.finalName, 27, yy - 2); });
    const monster = fighter('monsterMiyaut');
    const message = duel.stage === 1 ? 'QUEBRE A INVASÃO · CAPTCHA ' + duel.captchas + '/3'
      : duel.stage === 2 ? 'SOBREVIVA À FALHA · TETRIS ATIVO'
      : duel.transition ? 'MIYAUT BEBE MONSTER · TRANSFORMAÇÃO'
      : monster?.superInstinct > 0 ? 'INSTINTO SUPERIOR · ATAQUES NÃO ACERTAM'
      : duel.stage === 4 ? 'MONSTER MIYAUT · DUELO CORPO A CORPO'
      : 'SISTEMA EXPOSTO · FINALIZE A DUPLA';
    x.fillStyle = duel.stage === 2 ? FINAL_COLORS.accent : duel.stage === 4 ? FINAL_COLORS.monster : '#e6d8ff'; x.fillText(message, 22, 126); x.restore();
  }

  const duelSpawnWave = spawnWave;
  spawnWave = function () {
    duel = null;
    const result = duelSpawnWave();
    const base = enemies.find(enemy => enemy.boss);
    if (phase % BALANCE_CONFIG.cycleLength === 0 && base?.bossIdentity === FINAL_BOSS_ID) spawnFinalDuel(base);
    return result;
  };

  const duelEnemyUpdate = updateEnemy;
  updateEnemy = function (enemy, dt) { if (enemy?.finalDuel) return updateDuelEnemy(enemy, dt); return duelEnemyUpdate(enemy, dt); };

  const duelBulletUpdate = updateBullets;
  updateBullets = function (dt) {
    /* Miyaut não entra na lista de inimigos: ele não pode receber dano,
       disparar números de dano ou servir de alvo para drones. Ainda assim,
       projéteis que o alcançam são explicitamente anulados pelo escudo. */
    if (live()) {
      for (let index = P.bullets.length - 1; index >= 0; index--) {
        const shot = P.bullets[index];
        if ((duel.stage === 1 && deflectMiyautShot(shot)) || deflectSuperiorInstinctShot(shot)) P.bullets.splice(index, 1);
      }
    }
    if (live()) for (const bulletShot of enemyBullets) {
      if (bulletShot.visual === 'miyautHack' && !bulletShot.hackApplied && P.inv <= 0 && playerHit(bulletShot)) { bulletShot.hackApplied = true; applyHack(bulletShot.hackKind); }
    }
    return duelBulletUpdate(dt);
  };

  const duelShoot = shoot;
  shoot = function () {
    if (live() && (duel.captcha || duel.jam > 0)) {
      const message = duel.captcha ? 'CAPTCHA ATIVO: TIRO BLOQUEADO' : 'HACK: DISPARO BLOQUEADO';
      playerFeedback(message, '#ffcf91', { icon: '!', gate: 'final-fire-block', life: .45 });
      return false;
    }
    return duelShoot();
  };
  const duelCast = cast;
  cast = function () {
    if (live() && (duel.tetris?.active || duel.captcha)) { playerFeedback(duel.tetris?.active ? 'SISTEMA TETRIS: MAGIA BLOQUEADA' : 'CAPTCHA ATIVO: MAGIA BLOQUEADA', '#ffcf91', { icon: '!', gate: 'final-cast-block', life: .5 }); return false; }
    return duelCast();
  };
  /* Durante o minijogo, só a locomoção comum permanece disponível. O dash é
     uma habilidade e deve respeitar a mesma supressão de tiro e magia. */
  const dashApi = globalThis.HimikoDash;
  if (dashApi?.start) {
    globalThis.HimikoDash = Object.freeze({
      ...dashApi,
      start() {
        if (live() && (duel.tetris?.active || duel.captcha)) { playerFeedback(duel.tetris?.active ? 'SISTEMA TETRIS: DASH BLOQUEADO' : 'CAPTCHA ATIVO: DASH BLOQUEADO', '#ffcf91', { icon: '!', gate: 'final-dash-block', life: .5 }); return false; }
        const started = dashApi.start();
        if (started && live() && duel) duel.lastDashAt = duel.clock || 0;
        return started;
      }
    });
  }
  const duelMove = move;
  move = function (agent, dx, dy, radius) {
    const result = duelMove(agent, dx, dy, radius);
    if (agent === P && live() && duel.tetris?.active) P.x = Math.min(P.x, TETRIS_ARENA_RIGHT - 11);
    return result;
  };
  const duelKill = kill;
  kill = function (enemy) {
    /* Builds infinitas podem atravessar mais de um limiar de vida no mesmo
       quadro. Shogun não pode morrer antes dos três CAPTCHAs e do Tetris:
       segure-a no limiar atual e deixe a sequência avançar normalmente. */
    if (holdShogunForChallenge(enemy)) return enemy;
    const result = duelKill(enemy);
    if (enemy?.finalRole === 'shogun' && !fighter('shogun') && duel) {
      beginMonsterTransformation(enemy);
    }
    if (enemy?.finalRole === 'monsterMiyaut' && !fighter('monsterMiyaut') && duel) {
      duel.active = false;
      duel.complete = true;
      globalThis.HimikoFinalDrama?.cue?.('victory', enemy);
      if (duel.miyaut) duel.miyaut.active = false;
      enemyBullets = enemyBullets.filter(bulletShot => !bulletShot.finalDuel);
      feedback('MONSTER MIYAUT CAIU · SISTEMA RESTAURADO', '#8cffcb', { icon: '✓', gate: 'final-duel-win-' + phase, life: 1.35, sound: 'boss' });
      globalThis.HimikoDialogue?.play?.('final-win', { once: 'final-win-' + phase });
    }
    return result;
  };
  /* O loop principal decide que a fase acabou assim que remove o último
     inimigo morto. Entre a queda da Shogun e o nascimento do Monster há uma
     janela curta sem inimigos (a cena da lata e da transformação). Sem este
     portão, `levelCard()` era chamado no mesmo quadro e pulava direto para a
     fase seguinte. */
  const duelLevelCard = levelCard;
  levelCard = function () {
    if (duel?.complete || (duel?.active && duel.transition)) return false;
    return duelLevelCard();
  };
  /* A derrota final não pode chamar nextPhase sozinha: a caixa CMD precisa
     receber primeiro a escolha de encerrar a transmissão ou seguir no modo
     infinito. O diálogo chama este ponto quando termina. */
  function resolveFinalDuel(choice) {
    if (!duel?.complete) return false;
    const finishedPhase = phase;
    const infinite = choice === 'infinite';
    enemyBullets = enemyBullets.filter(bulletShot => !bulletShot.finalDuel);
    duel = null;
    if (infinite) {
      feedback('MODO INFINITO · SINAL SOB CARGA', '#8cffcb', { icon: '∞', gate: 'final-duel-infinite-' + finishedPhase, life: 1.15, sound: 'secret' });
      nextPhase();
    } else {
      state = 'meta'; paused = false; O.style.display = 'none';
      globalThis.HimikoMeta?.showTitle?.();
    }
    return true;
  }
  const duelUpdate = update;
  update = function (dt) {
    const slowed = live() && duel.slow > 0;
    const originalSpeed = P.speed;
    if (slowed) P.speed *= .68;
    const result = duelUpdate(dt);
    P.speed = originalSpeed;
    updateMiyautOperator(dt);
    updateEncounter(dt);
    const animation = globalThis.HimikoShogunAnimation;
    if (animation) {
      animation.tickScene(dt, globalThis.HimikoDialogue?.snapshot?.(), paused || !duel?.active);
      if (duel?.fallenShogun && !paused && ['play','dialogue'].includes(state)) duel.fallenShogun.shogunDefeatTime += Math.max(0, Math.min(.1, dt));
      if (state === 'play' && !paused) for (const enemy of combatants()) if (enemy.finalRole === 'shogun') animation.tickActor(enemy, dt);
    }
    return result;
  };
  const duelDraw = draw;
  draw = function () {
    const result = duelDraw();
    const conversation = state === 'dialogue' && duel && (duel.active || duel.complete);
    if (live() || conversation) {
      x.save();
      const camera = globalThis.HimikoFinalDrama?.frame?.();
      if (camera) globalThis.HimikoCamera?.apply?.(x, camera);
      drawMiyaut();
      if (duel.transition) drawMonsterTransformation();
      if (duel.fallenShogun && (duel.transition || (conversation && globalThis.HimikoDialogue?.snapshot?.().scene === 'shogun-defeat'))) drawShogun(duel.fallenShogun);
      for (const enemy of combatants()) enemy.finalRole === 'monsterMiyaut' ? drawMonsterMiyaut(enemy) : drawShogun(enemy);
      drawFinalBullets();
      if (duel.scramble > 0) { x.save(); x.globalAlpha = .28; x.strokeStyle = FINAL_COLORS.miyaut; x.setLineDash([5, 4]); x.strokeRect(P.x - 31, P.y - 39, 62, 76); x.setLineDash([]); x.restore(); }
      x.restore();
      if (live()) { drawDuelHud(); drawCaptcha(); drawTetris(); }
    }
    return result;
  };

  function challengeDirection(pressed) {
    if (!live() || paused || !['w','a','s','d'].includes(pressed)) return false;
    const challenge = duel.captcha;
    if (challenge?.kind === 'sequence' && challenge.lock <= 0 && ['w','a','s','d'].includes(pressed)) {
      if (pressed === challenge.sequence[challenge.progress]) { challenge.progress++; if (challenge.progress >= challenge.sequence.length) captchaSolved(); }
      else captchaFail('SEQUÊNCIA INVÁLIDA');
      return true;
    }
    const game=duel.tetris;
    if(!game?.active || game.ready>0) return false;
    const now=performance.now(); if(now-game.inputAt<72)return true; game.inputAt=now;
    if(pressed==='a')tetrisMove(-1,0);
    if(pressed==='d')tetrisMove(1,0);
    if(pressed==='w')tetrisRotate();
    if(pressed==='s'&&!tetrisMove(0,1)&&game.lockTimer===null)game.lockTimer=TETRIS_LOCK_DELAY;
    return true;
  }
  function selectCaptcha(index) {
    const c=duel?.captcha;
    if(!live()||paused||!c||c.lock>0)return false;
    if(c.kind==='glyph'){if(index===c.answer)captchaSolved();else captchaFail('SÍMBOLO INVÁLIDO');}
    else if(c.kind==='bus'){if(index===c.target)captchaSolved();else captchaFail('IMAGEM INCORRETA');}
    else if(c.kind==='robot'){c.checked=true;c.lock=.28;sfx('card',.35);}
    return true;
  }
  function controllerInput(action) {
    if(!live()||paused)return false;
    const c=duel?.captcha;
    if(!c&&!duel?.tetris?.active)return false;
    const direction={up:'w',left:'a',down:'s',right:'d'}[action];
    if(c&&c.kind!=='sequence') {
      if(c.lock>0)return true;
      const count=c.kind==='bus'?6:c.kind==='glyph'?4:1,columns=c.kind==='bus'?3:count;
      const delta={left:-1,right:1,up:-columns,down:columns}[action]||0;
      c.padIndex=((c.padIndex||0)+delta+count)%count;
      if(action==='confirm')selectCaptcha(c.padIndex);
    } else if(direction)challengeDirection(direction);
    else if(action==='confirm'&&duel.tetris?.active)challengeDirection('w');
    return true;
  }
  window.addEventListener('keydown', event => { challengeDirection(String(event.key||'').toLowerCase()); }, true);
  C.addEventListener('mousedown', event => {
    const challenge = duel?.captcha;
    if (!live() || paused || !challenge || challenge.lock > 0 || event.button !== 0) return;
    const point = globalThis.HimikoDisplay?.clientToWorld?.(event.clientX, event.clientY) || { x: event.clientX, y: event.clientY };
    if (challenge.kind === 'glyph') {
      for (let index = 0; index < 4; index++) if (point.x >= 704 + index * 47 && point.x <= 739 + index * 47 && point.y >= 174 && point.y <= 200) { selectCaptcha(index); break; }
    } else if (challenge.kind === 'bus') {
      for (let index = 0; index < 6; index++) {
        const tileX = 700 + (index % 3) * 73, tileY = 151 + Math.floor(index / 3) * 43;
        if (point.x >= tileX && point.x <= tileX + 67 && point.y >= tileY && point.y <= tileY + 37) { selectCaptcha(index); break; }
      }
    } else if (challenge.kind === 'robot' && point.x >= 704 && point.x <= 732 && point.y >= 164 && point.y <= 192) {
      selectCaptcha(0);
    }
  }, true);

  globalThis.HimikoFinalDuel = Object.freeze({
    version: VERSION, controllerInput,
    controllerContext: () => live() && !paused ? (duel?.captcha?.kind || (duel?.tetris?.active ? 'tetris' : null)) : null,
    bossIdentity: FINAL_BOSS_ID,
    isActive: live,
    presentation: () => duel ? ({ transition: Boolean(duel.transition), focus: duel.transition || duel.monster || fighter('shogun') || P,
      actors: { himiko: P, shogun: fighter('shogun') || duel.fallenShogun, miyaut: duel.transition || duel.miyaut, monster: duel.monster } }) : null,
    resolve: resolveFinalDuel,
    snapshot: () => ({ active: Boolean(duel?.active), stage: duel?.stage || 0, captchas: duel?.captchas || 0, captcha: duel?.captcha?.kind || null, tetris: Boolean(duel?.tetris?.active), arenaRight: TETRIS_ARENA_RIGHT, tetrisDuration: duel?.tetris?.duration || TETRIS_DURATION, tetrisPieces: duel?.tetris?.pieces || 0, tetrisLines: duel?.tetris?.lines || 0, tetrisReady: duel?.tetris?.ready || 0, tetrisNext: duel?.tetris?.next?.id ?? null, dangerRow: TETRIS_DANGER_ROW, miyaut: duel?.miyaut ? { active: duel.miyaut.active, invulnerable: duel.miyaut.invulnerable, corner: duel.miyaut.corner, state: duel.miyaut.state, x: duel.miyaut.x, y: duel.miyaut.y, shieldFlash: duel.miyaut.shieldFlash } : null, ...(duel?.monster ? { monster: { instinct: duel.monster.superInstinct, action: duel.monster.action, execution: duel.monster.execution?.phase || null } } : {}), combatants: combatants().map(enemy => ({ role: enemy.finalRole, hp: enemy.hp, max: enemy.max })) }),
    test: {
      ...(globalThis.__HIMIKO_TEST__ ? { controllerState: () => ({captcha:duel?.captcha,piece:duel?.tetris?.piece}), shogunSheets, drawShogun, animationSheets: { ...miyautSheets, ...monsterSheets, can: monsterCanSheet, transform: monsterTransformSheet }, monsterAnimation, timedFrame, drawSheet, beginMonsterTransformation, finishMonsterTransformation, transformation: () => duel?.transition } : {}),
      startCaptcha: index => startCaptcha(index), solveCaptcha: captchaSolved, startTetris, completeTetris: finishTetris,
      forceMiyautHack: () => { const miyaut = duel?.miyaut; if (!miyaut) return false; miyautShot(miyaut); return true; },
      forceMonster: () => { const shogun = fighter('shogun'); if (!shogun) return false; beginMonsterTransformation(shogun); if (duel?.transition) { duel.transition.time = duel.transition.duration; finishMonsterTransformation(); } return Boolean(fighter('monsterMiyaut')); },
      forceInstinct: () => { const monster = fighter('monsterMiyaut'); if (!monster) return false; startSuperiorInstinct(monster); return true; }
    }
  });
})();
