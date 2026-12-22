/* Despertares lendários: um efeito único para cada uma das 20 cartas. */
secret=function(c){let k=c[3],name=c[0],effects={
damage:()=>P.damage+=18,
health:()=>{P.maxHp+=50;P.hp=Math.min(P.maxHp,P.hp+50)},
shots:()=>P.shots+=3,
echo:()=>P.echo+=.2,
pierce:()=>P.pierce+=3,
speed:()=>{P.speed*=1.35;P.dashCd*=.65},
crit:()=>P.crit+=.32,
projectile:()=>{P.projSpeed*=1.55;P.pierce+=1},
leech:()=>P.bloodAwake=true,
armor:()=>{P.armor+=5;P.shield+=2},
shield:()=>{P.shield+=5;P.phaseShield=true},
gravity:()=>{P.gravity=(P.gravity||0)+.45;P.gravityAwake=true},
thorns:()=>{P.thorns=(P.thorns||0)+18;P.thornsAwake=true},
size:()=>{P.size+=.55;P.damage*=1.18},
curse:()=>{P.damage*=1.5;P.maxHp+=10},
chaos:()=>{P.chaos=(P.chaos||0)+2;P.chaosAwake=true},
lastbreath:()=>{P.lastBreath=true;P.lastBreathAwake=true},
library:()=>{P.libraryAwake=true;P.maxHp+=30;P.hp=Math.min(P.maxHp,P.hp+30)},
physical:()=>{P.physical+=20;P.contactShock=true},
drone:()=>P.drones.forEach(d=>{d.d+=.18;d.s+=.18})
};(effects[k]||(()=>P.damage+=10))();P.evolution=4;renderInventory();sfx('secret',.45);O.innerHTML=`<div class="panel secret"><p class="sub gold">✦ CARTA DESPERTADA ✦</p><p class="reward">${name}<br><br>${awakeningText(k)}<br><br>5 CÓPIAS REUNIDAS.<br>O PODER NÃO USA DADOS.</p><button class="btn" onclick="afterCard()">CONFIRMAR CARTA DESPERTADA</button></div>`};
function awakeningText(k){return{damage:'+18 DANO PERMANENTE',health:'+50 VIDA MÁXIMA E CURA',shots:'+3 PROJÉTEIS',echo:'+20% CHANCE DE ECO',pierce:'+3 PERFURAÇÃO',speed:'+35% VELOCIDADE E DASH MAIS RÁPIDO',crit:'+32% CHANCE DE CRÍTICO',projectile:'+55% VELOCIDADE DE TIRO E +1 PERFURAÇÃO',leech:'ABATES LIBERAM UMA NOVA DE SANGUE QUE FERE INIMIGOS E APAGA PROJÉTEIS',armor:'+5 ARMADURA E +2 ESCUDOS',shield:'+5 ESCUDOS E UM POR FASE',gravity:'CAMPO GRAVITACIONAL LENDÁRIO',thorns:'AURA DE ESPINHOS DEVASTADORA',size:'+55% TAMANHO E +18% DANO',curse:'+50% DANO E +10 VIDA MÁXIMA',chaos:'TRÊS ECOS MÁGICOS POR MAGIA',lastbreath:'ÚLTIMO SUSPIRO APRIMORADO',library:'CINCO CARTAS POR ESCOLHA',physical:'+20 CONTATO E ONDA DE IMPACTO',drone:'TODOS OS DRONES: +18% DANO E VELOCIDADE'}[k]||'+10 DANO'};
makeOffers=function(){let count=P.libraryAwake?5:P.library?4:3;offers=[...cards].sort(()=>Math.random()-.5).slice(0,count)};
const gravityEnemyUpdate=updateEnemy;updateEnemy=function(e,dt){let radius=P.gravityAwake?185:125,slow=0;if(P.gravity&&Math.hypot(e.x-P.x,e.y-P.y)<radius){let force=P.gravity*(P.gravityAwake?1.2:1);slow=force/(1+force)}let sp=e.spd;e.spd*=1-slow;gravityEnemyUpdate(e,dt);e.spd=sp;if(P.contactShock&&Math.hypot(e.x-P.x,e.y-P.y)<e.r+P.r+3){e.hp-=P.physical*.35*dt}};
const chaosCast=cast;cast=function(){let before=P.mana;chaosCast();if(P.chaosAwake&&P.mana<before){for(let i=0;i<2;i++){let kind=1+(Math.random()*3|0);if(kind===1)enemies.forEach(e=>{if(Math.hypot(e.x-P.x,e.y-P.y)<115)e.hp-=P.damage*.55});if(kind===2)P.freeze=Math.max(P.freeze,1.2);if(kind===3)meteors.push({x:mouse.x+r(-70,70),y:mouse.y+r(-70,70),t:.35,r:38})}notice='VÉU DO CAOS DESPERTO'}};
hurt=function(d){if(P.inv>0)return;if(P.shield>0){P.shield--;P.inv=.14;sfx('card');return}let damage=Math.max(1,d-P.armor);if(P.hp-damage<=0&&P.lastBreath&&!P.lastBreathUsed){let power=lastBreathStats();P.lastBreathUsed=true;P.hp=Math.max(1,Math.ceil(P.maxHp*power.hpRatio));P.inv=power.inv;enemies.forEach(e=>{if(Math.hypot(e.x-P.x,e.y-P.y)<power.radius)e.hp-=P.damage*power.damage});enemyBullets=enemyBullets.filter(b=>Math.hypot(b.x-P.x,b.y-P.y)>power.radius+10);particles.push({x:P.x,y:P.y,r:12,life:.8,c:'#ffe29a'});notice=P.lastBreathAwake?'DESPERTAR: FÊNIX ARCANA!':'ÚLTIMO SUSPIRO!';sfx('secret',.35);return}sfx('hit');P.hp-=damage;P.inv=.45;if(P.hp<=0){state='dead';O.style.display='flex';O.innerHTML=`<div class="panel"><h1 class="logo">FIM DO RITUAL</h1><p class="sub">HIMIKO ALCANÇOU A FASE ${phase}</p><button class="btn" onclick="location.reload()">TENTAR NOVAMENTE</button></div>`}};

/* Cartas secretas: uma carta procedural para cada grupo de 5 cartas despertadas. */
P.awakened=P.awakened||[];P.convergences=P.convergences||[];P.pendingConvergence=null;
const convergenceAfter=afterCard,awakeningSecret=secret;
secret=function(c){awakeningSecret(c);let k=c[3];if(!P.awakened.includes(k)){P.awakened.push(k);if(P.awakened.length%5===0)P.pendingConvergence=P.awakened.slice(-5)}};
afterCard=function(){if(P.pendingConvergence){let keys=P.pendingConvergence;P.pendingConvergence=null;showConvergence(keys);return}convergenceAfter()};
function convergenceHash(keys){return keys.join('|').split('').reduce((n,ch)=>((n*31)+ch.charCodeAt(0))>>>0,7)}
function makeConvergence(keys){let h=convergenceHash([...keys].sort()),adjs=['SERÁFICA','ABISSAL','LUNAR','VIOLETA','ETÉREA','CELESTIAL','RÚNICA','DOURADA','SOMBRIA','INFINITA'],nouns=['CONVERGÊNCIA','CONSTELAÇÃO','ECLIPSE','JURAMENTO','ARCADIA','CÁLICE','CATACLISMO','CORAÇÃO','GRIMÓRIO','CICLONE'];let off=['damage','shots','pierce','crit','projectile','size','curse','physical','thorns'].filter(k=>keys.includes(k)).length,guard=['health','leech','armor','shield','lastbreath'].filter(k=>keys.includes(k)).length,arcane=['chaos','gravity','library','echo'].filter(k=>keys.includes(k)).length,motion=['speed','projectile','gravity'].filter(k=>keys.includes(k)).length,drone=keys.includes('drone');return{keys,id:keys.slice().sort().join('-'),name:`${adjs[h%adjs.length]} ${nouns[(h>>>4)%nouns.length]}`,icon:['✦','✧','★','☾','♛'][h%5],damage:7+off*5,armor:Math.floor(guard/2),mana:12+arcane*10,speed:motion*.045,drone,desc:`Forjada pela união de ${keys.length} cartas despertadas: +${7+off*5} dano, +${Math.floor(guard/2)} armadura, +${12+arcane*10} mana máxima${motion?`, +${Math.round(motion*4.5)}% velocidade`:''}${drone?', drones recebem poder adicional':''}.`}}
function showConvergence(keys){let card=makeConvergence(keys);if(P.convergences.includes(card.id)){convergenceAfter();return}P.pendingConvergenceCard=card;O.style.display='flex';O.innerHTML=`<div class="panel secret"><p class="sub gold">✦ CINCO CARTAS DESPERTADAS SE FUNDIRAM ✦</p><div class="icon">${card.icon}</div><h1 class="logo" style="font-size:20px">${card.name}</h1><p class="reward">CARTA SECRETA<br><br>${card.desc}<br><br><span class="gold">ORIGENS: ${keys.map(k=>cards.find(c=>c[3]===k)?.[0]||k).join(' · ')}</span><br><br>EFEITO ÚNICO — SEM D20</p><button class="btn" onclick="takeConvergence()">ACEITAR CARTA SECRETA</button></div>`}
function takeConvergence(){let c=P.pendingConvergenceCard;if(!c)return;P.damage+=c.damage;P.armor+=c.armor;P.maxMana+=c.mana;P.mana=Math.min(P.maxMana,P.mana+c.mana);P.speed*=1+c.speed;if(c.drone){P.drones.forEach(d=>{d.d+=.1;d.s+=.12});if(!P.drones.length)P.drones.push({d:.18,s:1.15,c:0})}P.convergences.push(c.id);P.evolution=4;P.pendingConvergenceCard=null;notice='CARTA SECRETA '+c.name+' ATIVADA';sfx('secret',.45);convergenceAfter()}
