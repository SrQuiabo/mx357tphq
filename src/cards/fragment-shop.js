/* Mercado de fragmentos: servicos repetiveis com juros durante a run. */
(() => {
  'use strict';

  const VERSION = '1.2.0-reward-lifecycle';
  const BASE_COSTS = Object.freeze({ heal: 8, offers: 10, dice: 12, fate: 14 });
  const INTEREST_RATE = .5;
  const uses = { heal: 0, offers: 0, dice: 0, fate: 0 };
  let selectionOpen = false;
  let diceHasResult = false;

  function resetRun() {
    Object.keys(uses).forEach(key => { uses[key] = 0; });
    selectionOpen = false;
    diceHasResult = false;
  }

  function beginSelection() {
    selectionOpen = true;
    diceHasResult = false;
  }

  function endSelection() { selectionOpen = false; diceHasResult = false; }

  function costFor(key, extraUses = 0) {
    const base = BASE_COSTS[key];
    return Math.ceil(base * (1 + (uses[key] + extraUses) * INTEREST_RATE));
  }

  function currentCosts() {
    return Object.fromEntries(Object.keys(BASE_COSTS).map(key => [key, costFor(key)]));
  }

  function balanceMarkup(compact = false) {
    return `<div class="fragment-balance${compact ? ' fragment-balance-compact' : ''}"><span>✦</span><b>${Math.max(0, Math.floor(P.fragments || 0))}</b></div>`;
  }

  function paidButton(label, key, action) {
    const cost = costFor(key);
    const next = costFor(key, 1);
    const affordable = P.fragments >= cost;
    return `<button class="btn fragment-action" onclick="${action}()"${affordable ? '' : ' disabled'}>${label} <span>${cost} ✦</span><small>DEPOIS ${next}</small></button>`;
  }

  function interestHint() {
    return '<span class="fragment-interest">CADA USO CUSTA MAIS.</span>';
  }

  function shopMarkup() {
    return `<div class="shop fragment-shop">${balanceMarkup(true)}${paidButton('CURAR +30', 'heal', 'healShop')}${paidButton('TROCAR CARTAS', 'offers', 'rerollOffers')}${paidButton('DADO +2', 'fate', 'buyFate')}${interestHint()}</div>`;
  }

  /* As funcoes originais ja descontam o preco-base. O mercado desconta apenas
     os juros antes de chama-las e registra o uso antes da interface atualizar. */
  function spendWithBaseAction(key, action) {
    const price = costFor(key);
    if (!selectionOpen || P.fragments < price) return false;
    P.fragments -= price - BASE_COSTS[key];
    uses[key]++;
    action();
    return true;
  }

  function spendDirectly(key, action) {
    const price = costFor(key);
    if (!selectionOpen || P.fragments < price) return false;
    P.fragments -= price;
    uses[key]++;
    action();
    return true;
  }

  const baseLevelCard = levelCard;
  levelCard = function () {
    /* O diretor pode chamar levelCard enquanto ainda ha inimigos na fila.
       Nesse caso nao existe uma escolha nova. */
    const deferred = state === 'play' && typeof enemyQueue !== 'undefined' && Array.isArray(enemyQueue) && enemyQueue.length > 0;
    if (!deferred) beginSelection();
    return baseLevelCard();
  };

  const baseShowCards = showCards;
  showCards = function () {
    if (!selectionOpen) beginSelection();
    const result = baseShowCards();
    O.innerHTML = O.innerHTML.replace(/<div class="shop">[\s\S]*?<\/div><div class="cards/, `${shopMarkup()}<div class="cards`);
    return result;
  };

  const baseChooseCard = chooseCard;
  chooseCard = function (index) {
    const result = baseChooseCard(index);
    if (result === false) return false;
    diceHasResult = false;
    O.innerHTML = O.innerHTML.replace(/(<div class="panel[^>]*>)/, `$1${balanceMarkup()}`);
    return result;
  };

  const baseHealShop = healShop;
  healShop = function () {
    return spendWithBaseAction('heal', () => baseHealShop());
  };

  const baseRerollOffers = rerollOffers;
  rerollOffers = function () {
    return spendWithBaseAction('offers', () => baseRerollOffers());
  };

  const baseBuyFate = buyFate;
  buyFate = function () {
    return spendWithBaseAction('fate', () => baseBuyFate());
  };

  const baseRerollDice = rerollDice;
  rerollDice = function () {
    if (!diceHasResult || P.rerolls <= 0) return false;
    diceHasResult = false;
    return baseRerollDice();
  };

  /* A rerrolagem paga so aparece depois do primeiro resultado. Cada nova
     compra rola imediatamente e tambem acumula juros durante a run. */
  buyReroll = function () {
    if (!diceHasResult) return false;
    return spendDirectly('dice', () => {
      diceHasResult = false;
      rollD20();
    });
  };

  const baseShowDiceResult = showDiceResult;
  showDiceResult = function () {
    const result = baseShowDiceResult();
    if (result === false) return false;
    diceHasResult = true;
    const acceptEnd = O.innerHTML.indexOf('</button>', O.innerHTML.indexOf('onclick="acceptDice()"'));
    if (acceptEnd >= 0) {
      const insertAt = acceptEnd + 9;
      const paidReroll = `<div class="dice-fragment-shop">${balanceMarkup(true)}${paidButton('ROLAR DE NOVO', 'dice', 'buyReroll')}${interestHint()}</div>`;
      O.innerHTML = `${O.innerHTML.slice(0, insertAt)}${paidReroll}${O.innerHTML.slice(insertAt)}`;
    }
    return result;
  };

  globalThis.HimikoFragmentShop = Object.freeze({
    version: VERSION,
    costs: BASE_COSTS,
    interestRate: INTEREST_RATE,
    resetRun,
    beginSelection,
    endSelection,
    snapshot: () => ({
      selectionOpen,
      diceHasResult,
      fragments: P.fragments,
      uses: { ...uses },
      costs: currentCosts()
    })
  });
})();
