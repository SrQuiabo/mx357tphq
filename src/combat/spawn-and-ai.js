/* Entradas fora da arena, Sentinela local e revisão do Véu do Caos. */
let recentEntryGates=[],entryGatePhase=0;
function farOffscreenEntry(e){
 const bounds=globalThis.HimikoLivingRoom?.snapshot().floorBounds||{left:28,top:61,right:W-28,bottom:H-30},pad=e.r+7;
 if(entryGatePhase!==phase){recentEntryGates=[];entryGatePhase=phase}
 const clear=p=>(!globalThis.HimikoPlayerHitbox||HimikoPlayerHitbox.circleInsideFloor(p.x,p.y,pad))&&!blocks.some(b=>rectHit(p.x,p.y,pad,b));
 const gate=(target,side)=>({side,target,start:side===0?{x:target.x,y:-e.r-18}:side===1?{x:W+e.r+18,y:target.y}:side===2?{x:target.x,y:H+e.r+18}:{x:-e.r-18,y:target.y}});
 const candidates=[];
 // Scan inward from each screen edge to the real floor. The isometric floor
 // does not coincide with its bounding rectangle: random rectangle edges used
 // to fail and every enemy then received the same farthest-corner fallback.
 for(let side=0;side<4;side++)for(let lane=0;lane<=32;lane++){
  const horizontal=side%2===0,t=lane/32;
  for(let inset=pad;inset<(horizontal?bounds.bottom-bounds.top:bounds.right-bounds.left)/2;inset+=8){
   const target=horizontal?{x:bounds.left+pad+t*(bounds.right-bounds.left-2*pad),y:side===0?bounds.top+inset:bounds.bottom-inset}:{x:side===1?bounds.right-inset:bounds.left+inset,y:bounds.top+pad+t*(bounds.bottom-bounds.top-2*pad)};
   if(clear(target)){candidates.push(gate(target,side));break}
  }
 }
 // Retain a valid interior fallback for unusual blocked arenas.
 if(!candidates.length)for(let y=bounds.top+pad;y<=bounds.bottom-pad;y+=24)for(let x=bounds.left+pad;x<=bounds.right-pad;x+=24){
  if(clear({x,y}))candidates.push(gate({x,y},x<W/2?3:1));
 }
 const safe=candidates.filter(g=>Math.hypot(g.target.x-P.x,g.target.y-P.y)>300);
 const pool=safe.length?safe:candidates;
 let best=null,bestScore=-Infinity;
 for(const g of pool){
  let gap=180;
  for(const other of enemies){
   if(other===e||other.dead)continue;
   const target=other.entering&&other.entryTarget?other.entryTarget:other;
   gap=Math.min(gap,Math.hypot(g.target.x-target.x,g.target.y-target.y)-e.r-other.r-14);
   if(other.entering)gap=Math.min(gap,Math.hypot(g.start.x-other.x,g.start.y-other.y)-e.r-other.r-14);
  }
  const recent=recentEntryGates.reduce((min,p)=>Math.min(min,Math.hypot(g.target.x-p.target.x,g.target.y-p.target.y)),180);
  // Clearance wins over randomness or recent-edge preference. No live enemy
 // is moved, and arrival speed, warning and player safety distance stay intact.
  const score=(gap<0?-10000+gap:Math.min(gap,90))+recent*.35-(recentEntryGates.at(-1)?.side===g.side?35:0)+Math.random()*12;
  if(score>bestScore){best=g;bestScore=score}
 }
 return best||gate({x:W/2,y:H/2},0);
}
function sendEnemyFromOutside(e){let gate=farOffscreenEntry(e);recentEntryGates.push(gate);if(recentEntryGates.length>12)recentEntryGates.shift();e.x=gate.start.x;e.y=gate.start.y;e.entryTarget=gate.target;e.entering=true;e.clock=Math.max(e.clock||0,.4);particles.push({x:gate.target.x,y:gate.target.y,r:7,life:.24,c:e.color,vfx:e.bossIdentity===8&&!e.finalDuel?'kraken-entry':undefined})}
deployStrategicEnemy=function(e){sendEnemyFromOutside(e);enemies.push(e);aliveTarget=enemies.length+enemyQueue.length};
const entryBossWave=spawnWave;
spawnWave=function(){entryBossWave();if(phase%BALANCE_CONFIG.cycleLength===0)enemies.forEach(e=>{if(!e.entering)sendEnemyFromOutside(e)});aliveTarget=enemies.length+enemyQueue.length};
const localSentinelUpdate=updateEnemy;
updateEnemy=function(e,dt){if(e.entering){let dx=e.entryTarget.x-e.x,dy=e.entryTarget.y-e.y,d=Math.hypot(dx,dy)||1,s=Math.min(d,e.spd*1.45*dt);e.x+=dx/d*s;e.y+=dy/d*s;if(d<3){e.x=e.entryTarget.x;e.y=e.entryTarget.y;e.entering=false}return}if(e.type==='sentinel'){e.hit-=dt;e.touch-=dt;if(P.freeze>0)return;e.sentinelThink=(e.sentinelThink||0)-dt;let dx=P.x-e.x,dy=P.y-e.y,d=Math.hypot(dx,dy)||1,side=e.sentinelSide||(e.sentinelSide=Math.random()<.5?-1:1);if(e.sentinelThink<=0){e.sentinelThink=r(.5,1.1);e.sentinelSide=Math.random()<.5?-1:1;side=e.sentinelSide}let vx=0,vy=0;if(d<145){vx-=dx/d*.9;vy-=dy/d*.9}else if(d>235){vx+=dx/d*.62;vy+=dy/d*.62}vx+=(-dy/d)*side*.56;vy+=(dx/d)*side*.56;let vl=Math.hypot(vx,vy)||1;move(e,vx/vl*e.spd*dt,vy/vl*e.spd*dt,e.r);e.trap-=dt;if(e.trap<=0){traps.push({x:e.x,y:e.y,r:10,life:6.5,d:30+phase*2.4,arm:.7,armTotal:.7});e.trap=(1.05+r(0,.35))/(e.difficultyAttackTempo||1)}return}localSentinelUpdate(e,dt)};
function chaosEchoScale(stacks){return .34+Math.min(.38,Math.sqrt(Math.max(0,stacks||0))*.065)}
const chaosVerifiedCast=cast;
cast=function(){let stacks=P.chaos||0,awake=!!P.chaosAwake,mana=P.mana;if(stacks){P.chaos=0;P.chaosAwake=false}chaosVerifiedCast();P.chaos=stacks;P.chaosAwake=awake;if(!stacks||P.mana>=mana)return;let power=schoolSpellPower(),echoes=awake?3:1,scale=chaosEchoScale(stacks);for(let i=0;i<echoes;i++){let echo=P.magic;while(echo===P.magic)echo=1+(Math.random()*5|0);if(echo===1)enemies.forEach(e=>{if(Math.hypot(e.x-P.x,e.y-P.y)<118)e.hp-=power*scale});if(echo===2){P.flame=Math.max(P.flame,2.4);P.flamePower=Math.max(P.flamePower||0,power*scale*.48)}if(echo===3){P.hp=Math.min(P.maxHp,P.hp+Math.ceil(P.maxHp*(.035+stacks*.006)))}if(echo===4){enemyBullets=enemyBullets.filter(b=>Math.hypot(b.x-P.x,b.y-P.y)>98);P.inv=Math.max(P.inv,.12)}if(echo===5)meteors.push({x:mouse.x+r(-52,52),y:mouse.y+r(-52,52),t:.3+i*.07,r:31})}notice=awake?'CARNAVAL ARCANO: 3 ECOS':'VÉU DO CAOS: ECO MÁGICO';sfx('spell')};
const chaosCardTotal=cardTotal;
cardTotal=function(c){if(c[3]==='chaos'){let n=P.cards[c[0]]||0;return `${n}/5 · POTÊNCIA ${Math.round((P.chaos||0)*10)/10} · ECO ${Math.round(chaosEchoScale(P.chaos)*100)}% · ${P.chaosAwake?'3 ECOS':'1 ECO'}`}return chaosCardTotal(c)};
let chaosCard=cards.find(c=>c[3]==='chaos');if(chaosCard)chaosCard[2]='Lança um eco mágico aleatório junto da magia usada e recebe +1 de potência. Efeito fixo; esta carta especial não usa D20. O Despertar cria 3 ecos.';
