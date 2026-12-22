/* Passo 5 — paisagem sonora procedural e controles de áudio. */
let audioSfxBus=null,audioMusicBus=null,audioTimer=null,audioStep=0,audioEnabled=true;
/* Mixagem central: sliders do jogador são a fonte de verdade. Faixas HTML
   (trilhas gravadas) não passam pelo AudioContext, por isso precisam receber
   também o volume geral aqui. */
function audioMixSettings(){
 let saved=globalThis.HimikoSettings?.get?.();
 return {
  master:Math.max(0,Math.min(1,Number.isFinite(saved?.master)?saved.master:1)),
  music:Math.max(0,Math.min(1,Number.isFinite(saved?.music)?saved.music:1)),
  sfx:Math.max(0,Math.min(1,Number.isFinite(saved?.sfx)?saved.sfx:1))
 }
}
function audioMixLevel(channel,base=1,duck=1){
 let mix=audioMixSettings(),channelLevel=channel==='music'?mix.music:mix.sfx;
 return Math.max(0,Math.min(1,base*mix.master*channelLevel*Math.max(0,Math.min(1,duck))))
}
function audioBusLevel(channel,base=1,duck=1){
 let mix=audioMixSettings(),channelLevel=channel==='music'?mix.music:mix.sfx;
 return Math.max(0,Math.min(1,base*channelLevel*Math.max(0,Math.min(1,duck))))
}
globalThis.HimikoAudioMix=Object.freeze({
 settings:audioMixSettings,
 media:(channel,base=1,duck=1)=>audioMixLevel(channel,base,duck),
 bus:(channel,base=1,duck=1)=>audioBusLevel(channel,base,duck),
 master:(base=.72)=>Math.max(0,Math.min(1,base*audioMixSettings().master))
});
/* Amostras raras licenciadas: usadas apenas em revelações Glitch, enquanto o
   combate normal continua leve e procedural. */
const externalSfx={
 glitch:['VFX/vfx novos/Glitch Bits/UIGlitch_Bit 007_VZ_GN.wav','VFX/vfx novos/Distortions/UIGlitch_Distortion 004_VZ_GN.wav'],
 flicker:['VFX/vfx novos/Glitch Crackles/UIGlitch_Crackle Short 004_VZ_GN.wav','VFX/vfx novos/Glitch Crackles/UIGlitch_Crackle Short 011_VZ_GN.wav']
};
const externalSfxCursor={};
function playExternalSfx(kind,base=.35){
 if(!audioEnabled||!externalSfx[kind]?.length)return false;
 let list=externalSfx[kind],cursor=externalSfxCursor[kind]||0,source=list[cursor%list.length];
 externalSfxCursor[kind]=cursor+1;
 try{let clip=new Audio(source);clip.preload='auto';clip.volume=audioMixLevel('sfx',base);clip.play().catch(()=>{});return true}catch(_){return false}
}
globalThis.HimikoAudioSamples=Object.freeze({play:playExternalSfx});
const audioGate={};
function audioTone(freq,duration=.1,type='square',volume=.04,delay=0,bend=1,bus='sfx'){
 if(!audio||!audioEnabled)return;
 let now=audio.currentTime+delay,o=audio.createOscillator(),g=audio.createGain(),target=bus==='music'?audioMusicBus:audioSfxBus;
 o.type=type;o.frequency.setValueAtTime(Math.max(35,freq),now);o.frequency.exponentialRampToValueAtTime(Math.max(35,freq*bend),now+duration);
 g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(Math.max(.0002,volume),now+.008);g.gain.exponentialRampToValueAtTime(.0001,now+duration);
 o.connect(g);g.connect(target||master);o.start(now);o.stop(now+duration+.02)
}
function audioNoise(duration=.09,volume=.025,delay=0){
 if(!audio||!audioEnabled)return;
 let length=Math.max(1,Math.floor(audio.sampleRate*duration)),buffer=audio.createBuffer(1,length,audio.sampleRate),data=buffer.getChannelData(0);
 for(let i=0;i<length;i++)data[i]=(Math.random()*2-1)*(1-i/length);
 let src=audio.createBufferSource(),filter=audio.createBiquadFilter(),g=audio.createGain(),now=audio.currentTime+delay;filter.type='bandpass';filter.frequency.value=720;filter.Q.value=.7;g.gain.setValueAtTime(volume,now);g.gain.exponentialRampToValueAtTime(.0001,now+duration);src.buffer=buffer;src.connect(filter);filter.connect(g);g.connect(audioSfxBus||master);src.start(now)
}
function musicScene(){if(P.bonus)return'bonus';if(state!=='play'||paused)return'menu';return enemies.some(e=>e.boss)?'boss':'combat'}
function soundtrackTick(){
 if(!audio||!audioEnabled||audio.state!=='running')return;
 let scene=musicScene(),school=P.school||P.magic||1,roots=[0,57,53,60,48,62],root=roots[school]||57,step=audioStep++,pattern,tempo=.18;
 if(scene==='bonus'){pattern=[0,4,7,9,7,4,2,7];root=60;tempo=.2}
 else if(scene==='boss'){
  let boss=enemies.find(enemy=>enemy.boss),id=boss?.bossIdentity||0;
  let roots=[45,50,41,54,47,52,38,57,43,36],patterns=[
   [0,0,3,7,1,0,6,3],[0,7,3,10,2,8,5,1],[0,1,0,6,3,1,8,0],[0,6,1,7,2,8,3,9],[0,2,5,3,7,5,8,2],
   [0,4,1,6,3,8,2,7],[0,0,1,0,6,1,8,3],[0,7,11,7,3,8,10,5],[0,5,1,8,3,10,2,7],[0,1,0,1,6,5,1,0]
  ];
  root=roots[id];pattern=patterns[id];tempo=[.16,.15,.19,.17,.14,.16,.2,.17,.15,.21][id]
 }
 else if(scene==='combat'){pattern=[0,2,3,7,5,3,2,8];tempo=.18}
 else{pattern=[0,7,3,7,5,7,2,7];tempo=.26}
 let semitone=pattern[step%pattern.length],freq=440*Math.pow(2,(root+semitone-69)/12);
 if(step%2===0)audioTone(freq,tempo*.72,scene==='bonus'?'triangle':'square',scene==='menu'?.008:.012,0,1,'music');
 if(step%4===0)audioTone(freq/2,tempo*1.8,'triangle',scene==='boss'?.022:.015,0,.995,'music');
 if(scene==='boss'&&step%8===6)audioTone(freq*1.5,.1,'sawtooth',.008,0,.78,'music')
}
initAudio=function(){
 if(audio){if(audio.state==='suspended')audio.resume();return}
 audio=new(window.AudioContext||window.webkitAudioContext)();master=audio.createGain();audioSfxBus=audio.createGain();audioMusicBus=audio.createGain();
 master.gain.value=HimikoAudioMix.master(.72);audioSfxBus.gain.value=HimikoAudioMix.bus('sfx',.82);audioMusicBus.gain.value=HimikoAudioMix.bus('music',.72);audioSfxBus.connect(master);audioMusicBus.connect(master);master.connect(audio.destination);
 audioTimer=setInterval(soundtrackTick,180);syncAudioUi()
};
sfx=function(name,extra=0){
 if(!audio||!audioEnabled)return;let now=performance.now(),limit={shot:48,enemy:70,hit:85,fragment:45,dice:42,cancel:55}[name]||0;if(now-(audioGate[name]||0)<limit)return;audioGate[name]=now;
 if(name==='shot'){audioTone(690,.055,'triangle',.028,0,1.45);audioTone(330,.045,'square',.012,.008,.72)}
 else if(name==='enemy')audioTone(165,.1,'square',.028,0,.72);
 else if(name==='hit'){audioNoise(.11,.065);audioTone(92,.16,'sawtooth',.045,0,.42)}
 else if(name==='card'){audioTone(420,.1,'triangle',.035);audioTone(630,.13,'triangle',.03,.07)}
 else if(name==='dice')audioTone(205+Math.random()*85,.035,'square',.018,0,.94);
 else if(name==='secret')[0,4,7,12].forEach((n,i)=>audioTone(360*Math.pow(2,n/12),.24,'triangle',.035,i*.075,1.02));
 else if(name==='boss'){audioNoise(.2,.055);audioTone(64,.34+extra,'sawtooth',.052,0,.55)}
 else if(name==='dash'){audioNoise(.09,.028);audioTone(145,.12,'sawtooth',.033,0,3.1)}
 else if(name==='spell')[0,3,7].forEach((n,i)=>audioTone(245*Math.pow(2,n/12),.22,'triangle',.04,i*.035,1.65));
 else if(name==='fragment')audioTone(820,.075,'triangle',.025,0,1.28);
 else if(name==='cancel'){audioNoise(.045,.018);audioTone(410,.055,'square',.012,0,.62)}
 else if(name==='kill')audioTone(120,.09,'square',.02,0,1.7);
 else if(name==='warning'){audioTone(118,.18,'sawtooth',.04);audioTone(88,.2,'square',.025,.1,.9)}
 else if(name==='bossPattern'){let root=112+extra*9;audioTone(root,.11,'square',.03,0,1.45);audioTone(root*1.5,.09,'triangle',.022,.07,.82)}
 else if(name==='bossSpecial'){let root=62+extra*5;audioNoise(.14,.04);[0,3,6].forEach((n,i)=>audioTone(root*Math.pow(2,n/12),.24,'sawtooth',.035,i*.075,.72))}
 else if(name==='bossStage'){let root=74+extra*4;[0,5,8,12].forEach((n,i)=>audioTone(root*Math.pow(2,n/12),.3,'square',.035,i*.07,1.08))}
 else if(name==='discovery'){audioTone(294,.15,'triangle',.028);audioTone(440,.18,'triangle',.025,.08);audioTone(587,.22,'triangle',.022,.17)}
 else if(name==='bonusStart')[0,7,12].forEach((n,i)=>audioTone(330*Math.pow(2,n/12),.3,'triangle',.04,i*.13,1.03));
 else if(name==='bonusPerfect')[0,4,7,12,16].forEach((n,i)=>audioTone(392*Math.pow(2,n/12),.32,'triangle',.04,i*.08,1.01));
 else if(name==='bonusFail')audioTone(220,.35,'triangle',.038,0,.52);
 else if(name==='droneSpell'){let root=[0,330,220,392,174,523][extra]||330;audioTone(root,.12,'triangle',.025,0,1.5);audioTone(root*1.5,.16,'sine',.018,.045,.84)}
 else audioTone(300,.12,'triangle',.03,0,1.4)
};
function syncAudioUi(){let b=document.querySelector('#audioToggle'),p=document.querySelector('#pauseAudio');if(b){b.textContent=(audioEnabled?'SOM: ON':'SOM: OFF')+(globalThis.HimikoGamepad?.using?.()?'':' [M]');b.classList.toggle('off',!audioEnabled)}if(p)p.textContent=audioEnabled?'DESLIGAR SOM':'LIGAR SOM'}
function resumeGameAudio(){if(!audio){if(audioEnabled)initAudio();return}if(audio.state==='suspended')audio.resume()}
function toggleAudio(){if(!audio)initAudio();else resumeGameAudio();audioEnabled=!audioEnabled;if(master)master.gain.setTargetAtTime(audioEnabled?HimikoAudioMix.master(.72):.0001,audio.currentTime,.025);syncAudioUi();notice=audioEnabled?'SOM ATIVADO':'SOM DESATIVADO'}
let soundButton=document.createElement('button');soundButton.id='audioToggle';soundButton.className='audio-toggle';soundButton.onclick=toggleAudio;document.querySelector('#wrap').appendChild(soundButton);syncAudioUi();
window.addEventListener('keydown',e=>{if(!globalThis.HimikoSettings?.isOpen?.()&&!e.repeat&&e.key.toLowerCase()==='m'){e.preventDefault();toggleAudio()}},true);
window.addEventListener('pointerdown',resumeGameAudio,{passive:true});
window.addEventListener('keydown',resumeGameAudio,{passive:true});
