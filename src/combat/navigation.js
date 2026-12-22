/* Navegação local: contorno de móveis, rotas estáveis e recuperação sem travamentos. */
const HIMIKO_NAVIGATION_VERSION='2.0.0';
const navigationCollisionMove=move;

function navigationTrial(agent,dx,dy,rad){
 let ox=agent.x,oy=agent.y;navigationCollisionMove(agent,dx,dy,rad);
 let result={x:agent.x,y:agent.y,dx:agent.x-ox,dy:agent.y-oy,distance:Math.hypot(agent.x-ox,agent.y-oy)};
 agent.x=ox;agent.y=oy;return result
}
function navigationCommit(agent,result){agent.x=result.x;agent.y=result.y}
function navigationSegmentClear(x1,y1,x2,y2,rad){
 let distance=Math.hypot(x2-x1,y2-y1),steps=Math.max(1,Math.ceil(distance/7));
 for(let i=1;i<=steps;i++){let t=i/steps;if(wall({x:x1+(x2-x1)*t,y:y1+(y2-y1)*t,r:rad}))return false}
 return true
}
function navigationSide(agent){
 if(agent.navSide===1||agent.navSide===-1)return agent.navSide;
 agent.navSide=((Math.floor(agent.x+agent.y+agent.r*7)&1)?1:-1);return agent.navSide
}
function beginNavigationEscape(agent,desiredX=1,desiredY=0){
 let length=Math.hypot(desiredX,desiredY)||1,base=Math.atan2(desiredY/length,desiredX/length),side=navigationSide(agent);
 let offsets=[side*Math.PI/2,-side*Math.PI/2,side*Math.PI*.72,-side*Math.PI*.72,Math.PI];
 for(let distance of[56,82,108])for(let offset of offsets){
  let angle=base+offset,tx=agent.x+Math.cos(angle)*distance,ty=agent.y+Math.sin(angle)*distance;
  if(!wall({x:tx,y:ty,r:agent.r+3})&&navigationSegmentClear(agent.x,agent.y,tx,ty,agent.r)){agent.navEscape={x:tx,y:ty};agent.navSide=Math.sign(offset)||side;agent.navBlockedMoves=0;return true}
 }
 agent.navSide=-side;agent.navBlockedMoves=0;return false
}

move=function(agent,dx,dy,rad){
 if(!agent||!agent.navAgent||agent.entering)return navigationCollisionMove(agent,dx,dy,rad);
 let requested=Math.hypot(dx,dy);if(requested<.0001)return;
 agent.navAttempted=true;
 if(agent.navEscape){
  let ex=agent.navEscape.x-agent.x,ey=agent.navEscape.y-agent.y,ed=Math.hypot(ex,ey);
  if(ed<=Math.max(5,requested*1.2)||wall({x:agent.navEscape.x,y:agent.navEscape.y,r:rad+2}))agent.navEscape=null;
  else{dx=ex/ed*requested;dy=ey/ed*requested}
 }
 let ux=dx/requested,uy=dy/requested,direct=navigationTrial(agent,dx,dy,rad),directProgress=direct.dx*ux+direct.dy*uy;
 if(direct.distance>=requested*.92&&directProgress>requested*.72){navigationCommit(agent,direct);agent.navBlockedMoves=0;if(agent.navTurnLock>0)agent.navTurnLock--;else if(!agent.navEscape)agent.navSide=0;return}
 let base=Math.atan2(dy,dx),side=navigationSide(agent),offsets=[0,side*.48,side*.86,side*1.28,side*1.57,-side*.48,-side*.86,-side*1.28,-side*1.57,Math.PI];
 let locked=agent.navTurnLock>0,best=direct,bestOffset=0,bestScore=locked?-Infinity:directProgress*1.1+direct.distance*1.2;
 for(let offset of offsets.slice(1)){
  if(locked&&Math.sign(offset)!==side)continue;
  let trial=navigationTrial(agent,Math.cos(base+offset)*requested,Math.sin(base+offset)*requested,rad);
  let progress=trial.dx*ux+trial.dy*uy,turnPenalty=Math.sign(offset)!==side?(agent.navTurnLock>0?requested*2.4:requested*.08):0,score=progress*1.1+trial.distance*1.2-turnPenalty;
  if(score>bestScore+.001){best=trial;bestOffset=offset;bestScore=score}
 }
 if(best.distance>.025){navigationCommit(agent,best);agent.navBlockedMoves=0;if(bestOffset){agent.navSide=Math.sign(bestOffset);agent.navTurnLock=18}return}
 agent.navBlockedMoves=(agent.navBlockedMoves||0)+1;
 if(agent.navBlockedMoves>=7)beginNavigationEscape(agent,ux,uy)
};

function safeEnemySpot(enemy,minDistance=0){
 for(let i=0;i<120;i++){let q={x:r(34,W-34),y:r(68,H-34)};if(Math.hypot(q.x-P.x,q.y-P.y)>=minDistance&&!wall({x:q.x,y:q.y,r:enemy.r+4}))return q}
 return{x:W/2,y:H/2}
}
function nearestNavigationSpot(agent){
 for(let radius=12;radius<=190;radius+=12)for(let i=0;i<24;i++){let angle=i*Math.PI*2/24,q={x:agent.x+Math.cos(angle)*radius,y:agent.y+Math.sin(angle)*radius};if(!wall({x:q.x,y:q.y,r:agent.r+3}))return q}
 return safeEnemySpot(agent,120)
}
function rescueStuckEnemy(enemy,force=false){
 if(enemy.entering)return false;
 if(wall({x:enemy.x,y:enemy.y,r:enemy.r})){
  let spot=nearestNavigationSpot(enemy);enemy.x=spot.x;enemy.y=spot.y;enemy.navEscape=null;enemy.stuckTime=0;enemy.navBlockedMoves=0;
  particles.push({x:enemy.x,y:enemy.y,r:7,life:.22,c:enemy.color});return true
 }
 if(!force)return false;
 let desiredX=Number.isFinite(enemy.navDesiredX)?enemy.navDesiredX:P.x-enemy.x,desiredY=Number.isFinite(enemy.navDesiredY)?enemy.navDesiredY:P.y-enemy.y;
 enemy.navSide=-navigationSide(enemy);enemy.navTurnLock=24;enemy.stuckTime=0;return beginNavigationEscape(enemy,desiredX,desiredY)
}

sniperDashAway=function(enemy){let target=safeEnemySpot(enemy,245);enemy.sniperDash=.28;enemy.sniperDashTarget=target;enemy.tele=0;enemy.navEscape=null;particles.push({x:enemy.x,y:enemy.y,r:12,life:.32,ring:true,c:'#ff5ea8'})};
const collisionSafeEnemyUpdate=updateEnemy;
updateEnemy=function(enemy,dt){
 if(enemy.entering){collisionSafeEnemyUpdate(enemy,dt);return}
 enemy.navAgent=true;enemy.navAttempted=false;rescueStuckEnemy(enemy);
 if(enemy.type==='sniper'&&enemy.sniperDash>0&&enemy.sniperDashTarget){
  enemy.sniperDash-=dt;let dx=enemy.sniperDashTarget.x-enemy.x,dy=enemy.sniperDashTarget.y-enemy.y,d=Math.hypot(dx,dy)||1,step=Math.min(d,enemy.spd*8*dt);
  enemy.navDesiredX=dx;enemy.navDesiredY=dy;move(enemy,dx/d*step,dy/d*step,enemy.r);
  if(d<8||enemy.sniperDash<=0){let target=enemy.sniperDashTarget;if(target&&!wall({x:target.x,y:target.y,r:enemy.r+2})){enemy.x=target.x;enemy.y=target.y}enemy.sniperDashTarget=null;enemy.sniperDash=0;enemy.sniperCharge=3;enemy.tele=1}
  return
 }
 let ox=enemy.x,oy=enemy.y;collisionSafeEnemyUpdate(enemy,dt);
 if(wall({x:enemy.x,y:enemy.y,r:enemy.r})){rescueStuckEnemy(enemy);return}
 let moved=Math.hypot(enemy.x-ox,enemy.y-oy);
 if(enemy.navAttempted&&enemy.type!=='sniper'&&P.freeze<=0&&moved<.05){
  enemy.stuckTime=(enemy.stuckTime||0)+dt;if(enemy.stuckTime>.55)rescueStuckEnemy(enemy,true)
 }else if(moved>=.05)enemy.stuckTime=0
};

globalThis.HimikoNavigation=Object.freeze({version:HIMIKO_NAVIGATION_VERSION,segmentClear:navigationSegmentClear,beginEscape:beginNavigationEscape});
