/* Local composition editor. Its animated preview never advances the run. */
(()=>{'use strict';
 const KEY='himiko_hydra_layout_v1',REVISION_KEY=KEY+'_project_revision',revision=HimikoHydraModel.layoutRevision,normalize=HimikoHydraModel.normalizeLayout,defaults=HimikoHydraModel.defaultLayout;
 let layout=load(),session=null;
 function persist(value){localStorage.setItem(KEY,JSON.stringify(value));localStorage.setItem(REVISION_KEY,String(revision))}
 function load(){try{if(Number(localStorage.getItem(REVISION_KEY)||0)!==revision){persist(defaults);return {...defaults}}return normalize(JSON.parse(localStorage.getItem(KEY)||'null'))}catch{return {...defaults}}}
 const settings=()=>({...layout});
 function set(patch,save=false){layout=normalize({...layout,...patch});HimikoHydraBattle.applyLayout(layout);if(session)HimikoHydraBattle.record(session.actor).model.setLayout(layout);HimikoCamera.syncHydraLayout();if(save)persist(layout);return settings()}
 function actor(){const e={type:'boss',boss:true,bossIdentity:1,bossForm:1,bossAscension:0,bossFormName:bossPantheon[1].name,identityStage:1,max:1000,hp:1000,r:45,x:layout.x,y:layout.y-75*layout.size,shot:10,contact:0,color:bossPantheon[1].color,dead:false,hit:0,touch:0,tele:0,identityCharge:0,identityShield:0,presentationIntro:0,presentationStageFlash:0,organicObserved:true,organicPulse:0};HimikoHydraBattle.record(e);return e}
 function prepareAnimation(name='IdleC'){
  if(!session)return;session.animation=name;session.actor=actor();const m=HimikoHydraBattle.record(session.actor).model;
  m.intro=0;m.fireClock=m.cooldown=999;m.time=.333;
  if(name==='SlamC')m.slam(m.heads[2],{x:layout.x,y:layout.y+120*layout.size},2);
  else if(name==='UnslamC')m.start(m.heads[2],name);
  else if(name!=='IdleC')m.fire(m.heads[2],name);
  m.events=[];
 }
 function syncControls(){if(!session)return;for(const input of session.root.querySelectorAll('[data-hydra-field]')){const key=input.dataset.hydraField,factor=Number(input.dataset.factor)||1;input.value=String(Math.round(layout[key]*factor))}}
 function status(message){const p=session?.root.querySelector('[data-hydra-status]');if(p)p.textContent=message}
 function renderPreview(){
  if(!session)return;const s=session,canvas=s.root.querySelector('canvas'),ctx=canvas.getContext('2d');
  const before={enemies,enemyBullets,particles,notice,screenShake,screenFlash,state,bonus:P.bonus,bullets:P.bullets};
  try{
   enemies=[s.actor];enemyBullets=[];particles=[];notice='';screenShake=screenFlash=0;state='play';P.bonus=false;P.bullets=[];
   s.actor.x=layout.x;s.actor.y=layout.y-75*layout.size;
   s.camera=HimikoCamera.frame(0,0);draw();ctx.imageSmoothingEnabled=false;ctx.clearRect(0,0,W,H);ctx.drawImage(C,0,0,W,H);
   const center=HimikoCamera.project(layout,s.camera);ctx.save();ctx.strokeStyle='#ffe29a';ctx.lineWidth=2;ctx.setLineDash([4,4]);ctx.beginPath();ctx.arc(center.x,center.y,13,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);ctx.beginPath();ctx.moveTo(center.x-21,center.y);ctx.lineTo(center.x+21,center.y);ctx.moveTo(center.x,center.y-21);ctx.lineTo(center.x,center.y+21);ctx.stroke();ctx.restore();
  }finally{enemies=before.enemies;enemyBullets=before.enemyBullets;particles=before.particles;notice=before.notice;screenShake=before.screenShake;screenFlash=before.screenFlash;state=before.state;P.bonus=before.bonus;P.bullets=before.bullets}
 }
 function change(patch){set(patch);syncControls();renderPreview();status('Prévia atualizada. Salve para usar esse ajuste nas próximas partidas.')}
 function tick(now){
  if(!session?.playing)return;const dt=Math.max(0,Math.min(.05,(now-session.last)/1000));session.last=now;
  const m=HimikoHydraBattle.record(session.actor).model;m.update(dt,{x:layout.x,y:layout.y+120,random:.42});
  if(session.animation!=='IdleC'&&m.heads[2].clip==='IdleC'&&m.heads[2].age>.7)prepareAnimation(session.animation);
  renderPreview();session.raf=requestAnimationFrame(tick);
 }
 function toggleAnimation(){if(!session)return;session.playing=!session.playing;session.root.querySelector('[data-hydra-play]').textContent=session.playing?'Pausar animação':'Animar prévia';if(session.playing){session.last=performance.now();session.raf=requestAnimationFrame(tick)}else globalThis.cancelAnimationFrame?.(session.raf)}
 function close(save=false){
  if(!session)return;
  if(save){try{persist(layout)}catch{status('Não foi possível salvar neste perfil. Exporte o ajuste para guardar uma cópia.');return}}
  else set(session.before);
  globalThis.cancelAnimationFrame?.(session.raf);session=null;devPanel();draw();
 }
 function exportLayout(){const blob=new Blob([JSON.stringify(layout,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='hydra-ajuste.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);status('Ajuste exportado. Você pode importar o arquivo na outra versão do jogo.')}
 function open(){
  if(session)return;devMode=true;paused=true;inspectGrimoire=true;mouse.down=false;
  const field=(key,label,min,max,factor=1)=>`<label class="hydra-editor-field"><span>${label}</span><input type="number" aria-label="${label}" min="${min}" max="${max}" step="1" data-hydra-field="${key}" data-factor="${factor}"><input type="range" aria-label="Ajustar ${label.toLowerCase()}" min="${min}" max="${max}" step="1" data-hydra-field="${key}" data-factor="${factor}"></label>`;
  O.style.display='flex';O.innerHTML=`<div class="panel hydra-editor" data-hydra-editor><h2>HYDRA · COMPOSIÇÃO</h2><p>Arraste a prévia para mover o boss. Os ajustes afetam somente a Hydra.</p><div class="hydra-editor-workspace"><div><canvas width="960" height="540" aria-label="Prévia da Hydra no mapa" data-hydra-preview></canvas><p class="hydra-editor-note">A cruz dourada marca a raiz, escondida abaixo do quarto.</p></div><div class="hydra-editor-controls">${field('x','Posição horizontal',-240,1200)}${field('y','Posição vertical',-100,640)}${field('size','Tamanho (%)',35,200,100)}${field('cameraDistance','Distância da câmera (%)',60,170,100)}<p class="hydra-editor-note">Câmera: abaixo de 100% aproxima; acima de 100% afasta.</p><label class="hydra-editor-animation">Animação<select aria-label="Animação da prévia"><option value="IdleC">Repouso</option><option value="FireC">Sopro</option><option value="SlamC">Queda e recuperação</option><option value="UnslamC">Levantar cabeça</option><option value="MultiFireC">Rajada em leque</option></select></label><button class="btn" data-hydra-play>Animar prévia</button></div></div><p class="hydra-editor-status" role="status" data-hydra-status>Prévia pausada. A partida permanece parada enquanto você edita.</p><div class="hydra-editor-actions"><button class="btn" data-hydra-save>Salvar e voltar</button><button class="btn" data-hydra-reset>Restaurar padrão</button><button class="btn" data-hydra-export>Exportar ajuste</button><label class="btn">Importar ajuste<input type="file" accept=".json,application/json" data-hydra-import hidden></label><button class="btn" data-hydra-cancel>Voltar sem salvar</button></div></div>`;
  const root=O.querySelector('[data-hydra-editor]');session={root,before:settings(),actor:null,animation:'IdleC',playing:false,raf:0,camera:null};prepareAnimation();syncControls();
  for(const input of root.querySelectorAll('[data-hydra-field]'))input.addEventListener('input',()=>{if(input.value==='')return;const n=Number(input.value);if(Number.isFinite(n))change({[input.dataset.hydraField]:n/(Number(input.dataset.factor)||1)})});
  root.querySelector('[data-hydra-save]').onclick=()=>close(true);root.querySelector('[data-hydra-cancel]').onclick=()=>close(false);root.querySelector('[data-hydra-reset]').onclick=()=>change(defaults);root.querySelector('[data-hydra-export]').onclick=exportLayout;root.querySelector('[data-hydra-play]').onclick=toggleAnimation;
  root.querySelector('select').onchange=event=>{prepareAnimation(event.target.value);renderPreview()};
  root.querySelector('[data-hydra-import]').onchange=async event=>{const file=event.target.files[0];if(!file)return;try{const value=JSON.parse(await file.text());if(!value||typeof value!=='object'||!['x','y','size','cameraDistance'].every(k=>Number.isFinite(value[k])))throw Error('invalid');change(normalize(value));status('Ajuste importado na prévia. Salve para aplicar nas próximas partidas.')}catch{status('Arquivo inválido. Importe um ajuste JSON exportado por este editor.')}event.target.value=''};
  const canvas=root.querySelector('canvas');let drag=null;
  const point=event=>{const r=canvas.getBoundingClientRect();return HimikoCamera.unproject({x:(event.clientX-r.left)*W/r.width,y:(event.clientY-r.top)*H/r.height},session.camera)};
  canvas.onpointerdown=event=>{if(event.button!==0)return;const p=point(event);drag={x:p.x-layout.x,y:p.y-layout.y};canvas.setPointerCapture?.(event.pointerId);canvas.classList.add('dragging');event.preventDefault()};
  canvas.onpointermove=event=>{if(!drag)return;const p=point(event);change({x:Math.round(p.x-drag.x),y:Math.round(p.y-drag.y)})};
  const stop=()=>{drag=null;canvas.classList.remove('dragging')};canvas.onpointerup=stop;canvas.onpointercancel=stop;
  renderPreview();
 }
 globalThis.HimikoHydraEditor=Object.freeze({open,close,set,settings,storageKey:KEY,defaults,snapshot:()=>({open:!!session,playing:!!session?.playing,settings:settings()})});
 window.addEventListener('keydown',event=>{if(session&&(event.key==='Escape'||event.shiftKey&&event.key.toLowerCase()==='d')){event.preventDefault();event.stopImmediatePropagation?.();close(false)}},true);
})();
