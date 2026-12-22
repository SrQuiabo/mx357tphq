/* Territory pieces are real damage targets: bullets, melee, magic and companions share the same rules. */
(()=>{'use strict';
const records=new WeakMap(),handles=e=>!!(e?.boss&&e.bossIdentity===5&&!e.finalDuel);
function rec(e){let q=records.get(e);if(q)return q;const valid=(x,y)=>HimikoPlayerHitbox.circleInsideFloor(x,y,24),inside=valid(e.x,e.y);q={model:new TrojanConquest({x:inside?e.x:480,y:inside?e.y:220,valid,intro:3.4}),pieces:new Map(),touch:0,fx:[],dying:0};
 if(globalThis.HimikoTrojanChess)q.model.cells=HimikoTrojanChess.tiles.filter(t=>valid(t.x,t.y)&&!(t.row<3&&t.col<4)).map(t=>({...t,state:'free',timer:0,kind:'rook',attack:null,rest:1,damage:0}));
 records.set(e,q);return q}
function cleanup(e,q){globalThis.HimikoTrojanVfx?.clear(q);q.model.stop();for(const p of q.pieces.values())p.dead=true;q.pieces.clear();enemyBullets=enemyBullets.filter(b=>b.trojanOwner!==e)}
function spawn(e,q,c){const p=makeEnemy('sentinel');Object.assign(p,{x:c.x,y:c.y,r:22,hp:Math.max(15,e.max*.022),max:Math.max(15,e.max*.022),boss:false,elite:false,entering:false,dead:false,contact:0,shot:0,spd:0,trojanPiece:true,trojanOwner:e,trojanCell:c.id,color:'#e4b477'});q.pieces.set(c.id,p);enemies.push(p)}
const oldUpdate=updateEnemy;updateEnemy=function(e,dt){
 if(!handles(e)&&!e.trojanPiece)return oldUpdate(e,dt);if(paused||P.freeze>0)return;if(e.trojanPiece){e.hit=Math.max(0,(e.hit||0)-dt);e.trojanFire=Math.max(0,(e.trojanFire||0)-dt);e.trojanBorn=Math.max(0,(e.trojanBorn||0)-dt);e.trojanMelee=(e.trojanMelee||0)-dt;if(e.trojanMelee<=0&&!P.dashGhost&&Math.hypot(P.x-e.x,P.y-e.y)<P.r+e.r+3){e.hp-=P.physical||0;e.trojanMelee=.6}return}
 const q=rec(e);if(q.dying){q.dying+=dt;q.model.horse.age+=dt;if(q.dying>=1.2){q.done=true;kill(e)}return}const m=q.model;q.touch-=dt;e.hit=Math.max(0,(e.hit||0)-dt);e.entering=false;e.tele=e.identityCharge=e.identityShield=0;
 const invoking=m.intro.elapsed<m.intro.duration;if(invoking){if(m.intro.elapsed===0)sfx('spell',.25);e.hp=e.max;P.inv=Math.max(P.inv,.15)}
 if(!invoking&&globalThis.HimikoBossResolve)HimikoBossResolve.modelUpdate(e,dt,t=>m.update(t,P,e.hp/e.max));else m.update(dt,P,e.hp/e.max);globalThis.HimikoTrojanVfx?.tick(e,q,dt);if(m.horse.corrupted)m.horse.corruptAge=(m.horse.corruptAge||0)+dt;e.x=m.horse.x;e.y=m.horse.y-(m.stage===3?26:38);e.r=m.stage===3?62:40;e.identityStage=m.stage;e.presentationIntro=Math.max(0,(e.presentationIntro||0)-dt);e.presentationStageFlash=Math.max(0,(e.presentationStageFlash||0)-dt);
 if(invoking)return;
 for(const a of m.takeEvents()){if(['fire','jump','kick','sludgeRelease'].includes(a.kind))globalThis.HimikoBossResolve?.attack(e);
  if(a.kind==='stage'){e.bulletArmor=0;screenShake=Math.max(screenShake||0,4);sfx('boss',.3);if(a.stage===2&&e.hp<=e.max*.33)e.hp=e.max*.65;if(a.stage===3){for(const p of q.pieces.values())p.dead=true;q.pieces.clear();q.fx=[];enemyBullets=enemyBullets.filter(b=>b.trojanOwner!==e)}}
  if(a.kind==='sludgePrepare')sfx('spell',.12);
  if(a.kind==='sludgeRelease'){sfx('boss',.25);screenShake=Math.max(screenShake||0,3);}
  if(a.kind==='spawn')spawn(e,q,a.cell);
  if(a.kind==='fire'){const p=q.pieces.get(a.cell.id);if(p)p.trojanFire=.24;sfx('enemy',.12);for(const angle of a.angles){bossProjectile(e,a.cell.x,a.cell.y,angle,170,e.shot*.55,4,'#ffb568',e.pierce);Object.assign(enemyBullets.at(-1),{trojanOwner:e,trojanStage:m.stage,trojanKind:a.cell.kind})}}
  if(a.kind==='jump'){const target=m.cells.find(c=>c.id===a.to.id);if(target?.state==='free'){target.state='landing';q.fx.push({...a,age:0,duration:.7});}}
  if(a.kind==='kick'){if(Math.hypot(P.x-a.x,P.y-a.y)<a.r+P.r&&!P.dashGhost)hurt(e.contact*.85);q.fx.push({kind:'impact',x:a.x,y:a.y,age:0,duration:.6});}
  if(a.kind==='stage'||a.kind==='liberate'){sfx('boss',.12);q.fx.push({kind:'impact',x:a.cell?.x||e.x,y:a.cell?.y||e.y,age:0,duration:.7});}
  globalThis.HimikoTrojanVfx?.event(e,q,a);
 }
 // Phase reveal may process its stage event without advancing combat.
 if(globalThis.HimikoTrojanDrama?.active())return;
 for(const f of [...q.fx]){f.age+=dt;if(f.kind==='jump'){const p=q.pieces.get(f.cell.id),t=Math.min(1,f.age/f.duration);if(p&&!p.dead){p.x=f.from.x+(f.to.x-f.from.x)*t;p.y=f.from.y+(f.to.y-f.from.y)*t;p.trojanLift=Math.sin(t*Math.PI)*48}if(t===1&&!f.landed){f.landed=true;const target=m.cells.find(c=>c.id===f.to.id);if(p&&!p.dead){f.cell.state='free';f.cell.attack=null;Object.assign(target,{state:'occupied',kind:'knight',rest:4.8,attack:null});q.pieces.delete(f.cell.id);q.pieces.set(target.id,p);p.trojanCell=target.id;p.trojanLift=0;if(Math.hypot(P.x-f.to.x,P.y-f.to.y)<44+P.r&&!P.dashGhost)hurt(e.contact*.65);q.fx.push({kind:'impact',x:f.to.x,y:f.to.y,age:0,duration:.6});globalThis.HimikoTrojanVfx?.impact(q,f.to.x,f.to.y);}else if(target?.state==='landing')target.state='free';}}}
 q.fx=q.fx.filter(f=>f.age<f.duration);aliveTarget=enemies.filter(target=>!target.dead).length+enemyQueue.length;
 // Floor waves cannot be cancelled by bullets. A dash crosses their swept band safely.
 for(const a of m.sludge.hazards){if(a.hit||a.age<0||P.dashGhost||P.inv>0)continue;const distance=Math.hypot(P.x-a.x,(P.y+31-a.y)/.55);const hit=a.type==='wave'?distance>=a.previousRadius-a.width-12&&distance<=a.radius+a.width+12:distance<a.radius+12;if(hit){a.hit=true;hurt(a.type==='wave'?e.shot*.7:e.contact*.8)}}
 // Contact is dangerous during the committed charge, not during the advertised recovery window.
 if(Math.hypot(P.x-e.x,P.y-e.y)<P.r+e.r&&q.touch<=0&&!P.dashGhost){if(m.horse.mode==='charge')hurt(e.contact);if(P.physical>0)e.hp-=P.physical;q.touch=.65}
};
const oldKill=kill;kill=function(e){if(e.trojanPiece){if(e.dead)return;e.dead=true;const boss=e.trojanOwner,q=rec(boss),cell=q.model.cells.find(c=>c.id===e.trojanCell);q.pieces.delete(e.trojanCell);if(!boss.dead&&!q.dying&&q.model.destroy(e.trojanCell)){q.fx.push({kind:'debris',cell:{...cell},x:e.x,y:e.y,age:0,duration:.8});boss.hp-=boss.max*.035;if(boss.hp<=0)kill(boss)}return}
 if(!handles(e))return oldKill(e);const q=rec(e);if(q.done)return oldKill(e);
 if(q.model.intro.elapsed<q.model.intro.duration){e.hp=e.max;return}
 if(q.model.stage<3){e.hp=e.max*(q.model.stage===1?.65:.32);return}
 if(q.model.sludge.transition>0){e.hp=Math.max(.001,e.hp);return}
 if(!q.dying){q.dying=.001;e.hp=.001;cleanup(e,q);sfx('boss',.25)}
};
const shoot=enemyShoot;enemyShoot=function(e){if(!handles(e)&&!e.trojanPiece)return shoot(e)};
const signature=executeBossSignature;executeBossSignature=function(e){if(!handles(e))return signature(e)};
const identity=drawBossIdentity;drawBossIdentity=function(e){if(!handles(e))return identity(e)};
const theme=drawBossChargeTheme;drawBossChargeTheme=function(e,f){if(!handles(e))return theme(e,f)};
globalThis.HimikoTrojanBattle={handles,record:rec,fighting:e=>handles(e)&&!e.dead&&!records.get(e)?.dying,ready:e=>{const q=records.get(e);return !!q&&q.model.intro.elapsed>=q.model.intro.duration},active:()=>enemies.filter(e=>handles(e)&&!e.dead),snapshot:e=>{const q=rec(e);return{stage:q.model.stage,mode:q.model.horse.mode,pieces:q.pieces.size,dying:!!q.dying,intro:{...q.model.intro},slime:!!q.model.horse.slime,pressure:q.model.sludge.pressure,hazards:q.model.sludge.hazards.length}}};
})();
