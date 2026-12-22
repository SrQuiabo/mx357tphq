(()=>{'use strict';
const root=document.currentScript?.src?new URL('../../assets/bosses/trojan/chess-v1/',document.currentScript.src).href:'assets/bosses/trojan/chess-v1/',horse=Array.from({length:16},(_,i)=>load('horse-'+i)),pieces=Array.from({length:12},(_,i)=>load('piece-'+i));
function load(n){const im=new Image();im.src=root+n+'.png';return im}const ready=im=>im.complete&&im.naturalWidth>0;
const floor=load('chess-floor-source'),corrupt=Array.from({length:16},(_,i)=>load('corrupt-'+i)),slime=Array.from({length:16},(_,i)=>load('slime-'+i));
function poly(ctx,points){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath()}
let floorCache=null;
function paintFloor(ctx){
 ctx.save();const outline=HimikoLivingRoom.floorPolygon().map(([x,y])=>({x,y}));poly(ctx,outline);ctx.clip();
 for(const t of HimikoTrojanChess.tiles){ctx.save();poly(ctx,t.corners);ctx.clip();const xs=t.corners.map(p=>p.x),ys=t.corners.map(p=>p.y),left=Math.min(...xs),top=Math.min(...ys),w=Math.max(...xs)-left,h=Math.max(...ys)-top;
 ctx.fillStyle=t.black?'#10121b':'#726e70';ctx.fillRect(left,top,w,h);
 // Reuse the generated stone surfaces, not a second conflicting painted grid.
 if(ready(floor)){ctx.globalAlpha=.8;ctx.drawImage(floor,t.black?531:408,217,70,38,left,top,w,h)}ctx.restore();
 ctx.strokeStyle='#94827166';ctx.lineWidth=.8;poly(ctx,t.corners);ctx.stroke();
 }ctx.restore();
}
function reveal(intro){const progress=Math.max(0,Math.min(1,(intro.elapsed-.35)/2.6));return{progress,radius:900*(progress*progress*(3-2*progress))}}
function drawFloor(ctx){if(!globalThis.HimikoTrojanChess?.present())return;const e=HimikoTrojanBattle.active()[0],intro=HimikoTrojanBattle.record(e).model.intro,{progress,radius}=reveal(intro);
 ctx.save();poly(ctx,HimikoLivingRoom.floorPolygon().map(([x,y])=>({x,y})));ctx.clip();ctx.save();ctx.beginPath();ctx.ellipse(480,270,radius,radius*.55,0,0,Math.PI*2);ctx.clip();
 if(!ready(floor))paintFloor(ctx);else{if(!floorCache){floorCache=document.createElement('canvas');floorCache.width=960;floorCache.height=540;paintFloor(floorCache.getContext('2d'))}ctx.drawImage(floorCache,0,0)}ctx.restore();
 if(progress>0&&progress<1){ctx.globalCompositeOperation='lighter';for(const [width,alpha] of [[22,.1],[9,.3],[2,.95]]){ctx.lineWidth=width;ctx.globalAlpha=alpha;ctx.strokeStyle='#ffe8b1';ctx.beginPath();ctx.ellipse(480,270,radius,radius*.55,0,0,Math.PI*2);ctx.stroke()}}ctx.restore();
}
function ring(ctx,x,y,r,color,alpha=1){ctx.save();ctx.globalAlpha*=alpha;ctx.strokeStyle=color;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(x,y,r,r*.55,0,0,Math.PI*2);ctx.stroke();ctx.restore()}
function frame(h){const t=h.age;return h.mode==='invocation'?5:h.mode==='walk'?(h.moving?[0,1,2,3][Math.floor(t*(h.corrupted?10:7))%4]:4):h.mode==='plant'?4+Math.min(3,Math.floor(t/1.1*4)):h.mode==='chargePrep'?8:h.mode==='charge'?9+Math.floor(t*10)%2:h.mode==='recover'?11:h.mode==='kickPrep'?12:h.mode==='kick'?13:h.mode==='overload'?14:h.mode==='death'?15:0}
function slimeFrame(h){return h.mode==='sludgeMelt'?12+Math.min(1,Math.floor(h.age/.8)):h.mode==='sludgeRest'?(h.moving?Math.floor(h.age*4)%4:0):h.mode==='sludgeWavePrep'?4+Math.min(1,Math.floor(h.age/.5)):h.mode==='sludgeWave'?6+Math.min(1,Math.floor(h.age/.25)):h.mode==='sludgeAreaPrep'?8+Math.min(1,Math.floor(h.age/.6)):h.mode==='sludgeSlam'?10+Math.min(1,Math.floor(h.age/.25)):h.mode==='death'?14+Math.min(1,Math.floor(h.age/.55)):0}
function sludgeGround(ctx,m){const s=m.sludge;if(m.stage!==3)return;ctx.save();poly(ctx,HimikoLivingRoom.floorPolygon().map(([x,y])=>({x,y})));ctx.clip();
 const c=s.casting;if(c){const p=1-c.time/c.max,r=c.type==='wave'?78:138;ctx.fillStyle='#8a325522';ctx.strokeStyle='#f2b77b';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(c.x,c.y,r,r*.55,0,0,Math.PI*2);ctx.fill();ctx.stroke();ring(ctx,c.x,c.y,Math.max(3,r*p),'#ffcf96',.7);}
 for(const a of s.hazards){if(a.age<0)continue;if(a.type==='wave'){ctx.strokeStyle='#181321';ctx.lineWidth=a.width*2;ctx.beginPath();ctx.ellipse(a.x,a.y,a.radius,a.radius*.55,0,0,Math.PI*2);ctx.stroke();ctx.strokeStyle='#b87196';ctx.lineWidth=3;ctx.stroke();for(let i=0;i<20;i++){const v=i*Math.PI/10+a.age*.12;ctx.fillStyle=i%2?'#503146':'#94716c';ctx.fillRect(a.x+Math.cos(v)*a.radius-2,a.y+Math.sin(v)*a.radius*.55-2,4,4)}}else{ctx.globalAlpha=Math.max(0,1-a.age/a.duration);ctx.fillStyle='#29192de0';ctx.beginPath();ctx.ellipse(a.x,a.y,a.radius,a.radius*.55,0,0,Math.PI*2);ctx.fill();ring(ctx,a.x,a.y,a.radius*(.65+a.age),'#bc799b',.8)}}ctx.restore();
}
function sprite(ctx,im,cx,cy,w,h,flip=1,alpha=1){if(!ready(im))return false;ctx.save();ctx.translate(cx,cy);ctx.scale(flip,1);ctx.globalAlpha*=alpha;ctx.drawImage(im,-w/2,-h,w,h);ctx.restore();return true}
function ground(ctx,m,fx=[],attackFx=[]){if(globalThis.HimikoTrojanVfx)return HimikoTrojanVfx.ground(ctx,m,fx,attackFx);ctx.save();for(const c of m.cells){if(c.state==='free')continue;const growing=c.state==='growing',safe=c.state==='safe';ctx.globalAlpha=safe?.12:growing?.1+.1*(1-c.timer/3):.12;ctx.fillStyle=safe?'#78c8ae':'#b66e28';const corners=c.corners||[{x:c.x-48,y:c.y-26},{x:c.x+48,y:c.y-26},{x:c.x+48,y:c.y+26},{x:c.x-48,y:c.y+26}];poly(ctx,corners);ctx.fill();ctx.globalAlpha=.75;ctx.strokeStyle=safe?'#78c8ae':growing?'#ffbd69':'#927756';ctx.lineWidth=1;poly(ctx,corners);ctx.stroke();if(growing){ctx.beginPath();ctx.moveTo(m.horse.x,m.horse.y);ctx.lineTo(c.x,c.y);ctx.stroke();ring(ctx,c.x,c.y,28*(c.timer/3)+6,'#ffbd69')}
 if(c.attack){const a=c.attack;ctx.strokeStyle='#ffc078';ctx.globalAlpha=.65;if(a.target){ring(ctx,a.target.x,a.target.y,44,'#ffbd69');ring(ctx,a.target.x,a.target.y,44*a.time/a.max,'#fff3ce')}else for(const v of a.angles){ctx.beginPath();ctx.moveTo(c.x,c.y);ctx.lineTo(c.x+Math.cos(v)*42,c.y+Math.sin(v)*42);ctx.stroke()}}}

 const h=m.horse;
 // Match the warning to the committed direction and full charge distance.
 if(h.mode==='chargePrep'){
  const progress=Math.max(0,Math.min(1,h.age/(h.corrupted?.95:1.15))),length=(h.corrupted?480:380)*.7;
  ctx.save();poly(ctx,HimikoLivingRoom.floorPolygon().map(([x,y])=>({x,y})));ctx.clip();ctx.translate(h.x,h.y);ctx.rotate(h.direction);
  ctx.globalAlpha=.14+progress*.12;ctx.fillStyle='#ff5e9c';ctx.fillRect(0,-30,length,60);
  ctx.globalAlpha=.65;ctx.strokeStyle='#ff86b5';ctx.lineWidth=2;ctx.setLineDash([10,7]);ctx.strokeRect(0,-30,length,60);ctx.setLineDash([]);
  ctx.globalAlpha=.25+progress*.55;ctx.fillStyle='#ffc4da';ctx.fillRect(0,-2,length*progress,4);
  for(let d=42;d<length;d+=48){ctx.beginPath();ctx.moveTo(d-8,-8);ctx.lineTo(d,0);ctx.lineTo(d-8,8);ctx.stroke()}
  ctx.restore();
 }
 if(h.mode==='kickPrep'&&h.aim){const progress=Math.max(0,Math.min(1,h.age/.85));ctx.globalAlpha=.12+progress*.16;ctx.fillStyle='#ff5e9c';ctx.beginPath();ctx.arc(h.aim.x,h.aim.y,48,0,Math.PI*2);ctx.fill();ctx.globalAlpha=.9;ctx.strokeStyle='#ff86b5';ctx.lineWidth=2;ctx.stroke();ctx.beginPath();ctx.arc(h.aim.x,h.aim.y,48,-Math.PI/2,-Math.PI/2+progress*Math.PI*2);ctx.strokeStyle='#ffe0ec';ctx.lineWidth=4;ctx.stroke()}

 for(const f of fx){if(f.kind==='jump'){ring(ctx,f.to.x,f.to.y,44,'#ffbd69');ring(ctx,f.to.x,f.to.y,44*(1-f.age/f.duration),'#fff3ce')}if(f.kind==='impact')ring(ctx,f.x,f.y,12+f.age/f.duration*64,'#ffdd9f',1-f.age/f.duration);if(f.kind==='debris'){ctx.save();ctx.globalAlpha=Math.max(0,1-f.age/f.duration);drawPiece(ctx,f.cell,{x:f.x,y:f.y,dead:true});ctx.restore()}}ctx.restore()}
function drawHorse(ctx,h,alpha=1){
 h=globalThis.HimikoTrojanDrama?.visualHorse(h)||h;
 const v=globalThis.HimikoTrojanVfx;
 ctx.save();ctx.globalAlpha*=alpha;ctx.fillStyle='#0006';ctx.beginPath();ctx.ellipse(h.x,h.y+18,h.slime?90:64,13,0,0,Math.PI*2);ctx.fill();
 v?.horseUnder(ctx,h);
 // Short echoes belong to the dash only, behind the current pose.
 if(h.mode==='charge'&&Number.isFinite(h.direction))for(let i=2;i>0;i--){const im=(h.corrupted?corrupt:horse)[frame(h)];sprite(ctx,im,h.x-Math.cos(h.direction)*i*14,h.y+26-Math.sin(h.direction)*i*14,210,140,h.facing,.10/i);}
 ctx.save();v?.applyMotion(ctx,h);
 if(h.slime&&ready(slime[slimeFrame(h)])){
  sprite(ctx,slime[slimeFrame(h)],h.x,h.y+26,250,166,1);
  if(h.mode==='sludgeMelt'&&h.age<.6)sprite(ctx,corrupt[14],h.x,h.y+26,210,140,h.facing,1-h.age/.6);
 }else{
  const changed=h.corrupted&&ready(corrupt[frame(h)]),reveal=Math.min(1,(h.corruptAge||0)/.65);
  sprite(ctx,changed?corrupt[frame(h)]:horse[frame(h)],h.x,h.y+26,210,140,h.facing);
  if(changed&&reveal<1)sprite(ctx,horse[14],h.x,h.y+26,210,140,h.facing,1-reveal);
 }
 ctx.restore();
 if(h.corrupted&&(h.corruptAge||0)<1.4){const t=h.corruptAge;for(let i=0;i<9;i++){const side=i%2?1:-1,px=h.x+side*(15+i*3+t*(35+i*5)),py=h.y-45-i%3*20-60*t+95*t*t;ctx.save();ctx.translate(px,py);ctx.rotate(side*t*(2+i*.1));ctx.globalAlpha*=Math.max(0,1-t/1.4);ctx.fillStyle=i%3?'#d0c4a4':'#8e7044';ctx.beginPath();ctx.moveTo(-5,-3);ctx.lineTo(4,-5);ctx.lineTo(7,2);ctx.lineTo(-2,4);ctx.closePath();ctx.fill();ctx.restore()}}
 v?.horseOver(ctx,h);ctx.restore();
}
function drawPiece(ctx,c,p){
 if(!p?.dead){const lift=Math.max(0,Math.min(48,p?.trojanLift||0));ctx.save();ctx.globalAlpha*=Math.max(.12,.32-lift/240);ctx.fillStyle='#070611';ctx.beginPath();ctx.ellipse(p?.x??c.x,(p?.y??c.y)+12,24-lift*.12,7-lift*.025,0,0,Math.PI*2);ctx.fill();ctx.restore()}
 ctx.save();globalThis.HimikoTrojanVfx?.pieceMotion(ctx,c,p);let row={rook:0,bishop:1,knight:2}[c.kind]||0,f=p?.dead?3:c.attack?1:(p?.trojanLift>0||p?.trojanFire>0?2:0);sprite(ctx,pieces[row*4+f],p?.x??c.x,(p?.y??c.y)+16-(p?.trojanLift||0),76,76);ctx.restore();}
const art={ground,drawFloor,drawHorse,drawPiece,frame,slimeFrame,reveal,ready:()=>horse.every(ready)&&pieces.every(ready),corruptReady:()=>corrupt.every(ready),slimeReady:()=>slime.every(ready)};globalThis.HimikoTrojanArt=art;
if(typeof drawDetailedVirus!=='function')return;
const oldDraw=drawDetailedVirus,oldHas=hasDetailedVirus;drawDetailedVirus=function(e){if(e.trojanPiece){const q=HimikoTrojanBattle.record(e.trojanOwner),c=q.model.cells.find(c=>c.id===e.trojanCell);if(c&&!e.dead)drawPiece(x,c,e);return}if(HimikoTrojanBattle.handles(e)){if(globalThis.HimikoTrojanDrama?.active())return;const q=HimikoTrojanBattle.record(e);if(ready(horse[0]))return drawHorse(x,q.model.horse,q.dying?Math.min(1,(1.2-q.dying)*3):1)}return oldDraw(e)};
hasDetailedVirus=function(e){return e.trojanPiece||HimikoTrojanBattle.handles(e)||oldHas(e)};if(globalThis.HimikoEnemyArt)globalThis.HimikoEnemyArt=Object.freeze({...HimikoEnemyArt,willDraw:hasDetailedVirus});
const grounding=drawEnemyGrounding;drawEnemyGrounding=function(e){if(!HimikoTrojanBattle.handles(e)&&!e.trojanPiece)return grounding(e)};
art.drawWorld=()=>{for(const e of HimikoTrojanBattle.active()){const q=HimikoTrojanBattle.record(e);ground(x,q.model,q.fx,q.attackFx||[]);if(!globalThis.HimikoTrojanVfx)sludgeGround(x,q.model)}};
})();

