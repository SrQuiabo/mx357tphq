/* A pressão sobe gradualmente até a fase 39, incluindo a volta do primeiro boss. */
const earlyGameEnemy=makeEnemy;
makeEnemy=function(type,boss=false,mini=false){let e=earlyGameEnemy(type,boss,mini);if(!boss){let pressure=BALANCE_CONFIG.earlyPressure(Math.floor((phase-1)/BALANCE_CONFIG.cycleLength),(phase-1)%BALANCE_CONFIG.cycleLength+1,P.gameDifficulty);e.hp*=pressure.health;e.max=e.hp;e.spd*=pressure.speed;e.contact*=pressure.damage;e.shot*=pressure.damage;e.earlyAttackInterval=pressure.attackInterval}return e};
const earlyGameSpawn=spawnWave;
spawnWave=function(){earlyGameSpawn();if(phase<BALANCE_CONFIG.cycleLength){let mini=enemies.filter(e=>e.mini),regular=enemies.filter(e=>!e.mini&&!e.boss),target=Math.min(regular.length,3+Math.ceil(phase*.65));enemies=[...regular.slice(0,target),...mini];aliveTarget=enemies.length;notice='FASE '+phase+' · RITUAL INICIAL'}};
