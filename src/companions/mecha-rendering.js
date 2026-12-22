/* Ursine Artillery: drones e mecha invulneráveis, sem estados de dano ou morte. */
(() => {
 'use strict';
 const VERSION='1.2.0',ROOT='assets/companions/ursine-artillery/';
 const asset=(name,config)=>{let image=new Image();image.src=ROOT+name+'?v='+VERSION;return{image,...config}};
 const assets=Object.freeze({
  drone:asset('ursine_drone_hover_shoot.png',{cellW:256,cellH:256,cols:4,frames:8,pivotX:128,pivotY:128,density:4}),
  walk:asset('ursine_mecha_walk.png',{cellW:448,cellH:416,cols:4,frames:8,pivotX:224,pivotY:376,density:4}),
  shoot:asset('ursine_mecha_shoot.png',{cellW:544,cellH:416,cols:4,frames:8,pivotX:272,pivotY:376,density:4}),
  magic:asset('ursine_mecha_magic.png',{cellW:576,cellH:480,cols:4,frames:8,pivotX:288,pivotY:432,density:4})
 });
 const ready=()=>Object.values(assets).every(entry=>entry.image.complete&&entry.image.naturalWidth);
 const clampFrame=(frame,count)=>Math.max(0,Math.min(count-1,Math.floor(frame)));
 function drawFrame(entry,frame,worldX,worldY,flip=1){
  frame=clampFrame(frame,entry.frames);let col=frame%entry.cols,row=Math.floor(frame/entry.cols),scale=entry.density;
  x.save();x.translate(worldX,worldY);x.scale(flip,1);x.drawImage(entry.image,col*entry.cellW,row*entry.cellH,entry.cellW,entry.cellH,-entry.pivotX/scale,-entry.pivotY/scale,entry.cellW/scale,entry.cellH/scale);x.restore()
 }
 function dronePoint(drone,index){
  if(typeof droneWorldPosition==='function')return droneWorldPosition(drone,index);
  let count=Math.max(1,P.drones.length),angle=performance.now()/850+index*Math.PI*2/count;return{x:P.x+Math.cos(angle)*31,y:P.y+Math.sin(angle)*31}
 }
 function droneFrame(drone,index){
  if(drone.shotAnim>0){let duration=drone.shotAnimDuration||.36,progress=Math.max(0,Math.min(.999,1-drone.shotAnim/duration));return 4+Math.floor(progress*4)}
  return Math.floor(performance.now()/135+index)%4
 }
 function drawDrones(){
  if(P.bonus||state==='bonusResult')return true;
  if(!ready())return false;x.save();x.imageSmoothingEnabled=false;
  P.drones.forEach((drone,index)=>{let point=dronePoint(drone,index),frame=droneFrame(drone,index);x.globalAlpha=.3;x.fillStyle='#07101d';x.beginPath();x.ellipse(point.x,point.y+8,9,3,0,0,Math.PI*2);x.fill();x.globalAlpha=1;drawFrame(assets.drone,frame,point.x,point.y,1)});
  x.restore();return true
 }
 function robotState(robot){
  if(robot.magicAnim>0)return{key:'magic',frame:(1-robot.magicAnim/1.15)*8};
  if(robot.shotAnim>0)return{key:'shoot',frame:(1-robot.shotAnim/(robot.shotAnimDuration||.48))*8};
  if(robot.moving)return{key:'walk',frame:(robot.animClock||0)/.105%8};
  return{key:'walk',frame:0}
 }
 function drawRobot(){
  if(P.bonus||state==='bonusResult')return true;
  let robot=P.robot;if(!robot||!ready())return false;let pose=robotState(robot),entry=assets[pose.key];
  x.save();x.globalAlpha=.38;x.fillStyle='#050914';x.beginPath();x.ellipse(robot.x,robot.y+20,25,8,0,0,Math.PI*2);x.fill();x.restore();
  drawFrame(entry,pose.frame,robot.x,robot.y+20,robot.facing||1);return true
 }
 const previousDraw=draw;
 draw=function(){previousDraw();drawRobot()};
 globalThis.UrsineCompanionArt=Object.freeze({
  version:VERSION,states:Object.freeze(['hover','walk','shoot','magic']),invulnerable:true,
  ready,drawDrones,drawRobot,
  config:()=>Object.fromEntries(Object.entries(assets).map(([key,value])=>[key,{cellW:value.cellW,cellH:value.cellH,cols:value.cols,frames:value.frames,pivotX:value.pivotX,pivotY:value.pivotY,density:value.density}])),
  snapshot:()=>P.robot?{state:robotState(P.robot).key,moving:!!P.robot.moving,shotAnim:P.robot.shotAnim||0,magicAnim:P.robot.magicAnim||0}:null
 })
})();
