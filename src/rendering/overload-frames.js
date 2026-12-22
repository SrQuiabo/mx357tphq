/* Each phase has its own authored drawings. Frames are tied to combat events and distance walked. */
(()=>{'use strict';
const root='assets/bosses/overload/frames-v2/',phases=['','stone','fire','lava'],actions=['walk','stomp','punch','slab'],atlases={};
for(let stage=1;stage<=3;stage++)for(const action of actions){const im=new Image();im.src=root+phases[stage]+'/'+action+'.png';atlases[stage+'-'+action]=im;}
const collapse=new Image();collapse.src=root+'lava/collapse.png';
const ready=stage=>actions.every(a=>atlases[stage+'-'+a].complete&&atlases[stage+'-'+a].naturalWidth===768)&&(stage!==3||(collapse.complete&&collapse.naturalWidth===768));
function pose(m){const a=m.attack;if(!a)return m.moving?{action:'walk',frame:Math.floor((m.walkDistance||0)/9)%6}:{action:'stomp',frame:0};
 if(!a.released){const t=Math.min(.999,a.age/a.warning);return{action:a.kind,frame:Math.floor(t*3)};}
 const elapsed=Math.max(0,a.age-a.warning);if(a.kind==='punch')return{action:'punch',frame:m.arms.length?(elapsed<.22?3:4):5};
 return{action:a.kind,frame:elapsed<.22?3:elapsed<.7?4:5};
}
function draw(c,m,stage,alpha=1){if(!ready(stage))return false;const p=pose(m),im=atlases[stage+'-'+p.action];c.save();c.globalAlpha*=alpha;c.translate(m.x,m.y+15);c.scale(m.facing||1,1);c.drawImage(im,p.frame%3*256,Math.floor(p.frame/3)*256,256,256,-145,-290,290,290);c.restore();return true;}
function socket(m,side){const a=m.attack;if(a?.kind!=='punch'||!a.released)return null;const launch=a.age-a.warning<.22,points=launch?[[.36,.44],[.72,.355]]:[[.46,.49],[.78,.44]],point=points[side===-1?0:1];return{x:m.x+(point[0]-.5)*290*(m.facing||1),y:m.y+15-290+point[1]*290};}
function drawCollapse(c,m,age){if(!collapse.complete||collapse.naturalWidth!==768)return false;const frame=Math.min(5,Math.floor(age/.22));c.save();c.globalAlpha*=Math.max(0,Math.min(1,3-age));c.translate(m.x,m.y+15);c.scale(m.facing||1,1);c.drawImage(collapse,frame%3*256,Math.floor(frame/3)*256,256,256,-145,-290,290,290);c.restore();return true;}
globalThis.HimikoOverloadFrames=Object.freeze({ready,pose,draw,drawCollapse,socket,phases});
})();
