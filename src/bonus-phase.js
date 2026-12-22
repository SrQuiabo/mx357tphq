/* Caçada onírica: slimes ágeis, impacto contínuo e cartas recuperáveis no chão. */
let bonusRun=null,polishFx=[],screenShake=0,screenFlash=0,killChain=0,killChainClock=0;
/* Os drops existem até a Himiko tocá-los: a carta não é mais entregue no
   mesmo instante em que o slime é alcançado. */
let bonusCardDrops=[];

function bonusFloorContains(px,py,radius=0){
 const contains=globalThis.HimikoLivingRoom?.containsFloorPoint;
 if(!contains)return !wall({x:px,y:py,r:radius});
 const samples=[[0,0],[1,0],[-1,0],[0,1],[0,-1],[.72,.72],[-.72,.72],[.72,-.72],[-.72,-.72]];
 return samples.every(([ox,oy])=>contains(px+ox*radius,py+oy*radius));
}
function bonusSlimeValid(x0,y0,radius=11){
 return bonusFloorContains(x0,y0,radius+3)&&!blocks.some(block=>rectHit(x0,y0,radius+3,block));
}
function bonusSafePoint(avoid=[]){
 for(let n=0;n<180;n++){
  let q={x:r(68,W-68),y:r(92,H-52),r:11};
  if(!bonusSlimeValid(q.x,q.y,q.r))continue;
  if(Math.hypot(q.x-P.x,q.y-P.y)<145)continue;
  if(avoid.some(a=>a!==q&&!a.dead&&Math.hypot(q.x-a.x,q.y-a.y)<96))continue;
  return q;
 }
 /* Caso a arena fique congestionada, ainda devolvemos uma posição dentro da
    laje, nunca num retângulo vazio ou sobre o limbo. */
 const fallback=[[480,270],[360,280],[600,280],[480,370],[245,255],[715,255]];
 const point=fallback.find(([px,py])=>bonusSlimeValid(px,py,11)&&Math.hypot(px-P.x,py-P.y)>90);
 return point?{x:point[0],y:point[1],r:11}:{x:480,y:270,r:11};
}
function moveBonusSlime(slime,dx,dy){
 const distance=Math.hypot(dx,dy),steps=Math.max(1,Math.ceil(distance/4));
 let moved=false;
 for(let index=0;index<steps;index++){
  const sx=dx/steps,sy=dy/steps,nx=slime.x+sx,ny=slime.y+sy;
  if(bonusSlimeValid(nx,ny,slime.r)){slime.x=nx;slime.y=ny;moved=true;continue}
  /* Colisão lateral suave, sem deixar o slime escapar da silhueta da arena. */
  if(bonusSlimeValid(slime.x+sx,slime.y,slime.r)){slime.x+=sx;moved=true;continue}
  if(bonusSlimeValid(slime.x,slime.y+sy,slime.r)){slime.y+=sy;moved=true;continue}
  return moved;
 }
 return moved;
}
function addPolishFx(px,py,color='#fff',count=7,text=''){for(let i=0;i<count;i++){let a=r(0,Math.PI*2),s=r(28,105);polishFx.push({x:px,y:py,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:r(.22,.48),max:.48,color,size:r(1,3)})}if(text)polishFx.push({x:px,y:py-18,vx:0,vy:-27,life:.75,max:.75,color,size:0,text})}

function cardVisual(entry){
 const card=entry?.card||entry?.sourceCard||null,fromPresentation=card&&globalThis.HimikoCardPresentation?.snapshot?.(card);
 return {icon:entry?.icon||card?.[1]||'✦',color:entry?.color||fromPresentation?.color||'#c9a8ff'};
}
function spawnBonusCardDrop(slime){
 if(!slime?.heistEntry)return;
 const dx=slime.kickX||1,dy=slime.kickY||0;
 /* O slime sai voando para longe; a carta quica no sentido contrário. */
 const drop={
  x:slime.x-dx*10,y:slime.y-dy*10,r:12,heistEntry:slime.heistEntry,
  ...cardVisual(slime.heistEntry),age:0,pickupDelay:.28,spin:r(-.22,.22),
  vx:-dx*118,vy:-dy*118,landed:false,collected:false,flash:.32
 };
 bonusCardDrops.push(drop);
 slime.stolenCard=null;
 addPolishFx(drop.x,drop.y,drop.color,6,'CARTA DERRUBADA');
}
function collectBonusCardDrop(drop){
 if(drop.collected||drop.age<drop.pickupDelay)return;
 drop.collected=true;
 const recovered=globalThis.HimikoBonusCardTheft?.recover?.(drop);
 if(recovered){
  const label='CARTA RESGATADA · '+recovered.card[0];
  addPolishFx(drop.x,drop.y,drop.color,8,label);
  notice=label;sfx('card');
 }
}
function updateBonusCardDrops(dt){
 for(const drop of bonusCardDrops){
  if(drop.collected)continue;
  drop.age+=dt;drop.spin+=dt*3.4;drop.flash=Math.max(0,drop.flash-dt);
  if(!drop.landed){
   const nx=drop.x+drop.vx*dt,ny=drop.y+drop.vy*dt;
   if(bonusSlimeValid(nx,ny,drop.r)){drop.x=nx;drop.y=ny;drop.vx*=Math.max(0,1-dt*4.8);drop.vy*=Math.max(0,1-dt*4.8)}
   else{drop.vx*=-.22;drop.vy*=-.22}
   if(Math.hypot(drop.vx,drop.vy)<10)drop.landed=true;
  }
  if(drop.age>=drop.pickupDelay&&Math.hypot(drop.x-P.x,drop.y-P.y)<20)collectBonusCardDrop(drop);
 }
 bonusCardDrops=bonusCardDrops.filter(drop=>!drop.collected);
}
function drawBonusCardDrop(drop){
 if(!drop||drop.collected)return;
 const air=drop.landed?0:Math.min(1,Math.hypot(drop.vx,drop.vy)/118),bob=drop.landed?Math.sin(performance.now()/120+drop.x)*2:air*9;
 const width=28,height=40,color=drop.color||'#c9a8ff';
 x.save();x.translate(drop.x,drop.y-bob-7);x.rotate(drop.spin);x.globalAlpha=.22;x.fillStyle=color;x.fillRect(-width/2-4,-height/2-4,width+8,height+8);x.globalAlpha=1;
 /* Miniatura do mesmo protocolo visual das cartas de escolha, mas sem texto:
    moldura dupla, trilhas de circuito e emblema central. */
 x.fillStyle='#090714';x.fillRect(-width/2,-height/2,width,height);x.strokeStyle=color;x.lineWidth=1.5;x.strokeRect(-width/2,-height/2,width,height);
 x.globalAlpha=.55;x.strokeStyle='#f4efff';x.strokeRect(-width/2+3,-height/2+3,width-6,height-6);x.globalAlpha=1;
 x.fillStyle=color;x.fillRect(-width/2+4,-height/2+4,width-8,3);x.fillRect(-width/2+4,height/2-7,width-8,2);
 x.fillRect(-width/2+4,-height/2+4,3,3);x.fillRect(width/2-7,-height/2+4,3,3);x.fillRect(-width/2+4,height/2-7,3,3);x.fillRect(width/2-7,height/2-7,3,3);
 x.globalAlpha=.42;x.strokeStyle=color;x.lineWidth=1;x.beginPath();x.moveTo(-width*.33,-3);x.lineTo(-6,-3);x.moveTo(6,-3);x.lineTo(width*.33,-3);x.moveTo(0,8);x.lineTo(0,height*.27);x.stroke();x.globalAlpha=1;
 x.strokeStyle=color;x.lineWidth=1;x.beginPath();x.arc(0,-2,8,0,Math.PI*2);x.stroke();x.fillStyle=color;x.font='12px "Press Start 2P"';x.textAlign='center';x.textBaseline='middle';x.fillText(drop.icon,0,-1);
 if(drop.flash>0){x.globalAlpha=drop.flash/.32*.55;x.fillStyle='#fff';x.fillRect(-width/2,-height/2,width,height)}
 x.restore();
}

startBonus=function(){
 P.bonus=true;if(globalThis.HimikoClassMagic?.clear)HimikoClassMagic.clear();if(globalThis.HimikoDash)HimikoDash.cancel();P.x=480;P.y=288;P.dash=0;P.bonusIntro=5.2;P.bonusTimer=20;P.bonusReady=false;P.bullets=[];enemies=[];enemyQueue=[];enemyBullets=[];traps=[];meteors=[];fragments=[];bonusCardDrops=[];
 // Combat stops advancing in the mini-game, so pending effects cannot expire there.
 particles=[];polishFx=[];feedbackSignals.length=0;crystal=null;seals=[];
 P.lightningStrikes=[];P.fragmentShards=[];P.glitchRifts=[];
 bonusCrystals=[];P.bonusMix=0;P.moving=false;screenShake=0;killChain=killChainClock=0;
 globalThis.HimikoDroneSchools?.clear?.();
 bonusRun={total:6,caught:0,hp:0,mana:0,fragments:0,chain:0,chainClock:0,perfect:false,stolen:[],lostCards:[]};bonusRun.stolen=globalThis.HimikoBonusCardTheft?.begin?.()||[];objective={kind:'bonus',text:'FASE BÔNUS · PEGUE OS SLIMES'};state='play';paused=false;O.style.display='none';notice=bonusRun.stolen.length?'3 CARTAS FORAM ROUBADAS':'PEGUE OS SLIMES';screenFlash=.28;sfx('bonusStart')
};
createBonusCrystals=function(){
 let kinds=['mana','health','fragment','fragment','mana','health'],placed=[];
 bonusCrystals=kinds.map((kind,index)=>{let target=bonusSafePoint(placed),angle=index*Math.PI*2/6;placed.push(target);return{x:P.x+Math.cos(angle)*22,y:P.y+Math.sin(angle)*14,r:11,k:kind,pulse:r(0,6),rest:r(.52,.9),hesitation:r(.45,.8),target,stuck:0,index,captured:false}});
 P.bonusMix=.72;globalThis.HimikoBonusCardTheft?.attachSlimes?.(bonusCrystals);P.bonusReady=true;objective.text='FASE BÔNUS · RECUPERE AS CARTAS';notice='ELES ESTÃO FUGINDO';screenFlash=.22;sfx('card')
};
function kickSlime(slime){
 if(slime.captured||slime.dead)return;
 let dx=slime.x-P.x,dy=slime.y-P.y,length=Math.hypot(dx,dy)||1;dx/=length;dy/=length;
 slime.captured=true;slime.captureTime=.34;slime.hitFlash=.18;slime.kickX=dx;slime.kickY=dy;slime.kickSpeed=235;slime.rest=0;
 bonusRun.caught++;bonusRun.chain=bonusRun.chainClock>0?bonusRun.chain+1:1;bonusRun.chainClock=2.4;
 let color=slime.k==='mana'?'#7ddcff':slime.k==='health'?'#ff8dc5':'#ffe29a',label='';
 if(slime.k==='mana'){let before=P.mana,gain=Math.ceil(P.maxMana*.22);P.mana=Math.min(P.maxMana,P.mana+gain);let got=Math.ceil(P.mana-before);if(!got){P.fragments+=3;bonusRun.fragments+=3;label='MANA CHEIA · +3 ✦'}else{bonusRun.mana+=got;label='+'+got+' MANA'}}
 if(slime.k==='health'){let before=P.hp,gain=Math.ceil(P.maxHp*.14);P.hp=Math.min(P.maxHp,P.hp+gain);let got=Math.ceil(P.hp-before);if(!got){P.fragments+=3;bonusRun.fragments+=3;label='VIDA CHEIA · +3 ✦'}else{bonusRun.hp+=got;label='+'+got+' VIDA'}}
 if(slime.k==='fragment'){P.fragments+=7;bonusRun.fragments+=7;label='+7 FRAGMENTOS'}
 if(slime.heistEntry)label='CARTA DERRUBADA · RECUPERE-A · '+label;
 if(bonusRun.chain>=3){P.fragments++;bonusRun.fragments++;label+=' · COMBO +1'}
 /* Sem pausa nem tremor de câmera: o slime absorve o impacto e a run segue. */
 addPolishFx(slime.x,slime.y,color,7,label);notice=label;sfx('hit');
}
collectCrystal=kickSlime;
function resolveKickedSlime(slime,dt){
 slime.captureTime-=dt;slime.hitFlash=Math.max(0,(slime.hitFlash||0)-dt);
 const distance=Math.max(0,slime.kickSpeed*dt);
 const moved=moveBonusSlime(slime,slime.kickX*distance,slime.kickY*distance);
 if(!moved)slime.kickSpeed*=.35;else slime.kickSpeed=Math.max(0,slime.kickSpeed-dt*470);
 if(slime.captureTime<=0){spawnBonusCardDrop(slime);slime.dead=true}
}
function finishBonus(){
 if(!P.bonus)return;let missed=bonusCrystals.filter(c=>!c.dead).length,perfect=missed===0&&bonusCardDrops.length===0,theft=globalThis.HimikoBonusCardTheft?.settle?.()||{recovered:[],lost:[]};bonusRun.perfect=perfect;bonusRun.lostCards=theft.lost;P.bonus=false;P.bonusReady=false;bonusCrystals=[];bonusCardDrops=[];bonusDonePhase=phase;state='bonusResult';paused=false;inspectGrimoire=false;renderInventory();O.style.display='flex';
 let title=perfect?'PERFEITO!':'ALGUNS ESCAPARAM',cardStatus=theft.lost.length?`<br><br><span style="color:#ff8fae">PERDIDAS: ${theft.lost.map(entry=>entry.card[0]+(entry.unawakened?' · EVOLUÇÃO PERDIDA':'')).join(' · ')}</span>`:theft.recovered.length?`<br><br><span class="gold">RECUPERADAS: ${theft.recovered.map(entry=>entry.card[0]).join(' · ')}</span>`:'',detail=perfect?`VOCÊ PEGOU TODOS.${cardStatus}`:`VOCÊ PEGOU ${bonusRun.caught}/6.${cardStatus}`;
 O.innerHTML=`<div class="panel ${perfect?'bonus-perfect':'bonus-fail'}"><p class="sub gold">✦ FASE BÔNUS ✦</p><h1 class="logo" style="font-size:22px">${title}</h1><p class="reward">${detail}</p><div class="bonus-summary"><div class="bonus-stat">SLIMES<br><span class="gold">${bonusRun.caught}/6</span></div><div class="bonus-stat">VIDA<br><span style="color:#ff93c9">+${bonusRun.hp}</span></div><div class="bonus-stat">MANA<br><span style="color:#8edfff">+${bonusRun.mana}</span></div><div class="bonus-stat">FRAGMENTOS<br><span class="gold">+${bonusRun.fragments}</span></div></div><button class="btn" onclick="leaveBonus()">CONTINUAR</button></div>`;
 sfx(perfect?'bonusPerfect':'bonusFail');screenFlash=perfect?.55:.18
}
function leaveBonus(){O.style.display='none';state='play';nextPhase()}
updateBonus=function(dt){
 P.inv-=dt;P.dash=0;P.angle=Math.atan2(mouse.y-P.y,mouse.x-P.x);if(!bonusRun)return;
 if(P.bonusIntro>0){P.bonusIntro-=dt;P.moving=false;if(P.bonusIntro<=0){P.bonusIntro=0;createBonusCrystals()}return}
 if(P.bonusMix>0){P.bonusMix=Math.max(0,P.bonusMix-dt);bonusCrystals.forEach((slime,index)=>{let angle=(slime.pulse||0)*5+index*Math.PI*2/6;slime.pulse+=dt;slime.x=P.x+Math.cos(angle)*(20+P.bonusMix*20);slime.y=P.y+Math.sin(angle)*(13+P.bonusMix*13)});if(P.bonusMix<=0)bonusCrystals.forEach(slime=>{slime.x=slime.target.x;slime.y=slime.target.y;slime.target=bonusSafePoint(bonusCrystals.filter(other=>other!==slime));slime.rest=r(.68,1.05);slime.hesitation=r(.7,1.1)});objective.text='FASE BÔNUS · OS SLIMES SE MISTURAM';return}
 P.bonusTimer-=dt;bonusRun.chainClock=Math.max(0,bonusRun.chainClock-dt);if(P.bonusTimer<=0){P.bonusTimer=0;finishBonus();return}
 let dx=(globalThis.HimikoControls?.movement?.().x??((key.d||key.arrowright?1:0)-(key.a||key.arrowleft?1:0))),dy=(globalThis.HimikoControls?.movement?.().y??((key.s||key.arrowdown?1:0)-(key.w||key.arrowup?1:0)));P.moving=!!(dx||dy);
 if(P.moving){let length=Math.max(1,Math.hypot(dx,dy));if(dx)P.facing=Math.sign(dx);P.runTime+=dt;move(P,dx/length*P.speed*1.08*dt,dy/length*P.speed*1.08*dt,P.r)}else P.runTime=0;
 const fatigue=Math.min(1,(20-P.bonusTimer)/15);
 for(const slime of bonusCrystals){
  slime.pulse+=dt;
  if(slime.captured){resolveKickedSlime(slime,dt);continue}
  let ex=slime.x-P.x,ey=slime.y-P.y,distance=Math.hypot(ex,ey)||1;
  if(distance<28){kickSlime(slime);continue}
  if(slime.rest>0){slime.rest-=dt;continue}
  /* Todo slime hesita quando a Himiko chega perto: é a janela de leitura que
     torna possível capturar os seis sem congelar o jogo inteiro. */
  if(distance<112&&(slime.hesitation||0)<=0){slime.rest=r(.42,.62);slime.hesitation=r(1.5,2.15);continue}
  slime.hesitation=Math.max(0,(slime.hesitation||0)-dt);
  if(!slime.target||Math.hypot(slime.target.x-slime.x,slime.target.y-slime.y)<15){slime.rest=r(.34,.58);slime.target=bonusSafePoint(bonusCrystals.filter(other=>other!==slime));continue}
  let tx=slime.target.x-slime.x,ty=slime.target.y-slime.y,targetLength=Math.hypot(tx,ty)||1,vx=tx/targetLength,vy=ty/targetLength;
  /* A Himiko mantém uma margem clara de velocidade sobre a fuga. */
  if(distance<165){vx+=ex/distance*1.18;vy+=ey/distance*1.18}
  let vectorLength=Math.hypot(vx,vy)||1,speed=P.speed*(.68+fatigue*.08),moved=moveBonusSlime(slime,vx/vectorLength*speed*dt,vy/vectorLength*speed*dt);
  if(!moved){slime.stuck=(slime.stuck||0)+dt;if(slime.stuck>.12){slime.target=bonusSafePoint(bonusCrystals.filter(other=>other!==slime));slime.rest=.06;slime.stuck=0}}else slime.stuck=0;
 }
 bonusCrystals=bonusCrystals.filter(slime=>!slime.dead);updateBonusCardDrops(dt);
 const floorCards=bonusCardDrops.length?` · CARTAS ${bonusCardDrops.length}`:'';
 objective.text='FASE BÔNUS · SLIMES '+bonusRun.caught+'/6'+floorCards+' · '+P.bonusTimer.toFixed(1)+'s';
 if(!bonusCrystals.length&&!bonusCardDrops.length)finishBonus()
};
/* Espaço fica deliberadamente sem ação durante a fase bônus. */
window.addEventListener('keydown',e=>{let dashKey=globalThis.HimikoControls?.matches?.(e,'dash')??e.code==='Space';if(dashKey&&P.bonus){e.preventDefault();e.stopImmediatePropagation()}},true);
globalThis.HimikoBonusPhase=Object.freeze({
 version:'1.5.0-no-end-reward',safePoint:bonusSafePoint,drawCardDrop:drawBonusCardDrop,
 drawDrops:()=>bonusCardDrops.forEach(drawBonusCardDrop),
 snapshot:()=>({slimes:bonusCrystals.length,drops:bonusCardDrops.length,caught:bonusRun?.caught||0})
});
