/* Attack sounds follow actual damaging releases, never animation frame polling. */
(()=>{'use strict';
 const records=new WeakMap(),history=[];
 function record(e){let q=records.get(e);if(!q){q={clock:0,hp:e.hp,phase:e.identityStage,shield:null,strike:-1,seen:new WeakSet(),gates:{}};records.set(e,q);}return q;}
 function emit(e,q,id,sample,options={},gate=.08){
  if(q.clock<(q.gates[id]??-Infinity))return;q.gates[id]=q.clock+gate;
  const played=HimikoAngelSceneAudio.play(sample,{x:e.x,...options});
  history.push({phase:e.identityStage,id,sample,played});if(history.length>160)history.shift();
 }
 function tick(e,dt){
  if(!HimikoAngelGuard.handles(e)||e.dead||state!=='play'||paused||P.freeze>0||HimikoAngelJudgment.activeFor(e)||HimikoAngelFinale.active())return;
  const q=record(e);q.clock+=Math.max(0,Math.min(.05,dt));
  if(q.phase!==e.identityStage){q.phase=e.identityStage;q.hp=e.hp;}
  if(e.hp<q.hp-.001)emit(e,q,'pain','pain',{duration:1.05,volume:.78,rate:e.identityStage===3?.82:1},1.25);
  q.hp=e.hp;
  if(e.identityStage===1){
   const m=HimikoAngelGuard.record(e).model,s=m.sword;
   if(q.shield!==null&&m.shieldHP<q.shield){emit(e,q,'shieldHit',m.shieldHP<=0?'glass':'clash',{duration:m.shieldHP<=0?.9:.32,volume:.58},.14);}
   q.shield=m.shieldHP;
   if(s.active&&s.strikeId!==q.strike){q.strike=s.strikeId;const kind=s.attack?.kind,thrust=kind==='thrust',sample={slash:'slash',backhand:'metalSlash',rising:'slash',cleave:'heavySlash',thrust:'draw'}[kind]||'slash';emit(e,q,'sword',sample,{duration:thrust?.5:.68,rate:thrust?1.22:kind==='cleave'?.85:kind==='rising'?1.1:1,volume:.72},0);}
   return;
  }
  const feral=e.identityStage===3,m=feral?HimikoAngelFeral.record(e).model:HimikoAngelSovereign.record(e).model;
  if(feral&&m.leap&&m.leap.age>=m.leap.warning&&!q.seen.has(m.leap)){q.seen.add(m.leap);emit(e,q,'leap','slash',{rate:.8,duration:.4,volume:.45});}
  if(!feral&&m.attack?.kind==='dive'&&m.attack.age>=.35&&!q.seen.has(m.attack)){q.seen.add(m.attack);emit(e,q,'takeoff','draw',{rate:.7,duration:.75,volume:.6});}
  if(!feral&&m.attack?.kind==='dive'&&m.attack.age>=1.6&&q.dive!==m.attack){q.dive=m.attack;emit(e,q,'dive','slash',{rate:.78,duration:.5,volume:.85});}
  for(const h of m.hazards){
   if(h.age<h.warning||q.seen.has(h))continue;q.seen.add(h);
   const sounds=feral?{claw:'slash',bite:'heavySlash',landing:'armor',roar:'roar',rend:'rumble'}:{arc:h.side<0?'metalSlash':'heavySlash',lane:'slash',bolt:'slash',seal:'metalSlash',impact:'heavySlash',ring:'rumble'};
   const sample=sounds[h.kind];if(!sample)continue;
   emit(e,q,h.kind,sample,{duration:h.kind==='roar'?1.2:h.kind==='rend'||h.kind==='ring'?.45:.65,rate:feral?(h.kind==='claw'?.83:.75):h.kind==='bolt'?1.35:1,volume:h.kind==='bolt'?.46:h.kind==='rend'?.5:.72},h.kind==='rend'?.095:.075);
  }
 }
 const updateBase=updateEnemy;updateEnemy=function(e,dt){if(HimikoAngelGuard.handles(e))record(e);const r=updateBase(e,dt);tick(e,dt);return r;};
 globalThis.HimikoAngelBattleAudio=Object.freeze({tick,history:()=>history.map(e=>({...e})),clear:()=>{history.length=0;}});
})();
