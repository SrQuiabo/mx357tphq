function drawBullet(b){
 let angle=Math.atan2(b.vy||0,b.vx||1);x.save();x.translate(b.x,b.y);x.rotate(angle);
 if(b.visual==='tankShot'){
  /* Ameaça pesada: orbe vermelho-alaranjado, cauda escura e núcleo pulsante. */
  let pulse=1+Math.sin(performance.now()/75)*.12,rad=(b.r+2)*pulse;
  x.fillStyle='#4a1020';x.fillRect(-rad*2.4,-rad*.65,rad*1.7,rad*1.3);
  x.fillStyle='#ff3e55';x.beginPath();x.arc(0,0,rad,0,Math.PI*2);x.fill();
  x.strokeStyle='#ffb04a';x.lineWidth=2;x.beginPath();x.arc(0,0,rad+2,0,Math.PI*2);x.stroke();
  x.fillStyle='#fff1ba';x.fillRect(-2,-2,4,4)
 }else if(b.visual==='droneShot'){
  /* Projétil aliado: lança ciano estreita com duas asas, sem ocupar o chão. */
  let rad=Math.max(3,b.r);x.fillStyle='#073a4d';x.fillRect(-rad*2,-2,rad*2,4);
  x.fillStyle='#5af3ff';x.beginPath();x.moveTo(rad+4,0);x.lineTo(-rad,-rad);x.lineTo(-rad,rad);x.closePath();x.fill();
  x.fillStyle='#d9ffff';x.fillRect(0,-1,rad+2,2);x.fillStyle='#57aaff';x.fillRect(-rad-2,-rad-1,3,3);x.fillRect(-rad-2,rad-2,3,3)
 }else if(b.visual==='shadowShot'){
  /* Eco Umbral: fragmento violeta com núcleo ciano, diferente dos drones. */
  let rad=Math.max(3,b.r),pulse=1+Math.sin(performance.now()/82)*.12;
  x.globalAlpha=.86;x.fillStyle='#170a31';x.beginPath();x.moveTo((rad+5)*pulse,0);x.lineTo(-rad*1.8,-rad);x.lineTo(-rad*.8,0);x.lineTo(-rad*1.8,rad);x.closePath();x.fill();
  x.strokeStyle='#8d5cff';x.lineWidth=2;x.stroke();x.fillStyle='#68e7ff';x.fillRect(-1,-1,rad+3,2)
 }else if(b.visual==='satelliteShot'){
  /* Réplica do Satélite de Mira: distinta do tiro normal e dos drones. */
  let rad=Math.max(3,b.r),pulse=1+Math.sin(performance.now()/72)*.1;
  x.fillStyle='#372b19';x.beginPath();x.moveTo(rad*2.4*pulse,0);x.lineTo(-rad*1.55,-rad*.9);x.lineTo(-rad*.65,0);x.lineTo(-rad*1.55,rad*.9);x.closePath();x.fill();
  x.strokeStyle='#fff0a8';x.lineWidth=2;x.stroke();x.fillStyle='#fffce1';x.fillRect(0,-1,rad+3,2);
 }else if(b.visual==='satelliteRail'){
  /* Canhão orbital da maestria: longo, perfurante e imediatamente distinto. */
  let rad=Math.max(4,b.r),pulse=1+Math.sin(performance.now()/48)*.08;
  x.globalAlpha=.94;x.fillStyle='#5a4314';x.fillRect(-rad*4.4,-rad*.75,rad*4.8,rad*1.5);
  x.fillStyle='#fff2a1';x.beginPath();x.moveTo(rad*4.2*pulse,0);x.lineTo(-rad*.5,-rad);x.lineTo(-rad*1.7,0);x.lineTo(-rad*.5,rad);x.closePath();x.fill();
  x.strokeStyle='#ffffff';x.lineWidth=1.5;x.stroke();x.fillStyle='#fff';x.fillRect(rad*.5,-1,rad*2.8,2);
 }else if(b.visual==='arcaneConduitShot'){
  /* Condutor único: um losango rúnico compacto, diferente de uma rajada. */
  let rad=Math.max(3,b.r),pulse=1+Math.sin(performance.now()/66)*.1;
  x.globalAlpha=.9;x.fillStyle='#241145';x.beginPath();x.moveTo(rad*2.5*pulse,0);x.lineTo(0,-rad);x.lineTo(-rad*1.5,0);x.lineTo(0,rad);x.closePath();x.fill();
  x.strokeStyle='#c59bff';x.lineWidth=2;x.stroke();x.fillStyle='#f4e8ff';x.fillRect(rad*.35,-1,rad+2,2);
 }else if(b.visual==='kineticAfterimage'){
  /* Réplica violeta menor que o tiro real; comunica a passiva sem cobrir a
     Himiko ou competir com o traçador principal. */
  let rad=Math.max(3,b.r),pulse=1+Math.sin(performance.now()/58)*.1;
  x.globalAlpha=.58;x.fillStyle='#16082c';x.beginPath();x.moveTo(rad*2.5*pulse,0);x.lineTo(-rad*2,-rad*.86);x.lineTo(-rad*.7,0);x.lineTo(-rad*2,rad*.86);x.closePath();x.fill();
  x.strokeStyle='#a777ff';x.lineWidth=1.5;x.stroke();x.globalAlpha=.76;x.fillStyle='#e1d0ff';x.fillRect(-rad*.1,-1,rad+2,2);
 }else if(b.visual==='pulseRifleShot'){
  /* Rifle de Pulso: o comprimento do traço revela a potência por distância. */
  let rad=Math.max(3,b.r),power=b.classRangeScale||.65;
  x.globalAlpha=.88;x.fillStyle=power>=1?'#6b571c':'#332d20';x.fillRect(-rad*2.2,-rad*.7,rad*2.5,rad*1.4);
  x.fillStyle=power>=1.18?'#fff5a8':'#ffe29a';x.beginPath();x.moveTo(rad*(2.4+power),0);x.lineTo(-rad*.7,-rad*.8);x.lineTo(-rad*.25,0);x.lineTo(-rad*.7,rad*.8);x.closePath();x.fill();
  x.fillStyle='#ffffff';x.fillRect(rad*.15,-1,rad+3,2);
 }else{
  x.fillStyle=b.color;x.fillRect(-b.r,-b.r,b.r*2,b.r*2);x.fillStyle='#fff';x.fillRect(-1,-1,2,2)
 }
 x.restore()
}
function drawGroundFragment(f){
 /* Recurso estacionário: pequena runa vazada e dessaturada, nunca um projétil. */
 let pulse=.62+Math.sin(performance.now()/210+f.x*.03)*.1;x.save();x.translate(f.x,f.y);x.globalAlpha=pulse;
 x.fillStyle='#17121e';x.beginPath();x.moveTo(0,-5);x.lineTo(5,0);x.lineTo(0,5);x.lineTo(-5,0);x.closePath();x.fill();
 x.strokeStyle='#a795bb';x.lineWidth=1;x.stroke();x.fillStyle='#d7c8e5';x.fillRect(-1,-1,2,2);x.restore()
}
function drawEnemyGrounding(e){
 if(e.dead||e.entering||(e.boss&&(e.bossIdentity===0||e.bossIdentity===1)))return;let width=e.boss?e.r*1.45:e.type==='tank'?e.r*1.2:e.r*.95,height=e.boss?8:5;
 x.save();x.globalAlpha=e.boss?.38:.28;x.fillStyle='#05030a';x.beginPath();x.ellipse(e.x,e.y+e.r*.72,width,height,0,0,Math.PI*2);x.fill();
 x.globalAlpha=e.elite?.32:.18;x.strokeStyle=e.elite?'#ffe29a':e.color;x.lineWidth=1;x.beginPath();x.ellipse(e.x,e.y+e.r*.72,width+3,height+1,0,0,Math.PI*2);x.stroke();

 x.restore()
}
function drawEnemyRank(e){
 if(!e.elite||e.dead||e.entering)return;
 const width=e.boss?e.r*1.45:e.type==='tank'?e.r*1.2:e.r*.95;
 x.save();x.globalAlpha=1;x.beginPath();
 for(const side of[-1,1]){
  const px=e.x+side*(width+8),py=e.y+e.r*.72;
  x.moveTo(px,py-5);x.lineTo(px+4,py);x.lineTo(px,py+5);x.lineTo(px-4,py);x.closePath();
 }
 x.strokeStyle='#100d18';x.lineWidth=4;x.stroke();
 x.strokeStyle='#fff1c9';x.lineWidth=1.5;x.stroke();x.restore();
}
function drawEnemyEntry(e){
 if(!e.entering||!e.entryTarget)return;
 const q=e.entryTarget,size=Math.max(12,e.r),a=Math.atan2(q.y-e.y,q.x-e.x);
 x.save();x.translate(q.x,q.y);x.rotate(a);x.globalAlpha=.95;x.setLineDash([4,4]);
 x.beginPath();x.arc(0,0,size,0,Math.PI*2);
 x.strokeStyle='#100d18';x.lineWidth=4;x.stroke();x.strokeStyle='#fff1c9';x.lineWidth=1.5;x.stroke();x.setLineDash([]);
 x.beginPath();x.moveTo(-5,-5);x.lineTo(2,0);x.lineTo(-5,5);
 x.strokeStyle='#100d18';x.lineWidth=4;x.stroke();x.strokeStyle='#fff1c9';x.lineWidth=1.5;x.stroke();x.restore();
}
globalThis.HimikoCombatReadability=Object.freeze({version:'1.1.0',tankShot:'heavy-red-orb',droneShot:'cyan-lance',shadowShot:'violet-echo',groundFragment:'muted-hollow-rune'});

function drawHimikoSprite(){
 if(run.complete&&run.naturalWidth){let f=P.moving?Math.floor(P.runTime*14)%16:0,col=f%8,row=Math.floor(f/8);x.scale(P.facing,1);x.drawImage(run,col*192,145+row*360,192,260,-31,-44,62,84)}
 else if(art.complete)x.drawImage(art,55,255,275,410,-22,-33,44,66);
 else{x.fillStyle='#80d8ff';x.fillRect(-11,-8,22,27)}
}

function draw(){
 x.fillStyle='#05050b';x.fillRect(0,0,W,H);x.strokeStyle='#18122b';
 for(let i=0;i<W;i+=32){x.beginPath();x.moveTo(i,48);x.lineTo(i,H);x.stroke()}
 for(let j=48;j<H;j+=32){x.beginPath();x.moveTo(0,j);x.lineTo(W,j);x.stroke()}
 blocks.forEach(b=>{x.strokeStyle='#dbcdff';x.lineWidth=2;x.strokeRect(b.x,b.y,b.w,b.h);x.strokeStyle='#453568';x.strokeRect(b.x+3,b.y+3,b.w-6,b.h-6)});
 globalThis.HimikoTrojanArt?.drawWorld?.();
 globalThis.HimikoOverloadArt?.drawWorld?.();
 globalThis.HimikoKrakenArt?.drawWorld?.();
 globalThis.HimikoAdvancedVirusArt?.drawWorld?.();
 if(!P.bonus&&state!=='bonusResult'){
 if(globalThis.HimikoCardVfx?.drawWorld)HimikoCardVfx.drawWorld();
 if(globalThis.HimikoClassMagic?.drawWorld)HimikoClassMagic.drawWorld();
 if(globalThis.HimikoClassMastery?.drawWorld)HimikoClassMastery.drawWorld();
 if(globalThis.HimikoClassResources?.drawWorld)HimikoClassResources.drawWorld();
 if(globalThis.HimikoClassSynergies?.drawWorld)HimikoClassSynergies.drawWorld();
 if(globalThis.HimikoClassArchetypes?.drawWorld)HimikoClassArchetypes.drawWorld();
 if(globalThis.HimikoNewCards?.drawWorld)HimikoNewCards.drawWorld();
 if(globalThis.HimikoGlitchAwakenings?.drawWorld)HimikoGlitchAwakenings.drawWorld();
 }
 meteors.forEach(m=>{x.strokeStyle='#ff94e6';x.lineWidth=2;x.beginPath();x.arc(m.x,m.y,m.r,0,7);x.stroke();x.fillStyle='#ff94e633';x.fillRect(m.x-m.r,m.y-m.r,m.r*2,m.r*2)});
 traps.forEach(t=>{if(globalThis.HimikoRansomwareAnimation?.drawTrap?.(t)||globalThis.HimikoSentinelSpywareArt?.drawTrap?.(t))return;x.strokeStyle='#ff75bb';x.strokeRect(t.x-t.r,t.y-t.r,t.r*2,t.r*2);x.fillStyle='#ff75bb';x.fillRect(t.x-2,t.y-2,4,4)});
 globalThis.HimikoSentinelSpywareArt?.drawTrapExplosions?.();
 globalThis.HimikoTankBastionArt?.drawDefeats?.();
 globalThis.HimikoSniperLanceArt?.drawDefeats?.();
 globalThis.HimikoDdosFanArt?.drawDefeats?.();
 globalThis.HimikoDeadlockJammerArt?.drawDefeats?.();
 globalThis.HimikoHydraAnimation?.drawDebris?.();
 globalThis.HimikoFinalDrama?.drawWorld?.();
 globalThis.HimikoAngelJudgmentArt?.drawGround?.(x);
 fragments.forEach(drawGroundFragment);
 P.bullets.forEach(drawBullet);enemyBullets.forEach(drawBullet);
  {let limit=globalThis.HimikoDisplay?.visualLimit?.('particles')||particles.length,start=Math.max(0,particles.length-limit);for(let pi=start;pi<particles.length;pi++){let p=particles[pi];if(globalThis.HimikoKrakenArt?.particle(x,p))continue;if(p.vfx==='burst'&&globalThis.HimikoVfxAssets){let max=p.vfxMax||.3,progress=Math.max(0,Math.min(.999,1-p.life/max));if(globalThis.HimikoVfxAssets.drawSequence('burst',Math.min(2,Math.floor(progress*3)),p.x,p.y,p.r*8,p.r*8,Math.min(.9,p.life*4)))continue}x.strokeStyle=p.c;x.lineWidth=3;x.beginPath();x.arc(p.x,p.y,p.r,0,7);x.stroke()}}
 enemies.forEach(drawEnemyGrounding);
 enemies.forEach(drawEnemyRank);
 enemies.forEach(drawEnemyEntry);
 for(let e of [...enemies].sort((a,b)=>a.y-b.y)){
 if(e.type==='sniper'&&e.tele>0){x.save();x.strokeStyle=e.sniperAimLocked?'#ffe6a3':'#ff88d9';x.lineWidth=e.sniperAimLocked?2:1;x.setLineDash(e.sniperAimLocked?[]:[4,4]);x.beginPath();const muzzle=globalThis.HimikoSniperLanceArt?.muzzle?.(e);x.moveTo(muzzle?.x??e.x,muzzle?.y??e.y);x.lineTo(e.teleX,e.teleY);const aimColor=x.strokeStyle,aimWidth=x.lineWidth;x.strokeStyle='#100d18';x.lineWidth=aimWidth+2;x.stroke();x.strokeStyle=aimColor;x.lineWidth=aimWidth;x.stroke();x.setLineDash([]);x.strokeRect(e.teleX-13,e.teleY-13,26,26);x.restore()}
  let specialRenderer=globalThis.HimikoRootkitRenderer;
  if(specialRenderer&&specialRenderer.handles(e))specialRenderer.draw(e);
  else if(!e.finalDuel&&!globalThis.HimikoEnemyArt?.willDraw(e)){
   x.save();x.translate(e.x,e.y);x.strokeStyle=e.hit>0?'#fff':e.color;x.lineWidth=e.boss?4:2;x.strokeRect(-e.r,-e.r,e.r*2,e.r*2);x.strokeStyle='#fff';x.lineWidth=1;x.strokeRect(-e.r+4,-e.r+4,(e.r-4)*2,(e.r-4)*2);x.fillStyle=e.color;x.font='9px "Press Start 2P"';x.textAlign='center';x.fillText(e.mark,0,3);x.restore()
  }
  if(!(e.boss&&(e.bossIdentity===0||e.bossIdentity===1))&&!globalThis.HimikoKrakenBattle?.handles(e)&&!globalThis.HimikoOverloadBattle?.handles(e)&&!globalThis.HimikoAngelGuard?.owns(e)&&!globalThis.HimikoAngelSovereign?.handles(e)&&!globalThis.HimikoAngelFeral?.handles(e)){
  let artHalf=e.boss?84:e.type==='tank'?44:e.type==='duelist'?52:e.type==='sniper'?38:34;
  let barWidth=e.boss?Math.max(68,e.r*2.2):Math.max(28,e.r*1.8),barY=e.y-artHalf-8;
  x.fillStyle='#05030a';x.fillRect(e.x-barWidth/2-2,barY-2,barWidth+4,7);
  x.fillStyle='#21172c';x.fillRect(e.x-barWidth/2,barY,barWidth,3);
  x.fillStyle=e.hit>0?'#fff':e.color;x.fillRect(e.x-barWidth/2,barY,barWidth*Math.max(0,e.hp/e.max),3);
  x.fillStyle='#f2eaff';x.fillRect(e.x-barWidth/2,barY,Math.min(4,barWidth*Math.max(0,e.hp/e.max)),1);
  }
  if(e.marked){x.fillStyle='#ffe29a';x.font='5px "Press Start 2P"';x.textAlign='center';x.fillText('ALVO',e.x,e.y-e.r-16)}
 }
 if(!P.bonus&&state!=='bonusResult'){
 if(globalThis.UrsineCompanionArt?.ready())UrsineCompanionArt.drawDrones();
 else for(let i=0;i<P.drones.length;i++){let a=performance.now()/850+i*6.28/P.drones.length,dx=P.x+Math.cos(a)*31,dy=P.y+Math.sin(a)*31;x.strokeStyle='#ffe29a';x.strokeRect(dx-5,dy-5,10,10);x.fillStyle='#fff';x.fillRect(dx-1,dy-1,3,3)}
 }
 x.save();x.translate(P.x,P.y);
 drawHimikoSprite();
 x.restore();
 globalThis.HimikoRootkitBeeArt?.frontWorld?.();
 globalThis.HimikoRootkitBeeArt?.refract?.();
 if(notice){x.fillStyle='#e5caff';x.font='13px "Press Start 2P"';x.textAlign='center';x.fillText(notice,W/2,77)}
 document.querySelector('#hpbar').style.width=Math.max(0,P.hp/P.maxHp*100)+'%';document.querySelector('#mana').style.width=P.mana/P.maxMana*100+'%';document.querySelector('#hp').textContent=Math.ceil(P.hp)+' / '+Math.ceil(P.maxHp);document.querySelector('#manat').textContent='MANA '+Math.ceil(P.mana)+' / '+Math.ceil(P.maxMana);document.querySelector('#phase').textContent='FASE '+phase;document.querySelector('#objective').textContent=objective?'ALVO: '+objective.text:'ALVO';document.querySelector('#enemy').textContent='INIMIGOS '+enemies.length+'/'+aliveTarget;document.querySelector('#stats').textContent='DANO '+Math.ceil(P.damage)+' · TIROS '+P.shots+' · CONTATO '+Math.ceil(P.physical);let spells=['','NOVA','GELO','METEORO','TELEPORTE'];document.querySelector('#resources').textContent='✦ '+P.fragments+' · NOVA ROLADA '+P.rerolls+' · '+spells[P.spell]+' ['+P.spell+'/Q]';requestAnimationFrame(loop)
}

function pause(){
 if(state!=='play')return;paused=!paused;inspectGrimoire=paused;renderInventory();
 if(paused){O.style.display='flex';O.innerHTML=`<div class="panel"><div class="paused">PAUSADO</div><p class="sub">PASSE O MOUSE NAS CARTAS<br>PARA VER O QUE ELAS FAZEM.<br><br>RELÍQUIAS: ${P.relics.join(' · ')||'NENHUMA'}</p><button class="btn" onclick="pause()">CONTINUAR</button></div>`}
 else O.style.display='none'
}
function loop(t){let dt=Math.min(.033,(t-last)/1000||0);last=t;globalThis.HimikoGamepad?.poll?.(t);if(!globalThis.HimikoGamepad?.blocked?.())update(dt);draw();globalThis.HimikoGamepad?.drawAim?.()}

window.addEventListener('keydown',e=>{
 if(globalThis.HimikoControls?.handleKeyDown?.(e))return;
 if(globalThis.HimikoControls)return;
 let k=e.key.toLowerCase();key[k]=true;if(k==='p'){e.preventDefault();pause()}if(['1','2','3','4'].includes(k))P.spell=+k;if(k==='q'){e.preventDefault();cast()}
 /* O impulso antigo foi removido: Espaço é tratado exclusivamente pelo
    sistema de stamina em player-dash.js. */
 if(e.code==='Space')e.preventDefault()
});
window.addEventListener('keyup',e=>{if(globalThis.HimikoControls?.handleKeyUp?.(e))return;key[e.key.toLowerCase()]=false});
C.addEventListener('mousemove',e=>{let point=globalThis.HimikoDisplay?HimikoDisplay.clientToWorld(e.clientX,e.clientY):{x:e.clientX,y:e.clientY};mouse.x=point.x;mouse.y=point.y});
C.addEventListener('mousedown',e=>{if(e.button===0&&state==='play'&&!paused)mouse.down=true});window.addEventListener('mouseup',()=>mouse.down=false);
O.innerHTML=`<div class="panel"><h1 class="logo">HIMIKO</h1><p class="sub">SERAPH'S LAST STAND<br>ROGUELIKE DE ARENA</p><button class="btn" onclick="start()">COMEÇAR RITUAL</button><p class="sub" style="font-size:7px">OBJETIVOS · ELITES · RELÍQUIAS · MAGIAS · COMBOS<br>CHEFE A CADA 10 FASES</p></div>`;requestAnimationFrame(loop);
