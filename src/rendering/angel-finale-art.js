/* Twelve authored beast poses, plus continuous energy, gravity and cinematic camera. */
(()=>{'use strict';
const TAU=Math.PI*2,clamp=t=>Math.max(0,Math.min(1,t)),smooth=t=>{t=clamp(t);return t*t*(3-2*t);},mix=(a,b,t)=>a+(b-a)*t;
const images={};for(const name of ['emerge','overload']){const im=new Image();im.src='assets/bosses/corrupted-angel/finale-v3/'+name+'.png?v=3';images[name]=im;}
const ready=()=>Object.values(images).every(im=>im.complete&&im.naturalWidth===960);
const blend=document.createElement('canvas');blend.width=blend.height=320;const bc=blend.getContext('2d');
const film=[
 [6.25,'emerge',0],[6.69,'emerge',1],[7.03,'emerge',2],[7.38,'emerge',3],[7.79,'emerge',4],[8.21,'emerge',5],
 [8.65,'overload',0],[9.85,'overload',1],
 [13.46,'overload',2],[13.92,'overload',3],[14.32,'overload',4],[14.78,'overload',5]
];
function pose(t){let i=0;while(i<film.length-1&&t>=film[i+1][0])i++;const f=film[i],previous=film[Math.max(0,i-1)];return{sheet:f[1],frame:f[2],previousSheet:previous[1],previousFrame:previous[2],blend:i?smooth((t-f[0])/.12):1};}
const current=()=>HimikoAngelFinale.current();
const rec=e=>HimikoAngelFeral.record(e).finale;
function circle(c,x,y,r){c.beginPath();c.arc(x,y,Math.max(.01,r),0,TAU);}
function glow(c,x,y,r,color,alpha=1){c.save();c.globalAlpha*=clamp(alpha);c.globalCompositeOperation='lighter';const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'rgba(60,0,110,0)');c.fillStyle=g;circle(c,x,y,r);c.fill();c.restore();}
function path(c,points){c.beginPath();points.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));}
function pulse(t){return Math.max(0,...HimikoAngelFinale.pulseTimes.map(at=>t>=at?Math.exp(-(t-at)*7):0));}
function flash(t){const a=t-6.25,b=t-15.35,d=t-13.15;return Math.max(a>=0&&a<1.1?Math.sin(Math.PI*clamp(a/.13)/2)*Math.exp(-Math.max(0,a-.13)*5)*.8:0,b>=0&&b<.9?Math.exp(-b*7)*.76:0,d>=0&&d<.2?Math.exp(-d*22)*.18:0);}
function cameraWeight(t){return Math.min(smooth(t/1.5),smooth((HimikoAngelFinale.duration-t)/1.7));}
const camera=HimikoCamera;
globalThis.HimikoCamera=Object.freeze({...camera,frame(shake=0,now){
 const base=camera.frame(shake,now),e=current();if(!e)return base;
 const f=rec(e),t=f.age,w=cameraWeight(t),enabled=globalThis.HimikoSettings?.get?.().cinematicCamera!==false;
 const impact=Math.max(pulse(t)*2.5,t>=6.25?Math.exp(-(t-6.25)*6)*5:0,t>=13.15?Math.exp(-(t-13.15)*9)*5:0,t>=15.35?Math.exp(-(t-15.35)*7)*6:0);
 const j=globalThis.HimikoSettings?.get?.().screenShake===false?0:impact;
 // Pull back to include the original planted weapons, then return to the torso.
 const recall=smooth((t-10.35)/.6)*(1-smooth((t-12.15)/.65));
 const origins=f.weapons?Object.values(f.weapons):[],left=Math.min(f.x-190,...origins.map(p=>p.x-55)),right=Math.max(f.x+260,...origins.map(p=>p.x+55));
 const top=f.y-335,bottom=Math.max(f.y+30,...origins.map(p=>p.groundY+20));
 const wideZoom=Math.min(1.08,(W-140)/(right-left),(H-135)/(bottom-top));
 return{...base,zoom:enabled?mix(1+.32*w,wideZoom,recall):1,focusX:enabled?(mix(f.x,(left+right)/2,recall)-W/2)*w:0,focusY:enabled?(mix(f.y-135,(top+bottom)/2,recall)-H/2)*w:0,shakeX:Math.sin(t*81)*j,shakeY:Math.cos(t*67)*j*.65,cinematic:'angel-failed-ascension'};
}});

function floor(c,f){
 const t=f.age,force=smooth(t/2)*(1-smooth((t-15.6)/1.5));c.save();
 const g=c.createRadialGradient(f.x,f.y,1,f.x,f.y,176);g.addColorStop(0,'rgba(35,0,65,.8)');g.addColorStop(1,'rgba(30,0,55,0)');
 c.fillStyle=g;c.globalAlpha=force;c.save();c.translate(f.x,f.y);c.scale(1,.33);c.translate(-f.x,-f.y);circle(c,f.x,f.y,176);c.fill();c.restore();
 for(let i=0;i<12;i++){const a=i*2.399,r0=38+(i%3)*5,r1=126+i%4*14;const pts=[];for(let n=0;n<6;n++){const r=mix(r0,r1,n/5),aa=a+Math.sin(i*7+n*3.6)*.08;pts.push([f.x+Math.cos(aa)*r,f.y+Math.sin(aa)*r*.35]);}path(c,pts);c.strokeStyle='#08000f';c.lineWidth=4;c.stroke();c.strokeStyle='#b157ee';c.lineWidth=.55;c.globalAlpha=force*.48;c.stroke();c.globalAlpha=force;}
 for(let i=0;i<4;i++){const p=(t*.47+i/4)%1;c.strokeStyle='#9650cf';c.globalAlpha=(1-p)*force*.3;c.lineWidth=.8;c.beginPath();c.ellipse(f.x,f.y,45+(1-p)*145,12+(1-p)*37,0,0,TAU);c.stroke();}c.restore();
}
function gravity(c,f,front=false){
 const t=f.age,force=smooth(t/1.2)*(1-smooth((t-13.15)/1.4)),cy=f.y-130;
 c.save();for(let i=0;i<42;i++){
  const p=(t*(.16+(i%4)*.021)+i*.073)%1,a=i*2.399+t*(.5+p*.9),r=(25+(1-p)*186),depth=Math.sin(a);
  if((depth>0)!==front)continue;
  const xx=f.x+Math.cos(a)*r,yy=mix(f.y+depth*40,cy+depth*23,p);
  const size=(2+i%4)*(.5+(1-p)*.5);c.save();c.translate(xx,yy);c.rotate(a+t*2.5);c.globalAlpha=force*Math.sin(p*Math.PI)*.83;
  c.fillStyle=i%3?'#423345':'#806d8b';path(c,[[-size,-size*.6],[size*.8,-size],[size,size*.6],[-size*.65,size]]);c.closePath();c.fill();c.strokeStyle='#ae67eb';c.lineWidth=.65;c.stroke();c.restore();
 }
 c.globalCompositeOperation='lighter';c.lineWidth=.8;
 for(let i=0;i<14;i++){const p=(i*.13+t*.27)%1,a=i*2.399+t*.25,r=40+(1-p)*180;c.globalAlpha=force*Math.sin(p*Math.PI)*.37;c.strokeStyle=i%3?'#ae55fc':'#f1b6ff';c.beginPath();c.moveTo(f.x+Math.cos(a)*r,cy+Math.sin(a)*r*.7);c.quadraticCurveTo(f.x+Math.cos(a+.12)*r*.8,cy+Math.sin(a+.12)*r*.6,f.x+Math.cos(a+.2)*r*.67,cy+Math.sin(a+.2)*r*.45);c.stroke();}
 c.restore();
}
function branch(c,f,r,index,strength){
 const a=index*2.399+.3,pts=[];for(let n=0;n<8;n++){const rr=r*(.08+n/7*.86),z=a+Math.sin(n*7+index*3.91)*.18;pts.push([Math.cos(z)*rr,Math.sin(z)*rr]);}
 c.save();c.translate(f.x,f.y-130);c.globalCompositeOperation='lighter';
 path(c,pts);c.lineWidth=4+strength*3;c.strokeStyle='#6e23be';c.globalAlpha=.72;c.stroke();path(c,pts);c.lineWidth=.7+strength*1.3;c.strokeStyle='#fae7ff';c.globalAlpha=.8;c.stroke();
 for(let n=3;n<7;n+=2){const p=pts[n],q=pts[n+1];path(c,[p,[p[0]+Math.cos(a+1)*r*.17,p[1]+Math.sin(a+1)*r*.17],[q[0]+Math.cos(a+.8)*r*.13,q[1]+Math.sin(a+.8)*r*.13]]);c.lineWidth=.6;c.stroke();}c.restore();
}
function orb(c,f){
 const t=f.age,build=smooth((t-.35)/1.15),p=pulse(t),count=HimikoAngelFinale.pulseTimes.filter(at=>t>=at).length,cy=f.y-130;
 const dissolve=1-smooth((t-6.25)/.22),r=(14+build*97)*(1+p*.065);if(!dissolve)return;
 c.save();c.globalAlpha=dissolve*build;
 glow(c,f.x,cy,r*1.6,'rgba(116,30,194,.48)',.8+p*.2);
 c.globalCompositeOperation='source-over';const core=c.createRadialGradient(f.x-r*.3,cy-r*.35,1,f.x,cy,r);core.addColorStop(0,'#291037');core.addColorStop(.46,'#10061c');core.addColorStop(.82,'#05020a');core.addColorStop(1,'#180628');
 c.fillStyle=core;circle(c,f.x,cy,r);c.fill();c.strokeStyle='#b86ef1';c.lineWidth=1.2+p*2;c.stroke();
 c.save();circle(c,f.x,cy,r-1);c.clip();c.strokeStyle='#9250bd';c.globalAlpha*=.1;c.lineWidth=1;
 for(let i=0;i<9;i++){c.beginPath();c.ellipse(f.x+Math.sin(t*.8+i)*12,cy,28+i*12,r*.94,t*.22+i*.3,0,TAU);c.stroke();}c.restore();
 if(count){const at=HimikoAngelFinale.pulseTimes[count-1],growth=smooth((t-at)/.32);for(let i=0;i<count*3;i++){c.save();c.globalAlpha*=i>=(count-1)*3?growth:1;branch(c,f,r,i,p+count*.15);c.restore();}}
 for(const at of HimikoAngelFinale.pulseTimes){const age=t-at;if(age<0||age>.95)continue;c.save();c.globalCompositeOperation='lighter';c.globalAlpha=(1-age/.95)*.36;c.strokeStyle='#dfb3ff';c.lineWidth=2.6*(1-age/.95);c.beginPath();c.ellipse(f.x,cy,r+age*160,(r+age*160)*.8,0,0,TAU);c.stroke();c.restore();}
 c.restore();
}
function sprite(c,f){
 if(!ready())return;const t=f.age,p=pose(t),gone=1-smooth((t-15.05)/.33);if(gone<=0)return;
 bc.clearRect(0,0,320,320);bc.globalCompositeOperation='source-over';bc.globalAlpha=1;
 const part=(name,frame,alpha)=>{bc.globalAlpha=alpha;bc.drawImage(images[name],frame%3*320,Math.floor(frame/3)*320,320,320,0,0,320,320);};
 if(p.blend<1){part(p.previousSheet,p.previousFrame,1-p.blend);bc.globalCompositeOperation='lighter';part(p.sheet,p.frame,p.blend);}else part(p.sheet,p.frame,1);
 const breathing=Math.sin(t*7)*.003,strain=smooth((t-9.9)/2),j=Math.sin(t*43)*strain*.65;
 const recoil=t>=13.15&&t<13.46?Math.sin(clamp((t-13.15)/.31)*Math.PI)*7:0;
 c.save();c.translate(f.x+j-f.facing*recoil,f.y);c.scale(f.facing*(1+breathing),1-breathing);c.globalAlpha=smooth((t-6.3)/.26)*gone;
 const size=345;c.drawImage(blend,-size/2,-size*308/320,size,size);c.restore();
}
function streams(c,f){
 const t=f.age,p=smooth((t-8.7)/2.5)*(1-smooth((t-13.15)/.25));if(!p)return;
 const cx=f.x+f.facing*52,cy=f.y-193;c.save();c.globalCompositeOperation='lighter';
 for(let i=0;i<10;i++){const side=i%2?-1:1,a=i*2.399,r=150+i%3*25,spin=t*2+i,ox=cx+Math.cos(a)*r,oy=cy+Math.sin(a)*r*.5;
  c.globalAlpha=p*(.13+Math.sin(spin)*.07);c.strokeStyle=i%3?'#c830ca':'#ffe0ff';c.lineWidth=i%3?2:.6;c.beginPath();c.moveTo(ox,oy);c.bezierCurveTo(cx+side*90,cy-100-Math.sin(spin)*25,cx-side*40,cy+40,cx,cy);c.stroke();
  const u=(t*.9+i/10)%1;c.globalAlpha=p*(1-u)*.85;c.fillStyle='#ffc2ff';circle(c,mix(ox,cx,u),mix(oy,cy,u),1+(1-u)*2);c.fill();}
 glow(c,cx,cy,42+p*19,'rgba(220,52,230,.48)',p);c.restore();
}
function implosion(c,f){
 const t=f.age,a=t-15.05;if(a<0)return;const cx=f.x+f.facing*27,cy=f.y-85;
 c.save();for(let i=0;i<68;i++){const angle=i*2.399,p=clamp((a-(i%7)*.023)/.6),rad=150*(1-p),sx=cx+Math.cos(angle)*rad,sy=cy+Math.sin(angle)*rad*.7;
  c.globalAlpha=(1-p)*.86;c.fillStyle=i%4?'#ff366c':'#fff0ff';c.fillRect(sx,sy,1+i%3,1+i%2);}
 if(a<.35){glow(c,cx,cy,68*(1-a/.35)+8,'rgba(248,176,255,.95)');c.fillStyle='#fff4ff';circle(c,cx,cy,8*(1-a/.35)+2);c.fill();}
 if(t>=15.35){const b=t-15.35;c.globalCompositeOperation='lighter';c.globalAlpha=clamp(1-b/1.35);c.strokeStyle='#dbb0ff';c.lineWidth=2*(1-clamp(b/1.35));c.beginPath();c.ellipse(cx,cy,12+b*235,6+b*91,0,0,TAU);c.stroke();
  for(let i=0;i<30;i++){const angle=i*2.399,r=30+b*(12+i%7*4);c.globalAlpha=clamp(1-b/1.5)*.6;c.fillStyle=i%3?'#a550c5':'#ffe8ff';c.fillRect(cx+Math.cos(angle)*r,cy+Math.sin(angle)*r*.4-b*38,1.5,2);}}
 c.restore();
}
function weaponPose(f){
 const t=f.age,side=f.facing,cx=f.x+side*52,cy=f.y-193;
 const originals=f.weapons||{sword:{x:f.x+100,y:f.y-37,groundY:f.y,height:126,angle:0},shield:{x:f.x-100,y:f.y-46,groundY:f.y,height:104,angle:0}};
 const wake=smooth((t-10.95)/.8),pin=smooth((t-11.55)/.2),strike=clamp((t-13.15)/.63),fall=smooth((t-14.8)/.9);
 const shield={...originals.shield,x:mix(originals.shield.x,cx-side*61,wake),y:mix(originals.shield.y,cy+52,wake)-Math.sin(wake*Math.PI)*65,angle:mix(originals.shield.angle,.12*side,wake),alpha:1,height:104};
 const dx=-side*.96,dy=-.28,angle=Math.atan2(dy,dx),height=mix(originals.sword.height,170,wake);
 // Contact at 13.15, blade tip exits at 13.32; the hilt clears the body at 13.78.
 let distance=-210;
 if(t>=12.84&&t<13.15)distance=mix(-210,-109,Math.pow(clamp((t-12.84)/.31),2));
 else if(t>=13.15&&t<13.23)distance=mix(-109,-105,smooth((t-13.15)/.08));
 else if(t>=13.23&&t<13.43)distance=mix(-105,0,clamp((t-13.23)/.2));
 else if(t>=13.43)distance=mix(0,245,smooth((t-13.43)/.35));
 const sword={...originals.sword,x:mix(originals.sword.x,cx+dx*distance,wake),y:mix(originals.sword.y,cy+dy*distance,wake)-Math.sin(wake*Math.PI)*75,angle:mix(originals.sword.angle,angle-Math.PI/2,wake),height,alpha:1};
 const settle=smooth((t-14.05)/.8);sword.y=mix(sword.y,f.y-37,settle);sword.angle=mix(sword.angle,0,settle);sword.height=mix(sword.height,126,settle);sword.groundY=f.y;
 shield.y=mix(shield.y,f.y-46,fall);shield.angle=mix(shield.angle,.18*side,fall);shield.groundY=f.y;
 return{shield,sword,wake,pin,strike,cx,cy,path:{dx,dy,angle,distance,tip:distance+85,hilt:distance-85,entry:-24,exit:27}};
}
function swordLayer(c,f,layer){
 const a=weaponPose(f),t=f.age,draw=()=>HimikoAngelJudgmentArt.item(c,'sword',a.sword,t<10.95||t>=14.85);
 if(layer==='behind'){if(t>=12.84&&t<13.78)draw();return;}
 if(t<12.84||t>=13.78){draw();return;}
 // Paint only the blade outside the torso in front. The middle passes BEHIND
 // the opaque authored body, with separate entry and exit rims below.
 for(const [lo,hi]of [[-2000,a.path.entry],[a.path.exit,2000]]){
  c.save();c.translate(a.cx,a.cy);c.rotate(a.path.angle);c.beginPath();c.rect(lo,-2000,hi-lo,4000);c.clip();c.rotate(-a.path.angle);c.translate(-a.cx,-a.cy);draw();c.restore();
 }
}
function weapons(c,f){
 const a=weaponPose(f),t=f.age;
 if(a.wake){glow(c,a.shield.x,a.shield.y,65,'rgba(82,211,255,.28)',a.wake);if(t<12.84)glow(c,a.sword.x,a.sword.y,45,'rgba(199,241,255,.24)',a.wake);}
 if(a.pin&&t<15.35){c.save();c.globalCompositeOperation='lighter';c.globalAlpha=a.pin*(1-smooth((t-14.5)/.85))*.76;c.strokeStyle='#a8edff';c.lineWidth=1.8;
  for(let i=0;i<2;i++){c.beginPath();c.ellipse(a.cx,a.cy+38+i*20,77,23,.1*f.facing,0,TAU);c.stroke();}c.lineWidth=.8;c.strokeStyle='#ecd8a6';for(let i=0;i<4;i++){const z=i*TAU/4;path(c,[[a.shield.x,a.shield.y],[a.cx+Math.cos(z)*90,a.cy+Math.sin(z)*60],[a.cx,a.cy+100]]);c.stroke();}c.restore();}
 HimikoAngelJudgmentArt.item(c,'shield',a.shield,t<10.95||t>=15.7);swordLayer(c,f,'front');
 for(const [at,d,exit]of [[13.15,a.path.entry,false],[13.32,a.path.exit,true]]){const age=t-at;if(age<0||age>.65)continue;const px=a.cx+a.path.dx*d,py=a.cy+a.path.dy*d,p=age/.65;
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha=1-p;c.translate(px,py);c.rotate(a.path.angle);c.strokeStyle=exit?'#e9fbff':'#ffb5ef';c.lineWidth=2*(1-p);c.beginPath();c.ellipse(0,0,5,13*(1+p),0,0,TAU);c.stroke();
  for(let i=0;i<14;i++){const side=exit?1:-1,xx=side*p*(30+i%5*13),yy=Math.sin(i*2.399)*p*37;c.strokeStyle=i%3?'#dc8aff':'#efffff';c.lineWidth=1.5;c.beginPath();c.moveTo(xx,yy);c.lineTo(xx-side*9*(1-p),yy*.8);c.stroke();}c.restore();
  glow(c,px,py,21,'rgba(228,224,255,.6)',1-p);
 }
}
function world(c,e){const f=rec(e),t=f.age;c.save();floor(c,f);gravity(c,f);
 if(t<1.5){const p=smooth(t/1.5);c.save();c.globalAlpha=1-p;c.translate(f.x,f.y-100*p);c.scale(1-p*.7,1-p*.7);HimikoAngelAnimation.draw(c,HimikoAngelFeralArt.images.pounce,3,0,0,250,f.facing);c.restore();}
 if(f.weapons)for(const p of Object.values(f.weapons))HimikoAngelJudgmentArt.scar(c,p,t>=10.95&&t<11.3?1:0);
 if(t<6.5)orb(c,f);swordLayer(c,f,'behind');if(t>=6.25)sprite(c,f);if(t>=8.7)streams(c,f);gravity(c,f,true);weapons(c,f);implosion(c,f);c.restore();}
const oldActor=drawDetailedVirus;drawDetailedVirus=function(e){if(current()===e)return true;return oldActor(e);};
const oldDraw=draw;draw=function(){const e=current();if(!e)return oldDraw();const f=rec(e),t=f.age,w=cameraWeight(t);const result=oldDraw();
 x.save();x.fillStyle='#06020e';x.globalAlpha=.68*w;x.fillRect(0,0,W,H);x.restore();
 x.save();HimikoCamera.apply(x,HimikoCamera.frame(0));world(x,e);x.restore();
 x.save();const light=flash(t);if(light){x.fillStyle='#f6dfff';x.globalAlpha=light;x.fillRect(0,0,W,H);}x.globalAlpha=.96*w;x.fillStyle='#05020a';x.fillRect(0,0,W,40);x.fillRect(0,H-48,W,48);
 const stage=HimikoAngelFinale.stageAt(t);const titles={condense:'ELE AINDA NÃO ACEITOU A DERROTA',orb:'ASCENSÃO PROIBIDA',reveal:'A DIVINDADE DEU LUGAR À FERA',drown:'MAIS PODER…',judgment:t<11.75?'AS ARMAS RECONHECEM A CORRUPÇÃO':'O ESCUDO O APRISIONA',collapse:t<14?'A ESPADA PRONUNCIA A SENTENÇA':'',aftermath:'JULGADO PELAS PRÓPRIAS ARMAS'};
 x.globalAlpha=w;x.fillStyle='#eed7f6';x.font='600 12px system-ui';x.textAlign='center';x.fillText(titles[stage],W/2,H-21);
 if(stage==='orb'){for(let i=0;i<3;i++){const lit=t>=HimikoAngelFinale.pulseTimes[i];x.fillStyle=lit?'#dc99ff':'#362740';circle(x,W/2+(i-1)*15,20,lit?2.7:2);x.fill();}}
 x.restore();return result;};
globalThis.HimikoAngelFinaleArt=Object.freeze({ready,images,pose,flash,pulse,world,weaponPose,version:'4.0.0-planted-piercing'});
})();
