/* Ondas escalonadas e a nova classe Sniper. */
let enemyQueue=[],spawnTicker=0;
const sniperTypeRoll=enemyType;
/* O Sniper pertence ao segundo ciclo: nenhuma rolagem indireta pode antecipá-lo. */
enemyType=function(){if(phase>BALANCE_CONFIG.cycleLength&&Math.random()<.12)return'sniper';return sniperTypeRoll()};
const sniperEnemyFactory=makeEnemy;
makeEnemy=function(type,boss=false,mini=false){if(type!=='sniper')return sniperEnemyFactory(type,boss,mini);let e=sniperEnemyFactory('duelist',false,mini);e.type='sniper';e.mark='N';e.color='#ff5ea8';e.r=11;e.hp*=.52;e.max=e.hp;e.spd*=1.32;e.contact=Math.max(4,e.contact*.28);e.shot*=2.2;e.rate=2.35;e.bs=535;e.clock=r(.55,1.45);e.sniperRange=292;return e};
function activeEnemyCap(){return phase<=10?4+Math.floor(phase*.4):Math.min(12,6+Math.floor(phase*.18))}
function deployStrategicEnemy(e){let best=null,bestScore=e.type==='sniper'?-Infinity:Infinity;for(let i=0;i<10;i++){let p=edgeFree(),d=Math.hypot(p.x-P.x,p.y-P.y),score=e.type==='sniper'?d:Math.abs(d-270);if(e.type==='tank')score=d;if(e.type==='sniper'?score>bestScore:score<bestScore){best=p;bestScore=score}}if(best){e.x=best.x;e.y=best.y}e.clock=Math.max(e.clock,.42);particles.push({x:e.x,y:e.y,r:7,life:.25,c:e.color});enemies.push(e)}
function releaseQueuedEnemies(count=1){for(let i=0;i<count&&enemyQueue.length&&enemies.length<activeEnemyCap();i++)deployStrategicEnemy(enemyQueue.shift());aliveTarget=enemies.length+enemyQueue.length}
const staggeredWaveSpawn=spawnWave;
spawnWave=function(){staggeredWaveSpawn();if(phase%BALANCE_CONFIG.cycleLength===0){enemyQueue=[];return}let all=[...enemies],tanks=all.filter(e=>e.type==='tank');if(!tanks.length&&all.length){all[0]=makeEnemy('tank');tanks=[all[0]]}let rest=all.filter(e=>e.type!=='tank');all=[...tanks,...rest];enemyQueue=all.slice();enemies=[];releaseQueuedEnemies(activeEnemyCap());notice='FASE '+phase+' · TANQUES NA LINHA DE FRENTE'};
const queuedLevelCard=levelCard;
levelCard=function(){if(state==='play'&&enemyQueue.length){releaseQueuedEnemies(1);return}queuedLevelCard()};
const stagedWaveUpdate=update;
update=function(dt){stagedWaveUpdate(dt);if(state!=='play'||P.bonus||!enemyQueue.length)return;spawnTicker-=dt;if(enemies.length<activeEnemyCap()&&spawnTicker<=0){spawnTicker=.32;releaseQueuedEnemies(1)}else aliveTarget=enemies.length+enemyQueue.length};
const meleeAndSniperUpdate=updateEnemy;
function sniperReposition(e){let dx=e.x-P.x,dy=e.y-P.y,d=Math.hypot(dx,dy)||1,a=Math.atan2(dy,dx)+r(-.62,.62);for(let i=0;i<5;i++)move(e,Math.cos(a)*22,Math.sin(a)*22,e.r);particles.push({x:e.x,y:e.y,r:8,life:.25,c:'#ff5ea8'})}
updateEnemy=function(e,dt){if(e.type==='tank'||e.type==='duelist'){let type=e.type,rate=e.rate;e.type='assassin';e.rate=0;meleeAndSniperUpdate(e,dt);e.type=type;e.rate=rate;return}if(e.type==='sniper'){let tele=e.tele,type=e.type;e.type='duelist';meleeAndSniperUpdate(e,dt);e.type=type;let dx=e.x-P.x,dy=e.y-P.y,d=Math.hypot(dx,dy)||1;if(d<e.sniperRange-35)move(e,dx/d*e.spd*1.35*dt,dy/d*e.spd*1.35*dt,e.r);else if(d>e.sniperRange+65)move(e,-dx/d*e.spd*.52*dt,-dy/d*e.spd*.52*dt,e.r);if(tele<=0&&e.tele>0){e.tele=.32;e.attackLabel='MIRA LASER'}if(tele>0&&e.tele<=0)sniperReposition(e);return}meleeAndSniperUpdate(e,dt)};
function drawSniperLayout(e){if(e.type!=='sniper')return;let a=Math.atan2(P.y-e.y,P.x-e.x);x.save();x.translate(e.x,e.y);x.rotate(a);x.fillStyle='#ff5ea8';x.fillRect(4,-3,25,6);x.fillStyle='#ffe29a';x.fillRect(22,-1,10,2);x.strokeStyle='#ffb4df';x.strokeRect(7,-9,9,7);x.restore();if(e.tele>0){x.strokeStyle='#ff5ea8';x.setLineDash([3,3]);x.beginPath();x.moveTo(e.x,e.y);x.lineTo(e.teleX,e.teleY);x.stroke();x.setLineDash([])}}
const sniperLayoutDraw=draw;
draw=function(){sniperLayoutDraw();[...enemies].sort((a,b)=>a.y-b.y).forEach(drawSniperLayout)};
