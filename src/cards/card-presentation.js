/* Cartas: prévia antes da escolha, D20 automático e uma confirmação do resultado. */
(() => {
  'use strict';

  const VERSION = '2.14.0-quick-rewards';
  const specialFamily = Object.freeze({ name: 'ESPECIAL', color: '#ffd45c', keys: ['library', 'lastbreath', 'chaos', 'leech', 'fragmentation', 'cat_attack_unlock', 'cat_support_unlock'] });
  let pendingAwakening = null;
  let specialClaimed = false;
  let rewardStage = 'closed';
  let lastGain = '';
  const families = Object.freeze({
    arcane: Object.freeze({ name: 'ARCANO', color: '#b58aff', keys: ['damage', 'echo', 'gravity', 'chaos', 'lightning', 'virus'] }),
    arsenal: Object.freeze({ name: 'ARSENAL', color: '#ff79bb', keys: ['shots', 'pierce', 'crit', 'projectile', 'size'] }),
    defense: Object.freeze({ name: 'DEFESA', color: '#7ddcff', keys: ['health', 'leech', 'armor', 'shield', 'lastbreath'] }),
    mobility: Object.freeze({ name: 'MOBILIDADE', color: '#72ffb2', keys: ['speed'] }),
    physical: Object.freeze({ name: 'CORPO A CORPO', color: '#ffad6b', keys: ['thorns', 'physical'] }),
    risk: Object.freeze({ name: 'RISCO', color: '#ff5d78', keys: ['curse'] }),
    fate: Object.freeze({ name: 'DESTINO', color: '#ffe29a', keys: ['library'] }),
    seraph: Object.freeze({ name: 'SERAFIM', color: '#5af3ff', keys: ['drone'] }),
    familiar: Object.freeze({ name: 'FAMILIAR', color: '#ff9bcf', keys: ['cat_attack', 'cat_support'] })
  });

  const copy = Object.freeze({
    damage: Object.freeze({ effect: 'Tiros causam mais dano.', d20: 'O dado aumenta o dano.' }),
    lightning: Object.freeze({ effect: 'Raios caem na arena.', d20: 'O dado aumenta o dano dos raios.' }),
    health: Object.freeze({ effect: 'Mais vida e cura agora.', d20: 'O dado aumenta a vida recebida.' }),
    shots: Object.freeze({ effect: '+1 tiro. Chance de rajada extra.', d20: 'O dado melhora a rajada.' }),
    echo: Object.freeze({ effect: 'Alguns tiros se repetem.', d20: 'O dado aumenta a chance.' }),
    pierce: Object.freeze({ effect: '+1 perfuração.', d20: 'O dado melhora o dano contra blindados.' }),
    speed: Object.freeze({ effect: 'Você se move mais rápido.', d20: 'O dado aumenta a velocidade.' }),
    crit: Object.freeze({ effect: 'Mais chance de crítico.', d20: 'O dado aumenta a chance.' }),
    projectile: Object.freeze({ effect: 'Você atira mais rápido.', d20: 'O dado aumenta a cadência.' }),
    leech: Object.freeze({ effect: 'Ao abater, cura 1% da vida. Mínimo 1.', special: 'Pode chegar a 5% por abate.' }),
    fragmentation: Object.freeze({ effect: 'Abates deixam estilhaços explosivos.', special: 'Até 5 cópias.' }),
    armor: Object.freeze({ effect: 'Você recebe menos dano.', d20: 'O dado aumenta a defesa.' }),
    shield: Object.freeze({ effect: 'Ganha escudos a cada fase.', d20: 'O dado fortalece cada escudo.' }),
    gravity: Object.freeze({ effect: 'Cria um campo que desacelera inimigos.', d20: 'O dado fortalece o campo.' }),
    thorns: Object.freeze({ effect: 'Fere inimigos próximos.', d20: 'O dado aumenta o dano.' }),
    size: Object.freeze({ effect: 'Tiros ficam maiores.', d20: 'O dado aumenta o tamanho.' }),
    curse: Object.freeze({ effect: 'Mais dano, menos vida.', d20: 'O dado aumenta o dano.' }),
    chaos: Object.freeze({ effect: 'A magia pode soltar outro efeito.', special: 'Cópias deixam o efeito mais forte.' }),
    virus: Object.freeze({ effect: 'Todo dano infecta inimigos.', d20: 'O dado aumenta a infecção.' }),
    lastbreath: Object.freeze({ effect: 'Você não morre uma vez por fase.', special: 'Cópias deixam o retorno mais forte.' }),
    library: Object.freeze({ effect: '+1 carta para escolher. −4 de vida.', special: 'Máximo de 8 escolhas.' }),
    physical: Object.freeze({ effect: 'Mais dano de contato.', d20: 'O dado aumenta o dano.' }),
    drone: Object.freeze({ effect: 'Ganha um drone. 5 viram Mecha.', d20: 'O dado fortalece o drone.' }),
    cat_attack_unlock: Object.freeze({ effect: 'O gato passa a atacar.', special: 'Libera cartas de ataque do gato.' }),
    cat_attack: Object.freeze({ effect: 'O gato ataca mais forte e rápido.', d20: 'O dado fortalece o gato.' }),
    cat_support_unlock: Object.freeze({ effect: 'O gato passa a jogar itens.', special: 'Libera cartas de suporte do gato.' }),
    cat_support: Object.freeze({ effect: 'Itens do gato ficam melhores.', d20: 'O dado aumenta o efeito e a duração.' })
  });

  function isSpecial(cardOrKey) {
    const key = typeof cardOrKey === 'string' ? cardOrKey : cardOrKey?.[3];
    return specialCardKeys.has(key);
  }

  function familyFor(cardOrKey) {
    const key = typeof cardOrKey === 'string' ? cardOrKey : cardOrKey?.[3];
    if (isSpecial(key)) return specialFamily;
    return Object.entries(families).find(([, family]) => family.keys.includes(key))?.[1] || families.arcane;
  }

  function copyFor(cardOrKey) {
    const key = typeof cardOrKey === 'string' ? cardOrKey : cardOrKey?.[3];
    return copy[key] || { effect: 'Aprimora Himiko.', d20: 'Multiplica a potência do efeito.' };
  }

  function number(value, decimals = 1) {
    const rounded = Math.round(value * (10 ** decimals)) / (10 ** decimals);
    return String(Number.isInteger(rounded) ? rounded : rounded.toFixed(decimals)).replace('.', ',');
  }
  function signed(value, suffix = '', decimals = 1) { return `${value >= 0 ? '+' : '−'}${number(Math.abs(value), decimals)}${suffix}`; }
  function percent(value, decimals = 1) { return signed(value * 100, '%', decimals); }

  function aspectFor(card) { return offerAspects.get(cards.indexOf(card)) || cardAspects.pure; }
  function classAffinity(card) { return globalThis.HimikoClasses?.affinity?.(card) || 1; }
  function classSynergy(card) { return globalThis.HimikoClassSynergies?.cardRule?.(card) || null; }
  function finalPower(baseMultiplier, aspect = chosenAspect || cardAspects.pure, card = chosen) { return baseMultiplier * classAffinity(card) * (aspect?.mult || 1); }
  function libraryCost(die) { return typeof libraryLifeCost === 'function' ? libraryLifeCost(die) : die >= 20 ? 0 : die >= 18 ? 2 : die >= 15 ? 3 : die >= 10 ? 4 : die >= 5 ? 5 : 6; }

  function projectedGain(card, baseMultiplier, die, aspect = chosenAspect || cardAspects.pure) {
    const classProjection = globalThis.HimikoClassArchetypes?.projectedGain?.(card, baseMultiplier, die, aspect);
    if (classProjection) return classProjection;
    const affinity = classAffinity(card), effectiveBase = baseMultiplier * affinity, power = finalPower(baseMultiplier, aspect, card), key = card[3];
    const gains = {
      damage: () => `${signed(power + effectiveBase * phase * .006)} de dano`,
      lightning: () => `${signed(.12 * power * 100, ' p.p.')} do dano de Himiko por queda`,
      health: () => `${signed(9 * power)} de vida máxima e cura`,
      shots: () => `+1 projétil e ${signed(.009 * power * 100, ' p.p.')} de rajada adicional`,
      echo: () => `${signed(.025 * power * 100, ' p.p.')} de chance de eco`,
      pierce: () => `+1 perfuração e ${signed(.0175 * power * 100, ' p.p.')} de ignorar blindagem`,
      speed: () => `${signed(.05 * power * 100, '%')} de velocidade`,
      crit: () => `${signed(.03 * power * 100, ' p.p.')} de chance crítica`,
      projectile: () => `${number((1-Math.max(1,P.fire*(1-.03*power))/Math.max(1,P.fire))*100)}% menos intervalo entre disparos`,
      leech: () => '+1 p.p. de cura da vida máxima por abate',
      fragmentation: () => '+1 estilhaço e +2,5 p.p. de dano por estilhaço',
      armor: () => `${signed(.5 * power)} de armadura`,
      shield: () => `+1 camada permanente e ${signed(.015 * power * 100, '%')} de vida em todas as camadas`,
      gravity: () => `${signed(.05 * power * 100, ' p.p.')} de força gravitacional`,
      thorns: () => `${signed(1.5 * power)} de dano por segundo`,
      size: () => `${signed(.075 * power * 100, '%')} de tamanho`,
      curse: () => `${signed(1.2 * effectiveBase * (1 + phase * .005))} de dano e −1,5 de vida máxima`,
      chaos: () => '+1 de potência do eco',
      virus: () => `${signed(.012 * power * 100, ' p.p.')} do dano de Himiko por pilha e pulso`,
      lastbreath: () => '+1 de potência para cura, explosão, alcance e invencibilidade',
      library: () => '+1 opção e −4 de vida máxima',
      physical: () => `${signed(2.5 * power + effectiveBase * phase * .009)} de dano de contato`,
      drone: () => `+1 drone fixo com ${signed(.05 * power * 100, '%')} de dano e velocidade de projétil`,
      cat_attack_unlock: () => 'combate do gato liberado permanentemente',
      cat_attack: () => `${signed(.035 * power * 100, ' p.p.')} do dano de Himiko e ${signed(.0225 * power * 100, '%')} de velocidade de ataque`,
      cat_support_unlock: () => 'drops do gato e 20 efeitos aleatórios liberados permanentemente',
      cat_support: () => `${signed(.04 * power * 100, '%')} de potência e ${signed(.035 * power * 100, '%')} de duração dos itens`
    };
    return (gains[key] || (() => `potência final ×${number(power, 2)}`))();
  }

  function diceMath(card, die, baseMultiplier, aspect = chosenAspect || cardAspects.pure) {
    if (isSpecial(card)) return 'Efeito fixo. Não usa D20.';
    if (card[3] === 'library') return `D20 ${die} · custa ${libraryCost(die)} de vida máxima.`;
    return `D20 ${die} · força ×${number(finalPower(baseMultiplier, aspect, card), 2)}.`;
  }

  function offerPreview(card) {
    const special = isSpecial(card), aspect = special ? cardAspects.pure : aspectFor(card);
    const cost = aspect === cardAspects.voracious ? Math.min(Math.max(0, P.maxHp - 30), Math.max(4, Math.ceil(P.maxHp * .04))) : 0;
    return `<span class="card-preview"><b>${special ? 'GANHO FIXO · SEM D20' : 'GANHO BASE · ANTES DO D20'}</b><span>${projectedGain(card, 1, 1, aspect)}</span>${cost ? `<strong class="card-preview-cost">VORAZ: −${number(cost)} de vida máxima ao pegar</strong>` : ''}${!special ? `<small>D20 multiplica a força: ×${number(multiplier(Math.min(20, 1 + (P.diceBonus || 0))))} a ×${number(multiplier(20))}.${P.diceBonus ? ` Bônus atual: +${P.diceBonus}.` : ''}</small>` : ''}</span>`;
  }

  function setFastRewards(enabled) {
    globalThis.HimikoSettings?.set?.('fastRewards', enabled);
    if (state === 'cards' && rewardStage === 'offers') {
      showCards();
      O.querySelector?.('.reward-pace input')?.focus?.();
    }
  }

  function paceMarkup() {
    return `<div class="reward-pace"><label><input type="checkbox" ${globalThis.HimikoSettings?.get?.().fastRewards ? 'checked' : ''} onchange="HimikoCardPresentation.setFastRewards(this.checked)"> MODO RÁPIDO</label><span>D20 curto. Rerrolar, arriscar e despertar continuam sob seu controle.</span></div>`;
  }

  function cardMarkup(card) {
    const index = cards.indexOf(card), family = familyFor(card), text = copyFor(card), count = P.cards[card[0]] || 0,
      awake = count >= 5, special = isSpecial(card), aspect = aspectFor(card), trama = cardTramaEntry(card), school = schoolInfo(), compact = offers.length > 4,
      classRule = globalThis.HimikoClassArchetypes?.cardRule?.(card), synergy = classSynergy(card), effectText = classRule?.effectText || text.effect;
    const uniqueSpecial = ['cat_attack_unlock', 'cat_support_unlock'].includes(card[3]);
    const countLabel = awake ? `DESPERTA ×${count}` : special ? (uniqueSpecial ? 'ÚNICA' : `${count}/5`) : `${count}/5`;
    const tags = [
      special ? '<span class="card-tag special-rarity">ESPECIAL</span>' : '',
      classRule ? `<span class="card-tag class-conversion" style="color:${school.color}">BÔNUS DE CLASSE</span>` : '',
      synergy ? `<span class="card-tag class-synergy" style="color:${school.color}">COMBO: ${synergy.label}</span>` : '',
      !special && trama ? `<span class="card-tag" style="color:${trama[1].color}">${tramaStatus(card)}</span>` : ''
    ].filter(Boolean).join('');
    return `<button class="card card-readable himiko-card${compact ? ' card-compact' : ''}${special ? ' card-special' : ''}" style="--card-color:${family.color}" onclick="chooseCard(${index})"><div class="card-topline"><span class="card-family">${family.name}</span><span class="owned">${countLabel}</span></div><div class="card-identity"><div class="card-emblem"><div class="icon">${card[1]}</div></div><h2>${card[0]}</h2></div><p class="card-primary">${effectText}</p>${offerPreview(card)}<div class="card-tags">${tags}</div><span class="card-choice-hint">${count === 4 ? '5ª CÓPIA · REVELA O DESPERTAR' : special ? 'ESCOLHER CARTA' : 'ESCOLHER E ROLAR'}</span></button>`;
  }

  showCards = function () {
    cancelFateRoll();
    rewardStage = 'offers';
    const school = schoolInfo(), mastery = globalThis.HimikoClassMastery?.hudText?.() || '';
    O.style.display = 'flex';
    O.innerHTML = `<div class="panel card-offer-panel"><div class="card-offer-head"><div><span class="card-offer-kicker">FASE ${phase}</span><h1>ESCOLHA UMA CARTA</h1><span class="class-mastery-status" style="color:${school.color}">${mastery}</span></div><div class="card-offer-status"><b>${school.name}</b><br>${school.primary}</div></div>${paceMarkup()}<div class="shop"><button class="btn" onclick="healShop()">CURAR · 8</button><button class="btn" onclick="rerollOffers()">TROCAR · 10</button><button class="btn" onclick="buyReroll()">DADO NOVO · 12</button><button class="btn" onclick="buyFate()">DADO +2 · 14</button></div><div class="cards card-protocol-grid">${offers.map(cardMarkup).join('')}</div></div>`;
  };

  chooseCard = function (index) {
    if (state !== 'cards' || rewardStage !== 'offers' || !cards[index]) return false;
    chosen = cards[index]; chosenAspect = isSpecial(chosen) ? cardAspects.pure : aspectFor(chosen); specialClaimed = false; sfx('card');
    const family = familyFor(chosen), text = copyFor(chosen);
    if (isSpecial(chosen)) {
      rewardStage = 'special';
      O.innerHTML = `<div class="panel card-roll-panel special-card-panel" style="--card-color:${family.color}"><p class="sub">✦ CARTA ESPECIAL ✦</p><div class="special-card-sigil"><span>${chosen[1]}</span></div><h2>${chosen[0]}</h2><div class="card-roll-summary"><p class="card-primary">${text.effect}</p><p class="card-special-copy">${text.special}</p>${offerPreview(chosen)}</div><button class="btn special-card-accept" onclick="HimikoCardPresentation.takeSpecial()">PEGAR E CONTINUAR</button></div>`;
      return true;
    }
    rewardStage = 'ready';
    rollD20();
    return true;
  };

  function beginRoll() {
    if (!['ready', 'result'].includes(rewardStage)) return false;
    rewardStage = 'rolling'; rolled = null;
    const family = familyFor(chosen);
    O.innerHTML = `<div class="panel card-roll-panel dice-ritual-panel" style="--card-color:${family.color}"><h2>${chosen[1]} ${chosen[0]}</h2><div id="die" class="die">?</div><p class="sub" role="status">ROLANDO D20…</p></div>`;
    return true;
  }

  function takeSpecial() {
    if (state !== 'cards' || rewardStage !== 'special' || !chosen || !isSpecial(chosen) || specialClaimed) return false;
    specialClaimed = true;
    globalThis.HimikoFragmentShop?.endSelection?.();
    chosenAspect = cardAspects.pure;
    applyCard(chosen, 1, 0);
    finishReward();
    return true;
  }

  function finishReward() {
    // Executado depois de toda a cadeia applyCard: o quinto dado já está
    // registrado e os sistemas de companheiros, tramas e Glitch concluíram.
    if (pendingAwakening) { revealAwakening(); return; }
    const message = `${chosen[0]} · ${lastGain}`;
    continueAfterCard();
    if (state === 'play') {
      notice = message;
      setTimeout(() => { if (notice === message) notice = ''; }, 4000);
    }
  }

  const presentationAcceptBase = acceptDice;
  acceptDice = function () {
    if (state !== 'cards' || rewardStage !== 'result' || !Number.isInteger(rolled) || rolled < 1 || rolled > 20) return false;
    rewardStage = 'applied';
    globalThis.HimikoFragmentShop?.endSelection?.();
    presentationAcceptBase();
    finishReward();
    return true;
  };

  showDiceResult = function () {
    if (state !== 'cards' || !chosen || isSpecial(chosen) || !['ready','rolling','result'].includes(rewardStage)) return false;
    cancelFateRoll();
    rewardStage = 'result';
    const tier = diceTier(rolled), next = diceNextThreshold(rolled), cost = Math.max(4, Math.ceil(P.maxHp * .04)),
      canCorrupt = rolled < 20 && P.fateCorruptUsedPhase !== phase && P.maxHp - cost >= 30, family = familyFor(chosen),
      acceptedDie = P.libraryAwake && P.libraryFate ? Math.max(10, rolled) : rolled,
      baseMultiplier = multiplier(acceptedDie), text = copyFor(chosen), classRule = globalThis.HimikoClassArchetypes?.cardRule?.(chosen), synergy = classSynergy(chosen), effectText = classRule?.effectText || text.effect;
    O.innerHTML = `<div class="panel card-roll-panel card-decision-panel" style="--card-color:${family.color}"><p class="sub" style="color:${family.color}">${chosen[1]} ${chosen[0]}</p><div class="dice-decision-body"><div class="card-roll-summary"><p class="card-primary">${effectText}</p><p class="card-d20-copy">${diceMath(chosen, acceptedDie, baseMultiplier)}${acceptedDie !== rolled ? " · LIVRO DO DESTINO: mínimo 10 ao pegar." : ""}<br><br><span style="color:#fff">VOCÊ GANHA: ${projectedGain(chosen, baseMultiplier, acceptedDie)}</span>${chosenAspect === cardAspects.voracious ? `<br><strong class="card-preview-cost">VORAZ: −${number(Math.min(Math.max(0, P.maxHp - 30), cost))} de vida máxima ao pegar</strong>` : ""}</p>${synergy ? `<span class="card-meta class-synergy-copy" style="color:${schoolInfo().color}">COMBO: ${synergy.label}</span>` : ''}</div><div class="reward-die"><div class="die" style="color:${tier[1]};border-color:${family.color}">${rolled}</div><p class="reward" style="color:${tier[1]}">${tier[0]}</p></div></div><div class="reward-decisions"><button class="btn" onclick="acceptDice()">${(P.cards[chosen[0]] || 0) === 4 ? 'PEGAR E REVELAR DESPERTAR' : 'PEGAR E CONTINUAR'}</button>${P.rerolls ? ` <button class="btn" onclick="rerollDice()">ROLAR DE NOVO (${P.rerolls})</button>` : ''}${canCorrupt ? ` <button class="btn" onclick="corruptFate()">ARRISCAR → D20 ${next} [−${cost} VIDA MÁX.]</button>` : ''}</div></div>`;
  };

  function stats() {
    const catStats = globalThis.HimikoCat?.combatStats?.() || {};
    return {
      damage: P.damage, hp: P.hp, maxHp: P.maxHp, maxMana: P.maxMana, spellAmp: P.classSpellAmp || 1, shots: P.shots, volley: P.volleyFortune || 0, echo: P.echo || 0,
      lightning: P.lightningPower || 0, lightningCopies: P.cards['RAIOS DE DADOS'] || 0,
      pierce: P.pierce, armorPierce: P.armorPierce || 0, speed: P.speed, crit: P.crit || 0, fire: P.fire,
      leech: P.leech || 0, armor: P.armor || 0, shield: P.shield || 0, shieldCapacity: P.lunarShieldCapacity || 0,
      shieldPower: P.lunarShieldPower || 0, shieldHp: P.lunarShieldHp || 0, shieldMaxHp: P.lunarShieldMaxHp || 0,
      gravity: P.gravity || 0, thorns: P.thorns || 0, size: P.size || 1, curse: P.cursePower || 0,
      chaos: P.chaos || 0, breath: P.lastBreathPower || 0, library: P.library || 0, physical: P.physical,
      virus: P.virusPower || 0, virusCopies: P.cards['VÍRUS RECURSIVO'] || 0, fragmentationCopies: P.cards['FRAGMENTAÇÃO'] || 0,
      drones: P.drones.length, robot: Boolean(P.robot), robotPower: P.robot?.power || 0, robotHaste: P.robot?.haste || 0,
      catAttackEnabled: Boolean(P.catAttackEnabled), catAttackScale: catStats.damageScale || 0, catAttackInterval: catStats.interval || 0,
      catSupportEnabled: Boolean(P.catSupportEnabled), catItemPower: catStats.itemPowerScale || 1, catItemDuration: catStats.itemDurationScale || 1
    };
  }

  function actualGain(card, before, after) {
    const classGain = globalThis.HimikoClassArchetypes?.actualGain?.(card, before, after);
    if (classGain) return classGain;
    const key = card[3], descriptions = {
      damage: () => `${signed(after.damage - before.damage)} de dano`,
      lightning: () => `${signed((after.lightning - before.lightning) * 100, ' p.p.')} do dano de Himiko por queda · cadência de tempestade aprimorada`,
      health: () => `${signed(after.maxHp - before.maxHp)} de vida máxima · ${signed(after.hp - before.hp)} de vida atual`,
      shots: () => `${signed(after.shots - before.shots, ' projétil')} · ${signed((after.volley - before.volley) * 100, ' p.p.')} de rajada extra`,
      echo: () => `${signed((after.echo - before.echo) * 100, ' p.p.')} de chance de eco`,
      pierce: () => `${signed(after.pierce - before.pierce)} perfuração · ${signed((after.armorPierce - before.armorPierce) * 100, ' p.p.')} ignora blindagem`,
      speed: () => `${percent(after.speed / Math.max(1, before.speed) - 1)} de velocidade`,
      crit: () => `${signed((after.crit - before.crit) * 100, ' p.p.')} de chance crítica`,
      projectile: () => `${number((1 - after.fire / Math.max(1, before.fire))*100)}% menos intervalo entre disparos`,
      leech: () => `${signed((after.leech - before.leech) * 100, ' p.p.')} de cura da vida máxima por abate`,
      fragmentation: () => `${signed(after.fragmentationCopies - before.fragmentationCopies, ' cópia')} · ${after.fragmentationCopies + 1} estilhaços de ${number(7.5 + after.fragmentationCopies * 2.5)}% do dano atual`,
      armor: () => `${signed(after.armor - before.armor)} de armadura`,
      shield: () => `${signed(after.shieldCapacity - before.shieldCapacity)} camada permanente · ${signed((after.shieldPower - before.shieldPower) * 100, '%')} de vida por camada`,
      gravity: () => `${signed((after.gravity - before.gravity) * 100, ' p.p.')} de força gravitacional`,
      thorns: () => `${signed(after.thorns - before.thorns)} de dano por segundo`,
      size: () => `${signed((after.size - before.size) * 100, '%')} de tamanho`,
      curse: () => `${signed(after.damage - before.damage)} de dano · ${signed(after.maxHp - before.maxHp)} de vida máxima`,
      chaos: () => `${signed(after.chaos - before.chaos)} de potência do eco`,
      virus: () => `${signed((after.virus - before.virus) * 100, ' p.p.')} do dano de Himiko por pilha e pulso`,
      lastbreath: () => `${signed(after.breath - before.breath)} de potência para os quatro efeitos`,
      library: () => `${signed(after.library - before.library)} opção · ${signed(after.maxHp - before.maxHp)} de vida máxima`,
      physical: () => `${signed(after.physical - before.physical)} de dano de contato`,
      drone: () => after.robot && !before.robot ? 'Fusão concluída: Mecha Serafim criado' : before.robot ? `${signed(after.robotPower - before.robotPower)} poder e ${signed(after.robotHaste - before.robotHaste)} velocidade do Mecha` : `${signed(after.drones - before.drones)} drone invocado`,
      cat_attack_unlock: () => after.catAttackEnabled && !before.catAttackEnabled ? 'Combate liberado · Treino Felino agora pode aparecer' : 'Combate do gato já estava ativo',
      cat_attack: () => `${signed((after.catAttackScale - before.catAttackScale) * 100, ' p.p.')} do dano de Himiko · intervalo ${number(after.catAttackInterval, 2)}s`,
      cat_support_unlock: () => after.catSupportEnabled && !before.catSupportEnabled ? 'Drops liberados · Bolsa Encantada agora pode aparecer' : 'Suporte do gato já estava ativo',
      cat_support: () => `${signed((after.catItemPower - before.catItemPower) * 100, '%')} de potência · ${signed((after.catItemDuration - before.catItemDuration) * 100, '%')} de duração`
    };
    return (descriptions[key] || (() => 'Efeito aplicado'))();
  }

  function decorateApplied(card, die, baseMultiplier, before, after) {
    const family = familyFor(card), gain = actualGain(card, before, after), math = diceMath(card, die, baseMultiplier), total = cardTotal(card), synergy = classSynergy(card);
    rewardStage = 'applied'; lastGain = gain;
    const block = `<span class="card-result-confirmed" style="--card-color:${family.color}"><strong>${card[0]}</strong>${gain}${synergy ? `<span class="card-result-synergy" style="color:${schoolInfo().color}">COMBO: ${synergy.label}</span>` : ''}<span class="card-result-die">${math}</span><span class="card-result-total">TOTAL: ${total}</span></span>`;
    const awakened = Boolean(pendingAwakening && pendingAwakening.card === card);
    if (awakened) {
      O.innerHTML = `<div class="panel card-result-panel awakening-pending" style="--card-color:${family.color}"><p class="sub">5ª CÓPIA</p>${block}<button class="btn card-continue" onclick="HimikoCardPresentation.revealAwakening()">VER DESPERTAR</button></div>`;
      O.style.display = 'flex';
      return;
    }
    if (isSpecial(card)) {
      O.innerHTML = `<div class="panel card-result-panel special-card-panel" style="--card-color:${family.color}"><p class="sub">✦ CARTA ESPECIAL ✦</p>${block}<button class="btn card-continue" onclick="HimikoCardPresentation.continueAfterCard()">CONTINUAR</button></div>`;
      O.style.display = 'flex';
      return;
    }
    const match = O.innerHTML.match(/<p class="reward">([\s\S]*?)<\/p>/);
    if (!match) return;
    if (!match[1].includes('EFEITO:')) {
      O.innerHTML = O.innerHTML.replace('<p class="reward">', block + '<p class="reward">');
    } else {
      const totalEnd = match[1].indexOf('</span>'), extras = totalEnd >= 0 ? match[1].slice(totalEnd + 7) : '';
      O.innerHTML = O.innerHTML.replace(match[0], `<p class="reward">${block}${extras}</p>`);
    }
    O.innerHTML = O.innerHTML.replace('<div class="panel', '<div class="panel card-result-panel');
    O.innerHTML = O.innerHTML.replace(/<button class="btn" onclick="afterCard\(\)">[^<]*<\/button>/, '<button class="btn card-continue" onclick="HimikoCardPresentation.continueAfterCard()">CONTINUAR</button>');
    O.style.display = 'flex';
  }

  function takePendingAwakening() {
    if (!pendingAwakening) return null;
    const pending = pendingAwakening;
    pendingAwakening = null;
    return pending;
  }

  /* O modo desenvolvedor pode aplicar várias cartas sem abrir o fluxo de
     escolha. Ele usa este caminho silencioso para ativar o despertar/glitch
     que normalmente seria revelado pelo botão da interface. */
  function activatePendingAwakening() {
    const pending = takePendingAwakening();
    if (!pending) return null;
    pending.activate();
    return pending.card || null;
  }

  function revealAwakening() {
    const pending = takePendingAwakening();
    if (!pending) return;
    pending.activate();
    rewardStage = 'awakening';
    const card = pending.card, family = familyFor(card), awakening = globalThis.HimikoGlitchAwakenings?.describe?.(card) || { kind: 'DESPERTAR', title: 'DESPERTADA', color: '#ffd45c', text: uniqueAwakeningText[card[3]] || 'PODER ÚNICO DESPERTADO.' }, dice = awakening.verdict?.rolls || [];
    const diceLine = dice.length ? `<p class="awakening-note">D20 DA CARTA · ${dice.join(' · ')} · ${awakening.verdict.high} ACIMA / ${awakening.verdict.low} ABAIXO DE 10</p>` : '';
    O.innerHTML = `<div class="panel secret awakening-reveal${awakening.kind === 'GLITCH' ? ' glitch-awakening-reveal' : ''}" style="--card-color:${awakening.color || family.color}"><p class="sub" style="color:${awakening.color || family.color}">✦ ${awakening.kind} ${awakening.kind === 'GLITCH' ? 'DETECTADO' : 'SINGULAR'} ✦</p><div class="awakening-sigil"><span></span><b>${card[1]}</b><span></span></div><p class="awakening-kicker">A CARTA ROMPEU SEU LIMITE</p><h1>${card[0]} ${awakening.title}</h1><p class="reward awakening-effect">${awakening.text}</p>${diceLine}<p class="awakening-note">EFEITO ÚNICO · PERMANENTE${awakening.kind === 'GLITCH' ? ' · MAIS INSTÁVEL E PODEROSO' : ''}</p><button class="btn card-continue" onclick="HimikoCardPresentation.continueAfterCard()">ACEITAR ${awakening.kind}</button></div>`;
    O.style.display = 'flex';
    if (awakening.kind === 'GLITCH') globalThis.HimikoGlitchPresentation?.start?.(O.querySelector('.glitch-awakening-reveal'));
  }

  function continueAfterCard() {
    if (state !== 'cards' || !['applied', 'awakening'].includes(rewardStage) || pendingAwakening) return false;
    rewardStage = 'closed';
    globalThis.HimikoFragmentShop?.endSelection?.();
    globalThis.HimikoGlitchPresentation?.stop?.();
    const previousPhase = phase;
    paused = false; inspectGrimoire = false;
    const result = afterCard();
    /* Defesa contra uma tela fechada que permaneça presa no estado de cartas. */
    if (state === 'cards' && phase === previousPhase && O.style.display === 'none') nextPhase();
    return result;
  }

  const presentationApplyBase = applyCard;
  applyCard = function (card, baseMultiplier, die) {
    const before = stats(), countBefore = P.cards[card[0]] || 0, liveSecret = secret;
    let deferredAwakening = null, result;
    if (countBefore === 4) secret = awakenedCard => { deferredAwakening = () => liveSecret(awakenedCard); };
    try { result = presentationApplyBase(card, baseMultiplier, die); }
    finally { if (countBefore === 4) secret = liveSecret; }
    if (deferredAwakening) pendingAwakening = { card, activate: deferredAwakening };
    const after = stats();
    decorateApplied(card, die, baseMultiplier, before, after);
    renderInventory();
    return result;
  };

  renderInventory = function () {
    const unique = [...new Set(P.order)];
    INV.innerHTML = unique.length ? `<div class="inv-title">GRIMÓRIO · ${inspectGrimoire ? 'INSPECIONANDO' : 'PAUSE [P] PARA INSPECIONAR'}</div>${unique.map(index => {
      const card = cards[index], family = familyFor(card), text = copyFor(card), special = isSpecial(card), synergy = classSynergy(card), tip = inspectGrimoire ? `<div class="tip"><b style="color:${family.color}">${card[0]} · ${family.name}</b><br><br><span class="tip-effect">EFEITO · ${text.effect}</span>${special ? `<br><br><span class="gold">PROTOCOLO FIXO · ${text.special}</span>` : ''}${synergy ? `<br><br><span style="color:${schoolInfo().color}">PROTOCOLO ${synergy.label} · ${synergy.effectText}</span>` : ''}<br><br><span class="gold">TOTAL · ${cardTotal(card)}</span></div>` : '';
      return `<div class="inv inv-colored${special ? ' inv-special' : ''}" style="--card-color:${family.color}">${card[1]}<b>${P.cards[card[0]]}</b>${tip}</div>`;
    }).join('')}` : '';
  };

  globalThis.HimikoCardPresentation = Object.freeze({
    version: VERSION, families, copy, familyFor, copyFor, isSpecial, projectedGain, diceMath, offerPreview, setFastRewards, beginRoll, takeSpecial, revealAwakening, activatePendingAwakening, continueAfterCard,
    snapshot: card => ({ family: familyFor(card).name, color: familyFor(card).color, ...copyFor(card) })
  });
})();
