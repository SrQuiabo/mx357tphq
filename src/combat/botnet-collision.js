(function(root){
 'use strict';
 function closest(p,a,b){let dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));return{x:a.x+t*dx,y:a.y+t*dy}}
 function shapes(boss){let out=[],s=boss.segments();
  if(boss.mode==='won')return out;
  if(boss.stage<3){for(let r of boss.routes){let from=Math.max(boss.tail,r.start),to=Math.min(boss.distance,r.start+r.len);if(to<from)continue;
   // Continuous collision, independent of decorative moving plate spacing.
   let intervals=r.arch?[[0,.083],[.917,1]]:[[0,1]];
   for(let [lo,hi]of intervals){let a=Math.max(from,r.start+lo*r.len),b=Math.min(to,r.start+hi*r.len);if(b<a)continue;let at=d=>({x:r.a.x+(r.b.x-r.a.x)*(d-r.start)/r.len,y:r.a.y+(r.b.y-r.a.y)*(d-r.start)/r.len});out.push({a:at(a),b:at(b),r:boss.stage===2?26:22,damage:4})}
  }}else if(boss.mode==='active'){let live=s.filter(m=>m.hp>0);for(let i=0;i<live.length;i++){let a=live[i];out.push({a,b:a,r:22,damage:4});let b=live[i+1];if(b&&b.slot-a.slot<=1.05)out.push({a,b,r:22,damage:4})}}
  let head=boss.mode==='escape'?boss.head:boss.stage===3&&boss.mode==='active'?s.find(m=>m.hp>0):boss.stage<3&&boss.mode==='active'&&!boss.warning?boss.head:null;
  if(head&&(head.z||0)<35)out.push({a:head,b:head,r:boss.stage===2?30:26,damage:boss.mode==='escape'?0:18});return out;
 }
 function move(start,dx,dy,obstacles){let p={...start},damage=0,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/4));
  for(let k=0;k<n;k++){let previous={...p};p.x+=dx/n;p.y+=dy/n;
   for(let pass=0;pass<6;pass++)for(let o of obstacles){let q=closest(p,o.a,o.b),vx=p.x-q.x,vy=p.y-q.y,len=Math.hypot(vx,vy),radius=o.r+10;if(len>=radius+.01)continue;damage=Math.max(damage,o.damage);if(len<.001){let old=closest(previous,o.a,o.b);vx=previous.x-old.x;vy=previous.y-old.y;len=Math.hypot(vx,vy);if(len<.001){vx=-(o.b.y-o.a.y)||1;vy=o.b.x-o.a.x;len=Math.hypot(vx,vy)}}p.x=q.x+vx/len*(radius+.02);p.y=q.y+vy/len*(radius+.02)}
   p.x=Math.max(45,Math.min(955,p.x));p.y=Math.max(60,Math.min(575,p.y));
  }return{...p,damage};
 }
 const api={shapes,move};if(typeof module!=='undefined')module.exports=api;else root.BotnetCollision=api;
})(typeof window==='undefined'?globalThis:window);
