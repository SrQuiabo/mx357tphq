/* Side-view controls adapt the existing player/build instead of replacing it. */
(() => {
  'use strict';
  const records=new WeakMap(),Model=HimikoKrakenColossusModel;
  const current=()=>state==='play'?enemies.find(e=>HimikoKrakenBattle.handles(e)&&e.identityStage===3&&!HimikoKrakenBattle.record(e).transition):null;
  const record=e=>records.get(e);
  function begin(e,returnPoint={x:P.x,y:P.y},arrival=null){
    if(records.has(e))return records.get(e);
    const spawnX=arrival?Math.max(Model.arena.left+18,Math.min(Model.arena.right-18,arrival.x)):480;
    const q={model:new Model(),body:{x:spawnX,y:468,vy:0,grounded:true},jumpHeld:!!(key.w||key.arrowup||(globalThis.HimikoControls?.movement?.().y<-.5)||globalThis.HimikoGamepad?.jumpHeld?.()),returnPoint,artTime:arrival?.time||0,roomTime:arrival?.roomTime??HimikoLivingRoom.time(),robotReturn:arrival?.robotReturn||null};
    records.set(e,q);P.x=spawnX;P.y=468;P.inv=Math.max(P.inv,1.5);e.r=48;e.contact=0;
    if(P.robot){P.robot.x=Math.max(Model.arena.left+18,Math.min(Model.arena.right-18,P.robot.x));P.robot.y=480;}
    e.x=q.model.hands[0].x;e.y=q.model.hands[0].y;
    HimikoKrakenBattle.record(e).model.setStage(3);
    const jump=HimikoControls.keyLabel(HimikoControls.bindings().up);
    notice=jump+' · SALTAR | ACERTE OS BRAÇOS';return q;
  }
  function end(e){
    const q=record(e);if(!q)return;
    enemyBullets=enemyBullets.filter(b=>b.krakenOwner!==e);q.model.waves=[];q.model.blasts=[];
    P.x=q.returnPoint.x;P.y=q.returnPoint.y;
    if(P.robot){const point=q.robotReturn?.source===P.robot?q.robotReturn:q.returnPoint;P.robot.x=point.x;P.robot.y=point.y;}
    // Rewards must fall back into the regular room, not into the expanded arena.
    for(const f of fragments){f.x=Math.max(80,Math.min(880,f.x));f.y=Math.max(90,Math.min(410,f.y));}
  }
  function hit(e,b){const q=record(e);return !!q&&q.model.hands.some(h=>projectilePathHits(b,h));}
  function tick(e,dt){
    const q=record(e)||begin(e),m=q.model;
    e.hit=Math.max(0,(e.hit||0)-dt);e.tele=e.identityCharge=e.identityShield=0;
    m.update(dt,{x:P.x,y:P.y});
    // Native melee, magic, companions and auto-aim all see a real reachable arm.
    const h=m.hands.reduce((a,b)=>Math.hypot(a.x-P.x,a.y-P.y)<Math.hypot(b.x-P.x,b.y-P.y)?a:b);
    e.x=h.x;e.y=h.y;
    for(const event of m.takeEvents()){
      if(event.kind==='prepare'){e.attackLabel=event.attack==='siege'?'CERCO DO VAZIO':event.attack==='bomb'?'ORBITAIS DO VAZIO':'MARTELO COLOSSAL';notice='';sfx('warning',.12);}
      if(event.kind==='slam'){
        if(!P.dashGhost&&HimikoPlayerHitbox.hurtboxes().some(h=>Math.abs(h.x-event.x)<event.r+h.rx&&h.y+h.ry>385))hurt(e.shot*1.15);
        screenShake=Math.max(screenShake,3.25);sfx('boss',.23);HimikoBossResolve?.attack(e);
      }
      if(event.kind==='bomb'){
        const origin={x:480,y:119},angle=Math.atan2(event.y-origin.y,event.x-origin.x);
        const b=bullet('e',origin.x,origin.y,angle,370,e.shot*.85,24,'#ed7eff',2);
        Object.assign(b,{krakenOwner:e,krakenBomb:{x:event.x,y:event.y},visual:'tankShot',life:6});enemyBullets.push(b);HimikoBossResolve?.attack(e);
      }
    }
    for(const w of m.waves)if(!w.hit&&!P.dashGhost&&HimikoPlayerHitbox.hurtboxes().some(h=>Math.abs(h.y-w.y)<h.ry+w.r&&h.x+h.rx>=Math.min(w.previousX,w.x)-w.r&&h.x-h.rx<=Math.max(w.previousX,w.x)+w.r)){w.hit=true;hurt(e.shot*.55);}
    for(const b of m.blasts)if(!b.hit&&!P.dashGhost&&HimikoPlayerHitbox.intersectsCircle(b)){b.hit=true;hurt(e.shot*.85);}
  }
  function resolveBombs(){
    for(const b of enemyBullets){
      if(!b.krakenBomb||b.life<=0)continue;
      const target=b.krakenBomb,hitFloor=b.y+b.r>=target.y;
      const hitPlayer=!P.dashGhost&&HimikoPlayerHitbox.intersectsCircle(b);
      if(!hitFloor&&!hitPlayer)continue;
      const q=record(b.krakenOwner);if(q){const blast=q.model.blast(b.x,hitFloor?target.y:b.y);if(!P.dashGhost&&HimikoPlayerHitbox.intersectsCircle(blast)){blast.hit=true;hurt(b.damage);}}
      b.life=0;screenShake=Math.max(screenShake,2.4);sfx('boss',.12);
    }
    enemyBullets=enemyBullets.filter(b=>b.life>0);
  }
  const moveBase=move;move=function(o,dx,dy,rad){
    if(o===P&&current()){P.x=Math.max(Model.arena.left+18,Math.min(Model.arena.right-18,P.x+dx));return;}
    if(o===P.robot&&current()){o.x=Math.max(Model.arena.left+18,Math.min(Model.arena.right-18,o.x+dx));o.y=480;return;}
    return moveBase(o,dx,dy,rad);
  };
  const wallBase=wall;wall=function(o){if(current())return o.x<Model.arena.left-50||o.x>Model.arena.right+50||o.y<-160||o.y>550;return wallBase(o);};
  const baseUpdate=update;update=function(dt){
    const e=current();if(!e||paused)return baseUpdate(dt);
    const q=record(e)||begin(e),up=!!(key.w||key.arrowup||(globalThis.HimikoControls?.movement?.().y<-.5)||globalThis.HimikoGamepad?.jumpHeld?.());
    q.body.x=P.x;q.body.y=P.y;
    Model.stepPlayer(q.body,dt,{jumpPressed:up&&!q.jumpHeld});q.jumpHeld=up;P.y=q.body.y;
    // Suppress the top-down vertical axis only for the duration of this frame.
    const saved={w:key.w,s:key.s,u:key.arrowup,d:key.arrowdown};key.w=key.s=key.arrowup=key.arrowdown=false;
    const vertical=globalThis.HimikoControls?.blockVertical(true);
    try{return baseUpdate(dt);}finally{globalThis.HimikoControls?.blockVertical(vertical);key.w=saved.w;key.s=saved.s;key.arrowup=saved.u;key.arrowdown=saved.d;}
  };
  const baseShoot=shoot;shoot=function(...args){
    const e=current(),q=e&&record(e);
    if(q&&!q.body.grounded)P.moving=true;
    return baseShoot(...args);
  };
  globalThis.HimikoKrakenColossus=Object.freeze({current,record,begin,end,hit,tick,resolveBombs,active:()=>!!current()});
})();
