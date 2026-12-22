/* Cartas especiais: raras, ponderadas e limitadas a cinco cópias. */
(() => {
  'use strict';

  function weightedSpecial(pool) {
    const total = pool.reduce((sum, card) => sum + (specialCardWeights[card[3]] || .1), 0);
    let roll = Math.random() * Math.max(.0001, total);
    for (const card of pool) {
      roll -= specialCardWeights[card[3]] || .1;
      if (roll <= 0) return card;
    }
    return pool[pool.length - 1];
  }

  makeOffers = function () {
    const count = Math.min(8, 3 + (P.library || 0));
    let normal = cards.filter(card => card[3] !== 'fire' && !specialCardKeys.has(card[3]));
    let special = cards.filter(card => specialCardKeys.has(card[3]) && (P.cards[card[0]] || 0) < 5);
    const chosen = [];
    while (chosen.length < count) {
      let pool = Math.random() < .09 && special.length ? special : normal;
      if (!pool.length) pool = special.length ? special : normal;
      if (!pool.length) break;
      const card = pool === special ? weightedSpecial(pool) : pool[Math.floor(Math.random() * pool.length)];
      chosen.push(card);
      normal = normal.filter(entry => entry !== card);
      special = special.filter(entry => entry !== card);
    }
    offers = chosen;
  };

  uniqueAwakeningText.library = 'LIVRO DO DESTINO: o primeiro D20 de cada fase nunca fica abaixo de 10.';
})();
