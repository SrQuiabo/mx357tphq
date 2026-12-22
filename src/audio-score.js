/* Trilha adaptativa original: leitmotivos, orquestração procedural e transições de cena. */
const HIMIKO_SCORE_VERSION='1.4.0';
const HIMIKO_MAIN_MOTIF=Object.freeze([0,2,3,7,5,3,10,7]);

const schoolScores=Object.freeze({
  1:{name:'GEOMETRIA DO IMPOSSÍVEL',root:57,motif:[0,3,7,10,8,7,3,2],progression:[0,3,-2,5],lead:'crystal',harmony:'veil'},
  2:{name:'CORAÇÃO EM COMBUSTÃO',root:53,motif:[0,1,7,6,3,8,7,1],progression:[0,5,1,7],lead:'brass',harmony:'ember'},
  3:{name:'ASAS SOBRE O RUÍDO',root:60,motif:[0,4,7,11,9,7,4,12],progression:[0,5,7,3],lead:'choir',harmony:'halo'},
  4:{name:'PESO DO JURAMENTO',root:48,motif:[0,2,5,3,0,-2,3,2],progression:[0,-2,3,-5],lead:'horn',harmony:'stone'},
  5:{name:'CÉU DE CRISTAL',root:62,motif:[0,2,7,9,14,12,9,7],progression:[0,7,5,9],lead:'star',harmony:'orbit'}
});

const bossScores=Object.freeze([
 {name:'COROA SOB A PELE',root:45,motif:[0,0,3,7,1,0,6,3],progression:[0,1,-2,3],lead:'royal'},
 {name:'CINCO GARGANTAS',root:50,motif:[0,7,3,10,2,8,5,1],progression:[0,3,5,1],lead:'hydra'},
 {name:'MURALHA SEM PORTA',root:41,motif:[0,1,0,6,3,1,8,0],progression:[0,-1,3,-2],lead:'iron'},
 {name:'O PREÇO DO OLHAR',root:54,motif:[0,6,1,7,2,8,3,9],progression:[0,1,2,3],lead:'glass'},
 {name:'MIL CORPOS, UM PULSO',root:47,motif:[0,2,5,3,7,5,8,2],progression:[0,5,3,2],lead:'swarm'},
 {name:'PRESENTE ENVENENADO',root:52,motif:[0,4,1,6,3,8,2,7],progression:[0,4,1,-1],lead:'musicbox'},
 {name:'MONTANHA DE SILÍCIO',root:38,motif:[0,0,1,0,6,1,8,3],progression:[0,-2,1,-3],lead:'anvil'},
 {name:'CÉU NEGADO',root:57,motif:[0,7,11,7,3,8,10,5],progression:[0,7,3,5],lead:'fallen'},
 {name:'FOME ENTRE PORTAIS',root:43,motif:[0,5,1,8,3,10,2,7],progression:[0,5,-1,8],lead:'abyss'},
 {name:'ERRO IRRECUPERÁVEL',root:36,motif:[0,1,0,1,6,5,1,0],progression:[0,1,-5,-1],lead:'signal'}
]);

const scoreScenes=Object.freeze({
 menu:{name:'LUZ NA ÚLTIMA TELA',root:57,motif:HIMIKO_MAIN_MOTIF,progression:[0,-2,3,-5],lead:'veil'},
 combat:{name:'RITUAL EM MOVIMENTO'},
 boss:{name:'ENTIDADE DO CICLO'},
 bonus:{name:'DANÇA DOS CRISTAIS',root:60,motif:[0,4,7,9,12,9,7,4],progression:[0,5,7,9],lead:'crystal'},
 death:{name:'A MEMÓRIA NÃO SE APAGA',root:52,motif:[7,5,3,2,0,-2,-5,-7],progression:[0,-2,-5,-7],lead:'choir'}
});

let scoreState={scene:'',step:0,bar:0,title:'',titleClock:0,section:0};

const recordedScoreCatalog=Object.freeze([
 {id:'menu',name:'MÚSICA DO MENU',src:'musica/musica menu.mp3',scenes:Object.freeze(['menu','death']),volume:.32,deathVolume:.2},
 {id:'combat',name:'NORMAL STAGE',src:'musica/normal stage.mp3',scenes:Object.freeze(['combat']),volume:.38},
 {id:'bonus',name:'NEON BONUS STAGE',src:'musica/Neon Bonus Stage.mp3',scenes:Object.freeze(['bonus']),volume:.36},
 {id:'boss_a',name:'BOSS FIGHT',src:'musica/boss figth.mp3',scenes:Object.freeze(['boss']),variant:0,volume:.44},
 {id:'boss_b',name:'BOSS FIGHT II',src:'musica/boss figth 1.mp3',scenes:Object.freeze(['boss']),variant:1,volume:.44}
]);
let recordedScoreTracks=[],recordedScoreScene='',recordedScoreTrackId='',recordedScoreReady=false,scoreSceneMemory='combat';

function recordedScoreVolume(level){
 let volume=globalThis.HimikoAudioMix?.media?.('music',level);
 return Number.isFinite(volume)?volume:Math.max(0,Math.min(1,level))
}
function refreshRecordedScoreMix(immediate=true){
 for(let track of recordedScoreTracks){
  if(!track?.media||!Number.isFinite(track.target))continue;
  let target=recordedScoreVolume(track.target),step=immediate?1:.16;
  track.media.volume=Math.max(0,Math.min(1,track.media.volume+(target-track.media.volume)*step))
 }
}

function recordedBossIdentity(){return enemies.find(enemy=>enemy.boss)?.bossIdentity||0}
function recordedTrackForScene(scene,bossIdentity=recordedBossIdentity()){
 if(scene==='boss'){
  let variants=recordedScoreCatalog.filter(track=>track.scenes.includes('boss'));
  return variants[Math.abs(bossIdentity|0)%variants.length]||recordedScoreCatalog[0]
 }
 return recordedScoreCatalog.find(track=>track.scenes.includes(scene))||recordedScoreCatalog[0]
}
function prepareRecordedScore(){
 if(recordedScoreReady||typeof Audio==='undefined')return;recordedScoreReady=true;
 recordedScoreTracks=recordedScoreCatalog.map(definition=>{let media=new Audio(definition.src);media.loop=true;media.preload='auto';media.volume=0;let track={definition,media,target:0,failed:false};media.addEventListener?.('error',()=>track.failed=true);return track})
}
function recordedScoreTick(scene,immediate=false){
 prepareRecordedScore();recordedScoreScene=scene;let selected=recordedTrackForScene(scene);recordedScoreTrackId=selected.id;
 for(let track of recordedScoreTracks){
  let selectedVolume=scene==='death'?(selected.deathVolume||selected.volume*.58):selected.volume,target=audioEnabled&&!track.failed&&track.definition===selected?selectedVolume:0;
  track.target=target;let mixedTarget=recordedScoreVolume(target),step=immediate?1:.16;track.media.volume=Math.max(0,Math.min(1,track.media.volume+(mixedTarget-track.media.volume)*step));
  if(target>0&&track.media.paused)track.media.play().catch(()=>{});
  if(target===0&&track.media.volume<.006&&!track.media.paused)track.media.pause()
 }
}

function scoreScene(){
 if(P.bonus){scoreSceneMemory='bonus';return'bonus'}
 if(state==='dead'||state==='dying')return'death';
 if(state==='play'){
  scoreSceneMemory=enemies.some(enemy=>enemy.boss)?'boss':'combat';
  return scoreSceneMemory
 }
 if(state==='meta'||state==='start')return'menu';
 return scoreSceneMemory
}

function scoreArrangement(scene=scoreScene(),school=P.school||P.magic||1,bossIdentity=0){
 if(scene==='combat')return{scene,...schoolScores[school]};
 if(scene==='boss')return{scene,...bossScores[Math.max(0,Math.min(9,bossIdentity|0))]};
 return{scene,...scoreScenes[scene]}
}

function scoreFrequency(midi){return 440*Math.pow(2,(midi-69)/12)}

function scoreVoice(midi,duration=.2,instrument='veil',volume=.012,delay=0,bend=1,octave=0){
 if(!audio||!audioEnabled||audio.state!=='running')return;
 let now=audio.currentTime+delay,freq=scoreFrequency(midi+octave*12),osc=audio.createOscillator(),gain=audio.createGain(),filter=audio.createBiquadFilter();
 let voices={crystal:['triangle',4200,.006],brass:['sawtooth',1250,.014],choir:['sine',1800,.01],horn:['triangle',900,.018],star:['sine',5200,.006],royal:['square',1350,.013],hydra:['sawtooth',1050,.012],iron:['square',720,.014],glass:['triangle',3600,.006],swarm:['square',1900,.008],musicbox:['triangle',4700,.005],anvil:['sawtooth',580,.015],fallen:['sine',2100,.01],abyss:['sawtooth',760,.011],signal:['square',980,.009],veil:['triangle',2200,.007],ember:['sawtooth',1450,.01],halo:['sine',2600,.008],stone:['triangle',780,.014],orbit:['sine',3800,.006],bass:['triangle',520,.018]};
 let voice=voices[instrument]||voices.veil;osc.type=voice[0];filter.type='lowpass';filter.frequency.setValueAtTime(voice[1],now);filter.Q.value=.7;osc.frequency.setValueAtTime(freq,now);osc.frequency.exponentialRampToValueAtTime(Math.max(35,freq*bend),now+duration);
 gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(Math.max(.0002,volume+voice[2]),now+.015);gain.gain.exponentialRampToValueAtTime(.0001,now+duration);osc.connect(filter);filter.connect(gain);gain.connect(audioMusicBus||master);osc.start(now);osc.stop(now+duration+.03)
}

function scoreChord(root,quality,instrument,volume,delay=0,duration=.5){
 let intervals=quality==='bright'?[0,4,7,11]:quality==='open'?[0,5,7,12]:[0,3,7,10];
 intervals.forEach((note,index)=>scoreVoice(root+note,duration,instrument,volume*(index? .7:1),delay+index*.018,1,index===3?1:0))
}

function scoreKick(volume=.018,delay=0){
 if(!audio||!audioEnabled||audio.state!=='running')return;let now=audio.currentTime+delay,osc=audio.createOscillator(),gain=audio.createGain();osc.type='sine';osc.frequency.setValueAtTime(92,now);osc.frequency.exponentialRampToValueAtTime(42,now+.12);gain.gain.setValueAtTime(volume,now);gain.gain.exponentialRampToValueAtTime(.0001,now+.13);osc.connect(gain);gain.connect(audioMusicBus||master);osc.start(now);osc.stop(now+.15)
}

function scorePercussion(step,scene,intensity){
 if(scene==='menu'||scene==='death')return;
 if(step%8===0)scoreKick(.012+intensity*.009);
 if(step%8===4)audioNoise(.045,.004+intensity*.004);
 if(step%2===0&&scene!=='bonus')audioNoise(.018,.0015+intensity*.0015);
 if(scene==='bonus'&&step%4===2)scoreVoice(84,.045,'crystal',.0025,0,1.08)
}

function scoreTransition(scene,arrangement){
 if(!audio||!audioEnabled||audio.state!=='running')return;
 if(scene==='boss'){
  scoreKick(.035);scoreVoice(arrangement.root-12,.55,'brass',.022,0,.55);scoreVoice(arrangement.root,.42,arrangement.lead,.016,.12,1.5)
 }else if(scene==='bonus'){
  [0,4,7,12].forEach((note,index)=>scoreVoice(arrangement.root+note,.3,'crystal',.009,index*.07,1.02))
 }else if(scene==='death'){
  [7,3,0,-5].forEach((note,index)=>scoreVoice(arrangement.root+note,.65,'choir',.01,index*.12,.98))
 }else if(scene==='combat'){
  scoreVoice(arrangement.root-12,.32,'bass',.016);scoreVoice(arrangement.root+7,.24,arrangement.lead,.008,.08,1.12)
 }
}

function scoreIntensity(scene){
 if(scene==='boss')return Math.min(1,.62+(enemies.find(enemy=>enemy.boss)?.identityStage||1)*.13);
 if(scene==='combat'){let cap=Math.max(1,BALANCE_CONFIG.activeCap(Math.floor((phase-1)/BALANCE_CONFIG.cycleLength),(phase-1)%BALANCE_CONFIG.cycleLength+1,P.gameDifficulty));return Math.min(1,.3+enemies.length/cap*.55+(P.hp/P.maxHp<.3?.15:0))}
 return scene==='bonus'?.38:.18
}

function adaptiveSoundtrackTick(){
 let scene=scoreScene();recordedScoreTick(scene);
 if(!audio||!audioEnabled||audio.state!=='running')return;
 let boss=enemies.find(enemy=>enemy.boss),arrangement=scoreArrangement(scene,P.school||P.magic||1,boss?.bossIdentity||0);
 if(scene!==scoreState.scene){scoreState.scene=scene;scoreState.step=0;scoreState.bar=0;scoreState.section=0;scoreState.title=arrangement.name;scoreState.titleClock=3.6;scoreTransition(scene,arrangement)}
 let step=scoreState.step++,stepInBar=step%16,bar=Math.floor(step/16),motifIndex=Math.floor(stepInBar/2)%arrangement.motif.length,chordShift=arrangement.progression[bar%arrangement.progression.length],intensity=scoreIntensity(scene),root=arrangement.root+chordShift;
 scoreState.bar=bar;scoreState.section=Math.floor(bar/4)%3;scoreState.titleClock=Math.max(0,scoreState.titleClock-.18);
 if(stepInBar%4===0)scoreVoice(root-12,.42,'bass',.006+intensity*.007,0,.995);
 if(stepInBar%8===0){let quality=scene==='bonus'||(scene==='combat'&&(P.school||P.magic)===3)?'bright':scene==='boss'?'open':'minor';scoreChord(root,quality,arrangement.harmony||arrangement.lead,.0028+intensity*.0028,0,.62)}
 if(stepInBar%2===0){let note=arrangement.motif[motifIndex],lift=scene==='boss'&&boss?.identityStage===3?12:0,mainReturn=scene==='combat'&&bar%4===3?HIMIKO_MAIN_MOTIF[motifIndex]:note;scoreVoice(arrangement.root+mainReturn+12+lift,.24+(scene==='menu'?.2:0),arrangement.lead,.0038+intensity*.005,0,1)}
 if(scene==='boss'&&stepInBar%4===2)scoreVoice(root+7,.18,arrangement.lead,.0025+intensity*.003,0,.72);
 scorePercussion(stepInBar,scene,intensity)
}

soundtrackTick=adaptiveSoundtrackTick;

const recordedScoreInitAudio=initAudio;
initAudio=function(){recordedScoreInitAudio();prepareRecordedScore();if(audioMusicBus)audioMusicBus.gain.value=globalThis.HimikoAudioMix?.bus?.('music',.18)??.18;recordedScoreTick(scoreScene(),true)};
const recordedScoreToggleAudio=toggleAudio;
toggleAudio=function(){recordedScoreToggleAudio();recordedScoreTick(scoreScene(),true)};

const scoreDrawBase=draw;
draw=function(){
 scoreDrawBase();if(scoreState.titleClock<=0||state==='meta')return;let alpha=Math.min(1,scoreState.titleClock/.6);x.save();x.globalAlpha=alpha*.9;x.fillStyle='#07050ddd';x.fillRect(18,116,292,27);x.strokeStyle='#8edfff';x.strokeRect(18,116,292,27);x.fillStyle='#ffe29a';x.font='6px "Press Start 2P"';x.textAlign='left';x.fillText(`♪ ${scoreState.title}`,29,133);x.restore()
};

globalThis.HimikoScore=Object.freeze({
 version:HIMIKO_SCORE_VERSION,
 mainMotif:[...HIMIKO_MAIN_MOTIF],
 schools:Object.values(schoolScores).map(score=>({name:score.name,root:score.root,motif:[...score.motif]})),
 bosses:bossScores.map(score=>({name:score.name,root:score.root,motif:[...score.motif]})),
 scenes:Object.fromEntries(Object.entries(scoreScenes).map(([key,scene])=>[key,scene.name])),
 recordings:recordedScoreCatalog.map(track=>({id:track.id,name:track.name,src:track.src,scenes:[...track.scenes],variant:track.variant??null,volume:track.volume})),
 playback:Object.freeze({continuous:true,resumesFromPreviousPosition:true,restartsOnSceneChange:false,fullTrackLoop:true,keepsRunSceneDuringMenus:true,stableBossMix:true}),
 recordedFor:(scene,bossIdentity=0)=>recordedTrackForScene(scene,bossIdentity).id,
 refreshMix:()=>refreshRecordedScoreMix(true),
 arrangement:(scene,school=1,boss=0)=>JSON.parse(JSON.stringify(scoreArrangement(scene,school,boss))),
 snapshot:()=>({...scoreState,recordedScene:recordedScoreScene,recordedTrack:recordedTrackForScene(recordedScoreScene||scoreScene(),recordedBossIdentity()).id})
});
