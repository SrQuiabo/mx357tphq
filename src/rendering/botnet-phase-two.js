/* Cardinal hull views use a fixed room camera. */
(()=>{'use strict';
const base='assets/bosses/botnet/phase2-cardinal-v3/',images={};
for(const kind of ['head','body','tail'])for(const view of ['horizontal','south','north']){const im=new Image();const version=kind==='head'&&view==='north'?'-v4':'';im.src=base+kind+'-'+view+version+'.png';images[kind+'-'+view]=im}
const ready=()=>Object.values(images).every(im=>im.complete&&im.naturalWidth>0);
const direction=a=>(Math.round(a/(Math.PI/2))%4+4)%4;
const frame=(kind,dir)=>kind+'-'+(['horizontal','south','horizontal','north'][dir]);
// Hinges are in sprite coordinates; only the mandible plates move.
const jawRigs={
 horizontal:[{pivot:[.51,.75],sign:1,points:[[.42,.65],[.53,.60],[.64,.72],[.78,.68],[1,.48],[1,1],[.44,1]]}],
 south:[{pivot:[.14,.72],sign:1,points:[[0,.66],[.20,.68],[.25,.80],[.48,.90],[.49,1],[0,1]]},{pivot:[.86,.72],sign:-1,points:[[1,.66],[.80,.68],[.75,.80],[.52,.90],[.51,1],[1,1]]}],
 north:[{pivot:[.15,.35],sign:-1,points:[[0,0],[.46,0],[.40,.09],[.25,.20],[.19,.31],[.18,.39],[0,.43]]},{pivot:[.85,.35],sign:1,points:[[1,0],[.54,0],[.60,.09],[.75,.20],[.81,.31],[.82,.39],[1,.43]]}]
};
function jawMotion(time){const p=((time%1.65)+1.65)%1.65/1.65;const smooth=t=>t*t*(3-2*t);return p<.62?smooth(p/.62):p<.78?1-smooth((p-.62)/.16):0}
function drawHead(ctx,im,d,w,h,top,time){
 const view=['horizontal','south','horizontal','north'][d],rig=jawRigs[view],amount=jawMotion(time),left=-w/2;
 const path=points=>{ctx.moveTo(left+points[0][0]*w,top+points[0][1]*h);for(let i=1;i<points.length;i++)ctx.lineTo(left+points[i][0]*w,top+points[i][1]*h);ctx.closePath()};
 // The interior remains opaque as the jaw exposes the space below the muzzle.
 if(view!=='north'){ctx.beginPath();path(view==='south'?[[.20,.71],[.80,.71],[.72,.86],[.58,.94],[.42,.94],[.28,.86]]:[[.54,.61],[.94,.53],[.98,.69],[.86,.81],[.64,.83]]);ctx.fillStyle='#171316';ctx.fill()}
 // Dark sockets stay behind moving plates; the chassis and rear connector stay fixed.
 for(const jaw of rig){ctx.beginPath();ctx.ellipse(left+jaw.pivot[0]*w,top+jaw.pivot[1]*h,w*.11,h*.08,0,0,Math.PI*2);ctx.fillStyle='#211d1b';ctx.fill()}
 ctx.save();ctx.beginPath();ctx.rect(left-2,top-2,w+4,h+4);for(const jaw of rig)path(jaw.points);ctx.clip('evenodd');ctx.drawImage(im,left,top,w,h);ctx.restore();
 for(const jaw of rig){ctx.save();const px=left+jaw.pivot[0]*w,py=top+jaw.pivot[1]*h;ctx.translate(px,py);ctx.rotate(jaw.sign*amount*(view==='horizontal'?.24:.21));ctx.translate(-px,-py);ctx.beginPath();path(jaw.points);ctx.clip();ctx.drawImage(im,left,top,w,h);ctx.restore()}
}
function draw(ctx,m,width,height){
 if(!ready())return false;
 const sx=width/1000,sy=height/630,ss=m.segments().filter(s=>s.hp>0),parts=ss.map(s=>({...s,kind:'body'}));
 if(m.headVisible&&m.head){const h=m.head;for(let i=parts.length-1;i>=0;i--)if(parts[i].route===h.route&&Math.hypot(parts[i].x-h.x,parts[i].y-h.y)<28)parts.splice(i,1);parts.push({...h,kind:'head',id:-1})}
 const tail=parts.find(s=>s.kind==='body');if(tail)tail.kind='tail';
 ctx.save();ctx.imageSmoothingEnabled=true;
 for(const s of parts){const vertical=direction(s.angle||0)%2===1;ctx.fillStyle='#08060c55';ctx.beginPath();ctx.ellipse(s.x*sx,s.y*sy+3,vertical?22*sx:34*sx,vertical?26*sy:10*sy,0,0,Math.PI*2);ctx.fill()}
 const routeOrder=[...parts].sort((a,b)=>a.x-b.x||a.y-b.y);
 for(let i=1;i<routeOrder.length;i++){const a=routeOrder[i-1],b=routeOrder[i];if(a.route!==b.route||Math.hypot(a.x-b.x,a.y-b.y)>100)continue;ctx.beginPath();ctx.moveTo(a.x*sx,a.y*sy-10*sy);ctx.lineTo(b.x*sx,b.y*sy-10*sy);ctx.strokeStyle='#201e20';ctx.lineWidth=15*sx;ctx.stroke();ctx.strokeStyle='#796450';ctx.lineWidth=7*sx;ctx.stroke()}
 // Draw northern pieces first so nearer hulls occlude them naturally.
 parts.sort((a,b)=>a.y-b.y||a.x-b.x);
 for(const s of parts){const d=direction(s.angle||0),vertical=d%2===1,im=images[frame(s.kind,d)],x=s.x*sx,y=s.y*sy;
  const w=(vertical?(s.kind==='head'?47:44):(s.kind==='head'?76:70))*sx;
  const h=vertical?(s.kind==='head'?79:78)*sy:w*im.naturalHeight/im.naturalWidth;
  ctx.save();ctx.translate(x,y);if(!vertical&&((s.kind==='tail')?d===0:d===2))ctx.scale(-1,1);
  const top=-h/2-11*sy;
  if(s.kind==='head')drawHead(ctx,im,d,w,h,top,m.time||0);else ctx.drawImage(im,-w/2,top,w,h);ctx.restore();
 }
 ctx.restore();return true;
}
globalThis.HimikoBotnetPhaseTwo=Object.freeze({ready,direction,frame,draw,jawMotion,assets:base});
})();


