/* Recorded effects follow the cinematic clock, including pause, mute and seeking. */
(()=>{'use strict';
 const bank=new Map(),voices=new Map(),played=new Set(),battleVoices=new Set();let context=null,loading=null,scene=null,bus=null;
 const cue=(at,id,sample,duration,volume=1,rate=1,offset=0)=>({at,id,sample,duration,volume,rate,offset});
 const tracks={
  pactArrival:[],
  pact:[cue(1.65,'grip','draw',.65,.48,.72),cue(2.15,'resistance','rumble',4.6,.4,.85),cue(2.5,'transfer','energy',4.1,.7,.8),cue(6.6,'release','clash',1.1,.75,.82),cue(6.6,'crack','glass',.8,.38,.85),cue(7.1,'bond','draw',1.15,.4,.65)],
  pactRefuse:[cue(.05,'dissolve','draw',1.5,.24,.6)],
  transition:[cue(.55,'raise','draw',.78,.5),cue(1.46,'plantSword','armor',1,.95),cue(1.58,'plantShield','clash',1.25,.7,.8),cue(1.46,'floor','rumble',2.1,.62,.85),cue(3.1,'wings','glass',1.25,.7,.85),cue(3.28,'feral','choke',1.8,.8,.9)],
  finale:[cue(1.7,'orbLaugh','laugh',4.3,.95,1),cue(0,'gravity','rumble',6,.72,.78),cue(2.35,'pulse0','armor',.6,.42,.65),cue(3.8,'pulse1','armor',.7,.57,.75),cue(5.25,'pulse2','armor',.8,.76,.85),cue(6.25,'shell','glass',1.35,.9,.82),cue(7.32,'scream','roar',2.2,1.12,.86),cue(9.35,'choking','choke',1.25,.75,.72),cue(10.95,'recall','draw',.95,.8,.85),cue(11.75,'shield','clash',1.3,.95,.72),cue(12.84,'swordFlight','draw',.55,.95,1.25),cue(13.15,'pierce','pierce',1.45,1.25),cue(13.4,'lastBreath','choke',1.35,.65,.65),cue(15.35,'collapse','boom',1.6,1,.75),cue(15.48,'debris','glass',1.2,.4,.7)]
 };
 async function prepare(){
  if(typeof audio==='undefined'||!audio?.decodeAudioData||typeof atob!=='function')return false;
  if(context===audio&&loading)return loading;
  stop();stopBattle();if(bus)bus.disconnect();bank.clear();context=audio;
  bus=audio.createDynamicsCompressor();bus.threshold.value=-12;bus.knee.value=8;bus.ratio.value=4;bus.attack.value=.004;bus.release.value=.16;bus.connect(audioSfxBus||master);
  loading=Promise.all(Object.entries(HimikoAngelAudioData).map(async([id,entry])=>{try{
   const binary=atob(entry.data),bytes=new Uint8Array(binary.length);for(let i=0;i<bytes.length;i++)bytes[i]=binary.charCodeAt(i);
   const buffer=await context.decodeAudioData(bytes.buffer),samples=buffer.getChannelData(0);let first=0;
   // Skip encoder padding and silence so the attack onset lands on the authored frame.
   while(first<Math.min(samples.length,buffer.sampleRate*.5)&&Math.abs(samples[first])<.008)first++;
   bank.set(id,{buffer,offset:Math.max(0,first/buffer.sampleRate-.012)});
  }catch(error){console.warn('Angel scene sample unavailable:',id,error.message);}})).then(()=>true);
  return loading;
 }
 function stop(){for(const v of voices.values()){try{v.source.stop();}catch(_){}v.source.disconnect();v.gain.disconnect();}voices.clear();}
 function stopBattle(){for(const v of [...battleVoices]){try{v.source.stop();}catch(_){}v.source.disconnect();v.gain.disconnect();battleVoices.delete(v);}}
 function play(sample,{volume=.65,rate=1,duration=.65,x:position=480}={}){
  const clip=bank.get(sample);if(!clip||paused||!audioEnabled||context?.state!=='running'||activeScene()||state!=='play'||battleVoices.size>=10)return false;
  const source=context.createBufferSource(),gain=context.createGain(),pan=context.createStereoPanner(),at=context.currentTime;
  duration=Math.min(duration,(clip.buffer.duration-clip.offset)/rate);if(duration<=0)return false;
  source.buffer=clip.buffer;source.playbackRate.value=rate;pan.pan.value=Math.max(-.7,Math.min(.7,(position/W-.5)*1.2));
  gain.gain.setValueAtTime(volume,at);gain.gain.setValueAtTime(volume,at+Math.max(0,duration-.07));gain.gain.linearRampToValueAtTime(0,at+duration);
  source.connect(gain);gain.connect(pan);pan.connect(bus);const v={source,gain};battleVoices.add(v);
  source.onended=()=>{battleVoices.delete(v);source.disconnect();gain.disconnect();pan.disconnect();};source.start(at,clip.offset,duration*rate);return true;
 }
 function activeScene(){const pact=globalThis.HimikoAngelPact?.current();if(pact)return pact;const e=globalThis.HimikoAngelFinale?.current();if(e)return HimikoAngelFeral.record(e).finale;const t=globalThis.HimikoAngelJudgment?.current();return t?HimikoAngelJudgment.record(t).transition:null;}
 function sync(){
  const next=activeScene();document.querySelector('#wrap')?.classList?.toggle('angel-cinematic',!!next&&!paused);
  if(next||paused||!audioEnabled||state!=='play')stopBattle();
  if(next!==scene){stop();scene=next;played.clear();globalThis.HimikoScore?.refreshMix?.();}
  if(!scene||paused||!audioEnabled||context?.state!=='running'){stop();return;}
  const t=scene.age,list=tracks[scene.kind||'finale']||[];
  for(const [id,v]of voices)if(t>=v.until||t<v.at){try{v.source.stop();}catch(_){}v.source.disconnect();v.gain.disconnect();voices.delete(id);}
  for(const q of list){
   const clip=bank.get(q.sample);if(!clip)continue;
   const offset=clip.offset+q.offset,duration=Math.min(q.duration,(clip.buffer.duration-offset)/q.rate),elapsed=t-q.at;
   if(elapsed<0||elapsed>=duration||voices.has(q.id))continue;
   const source=context.createBufferSource(),gain=context.createGain(),now=context.currentTime,remaining=duration-elapsed;
   source.buffer=clip.buffer;source.playbackRate.value=q.rate;
   gain.gain.setValueAtTime(q.volume,now);gain.gain.setValueAtTime(q.volume,now+Math.max(0,remaining-.13));gain.gain.linearRampToValueAtTime(0,now+remaining);
   source.connect(gain);gain.connect(bus);source.start(now,offset+elapsed*q.rate,remaining*q.rate);
   voices.set(q.id,{source,gain,at:q.at,until:q.at+duration});played.add(q.id);
  }
 }
 const init=initAudio;initAudio=function(...a){const r=init(...a);prepare();return r;};
 const baseUpdate=update;update=function(...a){const r=baseUpdate(...a);sync();return r;};
 const baseDraw=draw;draw=function(...a){const r=baseDraw(...a);sync();return r;};
 const musicVolume=recordedScoreVolume;recordedScoreVolume=function(level){return musicVolume(level*(activeScene()?.2:1));};
 const toggle=toggleAudio;toggleAudio=function(...a){const r=toggle(...a);sync();return r;};
 globalThis.HimikoAngelSceneAudio=Object.freeze({prepare,sync,stop,play,stopBattle,tracks,snapshot:()=>({ready:bank.size,active:voices.size,battleActive:battleVoices.size,played:[...played],clips:[...bank].map(([id,c])=>({id,duration:c.buffer.duration,offset:c.offset}))})});
})();
