/* A voluntary post-boss pact. The decision and payment happen once per run. */
(()=>{'use strict';
 const clamp=t=>Math.max(0,Math.min(1,t)),ease=t=>{t=clamp(t);return t*t*(3-2*t);};let scene=null;
 const active=()=>scene&&state==='play'?scene:null;
 const panel=document.createElement('div');panel.id='angelPactChoice';panel.hidden=true;panel.setAttribute?.('role','dialog');panel.setAttribute?.('aria-label','Pacto com as armas do anjo');document.querySelector('#wrap')?.appendChild(panel);
 const afterHalf=n=>Math.max(1,n*.5),fmt=n=>Number(n.toFixed(1)).toLocaleString('pt-BR');
 function lock(){P.moving=false;mouse.down=false;P.bullets=[];enemyBullets=[];traps=[];meteors=[];particles=[];screenShake=screenFlash=0;notice='';polishFx=[];feedbackSignals.length=0;}
 function arrange(weapons){const mid={x:(weapons.sword.x+weapons.shield.x)/2,y:weapons.sword.groundY-20},valid=(px,py)=>HimikoPlayerHitbox.circleInsideFloor(px,py,P.r+20);
  if(valid(mid.x,mid.y)&&Object.values(weapons).every(w=>valid(w.x,w.groundY-20)))return mid;
  // If the final sword flight ended beyond the arena, recall both relics to the nearest safe clearing.
  let best=null,score=Infinity;for(let py=180;py<=440;py+=10)for(let px=180;px<=W-180;px+=20){if(![-88,0,88].every(dx=>valid(px+dx,py)))continue;const d=(px-mid.x)**2+(py-mid.y)**2;if(d<score){best={x:px,y:py};score=d;}}
  if(!best)return mid;const side=weapons.sword.x<weapons.shield.x?-1:1;for(const name of ['sword','shield']){const w=weapons[name];w.origin={x:w.x,y:w.y,groundY:w.groundY};const dy=best.y+20-w.groundY;w.x=best.x+(name==='sword'?side:-side)*88;w.y+=dy;w.groundY=best.y+20;}return best;
 }
 function begin(e,f){
  if(scene||P.angelPactDecision||P.angelPact||state!=='play')return false;
  const pose=HimikoAngelFinaleArt.weaponPose(f),weapons={sword:{...pose.sword,groundY:f.y},shield:{...pose.shield,groundY:f.y}};
  enemies=enemies.filter(enemy=>!enemy.dead);
  const middle=arrange(weapons);scene={age:0,kind:'pactArrival',stage:'arrival',choice:null,x:middle.x,y:middle.y+20,weapons,middle,from:{x:P.x,y:P.y},fired:new Set(),paid:false};
  P.himikoV3ShootClock=P.himikoV3CastClock=P.himikoV3DashClock=0;P.himikoV3CastPending=false;HimikoDash?.cancel?.();lock();O.style.display='none';return true;
 }
 function show(){
  const d=fmt(P.damage),dh=fmt(P.damage*.5),hp=fmt(P.maxHp),hh=fmt(afterHalf(P.maxHp));
  panel.innerHTML=`<div class="pact-heading"><span>AS ARMAS EXIGEM UM PREÇO</span><h2>O que você está disposta a entregar?</h2><p>Escolha apenas uma. O sacrifício permanece até o fim desta run.</p></div><div class="pact-options"><button data-pact="sword"><b>ESPADA · ENTREGAR SUA FORÇA</b><strong>ATAQUE ${d} → ${dh}</strong><span>Perde 50% do ataque atual e do dano corpo a corpo. Seus tiros e magias enfraquecem.</span><em>A espada luta perto de você, com dano limitado pela build. Cada golpe atinge até 3 inimigos; os secundários recebem menos dano.</em><small>[1] ACEITAR A ESPADA</small></button><button data-pact="shield"><b>ESCUDO · ENTREGAR SUA VITALIDADE</b><strong>VIDA MÁXIMA ${hp} → ${hh}</strong><span>Perde 50% da vida máxima e da vida atual. Esse custo não é dano e não pode ser bloqueado.</span><em>O escudo bloqueia um tiro por vez. Rajadas e dano excedente podem passar. Não protege de contato ou chão. Quebrado: 8 segundos para voltar.</em><small>[2] ACEITAR O ESCUDO</small></button><button data-pact="refuse" class="pact-refuse"><b>RECUSAR O PACTO</b><strong>SEM SACRIFÍCIO</strong><span>Mantém sua vida e seu ataque. As duas armas se desfazem.</span><small>[3] SEGUIR SEM AS ARMAS</small></button></div>`;
  panel.hidden=false;panel.querySelector?.('[data-pact="sword"]')?.focus?.();
 }
 function choose(choice){if(!active()||scene.stage!=='choice'||!['sword','shield','refuse'].includes(choice)||paused)return false;
  scene.choice=choice;scene.age=0;scene.kind=choice==='refuse'?'pactRefuse':'pact';scene.stage=choice==='refuse'?'refuse':'walk';scene.from={x:P.x,y:P.y};scene.fired=new Set();scene.before={damage:P.damage,physical:P.physical,maxHp:P.maxHp,hp:P.hp};
  if(choice!=='refuse'){const w=scene.weapons[choice],facing=w.x>=P.x?1:-1;scene.facing=facing;scene.target={x:w.x-facing*24,y:w.groundY-20};}
  panel.hidden=true;panel.querySelector?.('button:focus')?.blur?.();return true;
 }
 panel.addEventListener?.('click',event=>{const button=event.target.closest?.('[data-pact]');if(button)choose(button.dataset.pact);});
 window.addEventListener('keydown',event=>{if(active()?.stage!=='choice'||event.repeat)return;const choice={'1':'sword','2':'shield','3':'refuse'}[event.key];if(choice){event.preventDefault();event.stopImmediatePropagation?.();choose(choice);}},true);
 function pay(){if(!scene||scene.paid)return;const s=scene;P.angelPactDecision=true;s.paid=true;
  if(s.choice==='sword'){const loss=P.damage*.5,physicalSacrifice=P.physical*.5;P.damage-=loss;P.physical-=physicalSacrifice;P.angelPact={choice:'sword',attackSacrifice:loss,physicalSacrifice,phase};P.relics.push('Espada do Anjo · metade do ataque sacrificada');}
  else if(s.choice==='shield'){const old=P.maxHp;P.maxHp=afterHalf(old);P.hp=Math.max(.01,Math.min(P.maxHp,P.hp*(P.maxHp/old)));P.angelPact={choice:'shield',lifeSacrifice:old-P.maxHp,phase};P.relics.push('Escudo do Anjo · metade da vida sacrificada');}
 }
 function finish(){panel.hidden=true;P.moving=false;P.inv=Math.max(P.inv,1.2);scene=null;renderInventory();}
 function tick(dt){const s=active();if(!s)return;if(paused){panel.hidden=true;return;}lock();
  if(s.stage==='choice'){panel.hidden=false;return;}
  s.age+=Math.max(0,Math.min(.05,Number(dt)||0));const t=s.age;
  if(Number.isFinite(P.himikoV3Clock))P.himikoV3Clock+=dt;
  if(s.stage==='arrival'){const u=ease(t/1.6);P.x=s.from.x+(s.middle.x-s.from.x)*u;P.y=s.from.y+(s.middle.y-s.from.y)*u;P.facing=s.middle.x>=s.from.x?1:-1;P.moving=u<1;P.runTime+=dt;if(t>=1.9){s.stage='choice';show();}return;}
  if(s.choice==='refuse'){if(t>=1.65){pay();finish();}return;}
  if(t<1.5){const u=ease(t/1.5);P.x=s.from.x+(s.target.x-s.from.x)*u;P.y=s.from.y+(s.target.y-s.from.y)*u;P.facing=s.facing;P.moving=u<1;P.runTime+=dt;s.stage='walk';}
  else{s.stage=t<2.5?'grip':t<6.6?'drain':t<7.35?'extract':'recover';P.x=s.target.x;P.y=s.target.y;}
  if(t>=6.6)pay();if(t>=9.5)finish();
 }
 const baseUpdate=update;update=function(dt){if(scene&&state!=='play'){panel.hidden=true;scene=null;}if(active()){tick(dt);HimikoAngelSceneAudio.sync();return;}return baseUpdate(dt);};
 const baseShoot=shoot;shoot=function(...a){if(!active())return baseShoot(...a);};const baseCast=cast;cast=function(...a){if(!active())return baseCast(...a);};const baseHurt=hurt;hurt=function(...a){if(!active())return baseHurt(...a);};
 const dash=HimikoDash;globalThis.HimikoDash=Object.freeze({...dash,start(...a){return active()?false:dash.start(...a);}});
 const cards=levelCard;levelCard=function(...a){if(!active())return cards(...a);};const reward=bossReward;bossReward=function(...a){if(!active())return reward(...a);};
 const next=nextPhase;nextPhase=function(...a){if(!active())return next(...a);};
 const init=chooseMagic;chooseMagic=function(...a){scene=null;panel.hidden=true;P.angelPact=null;P.angelPactDecision=false;return init(...a);};
 globalThis.HimikoAngelPact=Object.freeze({begin,choose,current:active,tick,afterHalf,panel,snapshot:()=>scene?{stage:scene.stage,choice:scene.choice,age:scene.age,paid:scene.paid}:null});
})();
