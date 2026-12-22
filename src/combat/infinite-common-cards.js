/* Cartas comuns continuam escalando para sempre; o contador visual nunca volta a sugerir um teto. */
(() => {
  'use strict';
  const commonCount = card => {
    const count = P.cards[card?.[0]] || 0;
    return count >= 5 ? `DESPERTA · ${count}` : `CÓPIAS ${count}/5`;
  };

  const baseShowCards = showCards;
  showCards = function () {
    baseShowCards();
    if (!Array.isArray(offers) || typeof document.querySelectorAll !== 'function') return;
    document.querySelectorAll('.cards .card .owned').forEach((node, index) => {
      const card = offers[index];
      if (card && !specialCardKeys.has(card[3])) node.textContent = commonCount(card);
    });
  };

  const baseCardTotal = cardTotal;
  cardTotal = function (card) {
    const count = P.cards[card?.[0]] || 0;
    let total = baseCardTotal(card);
    total = total.replace(/^\d+(?:\/5| · DESPERTA)/, commonCount(card));
    if (card?.[3] === 'crit') {
      const average = typeof expectedCritMultiplier === 'function'
        ? expectedCritMultiplier(P.crit || 0)
        : 1 + Math.max(0, P.crit || 0);
      total += ` · MÉDIA DO CRÍTICO ×${average.toFixed(2)}`;
    }
    return total;
  };

  globalThis.HimikoInfiniteCards = Object.freeze({ version: '1.0.0', countLabel: commonCount });
})();
