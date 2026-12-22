/* Cinematic phase changes own their clock; combat resumes only after the pullback. */
(()=>{'use strict';
let scene=null;
const clamp=t=>Math.max(0,Math.min(1,t)),smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
function active(){return !!scene&&state==='play'&&!scene.enemy.dead&&enemies.includes(scene.enemy)}
function begin(e,stage,before){
 scene={enemy:e,stage,before:{...before,moving:false},age:0,duration:stage===2?6:7,impact:1.8,released:false};
 P.moving=false;globalThis.HimikoDash?.cancel();
 globalThis.HimikoSoundDesign?.play?.('boss.warning',0,{x:e.x,y:e.y});
}
function release(){const s=scene,e=s.enemy,q=HimikoTrojanBattle.record(e),m=q.model;
 s.released=true;
 if(m.stage<s.stage)updateEnemy(e,0);
 m.horse.age=0;m.horse.corruptAge=0;
 globalThis.HimikoSoundDesign?.play?.('shield.break',0,{x:e.x,y:e.y});
 globalThis.HimikoSoundDesign?.play?.('boss.stage',0,{x:e.x,y:e.y});
}
function tick(dt){if(!active()){scene=null;return}if(paused)return;
 const s=scene;s.age+=Math.max(0,Math.min(.05,dt));
 if(!s.released&&s.age>=s.impact)release();
 if(s.released){const h=HimikoTrojanBattle.record(s.enemy).model.horse;h.age=(s.age-s.impact)/2.4;h.corruptAge=h.age;h.mode=s.stage===2?'overload':'sludgeMelt';}
 if(s.age>=s.duration){const q=HimikoTrojanBattle.record(s.enemy),m=q.model;
 m.setMode(s.stage===2?'walk':'sludgeRest',1.4);if(s.stage===3)m.sludge.transition=0;
 m.cooldown=Math.max(m.cooldown,1.4);m.sludge.cooldown=Math.max(m.sludge.cooldown,1.8);
 enemyBullets=enemyBullets.filter(b=>b.trojanOwner!==s.enemy);P.inv=Math.max(P.inv,1.2);scene=null;
 }
}
const baseUpdate=update;
update=function(dt){
 if(scene){if(!active()){scene=null;return baseUpdate(dt)}tick(dt);return}
 // The normal game clock decrements freeze below zero; only positive values freeze combat.
 const e=state==='play'&&!paused&&!(P.freeze>0)?HimikoTrojanBattle.active().find(e=>HimikoTrojanBattle.ready(e)):null;
 const m=e&&HimikoTrojanBattle.record(e).model,before=m&&{...m.horse},stage=m?.stage;
 if(e&&stage<3&&e.hp/e.max<=(stage===1?.67:.33)){begin(e,stage+1,before);return}
 const result=baseUpdate(dt);
 if(e&&!e.dead&&m.stage>stage)begin(e,m.stage,before);
 return result;
};
const baseCast=cast;cast=function(...args){if(active())return;return baseCast(...args)};
const baseShoot=shoot;shoot=function(...args){if(active())return;return baseShoot(...args)};
const dash=globalThis.HimikoDash;if(dash)globalThis.HimikoDash=Object.freeze({...dash,start(...args){if(active())return false;return dash.start(...args)}});
const camera=HimikoCamera;
globalThis.HimikoCamera=Object.freeze({...camera,frame(shake=0,now){
 const f=camera.frame(shake,now);if(!active())return f;
 const s=scene,h=HimikoTrojanBattle.record(s.enemy).model.horse,weight=Math.min(smooth(s.age/1.2),smooth((s.duration-s.age)/1.2));
 const enabled=globalThis.HimikoSettings?.get?.().cinematicCamera!==false;
 const j=globalThis.HimikoSettings?.get?.().screenShake===false?0:Math.max(0,1-(s.age-s.impact)/.32)*(s.released?3:0);
 return {...f,zoom:1+(enabled?1.45:0)*weight,focusX:enabled?(h.x-W/2)*weight:0,focusY:enabled?(h.y-70-H/2)*weight:0,shakeX:Math.sin(s.age*95)*j,shakeY:Math.cos(s.age*83)*j*.6,cinematic:'trojan-transform'};
}});
function visualHorse(h){if(!active())return h;const s=scene;if(!s.released)return {...s.before,mode:'overload',age:s.age,corruptAge:10};return h}
const baseDraw=draw;draw=function(){const result=baseDraw();if(!active())return result;
 const s=scene,w=Math.min(smooth(s.age/.5),smooth((s.duration-s.age)/.7));
 x.save();x.fillStyle='#030209';x.globalAlpha=w*.82;x.fillRect(0,0,W,H);x.restore();
 x.save();HimikoCamera.apply(x,HimikoCamera.frame(0));HimikoTrojanArt.drawHorse(x,HimikoTrojanBattle.record(s.enemy).model.horse);x.restore();
 x.save();x.fillStyle='#030209';x.globalAlpha=w*.94;x.fillRect(0,0,W,46*w);x.fillRect(0,H-62*w,W,62*w);
 x.globalAlpha=w;x.textAlign='center';x.fillStyle=s.stage===2?'#ffe0c2':'#f6b0dc';x.font='13px "Press Start 2P"';
 x.fillText(s.stage===2?'A ARMADURA ERA UMA PRISÃO':'ÚLTIMA FASE · CORRUPÇÃO SEM FORMA',W/2,H-28);
 x.restore();return result;
};
globalThis.HimikoTrojanDrama=Object.freeze({active,visualHorse,snapshot:()=>scene?{stage:scene.stage,age:scene.age,duration:scene.duration,released:scene.released}:null});
})();

