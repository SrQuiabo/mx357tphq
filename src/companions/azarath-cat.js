/* Familiar de Himiko e Azarath: curioso, autônomo e capaz de aprender combate e suporte. */
(() => {
  'use strict';

  const VERSION = '2.3.0-cat-hologram-gate';
  const FRAME_SIZE = 64;
  const FRAME_COUNT = 8;
  const ATTACK_FRAME_COUNT = 4;
  const ATTACK_DURATION = .46;
  const ATTACK_RANGE = 325;
  const DRAW_SIZE = 52;
  const FOOT_TARGET_Y = 0;
  /* Última linha opaca das patas em cada folha. As direções têm enquadramentos
     diferentes no asset; ancorar pelo centro do quadro fazia o gato levitar. */
  const WALK_FOOT_ROWS = Object.freeze([50, 46, 46, 50, 55, 48, 46, 48]);
  const ATTACK_FOOT_ROWS = Object.freeze([48, 48, 47, 48, 54, 47, 47, 48]);
  const RADIUS = 7;
  const WALK_SPEED = 49;
  const RUN_SPEED = 112;
  const FOLLOW_DISTANCE = 225;
  const FLEE_DISTANCE = 88;

  /* Ordem geográfica horária. Os nomes agora são a fonte de verdade; não
     dependemos mais da numeração ambígua do pacote original. */
  const DIRECTION_NAMES = Object.freeze(['Norte', 'NE', 'L', 'SE', 'Sul', 'SO', 'O', 'NO']);
  const WALK_ASSET_PATHS = Object.freeze([
    'assets/cat 64x64/top-down/walk_norte.png?v=4',
    'assets/cat 64x64/top-down/walk_ne.png?v=4',
    'assets/cat 64x64/top-down/walk_L.png?v=4',
    'assets/cat 64x64/top-down/walk_SE.png?v=4',
    'assets/cat 64x64/top-down/walk_Sul.png?v=4',
    'assets/cat 64x64/top-down/walk_SO.png?v=4',
    'assets/cat 64x64/top-down/walk_O.png?v=4',
    'assets/cat 64x64/top-down/walk_NO.png?v=4'
  ]);
  const FUTURE_ATTACK_ASSETS = Object.freeze([
    'assets/cat 64x64/top-down/attack_Norte.png',
    'assets/cat 64x64/top-down/attack_NE.png',
    'assets/cat 64x64/top-down/attack_L.png',
    'assets/cat 64x64/top-down/attack_SE.png',
    'assets/cat 64x64/top-down/attack_Sul.png',
    'assets/cat 64x64/top-down/attack_So.png',
    'assets/cat 64x64/top-down/attack_O.png',
    'assets/cat 64x64/top-down/attack_NO.png'
  ]);
  const walkSheets = WALK_ASSET_PATHS.map(path => {
    const image = new Image();
    image.src = path;
    return image;
  });
  const attackSheets = FUTURE_ATTACK_ASSETS.map(path => {
    const image = new Image();
    image.src = `${path}?v=4`;
    return image;
  });
  /* Os presentes agora usam os recortes individuais, em vez de uma atlas.
     Isso preserva o volume e os detalhes de cada item no chão. */
  const ITEM_ASSET_PATHS = Object.freeze([
    'assets/cat 64x64/cat itens pote de ração branco.png',
    'assets/cat 64x64/cat itens pode de ração azul.png',
    'assets/cat 64x64/cat itens sardinha vermelha.png',
    'assets/cat 64x64/cat itens bolinha vermelha pequena.png',
    'assets/cat 64x64/cat itens bolinha roxa pequena.png',
    'assets/cat 64x64/cat itens pote de ração amarelo.png',
    'assets/cat 64x64/cat itens sardinha amarela.png',
    'assets/cat 64x64/cat itens bolinha vermelha grande.png',
    'assets/cat 64x64/cat itens saco de ração.png',
    'assets/cat 64x64/cat itens quadro amarelo.png',
    'assets/cat 64x64/cat itens sardinha rosa.png',
    'assets/cat 64x64/cat itens pote de ração roxo.png',
    'assets/cat 64x64/cat itens bolinha roxa grande.png',
    'assets/cat 64x64/cat itens sardinha verde.png',
    'assets/cat 64x64/cat itens quadro azul.png',
    'assets/cat 64x64/cat itens sardinha verde escuro.png',
    'assets/cat 64x64/cat itens quadro rosa.png',
    'assets/cat 64x64/cat itens sardinha roxa.png',
    'assets/cat 64x64/cat itens sardinha cinza.png',
    'assets/cat 64x64/cat itens sardinha azul.png'
  ]);
  const itemImages = ITEM_ASSET_PATHS.map(path => {
    const image = new Image();
    image.src = `${path}?v=1`;
    return image;
  });
  const pulleyAttackImage = new Image();
  pulleyAttackImage.src = 'assets/cat 64x64/cat itens ataque puleiro.png?v=1';
  const secretItemImage = new Image();
  secretItemImage.src = 'assets/cat 64x64/cat panties.png?v=1';
  const SECRET_DROP_CHANCE = .0025;
  const PULLEY_THROW_CHANCE = .01;
  const PULLEY_ATTACK = Object.freeze({ id: 'puleiro-execution', name: 'PULERIO ORBITAL', rarity: 'rare', asset: 'assets/cat 64x64/cat itens ataque puleiro.png' });
  const SECRET_ITEM_CROP = Object.freeze({ x: 45, y: 105, w: 225, h: 110 });

  const ITEM_RARITIES = Object.freeze({
    common: Object.freeze({ name: 'COMUM', color: '#b9c6d8', weight: .64, rings: 1 }),
    rare: Object.freeze({ name: 'RARO', color: '#53cfff', weight: .25, rings: 2 }),
    epic: Object.freeze({ name: 'ÉPICO', color: '#c679ff', weight: .09, rings: 3 }),
    legendary: Object.freeze({ name: 'LENDÁRIO', color: '#ffd45c', weight: .02, rings: 4 }),
    secret: Object.freeze({ name: 'SECRETO', color: '#ff72d7', weight: 0, rings: 6 })
  });
  const ITEM_SPRITES = Object.freeze([
    Object.freeze({ x: 0, y: 0, w: 64, h: 54 }),
    Object.freeze({ x: 64, y: 0, w: 64, h: 54 }),
    Object.freeze({ x: 128, y: 0, w: 64, h: 54 }),
    Object.freeze({ x: 192, y: 0, w: 64, h: 54 }),
    Object.freeze({ x: 96, y: 200, w: 32, h: 34 }),
    Object.freeze({ x: 128, y: 200, w: 32, h: 34 }),
    Object.freeze({ x: 160, y: 200, w: 32, h: 34 }),
    Object.freeze({ x: 192, y: 200, w: 32, h: 34 }),
    Object.freeze({ x: 96, y: 137, w: 32, h: 34 }),
    Object.freeze({ x: 128, y: 137, w: 32, h: 34 }),
    Object.freeze({ x: 160, y: 137, w: 32, h: 34 }),
    Object.freeze({ x: 192, y: 137, w: 32, h: 34 }),
    Object.freeze({ x: 96, y: 170, w: 32, h: 34 }),
    Object.freeze({ x: 128, y: 170, w: 32, h: 34 }),
    Object.freeze({ x: 160, y: 170, w: 32, h: 34 }),
    Object.freeze({ x: 192, y: 170, w: 32, h: 34 }),
    Object.freeze({ x: 112, y: 48, w: 32, h: 62 }),
    Object.freeze({ x: 144, y: 48, w: 32, h: 62 }),
    Object.freeze({ x: 176, y: 48, w: 32, h: 62 }),
    Object.freeze({ x: 208, y: 45, w: 48, h: 88 })
  ]);

  const cat = {
    x: 438,
    y: 292,
    r: RADIUS,
    mode: 'idle',
    modeClock: 1.2,
    animClock: 0,
    target: null,
    direction: 4,
    lastMoveX: 0,
    lastMoveY: 1,
    steerSide: 1,
    stuckClock: 0,
    idleLookClock: .8,
    attackClock: 0,
    attackCooldown: .75,
    attackTarget: null,
    attackFired: false,
    attackShotCount: 0,
    phaseSeen: 0,
    bonusSeen: false,
    supportDropClock: 6,
    supportDropCount: 0,
    items: [],
    pulleyThrows: [],
    pulleyThrowCount: 0,
    pulleyKillCount: 0,
    activeBuffs: [],
    notices: [],
    barrier: 0,
    dustClock: 0,
    dust: [],
    decisions: 0,
    rescues: 0,
    distanceTravelled: 0,
    lastReason: 'aguardando-a-run'
  };

  P.catAttackEnabled = Boolean(P.catAttackEnabled || P.cards?.['ATAQUE DO GATO']);
  P.catAttackPower = Number(P.catAttackPower) || 0;
  P.catAttackHaste = Number(P.catAttackHaste) || 0;
  P.catAttackAwake = Boolean(P.catAttackAwake);
  P.catSupportEnabled = Boolean(P.catSupportEnabled || P.cards?.['GATO SUPORTE']);
  P.catItemPower = Number(P.catItemPower) || 0;
  P.catItemDuration = Number(P.catItemDuration) || 0;
  P.catSupportAwake = Boolean(P.catSupportAwake);
  P.catPermanentGifts = P.catPermanentGifts || { damage: 0, maxHp: 0, crit: 0 };

  const clamp = (value, minimum, maximum) => Math.max(minimum, Math.min(maximum, value));
  const randomBetween = (minimum, maximum) => minimum + Math.random() * (maximum - minimum);
  const percentText = value => `${Math.round(value * 100)}%`;

  function compressedBonus(points) {
    /* Bônus de cartas comuns não saturam; apenas valores inválidos são ignorados. */
    return Math.max(0, Number(points) || 0);
  }
  function catAttackDamageScale() { return .22 + compressedBonus(P.catAttackPower || 0, 1.3); }
  function catAttackInterval() { return Math.max(.05, 1.45 / (1 + compressedBonus(P.catAttackHaste || 0))); }
  function catItemPowerScale() { return 1 + compressedBonus(P.catItemPower || 0); }
  function catItemDurationScale() { return 1 + compressedBonus(P.catItemDuration || 0); }

  function grantTimedBuff(id, name, duration, modifiers) {
    let active = cat.activeBuffs.find(buff => buff.id === id);
    if (!active) {
      active = { id, name, life: duration, maxLife: duration, modifiers: { ...modifiers } };
      cat.activeBuffs.push(active);
    } else {
      active.life = Math.max(active.life, duration);
      active.maxLife = Math.max(active.maxLife, duration);
      for (const [key, value] of Object.entries(modifiers)) active.modifiers[key] = Math.max(active.modifiers[key] || 0, value);
    }
    return active;
  }

  function restoreHealth(ratio) {
    const total = Math.max(0, P.maxHp * ratio);
    P.hp = Math.min(P.maxHp, P.hp + total);
    /* O aviso descreve a potência integral do presente, não apenas o espaço
       que restava na barra no instante da coleta. */
    return total;
  }
  function restoreMana(ratio) {
    const total = Math.max(0, P.maxMana * ratio);
    P.mana = Math.min(P.maxMana, P.mana + total);
    return total;
  }

  function permanentDamage(power) {
    const ratio = .07 * power; /* metade dos 14% do Fio Afiado */
    P.damage *= 1 + ratio;
    P.catPermanentGifts.damage += ratio;
    return `DANO PERMANENTE +${percentText(ratio)}`;
  }

  function permanentVitality(power) {
    const amount = Math.max(1, P.maxHp * .04 * power); /* metade dos 8% do Petisco Vital */
    P.maxHp += amount;
    P.hp = Math.min(P.maxHp, P.hp + amount);
    P.catPermanentGifts.maxHp += amount;
    return `VIDA MÁXIMA PERMANENTE +${Math.ceil(amount)}`;
  }

  function permanentCritical(power) {
    const chance = .045 * power; /* metade dos 9 p.p. do Olho Felino */
    P.crit += chance;
    P.catPermanentGifts.crit += chance;
    if (globalThis.HimikoBalance?.normalizeBuild) HimikoBalance.normalizeBuild(true);
    const points = Math.round(chance * 1000) / 10;
    return `CRÍTICO PERMANENTE +${String(points).replace('.', ',')} p.p.`;
  }

  /* Vinte presentes regulares e um segredo com identidade e raridade próprias. Os multiplicadores
     já chegam comprimidos para que a Bolsa Encantada escale numa run infinita
     sem transformar um único drop em invencibilidade permanente. */
  const ITEM_EFFECTS = Object.freeze([
    Object.freeze({ id: 'vital-snack', name: 'PETISCO VITAL', rarity: 'common', sprite: 0, apply: power => `+${Math.ceil(restoreHealth(.08 * power))} VIDA` }),
    Object.freeze({ id: 'mana-drop', name: 'GOTA DE MANA', rarity: 'common', sprite: 4, apply: power => `+${Math.ceil(restoreMana(.12 * power))} MANA` }),
    Object.freeze({ id: 'sharp-thread', name: 'FIO AFIADO', rarity: 'common', sprite: 8, apply: (power, duration) => { grantTimedBuff('sharp-thread', 'FIO AFIADO', 7 * duration, { damage: .14 * power }); return `DANO +${percentText(.14 * power)} · ${Math.round(7 * duration)}s`; } }),
    Object.freeze({ id: 'swift-paws', name: 'PATAS LIGEIRAS', rarity: 'common', sprite: 12, apply: (power, duration) => { grantTimedBuff('swift-paws', 'PATAS LIGEIRAS', 7 * duration, { speed: .18 * power }); return `AGILIDADE +${percentText(.18 * power)} · ${Math.round(7 * duration)}s`; } }),
    Object.freeze({ id: 'trigger-spring', name: 'MOLA DE GATILHO', rarity: 'common', sprite: 5, apply: (power, duration) => { grantTimedBuff('trigger-spring', 'MOLA DE GATILHO', 7 * duration, { cadence: .14 * power }); return `CADÊNCIA +${percentText(.14 * power)} · ${Math.round(7 * duration)}s`; } }),
    Object.freeze({ id: 'rigid-fur', name: 'PELO RÍGIDO', rarity: 'common', sprite: 9, apply: (power, duration) => { const armor = 2.5 * power; grantTimedBuff('rigid-fur', 'PELO RÍGIDO', 8 * duration, { armor }); return `ARMADURA +${Math.round(armor * 10) / 10} · ${Math.round(8 * duration)}s`; } }),
    Object.freeze({ id: 'polished-claw', name: 'GARRA POLIDA', rarity: 'common', sprite: 13, apply: (power, duration) => { grantTimedBuff('polished-claw', 'GARRA POLIDA', 7 * duration, { physical: .20 * power }); return `CONTATO +${percentText(.20 * power)} · ${Math.round(7 * duration)}s`; } }),
    Object.freeze({ id: 'cat-eye', name: 'OLHO FELINO', rarity: 'common', sprite: 6, apply: (power, duration) => { grantTimedBuff('cat-eye', 'OLHO FELINO', 7 * duration, { crit: .09 * power }); return `CRÍTICO +${Math.round(.09 * power * 100)} p.p. · ${Math.round(7 * duration)}s`; } }),
    Object.freeze({ id: 'fragment-bell', name: 'SINO COLETOR', rarity: 'common', sprite: 10, apply: power => { const amount = Math.max(2, Math.round(3 * power)); P.fragments += amount; return `+${amount} FRAGMENTOS`; } }),
    Object.freeze({ id: 'piercing-stone', name: 'PEDRA PERFURANTE', rarity: 'common', sprite: 14, apply: (power, duration) => { const pierce = Math.max(1, Math.round(power)); grantTimedBuff('piercing-stone', 'PEDRA PERFURANTE', 7 * duration, { pierce }); return `PERFURAÇÃO +${pierce} · ${Math.round(7 * duration)}s`; } }),

    Object.freeze({ id: 'salmon-feast', name: 'BANQUETE DE SALMÃO', rarity: 'rare', sprite: 1, apply: power => `+${Math.ceil(restoreHealth(.18 * power))} VIDA` }),
    Object.freeze({ id: 'astral-milk', name: 'LEITE ASTRAL', rarity: 'rare', sprite: 7, apply: power => `+${Math.ceil(restoreMana(.27 * power))} MANA` }),
    Object.freeze({ id: 'double-hunt', name: 'CAÇA DUPLA', rarity: 'rare', sprite: 16, apply: (power, duration) => { grantTimedBuff('double-hunt', 'CAÇA DUPLA', 9 * duration, { damage: .25 * power, crit: .11 * power }); return `DANO +${percentText(.25 * power)} · CRÍTICO +${Math.round(.11 * power * 100)} p.p. · ${Math.round(9 * duration)}s`; } }),
    Object.freeze({ id: 'lynx-step', name: 'PASSO DO LINCE', rarity: 'rare', sprite: 17, apply: (power, duration) => { grantTimedBuff('lynx-step', 'PASSO DO LINCE', 9 * duration, { speed: .28 * power, cadence: .18 * power }); return `AGILIDADE +${percentText(.28 * power)} · CADÊNCIA +${percentText(.18 * power)} · ${Math.round(9 * duration)}s`; } }),
    Object.freeze({ id: 'armored-coat', name: 'MANTO BLINDADO', rarity: 'rare', sprite: 11, apply: (power, duration) => { const armor = 5 * power; grantTimedBuff('armored-coat', 'MANTO BLINDADO', 10 * duration, { armor }); return `ARMADURA +${Math.round(armor * 10) / 10} · ${Math.round(10 * duration)}s`; } }),
    Object.freeze({ id: 'full-pouch', name: 'BOLSA DE FRAGMENTOS', rarity: 'rare', sprite: 19, apply: power => { const amount = Math.max(6, Math.round(8 * power)); P.fragments += amount; if (power >= 1.8) P.rerolls++; return `+${amount} FRAGMENTOS${power >= 1.8 ? ' · +1 RERROLAR' : ''}`; } }),

    Object.freeze({ id: 'feline-frenzy', name: 'FRENESI FELINO', rarity: 'epic', sprite: 2, apply: power => permanentDamage(power) }),
    Object.freeze({ id: 'nine-lives', name: 'NOVE VIDAS', rarity: 'epic', sprite: 18, apply: power => permanentVitality(power) }),
    Object.freeze({ id: 'void-claw', name: 'GARRA DO VAZIO', rarity: 'epic', sprite: 15, apply: power => permanentCritical(power) }),

    Object.freeze({ id: 'bastet-gift', name: 'PRESENTE DE BASTET', rarity: 'legendary', sprite: 3, apply: (power, duration) => { const healed = restoreHealth(.42 * power), mana = restoreMana(.42 * power); cat.barrier = Math.min(3, cat.barrier + 1); grantTimedBuff('bastet-gift', 'PRESENTE DE BASTET', 13 * duration, { damage: .52 * power, cadence: .34 * power, speed: .28 * power, armor: 7 * power, pierce: Math.max(2, Math.round(2.5 * power)) }); return `+${Math.ceil(healed)} VIDA · +${Math.ceil(mana)} MANA · PODER TOTAL ${Math.round(13 * duration)}s`; } }),
    Object.freeze({ id: 'stellar-panties', name: 'CALCINHA ESTELAR', rarity: 'secret', sprite: -1, apply: () => { grantTimedBuff('stellar-panties', 'CALCINHA ESTELAR', 7, { invincible: 1, starContact: 1 }); return 'INVENCIBILIDADE · TOQUE DESTRÓI CRIATURAS · 7s'; } })
  ]);

  const sideArena=()=>globalThis.HimikoKrakenColossus?.active?.()?HimikoKrakenColossusModel.arena:null;
  function colliders() {
    if(sideArena())return [];
    const supplied = globalThis.HimikoLivingRoom?.furnitureColliders?.();
    return Array.isArray(supplied) ? supplied : (typeof blocks !== 'undefined' ? blocks : []);
  }

  function circleHitsRectangle(px, py, radius, rectangle) {
    const nearestX = Math.max(rectangle.x, Math.min(px, rectangle.x + rectangle.w));
    const nearestY = Math.max(rectangle.y, Math.min(py, rectangle.y + rectangle.h));
    const dx = px - nearestX, dy = py - nearestY;
    return dx * dx + dy * dy < radius * radius;
  }

  function insideFloor(px, py, radius = RADIUS) {
    const arena=sideArena();if(arena)return px-radius>=arena.left&&px+radius<=arena.right&&Math.abs(py-arena.floor)<.05;
    const preciseTest = globalThis.HimikoPlayerHitbox?.circleInsideFloor;
    if (typeof preciseTest === 'function') return preciseTest(px, py, radius);
    const roomTest = globalThis.HimikoLivingRoom?.containsFloorPoint;
    if (typeof roomTest !== 'function') return px > 34 && px < W - 34 && py > 68 && py < H - 34;
    if (!roomTest(px, py)) return false;
    const samples = 12;
    for (let index = 0; index < samples; index++) {
      const angle = index * Math.PI * 2 / samples;
      if (!roomTest(px + Math.cos(angle) * radius, py + Math.sin(angle) * radius)) return false;
    }
    return true;
  }

  function validPosition(px, py, padding = 1.5) {
    const radius = RADIUS + padding;
    return insideFloor(px, py, radius)
      && !colliders().some(collider => circleHitsRectangle(px, py, radius + 1, collider));
  }

  function safePointAround(originX, originY, minimumDistance, maximumDistance, attempts = 64) {
    const arena=sideArena();
    if(arena)return {x:clamp(originX+(Math.random()<.5?-1:1)*randomBetween(minimumDistance,maximumDistance),arena.left+RADIUS+3,arena.right-RADIUS-3),y:arena.floor};
    let fallback = null;
    for (let index = 0; index < attempts; index++) {
      const angle = Math.random() * Math.PI * 2;
      const distance = randomBetween(minimumDistance, maximumDistance);
      const point = {
        x: originX + Math.cos(angle) * distance,
        y: originY + Math.sin(angle) * distance
      };
      if (!validPosition(point.x, point.y, 2)) continue;
      if (!fallback) fallback = point;
      if (!globalThis.HimikoNavigation?.segmentClear
        || HimikoNavigation.segmentClear(cat.x, cat.y, point.x, point.y, RADIUS)) return point;
    }
    return fallback;
  }

  function safePointNearHimiko() {
    return safePointAround(P.x, P.y, 38, 68, 96)
      || safePointAround(W / 2, H / 2, 18, 115, 96)
      || { x: W / 2 - 42, y: H / 2 + 24 };
  }

  function rescue() {
    const point = safePointNearHimiko();
    cat.x = point.x;
    cat.y = point.y;
    cat.target = null;
    cat.mode = 'idle';
    cat.modeClock = randomBetween(.55, 1.15);
    cat.stuckClock = 0;
    cat.rescues++;
    cat.lastReason = 'retorno-seguro';
  }

  function closestThreat() {
    if (typeof enemies === 'undefined') return null;
    let closest = null, bestDistance = Infinity;
    for (const enemy of enemies) {
      if (!enemy || enemy.dead || enemy.entering) continue;
      const distance = Math.hypot(cat.x - enemy.x, cat.y - enemy.y);
      if (distance < bestDistance) { bestDistance = distance; closest = enemy; }
    }
    return closest ? { enemy: closest, distance: bestDistance } : null;
  }

  function activeModifiers() {
    const totals = { damage: 0, cadence: 0, speed: 0, armor: 0, physical: 0, crit: 0, pierce: 0, size: 0 };
    for (const buff of cat.activeBuffs) for (const [key, value] of Object.entries(buff.modifiers)) totals[key] = (totals[key] || 0) + value;
    totals.damage = Math.max(0, totals.damage);
    totals.cadence = Math.max(0, totals.cadence);
    totals.speed = Math.max(0, totals.speed);
    totals.crit = Math.max(0, totals.crit);
    totals.pierce = Math.max(0, Math.round(totals.pierce));
    totals.size = Math.max(0, totals.size);
    return totals;
  }

  function nearestAttackTarget(originX = cat.x, originY = cat.y, excluded = new Set()) {
    if (!P.catAttackEnabled || P.bonus) return null;
    const candidates = enemies.filter(enemy => !enemy.dead && !enemy.entering && !excluded.has(enemy))
      .map(enemy => ({ enemy, distance: Math.hypot(enemy.x - originX, enemy.y - originY) }))
      .filter(entry => entry.distance <= ATTACK_RANGE)
      .sort((a, b) => a.distance - b.distance);
    for (const entry of candidates) {
      if (sideArena()||!globalThis.HimikoNavigation?.segmentClear
        || HimikoNavigation.segmentClear(originX, originY, entry.enemy.x, entry.enemy.y, 3)) return entry.enemy;
    }
    return null;
  }

  function fireCatProjectile(target, legendaryVolley = false) {
    if (!target || target.dead) return false;
    const modifiers = activeModifiers();
    const angle = Math.atan2(target.y - cat.y, target.x - cat.x);
    const damage = P.damage * (1 + modifiers.damage) * catAttackDamageScale() * (legendaryVolley ? .86 : 1);
    const projectile = bullet('p', cat.x + Math.cos(angle) * 8, cat.y - 8 + Math.sin(angle) * 5, angle, Math.max(340, P.projSpeed * .88), damage, 4, '#ff83bd', Math.max(0, Math.floor((P.pierce || 0) * .28)));
    projectile.visual = 'catClaw';
    projectile.sourceType = 'cat';
    projectile.catAttack = true;
    P.bullets.push(projectile);
    return true;
  }

  function releaseCatAttack() {
    const primary = cat.attackTarget && !cat.attackTarget.dead ? cat.attackTarget : nearestAttackTarget();
    if (!primary) return;
    cat.attackShotCount++;
    const awakenedVolley = Boolean(P.catAttackAwake && cat.attackShotCount % 5 === 0);
    const targets = [primary];
    if (awakenedVolley) {
      const excluded = new Set(targets);
      while (targets.length < 3) {
        const next = nearestAttackTarget(cat.x, cat.y, excluded);
        if (!next) break;
        targets.push(next); excluded.add(next);
      }
    }
    targets.forEach(target => fireCatProjectile(target, awakenedVolley));
    if (awakenedVolley) {
      cat.notices.unshift({ rarity: 'epic', name: 'NOVE GARRAS', summary: `${targets.length} ALVOS MARCADOS`, life: 1.65, maxLife: 1.65 });
      particles.push({ x: cat.x, y: cat.y - 8, r: 8, life: .32, c: '#ff8ccd' });
    }
    sfx('shot');
  }

  function beginCatAttack(target) {
    if (!target) return false;
    cat.mode = 'attack';
    cat.modeClock = ATTACK_DURATION;
    cat.attackClock = ATTACK_DURATION;
    cat.attackTarget = target;
    cat.attackFired = false;
    cat.attackCooldown = catAttackInterval();
    cat.target = null;
    cat.lastMoveX = target.x - cat.x;
    cat.lastMoveY = target.y - cat.y;
    cat.lastReason = 'atacar-criatura';
    updateDirection();
    return true;
  }

  function updateCatAttack(dt) {
    cat.attackClock = Math.max(0, cat.attackClock - dt);
    const progress = 1 - cat.attackClock / ATTACK_DURATION;
    if (!cat.attackFired && progress >= .48) {
      cat.attackFired = true;
      releaseCatAttack();
    }
    if (cat.attackClock <= 0) {
      cat.mode = 'idle';
      cat.modeClock = randomBetween(.22, .52);
      cat.attackTarget = null;
      cat.lastReason = 'recuperar-das-garras';
    }
  }

  function rarityIndex(id) { return ['common', 'rare', 'epic', 'legendary'].indexOf(id); }
  function rollItemRarity(minimum = 'common') {
    const minimumIndex = Math.max(0, rarityIndex(minimum));
    const entries = Object.entries(ITEM_RARITIES).filter(([id, rarity]) => rarity.weight > 0 && rarityIndex(id) >= minimumIndex);
    const total = entries.reduce((sum, [, rarity]) => sum + rarity.weight, 0);
    let roll = Math.random() * total;
    for (const [id, rarity] of entries) { roll -= rarity.weight; if (roll <= 0) return id; }
    return entries[entries.length - 1][0];
  }

  function pulleyTarget(preferred = null) {
    if (preferred && !preferred.dead && !preferred.entering && !preferred.boss && enemies.includes(preferred)) return preferred;
    return enemies
      .filter(enemy => enemy && !enemy.dead && !enemy.entering && !enemy.boss)
      .sort((left, right) => Math.hypot(left.x - cat.x, left.y - cat.y) - Math.hypot(right.x - cat.x, right.y - cat.y))[0] || null;
  }

  /* O puleiro nunca procura chefe. Se só houver chefe na arena, o drop é
     guardado para a próxima janela em que exista uma criatura executável. */
  function throwPuleiro(preferredTarget = null) {
    const target = pulleyTarget(preferredTarget);
    if (!target || !P.catSupportEnabled) return false;
    const duration = .54;
    cat.pulleyThrows.push({
      target,
      startX: cat.x,
      startY: cat.y,
      x: cat.x,
      y: cat.y,
      life: duration,
      maxLife: duration,
      spin: Math.random() * Math.PI * 2
    });
    cat.pulleyThrowCount++;
    cat.notices.unshift({ rarity: PULLEY_ATTACK.rarity, name: PULLEY_ATTACK.name, summary: 'TORRE EM QUEDA · EXECUÇÃO MARCADA', life: 2.5, maxLife: 2.5 });
    cat.notices = cat.notices.slice(0, 3);
    particles.push({ x: cat.x, y: cat.y, r: 8, life: .22, c: '#ffd45c' });
    sfx('secret', .3);
    return true;
  }

  function updatePuleiroThrows(dt) {
    if (!cat.pulleyThrows.length) return;
    let defeated = false;
    for (const thrown of cat.pulleyThrows) {
      thrown.target = pulleyTarget(thrown.target);
      if (!thrown.target) { thrown.life = 0; continue; }
      thrown.life -= dt;
      const progress = clamp(1 - thrown.life / thrown.maxLife, 0, 1);
      thrown.x = thrown.startX + (thrown.target.x - thrown.startX) * progress;
      thrown.y = thrown.startY + (thrown.target.y - thrown.startY) * progress - Math.sin(progress * Math.PI) * 54;
      if (thrown.life > 0) continue;
      const victim = pulleyTarget(thrown.target);
      if (!victim) continue;
      /* Mini-chefes continuam válidos; chefes nunca entram no alvo. */
      victim.hp = 0;
      victim.hit = Math.max(victim.hit || 0, .35);
      kill(victim);
      cat.pulleyKillCount++;
      defeated = true;
      cat.notices.unshift({ rarity: PULLEY_ATTACK.rarity, name: PULLEY_ATTACK.name, summary: 'HIT KILL · VÍRUS ESMAGADO', life: 2.5, maxLife: 2.5 });
      cat.notices = cat.notices.slice(0, 3);
      particles.push({ x: victim.x, y: victim.y, r: 20, life: .42, ring: true, c: '#ffd45c' });
      if (typeof addPolishFx === 'function') addPolishFx(victim.x, victim.y, '#ffd45c', 20, 'HIT KILL');
      sfx('boss', .35);
    }
    cat.pulleyThrows = cat.pulleyThrows.filter(thrown => thrown.life > 0);
    if (defeated) enemies = enemies.filter(enemy => !enemy.dead);
  }

  function spawnSupportItem(minimumRarity = 'common', offset = 0, allowSecretOverflow = false) {
    const itemLimit = allowSecretOverflow ? 5 : 4;
    if (!P.catSupportEnabled || cat.items.length >= itemLimit) return false;
    const rarity = minimumRarity === 'secret' ? 'secret' : rollItemRarity(minimumRarity);
    const pool = ITEM_EFFECTS.filter(effect => effect.rarity === rarity);
    const effect = pool[Math.random() * pool.length | 0];
    if (!effect) return false;
    const angle = Math.random() * Math.PI * 2;
    const distance = 8 + offset * 12;
    let itemX = cat.x + Math.cos(angle) * distance, itemY = cat.y + Math.sin(angle) * distance;
    if (!validPosition(itemX, itemY, 1)) { itemX = cat.x; itemY = cat.y; }
    const groundLife = 14 * catItemDurationScale();
    cat.items.push({
      id: `${effect.id}-${Date.now()}-${Math.random()}`,
      effect, rarity, x: itemX, y: itemY, life: groundLife, maxLife: groundLife,
      spawnClock: .48, collected: false, phase
    });
    particles.push({ x: itemX, y: itemY, r: 5, life: .34, c: ITEM_RARITIES[rarity].color });
    return true;
  }

  function dropSupportPresent() {
    cat.supportDropCount++;
    const awakenedDrop = Boolean(P.catSupportAwake && cat.supportDropCount % 3 === 0);
    spawnSupportItem('common', 0);
    /* A Calcinha Estelar é um bônus independente: os 2% do lendário e toda a
       distribuição original continuam intactos quando o segredo aparece. */
    if (Math.random() < SECRET_DROP_CHANCE) spawnSupportItem('secret', 1, true);
    /* O puleiro é arremessado, não recolhido: uma execução rara que não pode
       selecionar chefes e não altera as taxas dos presentes normais. */
    if (Math.random() < PULLEY_THROW_CHANCE) throwPuleiro();
    if (awakenedDrop) {
      spawnSupportItem('rare', 2);
      cat.notices.unshift({ rarity: 'epic', name: 'PRESENTE DE BASTET', summary: 'DROP DUPLO · UM ITEM É RARO OU MELHOR', life: 2, maxLife: 2 });
    }
    cat.supportDropClock = randomBetween(16, 22);
  }

  function collectSupportItem(item) {
    if (!item || item.collected) return;
    item.collected = true;
    const power = catItemPowerScale(), duration = catItemDurationScale();
    const summary = item.effect.apply(power, duration);
    cat.notices.unshift({ rarity: item.rarity, name: item.effect.name, summary, life: 2.9, maxLife: 2.9 });
    cat.notices = cat.notices.slice(0, 3);
    const exceptional = item.rarity === 'legendary' || item.rarity === 'secret';
    particles.push({ x: P.x, y: P.y, r: item.rarity === 'secret' ? 22 : exceptional ? 16 : 9, life: .42, c: ITEM_RARITIES[item.rarity].color });
    if (typeof addPolishFx === 'function') addPolishFx(P.x, P.y, ITEM_RARITIES[item.rarity].color, item.rarity === 'secret' ? 24 : exceptional ? 18 : 9, item.effect.name);
    sfx(exceptional ? 'secret' : 'fragment', item.rarity === 'secret' ? .45 : exceptional ? .25 : 0);
  }

  function secretStarBuff() { return cat.activeBuffs.find(buff => buff.id === 'stellar-panties' && buff.life > 0); }

  function updateSecretStarContact(dt) {
    const star = secretStarBuff();
    if (!star || !Array.isArray(enemies)) return;
    let defeated = false;
    for (const enemy of enemies) {
      if (!enemy || enemy.dead || enemy.entering) continue;
      enemy.catStarHitClock = Math.max(0, (enemy.catStarHitClock || 0) - dt);
      if (Math.hypot(P.x - enemy.x, P.y - enemy.y) > P.r + (enemy.r || 10) + 5 || enemy.catStarHitClock > 0) continue;
      if (!enemy.boss && !enemy.mini) {
        enemy.hp = 0;
        kill(enemy);
        defeated = true;
      } else {
        enemy.hp -= Math.max(P.damage * 10, (enemy.max || enemy.hp || 1) * .08);
        enemy.hit = Math.max(enemy.hit || 0, .3);
        enemy.catStarHitClock = .32;
      }
      particles.push({ x: enemy.x, y: enemy.y, r: 13, life: .3, ring: true, c: '#fff27a' });
    }
    if (defeated) enemies = enemies.filter(enemy => !enemy.dead);
  }

  function updateSupport(dt) {
    for (const buff of cat.activeBuffs) buff.life -= dt;
    cat.activeBuffs = cat.activeBuffs.filter(buff => buff.life > 0);
    for (const notice of cat.notices) notice.life -= dt;
    cat.notices = cat.notices.filter(notice => notice.life > 0).slice(0, 3);
    updatePuleiroThrows(dt);
    if (!P.catSupportEnabled || P.bonus) return;

    cat.supportDropClock -= dt;
    if (cat.supportDropClock <= 0 && cat.items.length < 4) dropSupportPresent();
    for (const item of cat.items) {
      item.spawnClock = Math.max(0, item.spawnClock - dt);
      item.life -= dt;
      if (!item.collected && Math.hypot(P.x - item.x, P.y - item.y) < P.r + 13) collectSupportItem(item);
    }
    cat.items = cat.items.filter(item => !item.collected && item.life > 0 && item.phase === phase);
    updateSecretStarContact(dt);
  }

  function chooseFleeTarget(enemy) {
    const awayAngle = Math.atan2(cat.y - enemy.y, cat.x - enemy.x);
    const offsets = [0, .34, -.34, .68, -.68, 1.02, -1.02, Math.PI];
    let best = null, bestScore = -Infinity;
    for (const distance of [105, 145, 185]) {
      for (const offset of offsets) {
        const point = {
          x: cat.x + Math.cos(awayAngle + offset) * distance,
          y: cat.y + Math.sin(awayAngle + offset) * distance
        };
        if (!validPosition(point.x, point.y, 2)) continue;
        const enemyDistance = Math.hypot(point.x - enemy.x, point.y - enemy.y);
        const playerDistance = Math.hypot(point.x - P.x, point.y - P.y);
        const score = enemyDistance - Math.max(0, playerDistance - 235) * .34;
        if (score > bestScore) { bestScore = score; best = point; }
      }
    }
    return best || safePointNearHimiko();
  }

  function setMode(mode, duration, target, reason) {
    cat.mode = mode;
    cat.modeClock = duration;
    cat.target = target || null;
    cat.stuckClock = 0;
    cat.decisions++;
    cat.lastReason = reason;
  }

  function decideBehavior() {
    const playerDistance = Math.hypot(cat.x - P.x, cat.y - P.y);
    if (playerDistance > FOLLOW_DISTANCE) {
      setMode('run', randomBetween(1.2, 2.2), safePointNearHimiko(), 'reencontrar-himiko');
      return;
    }

    const roll = Math.random();
    if (roll < .43) {
      setMode('idle', randomBetween(.8, 2.7), null, 'observar-o-quarto');
      return;
    }

    const target = safePointAround(cat.x, cat.y, roll > .88 ? 105 : 55, roll > .88 ? 205 : 145, 72)
      || safePointNearHimiko();
    if (roll > .88) setMode('run', randomBetween(.9, 1.75), target, 'corrida-brincalhona');
    else setMode('walk', randomBetween(1.5, 3.8), target, 'passear-pela-arena');
  }

  function addRunDust() {
    const angle = Math.atan2(cat.lastMoveY, cat.lastMoveX);
    const side = Math.random() < .5 ? -1 : 1;
    cat.dust.push({
      x: cat.x - Math.cos(angle) * 8 + Math.cos(angle + Math.PI / 2) * side * randomBetween(1, 4),
      y: cat.y - Math.sin(angle) * 5 + randomBetween(1, 4),
      vx: -Math.cos(angle) * randomBetween(4, 10),
      vy: randomBetween(-5, -1),
      life: randomBetween(.24, .38),
      maxLife: .38,
      size: Math.random() < .5 ? 1 : 2
    });
    if (cat.dust.length > 18) cat.dust.splice(0, cat.dust.length - 18);
  }

  function updateDust(dt) {
    for (const puff of cat.dust) {
      puff.life -= dt;
      puff.x += puff.vx * dt;
      puff.y += puff.vy * dt;
      puff.vx *= Math.max(0, 1 - dt * 3.5);
      puff.vy -= dt * 2;
    }
    cat.dust = cat.dust.filter(puff => puff.life > 0);
  }

  function tryMoveStep(stepX, stepY) {
    const requested = Math.hypot(stepX, stepY);
    if (requested < .0001) return false;
    const baseAngle = Math.atan2(stepY, stepX);
    const side = cat.steerSide || 1;
    const offsets = [0, side * .32, -side * .32, side * .62, -side * .62, side * .96, -side * .96, side * 1.35, -side * 1.35, Math.PI];
    const oldDistance = cat.target ? Math.hypot(cat.target.x - cat.x, cat.target.y - cat.y) : 0;
    let best = null, bestScore = -Infinity;

    for (const offset of offsets) {
      const moveX = Math.cos(baseAngle + offset) * requested;
      const moveY = Math.sin(baseAngle + offset) * requested;
      const nextX = cat.x + moveX, nextY = cat.y + moveY;
      if (!validPosition(nextX, nextY, .6)) continue;
      const nextDistance = cat.target ? Math.hypot(cat.target.x - nextX, cat.target.y - nextY) : 0;
      const progress = oldDistance - nextDistance;
      const score = progress * 4 + requested - Math.abs(offset) * .16;
      if (score > bestScore) best = { moveX, moveY, offset, score }, bestScore = score;
    }

    if (!best) return false;
    cat.x += best.moveX;
    cat.y += best.moveY;
    cat.distanceTravelled += Math.hypot(best.moveX, best.moveY);
    cat.lastMoveX = best.moveX;
    cat.lastMoveY = best.moveY;
    if (Math.abs(best.offset) > .05) cat.steerSide = Math.sign(best.offset) || side;
    return true;
  }

  function moveTowardsTarget(dt) {
    if (!cat.target || !validPosition(cat.target.x, cat.target.y, 1)) {
      cat.modeClock = 0;
      return;
    }
    const dx = cat.target.x - cat.x, dy = cat.target.y - cat.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 9) { cat.modeClock = 0; return; }

    const speed = cat.mode === 'run' ? RUN_SPEED : WALK_SPEED;
    const requested = Math.min(distance, speed * dt);
    const steps = Math.max(1, Math.ceil(requested / 3));
    let moved = false;
    for (let index = 0; index < steps; index++) {
      const remainingX = cat.target.x - cat.x, remainingY = cat.target.y - cat.y;
      const remaining = Math.hypot(remainingX, remainingY) || 1;
      moved = tryMoveStep(remainingX / remaining * requested / steps, remainingY / remaining * requested / steps) || moved;
    }

    if (moved) {
      cat.stuckClock = 0;
      cat.animClock += dt;
      if (cat.mode === 'run') {
        cat.dustClock -= dt;
        if (cat.dustClock <= 0) { cat.dustClock = .11; addRunDust(); }
      }
    } else {
      cat.stuckClock += dt;
      if (cat.stuckClock > .42) {
        cat.target = safePointAround(cat.x, cat.y, 42, 105, 80);
        cat.steerSide *= -1;
        cat.stuckClock = 0;
        if (!cat.target) rescue();
      }
    }
  }

  function directionFromVector(dx, dy) {
    if (Math.hypot(dx, dy) < .001) return cat.direction;
    /* N, NE, L, SE, S, SO, O, NO — exatamente a mesma ordem dos assets. */
    return ((Math.round((Math.atan2(dy, dx) + Math.PI / 2) / (Math.PI / 4)) % 8) + 8) % 8;
  }

  function updateDirection() {
    const dx = cat.lastMoveX, dy = cat.lastMoveY;
    if (Math.hypot(dx, dy) < .001) return;
    cat.direction = directionFromVector(dx, dy);
  }

  function resetForPhase() {
    const point = safePointNearHimiko();
    cat.x = point.x;
    cat.y = point.y;
    cat.mode = 'idle';
    cat.modeClock = randomBetween(.65, 1.25);
    cat.target = null;
    cat.stuckClock = 0;
    cat.attackClock = 0;
    cat.attackTarget = null;
    cat.attackFired = false;
    cat.attackCooldown = randomBetween(.55, 1.05);
    cat.items = [];
    cat.pulleyThrows = [];
    cat.activeBuffs = [];
    cat.notices = [];
    cat.barrier = 0;
    cat.supportDropClock = P.catSupportEnabled ? randomBetween(5, 7) : 6;
    cat.phaseSeen = phase;
    cat.bonusSeen = Boolean(P.bonus);
    cat.lastReason = P.bonus ? 'inicio-da-fase-bonus' : 'inicio-da-fase';
  }

  function updateCat(dt) {
    dt = clamp(Number(dt) || 0, 0, .05);
    updateDust(dt);
    if (state !== 'play' || paused || !dt) return;
    if (cat.phaseSeen !== phase || cat.bonusSeen !== Boolean(P.bonus)) resetForPhase();
    if (!validPosition(cat.x, cat.y, 0)) rescue();

    updateSupport(dt);
    cat.attackCooldown = Math.max(0, cat.attackCooldown - dt);
    if (cat.mode === 'attack') {
      updateCatAttack(dt);
      updateDirection();
      return;
    }

    const attackTarget = cat.attackCooldown <= 0 ? nearestAttackTarget() : null;
    if (attackTarget) {
      beginCatAttack(attackTarget);
      return;
    }

    const threat = closestThreat();
    const fleeDistance = P.catAttackEnabled ? 54 : FLEE_DISTANCE;
    if (threat && threat.distance < fleeDistance && cat.lastReason !== 'fugir-de-inimigo') {
      setMode('run', randomBetween(1.05, 1.65), chooseFleeTarget(threat.enemy), 'fugir-de-inimigo');
    }

    cat.modeClock -= dt;
    if (cat.mode === 'idle') {
      cat.idleLookClock -= dt;
      if (cat.idleLookClock <= 0) {
        cat.idleLookClock = randomBetween(.7, 1.8);
        if (Math.random() < .38) {
          const angle = Math.random() * Math.PI * 2;
          cat.lastMoveX = Math.cos(angle);
          cat.lastMoveY = Math.sin(angle);
        }
      }
    } else moveTowardsTarget(dt);

    updateDirection();
    if (cat.modeClock <= 0) decideBehavior();
  }

  function assetsReady() {
    return walkSheets.every(image => image.complete && image.naturalWidth >= FRAME_SIZE * FRAME_COUNT);
  }
  function combatAssetsReady() {
    return attackSheets.every(image => image.complete && image.naturalWidth >= FRAME_SIZE * ATTACK_FRAME_COUNT);
  }
  function itemAssetReady(index) {
    const image = itemImages[index];
    return Boolean(image && image.complete && image.naturalWidth > 0 && image.naturalHeight > 0);
  }
  function supportAssetsReady() { return itemImages.every((image, index) => itemAssetReady(index)); }
  function pulleyAttackReady() { return Boolean(pulleyAttackImage.complete && pulleyAttackImage.naturalWidth > 0 && pulleyAttackImage.naturalHeight > 0); }
  function secretItemReady() { return Boolean(secretItemImage.complete && secretItemImage.naturalWidth >= 270); }
  function footRowFor(mode = cat.mode, direction = cat.direction) {
    const rows = mode === 'attack' ? ATTACK_FOOT_ROWS : WALK_FOOT_ROWS;
    return rows[direction] ?? rows[4];
  }

  function drawDust(originX, originY) {
    for (const puff of cat.dust) {
      const alpha = clamp(puff.life / puff.maxLife, 0, 1) * .42;
      x.globalAlpha = alpha;
      x.fillStyle = '#9a83b3';
      x.fillRect(Math.round(puff.x - originX), Math.round(puff.y - originY), puff.size, puff.size);
    }
    x.globalAlpha = 1;
  }

  function drawFallbackCat() {
    x.fillStyle = '#171625';
    x.fillRect(-7, -14, 14, 14);
    x.fillRect(-9, -18, 5, 6);
    x.fillRect(4, -18, 5, 6);
    x.fillStyle = '#73e7ff';
    x.fillRect(-4, -10, 2, 2);
    x.fillStyle = '#ff6bc7';
    x.fillRect(3, -10, 2, 2);
  }

  function drawSupportItemsAtPlayerOrigin() {
    if (!P.catSupportEnabled || !cat.items.length || (state !== 'play' && state !== 'dying')) return;
    const time = performance.now() / 1000;
    for (const item of cat.items) {
      const rarity = ITEM_RARITIES[item.rarity];
      const fade = Math.min(1, item.life * 2.5);
      const spawnProgress = 1 - item.spawnClock / .48;
      const jump = item.spawnClock > 0 ? -Math.sin(clamp(spawnProgress, 0, 1) * Math.PI) * 14 : Math.sin(time * 3.2 + item.x * .02) * .65;
      const relativeX = Math.round(item.x - P.x), relativeY = Math.round(item.y - P.y + jump);
      const pulseSpeed = item.rarity === 'secret' ? 8.2 : item.rarity === 'legendary' ? 5.6 : 3.8;
      const pulse = .82 + Math.sin(time * pulseSpeed + item.y) * .18;
      x.save(); x.translate(relativeX, relativeY); x.globalAlpha = fade; x.imageSmoothingEnabled = false;

      /* A aura é a linguagem de raridade: quantidade de anéis, raio, cor e
         pequenos pontos orbitais crescem de comum até lendário. */
      x.globalCompositeOperation = 'lighter';
      x.globalAlpha = fade * (.12 + rarity.rings * .035) * pulse;
      x.fillStyle = rarity.color; x.beginPath(); x.arc(0, 1, 9 + rarity.rings * 2.1, 0, Math.PI * 2); x.fill();
      for (let ring = 0; ring < rarity.rings; ring++) {
        x.globalAlpha = fade * (.38 - ring * .045) * pulse;
        x.strokeStyle = ring % 2 && item.rarity === 'secret' ? '#fff7bd' : rarity.color;
        x.lineWidth = ring === rarity.rings - 1 && (item.rarity === 'legendary' || item.rarity === 'secret') ? 2 : 1;
        x.setLineDash(ring % 2 ? [3, 3] : []); x.lineDashOffset = time * (ring % 2 ? -13 : 9);
        x.beginPath(); x.arc(0, 1, 11 + ring * 3.2, 0, Math.PI * 2); x.stroke();
      }
      x.setLineDash([]);
      if (rarity.rings >= 3) {
        x.fillStyle = rarity.color;
        for (let spark = 0; spark < rarity.rings; spark++) {
          const angle = time * (spark % 2 ? -1.8 : 2.1) + spark * Math.PI * 2 / rarity.rings;
          const radius = 14 + rarity.rings * 1.5;
          x.globalAlpha = fade * .78;
          x.fillRect(Math.round(Math.cos(angle) * radius) - 1, Math.round(Math.sin(angle) * radius), spark % 2 ? 2 : 1, spark % 2 ? 2 : 1);
        }
      }

      x.globalCompositeOperation = 'source-over'; x.globalAlpha = fade;
      if (item.rarity === 'secret' && secretItemReady()) {
        const width = 42, height = 21;
        x.globalAlpha = fade * (.9 + Math.sin(time * 9) * .1);
        x.drawImage(secretItemImage, SECRET_ITEM_CROP.x, SECRET_ITEM_CROP.y, SECRET_ITEM_CROP.w, SECRET_ITEM_CROP.h, -width / 2, -height + 5, width, height);
      } else if (itemAssetReady(item.effect.sprite)) {
        const image = itemImages[item.effect.sprite];
        const size = item.rarity === 'legendary' ? 27 : item.rarity === 'epic' ? 24 : 22;
        const scale = size / Math.max(image.naturalWidth, image.naturalHeight);
        const width = Math.max(4, image.naturalWidth * scale), height = Math.max(4, image.naturalHeight * scale);
        x.drawImage(image, -width / 2, -height + 8, width, height);
      } else {
        x.fillStyle = rarity.color; x.fillRect(-5, -8, 10, 10); x.fillStyle = '#fff'; x.fillRect(-1, -4, 2, 2);
      }
      x.restore();
    }
  }

  /* O puleiro atravessa a arena por baixo da Himiko e só então aterrissa no
     alvo. Assim, mesmo quando o inimigo está perto dela, o efeito não cobre o
     sprite da protagonista. */
  function drawPuleiroThrowsAtPlayerOrigin() {
    if (!cat.pulleyThrows.length || (state !== 'play' && state !== 'dying')) return;
    const time = performance.now() / 1000;
    for (const thrown of cat.pulleyThrows) {
      const progress = clamp(1 - thrown.life / thrown.maxLife, 0, 1);
      const relativeX = Math.round(thrown.x - P.x), relativeY = Math.round(thrown.y - P.y);
      const scale = .2 + progress * .14;
      const width = 87 * scale, height = 176 * scale;
      x.save();
      x.translate(relativeX, relativeY);
      x.globalAlpha = .55 + progress * .45;
      x.globalCompositeOperation = 'lighter';
      x.fillStyle = '#ffd45c';
      x.beginPath(); x.ellipse(0, 4, 11 + progress * 9, 4 + progress * 2, 0, 0, Math.PI * 2); x.fill();
      x.globalCompositeOperation = 'source-over';
      x.rotate((1 - progress) * .26 * Math.sin(time * 18 + thrown.spin));
      if (pulleyAttackReady()) x.drawImage(pulleyAttackImage, -width / 2, -height + 9, width, height);
      else { x.fillStyle = '#fff1bc'; x.fillRect(-5, -18, 10, 22); x.fillStyle = '#6b3b90'; x.fillRect(-7, 1, 14, 3); }
      x.restore();
    }
  }

  function drawSupportNotices() {
    if (!cat.notices.length || state !== 'play') return;
    const startY = 116;
    cat.notices.forEach((notice, index) => {
      const rarity = ITEM_RARITIES[notice.rarity] || ITEM_RARITIES.common;
      const progress = 1 - notice.life / notice.maxLife;
      const alpha = Math.min(1, notice.life * 4, progress * 8);
      const width = 305, height = 42, left = W - width - 16, top = startY + index * 47;
      const slide = (1 - Math.min(1, progress * 7)) * 24;
      x.save(); x.globalAlpha = alpha; x.translate(slide, 0);
      x.fillStyle = '#07050de8'; x.fillRect(left, top, width, height);
      x.fillStyle = rarity.color; x.fillRect(left, top, 4, height);
      x.strokeStyle = rarity.color; x.lineWidth = notice.rarity === 'legendary' || notice.rarity === 'secret' ? 2 : 1; x.strokeRect(left + .5, top + .5, width - 1, height - 1);
      x.textAlign = 'left'; x.textBaseline = 'alphabetic';
      x.fillStyle = rarity.color; x.font = '7px "Press Start 2P"'; x.fillText(`${rarity.name} · ${notice.name}`, left + 13, top + 15);
      x.fillStyle = '#f7f2ff'; x.font = '6px "Press Start 2P"';
      const summary = String(notice.summary || '').slice(0, 62);
      x.fillText(summary, left + 13, top + 31);
      x.restore();
    });
  }

  /* O brilho da invencibilidade pertence ao chão e é desenhado antes da
     personagem, respeitando a regra de nunca cobrir o sprite da Himiko. */
  function drawSecretStarUnderHimiko() {
    const star = secretStarBuff();
    if (!star) return;
    const time = performance.now() / 1000;
    const fade = Math.min(1, star.life * 3);
    const colors = ['#ff6bcf', '#fff27a', '#66e8ff', '#a879ff'];
    x.save();
    x.globalCompositeOperation = 'lighter';
    x.globalAlpha = fade * (.18 + Math.sin(time * 10) * .04);
    x.fillStyle = colors[Math.floor(time * 10) % colors.length];
    x.beginPath(); x.ellipse(0, 13, 27, 9, 0, 0, Math.PI * 2); x.fill();
    x.globalAlpha = fade * .85;
    for (let index = 0; index < 6; index++) {
      const angle = time * (index % 2 ? -4.2 : 4.8) + index * Math.PI / 3;
      const radius = 22 + (index % 2) * 7;
      const px = Math.cos(angle) * radius, py = 9 + Math.sin(angle) * 7;
      x.fillStyle = colors[(index + Math.floor(time * 8)) % colors.length];
      x.save(); x.translate(Math.round(px), Math.round(py)); x.rotate(time * 5 + index);
      x.fillRect(-1, -4, 2, 8); x.fillRect(-4, -1, 8, 2); x.restore();
    }
    x.restore();
  }

  function drawCatAtPlayerOrigin() {
    if (state !== 'play' && state !== 'dying') return;
    /* No campo de testes, a Himiko é desenhada em três passes para criar o
       efeito anaglífico. O gato acompanha esses passes somente depois que uma
       carta que o transforma em aliado foi obtida; antes disso ele aparece
       uma única vez, com suas cores normais. */
    const catHelpUnlocked = Boolean(P.catAttackEnabled || P.catSupportEnabled);
    if (globalThis.__himikoTrainingAnaglyphPass && !catHelpUnlocked) return;
    const relativeX = Math.round(cat.x - P.x);
    const relativeY = Math.round(cat.y - P.y);
    x.save();
    x.translate(relativeX, relativeY);
    x.imageSmoothingEnabled = false;
    drawDust(cat.x, cat.y);
    x.globalAlpha = .34;
    x.fillStyle = '#05030a';
    x.beginPath();
    x.ellipse(0, 2.8, cat.mode === 'run' ? 10 : 8, cat.mode === 'run' ? 3 : 2.5, 0, 0, Math.PI * 2);
    x.fill();
    x.globalAlpha = 1;

    const idleBob = cat.mode === 'idle' ? Math.sin(performance.now() / 1000 * 2.7) * .35 : 0;
    const stride = cat.mode === 'run' ? Math.sin(cat.animClock * 15 * Math.PI / 4) : 0;
    const scaleX = cat.mode === 'run' ? 1.025 + Math.abs(stride) * .018 : 1;
    const scaleY = cat.mode === 'run' ? .985 - Math.abs(stride) * .01 : 1;
    x.translate(0, idleBob);
    x.scale(scaleX, scaleY);

    const attacking = cat.mode === 'attack';
    const sheet = attacking ? (attackSheets[cat.direction] || attackSheets[4]) : (walkSheets[cat.direction] || walkSheets[4]);
    const requiredWidth = FRAME_SIZE * (attacking ? ATTACK_FRAME_COUNT : FRAME_COUNT);
    if (sheet?.complete && sheet.naturalWidth >= requiredWidth) {
      const fps = cat.mode === 'run' ? 15 : cat.mode === 'walk' ? 9 : 0;
      const attackProgress = 1 - cat.attackClock / ATTACK_DURATION;
      const frame = attacking ? Math.min(ATTACK_FRAME_COUNT - 1, Math.floor(clamp(attackProgress, 0, .999) * ATTACK_FRAME_COUNT)) : (fps ? Math.floor(cat.animClock * fps) % FRAME_COUNT : 0);
      const drawTop = FOOT_TARGET_Y - footRowFor(attacking ? 'attack' : cat.mode, cat.direction) * DRAW_SIZE / FRAME_SIZE;
      x.drawImage(sheet, frame * FRAME_SIZE, 0, FRAME_SIZE, FRAME_SIZE, -DRAW_SIZE / 2, drawTop, DRAW_SIZE, DRAW_SIZE);
    } else drawFallbackCat();
    x.restore();
  }

  const previousUpdate = update;
  update = function (dt) {
    const modifiers = activeModifiers();
    const original = { speed: P.speed, armor: P.armor, physical: P.physical };
    P.speed *= 1 + modifiers.speed;
    P.armor += modifiers.armor;
    P.physical *= 1 + modifiers.physical;
    let result;
    try { result = previousUpdate(dt); }
    finally { P.speed = original.speed; P.armor = original.armor; P.physical = original.physical; }
    updateCat(dt);
    return result;
  };

  const previousShoot = shoot;
  shoot = function () {
    const modifiers = activeModifiers();
    const original = { damage: P.damage, fire: P.fire, crit: P.crit, pierce: P.pierce, size: P.size };
    P.damage *= 1 + modifiers.damage;
    P.fire /= 1 + modifiers.cadence;
    P.crit += modifiers.crit;
    P.pierce += modifiers.pierce;
    P.size *= 1 + modifiers.size;
    try { return previousShoot(); }
    finally { P.damage = original.damage; P.fire = original.fire; P.crit = original.crit; P.pierce = original.pierce; P.size = original.size; }
  };

  const previousHurt = hurt;
  hurt = function (damage) {
    if (secretStarBuff()) return;
    if (cat.barrier > 0 && P.inv <= 0 && damage > 0) {
      cat.barrier--;
      P.inv = Math.max(P.inv, .3);
      cat.notices.unshift({ rarity: 'epic', name: 'NOVE VIDAS', summary: `BARREIRA ABSORVEU O IMPACTO · RESTAM ${cat.barrier}`, life: 2.2, maxLife: 2.2 });
      particles.push({ x: P.x, y: P.y, r: 12, life: .38, c: '#c679ff' });
      sfx('card');
      return;
    }
    return previousHurt(damage);
  };

  const previousDrawBullet = drawBullet;
  drawBullet = function (projectile) {
    if (projectile?.visual !== 'catClaw') return previousDrawBullet(projectile);
    const angle = Math.atan2(projectile.vy || 0, projectile.vx || 1);
    x.save(); x.translate(projectile.x, projectile.y); x.rotate(angle); x.globalCompositeOperation = 'lighter';
    x.globalAlpha = .28; x.fillStyle = '#ff4fa7'; x.fillRect(-11, -5, 17, 10);
    x.globalAlpha = 1; x.strokeStyle = '#ff8fc8'; x.lineWidth = 2;
    for (let claw = -1; claw <= 1; claw++) {
      x.beginPath(); x.moveTo(-7, claw * 3); x.quadraticCurveTo(0, claw * 4 - 5, 8, claw * 2); x.stroke();
    }
    x.fillStyle = '#fff0fa'; x.fillRect(6, -1, 4, 2); x.restore();
  };

  const previousDraw = draw;
  draw = function () {
    const result = previousDraw();
    drawSupportNotices();
    return result;
  };

  function catCardEligible(card) {
    if (!card) return false;
    if (card[3] === 'cat_attack_unlock') return !P.catAttackEnabled && !(P.cards[card[0]] > 0);
    if (card[3] === 'cat_support_unlock') return !P.catSupportEnabled && !(P.cards[card[0]] > 0);
    if (card[3] === 'cat_attack') return Boolean(P.catAttackEnabled);
    if (card[3] === 'cat_support') return Boolean(P.catSupportEnabled);
    return true;
  }

  const previousMakeOffers = makeOffers;
  makeOffers = function () {
    previousMakeOffers();
    const wanted = Math.min(8, 3 + (P.library || 0));
    offers = offers.filter((card, index, list) => catCardEligible(card) && list.indexOf(card) === index);
    while (offers.length < wanted) {
      const eligible = cards.filter(card => card[3] !== 'fire' && catCardEligible(card) && !offers.includes(card) && (!specialCardKeys.has(card[3]) || (P.cards[card[0]] || 0) < 5));
      if (!eligible.length) break;
      const normal = eligible.filter(card => !specialCardKeys.has(card[3]));
      const special = eligible.filter(card => specialCardKeys.has(card[3]));
      const pool = special.length && Math.random() < .09 ? special : (normal.length ? normal : special);
      const replacement = pool[Math.random() * pool.length | 0];
      offers.push(replacement);
      if (typeof offerAspects !== 'undefined') offerAspects.set(cards.indexOf(replacement), typeof rollCardAspect === 'function' ? rollCardAspect(replacement) : cardAspects.pure);
    }
    offers.sort(() => Math.random() - .5);
  };

  function registerCatAwakening(key) {
    P.awakened = P.awakened || [];
    if (P.awakened.includes(key)) return;
    P.awakened.push(key);
    if (P.awakened.length % 5 === 0) P.pendingConvergence = P.awakened.slice(-5);
  }

  const previousSecret = secret;
  secret = function (card) {
    if (card?.[3] === 'cat_attack') {
      P.catAttackAwake = true;
      registerCatAwakening('cat_attack');
      P.evolution = 4;
      renderInventory(); sfx('secret', .45);
      return;
    }
    if (card?.[3] === 'cat_support') {
      P.catSupportAwake = true;
      registerCatAwakening('cat_support');
      P.evolution = 4;
      renderInventory(); sfx('secret', .45);
      return;
    }
    return previousSecret(card);
  };

  const previousApplyCard = applyCard;
  applyCard = function (card, multiplier, die) {
    const before = P.cards[card[0]] || 0;
    const result = previousApplyCard(card, multiplier, die);
    if ((P.cards[card[0]] || 0) <= before) return result;
    const special = specialCardKeys.has(card[3]);
    const aspectMultiplier = special ? 1 : (typeof chosenAspect === 'object' ? chosenAspect.mult || 1 : 1);
    const power = Math.max(0, multiplier || 1) * aspectMultiplier;
    if (card[3] === 'cat_attack_unlock') {
      P.catAttackEnabled = true;
      cat.attackCooldown = Math.min(cat.attackCooldown, .7);
    }
    if (card[3] === 'cat_attack') {
      P.catAttackPower += .035 * power;
      P.catAttackHaste += .0225 * power;
    }
    if (card[3] === 'cat_support_unlock') {
      P.catSupportEnabled = true;
      cat.supportDropClock = Math.min(cat.supportDropClock, 5.5);
    }
    if (card[3] === 'cat_support') {
      P.catItemPower += .04 * power;
      P.catItemDuration += .035 * power;
    }
    renderInventory();
    return result;
  };

  const previousCardTotal = cardTotal;
  cardTotal = function (card) {
    const count = P.cards[card[0]] || 0;
    if (card[3] === 'cat_attack_unlock') return `${count}/1 · COMBATE ${P.catAttackEnabled ? 'ATIVO' : 'BLOQUEADO'} · ${Math.round(catAttackDamageScale() * 100)}% DO DANO DE HIMIKO`;
    if (card[3] === 'cat_attack') return `${count}${count >= 5 ? ' · DESPERTA' : '/5'} · GARRAS ${Math.round(catAttackDamageScale() * 100)}% · INTERVALO ${catAttackInterval().toFixed(2).replace('.', ',')}s`;
    if (card[3] === 'cat_support_unlock') return `${count}/1 · SUPORTE ${P.catSupportEnabled ? 'ATIVO' : 'BLOQUEADO'} · 20 EFEITOS`;
    if (card[3] === 'cat_support') return `${count}${count >= 5 ? ' · DESPERTA' : '/5'} · POTÊNCIA ×${catItemPowerScale().toFixed(2).replace('.', ',')} · DURAÇÃO ×${catItemDurationScale().toFixed(2).replace('.', ',')}`;
    return previousCardTotal(card);
  };

  /* Desenhado no mesmo passe dos personagens. O eixo Y decide quem fica na
     frente, e a etapa de oclusão ainda coloca os móveis acima dos dois. */
  const previousDrawHimiko = drawHimikoSprite;
  drawHimikoSprite = function () {
    const catBehindHimiko = cat.y <= P.y + 8;
    drawSupportItemsAtPlayerOrigin();
    drawPuleiroThrowsAtPlayerOrigin();
    if (catBehindHimiko) drawCatAtPlayerOrigin();
    drawSecretStarUnderHimiko();
    const result = previousDrawHimiko();
    if (!catBehindHimiko) drawCatAtPlayerOrigin();
    return result;
  };

  function command(mode) {
    if (!['idle', 'walk', 'run'].includes(mode)) return false;
    if (mode === 'idle') setMode('idle', 4, null, 'teste-manual');
    else setMode(mode, 4, safePointAround(cat.x, cat.y, 90, 190, 96) || safePointNearHimiko(), 'teste-manual');
    return true;
  }

  globalThis.HimikoCat = Object.freeze({
    version: VERSION,
    id: 'azarath-cat',
    role: 'progressive-familiar',
    combatEnabled: () => Boolean(P.catAttackEnabled),
    supportEnabled: () => Boolean(P.catSupportEnabled),
    assets: Object.freeze({ walk: WALK_ASSET_PATHS, attack: FUTURE_ATTACK_ASSETS, items: ITEM_ASSET_PATHS, secretItem: 'assets/cat 64x64/cat panties.png', pulleyAttack: PULLEY_ATTACK.asset }),
    ready: assetsReady,
    combatReady: combatAssetsReady,
    supportReady: supportAssetsReady,
    cardEligible: catCardEligible,
    spawnPresent: minimumRarity => spawnSupportItem(minimumRarity || 'common', 0),
    throwPuleiro: target => throwPuleiro(target || null),
    command,
    returnToHimiko: resetForPhase,
    placeForScene(px,py){
      if(!Number.isFinite(px)||!Number.isFinite(py))return;
      cat.x=px;cat.y=py;cat.target=null;cat.mode='idle';cat.attackClock=0;cat.attackTarget=null;cat.lastReason='mudanca-de-perspectiva';
    },
    directionForVector: (dx, dy) => DIRECTION_NAMES[directionFromVector(Number(dx) || 0, Number(dy) || 0)],
    combatStats: () => ({
      enabled: Boolean(P.catAttackEnabled), damageScale: catAttackDamageScale(), interval: catAttackInterval(), awakened: Boolean(P.catAttackAwake),
      supportEnabled: Boolean(P.catSupportEnabled), itemPowerScale: catItemPowerScale(), itemDurationScale: catItemDurationScale(), supportAwakened: Boolean(P.catSupportAwake),
      activeItems: cat.items.length, activeBuffs: cat.activeBuffs.length, barrier: cat.barrier
    }),
    itemCatalog: () => [
      ...ITEM_EFFECTS.map(effect => ({ id: effect.id, name: effect.name, rarity: effect.rarity, sprite: effect.sprite, asset: ITEM_ASSET_PATHS[effect.sprite] || null })),
      { ...PULLEY_ATTACK, delivery: 'thrown-hit-kill', bossImmune: true }
    ],
    itemAssets: () => [...ITEM_ASSET_PATHS],
    itemSpriteRects: () => ITEM_SPRITES.map(sprite => ({ ...sprite })),
    dropRates: () => ({ common: .64, rare: .25, epic: .09, legendary: .02, secretBonus: SECRET_DROP_CHANCE, pulleyHitKill: PULLEY_THROW_CHANCE }),
    starActive: () => Boolean(secretStarBuff()),
    applyItemEffect: (id, power = 1, duration = 1) => {
      const effect = ITEM_EFFECTS.find(candidate => candidate.id === id);
      return effect ? effect.apply(Math.max(0, Number(power) || 0), Math.max(0, Number(duration) || 0)) : null;
    },
    groundItems: () => cat.items.map(item => ({
      id: item.id, name: item.effect.name, rarity: item.rarity,
      x: Math.round(item.x * 10) / 10, y: Math.round(item.y * 10) / 10,
      life: Math.round(item.life * 10) / 10
    })),
    activeEffects: () => cat.activeBuffs.map(buff => ({
      id: buff.id, name: buff.name, life: Math.round(buff.life * 10) / 10,
      modifiers: { ...buff.modifiers }
    })),
    permanentEffects: () => ({
      damage: P.catPermanentGifts.damage,
      maxHp: P.catPermanentGifts.maxHp,
      crit: P.catPermanentGifts.crit
    }),
    snapshot: () => ({
      version: VERSION,
      x: Math.round(cat.x * 10) / 10,
      y: Math.round(cat.y * 10) / 10,
      mode: cat.mode,
      direction: DIRECTION_NAMES[cat.direction],
      directionIndex: cat.direction,
      target: cat.target ? { x: Math.round(cat.target.x), y: Math.round(cat.target.y) } : null,
      reason: cat.lastReason,
      phaseSeen: cat.phaseSeen,
      assetsReady: assetsReady(),
      combatAssetsReady: combatAssetsReady(),
      supportAssetsReady: supportAssetsReady(),
      pulleyAttackReady: pulleyAttackReady(),
      animationFrames: FRAME_COUNT,
      attackFrames: ATTACK_FRAME_COUNT,
      directionalSheets: walkSheets.length,
      decisions: cat.decisions,
      rescues: cat.rescues,
      attacks: cat.attackShotCount,
      distanceTravelled: Math.round(cat.distanceTravelled),
      collision: 'floor-polygon-and-furniture',
      grounding: { method: 'alpha-foot-anchor', footTargetY: FOOT_TARGET_Y, footRow: footRowFor() },
      combat: Boolean(P.catAttackEnabled),
      support: Boolean(P.catSupportEnabled),
      itemEffects: ITEM_EFFECTS.length,
      regularItemEffects: ITEM_EFFECTS.filter(effect => effect.rarity !== 'secret').length,
      secretDropChance: SECRET_DROP_CHANCE,
      pulleyThrowChance: PULLEY_THROW_CHANCE,
      pulleyThrows: cat.pulleyThrowCount,
      pulleyKills: cat.pulleyKillCount,
      activePulleys: cat.pulleyThrows.length,
      activeItems: cat.items.length,
      activeBuffs: cat.activeBuffs.length,
      permanentEffects: { ...P.catPermanentGifts },
      notices: cat.notices.map(notice => ({ rarity: notice.rarity, name: notice.name, summary: notice.summary })),
      futureAttackPrepared: combatAssetsReady()
    })
  });
})();
