/* Sistema isolado V3: oito folhas por skin; a V2 permanece como fallback. */
const HIMIKO_V3_CONFIG=HimikoSkins.get('neon_v2').animation;
function himikoV3Config(){return HimikoSkins.active()?.animation||HIMIKO_V3_CONFIG}
const himikoV3Images={};
function himikoV3ImageKey(skinId,name){return skinId+':'+name}
for(const skin of HimikoSkins.list())for(const [name,asset] of Object.entries(skin.animation.assets)){let image=new Image();image.src=asset.src;himikoV3Images[himikoV3ImageKey(skin.id,name)]=image}
function himikoV3Image(name){return himikoV3Images[himikoV3ImageKey(HimikoSkins.currentId(),name)]}
let himikoV3DeathOverlay='';

P.himikoV3Clock=P.himikoV3Clock||0;P.himikoV3ShootClock=P.himikoV3ShootClock||0;P.himikoV3ShootElapsed=P.himikoV3ShootElapsed||0;P.himikoV3HurtClock=P.himikoV3HurtClock||0;P.himikoV3GlitchClock=P.himikoV3GlitchClock||0;P.himikoV3DashClock=P.himikoV3DashClock||0;P.himikoV3CastClock=P.himikoV3CastClock||0;P.himikoV3CastElapsed=P.himikoV3CastElapsed||0;P.himikoV3MagicCircleBurst=P.himikoV3MagicCircleBurst||0;P.himikoV3MagicCircleSchool=P.himikoV3MagicCircleSchool||1;P.himikoV3DeathClock=P.himikoV3DeathClock||0;P.himikoV3ObservedDash=P.dash||0;P.himikoV3BazookaFx=P.himikoV3BazookaFx||0;P.himikoV3BazookaSchool=P.himikoV3BazookaSchool||1;P.himikoV3CastPending=false;P.himikoV3CastReleased=false;P.himikoV3Dying=false;

function himikoV3Clamp(value,min=0,max=1){return Math.max(min,Math.min(max,value))}
function himikoV3Ready(name){let image=himikoV3Image(name),asset=himikoV3Config().assets[name];return !!(image&&image.complete&&image.naturalWidth===asset.width&&image.naturalHeight===asset.height)}
function himikoV3State(){
 let special=globalThis.HimikoNeonMotion?.specialState();if(special)return special;
 if(P.himikoV3Dying||state==='dying')return 'death';
 if(P.himikoV3HurtClock>0)return 'hurt';
 if(P.himikoV3DashClock>0)return 'dash';
 if(P.himikoV3CastClock>0)return 'cast';
 let aiming=!P.bonus&&(mouse.down||P.himikoV3ShootClock>0);
 if(P.moving)return aiming?'run_shoot':'run';
 return aiming?'shoot':'idle'
}
function himikoV3Frame(animState=himikoV3State()){
 if(globalThis.HimikoNeonMotion?.enabled())return HimikoNeonMotion.frame(animState);
 let config=himikoV3Config(),asset=config.assets[animState];
 if(animState==='idle')return Math.floor(P.himikoV3Clock*4)%asset.frames;
 if(animState==='run'||animState==='run_shoot')return Math.floor(P.runTime*12)%asset.frames;
 let duration=animState==='shoot'?config.shootDuration:animState==='cast'?config.castDuration:animState==='hurt'?config.hurtDuration:animState==='dash'?config.dashDuration:config.deathDuration;
 let elapsed=animState==='shoot'?P.himikoV3ShootElapsed:animState==='cast'?P.himikoV3CastElapsed:animState==='hurt'?duration-P.himikoV3HurtClock:animState==='dash'?duration-P.himikoV3DashClock:P.himikoV3DeathClock;
 return Math.min(asset.frames-1,Math.max(0,Math.floor(himikoV3Clamp(elapsed/duration)*asset.frames)))
}
function himikoV3SourceFrame(animState=himikoV3State(),frame=himikoV3Frame(animState)){
 let asset=himikoV3Config().assets[animState],index=Math.min(asset.frames-1,Math.max(0,frame|0)),sourceIndex=asset.frameMap?.[index]??index,col=sourceIndex%asset.cols,row=Math.floor(sourceIndex/asset.cols),left=Math.round(col*asset.width/asset.cols),right=Math.round((col+1)*asset.width/asset.cols),top=Math.round(row*asset.height/asset.rows),bottom=Math.round((row+1)*asset.height/asset.rows);
 return {state:animState,index,col,row,sx:left,sy:top,sw:right-left,sh:bottom-top}
}
// Canvas coordinates use the same scale and pivot for artwork and weapon effects.
function himikoV3FramePlacement(animState,frame){
 const asset=himikoV3Config().assets[animState],source=himikoV3SourceFrame(animState,frame);
 const scale=Math.min(asset.boxW/source.sw,asset.boxH/source.sh),anchorX=Number.isFinite(asset.anchorX)?asset.anchorX:source.sw/2;
 return {asset,source,scale,dw:source.sw*scale,dh:source.sh*scale,drawX:-anchorX*scale,drawY:asset.baseline-source.sh*scale,anchorX};
}
function himikoV3Muzzle(animState,frame){
 const p=himikoV3FramePlacement(animState,frame),point=p.asset.muzzles?.[p.source.index];if(!point)return null;
 const side=P.facing||1,angle=p.asset.muzzleAngles?.[p.source.index]||0;
 return {x:side*(point[0]-p.anchorX)*p.scale,y:p.drawY+point[1]*p.scale,angle:side<0?Math.PI-angle:angle,embedded:!!p.asset.embeddedMuzzleFrames?.includes(p.source.index)};
}
function drawHimikoV3Frame(animState=himikoV3State(),frame=himikoV3Frame(animState),alpha=1){
 if(!himikoV3Ready(animState))return false;
 let {asset,source,dw,dh,drawX,drawY}=himikoV3FramePlacement(animState,frame),facing=animState==='death'?1:(P.facing||1);
 x.save();if(asset.rebuild){x.globalAlpha*=alpha;if(animState==='death')HimikoNeonMotion.clipDeath();}else x.globalAlpha=alpha;x.scale(asset.rebuild?(P.facing||1):facing,1);
 x.drawImage(himikoV3Image(animState),source.sx,source.sy,source.sw,source.sh,drawX,drawY,dw,dh);x.restore();return true
}
function drawHimikoV3Shadow(animState){if(animState==='dash'||animState==='death')return;let stretch=animState==='run'||animState==='run_shoot'?3:0;x.save();x.globalAlpha*=.3;x.fillStyle='#120d20';x.beginPath();x.ellipse(0,himikoV3Config().assets[animState]?.rebuild?29:40,17+stretch,3.5,0,0,Math.PI*2);x.fill();x.restore()}
function himikoV3SchoolColor(school=P.school||P.magic||1){return (magicBook[school]||magicBook[1]).color||'#ae8cff'}
function drawHimikoV3MagicCircle(){
 let config=himikoV3Config();if(config.castStyle!=='arcane')return;
 let casting=P.himikoV3CastClock>0,burst=P.himikoV3MagicCircleBurst;if(!casting&&burst<=0)return;
 let progress=himikoV3Clamp(P.himikoV3CastElapsed/config.castDuration),release=P.himikoV3CastReleased?himikoV3Clamp(1-burst/.48):0,fade=casting?himikoV3Clamp(P.himikoV3CastElapsed/.16):1-release,radius=31+progress*8+release*9,color=himikoV3SchoolColor(P.himikoV3MagicCircleSchool),angle=P.himikoV3Clock*3.4+progress*Math.PI*2+release*1.8;
 x.save();x.translate(0,34);x.scale(1,.38);x.rotate(-angle);x.globalCompositeOperation='screen';x.globalAlpha=(.28+.52*fade)*(casting?1:.86);x.strokeStyle=color;x.fillStyle=color;x.lineWidth=2.4;x.setLineDash([7,4]);x.beginPath();x.arc(0,0,radius,0,Math.PI*2);x.stroke();x.setLineDash([]);x.lineWidth=1.35;x.beginPath();x.arc(0,0,radius-7,0,Math.PI*2);x.stroke();
 for(let i=0;i<8;i++){let a=i*Math.PI/4,rr=radius-3,px=Math.cos(a)*rr,py=Math.sin(a)*rr;x.save();x.translate(px,py);x.rotate(a+angle*1.7);x.fillStyle=i%2?'#ffffff':color;x.fillRect(-2,-2,4,4);x.restore()}
 x.rotate(angle*1.65);x.beginPath();for(let i=0;i<4;i++){let a=-Math.PI/2+i*Math.PI/2,px=Math.cos(a)*(radius-13),py=Math.sin(a)*(radius-13);if(!i)x.moveTo(px,py);else x.lineTo(px,py)}x.closePath();x.stroke();x.restore();
 if(burst>0){let pulse=1-himikoV3Clamp(burst/.48);x.save();x.globalCompositeOperation='screen';x.globalAlpha=(1-pulse)*.22;x.strokeStyle='#fff';x.lineWidth=2;x.beginPath();x.arc(0,-12,21+pulse*31,0,Math.PI*2);x.stroke();x.restore()}
}
function drawHimikoV3Glitch(animState,frame){
 if(P.himikoV3GlitchClock<=0||animState==='death')return;
 let strength=himikoV3Clamp(P.himikoV3GlitchClock/.34),tick=Math.floor((.34-P.himikoV3GlitchClock)*72),slices=[[-58,7],[-43,6],[-27,9],[-8,7],[10,6],[25,5]];
 for(let i=0;i<slices.length;i++){let [sy,sh]=slices[i],shift=((tick+i*3)%5-2)*(1.8+strength*2.2);x.save();x.beginPath();x.rect(-58,sy,116,sh);x.clip();x.translate(shift,0);x.globalCompositeOperation='screen';x.filter=i%2?'hue-rotate(68deg) saturate(2.2)':'hue-rotate(285deg) saturate(2.1)';drawHimikoV3Frame(animState,frame,.13+strength*.18);x.restore()}
 x.save();x.globalCompositeOperation='screen';x.globalAlpha=.24+.38*strength;for(let i=0;i<8;i++){let row=(tick*11+i*17)%92-58,side=i%2?1:-1;x.fillStyle=i%3===0?'#ffffff':i%2?'#21e8ff':'#ff3bd5';x.fillRect(side*(16+(i*7)%29),row,3+(i%3)*3,2+(i%2))}x.restore()
}
function drawHimikoV3BazookaFx(){
 if(himikoV3Config().castStyle!=='bazooka'||P.himikoV3BazookaFx<=0)return;
 let duration=.42,progress=himikoV3Clamp(1-P.himikoV3BazookaFx/duration),fade=1-himikoV3Clamp((progress-.68)/.32),side=P.facing||1,color=(magicBook[P.himikoV3BazookaSchool]||magicBook[1]).color||'#66dfff',startX=side*11,startY=-48,rocketY=startY-progress*80;
 x.save();x.globalAlpha=fade;x.lineCap='square';x.strokeStyle=color;x.lineWidth=5-progress*2;x.beginPath();x.moveTo(startX,startY+8);x.lineTo(startX,rocketY+8);x.stroke();x.strokeStyle='#ffffff';x.lineWidth=2;x.beginPath();x.moveTo(startX,rocketY+14);x.lineTo(startX,rocketY+3);x.stroke();x.fillStyle=color;x.fillRect(startX-3,rocketY-4,7,10);x.fillStyle='#fff';x.fillRect(startX-1,rocketY-5,3,4);
 for(let i=0;i<4;i++){let spread=(i-1.5)*4*(1+progress);x.globalAlpha=fade*(.75-i*.1);x.fillStyle=i%2?'#ffb45e':color;x.fillRect(startX+spread-1,startY+4+progress*17+i*3,3,3)}
 x.restore()
}
function himikoV3StartDeath(){
 if(P.himikoV3Dying)return;himikoV3DeathOverlay=O.innerHTML;P.himikoV3Dying=true;P.himikoDying=true;P.himikoV3DeathClock=0;P.himikoV3CastClock=0;P.himikoV3CastPending=false;P.himikoV3MagicCircleBurst=0;P.himikoV3ShootClock=0;P.himikoV3DashClock=0;P.moving=false;mouse.down=false;paused=false;state='dying';O.style.display='none';notice='TRANSMISSÃO ENCERRADA · DADOS SE DISSOLVENDO...'
}
function himikoV3UpdateDeath(dt){
 P.himikoV3DeathClock+=dt;if(typeof screenShake!=='undefined')screenShake=Math.max(0,screenShake-dt*18);if(typeof screenFlash!=='undefined')screenFlash=Math.max(0,screenFlash-dt*2.6);
 if(P.himikoV3DeathClock<himikoV3Config().deathDuration)return;P.himikoV3Dying=false;P.himikoDying=false;state='dead';O.innerHTML=himikoV3DeathOverlay;O.style.display='flex'
}
function himikoV3TriggerDash(){P.himikoV3DashClock=himikoV3Config().dashDuration;if(Math.abs(P.dashMoveX||0)>.08)P.facing=Math.sign(P.dashMoveX)}

const himikoV3BaseDraw=drawHimikoSprite;
drawHimikoSprite=function(){
 let animState=himikoV3State(),frame=himikoV3Frame(animState);if(state==='dead')return;
 // A late sheet keeps the same skin's ready pose; never silently changes to the mage.
 if(!himikoV3Ready(animState)){
  if(globalThis.HimikoNeonMotion?.enabled()&&himikoV3Ready('idle')){drawHimikoV3Shadow('idle');drawHimikoV3Frame('idle',0);return;}
  himikoV3BaseDraw();return;
 }
 if(globalThis.HimikoNeonMotion?.enabled()){
  drawHimikoV3Shadow(animState);HimikoNeonMotion.drawBehind(animState,frame);drawHimikoV3Frame(animState,frame);HimikoNeonMotion.drawFront(animState,frame);
  if(animState==='death')HimikoNeonMotion.drawBits();return;
 }
 drawHimikoV3MagicCircle();drawHimikoV3Shadow(animState);drawHimikoV3Frame(animState,frame);drawHimikoV3Glitch(animState,frame);drawHimikoV3BazookaFx();
};

const himikoV3BaseShoot=shoot;
shoot=function(){
 if(P.himikoV3CastClock>0)return false;
 /* A supressão do Deadlock bloqueia todas as ações ativas da Himiko. */
 if(P.threadSuppressed>0){notice='SUPRESSÃO DEADLOCK · DISPARO BLOQUEADO';return false;}
 let before=P.bullets.length,result=himikoV3BaseShoot();if(P.bullets.length>before){P.himikoV3ShootClock=himikoV3Config().shootDuration;P.himikoV3ShootElapsed=0}return result
};

const himikoV3BaseCast=cast;
cast=function(){
 if(P.threadSuppressed>0){notice='SUPRESSÃO DEADLOCK · MAGIA BLOQUEADA';return false;}
 if(P.himikoV3CastClock>0||P.himikoV3Dying||P.bonus||state!=='play'||paused||P.magicCooldown>0)return false;
 let cost=typeof classMagicCost==='function'?classMagicCost():25;if(P.mana<cost)return false;
 P.himikoV3CastClock=himikoV3Config().castDuration;P.himikoV3CastElapsed=0;P.himikoV3CastPending=true;P.himikoV3CastReleased=false;P.himikoV3MagicCircleBurst=0;P.himikoV3MagicCircleSchool=P.school||P.magic||1;P.himikoV3ShootClock=0;return true
};

const himikoV3BaseHurt=hurt;
hurt=function(damage){
 let hp=P.hp,shield=P.shield,beforeState=state,result=himikoV3BaseHurt(damage);if(P.hp<hp||P.shield<shield){P.himikoV3HurtClock=himikoV3Config().hurtDuration;P.himikoV3GlitchClock=Math.max(P.himikoV3GlitchClock,.34)}
 if(beforeState==='play'&&P.hp<=0&&(state==='dead'||state==='dying'))himikoV3StartDeath();return result
};

const himikoV3BaseUpdate=update;
update=function(dt){
 if(P.himikoV3Dying||state==='dying'){himikoV3UpdateDeath(dt);return}
 if(state==='play'&&!paused){
  let config=himikoV3Config();P.himikoV3Clock+=dt;P.himikoV3ShootClock=Math.max(0,P.himikoV3ShootClock-dt);P.himikoV3ShootElapsed=Math.min(config.shootDuration,P.himikoV3ShootElapsed+dt);P.himikoV3HurtClock=Math.max(0,P.himikoV3HurtClock-dt);P.himikoV3GlitchClock=Math.max(0,P.himikoV3GlitchClock-dt);P.himikoV3DashClock=Math.max(0,P.himikoV3DashClock-dt);P.himikoV3MagicCircleBurst=Math.max(0,P.himikoV3MagicCircleBurst-dt);P.himikoV3BazookaFx=Math.max(0,P.himikoV3BazookaFx-dt);
  if(P.himikoV3CastClock>0){P.himikoV3CastClock=Math.max(0,P.himikoV3CastClock-dt);P.himikoV3CastElapsed=Math.min(config.castDuration,P.himikoV3CastElapsed+dt);if(P.himikoV3CastPending&&P.himikoV3CastElapsed>=config.castReleaseAt){let mana=P.mana,particleStart=particles.length;himikoV3BaseCast();P.himikoV3CastReleased=P.mana<mana;P.himikoV3CastPending=false;if(P.himikoV3CastReleased&&config.castStyle==='arcane'){P.himikoV3MagicCircleBurst=.48;P.himikoV3MagicCircleSchool=P.school||P.magic||1;if(typeof screenFlash!=='undefined')screenFlash=Math.max(screenFlash||0,.1)}if(P.himikoV3CastReleased&&config.castStyle==='bazooka'){for(let i=particles.length-1;i>=particleStart;i--)if(particles[i].ring&&Math.hypot(particles[i].x-P.x,particles[i].y-P.y)<12)particles.splice(i,1);P.himikoV3BazookaFx=.42;P.himikoV3BazookaSchool=P.school||P.magic||1;if(typeof screenShake!=='undefined')screenShake=Math.max(screenShake||0,4)}if(!P.himikoV3CastReleased){P.himikoV3CastClock=0;P.himikoV3MagicCircleBurst=0}}}
 }
 /* A conjuração continua comprometendo movimento, mas não transforma a
    magia limitada em uma sentença de morte. Após liberar, a recuperação é
    quase móvel por completo. */
 let speed=P.speed,oldX=P.x,oldY=P.y;if(P.himikoV3CastClock>0)P.speed*=P.himikoV3CastPending ? .72 : .9;let result=himikoV3BaseUpdate(dt);P.speed=speed;globalThis.HimikoNeonMotion?.tick(dt,oldX,oldY);
 if(P.dash>P.himikoV3ObservedDash+.12)himikoV3TriggerDash();P.himikoV3ObservedDash=P.dash;return result
};

globalThis.HimikoAnimationV3=Object.freeze({get version(){return himikoV3Config().version},get config(){return himikoV3Config()},state:himikoV3State,frame:himikoV3Frame,sourceFrame:himikoV3SourceFrame,ready:himikoV3Ready,triggerDash:himikoV3TriggerDash,startDeath:himikoV3StartDeath,snapshot:()=>({skin:HimikoSkins.currentId(),state:himikoV3State(),frame:himikoV3Frame(),castStyle:himikoV3Config().castStyle,cast:P.himikoV3CastClock,castElapsed:P.himikoV3CastElapsed,castPending:P.himikoV3CastPending,castReleased:P.himikoV3CastReleased,magicCircle:P.himikoV3MagicCircleBurst,magicCircleSchool:P.himikoV3MagicCircleSchool,glitch:P.himikoV3GlitchClock,bazookaFx:P.himikoV3BazookaFx,shoot:P.himikoV3ShootClock,hurt:P.himikoV3HurtClock,dash:P.himikoV3DashClock,death:P.himikoV3DeathClock,dying:P.himikoV3Dying})});
globalThis.HimikoAnimation=globalThis.HimikoAnimationV3;
