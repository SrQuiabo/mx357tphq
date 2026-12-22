(()=>{'use strict';
const images={};for(const key of ['sovereign-combo','sovereign-dive']){const im=new Image();im.src='assets/bosses/corrupted-angel/animation-v1/'+key+'.png';images[key]=im;}
const ready=()=>Object.values(images).every(i=>i.complete&&i.naturalWidth),clamp=t=>Math.max(0,Math.min(1,t)),TAU=Math.PI*2;
function circle(c,x,y,r){c.beginPath();c.arc(x,y,r,0,TAU)}
function hazards(c,m){for(const h of m.hazards){const warning=h.age<h.warning,t=clamp((h.age-h.warning)/h.life);c.save();c.strokeStyle=warning?'#ffd09a':'#c3f7ff';c.fillStyle=warning?'#ffa26415':'#baf4ff38';c.lineWidth=warning?1.5:4;c.globalAlpha=warning?.8:1-t*.8;
 if(h.kind==='arc'){const a0=h.angle-h.spread,a1=h.angle+h.spread;c.beginPath();c.moveTo(h.x,h.y);c.arc(h.x,h.y,h.r,a0,a1);c.closePath();if(warning){c.fill();c.stroke();}else{const angle=h.side>0?a0+(a1-a0)*t:a1-(a1-a0)*t;c.beginPath();c.arc(h.x,h.y,h.r*.86,angle-h.side*.58,angle,h.side<0);c.lineWidth=17;c.strokeStyle='#8bdfff66';c.stroke();c.lineWidth=3;c.strokeStyle='#efffff';c.stroke();}}
 else if(h.kind==='lane'){c.beginPath();c.moveTo(h.x,h.y);c.lineTo(h.tx,h.ty);c.lineWidth=h.r*2;c.globalAlpha=warning?.13:.23;c.stroke();c.globalAlpha=.85;c.lineWidth=2;c.stroke();}
 else if(h.kind==='bolt'){if(warning){c.beginPath();c.moveTo(h.x,h.y);c.lineTo(h.x+Math.cos(h.angle)*90,h.y+Math.sin(h.angle)*90);c.stroke();}else{c.translate(h.x,h.y);c.rotate(h.angle);c.fillStyle='#dcfaff';c.beginPath();c.moveTo(15,0);c.lineTo(-11,-5);c.lineTo(-4,0);c.lineTo(-11,5);c.closePath();c.fill();c.strokeStyle='#7fe4ff77';c.lineWidth=3;c.beginPath();c.moveTo(-8,0);c.lineTo(-29,0);c.stroke();}}
 else if(h.kind==='ring'){circle(c,h.x,h.y,warning?25:t*h.r);c.lineWidth=warning?2:12;c.stroke();}
 else{circle(c,h.x,h.y,h.r*(warning?1:1+t*.15));c.fill();c.stroke();c.save();c.translate(h.x,h.y);c.rotate(m.time*.6);c.strokeRect(-h.r*.48,-h.r*.48,h.r*.96,h.r*.96);c.restore();if(!warning){c.strokeStyle='#e9ffff';c.lineWidth=7*(1-t);c.beginPath();c.moveTo(h.x,h.y);c.lineTo(h.x,h.y-110*(1-t));c.stroke();}else{circle(c,h.x,h.y,h.r*clamp(h.age/h.warning));c.globalAlpha=.35;c.stroke();}}
 c.restore();}}
function actor(c,e){const m=HimikoAngelSovereign.record(e).model;c.save();c.fillStyle='#00000055';c.beginPath();c.ellipse(m.x,m.y+3,50/(1+m.lift/300),13/(1+m.lift/300),0,0,TAU);c.fill();hazards(c,m);
 const a=m.attack;if(a?.kind==='dive'&&a.age>=.72&&a.age<1.15){c.strokeStyle='#ffe1af';c.lineWidth=2;circle(c,a.target.x,a.target.y,86);c.stroke();}
 if(!m.hidden){HimikoAngelAnimation.draw(c,images[m.action],m.frame,m.x,m.y-m.lift,275,m.facing);}
 if(a?.kind==='dive'&&a.age>=1.6&&a.age<1.84){c.strokeStyle='#a0ecff99';c.lineWidth=14;c.beginPath();c.moveTo(m.x-80*m.facing,m.y-m.lift-160);c.lineTo(m.x,m.y-m.lift-35);c.stroke();}
 c.font='bold 11px system-ui';c.textAlign='center';c.fillStyle='#e2ecff';c.fillText(a?HimikoAngelSovereignModel.labels[a.kind]:'PERSEGUIÇÃO',m.x,m.y+34);c.restore();}
const detailed=drawDetailedVirus,has=hasDetailedVirus;drawDetailedVirus=function(e){if(HimikoAngelSovereign.handles(e))return actor(x,e);return detailed(e)};hasDetailedVirus=function(e){return HimikoAngelSovereign.handles(e)||has(e)};if(globalThis.HimikoEnemyArt)globalThis.HimikoEnemyArt=Object.freeze({...HimikoEnemyArt,willDraw:hasDetailedVirus});
const ground=drawEnemyGrounding;drawEnemyGrounding=function(e){if(!HimikoAngelSovereign.handles(e))return ground(e)};
globalThis.HimikoAngelSovereignArt={ready,actor};
})();
