/* Botnet integration: one enemy/reward, articulated geometry and local stage HP. */
(()=>{'use strict';
const records=new WeakMap(),handles=e=>!!(e?.boss&&e.bossIdentity===4&&!e.finalDuel),SX=W/1000,SY=H/630;
const local=p=>({x:p.x/SX,y:p.y/SY}),world=p=>({x:p.x*SX,y:(p.y-(p.z||0))*SY});
const assets={};function asset(name,url){let i=new Image();i.src=url;assets[name]=i}
const A='assets/bosses/botnet/';asset('head',A+'head-jaw-v1/atlas.png');asset('body',A+'phase1-modules-v1/body-up.png');asset('launcher',A+'phase1-modules-v1/launcher-up.png');asset('tail',A+'phase1-modules-v1/tail-up.png');asset('damage',A+'phase3-modules-v1/body-atlas.png');for(let n of['head-rise-v2','head-crest','head-dive','body','launcher','tail'])asset('arc-'+n,A+'phase2-modules-v1/'+n+'-right.png');
function points(q){let s=q.model.segments().filter(s=>s.hp>0);if(q.model.mode==='escape')return[{...q.model.head,id:-1,hp:1}];return s}
function rec(e){let q=records.get(e);if(q)return q;let descriptor=Object.getOwnPropertyDescriptor(e,'hp'),raw=e.hp;q={model:new BotnetPrototype(),max:e.max,contact:e.contact,shot:e.shot,touch:0,target:null,stage:1};records.set(e,q);q.model.hp=900;
 const value=()=>{let m=q.model;if(m.mode==='won')return 0;let v=m.stage===1?2+m.hp/900:m.stage===2?1+m.hp/900:m.mode==='escape'?m.escapeHp/(m.modules.length*m.moduleMaxHp):m.modules.reduce((a,s)=>a+s.hp,0)/(m.modules.length*m.moduleMaxHp);return Math.max(.001,q.max*v/3)};
 Object.defineProperty(e,'hp',{configurable:true,enumerable:true,get:value,set(v){let loss=value()-Number(v);if(!(loss>0)||!Number.isFinite(loss))return;let m=q.model,old=value();let target=q.target??points(q).reduce((best,s)=>{let p=world(s);return !best||Math.hypot(p.x-P.x,p.y-P.y)<best.d?{id:s.id,d:Math.hypot(p.x-P.x,p.y-P.y)}:best},null)?.id;
 let amount=loss/q.max*(m.stage<3?2700:10800);if(globalThis.HimikoBossResolve){const perPoint=q.max/(m.stage<3?2700:3*m.modules.length*m.moduleMaxHp),permitted=HimikoBossResolve.limit(e,old-amount*perPoint,old);amount=Math.max(0,(old-permitted)/perPoint);}m.damage(amount,target);q.target=null;let actual=old-value();if(actual>0&&descriptor?.set){descriptor.set.call(e,raw);descriptor.set.call(e,raw-actual);raw-=actual}e.hit=.1;}});return q}
function hit(e,b){if(!handles(e))return null;let q=rec(e),s=points(q),best=null;
 const test=(a,c,id,r=(q.model.stage===2?26:22)*SX)=>{let dx=c.x-a.x,dy=c.y-a.y,t=Math.max(0,Math.min(1,((b.x-a.x)*dx+(b.y-a.y)*dy)/(dx*dx+dy*dy||1))),d=Math.hypot(b.x-a.x-t*dx,b.y-a.y-t*dy);if(d<(b.r||0)+r&&(!best||d<best.d))best={id,d}};
 for(let i=0;i<s.length;i++){let p=s[i],w=world(p);test(w,w,p.id);let prev=s[i-1];if(prev&&(q.model.stage===3?p.slot-prev.slot<=1.05:p.route===prev.route))test(world(prev),w,p.id,(q.model.stage===2?26:22)*SX)}
 let head=q.model.stage===3&&q.model.mode!=='escape'?s[0]:q.model.head;if(head&&(q.model.stage===3||q.model.headVisible)){let w=world(head);test(w,w,head.id??s.at(-1)?.id,(q.model.stage===2?30:26)*SX)}
 if(best){q.target=best.id;return true}return false}
const oldUpdate=updateEnemy;updateEnemy=function(e,dt){if(!handles(e))return oldUpdate(e,dt);if(paused||P.freeze>0)return;let q=rec(e),m=q.model,oldStage=m.stage;q.touch-=dt;e.hit=Math.max(0,(e.hit||0)-dt);e.entering=false;e.tele=e.identityCharge=e.identityShield=0;e.contact=0;
 if(m.mode==='active'&&globalThis.HimikoBossResolve)HimikoBossResolve.modelUpdate(e,dt,t=>m.update(t,local(P)));else m.update(dt,local(P));if(m.stage!==oldStage){e.identityStage=m.stage;notice='BOTNET · '+['','TÚNEIS','TRAVESSIAS','ESPIRAL'][m.stage];sfx('boss',.18)}
 for(let b of m.bullets){let w={x:b.x*SX,y:b.y*SY};bossProjectile(e,w.x,w.y,Math.atan2(b.vy*SY,b.vx*SX),155,q.shot*.55,4,'#ff9863',e.pierce)}m.bullets=[];
 let s=points(q),near=s.reduce((best,p)=>{let w=world(p),d=Math.hypot(w.x-P.x,w.y-P.y);return !best||d<best.d?{...w,d}:best},null);if(near){e.x=near.x;e.y=near.y}e.r=(m.stage===2?26:22)*SX;
 q.melee=(q.melee||0)-dt;if(q.melee<=0&&!P.dashGhost&&s.some(p=>p.z<35&&Math.hypot(p.x-P.x/SX,p.y-P.y/SY)<35)){if(P.physical>0)e.hp-=P.physical;q.melee=.6}
 constrain(q);if(m.mode==='won')kill(e);
};
function constrain(q,from=local(P),dx=0,dy=0){let result=BotnetCollision.move(from,dx,dy,BotnetCollision.shapes(q.model)),wx=result.x*SX,wy=result.y*SY;P.x=wx;P.y=wy;if(result.damage&&q.touch<=0&&!P.dashGhost){hurt(q.contact*(result.damage>=18?1:.22));q.touch=.65}}
const oldMove=move;move=function(o,dx,dy,r){if(o!==P)return oldMove(o,dx,dy,r);let bosses=enemies.filter(e=>handles(e)&&!e.dead);if(!bosses.length)return oldMove(o,dx,dy,r);let steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/3));for(let i=0;i<steps;i++){let start=local(P);oldMove(o,dx/steps,dy/steps,r);for(let e of bosses){let q=rec(e);constrain(q,start,P.x/SX-start.x,P.y/SY-start.y)}}};
const oldKill=kill;kill=function(e){if(!handles(e))return oldKill(e);if(rec(e).model.mode==='won')return oldKill(e)};
const oldShoot=enemyShoot;enemyShoot=function(e){if(!handles(e))return oldShoot(e)};const oldSignature=executeBossSignature;executeBossSignature=function(e){if(!handles(e))return oldSignature(e)};
const oldIdentity=drawBossIdentity;drawBossIdentity=function(e){if(!handles(e))return oldIdentity(e)};const oldTheme=drawBossChargeTheme;drawBossChargeTheme=function(e,f){if(!handles(e))return oldTheme(e,f)};
function paint(im,cx,cy,w,h,a=0,frame=null,cell=512){if(!im?.complete||!im.naturalWidth)return;x.save();x.translate(cx,cy);x.rotate(a);if(frame===null)x.drawImage(im,-w/2,-h/2,w,h);else x.drawImage(im,frame*cell,0,cell,cell,-w/2,-h/2,w,h);x.restore()}
// Project the rotated roof into the floor plane; vertical chassis height stays screen-vertical.
function carriage(im,p,w,h,a,frame=null,cell=512){
 const halfW=w*(frame===null?.40:.17),halfL=h*(frame===null?.43:.32),ca=Math.cos(a),sa=Math.sin(a);
 const corners=[[-halfW,-halfL],[halfW,-halfL],[halfW,halfL],[-halfW,halfL]].map(([u,v])=>({x:p.x+u*ca-v*sa,y:p.y+(u*sa+v*ca)*.68}));
 x.save();x.fillStyle='rgba(0,0,0,.28)';x.beginPath();x.ellipse(p.x,p.y+4,Math.max(halfW,halfL),Math.max(halfW,halfL)*.48,0,0,Math.PI*2);x.fill();
 // Side faces provide height without stacking repeated roof textures.
 for(let i=0;i<4;i++){let c=corners[i],d=corners[(i+1)%4];x.fillStyle=i%2?'#302b29':'#484039';x.beginPath();x.moveTo(c.x,c.y);x.lineTo(d.x,d.y);x.lineTo(d.x,d.y-15);x.lineTo(c.x,c.y-15);x.closePath();x.fill()}
 x.translate(p.x,p.y-15);x.scale(1,.68);paint(im,0,0,w,h,a,frame,cell);x.restore();
}
function render(e){let q=rec(e),m=q.model,ss=m.segments(),scale=m.stage===2?.62:.53,bodyLen=181*scale,headFrame=Math.floor(m.time*7)%6;
 if(m.stage===3)return HimikoBotnetPerspective.draw(x,m,W,H);
 if(m.stage===2&&globalThis.HimikoBotnetPhaseTwo?.ready()){if(m.warning){let a=world(m.warning.a),b=world(m.warning.b);x.save();x.strokeStyle='#ffc273';x.lineWidth=2;x.setLineDash([7,6]);x.beginPath();x.moveTo(a.x,a.y);x.lineTo(b.x,b.y);x.stroke();x.restore()}return HimikoBotnetPhaseTwo.draw(x,m,W,H)}
 x.save();x.imageSmoothingEnabled=false;
 if(m.warning){let a=world(m.warning.a),b=world(m.warning.b);x.strokeStyle='#ffc273';x.lineWidth=2;x.setLineDash([7,6]);x.beginPath();if(m.warning.arch)x.ellipse(a.x,a.y,27,14,0,0,Math.PI*2);else{x.moveTo(a.x,a.y);x.lineTo(b.x,b.y)}x.stroke();x.setLineDash([])}
 if(m.stage===1)for(let r of m.routes)for(let p of[r.a,r.b]){let w=world(p);x.fillStyle='#080810';x.beginPath();x.ellipse(w.x,w.y,44,20,0,0,Math.PI*2);x.fill();x.strokeStyle='#a77b58';x.stroke()}
 if(m.stage===3){let alive=ss.filter(s=>s.hp>0);for(let i=1;i<alive.length;i++){let a=alive[i-1],b=alive[i];if(b.slot-a.slot>1.05)continue;let p=world(a),v=world(b);x.strokeStyle='#57493b';x.lineWidth=22*SX;x.beginPath();x.moveTo(p.x,p.y);x.lineTo(v.x,v.y);x.stroke();x.strokeStyle='#aa7944';x.lineWidth=4;x.stroke()}}
 for(let s of [...ss].sort((a,b)=>a.y-b.y)){let p=world(s);if(p.x<-100||p.y<-100||p.x>W+100||p.y>H+100)continue;let a=s.angle+Math.PI/2;if(m.stage===1){let t=(s.y-s.route.a.y)/(s.route.b.y-s.route.a.y||1);if(s.route.b.y===s.route.a.y)t=(s.x-s.route.a.x)/(s.route.b.x-s.route.a.x||1);a=Math.atan2((s.route.b.y-s.route.a.y-Math.cos(t*Math.PI)*135*Math.PI)*SY,(s.route.b.x-s.route.a.x)*SX);paint(assets[s.id%5===0?'arc-launcher':'arc-body'],p.x,p.y,bodyLen,88*scale,a)}else if(m.stage===3){let f=s.hp===0?2+Math.min(3,Math.floor((m.time-s.deadAt)/.45*4)):s.hp<=20?1:0;carriage(assets.damage,p,256*scale,256*scale,a,f,256)}else carriage(assets[s.id%5===0?'launcher':'body'],p,(s.id%5===0?133:88)*scale,bodyLen,a)}
 let live=ss.filter(s=>s.hp>0),head=m.stage===3?live[0]:m.head;if(m.mode==='escape')head=m.head;if(m.stage<3&&!m.headVisible)head=null;if(head){let p=world(head);if(m.stage===1){let name=head.z>100?'head-crest':Math.cos((head.route?Math.hypot(head.x-head.route.a.x,head.y-head.route.a.y)/head.route.len:0)*Math.PI)>0?'head-rise-v2':'head-dive';x.save();let t=head.route?Math.hypot(head.x-head.route.a.x,head.y-head.route.a.y)/head.route.len:0,sink=Math.max(0,(t-.78)/.22);if(sink>0){let exit=world(head.route.b);x.beginPath();x.rect(-W,-H,W*3,H+exit.y+8);x.clip();x.globalAlpha=1-sink;}paint(assets['arc-'+name],p.x,p.y+sink*65,191*scale,100*scale);x.restore()}else carriage(assets.head,p,239*scale,239*scale,(head.angle||0)+Math.PI/2,headFrame)}
 let tail=m.mode==='drain'?m.sample(m.tail):m.stage===3&&m.mode==='active'?live.at(-1):null;if(tail){let p=world(tail);carriage(assets.tail,p,65*scale,180*scale,(tail.angle||0)+Math.PI/2)}
 x.restore();}
const oldDraw=drawDetailedVirus;drawDetailedVirus=function(e){if(handles(e))return render(e);return oldDraw(e)};const oldHas=hasDetailedVirus;hasDetailedVirus=function(e){return handles(e)||oldHas(e)};
globalThis.HimikoBotnetBattle={handles,hit,snapshot:e=>{let m=rec(e).model;return{stage:m.stage,mode:m.mode,hp:m.hp,modules:m.modules.filter(s=>s.hp>0).length}},model:e=>rec(e).model};
})();
