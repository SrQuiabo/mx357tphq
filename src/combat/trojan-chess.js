/* One projected grid for the artwork, foot placement and traversal. */
(()=>{'use strict';
const FOOT=31,cols=10,rows=9,tiles=[];
function project(u,v){return{x:480+(u-5)*90*(.8+v*.028),y:48+v*48}}
for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){const p=project(col+.5,row+.5);tiles.push({id:row*cols+col,row,col,black:(row+col)%2===0,x:p.x,y:p.y,corners:[[col,row],[col+1,row],[col+1,row+1],[col,row+1]].map(([u,v])=>project(u,v))})}
let owner=null,route=null,cell=null,entered=0,moved=false;
const boss=()=>globalThis.HimikoTrojanBattle?.active().find(e=>HimikoTrojanBattle.fighting(e))||null;
const present=()=>state==='play'&&!P.bonus&&!!boss();
const active=()=>present()&&HimikoTrojanBattle.ready(boss());
const valid=t=>!!t&&t.black&&HimikoPlayerHitbox.validPosition(t.x,t.y-FOOT);
const nearest=()=>tiles.filter(valid).sort((a,b)=>Math.hypot(a.x-P.x,a.y-FOOT-P.y)-Math.hypot(b.x-P.x,b.y-FOOT-P.y))[0];
function clear(){if(owner&&HimikoDash.active())HimikoDash.cancel();owner=null;route=null;cell=null;entered=0}
function sync(){const e=active()?boss():null;if(!e){clear();return false}if(owner!==e){owner=e;route=null;cell=nearest();entered=0;if(cell){P.x=cell.x;P.y=cell.y-FOOT}P.inv=Math.max(P.inv,1.8);if(!HimikoClassArchetypes.dashRules().enabled)P.dashStamina=2;notice='CASAS PRETAS · ANDE NA DIAGONAL · DASH PARA SALTAR'}return !!cell}
function pathValid(a,b){const n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/4);for(let i=0;i<=n;i++){const t=i/Math.max(1,n);if(!HimikoPlayerHitbox.validPosition(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t-FOOT))return false}return true}
function target(dx,dy){const t=tiles.find(t=>t.col===cell.col+dx&&t.row===cell.row+dy);return valid(t)&&pathValid(cell,t)?t:null}
function tick(dt){moved=false;if(!sync()||paused||P.freeze>0)return;entered+=dt;if(HimikoDash.active()||P.threadSuppressed>0)return;
 let budget=Math.min(.05,dt)*P.speed;
 for(let guard=0;guard<4&&budget>0;guard++){
  if(!route){const dx=(globalThis.HimikoControls?.movement?.().x??((key.d||key.arrowright?1:0)-(key.a||key.arrowleft?1:0))),dy=(globalThis.HimikoControls?.movement?.().y??((key.s||key.arrowdown?1:0)-(key.w||key.arrowup?1:0)));if(!dx||!dy)return;const to=target(Math.sign(dx),Math.sign(dy));if(!to)return;route={from:cell,to,progress:0,length:Math.hypot(to.x-cell.x,to.y-cell.y)}}
  const step=Math.min((1-route.progress)*route.length,budget);route.progress=Math.min(1,route.progress+step/route.length);const p=project(route.from.col+.5+(route.to.col-route.from.col)*route.progress,route.from.row+.5+(route.to.row-route.from.row)*route.progress);P.x=p.x;P.y=p.y-FOOT;P.facing=Math.sign(route.to.col-route.from.col)||P.facing;moved=step>0;budget-=step;
  if(route.progress>=1-1e-8){cell=route.to;route=null}else break;
 }
}
function dashPlan(direction){if(!sync())return null;
 // Finish at a legal center before planning a jump; never land on ivory or in the void.
 const from=nearest();if(!from)return false;cell=from;route=null;
 const dx=Math.abs(direction.x)>.35?Math.sign(direction.x):0,dy=Math.abs(direction.y)>.35?Math.sign(direction.y):0;
 const to=target(dx&&dy?dx:dx*2,dx&&dy?dy:dy*2);if(!to)return false;
 const start={x:P.x,y:P.y},distance=Math.hypot(to.x-P.x,to.y-FOOT-P.y);
 if(!pathValid({x:start.x,y:start.y+FOOT},to))return false;
 return{start,to,distance,x:(to.x-P.x)/distance,y:(to.y-FOOT-P.y)/distance};
}
function dashAdvance(plan,t){if(!active())return false;P.x=plan.start.x+(plan.to.x-plan.start.x)*t;P.y=plan.start.y+(plan.to.y-FOOT-plan.start.y)*t;return true}
function dashFinish(plan,cancelled){if(!plan)return;const t=cancelled?nearest():plan.to;if(t&&active()){cell=t;P.x=t.x;P.y=t.y-FOOT}route=null}
function dashRules(base){return active()&&!base.enabled?{enabled:true,max:2,delay:2,fullRechargeSeconds:1,distance:118,duration:.24,landingInvulnerability:.5,label:'SALTO'}:base}
const previousMove=move;move=function(agent,dx,dy,r){if(agent===P&&active())return;return previousMove(agent,dx,dy,r)};
const previousUpdate=update;update=function(dt){tick(dt);const result=previousUpdate(dt);if(active()&&!HimikoDash.active()){P.moving=moved;if(moved)P.runTime+=dt}return result};
globalThis.HimikoTrojanChess={active,present,tiles,project,sync,dashPlan,dashAdvance,dashFinish,dashRules,valid,pathValid,snapshot:()=>({active:active(),cell:cell?.id,entered,moving:!!route})};
})();
