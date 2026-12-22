/* Ecos escolares dos Drones Serafim: uma magia menor acompanha cada conjuração de Himiko. */
const DRONE_SCHOOL_VERSION='1.0.0';
const DRONE_SCHOOL_COLORS=Object.freeze({1:'#ae8cff',2:'#ff8b68',3:'#80dfff',4:'#c9a8ff',5:'#ffe29a'});
let droneSchoolEffects=[];

function droneWorldPosition(drone,index){
 let count=Math.max(1,P.drones.length),angle=performance.now()/850+index*Math.PI*2/count;
 return{x:P.x+Math.cos(angle)*31,y:P.y+Math.sin(angle)*31}
}
function activeSeraphCompanions(){
 let list=P.drones.map((drone,index)=>{let point=droneWorldPosition(drone,index);return{kind:'drone',source:drone,index,x:point.x,y:point.y,scale:Math.max(.1,Math.min(.3,.08+(drone.d||.1)*.45))}});
 if(P.robot)list.push({kind:'robot',source:P.robot,index:0,x:P.robot.x,y:P.robot.y,scale:Math.max(.3,Math.min(.68,.22+(P.robot.power||.48)*.28))});
 return list
}
function updateCompanionPoint(effect){
 if(effect.kind==='robot'&&P.robot===effect.source){effect.x=P.robot.x;effect.y=P.robot.y;return}
 let index=P.drones.indexOf(effect.source);if(index>=0){let point=droneWorldPosition(effect.source,index);effect.x=point.x;effect.y=point.y}
}
function nearestDroneTarget(x,y){return enemies.filter(enemy=>!enemy.dead).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0]}
function droneMagicHitArea(x,y,radius,damage,callback){
 enemies.forEach(enemy=>{if(enemy.dead||Math.hypot(enemy.x-x,enemy.y-y)>=radius+enemy.r)return;enemy.hp-=damage;enemy.hit=.24;if(callback)callback(enemy)})
}
function castDroneSchoolEchoes(school=P.school||P.magic){
 let companions=activeSeraphCompanions();if(!companions.length||P.bonus)return 0;
 if(P.robot)P.robot.magicAnim=1.15;
 let basePower=schoolSpellPower(),color=DRONE_SCHOOL_COLORS[school]||'#ffe29a',totalScale=companions.reduce((sum,companion)=>sum+companion.scale,0);
 companions.forEach((companion,index)=>{
  let power=basePower*companion.scale,radius;
  if(school===1){
   radius=68+companion.scale*55;droneMagicHitArea(companion.x,companion.y,radius,power*1.45,enemy=>{enemy.arcaneMark=Math.max(enemy.arcaneMark||0,3.2);enemy.arcanePower=Math.max(enemy.arcanePower||0,power*.12)});
   droneSchoolEffects.push({...companion,school,kindFx:'pulse',color,radius,life:.52,max:.52,power})
  }
  if(school===2){
   radius=42+companion.scale*34;droneSchoolEffects.push({...companion,school,kindFx:'flame',color,radius,life:4.2,max:4.2,power})
  }
  if(school===3){
   radius=48;droneSchoolEffects.push({...companion,school,kindFx:'blessing',color,radius,life:.75,max:.75,power})
  }
  if(school===4){
   let target=nearestDroneTarget(companion.x,companion.y);
   radius=40+companion.scale*22;droneSchoolEffects.push({...companion,school,kindFx:'predator',color,radius,life:1.45,max:1.45,power,target,trail:0,dead:false})
  }
  if(school===5){
   radius=34+companion.scale*18;droneSchoolEffects.push({...companion,school,kindFx:'satellite',color,radius,life:5.8,max:5.8,power,shot:.32+index*.08,angle:index*Math.PI*2/Math.max(1,companions.length)})
  }
 });
 if(school===3){let healing=Math.ceil(P.maxHp*Math.min(.1,.02+totalScale*.06));P.hp=Math.min(P.maxHp,P.hp+healing);P.droneBlessing=Math.max(P.droneBlessing||0,6);P.inv=Math.max(P.inv,.18)}
 P.droneSchoolFlash=.8;P.droneSchoolLast=school;sfx('droneSpell',school);return companions.length
}

function updateDroneSchoolEffects(dt){
 P.droneSchoolFlash=Math.max(0,(P.droneSchoolFlash||0)-dt);P.droneBlessing=Math.max(0,(P.droneBlessing||0)-dt);
 for(let effect of droneSchoolEffects){
  effect.life-=dt;if(effect.kindFx!=='predator')updateCompanionPoint(effect);
  if(effect.kindFx==='flame')droneMagicHitArea(effect.x,effect.y,effect.radius,effect.power*.34*dt,enemy=>{enemy.burnTime=Math.max(enemy.burnTime||0,1.2);enemy.burnPower=Math.max(enemy.burnPower||0,effect.power*.12)});
  if(effect.kindFx==='ward'){
   effect.reflectClock=Math.max(0,effect.reflectClock-dt);let caught=0;
   enemyBullets=enemyBullets.filter(projectile=>{let inside=Math.hypot(projectile.x-effect.x,projectile.y-effect.y)<effect.radius+projectile.r;if(inside)caught++;return!inside});
   if(caught&&effect.reflectClock<=0){let target=nearestDroneTarget(effect.x,effect.y);if(target){target.hp-=effect.power*Math.min(1.2,.32+caught*.16);target.hit=.22}effect.reflectClock=.16}
   droneMagicHitArea(effect.x,effect.y,effect.radius*.72,effect.power*.08*dt)
  }
  if(effect.kindFx==='predator'){
   if(!effect.target||effect.target.dead)effect.target=nearestDroneTarget(effect.x,effect.y);
   let target=effect.target;
   if(target){let dx=target.x-effect.x,dy=target.y-effect.y,d=Math.hypot(dx,dy)||1,step=Math.min(d,(285+effect.power*2)*dt);effect.x+=dx/d*step;effect.y+=dy/d*step;if(Math.hypot(target.x-effect.x,target.y-effect.y)<target.r+8){droneMagicHitArea(effect.x,effect.y,effect.radius,effect.power*1.18);particles.push({x:effect.x,y:effect.y,r:8,life:.28,ring:true,c:effect.color});effect.dead=true}}
  }
  if(effect.kindFx==='satellite'){
   effect.shot-=dt;
   if(effect.shot<=0){let target=nearestDroneTarget(effect.x,effect.y);if(target){let a=Math.atan2(target.y-effect.y,target.x-effect.x),packet=bullet('p',effect.x,effect.y,a,P.projSpeed*.96,Math.max(1,effect.power*.62),3,effect.color,0);packet.visual='satelliteShot';packet.droneSatellite=true;P.bullets.push(packet)}effect.shot=1.05}
  }
 }
 droneSchoolEffects=droneSchoolEffects.filter(effect=>effect.life>0&&!effect.dead)
}

function empowerNewDroneBullets(before){
 for(let i=before;i<P.bullets.length;i++){
  const shot=P.bullets[i];
  if(shot?.sourceType==='drone'){
   const drone=P.drones.find(d=>d.cadenceInterval!==undefined&&d.shotAnim<=0);
   if(drone)drone.shotAnim=Math.min(.36,Math.max(.09,(drone.cadenceInterval||1)*.42));
  }
  if(P.droneBlessing>0){shot.damage*=1.32;shot.color='#aef5ff'}
 }
}
const droneSchoolShotsBase=updateDrones;
updateDrones=function(dt){let before=P.bullets.length;droneSchoolShotsBase(dt);empowerNewDroneBullets(before)};
if(typeof updateSeraphRobot==='function'){
 const droneSchoolRobotBase=updateSeraphRobot;
 updateSeraphRobot=function(dt){let before=P.bullets.length;droneSchoolRobotBase(dt);empowerNewDroneBullets(before)}
}

const droneSchoolCastBase=cast;
cast=function(){let mana=P.mana,cooldown=P.magicCooldown;droneSchoolCastBase();if(P.mana<mana&&P.magicCooldown>cooldown)castDroneSchoolEchoes(P.school||P.magic)};
const droneSchoolUpdateBase=update;
update=function(dt){droneSchoolUpdateBase(dt);if(state==='play'&&!paused&&!P.bonus)updateDroneSchoolEffects(dt)};

function drawDroneSchoolEffects(){
 if(P.bonus||state==='bonusResult')return;
 x.save();x.imageSmoothingEnabled=false;
 for(let effect of droneSchoolEffects){let alpha=Math.max(0,Math.min(1,effect.life/effect.max));x.globalAlpha=.28+alpha*.62;x.strokeStyle=effect.color;x.lineWidth=effect.kindFx==='ward'?3:2;
  if(effect.kindFx==='predator'){x.fillStyle='#211238';x.globalAlpha=.55+alpha*.35;x.beginPath();x.arc(effect.x,effect.y,7,0,Math.PI*2);x.fill();x.strokeStyle=effect.color;x.lineWidth=2;x.beginPath();x.moveTo(effect.x-6,effect.y);x.lineTo(effect.x,effect.y-6);x.lineTo(effect.x+6,effect.y);x.lineTo(effect.x,effect.y+6);x.closePath();x.stroke();continue}
  if(effect.kindFx==='satellite'){x.fillStyle='#241b2b';x.globalAlpha=.8;x.beginPath();x.arc(effect.x,effect.y,6,0,Math.PI*2);x.fill();x.strokeStyle=effect.color;x.lineWidth=2;x.beginPath();x.arc(effect.x,effect.y,8,0,Math.PI*2);x.stroke();continue}
  x.beginPath();x.arc(effect.x,effect.y,effect.kindFx==='pulse'?effect.radius*(1-alpha*.55):effect.radius*(1+Math.sin(performance.now()/95)*.04),0,Math.PI*2);x.stroke();
  if(effect.kindFx==='flame'){x.fillStyle=effect.color;x.globalAlpha=.18*alpha;x.fillRect(effect.x-effect.radius*.7,effect.y-effect.radius*.7,effect.radius*1.4,effect.radius*1.4)}
 }
 if(P.droneSchoolFlash>0){let color=DRONE_SCHOOL_COLORS[P.droneSchoolLast]||'#ffe29a';for(let companion of activeSeraphCompanions()){x.globalAlpha=P.droneSchoolFlash/.8;x.strokeStyle=color;x.lineWidth=2;x.beginPath();x.arc(companion.x,companion.y,10+(1-P.droneSchoolFlash/.8)*12,0,Math.PI*2);x.stroke()}}
 x.restore()
}
const droneSchoolDrawBase=draw;
draw=function(){droneSchoolDrawBase();drawDroneSchoolEffects()};

function clearDroneSchoolEffects(){
 droneSchoolEffects=[];P.droneSchoolFlash=0;P.droneBlessing=0;
 for(const drone of P.drones)drone.shotAnim=0;
 if(P.robot){P.robot.shotAnim=0;P.robot.magicAnim=0;P.robot.pendingShot=0;P.robot.moving=false}
}

globalThis.HimikoDroneSchools=Object.freeze({
 version:DRONE_SCHOOL_VERSION,cast:castDroneSchoolEchoes,
 advance:updateDroneSchoolEffects,clear:clearDroneSchoolEffects,
 companions:()=>activeSeraphCompanions().map(companion=>({kind:companion.kind,x:companion.x,y:companion.y,scale:companion.scale})),
 snapshot:()=>({effects:droneSchoolEffects.map(effect=>({school:effect.school,kind:effect.kindFx,life:effect.life,power:effect.power})),blessing:P.droneBlessing||0,lastSchool:P.droneSchoolLast||0})
});
