/* Native final-form paintings use the same registered mesh as the approved studies. */
(()=>{'use strict';
 const m=HimikoRootkitBeeData,K=RootkitBeeKit,D=RootkitFinalStrike,B=RootkitAscentMask,E=RootkitEmergenceModel,images={};
 const urls={...Object.fromEntries(Object.entries(m.frames).map(([id,f])=>['body:'+id,f.file])),...Object.fromEntries(Object.entries(m.frames).filter(([,f])=>f.overlay).map(([id,f])=>['face:'+id,f.overlay.file])),...Object.fromEntries(Object.entries(m.parts).map(([id,p])=>[id,p.file])),...Object.fromEntries(Object.entries(m.extra)),...Object.fromEntries(Object.entries(m.effects).map(([id,p])=>[id,p.file])),mask:m.mask.file};
 for(const[id,url]of Object.entries(urls)){const im=new Image();im.src=url;images[id]=im;}
 let rig=null,mask=null,charge=null,actor=null,scene=null,pressure=null,failed=false;
 const ready=()=>Object.keys(urls).every(id=>images[id].complete&&images[id].naturalWidth>0);
 function clipFloor(){x.beginPath();m.world.floorPolygon.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.closePath();x.clip();}
 function setup(){if(rig||failed||!ready())return;try{rig=RootkitBeeRig.create(images,m,{...K,bodyPoint:HimikoRootkitBeeBattle.bodyPoint,spritePoint:D.spritePoint,appendages:HimikoRootkitBeeBattle.appendages});actor=document.createElement('canvas');actor.width=actor.height=1024;try{mask=RootkitMaskMesh.create(images.mask,m);}catch(_){}try{charge=RootkitBodyCharge.create(images.flightCharge,m);}catch(_){}}catch(error){failed=true;console.warn('Rootkit bee mesh uses native canvas fallback',error?.message||error);}const tint=document.createElement('canvas');tint.width=images.streak.naturalWidth;tint.height=images.streak.naturalHeight;const c=tint.getContext('2d');c.drawImage(images.streak,0,0);c.globalCompositeOperation='source-in';c.fillStyle=K.hunt.color;c.fillRect(0,0,tint.width,tint.height);images.huntStreak=tint;}
 function paint(id,cx,cy,w,h,alpha=1,angle=0){if(alpha<=.001)return;x.save();x.globalAlpha*=alpha;x.imageSmoothingEnabled=true;x.translate(cx,cy);x.rotate(angle);x.drawImage(images[id],-w/2,-h/2,w,h);x.restore();}
 function line(a,b,width,alpha=1,id='streak'){paint(id,(a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(b[0]-a[0],b[1]-a[1]),width,alpha,Math.atan2(b[1]-a[1],b[0]-a[0]));}
 function emergenceTransition(q){const s=m.effects.challengeTransition;if(!q.emergence||q.release<0||q.release>=s.duration)return;const frame=Math.min(s.frames-1,Math.floor(q.release*s.fps)),w=s.cellWidth*1.5,h=s.cellHeight*1.5;x.save();x.imageSmoothingEnabled=true;x.drawImage(images.challengeTransition,frame%s.columns*s.cellWidth,Math.floor(frame/s.columns)*s.cellHeight,s.cellWidth,s.cellHeight,q.root[0]-w/2,q.root[1]-65-h/2,w,h);x.restore();}
 function ring(w,aspect=.43){if(w)paint('sonicRing',...w.center,w.radius*2/.8,w.radius*2/.8*aspect,w.alpha,w.angle||0);}
 function smoke(q,front){
  if(q.beeMode==='sky')for(const p of B.dust(q.time))if(p.front===front)paintSmoke(p.frame,p.x,p.y,p.width,p.height,p.alpha);
  if(q.emergence)for(let i=0;i<16;i++){const age=q.time-(3.09+i*.028),life=2.35;if(age<0||age>=life||(i%2===0)!==front)continue;const u=age/life,size=105+u*105;paintSmoke(Math.min(9,Math.floor(u*10)),480+(i%2?1:-1)*(18+(125+i*8)*age),350-38-u*25,size,size*.44,(1-u)*.5);}
 }
 function paintSmoke(frame,cx,cy,w,h,alpha){x.save();x.globalAlpha*=alpha;x.drawImage(images.smoke,frame*72,0,72,64,cx-w/2,cy-h/2,w,h);x.restore();}
 function lightning(q,front){const s=m.effects.lightning;x.save();x.globalCompositeOperation='screen';for(const b of q.lightning||[]){if((b.at[1]+q.offset[1]>=P.y+31.5)!==front)continue;x.save();x.translate(...b.at);x.globalAlpha*=b.alpha;x.transform(1,0,-b.pass.direction*b.collapse*.16,1,0,0);const scale=.36,sy=1-b.collapse*.3;x.drawImage(images.lightning,b.frame%s.columns*s.cellWidth,Math.floor(b.frame/s.columns)*s.cellHeight,s.cellWidth,s.cellHeight,-s.groundPivot[0]*scale,-s.groundPivot[1]*scale*sy,s.cellWidth*scale,s.cellHeight*scale*sy);x.restore();}x.restore();}
 function draw(e){if(!ready())return;setup();const q=HimikoRootkitBeeBattle.pose(e);if(!q)return;const r=HimikoRootkitBeeBattle.appendages(q),at=(p)=>E.rotate(...p,q.rotation).map((v,i)=>r.position[i]+v*K.scale);
  x.save();x.translate(...q.offset);x.globalAlpha*=e.rootkitDying?Math.max(0,e.rootkitDeathTime/1.4):1;
  x.save();x.translate(-q.offset[0],-q.offset[1]);clipFloor();x.translate(...q.offset);
  if(q.targetMark)paint('target',...D.rules.target,64,27,.38);
  if(q.finalStrike&&q.time>=D.rules.impact)paint('crater',...q.floor,106,106*images.crater.naturalHeight/images.crater.naturalWidth);
  if(q.warning)line(q.warning.a,q.warning.b,q.warning.width,q.warning.alpha);
  for(const l of q.lines||[])line(l.a,l.b,l.width||10,l.alpha,q.id==='hunt'?'huntStreak':'streak');
  for(const n of q.nodes||[])paint('node',...n.at,48,25,.8);
  smoke(q,false);ring(q.beeMode==='sky'?B.groundRing(q.time):null);if(q.wave)ring(q.wave,q.wave.aspect);
  if(q.wind)for(const p of q.wind.puffs)paintSmoke(p.frame,...p.at,p.width,p.height,p.alpha);
  x.restore();lightning(q,false);
  paint('shadow',...q.floor,96,21,q.visible?.44:0);
  emergenceTransition(q);
  if(q.aura)paint('powerBurst',r.position[0],r.position[1]-35,120+q.aura*200,100+q.aura*170,q.aura*.54,-q.time*.35);
  if(q.launch)paint('powerBurst',...q.launch.at,q.launch.size,q.launch.size*.55,q.launch.alpha*.65);
  for(const s of q.streaks||[])line(s.a,s.b,q.id==='hunt'?10:32,s.alpha*.5);
  if(q.visible){
   if(rig){const rendered=rig.render(q,e.rootkitLongHair!==false),ac=actor.getContext('2d');ac.clearRect(0,0,1024,1024);ac.drawImage(rendered.canvas,0,0);if(q.beeMode==='sky'&&q.poses.idle){if(mask)ac.drawImage(mask.render(q),0,0);const c=RootkitBodyCharge.state(q.time);if(c&&charge){ac.save();ac.globalCompositeOperation='screen';ac.globalAlpha=c.alpha*.58;ac.drawImage(charge.render(q,c.frame),0,0);ac.restore();}}
    x.save();x.translate(...r.position);x.rotate(q.rotation);x.scale(K.scale,K.scale);x.drawImage(actor,-512,-512);x.restore();
   }else{for(const[id,w]of Object.entries(q.poses)){const f=m.frames[id];x.save();x.globalAlpha*=w;x.translate(...r.position);x.rotate(q.rotation);x.drawImage(images['body:'+id],-f.root[0]*f.scale*K.scale,-f.root[1]*f.scale*K.scale,f.width*f.scale*K.scale,f.height*f.scale*K.scale);x.restore();}}
   if(q.dizzy){const f=m.frames[q.finalPose],p=at(K.bodyPoint(f,...f.head.landmarks[0].map((v,i)=>v/[f.width,f.height][i]),q));for(let i=0;i<3;i++){const phase=(q.time-D.rules.impact)*5.5+i*Math.PI*2/3;paint('dizzyStar',p[0]+Math.cos(phase)*29,p[1]-14+Math.sin(phase)*8,21,21,.92,phase*.27);}}
  }
  for(const s of q.slashes||[]){const f=m.frames[Object.keys(q.poses)[0]],hand=f.arms?.[s.hand??1]?.hand;if(hand)paint('slash',...at(K.bodyPoint(f,...hand.map((v,i)=>v/[f.width,f.height][i]),q)),112,86,s.alpha,s.angle);}
  if(q.finalStrike&&q.time>=D.rules.impact){x.save();x.beginPath();x.rect(-1000,q.floor[1],3000,2000);x.clip();paint('crater',...q.floor,106,106*images.crater.naturalHeight/images.crater.naturalWidth);x.restore();if(q.time-D.rules.impact<.26)paint('impact',q.floor[0],q.floor[1]-20,118,95,1-E.ease((q.time-D.rules.impact)/.26));}
  if(q.emergence&&q.shellAlpha>.001&&q.shellPose){const p=q.shellPose,surface=HimikoRootkitRig.cocoonSurface(rootkitCocoonArt[3],{frame:3,clock:q.time,hoist:1,beat:0});if(surface){x.save();x.translate(-q.offset[0],-q.offset[1]);x.globalAlpha*=q.shellAlpha;
   for(const[index,c]of(q.shellCables||[]).entries())if(c?.points)for(let i=0;i<32;i++){const a=c.points[i],b=c.points[i+1],dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);if(length<.01)continue;const width=(15+index%2*2)*(.85+.15*Math.sin((i+.5)/32*Math.PI));x.save();x.translate(a.x,a.y);x.rotate(Math.atan2(dx,-dy));x.drawImage(rootkitCocoonCableArt,390,150+(1-(i+1)/32)*1220,250,1220/32,-width/2,-length-.35,width,length+.7);x.restore();}
   const top=p.y+66-860/1024*p.height;for(const side of[-1,1]){x.save();x.translate(p.x+side*34*q.opening,top+p.height/2);x.rotate(side*.09*q.opening);x.drawImage(surface,side>0?256:0,0,256,640,side<0?-p.width/2:0,-p.height/2,p.width/2,p.height);x.restore();}x.restore();}}
  smoke(q,true);if(q.beeMode==='sky')ring(B.airRing(q.time),.32);x.restore();
 }
 function frontWorld(){for(const e of enemies)if(HimikoRootkitBeeBattle.active(e)&&!e.rootkitDying){const q=HimikoRootkitBeeBattle.pose(e);x.save();x.translate(...q.offset);lightning(q,true);x.restore();}}
 function refract(){const e=enemies.find(e=>HimikoRootkitBeeBattle.active(e)&&!e.rootkitDying);if(!e||!ready())return;const q=HimikoRootkitBeeBattle.pose(e),w=q.beeMode==='sky'?(q.wave||B.pressureWave(q.time)):null;if(!w&&!q.wind)return;
  try{if(!scene){scene=document.createElement('canvas');scene.width=W;scene.height=H;pressure=RootkitShockwave.create(W,H);}scene.getContext('2d').drawImage(C,0,0,W,H);const camera=HimikoCamera.frame(0),wave=w?{...w,center:w.center.map((v,i)=>v+q.offset[i])}:null,vacuum=q.wind?.vacuum?{...q.wind.vacuum,a:q.wind.vacuum.a.map((v,i)=>v+q.offset[i]),b:q.wind.vacuum.b.map((v,i)=>v+q.offset[i])}:null;x.save();x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,C.width,C.height);x.drawImage(pressure.render(scene,[RootkitShockwave.cameraWave(wave,camera)],RootkitShockwave.cameraVacuum(vacuum,camera)),0,0,C.width,C.height);x.restore();}catch(_){/* Native effects remain visible when postprocessing is unavailable. */}
 }
 globalThis.HimikoRootkitBeeArt=Object.freeze({ready,draw,frontWorld,refract,images});
})();
