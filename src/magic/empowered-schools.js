/* Magias exclusivas das classes. Todas escalam com a run, mas cada uma resolve
   uma situação diferente: pressão sustentada, avanço, refúgio, execução ou DPS. */
function schoolSpellPower(){let cardsTaken=(P.order||[]).length,phaseGrowth=1+Math.min(.72,Math.max(0,phase-1)*.018),awakeningGrowth=1+(P.evolution||0)*.11+Math.min(.32,cardsTaken*.012);return (P.damage*phaseGrowth+P.physical*.28)*awakeningGrowth}
function schoolRank(){return Math.max(1,Math.min(10,1+Math.floor((schoolSpellPower()/38)+(P.evolution||0)*.55)))}
function classMagicTarget(priority=0){
 let weight={boss:8,sniper:7,threadlock:6,ddos:5,tank:4,sentinel:3,duelist:2,assassin:2};
 return enemies.filter(e=>!e.dead).sort((a,b)=>{
  let wa=weight[a.type]||1,wb=weight[b.type]||1;
  return (wb*220-Math.hypot(b.x-P.x,b.y-P.y))-(wa*220-Math.hypot(a.x-P.x,a.y-P.y))
 })[priority]||null
}
function classMagicPoint(px,py){return{x:Math.max(18,Math.min(W-18,px)),y:Math.max(66,Math.min(H-18,py))}}
function classMagicImpact(e,damage,scale=1){if(!e||e.dead)return;let bossScale=e.boss?.58:1;e.hp-=damage*scale*bossScale;e.hit=Math.max(e.hit||0,.18)}
function spawnPredatorEcho(index,power){
 /* Triângulo de invocação: os três ecos não nascem sobrepostos à Himiko.
    A curta pausa deixa cada silhueta legível antes da perseguição começar. */
 let target=classMagicTarget(index),angle=-Math.PI/2+index*Math.PI*2/3,spread=56;
 let px=Math.max(24,Math.min(W-24,P.x+Math.cos(angle)*spread)),py=Math.max(72,Math.min(H-24,P.y+Math.sin(angle)*spread));
 let face=(target?.x||P.x)-px;
 (P.predatorEchoes||(P.predatorEchoes=[])).push({x:px,y:py,life:4,max:4,power,target,trail:0,index,delay:1,idleClock:index*.17,runClock:(P.runTime||0)+index*.11,facing:face>=0?1:-1,dead:false})
}
function satellitePosition(){
 let satellite=P.aimSatellite;if(!satellite)return null;
 satellite.angle=(satellite.angle||0)+.058;
 satellite.x=P.x+Math.cos(satellite.angle)*52;
 satellite.y=P.y-18+Math.sin(satellite.angle)*24;
 return satellite
}
const empoweredSchoolCast=cast;
cast=function(){
 if(P.bonus||state!=='play'||paused||P.magicCooldown>0)return;
 let cost=typeof classMagicCost==='function'?classMagicCost():25;
 if(P.mana<cost)return;
 P.mana-=cost;P.magicCooldown=.62;P.magicCooldownDuration=.62;sfx('spell');
 let id=P.magic,power=schoolSpellPower(),rank=schoolRank(),point=classMagicPoint(mouse.x,mouse.y);
 if(id===1){
  P.executionBeam={x:point.x,y:point.y,life:3.1,max:3.1,power,radius:30,pulse:0};
  particles.push({x:point.x,y:point.y,r:16,life:.52,ring:true,c:'#ae8cff'});
  notice='RAIO DE EXECUÇÃO · CONTROLE COM O MOUSE';
 }
 if(id===2){
  let dx=point.x-P.x,dy=point.y-P.y,len=Math.hypot(dx,dy)||1;
  P.kernelRush={dx:dx/len,dy:dy/len,life:.46,max:.46,power,hit:new Set(),trailClock:0};
  P.kernelTrails=P.kernelTrails||[];P.inv=Math.max(P.inv,.34);
  if(Math.abs(dx)>6)P.facing=Math.sign(dx);
  particles.push({x:P.x,y:P.y,r:13,life:.42,ring:true,c:'#ff8b68'});
  notice='INVESTIDA DE KERNEL';
 }
 if(id===3){
  P.sanctuary={x:P.x,y:P.y,life:6.8,max:6.8,radius:106,power,healClock:0,bellTime:0};
  P.hp=Math.min(P.maxHp,P.hp+Math.ceil(P.maxHp*.14));
  P.sanctuaryInside=true;
  particles.push({x:P.x,y:P.y,r:15,life:.6,ring:true,c:'#80dfff'});
  notice='SANTUÁRIO DE DADOS · ENTRE PARA RECEBER PROTEÇÃO';
 }
 if(id===4){
  P.predatorEchoes=[];
  for(let i=0;i<3;i++)spawnPredatorEcho(i,power);
  particles.push({x:P.x,y:P.y,r:13,life:.55,ring:true,c:'#c9a8ff'});
  notice='ECOS PREDATÓRIOS · CAÇANDO AMEAÇAS';
 }
 if(id===5){
  P.aimSatellite={x:P.x+52,y:P.y-18,angle:-.4,life:8,max:8,power,shots:0};
  particles.push({x:P.x,y:P.y,r:14,life:.58,ring:true,c:'#ffe29a'});
  notice='SATÉLITE DE MIRA · REPLICA DISPAROS';
 }
 if(P.chaos){
  let echo=1+(Math.random()*5|0);
  if(echo!==id){
   if(echo===1)enemies.forEach(e=>{if(Math.hypot(e.x-P.x,e.y-P.y)<115)classMagicImpact(e,power*.8)});
   if(echo===2){P.flame=Math.max(P.flame,3);P.flamePower=Math.max(P.flamePower||0,power*.38)}
   if(echo===3){P.hp=Math.min(P.maxHp,P.hp+Math.ceil(P.maxHp*.06));P.blessing=Math.max(P.blessing,2.6)}
   if(echo===4){enemyBullets=enemyBullets.filter(b=>Math.hypot(b.x-P.x,b.y-P.y)>98);P.inv=Math.max(P.inv,.12)}
   if(echo===5)meteors.push({x:mouse.x+r(-42,42),y:mouse.y+r(-42,42),t:.28,r:34});
   notice='VÉU DO CAOS: ECO MÁGICO';
  }
 }
 if(P.chaosAwake){for(let i=0;i<2;i++){let e=enemies[(Math.random()*enemies.length)|0];if(e)classMagicImpact(e,power*.42)}}
};

const empoweredSchoolEnemyUpdate=updateEnemy;
updateEnemy=function(e,dt){if(P.flame>0){let contact=P.physical;P.physical*=1.9;empoweredSchoolEnemyUpdate(e,dt);P.physical=contact;return}empoweredSchoolEnemyUpdate(e,dt)};
const empoweredSchoolShoot=shoot;
shoot=function(){
 let before=P.bullets.length;empoweredSchoolShoot();let made=P.bullets.slice(before);
 if(P.blessing>0||P.sanctuaryInside)for(let b of made){b.damage*=P.sanctuaryInside?1.22:1.31;b.color=P.sanctuaryInside?'#bdfbff':'#d8f7ff'}
 let satellite=P.aimSatellite;
 if(!satellite||satellite.life<=0||!made.length)return;
 satellitePosition();
 for(let i=0;i<Math.min(2,made.length);i++){
  let source=made[i],target=classMagicTarget(i),angle=target?Math.atan2(target.y-satellite.y,target.x-satellite.x):P.angle;
  let copyScale=satellite.damageScale||.48,pierceBonus=satellite.pierceBonus||0;
  let copy=bullet('p',satellite.x,satellite.y,angle,P.projSpeed*1.02,source.damage*copyScale,Math.max(3,source.r*.82),'#ffe29a',Math.max(0,(source.p||0)-1)+pierceBonus);
  copy.visual='satelliteShot';copy.satellite=true;P.bullets.push(copy);satellite.shots++;
 }
};
const empoweredSchoolHurt=hurt;
hurt=function(d){
 if(P.sanctuaryInside)d*=.72;
 let hp=P.hp;empoweredSchoolHurt(d);let taken=Math.max(0,hp-P.hp);
 if(P.stone>0&&taken){let power=(P.stonePower||schoolSpellPower())*1.05+taken*1.25;enemies.forEach(e=>{if(Math.hypot(e.x-P.x,e.y-P.y)<215+e.r)classMagicImpact(e,power)});enemyBullets=enemyBullets.filter(b=>Math.hypot(b.x-P.x,b.y-P.y)>130);particles.push({x:P.x,y:P.y,r:13,life:.4,ring:true,c:'#e0ddff'})}
};
function updateExecutionBeam(dt){
 let beam=P.executionBeam;if(!beam)return;
 let point=classMagicPoint(mouse.x,mouse.y);beam.x=point.x;beam.y=point.y;beam.life-=dt;beam.pulse+=dt;
 for(let e of enemies){if(e.dead||Math.hypot(e.x-beam.x,e.y-beam.y)>beam.radius+e.r)continue;classMagicImpact(e,beam.power*1.42*dt);e.arcaneMark=Math.max(e.arcaneMark||0,1.15);e.arcanePower=Math.max(e.arcanePower||0,beam.power*.14)}
 enemyBullets=enemyBullets.filter(b=>!(Math.hypot(b.x-beam.x,b.y-beam.y)<beam.radius*.52&&Math.max(0,b.p||0)<1));
 if(beam.life<=0){P.executionBeam=null;notice='RAIO DE EXECUÇÃO ENCERRADO'}
}
function updateKernelRush(dt){
 let rush=P.kernelRush;if(!rush)return;
 rush.life-=dt;let distance=690*dt,segments=Math.max(1,Math.ceil(distance/18)),step=distance/segments,travelled=0,blocked=false;
 /* Subpassos impedem que uma queda de FPS faça a investida atravessar o
    hitbox de uma criatura sem registrar o impacto. */
 for(let segment=0;segment<segments;segment++){
  let beforeX=P.x,beforeY=P.y;move(P,rush.dx*step,rush.dy*step,P.r);let moved=Math.hypot(P.x-beforeX,P.y-beforeY);travelled+=moved;
  for(let e of enemies){if(e.dead||rush.hit.has(e)||Math.hypot(e.x-P.x,e.y-P.y)>e.r+P.r+11)continue;rush.hit.add(e);classMagicImpact(e,rush.power*2.45+P.physical*1.05);e.burnTime=Math.max(e.burnTime||0,1.2);e.burnPower=Math.max(e.burnPower||0,rush.power*.22)}
  if(moved<step*.25){blocked=true;break}
 }
 P.inv=Math.max(P.inv,Math.max(.08,rush.life));P.moving=true;
 rush.trailClock-=dt;
 if(rush.trailClock<=0){rush.trailClock=.07;(P.kernelTrails||(P.kernelTrails=[])).push({x:P.x,y:P.y,life:2.7,max:2.7,radius:38,power:rush.power})}
 if(rush.life<=0||blocked||travelled<distance*.1){P.kernelRush=null;P.inv=Math.max(P.inv,.1)}
}
function updateKernelTrails(dt){
 let trails=P.kernelTrails||[];
 for(let trail of trails){trail.life-=dt;for(let e of enemies){if(!e.dead&&Math.hypot(e.x-trail.x,e.y-trail.y)<trail.radius+e.r){classMagicImpact(e,trail.power*.55*dt);e.burnTime=Math.max(e.burnTime||0,.8);e.burnPower=Math.max(e.burnPower||0,trail.power*.16)}}}
 P.kernelTrails=trails.filter(trail=>trail.life>0).slice(-20);
}
function updateSanctuary(dt){
 let sanctuary=P.sanctuary;P.sanctuaryInside=false;if(!sanctuary)return;
 sanctuary.life-=dt;sanctuary.bellTime=(sanctuary.bellTime||0)+dt;let inside=Math.hypot(P.x-sanctuary.x,P.y-sanctuary.y)<sanctuary.radius-P.r*.35;P.sanctuaryInside=inside;
 if(inside){
  P.hp=Math.min(P.maxHp,P.hp+P.maxHp*.027*dt);
  enemyBullets.forEach(b=>{if(Math.hypot(b.x-sanctuary.x,b.y-sanctuary.y)<sanctuary.radius+b.r)b.sanctuarySlow=Math.max(b.sanctuarySlow||0,.52)});
  if(Math.random()<dt*18)particles.push({x:P.x+r(-18,18),y:P.y+r(-18,18),r:1,life:.13,c:'#bdfbff'});
 }
 if(sanctuary.life<=0){P.sanctuary=null;P.sanctuaryInside=false;notice='SANTUÁRIO DE DADOS ENCERRADO'}
}
function updatePredatorEchoes(dt){
 let echoes=P.predatorEchoes||[];
 for(let echo of echoes){
  echo.life-=dt;echo.trail-=dt;
  if(echo.delay>0){echo.delay=Math.max(0,echo.delay-dt);echo.idleClock=(echo.idleClock||0)+dt;continue}
  if(!echo.target||echo.target.dead)echo.target=classMagicTarget(echo.index);
  let target=echo.target;
  if(target){let dx=target.x-echo.x,dy=target.y-echo.y,d=Math.hypot(dx,dy)||1,step=Math.min(d,Math.max(1,P.speed)*dt);echo.facing=dx>=0?1:-1;echo.runClock=(echo.runClock||0)+dt*1.1;echo.x+=dx/d*step;echo.y+=dy/d*step;
   if(Math.hypot(target.x-echo.x,target.y-echo.y)<target.r+11){classMagicImpact(target,echo.power*2.25);for(let e of enemies)if(e!==target&&!e.dead&&Math.hypot(e.x-echo.x,e.y-echo.y)<48+e.r)classMagicImpact(e,echo.power*.72);particles.push({x:echo.x,y:echo.y,r:12,life:.38,ring:true,c:'#c9a8ff'});echo.dead=true}
  }
  if(echo.trail<=0){echo.trail=.09;particles.push({x:echo.x,y:echo.y,r:3,life:.16,c:'#c9a8ff'})}
 }
 P.predatorEchoes=echoes.filter(echo=>echo.life>0&&!echo.dead);
}
function updateAimSatellite(dt){
 let satellite=P.aimSatellite;if(!satellite)return;satellite.life-=dt;satellitePosition();
 if(satellite.life<=0){P.aimSatellite=null;notice='SATÉLITE DE MIRA DESCONECTADO'}
}
function drawSanctuaryBells(sanctuary){
 /* Os sinos surgem em sequência, circulam o santuário e somem; como são
    desenhados no mundo, a Himiko continua sempre à frente do efeito. */
 let assets=globalThis.HimikoVfxAssets,elapsed=sanctuary.bellTime||0;
 if(!assets||elapsed>1.95)return;
 for(let i=0;i<6;i++){
  let start=i*.14,local=elapsed-start,duration=1.05;
  if(local<0||local>duration)continue;
  let enter=Math.min(1,local/.16),leave=Math.min(1,(duration-local)/.3),fade=enter*leave;
  let angle=-Math.PI/2+i*Math.PI*2/6+local*.72,radius=sanctuary.radius*.54+local*7;
  let px=sanctuary.x+Math.cos(angle)*radius,py=sanctuary.y+Math.sin(angle)*radius*.58-8;
  x.save();x.globalCompositeOperation='lighter';
  assets.drawSheet('bell',Math.min(14,Math.floor(local/duration*15)),px,py,42,42,fade*.84);
  x.restore();
 }
}
function drawBurningVfx(now){
 let assets=globalThis.HimikoVfxAssets;if(!assets)return;
 let burning=enemies.filter(e=>!e.dead&&e.burnTime>0).slice(0,12);
 for(let i=0;i<burning.length;i++){
  let enemy=burning[i],fade=Math.min(.5,enemy.burnTime*.28),size=Math.max(34,enemy.r*2.9);
  x.save();x.globalCompositeOperation='lighter';
  assets.drawSequence('flame',Math.floor(now*12+i)%3,enemy.x,enemy.y+enemy.r*.16,size,size,fade);
  x.restore();
 }
}
const empoweredSchoolUpdate=update;
update=function(dt){
 empoweredSchoolUpdate(dt);if(state!=='play'||paused||P.bonus)return;
 P.ghostProtocol=Math.max(0,(P.ghostProtocol||0)-dt);
 for(let e of enemies){if(e.arcaneMark>0){e.arcaneMark-=dt;e.hp-=(e.arcanePower||0)*dt;e.hit=.05}if(e.burnTime>0){e.burnTime-=dt;e.hp-=(e.burnPower||0)*dt;e.hit=.05}if(e.ghostMark>0){e.ghostMark-=dt;e.hp-=(e.ghostPower||0)*dt;e.hit=.05}}
 if(P.flame>0){let radius=88+(P.thornsAwake?18:0),power=P.flamePower||schoolSpellPower();enemies.forEach(e=>{if(Math.hypot(e.x-P.x,e.y-P.y)<radius+e.r){classMagicImpact(e,power*.72*dt);e.burnTime=Math.max(e.burnTime||0,2.5);e.burnPower=Math.max(e.burnPower||0,power*.34)}})}
 updateExecutionBeam(dt);updateKernelRush(dt);updateKernelTrails(dt);updateSanctuary(dt);updatePredatorEchoes(dt);updateAimSatellite(dt);
};
function drawClassMagicWorld(){
 let now=performance.now()/1000;x.save();x.imageSmoothingEnabled=false;
 let beam=P.executionBeam;
 if(beam){let pulse=1+Math.sin(now*18)*.12;x.globalAlpha=.18;x.fillStyle='#b98dff';x.fillRect(beam.x-beam.radius*pulse,64,beam.radius*2*pulse,beam.y-64);x.globalAlpha=.9;x.strokeStyle='#e7d9ff';x.lineWidth=3;x.beginPath();x.moveTo(beam.x,64);x.lineTo(beam.x,beam.y);x.stroke();x.strokeStyle='#ae8cff';x.lineWidth=2;x.beginPath();x.arc(beam.x,beam.y,beam.radius*pulse,0,Math.PI*2);x.stroke();let assets=globalThis.HimikoVfxAssets;if(assets){x.save();x.globalCompositeOperation='lighter';assets.drawSequence('lightning',Math.floor(now*15)%3,beam.x,beam.y,84,108,.72);x.restore()}}
 for(let trail of P.kernelTrails||[]){let alpha=Math.min(.5,trail.life/trail.max*.5);x.globalAlpha=alpha;x.fillStyle='#ff653f';x.fillRect(trail.x-trail.radius*.72,trail.y-trail.radius*.35,trail.radius*1.44,trail.radius*.7);x.strokeStyle='#ffd18b';x.lineWidth=1;x.strokeRect(trail.x-trail.radius*.72,trail.y-trail.radius*.35,trail.radius*1.44,trail.radius*.7)}
 let sanctuary=P.sanctuary;
 if(sanctuary){let alpha=.32+.12*Math.sin(now*5);x.globalAlpha=alpha;x.fillStyle='#61dfff';x.beginPath();x.arc(sanctuary.x,sanctuary.y,sanctuary.radius,0,Math.PI*2);x.fill();x.globalAlpha=.85;x.strokeStyle='#c9f8ff';x.lineWidth=2;x.beginPath();x.arc(sanctuary.x,sanctuary.y,sanctuary.radius-4+Math.sin(now*3)*3,0,Math.PI*2);x.stroke();x.setLineDash([5,4]);x.beginPath();x.arc(sanctuary.x,sanctuary.y,sanctuary.radius*.62,0,Math.PI*2);x.stroke();x.setLineDash([]);drawSanctuaryBells(sanctuary)}
 for(let echo of P.predatorEchoes||[])drawPredatorHimikoClone(echo,now);
 let satellite=P.aimSatellite;
 if(satellite){x.globalAlpha=.95;x.fillStyle='#241b2b';x.beginPath();x.arc(satellite.x,satellite.y,10,0,Math.PI*2);x.fill();x.strokeStyle='#fff0a8';x.lineWidth=2;x.beginPath();x.arc(satellite.x,satellite.y,12+Math.sin(now*8)*2,0,Math.PI*2);x.stroke();x.fillStyle='#fff9ce';x.fillRect(satellite.x-2,satellite.y-2,4,4)}
 drawBurningVfx(now);x.restore()
}
/* Ecos Predatórios não são orbes: são instâncias incompletas da Himiko.
   Elas nascem por trás da original, correm até o alvo e permanecem no passe
   do mundo, portanto nenhum efeito visual passa por cima da protagonista. */
function drawPredatorHimikoClone(echo,now){
 let arriving=echo.delay>0,fadeOut=Math.min(1,echo.life/.42),alpha=(arriving?.76:.62)*fadeOut,pulse=.9+Math.sin(now*7+echo.index)*.08;
 x.save();x.translate(echo.x,echo.y+2);
 x.globalAlpha=alpha*.65;x.fillStyle='#090616';x.beginPath();x.ellipse(0,38,16*pulse,3.4,0,0,Math.PI*2);x.fill();
 if(arriving){x.globalAlpha=.36+.16*Math.sin(now*8+echo.index);x.strokeStyle='#d8c1ff';x.lineWidth=1.4;x.setLineDash([3,3]);x.beginPath();x.ellipse(0,36,20,5,0,0,Math.PI*2);x.stroke();x.setLineDash([])}
 let animState=arriving?'idle':'run_shoot';
 if(typeof himikoV3Ready==='function'&&himikoV3Ready(animState)){
  let asset=himikoV3Config().assets[animState],frame=arriving?Math.floor((echo.idleClock||0)*4)%asset.frames:Math.floor((echo.runClock||0)*12)%asset.frames,oldFacing=P.facing;
  try{
   P.facing=echo.facing||oldFacing||1;
   x.scale(.84,.84);x.globalCompositeOperation='source-over';x.filter='brightness(.42) saturate(2.25) hue-rotate(42deg) contrast(1.3)';
   drawHimikoV3Frame(animState,frame,alpha/.84);
   x.translate(-2*(P.facing||1),0);x.globalCompositeOperation='screen';x.filter='brightness(.72) saturate(2.65) hue-rotate(82deg)';
   drawHimikoV3Frame(animState,frame,alpha*.26);
  }finally{P.facing=oldFacing}
 }else{
  x.globalAlpha=alpha;x.fillStyle='#211238';x.fillRect(-8,-25,16,31);x.fillStyle='#c9a8ff';x.fillRect(-4,-29,8,6);x.fillRect((echo.facing||1)*8,-14,7,3);
 }
 x.restore();P.predatorEchoDraws=(P.predatorEchoDraws||0)+1;
}
function clearClassMagicEffects(){
 P.executionBeam=null;P.kernelRush=null;P.kernelTrails=[];P.sanctuary=null;P.sanctuaryInside=false;P.predatorEchoes=[];P.aimSatellite=null;
}
const empoweredSchoolDraw=draw;
draw=function(){empoweredSchoolDraw();let m=magicBook[P.magic]||magicBook[1],hud=document.querySelector('#resources'),cost=typeof classMagicCost==='function'?classMagicCost():25;if(hud)hud.textContent='✦ '+P.fragments+' · '+m.name+' ['+(globalThis.HimikoControls?.label?.('cast')||'Q')+' · '+cost+' MANA · GRAU '+schoolRank()+']';if(P.magicCooldown>0&&state==='play'){let total=P.magicCooldownDuration||.62,width=76*(1-P.magicCooldown/total);x.fillStyle=m.color;x.fillRect(W-95,49,Math.max(0,width),3)}};
globalThis.HimikoClassMagic=Object.freeze({
 version:'2.3.0-shadow-clone-staging',drawWorld:drawClassMagicWorld,clear:clearClassMagicEffects,
 snapshot:()=>({beam:!!P.executionBeam,rush:!!P.kernelRush,sanctuary:!!P.sanctuary,echoes:(P.predatorEchoes||[]).length,echoStyle:'himiko-shadow-clone',echoDelay:Math.max(0,...(P.predatorEchoes||[]).map(e=>e.delay||0)),echoDraws:P.predatorEchoDraws||0,satellite:!!P.aimSatellite})
});
magicMenu();
