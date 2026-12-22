/* Quarto gamer vivo: cenário em camadas, streamer animada e reação ao dano. */
const HIMIKO_ROOM_SCENE_VERSION='7.5.0';
const roomStreamerAtlas=new Image();
roomStreamerAtlas.src='assets/room/azarath-v2/azarath-atlas.png';
const ROOM_STREAMER_CELL=320;
const roomStreamerBlend=document.createElement('canvas');
roomStreamerBlend.width=roomStreamerBlend.height=ROOM_STREAMER_CELL;
const roomStreamerBlendX=roomStreamerBlend.getContext('2d');
const ROOM_STATION_ASSET='assets/room/azarath-station-v1/workstation.png';
const roomStationArt=new Image();
roomStationArt.src=ROOM_STATION_ASSET;
const roomHeroArt=new Image();
roomHeroArt.src='assets/room/himiko-room-foundation-clean-floor-v2.png?v=2-no-floor-glow';
const roomEnergyFloorArt=new Image();
roomEnergyFloorArt.src='assets/room/himiko-room-energy-floor-v1.png?v=1-breathing-overlay';
const ROOM_MATERIAL_ASSETS=Object.freeze({
  floor:'assets/room/textures/floor-composite-v2.png',
  rug:'assets/room/textures/rug-woven-v2.png',
  furniture:'assets/room/textures/furniture-finish-v1.png',
  limbo:'assets/room/textures/limbo-organic-v1.png'
});
const roomMaterialTextures=Object.fromEntries(Object.keys(ROOM_MATERIAL_ASSETS).map(key=>[key,new Image()]));

/* Arena temporariamente aberta: apenas a borda irregular da laje limita o combate. */
blocks.splice(0,blocks.length);
/* A estação ocupa a ilha azul no alto da arena, sem ficar pendurada no void. */
const ROOM_STATION_OFFSET=Object.freeze({x:80,y:-46});
const ROOM_STATION_BOUNDS=Object.freeze({x:207,y:31,w:178,h:100,right:385,bottom:131});
const ROOM_STREAMER_PLACEMENT=Object.freeze({x:174,y:104,w:76,h:76});
/* Dedos no teclado e no mouse, apoio da cadeira fixo; as pausas evitam um
 * ciclo mecânico. A reação completa termina com as duas mãos na mesa. */
const ROOM_STREAMER_IDLE=Object.freeze([[0,.42],[1,.12],[2,.19],[1,.11],[3,.34],[2,.23],[4,.38],[5,.56],[6,.13],[7,.22],[3,.42],[0,.5]]);
const ROOM_STREAMER_REACTION=Object.freeze([[8,.12],[9,.14],[10,.14],[11,.26],[12,.3],[13,.23],[14,.22],[15,.24]]);
/* Coordenadas dos vidros na pintura de 1536 × 1024. Só o conteúdo das telas
 * recebe desenho procedural; molduras, periféricos e sombra estão no PNG. */
const ROOM_STATION_PAINT=Object.freeze({x:127,y:68,w:178,h:178*1024/1536});
const ROOM_STATION_SCREENS=Object.freeze([
  Object.freeze({x:300,y:118,w:476,h:204}),
  Object.freeze({x:816,y:138,w:380,h:185})
]);

const roomLife={
  errorUntil:-1,
  lastDamageAt:-1,
  stationDamageAt:-1,
  stationDamageFrom:0,
  paintCount:0,
  monitorMode:'live',
  occlusionPaintCount:0,
  occlusionRegions:0,
  floorBreathStartedAt:null,
  floorBreathOpacity:0
};
const ROOM_FLOOR_BOUNDS=Object.freeze({left:28,top:61,right:932,bottom:510});
/*
 * Contorno caminhável da laje. A origem da Himiko fica perto dos tornozelos;
 * por isso a validação final usa os dois pés contra este polígono, e não um
 * retângulo invisível que permitiria caminhar sobre o limbo dos recortes.
 */
const ROOM_FLOOR_POLYGON=Object.freeze([
  Object.freeze([42,276]),Object.freeze([48,224]),Object.freeze([65,185]),
  Object.freeze([92,155]),Object.freeze([125,130]),Object.freeze([165,109]),
  Object.freeze([205,89]),Object.freeze([245,59]),Object.freeze([278,48]),
  Object.freeze([315,45]),Object.freeze([346,53]),Object.freeze([374,80]),
  Object.freeze([405,103]),Object.freeze([438,117]),Object.freeze([475,125]),
  Object.freeze([510,123]),Object.freeze([545,111]),Object.freeze([580,102]),
  Object.freeze([614,86]),Object.freeze([650,78]),Object.freeze([688,62]),
  Object.freeze([726,70]),Object.freeze([765,76]),Object.freeze([802,87]),
  Object.freeze([838,106]),Object.freeze([871,137]),Object.freeze([899,177]),
  Object.freeze([916,224]),Object.freeze([924,282]),Object.freeze([918,342]),
  Object.freeze([902,385]),Object.freeze([878,414]),Object.freeze([850,430]),
  Object.freeze([815,441]),Object.freeze([780,448]),Object.freeze([740,455]),
  Object.freeze([700,460]),Object.freeze([660,465]),Object.freeze([610,467]),
  Object.freeze([560,468]),Object.freeze([510,469]),Object.freeze([460,470]),
  Object.freeze([410,469]),Object.freeze([360,474]),Object.freeze([315,472]),
  Object.freeze([275,464]),Object.freeze([235,454]),Object.freeze([195,448]),
  Object.freeze([155,440]),Object.freeze([118,428]),Object.freeze([86,411]),
  Object.freeze([62,390]),Object.freeze([45,358]),Object.freeze([37,318])
]);
/* Silhueta completa usada somente no crossfade visual. Ela acompanha o topo
 * físico e desce pela lateral da ilha para incluir borda, cristais e cabos,
 * sem trazer de volta as ruínas separadas que existem no void. */
const ROOM_FLOATING_ISLAND_OVERLAY_POLYGON=Object.freeze([
  ...ROOM_FLOOR_POLYGON.slice(0,29),
  Object.freeze([930,345]),Object.freeze([930,400]),Object.freeze([936,455]),
  Object.freeze([934,492]),Object.freeze([910,518]),Object.freeze([875,534]),
  Object.freeze([835,539]),Object.freeze([125,539]),Object.freeze([84,530]),
  Object.freeze([50,512]),Object.freeze([28,482]),Object.freeze([28,430]),
  Object.freeze([34,370]),Object.freeze([37,318])
]);
/* Recorte do void acima da laje: recupera os fios e cristais suspensos da
 * versão iluminada sem fazer o fundo inteiro variar de opacidade. */
const ROOM_BACKGROUND_ENERGY_POLYGON=Object.freeze([
  Object.freeze([205,0]),Object.freeze([960,0]),Object.freeze([960,180]),
  Object.freeze([899,177]),Object.freeze([871,137]),Object.freeze([838,106]),
  Object.freeze([802,87]),Object.freeze([765,76]),Object.freeze([726,70]),
  Object.freeze([688,62]),Object.freeze([650,78]),Object.freeze([614,86]),
  Object.freeze([580,102]),Object.freeze([545,111]),Object.freeze([510,123]),
  Object.freeze([475,125]),Object.freeze([438,117]),Object.freeze([405,103]),
  Object.freeze([374,80]),Object.freeze([346,53]),Object.freeze([315,45]),
  Object.freeze([278,48]),Object.freeze([245,59]),Object.freeze([205,89])
]);
/* Máquina, alvenaria e cabos sobreviventes do canto esquerdo. A máscara fica
 * inteiramente sobre o void para nunca deslocar o piso ou suas colisões. */
const ROOM_REMNANT_POLYGON=Object.freeze([
  Object.freeze([0,0]),Object.freeze([215,0]),Object.freeze([208,28]),
  Object.freeze([195,48]),Object.freeze([183,63]),Object.freeze([168,75]),
  Object.freeze([155,89]),Object.freeze([140,105]),Object.freeze([118,119]),
  Object.freeze([89,135]),Object.freeze([60,148]),Object.freeze([32,143]),
  Object.freeze([0,130])
]);
const roomStaticHeroLayer=document.createElement('canvas');
const roomRemnantHeroLayer=document.createElement('canvas');
roomStaticHeroLayer.width=roomRemnantHeroLayer.width=W;
roomStaticHeroLayer.height=roomRemnantHeroLayer.height=H;
const roomStaticHeroX=typeof roomStaticHeroLayer.getContext==='function'?roomStaticHeroLayer.getContext('2d'):null;
const roomRemnantHeroX=typeof roomRemnantHeroLayer.getContext==='function'?roomRemnantHeroLayer.getContext('2d'):null;
let roomHeroLayersReady=false;

function roomPlatformOffset(){
  if(P.bonus||globalThis.HimikoTraining?.active?.())return {x:0,y:0};
  if(globalThis.HimikoCamera?.platformOffset)return HimikoCamera.platformOffset();
  const e=enemies.find(enemy=>globalThis.HimikoHydraBattle?.handles(enemy));
  const layout=e&&HimikoHydraBattle.record(e).model.layout;
  return {x:layout?.platformX||0,y:layout?.platformY||0};
}
function roomIslandPolygon(includeStation=false){return ROOM_FLOATING_ISLAND_OVERLAY_POLYGON.map(([px,py])=>
  [px,includeStation&&px>=ROOM_STATION_BOUNDS.x-12&&px<=ROOM_STATION_BOUNDS.right+24&&py<ROOM_STATION_BOUNDS.bottom?Math.min(py,ROOM_STATION_BOUNDS.y-14):py])}
function roomPointInFloor(px,py){
  const offset=roomPlatformOffset();px-=offset.x;py-=offset.y;
  let inside=false;
  for(let i=0,j=ROOM_FLOOR_POLYGON.length-1;i<ROOM_FLOOR_POLYGON.length;j=i++){
    let [xi,yi]=ROOM_FLOOR_POLYGON[i],[xj,yj]=ROOM_FLOOR_POLYGON[j];
    if(((yi>py)!==(yj>py))&&px<(xj-xi)*(py-yi)/((yj-yi)||1e-9)+xi)inside=!inside
  }
  return inside
}
const ROOM_OCCLUDERS=Object.freeze([]);
/*
 * Pegadas físicas no chão. A arte dos móveis cresce para cima delas, então a
 * Himiko pode passar visualmente por trás sem bater num retângulo invisível.
 * Inimigos e projéteis continuam usando `blocks`; esta geometria é exclusiva
 * dos pés da jogadora.
 */
const ROOM_FURNITURE_COLLIDERS=Object.freeze([]);
const ROOM_TEXTURE_STYLE=Object.freeze({
  name:'himiko-clustered-pixel-art',
  shadow:'#080612',mid:'#241936',violet:'#7042a4',blue:'#315fba',cyan:'#58d9f4',highlight:'#d9c8f4'
});
const roomSurfaceTexture=document.createElement('canvas');
const roomFurnitureTexture=document.createElement('canvas');
const roomLimboTexture=document.createElement('canvas');
roomSurfaceTexture.width=roomFurnitureTexture.width=roomLimboTexture.width=W;
roomSurfaceTexture.height=roomFurnitureTexture.height=roomLimboTexture.height=H;
const roomSurfaceTextureX=typeof roomSurfaceTexture.getContext==='function'?roomSurfaceTexture.getContext('2d'):null;
const roomFurnitureTextureX=typeof roomFurnitureTexture.getContext==='function'?roomFurnitureTexture.getContext('2d'):null;
const roomLimboTextureX=typeof roomLimboTexture.getContext==='function'?roomLimboTexture.getContext('2d'):null;
let roomTexturesReady=false;
let roomMaterialLoads=0;
Object.entries(ROOM_MATERIAL_ASSETS).forEach(([key,src])=>{
  let image=roomMaterialTextures[key];
  image.onload=()=>{roomMaterialLoads++;roomTexturesReady=false};
  image.onerror=()=>{roomMaterialLoads++;roomTexturesReady=false};
  image.src=src+'?v=2-proportional';
});

function roomTime(){return performance.now()/1000}
function roomHeroReady(){return Boolean(roomHeroArt.complete&&roomHeroArt.naturalWidth&&roomHeroArt.naturalHeight)}
function roomEnergyFloorReady(){return Boolean(roomEnergyFloorArt.complete&&roomEnergyFloorArt.naturalWidth&&roomEnergyFloorArt.naturalHeight)}
function roomContextPoly(context,points){
  context.beginPath();context.moveTo(points[0][0],points[0][1]);
  for(let i=1;i<points.length;i++)context.lineTo(points[i][0],points[i][1]);
  context.closePath()
}
function roomRect(px,py,pw,ph,fill,stroke=''){
  x.fillStyle=fill;x.fillRect(px,py,pw,ph);
  if(stroke){x.strokeStyle=stroke;x.lineWidth=1;x.strokeRect(px+.5,py+.5,pw-1,ph-1)}
}
function roomPoly(points,fill,stroke=''){
  x.beginPath();x.moveTo(points[0][0],points[0][1]);
  for(let i=1;i<points.length;i++)x.lineTo(points[i][0],points[i][1]);
  x.closePath();x.fillStyle=fill;x.fill();
  if(stroke){x.strokeStyle=stroke;x.lineWidth=1;x.stroke()}
}
function roomLine(points,stroke,width=1,dash=[]){
  x.beginPath();x.moveTo(points[0][0],points[0][1]);
  for(let i=1;i<points.length;i++)x.lineTo(points[i][0],points[i][1]);
  x.strokeStyle=stroke;x.lineWidth=width;x.setLineDash(dash);x.stroke();x.setLineDash([]);
}
function roomCircle(px,py,radius,fill='',stroke='',width=1){
  x.beginPath();x.arc(px,py,radius,0,Math.PI*2);
  if(fill){x.fillStyle=fill;x.fill()}
  if(stroke){x.strokeStyle=stroke;x.lineWidth=width;x.stroke()}
}
function roomPixelHeart(px,py,size,color='#8e5cff',shadow='#160c25'){
  let unit=Math.max(1,size|0);roomRect(px-unit*3,py-unit*2,unit*2,unit*2,shadow);roomRect(px+unit,py-unit*2,unit*2,unit*2,shadow);
  roomRect(px-unit*4,py-unit,unit*8,unit*2,shadow);roomRect(px-unit*3,py+unit,unit*6,unit*2,shadow);roomRect(px-unit*2,py+unit*3,unit*4,unit,shadow);roomRect(px-unit,py+unit*4,unit*2,unit,shadow);
  roomRect(px-unit*2,py-unit,unit*2,unit*2,color);roomRect(px+unit,py-unit,unit*2,unit*2,color);roomRect(px-unit*3,py,unit*6,unit*2,color);roomRect(px-unit*2,py+unit*2,unit*4,unit,color);roomRect(px-unit,py+unit*3,unit*2,unit,color)
}
function roomBolt(px,py,color='#8a74a8'){roomRect(px-1,py-1,3,3,'#09070f');roomRect(px,py,1,1,color)}
function texturePolygon(context,points){
  context.beginPath();context.moveTo(points[0][0],points[0][1]);
  for(let i=1;i<points.length;i++)context.lineTo(points[i][0],points[i][1]);
  context.closePath();
}
function roomTextureRandom(seed){
  let value=seed>>>0;
  return()=>{value=(Math.imul(value,1664525)+1013904223)>>>0;return value/4294967296}
}
function textureZone(context,zone,seed,colors,count){
  let random=roomTextureRandom(seed),[px,py,pw,ph]=zone;
  context.save();context.beginPath();context.rect(px,py,pw,ph);context.clip();
  for(let i=0;i<count;i++){
    let tx=px+Math.floor(random()*pw),ty=py+Math.floor(random()*ph),length=1+Math.floor(random()*5);
    context.globalAlpha=.24+random()*.24;context.fillStyle=colors[i%colors.length];
    context.fillRect(tx,ty,length,1);
    if(i%5===0)context.fillRect(tx+1,ty+1,Math.max(1,length-2),1);
  }
  context.restore();
}
function roomTextureLoaded(image){return Boolean(image?.complete&&image.naturalWidth&&image.naturalHeight)}
function drawTextureCover(context,image,dx,dy,dw,dh,alpha=.3,offsetX=.5,offsetY=.5){
  if(!roomTextureLoaded(image)||dw<=0||dh<=0)return false;
  let iw=image.naturalWidth,ih=image.naturalHeight,sourceRatio=iw/ih,targetRatio=dw/dh,sx=0,sy=0,sw=iw,sh=ih;
  if(sourceRatio>targetRatio){sw=ih*targetRatio;sx=(iw-sw)*Math.max(0,Math.min(1,offsetX))}
  else{sh=iw/targetRatio;sy=(ih-sh)*Math.max(0,Math.min(1,offsetY))}
  context.save();context.globalAlpha=alpha;context.imageSmoothingEnabled=false;
  context.drawImage(image,sx,sy,sw,sh,dx,dy,dw,dh);context.restore();return true
}
function buildRoomTextures(){
  if(roomTexturesReady||!roomSurfaceTextureX||!roomFurnitureTextureX||!roomLimboTextureX)return;
  let floor=roomSurfaceTextureX,finish=roomFurnitureTextureX,voidLayer=roomLimboTextureX;
  floor.clearRect(0,0,W,H);finish.clearRect(0,0,W,H);voidLayer.clearRect(0,0,W,H);
  floor.imageSmoothingEnabled=finish.imageSmoothingEnabled=voidLayer.imageSmoothingEnabled=false;

  /* O limbo usa uma textura viva e silenciosa. Ela nunca invade a laje jogável. */
  drawTextureCover(voidLayer,roomMaterialTextures.limbo,0,0,W,H,.27,.38,.52);

  /* Grão do piso: grupos direcionais de pixels, sem ruído fotográfico. */
  floor.save();
  texturePolygon(floor,[[60,70],[900,70],[922,92],[922,478],[900,500],[60,500],[38,478],[38,94]]);floor.clip();
  drawTextureCover(floor,roomMaterialTextures.floor,38,70,884,430,.34,.51,.46);
  let floorRandom=roomTextureRandom(0x48494d49);
  for(let i=0;i<420;i++){
    let px=40+Math.floor(floorRandom()*880),py=72+Math.floor(floorRandom()*426),length=2+Math.floor(floorRandom()*10);
    floor.globalAlpha=.11+floorRandom()*.13;
    floor.fillStyle=i%9===0?ROOM_TEXTURE_STYLE.blue:i%5===0?ROOM_TEXTURE_STYLE.violet:i%2?ROOM_TEXTURE_STYLE.mid:ROOM_TEXTURE_STYLE.highlight;
    floor.fillRect(px,py,length,1);
    if(i%7===0){floor.fillRect(px+2,py+1,Math.max(1,length-4),1);floor.fillRect(px+length-1,py-1,2,1)}
  }
  floor.restore();

  /* O tapete substitui o piso. Removemos por completo placas, riscos e luzes
     desta área antes de aplicar o tecido, evitando qualquer vazamento. */
  floor.save();floor.globalCompositeOperation='destination-out';
  texturePolygon(floor,[[287,183],[671,183],[727,221],[727,438],[684,476],[279,476],[233,438],[233,224]]);
  floor.fillStyle='#fff';floor.fill();floor.restore();

  /* Tecido do tapete: trama curta e sombreada nas bordas, centro deliberadamente calmo. */
  floor.save();texturePolygon(floor,[[303,198],[656,198],[706,231],[706,425],[670,456],[294,456],[255,425],[255,234]]);floor.clip();
  drawTextureCover(floor,roomMaterialTextures.rug,255,198,451,258,.5,.47,.55);
  let rugRandom=roomTextureRandom(0x53455241);
  for(let i=0;i<190;i++){
    let px=258+Math.floor(rugRandom()*445),py=202+Math.floor(rugRandom()*250);
    if(px>335&&px<630&&py>245&&py<410&&i%4!==0)continue;
    floor.globalAlpha=.12+rugRandom()*.14;floor.fillStyle=i%4===0?'#8d5bc2':i%3===0?'#3f72ad':'#d0b7ed';
    floor.fillRect(px,py,1+(i%3),1);if(i%8===0)floor.fillRect(px+1,py+1,1,1);
  }
  /* Bordado digital grande o bastante para sobreviver à escala Full HD. */
  floor.globalAlpha=.42;
  for(let px=320,index=0;px<=640;px+=40,index++){
    floor.fillStyle=index%2?'#5d3b8e':'#326a9b';
    floor.fillRect(px,211,9,2);floor.fillRect(px+2,213,5,1);
    floor.fillRect(px,440,9,2);floor.fillRect(px+2,438,5,1);
  }
  for(let py=254,index=0;py<=402;py+=37,index++){
    floor.fillStyle=index%2?'#7c4ca9':'#356f9c';
    floor.fillRect(270,py,2,8);floor.fillRect(272,py+2,1,4);
    floor.fillRect(690,py,2,8);floor.fillRect(688,py+2,1,4);
  }
  floor.globalAlpha=.3;
  [[298,224],[662,224],[298,424],[662,424]].forEach(([px,py],index)=>{
    floor.fillStyle=index%2?ROOM_TEXTURE_STYLE.cyan:ROOM_TEXTURE_STYLE.violet;
    floor.fillRect(px,py+3,9,2);floor.fillRect(px+2,py+1,5,6);floor.fillRect(px+4,py,1,8);
  });
  floor.restore();

  /* Cada material recebe uma textura própria e coerente com seus volumes. */
  drawTextureCover(finish,roomMaterialTextures.furniture,143,128,139,24,.38,.2,.18);
  drawTextureCover(finish,roomMaterialTextures.furniture,691,125,105,31,.32,.68,.32);
  drawTextureCover(finish,roomMaterialTextures.furniture,333,384,118,28,.36,.42,.72);
  drawTextureCover(finish,roomMaterialTextures.furniture,180,311,42,106,.34,.78,.48);
  drawTextureCover(finish,roomMaterialTextures.furniture,650,349,49,106,.3,.32,.6);
  textureZone(finish,[143,128,139,24],0x0d35c001,['#0c0912','#443056','#7a4e96'],48);
  textureZone(finish,[691,125,105,31],0xbedd0011,['#171324','#4b3763','#77559a'],42);
  textureZone(finish,[333,384,118,28],0x5a31f002,['#0c0911','#3c294d','#8660a1'],38);
  textureZone(finish,[180,311,42,106],0x1ef70031,['#0b0910','#33213e','#70458a'],34);
  textureZone(finish,[650,349,49,106],0x5e2ae044,['#08090e','#292034','#60427b'],36);
  /* Costuras, riscos e reflexos seletivos dão identidade a cada material. */
  finish.save();finish.globalAlpha=.58;
  finish.fillStyle='#8154a3';for(let px=153;px<270;px+=18){finish.fillRect(px,136,9,1);finish.fillRect(px+2,137,5,1)}
  finish.fillStyle='#6f5190';for(let px=733;px<789;px+=13){finish.fillRect(px,133,8,1);finish.fillRect(px+2,134,5,1)}
  finish.fillStyle='#b091ca';finish.fillRect(697,128,21,1);finish.fillRect(736,147,32,1);
  finish.fillStyle='#3d7da1';finish.fillRect(341,390,97,1);finish.fillRect(658,365,27,1);
  finish.fillStyle='#8a5faf';for(let py=321;py<404;py+=20)finish.fillRect(184,py,31,1);
  finish.restore();
  roomTexturesReady=true;
}
function drawSurfaceTexture(){buildRoomTextures();if(roomTexturesReady)x.drawImage(roomSurfaceTexture,0,0)}
function drawFurnitureTexture(){if(roomTexturesReady)x.drawImage(roomFurnitureTexture,0,0)}
function drawLimboTexture(){buildRoomTextures();if(roomTexturesReady)x.drawImage(roomLimboTexture,0,0)}
function roomDamageReaction(){
  let now=roomTime();
  const stationTime=roomStationTime();
  roomLife.stationDamageFrom=streamerPoseAt(stationTime,roomStationIsReacting(stationTime)).frame;
  roomLife.stationDamageAt=stationTime;
  roomLife.lastDamageAt=now;
  roomLife.errorUntil=Math.max(roomLife.errorUntil,now+1.65);
  roomLife.monitorMode='error';
}
function roomIsReacting(now=roomTime()){
  let active=now<roomLife.errorUntil;
  if(!active)roomLife.monitorMode='live';
  return active
}

function drawLimboArchitecture(t){
  /* Uma "cidade" de servidores quebrados cria distância atrás do quarto. */
  let towers=[
    {x:8,y:72,w:17,h:112,c:'#391b56'},{x:31,y:31,w:12,h:71,c:'#17384f'},{x:52,y:17,w:21,h:47,c:'#2b1843'},
    {x:888,y:17,w:22,h:50,c:'#17384f'},{x:917,y:37,w:13,h:91,c:'#32194e'},{x:939,y:82,w:15,h:118,c:'#143348'},
    {x:6,y:395,w:15,h:91,c:'#35184f'},{x:25,y:461,w:19,h:62,c:'#143749'},{x:903,y:452,w:17,h:73,c:'#32194e'},{x:930,y:393,w:19,h:104,c:'#15394d'}
  ];
  towers.forEach((tower,index)=>{
    roomRect(tower.x,tower.y,tower.w,tower.h,'#06030c',tower.c);
    for(let py=tower.y+7,row=0;py<tower.y+tower.h-4;py+=11,row++){
      let blink=.28+.3*Math.sin(t*(.7+(index%3)*.12)+index+row);
      x.globalAlpha=Math.max(.08,blink);roomRect(tower.x+4,py,3+(row+index)%7,2,index%2?'#4f6cff':'#c951ef');x.globalAlpha=1;
    }
    roomRect(tower.x+2,tower.y+3,2,tower.h-6,'rgba(111,78,156,.28)')
  });
  /* Fragmentos maiores dão escala sem competir com projéteis. */
  for(let i=0;i<8;i++){
    let side=i<4?-1:1,index=i%4,px=side<0?91+index*23:869-index*21,py=35+index*128+(i%2)*17,bob=Math.sin(t*.55+i)*3;
    x.save();x.translate(px,py+bob);x.rotate((i%2?1:-1)*.18);x.globalAlpha=.3;
    roomPoly([[-7,-4],[5,-7],[9,1],[1,8],[-9,5]],i%2?'#31154b':'#133d55',i%2?'#9f55df':'#47c9e8');
    roomRect(-2,-2,4,4,'#05030a',i%2?'#c86cff':'#61ddff');x.restore()
  }
}

function drawSlabUndercroft(t){
  /* Cabos, dissipadores e cristais mantêm a ilha suspensa no limbo. */
  for(let i=0;i<12;i++){
    let px=73+i*73,drop=8+(i%4)*6,sway=Math.sin(t*.72+i)*2;
    roomLine([[px,510],[px+sway,520+drop],[px-2+sway,526+drop]],i%3===0?'#355e91':'#3f285c',i%4===0?2:1);
    if(i%3===0){x.globalAlpha=.38+.15*Math.sin(t*1.8+i);roomPixelHeart(px-2+sway,528+drop,1,i%2?'#58d9f4':'#9c58e4','#08040f');x.globalAlpha=1}
  }
  for(let i=0;i<7;i++){
    let px=141+i*113,pulse=.22+.13*Math.sin(t*2+i);
    x.globalAlpha=pulse;roomPoly([[px,516],[px+12,519],[px+8,526],[px-5,524]],i%2?'#753caf':'#266d91','#a56cda');x.globalAlpha=1
  }
}

function drawLimbo(t){
  /* Não existem paredes: apenas um vazio digital profundo em várias distâncias. */
  roomRect(0,0,W,H,'#020107');
  drawLimboTexture();
  roomPoly([[0,0],[350,0],[297,29],[121,43],[0,116]],'#070312');
  roomPoly([[960,0],[667,0],[742,31],[884,48],[960,124]],'#040b16');
  roomPoly([[0,540],[311,540],[222,521],[65,500],[0,435]],'#080313');
  roomPoly([[960,540],[674,540],[749,520],[901,499],[960,437]],'#030a14');
  drawLimboArchitecture(t);

  /* Fragmentos de código em paralaxe; todos permanecem fora do piso jogável. */
  for(let i=0;i<28;i++){
    let side=i%4,u=(i*83+37)%910,pulse=.2+.17*Math.sin(t*(.42+(i%5)*.06)+i);
    let px=side===1?947-(i%3)*5:side===3?7+(i%3)*5:24+u;
    let py=side===0?10+(i%4)*9:side===2?523+(i%3)*5:62+u%430;
    x.globalAlpha=Math.max(.06,pulse);
    let color=i%3===0?'#d25cff':i%3===1?'#4bdcff':'#6758ff';
    roomRect(px,py,2+(i%4),1+(i%2),color);
    if(i%5===0){roomRect(px-2,py+3,1,4,color);roomRect(px+4,py-2,1,3,color)}
  }
  x.globalAlpha=1;

  /* Veios do limbo insinuam movimento atrás da plataforma, sem poluir o combate. */
  let drift=Math.sin(t*.55)*5;
  roomLine([[0,173],[16,159+drift],[28,171],[9,191+drift],[0,188]],'rgba(179,71,255,.32)',2);
  roomLine([[960,229],[943,212-drift],[931,229],[950,248-drift],[960,244]],'rgba(66,212,255,.28)',2);
  roomLine([[130,540],[151+drift,526],[174,540]],'rgba(230,84,255,.24)',2);
  roomLine([[803,540],[821-drift,525],[846,540]],'rgba(83,178,255,.24)',2);
}

function drawFloatingRoom(t){
  /* Espessura inferior da laje: o quarto é um objeto suspenso, não uma textura plana. */
  roomPoly([[28,486],[54,510],[906,510],[932,486],[932,505],[910,532],[50,532],[28,505]],'#07050d','#211431');
  roomPoly([[34,489],[59,513],[901,513],[926,489],[926,501],[903,524],[57,524],[34,501]],'#120a1d');
  roomRect(62,523,836,5,'#090510');
  drawSlabUndercroft(t);

  /* Superfície superior com cantos quebrados pelo limbo. */
  roomPoly([[52,61],[908,61],[932,85],[932,486],[906,510],[54,510],[28,486],[28,86]],'#14111f','#a76bde');
  roomPoly([[60,70],[900,70],[922,92],[922,478],[900,500],[60,500],[38,478],[38,94]],'#191625','#493362');
  roomLine([[60,72],[900,72]],'rgba(92,220,255,.42)',2);
  roomLine([[40,96],[40,476]],'rgba(184,76,255,.35)',2);
  roomLine([[920,96],[920,476]],'rgba(67,210,255,.3)',2);

  /* Tábuas largas e irregulares; não formam o antigo quadriculado. */
  for(let py=111;py<490;py+=64){
    roomLine([[27,py],[231,py],[250,py+2]],'rgba(57,43,78,.3)',1);
    roomLine([[713,py+1],[930,py+1]],'rgba(57,43,78,.27)',1);
  }
  for(let i=0;i<6;i++){
    let px=82+i*151+(i%2)*23;
    roomRect(px,77,72+(i%3)*19,2,'rgba(95,66,125,.18)');
    roomRect(px-31,486,96,2,'rgba(61,46,84,.22)');
  }

  /* Tapete central: uma zona neutra que preserva a leitura de projéteis. */
  roomPoly([[287,183],[671,183],[727,221],[727,438],[684,476],[279,476],[233,438],[233,224]],'#100b21','#392656');
  roomPoly([[303,198],[656,198],[706,231],[706,425],[670,456],[294,456],[255,425],[255,234]],'#1b1433','#57357d');
  roomPoly([[325,218],[636,218],[679,244],[679,410],[649,432],[316,432],[283,409],[283,246]],'#15102a');

  /* Fissuras onde a corrupção já toca o quarto. */
  x.globalAlpha=.42+.08*Math.sin(t*1.4);
  roomLine([[40,245],[52,251],[60,244],[72,257],[82,254]],'#a550e0',2);
  roomLine([[920,302],[908,309],[899,301],[886,315],[876,312]],'#3ebfe2',2);
  roomLine([[519,76],[524,87],[517,95],[530,106]],'#7c4cb8',1);
  x.globalAlpha=1;
}

function drawRoomLighting(t,error){
  /* Só o PC preserva uma luz de presença; a arena não tem volumes cenográficos. */
  x.save();
  x.translate(ROOM_STATION_OFFSET.x,ROOM_STATION_OFFSET.y);
  x.globalAlpha=error?.105:(.055+.012*Math.sin(t*1.7));
  roomPoly([[136,145],[296,145],[344,230],[93,230]],error?'#ff315d':'#39cfff');
  x.restore()
}

function drawArenaInlays(t){
  /* Cantoneiras, parafusos e trilhas digitais dão escala ao piso flutuante. */
  let corners=[[62,91,1,1],[898,91,-1,1],[62,476,1,-1],[898,476,-1,-1]];
  corners.forEach(([px,py,sx,sy],index)=>{
    roomLine([[px,py],[px+sx*34,py],[px+sx*45,py+sy*11],[px+sx*45,py+sy*29]],index%2?'#276884':'#68408d',2);
    roomRect(px+sx*17-2,py+sy*5-2,5,5,'#09070f',index%2?'#5dd9ef':'#a76ce0');roomBolt(px+sx*6,py+sy*6)
  });
  /* Emblema bordado da Himiko: coração e asas, propositalmente sem círculo de habilidade. */
  x.save();x.globalAlpha=.18+.025*Math.sin(t*.9);let cx=480,cy=329;
  roomPixelHeart(cx,cy-5,2,'#7d51b7','#100a20');
  roomLine([[cx-8,cy],[cx-27,cy-10],[cx-51,cy-7],[cx-70,cy-18]],'#5b3a86',3);
  roomLine([[cx-10,cy+6],[cx-32,cy+8],[cx-55,cy+3]],'#315d8e',2);
  roomLine([[cx+8,cy],[cx+27,cy-10],[cx+51,cy-7],[cx+70,cy-18]],'#5b3a86',3);
  roomLine([[cx+10,cy+6],[cx+32,cy+8],[cx+55,cy+3]],'#315d8e',2);
  x.restore();
  /* Placas técnicas nas zonas mortas junto às bordas. */
  [[79,187,80],[808,258,73],[78,337,61],[747,92,67]].forEach(([px,py,pw],index)=>{
    roomPoly([[px,py],[px+pw,py],[px+pw+6,py+6],[px+5,py+6]],'#0e0b17',index%2?'#224b68':'#4d2c6b');
    roomRect(px+8,py+2,18+(index%3)*7,1,index%2?'#49c7e3':'#9a58d2');roomBolt(px+pw-5,py+3)
  })
}

function drawFloorStory(t){
  /* Cabos e circuitos ligam o PC ao ponto onde Himiko se materializou. */
  roomLine([[294,151],[310,151],[310,174],[345,174],[345,194]],'#14101f',5);
  x.globalAlpha=.38+.14*Math.sin(t*2.1);
  roomLine([[294,150],[311,150],[311,173],[346,173],[346,194]],'#66469a',1);
  roomRect(341,192,10,3,'#65dfff');
  x.globalAlpha=1;
  roomLine([[459,249],[468,243],[480,247],[491,241],[501,247]],'rgba(105,85,171,.28)',1);
  roomRect(474,241,3,3,'rgba(90,218,255,.32)');
  roomRect(493,245,2,2,'rgba(214,91,255,.32)');

  /* Objetos pequenos fazem o quarto parecer usado sem criar novas colisões. */
  roomRect(588,91,36,20,'#15101d','#45305d');
  roomRect(592,95,28,12,'#211931');
  roomRect(596,98,3,6,'#b05bd2');roomRect(602,96,3,8,'#4bbbd2');roomRect(608,99,7,4,'#61448e');
  roomRect(83,139,24,16,'#100d16','#3f2d53');
  roomRect(88,143,14,8,'#21172e');roomRect(92,140,6,2,'#7c50a8');

  /* Controle, fones e pequenos itens pessoais situam o quarto de Azarath. */
  roomRect(744,190,22,9,'#0b0911','#4c3760');roomRect(740,193,6,4,'#21142f');roomRect(764,193,6,4,'#21142f');
  roomRect(749,192,3,3,'#56d9ed');roomRect(757,194,2,2,'#ca62ef');
  roomLine([[119,279],[126,273],[137,273],[144,280]],'#493361',2);roomCircle(121,282,5,'#15101f','#8a5eb0');roomCircle(143,282,5,'#15101f','#8a5eb0');
  roomRect(111,451,17,5,'#181020','#594074');roomRect(114,447,11,4,'#29203b');roomPixelHeart(120,446,1,'#d06be9','#100918');
}

function drawLimboIngress(t){
  let arriving=enemies.filter(enemy=>enemy.entering&&enemy.entryTarget).slice(0,8);
  for(let i=0;i<arriving.length;i++){
    let enemy=arriving[i],gate=enemy.entryTarget,pulse=.55+.25*Math.sin(t*8+i);
    x.save();x.translate(gate.x,gate.y);x.globalAlpha=pulse;
    x.strokeStyle=enemy.color||'#bc6dff';x.lineWidth=2;x.setLineDash([3,3]);
    x.beginPath();x.arc(0,0,11+(i%3)*2,0,Math.PI*2);x.stroke();x.setLineDash([]);
    roomRect(-3,-3,6,6,'#040109',enemy.color||'#bc6dff');
    x.restore();
  }
  x.globalAlpha=1;
}

function drawMonitorScreen(px,py,pw,ph,t,error,variant){
  roomRect(px,py,pw,ph,error?'#250711':'#061420');
  roomRect(px+2,py+2,pw-4,2,error?'#ff335f':'#482c78');
  if(error){
    let jump=((t*18+variant*3)|0)%5;
    roomRect(px+3+jump,py+7,pw-10,3,'#ff335f');
    roomRect(px+7,py+13+((jump+2)%4),pw-12,2,'#fff0f5');
    roomRect(px+2,py+ph-8,pw-5-jump,3,'#9f183c');
    x.fillStyle='#ffb7ca';x.font='bold 5px monospace';x.fillText('ERROR',px+5,py+ph-3);
    roomRect(px+pw-12,py+5,7,7,'#3a0814','#ff7898');roomRect(px+pw-10,py+7,3,3,'#fff0f5');
  }else{
    let cursor=((t*12+variant*5)|0)%(pw-10);
    roomRect(px+4,py+7,pw-9,2,'#273e63');
    roomRect(px+4,py+12,Math.max(5,(pw-12)*(.48+.2*Math.sin(t+variant))),3,'#9c55f5');
    roomRect(px+4,py+18,pw-15,2,'#1d4661');
    roomRect(px+4,py+23,cursor,2,'#55dbff');
    roomRect(px+pw-10,py+5,5,5,'#ff5aaa');
    x.fillStyle='#ffb6e6';x.font='bold 4px monospace';x.fillText('LIVE',px+pw-22,py+10);
    roomRect(px+4,py+ph-8,7,5,'#25143a','#9a5cdb');roomRect(px+13,py+ph-8,7,5,'#0b2634','#4fd7e8');
    roomLine([[px+23,py+ph-4],[px+28,py+ph-7],[px+33,py+ph-5],[px+38,py+ph-10]],'#6be5f2',1);
  }
  for(let sy=py+4;sy<py+ph-2;sy+=4)roomRect(px+2,sy,pw-4,1,'rgba(255,255,255,.035)');
}

function roomStationTime(){
  // A reação usa o mesmo relógio da pose, inclusive após pausar o colosso.
  const battle=globalThis.HimikoKrakenBattle,colossus=globalThis.HimikoKrakenColossus;
  const giant=colossus?.current?.(),q=giant&&colossus.record(giant);
  if(q)return q.roomTime+q.artTime+q.model.time;
  const enemy=battle?.currentTransition?.(),scene=enemy&&battle.record(enemy)?.transition;
  return scene?.next===3?scene.roomTime+scene.age:roomTime();
}
function roomStationIsReacting(t){return roomLife.stationDamageAt>=0&&t>=roomLife.stationDamageAt&&t-roomLife.stationDamageAt<1.65;}
function streamerPoseAt(t,error){
  const sequence=error?ROOM_STREAMER_REACTION:ROOM_STREAMER_IDLE;
  const duration=sequence.reduce((sum,step)=>sum+step[1],0);
  let elapsed=error?Math.max(0,t-roomLife.stationDamageAt):((t%duration)+duration)%duration;
  for(let i=0;i<sequence.length;i++){
    const [frame,hold]=sequence[i];
    if(elapsed<hold||i===sequence.length-1){
      const from=i?sequence[i-1][0]:error?roomLife.stationDamageFrom:sequence[sequence.length-1][0];
      const progress=Math.min(1,elapsed/Math.min(.065,hold*.45));
      return {frame,from,mix:progress*progress*(3-2*progress)};
    }
    elapsed-=hold;
  }
}
function streamerFrameAt(t,error){return streamerPoseAt(t,error).frame;}
function drawStreamer(t,error,placement={x:207,y:91,w:70,h:70}){
  if(roomStreamerAtlas.complete&&roomStreamerAtlas.naturalWidth){
    const pose=streamerPoseAt(t,error),size=ROOM_STREAMER_CELL;
    x.save();x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';
    if(roomStreamerBlendX&&pose.from!==pose.frame&&pose.mix<1){
      // Mistura imagens em alfa pré-multiplicado: o corpo não fica transparente.
      const ctx=roomStreamerBlendX;ctx.clearRect(0,0,size,size);
      ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1-pose.mix;
      ctx.drawImage(roomStreamerAtlas,pose.from%4*size,(pose.from>>2)*size,size,size,0,0,size,size);
      ctx.globalCompositeOperation='lighter';ctx.globalAlpha=pose.mix;
      ctx.drawImage(roomStreamerAtlas,pose.frame%4*size,(pose.frame>>2)*size,size,size,0,0,size,size);
      ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
      x.drawImage(roomStreamerBlend,placement.x,placement.y,placement.w,placement.h);
    }else x.drawImage(roomStreamerAtlas,pose.frame%4*size,(pose.frame>>2)*size,size,size,placement.x,placement.y,placement.w,placement.h);
    x.restore();
  }
}

function buildRoomHeroLayers(){
  if(roomHeroLayersReady||!roomHeroReady()||!roomStaticHeroX||!roomRemnantHeroX)return roomHeroLayersReady;
  roomStaticHeroX.clearRect(0,0,W,H);roomRemnantHeroX.clearRect(0,0,W,H);
  roomStaticHeroX.imageSmoothingEnabled=roomRemnantHeroX.imageSmoothingEnabled=false;
  roomStaticHeroX.drawImage(roomHeroArt,0,0,W,H);

  /* Remove somente o remanescente da base. O preenchimento é um trecho imóvel
   * do void; pixels e cabos distantes evitam uma mancha lisa atrás da peça. */
  roomStaticHeroX.save();roomContextPoly(roomStaticHeroX,ROOM_REMNANT_POLYGON);roomStaticHeroX.clip();
  roomStaticHeroX.fillStyle='#020107';roomStaticHeroX.fillRect(0,0,220,154);
  roomStaticHeroX.fillStyle='#060312';roomStaticHeroX.fillRect(0,0,220,37);
  roomStaticHeroX.fillStyle='#030919';roomStaticHeroX.fillRect(0,37,220,28);
  roomStaticHeroX.fillStyle='#070314';roomStaticHeroX.fillRect(0,65,220,89);
  for(let i=0;i<18;i++){
    let px=7+(i*37)%205,py=9+(i*23)%130;
    roomStaticHeroX.globalAlpha=.18+(i%4)*.055;
    roomStaticHeroX.fillStyle=i%3===0?'#4cdfff':i%3===1?'#b13dff':'#37205d';
    roomStaticHeroX.fillRect(px,py,1+(i%3),3+(i%7));
  }
  roomStaticHeroX.globalAlpha=1;roomStaticHeroX.restore();

  roomRemnantHeroX.save();roomContextPoly(roomRemnantHeroX,ROOM_REMNANT_POLYGON);roomRemnantHeroX.clip();
  roomRemnantHeroX.drawImage(roomHeroArt,0,0,W,H);roomRemnantHeroX.restore();
  roomHeroLayersReady=true;return true
}

function drawRemnantTethers(t,floatX,floatY){
  let sway=Math.round(Math.sin(t*.72)*2),pulse=.24+.1*Math.sin(t*1.6);
  x.save();x.globalAlpha=pulse;x.lineWidth=1;x.setLineDash([2,4]);
  x.strokeStyle='#45dfff';x.beginPath();x.moveTo(60+floatX,75+floatY);x.bezierCurveTo(58+sway,92,76-sway,111,70,139);x.stroke();
  x.strokeStyle='#d64dff';x.beginPath();x.moveTo(119+floatX,65+floatY);x.bezierCurveTo(127-sway,82,117+sway,103,126,126);x.stroke();
  x.setLineDash([]);x.restore()
}

function drawFloatingRemnant(t){
  if(!buildRoomHeroLayers())return false;
  let floatX=Math.round(Math.sin(t*.47+1.1)),floatY=Math.round(Math.sin(t*.74)*2);
  drawRemnantTethers(t,floatX,floatY);
  x.save();x.imageSmoothingEnabled=false;x.globalCompositeOperation='screen';
  x.globalAlpha=.1+.035*Math.sin(t*1.1);x.drawImage(roomRemnantHeroLayer,floatX,floatY+3);
  x.globalCompositeOperation='source-over';x.globalAlpha=1;x.drawImage(roomRemnantHeroLayer,floatX,floatY);x.restore();
  roomLife.remnantX=floatX;roomLife.remnantY=floatY;return true
}

function drawBreathingEnergyFloor(t){
  if(!roomEnergyFloorReady())return false;
  if(!Number.isFinite(roomLife.floorBreathStartedAt))roomLife.floorBreathStartedAt=t;
  const period=8.4;
  const progress=((t-roomLife.floorBreathStartedAt)%period+period)%period/period;
  const opacity=.5-.5*Math.cos(progress*Math.PI*2);
  roomLife.floorBreathOpacity=opacity;
  x.save();roomContextPoly(x,ROOM_BACKGROUND_ENERGY_POLYGON);x.clip();
  x.imageSmoothingEnabled=false;x.globalAlpha=opacity;
  x.drawImage(roomEnergyFloorArt,0,0,W,H);x.restore();
  x.save();roomContextPoly(x,ROOM_FLOATING_ISLAND_OVERLAY_POLYGON);x.clip();
  x.imageSmoothingEnabled=false;x.globalAlpha=opacity;
  x.drawImage(roomEnergyFloorArt,0,0,W,H);x.restore();return true
}

function drawHeroPlate(t=roomTime()){
  if(!roomHeroReady())return false;
  x.save();x.imageSmoothingEnabled=false;
  if(buildRoomHeroLayers())x.drawImage(roomStaticHeroLayer,0,0);
  else x.drawImage(roomHeroArt,0,0,W,H);
  drawBreathingEnergyFloor(t);drawFloatingRemnant(t);globalThis.HimikoTrojanArt?.drawFloor(x);x.restore();
  return true
}

function drawHeroPlateLife(t,error){
  /* A base é limpa; toda mobília dinâmica continua presa à física validada. */
  drawLimboIngress(t);
  drawFurnitureLayer(t,error)
}

function drawStreamerStation(t,error){
  // Espera o conjunto completo: nunca substitui a pintura por mobília geométrica.
  if(!roomStationArt.complete||!roomStationArt.naturalWidth||!roomStreamerAtlas.complete||!roomStreamerAtlas.naturalWidth)return;
  const art=ROOM_STATION_PAINT,scale=art.w/1536;
  x.save();x.translate(ROOM_STATION_OFFSET.x,ROOM_STATION_OFFSET.y);
  x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';
  x.drawImage(roomStationArt,art.x,art.y,art.w,art.h);
  for(let i=0;i<ROOM_STATION_SCREENS.length;i++){
    const screen=ROOM_STATION_SCREENS[i],left=art.x+screen.x*scale,top=art.y+screen.y*scale;
    const width=screen.w*scale,height=screen.h*scale;
    x.save();x.beginPath();x.rect(left,top,width,height);x.clip();
    x.translate(left,top);x.scale(width/52,height/32);
    // O recorte contém inclusive letras, linhas e antialiasing do conteúdo.
    x.globalAlpha=.78;drawMonitorScreen(0,0,52,32,t,error,i);
    x.restore();
    // O reflexo pintado permanece sobre a interface sem redesenhar a moldura.
    x.save();x.globalAlpha=.18;
    x.drawImage(roomStationArt,screen.x,screen.y,screen.w,screen.h,left,top,width,height);
    x.restore();
  }
  // A cadeira está à frente da mesa: Azarath continua inteira e com os pés no piso.
  drawStreamer(t,error,ROOM_STREAMER_PLACEMENT);
  x.restore();
}

function drawBed(t){
  roomPoly([[680,132],[800,132],[810,141],[803,172],[689,172],[678,161]],'rgba(0,0,0,.42)');
  /* Cabeceira acolchoada com detalhes de coração. */
  roomPoly([[684,105],[796,105],[802,113],[802,133],[686,133],[681,127],[681,112]],'#17121f','#68458a');
  for(let i=0;i<7;i++){roomRect(690+i*15,110+(i%2)*3,11,10,i%2?'#28203b':'#302348');roomBolt(695+i*15,115+(i%2)*3,'#9b6bc0')}
  roomPixelHeart(742,113,1,'#b56de2','#100918');
  roomRect(686,125,115,38,'#171421','#7450a8');
  roomPoly([[690,118],[796,118],[802,125],[686,125]],'#352748','#9270bd');
  roomRect(691,125,105,31,'#24203a');
  roomRect(694,126,31,15,'#3a3154','#8c75b0');
  roomRect(729,125,64,27,'#211a39');
  roomPoly([[729,125],[793,125],[793,153],[756,151]],'#342257');
  roomRect(733,128,55,3,'rgba(89,214,255,.22)');
  /* Dobras e costuras do cobertor. */
  roomLine([[735,134],[748,139],[759,136],[773,143],[788,140]],'#69429a',2);
  roomLine([[739,148],[753,144],[766,149],[783,146]],'#1a4765',1);
  for(let px=741;px<788;px+=15)roomRect(px,131+(px%3),6,1,'#8c61b0');
  /* Ursinho de panda com coração: eco visual das orelhas da Himiko. */
  roomCircle(771,122,8,'#111019','#685082');roomCircle(765,115,4,'#0a0910','#755595');roomCircle(777,115,4,'#0a0910','#755595');
  roomCircle(771,121,5,'#c4b9d0','#2b2038');roomRect(768,119,2,2,'#191021');roomRect(773,119,2,2,'#191021');roomPixelHeart(771,124,1,'#a85be0','#21102f');
  roomRect(689,156,109,8,'#100d17','#3b2a55');
  roomRect(694,164,7,7,'#0a0810');roomRect(786,164,7,7,'#0a0810');
  x.globalAlpha=.25+.05*Math.sin(t*1.1);
  roomRect(786,102,4,16,'#8c5cff');roomRect(778,110,20,4,'#55dfff');x.globalAlpha=1;
  roomRect(814,160,13,6,'#16101d','#5b3a76');roomRect(828,163,12,5,'#130e19','#4b3265');
}

function drawLowerShelf(){
  roomPoly([[326,384],[455,384],[462,391],[454,421],[334,421],[326,414]],'rgba(0,0,0,.43)');
  roomPoly([[333,378],[451,378],[457,384],[327,384]],'#30213d','#9567bb');
  /* Colecionáveis: cristal, miniatura da Himiko e cartuchos antigos. */
  roomPoly([[349,377],[355,364],[361,377]],'#286e9b','#72e7ff');roomRect(353,369,4,6,'#a9f4ff');roomRect(351,377,8,2,'#15101e','#704d91');
  roomCircle(389,369,5,'#d7b19c','#332039');roomCircle(386,364,3,'#1a1422','#6c4a8c');roomCircle(392,364,3,'#1a1422','#6c4a8c');roomRect(385,374,9,5,'#23172f','#8c59b5');roomPixelHeart(389,375,1,'#bd6bea','#1b0d27');
  for(let i=0;i<4;i++){roomRect(414+i*8,365+(i%2)*2,6,13,'#15101d',i%2?'#4ba9c2':'#8d56b5');roomRect(416+i*8,368+(i%2)*2,2,2,i%2?'#9beeff':'#e29bff')}
  roomRect(333,384,118,28,'#181320','#7551a0');
  roomRect(339,387,106,17,'#0e0d16');
  let colors=['#7e4ab3','#4e8ba8','#b2508c','#3e315d','#9970bd','#27627d'];
  for(let i=0;i<12;i++){roomRect(342+i*8,386+(i%3),5,15-(i%3),colors[i%colors.length]);roomRect(343+i*8,389+(i%3),3,1,'rgba(235,218,255,.35)')}
  roomRect(333,405,118,7,'#241a31','#4b3264');
  roomRect(337,412,7,6,'#0b0810');roomRect(441,412,7,6,'#0b0810');roomBolt(341,408);roomBolt(444,408);
}
function drawSideFurniture(t){
  /* Estante esquerda. */
  roomPoly([[173,312],[225,312],[231,320],[231,424],[218,430],[173,418]],'rgba(0,0,0,.4)');
  roomPoly([[180,305],[222,305],[228,311],[176,311]],'#342346','#9568bd');
  roomRect(180,311,42,106,'#18131f','#7651a0');
  for(let i=0;i<4;i++){
    roomRect(184,312+i*25,34,19,'#0d0c14','#30233f');
    if(i===0){roomRect(188,316,12,12,'#281a35','#a66bd0');roomPixelHeart(194,320,1,'#db78ef','#12091b');roomRect(204,317,10,10,'#102532','#4bd1e7');roomRect(207,319,4,5,'#70eaff')}
    else if(i===1){roomCircle(193,344,6,'#26172f','#985dc0');roomRect(190,342,2,2,'#72dfff');roomRect(195,342,2,2,'#72dfff');roomRect(204,339,10,13,'#4e91ac','#9dddec')}
    else{roomRect(188,318+i*25,7,11,i%2?'#4e91ac':'#8b4fc1');roomRect(198,315+i*25,5,14,'#b95f9f');roomRect(206,319+i*25,8,10,'#4b3a72')}
  }
  roomPoly([[181,417],[222,417],[227,423],[176,423]],'#0b0810','#563872');roomBolt(184,414);roomBolt(217,414);
  /* Armário/servidor direito. */
  roomPoly([[643,350],[701,350],[709,359],[709,461],[699,468],[643,456]],'rgba(0,0,0,.43)');
  roomPoly([[650,343],[699,343],[705,349],[645,349]],'#30213d','#9366bc');
  roomRect(650,349,49,106,'#15121d','#7651a0');
  roomRect(656,356,37,68,'#0a0b12','#352649');
  for(let i=0;i<5;i++){
    roomRect(660,355+i*13,21,7,'#14111d','#3f3152');roomRect(662,357+i*13,15,2,'#29213a');
    x.globalAlpha=.55+.3*Math.sin(t*2+i);roomRect(686,355+i*13,3,3,i===3?'#ff5c8b':'#53dcff');x.globalAlpha=1;
  }
  roomCircle(674,416,8,'#0a0a10','#543774');roomCircle(674,416,5,'#161d2b','#4fdaf0');roomLine([[674,411],[679,416],[674,421],[669,416],[674,411]],'#8cecff',1);
  roomRect(656,431,37,17,'#21182d');roomRect(661,436,27,4,'#513276');
  for(let i=0;i<4;i++){roomRect(660+i*8,443,5,2,i===2?'#ff5b83':'#5ad8eb');roomBolt(654+i*12,452)}
  roomLine([[699,391],[718,391],[718,421],[732,421]],'#18101f',4);x.globalAlpha=.5+.2*Math.sin(t*1.7);roomLine([[699,390],[719,390],[719,420],[733,420]],'#7144a0',1);x.globalAlpha=1;
}

function drawAmbientLife(t){
  /* Canto verde: vaso facetado, terra, folhas em planos diferentes e brotos digitais. */
  roomPoly([[87,416],[117,416],[113,436],[94,436]],'#18111f','#684788');
  roomPoly([[91,420],[113,420],[109,432],[96,432]],'#2a1931');roomRect(94,417,16,4,'#0d0b11','#49325c');
  let sway=Math.sin(t*.85)*2;
  roomPoly([[102,418],[88+sway,393],[100,405]],'#245b53','#4fa890');
  roomPoly([[103,417],[117-sway,388],[109,408]],'#2f7160','#61c6a4');
  roomPoly([[102,416],[97+sway,381],[107,405]],'#397e6c','#73d0b1');
  roomPoly([[104,414],[125-sway*.5,400],[112,411]],'#255e61','#53c3bb');
  x.globalAlpha=.42+.18*Math.sin(t*2.2);roomRect(98+sway,385,3,3,'#8cf3e2');roomRect(116-sway,392,2,2,'#5ce7d8');x.globalAlpha=1;
  roomPixelHeart(102,426,1,'#8657bc','#11091a');

  /* Luminária articulada, com cúpula volumétrica e cabo visível. */
  roomPoly([[847,374],[863,374],[860,382],[850,382]],'#30213e','#9b63c3');
  roomRect(851,381,8,55,'#1c1728','#4f3a67');roomRect(847,432,16,6,'#17101e','#725092');
  roomPoly([[835,369],[866,369],[874,378],[828,378]],'#3e274e','#a66dd0');
  roomPoly([[828,378],[874,378],[866,391],[838,391]],'#24152f','#6e4790');
  roomRect(848,372,5,3,'#efe1ff');roomBolt(855,435);
  x.globalAlpha=.13+.035*Math.sin(t*1.7);roomPoly([[838,390],[866,390],[892,446],[813,446]],'#b57aea');x.globalAlpha=1;
  roomLine([[859,435],[872,447],[888,447],[888,463]],'#17101f',2);

  /* Holograma-gato de mesa: pequeno personagem ambiente, sem colisão. */
  let catY=342+Math.sin(t*2)*1.5,catBlink=Math.sin(t*.83)>-.88;
  x.save();x.globalAlpha=.58+.12*Math.sin(t*2.4);roomCircle(785,catY+14,13,'rgba(21,80,105,.24)','#4fd8ec');
  roomRect(779,catY+7,13,10,'#173848','#57e0ef');roomPoly([[779,catY+8],[781,catY+1],[785,catY+7]],'#43cadd','#8ff5ff');roomPoly([[792,catY+8],[790,catY+1],[786,catY+7]],'#43cadd','#8ff5ff');
  if(catBlink){roomRect(782,catY+10,2,1,'#e8ffff');roomRect(788,catY+10,2,1,'#e8ffff')}else roomRect(782,catY+11,8,1,'#e8ffff');
  roomLine([[792,catY+14],[800,catY+11],[802,catY+5]],'#57e0ef',2);x.restore();
}

function drawRoomEdgeLife(t,error){
  /* Quatro estabilizadores contam a história: o quarto permanece preso ao mundo pela energia do PC. */
  let nodes=[[51,105,0],[886,105,1],[51,465,2],[886,465,3]],boss=enemies.find(enemy=>enemy.boss&&!enemy.dead);
  nodes.forEach(([px,py,index])=>{
    let active=error||boss,pulse=.38+.22*Math.sin(t*(active?4.2:1.6)+index*1.7),color=error?'#ff496e':index%2?'#55dfff':'#9d5ce0';
    roomPoly([[px-8,py],[px,py-8],[px+8,py],[px,py+8]],'#0c0913','#57366f');roomCircle(px,py,4,'#111827',color);
    x.globalAlpha=pulse;roomCircle(px,py,8,'',color,2);roomLine([[px,py],[px+(index%2?18:-18),py+(index<2?12:-12)]],color,1,[2,3]);x.globalAlpha=1
  });
  /* Rodapé de luz irregular, interrompido nos cantos para não parecer uma simples moldura. */
  x.globalAlpha=.28+.08*Math.sin(t*1.1);roomLine([[76,493],[249,493]],'#7e4ca7',2);roomLine([[711,493],[884,493]],'#2c7894',2);
  roomLine([[76,78],[221,78]],'#2c7894',1);roomLine([[742,78],[884,78]],'#7e4ca7',1);x.globalAlpha=1
}

function drawFurnitureLayer(t,error){
  /* Azarath e o computador são o único volume cenográfico durante o combate. */
  if(globalThis.HimikoKrakenArt?.stationDetached?.())return;
  drawStreamerStation(t,error);
}

function roomSubjectBounds(subject,kind='enemy'){
  let halfWidth=kind==='player'?72:kind==='boss'?98:kind==='robot'?74:kind==='drone'?20:Math.max(38,(subject.r||14)*2.4);
  let above=kind==='player'?76:kind==='boss'?112:kind==='robot'?88:kind==='drone'?22:Math.max(42,(subject.r||14)*2.7);
  let below=kind==='player'?42:kind==='boss'?68:kind==='robot'?34:kind==='drone'?18:Math.max(24,(subject.r||14)*1.5);
  let footOffset=kind==='player'?37:kind==='robot'?25:kind==='drone'?9:Math.max(8,(subject.r||14)*.72);
  return {left:subject.x-halfWidth,right:subject.x+halfWidth,top:subject.y-above,bottom:subject.y+below,footY:subject.y+footOffset};
}

function roomOcclusionRegions(subjects){
  let regions=[];
  for(const entry of subjects){
    if(!entry||!entry.subject||entry.subject.dead)continue;
    let bounds=roomSubjectBounds(entry.subject,entry.kind);
    for(const occluder of ROOM_OCCLUDERS){
      if(bounds.footY>occluder.depthY+1)continue;
      let left=Math.max(bounds.left,occluder.x),top=Math.max(bounds.top,occluder.y),right=Math.min(bounds.right,occluder.x+occluder.w),bottom=Math.min(bounds.bottom,occluder.y+occluder.h);
      if(right-left>0&&bottom-top>0)regions.push({x:left,y:top,w:right-left,h:bottom-top,id:occluder.id});
    }
  }
  return regions
}

function drawRoomOcclusion(subjects){
  if(state!=='play'||P.bonus||!subjects.length)return 0;
  let regions=roomOcclusionRegions(subjects);if(!regions.length)return 0;
  let t=roomTime(),error=roomIsReacting(t);x.save();x.beginPath();
  regions.forEach(region=>x.rect(region.x,region.y,region.w,region.h));x.clip();
  drawFurnitureLayer(t,error);
  x.restore();roomLife.occlusionPaintCount++;roomLife.occlusionRegions=regions.length;
  return regions.length
}

function roomDroneSubjects(){
  if(!P.drones?.length)return[];
  return P.drones.map((drone,index)=>{
    let point;
    if(typeof droneWorldPosition==='function')point=droneWorldPosition(drone,index);
    else{let angle=performance.now()/850+index*Math.PI*2/Math.max(1,P.drones.length);point={x:P.x+Math.cos(angle)*31,y:P.y+Math.sin(angle)*31}}
    return{subject:point,kind:'drone'}
  })
}

function drawWorldOcclusion(){
  let subjects=enemies.map(enemy=>({subject:enemy,kind:enemy.boss?'boss':'enemy'}));
  subjects.push(...roomDroneSubjects());if(P.robot)subjects.push({subject:P.robot,kind:'robot'});
  return drawRoomOcclusion(subjects)
}

function drawPlayerOcclusion(subject=P){return drawRoomOcclusion([{subject,kind:'player'}])}

function drawRoomContents(t,error){
  if(drawHeroPlate(t))drawHeroPlateLife(t,error);
  else{
    drawLimbo(t);
    drawFloatingRoom(t);
    drawSurfaceTexture();
    drawRoomLighting(t,error);
    drawArenaInlays(t);
    drawRoomEdgeLife(t,error);
    drawLimboIngress(t);
    drawFurnitureLayer(t,error);
  }
}
function drawLivingRoom(){
  let t=roomTime(),error=roomIsReacting(t),offset=roomPlatformOffset();
  roomLife.paintCount++;
  x.save();x.imageSmoothingEnabled=false;
  if(!offset.x&&!offset.y)drawRoomContents(t,error);
  else{
    // Fill the former island with the game's abyss; keep distant scenery fixed.
    drawLimbo(t);
    x.save();x.beginPath();x.rect(-4000,-4000,8000,8000);
    roomIslandPolygon(true).forEach(([px,py],i)=>i?x.lineTo(px,py):x.moveTo(px,py));x.closePath();x.clip('evenodd');
    drawRoomContents(t,error);x.restore();
    x.save();x.translate(offset.x,offset.y);roomContextPoly(x,roomIslandPolygon(true));x.clip();
    drawRoomContents(t,error);x.restore();
  }
  x.restore();
}

function drawCameraBackdrop(cameraFrame){
  const near=HimikoCamera.unproject({x:0,y:0},cameraFrame);
  const far=HimikoCamera.unproject({x:W,y:H},cameraFrame);
  if(near.x>=0&&near.y>=0&&far.x<=W&&far.y<=H)return;
  // The world fill is transformed with the camera. Paint the exposed viewport
  // first, in screen space, so zooming out never retains an older map frame.
  x.save();x.globalAlpha=1;x.globalCompositeOperation='source-over';
  drawLimbo(roomTime());x.restore();
}

/* O cenário entra imediatamente depois da limpeza do canvas e sempre atrás da Himiko. */
const roomSceneBaseFillRect=x.fillRect.bind(x);
x.fillRect=function(a,b,c,d){
  roomSceneBaseFillRect(a,b,c,d);
  if(a===0&&b===0&&c===W&&d===H&&this.fillStyle==='#05050b'){
    if(!globalThis.HimikoKrakenArt?.drawRoom?.(x,drawLivingRoom)&&!globalThis.HimikoHydraAnimation?.drawRoom?.(x,drawLivingRoom))drawLivingRoom();
  }
};
const roomSceneBaseStroke=x.stroke.bind(x);
x.stroke=function(){if(this.strokeStyle==='#18122b')return;roomSceneBaseStroke()};
const roomSceneBaseStrokeRect=x.strokeRect.bind(x);
x.strokeRect=function(a,b,c,d){
  /* Os contornos genéricos eram hitboxes visuais; a arte dos móveis já comunica colisão. */
  if(this.strokeStyle==='#dbcdff'||this.strokeStyle==='#453568')return;
  roomSceneBaseStrokeRect(a,b,c,d)
};

/* A física acompanha a laje: Himiko e projéteis não caminham sobre o vazio. */
const roomSceneBaseWall=wall;
wall=function(subject){
  const offset=roomPlatformOffset();subject={...subject,x:subject.x-offset.x,y:subject.y-offset.y};
  let radius=subject.r||2;
  if(subject.x-radius<ROOM_FLOOR_BOUNDS.left||subject.x+radius>ROOM_FLOOR_BOUNDS.right||subject.y-radius<ROOM_FLOOR_BOUNDS.top||subject.y+radius>ROOM_FLOOR_BOUNDS.bottom)return true;
  return roomSceneBaseWall(subject)
};

/* O monitor falha apenas quando a vida real diminui; escudos absorvidos não disparam o evento. */
const roomSceneBaseHurt=hurt;
hurt=function(damage){
  let hpBefore=P.hp,result=roomSceneBaseHurt(damage);
  if(P.hp<hpBefore)roomDamageReaction();
  return result
};

globalThis.HimikoLivingRoom={
  version:HIMIKO_ROOM_SCENE_VERSION,
  asset:'assets/room/himiko-room-foundation-clean-floor-v2.png',
  signalDamage:roomDamageReaction,
  snapshot(){
    let now=roomTime(),stationTime=roomStationTime(),stationReacting=roomStationIsReacting(stationTime);
    return {
      version:HIMIKO_ROOM_SCENE_VERSION,
      monitorMode:stationReacting?'error':'live',
      reacting:stationReacting,
      frame:streamerFrameAt(stationTime,stationReacting),
      paintCount:roomLife.paintCount,
      topology:'cyber-occult-bedroom-in-digital-limbo',
      layers:['static-void','stable-room-floor','breathing-energy-floor','floating-left-remnant','ingress-rifts','reactive-streamer','reactive-monitors'],
      noWalls:true,
      floorBounds:{left:ROOM_FLOOR_BOUNDS.left+roomPlatformOffset().x,top:ROOM_FLOOR_BOUNDS.top+roomPlatformOffset().y,right:ROOM_FLOOR_BOUNDS.right+roomPlatformOffset().x,bottom:ROOM_FLOOR_BOUNDS.bottom+roomPlatformOffset().y},
      platformOffset:roomPlatformOffset(),
      floorShape:'irregular-polygon',
      floorPolygonPoints:ROOM_FLOOR_POLYGON.length,
      activeRifts:enemies.filter(enemy=>enemy.entering&&enemy.entryTarget).length,
      textureStyle:ROOM_TEXTURE_STYLE.name,
      textureLayers:7,
      texturesReady:roomTexturesReady,
      textureAssets:{...ROOM_MATERIAL_ASSETS},
      textureLoads:roomMaterialLoads,
      materialScale:{characterHeight:72,floorFeature:[18,42],rugMotif:[6,18]},
      rugCompositing:'floor-cutout-before-fabric',
      sceneDetail:'commercial-hero-pixel-art',
      artDirection:'neon-familiar-occult-os',
      heroPlateReady:roomHeroReady(),
      heroPlate:'assets/room/himiko-room-foundation-clean-floor-v2.png',
      energyFloor:'assets/room/himiko-room-energy-floor-v1.png',
      energyFloorReady:roomEnergyFloorReady(),
      floorBreathing:{mode:'cosine-crossfade',period:8.4,opacityRange:[0,1],currentOpacity:roomLife.floorBreathOpacity,clip:'floating-island-plus-background-energy'},
      breathingEnergyRegions:['floating-island','lower-crystals-and-cables','background-wires-and-crystals'],
      crackOverlay:'none',
      crackRenderer:'disabled',
      crackPaths:0,
      voidMotion:'none',
      floorMotion:'none',
      remnantMotion:{mode:'subpixel-safe-float',x:roomLife.remnantX||0,y:roomLife.remnantY||0,amplitude:[1,2]},
      animatedProps:['breathing-energy-floor','left-remnant-float','remnant-cable-sway','streamer','dual-monitors','limbo-rifts','reactive-tech'],
      loreProps:['azarath-station','himiko-rug-emblem','floating-room-anchors'],
      station:{
        bounds:{...ROOM_STATION_BOUNDS,x:ROOM_STATION_BOUNDS.x+roomPlatformOffset().x,y:ROOM_STATION_BOUNDS.y+roomPlatformOffset().y,right:ROOM_STATION_BOUNDS.right+roomPlatformOffset().x,bottom:ROOM_STATION_BOUNDS.bottom+roomPlatformOffset().y},placement:'upper-left-blue-platform',collision:false,
        streamer:{...ROOM_STREAMER_PLACEMENT,x:ROOM_STREAMER_PLACEMENT.x+roomPlatformOffset().x,y:ROOM_STREAMER_PLACEMENT.y+roomPlatformOffset().y},layering:'painted-station-then-monitor-content-then-azarath'
      },
      collisionOutlines:false,
      perspective:'low-top-down-3-4',
      occlusionMode:'disabled-open-arena',
      occlusionPaintCount:roomLife.occlusionPaintCount,
      occlusionRegions:roomLife.occlusionRegions,
      occluders:ROOM_OCCLUDERS.map(occluder=>({...occluder})),
      furnitureColliders:ROOM_FURNITURE_COLLIDERS.map(collider=>({...collider})),
      obstacles:blocks.map(block=>({...block}))
    }
  },
  drawWorldOcclusion,
  drawPlayerOcclusion,
  drawCameraBackdrop,
  time:roomTime,
  stationReady:()=>Boolean(roomStationArt.complete&&roomStationArt.naturalWidth&&roomStreamerAtlas.complete&&roomStreamerAtlas.naturalWidth),
  stationAnchor:()=>({x:(ROOM_STATION_BOUNDS.x+ROOM_STATION_BOUNDS.right)/2+roomPlatformOffset().x,y:ROOM_STATION_BOUNDS.bottom+roomPlatformOffset().y}),
  drawStationAt(point,time){
    const anchor={x:(ROOM_STATION_BOUNDS.x+ROOM_STATION_BOUNDS.right)/2,y:ROOM_STATION_BOUNDS.bottom};x.save();x.translate(point.x-anchor.x,point.y-anchor.y);
    drawStreamerStation(time,roomStationIsReacting(time));x.restore();
  },
  occlusionRegions:subjects=>roomOcclusionRegions(subjects),
  containsFloorPoint:roomPointInFloor,
  platformOffset:roomPlatformOffset,
  floorPolygon:()=>{const o=roomPlatformOffset();return ROOM_FLOOR_POLYGON.map(([px,py])=>[px+o.x,py+o.y])},
  islandPolygon:(includeStation=false)=>{const o=roomPlatformOffset();return roomIslandPolygon(includeStation).map(([px,py])=>[px+o.x,py+o.y])},
  furnitureColliders:()=>ROOM_FURNITURE_COLLIDERS.map(collider=>({...collider}))
};
