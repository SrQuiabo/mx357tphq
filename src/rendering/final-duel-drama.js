/* Event-driven finale presentation. Never changes damage, clocks, input or music volume. */
(() => {
 'use strict';
 const beats={
  entrance:{duration:2.2,color:'#75efff',sound:'boss.intro',power:1},
  loss:{duration:2.5,color:'#ff78c9',sound:'shield.break',power:.45},
  transform:{duration:1.4,color:'#b8ff69',sound:'boss.stage',power:2.5},
  arrival:{duration:1.2,color:'#b8ff69',sound:'boss.special',power:2.3},
  instinct:{duration:.9,color:'#d7ffed',sound:'boss.warning',power:.6},
  execution:{duration:.66,color:'#ff6d8c',sound:'boss.warning',power:.25},
  perfect:{duration:.65,color:'#9dffea',sound:'card.applied',power:.6},
  impact:{duration:.4,color:'#ffd36b',sound:'impact.explosion',power:2},
  hack:{duration:.65,color:'#75efff',sound:'ui.glitch',power:.25},
  restore:{duration:.8,color:'#8cffcb',sound:'card.select',power:.25},
  victory:{duration:2.4,color:'#8cffcb',sound:'boss.death',power:1.6}
 };
 let clock=0,events=[],currentPhase=null,zoom=1,focusX=0,focusY=0,lastFrame=null;
 const gates=new Map(),history=[];
 function cue(name,point={}){
  const b=beats[name];if(!b)return;
  if(currentPhase!==phase){reset();currentPhase=phase;}
  if(clock-(gates.get(name)??-100)<(name==='impact'?.3:.6))return;
  gates.set(name,clock);const e={...b,name,x:Number.isFinite(point.x)?point.x:W/2,y:Number.isFinite(point.y)?point.y:H/2,age:0};
  events.push(e);if(events.length>12)events.shift();history.push(name);if(history.length>32)history.shift();
  globalThis.HimikoSoundDesign?.play?.(b.sound,0,{x:e.x,y:e.y});
 }
 function reset(){events=[];gates.clear();zoom=1;focusX=focusY=0;lastFrame=null;}
 function tick(dt){
  if(currentPhase!==phase||['start','dead','meta'].includes(state)){reset();currentPhase=phase;return;}
  if(paused)return;dt=Math.max(0,Math.min(.1,Number(dt)||0));clock+=dt;
  events.forEach(e=>e.age+=dt);events=events.filter(e=>e.age<e.duration);
  const shot=globalThis.HimikoFinalDuel?.presentation?.(),dialogue=globalThis.HimikoDialogue?.snapshot?.();
  const enabled=globalThis.HimikoSettings?.get?.().cinematicCamera!==false;
  // No combat zoom: preserve arena visibility, aiming and CAPTCHA/Tetris coordinates.
  const safe=enabled&&shot&&(shot.transition||(state==='dialogue'&&dialogue?.active&&['final-enter','shogun-defeat','final-win'].includes(dialogue.scene)));
  let target=shot?.focus;
  if(safe&&state==='dialogue')target=shot.actors?.[dialogue.speaker]||target;
  const z=safe?(state==='dialogue'?1.12:1.07):1;
  const ease=1-Math.exp(-dt*5);
  zoom+=(z-zoom)*ease;
  focusX+=((safe&&target?(target.x-W/2)*.16:0)-focusX)*ease;
  focusY+=((safe&&target?(target.y-H/2)*.12:0)-focusY)*ease;
  if(!safe){zoom=1;focusX=focusY=0;}
 }
 const oldUpdate=update;update=function(dt){const r=oldUpdate(dt);tick(dt);return r;};
 const camera=globalThis.HimikoCamera;
 globalThis.HimikoCamera=Object.freeze({...camera,frame(shake=0,now){
  const enabled=globalThis.HimikoSettings?.get?.().screenShake!==false;
  const extra=enabled?events.reduce((m,e)=>Math.max(m,e.power*Math.pow(1-e.age/e.duration,3)),0):0;
  const f=camera.frame(Math.max(shake,extra),now);
  lastFrame={...f,zoom:f.zoom*zoom,focusX:f.focusX+focusX,focusY:f.focusY+focusY};return lastFrame;
 }});
 function drawWorld(){
  for(const e of events){if(['hack','execution','loss'].includes(e.name))continue;
   const p=e.age/e.duration;x.save();x.globalAlpha=(1-p)*.28;x.strokeStyle=e.color;x.lineWidth=1.5;
   x.beginPath();x.ellipse(e.x,e.y+22,18+p*72,6+p*22,0,0,Math.PI*2);x.stroke();x.restore();
  }
 }
 function drawOverlay(){
  if(!events.length||!['play','dialogue'].includes(state))return;
  const e=events[events.length-1],p=e.age/e.duration;
  // Edge brackets only: no fullscreen white flash, blur, fog or covered player.
  x.save();x.globalAlpha=Math.sin(Math.PI*p)*.45;x.strokeStyle=e.color;x.lineWidth=2;
  for(const [px,py,sx,sy]of [[8,58,1,1],[W-8,58,-1,1],[8,H-8,1,-1],[W-8,H-8,-1,-1]]){
   x.beginPath();x.moveTo(px+sx*28,py);x.lineTo(px,py);x.lineTo(px,py+sy*18);x.stroke();
  }x.restore();
 }
 const oldDraw=draw;draw=function(){const r=oldDraw();drawOverlay();return r;};
 globalThis.HimikoFinalDrama=Object.freeze({cue,drawWorld,frame:()=>lastFrame,snapshot:()=>({events:events.map(e=>e.name),history:[...history],zoom,focusX,focusY}),reset});
})();
