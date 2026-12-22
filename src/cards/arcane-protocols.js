/*
 * Protocolos ofensivos de alto impacto.
 *
 * Fragmentação é especial e fecha em cinco cópias. Raios e Vírus são comuns
 * e continuam escalando: os dois usam dano atual de Himiko, mas possuem
 * intervalos, duração e limites de pilha que impedem uma cascata infinita.
 */
(() => {
  'use strict';

  const VERSION = '1.3.0-class-protocols';
  const cardCount = key => cards.find(card => card[3] === key) ? (P.cards[cards.find(card => card[3] === key)[0]] || 0) : 0;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const clock = () => performance.now() / 1000;

  function fragmentationSpec() {
    const copies = Math.min(5, cardCount('fragmentation'));
    return {
      copies,
      shards: copies ? copies + 1 : 0,
      damageRatio: copies ? .075 + copies * .025 : 0,
      bounce: Boolean(P.fragmentationAwake)
    };
  }

  function lightningInterval() {
    const copies = cardCount('lightning');
    return Math.max(.95, 2.7 / Math.sqrt(1 + Math.max(0, copies - 1) * .22));
  }

  function lightningDamageRatio() {
    return .65 + Math.max(0, P.lightningPower || 0) + (P.lightningAwake ? .12 : 0);
  }

  function virusStackCap() {
    const copies = cardCount('virus');
    return 10 + Math.min(10, Math.floor(Math.max(0, copies - 1) / 2)) + (P.virusAwake ? 4 : 0);
  }

  function virusDuration() {
    return 3.25 + Math.min(1.2, cardCount('virus') * .08);
  }

  function inspectableNumber(value, decimals = 1) {
    const rounded = Math.round(value * (10 ** decimals)) / (10 ** decimals);
    return String(Number.isInteger(rounded) ? rounded : rounded.toFixed(decimals)).replace('.', ',');
  }

  /* O estado é aplicado depois da lógica básica da carta. Assim as camadas
     de D20, aspecto e sintonia de classe já chegaram no multiplicador. */
  const protocolApplyCard = applyCard;
  applyCard = function (card, multiplier, die) {
    const result = protocolApplyCard(card, multiplier, die);
    const key = card?.[3];
    const aspectPower = typeof chosenAspect === 'object' ? (chosenAspect.mult || 1) : 1;
    const classPower = globalThis.HimikoClasses?.affinity?.(card) || 1;
    const finalPower = Math.max(0, multiplier || 1) * aspectPower * classPower;
    if (key === 'lightning') {
      P.lightningPower = Math.max(0, (P.lightningPower || 0) + .12 * finalPower);
      P.lightningClock = Math.min(Number.isFinite(P.lightningClock) ? P.lightningClock : 1.05, 1.05);
    }
    if (key === 'virus') P.virusPower = Math.max(0, (P.virusPower || 0) + .012 * finalPower);
    if (key === 'fragmentation') P.fragmentationCopies = fragmentationSpec().copies;
    return result;
  };

  const protocolCardTotal = cardTotal;
  cardTotal = function (card) {
    const key = card?.[3];
    if (key === 'fragmentation') {
      const spec = fragmentationSpec();
      return `NÚCLEO ${spec.copies}/5 · ${spec.shards} ESTILHAÇOS · ${Math.round(spec.damageRatio * 100)}% DO DANO${spec.bounce ? ' · RICOCHETE ATIVO' : ''}`;
    }
    if (key === 'lightning') {
      const copies = cardCount('lightning');
      return `CÓPIAS ${copies}${copies >= 5 ? ' · DESPERTA' : '/5'} · RAIO ${Math.round(lightningDamageRatio() * 100)}% · ${inspectableNumber(lightningInterval(), 2)}s`;
    }
    if (key === 'virus') {
      const copies = cardCount('virus');
      return `CÓPIAS ${copies}${copies >= 5 ? ' · DESPERTA' : '/5'} · VÍRUS ${inspectableNumber((P.virusPower || 0) * 100, 1)}%/PULSO · ATÉ ${virusStackCap()} PILHAS`;
    }
    return protocolCardTotal(card);
  };

  function cardEffectArrays() {
    if (!Array.isArray(P.lightningStrikes)) P.lightningStrikes = [];
    if (!Array.isArray(P.fragmentShards)) P.fragmentShards = [];
  }

  function validStrikePoint(px, py) {
    const point = { x: px, y: py, r: 5 };
    if (globalThis.HimikoLivingRoom?.containsFloorPoint && !HimikoLivingRoom.containsFloorPoint(px, py, 0)) return false;
    if (typeof wall === 'function' && wall(point)) return false;
    return Math.hypot(px - P.x, py - P.y) > 58;
  }

  function randomStrikePoint() {
    for (let attempt = 0; attempt < 28; attempt++) {
      const px = 26 + Math.random() * (W - 52), py = 82 + Math.random() * (H - 106);
      if (validStrikePoint(px, py)) return { x: px, y: py };
    }
    return { x: clamp(P.x + (P.x < W / 2 ? 110 : -110), 28, W - 28), y: clamp(P.y + 84, 84, H - 30) };
  }

  function lightningTargetPoint() {
    const target = enemies.filter(enemy => !enemy.dead && !enemy.angelShield)
      .sort((a, b) => (b.boss - a.boss) || (b.r - a.r) || (Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y)))[0];
    if (!target) return randomStrikePoint();
    const speed = Math.max(120, P.projSpeed || 430);
    const distance = Math.hypot(target.x - P.x, target.y - P.y);
    const lead = Math.min(.42, distance / speed * .7);
    const point = { x: target.x + (target.vx || 0) * lead, y: target.y + (target.vy || 0) * lead };
    if (validStrikePoint(point.x, point.y)) return { x: clamp(point.x, 26, W - 26), y: clamp(point.y, 82, H - 30) };
    return { x: clamp(target.x, 26, W - 26), y: clamp(target.y, 82, H - 30) };
  }

  function queueLightning(point, damage, radius, delay = .56, secondary = false, glitchEcho = false) {
    cardEffectArrays();
    P.lightningStrikes.push({ x: point.x, y: point.y, damage, radius, delay, maxDelay: delay, secondary, glitchEcho, hit: false });
  }

  function emitLightningCycle() {
    if (!(P.lightningPower > 0) || P.bonus || !enemies.some(enemy => !enemy.dead)) return;
    const damage = Math.max(1, P.damage * lightningDamageRatio());
    const point = lightningTargetPoint();
    queueLightning(point, damage, 52, .34);
    P.lightningOrdinal = (P.lightningOrdinal || 0) + 1;
    /* O despertar melhora leitura e cobertura, não transforma uma queda em
       uma bomba global. As quedas secundárias têm dano reduzido. */
    if (P.lightningAwake && P.lightningOrdinal % 3 === 0) {
      for (const side of [-1, 1]) {
        const drift = { x: clamp(point.x + side * (44 + Math.random() * 22), 24, W - 24), y: clamp(point.y + (Math.random() - .5) * 78, 78, H - 24) };
        queueLightning(drift, damage * .36, 30, .69, true);
      }
    }
  }

  function applyVirusStack(enemy, amount) {
    if (!(P.virusPower > 0) || !enemy || enemy.dead || enemy.rootkitDying) return;
    const now = clock(), sustained = amount < Math.max(.75, P.damage * .18);
    if (sustained && now < (enemy.virusSustainGate || 0)) return;
    if (sustained) enemy.virusSustainGate = now + .42;
    enemy.virusStacks = Math.min(virusStackCap(), Math.max(0, (enemy.virusStacks || 0) + 1));
    enemy.virusTime = virusDuration();
    enemy.virusTick = Math.min(Number.isFinite(enemy.virusTick) ? enemy.virusTick : .34, .34);
    enemy.virusPulse = 1;
  }

  /* Cada inimigo recebe um observador de vida depois de terminar o spawn.
     Isso captura projéteis, drones, Mecha, magia, dano físico, gato e efeitos
     despertados no mesmo protocolo, sem duplicar cada sistema de combate. */
  function instrumentEnemy(enemy) {
    if (!enemy || enemy.cardProtocolsInstrumented) return enemy;
    let hp = Number(enemy.hp) || 0;
    Object.defineProperty(enemy, 'hp', {
      configurable: true,
      enumerable: true,
      get: () => hp,
      set: value => {
        const next = Number(value);
        if (!Number.isFinite(next)) return;
        const loss = hp - next;
        hp = next;
        if (loss > .0001 && enemy.cardProtocolsArmed && !enemy.cardProtocolsInternal && !enemy.dead) applyVirusStack(enemy, loss);
      }
    });
    enemy.cardProtocolsInstrumented = true;
    enemy.cardProtocolsArmed = false;
    return enemy;
  }

  const protocolEnemyFactory = makeEnemy;
  makeEnemy = function (type, boss = false, mini = false) {
    return instrumentEnemy(protocolEnemyFactory(type, boss, mini));
  };

  function dealDamage(enemy, damage, source = 'direct') {
    if (!enemy || enemy.dead || !(damage > 0)) return false;
    if (source === 'virus') globalThis.HimikoDamageNumbers?.markVirusDamage?.(enemy, damage);
    enemy.hp -= damage;
    globalThis.HimikoClassSynergies?.onProtocolDamage?.(source, damage, enemy);
    enemy.hit = Math.max(enemy.hit || 0, .12);
    if (enemy.hp <= 0) {
      if (source === 'fragment') enemy.fragmentationNoChain = true;
      kill(enemy);
      return true;
    }
    return false;
  }

  function impactLightning(strike) {
    if (strike.hit) return;
    strike.hit = true;
    for (const enemy of enemies) {
      if (enemy.dead || Math.hypot(enemy.x - strike.x, enemy.y - strike.y) > strike.radius + enemy.r) continue;
      dealDamage(enemy, strike.damage * (enemy.boss ? .72 : 1), 'lightning');
    }
    if (P.glitchModes?.lightning && !strike.glitchEcho) {
      const radius = strike.radius * 1.25;
      enemyBullets = enemyBullets.filter(shot => Math.hypot(shot.x - strike.x, shot.y - strike.y) > radius + shot.r);
      queueLightning({ x: clamp(strike.x + (Math.random() - .5) * 34, 24, W - 24), y: clamp(strike.y + (Math.random() - .5) * 34, 74, H - 24) }, strike.damage * .42, strike.radius * .7, .28, true, true);
    }
    particles.push({ x: strike.x, y: strike.y, r: 10 + strike.radius * .25, life: .28, ring: true, c: strike.secondary ? '#8baaff' : '#d7f1ff' });
    sfx('spell');
  }

  function advanceLightning(dt) {
    cardEffectArrays();
    if (P.lightningPower > 0) {
      P.lightningClock = (Number.isFinite(P.lightningClock) ? P.lightningClock : 1.05) - dt;
      if (P.lightningClock <= 0) {
        emitLightningCycle();
        P.lightningClock += lightningInterval();
      }
    }
    for (const strike of P.lightningStrikes) {
      strike.delay -= dt;
      if (strike.delay <= 0) impactLightning(strike);
    }
    P.lightningStrikes = P.lightningStrikes.filter(strike => strike.delay > -.12);
  }

  function advanceVirus(dt) {
    if (!(P.virusPower > 0)) return;
    for (const enemy of enemies) {
      if (enemy.dead || !(enemy.virusStacks > 0)) continue;
      enemy.virusTime -= dt;
      enemy.virusPulse = Math.max(0, (enemy.virusPulse || 0) - dt * 3.4);
      enemy.virusGlitchCooldown = Math.max(0, (enemy.virusGlitchCooldown || 0) - dt);
      if (enemy.virusTime <= 0) { enemy.virusStacks = 0; continue; }
      enemy.virusTick = (enemy.virusTick || .55) - dt;
      if (enemy.virusTick > 0) continue;
      enemy.virusTick += .55;
      const damage = Math.max(.25, P.damage * P.virusPower * enemy.virusStacks * (enemy.boss ? .72 : 1));
      enemy.cardProtocolsInternal = true;
      try { dealDamage(enemy, damage, 'virus'); }
      finally { enemy.cardProtocolsInternal = false; }
      enemy.virusPulse = 1;
      if (P.glitchModes?.virus && enemy.virusStacks >= 8 && (enemy.virusGlitchCooldown || 0) <= 0) {
        enemy.virusGlitchCooldown = 1.1;
        const next = enemies.filter(other => !other.dead && other !== enemy && Math.hypot(other.x - enemy.x, other.y - enemy.y) < 118).sort((a, b) => Math.hypot(a.x - enemy.x, a.y - enemy.y) - Math.hypot(b.x - enemy.x, b.y - enemy.y))[0];
        if (next) {
          next.virusStacks = Math.max(next.virusStacks || 0, Math.ceil(enemy.virusStacks * .5));
          next.virusTime = virusDuration(); next.virusTick = .22; next.virusPulse = 1;
        }
        enemyBullets = enemyBullets.filter(shot => Math.hypot(shot.x - enemy.x, shot.y - enemy.y) > enemy.r + 28);
      }
      if (P.virusAwake && enemy.virusStacks >= 8) enemy.virusSlow = .18;
    }
  }

  function emitFragmentation(enemy) {
    const spec = fragmentationSpec();
    if (!spec.copies || enemy.boss || enemy.fragmentationNoChain || P.bonus) return;
    cardEffectArrays();
    const start = Math.random() * Math.PI * 2;
    for (let index = 0; index < spec.shards; index++) {
      const angle = start + index * Math.PI * 2 / spec.shards + (Math.random() - .5) * .16;
      const speed = 168 + Math.random() * 42;
      P.fragmentShards.push({ x: enemy.x, y: enemy.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, damage: Math.max(1, P.damage * spec.damageRatio), radius: 4, life: .82, hitEnemies: new Set(), bounces: spec.bounce ? 1 : 0 });
    }
    particles.push({ x: enemy.x, y: enemy.y, r: 8, life: .3, ring: true, c: '#ffd98b', vfx: 'burst', vfxMax: .3 });
  }

  const protocolKill = kill;
  kill = function (enemy) {
    const alive = Boolean(enemy && !enemy.dead);
    const result = protocolKill(enemy);
    if (alive && enemy.dead) emitFragmentation(enemy);
    return result;
  };

  function advanceShards(dt) {
    cardEffectArrays();
    for (const shard of P.fragmentShards) {
      shard.life -= dt;
      shard.x += shard.vx * dt;
      shard.y += shard.vy * dt;
      if (shard.life <= 0 || (typeof wall === 'function' && wall({ x: shard.x, y: shard.y, r: shard.radius }))) { shard.dead = true; continue; }
      for (const enemy of enemies) {
        if (enemy.dead || shard.hitEnemies.has(enemy) || Math.hypot(enemy.x - shard.x, enemy.y - shard.y) >= enemy.r + shard.radius) continue;
        shard.hitEnemies.add(enemy);
        dealDamage(enemy, shard.damage, 'fragment');
        if (shard.bounces > 0) {
          shard.bounces--;
          const target = enemies.filter(other => !other.dead && other !== enemy && !shard.hitEnemies.has(other)).sort((a, b) => Math.hypot(a.x - shard.x, a.y - shard.y) - Math.hypot(b.x - shard.x, b.y - shard.y))[0];
          if (target) {
            const angle = Math.atan2(target.y - shard.y, target.x - shard.x), speed = Math.hypot(shard.vx, shard.vy) * .9;
            shard.vx = Math.cos(angle) * speed; shard.vy = Math.sin(angle) * speed;
          } else shard.dead = true;
        } else shard.dead = true;
        break;
      }
    }
    P.fragmentShards = P.fragmentShards.filter(shard => !shard.dead && shard.life > 0);
  }

  const protocolEnemyTurn = updateEnemy;
  updateEnemy = function (enemy, dt) {
    instrumentEnemy(enemy);
    const originalSpeed = enemy.spd;
    if (enemy.virusSlow > 0) {
      enemy.virusSlow = Math.max(0, enemy.virusSlow - dt);
      enemy.spd *= .82;
    }
    const result = protocolEnemyTurn(enemy, dt);
    enemy.spd = originalSpeed;
    enemy.cardProtocolsArmed = true;
    return result;
  };

  const protocolSpawnWave = spawnWave;
  spawnWave = function () {
    P.lightningStrikes = [];
    P.fragmentShards = [];
    return protocolSpawnWave();
  };

  const protocolUpdate = update;
  update = function (dt) {
    const result = protocolUpdate(dt);
    if (state !== 'play' || paused || P.bonus) return result;
    advanceLightning(dt);
    advanceVirus(dt);
    advanceShards(dt);
    enemies = enemies.filter(enemy => !enemy.dead);
    if (!enemies.length && state === 'play') levelCard();
    return result;
  };

  function drawLightningStrike(strike) {
    const progress = clamp(1 - strike.delay / strike.maxDelay, 0, 1);
    x.save();
    x.globalCompositeOperation = 'lighter';
    x.globalAlpha = .18 + progress * .46;
    x.fillStyle = strike.secondary ? '#8baaff' : '#aeeaff';
    x.beginPath(); x.arc(strike.x, strike.y, strike.radius * (.34 + progress * .66), 0, Math.PI * 2); x.fill();
    x.globalAlpha = .78;
    x.strokeStyle = strike.secondary ? '#bfc6ff' : '#e3fbff';
    x.lineWidth = strike.secondary ? 1.5 : 2;
    x.setLineDash([4, 4]);
    x.beginPath(); x.arc(strike.x, strike.y, strike.radius * (.36 + progress * .64), 0, Math.PI * 2); x.stroke(); x.setLineDash([]);
    if (progress > .84 && !strike.hit) {
      x.globalAlpha = (progress - .84) * 6;
      x.strokeStyle = '#ffffff'; x.lineWidth = 3;
      x.beginPath(); x.moveTo(strike.x, 62); x.lineTo(strike.x + (Math.random() - .5) * 5, strike.y); x.stroke();
    }
    /* O raio usa a faísca ciano do Effects Pack como camada de leitura. O
       círculo procedural continua sendo o telegraph, então o asset só entra
       quando a área já está marcada e nunca esconde a personagem. */
    const assets = globalThis.HimikoVfxAssets;
    if (assets && progress > .08) {
      x.globalCompositeOperation = 'lighter';
      assets.drawSequence('lightning', Math.min(2, Math.floor(progress * 3)), strike.x, strike.y, strike.radius * 2.15, strike.radius * 2.15, .28 + progress * .32);
    }
    x.restore();
  }

  function drawVirus(enemy) {
    if (!(enemy.virusStacks > 0) || enemy.dead) return;
    const pulse = clamp(enemy.virusPulse || 0, 0, 1), radius = enemy.r + 5 + pulse * 4;
    x.save();
    x.globalCompositeOperation = 'lighter';
    x.globalAlpha = .26 + pulse * .3;
    x.strokeStyle = '#96ff9b'; x.lineWidth = 1.3;
    x.beginPath(); x.arc(enemy.x, enemy.y, radius, -Math.PI / 2, Math.PI * 1.45); x.stroke();
    x.globalAlpha = .9; x.fillStyle = '#d9ffd4'; x.font = '5px "Press Start 2P"'; x.textAlign = 'center';
    x.fillText(`☣${enemy.virusStacks}`, enemy.x, enemy.y - enemy.r - 9);
    x.restore();
  }

  function drawShard(shard) {
    const angle = Math.atan2(shard.vy, shard.vx), flicker = .64 + Math.sin((shard.life + shard.x) * 24) * .2;
    x.save(); x.translate(shard.x, shard.y); x.rotate(angle); x.globalCompositeOperation = 'lighter';
    x.globalAlpha = flicker; x.fillStyle = '#7e4dff'; x.beginPath(); x.moveTo(7, 0); x.lineTo(-4, -3); x.lineTo(-1, 0); x.lineTo(-4, 3); x.closePath(); x.fill();
    x.fillStyle = '#ffe9ab'; x.fillRect(-1, -1, 5, 2); x.restore();
  }

  function drawWorld() {
    if (P.bonus || state !== 'play') return;
    cardEffectArrays();
    for (const strike of P.lightningStrikes) drawLightningStrike(strike);
    for (const shard of P.fragmentShards) drawShard(shard);
    for (const enemy of enemies) drawVirus(enemy);
  }

  globalThis.HimikoNewCards = Object.freeze({
    version: VERSION,
    drawWorld,
    fragmentation: fragmentationSpec,
    lightning: () => ({ copies: cardCount('lightning'), interval: lightningInterval(), damageRatio: lightningDamageRatio(), awakened: Boolean(P.lightningAwake) }),
    virus: () => ({ copies: cardCount('virus'), power: P.virusPower || 0, cap: virusStackCap(), awakened: Boolean(P.virusAwake) }),
    snapshot: () => ({ shards: (P.fragmentShards || []).length, strikes: (P.lightningStrikes || []).length, lightning: cardCount('lightning'), virus: cardCount('virus'), fragmentation: fragmentationSpec().copies })
  });
})();
