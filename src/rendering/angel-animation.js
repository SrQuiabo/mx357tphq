/* Initial authored animation library; driven by a caller's combat/preview clock. */
(()=>{'use strict';
const sequences={
 'grace-hover':[.2,.2,.2,.2,.2,.2],
 'grace-command':[.38,.32,.4,.12,.24,.4],
 'sovereign-combo':[.35,.3,.15,.35,.14,.48],
 'sovereign-dive':[.45,.35,.9,.22,.35,.65],
 'berserk-run':[.12,.1,.1,.1,.12,.12],
 'berserk-maul':[.3,.24,.13,.23,.16,.42]
};
function pose(action,time,loop=true){const durations=sequences[action];if(!durations)return null;const total=durations.reduce((a,b)=>a+b,0);let age=loop?((time%total)+total)%total:Math.max(0,Math.min(time,total-.00001)),frame=0;while(frame<5&&age>=durations[frame])age-=durations[frame++];return{frame,progress:age/durations[frame],total}}
function draw(c,image,frame,x,y,size=360,facing=1){if(!image?.complete||image.naturalWidth!==960)return false;c.save();c.translate(x,y);c.scale(facing,1);c.drawImage(image,frame%3*320,Math.floor(frame/3)*320,320,320,-size/2,-size*308/320,size,size);c.restore();return true}
globalThis.HimikoAngelAnimation=Object.freeze({sequences,pose,draw});
})();
