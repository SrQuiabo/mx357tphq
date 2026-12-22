/* Matriarch entrance: one coherent seated pose. Later phase transformations remain
 * a separate art/combat task; the rejected walking queen is never rendered. */
const ROOTKIT_ANIMATION_VERSION='23.0.0';
// ROOTKIT_META_CONFIG_BEGIN
const ROOTKIT_META_CONFIG=(()=>{
 const variants=[
  {id:'human-original',name:'Humana · original',src:'assets/bosses/rootkit/metamorphosis-v19/human-shadow.png',scale:.66,hair:false},
  {id:'partial-original',name:'Intermediária · original',src:'assets/bosses/rootkit/metamorphosis-v19/partial-shadow.png',scale:.70,hair:false},
  {id:'complete-original',name:'Completa · original',src:'assets/bosses/rootkit/metamorphosis-v19/complete-body-shadow.png',scale:.60,hair:false},
  {id:'complete-study',name:'Completa · estudo anterior',src:'assets/bosses/rootkit/metamorphosis-v19/complete-shadow.png',scale:.60,hair:false},
  {id:'human-horizontal',name:'Humana · horizontal',src:'assets/bosses/rootkit/metamorphosis-v20/human-shadow.png',scale:.96,hair:false},
  {id:'partial-horizontal',name:'Intermediária · horizontal',src:'assets/bosses/rootkit/metamorphosis-v20/partial-shadow.png',scale:.96,hair:false},
  {id:'human-hair',name:'Humana · com mechas',src:'assets/bosses/rootkit/metamorphosis-v20/human-shadow.png',scale:.96,hair:true},
  {id:'partial-hair',name:'Intermediária · com mechas',src:'assets/bosses/rootkit/metamorphosis-v20/partial-shadow.png',scale:.96,hair:true},
  {id:'complete-hair',name:'Completa · com mechas',src:'assets/bosses/rootkit/metamorphosis-v19/complete-body-shadow.png',scale:.74,hair:true}
 ];
 const ranges={x:[-.8,.8],y:[-.6,.6],scale:[.2,1.8],rotation:[-90,90],opacity:[0,1],brightness:[0,4],saturation:[0,2],hue:[-180,180],blur:[0,4],veilOpacity:[0,1],veilBrightness:[0,4],shadowBrightness:[0,3],vfxOpacity:[0,1]};
 const original={stages:variants.slice(0,3).map(v=>({asset:v.id,scale:v.scale,x:0,y:0,rotation:0,opacity:.94})),light:{source:'original',x:0,y:0,scale:1,rotation:0,brightness:2.4,saturation:.62,hue:0,opacity:1},veilOpacity:.22,veilBrightness:2.4,shadowBrightness:1,blur:0,vfxOpacity:1};
 const defaults=
 /* ROOTKIT_META_PRESET_BEGIN */
 {"stages":[{"asset":"human-original","scale":0.65,"x":-0.010204368077175008,"y":0.029861127623061343,"rotation":18,"opacity":0.8},{"asset":"partial-original","scale":0.7,"x":-0.00845298222632122,"y":-0.014743336694951759,"rotation":30,"opacity":0.94},{"asset":"complete-hair","scale":0.59,"x":0,"y":0.065,"rotation":4,"opacity":0.94}],"light":{"source":"original","x":0,"y":0,"scale":1,"rotation":0,"brightness":1.4,"saturation":0.62,"hue":180,"opacity":1},"veilOpacity":0.15,"veilBrightness":2.4,"shadowBrightness":1,"blur":0.6,"vfxOpacity":1}
 /* ROOTKIT_META_PRESET_END */
 ;
 function normalize(raw){
  const input=raw&&typeof raw==='object'?raw:{},number=(value,key,fallback)=>typeof value==='number'&&Number.isFinite(value)?Math.max(ranges[key][0],Math.min(ranges[key][1],value)):fallback;
  const stages=defaults.stages.map((fallback,i)=>{
   const stage=input.stages?.[i]||{},result={asset:variants.some(v=>v.id===stage.asset)?stage.asset:fallback.asset};
   for(const key of['scale','x','y','rotation','opacity'])result[key]=number(stage[key],key,fallback[key]);return result;
  });
  const light={source:['original','pearl'].includes(input.light?.source)?input.light.source:defaults.light.source};
  for(const key of['x','y','scale','rotation','brightness','saturation','hue','opacity'])light[key]=number(input.light?.[key],key,defaults.light[key]);
  const result={stages,light};for(const key of['veilOpacity','veilBrightness','shadowBrightness','blur','vfxOpacity'])result[key]=number(input[key],key,defaults[key]);return result;
 }
 return Object.freeze({variants,ranges,defaults,original,normalize});
})();
// ROOTKIT_META_CONFIG_END
let rootkitMetamorphosisPresentation=ROOTKIT_META_CONFIG.normalize(ROOTKIT_META_CONFIG.defaults);
const ROOTKIT_ANIMATION=Object.freeze({
 src:'assets/bosses/rootkit/hair-physics-v14/seated/atlas.png',cols:4,rows:3,framesPerState:1,authoredPoses:1,parts:16,
 states:Object.freeze({idle:0,move:1,attack:2,special:3,hurt:4,death:5,intro:6}),
 drawCellWidth:208,drawCellHeight:260,groundOffset:0,hitbox:38,deathDuration:3.2,
 attackRecovery:.48,specialRecovery:.64,hurtDuration:.32
});

const ROOTKIT_FRAME_ANCHORS=Object.freeze(Object.fromEntries(
 Object.keys(ROOTKIT_ANIMATION.states).map(state=>[state,Object.freeze(Array.from({length:1},()=>Object.freeze([256,420])))])
));

const rootkitAnimationArt=new Image();
rootkitAnimationArt.src=ROOTKIT_ANIMATION.src;
const rootkitShadowArt=new Image();rootkitShadowArt.src='assets/bosses/rootkit/matriarch-perspective-v2/shadow.png';
const rootkitSealArt=new Image();rootkitSealArt.src='assets/bosses/rootkit/sovereign-v5/seal.png';
const rootkitEntryArt=new Image();rootkitEntryArt.src='assets/bosses/rootkit/entry-impact-v8/atlas.png';
const rootkitCombatArt=new Image();rootkitCombatArt.src='assets/bosses/rootkit/throne-attacks-v9/atlas.png';
const rootkitSweepArt=new Image();rootkitSweepArt.src='assets/bosses/rootkit/throne-sweep-v10/atlas.png';
const rootkitFloatingArt=new Image();rootkitFloatingArt.src='assets/bosses/rootkit/hair-physics-v14/floating/atlas.png?v=15.2';
const rootkitHairArt=new Image();rootkitHairArt.src='assets/bosses/rootkit/hair-physics-v14/hair-atlas.png';
const rootkitExpressionArt=new Image();rootkitExpressionArt.src='assets/bosses/rootkit/levitation-v11/expressions.png';
const rootkitDestructionArt=new Image();rootkitDestructionArt.src='assets/bosses/rootkit/levitation-v11/destruction.png';
const rootkitSummonArt=new Image();rootkitSummonArt.src='assets/bosses/rootkit/invocation-v12/atlas.png';
const rootkitFuryArt=new Image();rootkitFuryArt.src='assets/bosses/rootkit/fury-transition-v16/poses.png';
const rootkitFuryAuraArt=new Image();rootkitFuryAuraArt.src='assets/bosses/rootkit/fury-transition-v16/aura.png';
const rootkitFuryEyesArt=new Image();rootkitFuryEyesArt.src='assets/bosses/rootkit/fury-transition-v16/eyes.png';
const rootkitCocoonArt=[
 'assets/bosses/rootkit/cocoon-v18/frame-1.png',
 'assets/bosses/rootkit/cocoon-v18/frame-2.png',
 'assets/bosses/rootkit/cocoon-v18/frame-3.png',
 'assets/bosses/rootkit/cocoon-v18/frame-4.png'
].map(path=>{const a=new Image();a.src=path;return a;});
const rootkitCocoonCableArt=new Image();rootkitCocoonCableArt.src='assets/bosses/rootkit/cocoon-v18/cable.png';
const rootkitCocoonRearArt=new Image();rootkitCocoonRearArt.src='assets/bosses/rootkit/cocoon-v18/rear-shell.png';
const rootkitMetamorphosisArt=rootkitMetamorphosisPresentation.stages.map(stage=>{const a=new Image();a.src=ROOTKIT_META_CONFIG.variants.find(v=>v.id===stage.asset).src;return a;});
const rootkitCocoonBacklightArt=new Image();rootkitCocoonBacklightArt.src='assets/bosses/rootkit/metamorphosis-v21/backlight.png';
const rootkitElectrocutionArt=new Image();rootkitElectrocutionArt.src='assets/bosses/rootkit/metamorphosis-v19/electrocution.png';
const rootkitCableChargeArt=new Image();rootkitCableChargeArt.src='assets/bosses/rootkit/metamorphosis-v19/cable-charge.png';
function rootkitConfigureMetamorphosis(value){
 const next=ROOTKIT_META_CONFIG.normalize(value);
 next.stages.forEach((stage,i)=>{if(stage.asset!==rootkitMetamorphosisPresentation.stages[i].asset){const variant=ROOTKIT_META_CONFIG.variants.find(v=>v.id===stage.asset);if(variant.src!==ROOTKIT_META_CONFIG.variants.find(v=>v.id===rootkitMetamorphosisPresentation.stages[i].asset).src)rootkitMetamorphosisArt[i].src=variant.src;}});
 rootkitMetamorphosisPresentation=next;return ROOTKIT_META_CONFIG.normalize(next);
}
function rootkitMetamorphosisReady(){
 const light=rootkitMetamorphosisPresentation.light.source==='pearl'?rootkitCocoonBacklightArt:rootkitCocoonArt[3];
 const hair=rootkitMetamorphosisPresentation.stages.some(s=>ROOTKIT_META_CONFIG.variants.find(v=>v.id===s.asset).hair)?[rootkitHairArt]:[];
 return[...rootkitMetamorphosisArt,light,...hair,rootkitElectrocutionArt,rootkitCableChargeArt].every(a=>a.complete&&a.naturalWidth>0);
}
function rootkitCocoonHazardsReady(){return rootkitCableChargeArt.complete&&rootkitCableChargeArt.naturalWidth>0&&rootkitCombatArt.complete&&rootkitCombatArt.naturalWidth>0;}
function rootkitCocoonReady(){return[rootkitCocoonRearArt,rootkitCocoonCableArt,...rootkitCocoonArt].every(a=>a.complete&&a.naturalWidth>0);}
function rootkitFuryReady(){return rootkitPhaseTwoReady()&&[rootkitFuryArt,rootkitFuryAuraArt,rootkitFuryEyesArt].every(a=>a.complete&&a.naturalWidth>0);}
function rootkitPhaseTwoReady(){return[rootkitFloatingArt,rootkitHairArt,rootkitExpressionArt,rootkitDestructionArt,rootkitSweepArt].every(a=>a.complete&&a.naturalWidth>0);}
function rootkitSummonReady(){return rootkitPhaseTwoReady()&&rootkitSummonArt.complete&&rootkitSummonArt.naturalWidth>0&&globalThis.HimikoEnemyArt?.snapshot?.().commonReady!==false;}
function rootkitSummonAmount(enemy){const s=HimikoRootkitBattle.view(enemy);return s?.kind==='royalSummon'?rootkitEase((s.age-.08)/1)*(1-rootkitEase((s.age-2.45)/1.05)):0;}
function rootkitExpression(enemy){
 const transition=HimikoRootkitBattle.transition(enemy);
 if(transition)return transition.kind==='fury'?2:transition.age<1.65?2:1;
 if(enemy.rootkitHurtClock>.015)return 3;
 if(enemy.tele>0||enemy.identityCharge>0||HimikoRootkitBattle.view(enemy))return 2;
 if(enemy.rootkitAttackRecovery>.08||enemy.rootkitSpecialRecovery>0||(enemy.rootkitAnimClock||0)%8<1.7)return 1;
 return 0;
}

const rootkitEase=value=>{const t=rootkitClamp01(value);return t*t*t*(t*(t*6-15)+10)};
// One source pose: rigid joints for anatomy, local meshes for hair and cloth.
function rootkitEntryPose(enemy){
 const duration=HimikoRootkitBattle.introDuration,t=Math.max(0,duration-(enemy.rootkitIntroTime||0));
 const arrive=rootkitEase((t-.55)/1.7),handoff=rootkitEase((t-6.3)/.9);
 const settle=rootkitEase((t-2.02)/.28)*(1-rootkitEase((t-2.35)/.8));
 return {elapsed:t,frame:0,previous:0,blend:1,
  x:-24*(1-arrive),y:-165*(1-arrive)+13*settle+Math.sin(t*1.8)*1.6*handoff,
  rotation:-.035*(1-arrive)+.015*settle,
  scale:1,alpha:rootkitEase((t-.55)/.65),brightness:.48+.52*rootkitEase((t-.7)/1.55),
  title:rootkitEase((t-2.65)/.55)*rootkitEase((duration-t)/.55),
  subtitle:rootkitEase((t-4.95)/.4)*rootkitEase((duration-t)/.55)};
}
function rootkitEntryEffects(enemy){
 const t=rootkitEntryPose(enemy).elapsed,ease=rootkitEase;
 const realm=ease(t/.7)*(1-ease((t-6.4)/1.2)),age=t-2.25,wave=ease((t-2.29)/.95);
 return {elapsed:t,realm,curtain:ease((t-.18)/.65)*(1-ease((t-1.8)/.9)),
  impact:age>=0&&age<.65?ease(age/.06)*Math.exp(-age*7):0,
  wave,waveAlpha:Math.sin(wave*Math.PI)*.82,
  keys:ease((t-3.3)/.65)*(1-ease((t-6.1)/.7)),lock:ease((t-5.7)/.55),
  coronation:ease((t-5.25)/.28)*(1-ease((t-5.85)/.55))};
}
function rootkitDrawEntryTile(tile,cx,cy,width,height,alpha=1,rotation=0,blend='source-over'){
 if(alpha<.001||!rootkitEntryArt.complete||!rootkitEntryArt.naturalWidth)return;
 const sw=rootkitEntryArt.naturalWidth/4,sh=rootkitEntryArt.naturalHeight/2;
 x.save();x.globalAlpha*=Math.max(0,Math.min(1,alpha));x.globalCompositeOperation=blend;
 x.imageSmoothingEnabled=true;x.translate(cx,cy);if(rotation)x.rotate(rotation);
 x.drawImage(rootkitEntryArt,tile%4*sw,Math.floor(tile/4)*sh,sw,sh,-width/2,-height/2,width,height);x.restore();
}
function rootkitDrawEntryWorld(enemy){
 const f=rootkitEntryEffects(enemy),t=f.elapsed;
 // All environment accents are painted raster assets, behind the Queen.
 rootkitDrawEntryTile(6,W/2,H/2,W*1.28,H*1.35,f.realm*.84,0,'multiply');
 rootkitDrawEntryTile(0,enemy.x,enemy.y+43,310+34*rootkitEase(t/2.25),220,f.realm*.68);
 rootkitDrawEntryTile(1,enemy.x,enemy.y-110,270,400,f.curtain*.68);
 rootkitDrawEntryTile(2,enemy.x,enemy.y+5,260,160,f.impact*.95);
 rootkitDrawEntryTile(3,enemy.x,enemy.y+35,250+210*f.wave,150+125*f.wave,f.waveAlpha);
 rootkitDrawEntryTile(7,enemy.x,enemy.y-18,320,260,f.impact*.28+f.coronation*.08,0,'screen');
 for(let i=0;i<5;i++){
  const side=i-2,px=enemy.x+side*(44-39*f.lock),py=enemy.y-150+Math.abs(side)*11+(37-Math.abs(side)*11)*f.lock;
  rootkitDrawEntryTile(4,px,py+Math.sin(t*1.5+i)*2*(1-f.lock),50-27*f.lock,88-43*f.lock,f.keys*.8,side*.07*(1-f.lock));
 }
}
// Exact critically damped springs. Hair and cape follow the throne at different
// rates; the legacy leg state remains compatible. Drawing never advances them.
function rootkitSecondaryUpdate(enemy,dt,vx=0,vy=0){
 const parts=enemy.rootkitSecondary||(enemy.rootkitSecondary={hair:{x:0,y:0,vx:0,vy:0},cloth:{x:0,y:0,vx:0,vy:0},leg:{x:0,y:0,vx:0,vy:0}});
 const tx=-Math.max(-1,Math.min(1,vx/150)),ty=-Math.max(-1,Math.min(1,vy/150));
 for(const [name,omega] of [['hair',10],['cloth',6.5],['leg',8]]){
  const p=parts[name],decay=Math.exp(-omega*dt);
  for(const [axis,velocity,target] of [['x','vx',tx],['y','vy',ty]]){
   const offset=p[axis]-target,j=p[velocity]+omega*offset;
   p[axis]=target+(offset+j*dt)*decay;p[velocity]=(p[velocity]-omega*j*dt)*decay;
  }
 }
 const parameters=rootkitRigParameters(enemy,rootkitAnimationState(enemy));
 const q=parameters.floating?HimikoRootkitRig.floatingChoreography(parameters):HimikoRootkitRig.choreography(parameters);
 HimikoRootkitRig.hairUpdate(enemy,dt,{vx:vx*512/ROOTKIT_ANIMATION.drawCellWidth,vy:vy*640/ROOTKIT_ANIMATION.drawCellHeight,clock:parameters.clock,floating:parameters.floating,turn:Math.atan2(q.bones.head.s,q.bones.head.c)+Math.atan2(q.bones.torso.s,q.bones.torso.c)+rootkitPose(enemy,rootkitAnimationState(enemy)).rotation});
 return parts;
}
function rootkitCastMotion(enemy){
 const side=enemy.rootkitCastWindupSide||(Number.isFinite(enemy.teleX)?(enemy.teleX<enemy.x?-1:1):(enemy.rootkitCastSide||1));
 if((enemy.identityStage||1)<2||enemy.rootkitDying||HimikoRootkitBattle.transition(enemy)||HimikoRootkitBattle.view(enemy))return{castDraw:0,castThrow:0,castSide:side};
 if(enemy.tele>0||enemy.identityCharge>0){
  const p=enemy.tele>0?rootkitAttackProgress(enemy):rootkitSpecialProgress(enemy);
  return{castDraw:rootkitEase((p-.08)/.4)*(1-rootkitEase((p-.64)/.25)),castThrow:rootkitEase((p-.72)/.28),castSide:side};
 }
 const age=(enemy.rootkitAnimClock||0)-(enemy.rootkitCastReleaseClock??-100);
 const last=enemy.rootkitCastPattern==='royalBurst'?.32:enemy.rootkitCastPattern==='royalCross'?.23:0;
 const recoil=age>=0&&age<last?.07*Math.sin(age/last*Math.PI)**2:0;
 return{castDraw:0,castThrow:age>=0&&age<last+.675?1-rootkitEase((age-last-.055)/.62)-recoil:0,castSide:enemy.rootkitCastSide||side};
}
function rootkitCastReleased(enemy){
 if((enemy.identityStage||1)<2||enemy.rootkitDying||HimikoRootkitBattle.view(enemy))return;
 enemy.rootkitCastReleaseClock=enemy.rootkitAnimClock||0;
 enemy.rootkitCastPattern=enemy.attack;
 enemy.rootkitCastSide=enemy.rootkitCastWindupSide||(Number.isFinite(enemy.teleX)&&enemy.teleX<enemy.x?-1:1);
 delete enemy.rootkitCastWindupSide;
}
function rootkitRigParameters(enemy,state){
 const clock=state==='intro'?rootkitEntryPose(enemy).elapsed:enemy.rootkitAnimClock||0;
 const age=clock-(enemy.rootkitReleaseClock??-10);
 const impulse=age>=0&&age<.42?Math.sin(age/.42*Math.PI)*Math.exp(-age*5):0;
 let gesture=0,command=0;
 if(state==='attack'||state==='special'){
  const charging=state==='attack'?enemy.tele>0:enemy.identityCharge>0;
  const progress=charging?(state==='attack'?rootkitAttackProgress(enemy):rootkitSpecialProgress(enemy)):rootkitClamp01(1-(state==='attack'?(enemy.rootkitAttackRecovery||0)/ROOTKIT_ANIMATION.attackRecovery:(enemy.rootkitSpecialRecovery||0)/ROOTKIT_ANIMATION.specialRecovery));
  gesture=charging?rootkitEase(progress):1-rootkitEase(progress);
  command=charging?0:Math.sin(progress*Math.PI);
 }
 const scene=state!=='intro'&&!enemy.rootkitDying?HimikoRootkitBattle.view(enemy):null;
 let imperial=0;
 if(scene){
  const hold=rootkitEase(scene.age/.5)*(1-rootkitEase((scene.age-scene.duration+.5)/.5));
  gesture=Math.max(gesture,hold*(scene.kind==='royalHell'?.72:1));
  command=Math.max(command,hold*Math.max(0,Math.sin((scene.age-scene.windup)*8))*.4);
  imperial=scene.kind==='thronePincer'?hold:scene.kind==='throneSweep'&&scene.emitterSide<0?hold*.8:0;
 }
 const transition=HimikoRootkitBattle.transition(enemy);
 if(transition&&transition.kind!=='fury'){gesture=rootkitEase((transition.age-.35)/.75);command=Math.sin(rootkitClamp01((transition.age-.6)/1.2)*Math.PI);imperial=.7*gesture;}
 return {clock,gesture,command,imperial,...rootkitCastMotion(enemy),summon:rootkitSummonAmount(enemy),floating:(enemy.identityStage||1)>=2,expression:rootkitExpression(enemy),throneHidden:!!transition&&transition.age>=1.4,secondary:enemy.rootkitSecondary||{},hairPhysics:enemy.rootkitHairState?.angles.slice()||null,impulse,intro:state==='intro'?1:0,dying:state==='death'?1:0};
}
function rootkitHands(enemy){
 const state=rootkitAnimationState(enemy),pose=rootkitPose(enemy,state),parameters=rootkitRigParameters(enemy,state),floating=(enemy.identityStage||1)>=2;
 const q=floating?HimikoRootkitRig.floatingChoreography(parameters):HimikoRootkitRig.choreography(parameters);
 return [['foreL',floating?133:229,floating?247:223],['foreR',396,floating?266:302]].map(([name,ax,ay])=>{
  const point=floating?HimikoRootkitRig.floatingPoint(ax,ay,q,name):HimikoRootkitRig.bonePoint(ax,ay,q,name),px=(point[0]-256)*ROOTKIT_ANIMATION.drawCellWidth/512,py=(point[1]-420)*ROOTKIT_ANIMATION.drawCellHeight/640;
  return {x:enemy.x+pose.x+px*Math.cos(pose.rotation)-py*Math.sin(pose.rotation),y:enemy.y+pose.y+px*Math.sin(pose.rotation)+py*Math.cos(pose.rotation)};
 });
}
function rootkitHand(enemy){return rootkitHands(enemy)[(enemy.identityStage||1)>=2&&!HimikoRootkitBattle.view(enemy)&&rootkitCastMotion(enemy).castSide<0?0:1];}

function rootkitBoss(enemy){return Boolean(enemy&&enemy.boss&&Number(enemy.bossIdentity||0)===0)}
function rootkitClamp01(value){return Math.max(0,Math.min(1,value))}
function rootkitAttackProgress(enemy){
 let max=enemy.presentationTeleMax||.7;
 return rootkitClamp01(1-(enemy.tele||0)/Math.max(.01,max))
}
function rootkitSpecialProgress(enemy){
 let max=enemy.presentationChargeMax||bossPantheon[0].charge||1.15;
 return rootkitClamp01(1-(enemy.identityCharge||0)/Math.max(.01,max))
}
function rootkitAnimationState(enemy){
 if(enemy.rootkitDying)return'death';
 if(enemy.rootkitIntroTime>0)return'intro';
 if(HimikoRootkitBattle.transition(enemy))return'special';
 if(HimikoRootkitBattle.view(enemy))return'attack';
 if(enemy.identityCharge>0)return'special';
 if(enemy.rootkitSpecialRecovery>0)return'special';
 if(enemy.tele>0)return'attack';
 if(enemy.rootkitAttackRecovery>0)return'attack';
 if(enemy.rootkitHurtClock>0)return'hurt';
 if((enemy.rootkitMoveSpeed||0)>8||enemy.entering)return'move';
 return'idle'
}
function rootkitAnimationFrame(){return 0}

const rootkitEnemyFactory=makeEnemy;
makeEnemy=function(type,boss=false,mini=false){
 let enemy=rootkitEnemyFactory(type,boss,mini);if(!rootkitBoss(enemy))return enemy;
 enemy.r=ROOTKIT_ANIMATION.hitbox;enemy.rootkitAnimClock=0;enemy.rootkitDistance=0;enemy.rootkitIntroTime=0;enemy.rootkitOwnPattern=true;enemy.rootkitMoveSpeed=0;enemy.rootkitMoveX=0;enemy.rootkitMoveY=0;enemy.rootkitFacing=1;enemy.rootkitHurtClock=0;
 enemy.rootkitDying=false;enemy.rootkitDeathTime=0;enemy.rootkitDeathComplete=false;
 enemy.rootkitAttackRecovery=0;enemy.rootkitSpecialRecovery=0;enemy.rootkitLastHp=enemy.hp;return enemy
};

// Release frames begin on the real combat events, not before the projectile exists.
function rootkitAttackReleased(enemy){
 if(rootkitBoss(enemy)&&!enemy.rootkitDying&&!(enemy.rootkitTransitionTime>0)){rootkitCastReleased(enemy);enemy.rootkitReleaseClock=enemy.rootkitAnimClock||0;enemy.rootkitAttackRecovery=ROOTKIT_ANIMATION.attackRecovery;enemy.rootkitHurtClock=0;rootkitVfxCue(enemy,'shot')}
}
const rootkitSignatureBase=executeBossSignature;
executeBossSignature=function(enemy){
 if(rootkitBoss(enemy)&&(enemy.dead||enemy.rootkitDying||enemy.rootkitTransitionTime>0))return;
 const active=rootkitBoss(enemy)&&!enemy.rootkitDying&&!(enemy.rootkitTransitionTime>0);
 const previous=active&&typeof enemies!=='undefined'?new Set(enemies):null;
 if(active){rootkitCastReleased(enemy);enemy.rootkitReleaseClock=enemy.rootkitAnimClock||0;enemy.rootkitSpecialRecovery=ROOTKIT_ANIMATION.specialRecovery;enemy.rootkitHurtClock=0;rootkitVfxCue(enemy,'summon')}
 const result=active?HimikoRootkitBattle.signature(enemy):rootkitSignatureBase(enemy);
 if(previous)for(const minion of enemies)if(!previous.has(minion)&&!minion.boss)rootkitVfxCue(enemy,'portal',minion.entryTarget||minion);
 return result
};

const rootkitEnemyUpdate=updateEnemy;
updateEnemy=function(enemy,dt){
 if(!rootkitBoss(enemy)){if(HimikoRootkitBattle.minionHeld(enemy))return;if(enemy.rootkitSummonTime>0){dt=HimikoRootkitBattle.minionStep(enemy,dt);if(!(dt>0))return;}rootkitEnemyUpdate(enemy,dt);return}
 if(paused||P.freeze>0)return;
 rootkitVfxTick(enemy,dt);
 if(enemy.rootkitDying){
  rootkitSecondaryUpdate(enemy,dt);
  enemy.rootkitAnimClock+=dt;enemy.rootkitDeathTime=Math.max(0,enemy.rootkitDeathTime-dt);enemy.tele=0;enemy.identityCharge=0;enemy.contact=0;
  if(enemy.rootkitDeathTime<=0){enemy.rootkitDeathComplete=true;enemy.hp=0}else enemy.hp=Math.max(.001,enemy.hp);return
 }
 let ox=enemy.x,oy=enemy.y,previousTele=enemy.tele||0,previousCharge=enemy.identityCharge||0,previousStage=enemy.identityStage||1;
 if(previousStage>=2&&!HimikoRootkitBattle.view(enemy)&&(previousTele>0||previousCharge>0)&&!enemy.rootkitCastWindupSide)enemy.rootkitCastWindupSide=Number.isFinite(enemy.teleX)&&enemy.teleX<enemy.x?-1:1;
 const wasEntering=enemy.entering,oldVisualY=rootkitPose(enemy,rootkitAnimationState(enemy)).y;
 enemy.rootkitAttackRecovery=Math.max(0,(enemy.rootkitAttackRecovery||0)-dt);
 enemy.rootkitSpecialRecovery=Math.max(0,(enemy.rootkitSpecialRecovery||0)-dt);
 enemy.rootkitHurtClock=Math.max(0,(enemy.rootkitHurtClock||0)-dt);
 enemy.rootkitHurtGate=Math.max(0,(enemy.rootkitHurtGate||0)-dt);
 // Sustained fire gets an occasional reaction, not a permanent flinch that
 // hides the footwork and cloth cycle. Damage and hit feedback stay immediate.
 if(enemy.hp<(enemy.rootkitLastHp??enemy.hp)&&enemy.rootkitHurtClock<=0&&enemy.rootkitHurtGate<=0){enemy.rootkitHurtClock=ROOTKIT_ANIMATION.hurtDuration;enemy.rootkitHurtGate=1.15;}
 HimikoRootkitBattle.update(enemy,dt);
 if(HimikoRootkitBattle.transition(enemy)?.kind==='fury'&&HimikoRootkitBattle.transition(enemy).age===0){const v=rootkitVfxRecord(enemy);v.events.length=0;v.trails.length=0;}
 if((enemy.identityStage||1)>=2&&!HimikoRootkitBattle.view(enemy)&&((previousTele<=0&&enemy.tele>0)||(previousCharge<=0&&enemy.identityCharge>0)))enemy.rootkitCastWindupSide=Number.isFinite(enemy.teleX)&&enemy.teleX<enemy.x?-1:1;
 if((enemy.identityStage||1)>previousStage&&previousStage!==2)rootkitVfxCue(enemy,'stage');
 enemy.rootkitLastHp=enemy.hp;
 enemy.rootkitAnimClock=enemy.rootkitIntroTime>0?HimikoRootkitBattle.introDuration-enemy.rootkitIntroTime:enemy.rootkitAnimClock+dt;
 enemy.rootkitMoveX=(enemy.x-ox)/Math.max(.001,dt);enemy.rootkitMoveY=(enemy.y-oy)/Math.max(.001,dt);
 enemy.rootkitMoveSpeed=enemy.rootkitIntroTime>0?0:Math.hypot(enemy.rootkitMoveX,enemy.rootkitMoveY);
 rootkitSecondaryUpdate(enemy,dt,wasEntering?0:enemy.rootkitMoveX,enemy.rootkitMoveY+(rootkitPose(enemy,rootkitAnimationState(enemy)).y-oldVisualY)/Math.max(.001,dt));
 if(!enemy.rootkitIntroTime)enemy.rootkitDistance+=Math.hypot(enemy.x-ox,enemy.y-oy);
 if(previousTele<=0&&enemy.tele>0&&Number.isFinite(enemy.teleX)&&Math.abs(enemy.teleX-enemy.x)>3)enemy.rootkitFacing=Math.sign(enemy.teleX-enemy.x)
};

const rootkitKillBase=kill;
kill=function(enemy){
 if(rootkitBoss(enemy)&&enemy.rootkitDying&&!enemy.rootkitDeathComplete){enemy.hp=.001;return}
 if(rootkitBoss(enemy)&&!enemy.rootkitDying&&!enemy.rootkitDeathComplete){
  enemy.rootkitDying=true;enemy.rootkitDeathTime=ROOTKIT_ANIMATION.deathDuration;enemy.rootkitAnimClock=0;enemy.hp=.001;enemy.tele=0;enemy.identityCharge=0;
  HimikoRootkitBattle.cancel(enemy);
  // Her summoned processes shut down with their owner. No extra loot or
  // explosions can punish a player during the already-won death animation.
  for(const summon of enemies)if(summon.bossSummon&&!summon.dead){summon.dead=true;summon.hp=0;}
  enemyQueue=enemyQueue.filter(e=>!e.bossSummon);
  if(!enemies.some(e=>e!==enemy&&e.boss&&!e.dead)){enemyBullets=[];traps=[];}
  rootkitVfxCue(enemy,'death');
  enemyBullets=enemyBullets.filter(b=>Math.hypot(b.x-enemy.x,b.y-enemy.y)>170);screenFlash=Math.max(screenFlash,.4);screenShake=Math.max(screenShake,3.25);
  notice='RAINHA ROOTKIT · PROCESSO ENCERRADO';sfx('bossStage',0);return
 }
 rootkitKillBase(enemy)
};

function rootkitPose(enemy,state){
 let clock=enemy.rootkitAnimClock||0,pose={x:0,y:0,rotation:0,sx:1,sy:1,alpha:1};
 // Only translate rigid artwork; never stretch anatomy or paint body parts.
 if(state==='intro'){const entry=rootkitEntryPose(enemy);pose.x=entry.x;pose.y=entry.y;pose.rotation=entry.rotation;pose.sx=pose.sy=entry.scale;pose.alpha=entry.alpha;}
 else{
  const transition=HimikoRootkitBattle.transition(enemy),floating=(enemy.identityStage||1)>=2;
  pose.y=transition?.kind==='fury'?rootkitFuryPose(enemy).y:transition?rootkitEase((transition.age-.7)/2)*(-28+Math.sin(clock*1.8)*3.4):floating?-28+Math.sin(clock*1.8)*3.4:Math.sin(clock*1.8)*1.6;
  if(floating)pose.y-=8*rootkitSummonAmount(enemy);
 }
 if(state==='death')pose.alpha=Math.min(1,Math.max(0,enemy.rootkitDeathTime/.2));
 return pose
}

function rootkitFacingForState(enemy,state){
 return 1 // Keep the authored three-quarter orientation and crossed legs stable.
}
function rootkitFuryPose(enemy){
 const t=HimikoRootkitBattle.transition(enemy),age=t?.kind==='fury'?Math.min(t.age,5.35):t?.kind==='cocoon'?5.35:0,clock=t?.clock||0;
 const rise=0,initial=1-rootkitEase((age-.08)/.30),returning=0;
 let frame=0,blend=0;
 if(age>=2.8){frame=2;blend=rootkitEase((age-2.8)/.72);}else if(age>=1.2){frame=1;blend=rootkitEase((age-1.2)/.38);}else{blend=rootkitEase((age-.88)/.28);}
 // She remains on the floor; the next reveal covers her with living wiring.
 const rage=rootkitEase((age-2.7)/1.25),groundY=-104*(1-rootkitEase(age/.85))-96*rise;
 const floatY=-28+Math.sin((clock+age)*1.8)*3.4+30*rootkitEase(age/.45)*(1-returning);
 return{age,frame,blend,rage,rise,float:initial+returning,ground:1-initial-returning,
  y:initial>0?floatY:returning>0?floatY:groundY,groundY,floatY,
  aura:rootkitEase((age-2.75)/.85)*(1-rootkitEase((age-5.9)/.9)),
  eyes:rootkitEase((age-4.02)/.14)*(1-rootkitEase((age-5.55)/.48))};
}
function rootkitCocoonPose(enemy){
 const c=HimikoRootkitBattle.cocoon(enemy);if(!c)return null;
 const t=HimikoRootkitBattle.transition(enemy),forming=t?.kind==='cocoon',age=forming?t.age:Math.max(HimikoRootkitBattle.cocoonDuration,c.clock);
 const beats=HimikoRootkitBattle.cocoonBeats;
 let frame=0,light=0,beat=0;
 for(let i=0;i<beats.length;i++){
  const d=age-beats[i];if(d>=-.14)frame=i;
  light=Math.max(light,rootkitEase(d/.09)*(1-rootkitEase((d-.65)/.35)));
  if(d>=0)beat=Math.max(beat,Math.exp(-d*8));if(d>=.23)beat=Math.max(beat,.65*Math.exp(-(d-.23)*9));
 }
 light=Math.max(light,rootkitEase((age-beats[3])/.09));
 const hoist=rootkitEase((age-8.6)/2.1),settle=Math.max(0,age-10.7);
 const m=forming?null:rootkitMetamorphosisPose(enemy),d=m&&m.stage>=0?m.age-.58:-1;
 const kick=d<0?0:rootkitEase(d/.055)*Math.exp(-d*1.55),amplitude=12+(m?.stage||0)*2;
 const sway=hoist*(4.2*Math.sin(settle*5.4)*Math.exp(-settle*1.5)+1.2*Math.sin(age*1.25)+amplitude*Math.sin(Math.max(0,d)*14)*kick);
 const rotation=.06*Math.sin(Math.max(0,d)*11)*kick,offsetY=3.4*Math.sin(Math.max(0,d)*22)*kick;
 const height=(320-60*hoist)*2/3,pivotY=c.floorY-c.lift*hoist+66-860/1024*height+height*.58;
 return{age,frame,light,beat,hoist,forming,darkness:forming?.98*rootkitEase(age/.44)*(1-light):0,
  x:c.x+sway,y:c.floorY-c.lift*hoist,floorY:c.floorY,ceilingY:c.ceilingY,clock:c.clock,
  width:320-60*hoist,height,pivotY,rotation,offsetY,kick,alpha:enemy.rootkitDying?rootkitClamp01(enemy.rootkitDeathTime/.6):1};
}
function rootkitCocoonPoint(p,wx,wy){const dx=wx-p.x,dy=wy-p.pivotY,c=Math.cos(p.rotation),s=Math.sin(p.rotation);return{x:p.x+dx*c-dy*s,y:p.pivotY+p.offsetY+dx*s+dy*c};}
function rootkitCocoonCable(enemy,index,p=rootkitCocoonPose(enemy)){
 if(!p)return null;
 const deploy=rootkitEase((p.age-5.8-index*.3)/1.85),lockAt=7.65+index*.3,locked=p.age>=lockAt;
 const root=HimikoRootkitRig.cocoonRoots[index],start=rootkitCocoonPoint(p,p.x+(root[0]/512-.5)*p.width,p.y+66+(root[1]/640-860/1024)*p.height);
 const end={x:HimikoRootkitBattle.cocoon(enemy).x+(index-1)*115,y:p.ceilingY+(index===1?-8:0)};
 const tip={x:start.x+(end.x-start.x)*deploy+(index-1)*30*Math.sin(deploy*Math.PI),y:start.y+(end.y-start.y)*deploy};
 const points=Array.from({length:33},(_,i)=>{const u=i/32,bend=Math.sin(u*Math.PI);return{x:start.x+(tip.x-start.x)*u+bend*(18*Math.sin(p.age*1.9-index)*(1-p.hoist)+8*(index-1)*(1-deploy)+3.2*p.kick*Math.sin(p.age*24+index+u*5)),y:start.y+(tip.y-start.y)*u+8*Math.sin(u*Math.PI*2)*(1-deploy)};});
 return{start,end,tip,points,deploy,locked,lockAt};
}
function rootkitMetamorphosisPose(enemy){
 const idle={stage:-1,age:0,visible:0,reveal:0,shock:0,heat:0,breath:1,rotation:0};
 const c=HimikoRootkitBattle.cocoon(enemy);
 if(!c||enemy.dead||enemy.rootkitDying||HimikoRootkitBattle.transition(enemy)||!rootkitMetamorphosisReady())return idle;
 const elapsed=Math.max(0,c.clock-HimikoRootkitBattle.cocoonDuration),beats=HimikoRootkitBattle.metamorphosisBeats;
 let stage=-1,at=0;
 for(let i=0;i<beats.length;i++)if(elapsed+1e-8>=beats[i]){stage=i;at=beats[i];}
 if(stage<0)return idle;
 if(stage===2)at+=Math.floor(Math.max(0,elapsed-at)/HimikoRootkitBattle.metamorphosisRepeat)*HimikoRootkitBattle.metamorphosisRepeat;
 const age=Math.max(0,elapsed-at),pulse=d=>d<0?0:Math.exp(-d*8);
 const reveal=rootkitEase((age-.66)/.18)*(1-rootkitEase((age-1.68)/.68));
 // The current flickers, but the body has a stable readable interval beneath it.
 const visible=reveal;
 return{stage,age,visible,reveal,shock:Math.min(1,pulse(age-.58)+.68*pulse(age-.76)+.38*pulse(age-.94)),
  heat:rootkitEase((age-.52)/.18)*(1-rootkitEase((age-1.8)/.68)),
  breath:1+.006*Math.sin(c.clock*2.1)*reveal,rotation:0};
}
function rootkitMetamorphosisBodyPose(p,m){
 const stage=rootkitMetamorphosisPresentation.stages[m.stage]||{scale:0,x:0,y:0,rotation:0},w=p.width*stage.scale*m.breath,h=p.height*stage.scale*m.breath;
 const head=m.stage===2?[.218,-.235]:[.218,-.065];
 return{width:w,height:h,x:p.x+p.width*stage.x,y:p.y+66-860/1024*p.height+p.height*(.60+stage.y),
  headX:w*head[0],headY:h*head[1],hairScale:w*(m.stage===2?.0014:.0012),hairAngle:.026*Math.sin((p.clock-.12)*2.1)+.016*Math.sin(m.age*3),rotation:stage.rotation*Math.PI/180};
}
function rootkitDrawMetamorphosisHair(b,ctx=x){
 // These are the Queen's painted waves, behind her body and in the same volume.
 // The full crown of hair covers the head; its trailing lock turns toward her back.
 const cellW=rootkitHairArt.naturalWidth/2,cellH=rootkitHairArt.naturalHeight,s=b.hairScale;
 ctx.save();ctx.translate(b.headX,b.headY-b.height*.14);ctx.rotate(b.hairAngle);
 ctx.drawImage(rootkitHairArt,cellW,0,cellW,cellH,-256*s,-188*s,cellW*s,cellH*s);
 ctx.save();ctx.rotate(-.42+b.hairAngle*.6);ctx.scale(-1,1);
 ctx.drawImage(rootkitHairArt,0,0,cellW,cellH,-252*s,-185*s,cellW*s,cellH*s);ctx.restore();ctx.restore();
}
let rootkitMetamorphosisCanvas=null,rootkitMetamorphosisContext=null,rootkitMetamorphosisLightCanvas=null,rootkitMetamorphosisLightContext=null;
function rootkitDrawMetamorphosisShadow(enemy,p,m,left,top){
 if(m.visible<.001)return;
 const parameters={frame:3,clock:p.clock,hoist:p.hoist,beat:Math.max(p.beat,m.shock*.8),shock:m.shock};
 const cfg=rootkitMetamorphosisPresentation,l=cfg.light,stage=cfg.stages[m.stage],variant=ROOTKIT_META_CONFIG.variants.find(v=>v.id===stage.asset);
 // Compose painted transmitted light separately. The rig reuses one canvas,
 // so consume each surface before requesting another painted layer.
 const light=HimikoRootkitRig.cocoonSurface(l.source==='pearl'?rootkitCocoonBacklightArt:rootkitCocoonArt[3],parameters);
 if(light){
  if(!rootkitMetamorphosisLightCanvas){rootkitMetamorphosisLightCanvas=document.createElement('canvas');rootkitMetamorphosisLightCanvas.width=512;rootkitMetamorphosisLightCanvas.height=640;rootkitMetamorphosisLightContext=rootkitMetamorphosisLightCanvas.getContext('2d');}
  const ctx=rootkitMetamorphosisLightContext;ctx.clearRect(0,0,512,640);ctx.save();ctx.translate(256+512*l.x,320+640*l.y);ctx.rotate(l.rotation*Math.PI/180);ctx.filter='brightness('+l.brightness+') saturate('+l.saturation+') hue-rotate('+l.hue+'deg)';ctx.drawImage(light,-256*l.scale,-320*l.scale,512*l.scale,640*l.scale);ctx.restore();
  const mask=HimikoRootkitRig.cocoonSurface(rootkitCocoonArt[3],parameters);ctx.save();ctx.globalCompositeOperation='destination-in';ctx.drawImage(mask,0,0,512,640);ctx.restore();
  x.save();x.globalAlpha*=p.alpha*m.heat*l.opacity;x.drawImage(rootkitMetamorphosisLightCanvas,left,top,p.width,p.height);x.restore();
 }
 const b=rootkitMetamorphosisBodyPose(p,m);
 if(light){
  if(!rootkitMetamorphosisCanvas){rootkitMetamorphosisCanvas=document.createElement('canvas');rootkitMetamorphosisCanvas.width=512;rootkitMetamorphosisCanvas.height=640;rootkitMetamorphosisContext=rootkitMetamorphosisCanvas.getContext('2d');}
  const ctx=rootkitMetamorphosisContext;ctx.clearRect(0,0,512,640);
  ctx.save();ctx.scale(512/p.width,640/p.height);ctx.translate(b.x-left,b.y-top);ctx.rotate(b.rotation);
  ctx.filter='brightness('+cfg.shadowBrightness+')';if(variant.hair)rootkitDrawMetamorphosisHair(b,ctx);
  ctx.drawImage(rootkitMetamorphosisArt[m.stage],-b.width/2,-b.height/2,b.width,b.height);ctx.restore();
  // Clip with the painted shell's alpha, so no hair or wing escapes its wall.
  const mask=HimikoRootkitRig.cocoonSurface(rootkitCocoonArt[3],parameters);ctx.save();ctx.globalCompositeOperation='destination-in';ctx.drawImage(mask,0,0,512,640);ctx.restore();
  x.save();x.imageSmoothingEnabled=true;x.globalAlpha*=p.alpha*m.visible*stage.opacity;x.filter='blur('+cfg.blur+'px)';
  x.drawImage(rootkitMetamorphosisCanvas,left,top,p.width,p.height);x.restore();
 }
 const veil=HimikoRootkitRig.cocoonSurface(rootkitCocoonArt[3],parameters);
 if(veil){x.save();x.globalAlpha*=p.alpha*cfg.veilOpacity*m.reveal;x.filter='brightness('+cfg.veilBrightness+')';x.drawImage(veil,left,top,p.width,p.height);x.restore();}
}
function rootkitCocoonConduction(enemy,index,p=rootkitCocoonPose(enemy),m=rootkitMetamorphosisPose(enemy)){
 const cable=rootkitCocoonCable(enemy,index,p);if(!cable||m.stage<0)return null;
 const age=m.age-index*.045,progress=rootkitClamp01(age/.58);
 const point=at=>{const f=(1-rootkitClamp01(at))*32,i=Math.min(31,Math.floor(f)),u=f-i,a=cable.points[i],b=cable.points[i+1];return{x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,rotation:Math.atan2(b.x-a.x,a.y-b.y)};};
 return{progress,age,point:point(progress),trail:[.15,.30].filter(d=>progress>d).map(d=>point(progress-d)),
  alpha:rootkitEase(age/.045)*(1-rootkitEase((age-.64)/.20)),arrived:age>=.58,start:cable.end,end:cable.start};
}
function rootkitDrawCocoonDischarge(enemy,p,m,layer){
 if(m.stage<0||m.age>1.4||!rootkitMetamorphosisReady())return;
 x.save();x.globalCompositeOperation='screen';x.imageSmoothingEnabled=true;x.globalAlpha*=rootkitMetamorphosisPresentation.vfxOpacity;
 if(layer==='cables')for(let i=0;i<3;i++){
  const c=rootkitCocoonConduction(enemy,i,p,m);if(c.alpha<.001)continue;
  const draws=[...c.trail.map((point,n)=>({point,alpha:.26/(n+1)})),{point:c.point,alpha:1}];
  for(const item of draws){x.save();x.globalAlpha*=p.alpha*c.alpha*item.alpha;x.translate(item.point.x,item.point.y);x.rotate(item.point.rotation);x.drawImage(rootkitCableChargeArt,-40,-17,80,34);x.restore();}
 }
 if(layer==='cables'){x.restore();return;}
 const travel=rootkitClamp01((m.age-.50)/.82),alpha=rootkitEase((m.age-.50)/.08)*(1-rootkitEase((m.age-1.02)/.30));
 if(alpha>.001){
  // These authored cells spread current around both ends and the underside.
  // Fit their painted envelope to the shell; the Queen remains on her own layer.
  const sw=rootkitElectrocutionArt.naturalWidth/2,sh=rootkitElectrocutionArt.naturalHeight/3,frame=1+Math.min(4,Math.floor(travel*5));
  const left=p.x-p.width*.49,top=p.y+66-860/1024*p.height+p.height*.24;
  x.save();x.globalAlpha*=p.alpha*alpha*(.80+.08*m.stage);x.drawImage(rootkitElectrocutionArt,frame%2*sw,Math.floor(frame/2)*sh,sw,sh,left,top,p.width*.98,p.height*.68);x.restore();
 }
 x.restore();
}
function rootkitDrawCocoonCable(enemy,index,p){
 const c=rootkitCocoonCable(enemy,index,p);if(!c||c.deploy<.005)return;
 const art=rootkitCocoonCableArt;if(!art.complete||!art.naturalWidth)return;
 x.save();x.globalAlpha*=p.alpha;x.imageSmoothingEnabled=true;
 for(let i=0;i<32;i++){
  const a=c.points[i],b=c.points[i+1],dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);if(length<.01)continue;
  const width=(15+index%2*2)*(.85+.15*Math.sin((i+.5)/32*Math.PI));
  x.save();x.translate(a.x,a.y);x.rotate(Math.atan2(dx,-dy));
  x.drawImage(art,390,150+(1-(i+1)/32)*1220,250,1220/32,-width/2,-length-.35,width,length+.7);x.restore();
 }
 const last=c.points[31],angle=c.locked?0:Math.atan2(c.tip.x-last.x,last.y-c.tip.y);
 const recoil=c.locked?1.7*Math.sin((p.age-c.lockAt)*35)*Math.exp(-(p.age-c.lockAt)*15):0;
 x.translate(c.tip.x,c.tip.y+recoil);x.rotate(angle);x.drawImage(art,430,0,205,160,-11,-16,22,26);x.restore();
}
function rootkitDrawCocoon(enemy){
 const p=rootkitCocoonPose(enemy);if(!p||!rootkitCocoonReady())return;
 rootkitDrawFragments(enemy,'back');
 if(rootkitShadowArt.complete&&rootkitShadowArt.naturalWidth){x.save();x.globalAlpha*=p.alpha*(.82-.28*p.hoist);x.drawImage(rootkitShadowArt,p.x-144+12*p.hoist,p.floorY+46,288-24*p.hoist,42-10*p.hoist);x.restore();}
 for(const i of[1,0,2])rootkitDrawCocoonCable(enemy,i,p);
 const m=rootkitMetamorphosisPose(enemy);rootkitDrawCocoonDischarge(enemy,p,m,'cables');
 if(p.forming&&p.age<.5){rootkitDrawFury(enemy);return;}
 if(p.frame>0&&p.frame<3){
  const rear=HimikoRootkitRig.cocoonSurface(rootkitCocoonRearArt,{frame:p.frame,clock:p.clock,hoist:p.hoist,beat:p.beat});
  if(rear){x.save();x.globalAlpha*=p.alpha;x.drawImage(rear,p.x-p.width/2,p.floorY+66-860/1024*p.height,p.width,p.height);x.restore();}
 }
 // The original two-arm pose stays intact inside the hollow shell. Only the
 // separate painted wall deforms and progressively covers this same body.
 if(p.frame<3){
  const body=HimikoRootkitRig.furySurface(rootkitFuryArt,{frame:3,clock:p.clock,rage:1});
  if(body){x.save();x.globalAlpha*=p.alpha;x.drawImage(body,enemy.x-104,enemy.y-420/640*260,208,260);x.restore();}
 }
 const left=p.x-p.width/2,top=p.y+66-860/1024*p.height;
 x.save();x.translate(p.x,p.pivotY+p.offsetY);x.rotate(p.rotation);x.translate(-p.x,-p.pivotY);
 const surface=HimikoRootkitRig.cocoonSurface(rootkitCocoonArt[p.frame],{frame:p.frame,clock:p.clock,hoist:p.hoist,beat:Math.max(p.beat,m.shock*.8),shock:m.shock});
 if(surface){x.save();x.imageSmoothingEnabled=true;x.globalAlpha*=p.alpha;x.filter='brightness('+(1+m.heat*.26)+')';x.drawImage(surface,left,top,p.width,p.height);x.restore();}
 // The internal body stays behind the painted front wall.
 rootkitDrawMetamorphosisShadow(enemy,p,m,left,top);
 rootkitDrawCocoonDischarge(enemy,p,m,'shell');x.restore();
 rootkitDrawCocoonLightning(enemy,'front');
 rootkitDrawFragments(enemy,'front');
 if(!p.forming){drawRootkitCombat(enemy,'front');}
}
function rootkitDrawCocoonLighting(){
 if(typeof enemies==='undefined'||P.bonus||state!=='play')return;
 const e=enemies.find(e=>rootkitBoss(e)&&!e.dead&&!e.rootkitDying&&HimikoRootkitBattle.cocoon(e));if(!e)return;
 const p=rootkitCocoonPose(e),m=rootkitMetamorphosisPose(e);if(!p)return;
 const darkness=p.forming?p.darkness:.16+.11*p.kick+.06*m.heat*Math.sin(m.age*31)**2;if(darkness<.001)return;
 // This is scene lighting, never a generated physical prop or attack shape.
 x.save();x.globalAlpha=darkness;x.fillStyle='#020207';x.fillRect(0,48,W,H-48);x.restore();
}
function rootkitDrawCocoonLightning(enemy,layer){
 if(enemy.dead||enemy.rootkitDying)return;
 const c=HimikoRootkitBattle.cocoon(enemy);if(!c||HimikoRootkitBattle.transition(enemy))return;
 for(const b of c.bolts){
  const after=b.age-b.fire,charge=rootkitEase(b.age/.2),fade=1-rootkitEase(Math.max(0,after)/.65);
  if(layer==='back'){
   x.save();x.filter='hue-rotate(170deg) saturate(1.15)';
   rootkitDrawCombatTile(2,b.x,b.y,b.r*2.8,b.r*2.8,charge*fade*(.55+.16*Math.sin(b.age*19)));x.restore();
  }else if(after>=0&&after<.65&&rootkitCocoonHazardsReady()){
   const height=b.y-c.ceilingY,flash=rootkitEase(after/.035)*(1-rootkitEase((after-.19)/.46));
   x.save();x.globalCompositeOperation='screen';x.globalAlpha*=flash;
   const jitter=Math.sin(after*69)*3;
   x.drawImage(rootkitCableChargeArt,b.x-38+jitter,c.ceilingY-8,76,height+16);
   x.drawImage(rootkitCableChargeArt,b.x-25-jitter,c.ceilingY-8,50,height+16);x.restore();
   rootkitDrawDestructionTile(1,b.x,b.y,62+after*85,40+after*42,flash*.85);
  }
 }
}
function rootkitDrawFuryTile(art,frame,cx,cy,width,height,alpha){
 if(alpha<.001||!art.complete||!art.naturalWidth)return;
 const sw=art.naturalWidth/3,sh=art.naturalHeight/2;
 x.save();x.imageSmoothingEnabled=true;x.globalAlpha*=rootkitClamp01(alpha);
 x.drawImage(art,frame%3*sw,Math.floor(frame/3)*sh,sw,sh,cx-width/2,cy-height/2,width,height);x.restore();
}
function rootkitDrawFury(enemy,t){
 const p=rootkitFuryPose(enemy),dw=ROOTKIT_ANIMATION.drawCellWidth,dh=ROOTKIT_ANIMATION.drawCellHeight,s=dw/512;
 // Its last fragments flare, drop and dissolve before the first cocoon frame.
 rootkitDrawFragments(enemy,'back');
 if(rootkitShadowArt.complete&&rootkitShadowArt.naturalWidth){x.save();x.globalAlpha*=.8;x.drawImage(rootkitShadowArt,enemy.x-63,enemy.y+46,155,39);x.restore();}
 const frame=Math.floor(Math.max(0,p.age-2.7)*10)%6,next=(frame+1)%6,mix=(Math.max(0,p.age-2.7)*10)%1;
 for(const[f,a]of[[frame,1-mix],[next,mix]])rootkitDrawFuryTile(rootkitFuryAuraArt,f,enemy.x+18,enemy.y-10+p.groundY*.18,224+18*p.rage,240,p.aura*a*.82);
 for(const[at,px,py,strength]of[[.85,enemy.x-4,enemy.y+52,1],[1.52,enemy.x+39,enemy.y+66,.65]]){
  const a=p.age-at;if(a<0||a>.8)continue;
  const pulse=rootkitEase(a/.045)*(1-rootkitEase(a/.8));
  rootkitDrawDestructionTile(1,px,py,42+a*155,22+a*49,pulse*.62*strength);
  rootkitDrawDestructionTile(2,px,py-6,58+a*81,34+a*27,pulse*.7*strength);
 }
 if(p.ground>.001){
  for(const[f,a]of[[p.frame,1-p.blend],[Math.min(3,p.frame+1),p.blend]]){
   if(a<.001)continue;
   const body=HimikoRootkitRig.furySurface(rootkitFuryArt,{frame:f,clock:p.age,rage:p.rage});if(!body)continue;
   x.save();x.globalAlpha*=p.ground*a;x.drawImage(body,enemy.x-dw/2,enemy.y+p.groundY-420/640*dh,dw,dh);x.restore();
  }
 }
 if(p.float>.001){
  const parameters=rootkitRigParameters(enemy,'idle');
  // Match the current idle at both ends; no additional phase-three costume,
  // aura or attacks are installed before the planned metamorphosis design.
  if(p.rise>.5)parameters.expression=p.rise>.92?((parameters.clock%8)<1.7?1:0):2;
  const body=HimikoRootkitRig.floatingSurface(rootkitFloatingArt,parameters,rootkitExpressionArt,rootkitHairArt);
  if(body){x.save();x.globalAlpha*=p.float;x.drawImage(body,enemy.x-dw/2,enemy.y+p.floatY-420/640*dh,dw,dh);x.restore();}
 }
 rootkitDrawFragments(enemy,'front');
 const rupture=p.age-5.12;
 if(rupture>=0&&rupture<1.25){
  for(const i of[-1,1]){rootkitDrawDestructionTile(1,enemy.x+i*112,enemy.y-50,100+rupture*60,135,Math.exp(-rupture*3)*.8);rootkitDrawDestructionTile(2,enemy.x+i*115,enemy.y+35,126,83,(1-rootkitEase(rupture/1.25))*.6);}
 }
 if(p.eyes>.001){
  const point=HimikoRootkitRig.furyPoint(346,439,{frame:3,clock:p.age,rage:p.rage});
  const cx=enemy.x+(point[0]-256)*s,cy=enemy.y+p.groundY+(point[1]-420)*s;
  const eyeFrame=Math.floor(p.age*18)%6,length=178+24*Math.sin(p.age*23);
  rootkitDrawFuryTile(rootkitFuryEyesArt,eyeFrame,cx,cy,length,58,p.eyes);
 }
}
function drawRootkitAnimation(enemy){
 if(!rootkitBoss(enemy))return;
 if(globalThis.HimikoRootkitBeeBattle?.active(enemy)){HimikoRootkitBeeArt.draw(enemy);return;}
 if(HimikoRootkitBattle.cocoon(enemy)){if(!enemy.rootkitDying){drawRootkitCombat(enemy,'back');rootkitDrawCocoonLightning(enemy,'back');}rootkitDrawCocoon(enemy);return;}
 const state=rootkitAnimationState(enemy),pose=rootkitPose(enemy,state);
 if(state!=='intro'){drawRootkitCombat(enemy,'back');drawRootkitVfx(enemy,'back');}
 if(!(rootkitAnimationArt.complete&&rootkitAnimationArt.naturalWidth>0))return;
 const transition=HimikoRootkitBattle.transition(enemy),floating=(enemy.identityStage||1)>=2;
 if(transition?.kind==='fury'){rootkitDrawFury(enemy,transition);return;}
 if(transition)rootkitDrawThroneBreak(enemy,transition,'back');
 if(state!=='intro')rootkitDrawFragments(enemy,'back');
 const entry=state==='intro'?rootkitEntryPose(enemy):null;
 if(entry){
  rootkitDrawEntryWorld(enemy);
 }
 if(rootkitShadowArt.complete&&rootkitShadowArt.naturalWidth){
  x.save();x.globalAlpha*=pose.alpha*(entry ? .55+.45*rootkitEase(entry.elapsed/2.6) : 1);
  x.drawImage(rootkitShadowArt,enemy.x-(floating?57:87),enemy.y+46,floating?114:174,floating?29:44);x.restore();
 }
 const parameters=rootkitRigParameters(enemy,state),blend=transition?rootkitEase((transition.age-1.45)/.35):floating?1:0;
 const rig=blend<1?HimikoRootkitRig.surface(rootkitAnimationArt,parameters,rootkitHairArt):null;
 const floatRig=blend>0?HimikoRootkitRig.floatingSurface(rootkitFloatingArt,parameters,rootkitExpressionArt,rootkitHairArt):null;
 if(!rig&&!floatRig)return;
 const dw=ROOTKIT_ANIMATION.drawCellWidth,dh=ROOTKIT_ANIMATION.drawCellHeight;
 x.save();x.imageSmoothingEnabled=true;x.translate(enemy.x+pose.x,enemy.y+pose.y);x.rotate(pose.rotation);x.globalAlpha*=pose.alpha;
 if(entry)x.filter=`brightness(${entry.brightness})`;
 if(rig){x.save();x.globalAlpha*=1-blend;x.drawImage(rig,-dw*.5,-420/640*dh,dw,dh);x.restore();}
 if(floatRig){x.save();x.globalAlpha*=blend;x.drawImage(floatRig,-dw*.5,-420/640*dh,dw,dh);x.restore();}x.restore();
 if(entry){
  const q=HimikoRootkitRig.choreography(rootkitRigParameters(enemy,'intro'));
  if(q.command>.02){const hand=HimikoRootkitRig.bonePoint(396,302,q,'foreR'),px=(hand[0]-256)*dw/512,py=(hand[1]-420)*dh/640,c=Math.cos(pose.rotation),s=Math.sin(pose.rotation);
   rootkitDrawSeal(enemy.x+pose.x+px*c-py*s,enemy.y+pose.y+px*s+py*c,32+8*q.command,3+Math.floor(entry.elapsed*3)%3,q.command*.72);
  }
 }
 if(state!=='intro')rootkitDrawFragments(enemy,'front');
 if(transition)rootkitDrawThroneBreak(enemy,transition,'front');
 if(state!=='intro'){drawRootkitCombat(enemy,'front');drawRootkitVfx(enemy,'front');}
}
function rootkitDrawDestructionTile(tile,cx,cy,width,height,alpha,rotation=0){
 if(alpha<.001||!rootkitDestructionArt.complete||!rootkitDestructionArt.naturalWidth)return;
 x.save();x.imageSmoothingEnabled=true;x.globalAlpha*=rootkitClamp01(alpha);x.translate(cx,cy);x.rotate(rotation);
 x.drawImage(rootkitDestructionArt,tile%3*512,Math.floor(tile/3)*512,512,512,-width/2,-height/2,width,height);x.restore();
}
function rootkitDrawThroneBreak(enemy,t,layer){
 const age=t.age,breakAge=age-1.4,fade=1-rootkitEase((age-3.9)/.9),floorY=t.y+47;
 if(layer==='back'){
  rootkitDrawDestructionTile(0,t.x,floorY,180+30*rootkitEase(age/1.4),115,rootkitEase((age-.25)/.8)*fade*.8);
  if(breakAge>=0){
   const wave=rootkitEase(breakAge/.8);rootkitDrawDestructionTile(1,t.x,floorY,180+230*wave,130+95*wave,Math.exp(-breakAge*3)*fade);
  }
 }else{
  const rupture=rootkitEase((age-.65)/.35)*(1-rootkitEase((age-1.45)/.45));
  rootkitDrawDestructionTile(5,t.x,t.y-45,180,185,rupture*.65);
  if(breakAge>=0){rootkitDrawDestructionTile(2,t.x,floorY+3,240+30*rootkitEase(breakAge),125,rootkitEase(breakAge/.18)*fade*.65);
   rootkitDrawDestructionTile(1,t.x,t.y-24,170,185,Math.exp(-breakAge*5)*.65);
  }
 }
}

// Every prop, warning and ground impact is a painted texture. The damage owner
// supplies fixed positions and ages, including the armrests' harmless return.
function rootkitDrawCombatTile(tile,cx,cy,width,height,alpha=1,flip=1){
 if(alpha<.001||!rootkitCombatArt.complete||!rootkitCombatArt.naturalWidth)return;
 const sw=rootkitCombatArt.naturalWidth/3,sh=rootkitCombatArt.naturalHeight/2;
 const anchors=[[256,453],[256,453],[256,311],[256,378],[256,278],[256,285]],a=anchors[tile];
 x.save();x.imageSmoothingEnabled=true;x.globalAlpha*=rootkitClamp01(alpha);x.translate(cx,cy);x.scale(flip,1);
 x.drawImage(rootkitCombatArt,tile%3*sw,Math.floor(tile/3)*sh,sw,sh,-a[0]/512*width,-a[1]/512*height,width,height);x.restore();
}
function rootkitDrawSweepStrip(tile,origin,angle,length,height,alpha){
 if(alpha<.001||!rootkitSweepArt.complete||!rootkitSweepArt.naturalWidth)return;
 const box=tile===1?[32,239,430,84]:[24,224,430,40];
 x.save();x.imageSmoothingEnabled=true;x.globalAlpha*=rootkitClamp01(alpha);x.translate(origin.x,origin.y);x.rotate(angle);
 x.drawImage(rootkitSweepArt,512+box[0],(tile===3?512:0)+box[1],box[2],box[3],0,-height/2,length,height);x.restore();
}
function rootkitDrawSweepTile(tile,origin,size,alpha,rotation=0,flip=1){
 if(alpha<.001||!rootkitSweepArt.complete||!rootkitSweepArt.naturalWidth)return;
 const anchor=tile===0?[266,262]:[254,250];
 x.save();x.imageSmoothingEnabled=true;x.globalAlpha*=rootkitClamp01(alpha);x.translate(origin.x,origin.y);x.rotate(rotation);x.scale(flip,1);
 x.drawImage(rootkitSweepArt,tile%2*512,Math.floor(tile/2)*512,512,512,-anchor[0]/512*size,-anchor[1]/512*size,size,size);x.restore();
}
function rootkitDrawFragments(enemy,layer){
 for(const n of HimikoRootkitBattle.fragments(enemy)){
  if((n.depth<0?'back':'front')!==layer||n.alpha<.001)continue;
  if(n.index<2&&rootkitDestructionArt.complete&&rootkitDestructionArt.naturalWidth){
   const tile=n.index+3,anchor=n.index===0?[225,263]:[301,263];
   x.save();x.imageSmoothingEnabled=true;x.globalAlpha*=n.alpha;x.translate(n.x,n.y);x.rotate(n.rotation);
   x.drawImage(rootkitDestructionArt,tile%3*512,512,512,512,-anchor[0]/512*n.width,-anchor[1]/512*n.height,n.width,n.height);x.restore();
  }else if(n.index===2)rootkitDrawSweepTile(0,n,n.width,n.alpha,n.rotation);
  if(n.charge>.01)rootkitDrawSweepTile(2,n,22+27*n.charge,n.alpha*(.25+.65*n.charge));
 }
}
function rootkitDrawSummonTile(tile,cx,cy,size,alpha,rotation=0){
 if(alpha<.001||!rootkitSummonArt.complete||!rootkitSummonArt.naturalWidth)return;
 const anchors=[[256,363],[256,364],[256,393],[256,256],[256,256],[256,256]],a=anchors[tile];
 x.save();x.imageSmoothingEnabled=true;x.globalAlpha*=rootkitClamp01(alpha);x.translate(cx,cy);x.rotate(rotation);
 x.drawImage(rootkitSummonArt,tile%3*512,Math.floor(tile/3)*512,512,512,-a[0]/512*size,-a[1]/512*size,size,size);x.restore();
}
function rootkitDrawInvocation(enemy,s,layer){
 if(layer==='back')for(const m of s.marks){
  if(s.age<m.born)continue;
  const opening=rootkitEase((s.age-m.born)/.22),released=s.age-m.fire;
  if(released<0){const charge=rootkitEase((s.age-m.born)/.75);rootkitDrawSummonTile(0,m.x,m.floorY,156,opening*(1-charge));rootkitDrawSummonTile(1,m.x,m.floorY,156,opening*charge);}
  else if(m.skipped)rootkitDrawSummonTile(0,m.x,m.floorY,156,1-rootkitEase(released/.4));
  else{const burst=rootkitEase(released/.12),fade=1-rootkitEase((released-.28)/.62);rootkitDrawSummonTile(1,m.x,m.floorY,156,fade*(1-burst));rootkitDrawSummonTile(2,m.x,m.floorY,156,fade*burst);}
 }else if(layer==='front'&&!HimikoRootkitBattle.cocoon(enemy)){
  const show=rootkitEase((s.age-.18)/.4)*(1-rootkitEase((s.age-2.65)/.45)),charge=rootkitEase((s.age-.32)/.8),pulse=Math.max(0,...s.marks.map(m=>Math.max(0,1-Math.abs(s.age-m.fire)/.24)));
  for(const [index,h]of rootkitHands(enemy).entries()){
   const size=64+12*pulse,rotation=(index?1:-1)*s.age*.25;
   rootkitDrawSummonTile(3,h.x,h.y-3,size,show*(1-charge),rotation);
   rootkitDrawSummonTile(4,h.x,h.y-3,size,show*charge*(1-pulse),rotation);
   rootkitDrawSummonTile(5,h.x,h.y-3,size,show*pulse,rotation);
  }
 }
}
function drawRootkitCombat(enemy,layer){
 const s=HimikoRootkitBattle.view(enemy);if(!s||enemy.rootkitDying)return;
 if(s.kind==='throneSentence'){
  for(const m of s.marks){const age=s.age-m.born,eruption=s.age-m.fire;
   if(layer==='back'){
    const fade=eruption>0?1-rootkitEase(eruption/.55):rootkitEase(age/.12);
    rootkitDrawCombatTile(2,m.x,m.y,104,104,fade*(.65+.2*Math.sin(age*13)));
   }else{
    if(eruption>=0&&eruption<.65){const rise=rootkitEase(eruption/.06),fade=1-rootkitEase((eruption-.16)/.49);
     rootkitDrawCombatTile(3,m.x,m.y,130,155*(.7+.3*rise),fade);
    }else if(eruption<0&&eruption>-.28){
     const h=rootkitHand(enemy),t=rootkitEase((eruption+.28)/.28);
     rootkitDrawSeal(h.x+(m.x-h.x)*t,h.y+(m.y-h.y)*t-Math.sin(t*Math.PI)*25,15,3,.8);
    }
   }
  }
 }else if(s.kind==='thronePincer'){
  if(layer==='back'){
   // Painted chevrons mark the locked lane and inward direction; they vanish
   // before the physical closing stroke, leaving the player silhouette clear.
   const warning=rootkitEase((s.age-.28)/.2)*(1-rootkitEase((s.age-1.15)/.12));
   for(const side of[-1,1])for(let i=0;i<3;i++)rootkitDrawCombatTile(4,s.aim.x+side*(64+i*31),s.aim.y-19,37,37,warning*.8,-side);
   for(const b of s.blocks)if(rootkitShadowArt.complete&&rootkitShadowArt.naturalWidth){x.save();x.globalAlpha*=b.alpha*.55;x.drawImage(rootkitShadowArt,b.x-43*b.scale,b.y-8,86*b.scale,21*b.scale);x.restore();}
  }else{
   for(const b of s.blocks)rootkitDrawCombatTile(b.side<0?0:1,b.x,b.y,108*b.scale,126*b.scale,b.alpha);
   if(s.age>=1.56&&s.age<2.05){const t=(s.age-1.56)/.49;rootkitDrawCombatTile(5,s.aim.x,s.aim.y-21,135+55*t,110+30*t,1-rootkitEase(t));}
  }
 }else if(s.kind==='throneSweep'){
  const b=s.beam,warning=rootkitEase((s.age-.3)/.25)*(1-rootkitEase((s.age-s.windup+.08)/.12));
  if(layer==='back'){
   for(const ray of b.limits)rootkitDrawSweepStrip(3,b.origin,ray.angle,ray.length,9,warning*.7);
   const radius=Math.min(230,b.limits[0].length*.7,b.limits[1].length*.7);
   for(let i=1;i<5;i++){
    const angle=s.beamStart+s.beamTurn*i/5,point={x:b.origin.x+Math.cos(angle)*radius,y:b.origin.y+Math.sin(angle)*radius};
    x.save();x.translate(point.x,point.y);x.rotate(angle+Math.sign(s.beamTurn)*Math.PI/2);
    rootkitDrawCombatTile(4,0,0,27,27,warning*.8);x.restore();
   }
   // The far boundary stays faintly visible until the turn finishes.
   if(b.active)rootkitDrawSweepStrip(3,b.origin,b.limits[1].angle,b.limits[1].length,7,.22);
  }else{
   if(b.active){
    rootkitDrawSweepStrip(1,b.origin,b.angle,b.length,64,.86+.1*Math.sin(s.age*35));
    rootkitDrawCombatTile(5,b.end.x,b.end.y,52,43,.6+.15*Math.sin(s.age*23));
   }
   const reference=s.emitterSide<0?Math.PI:0,turn=Math.atan2(Math.sin(b.angle-reference),Math.cos(b.angle-reference));
   rootkitDrawSweepTile(0,b.origin,108*(.82+.18*b.deploy),b.alpha,turn*.25,s.emitterSide<0?1:-1);
   rootkitDrawSweepTile(2,b.origin,26+35*b.charge,b.charge*(b.active?.95:.55+.2*Math.sin(s.age*18)),s.age*.2);
  }
 }else if(s.kind==='rootNetwork'){
  if(layer==='back'&&s.age<s.windup)for(const n of s.nodes)rootkitDrawSweepStrip(3,n,Math.atan2(s.aim.y-n.y,s.aim.x-n.x),Math.hypot(s.aim.x-n.x,s.aim.y-n.y),6,rootkitEase(s.age/.15)*.45);
 }else if(s.kind==='throneLasers'){
  for(const laser of s.lasers){
   const b=laser.beam;if(!b||s.age<laser.warningAt||s.age>=laser.stopAt)continue;
   if(layer==='back'&&s.age<laser.fireAt){
    const warning=rootkitEase((s.age-laser.warningAt)/.12);
    rootkitDrawSweepStrip(3,b.origin,laser.angle,b.aimLength,7,warning*.65);
    for(const boundary of b.limits)rootkitDrawSweepStrip(3,b.origin,boundary.angle,boundary.length,4,warning*.3);
   }else if(layer==='front'&&b.active){
    rootkitDrawSweepStrip(1,b.origin,b.angle,b.length,58,.88+.08*Math.sin(s.age*35));
    rootkitDrawCombatTile(5,b.end.x,b.end.y,49,40,.65);
   }
  }
 }else if(s.kind==='royalSummon')rootkitDrawInvocation(enemy,s,layer);
 else if(s.kind==='royalHell'&&layer==='front'){
  const active=rootkitEase(s.age/.3)*(1-rootkitEase((s.age-2.15)/.5)),h=rootkitHand(enemy);
  rootkitDrawSeal(h.x,h.y,39+Math.sin(s.age*10)*4,2+Math.floor(s.age*7)%4,active*.72);
  rootkitDrawEntryTile(5,enemy.x,enemy.y-84,33,27,active*.55);
 }
}

/* Local, event-driven presentation: no combat damage, hit-stop, zoom or global
   particles. Both passes stay inside the boss world renderer, below Himiko. */
const rootkitVfxRecords=new WeakMap();
const ROOTKIT_VFX_LIMIT=12;
function rootkitVfxRecord(e){
 let q=rootkitVfxRecords.get(e);
 if(!q){q={clock:0,events:[],trails:[],trailAt:0,gates:{}};rootkitVfxRecords.set(e,q)}return q
}
function rootkitVfxDetail(){return Math.max(.4,Math.min(1,globalThis.HimikoDisplay?.snapshot?.().detail??1))}
function rootkitVfxCue(e,kind,point){
 if(!rootkitBoss(e))return false;
 const q=rootkitVfxRecord(e),durations={shot:ROOTKIT_ANIMATION.attackRecovery,summon:.85,portal:.7,stage:1.05,death:1.4};
 if(!durations[kind]||(kind!=='portal'&&q.clock-(q.gates[kind]??-10)<.12))return false;
 q.gates[kind]=q.clock;
 if(kind==='death'){q.events.length=0;q.trails.length=0}
 q.events.push({kind,age:0,duration:durations[kind],x:point?.x??e.x,y:point?.y??e.y,facing:e.rootkitFacing||1});
 if(q.events.length>ROOTKIT_VFX_LIMIT)q.events.splice(0,q.events.length-ROOTKIT_VFX_LIMIT);
 if(kind!=='portal'&&globalThis.HimikoSettings?.get?.().screenShake!==false&&typeof screenShake!=='undefined'){
  screenShake=Math.max(screenShake,{shot:1.5,summon:3.2,stage:3.5,death:4}[kind]||0);
 }
 // Existing special/stage/death cues already provide their bass. Add just a
 // positional snap to ordinary shots, obeying the shared SFX mixer/voice budget.
 if(kind==='shot'&&!HimikoRootkitBattle.view(e))globalThis.HimikoSoundDesign?.play?.('impact.explosion',0,{x:e.x,y:e.y});
 return true
}
function rootkitVfxTick(e,dt){
 const q=rootkitVfxRecord(e);
 if((typeof paused!=='undefined'&&paused)||(typeof P!=='undefined'&&P.freeze>0))return;
 const step=Math.max(0,Math.min(.1,Number(dt)||0));q.clock+=step;
 q.events.forEach(a=>a.age+=step);q.events=q.events.filter(a=>a.age<a.duration);
 q.trails.forEach(a=>a.age+=step);q.trails=q.trails.filter(a=>a.age<.3);
 if(!e.rootkitDying&&!(e.rootkitTransitionTime>0)&&(e.rootkitMoveSpeed||0)>12&&!(e.tele>0)&&!(e.identityCharge>0)&&q.clock-q.trailAt>.075){
  q.trailAt=q.clock;q.trails.push({x:e.x,y:e.y+rootkitPose(e,'move').y,age:0,parameters:{...rootkitRigParameters(e,'move'),secondary:JSON.parse(JSON.stringify(e.rootkitSecondary||{}))},facing:e.rootkitFacing||1});
  if(q.trails.length>3)q.trails.shift();
 }
}
function rootkitDrawSeal(cx,cy,size,frame,alpha=1,ratio=1){
 if(!rootkitSealArt.complete||!rootkitSealArt.naturalWidth)return;
 x.save();x.imageSmoothingEnabled=false;x.globalAlpha*=Math.max(0,alpha);
 const sw=rootkitSealArt.naturalWidth/8,sh=rootkitSealArt.naturalHeight;
 x.drawImage(rootkitSealArt,Math.max(0,Math.min(7,frame|0))*sw,0,sw,sh,cx-size/2,cy-size*ratio/2,size,size*ratio);x.restore();
}
function rootkitDrawFrame(parameters,cx,cy,alpha=1){
 if(!rootkitAnimationArt.complete||!rootkitAnimationArt.naturalWidth)return;
 const art=parameters.floating?HimikoRootkitRig.floatingSurface(rootkitFloatingArt,parameters,rootkitExpressionArt,rootkitHairArt):HimikoRootkitRig.surface(rootkitAnimationArt,parameters,rootkitHairArt);if(!art)return;
 const w=ROOTKIT_ANIMATION.drawCellWidth,h=ROOTKIT_ANIMATION.drawCellHeight;
 x.save();x.globalAlpha*=alpha;x.drawImage(art,cx-w/2,cy-h*420/640,w,h);x.restore();
}

function drawRootkitVfx(e,layer){
 if(HimikoRootkitBattle.view(e)?.kind==='royalSummon')return;
 const q=rootkitVfxRecord(e),charging=e.identityCharge>0,aiming=e.tele>0;
 const p=charging?rootkitSpecialProgress(e):aiming?rootkitAttackProgress(e):0;
 if(layer==='back'){
  if(rootkitVfxDetail()>.5)for(const trail of q.trails)rootkitDrawFrame(trail.parameters,trail.x,trail.y,(1-trail.age/.3)*.1);
  if(charging||e.rootkitIntroTime>0)rootkitDrawSeal(e.x,e.y+38,charging?112:145,charging?2+Math.floor(p*2):3,.5,.36);
  for(const event of q.events){
   if(event.kind==='shot')continue;
   const progress=event.age/event.duration,frame=Math.min(7,Math.floor(progress*8));
   rootkitDrawSeal(event.x,event.y+(event.kind==='portal'?8:36),event.kind==='portal'?78:135,frame,1-progress*.6,.5);
  }
 }else if(charging||aiming){
  const h=rootkitHand(e);rootkitDrawSeal(h.x,h.y,charging?50:31,Math.min(4,Math.floor(p*5)),.72);
 }else{
  const h=rootkitHand(e);for(const event of q.events)if(event.kind==='shot')rootkitDrawSeal(h.x,h.y,35,4+Math.floor(event.age/event.duration*4),1-event.age/event.duration);
 }
}
function drawRootkitIntro(e){
 if(!(e.rootkitIntroTime>0))return;
 const entry=rootkitEntryPose(e);
 rootkitDrawEntryTile(5,W/2,H-106,52,45,entry.title*.9);
 // Typography is interface; the seal and character remain authored artwork.
 x.save();x.globalAlpha=entry.title;x.textAlign='center';x.shadowColor='#050a13';x.shadowBlur=5;
 x.fillStyle='#fff0d1';x.font='17px "Press Start 2P"';x.fillText('RAINHA ROOTKIT',W/2,H-66+8*(1-entry.title));
 x.fillStyle='#65cad5';x.font='8px "Press Start 2P"';x.fillText('A SOBERANA DO ACESSO',W/2,H-44);
 x.globalAlpha=entry.subtitle;x.fillStyle='#fff1df';x.font='7px "Press Start 2P"';x.fillText('Você só está de pé porque eu permito.',W/2,H-21);x.restore();
}

globalThis.HimikoRootkitVfx=Object.freeze({cue:rootkitVfxCue,tick:rootkitVfxTick,draw:drawRootkitVfx,limit:ROOTKIT_VFX_LIMIT,
 snapshot:e=>{const q=rootkitVfxRecord(e);return{clock:q.clock,events:q.events.map(a=>a.kind),trails:q.trails.length,layer:'boss-world-before-player',detail:rootkitVfxDetail()}}});

globalThis.HimikoRootkitRenderer=Object.freeze({handles:rootkitBoss,draw:drawRootkitAnimation});
globalThis.HimikoRootkitAnimation=Object.freeze({
 metamorphosisLibrary:ROOTKIT_META_CONFIG.variants,metamorphosisRanges:ROOTKIT_META_CONFIG.ranges,metamorphosisOriginal:()=>ROOTKIT_META_CONFIG.normalize(ROOTKIT_META_CONFIG.original),metamorphosisDefaults:()=>ROOTKIT_META_CONFIG.normalize(ROOTKIT_META_CONFIG.defaults),metamorphosisPresentation:()=>ROOTKIT_META_CONFIG.normalize(rootkitMetamorphosisPresentation),configureMetamorphosis:rootkitConfigureMetamorphosis,
 cocoonReady:rootkitCocoonReady,cocoonPose:rootkitCocoonPose,cocoonCable:rootkitCocoonCable,cocoonPoint:rootkitCocoonPoint,cocoonHazardsReady:rootkitCocoonHazardsReady,drawCocoonLightning:rootkitDrawCocoonLightning,drawCocoonLighting:rootkitDrawCocoonLighting,metamorphosisReady:rootkitMetamorphosisReady,metamorphosisPose:rootkitMetamorphosisPose,metamorphosisBodyPose:rootkitMetamorphosisBodyPose,cocoonConduction:rootkitCocoonConduction,
 version:ROOTKIT_ANIMATION_VERSION,config:ROOTKIT_ANIMATION,anchors:ROOTKIT_FRAME_ANCHORS,isRootkit:rootkitBoss,state:rootkitAnimationState,frame:rootkitAnimationFrame,pose:rootkitPose,entryPose:rootkitEntryPose,entryEffects:rootkitEntryEffects,furyPose:rootkitFuryPose,furyReady:rootkitFuryReady,rigParameters:rootkitRigParameters,expression:rootkitExpression,expressionNames:['soberana','provocação','raiva','dor'],phaseTwoReady:rootkitPhaseTwoReady,summonReady:rootkitSummonReady,hand:rootkitHand,hands:rootkitHands,onAttackReleased:rootkitAttackReleased,drawIntro:drawRootkitIntro,drawSeal:rootkitDrawSeal,drawCombat:drawRootkitCombat,drawFragments:rootkitDrawFragments,combatReady:id=>rootkitCombatArt.complete&&rootkitCombatArt.naturalWidth>0&&(id!=='throneSweep'||rootkitSweepArt.complete&&rootkitSweepArt.naturalWidth>0),ready:()=>[rootkitAnimationArt,rootkitEntryArt,rootkitHairArt].every(a=>a.complete&&a.naturalWidth>0)
});
