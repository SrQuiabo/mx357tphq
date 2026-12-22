/* Ritmo de combate, blindagem de tanques, Sniper tático e dash direcional. */
const briskEnemyFactory=makeEnemy;
makeEnemy=function(type,boss=false,mini=false){let e=briskEnemyFactory(type,boss,mini);if(!boss&&!mini){e.hp*=.5;e.max=e.hp;if(e.type==='tank'){e.pierceGuard=3+(e.elite?1:0);e.bulletArmor=.28;e.color=e.elite?'#ffe47d':'#ffd18b'}if(e.type==='sniper'){e.sniperCharge=3;e.sniperDash=0;e.rate=3;e.clock=3}}return e};
const cappedSniperWave=spawnWave;
spawnWave=function(){cappedSniperWave();let seen=0;for(let i=0;i<enemyQueue.length;i++)if(enemyQueue[i].type==='sniper'&&++seen>3)enemyQueue[i]=makeEnemy('duelist');for(let i=0;i<enemies.length;i++)if(enemies[i].type==='sniper'&&++seen>3)enemies[i]=makeEnemy('duelist');aliveTarget=enemies.length+enemyQueue.length};
function sniperDashAway(e){let away=Math.atan2(e.y-P.y,e.x-P.x)+r(-.55,.55);e.sniperDash=.24;e.sniperDashAngle=away;e.tele=0;particles.push({x:e.x,y:e.y,r:12,life:.32,ring:true,c:'#ff5ea8'})}
const smartEnemyTurn=updateEnemy;
updateEnemy=function(e,dt){
if(e.type==='sniper'){
  e.hit-=dt;e.touch-=dt;if(P.freeze>0)return;
  if(e.sniperDash>0){
    e.sniperAimLocked=false;
    e.sniperDash-=dt;
    move(e,Math.cos(e.sniperDashAngle)*e.spd*7.4*dt,Math.sin(e.sniperDashAngle)*e.spd*7.4*dt,e.r);
    if(e.sniperDash<=0){e.sniperCharge=e.sniperChargeDuration||3;e.tele=1}
    return;
  }
  e.sniperCharge=(e.sniperCharge===undefined?(e.sniperChargeDuration||3):e.sniperCharge)-dt;
  e.tele=1;
  if(!e.sniperAimLocked){
    e.teleX=P.x;e.teleY=P.y;
    const lockWindow=globalThis.HimikoAdvancedViruses?.reactionProfile?.().sniperLock || 0;
    if(lockWindow>0&&e.sniperCharge<=lockWindow){
      if(globalThis.HimikoAdvancedViruses?.reserveWindup?.()===false){
        e.sniperCharge=lockWindow;e.attackLabel='MIRA';return;
      }
      e.sniperAimLocked=true;
      // Guarantee the whole reaction window, even if a long frame crossed it.
      e.sniperCharge=lockWindow;
    }
  }
  e.attackLabel=e.sniperAimLocked?'ALVO FIXADO':'MIRA '+Math.max(0,Math.ceil(e.sniperCharge))+'s';
  if(e.sniperCharge<=0){e.tele=0;enemyShoot(e);e.sniperAimLocked=false;sniperDashAway(e)}
  return;
}
if(e.type==='sentinel'){e.hit-=dt;e.touch-=dt;if(P.freeze>0)return;e.sentinelThink=(e.sentinelThink||0)-dt;let mdx=P.dashMoveX||0,mdy=P.dashMoveY||0,tx=P.x+mdx*58,ty=P.y+mdy*58,dx=tx-e.x,dy=ty-e.y,d=Math.hypot(dx,dy)||1,strafe=(e.sentinelSide||(e.sentinelSide=Math.random()<.5?-1:1));if(e.sentinelThink<=0){e.sentinelThink=r(.5,1.1);e.sentinelSide=Math.random()<.5?-1:1;strafe=e.sentinelSide}let vx=0,vy=0;if(d<145){vx-=dx/d*.9;vy-=dy/d*.9}else if(d>235){vx+=dx/d*.62;vy+=dy/d*.62}vx+=(-dy/d)*strafe*.56;vy+=(dx/d)*strafe*.56;let vl=Math.hypot(vx,vy)||1;move(e,vx/vl*e.spd*dt,vy/vl*e.spd*dt,e.r);e.trap-=dt;if(e.trap<=0){let trapX=Math.max(14,Math.min(W-14,tx)),trapY=Math.max(64,Math.min(H-14,ty)),spot={x:trapX,y:trapY,r:10};if(wall(spot)){trapX=e.x;trapY=e.y}traps.push({x:trapX,y:trapY,r:10,life:6.5,d:30+phase*2.4});e.trap=1.05+r(0,.35)}return}
smartEnemyTurn(e,dt)};

/* Choque entre projéteis: perfuração é uma reserva de carga, não uma licença
   para atravessar outros tiros. Tiros com o mesmo nível se apagam. O nível
   maior absorve a carga do menor; todo tiro sem perfuração ainda custa uma
   carga. Assim, um nível 5 segura exatamente cinco tiros de nível 0. */
function projectilePierceLevel(projectile){return Math.max(0,Math.floor(Number(projectile?.p)||0))}
function resolveProjectileClash(playerShot,enemyShot){
  const player=projectilePierceLevel(playerShot),enemy=projectilePierceLevel(enemyShot);
  if(player===enemy)return{playerSurvives:false,enemySurvives:false,playerPierce:0,enemyPierce:0,kind:'equal'};
  if(player>enemy){
    const remaining=player-Math.max(1,enemy);
    playerShot.p=Math.max(0,remaining);
    return{playerSurvives:remaining>0,enemySurvives:false,playerPierce:Math.max(0,remaining),enemyPierce:0,kind:'player'};
  }
  const remaining=enemy-Math.max(1,player);
  enemyShot.p=Math.max(0,remaining);
  return{playerSurvives:false,enemySurvives:remaining>0,playerPierce:0,enemyPierce:Math.max(0,remaining),kind:'enemy'};
}
globalThis.HimikoProjectileClash=Object.freeze({version:'1.2.0-pierce-charge',level:projectilePierceLevel,resolve:resolveProjectileClash});
/* Relative swept paths catch shots crossing between frames, not only endpoints. */
function projectilePathHits(a,b){
  const ax=Number.isFinite(a.previousX)?a.previousX:a.x,ay=Number.isFinite(a.previousY)?a.previousY:a.y;
  const bx=Number.isFinite(b.previousX)?b.previousX:b.x,by=Number.isFinite(b.previousY)?b.previousY:b.y;
  const sx=ax-bx,sy=ay-by,dx=(a.x-ax)-(b.x-bx),dy=(a.y-ay)-(b.y-by);
  const len=dx*dx+dy*dy,t=len?Math.max(0,Math.min(1,-(sx*dx+sy*dy)/len)):0;
  return (sx+t*dx)**2+(sy+t*dy)**2<(a.r+b.r)**2;
}
// Sample the swept segment at <= half a radius, using the existing wall
// contract (including its rounded corners). Thin scenery cannot be skipped.
function projectilePathBlocked(b){
  const sx=Number.isFinite(b.previousX)?b.previousX:b.x,sy=Number.isFinite(b.previousY)?b.previousY:b.y;
  if(!blocks.length)return wall(b)||wall({x:sx,y:sy,r:b.r});
  const dx=b.x-sx,dy=b.y-sy,steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/Math.max(1,(b.r||2)*.5)));
  for(let i=0;i<=steps;i++)if(wall({x:sx+dx*i/steps,y:sy+dy*i/steps,r:b.r}))return true;
  return false;
}
updateBullets=function(dt){
  for(const b of [...P.bullets,...enemyBullets]){
    b.previousX=b.x;b.previousY=b.y;
    if(b.homing){const a=Math.atan2(P.y-18-b.y,P.x-b.x),c=Math.atan2(b.vy,b.vx),d=Math.atan2(Math.sin(a-c),Math.cos(a-c)),turn=1-Math.pow(1-.035,Math.max(0,dt)*60);b.vx=Math.cos(c+d*turn)*b.speed;b.vy=Math.sin(c+d*turn)*b.speed}
    /* O Santuário de Dados reduz a velocidade de tiros hostis sem apagá-los.
       A desaceleração persiste por pouco tempo após o projétil deixar a zona. */
    let sanctuarySlow=b.owner==='e'?Math.max(0,b.sanctuarySlow||0):0;
    b.x+=b.vx*dt*(1-sanctuarySlow);b.y+=b.vy*dt*(1-sanctuarySlow);b.life-=dt;
    if(b.sanctuarySlow)b.sanctuarySlow=Math.max(0,b.sanctuarySlow-dt*.55);
  }
  // Portal interception sees swept movement before walls or enemy damage consume the shot.
  globalThis.HimikoKrakenBattle?.interceptShots();
  P.bullets=P.bullets.filter(b=>b.life>0&&!projectilePathBlocked(b));
  enemyBullets=enemyBullets.filter(b=>b.life>0&&(b.krakenTraversed||!projectilePathBlocked(b)));
  for(let i=P.bullets.length-1;i>=0;i--){
    const playerShot=P.bullets[i];if(!playerShot)continue;
    for(let j=enemyBullets.length-1;j>=0;j--){
      const enemyShot=enemyBullets[j];
      // Hydra mouth shots are aimed directly at the player. Ordinary player
      // fire erasing them made the authored release animation look like a dry fire.
      if(enemyShot.hydraOwner)continue;
      if(!projectilePathHits(playerShot,enemyShot))continue;
      const clash=resolveProjectileClash(playerShot,enemyShot);
      if(!clash.playerSurvives)P.bullets.splice(i,1);
      if(!clash.enemySurvives)enemyBullets.splice(j,1);
      break;
    }
  }
  globalThis.HimikoKrakenBattle?.resolveReturns();
  globalThis.HimikoKrakenColossus?.resolveBombs();
  globalThis.HimikoAngelGuard?.interceptShots();
  globalThis.HimikoAngelRelic?.interceptShots();
  for(let i=P.bullets.length-1;i>=0;i--){let b=P.bullets[i];if(!b)continue;if(!b.hitEnemies)b.hitEnemies=new Set();for(let e of enemies){if(e.dead||b.hitEnemies.has(e)||(globalThis.HimikoHydraBattle?.handles(e)?!HimikoHydraBattle.hit(e,b):globalThis.HimikoKrakenBattle?.handles(e)?!HimikoKrakenBattle.hit(e,b):globalThis.HimikoBotnetBattle?.handles(e)?!HimikoBotnetBattle.hit(e,b):!projectilePathHits(b,e)))continue;let criticalChance=Math.max(0,P.crit||0),critResult=typeof rollCritical==='function'?rollCritical(criticalChance):{layers:Math.random()<criticalChance?1:0,multiplier:Math.random()<criticalChance?2:1},critical=critResult.layers>0,raw=b.damage*critResult.multiplier,armor=Math.max(0,(e.bulletArmor||0)*(1-(P.armorPierce||0))),damage=raw*(1-armor);if(critical&&typeof markCriticalDamage==='function')markCriticalDamage(e,damage);e.hp-=damage;e.hit=.1;b.hitEnemies.add(e);if(e.reflect&&Math.random()<e.reflect)enemyBullets.push(bullet('e',e.x,e.y,Math.atan2(P.y-e.y,P.x-e.x),220,damage*.55,3,e.color,0));let guard=e.pierceGuard||0;if(b.p<=guard){P.bullets.splice(i,1);break}b.p-=guard+1}}
  /* Durante a passagem fantasma, tiros atravessam a Himiko sem causar dano
     nem desaparecer. Assim o dash não vira uma forma acidental de limpar a
     arena de projéteis. */
  for(let i=enemyBullets.length-1;i>=0;i--){let b=enemyBullets[i],hit=globalThis.HimikoPlayerHitbox?HimikoPlayerHitbox.intersectsProjectile(b):projectilePathHits(b,P);if(hit&&!P.dashGhost){if(typeof withFeedbackDamageContext==='function')withFeedbackDamageContext({kind:'projectile',actor:b},()=>hurt(b.damage));else hurt(b.damage);enemyBullets.splice(i,1)}}
};
const dashDirectionUpdate=update;
update=function(dt){dashDirectionUpdate(dt);if(state!=='play'||paused||P.bonus)return;let dx=(globalThis.HimikoControls?.movement?.().x??((key.d||key.arrowright?1:0)-(key.a||key.arrowleft?1:0))),dy=(globalThis.HimikoControls?.movement?.().y??((key.s||key.arrowdown?1:0)-(key.w||key.arrowup?1:0)));if(dx||dy){let l=Math.hypot(dx,dy);P.dashMoveX=dx/l;P.dashMoveY=dy/l}};
window.addEventListener('keydown',e=>{let dashKey=globalThis.HimikoControls?.matches?.(e,'dash')??e.code==='Space';if(!dashKey||state!=='play'||paused||P.bonus||P.threadSuppressed>0)return;if(!globalThis.HimikoDash)return;e.preventDefault();e.stopImmediatePropagation();HimikoDash.start()},true);
