/* Six authored extraction poses play once, from approach to exhaustion. */
(()=>{'use strict';
 const sheet=new Image();sheet.src='assets/himiko/angel-pact-v1/pull.png';
 const clamp=t=>Math.max(0,Math.min(1,t)),ease=t=>{t=clamp(t);return t*t*(3-2*t);},mix=(a,b,t)=>a+(b-a)*t,TAU=Math.PI*2;
 const ready=()=>sheet.complete&&sheet.naturalWidth===960,hero=drawHimikoSprite;
 drawHimikoSprite=function(...args){return HimikoAngelPact.current()?true:hero(...args);};
 function glow(c,px,py,r,color,alpha=1){if(alpha<=0)return;c.save();c.globalCompositeOperation='lighter';c.globalAlpha=alpha;const g=c.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(px-r,py-r,r*2,r*2);c.restore();}
 function dot(c,px,py,r,color){c.fillStyle=color;c.beginPath();c.arc(px,py,r,0,TAU);c.fill();}
 function weapon(s,name){const p={...s.weapons[name]},t=s.age,chosen=s.choice===name,ritual=s.kind==='pact',extract=chosen&&ritual?ease((t-6.6)/.7):0,settle=chosen&&ritual?ease((t-8.25)/1.25):0;
  if(p.origin&&s.stage==='arrival'){const u=ease(t/1.25);p.x=mix(p.origin.x,p.x,u);p.y=mix(p.origin.y,p.y,u)-Math.sin(u*Math.PI)*24;p.groundY=mix(p.origin.groundY,p.groundY,u);}
  // Keep the original floor crack; seat the long blade with its hilt at hand height.
  p.y+=name==='sword'?28*(s.stage==='arrival'?ease(t/.6):1):0;p.y-=extract*31;
  if(chosen&&ritual&&name==='sword')p.y-=ease((t-6.95)/.7)*47;
  if(settle){p.x=mix(p.x,P.x+48,settle);p.y=mix(p.y,P.y-(name==='sword'?58:22),settle);p.height=mix(p.height,name==='sword'?112:73,settle);p.angle=mix(p.angle,0,settle);}
  p.alpha=s.choice==='refuse'?1-ease(t/1.5):ritual&&!chosen?1-ease((t-6.6)/1.3):1;
  if(chosen&&t>1.6&&t<6.6){const strain=ease((t-2.4)/3.7);p.x+=Math.sin(t*43)*.45*strain;p.angle+=Math.sin(t*35)*.007*strain;}return p;
 }
 const starts=[1.5,2.05,2.65,4.35,6.6,7.45];
 function pose(t){let frame=0;while(frame<5&&t>=starts[frame+1])frame++;return{frame,previous:Math.max(0,frame-1),blend:frame?ease((t-starts[frame])/.22):1};}
 function actor(c,s){c.save();c.fillStyle='#09061577';c.beginPath();c.ellipse(P.x,P.y+20,22,7,0,0,TAU);c.fill();
  if(s.kind!=='pact'||s.age<1.5||!ready()){c.translate(P.x,P.y);hero();c.restore();return;}
  const p=pose(s.age),strain=s.age>=2.5&&s.age<6.6?Math.sin(s.age*38)*.35:0,size=98;c.translate(P.x+strain,P.y+20);c.scale(s.facing,1);
  const handX=[254,221,188,230,190,160],frame=(n,a)=>{c.save();c.globalAlpha=a;const grip=n>0&&n<5?24-(handX[n]-160)*size/320:0;c.drawImage(sheet,n%3*320,Math.floor(n/3)*320,320,320,-size/2+grip,-size*308/320,size,size);c.restore();};
  if(p.blend<1)frame(p.previous,1-p.blend);frame(p.frame,p.blend);c.restore();
 }
 function flow(c,s,p){const t=s.age,u=clamp((t-2.5)/4.1);if(t<2.5||t>7.1)return;const fade=ease((t-2.5)/.4)*(1-ease((t-6.6)/.5)),life=s.choice==='shield',color=life?'#ff739f':'#b3eaff',core=life?'#fff0ed':'#fff8c6',sx=P.x,sy=P.y-29,tx=p.x,ty=p.y-(life?0:32);
  glow(c,sx,sy,26,color,.2*fade*(1-u));glow(c,tx,ty,26+u*20,color,(.15+u*.3)*fade);c.save();c.globalCompositeOperation='lighter';
  for(let lane=0;lane<3;lane++){c.globalAlpha=.17*fade;c.strokeStyle=color;c.lineWidth=.6;c.beginPath();c.moveTo(sx,sy);c.bezierCurveTo(sx-s.facing*15,sy-30-lane*8,tx+s.facing*16,ty-24-lane*6,tx,ty);c.stroke();}
  for(let i=0;i<16;i++){const v=((t-2.5)*(.49+(i%4)*.09)+i*.618)%1,a=i*2.399,curve=Math.sin(v*Math.PI),px=mix(sx,tx,v)+Math.cos(a)*curve*25,py=mix(sy,ty,v)-curve*(14+i%5*7),alpha=fade*Math.sin(Math.PI*v);glow(c,px,py,6,color,alpha*.3);c.globalAlpha=alpha*.8;dot(c,px,py,1.6+(i%3)*.35,color);dot(c,px,py,.7,core);}c.restore();
 }
 function world(c,s){
  for(const name of ['sword','shield']){const p=weapon(s,name);HimikoAngelJudgmentArt.scar(c,p,s.kind==='pact'&&s.age>2.5?.5:0);glow(c,p.x,p.groundY-4,34,name==='sword'?'#b3e9ff':'#e797c7',.12*p.alpha);}
  actor(c,s);
  for(const name of ['sword','shield']){const p=weapon(s,name);HimikoAngelJudgmentArt.item(c,name,p,true);
   const dissolve=s.choice==='refuse'?clamp(s.age/1.5):s.kind==='pact'&&s.choice!==name?clamp((s.age-6.6)/1.3):0;
   if(dissolve>0&&dissolve<1){c.save();c.globalCompositeOperation='lighter';c.globalAlpha=Math.sin(dissolve*Math.PI);for(let i=0;i<36;i++){const a=i*2.399;dot(c,p.x+Math.cos(a)*(8+dissolve*48),p.y+(i%9-4)*9-dissolve*38,1.1+i%2,'#c7eaff');}c.restore();}
  }
  if(s.kind==='pact'){const p=weapon(s,s.choice);flow(c,s,p);const age=s.age-6.6;if(age>=0&&age<.85){const u=age/.85;c.save();c.globalAlpha=1-u;c.strokeStyle=s.choice==='shield'?'#ffb6ce':'#d8faff';c.lineWidth=1.6;c.beginPath();c.ellipse(p.x,p.groundY,8+u*57,3+u*18,0,0,TAU);c.stroke();for(let i=0;i<16;i++){const a=i*2.399;c.fillStyle=i%3?'#8a839d':'#e1eaff';c.fillRect(p.x+Math.cos(a)*u*40,p.groundY+Math.sin(a)*u*13-Math.sin(u*Math.PI)*21,2+i%3,3);}c.restore();}}
 }
 const camera=HimikoCamera;
 globalThis.HimikoCamera=Object.freeze({...camera,frame(shake=0,now){const base=camera.frame(shake,now),s=HimikoAngelPact.current();if(!s)return base;if(globalThis.HimikoSettings?.get?.().cinematicCamera===false)return{...base,cinematic:'angel-pact'};
  const ritual=s.kind==='pact',approach=ritual?ease(s.age/1.6):0,arrival=s.stage==='arrival'?ease(s.age/.7):1,end=ritual?ease((s.age-8.9)/.6):s.choice==='refuse'?ease((s.age-1.2)/.45):0,w=arrival*(1-end),fx=mix(s.middle.x,P.x+12*(s.facing||1),approach),fy=mix(s.y+25,P.y-30,approach);
  return{...base,zoom:1+mix(.28,.9,approach)*w,focusX:(fx-W/2)*w,focusY:(fy-H/2)*w,shakeX:0,shakeY:0,cinematic:'angel-pact'};
 }});
 function companion(c){if(!HimikoAngelRelic.active())return;const m=HimikoAngelRelic.sword(),s=HimikoAngelRelic.shield();
  if(m){c.save();c.globalCompositeOperation='lighter';const trail=m.trail||[];for(let i=1;i<trail.length;i++){const a=trail[i-1],b=trail[i];if(!Number.isFinite(a.x)||!Number.isFinite(b.x))continue;c.strokeStyle='#b7eaff';c.globalAlpha=i/trail.length*.45;c.lineWidth=2.5;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();}c.restore();glow(c,m.x,m.y,23,'#9bdfff',.17);HimikoAngelJudgmentArt.item(c,'sword',{x:m.x,y:m.y,height:112,angle:m.angle-Math.PI/2,alpha:1});}
  if(s){const broken=s.down>0,p={x:s.x,y:s.y+(broken?24:0),height:73,angle:broken?1.25:0,alpha:broken?.3:1};if(s.flash)glow(c,s.x,s.y,42,'#b8f4ff',s.flash*3);HimikoAngelJudgmentArt.item(c,'shield',p);c.save();c.fillStyle='#120e23';c.fillRect(s.x-17,s.y+43,34,3);c.fillStyle=broken?'#bd8aca':'#b1eaff';c.fillRect(s.x-17,s.y+43,34*(broken?1-s.down/8:s.hp/s.max),3);c.restore();}
 }
 const base=draw;draw=function(...args){const result=base(...args),s=HimikoAngelPact.current();if(!s){if(HimikoAngelRelic.active()){x.save();HimikoCamera.apply(x,HimikoCamera.frame(0));companion(x);x.restore();}return result;}
  x.save();x.fillStyle='#07061399';x.fillRect(0,0,W,H);x.restore();x.save();HimikoCamera.apply(x,HimikoCamera.frame(0));world(x,s);x.restore();
  x.save();x.fillStyle='#05040af2';x.fillRect(0,0,W,34);x.fillRect(0,H-43,W,43);x.textAlign='center';x.fillStyle='#ece5fb';x.font='600 12px system-ui';
  const title=s.stage==='arrival'?'DUAS RELÍQUIAS. UM PREÇO.':s.stage==='choice'?'O PODER NÃO É UMA DÁDIVA':s.choice==='refuse'?'SUA VIDA. SUA FORÇA. SUA ESCOLHA.':s.age<2.5?'AS ARMAS RESISTEM':s.age<6.6?(s.choice==='sword'?'A ESPADA RECLAMA SUA FORÇA':'O ESCUDO RECLAMA SUA VIDA'):s.age<7.45?'O PACTO FOI SELADO':'O PODER AGORA CAMINHA COM VOCÊ';x.fillText(title,W/2,H-17);
  if(s.kind==='pact'&&s.age>=2.5){const life=s.choice==='shield',before=life?s.before.maxHp:s.before.damage,value=mix(before,life?HimikoAngelPact.afterHalf(before):before*.5,ease((s.age-2.5)/4.1));x.fillStyle=life?'#ffb3cc':'#c9efff';x.font='600 15px system-ui';x.fillText(`${life?'VIDA MÁXIMA':'ATAQUE'}  ${Number(value.toFixed(1)).toLocaleString('pt-BR')}`,W/2,24);}
  x.restore();return result;
 };
 globalThis.HimikoAngelPactArt=Object.freeze({ready,sheet,pose,weapon,world,companion});
})();
