/* Leitura visual das cartas comportamentais. As escolas de magia serão polidas separadamente. */
(() => {
  'use strict';

  const VERSION = '1.4.0-shield-follow-overlay';
  const profiles = Object.freeze({
    lightning: Object.freeze({ color: '#b8e8ff', icon: 'ϟ', label: 'TEMPESTADE ATIVA', detail: 'Selo azul no chão anuncia a queda do próximo raio; o impacto atinge apenas a área marcada.' }),
    virus: Object.freeze({ color: '#9dff94', icon: '☣', label: 'INFECÇÃO ATIVA', detail: 'Pilha digital verde aparece no inimigo infectado e pulsa até a infecção expirar.' }),
    fragmentation: Object.freeze({ color: '#ffd98b', icon: '✶', label: 'ESTILHAÇOS ARMADOS', detail: 'Cada eliminação lança fragmentos curtos; eles não criam uma segunda explosão ao matar.' }),
    shield: Object.freeze({ color: '#b9e2ff', icon: '◒', label: 'ESCUDO LUNAR PERMANENTE', detail: 'Cada losango é uma camada permanente. O arco ciano mostra a vida da camada ativa; todas retornam cheias na fase seguinte.' }),
    gravity: Object.freeze({ color: '#a77bff', icon: '◉', label: 'CAMPO VISÍVEL', detail: 'O círculo violeta no chão é a área que desacelera inimigos. Alvos afetados recebem marcas orbitais.' }),
    thorns: Object.freeze({ color: '#ff78bd', icon: '✹', label: 'ZONA DE ESPINHOS', detail: 'A coroa de espinhos mostra a distância em que inimigos sofrem dano contínuo.' }),
    chaos: Object.freeze({ color: '#e79bff', icon: '∞', label: 'ECO DO CAOS', detail: 'Quando uma magia consome mana, uma runa instável anuncia o eco mágico criado pela carta.' }),
    lastbreath: Object.freeze({ color: '#ffe29a', icon: '☾', label: 'MORTE NEGADA', detail: 'O crescente dourado indica que o efeito está pronto. Uma vez por fase, o golpe fatal deixa Himiko viva e detona uma grande explosão.' }),
    library: Object.freeze({ color: '#cf9cff', icon: '▣', label: 'ESCOLHA AMPLIADA', detail: 'A próxima seleção recebe mais uma opção, até o limite de oito cartas. Não cria um efeito durante o combate.' }),
    drone: Object.freeze({ color: '#5af3ff', icon: '◈', label: 'ALIADO INVOCADO', detail: 'Um pulso ciano destaca o novo drone. Dano e cadência acompanham os atributos atuais de Himiko.' }),
    cat_attack_unlock: Object.freeze({ color: '#ffd45c', icon: '♞', label: 'GARRAS LIBERADAS', detail: 'O gato agora para, mira e ataca criaturas com garras digitais.' }),
    cat_attack: Object.freeze({ color: '#ff88bd', icon: '爪', label: 'INSTINTO APRIMORADO', detail: 'As garras do gato causam mais dano e são usadas com maior frequência.' }),
    cat_support_unlock: Object.freeze({ color: '#ffd45c', icon: '♧', label: 'SUPORTE LIBERADO', detail: 'O gato passa a deixar itens no chão; a aura revela a raridade antes da coleta.' }),
    cat_support: Object.freeze({ color: '#79edc5', icon: '✿', label: 'BOLSA APRIMORADA', detail: 'Os itens do gato recebem efeitos mais potentes e permanecem ativos por mais tempo.' })
  });

  const stateFx = {
    time: 0,
    pending: null,
    acquisition: null,
    bursts: [],
    mana: P.mana,
    serial: 0
  };

  function profileFor(cardOrKey) {
    const key = typeof cardOrKey === 'string' ? cardOrKey : cardOrKey?.[3];
    return profiles[key] || null;
  }

  /* Todos os efeitos centrados na Himiko usam este ponto lógico. A hitbox de
     dano pode ser menor e ficar no corpo inferior sem deslocar a leitura dos
     círculos, auras e mensagens do personagem. */
  function effectPoint() {
    return globalThis.HimikoPlayerHitbox?.effectAnchor?.() || { x: P.x, y: P.y };
  }

  function gravityRadius() { return P.gravityAwake ? 190 : 125; }
  function thornRadius() { return P.r + 22; }
  function affectedByGravity(enemy) {
    return Boolean(P.gravity && enemy && !enemy.dead && Math.hypot(enemy.x - P.x, enemy.y - P.y) < gravityRadius());
  }

  function addBurst(type, data = {}) {
    const durations = { acquire: 2.35, shield: .65, lastbreath: 1.35, chaos: .9, thorns: .58 };
    const max = durations[type] || .75;
    const point = effectPoint();
    /* O HexShield é uma camada presa à Himiko: a explosão precisa continuar
       acompanhando-a mesmo se ela usar dash no instante em que o escudo cai. */
    stateFx.bursts.push({ type, life: max, max, x: point.x, y: point.y, followPlayer: type === 'shield', id: ++stateFx.serial, ...data });
  }

  function previewMarkup(card, awakened) {
    const profile = profileFor(card);
    if (!profile) return '';
    const title = awakened ? `DESPERTAR · ${profile.label}` : profile.label;
    return `<div class="card-effect-preview" data-effect="${card[3]}" style="--card-fx:${profile.color}"><div class="card-effect-orbit">${profile.icon}</div><div class="card-effect-copy"><strong>${title}</strong><span>${profile.detail}</span></div></div>`;
  }

  function decorateReward(card, awakened) {
    const markup = previewMarkup(card, awakened);
    if (!markup || O.innerHTML.includes('card-effect-preview')) return;
    const button = '<button class="btn"';
    O.innerHTML = O.innerHTML.includes(button)
      ? O.innerHTML.replace(button, markup + button)
      : O.innerHTML.replace(/<\/div>\s*$/, markup + '</div>');
  }

  function queueAcquisition(card, awakened) {
    const profile = profileFor(card);
    if (!profile) return;
    stateFx.pending = {
      key: card[3], name: card[0], icon: profile.icon, color: profile.color,
      label: awakened ? `DESPERTAR · ${profile.label}` : profile.label,
      awakened: Boolean(awakened), count: P.cards[card[0]] || 0
    };
  }

  function startPendingAcquisition() {
    if (!stateFx.pending || state !== 'play' || paused || P.bonus || O.style.display !== 'none') return;
    const isGlitch = P.awakeningKinds?.[stateFx.pending.key] === 'glitch';
    stateFx.acquisition = { ...stateFx.pending, label: isGlitch ? `GLITCH · ${stateFx.pending.label}` : stateFx.pending.label, life: 2.35, max: 2.35 };
    addBurst('acquire', stateFx.pending);
    stateFx.pending = null;
  }

  function updateBursts(dt) {
    stateFx.time += dt;
    startPendingAcquisition();
    if (stateFx.acquisition) {
      stateFx.acquisition.life -= dt;
      if (stateFx.acquisition.life <= 0) stateFx.acquisition = null;
    }
    for (const burst of stateFx.bursts) burst.life -= dt;
    stateFx.bursts = stateFx.bursts.filter(burst => burst.life > 0);
  }

  function drawBrokenArc(cx, cy, radius, start, color, alpha, width = 2) {
    x.globalAlpha = alpha;
    x.strokeStyle = color;
    x.lineWidth = width;
    x.beginPath();
    x.arc(cx, cy, radius, start, start + Math.PI * .43);
    x.stroke();
  }

  function drawGravityField() {
    if (!P.gravity || P.bonus || state !== 'play') return;
    const radius = gravityRadius();
    const t = stateFx.time;
    const point = effectPoint();
    const strength = Math.min(1, .34 + P.gravity * .7);
    x.save();
    x.globalCompositeOperation = 'lighter';
    x.globalAlpha = .045 + strength * .035;
    x.fillStyle = '#7d3cff';
    x.beginPath(); x.arc(point.x, point.y, radius, 0, Math.PI * 2); x.fill();
    x.globalAlpha = .34 + strength * .2;
    x.strokeStyle = '#a77bff'; x.lineWidth = P.gravityAwake ? 3 : 2;
    x.setLineDash(P.gravityAwake ? [10, 5, 2, 5] : [6, 7]);
    x.lineDashOffset = -t * 18;
    x.beginPath(); x.arc(point.x, point.y, radius, 0, Math.PI * 2); x.stroke();
    x.setLineDash([]);
    for (let ring = 0; ring < 3; ring++) {
      const rr = radius * (.32 + ring * .2);
      for (let part = 0; part < 4; part++) drawBrokenArc(point.x, point.y, rr, t * (ring % 2 ? -1.1 : 1.25) + part * Math.PI / 2, ring === 1 ? '#d5bdff' : '#895cff', .16 + ring * .055, 1.25);
    }
    if (P.gravityAwake) {
      x.globalAlpha = .62 + Math.sin(t * 5) * .12;
      x.fillStyle = '#170829';
      x.beginPath(); x.arc(point.x, point.y, 9 + Math.sin(t * 3) * 2, 0, Math.PI * 2); x.fill();
      x.strokeStyle = '#f0ddff'; x.lineWidth = 1;
      x.beginPath(); x.arc(point.x, point.y, 14, 0, Math.PI * 2); x.stroke();
    }
    for (const enemy of enemies) {
      if (!affectedByGravity(enemy)) continue;
      const angle = t * 3 + enemy.x * .013;
      x.globalAlpha = .62;
      x.strokeStyle = '#c9adff'; x.lineWidth = 1;
      x.beginPath(); x.arc(enemy.x, enemy.y, enemy.r + 5, angle, angle + Math.PI * 1.18); x.stroke();
      x.fillStyle = '#d8c8ff';
      for (let i = 0; i < 2; i++) {
        const a = angle + i * Math.PI;
        x.fillRect(enemy.x + Math.cos(a) * (enemy.r + 5) - 1, enemy.y + Math.sin(a) * (enemy.r + 5) - 1, 3, 3);
      }
      if (P.gravityAwake) {
        x.globalAlpha = .12;
        x.beginPath(); x.moveTo(enemy.x, enemy.y); x.lineTo(point.x, point.y); x.stroke();
      }
    }
    x.restore();
  }

  function drawThornField() {
    if (!P.thorns || P.bonus || state !== 'play') return;
    const t = stateFx.time, radius = thornRadius(), count = P.thornsAwake ? 16 : 12;
    const point = effectPoint();
    x.save(); x.translate(point.x, point.y); x.rotate(t * .2);
    x.globalCompositeOperation = 'lighter';
    x.strokeStyle = '#ff78bd'; x.lineWidth = P.thornsAwake ? 2 : 1;
    x.globalAlpha = .34; x.beginPath(); x.arc(0, 0, radius, 0, Math.PI * 2); x.stroke();
    for (let i = 0; i < count; i++) {
      const a = i * Math.PI * 2 / count, pulse = 3 + (i % 3) + Math.sin(t * 5 + i) * 1.5;
      x.save(); x.rotate(a); x.globalAlpha = .48 + (i % 2) * .16;
      x.fillStyle = i % 2 ? '#ffb0da' : '#ff5cae';
      x.beginPath(); x.moveTo(radius - 3, -2); x.lineTo(radius + pulse, 0); x.lineTo(radius - 3, 2); x.closePath(); x.fill(); x.restore();
    }
    x.restore();
    for (const enemy of enemies) {
      if (!(enemy.cardThornHit > 0)) continue;
      const hit = Math.min(1, enemy.cardThornHit / .14);
      x.save(); x.translate(enemy.x, enemy.y); x.rotate(-t * 1.4); x.globalCompositeOperation = 'lighter';
      x.fillStyle = '#ff78bd'; x.globalAlpha = .3 + hit * .65;
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4, rr = enemy.r + 5 + (1 - hit) * 9;
        x.save(); x.rotate(a); x.fillRect(rr, -1, 7 + hit * 4, 3); x.restore();
      }
      x.restore();
    }
  }

  // Defensive readiness stays in the inventory; only activation/break bursts
  // are drawn around Himiko. No permanent shield or Last Breath ornaments.

  /* Esta passagem é chamada pelo primeiro plano do personagem. Naquele ponto
     a transformação do canvas já está no espaço local da Himiko, permitindo
     que o HexShield fique por cima dela sem abandonar a posição ao se mover. */
  function drawAbovePlayer(origin = { x: P.x, y: P.y }) {
    const assets = globalThis.HimikoVfxAssets;
    if (!assets || P.bonus || state !== 'play') return false;
    let drawn = false;
    for (const burst of stateFx.bursts) {
      /* A animação HexShield só é acionada quando a integridade da camada
         chega a zero. Impactos absorvidos parcialmente ficam discretos. */
      if (burst.type !== 'shield' || !burst.broken) continue;
      const progress = 1 - burst.life / burst.max;
      const fade = Math.min(1, burst.life * 5.5);
      /* Quadros 10–19 são a metade de colapso da folha: a barreira começa
         íntegra e se desfaz, em vez de aparecer do nada antes de quebrar. */
      const frame = 10 + Math.min(9, Math.floor(progress * 10));
      const size = 96 + progress * 24;
      const point = burst.followPlayer ? effectPoint() : burst;
      x.save();
      x.globalCompositeOperation = 'lighter';
      /* Menos opaco que antes: a arte da Himiko continua nítida através da
         barreira, mas o efeito ainda é legível no momento da quebra. */
      drawn = assets.drawSheet('shieldBreak', frame, point.x - origin.x, point.y - origin.y - 6, size, size, fade * .42) || drawn;
      x.restore();
    }
    return drawn;
  }

  function drawBurst(burst) {
    const progress = 1 - burst.life / burst.max;
    const fade = Math.min(1, burst.life * 3.5);
    if (burst.type === 'lastbreath') {
      const radius = 18 + (burst.radius || 160) * Math.min(1, progress * 1.35);
      x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = fade * .22; x.fillStyle = '#ffe29a';
      x.beginPath(); x.arc(burst.x, burst.y, radius, 0, Math.PI * 2); x.fill();
      x.globalAlpha = fade; x.strokeStyle = '#fff4bd'; x.lineWidth = 5 - progress * 3;
      x.beginPath(); x.arc(burst.x, burst.y, radius, 0, Math.PI * 2); x.stroke();
      x.strokeStyle = '#ff8fca'; x.lineWidth = 2;
      x.beginPath(); x.arc(burst.x, burst.y, radius * .72, -progress * 5, Math.PI * 1.5 - progress * 5); x.stroke();
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6 + progress * 1.5, rr = radius * (.45 + (i % 3) * .14);
        x.fillStyle = i % 2 ? '#ffe29a' : '#ff8fca'; x.fillRect(burst.x + Math.cos(a) * rr - 2, burst.y + Math.sin(a) * rr - 2, 4, 4);
      }
      x.restore(); return;
    }
    if (burst.type === 'thorns') {
      const radius = 24 + progress * 92;
      x.save(); x.translate(burst.x, burst.y); x.rotate(progress * 1.8); x.globalCompositeOperation = 'lighter';
      x.globalAlpha = fade; x.fillStyle = '#ff78bd';
      for (let i = 0; i < 16; i++) {
        const a = i * Math.PI / 8;
        x.save(); x.rotate(a); x.beginPath(); x.moveTo(radius - 8, -3); x.lineTo(radius + 10, 0); x.lineTo(radius - 8, 3); x.closePath(); x.fill(); x.restore();
      }
      x.globalAlpha = fade * .55; x.strokeStyle = '#ffc2e3'; x.lineWidth = 2;
      x.beginPath(); x.arc(0, 0, radius - 4, 0, Math.PI * 2); x.stroke(); x.restore(); return;
    }
    if (burst.type === 'shield') return;
    if (burst.type === 'chaos') {
      x.save(); x.translate(burst.x, burst.y); x.rotate(progress * 5); x.globalCompositeOperation = 'lighter'; x.globalAlpha = fade;
      x.strokeStyle = '#e79bff'; x.lineWidth = 2; x.setLineDash([4, 3]);
      x.beginPath(); x.arc(0, 0, 24 + progress * 30, 0, Math.PI * 2); x.stroke(); x.setLineDash([]);
      x.fillStyle = '#fff'; x.font = '12px "Press Start 2P"'; x.textAlign = 'center'; x.fillText('∞', 0, 4); x.restore(); return;
    }
    if (burst.type === 'acquire') {
      const profile = profiles[burst.key]; if (!profile) return;
      x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = fade * .65; x.strokeStyle = profile.color; x.lineWidth = 3 - progress * 1.6;
      x.beginPath(); x.arc(burst.x, burst.y, 22 + progress * (burst.key === 'gravity' ? gravityRadius() : 62), 0, Math.PI * 2); x.stroke();
      x.restore();
    }
  }

  function drawAcquisitionBanner() {
    const card = stateFx.acquisition;
    if (!card || P.bonus || state !== 'play') return;
    const progress = 1 - card.life / card.max;
    const fade = Math.min(1, card.life * 3, progress * 7);
    const width = 430, top = enemies.some(enemy => enemy.boss) ? 122 : 88;
    x.save(); x.globalAlpha = fade; x.fillStyle = '#07050de8'; x.fillRect(W / 2 - width / 2, top, width, 43);
    x.strokeStyle = card.color; x.lineWidth = 2; x.strokeRect(W / 2 - width / 2, top, width, 43);
    x.fillStyle = card.color; x.font = '13px "Press Start 2P"'; x.textAlign = 'center'; x.fillText(`${card.icon} ${card.name}`, W / 2, top + 17);
    x.fillStyle = '#f4efff'; x.font = '6px "Press Start 2P"'; x.fillText(card.label, W / 2, top + 32); x.restore();
  }

  function drawWorld() {
    drawGravityField();
    drawThornField();
  }

  function drawOverlay() {
    if (P.bonus) return;
    for (const burst of stateFx.bursts) drawBurst(burst);
    drawAcquisitionBanner();
  }

  const cardVfxApplyBase = applyCard;
  applyCard = function (card, power, die) {
    const before = P.cards[card[0]] || 0;
    const result = cardVfxApplyBase(card, power, die);
    const acquired = (P.cards[card[0]] || 0) > before;
    if (acquired && profileFor(card)) {
      const awakened = (P.cards[card[0]] || 0) === 5;
      decorateReward(card, awakened);
      queueAcquisition(card, awakened);
    }
    return result;
  };

  const cardVfxHurtBase = hurt;
  hurt = function (damage) {
    const hp = P.hp, shield = P.shield, breath = Boolean(P.lastBreathUsed);
    const result = cardVfxHurtBase(damage);
    if (P.shield < shield) addBurst('shield');
    if (!breath && P.lastBreathUsed && P.hp > 0) {
      const power = typeof lastBreathStats === 'function' ? lastBreathStats() : { radius: 160 };
      addBurst('lastbreath', { radius: power.radius });
      if (typeof addPolishFx === 'function') { const point = effectPoint(); addPolishFx(point.x, point.y, '#ffe29a', 28, 'MORTE NEGADA'); }
      if (typeof screenFlash !== 'undefined') screenFlash = Math.max(screenFlash, .72);
      if (typeof screenShake !== 'undefined') screenShake = Math.max(screenShake, 8);
    }
    if (P.hp < hp && P.thornsAwake) addBurst('thorns', { key: 'thorns', color: '#ff78bd' });
    return result;
  };

  const cardVfxEnemyUpdateBase = updateEnemy;
  updateEnemy = function (enemy, dt) {
    enemy.cardThornHit = Math.max(0, (enemy.cardThornHit || 0) - dt);
    const hp = enemy.hp;
    const result = cardVfxEnemyUpdateBase(enemy, dt);
    if (P.thorns && enemy.hp < hp && Math.hypot(enemy.x - P.x, enemy.y - P.y) < enemy.r + P.r + 20) enemy.cardThornHit = .14;
    return result;
  };

  const cardVfxUpdateBase = update;
  update = function (dt) {
    const mana = P.mana;
    const result = cardVfxUpdateBase(dt);
    if (state === 'play' && !paused && !P.bonus && P.chaos && P.mana < mana - 4) addBurst('chaos');
    stateFx.mana = P.mana;
    if (!paused) updateBursts(dt);
    return result;
  };

  const cardVfxDrawBase = draw;
  draw = function () {
    cardVfxDrawBase();
    drawOverlay();
  };

  globalThis.HimikoCardVfx = Object.freeze({
    version: VERSION,
    profiles,
    drawWorld,
    drawOverlay,
    drawAbovePlayer,
    fieldRadius: key => key === 'gravity' ? gravityRadius() : key === 'thorns' ? thornRadius() : 0,
    affectedByGravity,
    previewMarkup,
    shieldImpact: ({ broken = 0, absorbed = 0 } = {}) => addBurst('shield', { broken: Boolean(broken), absorbed }),
    snapshot: () => ({
      version: VERSION,
      pending: stateFx.pending ? { ...stateFx.pending } : null,
      acquisition: stateFx.acquisition ? { ...stateFx.acquisition } : null,
      bursts: stateFx.bursts.map(burst => ({ type: burst.type, key: burst.key || '', life: burst.life, max: burst.max, followsPlayer: Boolean(burst.followPlayer) })),
      gravityRadius: gravityRadius(),
      gravityTargets: enemies.filter(affectedByGravity).length,
      lastBreathReady: Boolean(P.lastBreath && !P.lastBreathUsed),
      visibleShields: 0,
      shieldIntegrity: P.lunarShieldMaxHp > 0 ? Math.max(0, Math.min(1, P.lunarShieldHp / P.lunarShieldMaxHp)) : 0
    })
  });
})();
