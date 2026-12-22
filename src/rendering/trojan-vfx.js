/* Trojan attack presentation. All clocks come from combat, never wall time.
   Ground hazards retain their real radii; decorative debris never deals damage. */
(() => {
  'use strict';
  const TAU = Math.PI * 2, MAX_EFFECTS = 64;
  const clamp = v => Math.max(0, Math.min(1, v));
  const ease = v => { v = clamp(v); return v * v * (3 - 2 * v); };
  const palettes = [null,
    { dark: '#3d2535', body: '#ba7861', edge: '#ffad8f', hot: '#fff0ce', threat: '#ff668e' },
    { dark: '#29152f', body: '#934260', edge: '#ff72a9', hot: '#ffdfd4', threat: '#ff508d' },
    { dark: '#171222', body: '#573049', edge: '#c970aa', hot: '#ffd5d9', threat: '#ff739f' }];
  const palette = stage => palettes[stage] || palettes[1];
  const lash = new Image();
  lash.src = document.currentScript?.src ? new URL('../../VFX/vfx novos/6_flamelash_spritesheet.png', document.currentScript.src).href : 'VFX/vfx novos/6_flamelash_spritesheet.png';
  function path(ctx, points) { ctx.beginPath(); points.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath(); }
  function ellipse(ctx, px, py, r, ratio = .55) { ctx.beginPath(); ctx.ellipse(px, py, Math.max(.01, r), Math.max(.01, r * ratio), 0, 0, TAU); }
  function stroke(ctx, color, width = 2) { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke(); }
  function ring(ctx, px, py, r, color, width = 2, ratio = .55) { ellipse(ctx, px, py, r, ratio); stroke(ctx, color, width); }
  function shard(ctx, px, py, size, angle, color) {
    ctx.save(); ctx.translate(px, py); ctx.rotate(angle);
    path(ctx, [{x:-size,y:0},{x:-size*.3,y:-size*.65},{x:size,y:-size*.2},{x:size*.35,y:size*.6}]);
    ctx.fillStyle = color; ctx.fill();
    ctx.beginPath();ctx.moveTo(-size,size*.05);ctx.lineTo(-size*.3,-size*.65);ctx.lineTo(size,-size*.2);stroke(ctx,'#ffe6d566',1);
    ctx.restore();
  }
  function add(q, kind, px, py, duration, extra = {}) {
    const list = q.attackFx || (q.attackFx = []);
    list.push({kind, x:px, y:py, age:0, duration, stage:q.model.stage, ...extra});
    if (list.length > MAX_EFFECTS) list.splice(0, list.length - MAX_EFFECTS);
  }
  function sound(name, px, py) { globalThis.HimikoSoundDesign?.play?.(name, 0, {x:px,y:py}); }
  function tick(e, q, dt) {
    dt = Math.max(0, Math.min(.05, dt));
    q.attackFx = (q.attackFx || []).filter(f => (f.age += dt) < f.duration);
    // Removed shots produce a brief local hit; phase cleanup explicitly clears this ledger.
    const shots = new Set(enemyBullets.filter(b => b.trojanOwner === e));
    let hits = 0;
    for (const b of q.attackShots || []) if (!shots.has(b) && hits++ < 6 && b.x > 0 && b.x < W && b.y > 0 && b.y < H) add(q,'shotHit',b.x,b.y,.22);
    q.attackShots = shots;
    const h = q.model.horse, previous = q.attackPose;
    if (previous?.mode === 'charge' && h.mode === 'recover') {
      add(q, 'brake', h.x, h.y, .65, {angle:h.direction}); sound('impact.explosion', h.x, h.y);
    }
    if (previous && previous.mode !== h.mode && ['chargePrep','kickPrep','sludgeWavePrep','sludgeAreaPrep'].includes(h.mode)) sound('boss.warning',h.x,h.y);
    const hoof = Math.floor(h.age * (h.mode === 'charge' ? 20 : 8));
    if (dt > 0 && (h.mode === 'charge' || (h.mode === 'walk' && h.moving)) && (previous?.hoof !== hoof || previous.mode !== h.mode)) {
      add(q, 'hoof', h.x - h.facing * 18, h.y + 13, .48, {angle:h.direction || 0, side:hoof % 2 ? 1 : -1});
    }
    q.attackPose = {mode:h.mode, hoof};
  }
  function event(e, q, a) {
    const h = q.model.horse;
    if (a.kind === 'stage') { clear(q); return; }
    if (a.kind === 'liberate') add(q,'landing',a.cell.x,a.cell.y,.6);
    if (a.kind === 'charge') { add(q,'launch',h.x,h.y,.5,{angle:h.direction}); sound('boss.special',h.x,h.y); }
    if (a.kind === 'kick') { add(q,'kick',a.x,a.y,.42,{angle:h.facing > 0 ? Math.PI : 0}); sound('impact.explosion',a.x,a.y); }
    if (a.kind === 'spawn') { add(q,'summon',a.cell.x,a.cell.y,.75); const p=q.pieces.get(a.cell.id); if(p)p.trojanBorn=.55; }
    if (a.kind === 'fire') {
      for (const angle of a.angles) add(q,'muzzle',a.cell.x,a.cell.y,.28,{angle, bishop:a.cell.kind==='bishop'});
      q.attackShots = new Set(enemyBullets.filter(b => b.trojanOwner === e));
    }
    if (a.kind === 'sludgeRelease') add(q,a.type==='wave'?'sludgeBurst':'eruption',a.x,a.y,a.type==='wave'?.65:.7);
    if (a.kind === 'jump') add(q,'launch',a.from.x,a.from.y,.4,{angle:Math.atan2(a.to.y-a.from.y,a.to.x-a.from.x)});
  }
  function impact(q, px, py) { add(q,'landing',px,py,.65); sound('impact.explosion',px,py); }
  function clear(q) { q.attackFx = []; q.attackPose = null; q.attackShots = new Set(); }

  // The animation curves have anticipation, a short strike and a settling tail.
  function motion(h) {
    const t = Math.max(0,h.age || 0), f = h.facing || 1;
    const p = {sx:1,sy:1,angle:0,dx:0,dy:0};
    if (h.mode === 'walk') { p.dy=h.moving?-Math.abs(Math.sin(t*(h.corrupted?10:7)*Math.PI))*2:Math.sin(t*2.8)*.7; }
    if (h.mode === 'plant') { const a=Math.sin(clamp(t/1.1)*Math.PI); p.sy=1+a*.065;p.sx=1-a*.035;p.angle=-f*a*.045; }
    if (h.mode === 'chargePrep') { const a=ease(t/(h.corrupted?.95:1.15));p.sx=1+a*.07;p.sy=1-a*.075;p.angle=f*a*.035;p.dx=-f*a*5; }
    if (h.mode === 'charge') { p.sx=1.075;p.sy=.94;p.dy=-2-Math.abs(Math.sin(t*32))*3;p.angle=f*.035; }
    if (h.mode === 'recover') { const a=Math.exp(-t*7)*Math.cos(t*18);p.sx=1-.065*a;p.sy=1+.045*a;p.angle=-f*.025*a; }
    if (h.mode === 'kickPrep') { const a=ease(t/.85);p.angle=-f*.10*a;p.sy=1+.035*a;p.dx=f*a*4; }
    if (h.mode === 'kick') { const a=Math.sin(clamp(t/.3)*Math.PI);p.angle=f*.095*a;p.sx=1+.08*a;p.dx=-f*6*a;p.dy=-3*a; }
    if (h.mode === 'sludgeRest') { const a=Math.sin(t*3.5);p.sx=1+.022*a;p.sy=1-.025*a; }
    if (h.mode === 'sludgeWavePrep') { const a=ease(t/1.2);p.sx=1-.085*a;p.sy=1+.12*a; }
    if (h.mode === 'sludgeAreaPrep') { const a=ease(t/1.45);p.sx=1-.055*a;p.sy=1+.16*a;p.angle=Math.sin(t*21)*.012*a; }
    if (h.mode === 'sludgeWave' || h.mode === 'sludgeSlam') { const a=Math.sin(clamp(t/.5)*Math.PI);p.sx=1+.15*a;p.sy=1-.17*a;p.dy=3*a; }
    return p;
  }
  function applyMotion(ctx,h) { const p=motion(h);ctx.translate(h.x+p.dx,h.y+26+p.dy);ctx.rotate(p.angle);ctx.scale(p.sx,p.sy);ctx.translate(-h.x,-h.y-26); }
  function pieceMotion(ctx,c,p) {
    const px=p?.x??c.x,py=(p?.y??c.y)+16-(p?.trojanLift||0),prep=c.attack?ease(1-c.attack.time/c.attack.max):0;
    const recoil=clamp((p?.trojanFire||0)/.24),born=clamp((p?.trojanBorn||0)/.55);
    ctx.translate(px,py);ctx.scale(1+prep*.045-recoil*.065,1-prep*.07+recoil*.1-born*.7);ctx.translate(-px,-py);
  }

  function burst(ctx,f) {
    const p=clamp(f.age/f.duration),c=palette(f.stage),power=f.kind==='eruption'?120:f.kind==='landing'?65:f.kind==='shotHit'?16:46;
    ctx.save();ctx.globalAlpha*=1-p;
    if (f.kind === 'eruption') {
      // Viscous spears rise, tear into droplets, then collapse into the marked puddle.
      const lift=Math.sin(clamp(p/.8)*Math.PI),spread=50+50*p;
      for(let i=0;i<9;i++){
        const angle=i*2.4,px=f.x+Math.cos(angle)*spread*.65,py=f.y+Math.sin(angle)*spread*.35;
        const height=(40+i%4*15)*lift,width=8+(i%3)*3,lean=Math.cos(angle)*(12+p*20);
        ctx.beginPath();ctx.moveTo(px-width,py);ctx.bezierCurveTo(px-width*.3,py-height*.3,px+lean-width,py-height*.9,px+lean,py-height);
        ctx.bezierCurveTo(px+lean+width*.4,py-height*.5,px+width*2,py-height*.25,px+width,py);ctx.closePath();ctx.fillStyle=c.dark;ctx.fill();stroke(ctx,c.body,3);
        ctx.beginPath();ctx.moveTo(px-width*.3,py-8);ctx.quadraticCurveTo(px+lean-3,py-height*.6,px+lean,py-height+4);stroke(ctx,i%2?c.edge:'#864666',2);
        ellipse(ctx,px+lean,py-height-5-p*16,2+(i%3),1.4);ctx.fillStyle=c.edge;ctx.fill();
      }
      ring(ctx,f.x,f.y,32+Math.sqrt(p)*85,c.edge,3*(1-p)+1);
    } else if (f.kind === 'muzzle') {
      ctx.translate(f.x,f.y);ctx.rotate(f.angle);ctx.scale(1-p*.45,1-p*.4);
      path(ctx,[{x:0,y:0},{x:18,y:-10},{x:13,y:-3},{x:37,y:0},{x:13,y:3},{x:18,y:10}]);
      ctx.fillStyle=c.edge;ctx.fill();ctx.fillStyle=c.hot;ctx.fillRect(0,-2,24,4);
    } else if (f.kind === 'hoof' || f.kind === 'brake') {
      const big=f.kind==='brake',n=big?10:4;
      for(let i=0;i<n;i++){const d=9+i*4+p*(big?48:24),a=(f.angle||0)+Math.PI+(i-n/2)*.14;
        shard(ctx,f.x+Math.cos(a)*d,f.y+13+Math.sin(a)*d*.55-p*9,2+i%3,a+p*2,c.body);}
      ctx.globalAlpha*=.35;
      for(let i=0;i<3;i++){ellipse(ctx,f.x-(p*24+i*8)*Math.cos(f.angle||0),f.y+13-i*2,4+p*(big?17:8));ctx.fillStyle=c.body;ctx.fill();}
    } else {
      const slimy=f.kind==='eruption'||f.kind==='sludgeBurst';
      ring(ctx,f.x,f.y,8+Math.sqrt(p)*power,c.edge,Math.max(1,5*(1-p)));
      for(let i=0;i<(slimy?18:12);i++){
        const a=i*TAU/(slimy?18:12)+.23,dist=(12+p*power)*( .55+(i%4)*.15),lift=Math.sin(p*Math.PI)*(slimy?55:23)*( .6+(i%3)*.3);
        const px=f.x+Math.cos(a)*dist,py=f.y+Math.sin(a)*dist*.55-lift;
        if(slimy){ellipse(ctx,px,py,(4+i%4)*(1-p*.55),1.25);ctx.fillStyle=i%3?c.body:c.edge;ctx.fill();ellipse(ctx,px-1,py-2,1.3,1);ctx.fillStyle=c.hot;ctx.fill();}
        else shard(ctx,px,py,3+i%4,a+p*(i%2?3:-3),i%3?c.body:c.hot);
      }
      if(['landing','kick','launch'].includes(f.kind)){
        ctx.globalAlpha*=.65;
        for(let i=0;i<7;i++){const a=i*TAU/7+.2,r=18+p*35;ctx.beginPath();ctx.moveTo(f.x+Math.cos(a)*10,f.y+Math.sin(a)*6);ctx.lineTo(f.x+Math.cos(a+.12)*r*.6,f.y+Math.sin(a+.12)*r*.33);ctx.lineTo(f.x+Math.cos(a)*r,f.y+Math.sin(a)*r*.55);stroke(ctx,c.hot,1.5);}
      }
    }
    ctx.restore();
  }
  function slash(ctx,px,py,angle,p,c) {
    if(p<0||p>=1)return;
    ctx.save();ctx.translate(px,py);ctx.rotate(angle);ctx.globalAlpha*=1-p;
    for(const [r,width,color] of [[42,12,c.dark],[43,7,c.edge],[44,2,c.hot]]){
      ctx.beginPath();ctx.ellipse(-12,0,r*(.6+p*.7),r*.78,0,-1.15+p*.5,1.15+p*.5);stroke(ctx,color,width);
    }
    if(lash.complete&&lash.naturalWidth){const frame=3+Math.floor(p*37);ctx.globalAlpha*=.8;ctx.drawImage(lash,frame%7*100,Math.floor(frame/7)*100,100,100,-75,-70,150,140);}
    ctx.restore();
  }
  function horseUnder(ctx,h) {
    if(h.mode!=='charge')return;
    const c=palette(h.corrupted?2:1),a=h.direction||0;
    ctx.save();ctx.translate(h.x,h.y);ctx.rotate(a);
    for(let i=0;i<5;i++){
      const offset=((h.age*350+i*21)%92),side=i%2?1:-1;
      ctx.globalAlpha=.65*(1-offset/110);ctx.beginPath();ctx.moveTo(-offset-26,side*(12+i*4));ctx.lineTo(-offset+8,side*(12+i*4));stroke(ctx,i%2?c.hot:c.edge,i%2?2:3);
    }
    ctx.restore();
  }
  function horseOver(ctx,h) {
    const c=palette(h.slime?3:h.corrupted?2:1),t=h.age||0;
    if(h.mode==='kick'&&h.aim)slash(ctx,h.aim.x,h.aim.y,h.facing>0?Math.PI:0,t/.3,c);
    if(h.mode==='chargePrep'){
      const p=clamp(t/(h.corrupted?.95:1.15));ctx.save();ctx.globalAlpha=p*.85;
      for(let i=0;i<6;i++){const a=i*TAU/6+t*3,r=24*(1-p)+5;shard(ctx,h.x+h.facing*57+Math.cos(a)*r,h.y-55+Math.sin(a)*r*.7,2,a,c.edge);}
      ctx.restore();
    }
    if(h.slime&&h.mode.endsWith('Prep')){
      const p=clamp(t/(h.mode==='sludgeWavePrep'?1.2:1.45));ctx.save();ctx.globalAlpha=.55*p;
      for(let i=0;i<9;i++){const a=i*2.4,travel=(t*.9+i*.17)%1,px=h.x+Math.sin(a)*65*(1-travel),py=h.y-15-travel*78;
        ellipse(ctx,px,py,2+(i%3),1.25);ctx.fillStyle=i%2?c.edge:c.hot;ctx.fill();}
      ctx.restore();
    }
  }

  function target(ctx,px,py,r,progress,c,ratio=.55) {
    ctx.save();ctx.globalAlpha=.14+progress*.12;ellipse(ctx,px,py,r,ratio);ctx.fillStyle=c.threat;ctx.fill();
    ctx.globalAlpha=.9;ring(ctx,px,py,r,c.threat,2,ratio);
    ctx.beginPath();ctx.ellipse(px,py,r,r*ratio,0,-Math.PI/2,-Math.PI/2+TAU*clamp(progress));stroke(ctx,c.hot,3);
    for(let i=0;i<4;i++){const a=i*Math.PI/2,dist=r+9+(1-progress)*12;shard(ctx,px+Math.cos(a)*dist,py+Math.sin(a)*dist*ratio,3,a,c.edge);}
    ctx.restore();
  }
  function cellGround(ctx,m,c) {
    const colors=palette(m.stage),growing=c.state==='growing',safe=c.state==='safe',p=clamp(1-c.timer/3);
    if(c.state==='free')return;
    const corners=c.corners||[{x:c.x-48,y:c.y-26},{x:c.x+48,y:c.y-26},{x:c.x+48,y:c.y+26},{x:c.x-48,y:c.y+26}];
    ctx.save();path(ctx,corners);ctx.fillStyle=safe?'#78c8ae':colors.dark;ctx.globalAlpha=safe?.12:.28;ctx.fill();
    ctx.globalAlpha=.65;stroke(ctx,safe?'#78c8ae':colors.edge,1.5);
    if(growing){
      const r=32;target(ctx,c.x,c.y,r,p,colors);
      ctx.globalAlpha=.4;ctx.setLineDash([3,7]);ctx.lineDashOffset=-m.time*16;ctx.beginPath();ctx.moveTo(m.horse.x,m.horse.y);ctx.quadraticCurveTo((m.horse.x+c.x)/2,(m.horse.y+c.y)/2-36,c.x,c.y);stroke(ctx,colors.edge,1.5);ctx.setLineDash([]);
      for(let i=0;i<8;i++){const a=i*TAU/8+m.time*.6,radius=30*(1-p*.35);const lift=((p*2+i/8)%1)*24;shard(ctx,c.x+Math.cos(a)*radius,c.y+Math.sin(a)*radius*.55-lift,2+p*2,a,colors.edge);}
      // A rising translucent silhouette previews exactly which chess piece is coming.
      if(p>.4&&globalThis.HimikoTrojanArt){ctx.save();ctx.globalAlpha=.15+.4*p;HimikoTrojanArt.drawPiece(ctx,{...c,attack:null},{x:c.x,y:c.y+20*(1-p),trojanBorn:(1-p)*.55});ctx.restore();}
    }
    if(c.attack){
      const a=c.attack,progress=clamp(1-a.time/a.max);
      if(a.target)target(ctx,a.target.x,a.target.y,44,progress,colors,1);
      else for(const angle of a.angles){ctx.save();ctx.translate(c.x,c.y);ctx.rotate(angle);
        ctx.globalAlpha=.25+progress*.3;ctx.setLineDash([6,6]);ctx.lineDashOffset=-m.time*24;ctx.beginPath();ctx.moveTo(20,0);ctx.lineTo(115,0);stroke(ctx,colors.threat,2);ctx.setLineDash([]);
        ctx.globalAlpha=.85;path(ctx,[{x:22+progress*10,y:-5},{x:34+progress*10,y:0},{x:22+progress*10,y:5}]);stroke(ctx,colors.hot,2);ctx.restore();}
    }
    ctx.restore();
  }
  function sludgeGround(ctx,m) {
    const s=m.sludge,c=palette(3);
    if(s.casting){const a=s.casting,p=clamp(1-a.time/a.max);target(ctx,a.x,a.y,a.type==='wave'?78:138,p,c);
      ctx.save();ctx.globalAlpha=.45;for(let i=0;i<12;i++){const angle=i*TAU/12+m.time*.4,r=(a.type==='wave'?66:120)*(1-p*.5);ellipse(ctx,a.x+Math.cos(angle)*r,a.y+Math.sin(angle)*r*.55,2+(i%3)+p*3);ctx.fillStyle=c.body;ctx.fill();}ctx.restore();}
    for(const a of s.hazards){if(a.age<0)continue;ctx.save();
      if(a.type==='wave'){
        // Scale a circular band in local floor coordinates so its thickness matches collision.
        ctx.translate(a.x,a.y);ctx.scale(1,.55);const r=a.radius;
        ring(ctx,0,0,r,c.dark,a.width*2,1);ring(ctx,0,0,r-a.width+2,c.body,5,1);ring(ctx,0,0,r+a.width-2,c.edge,3,1);
        const n=Math.min(72,Math.max(24,Math.ceil(r/7)));
        for(let i=0;i<n;i++){const angle=i*TAU/n,wobble=Math.sin(i*2.3+a.age*9)*4;
          ctx.beginPath();ctx.arc(Math.cos(angle)*(r+wobble),Math.sin(angle)*(r+wobble),3+i%4,0,TAU);ctx.fillStyle=i%3?c.body:c.edge;ctx.fill();}
      }else{
        ctx.globalAlpha=1-clamp(a.age/a.duration);ellipse(ctx,a.x,a.y,a.radius);ctx.fillStyle=c.dark;ctx.fill();
        ring(ctx,a.x,a.y,a.radius,c.threat,3);ring(ctx,a.x,a.y,a.radius*.78,c.edge,4);
        for(let i=0;i<14;i++){const angle=i*TAU/14,r=20+(i%3)*34;ellipse(ctx,a.x+Math.cos(angle)*r,a.y+Math.sin(angle)*r*.55,8+i%3*3);ctx.fillStyle=c.body;ctx.fill();}
      }ctx.restore();}
  }
  function ground(ctx,m,fx=[],attackFx=[]) {
    ctx.save();path(ctx,HimikoLivingRoom.floorPolygon().map(([x,y])=>({x,y})));ctx.clip();
    for(const c of m.cells)cellGround(ctx,m,c);
    const h=m.horse,c=palette(m.stage);
    if(h.mode==='chargePrep'){
      const p=clamp(h.age/(h.corrupted?.95:1.15)),len=(h.corrupted?480:380)*.7;
      ctx.save();ctx.translate(h.x,h.y);ctx.rotate(h.direction);ctx.fillStyle=c.threat;ctx.globalAlpha=.12+p*.13;ctx.fillRect(0,-30,len,60);
      ctx.globalAlpha=.8;ctx.setLineDash([10,7]);ctx.strokeStyle=c.edge;ctx.lineWidth=2;ctx.strokeRect(0,-30,len,60);ctx.setLineDash([]);
      ctx.globalAlpha=.4+p*.4;ctx.fillStyle=c.hot;ctx.fillRect(0,-1.5,len*p,3);
      for(let d=35;d<len;d+=44){ctx.beginPath();ctx.moveTo(d-8,-7);ctx.lineTo(d,0);ctx.lineTo(d-8,7);stroke(ctx,c.edge,2);}ctx.restore();
    }
    if(h.mode==='kickPrep'&&h.aim)target(ctx,h.aim.x,h.aim.y,48,clamp(h.age/.85),c,1);
    if(m.stage===3)sludgeGround(ctx,m);
    for(const f of fx){
      if(f.kind==='jump')target(ctx,f.to.x,f.to.y,44,clamp(f.age/f.duration),c,1);
      if(f.kind==='debris'){ctx.save();ctx.globalAlpha=1-clamp(f.age/f.duration);HimikoTrojanArt.drawPiece(ctx,f.cell,{x:f.x,y:f.y,dead:true});ctx.restore();}
    }
    for(const f of attackFx)burst(ctx,f);
    ctx.restore();
  }
  function projectile(ctx,b) {
    const c=palette(b.trojanStage||1),a=Math.atan2(b.vy||0,b.vx||1),r=b.r||4;
    ctx.save();ctx.translate(b.x,b.y);ctx.rotate(a);
    path(ctx,[{x:r+3,y:0},{x:0,y:-r},{x:-r*5,y:0},{x:0,y:r}]);ctx.fillStyle=c.dark;ctx.fill();
    ctx.globalAlpha=.75;path(ctx,[{x:r,y:0},{x:-r,y:-r*.65},{x:-r*4,y:0},{x:-r,y:r*.65}]);ctx.fillStyle=c.edge;ctx.fill();
    ctx.globalAlpha=1;shard(ctx,0,0,r,0,c.hot);
    if(b.trojanKind==='bishop'){ctx.beginPath();ctx.moveTo(-3,-r-3);ctx.lineTo(3,0);ctx.lineTo(-3,r+3);stroke(ctx,c.edge,2);}
    if(typeof projectilePierceLevel==='function'&&projectilePierceLevel(b)>Math.max(0,Math.floor(P.pierce||0))){ctx.beginPath();ctx.moveTo(-24,-3);ctx.lineTo(-21,0);ctx.lineTo(-24,3);stroke(ctx,'#ffe6a3',1.2);}
    ctx.restore();
  }
  const baseBullet=drawBullet;drawBullet=function(b){if(b.trojanOwner)return projectile(x,b);return baseBullet(b);};
  globalThis.HimikoTrojanVfx=Object.freeze({tick,event,impact,clear,ground,motion,applyMotion,pieceMotion,horseUnder,horseOver,projectile,MAX_EFFECTS,ready:()=>lash.complete&&lash.naturalWidth>0});
})();
