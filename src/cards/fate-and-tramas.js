/* Destino e Tramas: escolhas com custo, D20 amplo e sinergias de construção. */
P.doctrines=P.doctrines||{};P.runeWard=!!P.runeWard;P.runeWardTimer=P.runeWardTimer||8;P.huntBuff=P.huntBuff||0;P.arsenalCount=P.arsenalCount||0;P.volleyFortune=P.volleyFortune||0;
function cardTramaEntry(c){return Object.entries(cardTramas).find(([,f])=>f.keys.includes(c[3]))}
function tramaDistinct(f){return f.keys.filter(k=>cards.some(c=>c[3]===k&&(P.cards[c[0]]||0)>0)).length}
function tramaStatus(c){let entry=cardTramaEntry(c);if(!entry)return'';let [id,f]=entry,n=tramaDistinct(f);return `${f.name.replace('TRAMA ','')} ${Math.min(3,n)}/3${P.doctrines[id]?' · ATIVA':''}`}
function unlockTramas(){let unlocked=[];for(let [id,f] of Object.entries(cardTramas)){if(P.doctrines[id]||tramaDistinct(f)<3)continue;P.doctrines[id]=true;unlocked.push(f.name+': '+f.effect);if(id==='bastion'){P.runeWard=true;P.runeWardTimer=8}if(id==='seraph'){P.dronePierce=(P.dronePierce||0)+1;P.drones.forEach(d=>d.d*=1.12);if(P.robot)P.robot.power*=1.12}}return unlocked}
let offerAspects=new Map(),chosenAspect=cardAspects.pure;
function rollCardAspect(c){if(specialCardKeys.has(c[3]))return cardAspects.pure;let z=Math.random();if(z<.19)return cardAspects.voracious;if(z<.45&&schoolAligned(c))return cardAspects.resonant;return cardAspects.pure}
const fateMakeOffers=makeOffers;
makeOffers=function(){fateMakeOffers();offerAspects=new Map();offers.forEach(c=>offerAspects.set(cards.indexOf(c),rollCardAspect(c)))};
showCards=function(){let s=schoolInfo(),cols=offers.length>4?4:Math.min(offers.length,3);O.style.display='flex';O.innerHTML=`<div class="panel"><p class="sub">FASE ${phase} CONCLUÍDA · ${s.name} · RESSONÂNCIA ${P.schoolResonance}</p><div class="shop"><button class="btn" onclick="healShop()">CURAR 30 [8]</button><button class="btn" onclick="rerollOffers()">NOVAS CARTAS [10]</button><button class="btn" onclick="buyReroll()">RERROLAR D20 [12]</button><button class="btn" onclick="buyFate()">+2 NO D20 [14]</button></div><div class="cards" style="grid-template-columns:repeat(${cols},1fr)">${offers.map(c=>{let n=P.cards[c[0]]||0,awake=n>=5,a=offerAspects.get(cards.indexOf(c))||cardAspects.pure,t=cardTramaEntry(c);return `<button class="card" style="min-height:${offers.length>4?176:225}px" onclick="chooseCard(${cards.indexOf(c)})"><span class="owned">${awake?'DESPERTA · '+n:n+'/5'}</span><div class="icon">${c[1]}</div><h2>${c[0]}</h2><small style="color:${a.color}">◆ ${a.name} · ${a.desc}</small>${schoolAligned(c)?`<br><small style="color:${s.color}">◆ CARTA AFIM</small>`:''}${t?`<br><small style="color:${t[1].color}">${tramaStatus(c)}</small>`:''}<p>${c[2]}</p><small>${awake?'CONTINUA ESCALANDO COM D20':'D20 DEFINE A POTÊNCIA'}</small></button>`}).join('')}</div></div>`};
chooseCard=function(i){chosen=cards[i];chosenAspect=offerAspects.get(i)||cardAspects.pure;sfx('card');O.innerHTML=`<div class="panel"><p class="sub">${chosen[0]} · <span style="color:${chosenAspect.color}">${chosenAspect.name}</span><br>${chosenAspect.desc}<br><br>ROLE O D20</p><div id="die" class="die">?</div><button class="btn" onclick="rollD20()">ROLAR D20 ${P.diceBonus?`(+${P.diceBonus})`:''}</button></div>`};
multiplier=function(n){return n===20?4:n>=18?2.5:n>=15?1.9:n>=10?1.5:n>=5?1.2:1};
function diceTier(n){return n===20?['ECLIPSE','#ffe29a']:n>=18?['LENDÁRIO','#ff9ddd']:n>=15?['DOURADO','#ffd77c']:n>=10?['VIOLETA','#c59aff']:n>=5?['AZUL','#8edfff']:['CINZA','#c4bfd0']}
function diceNextThreshold(n){return n<5?5:n<10?10:n<15?15:n<18?18:n<20?20:20}
function showDiceResult(){let tier=diceTier(rolled),next=diceNextThreshold(rolled),cost=Math.max(4,Math.ceil(P.maxHp*.04)),canCorrupt=rolled<20&&P.fateCorruptUsedPhase!==phase&&P.maxHp-cost>=30;O.innerHTML=`<div class="panel"><p class="sub">D20: ${rolled} · <span style="color:${tier[1]}">${tier[0]}</span> · POTÊNCIA ×${multiplier(rolled)}</p><div class="die" style="color:${tier[1]}">${rolled}</div><p class="reward">${chosen[0]} · ${chosenAspect.name}</p><button class="btn" onclick="acceptDice()">ACEITAR DESTINO</button>${P.rerolls?` <button class="btn" onclick="rerollDice()">RERROLAR (${P.rerolls})</button>`:''}${canCorrupt?` <button class="btn" onclick="corruptFate()">CORROMPER PARA ${next} [-${cost} VIDA MÁX.]</button>`:''}</div>`}
let fateDiceSpin = null;
function cancelFateRoll() {
  if (fateDiceSpin !== null) clearInterval(fateDiceSpin);
  fateDiceSpin = null;
}
rollD20 = function () {
  if (fateDiceSpin !== null || state !== 'cards' || !chosen || specialCardKeys.has(chosen[3])) return false;
  if (globalThis.HimikoCardPresentation?.beginRoll?.() === false) return false;
  const player = P, card = chosen, rollPhase = phase;
  const fast = globalThis.HimikoSettings?.get?.().fastRewards === true;
  const die = document.querySelector('#die');
  let n = 0;
  fateDiceSpin = setInterval(() => {
    if (P !== player || chosen !== card || phase !== rollPhase || state !== 'cards') { cancelFateRoll(); return; }
    // Os dois ritmos mantêm os mesmos 14 quadros e o mesmo sorteio final.
    const face = 1 + (Math.random() * 20 | 0);
    if (die) die.textContent = face;
    if (!fast || n % 4 === 0) sfx('dice');
    if (++n === 14) {
      cancelFateRoll();
      rolled = Math.min(20, 1 + (Math.random() * 20 | 0) + P.diceBonus);
      P.diceBonus = 0;
      showDiceResult();
    }
  }, fast ? 10 : 60);
  return true;
};
function corruptFate(){let next=diceNextThreshold(rolled),cost=Math.max(4,Math.ceil(P.maxHp*.04));if(next<=rolled||P.fateCorruptUsedPhase===phase||P.maxHp-cost<30)return;P.fateCorruptUsedPhase=phase;P.maxHp-=cost;P.hp=Math.min(P.hp,P.maxHp);rolled=next;notice='O DESTINO COBROU '+cost+' DE VIDA MÁXIMA';sfx('secret',.18);showDiceResult()}
function fortuneOverflow(amount,conversion){if(!(amount>0))return;if(typeof grantEndlessMastery==='function')grantEndlessMastery(amount*conversion);else P.damage+=amount*conversion*2}
function applyDiscreteFortune(c,m,d){let k=c[3];if(k==='shots')P.volleyFortune=(P.volleyFortune||0)+.009*m;if(k==='pierce')P.armorPierce=(P.armorPierce||0)+.0175*m}
const fateApplyCard=applyCard;
applyCard=function(c,m,d){let aspect=chosenAspect||cardAspects.pure,cost=0;if(aspect===cardAspects.voracious){cost=Math.max(4,Math.ceil(P.maxHp*.04));P.maxHp=Math.max(30,P.maxHp-cost);P.hp=Math.min(P.hp,P.maxHp)}let power=m*aspect.mult;fateApplyCard(c,power,d);applyDiscreteFortune(c,power,d);let unlocked=unlockTramas(),reward=O.querySelector('.reward');if(reward){reward.innerHTML+=`<br><br><span style="color:${aspect.color}">TEMPERAMENTO ${aspect.name}: ×${aspect.mult.toFixed(2)}${cost?' · -'+cost+' VIDA MÁX.':''}</span>`;if(unlocked.length)reward.innerHTML+=`<br><br><span class="gold">✦ NOVA TRAMA ✦<br>${unlocked.join('<br>')}</span>`}renderInventory()};
const tramaShoot=shoot;
shoot=function(){let before=P.bullets.length;tramaShoot();let made=P.bullets.slice(before);if(!made.length)return;if(P.doctrines.hunt&&P.huntBuff>0)made.forEach(b=>{b.damage*=1.18;b.color='#ff91bd'});for(let i=0,n=typeof rollChanceLayers==='function'?rollChanceLayers(P.volleyFortune):0;i<n;i++)P.bullets.push(bullet('p',P.x,P.y,P.angle,P.projSpeed*.96,P.damage*.72,3,'#9edfff',P.pierce));if(P.doctrines.arsenal&&++P.arsenalCount%10===0){P.bullets.push(bullet('p',P.x,P.y,P.angle,P.projSpeed*.82,P.damage*2.2,7,'#fff0a8',P.pierce+2));particles.push({x:P.x,y:P.y,r:9,life:.3,c:'#fff0a8'})}};
const tramaKill=kill;
kill=function(e){let valid=!e.dead,marked=(e.arcaneMark||0)>0||(e.burnTime||0)>0,ex=e.x,ey=e.y;tramaKill(e);if(!valid)return;if(P.doctrines.hunt)P.huntBuff=2.8;if(P.doctrines.ritual&&marked){enemies.forEach(t=>{if(!t.dead&&t!==e&&Math.hypot(t.x-ex,t.y-ey)<82){t.hp-=P.damage*.48;t.hit=.2}});particles.push({x:ex,y:ey,r:10,life:.34,c:'#c89aff'})}};
const tramaHurt=hurt;
hurt=function(d){if(P.inv>0){tramaHurt(d);return}if(P.doctrines.bastion&&P.runeWard){P.runeWard=false;P.runeWardTimer=8;P.inv=Math.max(P.inv,.3);notice='GUARDA RÚNICA ABSORVEU O IMPACTO';sfx('card');return}let hp=P.hp,shield=P.shield;tramaHurt(d);if(P.doctrines.bastion&&(P.hp<hp||P.shield<shield))P.runeWardTimer=8};
const tramaUpdate=update;
update=function(dt){tramaUpdate(dt);if(state!=='play'||paused||P.bonus)return;P.huntBuff=Math.max(0,(P.huntBuff||0)-dt);if(P.doctrines.bastion&&!P.runeWard){P.runeWardTimer-=dt;if(P.runeWardTimer<=0){P.runeWard=true;P.runeWardTimer=8;notice='GUARDA RÚNICA RESTAURADA'}}};
const tramaDraw=draw;
draw=function(){tramaDraw();if(P.runeWard){x.strokeStyle='#eee8ff';x.lineWidth=2;x.setLineDash([4,3]);x.beginPath();x.arc(P.x,P.y,31,0,Math.PI*2);x.stroke();x.setLineDash([])}if(P.huntBuff>0){x.strokeStyle='#ff8cbf';x.lineWidth=2;x.beginPath();x.arc(P.x,P.y,25+Math.sin(performance.now()/90)*2,0,Math.PI*2);x.stroke()}};
document.querySelector('.hint').textContent='WASD: MOVER · MOUSE: MIRAR · CLIQUE: DISPARAR · ESPAÇO: DASH · Q: MAGIA DA CLASSE · P: PAUSA';
