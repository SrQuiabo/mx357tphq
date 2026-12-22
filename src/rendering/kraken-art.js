/* Shared high-resolution anatomy: plates, claws and portal core form one articulated creature. */
(() => {
  'use strict';
  const TAU = Math.PI * 2, clamp = v => Math.max(0, Math.min(1, v));
  const parts = new Image(); parts.src = 'assets/bosses/kraken/legend-v2/anatomy.png';
  const backdrop = new Image(); backdrop.src = 'assets/bosses/kraken/legend-v2/colossus.png';
  const platforms = new Image(); platforms.src = 'assets/bosses/kraken/legend-v2/platforms.png';
  const vortex = new Image(); vortex.src = 'assets/bosses/kraken/living-v1/portal.png';
  const iris = new Image(); iris.src = 'assets/bosses/kraken/living-v1/iris.png';
  const details=new Image();details.src='assets/bosses/kraken/polish-v1/details.png';
  const shock=new Image();shock.src='assets/bosses/kraken/polish-v1/shock.png';
  const abyss=new Image();abyss.src='assets/bosses/kraken/polish-v1/abyss.png';
  const laneArt=new Image();laneArt.src='assets/bosses/kraken/polish-v1/lane.png';
  const polishReady=()=>[details,shock,abyss].every(im=>im.complete&&im.naturalWidth===1254)&&laneArt.complete&&laneArt.naturalWidth===2048;
  const livingReady=()=>vortex.complete&&vortex.naturalWidth===1254&&iris.complete&&iris.naturalWidth===1254;
  const partsReady = () => parts.complete && parts.naturalWidth === 1254 && parts.naturalHeight === 1254;
  const ready = () => partsReady() && backdrop.complete && backdrop.naturalWidth === 1672 && platforms.complete && platforms.naturalWidth===1938 && livingReady() && polishReady();
  let defeatBackdrop=null;
  function featheredBackdrop(){
    if(defeatBackdrop||!backdrop.complete||!backdrop.naturalWidth)return defeatBackdrop||backdrop;
    const canvas=document.createElement('canvas');canvas.width=1672;canvas.height=940;
    const ctx=canvas.getContext('2d');ctx.drawImage(backdrop,0,0);
    // Alpha-only compositing of the authored painting: no generated colour/art.
    // A feathered edge prevents the source rectangle becoming visible as it folds.
    ctx.globalCompositeOperation='destination-in';ctx.scale(1,.54);
    const mask=ctx.createRadialGradient(836,470/.54,430,836,470/.54,830);
    mask.addColorStop(0,'#fff');mask.addColorStop(.55,'#fff');mask.addColorStop(1,'#fff0');
    ctx.fillStyle=mask;ctx.fillRect(0,0,1672,940/.54);defeatBackdrop=canvas;return canvas;
  }
  // Authored RGBA silhouettes; never stretch a tiny crop into a colossal torso.
  const frames = {
    ring: [24, 74, 606, 574],
    plate: [650, 250, 585, 280],
    claw: [22, 722, 623, 460],
    muzzle: [676, 750, 559, 398]
  };
  function sprite(c, name, xx, yy, width, height, angle = 0) {
    if (!partsReady()) return false;
    const f = frames[name];
    c.save(); c.translate(xx, yy); c.rotate(angle);
    c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
    c.drawImage(parts,...f,-width/2,-height/2,width,height);c.restore();return true;
  }
  const detailFrames={shadow:[0,171,314,139],wisp:[315,0,312,313],spark:[627,0,313,313],socket:[941,0,313,313],danger:[0,340,313,267],arrow:[314,314,313,313],target:[627,314,313,313],wave:[941,314,313,313],impact:[0,628,313,312],dust:[314,628,313,312],flare:[627,628,313,312],debris:[941,628,313,312],charge:[0,941,313,313],return:[314,941,313,313],cable:[627,941,313,313],scar:[941,941,313,313]};
  function detail(c,name,xx,yy,width,height=width,angle=0,alpha=1){
    if(!polishReady()||width<=0||height<=0||alpha<=0)return;
    c.save();c.translate(xx,yy);c.rotate(angle);c.globalAlpha*=alpha;c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
    c.drawImage(details,...detailFrames[name],-width/2,-height/2,width,height);c.restore();
  }
  function imageAt(c,im,xx,yy,width,height=width,angle=0,alpha=1){
    if(!im.complete||!im.naturalWidth||width<=0||height<=0||alpha<=0)return;
    c.save();c.translate(xx,yy);c.rotate(angle);c.globalAlpha*=alpha;c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
    c.drawImage(im,-width/2,-height/2,width,height);c.restore();
  }
  function warningLane(c,left,right,y,r,age,side=1,alpha=1){
    if(!polishReady()||right<=left)return;
    // This full-width painted band has luminous edges aligned to the hit area.
    // The entire interior carries haze so it cannot suggest a safe center lane.
    c.save();c.beginPath();c.rect(left,y-r,right-left,r*2);c.clip();
    c.save();c.globalAlpha*=alpha*.52;c.drawImage(laneArt,0,190,2048,390,left,y-r,right-left,r*2);c.restore();
    for(let xx=left+60;xx<right;xx+=120)detail(c,'arrow',xx,y,22,22,side===1?0:Math.PI,(.5+.16*Math.sin(age*5))*alpha);
    c.restore();
  }
  function ellipse(c, x, y, rx, ry) { c.beginPath(); c.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), 0, 0, TAU); }
  function polygon(c, points, fill, stroke, width = 1) {
    c.beginPath(); points.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath();
    c.fillStyle = fill; c.fill(); if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
  }
  function line(c, points, color, width) { c.beginPath(); points.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.strokeStyle = color; c.lineWidth = width; c.stroke(); }
  function paintedVortex(c,r,time,energy=0,color='#a55cff'){
    if(!livingReady())return false;
    c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
    // Color preserves the shield's gameplay meaning; texture and alpha stay intact.
    if(color==='#62e5ff')c.filter='hue-rotate(-95deg)';
    else if(color==='#ff5ebc')c.filter='hue-rotate(38deg)';
    const diameter=r*2.12,breath=1+Math.sin(time*2.1)*.018;
    c.save();c.rotate(time*.2+Math.sin(time*2.7)*energy*.035);c.scale(breath,breath);
    c.drawImage(vortex,-diameter/2,-diameter/2,diameter,diameter);c.restore();
    // A countercurrent is a second annular layer of the painted eddies. It slides
    // through the outer flow instead of rotating the entire portal like a wheel.
    c.save();c.beginPath();c.arc(0,0,r*.76,0,TAU);c.arc(0,0,r*.38,0,TAU,true);c.clip('evenodd');
    c.globalAlpha*=.28+energy*.18;c.rotate(-time*.32+Math.sin(time*2.1)*energy*.06);
    c.drawImage(vortex,-diameter/2,-diameter/2,diameter,diameter);c.restore();
    c.restore();return true;
  }
  function irisPose(c,xx,yy,diameter,time,openness=0,hit=false){
    if(!livingReady())return;
    // Breathing is a slow 0→1→0 cycle; an attack dilates smoothly toward frame 2.
    // Frame 3 supplies a distinct return stroke instead of reversing a static ring.
    const phase=(time*.36)%1,breath=(1-Math.cos(phase*TAU))*.5;
    const pose=openness>.01?Math.min(2,breath*.8+(2-breath*.8)*openness):phase<.5?breath:3+(1-breath);
    const base=Math.floor(pose)%4,next=(base+1)%4,blend=pose-Math.floor(pose);
    c.save();c.translate(xx,yy);c.rotate(Math.sin(time*.85)*.018);
    if(hit)c.filter='brightness(1.5)';
    c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
    const draw=(frame)=>c.drawImage(iris,(frame%2)*627,Math.floor(frame/2)*627,627,627,-diameter/2,-diameter/2,diameter,diameter);
    draw(base);if(blend>.001){c.save();c.globalAlpha*=blend;draw(next);c.restore();}
    c.restore();
  }
  function portal(c,p,age,scale=1,color='#a55cff',paired=false){
    if(scale<=0)return;
    c.save();c.translate(p.x,p.y);c.scale(scale,scale*(p.flat||.8));
    paintedVortex(c,p.r,age,p.energy||0,color);
    if(paired)detail(c,color==='#62e5ff'?'return':'arrow',Math.cos(p.angle||0)*(p.r+16),Math.sin(p.angle||0)*(p.r+16),23,23,p.angle||0);
    c.restore();
  }
  function bezier(a, b, c, d, t) { const u = 1 - t; return { x: u*u*u*a.x + 3*u*u*t*b.x + 3*u*t*t*c.x + t*t*t*d.x, y: u*u*u*a.y + 3*u*u*t*b.y + 3*u*t*t*c.y + t*t*t*d.y }; }
  function arm(c,a,b,cc,d,width=12,portion=1,pulse=0,head=true,taper=.86){
    const points=[],distance=[0];
    for(let i=0;i<=40;i++){const p=bezier(a,b,cc,d,i/40*portion);points.push(p);if(i)distance.push(distance[i-1]+Math.hypot(p.x-points[i-1].x,p.y-points[i-1].y));}
    const length=distance[40],thickness=t=>width*(1-taper*Math.pow(clamp(t),.8)),joints=[];
    for(let along=0,n=0;along<=length&&n<100;n++){
      let j=1;while(j<40&&distance[j]<along)j++;
      const t=(along-distance[j-1])/Math.max(.001,distance[j]-distance[j-1]),p=points[j-1],q=points[j],w=thickness(along/Math.max(1,length));
      joints.push({x:p.x+(q.x-p.x)*t,y:p.y+(q.y-p.y)*t,w,angle:Math.atan2(q.y-p.y,q.x-p.x),along});along+=Math.max(2,w*.59);
    }
    // Painted ribbed connectors overlap behind the armor; no generated spine.
    for(const p of joints)detail(c,'cable',p.x,p.y,p.w*1.05,p.w*.92,p.angle);
    for(const p of joints){sprite(c,'plate',p.x,p.y,p.w*1.55,p.w,p.angle);
      if(pulse)detail(c,'charge',p.x,p.y,p.w*.28,p.w*.28,0,.12+.24*Math.pow(Math.max(0,Math.sin(p.along*.065-pulse*9)),6));}
    const p=points[40],q=points[39],tipWidth=thickness(1);
    if(head)sprite(c,'claw',p.x,p.y,tipWidth*2.3,tipWidth*1.7,Math.atan2(p.y-q.y,p.x-q.x));
  }
  // Every visible wisp is a painted sprite. Geometry below only positions artwork.
  function flow(c,p,age,r,strength=1,outward=false){
    if(strength<=0)return;
    for(let i=0;i<7;i++){
      const phase=(age*.85+i/7)%1,t=outward?phase:1-phase,a=i*2.399+age*(outward?-.45:.6),rr=r*(.18+t*1.1);
      const width=Math.min(110,r*(.2+.22*t));
      detail(c,'wisp',p.x+Math.cos(a)*rr,p.y+Math.sin(a)*rr*.84,width,width*.6,a+(outward?0:Math.PI),Math.sin(phase*Math.PI)*strength*.65);
    }
  }
  function ripple(c,p,age,r,duration=.55){
    if(age<0||age>duration)return;const t=age/duration;
    const diameter=Math.min(740,r*(.7+1.7*t));
    imageAt(c,shock,p.x,p.y,diameter,diameter*.72,age*.12,(1-t)*.65);
  }
  function core(c,m,hit=false){
    c.save();if(hit)c.filter='brightness(1.55)';sprite(c,'ring',m.x,m.y,94,94);c.restore();
    const a=m.action,active=a&&(a.kind==='tips'||a.kind==='train'),open=active?Math.min(smooth((a.age-.12)/.48),smooth((a.duration-a.age)/.55)):a?.kind==='shield'?.55:0;
    irisPose(c,m.x,m.y,64,m.time,open,hit);
    c.save();c.translate(m.x,m.y);ellipse(c,0,0,open?13:8,open?13:8);c.clip();paintedVortex(c,open?21:14,m.time,open);c.restore();
    for(let i=0;i<8;i++){
      const angle=-Math.PI/2+i*TAU/8,t=Math.pow(Math.max(0,Math.sin(m.time*2.3-i*.55)),8),rr=34+t*1.8;
      sprite(c,'plate',m.x+Math.cos(angle)*rr,m.y+Math.sin(angle)*rr,9,5+t*1.2,angle);
    }
  }
  function actor(c, e) {
    const q=HimikoKrakenBattle.record(e),m = q.model, a = m.action,s=q.transition;
    if(e.identityStage===3)return;
    if(s?.next===3){inversion(c,e,m,s);return;}
    c.save();
    const front=[];
    for (let id = 0; id < 8; id++) {
      const present=m.members().includes(id),breaking=s&&(s.next===2?[3,4,7]:[0,1,5]).includes(id);
      if(!present)continue;
      c.save();
      if(breaking){const fall=clamp(s.age/1.2);c.globalAlpha=1-fall;c.translate(Math.cos(id)*fall*55,fall*75);}
      const angle = -Math.PI / 2 + id * TAU / 8, socket = m.socket(id), wiggle = Math.sin(m.time * 1.5 + id * 1.9);
      const remote = a?.kind === 'tips' && a.tips.find(t => t.member === id), train = a?.kind === 'train' && a.lanes.some(l=>l.member===id);
      const normal = { x: m.x + Math.cos(angle+.25) * (121 + wiggle * 10), y: m.y + Math.sin(angle+.25) * (110 + wiggle * 10) };
      const b = { x: m.x + Math.cos(angle - .34) * 103, y: m.y + Math.sin(angle - .34) * 103 };
      const cc = { x: normal.x + Math.cos(angle + 1.7) * 43, y: normal.y + Math.sin(angle + 1.7) * 43 };
      if(remote||train){
        const delay=remote?(remote.fireAt-a.firstFire)*.45:0,age=a.age-delay;
        const coil=smooth(age/.38),insert=smooth((age-.3)/.5),release=smooth((a.age-(a.duration-.55))/.55),hold=1-release;
        // A broad hook crosses the FRONT of the rim before its tip plunges into the void.
        const contact={x:m.x+Math.cos(angle)*8,y:m.y+Math.sin(angle)*8};
        const end={x:normal.x+(contact.x-normal.x)*insert*hold,y:normal.y+(contact.y-normal.y)*insert*hold};
        const control={x:m.x+Math.cos(angle+.85)*(125-35*insert)*hold+(normal.x-m.x)*release,y:m.y+Math.sin(angle+.85)*(125-35*insert)*hold+(normal.y-m.y)*release};
        b.x+=Math.cos(angle-.9)*24*coil*hold;b.y+=Math.sin(angle-.9)*24*coil*hold;
        front.push({socket,b,control,end,insert:insert*hold,age,id});
      }else arm(c,socket,b,cc,normal,29,1,0,true);
      c.restore();
    }
    core(c, m, e.hit > 0);
    for(const p of front){
      arm(c,p.socket,p.b,p.control,p.end,30,1,p.insert>.8?a.age:0,p.insert<.98);
      if(p.insert>.7){
        // Only the last few pixels are submerged. The front loop remains above the shell.
        const angle=Math.atan2(p.end.y-m.y,p.end.x-m.x);
        c.save();c.translate(p.end.x,p.end.y);c.rotate(angle);c.scale(.55,1);paintedVortex(c,9,a.age,1);c.restore();
        ripple(c,p.end,p.age-.65,17);flow(c,p.end,a.age,21,.65);
      }
    }
    if(front.length)flow(c,m,a.age,34,Math.max(...front.map(p=>p.insert))*.55);
    if(m.stage>1)for(const id of [3,4,7]){const p=m.socket(id);detail(c,'socket',p.x,p.y,21,21,id*.7);detail(c,'scar',p.x,p.y,12,12,id*.7,.6);}
    c.restore();
  }
  function inversion(c,e,m,s){
    const age=s.age;if(age>4.65)return;
    const strain=smooth((age-.65)/.9),swallow=smooth((age-1.6)/2),collapse=smooth((age-3.55)/.6);
    const center={x:m.x,y:m.y},gripping=[];
    c.save();
    // The remaining two limbs grip the aperture and pull its inner edge outward.
    for(const id of m.members()){
      const a=-Math.PI/2+id*TAU/8,root=m.socket(id),lost=![2,6].includes(id);
      c.save();if(lost){const fall=smooth(age/.85);c.globalAlpha*=1-fall;c.translate(Math.cos(a)*fall*65,fall*100);}
      const end={x:m.x+Math.cos(a)*(125*(1-strain)+23*strain)*(1-swallow),y:m.y+Math.sin(a)*96*(1-strain)+15*strain};
      const b={x:m.x+Math.cos(a)*(160-100*swallow),y:m.y-70-50*strain};
      const cc={x:m.x+Math.cos(a)*(120-95*swallow),y:m.y+90*strain};
      if(lost){arm(c,root,b,cc,end,32,1,age,true);}else{
        root.x=m.x+(root.x-m.x)*(1-swallow);root.y=m.y+(root.y-m.y)*(1-swallow);
        gripping.push({root,b,cc,end});
      }c.restore();
    }
    const r=(29+strain*16+Math.sin(swallow*Math.PI)*22)*(1-collapse);
    portal(c,{...center,r:Math.max(1,r),flat:1,energy:strain},age,1-collapse,'#daaeff');
    if(age<3.5){c.save();c.globalAlpha*=1-swallow;irisPose(c,m.x,m.y,64*(1-swallow*.7),age,strain);c.restore();}
    // Eight separate shell sectors peel toward the viewer, hinge over, then spiral inward.
    // The center stays anchored; this is not a global shrink or a mirrored sprite.
    for(let i=0;i<8;i++){
      const a=i*TAU/8,fold=smooth((age-1.45-i*.065)/1.7),pull=smooth((fold-.32)/.68);
      if(pull>=1)continue;
      c.save();c.translate(m.x,m.y);c.rotate(a+pull*.85);
      c.translate(Math.sin(fold*Math.PI)*24-pull*40,0);
      c.scale(1-pull*.86,Math.max(.08,Math.abs(Math.cos(fold*Math.PI)))*(1-pull*.7));
      c.beginPath();c.moveTo(0,0);c.arc(0,0,60,-TAU/16,TAU/16);c.closePath();c.clip();
      if(fold>.5)c.filter='brightness(1.5) saturate(.6)';sprite(c,'ring',0,0,94,94,-a);c.restore();
    }
    // The grips cross above the shell, then follow its sectors into the aperture.
    c.save();c.globalAlpha*=1-smooth((age-3.15)/.45);
    for(const p of gripping)arm(c,p.root,p.b,p.cc,p.end,32*(1-swallow*.65),1,age,true);
    c.restore();
    if(strain>.1)flow(c,center,age,55+strain*32,(1-collapse)*strain);
    ripple(c,center,age-3.62,80,.65);
    if(age>3.7){const t=clamp((age-3.7)/.65);detail(c,'flare',m.x,m.y,140*(1-t),30*(1-t),0,Math.sin(t*Math.PI));}
    c.restore();
  }
  function tip(c, t, a, m) {
    const born=a.age-.7-(t.fireAt-a.firstFire)*.45,appear=Math.min(smooth(born/.28),smooth((a.duration-a.age)/.45));
    const aimBlend=smooth((a.age-(t.fireAt-a.aimLead))/.22),delta=t.locked?Math.atan2(Math.sin(t.angle+Math.PI/2),Math.cos(t.angle+Math.PI/2)):0;
    const angle=-Math.PI/2+delta*aimBlend,dir={x:Math.cos(angle),y:Math.sin(angle)};
    const mouth={x:t.x-dir.x*25,y:t.y-dir.y*25,r:25,flat:.8,energy:Math.max(0,1-born)};
    portal(c,mouth,m.time,appear,'#a55cff');
    if (!appear) return;
    const rise=smooth((born-.08)/.32),shotAge=t.shots?a.age-(t.fireAt+(t.shots-1)*a.cadence):10,recoil=shotAge<.18?Math.sin(clamp(shotAge/.18)*Math.PI)*5:0;
    const tip={x:mouth.x+dir.x*(25*rise-recoil),y:mouth.y+dir.y*(25*rise-recoil)};
    arm(c,mouth,{x:mouth.x-dir.y*18,y:mouth.y+dir.x*18},{x:tip.x-dir.x*12,y:tip.y-dir.y*12},tip,24*appear,1,a.age,false,.7);
    sprite(c,'muzzle',tip.x-dir.x*7,tip.y-dir.y*7,25*rise,18*rise,angle);
    flow(c,mouth,m.time,24,appear*.7,true);ripple(c,mouth,born,30);
    ripple(c,t,shotAge,13,.18);
    detail(c,'charge',t.x,t.y,11,11,0,t.shots?.9:.65);
    if (t.locked && !t.shots) {
      for(let d=22;d<96;d+=23)detail(c,'arrow',t.x+Math.cos(t.angle)*d,t.y+Math.sin(t.angle)*d,9,9,t.angle,.55);
    }
  }
  function floorClip(c) {
    const points = globalThis.HimikoTraining?.active?.() ? HimikoTraining.floorPolygon() : HimikoLivingRoom.floorPolygon();
    c.beginPath(); points.forEach(([xx,yy],i)=>i?c.lineTo(xx,yy):c.moveTo(xx,yy)); c.closePath(); c.clip();
  }
  function train(c,m,a,lane){
    const segment=m.trainSegment(a.age,lane);a={...a,...lane};
    const b=m.bounds,origin=a.side===1?b.left:b.right,fade=Math.min(smooth((a.age-.65)/.5),smooth((a.duration-a.age)/.4));
    const mouth={x:0,y:0,r:a.r*1.12,flat:1,energy:segment?.motion==='advance'?1:.4};
    c.save();c.translate(origin,a.y);c.scale(.36,1);portal(c,mouth,m.time,fade,'#ac77ef');c.restore();
    c.save();floorClip(c);
    if(a.age<a.warning)warningLane(c,b.left,b.right,a.y,a.r,a.age,a.side);
    if(segment){
      const s=segment,width=a.r*1.85,angle=a.side===1?0:Math.PI,total=b.right-b.left-18,length=Math.abs(s.head-origin),thick=d=>width*(.13+.87*Math.pow(clamp(d/total),.72));
      warningLane(c,s.left,s.right,a.y,a.r,a.age,a.side,.45);
      c.save();c.beginPath();c.rect(s.left,a.y-a.r,Math.max(.1,s.right-s.left),a.r*2);c.clip();
      const joints=[];for(let distance=6;distance<length+width;){const w=thick(distance);joints.push({x:s.head-a.side*distance,w});distance+=Math.max(7,w*.59);}
      for(const p of joints)detail(c,'cable',p.x,a.y,p.w*1.05,p.w*.92,angle);
      for(const p of joints)sprite(c,'plate',p.x,a.y,p.w*1.55,p.w,angle);
      sprite(c,'claw',s.head-a.side*10,a.y,26,21,angle);c.restore();
      flow(c,{x:origin,y:a.y},m.time,a.r,.8,s.motion!=='retract');
      ripple(c,{x:origin,y:a.y},a.age-a.warning,a.r,.45);ripple(c,{x:origin,y:a.y},a.age-a.warning-a.travel-a.hold,a.r,.45);
    }
    c.restore();
    c.save();c.translate(origin,a.y);c.scale(.36,1);c.beginPath();c.rect(a.side===1?-a.r*1.3:0,-a.r*1.3,a.r*1.3,a.r*2.6);c.clip();portal(c,mouth,m.time,fade,'#ac77ef');c.restore();
  }
  function ground(c, e) {
    const m=HimikoKrakenBattle.record(e).model,a=m.action;
    detail(c,'shadow',e.x,e.y+57,148,30,0,.7);
    if(!a)return;
    if(a.kind==='tips')for(const t of a.tips)tip(c,t,a,m);
    if(a.kind==='train')for(const lane of a.lanes)train(c,m,a,lane);
    if(a.kind==='shield') {
      const fade=Math.min(clamp(a.age/.6),clamp((a.duration-a.age)/.5));
      const dx=a.exit.x-a.entry.x,dy=a.exit.y-a.entry.y,angle=Math.atan2(dy,dx),length=Math.hypot(dx,dy);
      for(let d=40;d<length-35;d+=45)detail(c,'wisp',a.entry.x+dx*d/length,a.entry.y+dy*d/length,18,8,angle,a.pulse>0?.65:.16);
      portal(c,{...a.entry,flat:1},m.time,fade,'#ff5ebc',true);portal(c,{...a.exit,flat:1},m.time,fade,'#62e5ff',true);
      detail(c,'return',a.exit.x,a.exit.y+48,26,22,0,fade);
    }
  }
  const detailed=drawDetailedVirus,has=hasDetailedVirus;
  drawDetailedVirus=function(e){if(HimikoKrakenBattle.handles(e)){actor(x,e);return;}return detailed(e);};
  hasDetailedVirus=function(e){return HimikoKrakenBattle.handles(e)||has(e);};
  if(globalThis.HimikoEnemyArt)globalThis.HimikoEnemyArt=Object.freeze({...HimikoEnemyArt,willDraw:hasDetailedVirus});
  const grounding=drawEnemyGrounding;drawEnemyGrounding=function(e){if(!HimikoKrakenBattle.handles(e))return grounding(e);};
  let roomCapture=null;
  function abyssField(c){
    for(let xx=-600;xx<1560;xx+=600)for(let yy=-700;yy<1000;yy+=600)imageAt(c,abyss,xx+300,yy+300,602,602);
  }
  function islandPath(c,points){
    points.forEach(([xx,yy],i)=>i?c.lineTo(xx,yy):c.moveTo(xx,yy));c.closePath();
  }
  function captureRoom(c,s){
    const mat=c.getTransform?.();
    if(!mat||![mat.a,mat.b,mat.c,mat.d,mat.e,mat.f].every(Number.isFinite))return false;
    const det=mat.a*mat.d-mat.b*mat.c;if(Math.abs(det)<1e-8)return false;
    if(roomCapture?.scene!==s){
      const canvas=document.createElement('canvas'),density=Math.min(2,Math.max(1,C.width/W));
      canvas.width=W*density;canvas.height=H*density;
      const points=globalThis.HimikoTraining?.active?.()?HimikoTraining.floorPolygon():HimikoLivingRoom.islandPolygon();
      roomCapture={scene:s,canvas,density,points};
    }
    const {canvas,density:d}=roomCapture,ctx=canvas.getContext('2d');
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);
    // Capture only the room, before actors/HUD, and remove the active camera.
    ctx.setTransform(d*mat.d/det,-d*mat.b/det,-d*mat.c/det,d*mat.a/det,d*(mat.c*mat.f-mat.d*mat.e)/det,d*(mat.b*mat.e-mat.a*mat.f)/det);
    ctx.drawImage(C,0,0);return true;
  }
  function drawRoom(c,paintRoom){
    const f=scene();
    if(!f){roomCapture=null;if(!HimikoKrakenColossus.active())return false;abyssField(c);return true;}
    const s=f.s,age=s.defeat?HimikoKrakenColossusModel.defeatFrame(s.age).roomAge:s.age;
    const frame=HimikoKrakenColossusModel.transitionFrame(age,{x:s.px,y:s.py});
    if(frame.pitch===0||roomCapture?.scene!==s){
      paintRoom();const captured=captureRoom(c,s);
      if(frame.pitch===0||!captured)return true;
    }
    const {canvas,points}=roomCapture;
    abyssField(c);
    // The surrounding room recedes while the original island tilts edge-on.
    c.save();c.globalAlpha*=frame.backgroundAlpha;c.beginPath();c.rect(0,0,W,H);islandPath(c,points);c.clip('evenodd');
    c.drawImage(canvas,0,0,W,H);c.restore();
    if(frame.roomAlpha>0){
      c.save();c.globalAlpha*=frame.roomAlpha;c.translate(480,frame.floorY);c.scale(frame.scaleX,frame.scaleY);c.translate(-480,-470);
      c.beginPath();islandPath(c,points);c.clip();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(canvas,0,0,W,H);c.restore();
    }
    return true;
  }
  function platformArt(c,p,alpha=1,lift=1){
    if(!platforms.complete||!platforms.naturalWidth||alpha<=0)return;
    const ground=p.w>300,f=ground?[16,182,1908,269]:[534,520,874,260],count=ground?2:1,width=p.w/count+(ground?10:0),height=width*f[3]/f[2];
    c.save();c.globalAlpha*=alpha;c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
    // Thickness unfolds from the flattening slab, then settles at its collider.
    c.translate(0,p.y-3);c.scale(1,.22+.78*lift);
    for(let i=0;i<count;i++)c.drawImage(platforms,...f,p.x+i*p.w/count,0,width,height);
    c.restore();
  }
  function scenePlatform(c,i,frame){
    const p=HimikoKrakenColossusModel.platforms[i];
    if(!frame){platformArt(c,p);return;}
    const reveal=i===0?frame.ground:frame.ledges[i-1],cx=p.x+p.w/2;
    const fromX=480+(cx-480)*frame.scaleX,fromY=frame.floorY+((i===3?225:365)-470)*frame.scaleY;
    const xx=i===0?p.x:fromX+(cx-fromX)*reveal-p.w/2,yy=i===0?frame.floorY:fromY+(p.y-fromY)*reveal;
    platformArt(c,{...p,x:xx,y:yy},reveal,reveal);
    if(i&&reveal>0&&reveal<1)detail(c,'dust',xx+p.w/2,yy+12,140,45,0,Math.sin(reveal*Math.PI)*.45);
  }
  function stationFrame(age){
    const anchor=HimikoLivingRoom.stationAnchor();
    const projected=HimikoKrakenColossusModel.transitionFrame(age,{x:anchor.x,y:anchor.y-32}).player;
    return {x:projected.x,y:projected.y+32};
  }
  function colossal(c,e,weight=1,emerge=1){
    const q=HimikoKrakenColossus.record(e),transition=HimikoKrakenBattle.record(e).transition,m=transition?null:q?.model,time=transition?transition.age:(m?.time||0)+(q?.artTime||0);
    const death=transition?.defeat?HimikoKrakenColossusModel.defeatFrame(time):null;
    const artTime=death?transition.artTime+death.motionTime:time;
    const frame=transition?HimikoKrakenColossusModel.transitionFrame(death?death.roomAge:time,{x:transition.px,y:transition.py}):null;
    c.save();c.globalAlpha=weight;
    if(death){
      c.save();c.globalAlpha*=death.portalAlpha;
      portal(c,{x:480,y:145,r:350,flat:.67,energy:death.rupture},artTime+death.pull*1.3,death.portalScale,'#cfa0f5');
      flow(c,{x:480,y:145},artTime,330,death.rupture*(1-death.close));c.restore();
    }else if(transition){
      const opening=smooth((time-3.82)/1.53),travel=smooth((time-3.82)/1.23);
      const p={x:transition.x+(480-transition.x)*travel,y:transition.y+(145-transition.y)*travel,r:350,flat:1-.33*travel};
      portal(c,p,time,opening,'#cfa0f5');flow(c,p,time,330,opening*.8,true);
      ripple(c,p,time-5.22,365,1.4);
    }
    // Dedicated 1672px painting viewed in depth, at <= native resolution in Full HD.
    // Torso and its two socket anchors share exactly the same transform.
    const sceneWidth=1098,sceneHeight=sceneWidth*940/1672,sceneLeft=-69,sceneTop=-117;
    const lastAction=death?transition.action:m?.action;
    const impacts=(lastAction?.strikes||[]).map(s=>lastAction.age+(death?time:0)-s.at).filter(t=>t>=0&&t<.7);
    const recoil=impacts.reduce((v,t)=>v+Math.sin(t*17)*Math.exp(-t*5)*4,0);
    const growth=death?death.growth:.76+.24*emerge;
    const offsetY=death?death.offsetY+recoil:80*(1-emerge)+recoil,offsetX=death?.offsetX||0;
    const turn=death?.turn||0,squash=death?.squash||1;
    c.save();if(death)c.globalAlpha*=death.bodyAlpha;
    c.translate(480+offsetX,150+offsetY);c.rotate(turn);c.scale(growth*squash,growth);c.translate(-480,-150);
    if(backdrop.complete&&backdrop.naturalWidth){
      if(!death&&emerge<1){ellipse(c,480,145,760*smooth(emerge),530*smooth(emerge));c.clip();}
      c.save();
      if(emerge<1)c.filter=`brightness(${.3+.7*emerge})`;
      c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
      if(death){
        // Keep the last combat silhouette intact, then dissolve only its outer haze.
        c.save();c.globalAlpha*=1-death.edge;c.drawImage(backdrop,sceneLeft,sceneTop,sceneWidth,sceneHeight);c.restore();
        c.globalAlpha*=death.edge;c.drawImage(featheredBackdrop(),sceneLeft,sceneTop,sceneWidth,sceneHeight);
      }else c.drawImage(backdrop,sceneLeft,sceneTop,sceneWidth,sceneHeight);
      c.restore();
      // Hand-painted smoke hides the rectangular painting boundary.
      c.save();c.filter='brightness(.18) saturate(.6)';
      c.globalAlpha*=death?1-death.edge:1;
      if(!death||death.edge<1){
        for(let yy=sceneTop;yy<sceneTop+sceneHeight;yy+=90)for(const xx of [sceneLeft,sceneLeft+sceneWidth])detail(c,'dust',xx,yy,180,170,yy*.004,.9);
        for(let xx=sceneLeft;xx<sceneLeft+sceneWidth;xx+=100)detail(c,'dust',xx,sceneTop+sceneHeight-25,185,150,xx*.004,.95);
      }
      c.restore();
      const apertureY=sceneTop+sceneHeight*.37,attack=lastAction;
      const attackFeed=attack?.targets?Math.min(smooth(attack.age/.7),smooth((attack.duration-attack.age)/.6)):0;
      const feeding=death?attackFeed+(1-attackFeed)*death.rupture:attackFeed;
      irisPose(c,480,apertureY,220,artTime,feeding,e.hit>0);
      c.save();ellipse(c,480,apertureY,35+14*feeding,35+14*feeding);c.clip();c.translate(480,apertureY);paintedVortex(c,57+21*feeding,artTime,feeding);c.restore();
    }else portal(c,{x:480,y:115,r:190,flat:1},time,emerge,'#9e65d2');
    c.restore();
    if(transition&&!death){
      // The shock front precedes the final settle, then leaves the arena readable.
      ripple(c,{x:480,y:390},time-6.3,400,1.05);
      if(time>6.3&&time<7.2){const t=(time-6.3)/.9;c.save();c.globalAlpha*=1-t;
        for(let i=0;i<18;i++){const a=i*2.399,rr=160+t*400;detail(c,i%3?'debris':'spark',480+Math.cos(a)*rr,300+Math.sin(a)*rr*.5,18+12*(1-t),18+12*(1-t),a+t*2);}c.restore();}
    }
    // Raised ledges are behind the upright furniture; reaching arms pass in front.
    for(let i=1;i<HimikoKrakenColossusModel.platforms.length;i++)scenePlatform(c,i,frame);
    if(!globalThis.HimikoTraining?.active?.())HimikoLivingRoom.drawStationAt(stationFrame(death?death.roomAge:transition?time:8),(transition?.roomTime??q?.roomTime??0)+time);
    const hands=death?transition.hands:m?.hands||[{x:95,y:451,r:48},{x:865,y:451,r:48}];
    if(emerge>.25)for(const [i,h]of hands.entries()){
      const reach=smooth((emerge-(.25+i*.08))/(.75-i*.08));if(reach<.015)continue;
      const socketX=sceneLeft+sceneWidth*(i?.783:.216),socketY=sceneTop+sceneHeight*.457;
      const sx=(socketX-480)*growth*squash,sy=(socketY-150)*growth;
      const start={x:480+offsetX+sx*Math.cos(turn)-sy*Math.sin(turn),y:150+sx*Math.sin(turn)+sy*Math.cos(turn)+offsetY};
      const fall=death?.fall[i]||0,pull=death?.handPull[i]||0,side=i?1:-1;
      const release=death?Math.sin(Math.PI*pull):0;
      const hand={x:h.x+side*40*fall+side*18*release,y:h.y+(478-h.y)*fall-12*Math.sin(fall*Math.PI)};
      const end={x:start.x+(hand.x-start.x)*reach*(1-pull),y:start.y+(hand.y-35-start.y)*reach*(1-pull)};
      const limbScale=death?Math.max(.025,1-pull*.975):growth;
      c.save();c.globalAlpha*=reach*(death?1-smooth((pull-.88)/.12):1);
      const breath=Math.sin(artTime*1.8+i*2)*12;
      const lag=death?Math.sin(time*2.2-i*.9)*fall*(1-pull)*13:0;
      arm(c,start,{x:start.x+(side*145+breath)*growth+lag,y:start.y+75*limbScale+fall*95*(1-pull)},
        {x:end.x+(side*110-breath)*limbScale-lag,y:end.y-100*limbScale+fall*48*(1-pull)},end,
        117*reach*Math.sqrt(growth*limbScale),1,artTime*.3,false,.76);
      if(e.hit>0)c.filter='brightness(1.5)';
      sprite(c,'claw',end.x,end.y+30*reach*limbScale,120*reach*limbScale,101*reach*limbScale,Math.PI/2+side*(fall*.32+release*.55));
      const resting=lastAction?.strikes?.some(s=>s.hand===i&&lastAction.age>s.at+.12&&lastAction.age<s.at+.8);
      const restFade=death?1-smooth(time/1.2):1;
      detail(c,'scar',end.x,end.y+25*reach*limbScale,35*reach*limbScale,39*reach*limbScale,Math.PI/2,resting?.48+.42*restFade:.48);
      if(resting)detail(c,'charge',end.x,end.y+25*reach,43*reach,43*reach,0,(.2+.12*Math.sin(artTime*8))*restFade);
      c.restore();
    }
    scenePlatform(c,0,frame);
    if(death){
      for(let i=0;i<2;i++){
        const local=time-(i?2.7:2.05),h=hands[i],alpha=smooth(local/.16)*(1-smooth(local/1.2));
        if(alpha>0){detail(c,'impact',h.x+(i?40:-40),490,115,65,0,alpha*.5);detail(c,'dust',h.x+(i?40:-40),493,160+local*45,55+local*12,0,alpha*.65);}
      }
      // Pieces of the painted armour tear out, orbit the wound and disappear into it.
      for(let i=0;i<22;i++){
        const t=clamp((time-1.75-i*.085)/5.15),radius=(115+(i%4)*49)*(.8+.2*Math.sin(Math.PI*t))*(1-smooth((t-.28)/.72)),a=i*2.399+t*t*4;
        const size=(14+(i%4)*7)*(1-.7*smooth(t));
        detail(c,i%3?'debris':'spark',480+Math.cos(a)*radius,135+Math.sin(a)*radius*.66,size,size,a+t*2,Math.sin(Math.PI*t)*.8);
      }
      detail(c,'scar',480,112,160*(1-death.pull),160*(1-death.pull),artTime*.2,death.rupture*(1-death.close));
      detail(c,'flare',480,112,200*(1-death.pull),200*(1-death.pull),0,death.rupture*(.5+.12*Math.sin(time*3.5))*(1-death.close));
      ripple(c,{x:480,y:145},time-8.1,300,.4);
      if(death.aftermath>0)detail(c,'wisp',480,145,90,150,0,death.aftermath*.35);
    }
    if(frame){
      detail(c,'shadow',frame.player.x,frame.player.y+33,48,12,0,frame.pitch*.4);
      const landing=(time-6.32)/.65;
      if(!death&&landing>0&&landing<1)detail(c,'dust',frame.player.x,499,45+landing*45,20,0,Math.sin(landing*Math.PI)*.45);
    }
    const a=m?.action;
    if(a?.strikes)for(const s of a.strikes){
      if(a.age>=s.at){
        const t=(a.age-s.at)/.65;if(t<1){detail(c,'impact',s.x,475,95+45*t,85+40*t,0,1-t);detail(c,'dust',s.x,494,130+45*t,45+30*t,0,1-t);}continue;
      }
      c.save();c.translate(s.x,110);c.rotate(Math.PI/2);warningLane(c,0,390,0,s.r,a.age);c.restore();
      detail(c,'arrow',s.x,480,32,32,Math.PI/2,.9);
    }
    if(a?.targets)for(const xx of a.targets)detail(c,'target',xx,495,195,30,0,.7+.15*Math.sin(a.age*5));
    for(const w of m?.waves||[]){
      c.save();c.translate(w.x,w.y);c.scale(Math.sign(w.vx),1);detail(c,'wave',0,-1,57,48,0,.9);c.restore();
    }
    for(const b of m?.blasts||[]){
      const t=clamp(b.age/.55);
      detail(c,'impact',b.x,b.y,b.r*(1.2+t*.65),b.r*(1.2+t*.65),0,1-t);
      detail(c,'dust',b.x,b.y,b.r*(1.3+t*.5),b.r*(1.3+t*.5),t*.3,(1-t)*.6);
      ripple(c,b,b.age,b.r,.55);
    }
    c.restore();
  }
  const scene=()=>{const e=HimikoKrakenBattle.currentTransition();return e&&HimikoKrakenBattle.record(e).transition.next===3?{e,s:HimikoKrakenBattle.record(e).transition}:null;};
  const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
  function view(){const f=scene();return HimikoKrakenColossus.active()?1:f?HimikoKrakenColossusModel.transitionFrame(f.s.defeat?HimikoKrakenColossusModel.defeatFrame(f.s.age).roomAge:f.s.age).turn:0;}
  const camera=HimikoCamera;
  globalThis.HimikoCamera=Object.freeze({...camera,frame(shake=0,now){
    const f=camera.frame(shake,scene()?.s.age??now),v=view();if(!v)return f;
    const enabled=globalThis.HimikoSettings?.get?.().cinematicCamera!==false;
    return {...f,zoom:f.zoom+(.72-f.zoom)*v,focusX:f.focusX*(1-v),focusY:f.focusY*(1-v),roll:enabled?Math.sin(v*Math.PI)**2*.07:0,cinematic:'kraken-colossus'};
  },apply(c,f){if(!f?.roll)return camera.apply(c,f);c.translate(W/2+f.shakeX,H/2+f.shakeY);c.rotate(f.roll);c.scale(f.zoom,f.zoom);c.translate(-W/2-f.focusX,-H/2-f.focusY);return f;}});
  const display=HimikoDisplay;
  function unproject(p,f){const dx=p.x-W/2-f.shakeX,dy=p.y-H/2-f.shakeY,a=-(f.roll||0);return{x:(dx*Math.cos(a)-dy*Math.sin(a))/f.zoom+W/2+f.focusX,y:(dx*Math.sin(a)+dy*Math.cos(a))/f.zoom+H/2+f.focusY};}
  globalThis.HimikoDisplay=Object.freeze({...display,clientToWorld(...args){const p=display.clientToWorld(...args);return view()?unproject(p,HimikoCamera.frame(screenShake)):p;}});
  const baseBullet=drawBullet;drawBullet=function(b){
    if(!b.krakenOwner)return baseBullet(b);
    x.save();x.translate(b.x,b.y);x.rotate(Math.atan2(b.vy||0,b.vx||1));
    const r=b.r||5;
    x.save();x.globalAlpha=.3;polygon(x,[[-r*4,-r*.25],[-r,-r*.6],[r,0],[-r,r*.6],[-r*4,r*.25]],'#7951bb');x.restore();
    if(b.krakenBomb){
      ellipse(x,0,0,r,r);x.fillStyle='#0a0615';x.fill();x.strokeStyle='#b689e9';x.lineWidth=3;x.stroke();
      for(let i=0;i<3;i++){x.save();x.rotate(i*TAU/3+(b.life||0)*1.4);polygon(x,[[r*.4,-r*.5],[r*1.25,-r*.35],[r*1.1,r*.35],[r*.58,r*.17]],'#32213f','#d2b0ea',1.5);x.restore();}
      line(x,[[-r*.45,-r*.2],[0,-r*.42],[-r*.1,r*.1],[r*.46,r*.26]],'#edceff',2);
    }else polygon(x,[[r*1.4,0],[-r*.45,-r*.7],[-r,0],[-r*.45,r*.7]],'#c9a0f3','#f6e8ff',1);
    x.restore();
  };
  globalThis.HimikoKrakenArt=Object.freeze({ready,actor,ground,colossal,view,unproject,drawRoom,stationFrame,
    stationDetached:()=>!!scene()||HimikoKrakenColossus.active(),
    particle(c,p){
      if(p.vfx==='kraken-entry'){
        const t=1-clamp(p.life/.24);
        detail(c,'dust',p.x,p.y,24+t*48,18+t*32,0,(1-t)*.7);
        return true;
      }
      if(p.vfx==='kraken-debris'){
        detail(c,'debris',p.x,p.y,14+(p.size||2)*4,14+(p.size||2)*4,Math.atan2(p.vy,p.vx),clamp(p.life/(p.max||.48)));
        return true;
      }
      return false;
    },
    sigil(c,xx,yy,size,alpha=1){c.save();c.globalAlpha*=alpha;sprite(c,'ring',xx,yy,size*2,size*2);irisPose(c,xx,yy,size*1.35,0);c.restore();},
    guardFlash(c,e,flash){imageAt(c,shock,e.x,e.y,Math.min(140,(e.r||38)*2.4),Math.min(140,(e.r||38)*2.4),0,Math.min(.65,flash*2));},
    drawWorld(){
    const f=scene(),e=HimikoKrakenColossus.current();
    if(e){colossal(x,e);return;}
    if(f){colossal(x,f.e,1,f.s.defeat?1:HimikoKrakenColossusModel.transitionFrame(f.s.age).emerge);return;}
    for(const boss of HimikoKrakenBattle.all())ground(x,boss);
  }});
})();
