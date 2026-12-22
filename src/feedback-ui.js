/* Impactos, leitura de ameaça e apresentação da fase bônus.
   O feedback não depende de um único efeito: todo evento importante pode
   emitir um sinal curto com cor, ícone, animação e som. O barramento é global
   para que cartas, classes e inimigos possam usá-lo sem criar HUDs paralelos. */
const feedbackSignals=[];
const feedbackSignalCooldown=new Map();
let feedbackDamageContext=null;
function feedbackEnemyName(enemy){
 const names={duelist:'DUELISTA',assassin:'ASSASSINO',sentinel:'SENTINELA',tank:'TANQUE',sniper:'SNIPER',ddos:'DDoS',threadlock:'DEADLOCK',boss:'CHEFE'};
 const type=enemy?.type||enemy?.sourceType;
 return enemy?.bossFormName||names[type]||String(type||'AMEAÇA').toUpperCase()
}
function feedbackDamageCause(){
 let context=feedbackDamageContext,kind=context?.kind||'',actor=context?.actor||null;
 if(kind==='projectile'&&!actor){
  actor=enemyBullets.find(b=>globalThis.HimikoPlayerHitbox?HimikoPlayerHitbox.intersectsCircle(b):Math.hypot(b.x-P.x,b.y-P.y)<(b.r||4)+P.r);
 }
 if(!kind){let stack=new Error().stack||'';kind=stack.includes('updateBullets')?'projectile':stack.includes('updateEnemy')?'contact':stack.includes('kill')?'explosion':stack.includes('core.js:13')?'trap':'impact'}
 const prefix={projectile:'TIRO',contact:'CONTATO',explosion:'EXPLOSÃO',trap:'MINA',impact:'IMPACTO'}[kind]||'IMPACTO';
 return {kind,actor:feedbackEnemyName(actor),label:actor?`${prefix} · ${feedbackEnemyName(actor)}`:prefix}
}
function withFeedbackDamageContext(context,callback){let prior=feedbackDamageContext;feedbackDamageContext=context;try{return callback()}finally{feedbackDamageContext=prior}}
function feedbackDeathAdvice(cause=P.lastDamageCause){
 if(!cause)return '';
 const noDash=globalThis.HimikoClassArchetypes?.dashRules?.().enabled===false;
 const movement=noDash?'Sua classe não tem dash: preserve um corredor livre e comece a andar durante o aviso.':'Guarde stamina para atravessar uma ameaça quando não houver espaço para caminhar.';
 const tip=cause.kind==='trap'?'Saia do contorno da mina enquanto ela está armando; o X nas minas da Sentinela indica que estão ativas.':
  cause.kind==='explosion'?'Afaste-se do inimigo explosivo antes do golpe final.':
  cause.kind==='contact'?'Evite encostar no corpo do inimigo; recue para uma área aberta antes de ficar cercada.':
  cause.actor==='SNIPER'?'Quando a linha da mira ficar contínua, ande de lado: o alvo já está fixado.':
  cause.kind==='projectile'?'Desvie de lado. As duas setas atrás de um tiro indicam que ele supera a perfuração do seu disparo.':
  'Observe o aviso do ataque e procure a passagem livre antes de avançar.';
 return tip+' '+movement;
}
function feedbackSignal(key,text,color='#fff',point=null,options={}){
  if(!text)return false;
  const now=performance.now()/1000,gate=options.gate===undefined?.24:Math.max(0,options.gate),last=feedbackSignalCooldown.get(key)||-Infinity;
  if(gate>0&&now-last<gate)return false;
  feedbackSignalCooldown.set(key,now);
  const world=point&&Number.isFinite(point.x)&&Number.isFinite(point.y)?point:{x:P.x,y:P.y};
  const max=Math.max(.28,options.life||.86);
  feedbackSignals.push({key,text,color,icon:options.icon||'◆',x:world.x,y:world.y,screen:Boolean(options.screen),screenX:Number.isFinite(options.screenX)?options.screenX:W/2,screenY:Number.isFinite(options.screenY)?options.screenY:148,life:max,max,size:options.size||7,sub:options.sub||'',sound:options.sound||'',soundVolume:options.soundVolume});
  if(feedbackSignals.length>18)feedbackSignals.splice(0,feedbackSignals.length-18);
  if(options.notice){notice=text;setTimeout(()=>{if(notice===text)notice=''},Math.round(max*1000+120))}
  if(options.sound)try{sfx(options.sound,options.soundVolume===undefined?.2:options.soundVolume)}catch(_){/* áudio opcional */}
  return true;
}
function feedbackPlayer(text,color,options={}){return feedbackSignal(options.key||text,text,color,{x:P.x,y:P.y},options)}
function feedbackScreen(text,color,options={}){return feedbackSignal(options.key||text,text,color,{x:W/2,y:options.screenY||148},{...options,screen:true})}
globalThis.HimikoFeedback=Object.freeze({signal:feedbackSignal,player:feedbackPlayer,screen:feedbackScreen,snapshot:()=>feedbackSignals.map(s=>({key:s.key,text:s.text,life:s.life,screen:s.screen}))});

const feedbackKill=kill;
kill=function(e){let valid=!e.dead,px=e.x,py=e.y,col=e.color,boss=e.boss;withFeedbackDamageContext({kind:'explosion',actor:e},()=>feedbackKill(e));if(valid&&e.dead){killChain=killChainClock>0?killChain+1:1;killChainClock=2.1;let firstFx=polishFx.length;addPolishFx(px,py,col,boss?24:8);if(boss&&e.bossIdentity===8&&!e.finalDuel)for(let i=firstFx;i<polishFx.length;i++)polishFx[i].vfx='kraken-debris';screenShake=Math.max(screenShake,boss?3.25:1.25);screenFlash=Math.max(screenFlash,boss?.42:.04);sfx(boss?'boss':'kill');if(boss)feedbackSignal('boss-kill','NÚCLEO DESTRUÍDO','#ffe29a',{x:px,y:py},{icon:'✦',screen:true,screenY:166,life:1.2,sound:'boss',soundVolume:.12,gate:.1,notice:true})}};
const feedbackHurt=hurt;
hurt=function(d){let hp=P.hp,shield=P.shield,cause=feedbackDamageCause();feedbackHurt(d);if(P.hp<hp){let amount=Math.max(1,Math.ceil(hp-P.hp));P.lastDamageCause={...cause,amount,phase,time:performance.now()};screenShake=Math.max(screenShake,2.8);screenFlash=Math.max(screenFlash,.28);addPolishFx(P.x,P.y,'#ff7bad',9);if(state==='dead'&&P.hp<=0)O.innerHTML=`<div class="panel"><h1 class="logo">FIM DO RITUAL</h1><p class="sub">FASE ${phase}<br><br>CAUSA: ${cause.label}</p><button class="btn" onclick="location.reload()">TENTAR NOVAMENTE</button></div>`}else if(P.shield<shield){P.lastDamageCause={...cause,amount:0,phase,time:performance.now()};screenShake=Math.max(screenShake,1.4);addPolishFx(P.x,P.y,'#d8ccff',7)}};
const feedbackEnemyUpdate=updateEnemy;
updateEnemy=function(e,dt){let charge=e.identityCharge||0,threadState=e.threadState||'';withFeedbackDamageContext({kind:'contact',actor:e},()=>feedbackEnemyUpdate(e,dt));if(e.boss&&charge<=0&&e.identityCharge>0)sfx('warning');if(threadState!==e.threadState&&e.threadState==='tracking')feedbackSignal('deadlock-charge','DEADLOCK · SAIA DA LINHA','#65f0d0',{x:e.x,y:e.y},{icon:'⌁',life:.8,gate:.25})};
const feedbackBulletUpdate=updateBullets;
updateBullets=function(dt){
 let spots=[];outer:for(let i=0;i<Math.min(P.bullets.length,24);i++)for(let j=0;j<Math.min(enemyBullets.length,80);j++){let a=P.bullets[i],b=enemyBullets[j];if(Math.hypot(a.x-b.x,a.y-b.y)<a.r+b.r){spots.push({x:(a.x+b.x)/2,y:(a.y+b.y)/2,c:a.p>0?'#8edfff':'#f5d6ff'});if(spots.length>=4)break outer}}
 const impact=enemyBullets.find(b=>globalThis.HimikoPlayerHitbox?HimikoPlayerHitbox.intersectsCircle(b):Math.hypot(b.x-P.x,b.y-P.y)<(b.r||4)+P.r);
 withFeedbackDamageContext({kind:'projectile',actor:impact},()=>feedbackBulletUpdate(dt));if(spots.length){spots.forEach(q=>addPolishFx(q.x,q.y,q.c,4));sfx('cancel')}
};
const feedbackUpdate=update;
update=function(dt){HimikoCamera.update(dt);const pendingTrap=traps.find(t=>t&&t.life>0&&!(t.arm>0)&&(globalThis.HimikoPlayerHitbox?HimikoPlayerHitbox.intersectsCircle(t):Math.hypot(t.x-P.x,t.y-P.y)<t.r+P.r));withFeedbackDamageContext(pendingTrap?{kind:'trap',actor:null}:null,()=>feedbackUpdate(dt));if(!paused){screenShake=Math.min(HimikoCamera.maxShake,Math.max(0,screenShake-dt*18));screenFlash=Math.max(0,screenFlash-dt*2.6);killChainClock=Math.max(0,killChainClock-dt);if(!killChainClock)killChain=0;polishFx.forEach(f=>{f.life-=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=26*dt});polishFx=polishFx.filter(f=>f.life>0);feedbackSignals.forEach(s=>s.life-=dt);for(let i=feedbackSignals.length-1;i>=0;i--)if(feedbackSignals[i].life<=0)feedbackSignals.splice(i,1)}};

drawBonus=function(){};
function drawDreamCrystal(c){let color=c.k==='mana'?'#7ddcff':c.k==='health'?'#ff8dc5':'#ffe29a',icon=c.k==='mana'?'M':c.k==='health'?'♥':'✦',pulse=1+Math.sin(c.pulse*7)*.13;x.save();x.translate(c.x,c.y);x.scale(pulse,pulse);x.globalAlpha=.18;x.fillStyle=color;x.fillRect(-18,-18,36,36);x.globalAlpha=1;x.strokeStyle='#fff';x.lineWidth=2;x.beginPath();x.moveTo(0,-13);x.lineTo(10,0);x.lineTo(0,13);x.lineTo(-10,0);x.closePath();x.stroke();x.fillStyle=color;x.fill();x.fillStyle='#130d22';x.font='6px "Press Start 2P"';x.textAlign='center';x.fillText(icon,0,2);if(c.rest>0){x.fillStyle='#fff';x.fillRect(-5,18,3,3);x.fillRect(1,18,3,3)}x.restore()}
function drawBonusPolished(px,py){
 if(!P.bonus)return;let t=performance.now()/1000;x.save();x.fillStyle='#1c103322';x.fillRect(0,48,W,H-48);x.strokeStyle='#ffe29a';x.lineWidth=3;x.strokeRect(13,58,W-26,H-74);
 x.fillStyle='#080611dd';x.fillRect(W/2-232,60,464,42);x.strokeStyle='#8edfff';x.lineWidth=1;x.strokeRect(W/2-232,60,464,42);x.fillStyle='#ffe29a';x.font='13px "Press Start 2P"';x.textAlign='center';x.fillText('✦ FASE BÔNUS · A CAÇADA DOS SLIMES ✦',W/2,79);
if(P.bonusIntro>0){let progress=Math.min(.999,(5.2-P.bonusIntro)/5.2),frame=Math.min(9,Math.floor(progress*10)),col=frame%5,row=Math.floor(frame/5),sx=[0,345,680,1020,1340][col],sy=row?323:20;if(globalThis.HimikoNeonMotion?.drawSleep(px,py,progress)){}else if(sleepArt.complete&&sleepArt.naturalWidth)x.drawImage(sleepArt,sx,sy,320,295,px-104,py-82,208,158);else{x.fillStyle='#7ddcff';x.fillRect(px-35,py-8,70,18)}let labels=['DORMINDO...','UM SLIME SUSSURRA','O SONHO SE MOVE','HIMIKO DESPERTA','ABRINDO OS OLHOS','RECUPERANDO O FÔLEGO','PEGANDO A ARMA','LEVANTANDO','FIRME NO CHÃO','PRONTA PARA CORRER'];x.fillStyle='#fff';x.font='8px "Press Start 2P"';x.fillText(labels[frame],W/2,119);x.fillStyle='#33284a';x.fillRect(W/2-150,130,300,5);x.fillStyle='#ffe29a';x.fillRect(W/2-150,130,300*progress,5);x.restore();return}
 bonusCrystals.forEach(drawDreamCrystal);let ratio=Math.min(1,Math.max(0,P.bonusTimer/20)),urgent=P.bonusTimer<=5;x.fillStyle='#0a0712dd';x.fillRect(W/2-151,108,302,24);x.strokeStyle=urgent?'#ff7bad':'#8edfff';x.strokeRect(W/2-151,108,302,24);x.fillStyle=urgent?'#ff7bad':'#8edfff';x.fillRect(W/2-148,111,296*ratio,18);x.fillStyle='#fff';x.font='8px "Press Start 2P"';x.fillText(P.bonusTimer.toFixed(1)+'s · '+bonusRun.caught+'/6',W/2,124);if(bonusRun.chain>=2&&bonusRun.chainClock>0){x.fillStyle='#ffe29a';x.font='9px "Press Start 2P"';x.fillText('SEQUÊNCIA ×'+bonusRun.chain,W/2,151)}x.fillStyle='#d8ceea';x.font='6px "Press Start 2P"';x.fillText('ALCANCE OS SLIMES · RECOLHA AS CARTAS DERRUBADAS',W/2,H-22);x.restore()
}
function drawFeedbackSignals(cameraFrame=HimikoCamera.frame(0)){
  if(!feedbackSignals.length)return;
  for(const signal of feedbackSignals){
    const progress=Math.max(0,Math.min(1,1-signal.life/signal.max));
    const fade=Math.min(1,signal.life*5,progress<.12?progress/Math.max(.01,.12):1);
    if(!(fade>0))continue;
    const sx=signal.screen?signal.screenX:signal.x,sy=signal.screen?signal.screenY-progress*8:signal.y-20-progress*22;
    const label=`${signal.icon} ${signal.text}`;
    x.save();if(cameraFrame.hydra&&!signal.screen)HimikoCamera.apply(x,cameraFrame);x.globalAlpha=fade*.94;x.font=`${signal.size}px "Press Start 2P"`;x.textAlign='center';x.textBaseline='middle';
    const width=Math.max(42,x.measureText(label).width+16),height=signal.sub?30:20;
    x.fillStyle='#07050ddd';x.fillRect(sx-width/2,sy-height/2,width,height);
    x.strokeStyle=signal.color;x.lineWidth=1.5;x.strokeRect(sx-width/2,sy-height/2,width,height);
    x.fillStyle=signal.color;x.fillText(label,sx,sy-(signal.sub?5:0));
    if(signal.sub){x.globalAlpha=fade*.72;x.fillStyle='#f4efff';x.font='5px "Press Start 2P"';x.fillText(signal.sub,sx,sy+8)}
    x.restore();
  }
}
function feedbackBossBarTop(){
 const hud=document.querySelector('.hud')?.getBoundingClientRect(),canvas=C.getBoundingClientRect();
 if(!Number.isFinite(hud?.bottom)||!(canvas.height>0))return 83;
 return Math.max(83,Math.min(H-80,(hud.bottom-canvas.top)*H/canvas.height+8));
}
function drawPolishOverlay(cameraFrame=HimikoCamera.frame(0)){
 document.querySelector('.hud')?.classList?.toggle('hydra-hud',!P.bonus&&state==='play'&&enemies.some(e=>!e.dead&&globalThis.HimikoHydraBattle?.handles(e)));
 x.save();x.save();if(cameraFrame.hydra)HimikoCamera.apply(x,cameraFrame);P.bullets.slice(0,90).forEach(b=>{x.globalAlpha=b.visual==='droneShot'?.2:.34;x.strokeStyle=b.visual==='droneShot'?'#5af3ff':'#bcecff';x.lineWidth=b.visual==='droneShot'?1:2;if(b.visual==='droneShot'){x.beginPath();x.arc(b.x,b.y,b.r+2,0,Math.PI*2);x.stroke()}else x.strokeRect(b.x-b.r-2,b.y-b.r-2,b.r*2+4,b.r*2+4)});enemyBullets.slice(0,140).forEach(b=>{x.globalAlpha=b.visual==='tankShot'?.72:.42;x.strokeStyle=b.visual==='tankShot'?'#ff5a45':b.color||'#ff70c7';x.lineWidth=b.visual==='tankShot'?3:2;x.beginPath();x.arc(b.x,b.y,b.r+(b.visual==='tankShot'?5:2),0,Math.PI*2);x.stroke()});x.globalAlpha=1;x.restore();
 let boss=enemies.find(e=>e.boss&&!e.dead&&!(e.bossIdentity===8&&globalThis.HimikoKrakenBattle?.record(e).transition?.defeat));if(boss&&!P.bonus&&!(boss.rootkitIntroTime>0)){x.save();if(boss.bossIdentity===0||globalThis.HimikoHydraBattle?.handles(boss)||globalThis.HimikoOverloadBattle?.handles(boss)||globalThis.HimikoAngelGuard?.owns(boss)||globalThis.HimikoAngelSovereign?.handles(boss)||globalThis.HimikoAngelFeral?.handles(boss))x.translate(0,H-125);else x.translate(0,feedbackBossBarTop()-83);let bw=410,ratio=Math.max(0,boss.hp/boss.max),form=bossPantheon[boss.bossIdentity];x.fillStyle='#07050ddd';x.fillRect(W/2-bw/2-5,83,bw+10,29);x.strokeStyle=form.color;x.lineWidth=2;x.strokeRect(W/2-bw/2-5,83,bw+10,29);x.fillStyle='#25172d';x.fillRect(W/2-bw/2,101,bw,6);x.fillStyle=form.color;x.fillRect(W/2-bw/2,101,bw*ratio,6);x.fillStyle='#fff';x.font='bold 11px system-ui';x.textAlign='center';x.fillText(boss.bossFormName+(globalThis.HimikoRootkitBattle?.metamorphosing?.(boss)?' · METAMORFOSE · PROTEGIDO':' · FASE '+boss.identityStage+'/3'),W/2,96);x.restore()}
 x.save();if(cameraFrame.hydra)HimikoCamera.apply(x,cameraFrame);polishFx.forEach(f=>{x.globalAlpha=1;if(globalThis.HimikoKrakenArt?.particle(x,f))return;x.globalAlpha=Math.min(1,f.life/(f.max||.4));x.fillStyle=f.color;if(f.text){x.font='7px "Press Start 2P"';x.textAlign='center';x.fillText(f.text,f.x,f.y)}else x.fillRect(f.x-f.size/2,f.y-f.size/2,f.size,f.size)});x.globalAlpha=1;x.restore();drawFeedbackSignals(cameraFrame);
 if(P.hp/P.maxHp<.25&&state==='play'&&!P.bonus){let a=.14+Math.sin(performance.now()/125)*.06;x.globalAlpha=a;x.fillStyle='#ff316f';x.fillRect(0,48,W,12);x.fillRect(0,H-12,W,12);x.fillRect(0,48,12,H-48);x.fillRect(W-12,48,12,H-48)}
 if(screenFlash>0){x.globalAlpha=Math.min(.34,screenFlash);x.fillStyle=screenFlash>.4?'#fff6c8':'#ff7bad';x.fillRect(0,48,W,H-48)}x.restore()
}
const polishedDrawBase=draw;
draw=function(){let px=P.x,py=P.y,hide=P.bonus&&P.bonusIntro>0;if(hide){P.x=-500;P.y=-500}let cameraFrame=HimikoCamera.frame(screenShake);HimikoLivingRoom.drawCameraBackdrop(cameraFrame);x.save();HimikoCamera.apply(x,cameraFrame);polishedDrawBase();if(!globalThis.HimikoKrakenColossus?.active()&&!(globalThis.HimikoKrakenArt?.view()>0))HimikoLivingRoom.drawWorldOcclusion();globalThis.HimikoHydraAnimation?.drawAttacks?.();x.restore();if(hide){P.x=px;P.y=py}drawBonusPolished(px,py);globalThis.HimikoRootkitAnimation?.drawCocoonLighting?.();drawPolishOverlay(cameraFrame);if(P.bonus){document.querySelector('#phase').textContent='FASE BÔNUS';document.querySelector('#enemy').textContent='SLIMES '+(bonusRun?.caught||0)+'/6';document.querySelector('#stats').textContent='SEM COMBATE · CAPTURE TODOS';document.querySelector('#resources').textContent='TEMPO '+(P.bonusIntro>0?'AGUARDE':P.bonusTimer.toFixed(1)+'s')}};

function showPolishedPause(){
 const controls=globalThis.HimikoControls, pauseKey=controls?.keyLabel?.(controls.bindings().pause)||'P';
 O.style.display='flex';O.innerHTML=`<div class="panel pause-panel"><p class="pause-eyebrow">CONEXÃO EM ESPERA</p><h1 class="paused">PAUSADO</h1><p class="pause-context">FASE ${phase} · ${schoolInfo().name}</p><div class="shop pause-actions"><button class="btn pause-primary" onclick="pause()">CONTINUAR</button><button class="btn" onclick="HimikoSettings.open()">CONFIGURAÇÕES</button></div><details class="pause-build"><summary>MINHA BUILD</summary><p>RELÍQUIAS: ${P.relics.join(' · ')||'NENHUMA'}</p><div class="pause-card-list">${[...new Set(P.order)].map(i=>{const c=cards[i];return `<p><strong>${c[0]} · ${P.cards[c[0]]}×</strong><br>${globalThis.HimikoCardPresentation?.copyFor(c)?.effect||c[2]}<br>${cardTotal(c)}</p>`}).join('')||'<p>Nenhuma carta adquirida.</p>'}</div></details><p class="pause-shortcuts">ESC / ${pauseKey} · CONTINUAR</p></div>`;
}
pause=function(){if(state!=='play')return;paused=!paused;inspectGrimoire=paused;renderInventory();if(paused)showPolishedPause();else O.style.display='none'};
const polishDevAction=devAction,polishDevPanel=devPanel;
devAction=function(a){if(a==='bonus'){devMode=false;paused=false;inspectGrimoire=false;startBonus();return}polishDevAction(a)};
devPanel=function(){polishDevPanel();if(!devMode)return;let shop=O.querySelector('.shop');if(shop&&!shop.querySelector('[data-bonus-test]')){let b=document.createElement('button');b.className='btn';b.dataset.bonusTest='1';b.textContent='TESTAR FASE BÔNUS';b.onclick=()=>devAction('bonus');shop.appendChild(b)}};
document.querySelector('.hint').textContent='WASD: MOVER · MOUSE: MIRAR · CLIQUE: DISPARAR · ESPAÇO: DASH · Q: MAGIA · P: PAUSA · M: SOM';

