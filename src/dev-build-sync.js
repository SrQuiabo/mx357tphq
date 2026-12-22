/*
 * Sincronização de build para saltos do modo desenvolvedor.
 *
 * Uma fase N é enfrentada depois de N-1 escolhas de carta. Ao pular para
 * ela, a build recebe exatamente as escolhas que teriam sido feitas nas
 * fases anteriores. Os pacotes de cinco cópias existem apenas no cheat:
 * tornam possível testar Despertadas e Glitches já nos saltos curtos.
 */
(() => {
  'use strict';

  const VERSION = '1.2.0-relic-sync';
  const randomDie = () => 1 + Math.floor(Math.random() * 20);
  const desiredCopies = targetPhase => Math.max(0, (targetPhase | 0) - 1);
  const copyCount = () => cards.reduce((total, card) => total + Math.max(0, P.cards[card[0]] || 0), 0);
  const commonCards = () => cards.filter(card => !specialCardKeys.has(card[3]) && card[3] !== 'fire' && card[3] !== 'cat_attack' && card[3] !== 'cat_support');
  const randomFrom = list => list[Math.floor(Math.random() * list.length)] || null;
  const completedPhase = targetPhase => Math.max(0, (targetPhase | 0) - 1);
  const desiredBossRelics = targetPhase => Math.floor(completedPhase(targetPhase) / BALANCE_CONFIG.cycleLength);

  function prepareDice(card, die) {
    if (specialCardKeys.has(card[3])) return;
    P.awakeningDice = P.awakeningDice && typeof P.awakeningDice === 'object' ? P.awakeningDice : Object.create(null);
    const history = P.awakeningDice[card[3]] || (P.awakeningDice[card[3]] = []);
    /* O efeito da quinta carta é avaliado durante applyCard. Portanto, o D20
       desta cópia precisa existir antes da aplicação, não depois. */
    if ((P.cards[card[0]] || 0) === 4 && history.length < 5) {
      while (history.length < 4) history.push(randomDie());
      history.push(die);
    }
  }

  function applyCheatCard(card) {
    if (!card) return false;
    const special = specialCardKeys.has(card[3]);
    const die = special ? 0 : randomDie();
    prepareDice(card, die);
    const previousAspect = typeof chosenAspect === 'undefined' ? null : chosenAspect;
    if (typeof cardAspects !== 'undefined') chosenAspect = cardAspects.pure;
    applyCard(card, special ? 1 : multiplier(die), die);
    if (typeof chosenAspect !== 'undefined') chosenAspect = previousAspect;
    return true;
  }

  function nearAwakening() {
    const options = commonCards().filter(card => {
      const count = P.cards[card[0]] || 0;
      return count > 0 && count < 5;
    });
    return randomFrom(options);
  }

  function newAwakeningSeed() {
    const options = commonCards().filter(card => (P.cards[card[0]] || 0) === 0);
    return randomFrom(options.length ? options : commonCards());
  }

  function applyPack(card, limit) {
    let added = 0;
    while (added < limit && (P.cards[card[0]] || 0) < 5) {
      if (!applyCheatCard(card)) break;
      added += 1;
    }
    /* A quinta cópia normalmente espera a confirmação visual do jogador.
       No cheat não há esse clique: conclua o despertar imediatamente para
       que o salto preserve a mesma regra de Despertada/Glitch da partida. */
    if ((P.cards[card[0]] || 0) >= 5) {
      const activate = globalThis.HimikoCardPresentation?.activatePendingAwakening;
      if (typeof activate === 'function') activate();
    }
    return added;
  }

  function syncBuildToPhase(targetPhase) {
    const target = desiredCopies(targetPhase);
    const before = copyCount();
    if (before >= target) return { target, before, added: 0, after: before, awakenings: 0, glitches: 0 };

    let remaining = target - before;
    /* Primeiro fecha uma carta já iniciada. Depois cria grupos de cinco:
       cada grupo se torna, de forma aleatória, uma Despertada estável ou uma
       anomalia Glitch. Sobras continuam sendo cartas variadas. */
    const partial = nearAwakening();
    if (partial && remaining > 0) remaining -= applyPack(partial, Math.min(remaining, 5 - (P.cards[partial[0]] || 0)));
    while (remaining >= 5) {
      const seed = newAwakeningSeed();
      const added = applyPack(seed, 5);
      if (!added) break;
      remaining -= added;
    }
    while (remaining > 0) {
      const pool = commonCards().filter(card => (P.cards[card[0]] || 0) < 5);
      if (!applyCheatCard(randomFrom(pool.length ? pool : commonCards()))) break;
      remaining -= 1;
    }

    const after = copyCount();
    renderInventory();
    O.style.display = 'none';
    const kinds = Object.values(P.awakeningKinds || {});
    return { target, before, added: after - before, after, awakenings: kinds.filter(kind => kind === 'awake').length, glitches: kinds.filter(kind => kind === 'glitch').length };
  }

  function setCycleProgress(completedBosses) {
    const cycles = Math.max(0, completedBosses | 0);
    if ((P.cyclesCleared || 0) < cycles) P.cyclesCleared = cycles;
    if (typeof BALANCE_CONFIG !== 'undefined') {
      P.difficulty = BALANCE_CONFIG.cycleDifficulty(P.cyclesCleared || 0);
      P.bossRamp = +((P.difficulty || 1) - 1).toFixed(3);
    }
  }

  function chooseCheatRelic() {
    /* Em uma run real o jogador escolhe entre três opções. O cheat prefere
       relíquias ainda não obtidas para não desperdiçar um marco de boss em
       um efeito que não acumula, mas volta ao catálogo inteiro no endless. */
    const owned = new Set(P.relics || []);
    const fresh = relics.filter(relic => !owned.has(relic[0]));
    return randomFrom(fresh.length ? fresh : relics);
  }

  function grantCheatRelic() {
    const relic = chooseCheatRelic();
    if (!relic) return null;
    relic[3]();
    P.relics.push(relic[0]);
    P.evolution = 4;
    return relic[0];
  }

  function syncMilestonesToPhase(targetPhase) {
    const targetRelics = desiredBossRelics(targetPhase);
    const receivedRelics = [];

    while ((P.relics || []).length < targetRelics) {
      const relic = grantCheatRelic();
      if (!relic) break;
      receivedRelics.push(relic);
    }
    setCycleProgress(targetRelics);
    P.hp = Math.min(P.maxHp, P.hp);
    P.mana = Math.min(P.maxMana, P.mana);
    return {
      targetRelics,
      relics: receivedRelics,
      cycles: P.cyclesCleared || 0
    };
  }

  const devActionBeforeBuildSync = devAction;
  devAction = function (action) {
    /* Sincroniza antes do spawn: vida do boss, pressão da onda e DPS esperado
       já são calculados usando a build correta. */
    let synced = null;
    if (action === 'skip10') {
      const targetPhase = phase + 10;
      synced = { build: syncBuildToPhase(targetPhase), milestones: syncMilestonesToPhase(targetPhase) };
    } else if (action === 'boss') {
      const targetPhase = Math.ceil((phase + 1) / BALANCE_CONFIG.cycleLength)*BALANCE_CONFIG.cycleLength;
      synced = { build: syncBuildToPhase(targetPhase), milestones: syncMilestonesToPhase(targetPhase) };
    }
    const result = devActionBeforeBuildSync(action);
    if (synced && (synced.build.added > 0 || synced.milestones.relics.length)) {
      notice = `CHEAT · ${synced.build.after} CARTAS · ${synced.milestones.targetRelics} RELÍQUIAS`;
      setTimeout(() => { if (state === 'play') notice = ''; }, 2200);
    }
    return result;
  };

  globalThis.HimikoDevBuildSync = Object.freeze({
    version: VERSION,
    desiredCopies,
    copyCount,
    syncBuildToPhase,
    syncMilestonesToPhase,
    desiredBossRelics,
    snapshot: () => ({ copies: copyCount(), relics: (P.relics || []).length, cycles: P.cyclesCleared || 0, dice: JSON.parse(JSON.stringify(P.awakeningDice || {})), kinds: JSON.parse(JSON.stringify(P.awakeningKinds || {})) })
  });
})();
