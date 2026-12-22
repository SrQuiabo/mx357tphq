/* Apresentação final do panteão: entradas, padrões, estágios e telegrafia temática. */
const BOSS_PRESENTATION_VERSION='1.0.0';

function bossPresentationForm(enemy){return bossPantheon[enemy.bossIdentity]||bossPantheon[0]}
function bossStageName(enemy){let form=bossPresentationForm(enemy);return form.stages[Math.max(0,(enemy.identityStage||1)-1)]||`ESTÁGIO ${enemy.identityStage||1}`}

const presentationEnemyFactory=makeEnemy;
makeEnemy=function(type,boss=false,mini=false){
 let enemy=presentationEnemyFactory(type,boss,mini);if(!boss)return enemy;
 enemy.presentationIntro=3.4;enemy.presentationIntroMax=3.4;enemy.presentationDeckIndex=0;enemy.presentationTeleMax=0;enemy.presentationChargeMax=0;enemy.presentationStageFlash=0;enemy.presentationStageFrom=1;
 return enemy
};

const presentationBossShoot=enemyShoot;
enemyShoot=function(enemy){
 if(!enemy.boss)return presentationBossShoot(enemy);
 globalThis.HimikoRootkitAnimation?.onAttackReleased?.(enemy);
 if(enemy.bossIdentity===0)return HimikoRootkitBattle.shoot(enemy);
 let attack=enemy.attack||'common',stage=enemy.identityStage||1,angle=Math.atan2(enemy.teleY-enemy.y,enemy.teleX-enemy.x),power=enemy.shot;
 if(attack==='common'){bossAimedFan(enemy,3+stage*2,.52+stage*.08,245+stage*12,power*.72,enemy.color);return}
 if(attack==='burst'){
  let speeds=[175,235,305,375];
  speeds.slice(0,2+stage).forEach((speed,index)=>bossProjectile(enemy,enemy.x,enemy.y,angle+(index-(1+stage)/2)*.045,speed,power*(.82+index*.06),5+index*.7,enemy.color,enemy.pierce,index===0?.18:0));
  return
 }
 if(attack==='nova'){
  let count=10+stage*2,offset=(enemy.bossIdentity*.19+(enemy.spin||0));
  for(let i=0;i<count;i++)bossProjectile(enemy,enemy.x,enemy.y,i*Math.PI*2/count+offset,155+(i%2)*78,power*.62,5,i%2?enemy.color:'#ffe29a',enemy.pierce,i%5===0?.22:0);
  enemy.spin=(enemy.spin||0)+.27;return
 }
 presentationBossShoot(enemy)
};

function beginBossPattern(enemy){
 if(enemy.rootkitOwnPattern)return;
 let form=bossPresentationForm(enemy),deck=form.deck||[],pattern=deck[enemy.presentationDeckIndex%deck.length];if(!pattern)return;
 enemy.presentationDeckIndex++;enemy.attack=pattern[0];enemy.attackLabel=pattern[1];enemy.tele=pattern[2];enemy.presentationTeleMax=pattern[2];
 sfx('bossPattern',enemy.bossIdentity)
}

function beginBossSpecial(enemy){
 let form=bossPresentationForm(enemy);enemy.presentationChargeMax=Math.max(.01,enemy.identityCharge);enemy.presentationTeleMax=0;
 screenFlash=Math.max(screenFlash,.16);screenShake=Math.max(screenShake,2.4);sfx('bossSpecial',enemy.bossIdentity)
}

function beginBossStage(enemy,previous){
 enemy.presentationStageFrom=previous;enemy.presentationStageFlash=1.45;enemy.presentationChargeMax=0;
 screenFlash=Math.max(screenFlash,.38);screenShake=Math.max(screenShake,3.25);addPolishFx(enemy.x,enemy.y,enemy.color,24,bossStageName(enemy));sfx('bossStage',enemy.bossIdentity)
}

const presentationBossUpdate=updateEnemy;
updateEnemy=function(enemy,dt){
 if(!enemy.boss){presentationBossUpdate(enemy,dt);return}
 let previousTele=enemy.tele||0,previousCharge=enemy.identityCharge||0,previousStage=enemy.identityStage||1;
 presentationBossUpdate(enemy,dt);
 enemy.presentationIntro=Math.max(0,(enemy.presentationIntro||0)-dt);enemy.presentationStageFlash=Math.max(0,(enemy.presentationStageFlash||0)-dt);
 if(previousStage<(enemy.identityStage||1))beginBossStage(enemy,previousStage);
 if(previousCharge<=0&&(enemy.identityCharge||0)>0)beginBossSpecial(enemy);
 else if(previousTele<=0&&(enemy.tele||0)>0&&!(enemy.identityCharge>0))beginBossPattern(enemy)
};

function drawBossSigil(id,cx,cy,size,color,alpha=1){
 if(id===8){globalThis.HimikoKrakenArt?.sigil?.(x,cx,cy,size,alpha);return;}
 x.save();x.translate(cx,cy);x.globalAlpha=alpha;x.strokeStyle=color;x.fillStyle=color;x.lineWidth=Math.max(1,size*.09);x.beginPath();
 if(id===0){x.moveTo(-size,0);x.lineTo(-size*.72,-size*.72);x.lineTo(-size*.25,-size*.2);x.lineTo(0,-size);x.lineTo(size*.25,-size*.2);x.lineTo(size*.72,-size*.72);x.lineTo(size,0);x.closePath();x.stroke();x.strokeRect(-size,size*.18,size*2,size*.3)}
 if(id===1){for(let i=-1;i<=1;i++){x.moveTo(i*size*.75,size*.72);x.lineTo(i*size*.75,-size*.22);x.arc(i*size*.75,-size*.5,size*.28,Math.PI/2,Math.PI*2.5)}x.stroke()}
 if(id===2){x.strokeRect(-size,-size,size*2,size*2);x.strokeRect(-size*.58,-size*.58,size*1.16,size*1.16);for(let i=-1;i<=1;i+=2){x.moveTo(i*size,-size*.35);x.lineTo(i*size-size*.35*i,0);x.lineTo(i*size,size*.35)}x.stroke()}
 if(id===3){x.ellipse(0,0,size,size*.58,0,0,Math.PI*2);x.stroke();x.beginPath();x.arc(0,0,size*.3,0,Math.PI*2);x.fill()}
 if(id===4){for(let i=-2;i<=2;i++){let xx=i*size*.42,yy=Math.sin(i)*size*.25;x.strokeRect(xx-size*.22,yy-size*.3,size*.44,size*.6)}}
 if(id===5){x.moveTo(0,-size);x.lineTo(size,size*.75);x.lineTo(-size,size*.75);x.closePath();x.stroke();x.strokeRect(-size*.55,-size*.18,size*1.1,size*.75)}
 if(id===6){for(let i=0;i<6;i++){let a=i*Math.PI/3-Math.PI/2,b=(i+1)*Math.PI/3-Math.PI/2;x.moveTo(Math.cos(a)*size,Math.sin(a)*size);x.lineTo(Math.cos(b)*size,Math.sin(b)*size)}x.stroke();x.strokeRect(-size*.38,-size*.38,size*.76,size*.76)}
 if(id===7){x.moveTo(0,-size);x.lineTo(0,size);for(let side of[-1,1]){x.moveTo(0,-size*.35);x.lineTo(side*size,-size*.72);x.lineTo(side*size*.55,0);x.lineTo(side*size,size*.55);x.lineTo(0,size*.25)}x.stroke()}
 if(id===9){x.strokeRect(-size*.68,-size,size*1.36,size*2);for(let i=-1;i<=1;i++){x.moveTo(-size*.45,i*size*.42);x.lineTo(size*.45,i*size*.42)}x.stroke();x.beginPath();x.moveTo(-size*.35,-size*.68);x.lineTo(size*.35,-size*.12);x.moveTo(size*.35,-size*.68);x.lineTo(-size*.35,-size*.12);x.stroke()}
 x.restore()
}

function drawBossChargeTheme(enemy,form){
 if(enemy.bossIdentity===0)return;
 if(!(enemy.identityCharge>0))return;let id=enemy.bossIdentity,t=performance.now()/1000,pulse=.38+Math.sin(t*9)*.12,progress=1-enemy.identityCharge/Math.max(.01,enemy.presentationChargeMax||enemy.identityCharge);
 x.save();x.globalAlpha=pulse;x.strokeStyle=form.color;x.fillStyle=form.color;x.lineWidth=2;x.setLineDash([5,5]);
 if(id===0){for(let i=0;i<7;i++){let a=i*Math.PI*2/7-t;x.strokeRect(P.x+Math.cos(a)*78-4,P.y+Math.sin(a)*78-4,8,8)}}
 if(id===1){for(let i=-1;i<=1;i++){x.beginPath();x.arc(enemy.x+i*18,enemy.y,8+progress*8,0,Math.PI*2);x.stroke()}}
 if(id===2){x.strokeRect(28+progress*55,69+progress*25,W-56-progress*110,H-98-progress*50)}
 if(id===3){x.beginPath();x.arc(P.x,P.y,22+progress*28,0,Math.PI*2);x.stroke()}
 if(id===4){for(let ring=1;ring<=3;ring++){x.beginPath();x.arc(enemy.x,enemy.y,ring*31+progress*15,ring*.6+t,ring*1.4+t);x.stroke()}}
 if(id===5){for(let i=0;i<4;i++){let a=i*Math.PI/2+t*.35;x.strokeRect(enemy.x+Math.cos(a)*75-9,enemy.y+Math.sin(a)*52-9,18,18)}}
 if(id===6){for(let xx=70;xx<W;xx+=105){x.beginPath();x.moveTo(xx,60);x.lineTo(xx,H-18);x.stroke()}for(let yy=95;yy<H;yy+=84){x.beginPath();x.moveTo(15,yy);x.lineTo(W-15,yy);x.stroke()}}
 if(id===7){for(let side of[-1,1]){x.beginPath();x.moveTo(enemy.x,enemy.y);x.quadraticCurveTo(enemy.x+side*105,enemy.y-72,enemy.x+side*145,enemy.y+22);x.stroke()}}
 if(id===8){for(let q of[{x:enemy.x,y:enemy.y},{x:P.x,y:P.y}]){x.beginPath();x.arc(q.x,q.y,30+progress*22,0,Math.PI*2);x.stroke()}}
 if(id===9){for(let yy=60;yy<H;yy+=22){x.globalAlpha=pulse*(.45+((yy/22|0)%2)*.4);x.fillRect(0,yy,W,2)}}
 x.setLineDash([]);x.restore()
}

function drawBossIntro(enemy,form){
 if(enemy.bossIdentity===0){globalThis.HimikoRootkitAnimation?.drawIntro?.(enemy);return;}
 if(!(enemy.presentationIntro>0))return;let elapsed=enemy.presentationIntroMax-enemy.presentationIntro,fade=Math.min(1,elapsed/.35,enemy.presentationIntro/.55);
 x.save();x.globalAlpha=Math.max(0,fade);x.fillStyle='#05040dde';x.fillRect(0,154,W,104);x.fillStyle=form.color;x.fillRect(0,154,W,3);x.fillRect(0,255,W,3);drawBossSigil(enemy.bossIdentity,W/2-310,206,27,form.color,1);x.textAlign='center';x.fillStyle=form.color;x.font='14px "Press Start 2P"';x.fillText(enemy.bossFormName,W/2,190);x.fillStyle='#fff';x.font='8px "Press Start 2P"';x.fillText(form.title,W/2,211);x.fillStyle='#a79cb8';x.font='6px "Press Start 2P"';x.fillText(form.intro,W/2,232);x.restore()
}

function drawBossPresentationOverlay(){
 let enemy=enemies.find(target=>target.boss&&!target.dead);if(!enemy||P.bonus)return;let form=bossPresentationForm(enemy),now=performance.now()/1000;
 drawBossChargeTheme(enemy,form);
 if(enemy.presentationStageFlash>0&&enemy.bossIdentity!==0){let alpha=Math.min(.72,enemy.presentationStageFlash/.9);x.save();x.globalAlpha=alpha;x.fillStyle='#05040de8';x.fillRect(0,205,W,82);x.strokeStyle=form.color;x.lineWidth=3;x.beginPath();x.moveTo(0,205);x.lineTo(W,205);x.moveTo(0,287);x.lineTo(W,287);x.stroke();x.fillStyle=form.color;x.font='15px "Press Start 2P"';x.textAlign='center';x.fillText(`ESTÁGIO ${enemy.identityStage} · ${bossStageName(enemy)}`,W/2,246);x.fillStyle='#fff';x.font='7px "Press Start 2P"';x.restore()}
 drawBossIntro(enemy,form)
}

const presentationDrawBase=draw;
draw=function(){presentationDrawBase();drawBossPresentationOverlay()};

globalThis.HimikoBossPresentation=Object.freeze({
 version:BOSS_PRESENTATION_VERSION,
 catalog:bossPantheon.map((form,index)=>({index,name:form.name,sigil:form.sigil,intro:form.intro,stages:[...form.stages],deck:form.deck.map(pattern=>[...pattern])})),
 stageName:bossStageName
});
