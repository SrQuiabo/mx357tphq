/* Painted perspective sprites: direction changes select views, never rotate the roof. */
(()=>{'use strict';
 const images={},base='assets/bosses/botnet/phase3-perspective-v2/';
 for(const name of ['body','head','tail']){const image=new Image();image.src=base+name+'-atlas.png';images[name]=image}
 const direction=a=>(Math.round(a/(Math.PI/4))%8+8)%8;
 function frame(kind,dir,state){
  // Measured source headings. A body carriage has interchangeable front/rear couplers.
  const body=[4,5,2,0,4,5,2,0],heads=[0,1,2,3,3,7,6,5];
  return (kind==='head'?heads[dir]:body[dir])+(state?8:0);
 }
 function draw(ctx,model,width,height){
  const sx=width/1000,sy=height/630,ss=model.segments(),live=ss.filter(s=>s.hp>0),size=142;
  const at=s=>({x:s.x*sx,y:s.y*sy});
  let pieces=ss.map(s=>({...s,kind:'body'}));
  if(model.mode==='escape')pieces=[{...model.head,kind:'head',hp:1,id:-1},{...model.head,x:model.head.x-55*Math.cos(model.head.angle||0),y:model.head.y-38*Math.sin(model.head.angle||0),kind:'tail',hp:1,id:-2}];
  else if(live.length){pieces=pieces.map(s=>({...s,kind:s.id===live[0].id?'head':s.id===live.at(-1).id?'tail':'body'}))}
  ctx.save();ctx.imageSmoothingEnabled=false;
  // Contact shadows follow floor positions, not the elevated top of the hull.
  for(const s of pieces){let p=at(s);if(p.x<-150||p.x>width+150||p.y<-150||p.y>height+150)continue;ctx.fillStyle='rgba(0,0,0,.24)';ctx.beginPath();ctx.ellipse(p.x,p.y-3,38,12,0,0,Math.PI*2);ctx.fill()}
  for(let i=1;i<live.length&&model.mode!=='escape';i++){let a=live[i-1],b=live[i];if(b.slot-a.slot>1.05)continue;let p=at(a),q=at(b);ctx.strokeStyle='#332f2b';ctx.lineWidth=12;ctx.beginPath();ctx.moveTo(p.x,p.y-12);ctx.lineTo(q.x,q.y-12);ctx.stroke()}
  for(const s of pieces.sort((a,b)=>a.y-b.y)){
   let p=at(s);if(p.x<-150||p.x>width+150||p.y<-150||p.y>height+150)continue;
   const dead=s.hp===0,age=dead?Math.max(0,model.time-s.deadAt):0,dir=direction(s.angle||0),jaw=Math.sin(model.time*7)>.15;
   const name=dead?'tail':s.kind,im=images[name];if(!im.complete||!im.naturalWidth)continue;
   const f=dead?frame('body',dir,1):frame(name,dir,name==='head'?jaw:s.hp<=model.moduleMaxHp/2&&name==='body');
   ctx.save();ctx.globalAlpha=dead?Math.max(0,1-age/.45):1;
   // No rotation or skew: each source includes the roof AND its perspective side surfaces.
   const lift=dead?Math.sin(age/.45*Math.PI)*8:Math.sin(model.time*9-s.id*.6)*.65,drawSize=s.kind==='head'?size*1.18:size;
   ctx.drawImage(im,f%4*256,Math.floor(f/4)*256,256,256,p.x-drawSize/2,p.y-204/256*drawSize-lift,drawSize,drawSize);ctx.restore();
   if(dead){ctx.strokeStyle='#ffbd78';ctx.lineWidth=1.5;for(let k=0;k<5;k++){let a=k*2.4+s.id,r=6+age*70;ctx.globalAlpha=Math.max(0,1-age/.45);ctx.beginPath();ctx.moveTo(p.x+Math.cos(a)*r,p.y-18+Math.sin(a)*r*.5);ctx.lineTo(p.x+Math.cos(a)*(r+5),p.y-18+Math.sin(a)*(r+5)*.5);ctx.stroke()}ctx.globalAlpha=1}
  }
  ctx.restore();
 }
 globalThis.HimikoBotnetPerspective={draw,direction,frame};
})();
