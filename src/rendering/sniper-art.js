/* O Sniper reutiliza a base leve do Duelista, mas com visor e rifle de longo alcance. */
const sniperAtlasDraw=drawDetailedVirus;
drawDetailedVirus=function(e){if(e.type==='sniper'){if(!virusAtlasReady(virusAtlasArt))return;let sw=virusAtlasArt.naturalWidth/2,sh=virusAtlasArt.naturalHeight/2,size=76;drawAtlasSprite(virusAtlasArt,0,sh,sw,sh,e.x-size/2,e.y-size/2,size,size,e);return}sniperAtlasDraw(e)};
document.querySelector('.key').innerHTML=document.querySelector('.key').innerHTML.replace('A ASSASSINO','A ASSASSINO · N SNIPER');
