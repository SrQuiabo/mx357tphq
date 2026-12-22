/* Articulated colossus: independent fists, planted feet, heat and molten body animation. */
(()=>{'use strict';
const root='assets/bosses/overload/battle-v1/',images={},TAU=Math.PI*2;
for(const name of ['body-1','body-2','body-3','fist-1','fist-2','fist-3','slab-1','slab-2','core']){const im=new Image();im.src=root+name+'.png';images[name]=im;}
const ready=()=>Object.values(images).every(im=>im.complete&&im.naturalWidth>0),clamp=v=>Math.max(0,Math.min(1,v)),ease=v=>{v=clamp(v);return v*v*(3-2*v)},color=s=>s===1?'#dfbf97':s===2?'#ff763b':'#ffb52f';
function ellipse(c,x,y,rx,ry){c.beginPath();c.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,TAU);}
function line(c,points,stroke,width){c.beginPath();points.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
function sprite(c,name,x,y,w,h,angle=0,alpha=1){const im=images[name];if(!im?.complete||!im.naturalWidth)return;c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha*=alpha;c.drawImage(im,-w/2,-h,w,h);c.restore();}
function flame(c,x,y,size,t,alpha=1){HimikoOverloadVFX.flame(c,x,y,size,t,alpha)}
function debris(c,f){HimikoOverloadVFX.debris(c,f)}
function clippedFloor(c){const p=HimikoLivingRoom.floorPolygon();c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.clip();}
function ground(c,q){const m=q.model;c.save();clippedFloor(c);
 for(const s of m.scars)HimikoOverloadVFX.scar(c,s,m.stage);
 for(const f of q.fx)HimikoOverloadVFX.groundImpact(c,f);
 c.globalAlpha=1;
 for(const h of m.hazards){if(h.kind==='burst'){const warning=h.age<0,p=warning?clamp(1+h.age/h.warning):1;c.globalAlpha=warning?.8:clamp(1-h.age/h.life);ellipse(c,h.x,h.y,h.r,h.r);c.fillStyle=warning?'#ff81332c':h.stage===1?'#7c624a':'#ee501ba0';c.fill();c.strokeStyle=warning?'#ffe8ad':color(h.stage);c.lineWidth=warning?2:4;c.stroke();if(warning){ellipse(c,h.x,h.y,h.r*p,h.r*p);c.stroke();for(let i=0;i<4;i++){const a=i*Math.PI/2;line(c,[[h.x+Math.cos(a)*h.r*.4,h.y+Math.sin(a)*h.r*.4],[h.x+Math.cos(a)*h.r*.72,h.y+Math.sin(a)*h.r*.72]],'#ffe8ad',2)}}}if(h.kind==='pool'){if(h.age<0){c.globalAlpha=.8;ellipse(c,h.x,h.y,h.r,h.r);c.fillStyle='#e9863428';c.fill();c.strokeStyle='#ffdb94';c.lineWidth=2;c.stroke();}else{c.globalAlpha=1;HimikoOverloadVFX.pool(c,h,m.time)}}
  if(h.kind==='crack'){c.globalAlpha=1;HimikoOverloadVFX.front(c,h,m.time)}
  if(h.kind==='slab'){c.globalAlpha=.35;ellipse(c,h.tx,h.ty,h.r,h.r);c.fillStyle=color(h.stage);c.fill();c.globalAlpha=1;c.strokeStyle='#ffdc98';c.lineWidth=2;c.stroke();ellipse(c,h.tx,h.ty,h.r*(1-clamp(h.age/h.life)),h.r*(1-clamp(h.age/h.life)));c.stroke();}}
 c.globalAlpha=1;const a=m.attack;
 if(a&&!a.released){const p=clamp(a.age/a.warning);if(a.kind==='stomp'){for(const angle of a.angles){const ex=a.ox+Math.cos(angle)*a.range,ey=a.oy+Math.sin(angle)*a.range;line(c,[[a.ox,a.oy],[ex,ey]],'#ed9b6638',a.r*2);c.setLineDash([12,8]);line(c,[[a.ox,a.oy],[ex,ey]],'#ffe6af',2);c.setLineDash([]);}}else if(a.kind==='slab'){for(const t of a.targets){ellipse(c,t.x,t.y,a.slabRadius,a.slabRadius);c.fillStyle='#ed9b6633';c.fill();c.strokeStyle='#ffe6af';c.lineWidth=2;c.stroke();ellipse(c,t.x,t.y,a.slabRadius*p,a.slabRadius*p);c.stroke();}}else for(const side of [-1,1]){const o=m.socket(side),dx=a.x-o.x,dy=a.y-o.y,len=Math.hypot(dx,dy)||1,dist=Math.min(a.range,len+130);c.setLineDash([9,7]);line(c,[[o.x,o.y],[o.x+dx/len*dist,o.y+dy/len*dist]],'#ffe6afb0',2);c.setLineDash([]);}}

 if(m.core){const k=m.core;if(!k.exploded){ellipse(c,k.x,k.y,k.r,k.r);c.fillStyle=k.locked?'#f9473430':'#f9473410';c.fill();c.strokeStyle=k.locked?'#ffe0a0':'#f9a765';c.lineWidth=k.locked?3:1;c.setLineDash(k.locked?[]:[9,9]);c.stroke();c.setLineDash([]);if(k.locked){const t=clamp((k.age-5)/1.3);ellipse(c,k.x,k.y,k.r*t,k.r*t);c.fillStyle='#ff9c4840';c.fill();}}}
 c.restore();
}
function pose(m,time=m.time){const a=m.attack,prep=a&&!a.released?ease(a.age/a.warning):0,hit=a?.released?Math.exp(-m.age*9):0;let sx=1,sy=1,lift=0,tilt=0;
 if(m.stage===1){sy+=Math.sin(time*2)*.009;lift=Math.abs(Math.sin(time*2))*.8;}
 if(m.stage===2){sx+=Math.sin(time*19)*.006;sy+=Math.sin(time*5)*.015;tilt=Math.sin(time*23)*.004;}
 if(m.stage===3){sx+=Math.sin(time*3)*.035;sy-=.045+Math.sin(time*3)*.025;}
 if(a?.kind==='stomp'){lift+=prep*14;sy-=prep*.045;if(a.released){sx+=hit*.07;sy-=hit*.08;lift=0;}}
 if(a?.kind==='slab'){sy-=prep*.12;tilt+=prep*.045;if(a.released){lift+=hit*7;sy+=hit*.07;}}
 if(a?.kind==='punch'){tilt-=prep*.025;sx+=hit*.035;}
 return{sx,sy,lift,tilt,prep,hit};}
function rig(c,m,stage,alpha=1,time=m.time){const p=pose({...m,stage},time);c.save();c.globalAlpha*=alpha;const floor=m.y+15;
 ellipse(c,m.x,floor,108,25);c.fillStyle='#09070b70';c.fill();
 if(stage===3){ellipse(c,m.x,floor,103+Math.sin(time*3)*4,27);c.fillStyle='#ce41183a';c.fill();}
 const authored=globalThis.HimikoOverloadFrames?.draw(c,m,stage,1);if(!authored){c.save();c.translate(m.x,floor);c.rotate(p.tilt);c.scale(p.sx,p.sy);sprite(c,'body-'+stage,0,-p.lift,232,250);c.restore();}
 // Smoke and molten drops share the combat clock, so cinematic pauses are deterministic.
 if(stage>1)for(let i=0;i<12;i++){const age=(time*.6+i/12)%1,side=i%2?1:-1,px=m.x+side*65+Math.sin(i*4+age*3)*12,py=m.y-212-age*75;c.globalAlpha=alpha*(1-age)*.24;ellipse(c,px,py,9+age*20,11+age*22);c.fillStyle=stage===2?'#72666b':'#462b29';c.fill();}c.globalAlpha=alpha;
 if(stage===3)for(let i=0;i<8;i++){const a=(time*.8+i*.137)%1,px=m.x+Math.sin(i*9)*85,py=m.y-100+a*112;c.fillStyle='#ff9a28';ellipse(c,px,py,2.5,5+a*3);c.fill();}
 for(const side of [-1,1]){const o=m.socket(side),arm=m.arms.find(a=>a.side===side&&a.age>=0);let ax=o.x,ay=o.y-p.lift,angle=-side*.11;if(authored&&!arm)continue;
  if(arm){ax=arm.x;ay=arm.y;angle=Math.atan2(ay-o.y,ax-o.x)-Math.PI/2;line(c,[[o.x,o.y],[mix(o.x,ax,.5),mix(o.y,ay,.5)+14],[ax,ay]],stage===3?'#f88d28':'#30282b',stage===3?8:5);line(c,[[o.x,o.y],[ax,ay]],stage===3?'#ffd477':'#b18c60',1.5);c.save();c.translate(ax,ay);c.rotate(angle);flame(c,0,1,stage===1?15:23,time+side);c.restore();}
  else{if(m.attack?.kind==='punch')ay-=p.prep*16;if(m.attack?.kind==='slab'){ay-=p.prep*45;angle+=side*p.prep*.55;}if(m.attack?.kind==='stomp')ay+=p.prep*9;}
  c.save();c.translate(ax,ay);c.rotate(angle);sprite(c,'fist-'+stage,0,79,61,87);c.restore();
 }
 if(!authored&&m.attack?.kind==='slab'&&!m.attack.released){sprite(c,stage===1?'slab-1':'slab-2',m.x,m.y-10-p.prep*150,100,66,-p.prep*.12);}
 c.restore();}
function mix(a,b,t){return a+(b-a)*t}
function actor(c,e,cinematic=false){const q=HimikoOverloadBattle.record(e),m=q.model,s=HimikoOverloadBattle.scene();if(s?.e===e&&!cinematic)return;
 const age=s?.e===e?s.age:m.time;
 if(m.core){const k=m.core;HimikoOverloadFrames.drawCollapse(c,m,k.age);if(k.age>=.22&&!k.exploded){const pulse=1+(k.flash||0)*.75;sprite(c,'core',k.x,k.y+15,78*pulse,62*pulse,Math.sin(k.age*5)*.06);flame(c,k.x,k.y+19,12,k.age);} }
 else if(s&&s.e===e&&s.stage>1){const reveal=ease((s.age-1.7)/1.8);rig(c,m,s.before,1-reveal,age);rig(c,m,s.stage,reveal,age);}
 else rig(c,m,m.stage,1,age);
 for(const h of m.hazards)if(h.kind==='slab'){if(h.age<0)continue;const t=clamp(h.age/h.life),lift=(1-t)*165+Math.sin(t*Math.PI)*90;sprite(c,h.stage===1?'slab-1':'slab-2',h.x,h.y-lift,100,67,t*2);}
 HimikoOverloadVFX.aboveGround(c,m);
 for(const f of q.fx){if(f.kind==='explode'){const t=f.age/f.life;c.save();c.globalAlpha=1-t;ellipse(c,f.x,f.y,20+t*230,20+t*230);c.strokeStyle='#ffb84e';c.lineWidth=30*(1-t);c.stroke();for(let i=0;i<18;i++){const a=i*TAU/18;flame(c,f.x+Math.cos(a)*t*155,f.y+Math.sin(a)*t*155,24*(1-t),m.time+i)}c.restore();}else debris(c,f);}
}
const detailed=drawDetailedVirus,has=hasDetailedVirus;drawDetailedVirus=function(e){if(HimikoOverloadBattle.handles(e)){actor(x,e);return;}return detailed(e)};hasDetailedVirus=function(e){return HimikoOverloadBattle.handles(e)||has(e)};if(globalThis.HimikoEnemyArt)globalThis.HimikoEnemyArt=Object.freeze({...HimikoEnemyArt,willDraw:hasDetailedVirus});
const grounding=drawEnemyGrounding;drawEnemyGrounding=function(e){if(!HimikoOverloadBattle.handles(e))return grounding(e)};
const camera=HimikoCamera;globalThis.HimikoCamera=Object.freeze({...camera,frame(shake=0,now){const f=camera.frame(shake,now),s=HimikoOverloadBattle.scene();if(!s)return f;const m=HimikoOverloadBattle.record(s.e).model,w=Math.min(ease(s.age/1.2),ease((s.duration-s.age)/1.2)),enabled=globalThis.HimikoSettings?.get?.().cinematicCamera!==false;return{...f,zoom:1+(enabled?.45:0)*w,focusX:enabled?(m.x-W/2)*w:0,focusY:enabled?(m.y-135-H/2)*w:0,shakeX:0,shakeY:0,cinematic:'overload-transform'};}});
const drawBase=draw;draw=function(){const r=drawBase(),s=HimikoOverloadBattle.scene();if(!s)return r;const w=Math.min(ease(s.age/.5),ease((s.duration-s.age)/.7));x.save();x.globalAlpha=w*.8;x.fillStyle='#080509';x.fillRect(0,0,W,H);x.restore();x.save();HimikoCamera.apply(x,HimikoCamera.frame(0));actor(x,s.e,true);x.restore();x.save();x.fillStyle='#080509';x.globalAlpha=w;x.fillRect(0,0,W,43*w);x.fillRect(0,H-55*w,W,55*w);x.textAlign='center';x.fillStyle='#ffe1a6';x.font='12px "Press Start 2P"';x.fillText(['','COLOSSO DE SOBRECARGA','A PEDRA NÃO CONTÉM MAIS O CALOR','COLAPSO TÉRMICO · NÚCLEO EXPOSTO'][s.stage],W/2,H-24);x.restore();return r;};
globalThis.HimikoOverloadArt=Object.freeze({ready,pose,actor,ground,drawWorld(){for(const e of HimikoOverloadBattle.all())ground(x,HimikoOverloadBattle.record(e))}});
})();





