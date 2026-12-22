/* Standard Gamepad API adapter. Commands and collision remain owned by the game. */
(() => {
  'use strict';
  let index=null, padId='', previous=[], armed=false, lastContext=null, focus=null;
  let device='keyboard', family='generic', fire=false, jump=false, lost=false, enabled=true;
  let lastDeviceLabel='';
  let direction='', repeatAt=0, aim={x:1,y:0}, lastTime=0;
  const hint=document.createElement('div');hint.id='controllerHints';hint.hidden=true;
  const disconnect=document.createElement('div');disconnect.id='controllerDisconnect';disconnect.hidden=true;
  disconnect.setAttribute?.('role','dialog');disconnect.setAttribute?.('aria-modal','true');
  disconnect.innerHTML='<div><h2>CONTROLE DESCONECTADO</h2><p>O jogo está parado. Reconecte o controle ou continue com teclado e mouse.</p><button type="button">CONTINUAR</button></div>';
  disconnect.querySelector?.('button')?.addEventListener('click',resume);
  document.querySelector('#wrap')?.appendChild(hint);document.querySelector('#wrap')?.appendChild(disconnect);
  function radial(x,y,zone){x=Number.isFinite(x)?x:0;y=Number.isFinite(y)?y:0;const length=Math.hypot(x,y);if(length<=zone)return {x:0,y:0};const scale=Math.min(1,(length-zone)/(1-zone))/length;return {x:x*scale,y:y*scale};}
  function detect(id){return /dualsense|dualshock|playstation|054c/i.test(id)?'playstation':/nintendo|switch|057e/i.test(id)?'nintendo':/xbox|xinput|steam|28de|045e/i.test(id)?'xbox':'generic';}
  function icon(action){
    const style=HimikoSettings.get().padIcons;const type=style==='auto'?family:style;
    const icons={xbox:['Ⓐ','Ⓑ','RT','RB','LB','☰','Ⓨ'],playstation:['✕','○','R2','R1','L1','OPTIONS','△'],nintendo:['Ⓑ','Ⓐ','ZR','R','L','＋','Ⓧ'],generic:['①','②','RT','RB','LB','START','④']};
    return (icons[type]||icons.generic)[{confirm:0,back:1,primary:2,cast:3,dash:4,pause:5,autoFire:6}[action]]||'✥';
  }
  function release(){HimikoControls.setPadMovement(0,0);if(fire)mouse.down=false;fire=false;jump=false;armed=false;direction='';}
  function resume(){lost=false;disconnect.hidden=true;release();lastContext=null;/* Gameplay remains paused until explicitly resumed. */}
  function disconnectPad(){if(index===null)return;index=null;padId='';release();HimikoControls.clearHeldInput();if(state==='play'&&!paused)pause();lost=true;disconnect.hidden=false;disconnect.querySelector?.('button')?.focus?.();}
  function visible(node){if(!node||node.hidden||node.disabled||node.getAttribute?.('aria-disabled')==='true'||node.closest?.('[hidden],[inert],[aria-hidden="true"]'))return false;return !!node.getClientRects?.().length && (!globalThis.getComputedStyle || getComputedStyle(node).visibility!=='hidden');}
  function menuRoot(){
    if(lost)return disconnect;
    if(state==='dialogue')return document.querySelector('.dialogue-layer.active');
    if(paused||state!=='play')return visible(O)?O:null;
    const pact=document.querySelector('#angelPactChoice');return visible(pact)?pact:null;
  }
  function targets(root){return [...Array.from(root?.querySelectorAll?.('button, summary, input, select, textarea, a[href], [role="button"], [onclick], [tabindex]')||[]),...(root===O?['#fullscreenToggle','#audioToggle','#autoFireToggle'].map(id=>document.querySelector(id)):[])].filter(n=>visible(n)&&!n.matches?.('.settings-control')&&!(n.classList?.contains('cmd-dialogue')&&n.querySelector?.('button')));}
  function setFocus(node){if(!node)return;focus?.removeAttribute?.('data-pad-focus');focus=node;if(!node.hasAttribute?.('tabindex')&&!node.matches?.('button,input,select,textarea,a'))node.tabIndex=0;node.setAttribute?.('data-pad-focus','true');node.focus?.({preventScroll:true});(node.closest?.('label')||node).scrollIntoView?.({block:'nearest',inline:'nearest'});}
  function ensureFocus(root){const list=targets(root);if(!list.includes(focus))setFocus(list.includes(document.activeElement)?document.activeElement:list[0]);else if(device==='gamepad'&&focus?.getAttribute?.('data-pad-focus')!=='true')setFocus(list.includes(document.activeElement)?document.activeElement:focus);return list;}
  function adjust(node,delta){
    if(node?.tagName==='SELECT'){node.selectedIndex=Math.max(0,Math.min(node.options.length-1,node.selectedIndex+delta));node.dispatchEvent(new Event('change',{bubbles:true}));return true;}
    if(node?.tagName==='INPUT'&&node.type==='range'){const step=Number(node.step)||.01;node.value=String(Math.max(Number(node.min)||0,Math.min(Number(node.max)||1,Number(node.value)+delta*step)));node.dispatchEvent(new Event('input',{bubbles:true}));return true;}
    return false;
  }
  function navigate(root,dir){
    const list=ensureFocus(root);if(!list.length)return;
    if((dir==='left'||dir==='right')&&adjust(focus,dir==='left'?-1:1))return;
    const rect=focus.getBoundingClientRect(), cx=rect.left+rect.width/2,cy=rect.top+rect.height/2;
    let best=null,score=Infinity;
    for(const n of list){if(n===focus)continue;const r=n.getBoundingClientRect(),dx=r.left+r.width/2-cx,dy=r.top+r.height/2-cy;const along=dir==='right'?dx:dir==='left'?-dx:dir==='down'?dy:-dy,across=(dir==='left'||dir==='right')?Math.abs(dy):Math.abs(dx);if(along>4&&along+across*2<score){best=n;score=along+across*2;}}
    if(!best){const step=dir==='left'||dir==='up'?-1:1;best=list[(list.indexOf(focus)+step+list.length)%list.length];}setFocus(best);
  }
  function back(root){
    if(lost)return;
    if(HimikoSettings.isOpen()){HimikoSettings.back();return;}
    // Only explicit cancellation/return controls; never accept a reward on Back.
    const button=targets(root).find(n=>/^\s*(←\s*)?(VOLTAR|CANCELAR|FECHAR|CONTINUAR JOGANDO)/i.test(n.textContent||''));
    if(button){button.click();return;}
    if(state==='play'&&paused){HimikoControls.activate('pause');return;}
    if(state!=='dialogue')globalThis.HimikoMeta?.backFromMenu?.();
  }
  function updateHint(root,context){
    const label=device+family+HimikoSettings.get().padIcons;
    if(label!==lastDeviceLabel){lastDeviceLabel=label;document.querySelector('#wrap')?.classList?.toggle?.('gamepad-active',device==='gamepad');globalThis.syncAudioUi?.();globalThis.HimikoFullscreen?.refreshLabel?.();}
    const dialoguePrompt=root?.querySelector?.('.cmd-prompt');if(dialoguePrompt)dialoguePrompt.textContent=device==='gamepad'?icon('confirm')+' CONTINUAR':'[CLIQUE · ESPAÇO · ENTER]';
    hint.hidden=device!=='gamepad'||lost;
    if(hint.hidden)return;
    if(root)hint.textContent=`✥ / ${icon('dash')} ${icon('cast')} navegar · ${icon('confirm')} escolher · ${icon('back')} voltar · analógico D: rolar`;
    else if(context)hint.textContent=context==='tetris'?`✥ ← → mover peça · ↑ / ${icon('confirm')} girar · ↓ descer · analógico E: Himiko`:`✥ escolher / sequência · ${icon('confirm')} confirmar · analógico E: Himiko`;
    else hint.textContent=`E mover · D mirar · ${icon('primary')} ataque · ${icon('cast')} habilidade · ${icon('dash')} ${globalThis.HimikoTrojanChess?.active?.()?'salto':HimikoClassArchetypes.dashRules().enabled?'dash':'habilidade'} · ${icon('pause')} pausa · ${icon('autoFire')} auto${globalThis.HimikoKrakenColossus?.active?.()?' · '+icon('confirm')+' saltar':''}`;
  }
  function drawAim(){
    const visible=!lost&&state==='play'&&!paused&&!menuRoot();
    C.style.cursor=visible?'none':'crosshair';
    if(!visible)return;
    const camera=globalThis.HimikoCamera?.frame(0),point=camera?.hydra?HimikoCamera.project(mouse,camera):mouse;
    const px=Math.max(12,Math.min(W-12,point.x)),py=Math.max(12,Math.min(H-12,point.y));
    HimikoSettings.drawReticle(x,px,py);
  }
  function poll(time=performance.now(), supplied){
    const dt=Math.min(.05,Math.max(0,(time-lastTime)/1000));lastTime=time;
    let pads;try{pads=supplied||Array.from(globalThis.navigator?.getGamepads?.()||[]);}catch(_){pads=[];}
    const available=pads.filter(p=>p&&p.connected!==false&&p.mapping==='standard');
    let pad=available.find(p=>p.index===index&&p.id===padId);
    if(index!==null&&!pad)disconnectPad();
    if(!pad){pad=available[0];if(pad){index=pad.index;padId=pad.id;family=detect(pad.id);previous=[];armed=false;}}
    if(!pad||!enabled||document.hidden){if(!enabled||document.hidden)release();return;}
    const buttons=pad.buttons.map(b=>b.pressed||b.value>.5),edge=i=>!!buttons[i]&&!previous[i];
    const settings=HimikoSettings.get(),move=radial(pad.axes[0],pad.axes[1],settings.moveDeadZone),right=radial(pad.axes[2],pad.axes[3],settings.aimDeadZone);
    const activity=buttons.some(Boolean)||Math.hypot(move.x,move.y)>.08||Math.hypot(right.x,right.y)>.08;
    if(activity){device='gamepad';family=detect(pad.id);if(buttons.some((pressed,i)=>pressed&&!previous[i]))globalThis.resumeGameAudio?.();}
    const root=menuRoot(),context=globalThis.HimikoFinalDuel?.controllerContext?.();
    const token=root?.firstElementChild||`${state}/${paused}/${context||''}/${lost}`;
    if(lastContext!==token){release();lastContext=token;ensureFocus(root);}
    updateHint(root,context);
    if(!armed){previous=buttons;if(!activity)armed=true;return;}
    if(root)ensureFocus(root);
    if(edge(9)) { if(!lost&&state==='play')HimikoControls.activate('pause');previous=buttons;return; }
    if(lost){if(edge(0))resume();previous=buttons;return;}
    let nav=buttons[12]?'up':buttons[13]?'down':buttons[14]?'left':buttons[15]?'right':'';
    if(root&&!nav){nav=Math.abs(move.x)>Math.abs(move.y)?(move.x>.5?'right':move.x<-.5?'left':''):(move.y>.5?'down':move.y<-.5?'up':'');}
    if(nav&&(nav!==direction||time>=repeatAt)){if(root)navigate(root,nav);else if(context)HimikoFinalDuel.controllerInput(nav);repeatAt=time+(nav===direction?150:350);}
    direction=nav;
    if(root){
      HimikoControls.setPadMovement(0,0);if(fire)mouse.down=false;fire=false;jump=false;
      if(Math.abs(right.y)>.15)(root.querySelector?.('.settings-content,.school-carousel-scroll')||root.querySelector?.('.panel,.cmd-dialogue'))?.scrollBy?.(0,right.y*dt*650);
      if(edge(4)||edge(5)){const list=targets(root);if(list.length)setFocus(list[(list.indexOf(focus)+(edge(4)?-1:1)+list.length)%list.length]);}
      if(edge(1))back(root);else if(edge(0)){if(focus?.tagName==='SELECT')adjust(focus,1);else focus?.click?.();}
    }else if(state==='play'&&!paused){
      HimikoControls.setPadMovement(move.x,move.y);jump=!!buttons[0]&&!context;
      if(right.x||right.y)aim={x:right.x/Math.hypot(right.x,right.y),y:right.y/Math.hypot(right.x,right.y)};
      if(device==='gamepad'){mouse.x=P.x+aim.x*240;mouse.y=P.y+aim.y*240;}
      if(context&&edge(0))HimikoFinalDuel.controllerInput('confirm');
      if(edge(5))HimikoControls.activate('cast');if(edge(4))HimikoControls.activate('dash');
      if(buttons[7]){mouse.down=true;fire=true;}else if(fire){mouse.down=false;fire=false;}
      if(edge(3))HimikoControls.activate('autoFire');
    }else {HimikoControls.setPadMovement(0,0);jump=false;}
    previous=buttons;
  }
  function keyboardDevice(){device='keyboard';hint.hidden=true;focus?.removeAttribute?.('data-pad-focus');updateHint(menuRoot(),globalThis.HimikoFinalDuel?.controllerContext?.());}
  window.addEventListener('gamepaddisconnected',e=>{if(e.gamepad?.index===index)disconnectPad();});
  window.addEventListener('blur',()=>{enabled=false;release();});window.addEventListener('focus',()=>{enabled=true;release();});
  window.addEventListener('keydown',e=>{keyboardDevice();if(lost&&e.code==='Enter'){e.preventDefault?.();resume();}},true);
  window.addEventListener('pointerdown',keyboardDevice,true);
  C.addEventListener('mousemove',()=>{if(device!=='keyboard')keyboardDevice();});
  globalThis.HimikoGamepad=Object.freeze({poll,drawAim,release,resumeWithKeyboard:()=>{keyboardDevice();resume();},radial,icon,using:()=>device==='gamepad',jumpHeld:()=>jump,blocked:()=>lost,
    snapshot:()=>({index,device,family,armed,lost}),...(globalThis.__HIMIKO_TEST__?{targets,navigate,menuRoot,resume}: {})});
})();
