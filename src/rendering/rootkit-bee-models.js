/* Runtime snapshot of approved animation math. No development page is loaded. */

/* Source: docs/art/previews/rootkit-bee-v14-emergence/model.js */
/* Art study only. One whole painted body per pose; exterior roots follow it. */
(function(root){
 'use strict';
 const duration=11.8,clamp=v=>Math.max(0,Math.min(1,v));
 const ease=v=>{v=clamp(v);return v*v*v*(v*(v*6-15)+10);};
 function pose(time){
  const t=Math.max(0,Math.min(duration,time)),a=ease((t-2.94)/.17),b=ease((t-4.62)/.26),descent=ease((t-.60)/2.08),burst=Math.exp(-Math.pow((t-3.12)/.105,2));
  const release=t-3.09,shock=release>=0&&release<1.1?Math.exp(-release*3.1)*(1-ease(release/1.1)):0;
  const idle=ease((t-4.88)/.55),rise=20*Math.sin(Math.PI*clamp((t-2.94)/1.94));
  return{time:t,weights:[1-a,a*(1-b),a*b],visible:ease((t-.45)/.38),
   x:800+idle*6*Math.sin(t*1.25),y:190+305*descent-rise+idle*4*Math.sin(t*1.65),
   fall:305*30*Math.pow(clamp((t-.60)/2.08),2)*Math.pow(1-clamp((t-.60)/2.08),2)/2.08,
   rotation:-(Math.PI/2)*(1-ease((t-.58)/1.65))-(1-a)*.05+.025*Math.sin(t*1.4)*idle,burst,opening:ease((t-.27)/1.03),shellAlpha:1-ease((t-1.42)/.70),
   wingHz:2+18*ease((t-2.75)/.45),wingSpread:.42+.58*ease((t-2.89)/.32),hairVolume:.67+.33*ease((t-2.93)/.45),
   charge:ease((t-2.48)/.53)*(1-ease((t-3.05)/.09)),release,shock,
   shake:[shock*15*(.68*Math.sin(release*137)+.32*Math.sin(release*223)),shock*11*(.65*Math.sin(release*167)+.35*Math.sin(release*97))],
   motion:Math.sin(t*2.1),idle,stage:t<.6?'Ruptura do casulo':t<2.94?'Descida encolhida':t<4.88?'Alongamento e descarga':'Voo em repouso'};
 }
 function rotate(x,y,angle){const c=Math.cos(angle),s=Math.sin(angle);return[x*c-y*s,x*s+y*c];}
 function spritePoint(part,u,v){
  let x=(u-part.pivot[0])*part.width,y=(v-part.pivot[1])*part.height;
  const f=clamp(Math.hypot(u-part.pivot[0],v-part.pivot[1])/.92);
  if(part.hair){
   // One painted surface. Pin the crown/scalp zone; progressively free the sides and tips.
   const free=ease((f-.12)/.72),wave=Math.sin(part.time*2.1+v*3.4+.4)*.7+Math.sin(part.time*3.15+v*5.1+u*2.4)*.3;
   x+=free*part.sway*wave+free*(u-part.pivot[0])*(part.flare||0);
   y-=free*part.drag; y+=free*2.4*Math.sin(part.time*1.7+u*4+v*2);
  }
  if(part.antenna){x+=part.sway*f*f*Math.sin(part.time*3.2+v*2+part.phase);}
  if(part.cable){x+=part.sway*Math.sin(Math.PI*v);}
  const p=rotate(x,y,part.angle||0);return[p[0]+part.x,p[1]+part.y];
 }
 const actorSize=1024;
 function exteriors(q,anchors,parts){
  const spec=(name,point,width,pivot,angle=0,extras={})=>({name,x:point[0],y:point[1],width,height:width*parts[name].height/parts[name].width,pivot,angle,...extras});
  const {scalp,wingL,wingR,abdomen:abd,antennaL:antL,antennaR:antR}=anchors;
  const hair=spec('hairComplete',scalp,320*q.hairVolume,[.50,.12],0,{hair:true,time:q.time,sway:8+q.burst*12,drag:Math.min(14,q.fall*.065),flare:q.burst*20});
  const abdomen=spec('abdomen',abd,112,[.90,.13],.06+.18*q.weights[0]+.035*Math.sin(q.time*1.8));
  const tip=spritePoint(abdomen,.12,.91);
  const solid=[abdomen,spec('stinger',tip,61,[.84,.13],abdomen.angle-.03),spec('cable',[abd[0]-1,abd[1]-8],32,[.86,.10],0,{cable:true,sway:1.5*Math.sin(q.time*2)}),
   spec('antennaL',antL,72,[.88,.92],-.08-.15*q.weights[0],{antenna:true,time:q.time,sway:1.7,phase:0}),
   spec('antennaR',antR,72,[.13,.93],.08+.12*q.weights[0],{antenna:true,time:q.time,sway:1.7,phase:1.2})];
  const wings=[];
  const beat=q.wingMotion;
  for(const[name,point,width,pivot,side,base]of[['wingLL',wingL,155,[.89,.19],1,.11],['wingRL',wingR,155,[.10,.19],-1,-.11],['wingLU',wingL,218,[.91,.16],1,-.08],['wingRU',wingR,218,[.08,.16],-1,.08]]){
   for(const[offset,alpha]of beat?.trails||(q.wingHz>9?[[.008,.10],[.016,.075],[0,.86]]:[[0,.86]])){
    const phase=(beat?beat.phase-offset*Math.PI*2*q.wingHz:(q.time-offset)*Math.PI*2*q.wingHz)+(name.endsWith('L')?.75:0),angle=base+side*((beat?.amplitude??.23)*Math.sin(phase)+.4*(1-q.wingSpread)),p=spec(name,point,width*q.wingSpread,pivot,angle);
    const flatten=beat?.flatten??.22;p.height*=1-flatten+flatten*Math.cos(phase);p.alpha=alpha;wings.push(p);
   }
  }
  return{hair,wings,solid};
 }
 const api={duration,actorSize,clamp,ease,pose,rotate,spritePoint,exteriors};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.RootkitEmergenceModel=api;
})(globalThis);


/* Source: docs/art/previews/rootkit-bee-v15-attack-kit/model.js */
(function(root){
 'use strict';
 const E=typeof module!=='undefined'?require('../rootkit-bee-v14-emergence/model.js'):RootkitEmergenceModel;
 const {ease,clamp,rotate}=E,lerp=(a,b,t)=>a+(b-a)*t,mix=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)];
 const scale=.58,actorSize=1024;
 const huntRules=Object.freeze({parallelGap:90,crossingGap:48,safeClearance:32,maxAttempts:256});
 function huntSpacing(path){
  const lanes=path.filter((p,i)=>i%2===0).map((a,i)=>({a,b:path[i*2+1]})),crossings=[],cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
  for(let i=0;i<lanes.length;i++)for(let j=i+1;j<lanes.length;j++){
   const a=lanes[i],b=lanes[j],r=[a.b[0]-a.a[0],a.b[1]-a.a[1]],s=[b.b[0]-b.a[0],b.b[1]-b.a[1]],den=cross(r,s);if(Math.abs(den)<1e-8)continue;
   const d=[b.a[0]-a.a[0],b.a[1]-a.a[1]],u=cross(d,s)/den,v=cross(d,r)/den,p=[a.a[0]+r[0]*u,a.a[1]+r[1]*u];
   if(u>=0&&u<=1&&v>=0&&v<=1&&p[0]>37&&p[0]<924&&p[1]>45&&p[1]<474)crossings.push(p);
  }
  let crossingGap=Infinity;for(let i=0;i<crossings.length;i++)for(let j=i+1;j<crossings.length;j++)crossingGap=Math.min(crossingGap,Math.hypot(crossings[i][0]-crossings[j][0],crossings[i][1]-crossings[j][1]));
  return{parallelGap:Math.abs(path[0][1]-path[4][1]),crossingGap,crossings:crossings.length};
 }
 function huntSafePoint(path){
  const lanes=path.filter((p,i)=>i%2===0).map((a,i)=>({a,b:path[i*2+1]}));let best=null,bestScore=-Infinity;
  // This inset rectangle is inside the actual room floor. Reserve a pocket
  // wider than Himiko, rather than selecting a point in an isolated thin gap.
  for(let y=225;y<=405;y+=30)for(let x=180;x<=780;x+=30){const p=[x,y],clearance=Math.min(...lanes.map(s=>segmentDistance(p,s.a,s.b)))-5,score=Math.min(70,clearance)-Math.hypot(x-375,y-420)*.08;if(clearance>=huntRules.safeClearance&&score>bestScore){best=p;bestScore=score;}}
  return best;
 }
 function createHunt(seed=(Math.random()*4294967296)>>>0){
  seed=seed>>>0;let n=seed,attempts=0,path,safePoint,spacing;
  const random=()=>{n=(n+0x6d2b79f5)>>>0;let v=n;v=Math.imul(v^(v>>>15),v|1);v^=v+Math.imul(v^(v>>>7),v|61);return((v^(v>>>14))>>>0)/4294967296;},range=(a,b)=>lerp(a,b,random());
  for(;attempts<huntRules.maxAttempts;attempts++){
   const lower=range(345,385),upper=range(220,255),vertical=range(530,770);
   const candidate=[[range(210,280),lower],[1110,lower],[1110,range(70,190)],[-150,range(540,690)],[-150,upper],[1110,upper],[1110,range(430,550)],[range(80,420),-150],[vertical,-150],[vertical,range(365,405)]],gaps=huntSpacing(candidate);
   if(gaps.parallelGap<huntRules.parallelGap||gaps.crossingGap<huntRules.crossingGap)continue;
   const pocket=huntSafePoint(candidate);if(!pocket)continue;path=candidate;safePoint=pocket;spacing=gaps;break;
  }
  const fallback=!path;
  if(fallback){path=[[220,380],[1110,380],[1110,190],[-150,595],[-150,230],[1110,230],[1110,550],[365,-150],[690,-150],[690,375]];safePoint=huntSafePoint(path);spacing=huntSpacing(path);}
  return buildHunt(path,seed,safePoint,spacing,Math.min(attempts+1,huntRules.maxAttempts),fallback);
 }
 function curvePoint(s,u){if(s.kind==='line')return mix(s.a,s.b,u);const v=1-u;return[0,1].map(i=>v*v*v*s.a[i]+3*v*v*u*s.c1[i]+3*v*u*u*s.c2[i]+u*u*u*s.b[i]);}
 function curveTangent(s,u){if(s.kind==='line')return[s.b[0]-s.a[0],s.b[1]-s.a[1]];const v=1-u;return[0,1].map(i=>3*v*v*(s.c1[i]-s.a[i])+6*v*u*(s.c2[i]-s.c1[i])+3*u*u*(s.b[i]-s.c2[i]));}
 function buildHunt(path,seed,safePoint,spacing,attempts,fallback){
 const huntPath=path.map(p=>Object.freeze(p)),huntParts=huntPath.slice(1).map((b,i)=>{
  const a=huntPath[i],s={index:i,a,b,kind:i%2?'curve':'line',laneIndex:Math.floor(i/2)};
  if(s.kind==='curve'){
   const before=[a[0]-huntPath[i-1][0],a[1]-huntPath[i-1][1]],after=[huntPath[i+2][0]-b[0],huntPath[i+2][1]-b[1]],reach=340;
   s.c1=Object.freeze(a.map((n,j)=>n+before[j]/Math.hypot(...before)*reach));s.c2=Object.freeze(b.map((n,j)=>n-after[j]/Math.hypot(...after)*reach));
  }
  const table=[{u:0,d:0}],steps=s.kind==='curve'?64:1;let previous=a,length=0;
  for(let n=1;n<=steps;n++){const point=curvePoint(s,n/steps);length+=Math.hypot(point[0]-previous[0],point[1]-previous[1]);table.push(Object.freeze({u:n/steps,d:length}));previous=point;}
  s.length=length;s.table=Object.freeze(table);return s;
 });
 const huntLength=huntParts.reduce((sum,s)=>sum+s.length,0),hunt={seed,attempts,fallback,spacing:Object.freeze(spacing),rules:huntRules,rushStart:2.50,rushEnd:3.12,lockedAt:1.30,recoveryEnd:3.92,halfWidth:5,color:'#ffc96b',length:huntLength,path:Object.freeze(huntPath),safePoint:Object.freeze(safePoint),brake:Object.freeze([huntPath.at(-1)[0]+20,huntPath.at(-1)[1]+10])};
 let huntDistance=0;
 hunt.segments=Object.freeze(huntParts.map(s=>{s.start=hunt.rushStart+huntDistance/huntLength*(hunt.rushEnd-hunt.rushStart);huntDistance+=s.length;s.end=hunt.rushStart+huntDistance/huntLength*(hunt.rushEnd-hunt.rushStart);return Object.freeze(s);}));
 hunt.lanes=Object.freeze(hunt.segments.filter(s=>s.kind==='line'));return Object.freeze(hunt);
 }
 const hunt=createHunt(1);
 function huntSample(time,plan=hunt){
  const hunt=plan;
  const t=Math.max(hunt.rushStart,Math.min(hunt.rushEnd,time)),s=hunt.segments.find(s=>t<s.end)||hunt.segments.at(-1),distance=clamp((t-s.start)/(s.end-s.start))*s.length;
  let n=1;while(n<s.table.length-1&&s.table[n].d<distance)n++;const lo=s.table[n-1],hi=s.table[n],u=lerp(lo.u,hi.u,clamp((distance-lo.d)/(hi.d-lo.d))),tangent=curveTangent(s,u);
  return{...s,u,point:curvePoint(s,u),tangent,angle:Math.atan2(tangent[1],tangent[0])};
 }
 function segmentDistance(point,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],u=clamp(((point[0]-a[0])*dx+(point[1]-a[1])*dy)/(dx*dx+dy*dy));return Math.hypot(point[0]-a[0]-u*dx,point[1]-a[1]-u*dy);}
 function huntClearance(point,plan=hunt){return Math.min(...plan.lanes.map(s=>segmentDistance(point,s.a,s.b)))-plan.halfWidth;}
 const wingDischarge=Object.freeze({volleys:3,shotsPerWing:9,totalShots:54,start:1.35,interval:.35,lifetime:1,angularStep:.18,sideAngle:.42,volleyTurn:.045,baseSpeed:235,speedStep:18});
 const wingPattern=Object.freeze(Array.from({length:wingDischarge.volleys},(_,volley)=>[-1,1].flatMap(side=>Array.from({length:wingDischarge.shotsPerWing},(_,index)=>Object.freeze({id:'wing-'+volley+'-'+side+'-'+index,volley,index,born:wingDischarge.start+volley*wingDischarge.interval,side,angle:Math.PI/2+side*wingDischarge.sideAngle+(index-(wingDischarge.shotsPerWing-1)/2)*wingDischarge.angularStep+(volley-1)*wingDischarge.volleyTurn,speed:wingDischarge.baseSpeed+volley*wingDischarge.speedStep})))).flat());
 function wingShots(time){return wingPattern.filter(p=>time>=p.born&&time-p.born<wingDischarge.lifetime).map(p=>({...p,age:time-p.born}));}
 const attacks=[
  {id:'claw',name:'Garra Relâmpago',duration:2.66,beats:[.8,1.36,1.78],labels:['Preparação','Corte','Freada'],description:'Preparação, rasante e freada com abertura.'},
  {id:'hunt',name:'Caçada Prismática',duration:4.5,beats:[.95,1.85,2.38,...[0,1,4].map(i=>(hunt.lanes[i].start+hunt.lanes[i].end)/2),3.40],labels:['Acúmulo','Rotas marcadas','Carga máxima','Horizontal','Diagonal','Vertical','Freada'],description:'Cinco caminhos dourados são sorteados a cada ataque, com espaço entre as marcas e os cruzamentos. O trajeto fica fixo durante o aviso, e a garra percorre exatamente as linhas em 0,62 s.'},
  {id:'wings',name:'Descarga das Asas',duration:3.65,beats:[1.0,1.50,1.85,2.18,2.31,2.7],labels:['Carga','Primeiro leque','Segundo leque','Terceiro leque','Cortina de tiros','Recuperação'],description:'As duas asas liberam 54 tiros em três ondas de 18. Leques mais abertos mudam levemente de direção entre as ondas, mantendo espaços para esquiva.'},
  {id:'circuit',name:'Circuito Vivo',duration:4.1,beats:[.98,1.55,2.35,2.82,3.15],labels:['Primeiro ponto','Segundo ponto','Aviso','Descarga','Pairar'],description:'Curva de voo, dois pontos e uma conexão anunciada.'},
  {id:'stinger',name:'Ferrão de Sobrecarga',duration:6.15,beats:[1.2,2.10,2.30,2.44,3.50,5.35],labels:['Subida','Alinhamento','Mergulho','Impacto','Ferrão preso','Extração'],description:'Subida, mergulho, ferrão preso e extração.'}
 ];
 const allDuration=attacks.reduce((s,a)=>s+a.duration,0);
 function switchPose(q,from,to,start,duration){
  // Switch the whole painting and all of its registered roots on the same frame.
  // Flight and free appendage motion remain continuous; attachment roots do not tween.
  q.poses={[q.time<start+duration*.5?from:to]:1};
 }
 function beatsFor(attack,plan=hunt){return attack.id==='hunt'?[.95,1.85,2.38,...[0,1,4].map(i=>(plan.lanes[i].start+plan.lanes[i].end)/2),3.40]:attack.beats;}
 function rawState(id,time,plan=hunt){
  const hunt=plan,huntLength=plan.length;
  const def=attacks.find(a=>a.id===id)||attacks[0],t=Math.max(0,Math.min(def.duration,time));
  const q={id:def.id,name:def.name,time:t,duration:def.duration,poses:{idle:1},floor:[480,350],altitude:45,rotation:0,wingHz:20,wingSpread:1,hairVolume:1,weights:[0,0,1],fall:0,burst:0,charge:0,shake:0,stage:'Voo',vulnerable:false,lines:[],nodes:[],slashes:[],shots:[],streaks:[],echoes:[],impact:0,pinned:false,pull:0,speed:0};
  if(id==='claw'){
   const start=[215,350],end=[750,350];q.floor=start;
   if(t<.6){q.stage='Aproximação';q.floor=mix([480,350],start,ease(t/.6));}
   else if(t<1.3){q.stage='Preparação · rota fixa';switchPose(q,'idle','claw-windup',.6,.18);q.charge=ease((t-.6)/.7);q.rotation=-.06;q.lines=[{a:start,b:end,alpha:.25+.35*q.charge}];}
   else if(t<1.46){q.stage='Rasante';q.poses={'claw-right':1};q.floor=mix(start,end,clamp((t-1.3)/.16));q.rotation=-.11;q.speed=3300;q.burst=.55;q.streaks=[{a:start,b:q.floor,alpha:.8}];q.slashes=[{at:q.floor,angle:0,alpha:1}];}
   else if(t<2.11){q.stage='Freada · exposta';switchPose(q,'claw-right','brake',1.46,.11);q.floor=mix(end,[775,340],ease((t-1.46)/.65));q.wingSpread=1.18;q.wingHz=12;q.vulnerable=true;q.rotation=.09*(1-ease((t-1.46)/.65));}
   else{q.floor=mix([775,340],[480,350],ease((t-2.11)/.55));switchPose(q,'brake','idle',2.11,.18);q.stage='Retorno ao voo';}
  }else if(id==='hunt'){
   const start=hunt.path[0],finish=hunt.path.at(-1),brake=hunt.brake;q.floor=start;q.huntPlan=hunt;
   q.player=mix([375,420],hunt.safePoint,ease((t-1.15)/.85));
   if(t>=hunt.recoveryEnd)q.player=mix(hunt.safePoint,[375,420],ease((t-hunt.recoveryEnd)/.58));
   if(t<.45){q.stage='Aproximação';q.floor=mix([480,350],start,ease(t/.45));}
   else if(t<hunt.rushStart){
    switchPose(q,'idle','claw-windup',.45,.17);q.charge=clamp((t-.45)/(hunt.rushStart-.45));q.aura=q.charge*q.charge;q.rotation=-.065;q.wingHz=22+q.charge*10;q.wingSpread=1-.18*q.charge;
    q.stage=t<hunt.lockedAt?'Acúmulo · o mapa é riscado':t<2.25?'Rotas fixas · saia das linhas':'Carga máxima · travessia iminente';
    q.burst=.28*ease((t-2.25)/.25);q.dim=.22*q.aura;
    q.huntHand=1;q.huntAlignment=ease((t-(hunt.rushStart-.20))/.20);
   }else if(t<hunt.rushEnd){
    const s=huntSample(t,hunt),age=t-hunt.rushStart;q.floor=s.point;q.offMapAllowed=true;q.huntHand=s.tangent[0]>=0?1:0;q.huntAlignment=1;q.poses={[q.huntHand?'claw-right':'claw-left']:1};q.rotation=Math.atan2(s.tangent[1],Math.abs(s.tangent[0]))*.24;
    q.stage=s.kind==='line'?'Travessia · passagem '+(s.laneIndex+1)+'/'+hunt.lanes.length:'Curva de retorno fora da arena';q.speed=huntLength/(hunt.rushEnd-hunt.rushStart);q.fall=s.tangent[1]/Math.hypot(...s.tangent)*q.speed;q.wingHz=32;q.wingSpread=.78;q.hairVolume=.95;
    q.burst=.9*Math.exp(-age*8);q.shake=2.8*Math.exp(-age*7)+.22*Math.abs(Math.sin(age*70));if(s.kind==='line')q.slashes=[{at:q.floor,hand:q.huntHand,angle:s.angle,alpha:1}];
    for(const segment of hunt.lanes)if(t>=segment.start&&t-segment.end<.12)q.streaks.push({a:segment.a,b:t>=segment.end?segment.b:q.floor,alpha:.45*Math.exp(-Math.max(0,t-segment.end)*16),prismatic:true,index:segment.laneIndex});
    for(let i=1;i<=2;i++){const pastTime=t-i*.010;if(pastTime<hunt.rushStart)continue;const past=huntSample(pastTime,hunt);if(s.kind==='line'&&past.index===s.index)q.echoes.push({time:pastTime,alpha:.07*(1-i/3)});}
   }else if(t<hunt.recoveryEnd){
    q.stage='Freada · sobrecarga exposta';q.floor=mix(finish,brake,ease((t-hunt.rushEnd)/(hunt.recoveryEnd-hunt.rushEnd)));switchPose(q,'claw-right','brake',hunt.rushEnd,.08);q.wingSpread=1.2;q.wingHz=12;q.vulnerable=t>=hunt.rushEnd+.04;q.burst=.45*Math.exp(-(t-hunt.rushEnd)*12);q.shake=1.7*Math.exp(-(t-hunt.rushEnd)*10);
    q.huntHand=1;q.huntAlignment=1-ease((t-hunt.rushEnd)/.22);q.rotation=Math.PI/2*.24*q.huntAlignment;
   }else{q.floor=mix(brake,[480,350],ease((t-hunt.recoveryEnd)/.58));switchPose(q,'brake','idle',hunt.recoveryEnd,.18);q.stage='Retorno ao voo';}
   if(t>=.65&&t<hunt.rushEnd+.20)for(const s of hunt.lanes){
    const reveal=ease((t-(.65+s.laneIndex*.045))/.18),spent=t>=s.end,fade=1-ease((t-hunt.rushEnd)/.20);
    q.lines.push({a:s.a,b:s.b,index:s.laneIndex,prismatic:true,color:hunt.color,width:hunt.halfWidth*2,alpha:reveal*fade*(t<hunt.rushStart?.32+.15*q.charge:spent?.38:.27),electric:spent,locked:t>=hunt.lockedAt});
   }
   if(t>=hunt.rushStart&&t<hunt.rushStart+.23)q.launch={at:start,size:220+(t-hunt.rushStart)*650,alpha:Math.exp(-(t-hunt.rushStart)*12)};
  }else if(id==='wings'){
   q.floor=t<.5?mix([480,350],[520,350],ease(t/.5)):t>=3.1?mix([520,350],[480,350],ease((t-3.1)/.55)):[520,350];
   // A single emission schedule survives pose recovery without duplication.
   q.shots=wingShots(t);
   if(t>=.5&&t<2.4){switchPose(q,'idle','wing-cast',.5,.22);q.wingSpread=1.16;q.wingHz=5;q.charge=ease((t-.5)/.85);q.stage=t<1.35?'Asas carregando':'Três leques';
    for(let n=0;n<wingDischarge.volleys;n++){const age=t-(wingDischarge.start+n*wingDischarge.interval);if(age>=0&&age<wingDischarge.lifetime)q.burst=Math.max(q.burst,Math.exp(-Math.pow(age/.09,2)));}
    q.wingHz+=q.burst*20;q.rotation=-.025*q.burst;
   }else if(t>=2.4&&t<3.1){q.stage='Recuperação · exposta';switchPose(q,'wing-cast','idle',2.4,.7);q.wingSpread=1+.16*(1-ease((t-2.4)/.7));q.vulnerable=true;}else q.stage='Voo';
  }else if(id==='circuit'){
   const start=[220,360],n1=[340,330],n2=[610,375],end=[730,320],age=t-.5;q.floor=t<.5?mix([480,350],start,ease(t/.5)):start;
   if(t>=.5&&t<1.85){switchPose(q,'idle','circuit-flight',.5,.18);q.stage='Curva e pontos de carga';q.floor=age<.45?mix(start,n1,ease(age/.45)):age<1?mix(n1,n2,ease((age-.45)/.55)):mix(n2,end,ease((age-1)/.35));q.rotation=.09*Math.sin(age*4);q.speed=200;q.charge=.5;}
   if(t>=.95&&t<2.95)q.nodes.push({at:n1,age:t-.95});if(t>=1.5&&t<2.95)q.nodes.push({at:n2,age:t-1.5});
   if(t>=1.85){q.floor=end;switchPose(q,'circuit-flight','idle',1.85,.2);q.vulnerable=t>=2.95&&t<3.55;q.stage=t<2.75?'Conexão anunciada':t<2.95?'Descarga entre os pontos':t<3.55?'Pairar · exposta':'Voo';}
   if(t>=1.85&&t<2.95)q.lines.push({a:n1,b:n2,alpha:t<2.75?.32:.95,electric:t>=2.75});
   if(t>=3.55)q.floor=mix(end,[480,350],ease((t-3.55)/.55));
  }else if(id==='stinger'){
   const target=[480,390];q.floor=t<.5?mix([480,350],[650,355],ease(t/.5)):[650,355];
   if(t>=.5&&t<1.3){q.stage='Subida';switchPose(q,'idle','dive-align',.5,.22);q.altitude=45+65*ease((t-.5)/.8);q.floor=mix([650,355],[560,355],ease((t-.5)/.8));q.wingHz=28;q.fall=-80;}
   else if(t>=1.3&&t<2.2){q.stage='Alinhamento · alvo fixo';q.poses={'dive-align':1};q.floor=mix([560,355],target,ease((t-1.3)/.35));q.altitude=110;q.charge=ease((t-1.3)/.9);q.wingHz=28;q.target=target;}
   else if(t>=2.2&&t<2.4){q.stage='Mergulho';q.poses={dive:1};q.floor=target;q.altitude=110*(1-clamp((t-2.2)/.2));q.wingSpread=.54;q.wingHz=30;q.speed=1200;q.fall=600;q.target=target;q.burst=.45;}
   else if(t>=2.4&&t<5.05){q.floor=target;q.altitude=0;q.pinned=true;switchPose(q,'dive','stuck',2.4,.14);q.impact=Math.exp(-Math.max(0,t-2.4)*7);q.shake=3.25*q.impact;q.burst=q.impact;q.wingSpread=1.08;q.wingHz=11;q.vulnerable=t>=2.65;q.stage=t<2.65?'Impacto':'Ferrão preso · vulnerável';q.pull=t>=2.65?4*Math.pow(Math.sin((t-2.65)*5.5),2):0;q.rotation=.018*Math.sin((t-2.4)*11);}
   else if(t>=5.05&&t<5.6){q.floor=target;q.stage='Extração e recuo';switchPose(q,'stuck','brake',5.21,.17);q.pinned=t<5.21;q.altitude=45*ease((t-5.21)/.39);q.pull=4;q.wingHz=24;q.burst=.32*Math.exp(-Math.pow((t-5.21)/.07,2));if(!q.pinned)q.floor=mix(target,[650,340],ease((t-5.21)/.39));}
   else if(t>=5.6){q.floor=mix([650,340],[480,350],ease((t-5.6)/.55));switchPose(q,'brake','idle',5.6,.18);q.stage='Retorno ao voo';}
  }
  q.root=[q.floor[0],q.floor[1]-110-q.altitude];return q;
 }
 function state(id,time,plan=hunt){const q=rawState(id,time,plan),a=rawState(id,time-.004,plan),b=rawState(id,time+.004,plan);q.velocity=[(b.floor[0]-a.floor[0])/.008,(b.floor[1]-a.floor[1])/.008];return q;}
 function sequence(time,plan=hunt){let t=((time%allDuration)+allDuration)%allDuration;for(const a of attacks){if(t<a.duration)return state(a.id,t,plan);t-=a.duration;}return state('claw',0,plan);}
 function bodyPoint(f,u,v,q){
  let x=u*f.width,y=v*f.height;const dx=(x-f.chest[0])/f.chestRadius[0],dy=(y-f.chest[1])/f.chestRadius[1],weight=Math.exp(-2*(dx*dx+dy*dy));
  x+=(x-f.chest[0])*.006*Math.sin(q.time*2.1)*weight;y-=3*Math.sin(q.time*2.1)*weight;
  for(const arm of f.arms||[]){const d=Math.hypot(x-arm.hand[0],y-arm.hand[1])/arm.radius,guard=clamp(Math.hypot(x-arm.shoulder[0],y-arm.shoulder[1])/arm.radius),w=Math.exp(-3*d*d)*guard;const pulse=q.id==='wings'?q.burst:q.pinned?.4*Math.sin(q.time*11):.12*Math.sin(q.time*2.5);x+=arm.direction*4*pulse*w;y-=5*pulse*w;}
  return[(x-f.root[0])*f.scale,(y-f.root[1])*f.scale];
 }
 function anchors(q,manifest){const out={};for(const name of Object.keys(manifest.frames.idle.anchors)){out[name]=[0,0];for(const[id,weight]of Object.entries(q.poses)){if(weight<.001)continue;const f=manifest.frames[id],a=f.anchors[name],p=bodyPoint(f,a[0]/f.width,a[1]/f.height,q);out[name][0]+=p[0]*weight;out[name][1]+=p[1]*weight;}}return out;}
 function huntContact(q,manifest){const f=manifest.frames[Object.keys(q.poses)[0]],hand=f.arms[q.huntHand||0].hand;return rotate(...bodyPoint(f,hand[0]/f.width,hand[1]/f.height,q),q.rotation);}
 const tipUV=[.04,.96],jointUV=[.12,.91];
 function appendages(q,manifest){
  const a=anchors(q,manifest),layers=E.exteriors(q,a,manifest.parts),abd=layers.solid[0],stinger=layers.solid[1];
  layers.hair.sway=8+Math.min(18,q.speed*.008)+q.pull*2+(q.aura||0)*8;layers.hair.drag=Math.max(-10,Math.min(18,q.fall*.018));
  layers.hair.drift=-Math.max(-38,Math.min(38,q.velocity[0]*.025));
  if(q.id==='stinger'&&q.time>=.5&&q.time<5.6){const enter=ease((q.time-.5)/.35),exit=ease((q.time-5.21)/.39),f=enter*(1-exit);abd.angle=abd.angle*(1-f)-.55*f;stinger.angle=(abd.angle-.03)*(1-f)-1.15*f;}
  let joint=E.spritePoint(abd,...jointUV);stinger.x=joint[0];stinger.y=joint[1];let tip=E.spritePoint(stinger,...tipUV),position=q.root.slice();
  const natural=rotate(...tip,q.rotation),contact=[q.floor[0]-natural[0]*scale,q.floor[1]-natural[1]*scale];
  if(q.id==='stinger'&&q.time>=2.2&&q.time<2.4)position=mix(q.root,contact,ease((q.time-2.2)/.2));
  if(q.pinned){
   position=[contact[0],contact[1]-q.pull];
   const relative=rotate((q.floor[0]-position[0])/scale,(q.floor[1]-position[1])/scale,-q.rotation),dx=relative[0]-abd.x,dy=relative[1]-abd.y;
   const v1=[(jointUV[0]-abd.pivot[0])*abd.width,(jointUV[1]-abd.pivot[1])*abd.height],v2=[(tipUV[0]-stinger.pivot[0])*stinger.width,(tipUV[1]-stinger.pivot[1])*stinger.height],l1=Math.hypot(...v1),l2=Math.hypot(...v2),distance=Math.hypot(dx,dy),d=Math.max(Math.abs(l1-l2)+.001,Math.min(l1+l2-.001,distance));
   const angle=Math.atan2(dy,dx)-Math.acos(clampSigned((d*d+l1*l1-l2*l2)/(2*d*l1)));
   abd.angle=angle-Math.atan2(v1[1],v1[0]);joint=E.spritePoint(abd,...jointUV);stinger.x=joint[0];stinger.y=joint[1];stinger.angle=Math.atan2(relative[1]-joint[1],relative[0]-joint[0])-Math.atan2(v2[1],v2[0]);tip=E.spritePoint(stinger,...tipUV);
  }
  if(q.id==='stinger'&&q.time>=5.21&&q.time<5.6)position=mix([contact[0],contact[1]-q.pull],q.root,ease((q.time-5.21)/.39));
  let worldStrike;
  if(q.id==='hunt'&&q.huntAlignment){const contact=huntContact(q,manifest);position=mix(position,[q.floor[0]-contact[0]*scale,q.floor[1]-contact[1]*scale],q.huntAlignment);worldStrike=[position[0]+contact[0]*scale,position[1]+contact[1]*scale];}
  return{...layers,anchors:a,position,tip,worldStrike,worldTip:[position[0]+rotate(...tip,q.rotation)[0]*scale,position[1]+rotate(...tip,q.rotation)[1]*scale]};
 }
 function spritePoint(p,u,v){const point=E.spritePoint(p,u,v);if(p.hair&&p.drift){const f=clamp(Math.hypot(u-p.pivot[0],v-p.pivot[1])/.92),free=ease((f-.12)/.72),delta=rotate(p.drift*free,0,p.angle||0);point[0]+=delta[0];point[1]+=delta[1];}return point;}
 function projectile(p,manifest){
  const born=state('wings',p.born),r=appendages(born,manifest),wing=r.wings.find(w=>w.name===(p.side<0?'wingLU':'wingRU')&&w.alpha>.5),point=spritePoint(wing,p.side<0?.25:.75,.48),local=rotate(...point,born.rotation),origin=[r.position[0]+local[0]*scale,r.position[1]+local[1]*scale],dx=Math.cos(p.angle)*p.speed*p.age,dy=Math.sin(p.angle)*p.speed*p.age,floor=[origin[0]+dx,born.floor[1]+dy],height=(born.floor[1]-origin[1])*(1-ease(p.age/.24));
  return{origin,floor,position:[floor[0],floor[1]-height]};
 }
 function insideFloor(point,polygon){let inside=false;for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){const a=polygon[i],b=polygon[j];if((a[1]>point[1])!==(b[1]>point[1])&&point[0]<(b[0]-a[0])*(point[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;}
 const clampSigned=v=>Math.max(-1,Math.min(1,v));
 const api={attacks,allDuration,scale,actorSize,state,sequence,bodyPoint,anchors,appendages,spritePoint,projectile,insideFloor,tipUV,jointUV,mix,hunt,createHunt,huntSpacing,huntSample,huntClearance,beatsFor,wingDischarge};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.RootkitBeeKit=api;
})(globalThis);


/* Source: docs/art/previews/rootkit-bee-v16-ascent-mask/model.js */
/* One whole upward-looking painting. The mask is a separate painted surface. */
(function(root){
 'use strict';
 const K=typeof module!=='undefined'?require('../rootkit-bee-v15-attack-kit/model.js'):root.RootkitBeeKit;
 const clamp=v=>Math.max(0,Math.min(1,v)),ease=v=>{v=clamp(v);return v*v*v*(v*(v*6-15)+10);};
 const duration=4.6,start=.65,end=2.05;
 const lift=Object.freeze({start:2.35,duration:.38,distance:720,boomAt:2.49,ringLife:1.55});
 function flight(time){
  const age=Math.max(0,time-lift.start),u=age/lift.duration;
  return{age:time-lift.start,distance:time<lift.start?0:lift.distance*(u<1?u*u*u:1+3*(u-1)),speed:time<lift.start?0:3*lift.distance/lift.duration*Math.min(1,u*u)};
 }
 const windStart=.2,windRamp=1.9;
 function wind(time){
  const t=Math.max(0,time),u=clamp((t-windStart)/windRamp),power=clamp(ease(u));
  // Integrate the frequency ramp so acceleration never resets the wing phase.
  const accumulated=windRamp*(Math.pow(u,6)-3*Math.pow(u,5)+2.5*Math.pow(u,4))+Math.max(0,t-windStart-windRamp);
  return{power,hz:22+26*power,phase:Math.PI*2*(22*t+26*accumulated)};
 }
 function state(time,closure){
  const q=K.state('claw',0);q.id='ascent-model';q.name='Preparação para subir';q.time=Math.max(0,time);q.poses={idle:1};
  const f=flight(q.time);q.floor=[480,350];q.altitude=45+1.7*Math.sin(q.time*1.8)+f.distance;q.root=[480,350-110-q.altitude];q.rotation=0;q.velocity=[0,0];q.weights=[0,0,1];q.hairVolume=1;
  q.liftAge=f.age;q.speed=f.speed;q.fall=-f.speed;q.visible=q.root[1]+K.actorSize/2*K.scale>-30;
  const w=wind(time);q.windPower=w.power;q.wingHz=w.hz;q.wingSpread=.95+.17*w.power;
  q.wingMotion={phase:w.phase,amplitude:.23+.29*w.power,flatten:.22+.20*w.power,
   trails:[[.52/w.hz,.06+.025*w.power],[.34/w.hz,.075+.04*w.power],[.17/w.hz,.10+.07*w.power],[0,.86]]};
  q.maskClosure=closure===undefined?clamp(ease((time-start)/(end-start))):clamp(closure);
  q.stage=q.maskClosure<=0?'Olhar para o alto · rosto livre':q.maskClosure>=1?'Máscara fechada · pronta para subir':'Máscara fechando das extremidades';
  if(q.time>=lift.start)q.stage=q.time<lift.start+lift.duration?'Ascensão relâmpago':q.time<lift.start+lift.ringLife?'Onda de poeira no piso':'Acima da arena';
  const shock=q.time-lift.boomAt;q.shake=shock>=0&&shock<.25?1.65*Math.exp(-shock*15)*(1-ease(shock/.25)):0;
  return q;
 }
 function dust(time){
  const t=Math.max(0,time),period=.20,life=1.85,particles=[];
  for(let group=Math.max(0,Math.floor((t-.18-life)/period));group<=Math.floor((t-.18)/period);group++)for(let n=0;n<4;n++){
   const born=.18+group*period,age=t-born;if(born>=lift.start||age<0||age>=life)continue;
   const power=wind(born).power,u=age/life,side=n%2?-1:1,front=n>=2,size=65+100*power+(100+90*power)*ease(u),height=size*(front?.34:.44);
   particles.push({born,age,side,front,frame:Math.min(9,Math.floor(u*10)),width:size,height,
    x:480+side*(14+age*(65+70*power)+9*Math.sin(group*.73+n)+110*ease((t-lift.start)/.32)),y:350+(front?16:-10)-height*.28-age*(7+12*power),
    alpha:(.15+.20*power)*Math.pow(Math.sin(Math.PI*u),.7)*(1-ease((u-.72)/.28))*(1-ease((t-lift.start)/.42))});
  }return particles;
 }
 function groundRing(time){
  const age=time-lift.start;if(age<0||age>=lift.ringLife)return null;
  return{center:[480,350],radius:26+215*(1-Math.exp(-age*3.8)),alpha:.74*ease(age/.045)*(1-ease((age-.70)/.85)),angle:age*.06};
 }
 function airRing(time){
  const age=time-lift.boomAt;if(age<0||age>=.56)return null;
  const at=state(lift.boomAt).root;
  return{center:[at[0],at[1]-16],radius:46+172*(1-Math.exp(-age*7)),alpha:.95*ease(age/.018)*(1-ease(age/.56)),angle:0};
 }
 function pressureWave(time){
  const age=time-lift.boomAt,life=1.12;if(age<0||age>=life)return null;
  const at=state(lift.boomAt).root,envelope=ease(age/.025)*(1-ease(age/life));
  // One expanding front leaves its origin in the air and crosses the entire room.
  return{center:[at[0],at[1]-16],radius:46+1050*(1-Math.exp(-age*3.4)),aspect:.70,width:32+age*12,amplitude:18*envelope,alpha:.18*envelope,angle:0};
 }
 function maskPoint(u,v,side,closure,manifest,q){
  const m=manifest.mask,f=manifest.frames.idle,c=clamp(closure),hinge=side<0?m.leftHinge:m.rightHinge;
  // Each outer attachment stays pinned. Inner edges extend toward their shared seam.
  const openWidth=.075,stretch=openWidth+(1-openWidth)*c;
  const x=hinge[0]+(u-hinge[0])*stretch;
  const distance=Math.abs(u-hinge[0])/Math.max(.01,Math.abs(m.split-hinge[0]));
  const y=hinge[1]+(v-hinge[1])*(.32+.68*c)+Math.sin(Math.PI*v)*Math.min(1,distance)*.055*Math.sin(Math.PI*c);
  return K.bodyPoint(f,(m.sourceRect[0]+x*m.width)/f.width,(m.sourceRect[1]+y*m.height)/f.height,q);
 }
 const api={duration,start,end,state,maskPoint,wind,dust,flight,lift,groundRing,airRing,pressureWave};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.RootkitAscentMask=api;
})(globalThis);


/* Source: docs/art/previews/rootkit-bee-v16-ascent-mask/sky-rush.js */
/* Two full-body paintings cross the room after the ascent. The third strike is reserved. */
(function(root){
 'use strict';
 const K=typeof module!=='undefined'?require('../rootkit-bee-v15-attack-kit/model.js'):root.RootkitBeeKit;
 const B=typeof module!=='undefined'?require('./model.js'):root.RootkitAscentMask;
 const E=typeof module!=='undefined'?require('../rootkit-bee-v14-emergence/model.js'):root.RootkitEmergenceModel;
 const duration=8.10;
 const passes=Object.freeze([
  Object.freeze({id:'kick',pose:'rush-kick',name:'Voadora rasante',warningAt:4.05,start:4.35,end:4.95,a:Object.freeze([-380,460]),b:Object.freeze([1360,365]),height:16,rotation:-.025,direction:1}),
  Object.freeze({id:'claw',pose:'rush-claw',name:'Garras rasantes',warningAt:5.98,start:6.26,end:6.86,a:Object.freeze([1380,210]),b:Object.freeze([-400,410]),height:16,rotation:.035,direction:-1})
 ]);
 const wake=Object.freeze({delay:.15,suction:.20,travel:.33,life:.30,total:.85});
 const electricity=Object.freeze({columns:9,firstX:125,lastX:845,birthLag:.045,dangerAfter:.18,fade:.12,radius:23,damage:1,invulnerability:.65});
 const clamp=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=clamp(v);return v*v*v*(v*(v*6-15)+10);};
 function sample(pass,time){const u=(time-pass.start)/(pass.end-pass.start);return{point:pass.a.map((v,i)=>v+(pass.b[i]-v)*u),velocity:pass.a.map((v,i)=>(pass.b[i]-v)/(pass.end-pass.start)),u};}
 function warning(time){const p=passes.find(p=>time>=p.warningAt&&time<p.start);return p?{...p,alpha:.22+.13*smooth((time-p.warningAt)/.10),width:6}:null;}
 function player(time){
  const move=(a,b,u)=>a.map((v,i)=>v+(b[i]-v)*smooth(u));
  if(time<passes[0].warningAt)return[375,420];if(time<passes[1].warningAt)return move([375,420],[330,325],(time-passes[0].warningAt)/.24);
  return move([330,325],[330,405],(time-passes[1].warningAt)/.25);
 }
 function wind(time){
  const pass=passes.find(p=>time>=p.end+wake.delay&&time<p.end+wake.delay+wake.total);if(!pass)return null;
  const start=pass.end+wake.delay,age=time-start,u=clamp((age-wake.suction)/wake.travel),point=pass.a.map((v,i)=>v+(pass.b[i]-v)*u),angle=Math.atan2(pass.b[1]-pass.a[1],pass.b[0]-pass.a[0]),normal=[-Math.sin(angle),Math.cos(angle)],tangent=[Math.cos(angle),Math.sin(angle)],puffs=[];
  for(let i=0;i<18;i++){
   const f=i/17,pos=pass.a.map((v,j)=>v+(pass.b[j]-v)*f),arrival=wake.suction+f*wake.travel,after=age-arrival;
   if(after>=wake.life)continue;
   const pulled=smooth(age/wake.suction),decay=1-smooth(Math.max(0,after)/wake.life),size=46+18*pulled+68*smooth(Math.max(0,after)/wake.life);
   for(const side of[-1,1]){
    const cross=side*(46+i%3*7)*(1-pulled),drift=Math.max(0,after)*pass.direction*130;
    puffs.push({at:[pos[0]+normal[0]*cross+tangent[0]*Math.abs(drift),pos[1]+normal[1]*cross+tangent[1]*Math.abs(drift)-size*.12],center:pos,side,cross,width:size,height:size*.43,alpha:.28*smooth(age/.055)*decay,frame:Math.min(9,Math.floor(after<0?pulled*3:3+Math.max(0,after)/wake.life*7))});
   }
  }
  const closing=age>=wake.suction,amplitude=16*smooth(age/.08)*(1-smooth((age-wake.suction-wake.travel)/wake.life));
  return{pass,start,end:start+wake.total,age,point,angle,progress:u,puffs,stage:!closing?'Vácuo · o ar ficou para trás':u<1?'O ar colapsa · apagando os raios':'Pressão se dissipando',vacuum:{a:pass.a,b:pass.b,width:38,amplitude,progress:closing?u:-.05,edge:.028},shake:closing?1.6*Math.sin(Math.PI*u):0};
 }
 function columnPlan(pass){
  return Array.from({length:electricity.columns},(_,i)=>{
   const px=electricity.firstX+(electricity.lastX-electricity.firstX)*i/(electricity.columns-1),f=(px-pass.a[0])/(pass.b[0]-pass.a[0]),at=[px,pass.a[1]+(pass.b[1]-pass.a[1])*f];
   return{id:pass.id+':'+i,pass,index:i,f,at,born:pass.start+f*(pass.end-pass.start)+electricity.birthLag,off:pass.end+wake.delay+wake.suction+f*wake.travel};
  });
 }
 function lightning(time,manifest){
  const columns=[];
  for(const pass of passes)for(const c of columnPlan(pass)){
   const age=time-c.born,after=time-c.off;if(age<0||after>=electricity.fade||!K.insideFloor(c.at,manifest.world.floorPolygon))continue;
   const dying=after>=0,frame=dying?Math.min(14,9+Math.floor(after/electricity.fade*6)):age<.36?Math.min(5,Math.floor(age/.06)):5+Math.floor((age-.36)/.075)%4;
   columns.push({...c,age,after,frame,alpha:dying?1-smooth(after/electricity.fade):smooth(age/.025),collapse:dying?smooth(after/electricity.fade):0,danger:age>=electricity.dangerAfter&&!dying,radius:electricity.radius});
  }
  return columns;
 }
 function lightningHit(time,at,manifest,playerRadius=11){return lightning(time,manifest).some(c=>c.danger&&Math.hypot(at[0]-c.at[0],at[1]-c.at[1])<c.radius+playerRadius);}
 function exposedPlayer(time,manifest){
  if(time<passes[0].warningAt)return player(time);
  const p=time<passes[1].warningAt?passes[0]:passes[1],c=columnPlan(p).find(c=>K.insideFloor(c.at,manifest.world.floorPolygon)&&c.index===3);return c.at;
 }
 function damageEvents(atTime,manifest){
  const events=[];let immuneUntil=-1;
  for(let t=0;t<=duration;t+=1/240)if(t>=immuneUntil&&lightningHit(t,atTime(t),manifest)){events.push(t);immuneUntil=t+electricity.invulnerability;}
  return events;
 }
 function contact(frame,q){return E.rotate(...K.bodyPoint(frame,frame.attackPoint[0]/frame.width,frame.attackPoint[1]/frame.height,q),q.rotation);}
 function state(time,manifest,closure){
  const q=B.state(time,closure);q.player=player(time);q.name='Ascensão e rasantes';q.warning=warning(time);q.rush=null;q.wind=wind(time);q.lightning=lightning(time,manifest);
  if(q.wind)q.shake=q.wind.shake;
  if(time>=passes[0].warningAt)q.stage=q.warning?'Aviso curto · '+q.warning.name:q.wind?q.wind.stage:time<passes[1].warningAt?'Fora da arena · o ar ainda não chegou':time<passes[1].end+wake.delay+wake.total?'Fora da arena · o ar ainda não chegou':'Fora da arena · próximo golpe';
  const pass=passes.find(p=>time>=p.start&&time<p.end);
  if(!pass)return q;
  const s=sample(pass,time);q.rush=pass;q.stage=pass.name;q.poses={[pass.pose]:1};q.floor=s.point;q.rotation=pass.rotation;q.altitude=pass.height;q.velocity=s.velocity;q.speed=Math.hypot(...s.velocity);q.fall=0;q.maskClosure=1;
  q.wingHz=48;q.wingSpread=1.08;q.hairVolume=1;q.weights=[0,0,1];q.liftAge=Infinity;q.shake=0;
  const local=contact(manifest.frames[pass.pose],q);q.root=[s.point[0]-local[0]*K.scale,s.point[1]-pass.height-local[1]*K.scale];
  const extent=K.actorSize/2*K.scale;q.visible=q.root[0]+extent>0&&q.root[0]-extent<960&&q.root[1]+extent>0&&q.root[1]-extent<540;
  return q;
 }
 function appendages(q,manifest){
  const r=K.appendages(q,manifest);if(!q.rush)return r;
  // The same native exterior paintings lean behind the actual direction of travel.
  const side=q.rush.direction,abd=r.solid[0],stinger=r.solid[1];abd.angle=side>0?.55:-2.2;
  const joint=K.spritePoint(abd,...K.jointUV);stinger.x=joint[0];stinger.y=joint[1];stinger.angle=abd.angle-.03;
  const tip=K.spritePoint(stinger,...K.tipUV);r.tip=tip;r.worldTip=q.root.map((v,i)=>v+E.rotate(...tip,q.rotation)[i]*K.scale);
  r.solid[2].angle=side>0?.55:-2.2;
  r.hair.width=270;r.hair.height=270*manifest.parts.hairComplete.height/manifest.parts.hairComplete.width;r.hair.angle=side*.90;r.hair.drift=0;r.hair.drag=8;r.hair.sway=16;
  return r;
 }
 function worldContact(q,manifest){const local=contact(manifest.frames[q.rush.pose],q);return[q.root[0]+local[0]*K.scale,q.root[1]+local[1]*K.scale];}
 const api={duration,passes,wake,electricity,wind,columnPlan,lightning,lightningHit,exposedPlayer,damageEvents,sample,warning,state,appendages,worldContact,player};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.RootkitSkyRush=Object.freeze(api);
})(globalThis);


/* Source: docs/art/previews/rootkit-bee-v16-ascent-mask/final-strike.js */
/* Third strike: one locked aim, continuous diagonal descent and a floor wave. */
(function(root){
 'use strict';
 const D=typeof module!=='undefined'?require('./sky-rush.js'):root.RootkitSkyRush;
 const K=typeof module!=='undefined'?require('../rootkit-bee-v15-attack-kit/model.js'):root.RootkitBeeKit;
 const E=typeof module!=='undefined'?require('../rootkit-bee-v14-emergence/model.js'):root.RootkitEmergenceModel;
 const rules=Object.freeze({warningAt:8.10,start:8.72,impact:9.03,settle:.12,struggleAt:10.55,strugglePeriod:1.12,struggleLift:16,end:14.35,waveLife:1.15,waveSpeed:640,waveWidth:18,damage:1,target:Object.freeze([330,405]),origin:Object.freeze([1150,-390]),burialFraction:.50});
 const pierceAngle=Math.atan2(rules.target[1]-rules.origin[1],rules.target[0]-rules.origin[0]);
 const ease=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);};
 function player(t){const p=D.player(Math.min(t,8.10));if(t<rules.warningAt)return p;const u=ease((t-rules.warningAt)/.42);return[p[0]+190*u,p[1]-85*u,t>=9.30&&t<9.57?1:0];}
 function impactWave(t){const age=t-rules.impact;if(age<0||age>=rules.waveLife)return null;return{center:rules.target,radius:16+rules.waveSpeed*age,aspect:.43,width:rules.waveWidth,alpha:.86*(1-ease(age/rules.waveLife)),amplitude:17*(1-ease(age/rules.waveLife)),angle:0,age};}
 function hit(t,p){const w=impactWave(t);if(!w||p[2])return false;const dx=p[0]-rules.target[0],dy=(p[1]-rules.target[1])/.43;return Math.abs(Math.hypot(dx,dy)-w.radius)<=rules.waveWidth+11;}
 function impactHit(t,p){return t>=rules.impact&&t<rules.impact+.05&&Math.hypot(p[0]-rules.target[0],p[1]-rules.target[1])<32;}
 function damageEvents(atTime,m){const events=D.damageEvents(atTime,m);let immune=(events.at(-1)??-1)+D.electricity.invulnerability;for(let t=rules.warningAt;t<rules.end;t+=1/240)if(t>=immune&&(hit(t,atTime(t))||impactHit(t,atTime(t)))){events.push(t);immune=t+D.electricity.invulnerability;}return events;}
 function exposedPlayer(t,m){return t<rules.warningAt?D.exposedPlayer(t,m):[450,405];}
 function state(t,m,c){const q=D.state(t,m,c);if(t<rules.warningAt)return q;const age=t-rules.impact;q.player=player(t);q.warning=null;q.wind=null;q.lightning=[];q.rush=null;q.visible=true;q.finalStrike=true;q.floor=rules.target;q.shake=age>=0&&age<.42?5*Math.exp(-age*8):0;q.wave=impactWave(t);q.vulnerable=age>=rules.settle;q.finalPose='cannonball';q.poses={cannonball:1};q.id='cannonball';q.pinned=false;q.cannonballPinned=age>=rules.settle;q.targetMark=t<rules.start;q.maskClosure=1;q.rotation=age<0?-.08:-.08*(1-ease(age/.16));q.charge=age<0?.25:0;q.burst=age>=0?.65*(1-ease(age/.24)):0;q.wingHz=age<0?48:22;q.wingMotion=undefined;q.wingSpread=age<0?.65:.88;q.hairVolume=1;q.weights=[0,0,1];q.pull=0;q.speed=age<0?Math.hypot(rules.origin[0]-rules.target[0],rules.origin[1]-rules.target[1])/(rules.impact-rules.start):0;q.fall=age<0?q.speed:0;q.velocity=age<0?rules.origin.map((v,i)=>(rules.target[i]-v)/(rules.impact-rules.start)):[0,0];
  const u=Math.max(0,Math.min(1,(t-rules.start)/(rules.impact-rules.start)));q.strikePoint=rules.origin.map((v,i)=>v+(rules.target[i]-v)*u);q.visible=t>=rules.start;q.buriedFloor=age>=0;
  q.dizzy=age>=0&&t<rules.struggleAt;q.struggling=t>=rules.struggleAt;
  if(age>=0){q.finalPose=q.struggling?'cannonball-struggle':'cannonball-dizzy';q.poses={[q.finalPose]:1};q.maskClosure=0;q.rotation=dizzyRotation(age);q.wingHz=0;q.wingMotion={phase:0,amplitude:0,flatten:0,trails:[[0,.86]]};}
  if(q.struggling){const s=struggle(t);q.struggleMotion=s;q.rotation+=( -.10-.10*s.effort+.035*Math.sin(s.phase)-q.rotation)*s.activation;q.wingHz=28*s.activation;q.wingSpread=.88+.18*s.activation;q.wingMotion={phase:s.phase*28*rules.strugglePeriod,amplitude:.43*s.activation*(.25+.75*s.effort),flatten:.24*s.activation,trails:s.activation>0?[[.008,.10],[.016,.07],[0,.86]]:[[0,.86]]};}
  q.stage=t<rules.start?'Descida · alvo fixado':age<0?'Corpo encolhido · ferrão na diagonal':age<rules.settle?'Impacto · máscara removida':q.struggling?'Tentando escapar · rajadas de asas · vulnerável':'Tonta e presa · asas paradas · vulnerável';
  const r=appendages(q,m);q.root=r.position;q.altitude=Math.max(0,q.floor[1]-q.root[1]);
  return q;
 }
 function dizzyRotation(age){return -.08*Math.exp(-age*28)+.13*ease(age/.14)*Math.sin(age*10)*Math.exp(-age*.16);}
 function struggle(t){const age=Math.max(0,t-rules.struggleAt),phase=age*Math.PI*2/rules.strugglePeriod,activation=ease(age/.22),effort=Math.pow(.5-.5*Math.cos(phase),2);return{age,phase,activation,effort,lift:rules.struggleLift*activation*effort};}
 function pullOffset(q){return E.rotate(0,-q.struggleMotion.lift/K.scale,-q.rotation);}
 function bodyPoint(f,u,v,q){const p=K.bodyPoint(f,u,v,q),s=q.struggleMotion,z=f.struggleZones;if(!s||!z)return p;const x=u*f.width,y=v*f.height,amount=s.activation*s.effort,upper=1-ease((y-z.upperEnd)/(z.hipY-z.upperEnd)),blob=(cx,cy,rx,ry)=>Math.exp(-2*(Math.pow((x-cx)/rx,2)+Math.pow((y-cy)/ry,2)));
  // The complete new pose flexes around measured hands and knees, without slicing limbs.
  let dx=-9*amount*upper,dy=-27*amount*upper;
  for(const a of f.arms){const w=blob(...a.hand,a.radius*1.3,a.radius*1.6),shake=s.activation*Math.sin(s.phase*4);dx+=a.direction*(13*amount+12*shake)*w;dy-=(22*amount-8*shake)*w;}
  for(const leg of z.legs){const w=blob(...leg.center,...leg.radius),angle=.052*s.activation*Math.sin(s.phase)*leg.direction,delta=E.rotate(x-leg.knee[0],y-leg.knee[1],angle);dx+=(delta[0]-(x-leg.knee[0]))*w;dy+=(delta[1]-(y-leg.knee[1]))*w;}
  const pull=pullOffset(q);return[-(p[0]+f.scale*dx)+pull[0],p[1]+f.scale*dy+pull[1]];
 }
 function spritePoint(p,u,v){let point;
  if(p.mirrorX){const center=p.mirrorCenter||0;point=K.spritePoint({...p,x:2*center-p.x,mirrorX:false},u,v);point=[2*center-point[0],point[1]];}else point=K.spritePoint(p,u,v);
  if(p.pullOffset){const axis=[(K.jointUV[0]-p.pivot[0])*p.width,(K.jointUV[1]-p.pivot[1])*p.height],at=[(u-p.pivot[0])*p.width,(v-p.pivot[1])*p.height],along=(at[0]*axis[0]+at[1]*axis[1])/(axis[0]*axis[0]+axis[1]*axis[1]),free=1-ease(along/.5);point=point.map((n,i)=>n+p.pullOffset[i]*free);}
  return point;
 }
 function anchors(q,m){if(!q.struggleMotion)return K.anchors(q,m);const result={};for(const name of Object.keys(m.frames.idle.anchors)){result[name]=[0,0];for(const[id,weight]of Object.entries(q.poses)){const f=m.frames[id],a=f.anchors[name],p=bodyPoint(f,a[0]/f.width,a[1]/f.height,q);result[name][0]+=p[0]*weight;result[name][1]+=p[1]*weight;}}return result;}
 function appendages(q,m){if(!q.finalStrike)return D.appendages(q,m);const r=K.appendages(q,m);if(q.struggleMotion){
   const pull=pullOffset(q);r.anchors=anchors(q,m);Object.assign(r,E.exteriors(q,r.anchors,m.parts));
   // Reflect the approved native accessories with the body, around its lifted socket.
   const originalAnchors=Object.fromEntries(Object.entries(r.anchors).map(([name,p])=>[name,[2*pull[0]-p[0],p[1]]])),original=E.exteriors(q,originalAnchors,m.parts),mirror=p=>({...p,x:2*pull[0]-p.x,mirrorX:true,mirrorCenter:pull[0]});
   r.hair=mirror(original.hair);r.wings=original.wings.map(mirror);r.solid[3]=mirror(original.solid[3]);r.solid[4]=mirror(original.solid[4]);
   // The buried half stays fixed; only the exposed shell flexes toward the rising hips.
   r.solid[0].x-=pull[0];r.solid[0].y-=pull[1];r.solid[0].pullOffset=pull;
  }const abd=r.solid[0],stinger=r.solid[1];
  // Both painted axes follow the flight direction, including the buried segment.
  const axis=[(K.jointUV[0]-abd.pivot[0])*abd.width,(K.jointUV[1]-abd.pivot[1])*abd.height];abd.angle=pierceAngle-Math.atan2(axis[1],axis[0])-q.rotation;
  const joint=K.spritePoint(abd,...K.jointUV);stinger.x=joint[0];stinger.y=joint[1];const stingerAxis=[(K.tipUV[0]-stinger.pivot[0])*stinger.width,(K.tipUV[1]-stinger.pivot[1])*stinger.height];stinger.angle=pierceAngle-Math.atan2(stingerAxis[1],stingerAxis[0])-q.rotation;
  const tip=K.spritePoint(stinger,...K.tipUV),half=K.spritePoint(abd,(abd.pivot[0]+K.jointUV[0])/2,(abd.pivot[1]+K.jointUV[1])/2),settled=ease((q.time-rules.impact)/rules.settle),contact=tip.map((v,i)=>v+(half[i]-v)*settled),rot=E.rotate(...contact,q.rotation),position=q.strikePoint.map((v,i)=>v-rot[i]*K.scale);
  r.hair.sway=ageSway(q.time);r.hair.drag=q.time<rules.impact?12:2;r.hair.drift=q.time<rules.impact?22:0;r.hair.angle=q.time<rules.impact?.16:0;
  if(q.dizzy||q.struggling){r.hair.angle=-q.rotation*.5;r.hair.sway=q.struggling?11+9*q.struggleMotion.effort:11;r.solid[3].sway=6;r.solid[4].sway=6;}
  r.solid[2].angle=abd.angle;return{...r,position,tip,burialPoint:half,worldBurialPoint:position.map((v,i)=>v+E.rotate(...half,q.rotation)[i]*K.scale),worldTip:position.map((v,i)=>v+E.rotate(...tip,q.rotation)[i]*K.scale)};
 }
 function ageSway(t){return t<rules.impact?15:6;}
 const api={...D,duration:rules.end,rules,pierceAngle,bodyPoint,spritePoint,anchors,struggle,player,exposedPlayer,damageEvents,state,appendages,impactWave,hit,impactHit};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.RootkitFinalStrike=api;
})(globalThis);


/* Source: docs/art/previews/rootkit-bee-v15-attack-kit/rig.js */
/* Whole paintings deform locally; only exterior appendages are separate. */
(function(root){
 'use strict';
 function create(images,manifest,model=RootkitBeeKit){
  const K=model,actor=document.createElement('canvas'),half=K.actorSize/2;actor.width=actor.height=K.actorSize;
  const gl=actor.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:true,preserveDrawingBuffer:true}),fallback=gl?null:actor.getContext('2d'),textures={},grids={};
  let buffer,opacityUniform,energyUniform,timeUniform,premultUniform,floorClipUniform,bodyBuffer;
  if(gl){
   const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
   const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,'attribute vec2 position;attribute vec2 tex;varying vec2 uv;varying vec2 local;void main(){uv=tex;local=vec2(position.x,-position.y)*'+half.toFixed(1)+';gl_Position=vec4(position,0.,1.);}'));
   gl.attachShader(program,shader(gl.FRAGMENT_SHADER,'precision mediump float;uniform sampler2D art;uniform float opacity;uniform float energy;uniform float clock;uniform float premult;uniform vec4 floorClip;varying vec2 uv;varying vec2 local;void main(){if(floorClip.w>.5&&dot(local,floorClip.xy)>floorClip.z)discard;vec4 c=texture2D(art,uv);float red=smoothstep(.18,.46,c.r-max(c.g,c.b));float pass=pow(max(0.,sin(uv.y*15.-clock*13.)),5.);vec3 rgb=c.rgb*(1.+energy*red*(.25+.7*pass));gl_FragColor=vec4(rgb*mix(c.a,1.,premult)*opacity,c.a*opacity);}'));
   gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   for(const[name,offset]of[['position',0],['tex',8]]){const at=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(at);gl.vertexAttribPointer(at,2,gl.FLOAT,false,16,offset);}
   opacityUniform=gl.getUniformLocation(program,'opacity');energyUniform=gl.getUniformLocation(program,'energy');timeUniform=gl.getUniformLocation(program,'clock');premultUniform=gl.getUniformLocation(program,'premult');floorClipUniform=gl.getUniformLocation(program,'floorClip');gl.uniform1i(gl.getUniformLocation(program,'art'),0);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0);
   for(const name of[...Object.keys(manifest.frames).map(id=>'body:'+id),...Object.keys(manifest.frames).filter(id=>manifest.frames[id].overlay).map(id=>'face:'+id),...Object.keys(manifest.parts)]){const im=images[name],tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);for(const p of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);for(const p of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);textures[name]=tex;}
   const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,K.actorSize,K.actorSize,0,gl.RGBA,gl.UNSIGNED_BYTE,null);for(const p of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);for(const p of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);textures.composite=tex;bodyBuffer=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,bodyBuffer);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Whole-body composite unavailable');gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  }
  function mesh(nx,ny){const key=nx+':'+ny;if(grids[key])return grids[key];const points=[],indices=[];for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++)points.push([x/nx,y/ny]);for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const a=y*(nx+1)+x,b=a+1,c=a+nx+1;indices.push(a,c,b,b,c,c+1);}const m={points,indices:new Uint16Array(indices),data:new Float32Array(points.length*4)};if(gl){m.buffer=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.buffer);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.indices,gl.STATIC_DRAW);}return grids[key]=m;}
  function draw(name,map,opacity=1,energy=0,time=0,nx=5,ny=8,clip){
   if(opacity<.002)return;
   if(!gl){const p=map(0,0),r=map(1,0),b=map(0,1),im=images[name];fallback.save();if(clip){fallback.setTransform(1,0,0,1,0,0);fallback.beginPath();const limit=K.actorSize*4;for(const[t,n]of[[-limit,clip[2]],[limit,clip[2]],[limit,-limit],[-limit,-limit]]){const x=half+t*clip[1]+n*clip[0],y=half-t*clip[0]+n*clip[1];fallback.lineTo(x,y);}fallback.closePath();fallback.clip();}fallback.globalAlpha=opacity;fallback.setTransform((r[0]-p[0])/im.width,(r[1]-p[1])/im.width,(b[0]-p[0])/im.height,(b[1]-p[1])/im.height,p[0]+half,p[1]+half);fallback.drawImage(im,0,0);fallback.restore();return;}
   const m=mesh(nx,ny);m.points.forEach(([u,v],i)=>{const p=map(u,v);m.data.set([p[0]/half,-p[1]/half,u,name==='composite'?1-v:v],i*4);});gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,m.data,gl.DYNAMIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.buffer);gl.bindTexture(gl.TEXTURE_2D,textures[name]);gl.uniform1f(opacityUniform,opacity);gl.uniform1f(energyUniform,energy);gl.uniform1f(timeUniform,time);gl.uniform1f(premultUniform,name==='composite'?1:0);gl.uniform4f(floorClipUniform,clip?.[0]||0,clip?.[1]||0,clip?.[2]||0,clip?1:0);gl.drawElements(gl.TRIANGLES,m.indices.length,gl.UNSIGNED_SHORT,0);
  }
  function part(p,opacity=1,energy=0,clip){draw(p.name,(u,v)=>K.spritePoint(p,u,v),opacity,energy,p.time||0,p.hair?20:5,p.hair?28:8,clip);}
  function face(id,q,weight){const f=manifest.frames[id],rect=f.overlay?.rect;if(!rect)return;draw('face:'+id,(u,v)=>K.bodyPoint(f,(rect[0]+u*rect[2])/f.width,(rect[1]+v*rect[3])/f.height,q),weight,0,q.time,24,28);}
  function render(q,longHair=true){
   const r=K.appendages(q,manifest),energy=q.charge*.5+q.burst;
   if(gl){gl.bindFramebuffer(gl.FRAMEBUFFER,bodyBuffer);gl.clear(gl.COLOR_BUFFER_BIT);gl.blendFunc(gl.ONE,gl.ONE);for(const[id,weight]of Object.entries(q.poses))draw('body:'+id,(u,v)=>K.bodyPoint(manifest.frames[id],u,v,q),weight,energy,q.time,32,40);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);for(const[id,weight]of Object.entries(q.poses))face(id,q,weight);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.clear(gl.COLOR_BUFFER_BIT);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);}else fallback.clearRect(0,0,K.actorSize,K.actorSize);
   if(longHair)part(r.hair);r.wings.forEach(p=>part(p,p.alpha,energy));
   const buriedClip=q.buriedFloor?[Math.sin(q.rotation),Math.cos(q.rotation),(q.floor[1]-r.position[1])/K.scale]:undefined;
   r.solid.slice(0,3).forEach(p=>part(p,1,0,buriedClip));
   if(gl)draw('composite',(u,v)=>[(u-.5)*K.actorSize,(v-.5)*K.actorSize],1,0,0,1,1);
   else for(const[id,weight]of Object.entries(q.poses)){draw('body:'+id,(u,v)=>K.bodyPoint(manifest.frames[id],u,v,q),weight,energy,q.time,32,40);face(id,q,weight);}
   r.solid.slice(3).forEach(p=>part(p,1,energy));
   return{canvas:actor,...r};
  }
  return{render,mode:gl?'WebGL mesh':'Canvas',actorSize:K.actorSize};
 }
 root.RootkitBeeRig=Object.freeze({create});
})(globalThis);


/* Source: docs/art/previews/rootkit-bee-v16-ascent-mask/mask-mesh.js */
/* Only deforms pixels from the painted mask; it never draws replacement artwork. */
(function(root){
 'use strict';
 function create(image,manifest,view){
  const K=RootkitBeeKit,B=RootkitAscentMask,size=K.actorSize,half=size/2,canvas=document.createElement('canvas');canvas.width=view?.width||size;canvas.height=view?.height||size;
  const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:true,preserveDrawingBuffer:true});
  if(!gl)throw Error('A prévia da máscara precisa da aceleração gráfica do navegador.');
  const shader=(kind,code)=>{const s=gl.createShader(kind);gl.shaderSource(s,code);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
  const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,'attribute vec2 point;attribute vec2 tex;varying vec2 uv;void main(){uv=tex;gl_Position=vec4(point,0.,1.);}'));
  gl.attachShader(program,shader(gl.FRAGMENT_SHADER,'precision mediump float;uniform sampler2D art;varying vec2 uv;void main(){vec4 c=texture2D(art,uv);gl_FragColor=vec4(c.rgb*c.a,c.a);}'));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
  const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);for(const p of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);for(const p of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
  const buffer=gl.createBuffer(),indexBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);for(const[name,offset]of[['point',0],['tex',8]]){const a=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,16,offset);}gl.uniform1i(gl.getUniformLocation(program,'art'),0);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0);
  const nx=22,ny=24,indices=[];for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const a=y*(nx+1)+x,b=a+1,c=a+nx+1;indices.push(a,c,b,b,c,c+1);}gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuffer);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);const data=new Float32Array((nx+1)*(ny+1)*4);
  function render(q){
   gl.clear(gl.COLOR_BUFFER_BIT);for(const side of[-1,1]){
    const from=side<0?0:manifest.mask.split,to=side<0?manifest.mask.split:1;
    for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++){const u=from+(to-from)*x/nx,v=y/ny,p=B.maskPoint(u,v,side,q.maskClosure,manifest,q);let px=p[0]/half,py=-p[1]/half;
     if(view){const f=manifest.frames.idle;px=((p[0]/f.scale+f.root[0]-view.left)/view.sourceWidth)*2-1;py=1-((p[1]/f.scale+f.root[1]-view.top)/view.sourceHeight)*2;}
     data.set([px,py,u,v],(y*(nx+1)+x)*4);}
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
   }return canvas;
  }
  return{canvas,render};
 }
 root.RootkitMaskMesh={create};
})(globalThis);


/* Source: docs/art/previews/rootkit-bee-v16-ascent-mask/body-charge.js */
/* Retargets only the supplied transparent electricity, using the body's own deformation. */
(function(root){
 'use strict';
 const K=typeof module!=='undefined'?require('../rootkit-bee-v15-attack-kit/model.js'):root.RootkitBeeKit;
 const pins=[
  [[0,0],[0,0]],[[256,0],[1024,0]],[[0,384],[0,1536]],[[256,384],[1024,1536]],
  [[128,30],[546,30]],[[120,53],[545,103]],[[142,78],[644,235]],[[128,94],[614,311]],
  [[102,105],[417,395]],[[151,105],[775,341]],[[66,154],[274,618]],[[186,157],[846,534]],
  [[42,203],[130,784]],[[223,200],[939,711]],[[128,125],[617,529]],[[128,159],[599,697]],
  [[108,191],[435,832]],[[148,194],[708,822]],[[128,263],[604,1062]],[[113,296],[531,1215]],[[111,344],[459,1464]]
 ];
 const basis=(x,y)=>{const r=x*x+y*y;return r<1e-14?0:r*Math.log(r);};
 function solve(a,b){
  const m=a.map((r,i)=>[...r,b[i]]),n=m.length;
  for(let i=0;i<n;i++){let best=i;for(let j=i+1;j<n;j++)if(Math.abs(m[j][i])>Math.abs(m[best][i]))best=j;[m[i],m[best]]=[m[best],m[i]];if(Math.abs(m[i][i])<1e-12)throw Error('Encaixes elétricos degenerados');const d=m[i][i];for(let k=i;k<=n;k++)m[i][k]/=d;for(let j=0;j<n;j++)if(j!==i){const f=m[j][i];for(let k=i;k<=n;k++)m[j][k]-=m[i][k]*f;}}
  return m.map(r=>r[n]);
 }
 const source=pins.map(p=>[p[0][0]/256,p[0][1]/384]),n=pins.length;
 const matrix=Array.from({length:n+3},(_,i)=>Array.from({length:n+3},(_,j)=>i<n&&j<n?basis(source[i][0]-source[j][0],source[i][1]-source[j][1]):i<n?j===n?1:source[i][j-n-1]:j<n?i===n?1:source[j][i-n-1]:0));
 const coefficients=[0,1].map(axis=>solve(matrix,[...pins.map(p=>p[1][axis]),0,0,0]));
 function map(u,v){return coefficients.map(c=>c[n]+c[n+1]*u+c[n+2]*v+source.reduce((s,p,i)=>s+c[i]*basis(u-p[0],v-p[1]),0));}
 function point(u,v,q,manifest){const p=map(u,v),f=manifest.frames.idle;return K.bodyPoint(f,p[0]/f.width,p[1]/f.height,q);}
 const ease=v=>{v=Math.max(0,Math.min(1,v));return v*v*v*(v*(v*6-15)+10);};
 function state(time){
  if(time<.25||time>=2.48)return null;const age=time-.25,charged=age>=1.44,frame=charged?8+Math.floor((age-1.44)/.065)%8:Math.min(15,Math.floor(age/.09));
  return{frame,alpha:ease(age/.20)*(1-ease((time-2.35)/.13)),charged};
 }
 function create(image,manifest){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=K.actorSize;
  const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:true,preserveDrawingBuffer:true});if(!gl)throw Error('O encaixe elétrico precisa da aceleração gráfica.');
  const shader=(kind,text)=>{const s=gl.createShader(kind);gl.shaderSource(s,text);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
  const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,'attribute vec2 point;attribute vec2 tex;varying vec2 uv;void main(){uv=tex;gl_Position=vec4(point,0.,1.);}'));
  gl.attachShader(program,shader(gl.FRAGMENT_SHADER,'precision mediump float;uniform sampler2D art;varying vec2 uv;void main(){vec4 c=texture2D(art,uv);if(c.a<.008)discard;gl_FragColor=vec4(c.rgb*c.a,c.a);}'));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
  const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);for(const p of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);for(const p of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
  const buffer=gl.createBuffer(),index=gl.createBuffer(),nx=32,ny=48,indices=[],mapped=[],data=new Float32Array((nx+1)*(ny+1)*4);
  for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++)mapped.push(map(x/nx,y/ny));
  for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const a=y*(nx+1)+x,b=a+1,c=a+nx+1;indices.push(a,c,b,b,c,c+1);}
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);for(const[name,offset]of[['point',0],['tex',8]]){const a=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,16,offset);}gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);gl.uniform1i(gl.getUniformLocation(program,'art'),0);gl.clearColor(0,0,0,0);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  function render(q,frame){
   const f=manifest.frames.idle;for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++){const i=y*(nx+1)+x,p=mapped[i],at=K.bodyPoint(f,p[0]/f.width,p[1]/f.height,q);data.set([at[0]/(K.actorSize/2),-at[1]/(K.actorSize/2),(frame%4+x/nx)/4,(Math.floor(frame/4)+y/ny)/4],i*4);}
   gl.clear(gl.COLOR_BUFFER_BIT);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);return canvas;
  }
  return{render};
 }
 const api={pins,map,point,state,create};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.RootkitBodyCharge=api;
})(globalThis);


/* Source: docs/art/previews/rootkit-bee-v16-ascent-mask/shockwave.js */
/* Refracts the already painted world in a travelling pressure band. UI stays outside. */
(function(root){
 'use strict';
 const vertex='attribute vec2 point;varying vec2 uv;void main(){uv=point*.5+.5;gl_Position=vec4(point,0.,1.);}';
 const fragment=`precision highp float;
 uniform sampler2D scene;
 uniform vec2 logicalSize;
 uniform vec4 frontA,frontB;
 uniform vec2 shapeA,shapeB;
 uniform vec4 wakeRoute,wakeShape;
 uniform float wakeEdge;
 varying vec2 uv;
 vec2 pressure(vec2 p,vec4 front,vec2 shape){
  vec2 d=vec2(p.x-front.x,(p.y-front.y)/front.w);
  float r=length(d),band=(r-front.z)/shape.x;
  // Compact support: all pixels beyond the band keep their original coordinates.
  if(abs(band)>=3.||r<.001||shape.y==0.)return vec2(0.);
  float displacement=shape.y*sin(band*2.5)*exp(-band*band*1.35);
  vec2 radial=d/r;
  return vec2(radial.x,radial.y*front.w)*displacement;
 }
 float ease(float x){x=clamp(x,0.,1.);return x*x*x*(x*(x*6.-15.)+10.);}
 vec2 vacuum(vec2 p){
  vec2 route=wakeRoute.zw-wakeRoute.xy;float len=length(route);
  if(len<.001||wakeShape.y==0.)return vec2(0.);
  vec2 tangent=route/len,normal=vec2(-tangent.y,tangent.x),d=p-wakeRoute.xy;
  float along=dot(d,tangent)/len,cross=dot(d,normal),band=cross/wakeShape.x;
  if(along<-.05||along>1.05||abs(band)>=2.5)return vec2(0.);
  float ends=ease((along+.05)/.05)*(1.-ease((along-1.)/.05));
  float remaining=ease((along-wakeShape.z)/wakeEdge+.5);
  // Sample outward to compress existing painted pixels toward the empty corridor.
  float pull=wakeShape.y*band*exp(-band*band*.70)*ends*remaining;
  return normal*pull;
 }
 void main(){
  vec2 p=vec2(uv.x*logicalSize.x,(1.-uv.y)*logicalSize.y);
  vec2 shift=pressure(p,frontA,shapeA)+pressure(p,frontB,shapeB)+vacuum(p);
  vec2 sampleUV=clamp(uv+vec2(shift.x/logicalSize.x,-shift.y/logicalSize.y),vec2(0.),vec2(1.));
  gl_FragColor=texture2D(scene,sampleUV);
 }`;
 function offset(point,wave){
  if(!wave)return[0,0];const dx=point[0]-wave.center[0],dy=(point[1]-wave.center[1])/wave.aspect,r=Math.hypot(dx,dy),band=(r-wave.radius)/wave.width;
  if(Math.abs(band)>=3||r<.001||wave.amplitude===0)return[0,0];
  const amount=wave.amplitude*Math.sin(band*2.5)*Math.exp(-band*band*1.35);
  return[dx/r*amount,dy/r*wave.aspect*amount];
 }
 const ease=v=>{v=Math.max(0,Math.min(1,v));return v*v*v*(v*(v*6-15)+10);};
 function vacuumOffset(point,wake){
  if(!wake||!wake.amplitude)return[0,0];const dx=wake.b[0]-wake.a[0],dy=wake.b[1]-wake.a[1],len=Math.hypot(dx,dy);if(len<.001)return[0,0];
  const tangent=[dx/len,dy/len],normal=[-tangent[1],tangent[0]],d=point.map((v,i)=>v-wake.a[i]),along=(d[0]*tangent[0]+d[1]*tangent[1])/len,cross=d[0]*normal[0]+d[1]*normal[1],band=cross/wake.width;
  if(along<-.05||along>1.05||Math.abs(band)>=2.5)return[0,0];
  const ends=ease((along+.05)/.05)*(1-ease((along-1)/.05)),remaining=ease((along-wake.progress)/wake.edge+.5),pull=wake.amplitude*band*Math.exp(-band*band*.70)*ends*remaining;
  return pull===0?[0,0]:normal.map(v=>v*pull);
 }
 function cameraWave(wave,camera,width=960,height=540){
  if(!wave)return null;
  return{...wave,center:[(wave.center[0]-width/2-camera.focusX)*camera.zoom+width/2+camera.shakeX,(wave.center[1]-height/2-camera.focusY)*camera.zoom+height/2+camera.shakeY],radius:wave.radius*camera.zoom,width:wave.width*camera.zoom,amplitude:wave.amplitude*camera.zoom};
 }
 function cameraVacuum(wake,camera){
  if(!wake)return null;const project=p=>cameraWave({center:p,radius:0,width:1,amplitude:0},camera).center;
  return{...wake,a:project(wake.a),b:project(wake.b),width:wake.width*camera.zoom,amplitude:wake.amplitude*camera.zoom};
 }
 function create(width,height){
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const gl=canvas.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:true});
  if(!gl)throw Error('A onda de choque precisa da aceleração gráfica do navegador.');
  const compile=(kind,source)=>{const s=gl.createShader(kind);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
  const program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,vertex));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);const point=gl.getAttribLocation(program,'point');gl.enableVertexAttribArray(point);gl.vertexAttribPointer(point,2,gl.FLOAT,false,0,0);
  const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
  for(const p of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);for(const p of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
  gl.uniform1i(gl.getUniformLocation(program,'scene'),0);gl.uniform2f(gl.getUniformLocation(program,'logicalSize'),960,540);
  const locations=['A','B'].map(id=>({front:gl.getUniformLocation(program,'front'+id),shape:gl.getUniformLocation(program,'shape'+id)}));
  const wakeLocations={route:gl.getUniformLocation(program,'wakeRoute'),shape:gl.getUniformLocation(program,'wakeShape'),edge:gl.getUniformLocation(program,'wakeEdge')};
  function render(scene,waves,wake){
   gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,scene);
   locations.forEach((loc,i)=>{const w=waves[i];gl.uniform4f(loc.front,w?.center[0]||0,w?.center[1]||0,w?.radius||0,w?.aspect||1);gl.uniform2f(loc.shape,w?.width||1,w?.amplitude||0);});
   gl.uniform4f(wakeLocations.route,wake?.a[0]||0,wake?.a[1]||0,wake?.b[0]||0,wake?.b[1]||0);gl.uniform4f(wakeLocations.shape,wake?.width||1,wake?.amplitude||0,wake?.progress||0,0);gl.uniform1f(wakeLocations.edge,wake?.edge||.028);
   gl.viewport(0,0,width,height);gl.drawArrays(gl.TRIANGLES,0,6);return canvas;
  }
  return{render};
 }
 const api={create,offset,cameraWave,vacuumOffset,cameraVacuum};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.RootkitShockwave=Object.freeze(api);
})(globalThis);
