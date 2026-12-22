/* Kraken's shared health, two arena phases and handoff to the colossal encounter. */
(() => {
  'use strict';
  const records = new WeakMap();
  const owns = e => !!(e?.boss && e.bossIdentity === 8 && !e.finalDuel);
  const handles = e => owns(e) && !e.dead;
  const player = () => ({ x: P.x, y: P.y + 14, r: 26, speed: P.speed });
  function valid(x, y, r = 0) {
    if (!HimikoPlayerHitbox.circleInsideFloor(x, y, r)) return false;
    const furniture = globalThis.HimikoTraining?.active?.() ? [] : (HimikoLivingRoom.furnitureColliders?.() || blocks);
    return furniture.every(b => x + r < b.x || x - r > b.x + b.w || y + r < b.y || y - r > b.y + b.h);
  }
  function place(e,bounds) {
    // Reserve an accessible body position when deployment left the boss at an edge.
    if (!valid(e.x, e.y, 62)) {
      const candidates=[];
      for(let y=bounds.top+80;y<bounds.bottom-75;y+=30)for(let x=bounds.left+80;x<bounds.right-80;x+=30) {
        if(valid(x,y,62)&&Math.hypot(x-P.x,y-P.y)>150)candidates.push({x,y,d:Math.hypot(x-e.x,y-e.y)});
      }
      candidates.sort((a,b)=>a.d-b.d);
      if(candidates.length){e.x=candidates[0].x;e.y=candidates[0].y;}
    }
  }
  function record(e) {
    let q = records.get(e); if (q) return q;
    const polygon = globalThis.HimikoTraining?.active?.() ? HimikoTraining.floorPolygon() : HimikoLivingRoom.floorPolygon();
    const bounds = { left: Math.min(...polygon.map(p => p[0])), right: Math.max(...polygon.map(p => p[0])), top: Math.min(...polygon.map(p => p[1])), bottom: Math.max(...polygon.map(p => p[1])) };
    q = { model: new HimikoKrakenModel({ x: e.x, y: e.y, bounds, valid, walkable: (x, y) => HimikoPlayerHitbox.validPosition(x, y - 14) }), radius: e.r, contact: 0, trainHit: new Set(), done: false, reflected: 0, returned: 0, transition: null };
    records.set(e, q);
    // Pending class effects cannot eat health during an invulnerable phase change.
    const old=Object.getOwnPropertyDescriptor(e,'hp');let hp=e.hp;
    Object.defineProperty(e,'hp',{configurable:true,enumerable:true,get(){return old?.get?old.get.call(e):hp;},set(v){
      const current=old?.get?old.get.call(e):hp;if(q.transition&&v<current)return;
      if(old?.set)old.set.call(e,v);else hp=v;
    }});
    return q;
  }
  function clear(e) {
    const q = records.get(e); if (q) { q.model.stop(); q.done = true; e.r = q.radius; }
    enemyBullets = enemyBullets.filter(b => b.krakenOwner !== e);
  }
  function hit(e, b) {
    if (records.get(e)?.transition) return false;
    if(e.identityStage===3)return globalThis.HimikoKrakenColossus?.hit(e,b) || false;
    if (projectilePathHits(b, { x: e.x, y: e.y, r: e.r })) return true;
    const a = records.get(e)?.model.action;
    return a?.kind === 'tips' && a.age >= .9 && a.age < a.duration-.45 && a.tips.some(t => projectilePathHits(b, { x: t.x, y: t.y, r: 18 }));
  }
  function interceptShots() {
    if (state !== 'play' || paused || P.freeze > 0) return;
    for (const e of enemies) {
      if (!handles(e) || e.entering) continue;
      const q = record(e), m = q.model;
      if (!m.shieldActive()) continue;
      for (let i = P.bullets.length - 1; i >= 0; i--) {
        const b = P.bullets[i], route = m.intercept(b); if (!route) continue;
        const speed = Math.hypot(b.vx, b.vy) || b.speed || 240;
        if (route.hostile) {
          // New hostile payload deliberately does not inherit allied on-hit effects.
          const angle = Math.atan2(b.vy, b.vx) + route.to.angle - route.from.angle + Math.PI;
          const damage = Math.max(1, Math.min(b.damage, e.shot * .7));
          const out = bullet('e', route.to.x + Math.cos(angle) * (route.to.r + b.r + 3), route.to.y + Math.sin(angle) * (route.to.r + b.r + 3), angle, speed, damage, Math.min(8, b.r || 4), '#ff5ebc', 0, 0);
          out.previousX = out.x; out.previousY = out.y; out.krakenOwner = e; out.krakenTraversed = true;
          out.life = Math.min(3.5, b.life); enemyBullets.push(out); P.bullets.splice(i, 1); q.reflected++;
        } else {
          // Return inside the defense, toward the core. Keep allied payload and hit set.
          const angle = Math.atan2(e.y - route.to.y, e.x - route.to.x);
          b.x = route.to.x + Math.cos(angle) * (route.to.r + b.r + 3); b.y = route.to.y + Math.sin(angle) * (route.to.r + b.r + 3);
          b.previousX = b.x; b.previousY = b.y; b.vx = Math.cos(angle) * speed; b.vy = Math.sin(angle) * speed;
          b.krakenTraversed = true; b.color = '#62e5ff'; q.returned++;
          // Do not count the portal jump as rifle travel distance.
          if (b.classPulseRifle) { b.classOriginX += b.x - route.from.x; b.classOriginY += b.y - route.from.y; }
        }
      }
    }
  }
  function resolveReturns() {
    // Resolve after projectile clashes, but before final wall filtering. A fast
    // return can cross the player and exit the arena in the same frame.
    if (!P.dashGhost) for (const b of enemyBullets) {
      if (!b.krakenTraversed || !(b.life > 0)) continue;
      let first = null;
      for (const h of HimikoPlayerHitbox.hurtboxes()) {
        const rx=h.rx+b.r, ry=h.ry+b.r;
        const t=HimikoKrakenModel.segmentCircle((b.previousX??b.x)/rx,(b.previousY??b.y)/ry,b.x/rx,b.y/ry,h.x/rx,h.y/ry,1);
        if(t!==null&&(first===null||t<first))first=t;
      }
      if(first===null)continue;
      const px=b.previousX??b.x,py=b.previousY??b.y,dx=(b.x-px)*first,dy=(b.y-py)*first;
      const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/5));let blocked=false;
      for(let i=0;i<=steps;i++)if(wall({x:px+dx*i/steps,y:py+dy*i/steps,r:b.r})){blocked=true;break;}
      if(!blocked)hurt(b.damage);
      b.life=0;
    }
    enemyBullets=enemyBullets.filter(b=>!b.krakenTraversed||(b.life>0&&!wall(b)));
  }
  const baseUpdate = updateEnemy;
  updateEnemy = function(e, dt) {
    if (!handles(e)) { if (owns(e) && records.has(e) && !records.get(e).done) clear(e); return baseUpdate(e, dt); }
    if (paused || P.freeze > 0 || state !== 'play') return;
    if (e.entering) {
      const m=record(e).model,result=baseUpdate(e,dt);
      m.x=e.x;m.y=e.y;m.time+=Math.max(0,Math.min(.05,dt));
      return result;
    }
    const q = record(e), m = q.model;
    if(q.transition)return;
    if(e.identityStage===3)return globalThis.HimikoKrakenColossus?.tick(e,dt);
    if(!q.positioned){place(e,m.bounds);q.positioned=true;e.r=46;}
    const next=(e.identityStage||1)+1, threshold=next===2?.67:.33;
    if(e.hp<=e.max*threshold){beginTransition(e,next);return;}
    e.tele = e.identityCharge = e.identityShield = 0;
    e.presentationIntro = Math.max(0, (e.presentationIntro || 0) - dt);
    e.presentationStageFlash = Math.max(0, (e.presentationStageFlash || 0) - dt);
    e.hit = Math.max(0, (e.hit || 0) - dt);
    m.x = e.x; m.y = e.y;
    const previousAge = m.action?.age;
    m.update(dt, player(), enemyBullets.some(b => b.krakenOwner === e && b.life > 0));
    if(m.action&&(m.action.kind==='tips'||m.action.kind==='train')){
      for(const cue of [.65,.82])if((previousAge??0)<cue&&m.action.age>=cue)sfx(cue===.65?'warning':'enemy',.09);
      const a=m.action,turn=a.warning+a.travel+a.hold;
      if(a.kind==='train'&&(previousAge??0)<turn&&a.age>=turn)sfx('boss',.1);
    }
    for (const event of m.takeEvents()) {
      if (event.kind === 'prepare') {
        e.attackLabel = { tips: 'PONTAS ENTRE FENDAS', train: 'EXPRESSO DO VAZIO', shield: 'ESPELHO DE RETORNO' }[event.attack];
        notice = event.attack === 'shield' ? 'PORTAIS LIGADOS · ATIRE NO RETORNO CIANO' : e.attackLabel;
        sfx('warning', .12);
      }
      if (event.kind === 'shot') {
        const b = bullet('e', event.x, event.y, event.angle, event.speed, e.shot * .6, 5, '#ff5ebc', e.pierce || 0);
        b.krakenOwner = e; b.life = 2.3; enemyBullets.push(b); sfx('enemy', .06);
        globalThis.HimikoBossResolve?.attack(e);
      }
      if (event.kind === 'release') { sfx('boss', .14); globalThis.HimikoBossResolve?.attack(e); }
      if (event.kind === 'recover') e.attackLabel = '';
    }
    const a = m.action;
    for(const [index,lane] of (a?.lanes || []).entries()) {
      const train=m.trainSegment(a.age,lane),token=a.id+':'+index;
      if (!train || q.trainHit.has(token) || P.dashGhost) continue;
      const previous = m.trainSegment(previousAge,lane) || train;
      const left = Math.min(train.left, previous.left), right = Math.max(train.right, previous.right);
      const hurtboxes = HimikoPlayerHitbox.hurtboxes();
      if (hurtboxes.some(h => h.x + h.rx > left && h.x - h.rx < right && Math.abs(h.y - train.y) < train.r + h.ry)) {
        q.trainHit.add(token); hurt(e.shot * 1.1); screenShake = Math.max(screenShake || 0, 2.6);
      }
    }
    q.contact -= dt;
    if (q.contact <= 0 && !P.dashGhost && Math.hypot(P.x - e.x, P.y - e.y) < P.r + e.r) {
      q.contact = .65; e.hp -= P.physical || 0; hurt(e.contact * .55);
    }
  };
  const currentTransition=()=>state==='play'?enemies.find(e=>handles(e)&&records.get(e)?.transition):null;
  function lock() { mouse.down=false;P.moving=false;P.bullets=[];enemyBullets=[];traps=[];meteors=[]; }
  function beginTransition(e,next) {
    const q=record(e);if(q.transition)return;
    q.model.cancel();q.trainHit.clear();
    q.transition={age:0,duration:next===2?2.2:8,next,x:e.x,y:e.y,px:P.x,py:P.y,roomTime:HimikoLivingRoom.time(),cat:next===3?globalThis.HimikoCat?.snapshot?.():null,robot:next===3&&P.robot?{source:P.robot,x:P.robot.x,y:P.robot.y}:null};
    e.hp=Math.max(e.hp,e.max*(next===2?.67:.33));e.tele=e.identityCharge=e.identityShield=0;
    globalThis.HimikoDash?.cancel?.();P.dashGhost=false;lock();
    notice=next===2?'O ANEL SE ROMPE':'O VAZIO SE VIRA DO AVESSO';sfx('boss',.2);
  }
  function transitionTick(e,dt) {
    const q=record(e),s=q.transition;if(!s||paused||state!=='play')return;
    if(s.defeat){defeatTick(e,dt);return;}
    const previous=s.age;s.age+=Math.max(0,Math.min(.05,dt));lock();
    // Milestone sounds run once from the simulation clock, never from rendering.
    // The implosion leaves a deliberate quiet beat before the huge arrival.
    screenShake=Math.max(0,(screenShake||0)-dt*12);
    if(s.next===3)for(const [at,sound,volume,shake]of [[.7,'warning',.12,1],[1.6,'boss',.14,2],[3.55,'enemy',.12,1],[5.22,'warning',.18,2],[6.3,'boss',.3,8]]){
      if(previous<at&&s.age>=at){sfx(sound,volume);screenShake=Math.max(screenShake,shake);}
    }
    if(s.next===3){
      const frame=HimikoKrakenColossusModel.transitionFrame(s.age,{x:s.px,y:s.py});P.x=frame.player.x;P.y=frame.player.y;
      if(s.cat){const pet=HimikoKrakenColossusModel.transitionFrame(s.age,{x:s.cat.x,y:s.cat.y-32}).player;HimikoCat.placeForScene(pet.x,pet.y+32);}
      if(s.robot&&P.robot===s.robot.source){const pet=HimikoKrakenColossusModel.transitionFrame(s.age,{x:s.robot.x,y:s.robot.y-12}).player;P.robot.x=pet.x;P.robot.y=pet.y+12;P.robot.moving=false;}
      if(previous<2.05&&s.age>=2.05)notice='';
    }
    if(s.age<s.duration)return;
    e.identityStage=s.next;q.model.setStage(s.next);q.transition=null;
    e.presentationStageFlash=0;e.attackLabel='';P.inv=Math.max(P.inv,1.2);
    if(s.next===3)HimikoKrakenColossus.begin(e,{x:s.px,y:s.py},{x:P.x,y:P.y,time:s.age,roomTime:s.roomTime,robotReturn:s.robot});else notice='CINCO TENTÁCULOS · DUAS ROTAS';
  }
  const baseFrame=update;update=function(dt){
    const e=currentTransition();if(e){transitionTick(e,dt);return;}
    const result=baseFrame(dt);if(currentTransition())lock();return result;
  };
  const oldCast=cast;cast=function(...a){if(!currentTransition())return oldCast(...a);};
  const oldPlayerShoot=shoot;shoot=function(...a){if(!currentTransition())return oldPlayerShoot(...a);};
  const oldHurt=hurt;hurt=function(...a){if(!currentTransition())return oldHurt(...a);};
  const dash=globalThis.HimikoDash;if(dash)globalThis.HimikoDash=Object.freeze({...dash,start(...a){return currentTransition()?false:dash.start(...a);}});
  const baseShoot = enemyShoot; enemyShoot = function(e) { if (!handles(e)) return baseShoot(e); };
  const baseSignature = executeBossSignature; executeBossSignature = function(e) { if (!handles(e)) return baseSignature(e); };
  const baseTheme = drawBossChargeTheme; drawBossChargeTheme = function(e, f) { if (!handles(e)) return baseTheme(e, f); };
  const baseKill = kill; kill = function(e) {
    if(owns(e)&&records.get(e)?.transition)return;
    if(handles(e)&&(e.identityStage||1)<3){beginTransition(e,(e.identityStage||1)+1);return;}
    if(handles(e)&&!record(e).done){beginDefeat(e);return;}
    const result=baseKill(e);if(owns(e)&&e.dead){clear(e);globalThis.HimikoKrakenColossus?.end(e);}return result;
  };
  function beginDefeat(e){
    const q=record(e),f=HimikoKrakenColossus.record(e)||HimikoKrakenColossus.begin(e);
    if(q.transition||q.done||e.dead)return;
    e.hp=0;e.contact=0;e.attackLabel='';e.hit=0;
    const cat=globalThis.HimikoCat?.snapshot?.();
    q.transition={defeat:true,next:3,age:0,duration:HimikoKrakenColossusModel.defeatDuration,
      px:f.returnPoint.x,py:f.returnPoint.y,player:{x:P.x,y:P.y},
      hands:f.model.hands.map(h=>({...h})),artTime:f.artTime+f.model.time,
      action:f.model.action?JSON.parse(JSON.stringify(f.model.action)):null,
      roomTime:f.roomTime+f.artTime+f.model.time,
      cat,robot:P.robot?{source:P.robot,x:P.robot.x,y:P.robot.y}:null};
    f.model.action=null;f.model.waves=[];f.model.blasts=[];f.model.takeEvents();q.model.stop();
    globalThis.HimikoDash?.cancel?.();P.dashGhost=false;
    globalThis.HimikoClassMagic?.clear?.();globalThis.HimikoDroneSchools?.clear?.();
    P.himikoV3ShootClock=P.himikoV3CastClock=P.himikoV3DashClock=0;P.himikoV3CastPending=false;
    particles=[];polishFx=[];feedbackSignals.length=0;screenShake=screenFlash=0;notice='';lock();
    sfx('boss',.12);
  }
  function defeatTick(e,dt){
    const q=record(e),s=q.transition,f=HimikoKrakenColossus.record(e),before=s.age;
    s.age+=Math.max(0,Math.min(.05,Number(dt)||0));lock();notice='';screenFlash=0;
    screenShake=Math.max(0,screenShake-dt*12);
    for(const [at,sound,volume,shake]of [[2.05,'boss',.1,1],[2.7,'boss',.12,1.4],[3.8,'warning',.1,.5],[8.1,'boss',.2,1.8],[13.1,'card',.1,0]]){
      if(before<at&&s.age>=at){sfx(sound,volume);screenShake=Math.max(screenShake,shake);}
    }
    const frame=HimikoKrakenColossusModel.defeatFrame(s.age),t=frame.restore;
    // Feet follow the same folding floor as the furniture. First settle any jump.
    const land=Math.min(1,s.age/1.65),settle=land*land*land*(land*(land*6-15)+10);
    const project=(from,to,foot)=>{
      const origin={x:to.x,y:to.y+foot-32},side=HimikoKrakenColossusModel.transitionFrame(8,origin).player;
      const at=HimikoKrakenColossusModel.transitionFrame(frame.roomAge,origin).player;
      return {x:at.x+(from.x-side.x)*(1-t),y:at.y+32-foot+(from.y-(side.y+32-foot))*(1-settle)};
    };
    const player=project(s.player,{x:s.px,y:s.py},32);P.x=player.x;P.y=player.y;
    if(s.robot&&s.robot.source===P.robot){const to=f.robotReturn?.source===P.robot?f.robotReturn:f.returnPoint;
      const robot=project(s.robot,to,20);P.robot.x=robot.x;P.robot.y=robot.y;}
    if(s.cat){const cat=project(s.cat,{x:s.px,y:s.py+32},0);HimikoCat.placeForScene(cat.x,cat.y);}
    if(s.age<s.duration)return;
    q.transition=null;q.done=true;
    // Restore room coordinates before the original kill chain creates rewards.
    HimikoKrakenColossus.end(e);e.x=s.px;e.y=s.py;
    baseKill(e);clear(e);enemies=enemies.filter(enemy=>!enemy.dead);
    P.inv=Math.max(P.inv,1.5);screenFlash=0;notice='O VAZIO SE FECHOU';
  }
  globalThis.HimikoKrakenBattle = Object.freeze({ owns, handles, record, hit, interceptShots, resolveReturns, beginTransition, currentTransition, all: () => enemies.filter(e => handles(e) && !e.entering), snapshot(e) { const q = records.get(e); return q ? { phase: e.identityStage, time: q.model.time, attack: q.transition?'transition':q.model.action?.kind || 'rest', tips: q.model.action?.tips?.length || 0, trains:q.model.action?.lanes?.length||0, members:q.model.members().length, reflected: q.reflected, returned: q.returned, done: q.done } : null; } });
})();
