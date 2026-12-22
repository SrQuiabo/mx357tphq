/* Evolução do Drone Serafim: quatro satélites se fundem ao obter a quinta carta. */
P.robot=P.robot||null;
function formSeraphRobot(){let parts=P.drones.slice(0,5),power=parts.reduce((n,d)=>n+d.d,0)/Math.max(1,parts.length),haste=parts.reduce((n,d)=>n+d.s,0)/Math.max(1,parts.length),previousFleetPower=parts.slice(0,4).reduce((n,d)=>n+d.d,0),cadence=BALANCE_CONFIG.companionCadenceSeconds(P.fire);P.drones=[];P.robot={x:P.x,y:P.y,r:15,spd:78,power:Math.max(.52,power*3.8),haste:Math.max(.82,haste*2.55),fusionFleetPower:previousFleetPower,shot:0,cadenceInterval:cadence,touch:0,animClock:0,shotAnim:0,shotAnimDuration:.48,magicAnim:0,pendingShot:0,moving:false,facing:1,aimAngle:0,navAgent:true,stuckTime:0};P.evolution=4;notice='FUSÃO URSINE: MECHA AUTÔNOMO DESPERTADO';sfx('secret',.45)}
const robotCardApply=applyCard;
applyCard=function(c,m,d){robotCardApply(c,m,d);if(c[3]!=='drone')return;if(P.robot){P.drones=[];return}if((P.cards[c[0]]||0)>=5||P.drones.length>4){formSeraphRobot();let reward=O.querySelector('.reward');if(reward)reward.innerHTML+='<br><br><span class="gold">OS 5 DRONES SE FUNDIRAM NO ROBÔ SERAFIM.</span>'}else if(P.drones.length>4)P.drones=P.drones.slice(0,4)};
const robotCardTotal=cardTotal;
cardTotal=function(c){if(c[3]==='drone'){let n=P.cards[c[0]]||0;return `${n}/5 · ${P.robot?'ROBÔ SERAFIM AUTÔNOMO':'DRONES '+P.drones.length+'/4'}`}return robotCardTotal(c)};
function fireSeraphShot(b){let a=Number.isFinite(b.aimAngle)?b.aimAngle:0,damage=BALANCE_CONFIG.companionShotDamage(P.damage,b.power),shot=bullet('p',b.x+Math.cos(a)*18,b.y+Math.sin(a)*10,a,P.projSpeed*b.haste,damage,4,'#5af3ff',P.dronePierce);shot.visual='droneShot';shot.sourceType='mecha';P.bullets.push(shot)}
function updateSeraphRobot(dt){
 if(!P.robot&&P.drones.length>4)P.drones=P.drones.slice(0,4);let b=P.robot;if(!b)return;if(P.drones.length)P.drones=[];
 let cadence=BALANCE_CONFIG.companionCadenceSeconds(P.fire);if(b.cadenceInterval&&Math.abs(b.cadenceInterval-cadence)>.0001)b.shot=BALANCE_CONFIG.rescaleCompanionCooldown(b.shot,b.cadenceInterval,cadence);b.cadenceInterval=cadence;
 b.animClock=(b.animClock||0)+dt;b.shot=(b.shot||0)-dt;b.touch=(b.touch||0)-dt;b.shotAnim=Math.max(0,(b.shotAnim||0)-dt);b.magicAnim=Math.max(0,(b.magicAnim||0)-dt);b.moving=false;
 if(b.pendingShot>0){b.pendingShot-=dt;if(b.pendingShot<=0)fireSeraphShot(b)}
 let t=enemies.filter(e=>!e.dead).sort((a,z)=>Math.hypot(a.x-b.x,a.y-b.y)-Math.hypot(z.x-b.x,z.y-b.y))[0];if(!t)return;
 let dx=t.x-b.x,dy=t.y-b.y,d=Math.hypot(dx,dy)||1,a=Math.atan2(dy,dx);b.aimAngle=a;b.facing=dx>=0?-1:1;
 if(b.shot<=0&&b.pendingShot<=0&&b.magicAnim<=0){b.shot=cadence;b.pendingShot=Math.max(.055,Math.min(.24,cadence*.23));b.shotAnimDuration=Math.max(.09,Math.min(.48,cadence*.46));b.shotAnim=b.shotAnimDuration}
 let actionLocked=b.pendingShot>0||b.shotAnim>0||b.magicAnim>0;
 if(!actionLocked&&d>b.r+t.r+5){let oldX=b.x,oldY=b.y;b.navAgent=true;b.navAttempted=false;b.navDesiredX=dx;b.navDesiredY=dy;move(b,dx/d*b.spd*dt,dy/d*b.spd*dt,b.r);let moved=Math.hypot(b.x-oldX,b.y-oldY);b.moving=moved>.05;if(b.navAttempted&&moved<.05){b.stuckTime=(b.stuckTime||0)+dt;if(b.stuckTime>.55&&typeof beginNavigationEscape==='function'){beginNavigationEscape(b,dx,dy);b.stuckTime=0}}else if(moved>=.05)b.stuckTime=0}
 if(d<b.r+t.r+7&&b.touch<=0){t.hp-=P.physical*.7+P.damage*b.power*.3;t.hit=.18;b.touch=.55}
}
const robotBattleUpdate=update;
update=function(dt){robotBattleUpdate(dt);if(state==='play'&&!paused&&!P.bonus)updateSeraphRobot(dt)};
function drawSeraphRobot(){if(P.bonus||state==='bonusResult')return;let b=P.robot;if(!b||globalThis.UrsineCompanionArt?.ready())return;x.save();x.translate(b.x,b.y);x.strokeStyle='#ffe29a';x.lineWidth=2;x.strokeRect(-14,-13,28,25);x.strokeStyle='#a985ff';x.strokeRect(-9,-18,18,7);x.fillStyle='#17102a';x.fillRect(-11,-10,22,19);x.fillStyle='#80d8ff';x.fillRect(-7,-6,14,5);x.fillStyle='#ffe29a';x.fillRect(-3,-5,6,2);x.fillStyle='#7455b6';x.fillRect(-16,11,12,4);x.fillRect(4,11,12,4);x.strokeStyle='#80d8ff';x.beginPath();x.moveTo(0,-18);x.lineTo(0,-25);x.stroke();x.fillStyle='#ffe29a';x.fillRect(-2,-27,4,4);x.restore()}
const robotBattleDraw=draw;
draw=function(){robotBattleDraw();drawSeraphRobot()};
