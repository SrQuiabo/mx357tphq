/* Identidade da run: classe fixa e sintonia com cartas. */
P.school=P.school||P.magic||0;P.schoolResonance=P.schoolResonance||0;
function schoolInfo(){return schoolBuilds[P.school||P.magic]||schoolBuilds[1]}
function schoolAligned(c){return !!c&&schoolInfo().keys.includes(c[3])}
function schoolCardNameList(id){return schoolBuilds[id].keys.map(k=>cards.find(c=>c[3]===k)?.[0]).filter(Boolean).join(' · ')}
const identityChooseMagic=chooseMagic;
chooseMagic=function(id){P.school=+id;P.schoolResonance=0;identityChooseMagic(+id)};
/* Navegar só altera a prévia. A classe e o save mudam na confirmação. */
globalThis.HimikoSchoolCarousel = (() => {
  const ids = Object.keys(schoolBuilds).map(Number);
  const art = {1:'tecnomante',2:'vanguarda',3:'novica',4:'infiltradora',5:'atiradora'};
  const abilities = {1:'Raio contínuo guiado pelo mouse.',2:'Investe e abre caminho entre os vírus.',3:'Cria um santuário de proteção.',4:'Três sombras caçam seus inimigos.',5:'Um satélite acompanha seus disparos.'};
  let selected = 1, context = 'run';
  const image = id => `assets/menu/schools/${art[id]}-cyber-fantasy-v1.png`;
  // CSS custom-property URLs resolve from the consuming stylesheet in Chromium.
  const backdrop = id => typeof URL === 'function' && document.baseURI ? new URL(image(id), document.baseURI).href : image(id);
  const isOpen = () => (state === 'start' || state === 'meta') && O.innerHTML.includes('data-school-carousel');
  function position(id) {
    const distance = (ids.indexOf(id) - ids.indexOf(selected) + ids.length) % ids.length;
    return ['front','right','away-right','away-left','left'][distance];
  }
  function details() {
    const s = schoolBuilds[selected], m = magicBook[selected], stats = s.stats;
    return `<div class="school-description"><div><span class="school-eyebrow">${s.difficulty} · ${s.primary}</span><p class="school-style">${s.style}</p><p><b>REGRA</b> · ${s.restriction}<br><b>VANTAGEM</b> · ${s.compensation}</p></div><div class="school-ability"><span class="school-eyebrow">HABILIDADE</span><h3>${m.name}</h3><p>${abilities[selected]}</p><div class="school-statline"><span>VIDA <b>${stats.maxHp}</b></span><span>MANA <b>${stats.maxMana}</b></span><span>CUSTO <b>${stats.spellCost} MANA</b></span></div></div></div><details class="class-more"><summary>RECURSOS, EVOLUÇÕES E CARTAS AFINS</summary><p>${s.resource}</p><div class="class-evolutions">${(s.evolutions || []).map(e=>`<span>${e}</span>`).join('')}</div><p>AFINS: ${schoolCardNameList(selected)}</p></details>`;
  }
  function markup(mode = 'run', initial = 1) {
    context = mode === 'loadout' ? 'loadout' : 'run';
    selected = ids.includes(+initial) ? +initial : 1;
    const s = schoolBuilds[selected];
    return `<section class="school-carousel" data-school-carousel="${context}" style="--school-color:${s.color};--school-backdrop:url('${backdrop(selected)}')" aria-label="Escolha de escola" aria-roledescription="carrossel" onkeydown="HimikoSchoolCarousel.onKey(event)"><div class="school-carousel-scroll"><div class="school-stage">${ids.map(id=>`<button type="button" class="school-orbit-card is-${position(id)}" data-school-id="${id}" style="--school-color:${schoolBuilds[id].color}" aria-label="Ver escola ${schoolBuilds[id].name}" aria-pressed="${id === selected}" ${position(id).startsWith('away') ? 'aria-hidden="true" tabindex="-1"' : 'tabindex="0"'} onclick="HimikoSchoolCarousel.select(${id})"><img src="${image(id)}" alt="" draggable="false"><span class="school-orbit-caption"><span>${magicBook[id].icon} ${schoolBuilds[id].difficulty}</span><strong>${schoolBuilds[id].name}</strong></span></button>`).join('')}</div><nav class="school-carousel-nav" aria-label="Girar escolas"><button type="button" class="btn school-arrow" onclick="HimikoSchoolCarousel.rotate(-1)" aria-label="Escola anterior">←</button><span class="school-selection-status" role="status" aria-live="polite" aria-atomic="true">${ids.indexOf(selected)+1} / ${ids.length} · ${s.name}</span><button type="button" class="btn school-arrow" onclick="HimikoSchoolCarousel.rotate(1)" aria-label="Próxima escola">→</button></nav><div class="school-details">${details()}</div></div><div class="school-carousel-actions"><button class="btn danger-quiet" onclick="HimikoMeta.backFromMenu()">VOLTAR</button><button class="btn school-confirm" onclick="HimikoSchoolCarousel.confirm()">${context === 'run' ? 'COMEÇAR COM ESTA ESCOLA' : 'EQUIPAR ESTA ESCOLA'}</button></div></section>`;
  }
  function open() {
    state = 'start'; O.style.display = 'flex';
    const profile = BALANCE_CONFIG.difficultyProfile(P.gameDifficulty);
    const remembered = globalThis.HimikoMeta?.getSave?.().loadout.school || 1;
    O.innerHTML = `<div class="panel class-selection-panel class-selection-clear school-carousel-panel"><header class="school-carousel-heading"><div><h1>ESCOLHA SUA ESCOLA</h1><p class="sub">Gire, compare e confirme seu estilo de combate.</p></div><p class="school-difficulty">${profile.name}</p></header>${markup('run', remembered)}</div>`;
  }
  function updateDOM() {
    const root = O.querySelector?.('[data-school-carousel]');
    if (!root) return;
    const focusWasOnCard = Boolean(document.activeElement?.dataset?.schoolId);
    root.style.setProperty('--school-color', schoolBuilds[selected].color);
    root.style.setProperty('--school-backdrop', `url('${backdrop(selected)}')`);
    root.querySelectorAll('[data-school-id]').forEach(node => {
      const id = +node.dataset.schoolId, slot = position(id), hidden = slot.startsWith('away');
      node.className = `school-orbit-card is-${slot}`;
      node.setAttribute('aria-pressed', String(id === selected));
      node.setAttribute('aria-hidden', String(hidden));
      node.tabIndex = hidden ? -1 : 0;
    });
    root.querySelector('.school-details').innerHTML = details();
    root.querySelector('.school-selection-status').textContent = `${ids.indexOf(selected)+1} / ${ids.length} · ${schoolBuilds[selected].name}`;
    if (focusWasOnCard) root.querySelector('.is-front')?.focus?.({preventScroll:true});
  }
  function select(id) {
    if (!isOpen() || !ids.includes(+id)) return false;
    selected = +id; updateDOM(); return true;
  }
  function rotate(direction) {
    if (!isOpen() || ![-1,1].includes(direction)) return false;
    return select(ids[(ids.indexOf(selected) + direction + ids.length) % ids.length]);
  }
  function confirm() {
    if (!isOpen()) return false;
    if (context === 'loadout') HimikoMeta.selectSchool(selected);
    else chooseMagic(selected);
    return true;
  }
  function onKey(event) {
    if (!isOpen() || event.altKey || event.ctrlKey || event.metaKey) return;
    if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    event.preventDefault(); event.stopImmediatePropagation();
    if (event.key === 'Home') select(ids[0]);
    else if (event.key === 'End') select(ids[ids.length - 1]);
    else rotate(event.key === 'ArrowLeft' ? -1 : 1);
  }
  return Object.freeze({markup, open, select, rotate, confirm, onKey, snapshot:()=>({selected,context,positions:ids.map(id=>({id,position:position(id)}))})});
})();
magicMenu = function () { HimikoSchoolCarousel.open(); };
window.addEventListener('keydown',e=>{if(globalThis.HimikoAngelPact?.current()?.stage==='choice')return;if(state==='play'&&!paused&&P.school&&['1','2','3','4','5'].includes(e.key)){e.preventDefault();e.stopImmediatePropagation()}},true);
function schoolWeightedPick(pool){let total=pool.reduce((n,c)=>n+(schoolAligned(c)?1.1:1),0),roll=Math.random()*total;for(let c of pool){roll-=schoolAligned(c)?1.1:1;if(roll<=0)return c}return pool[0]}
makeOffers=function(){
 let count=Math.min(8,3+(P.library||0));
 let normal=cards.filter(c=>c[3]!=='fire'&&!specialCardKeys.has(c[3]));
 let rare=cards.filter(c=>specialCardKeys.has(c[3])&&(P.cards[c[0]]||0)<5),chosen=[];
 while(chosen.length<count&&(normal.length||rare.length)){
  let useRare=rare.length&&Math.random()<.09,pool=useRare?rare:normal;
  if(!pool.length)pool=normal.length?normal:rare;
  let card=useRare?pool[Math.random()*pool.length|0]:schoolWeightedPick(pool);
  chosen.push(card);normal=normal.filter(c=>c!==card);rare=rare.filter(c=>c!==card)
 }
 const ensureGroup=(keys,slot)=>{
  if(chosen.some(card=>keys.includes(card[3])))return;
  const card=cards.find(candidate=>keys.includes(candidate[3])&&!chosen.includes(candidate));
  if(card)chosen[Math.min(slot,chosen.length-1)]=card
 };
 // Em fases avançadas, nenhuma oferta pode vir sem uma saída ofensiva e uma
 // defensiva. Isso impede uma build fraca de perder apenas por azar no sorteio.
 if(phase>=40){
  ensureGroup(['damage','shots','projectile','crit'],0);
  ensureGroup(['health','armor','shield'],1)
 }
 offers=chosen.sort(()=>Math.random()-.5)
};
showCards=function(){let s=schoolInfo(),cols=offers.length>4?4:Math.min(offers.length,3);O.style.display='flex';O.innerHTML=`<div class="panel"><p class="sub">FASE ${phase} CONCLUÍDA · ${s.name} · SINTONIAS ${P.classAffinityPicks||0}</p><div class="shop"><button class="btn" onclick="healShop()">CURAR 30 [8]</button><button class="btn" onclick="rerollOffers()">NOVAS CARTAS [10]</button><button class="btn" onclick="buyReroll()">RERROLAR D20 [12]</button><button class="btn" onclick="buyFate()">+2 NO D20 [14]</button></div><div class="cards" style="grid-template-columns:repeat(${cols},1fr)">${offers.map(c=>{let n=P.cards[c[0]]||0,awake=n>=5;return `<button class="card" style="min-height:${offers.length>4?168:220}px" onclick="chooseCard(${cards.indexOf(c)})"><span class="owned">${awake?'DESPERTA · '+n:n+'/5'}</span><div class="icon">${c[1]}</div><h2>${c[0]}</h2>${schoolAligned(c)&&!specialCardKeys.has(c[3])?`<small style="color:${s.color}">◆ SINTONIA +10% ANTES DO D20</small>`:''}<p>${c[2]}</p><small>${awake?'CONTINUA ESCALANDO COM D20':'D20 DEFINE A POTÊNCIA'}</small></button>`}).join('')}</div></div>`};
const identitySchoolPower=schoolSpellPower;
schoolSpellPower=function(){return identitySchoolPower()};
const identityApplyCard=applyCard;
applyCard=function(c,m,d){let before=P.cards[c[0]]||0,aligned=schoolAligned(c)&&!specialCardKeys.has(c[3]);identityApplyCard(c,m,d);if(aligned&&(P.cards[c[0]]||0)>before){P.schoolResonance++;let s=schoolInfo(),reward=O.querySelector('.reward');if(reward)reward.innerHTML+=`<br><br><span style="color:${s.color}">◆ SINTONIA DE CLASSE: +10% APLICADO ANTES DO D20</span>`;notice=s.name+' · SINTONIA +10%'}};
const identitySchoolCast=cast;
cast=function(){return identitySchoolCast()};
const identitySchoolDraw=draw;
draw=function(){identitySchoolDraw();let hud=document.querySelector('#resources'),s=schoolInfo(),cost=typeof classMagicCost==='function'?classMagicCost():25;if(hud&&P.school)hud.textContent='✦ '+P.fragments+' · '+s.name+' · '+magicBook[P.school].name+' ['+(globalThis.HimikoControls?.label?.('cast')||'Q')+' · '+cost+' MANA]'};
const infiniteCardTotal=cardTotal;
cardTotal=function(c){let total=infiniteCardTotal(c),n=P.cards[c[0]]||0;if(n>=5&&!specialCardKeys.has(c[3]))return total.replace(`${n}/5`,`${n} · DESPERTA`);return total};
if(state==='start'&&!P.magic)magicMenu();
