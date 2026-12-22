/* Cinco magias iniciais — custo definitivo definido pela classe. */
P.magic=P.magic||0;P.magicCooldown=0;P.flame=0;P.blessing=0;P.stone=0;P.stoneArmor=0;
const oldStartMagic=start;
function magicMenu(){state='start';O.style.display='flex';O.innerHTML=`<div class="panel"><h1 class="logo">ESCOLHA SUA CLASSE</h1><p class="sub">A CLASSE DEFINE O PERFIL INICIAL E A MAGIA EXCLUSIVA.</p><div class="cards">${Object.entries(magicBook).map(([id,m])=>`<button class="card" onclick="chooseMagic(${id})"><div class="icon" style="color:${m.color}">${m.icon}</div><h2>${m.name}</h2><p>${m.desc}</p><small>CUSTO DEFINIDO PELA CLASSE</small></button>`).join('')}</div></div>`}
function chooseMagic(id){P.magic=id;P.spell=id;notice='MAGIA INICIAL: '+magicBook[id].name;oldStartMagic()}
start=function(){if(!P.magic){magicMenu();return}oldStartMagic()};
const normalMagicCast=cast;
cast=function(){if(P.bonus||state!=='play'||paused||P.magicCooldown>0)return;let cost=typeof classMagicCost==='function'?classMagicCost():25;if(P.mana<cost)return;P.mana-=cost;P.magicCooldown=.45;sfx('spell');let id=P.magic;
if(id===1){let radius=155+(P.gravityAwake?35:0);enemies.forEach(e=>{let d=Math.hypot(e.x-P.x,e.y-P.y);if(d<radius){e.hp-=P.damage*3.4*(1-d/(radius*1.35));e.hit=.35}});particles.push({x:P.x,y:P.y,r:10,life:.52,c:'#ae8cff'});notice='NOVA ARCANA'}
if(id===2){P.flame=Math.max(P.flame,6);notice='MANTO DE CHAMAS'}
if(id===3){if(P.blessing<=0){P.blessArmor=3;P.armor+=P.blessArmor;P.speed*=1.22;P.blessedSpeed=true}P.blessing=Math.max(P.blessing,7);P.hp=Math.min(P.maxHp,P.hp+Math.ceil(P.maxHp*.18));P.mana=Math.min(P.maxMana,P.mana+8);notice='BÊNÇÃO: CURA + PODER + AGILIDADE + RESISTÊNCIA'}
if(id===4){if(P.stone<=0){P.stoneArmor=8;P.armor+=P.stoneArmor}P.stone=Math.max(P.stone,7);notice='PELE DE PEDRA'}
if(id===5){for(let i=0;i<5;i++)meteors.push({x:mouse.x+r(-72,72),y:mouse.y+r(-72,72),t:.38+i*.12,r:42+(P.gravityAwake?10:0)});notice='CHUVA ESTELAR'}
if(P.chaos){let echo=1+(Math.random()*5|0);if(echo!==id){if(echo===1)enemies.forEach(e=>{if(Math.hypot(e.x-P.x,e.y-P.y)<90)e.hp-=P.damage*.55});if(echo===2)P.flame=Math.max(P.flame,2.5);if(echo===3){P.hp=Math.min(P.maxHp,P.hp+8);P.blessing=Math.max(P.blessing,2)}if(echo===4){if(P.stone<=0){P.stoneArmor=4;P.armor+=4}P.stone=Math.max(P.stone,2)}if(echo===5)meteors.push({x:mouse.x+r(-50,50),y:mouse.y+r(-50,50),t:.32,r:28});notice='VÉU DO CAOS: ECO MÁGICO'}}};
const magicEffectUpdate=update;
update=function(dt){magicEffectUpdate(dt);if(state!=='play'||paused||P.bonus)return;P.magicCooldown-=dt;P.flame=Math.max(0,P.flame-dt);P.blessing=Math.max(0,P.blessing-dt);if(P.blessing<=0&&P.blessedSpeed){P.speed/=1.22;P.blessedSpeed=false;P.armor-=P.blessArmor||0;P.blessArmor=0;notice='BÊNÇÃO ENCERRADA'}if(P.stone>0){P.stone-=dt;if(P.stone<=0&&P.stoneArmor){P.armor-=P.stoneArmor;P.stoneArmor=0;notice='PELE DE PEDRA DESFEITA'}}if(P.flame>0){let radius=58+(P.thornsAwake?22:0);enemies.forEach(e=>{if(Math.hypot(e.x-P.x,e.y-P.y)<radius+e.r){e.hp-=(P.physical*1.65+(P.thorns||0))*dt;e.burn=(e.burn||0)+dt;e.hit=.08}})}if(P.blessing>0){particles.push({x:P.x+r(-18,18),y:P.y+r(-23,20),r:1,life:.14,c:'#80dfff'})}};
const blessedShoot=shoot;
shoot=function(){let before=P.bullets.length;blessedShoot();if(P.blessing>0)for(let i=before;i<P.bullets.length;i++)P.bullets[i].damage*=1.3};
const stoneHurt=hurt;
hurt=function(d){let hp=P.hp;stoneHurt(d);let taken=Math.max(0,hp-P.hp);if(P.stone>0&&taken){let reflect=taken*(P.stone>=6?.95:.5);enemies.forEach(e=>{if(Math.hypot(e.x-P.x,e.y-P.y)<170)e.hp-=reflect});particles.push({x:P.x,y:P.y,r:8,life:.3,c:'#bcb7d5'})}};
const magicDraw=draw;
draw=function(){magicDraw();let m=magicBook[P.magic]||magicBook[1],hud=document.querySelector('#resources'),cost=typeof classMagicCost==='function'?classMagicCost():25;if(hud)hud.textContent='✦ '+(P.coins||0)+'  ·  '+m.name+' ['+(globalThis.HimikoControls?.label?.('cast')||'Q')+' · '+cost+' MANA]';if(P.bonus||state==='bonusResult')return;if(P.flame>0){x.strokeStyle='#ff8b68';x.lineWidth=2;x.beginPath();x.arc(P.x,P.y,28+Math.sin(performance.now()/80)*3,0,7);x.stroke()}if(P.blessing>0){x.strokeStyle='#80dfff';x.lineWidth=2;x.strokeRect(P.x-21,P.y-24,42,48)}if(P.stone>0){x.strokeStyle='#bcb7d5';x.lineWidth=3;x.strokeRect(P.x-20,P.y-23,40,46)}};
window.addEventListener('keydown',e=>{if(['1','2','3','4','5'].includes(e.key)&&P.magic){P.magic=+e.key;P.spell=P.magic;notice='MAGIA: '+magicBook[P.magic].name}});
const visibleEventChoice=eventChoice;
eventChoice=function(){O.style.display='flex';visibleEventChoice()};
const safeBossAfterCard=afterCard;
afterCard=function(){if(phase%BALANCE_CONFIG.cycleLength===0&&P.bossRewardShownPhase===phase){if(P.bonus)return;if(bonusDonePhase===phase){state='event';eventChoice()}else startBonus();return}safeBossAfterCard()};
let gameHint=document.querySelector('.hint');if(gameHint)gameHint.textContent='WASD: MOVER · MOUSE: MIRAR · CLIQUE: DISPARAR · ESPAÇO: DASH · Q: MAGIA · 1–5: TROCAR MAGIA · P: PAUSA';
magicMenu();
