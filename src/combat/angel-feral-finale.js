/* Failed ascension: the scene owns the clock until the single final reward. */
(() => {
  'use strict';
  const DURATION=17.3, PULSES=Object.freeze([2.35,3.8,5.25]);
  const handles=e=>!!globalThis.HimikoAngelFeral?.handles(e);
  const record=e=>HimikoAngelFeral.record(e);
  const stageAt=t=>t<1.5?'condense':t<6.25?'orb':t<8.65?'reveal':t<10.95?'drown':t<13.15?'judgment':t<15.85?'collapse':'aftermath';
  const pulseCount=f=>PULSES.filter(at=>f.age>=at).length;
  const active=e=>!!(e&&handles(e)&&!e.dead&&!record(e).done&&record(e).finale);
  const current=()=>state==='play'?enemies.find(active):null;
  function lockPlayer(){P.moving=false;mouse.down=false;}
  function sound(name,e){globalThis.HimikoSoundDesign?.play?.(name,0,{x:e.x,y:e.y});}
  function throb(index){
    if(typeof audio==='undefined'||!audio||!audioEnabled||audio.state!=='running')return;
    const at=audio.currentTime,o=audio.createOscillator(),g=audio.createGain();
    o.type='sine';o.frequency.setValueAtTime(96+index*24,at);o.frequency.exponentialRampToValueAtTime(31+index*5,at+.54);
    g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(.16,at+.024);g.gain.exponentialRampToValueAtTime(.0001,at+.67);
    o.connect(g);g.connect(audioSfxBus||master);o.start(at);o.stop(at+.7);o.onended=()=>{o.disconnect();g.disconnect();};
  }
  function scream(){
    if(typeof audio==='undefined'||!audio||!audioEnabled||audio.state!=='running')return;
    const at=audio.currentTime,o=audio.createOscillator(),v=audio.createOscillator(),mod=audio.createGain(),g=audio.createGain(),filter=audio.createBiquadFilter();
    o.type='sawtooth';o.frequency.setValueAtTime(94,at);o.frequency.exponentialRampToValueAtTime(142,at+.24);o.frequency.exponentialRampToValueAtTime(38,at+1.75);
    v.frequency.value=29;mod.gain.value=15;v.connect(mod);mod.connect(o.frequency);
    filter.type='bandpass';filter.frequency.setValueAtTime(1250,at);filter.frequency.exponentialRampToValueAtTime(480,at+1.8);filter.Q.value=.85;
    g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(.085,at+.1);g.gain.exponentialRampToValueAtTime(.0001,at+1.9);
    o.connect(filter);filter.connect(g);g.connect(audioSfxBus||master);o.start(at);v.start(at);o.stop(at+2);v.stop(at+2);
    o.onended=()=>{o.disconnect();v.disconnect();mod.disconnect();filter.disconnect();g.disconnect();};
  }
  function begin(e){
    if(!handles(e)||state!=='play')return false;
    const q=record(e);if(q.finale||q.done||e.dead)return false;
    q.model.stop();q.model.lift=0;q.dying=.001;
    q.finale={age:0,kind:'finale',fired:new Set(),revealed:false,x:q.model.x,y:q.model.y,facing:P.x>=q.model.x?1:-1,weapons:HimikoAngelJudgment.weapons(e)};
    e.hp=.001;e.bulletArmor=e.identityArmorBase=1;e.contact=0;e.r=0;
    enemyBullets=[];traps=[];P.bullets=[];meteors=[];
    globalThis.HimikoDash?.cancel?.();P.dashGhost=false;
    P.himikoV3ShootClock=P.himikoV3CastClock=P.himikoV3DashClock=0;P.himikoV3CastPending=false;
    if(typeof scoreState!=='undefined')scoreState.titleClock=0;
    screenShake=screenFlash=0;notice='';lockPlayer();sound('boss.warning',e);return true;
  }
  function tick(e,dt){
    const q=record(e),f=q.finale;if(!f||paused||state!=='play'||e.dead||!enemies.includes(e))return;
    f.age+=Math.max(0,Math.min(.05,Number(dt)||0));
    lockPlayer();notice='';screenShake=screenFlash=0;
    e.hp=.001;P.bullets=[];enemyBullets=[];traps=[];meteors=[];
    for(let index=0;index<3;index++)if(f.age>=PULSES[index]&&!f.fired.has('pulse'+index)){
      f.fired.add('pulse'+index);throb(index);sound('boss.stage',e);
    }
    if(f.age>=7.38&&!f.fired.has('scream')){f.fired.add('scream');if(!globalThis.HimikoAngelSceneAudio?.snapshot().ready)scream();}
    for(const [at,id,event]of [[6.25,'reveal','shield.break'],[8.65,'overreach','boss.warning'],[10.95,'weaponsAwake','shield.break'],[11.75,'shieldPin','boss.stage'],[13.15,'swordStrike',null],[13.32,'swordExit',null],[13.78,'swordThrough',null],[15.35,'implosion','boss.death']]){
      if(f.age>=at&&!f.fired.has(id)){f.fired.add(id);if(event)sound(event,e);}
    }
    f.revealed=f.age>=6.25;
    if(f.age<DURATION)return;
    q.done=true;e.hp=0;finaleKillBase(e);q.finale=null;P.inv=Math.max(P.inv,1.2);notice='JULGADO PELAS PRÓPRIAS ARMAS';globalThis.HimikoAngelPact?.begin(e,f);
  }
  const finaleKillBase=kill;
  kill=function(e){if(!handles(e))return finaleKillBase(e);const q=record(e);if(q.done)return finaleKillBase(e);if(!q.finale&&!e.dead)return begin(e);};
  const baseUpdate=update;
  update=function(dt){const e=current();if(e){tick(e,dt);return;}const r=baseUpdate(dt);if(current())lockPlayer();return r;};
  const baseShoot=shoot;shoot=function(...args){if(!current())return baseShoot(...args);};
  const baseCast=cast;cast=function(...args){if(!current())return baseCast(...args);};
  const baseHurt=hurt;hurt=function(...args){if(!current())return baseHurt(...args);};
  const dash=globalThis.HimikoDash;
  if(dash)globalThis.HimikoDash=Object.freeze({...dash,start(...args){return current()?false:dash.start(...args);}});
  globalThis.HimikoAngelFinale=Object.freeze({
    begin,tick,current,active:()=>!!current(),stateOf:f=>stageAt(f.age),stageAt,duration:DURATION,pulseTimes:PULSES,
    pulses:()=>{const e=current();return e?pulseCount(record(e).finale):0;},
    snapshot:()=>{const e=current(),f=e&&record(e).finale;return f?{age:f.age,stage:stageAt(f.age),pulses:pulseCount(f),revealed:f.revealed,events:[...f.fired]}:null;}
  });
})();
