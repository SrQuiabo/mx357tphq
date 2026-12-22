/* Heads and hands belong in front; the neck roots stay under the room. */
(()=>{'use strict';
 const ROOT='assets/bosses/hydra/abyss-v3/',atlas=new Image();atlas.src=ROOT+'atlas.png';
 const handles=e=>globalThis.HimikoHydraBattle?.handles(e),model=e=>HimikoHydraBattle.record(e).model,ready=()=>atlas.complete&&atlas.naturalWidth===2048&&atlas.naturalHeight===256;
 function sprite(frame,px,py,size,mirror=1,angle=0,alpha=1){if(!ready())return false;x.save();x.imageSmoothingEnabled=false;x.globalAlpha*=alpha;x.translate(px,py);if(angle)x.rotate(angle);x.scale(mirror,1);x.drawImage(atlas,frame*256,0,256,256,-size/2,-size/2,size,size);x.restore();return true}
 const diagonalFrames=new Map(),smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
 function diagonalFrame(frame,direction,turn){if(!ready()||frame>1)return null;const bin=Math.max(1,Math.min(4,Math.round(turn/.14))),angle=bin*.14,dir=direction<0?-1:1,key=frame+':'+dir+':'+bin;if(diagonalFrames.has(key))return diagonalFrames.get(key);try{const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingEnabled=false;ctx.drawImage(atlas,frame*256,0,256,256,0,0,256,256);const src=ctx.getImageData(0,0,256,256),out=ctx.createImageData(256,256);for(let y=0;y<256;y++){const face=smooth(y/58)*(1-smooth((y-220)/36)),a=angle*(.28+.72*face);for(let dx=0;dx<256;dx++){const projected=dx/255*2-1,u=Math.sin(Math.asin(Math.max(-1,Math.min(1,projected)))-dir*a),sx=Math.round((u+1)*127.5);if(sx<0||sx>255)continue;const from=(y*256+sx)*4,to=(y*256+dx)*4;out.data[to]=src.data[from];out.data[to+1]=src.data[from+1];out.data[to+2]=src.data[from+2];out.data[to+3]=src.data[from+3]}}ctx.putImageData(out,0,0);diagonalFrames.set(key,canvas);return canvas}catch{return null}}
 function diagonalSprite(frame,px,py,size,mirror,direction,turn,alpha=1){const image=diagonalFrame(frame,direction,turn);if(!image)return sprite(frame,px,py,size,mirror,0,alpha);x.save();x.imageSmoothingEnabled=false;x.globalAlpha*=alpha;x.translate(px,py);x.scale(mirror,1);x.drawImage(image,0,0,256,256,-size/2,-size/2,size,size);x.restore();return true}
 const mouthPose=(p,lookX=0)=>({x:p.x+Math.sign(lookX)*Math.min(.11,Math.abs(lookX)/(p.size||1)*.13)*p.size,y:p.y+p.size*.23});
 const retreatOpacity=h=>h.retreating?1-smooth((h.age-(HimikoHydraClips.DeathC.duration-.72))/.72):1;
 function mouth(e,id){return mouthPose(model(e).pose(id))}
 function ring(px,py,r,alpha,color){x.save();x.globalAlpha*=alpha;x.strokeStyle=color;x.lineWidth=2;x.beginPath();x.ellipse(px,py,r,r*.42,0,0,Math.PI*2);x.stroke();x.restore()}
 function drawLaser(beam,size){if(!beam?.target)return;const windup=Number.isFinite(beam.windup)?beam.windup:.82,warming=beam.age<windup,pulse=.72+.28*Math.sin(performance.now()/68),dx=beam.target.x-beam.origin.x,dy=beam.target.y-beam.origin.y,length=Math.hypot(dx,dy)||1,nx=-dy/length,ny=dx/length;
  x.save();
  if(warming){const charge=Math.max(0,Math.min(1,beam.age/windup)),mouth=beam.origin,now=performance.now()/180;
   // A narrowing orbit of sparks and a brightening core make the windup read
   // clearly before the beam can hurt the player.
   x.globalAlpha*=.48+.22*pulse;x.setLineDash([9*size,7*size]);x.strokeStyle='#e78cff';x.lineWidth=2.2*size;x.beginPath();x.moveTo(mouth.x,mouth.y);x.lineTo(beam.target.x,beam.target.y);x.stroke();x.setLineDash([]);
   x.globalAlpha*=.8+.2*charge;x.fillStyle='#321047';x.strokeStyle='#f3b8ff';x.lineWidth=2.2;x.beginPath();x.ellipse(beam.target.x,beam.target.y,25*size,9*size,0,0,Math.PI*2);x.fill();x.stroke();x.beginPath();x.arc(beam.target.x,beam.target.y,31*size,0,Math.PI*2);x.stroke();
   const radius=(22-10*charge)*size,core=(3+6*charge)*size;x.globalAlpha=1;x.globalCompositeOperation='lighter';const glow=x.createRadialGradient(mouth.x,mouth.y,0,mouth.x,mouth.y,core*2.8);glow.addColorStop(0,'#fff');glow.addColorStop(.24,'#f1a0ff');glow.addColorStop(1,'rgba(183,50,255,0)');x.fillStyle=glow;x.beginPath();x.arc(mouth.x,mouth.y,core*2.8,0,Math.PI*2);x.fill();
   for(let i=0;i<7;i++){const a=now+i*Math.PI*2/7,r=radius*(.55+.45*Math.sin(now*1.7+i));x.globalAlpha=.55+.45*charge;x.fillStyle=i%2?'#f2aaff':'#fff';x.beginPath();x.arc(mouth.x+Math.cos(a)*r,mouth.y+Math.sin(a)*r*.56,Math.max(1.5,2.8*size),0,Math.PI*2);x.fill()}
   x.globalAlpha=1;x.fillStyle='#fff';x.beginPath();x.arc(mouth.x,mouth.y,core*.46,0,Math.PI*2);x.fill();x.restore();return}
  const fade=Math.min(1,(beam.age-beam.windup)/.12,(beam.duration-beam.age)/.2);if(fade<=0){x.restore();return}
  // The reference trail grows toward its impact. A floor point terminates the
  // tapered beam, giving it depth and keeping the ray inside the room.
  const now=performance.now()/110;
  const ribbon=(endWidth,color,alpha,jitter)=>{const left=[],right=[];for(let i=0;i<=10;i++){const t=i/10,w=(.7+(endWidth-.7)*t)*size,offset=i===0||i===10?0:Math.sin(i*2.35+now)*jitter*size*t,cx=beam.origin.x+dx*t+nx*offset,cy=beam.origin.y+dy*t+ny*offset;left.push([cx+nx*w,cy+ny*w]);right.push([cx-nx*w,cy-ny*w])}x.beginPath();left.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));for(let i=right.length-1;i>=0;i--)x.lineTo(right[i][0],right[i][1]);x.closePath();x.globalAlpha*=alpha;x.fillStyle=color;x.fill();x.globalAlpha/=alpha};
  x.globalAlpha*=fade;ribbon(17,'#37105f',.82,2.4);ribbon(10,'#a52ee7',.9,1.5);ribbon(4.2,'#ed9aff',.98,.65);ribbon(1.5,'#fff0ff',1,.2);
  const depth=Math.max(.7,Math.min(1.7,.75+beam.target.y/540));x.globalAlpha*=.58;x.fillStyle='#230b3d';x.beginPath();x.ellipse(beam.target.x,beam.target.y+2,27*size*depth,9*size*depth,0,0,Math.PI*2);x.fill();
  x.globalAlpha=fade*pulse;x.strokeStyle='#f2aaff';x.lineWidth=2*size;x.beginPath();x.ellipse(beam.target.x,beam.target.y,22*size*depth,7*size*depth,0,0,Math.PI*2);x.stroke();x.globalAlpha=fade*.7;x.fillStyle='#fff3ff';x.beginPath();x.ellipse(beam.target.x,beam.target.y,7*size*depth,2.8*size*depth,0,0,Math.PI*2);x.fill();
  x.restore();
 }
 const visibility=q=>q.intro>0?Math.min(1,(HimikoHydraModel.entry.duration-q.intro)*2):q.dying?Math.max(0,1-q.death/3.216667):1;
 function aboveFarEdge(callback){const points=globalThis.HimikoLivingRoom?.floorPolygon?.();if(!points?.length)return callback();const rim=points.slice(0,30);x.save();x.beginPath();x.moveTo(-4000,-4000);x.lineTo(4000,-4000);x.lineTo(rim.at(-1)[0],rim.at(-1)[1]);for(let i=rim.length-1;i>=0;i--)x.lineTo(rim[i][0],rim[i][1]);x.lineTo(-4000,rim[0][1]);x.closePath();x.clip();callback();x.restore()}
 function neck(q,h,front=false){const points=q.neck(h.id);for(let i=front?4:0;i<points.length;i++){const p=points[i];sprite(4,p.x,p.y,178*q.layout.size*p.scale,q.pose(h.id).mirror,0,front?Math.min(1,(i-3)/3):1)}}
 function drawRoom(ctx,paintRoom){
  const active=enemies.filter(e=>handles(e)&&!e.dead);if(!active.length||P.bonus||state==='bonusResult')return false;
  paintRoom();
  // The floor occludes every root, including the segment at t=0. This uses the
  // actual room outline rather than a body sprite or a neck coming from above.
  const points=globalThis.HimikoLivingRoom?.floorPolygon?.();if(!points?.length)return true;
  // The camera can reveal space outside 960×540. Clip against the floor,
  // without cutting neck pieces at the former viewport edge.
  x.save();x.beginPath();x.rect(-4000,-4000,8000,8000);points.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();x.clip('evenodd');
  for(const e of active){const q=model(e);x.save();x.globalAlpha*=visibility(q);for(const h of q.heads)if(h.alive||!h.background){x.save();x.globalAlpha*=retreatOpacity(h);neck(q,h);x.restore()}x.restore()}
  x.restore();return true;
 }
 function draw(e){if(e.dead||P.bonus||state==='bonusResult')return;const q=model(e);x.save();x.globalAlpha*=visibility(q);
  // Once the tip falls onto the floor, the upper neck crosses the edge too.
  // Lower pieces remain behind the floor; the repeated pieces never rotate.
  const drawRising=callback=>q.intro>0?aboveFarEdge(callback):callback();
  for(const h of q.heads){const p=q.pose(h.id);if(!h.background&&p.local[1]<1)drawRising(()=>neck(q,h,true))}
  for(const p of q.paws()){const reveal=q.intro>0?Math.max(0,Math.min(1,(p.entry-.62)/.38)):1,paint=()=>sprite(p.frame,p.x,p.y,p.size,1,0,reveal);if(q.intro>0&&p.entry<.82)aboveFarEdge(paint);else paint()}
  for(const id of[0,4,1,3,2]){const h=q.heads[id];if(!h.alive&&h.background)continue;const p=q.pose(id);
   if(h.clip==='SlamC'&&!h.down&&h.target)ring(h.target.x,h.target.y,45*q.layout.size,.35+.45*h.age/1.066667,'#f29dff');
   if(h.exposed){ring(p.x,p.y+38*q.layout.size,48*q.layout.size,.85,'#ffcba0');x.save();x.fillStyle='#ffe8c4';x.font='bold 11px system-ui';x.textAlign='center';x.fillText('CABEÇA CAÍDA',p.x,p.y+77*q.layout.size);x.restore()}
   const beam=HimikoHydraBattle.record(e).laser,aiming=beam?.head===id&&beam.age<beam.duration,localDx=aiming?(beam.target.x-p.x)*p.mirror:0,diagonal=aiming||id===0||id===4,lookDir=aiming?(localDx<0?-1:1):1,lookTurn=aiming?Math.max(.14,Math.min(.56,Math.abs(Math.atan2(localDx,Math.max(1,beam.target.y-p.y))))):.42;
   x.save();x.globalAlpha*=retreatOpacity(h);const paintHead=()=>diagonal&&p.frame<=1?diagonalSprite(p.frame,p.x,p.y,p.size,p.mirror,lookDir,lookTurn,p.entry):sprite(p.frame,p.x,p.y,p.size,p.mirror,0,p.entry);if(h.retreating)aboveFarEdge(paintHead);else drawRising(paintHead);x.restore();
  }x.restore();
 }
 function drawAttacks(){for(const e of enemies)if(handles(e)&&!e.dead&&!P.bonus&&state!=='bonusResult'){const q=HimikoHydraBattle.record(e);drawLaser(q.laser,q.model.layout.size)}for(const b of enemyBullets)if(b.hydraOwner)drawProjectile(b)}
 function drawDebris(){}
 function drawProjectile(b){
  if(!b.hydraOwner)return false;
  const angle=Math.atan2(b.vy||0,b.vx||1),size=Math.max(54*(b.hydraSize||1),(b.r||4)*7);
  // Ending Tau's shot reads as a bright core with a long violet flame. Keep
  // that silhouette even while the atlas is still loading, so the mouth
  // release is never visually empty on the first frame of a scene.
  x.save();x.translate(b.x,b.y);x.rotate(angle);
  const pulse=1+Math.sin(performance.now()/55)*.08;
  x.globalAlpha*=.82;x.fillStyle='#7a20ff';x.beginPath();x.moveTo(-size*2.8,0);x.lineTo(-size*.3,-size*.7);x.lineTo(size*.38,0);x.lineTo(-size*.3,size*.7);x.closePath();x.fill();
  x.globalAlpha=1;x.fillStyle='#d24dff';x.beginPath();x.moveTo(-size*2.2,0);x.lineTo(-size*.22,-size*.36);x.lineTo(size*.35,0);x.lineTo(-size*.22,size*.36);x.closePath();x.fill();
  x.fillStyle='#f6c7ff';x.beginPath();x.arc(0,0,size*.48*pulse,0,Math.PI*2);x.fill();x.fillStyle='#fff';x.beginPath();x.arc(size*.09,0,size*.27*pulse,0,Math.PI*2);x.fill();x.restore();
  // The atlas frame is the authored Ending Tau-inspired flame; draw it over
  // the guaranteed fallback glow when available. Keep a crisp tracer above
  // the sprite as well: the Hydra is often rendered at a large camera zoom,
  // where its dark violet body can swallow the original flame contrast.
  sprite(5,b.x,b.y,size*1.18,1,angle);
  x.save();x.translate(b.x,b.y);x.rotate(angle);x.globalCompositeOperation='lighter';
  const glow=x.createRadialGradient(0,0,0,0,0,size*.92);glow.addColorStop(0,'rgba(255,255,255,.9)');glow.addColorStop(.2,'rgba(247,188,255,.72)');glow.addColorStop(1,'rgba(176,55,255,0)');
  x.fillStyle=glow;x.beginPath();x.arc(0,0,size*.92,0,Math.PI*2);x.fill();
  x.globalCompositeOperation='source-over';x.lineCap='round';x.lineWidth=Math.max(2,size*.2);x.strokeStyle='#31104f';x.beginPath();x.moveTo(-size*2.7,0);x.lineTo(-size*.18,0);x.stroke();
  x.lineWidth=Math.max(1.5,size*.09);x.strokeStyle='#fff0ff';x.beginPath();x.moveTo(-size*2.45,0);x.lineTo(size*.12,0);x.stroke();
  x.restore();
  return true;
 }
 const oldDetailed=drawDetailedVirus;drawDetailedVirus=function(e){return handles(e)?draw(e):oldDetailed(e)};
 const oldHas=hasDetailedVirus;hasDetailedVirus=function(e){return handles(e)||oldHas(e)};
 if(globalThis.HimikoEnemyArt)globalThis.HimikoEnemyArt=Object.freeze({...HimikoEnemyArt,willDraw:hasDetailedVirus});
 const oldCharge=drawBossChargeTheme;drawBossChargeTheme=function(e,form){if(!handles(e))return oldCharge(e,form)};
 globalThis.HimikoHydraAnimation=Object.freeze({handles,draw,drawRoom,drawDebris,drawProjectile,drawLaser,drawAttacks,mouth,mouthPose,pose:(e,id)=>model(e).pose(id),frame:(e,id=2)=>model(e).pose(id).frame,sync:e=>model(e),snapshot:e=>model(e).snapshot(),ready,assets:Object.freeze({atlas:ROOT+'atlas.png'}),debrisSnapshot:()=>[]});
})();
