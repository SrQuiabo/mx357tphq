/* Piloto autônomo local: joga com as mesmas regras da Himiko para observar
   curvas, escolhas e padrões de ameaça sem transformar a run em um cheat. */
(() => {
  'use strict';

  const VERSION = '1.5.0-contact-escape';
  const stateData = {
    active: false, target: null, orbit: 1, orbitClock: 0, cardPicks: 0,
    dodges: 0, mineEvades: 0, mineAvoiding: false, casts: 0, relics: 0,
    lastReason: 'desligado', lastPhase: 0, castWasReleased: false
  };

  const cardWeights = Object.freeze({
    damage: 10, shots: 11, projectile: 8, pierce: 8, crit: 7, echo: 7,
    lightning: 7, virus: 9, fragmentation: 7, drone: 8, size: 4,
    health: 6, armor: 6, shield: 7, leech: 6, lastbreath: 8, gravity: 5,
    thorns: 4, speed: 5, physical: 4, chaos: 5, library: 3,
    cat_attack_unlock: 4, cat_attack: 4, cat_support_unlock: 3, cat_support: 3
  });
  const threatWeights = Object.freeze({ boss: 22, threadlock: 18, ddos: 16, sniper: 15, tank: 11, sentinel: 9, assassin: 8, duelist: 6 });
  const relicWeights = Object.freeze({ 'ECO UMBRAL': 12, 'PRISMA DO SERAFIM': 10, 'COROA DE SANGUE': 8, 'AMPULHETA VAZIA': 7, 'ESTRELA DA RUÍNA': 6 });

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  function clearInput() {
    for (const name of ['w', 'a', 's', 'd', 'arrowup', 'arrowleft', 'arrowdown', 'arrowright']) key[name] = false;
    mouse.down = false;
  }

  function setDirection(dx, dy) {
    const length = Math.hypot(dx, dy) || 1;
    dx /= length; dy /= length;
    key.a = dx < -.22; key.d = dx > .22;
    key.w = dy < -.22; key.s = dy > .22;
    key.arrowleft = key.a; key.arrowright = key.d;
    key.arrowup = key.w; key.arrowdown = key.s;
  }

  function liveEnemies() {
    return enemies.filter(enemy => !enemy.dead && !enemy.entering && enemy.hp > 0);
  }

  function chooseTarget() {
    const candidates = liveEnemies();
    if (!candidates.length) return null;
    // A melee fighter must clear its immediate path before chasing a distant
    // sniper. Ranged classes retain their existing threat priorities.
    const score = enemy => {
      const d = distance(P, enemy);
      const threat = (threatWeights[enemy.type] || 5) + (enemy.boss ? 18 : 0);
      return P.magic === 2
        ? threat * .25 - Math.max(0, d - (enemy.r || 0)) / 10
        : threat + Math.max(0, 10 - d / 42);
    };
    return candidates.reduce((best, enemy) => {
      const value = score(enemy);
      const bestValue = best ? score(best) : -Infinity;
      return value > bestValue ? enemy : best;
    }, null);
  }

  function imminentProjectile() {
    let strongest = null, strongestScore = 0;
    for (const shot of enemyBullets) {
      const vx = shot.vx || 0, vy = shot.vy || 0, speedSq = vx * vx + vy * vy;
      if (speedSq < 1) continue;
      const relX = P.x - shot.x, relY = P.y - shot.y;
      const time = clamp((relX * vx + relY * vy) / speedSq, 0, .72);
      const nearX = shot.x + vx * time, nearY = shot.y + vy * time;
      const miss = Math.hypot(P.x - nearX, P.y - nearY);
      const radius = P.r + (shot.r || 4) + 17;
      const score = (radius - miss) / radius + (1 - time / .72) * .35;
      if (score > strongestScore) { strongest = { shot, time, miss, radius }; strongestScore = score; }
    }
    return strongestScore > .12 ? strongest : null;
  }

  /* Minas não são projéteis: o piloto precisa antecipar o raio de ativação
     em vez de tentar reagir quando já está dentro dele. A margem inclui uma
     fração do deslocamento máximo da Himiko para não "cortar" a zona segura
     em frames longos. */
  function imminentMine() {
    if (!Array.isArray(traps) || (P.inv || 0) > .12 || globalThis.HimikoDash?.active?.()) return null;
    let strongest = null, strongestScore = 0;
    const travelMargin = Math.max(54, (P.speed || 185) * .32);
    for (const mine of traps) {
      if (!mine || mine.life <= 0) continue;
      const dx = P.x - mine.x, dy = P.y - mine.y;
      const distanceToMine = Math.hypot(dx, dy) || 1;
      const arm = Math.max(0, mine.arm || 0);
      const triggerRadius = (P.r || 15) + (mine.r || 10);
      const safetyRadius = triggerRadius + travelMargin + (mine.bossTrap ? 20 : 8);
      if (distanceToMine > safetyRadius) continue;
      /* Minas prestes a armar e armadilhas de chefe recebem prioridade. */
      const urgency = arm <= .8 ? 1.2 : .45;
      const score = urgency * (safetyRadius / distanceToMine);
      if (score > strongestScore) {
        strongest = { mine, dx, dy, distance: distanceToMine, arm, triggerRadius, safetyRadius };
        strongestScore = score;
      }
    }
    return strongest;
  }

  function steer(target) {
    const danger = imminentProjectile();
    const mine = imminentMine();
    let dx = 0, dy = 0;
    if (target) {
      const ex = target.x - P.x, ey = target.y - P.y, d = Math.hypot(ex, ey) || 1;
      const wanted = preferredRange(target);
      const melee = P.magic === 2;
      const radial = clamp((d - wanted) / (melee ? 30 : 90), -.82, .82);
      const orbit = melee && d > wanted + 12 ? .12 : .58;
      dx += ex / d * radial; dy += ey / d * radial;
      dx += -ey / d * orbit * stateData.orbit; dy += ex / d * orbit * stateData.orbit;
    }
    if (mine) {
      const awayX = mine.dx / mine.distance, awayY = mine.dy / mine.distance;
      const urgency = mine.distance < mine.safetyRadius * .62 || mine.arm <= .15 ? 5.8 : 4.1;
      dx += awayX * urgency; dy += awayY * urgency;
      /* Sai em diagonal quando estiver perto: evita alternar esquerda/direita
         encostado na borda da zona de detonação. */
      dx += -awayY * 1.15 * stateData.orbit;
      dy += awayX * 1.15 * stateData.orbit;
      if (!stateData.mineAvoiding) stateData.mineEvades++;
      stateData.mineAvoiding = true;
    } else {
      stateData.mineAvoiding = false;
    }
    if (danger) {
      const ex = P.x - danger.shot.x, ey = P.y - danger.shot.y, d = Math.hypot(ex, ey) || 1;
      dx += ex / d * 2.6; dy += ey / d * 2.6;
      /* Nunca gasta o dash atravessando uma mina: só desvia de tiro se a rota
         estiver livre. */
    }
    /* Mantém uma borda de segurança antes da colisão da arena. */
    if (P.x < 92) dx += 1.4; if (P.x > W - 92) dx -= 1.4;
    if (P.y < 112) dy += 1.4; if (P.y > H - 74) dy -= 1.4;
    if (P.magic === 2 && target) {
      const route = meleeRoute(target, dx, dy);
      dx = route.x; dy = route.y;
    }
    setDirection(dx, dy);
    // Decide direction BEFORE the dash reads input; count accepted impulses.
    const contactThreat = P.magic === 2 && (P.inv || 0) <= .08 && liveEnemies().some(e => {
      const d=distance(P,e)||1, directionLength=Math.hypot(dx,dy)||1;
      const retreat=((P.x-e.x)*dx+(P.y-e.y)*dy)/(d*directionLength);
      return retreat>.65 && (e.touch||0)<=.12 && d<(P.r||15)+(e.r||15)+8+Math.max(0,e.spd||0)*.10;
    });
    if (!mine && ((danger && danger.time < .22) || contactThreat) && P.magic !== 3 && globalThis.HimikoDash?.start?.()) stateData.dodges++;
    return { projectile: Boolean(danger), mine: Boolean(mine) };
  }

  // Evaluate the actual eight keyboard directions, including their swept path.
  // This replaces the melee pilot's push/pull against a mine's outer margin.
  // No teleport, collision bypass or changes to the player's combat rules.
  function meleeRoute(target, intendedX, intendedY) {
    const travel = Math.max(12, (P.speed || 185) * .24);
    const wanted = preferredRange(target);
    const nearMines = traps.filter(m => m && m.life > 0 && distance(P, m) < travel + (P.r || 15) + (m.r || 10) + 70);
    const nearEnemies = liveEnemies().filter(e => distance(P, e) < travel + (P.r || 15) + (e.r || 15) + 35);
    const segmentDistance = (x, y, obstacle) => {
      const lengthSq = x*x + y*y;
      const t = lengthSq ? clamp(((obstacle.x-P.x)*x+(obstacle.y-P.y)*y)/lengthSq,0,1) : 0;
      return Math.hypot(P.x+x*t-obstacle.x,P.y+y*t-obstacle.y);
    };
    let best = {x:0,y:0}, bestScore = -Infinity;
    for (const [ix,iy] of [[0,0],[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]) {
      const norm = Math.hypot(ix,iy) || 1, x=ix/norm, y=iy/norm;
      const end={x:P.x+x*travel,y:P.y+y*travel};
      let score=-Math.abs(distance(end,target)-wanted);
      // Stable detour side; random orbit flips must not reverse a mine detour.
      const ex=target.x-P.x, ey=target.y-P.y, td=Math.hypot(ex,ey)||1;
      score+=(-ey*x+ex*y)/td*3;
      if (!nearMines.length) score+=(x*intendedX+y*intendedY)*2;
      for (const m of nearMines) {
        const safe=(P.r||15)+(m.r||10)+16+(m.bossTrap?8:0);
        const clearance=segmentDistance(x*travel,y*travel,m);
        score-=Math.max(0,safe-clearance)*40;
        if(distance(P,m)<safe) score+=(distance(end,m)-distance(P,m))*45;
      }
      for (const e of nearEnemies) {
        const safe=(P.r||15)+(e.r||15)+8;
        score-=Math.max(0,safe-segmentDistance(x*travel,y*travel,e))*12;
        if(distance(P,e)<safe)score+=(distance(end,e)-distance(P,e))*15;
      }
      for(const shot of enemyBullets){
        const rx=shot.x-P.x,ry=shot.y-P.y;
        const vx=(shot.vx||0)-x*travel/.24,vy=(shot.vy||0)-y*travel/.24;
        const speedSq=vx*vx+vy*vy;
        const t=speedSq?clamp(-(rx*vx+ry*vy)/speedSq,0,.24):0;
        const miss=Math.hypot(rx+vx*t,ry+vy*t);
        score-=Math.max(0,(P.r||15)+(shot.r||4)+10-miss)*20;
      }
      if(end.x<92||end.x>W-92||end.y<112||end.y>H-74)score-=150;
      if(score>bestScore){bestScore=score;best={x,y};}
    }
    return best;
  }

  function preferredRange(target) {
    if (P.magic === 2) {
      const reach=(76+Math.max(0,(P.shots||1)-1)*6)*Math.sqrt(Math.max(.35,P.size||1));
      // The cut tests radius + enemy.r, not just the cut radius. Large enemies
      // can be struck from farther away without walking into their contact box.
      return Math.max(36,reach*.82+Math.max(0,target?.r||0)-4);
    }
    if (P.magic === 5) return 245;
    if (P.magic === 3) return 185;
    return target?.boss ? 205 : target?.type === 'tank' ? 170 : 150;
  }

  function magicCost() {
    return typeof classMagicCost === 'function' ? classMagicCost() : 25;
  }

  function castWhenUseful(target, danger) {
    if (!target || P.magicCooldown > 0 || P.mana < magicCost() || P.threadSuppressed > 0) return false;
    const nearby = liveEnemies().filter(enemy => distance(P, enemy) < 190).length;
    const emergency = P.hp / Math.max(1, P.maxHp) < .52 || Boolean(danger);
    const useful = P.magic === 3 ? emergency || nearby >= 2 : P.magic === 2 ? distance(P, target) < 245 : P.magic === 4 ? nearby >= 2 || target.boss : P.magic === 5 ? Boolean(target) : distance(P,target)<440;
    if (!useful) return false;
    const manaBefore = P.mana;
    cast();
    if (P.mana < manaBefore) { stateData.casts++; return true; }
    return false;
  }

  function cardScore(card) {
    const keyName = card?.[3], copies = P.cards[card?.[0]] || 0;
    let score = cardWeights[keyName] || 2;
    const healthRatio = P.hp / Math.max(1, P.maxHp);
    if (healthRatio < .42 && ['health', 'armor', 'shield', 'leech', 'lastbreath'].includes(keyName)) score += 18;
    if (P.drones.length < 2 && keyName === 'drone') score += 7;
    if (P.drones.length >= 4 && keyName === 'drone') score += 4;
    if (copies >= 5 && !globalThis.specialCardKeys?.has?.(keyName)) score *= .72;
    if (typeof classAffinity === 'function') score *= classAffinity(card) || 1;
    return score;
  }

  function chooseCardForBot() {
    if (!offers.length) return false;
    const chosenCard = offers.reduce((best, card) => cardScore(card) > cardScore(best) ? card : best, offers[0]);
    const special = typeof specialCardKeys !== 'undefined' && specialCardKeys.has(chosenCard[3]);
    const die = special ? 0 : 1 + Math.floor(Math.random() * 20);
    const priorAspect = typeof chosenAspect === 'undefined' ? null : chosenAspect;
    if (typeof cardAspects !== 'undefined') chosenAspect = cardAspects.pure;
    applyCard(chosenCard, special ? 1 : multiplier(die), die);
    if (typeof chosenAspect !== 'undefined') chosenAspect = priorAspect;
    globalThis.HimikoCardPresentation?.activatePendingAwakening?.();
    stateData.cardPicks++;
    stateData.lastReason = `carta: ${chosenCard[0]}`;
    /* afterCard preserva bônus, chefes e eventos da run. */
    if (state === 'cards') afterCard();
    return true;
  }

  function chooseRelicForBot() {
    if (P.bossRewardShownPhase !== phase || P.bossRelicTakenPhase === phase) return false;
    const matches = [...String(O.innerHTML).matchAll(/takeRelic\((\d+)\)/g)].map(match => +match[1]);
    if (!matches.length) { relicChoice(); return true; }
    const best = matches.reduce((chosenIndex, index) => {
      const candidate = relics[index], current = relics[chosenIndex];
      const candidateScore = (relicWeights[candidate[0]] || 0) + (candidate[0] === 'COROA DE SANGUE' && P.hp / P.maxHp < .55 ? 14 : 0);
      const currentScore = (relicWeights[current[0]] || 0) + (current[0] === 'COROA DE SANGUE' && P.hp / P.maxHp < .55 ? 14 : 0);
      return candidateScore > currentScore ? index : chosenIndex;
    }, matches[0]);
    takeRelic(best);
    stateData.relics++;
    stateData.lastReason = `relíquia: ${relics[best][0]}`;
    return true;
  }

  function resolvePanels() {
    if (state === 'cards') return chooseCardForBot();
    if (P.bossRewardShownPhase === phase && P.bossRelicTakenPhase !== phase) return chooseRelicForBot();
    const panel = String(O.textContent || '');
    if (state === 'bonusResult' && typeof leaveBonus === 'function') { leaveBonus(); return true; }
    if (panel.includes('EVENTO DA FASE') && typeof eventTake === 'function') {
      eventTake(P.hp / Math.max(1, P.maxHp) < .72 ? 'bless' : 'curse');
      stateData.lastReason = 'evento resolvido';
      return true;
    }
    return false;
  }

  function bonusTarget() {
    const drop = typeof bonusCardDrops !== 'undefined' && bonusCardDrops.find(entry => !entry.collected);
    if (drop) return drop;
    if (typeof bonusCrystals === 'undefined') return null;
    return bonusCrystals.filter(slime => !slime.dead && !slime.captured).sort((a, b) => distance(P, a) - distance(P, b))[0] || null;
  }

  function playBonus() {
    const target = bonusTarget();
    mouse.down = false;
    if (!target) { clearInput(); return; }
    setDirection(target.x - P.x, target.y - P.y);
    stateData.lastReason = 'capturando slime';
  }

  function playCombat(dt) {
    stateData.orbitClock -= dt;
    if (stateData.orbitClock <= 0) { stateData.orbitClock = 1.1 + Math.random() * 1.3; stateData.orbit *= -1; }
    const target = chooseTarget();
    stateData.target = target;
    if (!target) { clearInput(); return; }
    mouse.x = target.x; mouse.y = target.y; mouse.down = true;
    const danger = steer(target);
    castWhenUseful(target, danger.projectile || danger.mine);
    stateData.lastReason = danger.mine ? 'evitando mina' : danger.projectile ? 'desviando projétil' : `caçando ${target.type}`;
  }

  function finalDuelLocked() {
    const duel = globalThis.HimikoFinalDuel?.snapshot?.();
    return Boolean(duel?.captcha || duel?.tetris);
  }

  function tick(dt = 0) {
    if (!stateData.active) return false;
    // Animated spells spend mana later, on release, not when cast() is called.
    const released=Boolean(P.himikoV3CastReleased);
    if(released&&!stateData.castWasReleased)stateData.casts++;
    stateData.castWasReleased=released;
    if (state === 'dead' || state === 'dying') { disable('run encerrada'); return false; }
    if (resolvePanels()) return true;
    if (paused || state !== 'play') return false;
    if (finalDuelLocked()) { clearInput(); stateData.lastReason = 'minijogo final aguarda jogador'; return false; }
    if (P.bonus) playBonus(); else playCombat(Math.max(0, dt) || .016);
    stateData.lastPhase = phase;
    return true;
  }

  function enable() {
    stateData.active = true;
    stateData.castWasReleased=Boolean(P.himikoV3CastReleased);
    stateData.lastReason = 'inicializando';
    notice = 'PILOTO DE PLAYTEST · ATIVO';
    globalThis.HimikoFeedback?.player?.('PILOTO AUTO', '#8dffbd', { key: 'autopilot-on', icon: '◉', life: 1.1 });
    return true;
  }

  function disable(reason = 'desligado') {
    stateData.active = false;
    clearInput();
    stateData.lastReason = reason;
    notice = `PILOTO DE PLAYTEST · ${reason.toUpperCase()}`;
    return false;
  }

  function toggle() { return stateData.active ? disable() : enable(); }

  const baseUpdate = update;
  update = function (dt) {
    const result = baseUpdate(dt);
    tick(dt);
    return result;
  };

  window.addEventListener('keydown', event => {
    if (!event.shiftKey || event.key.toLowerCase() !== 'p') return;
    event.preventDefault(); event.stopImmediatePropagation(); toggle();
  }, true);

  globalThis.HimikoAutopilot = Object.freeze({
    version: VERSION, enable, disable, toggle, active: () => stateData.active,
    tick, preferredRange, snapshot: () => ({ active: stateData.active, phase, target: stateData.target?.type || null, cardPicks: stateData.cardPicks, dodges: stateData.dodges, mineEvades: stateData.mineEvades, casts: stateData.casts, relics: stateData.relics, reason: stateData.lastReason, hotkey: 'SHIFT+P', rules: 'sem bônus de dano, mana, dash ou D20' })
  });
})();
