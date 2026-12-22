/* Slimes de gel digital: circuitos e falhas pintados, orientados pela fuga. */
const BONUS_SLIME_VERSION='2.0.0-digital-gel';
const BONUS_SLIME_CELL=256;
const BONUS_SLIME_DIRECTIONS=Object.freeze({south:0,east:1,north:2,west:3});
const bonusSlimeArt=Object.freeze({
 mana:Object.freeze({color:'#8edfff',src:'assets/slime/digital-v1/mana.png',frames:BONUS_SLIME_DIRECTIONS}),
 health:Object.freeze({color:'#ff7d9f',src:'assets/slime/digital-v1/health.png',frames:BONUS_SLIME_DIRECTIONS}),
 fragment:Object.freeze({color:'#ffe29a',src:'assets/slime/digital-v1/fragment.png',frames:BONUS_SLIME_DIRECTIONS})
});
const bonusSlimeImages={};
for(const [kind,definition] of Object.entries(bonusSlimeArt)){
 const image=new Image();image.src=definition.src;bonusSlimeImages[kind]=image;
}
function bonusSlimeDirection(slime){
 const tx=slime.target?.x??slime.x,ty=slime.target?.y??slime.y,dx=tx-slime.x,dy=ty-slime.y;
 if(Math.abs(dx)>=Math.abs(dy))return dx>=0?'east':'west';
 return dy>=0?'south':'north';
}
function bonusSlimePose(slime){
 const kind=bonusSlimeArt[slime.k]?slime.k:'fragment',direction=bonusSlimeDirection(slime);
 const time=Math.max(0,slime.pulse||0),offset=(slime.index||0)*.85;
 // A hesitação é uma pose inteira; o impacto quebra o gel em pixels pintados.
 const frame=slime.captured||(slime.hitFlash||0)>0?5:slime.rest>0?4:Math.floor(time*4.5+offset)%4;
 return {kind,direction,frame,sx:frame*BONUS_SLIME_CELL,sy:BONUS_SLIME_DIRECTIONS[direction]*BONUS_SLIME_CELL};
}
function drawBonusSlime(slime){
 const pose=bonusSlimePose(slime),image=bonusSlimeImages[pose.kind];
 if(!image?.complete||image.naturalWidth!==1536||image.naturalHeight!==1024)return;
 const size=56,kick=Math.max(0,Math.min(1,(slime.captureTime||0)/.34));
 x.save();x.translate(slime.x,slime.y);
 if(kick){x.rotate((slime.kickX||1)*(.16+.1*kick));x.scale(1+.13*kick,1-.22*kick);}
 x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';
 // O chão e a sombra estão no atlas. O salto também é pintado, sem bob duplicado.
 x.drawImage(image,pose.sx,pose.sy,BONUS_SLIME_CELL,BONUS_SLIME_CELL,-size/2,-size*216/BONUS_SLIME_CELL+4,size,size);
 x.restore();
}
/* Mantemos o contrato da fase bônus, das recompensas e das cartas roubadas. */
drawDreamCrystal=drawBonusSlime;
globalThis.HimikoBonusSlimes=Object.freeze({version:BONUS_SLIME_VERSION,art:bonusSlimeArt,draw:drawBonusSlime,pose:bonusSlimePose,
 ready:()=>Object.values(bonusSlimeImages).every(image=>image.complete&&image.naturalWidth===1536&&image.naturalHeight===1024)});
