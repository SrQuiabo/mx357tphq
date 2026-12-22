/* Per-boss attack accents. Presentation only: no extra damage, timers or camera lock. */
(()=>{'use strict';
const records=new WeakMap(),MAX=48,TAU=Math.PI*2;
const colors=['#ff6fd7','#bb91ff','#ff9c62','#ffca83','#a4e0ab'];
const handles=e=>!!e?.boss&&!e.finalDuel&&e.bossIdentity>=0&&e.bossIdentity<5;
const clamp=v=>Math.max(0,Math.min(1,v));
function rec(e){let q=records.get(e);if(!q){q={time:0,stage:e.identityStage||1,fx:[],shots:new Set(),modules:new Set(),warning:null};records.set(e,q)}return q}
function cue(e,kind,px=e.x,py=e.y,angle=0){const q=rec(e);q.fx.push({kind,x:px,y:py,angle,age:0,duration:kind==='stage'?1.05:kind==='impact'?.24:.55});if(q.fx.length>MAX)q.fx.splice(0,q.fx.length-MAX)}
function line(ctx,points,color,width=2){ctx.beginPath();points.forEach(([px,py],i)=>i?ctx.lineTo(px,py):ctx.moveTo(px,py));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
function diamond(ctx,px,py,r,color){ctx.beginPath();ctx.moveTo(px+r,py);ctx.lineTo(px,py-r*.65);ctx.lineTo(px-r,py);ctx.lineTo(px,py+r*.65);ctx.closePath();ctx.fillStyle=color;ctx.fill()}
function arc(ctx,px,py,r,color,ratio=.55,start=0,end=TAU){ctx.beginPath();ctx.ellipse(px,py,Math.max(.1,r),Math.max(.1,r*ratio),0,start,end);ctx.strokeStyle=color;ctx.lineWidth=2;ctx.stroke()}
function attach(e,from,special=false){if(!handles(e))return;let used=new Set();for(let i=from;i<enemyBullets.length;i++){const b=enemyBullets[i];b.pantheonOwner=e;b.pantheonId=e.bossIdentity;rec(e).shots.add(b);const key=Math.round(b.x/12)+':'+Math.round(b.y/12);if(!used.has(key)&&used.size<8){used.add(key);cue(e,'muzzle',b.x,b.y,Math.atan2(b.vy,b.vx))}}if(special)cue(e,'special')}
const shoot=enemyShoot;enemyShoot=function(e){const from=enemyBullets.length,r=shoot(e);attach(e,from);return r};
const signature=executeBossSignature;executeBossSignature=function(e){const from=enemyBullets.length,r=signature(e);attach(e,from,true);return r};
// Botnet emits directly from its articulated modules; tag at the actual launch point.
const projectile=bossProjectile;bossProjectile=function(e,...args){const r=projectile(e,...args);if(handles(e)&&(e.bossIdentity===1||e.bossIdentity===4))attach(e,enemyBullets.length-1);return r};
function tick(e,dt){if(paused||P.freeze>0||!(dt>0))return;const q=rec(e);q.time+=Math.min(.05,dt);q.fx=q.fx.filter(f=>(f.age+=Math.min(.05,dt))<f.duration);
if(e.dead){q.fx=[];q.shots.clear();return}
const stage=e.bossIdentity===4?HimikoBotnetBattle.model(e).stage:e.identityStage||1;
if(stage>q.stage){q.fx=[];cue(e,'stage');q.stage=stage}
const current=new Set(enemyBullets.filter(b=>b.pantheonOwner===e));let impacts=0;for(const b of q.shots)if(!current.has(b)&&impacts++<5&&b.x>0&&b.x<W&&b.y>0&&b.y<H)cue(e,'impact',b.x,b.y);q.shots=current;
if(e.bossIdentity===4){const m=HimikoBotnetBattle.model(e),w=m.warning;
if(q.warning&&!w){cue(e,'breach',q.warning.a.x*W/1000,q.warning.a.y*H/630);cue(e,'breach',q.warning.b.x*W/1000,q.warning.b.y*H/630)}q.warning=w;
if(m.stage===3)for(const s of m.segments())if(s.hp<=0&&!q.modules.has(s.id)){q.modules.add(s.id);cue(e,'break',s.x*W/1000,s.y*H/630)}
}}
const updateBase=updateEnemy;updateEnemy=function(e,dt){if(handles(e))rec(e);const r=updateBase(e,dt);if(handles(e))tick(e,dt);return r};
function emblem(ctx,id,px,py,r,angle,color){ctx.save();ctx.translate(px,py);ctx.rotate(angle);ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=2;
if(id===0){line(ctx,[[-r,r*.5],[-r,-r*.5],[-r*.4,0],[0,-r],[r*.4,0],[r,-r*.5],[r,r*.5],[-r,r*.5]],color)}
else if(id===1){for(let i=-1;i<=1;i++)line(ctx,[[i*5,-r],[i*5+3,0],[i*5-1,r]],color,2)}
else if(id===2){ctx.strokeRect(-r,-r*.6,r*2,r*1.2);line(ctx,[[-r*.5,0],[r*.5,0]],color)}
else if(id===3){ctx.strokeRect(-r*.65,-r*.1,r*1.3,r);ctx.beginPath();ctx.arc(0,-r*.1,r*.45,Math.PI,TAU);ctx.stroke()}
else{diamond(ctx,0,0,r,color);ctx.fillStyle='#15352d';ctx.fillRect(-r*.4,-r*.25,r*.8,r*.5)}ctx.restore()}
function effect(ctx,e,f){const id=e.bossIdentity,c=colors[id],p=clamp(f.age/f.duration),fade=1-p;ctx.save();ctx.globalAlpha*=fade;
if(f.kind==='muzzle'){
ctx.translate(f.x,f.y);ctx.rotate(f.angle);line(ctx,[[4,-8*(1-p)],[16+p*14,0],[4,8*(1-p)]],c,3);line(ctx,[[0,0],[20+p*12,0]],'#fff1dd',2);
if(id===0||id===3)emblem(ctx,id,0,0,10+12*p,p,c);
else if(id===1)for(let i=-1;i<=1;i++)line(ctx,[[0,i*6],[12+p*24,i*(8+p*9)]],c,2);
else if(id===2)for(let side of[-1,1])line(ctx,[[6,side*10],[13,side*10],[13,side*5]],c,2);
}else if(f.kind==='impact'){
for(let i=0;i<6;i++){const a=i*TAU/6,d=3+p*17;diamond(ctx,f.x+Math.cos(a)*d,f.y+Math.sin(a)*d,2*(1-p)+.5,i%2?c:'#ffeadd')}
}else if(f.kind==='stage'){
// Five distinct local phase ruptures, while the arena remains readable.
for(let i=0;i<(id===1?3:8);i++){const a=i*TAU/(id===1?3:8),r=65+p*75,px=f.x+Math.cos(a)*r,py=f.y+Math.sin(a)*r*.55-p*22;
emblem(ctx,id,px,py,9*(1-p)+3,a*(id===3?0:1)+p,c);
if(id===1||id===4)line(ctx,[[f.x+Math.cos(a)*25,f.y+Math.sin(a)*14],[px-6,py+8],[px,py]],c,1.5)}
}else{
const large=f.kind==='special',radius=(large?42:15)+Math.sqrt(p)*(large?60:35);
for(let i=0;i<8;i++){const a=i*TAU/8;arc(ctx,f.x,f.y,radius,c,.45,a,a+.36);diamond(ctx,f.x+Math.cos(a)*radius,f.y+Math.sin(a)*radius*.45-Math.sin(p*Math.PI)*16,2+(i%3),c)}
if(id===2&&large)for(let i=0;i<4;i++)emblem(ctx,id,f.x+Math.cos(i*Math.PI/2)*radius,f.y+Math.sin(i*Math.PI/2)*radius*.6,12,p,c);
if(id===3&&large)for(let side of[-1,1])for(let i=0;i<5;i++){const xx=f.x+side*(20+i*13+p*25),yy=f.y-10+Math.sin(i*.7+p*3)*8;ctx.strokeStyle=c;ctx.lineWidth=1.5;ctx.strokeRect(xx-4,yy-2,8,4)}
}ctx.restore()}
function under(ctx,e){if(!handles(e)||e.dead||e.bossIdentity===0)return;const q=rec(e),id=e.bossIdentity,c=colors[id];
if(id===4){const m=HimikoBotnetBattle.model(e),w=m.warning;ctx.save();
if(w){const p=clamp(1-w.remaining/(w.arch?1.05:.85));for(const point of[w.a,w.b]){const px=point.x*W/1000,py=point.y*H/630;ctx.globalAlpha=.25+p*.4;arc(ctx,px,py,34,c,.45);for(let i=0;i<8;i++){const a=i*TAU/8+q.time;diamond(ctx,px+Math.cos(a)*(45-p*12),py+Math.sin(a)*(45-p*12)*.45,2+p*2,c)}}}
if(m.mode==='forming'){ctx.globalAlpha=.3;for(let i=0;i<12;i++){const a=i*TAU/12-m.time*2,r=70+(1-clamp(m.formation/6))*140;emblem(ctx,4,m.center.x*W/1000+Math.cos(a)*r,m.center.y*H/630+Math.sin(a)*r*.6,4,a,c)}}ctx.restore();}
for(const f of q.fx)effect(ctx,e,f);
}
function over(ctx,e){if(!handles(e)||e.dead||e.bossIdentity===4||e.bossIdentity===0)return;const q=rec(e),special=e.identityCharge>0,remaining=special?e.identityCharge:e.tele;if(!(remaining>0))return;
const p=clamp(1-remaining/Math.max(.01,special?e.presentationChargeMax||1.2:e.presentationTeleMax||.8)),id=e.bossIdentity;
let points=[{x:e.x,y:e.y-10}];if(id===0)points=[{x:e.x,y:e.y-58}];if(id===1){const heads=HimikoHydraAnimation.snapshot(e).active;points=heads.flatMap((on,i)=>on?[HimikoHydraAnimation.mouth(e,i)]:[])}
ctx.save();ctx.globalAlpha=.35+p*.45;for(const o of points){for(let i=0;i<5;i++){const a=i*TAU/5+q.time*(id===3?-1:1),r=22*(1-p)+7;diamond(ctx,o.x+Math.cos(a)*r,o.y+Math.sin(a)*r,1+p,colors[id])}}ctx.restore();}
const detailed=drawDetailedVirus;drawDetailedVirus=function(e){if(!handles(e))return detailed(e);under(x,e);const r=detailed(e);over(x,e);return r};
const rootkit=HimikoRootkitRenderer;globalThis.HimikoRootkitRenderer=Object.freeze({...rootkit,draw(e){under(x,e);const r=rootkit.draw(e);over(x,e);return r}});
const baseBullet=drawBullet;drawBullet=function(b){if(b.hydraOwner&&HimikoHydraAnimation.drawProjectile(b))return;if(!b.pantheonOwner)return baseBullet(b);const id=b.pantheonId,c=colors[id],r=b.r||4; x.save();x.translate(b.x,b.y);x.rotate(Math.atan2(b.vy||0,b.vx||1));
x.globalAlpha*=.45;line(x,[[-r*4,0],[-r,0]],c,Math.max(2,r));x.globalAlpha/=.45;
if(id===0){diamond(x,0,0,r+1,c);line(x,[[-r,-r],[0,-r-3],[r,-r]],c,1)}
else if(id===1){x.fillStyle='#241b37';x.beginPath();x.arc(0,0,r+1,0,TAU);x.fill();for(let i=0;i<3;i++)line(x,[[-r+i*3,-r],[i*3,0],[-r+i*3,r]],c,1.5)}
else if(id===2){x.fillStyle='#482422';x.fillRect(-r,-r,r*2,r*2);x.strokeStyle=c;x.lineWidth=1.5;x.strokeRect(-r,-r,r*2,r*2)}
else if(id===3){emblem(x,id,0,0,r+1,0,c)}else{emblem(x,id,0,0,r+1,0,c)}
x.fillStyle='#fff0dc';x.fillRect(-1,-1,2,2);
if(typeof projectilePierceLevel==='function'&&projectilePierceLevel(b)>Math.max(0,Math.floor(P.pierce||0)))line(x,[[-r-7,-3],[-r-4,0],[-r-7,3]],'#ffe6a3',1.2);x.restore();};
globalThis.HimikoPantheonVfx=Object.freeze({handles,tick,cue,under,over,MAX,snapshot:e=>{const q=rec(e);return{time:q.time,stage:q.stage,effects:q.fx.length,kinds:q.fx.map(f=>f.kind)}}});
})();
