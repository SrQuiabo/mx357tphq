/* Atlas detalhados de inimigos e chefes, com fallback para as silhuetas nativas. */
const virusAtlasArt=new Image(),bossAtlasArt=new Image();
virusAtlasArt.src='enemy_virus_atlas.png';bossAtlasArt.src='boss_virus_atlas.png';
function virusAtlasReady(image){return Boolean(image.complete&&image.naturalWidth&&image.naturalHeight)}
function hasDetailedVirus(e){
  /* O duelo final possui uma direção de arte própria, desenhada pela camada
     final-duel. Não deixe o atlas antigo aparecer por baixo dos dois chefes. */
  if(e.finalDuel)return false;
  if(e.boss)return e.bossIdentity!==0&&virusAtlasReady(bossAtlasArt);
  /* Estas classes possuem desenho vetorial pixelado próprio e não dependem
     do atlas antigo. Reservar a camada evita exibir o Duelista por baixo. */
  if(e.type==='sniper'||e.type==='ddos'||e.type==='threadlock')return true;
  return virusAtlasReady(virusAtlasArt)
}
function drawAtlasSprite(image,sx,sy,sw,sh,dx,dy,dw,dh,e){
  x.save();x.imageSmoothingEnabled=false;
  if(e.hit>0){x.filter='brightness(2.15) saturate(.35)';x.globalAlpha=.96}
  if(e.rootkitSummonOwner){const pose=HimikoRootkitBattle.minionPose(e);x.globalAlpha*=pose.alpha;x.translate(0,pose.y);}
  x.drawImage(image,sx,sy,sw,sh,dx,dy,dw,dh);
  x.restore()
}
function drawDetailedVirus(e){if(e.boss){if(e.bossIdentity===0)return;if(!virusAtlasReady(bossAtlasArt))return;let sw=bossAtlasArt.naturalWidth/5,sh=bossAtlasArt.naturalHeight/2,col=(e.bossForm||0)%5,row=((e.bossForm||0)/5|0),size=168;drawAtlasSprite(bossAtlasArt,col*sw,row*sh,sw,sh,e.x-size/2,e.y-size/2-5,size,size,e);return}if(!virusAtlasReady(virusAtlasArt))return;let spot={tank:[0,0],sentinel:[1,0],duelist:[0,1],assassin:[1,1]}[e.type]||[0,0],sw=virusAtlasArt.naturalWidth/2,sh=virusAtlasArt.naturalHeight/2,size=e.type==='tank'?88:e.type==='duelist'||e.type==='sniper'?76:68;drawAtlasSprite(virusAtlasArt,spot[0]*sw,spot[1]*sh,sw,sh,e.x-size/2,e.y-size/2,size,size,e)}
const detailedVirusDraw=draw;
draw=function(){detailedVirusDraw();[...enemies].filter(hasDetailedVirus).sort((a,b)=>a.y-b.y).forEach(drawDetailedVirus)};
globalThis.HimikoEnemyArt=Object.freeze({
  version:'2.0.0',
  willDraw:hasDetailedVirus,
  snapshot:()=>({commonReady:virusAtlasReady(virusAtlasArt),bossReady:virusAtlasReady(bossAtlasArt),layersPerEnemy:1,hitFlash:'sprite-brightness'})
});
