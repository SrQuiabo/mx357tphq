/* Atlas real da Himiko: 5 estados x 8 quadros, com fallback 64x96 seguro. */
const himikoAnimationAtlas=new Image();
const himikoAnimationFallback=new Image();
himikoAnimationAtlas.src='himiko_animation_atlas_game_v1.png';
himikoAnimationFallback.src='himiko_64x96_bearheart.png';

const HIMIKO_ANIMATION_CONFIG=Object.freeze({
 source:'himiko_animation_atlas_game_v1.png',fallback:'himiko_64x96_bearheart.png',atlasSize:Object.freeze({width:1584,height:993}),logicalSize:Object.freeze({width:64,height:96}),drawSize:Object.freeze({width:98,height:98}),cols:8,rows:5,framesPerState:8,
 rowBounds:Object.freeze([0,198,397,596,794,993]),stateRows:Object.freeze({idle:0,move:1,cast:2,hurt:3,death:4}),destinationY:Object.freeze({idle:-55,move:-50,cast:-55,hurt:-54,death:-53}),castDuration:.72,hurtDuration:.38,deathDuration:1.85,
 states:Object.freeze(['idle','move','cast','hurt','death']),schoolColors:Object.freeze({1:'#a985ff',2:'#ff715d',3:'#69dcff',4:'#d8d2ea',5:'#ffe28a'})
});
const himikoBinaryParticles=[];
let himikoDeathOverlay='';

P.himikoAnimClock=P.himikoAnimClock||0;P.himikoCastClock=P.himikoCastClock||0;P.himikoHurtClock=P.himikoHurtClock||0;P.himikoDeathClock=P.himikoDeathClock||0;P.himikoCastSchool=P.himikoCastSchool||1;P.himikoMoveY=P.himikoMoveY||0;P.himikoDying=!!P.himikoDying;

function himikoClamp(value,min=0,max=1){return Math.max(min,Math.min(max,value))}
function himikoSchool(){return P.school||P.magic||P.spell||1}
function himikoSchoolColor(id=himikoSchool()){return HIMIKO_ANIMATION_CONFIG.schoolColors[id]||HIMIKO_ANIMATION_CONFIG.schoolColors[1]}
function himikoState(){if(P.himikoDying||state==='dying')return 'death';if(P.himikoHurtClock>0)return 'hurt';if(P.himikoCastClock>0)return 'cast';return P.moving?'move':'idle'}
function himikoFrame(animState=himikoState()){
 if(animState==='idle')return Math.floor(P.himikoAnimClock*5)%8;
 if(animState==='move')return Math.floor(P.runTime*11)%8;
 let duration=animState==='cast'?HIMIKO_ANIMATION_CONFIG.castDuration:animState==='hurt'?HIMIKO_ANIMATION_CONFIG.hurtDuration:HIMIKO_ANIMATION_CONFIG.deathDuration;
 let elapsed=animState==='cast'?duration-P.himikoCastClock:animState==='hurt'?duration-P.himikoHurtClock:P.himikoDeathClock;
 return Math.min(7,Math.max(0,Math.floor(himikoClamp(elapsed/duration)*8)))
}
function himikoSourceFrame(animState=himikoState(),frame=himikoFrame(animState)){
 let row=HIMIKO_ANIMATION_CONFIG.stateRows[animState]??0,top=HIMIKO_ANIMATION_CONFIG.rowBounds[row],bottom=HIMIKO_ANIMATION_CONFIG.rowBounds[row+1],col=Math.min(7,Math.max(0,frame|0));
 return {state:animState,row,col,sx:col*198,sy:top,sw:198,sh:bottom-top,anchorX:99,anchorY:bottom-top-17}
}
function himikoPose(animState=himikoState()){
 let frame=himikoFrame(animState),phase=frame/8*Math.PI*2,pose={x:0,y:0,rotation:0,sx:1,sy:1,alpha:1};
 if(animState==='idle')pose.y=Math.sin(phase)*.45;
 if(animState==='move'){pose.y=[0,-1,-2,-1,0,-1,-2,-1][frame];pose.rotation=[-.012,-.022,-.01,0,.012,.022,.01,0][frame]+P.himikoMoveY*.01}
 if(animState==='cast'){let progress=himikoClamp((HIMIKO_ANIMATION_CONFIG.castDuration-P.himikoCastClock)/HIMIKO_ANIMATION_CONFIG.castDuration);pose.y=-Math.sin(progress*Math.PI)*1.5;pose.sx=1+Math.sin(progress*Math.PI)*.018;pose.sy=2-pose.sx}
 if(animState==='hurt'){let progress=himikoClamp((HIMIKO_ANIMATION_CONFIG.hurtDuration-P.himikoHurtClock)/HIMIKO_ANIMATION_CONFIG.hurtDuration);pose.x=(1-progress)*Math.sin(progress*55)*3;pose.rotation=(1-progress)*.055*(P.himikoHitSide||-1);pose.alpha=.84+Math.sin(progress*42)*.12}
 return pose
}
function himikoAtlasReady(){return himikoAnimationAtlas.complete&&himikoAnimationAtlas.naturalWidth===HIMIKO_ANIMATION_CONFIG.atlasSize.width}
function himikoFallbackReady(){return himikoAnimationFallback.complete&&himikoAnimationFallback.naturalWidth}
function drawHimikoImage(alpha=1,offsetX=0,offsetY=0,tint='',animState=himikoState(),frame=himikoFrame(animState)){
 let width=HIMIKO_ANIMATION_CONFIG.drawSize.width,height=HIMIKO_ANIMATION_CONFIG.drawSize.height,facing=animState==='death'?1:(P.facing||1);x.save();x.globalAlpha=himikoClamp(alpha);x.scale(facing,1);
 if(himikoAtlasReady()){let source=himikoSourceFrame(animState,frame),destY=HIMIKO_ANIMATION_CONFIG.destinationY[animState];x.drawImage(himikoAnimationAtlas,source.sx,source.sy,source.sw,source.sh,-width/2+offsetX,destY+offsetY,width,height)}
 else if(himikoFallbackReady())x.drawImage(himikoAnimationFallback,0,0,64,96,-28+offsetX,-42+offsetY,56,84);else{x.restore();return false}
 if(tint){x.globalCompositeOperation='source-atop';x.fillStyle=tint;x.globalAlpha*=.34;x.fillRect(-width/2+offsetX,-56+offsetY,width,height+4)}x.restore();return true
}
function drawHimikoShadow(animState){if(animState==='death')return;let pulse=animState==='move'?Math.sin(P.runTime*24)*1.5:0;x.save();x.globalAlpha=.38;x.fillStyle='#130d24';x.beginPath();x.ellipse(0,39,17+pulse,4,0,0,Math.PI*2);x.fill();x.restore()}
function drawHimikoMotionEcho(){if(!P.moving||!himikoAtlasReady())return;let frame=himikoFrame('move'),back=-4-(frame%2)*2;drawHimikoImage(.11,back,0,'#55dfff','move',frame)}
function drawHimikoIdleDetails(frame){let pulse=.45+Math.sin(P.himikoAnimClock*7)*.28;x.save();x.globalAlpha=pulse;x.fillStyle='#8ee5ff';x.fillRect((P.facing||1)*23,-29,2,2);x.strokeStyle='#d39cff';x.lineWidth=1;x.beginPath();x.arc(0,-5,3+frame%2,0,Math.PI*2);x.stroke();x.restore()}
function drawHimikoCastFx(){let progress=himikoClamp((HIMIKO_ANIMATION_CONFIG.castDuration-P.himikoCastClock)/HIMIKO_ANIMATION_CONFIG.castDuration),color=himikoSchoolColor(P.himikoCastSchool),fade=1-himikoClamp((progress-.78)/.22),radius=28+progress*11;x.save();x.globalAlpha=.72*fade;x.strokeStyle=color;x.lineWidth=2;x.setLineDash([3,4]);x.rotate(-progress*2);x.beginPath();x.arc(0,-4,radius,0,Math.PI*2);x.stroke();x.setLineDash([]);for(let i=0;i<5;i++){let a=i*Math.PI*.4+progress*4;x.fillStyle=i%2?'#fff':color;x.fillRect(Math.cos(a)*radius-1,Math.sin(a)*radius-5,3,3)}x.restore()}
function drawHimikoHurtFx(){let progress=himikoClamp((HIMIKO_ANIMATION_CONFIG.hurtDuration-P.himikoHurtClock)/HIMIKO_ANIMATION_CONFIG.hurtDuration),fade=1-progress;x.save();x.globalAlpha=.45*fade;x.fillStyle='#fff';for(let i=0;i<4;i++){let side=i%2?1:-1;x.fillRect(side*(17+i*3),-20+i*10,5+i%2*2,2)}x.restore()}
function createHimikoBinaryParticles(){himikoBinaryParticles.length=0;for(let i=0;i<52;i++){let seed=(i*73)%101/100,px=-30+((i*47)%107)/106*60,py=-43+((i*61)%109)/108*84;himikoBinaryParticles.push({x:px,y:py,vx:(seed-.5)*23,vy:-13-((i*31)%29),delay:.38+himikoClamp((37-py)/82)*.62,life:.68+((i*17)%41)/100,char:i%3?'1':'0',color:i%4===0?'#72eaff':i%4===1?'#fff':'#a985ff',size:6+i%3})}}
function drawHimikoDissolve(){let progress=himikoClamp(P.himikoDeathClock/HIMIKO_ANIMATION_CONFIG.deathDuration);drawHimikoImage(1,0,0,'','death',himikoFrame('death'));x.save();x.textAlign='center';x.textBaseline='middle';for(let bit of himikoBinaryParticles){if(bit.delay>0||bit.life<=0)continue;x.globalAlpha=himikoClamp(bit.life/.68)*(1-progress*.12);x.fillStyle=bit.color;x.font=`bold ${bit.size}px monospace`;x.fillText(bit.char,bit.x,bit.y)}x.restore()}
function updateHimikoDeath(dt){P.himikoDeathClock+=dt;if(typeof screenShake!=='undefined')screenShake=Math.max(0,screenShake-dt*18);if(typeof screenFlash!=='undefined')screenFlash=Math.max(0,screenFlash-dt*2.6);for(let bit of himikoBinaryParticles){if(bit.delay>0){bit.delay-=dt;continue}bit.life-=dt;bit.x+=bit.vx*dt;bit.y+=bit.vy*dt;bit.vx*=1-dt*.7;bit.vy-=dt*3}if(P.himikoDeathClock<HIMIKO_ANIMATION_CONFIG.deathDuration)return;P.himikoDying=false;state='dead';O.innerHTML=himikoDeathOverlay;O.style.display='flex'}
function beginHimikoDigitalDeath(){if(P.himikoDying)return;himikoDeathOverlay=O.innerHTML;P.himikoDying=true;P.himikoDeathClock=0;P.himikoCastClock=0;P.himikoHurtClock=0;P.moving=false;mouse.down=false;paused=false;state='dying';O.style.display='none';createHimikoBinaryParticles();notice='SINAL DA HIMIKO PERDIDO...'}

const himikoAnimationBaseDraw=drawHimikoSprite;
drawHimikoSprite=function(){let animState=himikoState();if(animState==='death'){drawHimikoDissolve();return}if(state==='dead')return;if(!himikoAtlasReady()&&!himikoFallbackReady()){himikoAnimationBaseDraw();return}let pose=himikoPose(animState);drawHimikoShadow(animState);if(animState==='move')drawHimikoMotionEcho();x.save();x.translate(pose.x,pose.y);x.rotate(pose.rotation);x.scale(pose.sx,pose.sy);drawHimikoImage(pose.alpha,0,0,'',animState,himikoFrame(animState));x.restore();if(animState==='idle')drawHimikoIdleDetails(himikoFrame(animState));if(animState==='cast')drawHimikoCastFx();if(animState==='hurt')drawHimikoHurtFx()};

const himikoAnimationBaseCast=cast;
cast=function(){let mana=P.mana,cooldown=P.magicCooldown||0,result=himikoAnimationBaseCast();if(P.mana<mana||(P.magicCooldown||0)>cooldown){P.himikoCastClock=HIMIKO_ANIMATION_CONFIG.castDuration;P.himikoCastSchool=himikoSchool();P.himikoHurtClock=0}return result};
const himikoAnimationBaseHurt=hurt;
hurt=function(damage){let hp=P.hp,shield=P.shield,beforeState=state,result=himikoAnimationBaseHurt(damage);if(P.hp<hp||P.shield<shield){P.himikoHurtClock=HIMIKO_ANIMATION_CONFIG.hurtDuration;P.himikoHitSide=mouse.x<P.x?1:-1}if(beforeState==='play'&&state==='dead'&&P.hp<=0)beginHimikoDigitalDeath();return result};
const himikoAnimationBaseUpdate=update;
update=function(dt){if(state==='dying'){updateHimikoDeath(dt);return}let result=himikoAnimationBaseUpdate(dt);if(state==='play'&&!paused){P.himikoAnimClock+=dt;P.himikoCastClock=Math.max(0,P.himikoCastClock-dt);P.himikoHurtClock=Math.max(0,P.himikoHurtClock-dt);P.himikoMoveY=(key.s||key.arrowdown?1:0)-(key.w||key.arrowup?1:0)}return result};

globalThis.HimikoAnimation=Object.freeze({version:'2.0.0',config:HIMIKO_ANIMATION_CONFIG,state:himikoState,frame:himikoFrame,sourceFrame:himikoSourceFrame,pose:himikoPose,schoolColor:himikoSchoolColor,beginDeath:beginHimikoDigitalDeath,particleKinds:()=>[...new Set(himikoBinaryParticles.map(bit=>bit.char))],snapshot:()=>({state:himikoState(),frame:himikoFrame(),cast:P.himikoCastClock,hurt:P.himikoHurtClock,death:P.himikoDeathClock,dying:P.himikoDying,bits:himikoBinaryParticles.length,atlas:himikoAtlasReady()})});
