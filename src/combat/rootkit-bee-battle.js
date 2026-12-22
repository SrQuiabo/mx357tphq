/* Final form owns its clocks and collision paths. Shared HP and player damage stay authoritative. */
(()=>{'use strict';
 const records=new WeakMap(),K=RootkitBeeKit,D=RootkitFinalStrike,E=RootkitEmergenceModel,m=HimikoRootkitBeeData;
 const deck=['claw','hunt','wings','circuit'],introSeconds=6.4,recoverySeconds=1.25;
 const soundCues={emergence:[[3.09,'thunder']],claw:[[1.3,'claw']],hunt:[[1.1,'power'],[2.05,'claw']],wings:[[1,'wings']],circuit:[[2.75,'power']],sky:[[.65,'wings'],[4.35,'claw'],[6.26,'claw'],[9.03,'thunder'],[9.4,'dizzy']]};
 const active=e=>records.has(e)&&!e.dead;
 const feet=()=>globalThis.HimikoPlayerHitbox?.feet?.()||[{x:P.x,y:P.y+31.5,r:5}];
 const target=()=>{const f=feet();return[f.reduce((n,p)=>n+p.x,0)/f.length,f.reduce((n,p)=>n+p.y,0)/f.length];};
 const world=(p,b)=>[p[0]+b.offset[0],p[1]+b.offset[1]];
 function hurtOnce(e,b,key,hit){if(b.hits.has(key)||!hit||P.dashGhost||P.inv>0)return; b.hits.add(key);if(typeof withFeedbackDamageContext==='function')withFeedbackDamageContext({kind:'impact',actor:e},()=>hurt(e.shot*.8));else hurt(e.shot*.8);}
 function start(e,origin){records.set(e,{mode:'emergence',age:0,index:0,cycles:0,finalMode:false,finalPending:false,offset:[origin.x-480,origin.floorY-350],origin,plan:null,hits:new Set(),emitted:new Set(),lastPoint:null});e.rootkitBee=true;e.identityStage=3;e.hp=e.max;e.r=29;e.navAgent=false;e.tele=e.identityCharge=0;notice='RAINHA ROOTKIT · SOBRECARGA';}
 function closest(point,a,z){const dx=z[0]-a[0],dy=z[1]-a[1],u=Math.max(0,Math.min(1,((point[0]-a[0])*dx+(point[1]-a[1])*dy)/(dx*dx+dy*dy)));return[a[0]+dx*u,a[1]+dy*u];}
 function aimedHunt(aim){let best=null;for(let i=0;i<96;i++){const plan=K.createHunt(),points=plan.lanes.map(l=>closest(aim,l.a,l.b)),p=points.reduce((a,b)=>Math.hypot(a[0]-aim[0],a[1]-aim[1])<Math.hypot(b[0]-aim[0],b[1]-aim[1])?a:b),offset=aim.map((v,j)=>v-p[j]),distance=Math.hypot(...offset),safe=plan.safePoint.map((v,j)=>v+offset[j]);if(!best||distance<best.distance)best={plan,offset,distance};if(distance<45&&(!globalThis.HimikoPlayerHitbox||HimikoPlayerHitbox.circleInsideFloor(...safe,15)))return{plan,offset};}return best;}
 function begin(e,b){const previous=pose(e);b.entryWorld=world(appendages(previous).position,b);b.mode=b.finalMode?'sky':deck[b.index%deck.length];b.age=0;b.aim=target();b.plan=null;b.hits=new Set();b.emitted=new Set();b.volleyAim=new Map();b.lastPoint=null;b.passLocks=new Set();b.offset=[b.aim[0]-480,b.aim[1]-350];if(b.mode==='hunt'){const hunt=aimedHunt(b.aim);b.plan=hunt.plan;b.offset=hunt.offset;}if(b.mode==='wings')b.offset[0]=Math.max(155,Math.min(805,b.aim[0]+(Math.random()<.5?-95:95)))-520;if(b.mode==='circuit')b.offset=[b.aim[0]-475,b.aim[1]-352.5];if(b.mode==='sky')b.offset=[0,b.aim[1]-350];b.aimLocked=b.mode!=='sky';e.attack='rootkitBee:'+b.mode;e.attackLabel=b.mode==='sky'?'FERRÃO CELESTE':K.attacks.find(a=>a.id===b.mode).name.toUpperCase();globalThis.HimikoBossResolve?.attack?.(e);}
 function pose(e){const b=records.get(e);if(!b)return null;let q;
  if(b.mode==='emergence'){
   const p=E.pose(b.age),startY=b.origin.bodyY-b.offset[1]+9;q={...K.state('claw',0),...p,time:b.age,root:[480+(p.x-800)*.58+39*(1-E.ease(b.age/2.7)),startY+(p.y-190)*(195-startY)/305],floor:[480,350],poses:Object.fromEntries(p.weights.map((w,i)=>['emergence-'+i,w])),rotation:p.rotation,weights:p.weights,wingHz:p.wingHz,wingSpread:p.wingSpread,hairVolume:p.hairVolume,velocity:[0,p.fall*.58],speed:0,visible:p.visible>0,emergence:true,stage:p.stage};
  }else if(b.mode==='sky')q=D.state(b.age,m);
  else if(b.mode==='recover'){
   const u=E.ease(b.age/recoverySeconds);
   if(b.age<.65){q=D.state(D.duration-.03,m);q.strikePoint=[D.rules.target[0],D.rules.target[1]-80*E.ease(b.age/.65)];q.dizzy=false;q.wingHz=40;q.wingMotion={phase:b.age*80*Math.PI,amplitude:.44,flatten:.3,trails:[[.01,.1],[0,.86]]};q.stage='Soltura do ferrão';}
   else{q=K.state('claw',0);q.time=b.age;q.poses={hover:1};q.floor=D.rules.target.slice();q.root=[q.floor[0],q.floor[1]-110-45];q.rotation=0;q.stage='Retorno ao voo';}
   q.recovering=true;q.visible=true;q.vulnerable=false;q.burst=.4*(1-u);
  }else{q=K.state(b.mode,b.age,b.plan||K.hunt);if(q.poses.idle){q.poses.hover=q.poses.idle;delete q.poses.idle;}q.visible=true;}
  if(b.mode==='claw'&&b.age>=.6&&b.age<1.68){const r=K.appendages(q,m),hand=hitPoint(q,r),weight=b.age<1.3?E.ease((b.age-.6)/.7):1-E.ease((b.age-1.46)/.22);q.root=q.root.map((v,i)=>v+(q.floor[i]-hand[i])*weight);}
  q.beeMode=b.mode;q.beeAge=b.age;q.offset=b.offset.slice();q.player=target();q.shellPose=b.origin.shellPose;q.shellCables=b.origin.cables;q.vulnerable=b.mode!=='emergence'&&(!b.finalMode||(b.mode==='sky'&&b.age>=D.rules.impact+D.rules.settle&&b.age<D.duration));
  if(b.entryWorld&&b.age<.45&&b.mode!=='emergence'&&b.mode!=='recover'){const u=E.ease(b.age/.45);q.root=q.root.map((v,i)=>(b.entryWorld[i]-b.offset[i])*(1-u)+v*u);}
  if(q.lightning)q.lightning=q.lightning.filter(bolt=>K.insideFloor(bolt.at.map((v,i)=>v+q.offset[i]),m.world.floorPolygon));q.maskClosure??=0;return q;
 }
 function bodyPoint(f,u,v,q){if(!q.emergence)return D.bodyPoint(f,u,v,q);const sx=u*f.width,sy=v*f.height,dx=(sx-f.chest[0])/f.chestRadius[0],dy=(sy-f.chest[1])/f.chestRadius[1],w=Math.exp(-2*(dx*dx+dy*dy));let px=sx+(sx-f.chest[0])*.008*Math.sin(q.time*2)*w,py=sy-4*Math.sin(q.time*2)*w;for(const limb of f.motion||[]){if(sx<limb.box[0]||sy<limb.box[1]||sx>limb.box[2]||sy>limb.box[3])continue;const weight=E.ease((sy-limb.box[1])/Math.max(1,limb.box[3]-limb.box[1])),p=E.rotate(sx-limb.pivot[0],sy-limb.pivot[1],limb.angle*Math.sin(q.time*1.5+limb.phase)*weight);px+=p[0]-(sx-limb.pivot[0]);py+=p[1]-(sy-limb.pivot[1]);}return[(px-f.root[0])*f.scale,(py-f.root[1])*f.scale];}
 function appendages(q){if(q.emergence){const anchors={};for(const name of Object.keys(m.frames.hover.anchors)){anchors[name]=[0,0];for(const[id,weight]of Object.entries(q.poses)){const f=m.frames[id],a=f.anchors[name],p=bodyPoint(f,a[0]/f.width,a[1]/f.height,q);anchors[name][0]+=p[0]*weight;anchors[name][1]+=p[1]*weight;}}return{...E.exteriors(q,anchors,m.parts),anchors,position:q.root.slice()};}return q.finalStrike?D.appendages(q,m):q.rush?RootkitSkyRush.appendages(q,m):K.appendages(q,m);}
 function hitPoint(q,r,which=1){const f=m.frames[Object.keys(q.poses).find(id=>q.poses[id]>.5)||Object.keys(q.poses)[0]],p=f.arms?.[which]?.hand||f.chest;return E.rotate(...bodyPoint(f,p[0]/f.width,p[1]/f.height,q),q.rotation).map((v,i)=>r.position[i]+v*K.scale);}
 function segmentHit(a,z,width){const dx=z[0]-a[0],dy=z[1]-a[1],length=dx*dx+dy*dy;return feet().some(p=>{const u=length?Math.max(0,Math.min(1,((p.x-a[0])*dx+(p.y-a[1])*dy)/length)):0;return Math.hypot(p.x-a[0]-u*dx,p.y-a[1]-u*dy)<width+p.r;});}
 function collide(e,b,q,before){
  const r=appendages(q),at=p=>world(p,b);
  if(b.mode==='sky'){
   for(const pass of D.passes)if(b.age>=pass.warningAt&&!b.passLocks.has(pass.id)){const aim=target(),u=(aim[0]-pass.a[0])/(pass.b[0]-pass.a[0]),y=pass.a[1]+(pass.b[1]-pass.a[1])*u;b.offset=[0,aim[1]-y];b.passLocks.add(pass.id);}
   if(!b.aimLocked&&b.age>=D.rules.warningAt){const aim=target();b.offset=aim.map((v,i)=>v-D.rules.target[i]);b.aimLocked=true;}
   for(const pass of D.passes)if(b.age>=pass.start&&before<pass.end){const a=at(RootkitSkyRush.sample(pass,Math.max(before,pass.start)).point),z=at(RootkitSkyRush.sample(pass,Math.min(b.age,pass.end)).point);hurtOnce(e,b,pass.id,segmentHit(a,z,15));}
   for(const bolt of q.lightning||[])if(bolt.danger)hurtOnce(e,b,bolt.id,feet().some(p=>Math.hypot(p.x-at(bolt.at)[0],p.y-at(bolt.at)[1])<bolt.radius+p.r));
   if(b.age>=D.rules.impact&&before<D.rules.impact){globalThis.HimikoSoundDesign?.play?.('impact.explosion',0,{x:at(D.rules.target)[0],y:at(D.rules.target)[1]});if(globalThis.HimikoSettings?.get?.().screenShake!==false)screenShake=Math.max(screenShake,5);}
   const lo=Math.max(before,D.rules.impact),hi=Math.min(b.age,D.rules.impact+D.rules.waveLife);
   if(hi>=lo){const radius=t=>16+D.rules.waveSpeed*(t-D.rules.impact);hurtOnce(e,b,'ground-wave',feet().some(p=>{const v=[p.x-b.offset[0],p.y-b.offset[1]],d=Math.hypot(v[0]-D.rules.target[0],(v[1]-D.rules.target[1])/.43);return d>=radius(lo)-D.rules.waveWidth-p.r&&d<=radius(hi)+D.rules.waveWidth+p.r;}));}
   if(b.age>=D.rules.impact&&before<D.rules.impact+.05)hurtOnce(e,b,'impact',segmentHit(at(D.rules.target),at(D.rules.target),32));
  }else if(b.mode==='hunt'){
   for(const lane of b.plan.lanes)if(b.age>=lane.start&&before<lane.end){const a=K.huntSample(Math.max(before,lane.start),b.plan),z=K.huntSample(Math.min(b.age,lane.end),b.plan);hurtOnce(e,b,'hunt-'+lane.laneIndex,segmentHit(at(a.point),at(z.point),b.plan.halfWidth));}
  }else if(b.mode==='claw'){
   const point=at(hitPoint(q,r));if(b.age>=1.3&&before<1.46)hurtOnce(e,b,'claw',segmentHit(b.lastPoint||point,point,20));b.lastPoint=point;
  }else if(b.mode==='wings'){
   for(const shot of q.shots)if(!b.emitted.has(shot.id)){b.emitted.add(shot.id);const p=K.projectile(shot,m),origin=world(p.origin,b);if(!b.volleyAim.has(shot.volley))b.volleyAim.set(shot.volley,target());const aim=b.volleyAim.get(shot.volley),angle=Math.atan2(aim[1]-origin[1],aim[0]-origin[0])+(shot.index-4)*.18+(shot.volley-1)*.045;bossProjectile(e,...origin,angle,shot.speed,e.shot*.6,4.5,'#ffd78e',e.pierce,0);enemyBullets.at(-1).rootkitBeeOwner=e;}
  }else if(b.mode==='circuit'&&b.age>=2.75&&before<2.95){const nodes=q.nodes.map(p=>at(p.at));if(nodes.length===2)hurtOnce(e,b,'circuit',segmentHit(nodes[0],nodes[1],12));}
 }
 function update(e,dt){const b=records.get(e);if(!b||e.dead||e.rootkitDying||paused||P.freeze>0||dt<=0)return;e.hit=Math.max(0,(e.hit||0)-dt);e.touch=Math.max(0,(e.touch||0)-dt);if(!globalThis.HimikoRootkitBeeArt?.ready())return;
  if(b.mode!=='emergence'&&!b.finalMode&&(b.finalPending||e.hp<=e.max*.3+1e-8)){b.finalMode=true;enemyBullets=enemyBullets.filter(shot=>shot.rootkitBeeOwner!==e);begin(e,b);notice='RAINHA ROOTKIT · FERRÃO CELESTE';}
  let left=Math.min(.1,dt);while(left>1e-9){const step=Math.min(left,1/120),before=b.age;b.age+=step;left-=step;
   for(const [at,id]of soundCues[b.mode]||[])if(before<at&&b.age>=at)globalThis.HimikoSoundDesign?.play?.('rootkit.'+id,0,{x:e.x,y:e.y});
   if(b.mode==='emergence'){P.inv=Math.max(P.inv,.2);if(before<3.09&&b.age>=3.09){globalThis.HimikoSoundDesign?.play?.('boss.special',0,{x:e.x,y:e.y,action:'rootkitBeeEmergence'});if(globalThis.HimikoSettings?.get?.().screenShake!==false)screenShake=Math.max(screenShake,9);}if(b.age>=introSeconds){notice='';begin(e,b);}}
   else if(b.mode==='recover'){if(b.age>=recoverySeconds){b.cycles++;b.index++;begin(e,b);}}
   else{collide(e,b,pose(e),before);const duration=b.mode==='sky'?D.duration:K.attacks.find(a=>a.id===b.mode).duration;if(b.age>=duration){if(b.mode==='sky'){b.mode='recover';b.age=0;}else{b.index++;begin(e,b);}}}
  }
  const q=pose(e),r=appendages(q),f=m.frames[Object.keys(q.poses).find(id=>q.poses[id]>.5)||Object.keys(q.poses)[0]],p=E.rotate(...bodyPoint(f,...f.chest.map((v,i)=>v/[f.width,f.height][i]),q),q.rotation);e.x=r.position[0]+p[0]*K.scale+b.offset[0];e.y=r.position[1]+p[1]*K.scale+b.offset[1];e.r=29;e.navAgent=false;e.tele=e.identityCharge=0;
  if(q.shake&&globalThis.HimikoSettings?.get?.().screenShake!==false)screenShake=Math.max(screenShake,Array.isArray(q.shake)?Math.hypot(...q.shake):q.shake);
 }
 function cancel(e){records.delete(e);enemyBullets=enemyBullets.filter(b=>b.rootkitBeeOwner!==e);}
 function limitDamage(e,value,current){const b=records.get(e);if(!b||e.rootkitDying||b.mode==='emergence'||b.finalMode||!(value<current))return value;if(value<=e.max*.3){b.finalPending=true;return Math.max(value,Math.min(current,e.max*.3));}return value;}
 globalThis.HimikoRootkitBeeBattle=Object.freeze({start,update,cancel,pose,appendages,bodyPoint,active,limitDamage,ready:()=>!!globalThis.HimikoRootkitBeeArt?.ready(),invulnerable:e=>active(e)&&!e.rootkitDying&&!pose(e).vulnerable,presenting:e=>active(e)&&records.get(e).mode==='emergence',snapshot:e=>{const b=records.get(e);return b?{mode:b.mode,age:b.age,index:b.index,cycles:b.cycles,finalMode:b.finalMode,finalPending:b.finalPending,vulnerable:pose(e).vulnerable,offset:b.offset.slice(),aim:b.aim?.slice(),aimLocked:b.aimLocked}:null},deck,introSeconds,recoverySeconds});
})();
