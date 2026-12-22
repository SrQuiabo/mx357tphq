(()=>{'use strict';
const images={},base='assets/bosses/corrupted-angel/guard-v1/';for(const name of ['body','sword','shield','wing-wrap']){const im=new Image();im.src=base+name+'.png?v=3';images[name]=im}
const ready=()=>Object.values(images).every(i=>i.complete&&i.naturalWidth>0),TAU=Math.PI*2,clamp=t=>Math.max(0,Math.min(1,t));
const bodyBuffer=document.createElement('canvas');bodyBuffer.width=bodyBuffer.height=320;const bodyContext=bodyBuffer.getContext('2d');
function ellipse(c,x,y,rx,ry){c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU)}
function item(c,name,x,y,height,angle=0,alpha=1){const im=images[name];if(!im?.complete||!im.naturalWidth)return;c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha*=alpha;const w=height*im.naturalWidth/im.naturalHeight;c.drawImage(im,-w/2,-height/2,w,height);c.restore()}
function bodyPose(m){
 if(m.mode==='guard'||m.mode==='done')return{wrapped:0,frame:0,next:0,blend:0};
 let f=3,wrapped=1;
 if(m.mode==='fall'){wrapped=clamp(m.age/.08);f=clamp((m.age-.06)/.36)*3;}
 else if(m.mode==='reform'){f=3*(1-clamp(m.age/.68));wrapped=1-clamp((m.age-.68)/.17);}
 else{const cycle=[3,4,5,4],t=m.age/.36,index=Math.floor(t)%4;return{wrapped,frame:cycle[index],next:cycle[(index+1)%4],blend:clamp((t%1-.83)/.17)};}
 return{wrapped,frame:Math.floor(f),next:Math.min(3,Math.floor(f)+1),blend:f%1};
}
function body(c,e,m){const p=bodyPose(m),draw=HimikoAngelAnimation.draw,y=m.y-8+Math.sin(m.time*2.4)*(4-3*p.wrapped),dx=e.hit>0&&p.wrapped?Math.sin(m.time*85)*1.3:0;
 if(!images['wing-wrap'].complete||!images['wing-wrap'].naturalWidth){draw(c,images.body,HimikoAngelAnimation.pose('grace-hover',m.time).frame,m.x,y,300);return;}
 // Blend frames on a transparent surface so the overlapping body remains opaque.
 bodyContext.clearRect(0,0,320,320);bodyContext.globalCompositeOperation='lighter';
 const paint=(im,frame,alpha)=>{if(alpha<=0)return;bodyContext.globalAlpha=alpha;bodyContext.drawImage(im,frame%3*320,Math.floor(frame/3)*320,320,320,0,0,320,320)};
 paint(images.body,HimikoAngelAnimation.pose('grace-hover',m.time).frame,1-p.wrapped);paint(images['wing-wrap'],p.frame,p.wrapped*(1-p.blend));paint(images['wing-wrap'],p.next,p.wrapped*p.blend);
 bodyContext.globalAlpha=1;bodyContext.globalCompositeOperation='source-over';c.drawImage(bodyBuffer,m.x+dx-150,y-308*300/320,300,300);
}
function sword(c,s,up){
 if(s.telegraph&&up){const a=s.telegraph;c.save();c.strokeStyle='#ffd4bd';c.fillStyle='#ffac8710';c.lineWidth=1.4;c.beginPath();if(a.shape==='arc'){c.moveTo(a.pivot.x,a.pivot.y);c.arc(a.pivot.x,a.pivot.y,124,a.a0,a.a1,a.side<0);c.closePath();c.fill();c.stroke();}else{c.lineWidth=a.kind==='cleave'?38:20;c.globalAlpha=.16;c.moveTo(a.origin.x,a.origin.y);c.lineTo(a.end.x+Math.cos(a.base)*62,a.end.y+Math.sin(a.base)*62);c.stroke();c.globalAlpha=.8;c.lineWidth=1;c.stroke();}c.globalAlpha=1;for(let i=0;i<a.total;i++){c.fillStyle=i<a.ordinal?'#ffe6ae':'#6b5870';c.beginPath();c.arc(a.target.x+(i-(a.total-1)/2)*10,a.target.y-72,2.3,0,TAU);c.fill();}c.restore();}
 // One connected ribbon follows the cutting edge; no pile of ghost swords.
 const edge=(f,r)=>({x:f.x+Math.cos(f.angle)*r,y:f.y+Math.sin(f.angle)*r});
 for(let i=1;i<s.trail.length;i++){const a=s.trail[i-1],b=s.trail[i];if(a.id!==b.id)continue;const ai=edge(a,12),ao=edge(a,62),bi=edge(b,12),bo=edge(b,62);c.save();c.globalAlpha=Math.max(0,1-b.age/.16)*.34;c.fillStyle='#88e7ff';c.beginPath();c.moveTo(ai.x,ai.y);c.lineTo(ao.x,ao.y);c.lineTo(bo.x,bo.y);c.lineTo(bi.x,bi.y);c.closePath();c.fill();c.globalAlpha*=1.8;c.strokeStyle='#e9fcff';c.lineWidth=1.8;c.beginPath();c.moveTo(ao.x,ao.y);c.lineTo(bo.x,bo.y);c.stroke();c.restore();}
 item(c,'sword',s.x,s.y,125,s.angle-Math.PI/2);
 if(s.telegraph?.progress>.82||s.active){const tip=edge(s,60);c.save();c.globalAlpha=s.active?.8:.55;c.fillStyle='#f9f5da';ellipse(c,tip.x,tip.y,3,3);c.fill();c.restore();}
}
function actor(c,e){const q=HimikoAngelGuard.record(e),m=q.model,t=m.time,s=m.sword,up=m.mode==='guard',open=m.mode==='open',reforming=m.mode==='reform',spent=open&&m.windowDamage>=m.quota/3-1e-7,fall=clamp(m.age/.42);
 c.save();ellipse(c,m.x,m.y+4,65,15);c.fillStyle='#00000066';c.fill();
 // A broken access seal replaces the defensive halo during the damage window.
 c.strokeStyle=open?'#ffc77d':'#78dbff';c.lineWidth=2;c.globalAlpha=.4;ellipse(c,m.x,m.y+4,82,24);c.stroke();c.globalAlpha=1;
 body(c,e,m);
 if(up||reforming){c.save();c.globalAlpha=reforming?clamp(m.age/.85):.28+(q.blockFlash||0)*3;c.strokeStyle='#93f1ff';c.lineWidth=2;ellipse(c,m.x,m.y-133,78,131);c.stroke();c.setLineDash([7,9]);c.lineDashOffset=-t*16;ellipse(c,m.x,m.y-133,84,136);c.stroke();c.setLineDash([]);c.beginPath();c.moveTo(m.x,m.y-145);c.quadraticCurveTo(m.x+25,m.y-65,m.shield.x,m.shield.y);c.stroke();c.restore();}
 sword(c,s,up);
 const down=m.mode==='fall'?fall:open||m.mode==='release'?1:reforming?1-clamp(m.age/.85):0;
 item(c,'shield',m.shield.x,m.shield.y+down*54,94,down*1.35,1-down*.3);
 if(up){const hp=m.shieldHP/m.shieldMax;c.fillStyle='#071421';c.fillRect(m.shield.x-39,m.shield.y-63,78,7);c.fillStyle='#9defff';c.fillRect(m.shield.x-37,m.shield.y-61,74*hp,3);if(hp<.65){c.save();c.translate(m.shield.x,m.shield.y);c.strokeStyle='#54ccff';c.lineWidth=2;c.beginPath();c.moveTo(-20,-20);c.lineTo(3,0);c.lineTo(-9,15);c.lineTo(12,32);if(hp<.3){c.moveTo(3,0);c.lineTo(21,-17)}c.stroke();c.restore()}if(q.shield?.hit>0){c.strokeStyle='#eaffff';c.lineWidth=3;ellipse(c,m.shield.x,m.shield.y,32,47);c.stroke()}}
 if(up&&m.shield.previous){const p=m.shield.previous;if(Math.hypot(p.x-m.shield.x,p.y-m.shield.y)>3){c.save();c.globalAlpha=.18;item(c,'shield',p.x,p.y,94);c.restore()}}
 for(const f of q.fx){const a=f.age/(f.kind==='intercept'?.32:1.3);if(a>=1)continue;c.save();c.globalAlpha=1-a;c.strokeStyle='#b2f5ff';c.lineWidth=6*(1-a);ellipse(c,f.x,f.y,28+a*(f.kind==='intercept'?18:76),38+a*(f.kind==='intercept'?18:76));c.stroke();for(let i=0;i<(f.kind==='intercept'?5:12);i++){const z=i*2.4;c.fillStyle=i%2?'#cbefff':'#eed391';c.fillRect(f.x+Math.cos(z)*a*70,f.y+Math.sin(z)*a*54+a*a*24,3,5)}c.restore()}
 c.textAlign='center';c.font='bold 11px system-ui';c.fillStyle=open?'#ffdda6':'#caf6ff';const message=up?'DERRUBE O ESCUDO':open?(spent?'BRECHA ESGOTADA · PROTEÇÃO RETORNANDO':'VULNERÁVEL · ATAQUE O ANJO'):m.mode==='fall'?'PROTEÇÃO ROMPIDA':m.mode==='release'?'CONTROLE PERDIDO':'RECONSTITUINDO ESCUDO';c.fillText(message,m.x,m.y+43);
 c.font='10px system-ui';c.fillStyle='#ddedfa';c.fillText('ABERTURAS APROVEITADAS '+m.cycles+' · MÍNIMO 3',m.x,m.y+59);
 if(open&&!spent){c.fillStyle='#342630';c.fillRect(m.x-65,m.y+67,130,4);c.fillStyle='#ffc77d';c.fillRect(m.x-65,m.y+67,130*clamp(1-m.age/4.2),4)}
 c.restore();
}
const detailed=drawDetailedVirus,has=hasDetailedVirus;drawDetailedVirus=function(e){if(e.angelShield)return;if(HimikoAngelGuard.owns(e))return actor(x,e);return detailed(e)};hasDetailedVirus=function(e){return HimikoAngelGuard.owns(e)||has(e)};if(globalThis.HimikoEnemyArt)globalThis.HimikoEnemyArt=Object.freeze({...HimikoEnemyArt,willDraw:hasDetailedVirus});
const grounding=drawEnemyGrounding;drawEnemyGrounding=function(e){if(!HimikoAngelGuard.owns(e))return grounding(e)};
globalThis.HimikoAngelGuardArt={ready,actor,images,bodyPose};
})();
