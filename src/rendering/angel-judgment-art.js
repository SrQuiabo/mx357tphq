(()=>{'use strict';
 const TAU=Math.PI*2,clamp=t=>Math.max(0,Math.min(1,t)),smooth=t=>{t=clamp(t);return t*t*(3-2*t);},mix=(a,b,t)=>a+(b-a)*t;
 const sheet=new Image();sheet.src='assets/bosses/corrupted-angel/judgment-v1/plant.png';
 const ready=()=>sheet.complete&&sheet.naturalWidth===960;
 const current=()=>HimikoAngelJudgment.current(),scene=e=>HimikoAngelJudgment.record(e).transition;
 const frames=[0,.6,1.36,2.15,3.1,4.15];
 function pose(t){let frame=0;while(frame<5&&t>=frames[frame+1])frame++;return{frame,previous:Math.max(0,frame-1),blend:frame?smooth((t-frames[frame])/.18):1};}
 function item(c,name,p,buried=false){
  const im=HimikoAngelGuardArt.images[name];if(!im?.complete||!im.naturalWidth)return;
  c.save();if(buried){c.beginPath();c.rect(p.x-200,p.groundY-600,400,602);c.clip();}
  c.translate(p.x,p.y);c.rotate(p.angle);c.globalAlpha*=p.alpha??1;
  const w=p.height*im.naturalWidth/im.naturalHeight;c.drawImage(im,-w/2,-p.height/2,w,p.height);c.restore();
 }
 function scar(c,p,power=0){
  c.save();c.translate(p.x,p.groundY);c.fillStyle='#05030bc9';c.beginPath();c.ellipse(0,0,21,6,0,0,TAU);c.fill();
  for(let i=0;i<7;i++){const a=i*2.399;c.strokeStyle='#0a0712';c.lineWidth=2.4;c.beginPath();c.moveTo(Math.cos(a)*4,Math.sin(a)*2);c.lineTo(Math.cos(a)*16,Math.sin(a)*7);c.lineTo(Math.cos(a+.16)*26,Math.sin(a+.16)*10);c.stroke();if(power){c.strokeStyle='#b4f1ff';c.globalAlpha=power*.75;c.lineWidth=.65;c.stroke();c.globalAlpha=1;}}
  c.restore();
 }
 function groundWeapons(c,weapons){for(const name of ['sword','shield']){scar(c,weapons[name]);item(c,name,weapons[name],true);}}
 function drawGround(c){for(const e of enemies){const q=HimikoAngelJudgment.record(e);if(!q||q.transition||e.dead||globalThis.HimikoAngelFinale?.current()===e)continue;groundWeapons(c,q.weapons);}}
 function weaponPose(f,name){
  const p=f.weapons[name],sword=name==='sword',at=sword?1.46:1.58,t=f.age;
  const lift=smooth((t-.55)/.64),slam=smooth((t-(at-.19))/.19);
  const holdX=f.x+(sword?-76:70)*f.facing,raisedX=f.x+(sword?-39:40)*f.facing;
  return{...p,x:mix(mix(holdX,raisedX,lift),p.x,slam),y:mix(mix(f.y-(sword?79:91),f.y-132,lift),p.y,slam),angle:mix((sword?.18:-.12)*f.facing,p.angle,slam)};
 }
 function world(c,e){
  const f=scene(e),t=f.age,p=pose(t),fade=smooth((t-4.78)/.45);
  c.save();c.fillStyle='#00000066';c.beginPath();c.ellipse(f.x,f.y+3,64,14,0,0,TAU);c.fill();
  if(ready()){
   const drawFrame=(frame,alpha)=>{c.save();c.globalAlpha=alpha;HimikoAngelAnimation.draw(c,sheet,frame,f.x,f.y,285,f.facing);c.restore();};
   if(p.blend<1)drawFrame(p.previous,(1-p.blend)*(1-fade));drawFrame(p.frame,p.blend*(1-fade));
  }
  if(fade){c.save();c.globalAlpha=fade;HimikoAngelAnimation.draw(c,HimikoAngelFeralArt.images.roar,5,f.x,f.y,250,f.facing);c.restore();}
  for(const name of ['sword','shield']){
   const age=t-(name==='sword'?1.46:1.58),p=weaponPose(f,name);
   if(age>=0){scar(c,p,Math.exp(-age*3));if(age<.8){const u=age/.8;c.save();c.globalAlpha=(1-u)*.8;c.strokeStyle='#b5edff';c.lineWidth=2*(1-u);c.beginPath();c.ellipse(p.x,p.groundY,8+u*75,3+u*23,0,0,TAU);c.stroke();for(let i=0;i<13;i++){const a=i*2.399,r=18+u*43;c.fillStyle=i%3?'#aab3c9':'#e3f9ff';c.fillRect(p.x+Math.cos(a)*r,p.groundY+Math.sin(a)*r*.3-Math.sin(u*Math.PI)*25,2+i%3,3);}c.restore();}}
   item(c,name,p,age>=0);
  }
  if(t>=3.1){const u=t-3.1;c.save();for(let i=0;i<30;i++){const side=i%2?-1:1,a=i*2.399,r=u*(28+i%5*11);c.globalAlpha=clamp(1-u/2.3)*.8;c.fillStyle=i%4?'#dbe5f6':'#bd66ed';c.save();c.translate(f.x+side*(45+r),f.y-180+Math.sin(a)*45+u*u*22);c.rotate(a+u*side*1.2);c.beginPath();c.ellipse(0,0,2,7+i%5,0,0,TAU);c.fill();c.restore();}c.restore();}
  c.restore();
 }
 const camera=HimikoCamera;
 globalThis.HimikoCamera=Object.freeze({...camera,frame(shake=0,now){const base=camera.frame(shake,now),e=current();if(!e)return base;const f=scene(e),t=f.age,w=Math.min(smooth(t/.65),smooth((5.4-t)/.6)),enabled=globalThis.HimikoSettings?.get?.().cinematicCamera!==false;
  const impact=Math.max(...[1.46,1.58,3.1].map(at=>t>=at?Math.exp(-(t-at)*9)*4:0)),j=globalThis.HimikoSettings?.get?.().screenShake===false?0:impact;
  return{...base,zoom:1+(enabled?.21:0)*w,focusX:enabled?(f.x-W/2)*w:0,focusY:enabled?(f.y-140-H/2)*w:0,shakeX:Math.sin(t*89)*j,shakeY:Math.cos(t*73)*j*.65,cinematic:'angel-weapons-planted'};
 }});
 const actorBase=drawDetailedVirus;drawDetailedVirus=function(e){if(current()===e)return true;return actorBase(e);};
 const drawBase=draw;draw=function(){const result=drawBase(),e=current();if(!e)return result;const f=scene(e),w=Math.min(smooth(f.age/.55),smooth((5.4-f.age)/.6));
  x.save();x.fillStyle='#080717';x.globalAlpha=.43*w;x.fillRect(0,0,W,H);x.restore();x.save();HimikoCamera.apply(x,HimikoCamera.frame(0));world(x,e);x.restore();
  x.save();x.globalAlpha=.96*w;x.fillStyle='#05020a';x.fillRect(0,0,W,35);x.fillRect(0,H-44,W,44);x.fillStyle='#e7def9';x.font='600 12px system-ui';x.textAlign='center';x.fillText(f.age<1.46?'O ANJO ABANDONA SUAS ARMAS':f.age<3.1?'O PODER JÁ NÃO OBEDECE':'ASAS CAÍDAS · INSTINTO DESPERTO',W/2,H-18);x.restore();return result;
 };
 globalThis.HimikoAngelJudgmentArt=Object.freeze({ready,sheet,pose,item,scar,groundWeapons,drawGround,weaponPose,world});
})();
