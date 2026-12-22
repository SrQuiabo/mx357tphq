/* One authored pose, original-coordinate cutouts and attached rigid joints.
 * Only hair, cloth and breathing regions receive local texture deformation. */
(()=>{'use strict';
 const W=512,H=640,NX=64,NY=80;
 const definitions=[
 ['throne',[],[256,420],'rigid'],
 ['head',[[238,133],[280,129],[313,153],[302,185],[279,202],[276,224],[259,238],[239,222],[240,200],[226,188]],[259,234],'head'],
 ['hair-left',[[241,185],[216,187],[187,201],[162,222],[179,241],[207,228],[226,217],[242,214]],[232,201],'hair'],
 ['hair-right',[[278,183],[310,195],[339,219],[367,235],[377,262],[395,279],[401,301],[421,322],[409,347],[375,335],[344,320],[316,284],[294,250],[274,222]],[280,206],'hair'],
 ['torso',[[231,239],[260,228],[289,242],[294,274],[280,299],[289,320],[262,336],[224,315],[224,283]],[257,317],'torso'],
 ['bust-left',[[225,250],[234,237],[249,238],[265,251],[266,272],[252,282],[235,278],[225,265]],[245,260],'bust'],
 ['bust-right',[[264,249],[277,242],[292,253],[295,271],[281,286],[265,277],[257,264]],[276,264],'bust'],
 ['upper-arm-left',[[204,221],[224,222],[215,241],[204,260],[188,277],[177,268],[183,247]],[214,233],'upper'],
 ['forearm-left',[[178,273],[163,264],[174,241],[193,226],[213,211],[233,218],[244,231],[237,240],[224,230],[211,235],[197,255]],[183,265],'forearm'],
 ['upper-arm-right',[[289,237],[311,243],[321,266],[339,292],[337,317],[321,321],[301,289],[291,264]],[299,249],'upper'],
 ['forearm-right',[[326,296],[345,295],[372,288],[392,286],[411,287],[421,301],[412,313],[393,314],[369,318],[343,326],[325,319]],[332,311],'forearm'],
 ['thigh',[[226,324],[254,315],[280,320],[295,343],[291,365],[265,366],[247,390],[224,377],[220,350]],[252,337],'thigh'],
 ['shin-back',[[245,357],[266,363],[268,390],[245,440],[222,487],[204,529],[185,559],[173,561],[174,546],[194,504],[211,455],[226,407]],[253,373],'leg'],
 ['shin-front',[[274,335],[293,349],[307,391],[326,427],[348,452],[365,470],[368,486],[353,491],[330,475],[308,442],[288,410],[271,374]],[280,353],'leg'],
 ['cape-left',[[100,365],[132,363],[163,376],[163,407],[166,448],[154,485],[131,491],[110,469],[99,435]],[131,367],'cloth'],
 ['cape-right',[[370,449],[406,449],[418,479],[415,525],[392,552],[367,571],[362,546],[368,504]],[387,453],'cloth']
 ];
 const parts=definitions.map(([name,poly,pivot,material],index)=>({name,poly,pivot,material,index,parent:-1,rect:[0,0,W,H]}));
 const clamp=n=>Math.max(0,Math.min(1,n)),ease=n=>{const t=clamp(n);return t*t*(3-2*t)};
 function signed(x,y,poly){let inside=false,d=Infinity;for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const a=poly[j],b=poly[i],dx=b[0]-a[0],dy=b[1]-a[1],t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1));
  d=Math.min(d,Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy));
  if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside;
 }return inside?d:-d;}
 const priority=[1,5,6,8,10,7,9,13,12,11,4,2,3,14,15];
 function ownership(x,y){return priority.find(i=>signed(x,y,parts[i].poly)>=0)||0;}
 const pulse=(t,a,b,c,d)=>ease((t-a)/(b-a))*(1-ease((t-c)/(d-c)));
 const joints={hip:[257,336],neck:[257,222],shoulderLeft:[214,233],elbowLeft:[183,265],shoulderRight:[299,249],elbowRight:[331,308],kneeBack:[249,373],kneeFront:[275,344],ankleBack:[202,518],ankleFront:[338,451]};
 const rotation=(angle,pivot)=>({c:Math.cos(angle),s:Math.sin(angle),pivot});
 function rotatePoint(x,y,m){const dx=x-m.pivot[0],dy=y-m.pivot[1];return[m.pivot[0]+dx*m.c-dy*m.s,m.pivot[1]+dx*m.s+dy*m.c];}
 function choreography(p={}){
  const t=p.clock||0,intro=p.intro>0,alive=p.rest?0:1-clamp(p.dying||0);
  const arrive=pulse(t,0,.65,1.8,2.9),settle=pulse(t,2.1,2.35,2.5,3.3),rise=pulse(t,2.6,3.6,5.8,7.1),command=intro?pulse(t,3.65,4.8,5.85,7.15):p.command||0;
  const gesture=intro?pulse(t,3.25,4.6,5.7,7.15):p.gesture||0;
  const ready=ease((t-6.25)/.8),cycle=((t-6.3)%3.8+3.8)%3.8,impatience=ready*pulse(cycle,0,.35,1.7,2.35);
  const breath=Math.sin(t*1.7),posture=(intro?-.095*arrive+.065*rise:0)+.012*Math.sin(t*.73)*ready;
  const q={t,alive,breath,gesture,command,impatience,secondary:p.secondary||{},root:[(1.4*Math.sin(t*.73)*ready-.8*command)*alive,(.6*breath+2.8*settle-.9*rise)*alive]};
  q.bones={
   torso:rotation(posture*alive,joints.hip),
   head:rotation(((intro?.14*arrive-.105*rise:0)+.022*Math.sin(t*.81)*ready)*alive,joints.neck),
   upperRight:rotation((-.20*gesture+.012*Math.sin(t*1.1)*ready)*alive,joints.shoulderRight),
   foreRight:rotation((-.46*gesture+.055*command+.028*Math.sin(t*1.35)*ready)*alive,joints.elbowRight),
   upperLeft:rotation(((intro?.11*rise:0)-.13*(p.imperial||0)+.009*Math.sin(t*.9)*ready)*alive,joints.shoulderLeft),
   foreLeft:rotation(((intro?.17*rise:0)-.82*(p.imperial||0)+.013*Math.sin(t*1.05)*ready)*alive,joints.elbowLeft),
   back:rotation((.069*Math.sin(t*3.4-.8)*ready-(intro?.032*arrive:0))*alive,joints.kneeBack),
   front:rotation((.15*Math.sin(t*6.5)*impatience+.013*Math.sin(t*1.9)*ready+(intro?-.045*arrive+.035*command:0))*alive,joints.kneeFront)
  };return q;
 }
 function weightsAt(x,y){
  const d=parts.map(p=>p.index?signed(x,y,p.poly):-Infinity),full=i=>ease((d[i]+10)/10);
  // Arm textures are separate rigid layers. A wide, continuous hair falloff
  // avoids pinching strands against the former arm boundary.
  const guard=ease((-Math.max(d[1],d[5],d[6])-4)/24);
  return{
   torso:ease((334-y)/42),head:ease((x-218)/10)*(1-ease((x-313)/10))*(1-ease((y-230)/18)),
   right:Math.max(full(9),full(10)),foreRight:full(10),left:Math.max(full(7),full(8)),foreLeft:full(8),
   bustL:Math.exp(-(((x-245)/23)**2+((y-262)/25)**2))*ease((y-234)/24)*(1-ease((y-290)/30)),
   bustR:Math.exp(-(((x-276)/23)**2+((y-266)/25)**2))*ease((y-234)/24)*(1-ease((y-290)/30)),
   hair:ease((Math.max(d[2],d[3])+48)/48)*guard*ease((y-202)/112)
  };
 }
 const mixRotate=(x,y,m,w)=>{const p=rotatePoint(x,y,m);return[x+(p[0]-x)*w,y+(p[1]-y)*w];};
 function bodyPoint(x,y,q,w=weightsAt(x,y)){
  let rx=x,ry=y,p;
  // Neck attachment and breathing belong to anatomy; hair has a separate texture.
  p=mixRotate(rx,ry,q.bones.head,.35*ease((240-y)/54));rx=p[0];ry=p[1];
  const chest=(w.bustL*Math.sin(q.t*1.7)+w.bustR*Math.sin(q.t*1.7-.19))/Math.max(1,w.bustL+w.bustR);
  rx+=(x-259)*.013*chest*q.alive;ry-=3.2*chest*q.alive;
  p=mixRotate(rx,ry,q.bones.torso,w.torso);
  return[p[0]+q.root[0],p[1]+q.root[1]];
 }
 function legPoint(x,y,q,name){
  // One rigid rotation around the anatomical knee, applied to the entire limb.
  // No collar, spatially varying angle, scale or secondary hinge in the shin.
  const p=rotatePoint(x,y,q.bones[name]);return[p[0]+q.root[0],p[1]+q.root[1]];
 }
 function bonePoint(x,y,q,name){
  let p=[x,y];
  if(name==='head')p=rotatePoint(...p,q.bones.head);
  if(name==='foreR')p=rotatePoint(...p,q.bones.foreRight);
  if(name==='upperR'||name==='foreR')p=rotatePoint(...p,q.bones.upperRight);
  if(name==='foreL')p=rotatePoint(...p,q.bones.foreLeft);
  if(name==='upperL'||name==='foreL')p=rotatePoint(...p,q.bones.upperLeft);
  p=rotatePoint(...p,q.bones.torso);return[p[0]+q.root[0],p[1]+q.root[1]];
 }
 function capePoint(x,y,q){
  const left=x<256,rootY=left?360:452,f=ease((y-rootY)/100),cloth=q.secondary.cloth||{};
  return[x+(7*Math.sin(q.t*1.35-y*.017+(left?0:1.4))+3*(cloth.x||0))*f*q.alive,
   y+(2.1*Math.sin(q.t*.95-y*.014)+1.3*(cloth.y||0))*f*q.alive];
 }
 function mesh(left,top,width,height,step){
  const nx=width/step,ny=height/step,vertices=[],indices=[];
  for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++){const px=left+x*step,py=top+y*step;vertices.push({x:px,y:py,w:weightsAt(px,py)});}
  for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const a=y*(nx+1)+x,b=a+1,c=a+nx+1;indices.push(a,c,b,b,c,c+1);}
  return{vertices,indices:new Uint16Array(indices)};
 }
 const meshes={body:mesh(160,128,272,272,4),cape:mesh(32,336,448,240,8)};
 // Base and legs are rigid quads; their textures need no dense deformation grid.
 meshes.base={vertices:[{x:0,y:0},{x:W,y:0},{x:0,y:H},{x:W,y:H}],indices:new Uint16Array([0,2,1,1,2,3])};
 for(const name of ['back','front']){const bounds=name==='back'?[160,344,120,240]:[244,320,132,176],[l,t,w,h]=bounds;meshes[name]={vertices:[{x:l,y:t},{x:l+w,y:t},{x:l,y:t+h},{x:l+w,y:t+h}],indices:new Uint16Array([0,2,1,1,2,3])};}
 for(const [name,l,t,w,h]of [['head',224,128,92,116],['upperL',172,216,64,72],['foreL',156,204,92,76],['upperR',284,232,60,100],['foreR',300,280,128,84]])meshes[name]={vertices:[{x:l,y:t},{x:l+w,y:t},{x:l,y:t+h},{x:l+w,y:t+h}],indices:new Uint16Array([0,2,1,1,2,3])};
 const canvasBody=mesh(160,128,272,272,16),canvasCape=mesh(32,336,448,240,16);
 function geometry(parameters={},name='body',coarse=false){
  if(name==='hair')return hairGeometry(parameters,false,coarse);
  const q=choreography(parameters),source=coarse&&name==='body'?canvasBody:coarse&&name==='cape'?canvasCape:meshes[name],data=new Float32Array(source.vertices.length*4);
  source.vertices.forEach((v,n)=>{let p;if(name==='body')p=bodyPoint(v.x,v.y,q,v.w);else if(name==='back'||name==='front')p=legPoint(v.x,v.y,q,name);else if(name==='cape')p=capePoint(v.x,v.y,q);else if(name==='base')p=[v.x,v.y];else p=bonePoint(v.x,v.y,q,name);
   data[n*4]=p[0]/W*2-1;data[n*4+1]=1-p[1]/H*2;data[n*4+2]=v.x/W;data[n*4+3]=v.y/H;
  });return{data,indices:source.indices,q};
 }
 const legGeometry=(p={},name='front')=>geometry(p,name);
 const layerOrder=[['base',0],['cape',4],['hair',0],['body',1],['head',5],['upperL',6],['upperR',8],['foreL',7],['foreR',9],['back',2],['front',3]];
 let renderer=null,failed=false,fallback=null,fallbackTextures=null,fallbackKey=null;
 function create(image,meshSet=meshes,onLost=()=>{renderer=null;failed=true},onRestored=()=>{renderer=null;failed=false}){
  const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
  const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:true,preserveDrawingBuffer:true});
  if(!gl||!gl.VERSION||typeof gl.getParameter(gl.VERSION)!=='string')return null;
  function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
  const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,'attribute vec2 position;attribute vec2 tex;varying vec2 uv;void main(){uv=tex;gl_Position=vec4(position,0.,1.);}'));
  gl.attachShader(program,shader(gl.FRAGMENT_SHADER,'precision mediump float;uniform sampler2D art;uniform float panel;uniform vec2 grid;varying vec2 uv;void main(){vec2 tile=vec2(mod(panel,grid.x),floor(panel/grid.x));vec4 c=texture2D(art,(uv+tile)/grid);gl_FragColor=vec4(c.rgb*c.a,c.a);}'));
  gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  for(const [name,offset]of [['position',0],['tex',8]]){const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,16,offset);}
  const indexBuffers={};for(const [name,m]of Object.entries(meshSet)){const b=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.indices,gl.STATIC_DRAW);indexBuffers[name]=b;}
  gl.activeTexture(gl.TEXTURE0);const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
  for(const target of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,target,gl.LINEAR);
  for(const target of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,target,gl.CLAMP_TO_EDGE);
  gl.uniform1i(gl.getUniformLocation(program,'art'),0);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();onLost();});canvas.addEventListener('webglcontextrestored',onRestored);
  return{canvas,gl,buffer,indexBuffers,texture,grid:gl.getUniformLocation(program,'grid'),panel:gl.getUniformLocation(program,'panel'),key:null};
 }
 function bindArt(r,hairImage,isHair){
  const {gl}=r;
  if(isHair&&!r.hairTexture){r.hairTexture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,r.hairTexture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,hairImage);
   for(const target of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,target,gl.LINEAR);
   for(const target of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,target,gl.CLAMP_TO_EDGE);
  }
  gl.bindTexture(gl.TEXTURE_2D,isHair?r.hairTexture:r.texture);gl.uniform2f(r.grid,isHair?2:4,isHair?1:3);
 }
 function hairPanel(image,panel){const c=document.createElement('canvas');c.width=W;c.height=H;c.getContext('2d').drawImage(image,panel*W,0,W,H,0,0,W,H);return c;}
 function canvasMesh(cx,texture,mesh){
  const d=mesh.data,idx=mesh.indices;
  for(let k=0;k<idx.length;k+=3){const v=[idx[k]*4,idx[k+1]*4,idx[k+2]*4],s=v.map(i=>[d[i+2]*W,d[i+3]*H]),p=v.map(i=>[(d[i]+1)*W/2,(1-d[i+1])*H/2]);
   const ax=s[1][0]-s[0][0],ay=s[1][1]-s[0][1],bx=s[2][0]-s[0][0],by=s[2][1]-s[0][1],det=ax*by-ay*bx;if(Math.abs(det)<.00001)continue;
   const dx=p[1][0]-p[0][0],dy=p[1][1]-p[0][1],ex=p[2][0]-p[0][0],ey=p[2][1]-p[0][1];
   const a=(dx*by-ex*ay)/det,b=(dy*by-ey*ay)/det,c=(ex*ax-dx*bx)/det,e=(ey*ax-dy*bx)/det;
   const center=[(p[0][0]+p[1][0]+p[2][0])/3,(p[0][1]+p[1][1]+p[2][1])/3];
   cx.save();cx.beginPath();for(let n=0;n<3;n++){const vx=p[n][0]-center[0],vy=p[n][1]-center[1],len=Math.hypot(vx,vy)||1;const x=p[n][0]+vx/len*.35,y=p[n][1]+vy/len*.35;if(n)cx.lineTo(x,y);else cx.moveTo(x,y);}cx.closePath();cx.clip();
   cx.transform(a,b,c,e,p[0][0]-a*s[0][0]-c*s[0][1],p[0][1]-b*s[0][0]-e*s[0][1]);cx.drawImage(texture,0,0);cx.restore();
  }
 }
 function surface(image,parameters={},hairImage){
  if(!image.complete||!image.naturalWidth||hairImage&&(!hairImage.complete||!hairImage.naturalWidth))return null;
  if(!renderer&&!failed){try{renderer=create(image);if(!renderer)failed=true;}catch(error){console.warn('Rootkit articulated fallback',error);failed=true;}}
  const key=JSON.stringify(parameters)+!!hairImage;
  if(failed){
   if(!fallback){fallback=document.createElement('canvas');fallback.width=W;fallback.height=H;fallbackTextures=Array.from({length:10},(_,i)=>{const c=document.createElement('canvas');c.width=W;c.height=H;c.getContext('2d').drawImage(image,i%4*W,Math.floor(i/4)*H,W,H,0,0,W,H);return c;});}
   if(hairImage&&!fallbackTextures.hair)fallbackTextures.hair=hairPanel(hairImage,0);
   if(key!==fallbackKey){const cx=fallback.getContext('2d');cx.clearRect(0,0,W,H);for(const [name,panel]of layerOrder){if(parameters.throneHidden&&name==='base'||name==='hair'&&!hairImage)continue;canvasMesh(cx,name==='hair'?fallbackTextures.hair:fallbackTextures[panel],name==='hair'?hairGeometry(parameters,false,true):geometry(parameters,name,true));}fallbackKey=key;}return fallback;
  }
  if(key!==renderer.key){const {gl}=renderer;gl.bindBuffer(gl.ARRAY_BUFFER,renderer.buffer);gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
   for(const [name,panel]of layerOrder){if(parameters.throneHidden&&name==='base'||name==='hair'&&!hairImage)continue;const m=name==='hair'?hairGeometry(parameters):geometry(parameters,name);bindArt(renderer,hairImage,name==='hair');gl.uniform1f(renderer.panel,panel);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,renderer.indexBuffers[name]);gl.bufferData(gl.ARRAY_BUFFER,m.data,gl.DYNAMIC_DRAW);gl.drawElements(gl.TRIANGLES,m.indices.length,gl.UNSIGNED_SHORT,0);}renderer.key=key;
  }return renderer.canvas;
 }
 // The levitating pose has its own anatomical joints, textures and GPU cache.
 // Its arms never share the hair mesh and each calf rotates at its real knee.
 const floatingJoints={hip:[256,326],hipFront:[245,320],hipBack:[270,334],neck:[256,215],shoulderLeft:[211,229],elbowLeft:[192,266],shoulderRight:[292,244],elbowRight:[315,283],kneeFront:[277,384],kneeBack:[285,418]};
 const floatBounds={backing:[96,160,320,448],body:[96,160,320,448],cape:[48,240,416,384],head:[208,112,112,112],upperL:[176,208,64,80],foreL:[96,232,112,64],upperR:[272,224,64,80],foreR:[304,240,128,80],front:[192,360,112,192],back:[248,384,80,240],frontThigh:[208,296,112,112],backThigh:[256,376,80,64]};
 const floatLayerOrder=[['backing',0],['cape',4],['backThigh',11],['frontThigh',10],['hair',1],['body',1],['head',5],['upperL',6],['upperR',8],['foreL',7],['foreR',9],['back',2],['front',3]];
 const floatMeshes={};for(const [name,b]of Object.entries(floatBounds)){const[l,t,w,h]=b;if(name==='body'||name==='backing'||name==='cape'||name.endsWith('Thigh'))floatMeshes[name]=mesh(l,t,w,h,8);else floatMeshes[name]={vertices:[{x:l,y:t},{x:l+w,y:t},{x:l,y:t+h},{x:l+w,y:t+h}],indices:new Uint16Array([0,2,1,1,2,3])};}
 function floatingChoreography(p={}){
  const t=p.clock||0,alive=p.rest?0:1-clamp(p.dying||0),gesture=p.gesture||0,command=p.command||0,summon=clamp(p.summon||0);
  // Lead from the hip, let the knee settle a moment later, then lower the leg
  // more slowly. Both curves rest before wrapping, so the pose never snaps.
  const cycle=((t%4.8)+4.8)%4.8,legLift=pulse(cycle,.22,1.28,1.9,4.3)*(1-.35*summon),kneeLift=pulse(cycle,.30,1.36,1.98,4.38)*(1-.35*summon);
  const hipSway=Math.sin(t*.82)*(1-.55*summon),shoulderSway=Math.sin(t*.82-.28)*(1-.85*summon),wristFollow=Math.sin(t*.82-.60)*(1-.85*summon);
  const castDraw=clamp(p.castDraw||0),castThrow=clamp(p.castThrow||0),castSide=p.castSide<0?-1:1;
  const left=castSide<0?1:0,right=1-left,turn=castSide*(.025*castDraw-.045*castThrow);
  const q={t,alive,summon,legLift,kneeLift,castDraw,castThrow,secondary:p.secondary||{},root:[4.6*hipSway*alive,(1.35*Math.sin(t*1.64-.35)-1.4*legLift)*alive]};
  // The shoulders lean against the hip sway; the head and relaxed hands lag
  // behind that turn. Casting and raised-arm summons retain their own gestures.
  q.bones={torso:rotation((-.044*hipSway-.018*legLift+.016*command+.018*summon+turn)*alive,floatingJoints.hip),head:rotation((-.025*gesture+.038*hipSway+.014*Math.sin(t*.82-.55)-.06*summon-turn*.65)*alive,floatingJoints.neck),
   upperLeft:rotation((1.26*summon-.10*gesture+.040*shoulderSway+left*(.12*castDraw-.16*castThrow))*alive,floatingJoints.shoulderLeft),foreLeft:rotation((-.08*summon+.14*gesture+.050*wristFollow+left*(.82*castDraw-.26*castThrow))*alive,floatingJoints.elbowLeft),
   upperRight:rotation((-1.21*summon+.10*gesture-.040*shoulderSway+right*(-.12*castDraw+.16*castThrow))*alive,floatingJoints.shoulderRight),foreRight:rotation((-.18*summon-.16*gesture-.050*wristFollow+right*(-.82*castDraw+.26*castThrow))*alive,floatingJoints.elbowRight),
   frontThigh:rotation((-.50*legLift+.018*hipSway)*alive,floatingJoints.hipFront),backThigh:rotation((.030*Math.sin(t*.82-.8)-.040*legLift)*alive,floatingJoints.hipBack),
   front:rotation((.025*Math.sin(t*.82-.45)+.84*kneeLift+.015*castDraw)*alive,floatingJoints.kneeFront),back:rotation((.040*Math.sin(t*.82-1)-.025*legLift)*alive,floatingJoints.kneeBack)};
  return q;
 }
 function floatingThighPoint(px,py,q,name){
  // Skin at the hip stays attached to the waist. The entire knee follows the
  // thigh; the calf and boot then inherit that exact same parent transform.
  if(name==='frontThigh'){
   // A small circular collar stays attached at the hip. Outside it, rotate
   // the actual thigh, rather than shortening skin with a linear position mix.
   // Radial rotation preserves every point's distance from the hip and avoids
   // compressing the outer thigh when the knee is lifted further forward.
   const bone=q.bones.frontThigh,r=Math.hypot(px-bone.pivot[0],py-bone.pivot[1]);
   return rotatePoint(px,py,rotation(Math.atan2(bone.s,bone.c)*ease((r-18)/38),bone.pivot));
  }
  return mixRotate(px,py,q.bones.backThigh,ease((py-388)/23));
 }
 function floatingPoint(px,py,q,name){
  let p=[px,py];
  if(name==='body'||name==='backing'){
   const chest=name==='body'?Math.exp(-(((px-246)/26)**2+((py-247)/24)**2))+Math.exp(-(((px-276)/23)**2+((py-253)/24)**2)):0;
   const breath=Math.sin(q.t*1.7),follow=Math.sin(q.t*.8-.4)*.22+q.castThrow*.2;
   p[1]-=(2.5*breath+follow)*chest*q.alive;p[0]+=(px-259)*.006*breath*chest*q.alive;
  }else if(name==='cape'){
   const w=ease((py-274)/230),cloth=q.secondary.cloth||{};p[0]+=(14*Math.sin(q.t*1.25-py*.012)+4*(cloth.x||0))*w*q.alive;p[1]+=(4*Math.sin(q.t*1.1-py*.013)+1.5*Math.sin(q.t*.8-.6))*w*q.alive;
  }else if(name.endsWith('Thigh')){
   p=floatingThighPoint(...p,q,name);
  }else{
   if(name==='front'||name==='back'){p=rotatePoint(...p,q.bones[name]);p=rotatePoint(...p,q.bones[name+'Thigh']);}
   if(name==='head')p=rotatePoint(...p,q.bones.head);
   if(name==='foreL')p=rotatePoint(...p,q.bones.foreLeft);if(name==='foreR')p=rotatePoint(...p,q.bones.foreRight);
   if(name==='upperL'||name==='foreL')p=rotatePoint(...p,q.bones.upperLeft);if(name==='upperR'||name==='foreR')p=rotatePoint(...p,q.bones.upperRight);
  }
  p=rotatePoint(...p,q.bones.torso);return[p[0]+q.root[0],p[1]+q.root[1]];
 }
 function floatingGeometry(p={},name='body',coarse=false){
  if(name==='hair')return hairGeometry(p,true,coarse);
  const q=floatingChoreography(p),b=floatBounds[name],source=coarse&&(name==='body'||name==='backing'||name==='cape')?mesh(...b,16):floatMeshes[name],data=new Float32Array(source.vertices.length*4);
  source.vertices.forEach((v,n)=>{const a=floatingPoint(v.x,v.y,q,name);data[n*4]=a[0]/W*2-1;data[n*4+1]=1-a[1]/H*2;data[n*4+2]=v.x/W;data[n*4+3]=v.y/H;});return{data,indices:source.indices,q};
 }
 let floatRenderer=null,floatFailed=false,floatCanvas=null,floatTextures=null,floatKey=null,expressionCanvas=null;
 function floatingSurface(image,parameters={},heads,hairImage){
  if(!image.complete||!image.naturalWidth||hairImage&&(!hairImage.complete||!hairImage.naturalWidth))return null;
  if(!floatRenderer&&!floatFailed){try{floatRenderer=create(image,floatMeshes,()=>{floatRenderer=null;floatFailed=true;floatKey=null},()=>{floatRenderer=null;floatFailed=false;floatKey=null});if(!floatRenderer)floatFailed=true;}catch(_){floatFailed=true;}}
  const key=JSON.stringify(parameters)+!!hairImage;let result;
  if(floatFailed){
   if(!floatCanvas){floatCanvas=document.createElement('canvas');floatCanvas.width=W;floatCanvas.height=H;floatTextures=Array.from({length:12},(_,i)=>{const c=document.createElement('canvas');c.width=W;c.height=H;c.getContext('2d').drawImage(image,i%4*W,Math.floor(i/4)*H,W,H,0,0,W,H);return c;});}
   if(hairImage&&!floatTextures.hair)floatTextures.hair=hairPanel(hairImage,1);
   if(floatKey!==key){const cx=floatCanvas.getContext('2d');cx.clearRect(0,0,W,H);for(const[name,panel]of floatLayerOrder){if(name==='hair'&&!hairImage)continue;canvasMesh(cx,name==='hair'?floatTextures.hair:floatTextures[panel],name==='hair'?hairGeometry(parameters,true,true):floatingGeometry(parameters,name,true));}floatKey=key;}result=floatCanvas;
  }else{
   if(floatRenderer.key!==key){const{gl}=floatRenderer;gl.bindBuffer(gl.ARRAY_BUFFER,floatRenderer.buffer);gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
    for(const[name,panel]of floatLayerOrder){if(name==='hair'&&!hairImage)continue;const m=name==='hair'?hairGeometry(parameters,true):floatingGeometry(parameters,name);bindArt(floatRenderer,hairImage,name==='hair');gl.uniform1f(floatRenderer.panel,panel);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,floatRenderer.indexBuffers[name]);gl.bufferData(gl.ARRAY_BUFFER,m.data,gl.DYNAMIC_DRAW);gl.drawElements(gl.TRIANGLES,m.indices.length,gl.UNSIGNED_SHORT,0);}floatRenderer.key=key;
   }result=floatRenderer.canvas;
  }
  if(!heads?.complete||!heads.naturalWidth||!(parameters.expression>0))return result;
  if(!expressionCanvas){expressionCanvas=document.createElement('canvas');expressionCanvas.width=W;expressionCanvas.height=H;}
  const cx=expressionCanvas.getContext('2d'),q=floatingChoreography(parameters);cx.clearRect(0,0,W,H);cx.drawImage(result,0,0);cx.save();cx.translate(...q.root);
  for(const bone of [q.bones.torso,q.bones.head]){cx.translate(...bone.pivot);cx.rotate(Math.atan2(bone.s,bone.c));cx.translate(-bone.pivot[0],-bone.pivot[1]);}
  cx.drawImage(heads,Math.min(3,parameters.expression|0)*W,0,W,H,0,0,W,H);cx.restore();return expressionCanvas;
 }
 // Six guide chains deform one continuous painted surface. The scalp is pinned;
 // no body pixel or arm joint participates in this material's simulation.
 const hairGuides={seated:[
  [[244,195],[222,199],[200,209],[183,221],[173,237]],[[241,198],[221,209],[208,224],[195,240],[181,262]],[[242,201],[228,214],[216,232],[204,253],[187,272]],
  [[278,191],[305,198],[330,216],[345,242],[369,269]],[[280,196],[310,218],[342,250],[374,284],[401,317]],[[273,204],[291,238],[319,278],[350,312],[384,340]]
 ],floating:[
  [[241,183],[200,197],[157,227],[130,266],[123,321]],[[245,187],[206,212],[176,250],[164,299],[147,347]],[[248,190],[220,220],[208,252],[196,282],[186,313]],
  [[271,180],[316,191],[360,214],[389,250],[397,299]],[[274,186],[318,215],[351,247],[381,288],[389,342]],[[268,193],[291,218],[313,263],[338,307],[359,351]]
 ]};
 const signedClamp=(v,limit)=>Math.max(-limit,Math.min(limit,v)),hairStep=1/120,hairLimits=[.06,.145,.25,.34];
 function hairUpdate(enemy,dt,input={}){
  if(!(dt>0)&&enemy.rootkitHairState)return enemy.rootkitHairState;
  const floating=!!input.floating,guides=hairGuides[floating?'floating':'seated'];
  const state=enemy.rootkitHairState||(enemy.rootkitHairState={angles:Array(24).fill(0),velocities:Array(24).fill(0),vx:0,vy:0,accumulator:0,time:input.clock||0,turn:input.turn||0});
  const turn=input.turn||0,angular=signedClamp(Math.atan2(Math.sin(turn-state.turn),Math.cos(turn-state.turn))/Math.max(dt,.001),3);state.turn=turn;
  state.accumulator+=Math.max(0,dt);
  while(state.accumulator+1e-10>=hairStep){
   state.accumulator-=hairStep;state.time+=hairStep;
   const beforeX=state.vx,beforeY=state.vy,follow=1-Math.exp(-hairStep/.11);
   state.vx+=(signedClamp(input.vx||0,700)-state.vx)*follow;state.vy+=(signedClamp(input.vy||0,700)-state.vy)*follow;
   const forceX=state.vx/190*.30+signedClamp((state.vx-beforeX)/hairStep,2000)/1700*.12;
   const forceY=state.vy/230*.24+signedClamp((state.vy-beforeY)/hairStep,2000)/1700*.095;
   for(let strand=0;strand<6;strand++)for(let segment=0;segment<4;segment++){
    const n=strand*4+segment,a=guides[strand][segment],b=guides[strand][segment+1],dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy),gain=[.10,.42,.76,1.08][segment];
    const breeze=(.028*Math.sin(state.time*1.8-strand*.61-segment*.48)+.018*Math.sin(state.time*.83+strand*1.17))*(segment+1)*.55;
    const target=signedClamp((dy/length*forceX-dx/length*forceY-angular*.11)*gain+breeze+(segment?state.angles[n-1]*.28:0),hairLimits[segment]);
    const omega=17-segment*3,damping=.56;
    state.velocities[n]+=(omega*omega*(target-state.angles[n])-2*damping*omega*state.velocities[n])*hairStep;
    state.angles[n]+=state.velocities[n]*hairStep;
    if(Math.abs(state.angles[n])>hairLimits[segment]){state.angles[n]=signedClamp(state.angles[n],hairLimits[segment]);state.velocities[n]*=.25;}
   }
  }return state;
 }
 function hairNodes(p={},floating=false){
  const guides=hairGuides[floating?'floating':'seated'],q=floating?floatingChoreography(p):choreography(p);
  return guides.map((rest,s)=>{const nodes=[rest[0].slice()],angles=[];for(let k=0;k<4;k++){
   const angle=p.rest?0:(p.hairPhysics?.[s*4+k]??((.026*Math.sin(q.t*1.8-s*.61-k*.48)+.016*Math.sin(q.t*.83+s*1.17))*(k+1)*.55-(q.secondary.hair?.x||0)*.12*k))*q.alive;
   angles.push(angle);const dx=rest[k+1][0]-rest[k][0],dy=rest[k+1][1]-rest[k][1],c=Math.cos(angle),sn=Math.sin(angle);
   nodes.push([nodes[k][0]+dx*c-dy*sn,nodes[k][1]+dx*sn+dy*c]);
  }nodes.bends=[angles[0],(angles[0]+angles[1])/2,(angles[1]+angles[2])/2,(angles[2]+angles[3])/2,angles[3]];return nodes;});
 }
 function hairInfluences(x,y,guides){
  const result=guides.map(rest=>{let best;
   for(let k=0;k<4;k++){const a=rest[k],b=rest[k+1],dx=b[0]-a[0],dy=b[1]-a[1],u=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)),px=a[0]+u*dx,py=a[1]+u*dy,d=(x-px)**2+(y-py)**2;
    if(!best||d<best.d)best={k,u,d,offset:[x-px,y-py]};
   }return best;
  });const nearest=Math.min(...result.map(a=>a.d));let sum=0;
  result.forEach(a=>{a.weight=Math.exp(-(a.d-nearest)/(2*28**2));sum+=a.weight;});result.forEach(a=>a.weight/=sum);return result;
 }
 function hairMesh(floating,step){const m=mesh(96,160,336,224,step),guides=hairGuides[floating?'floating':'seated'];for(const v of m.vertices)v.hair=hairInfluences(v.x,v.y,guides);return m;}
 const seatedHairMesh=hairMesh(false,8),floatingHairMesh=hairMesh(true,8),seatedHairCoarse=hairMesh(false,16),floatingHairCoarse=hairMesh(true,16);
 meshes.hair=seatedHairMesh;floatMeshes.hair=floatingHairMesh;
 function hairPoint(x,y,q,nodes,floating=false,influences=hairInfluences(x,y,hairGuides[floating?'floating':'seated'])){
  const guides=hairGuides[floating?'floating':'seated'];let rx=0,ry=0;
  influences.forEach((a,s)=>{const rest=guides[s],chain=nodes[s],k=a.k,dx=chain[k+1][0]-chain[k][0],dy=chain[k+1][1]-chain[k][1];
   const start=chain.bends[k],angle=start+(chain.bends[k+1]-start)*a.u,c=Math.cos(angle),sn=Math.sin(angle);
   rx+=(chain[k][0]+dx*a.u+a.offset[0]*c-a.offset[1]*sn)*a.weight;ry+=(chain[k][1]+dy*a.u+a.offset[0]*sn+a.offset[1]*c)*a.weight;
  });
  const pin=ease((Math.hypot(x-256,y-(floating?190:198))-22)/68);let p=[x+(rx-x)*pin,y+(ry-y)*pin];
  p=rotatePoint(...p,q.bones.head);p=rotatePoint(...p,q.bones.torso);return[p[0]+q.root[0],p[1]+q.root[1]];
 }
 function hairGeometry(p={},floating=false,coarse=false){
  const q=floating?floatingChoreography(p):choreography(p),nodes=hairNodes(p,floating),source=floating?(coarse?floatingHairCoarse:floatingHairMesh):(coarse?seatedHairCoarse:seatedHairMesh),data=new Float32Array(source.vertices.length*4);
  source.vertices.forEach((v,n)=>{const a=hairPoint(v.x,v.y,q,nodes,floating,v.hair);data[n*4]=a[0]/W*2-1;data[n*4+1]=1-a[1]/H*2;data[n*4+2]=v.x/W;data[n*4+3]=v.y/H;});return{data,indices:source.indices,q};
 }
 // Four authored collapse poses. Local fields leave the planted palms/knees
 // fixed; breathing, crown/head, hair and velvet have separate small motions.
 const furyHeads=[[303,385],[351,413],[355,469],[346,461]];
 const furySupports=[[[246,548]],[[246,548],[399,555]],[[246,548],[293,587],[401,586]],[[246,548],[294,587],[403,582]]];
 const furyMesh=mesh(0,0,W,H,8),furyCoarse=mesh(0,0,W,H,16);
 let furyRenderer=null,furyFailed=false,furyCanvas=null,furyTextures=null,furyKey=null;
 function furyPoint(px,py,p={}){
  const frame=Math.max(0,Math.min(3,p.frame|0)),head=furyHeads[frame],t=p.clock||0,rage=p.rage||0;
  const bump=(cx,cy,rx,ry)=>{const d=((px-cx)/rx)**2+((py-cy)/ry)**2;return d>=1?0:(1-d)**2;};
  let pin=1;for(const a of furySupports[frame]){const d=Math.min(1,Math.hypot(px-a[0],py-a[1])/24);pin*=d*d*(3-2*d);}
  const face=bump(head[0],head[1]-16,48,77),chest=bump(282,493,90,58);
  // Hair is above/alongside the shoulders; the forearms below it never inherit
  // the oscillation. The roots around the face keep the head's motion.
  const hair=bump(176,405,125,75)+bump(431,465,52,68),cloth=bump(128,535,103,47)+bump(458,554,47,32);
  const breath=Math.sin(t*3.5),shake=Math.sin(t*19)*rage*.6;
  const dx=pin*(face*Math.sin(t*1.65)*1.6+hair*Math.sin(t*2.8+py*.014)*(2+rage*4)+cloth*Math.sin(t*2.1+px*.012)*2);
  const dy=pin*(-face*(breath*.8+rage*1.1)-chest*breath*1.5-hair*(rage*4+Math.sin(t*2.4+px*.018)*2)+cloth*Math.sin(t*2.7+px*.02)*1.5+chest*shake);
  return[px+dx,py+dy];
 }
 function furyGeometry(p={},coarse=false){
  const m=coarse?furyCoarse:furyMesh,data=new Float32Array(m.vertices.length*4);
  m.vertices.forEach((v,i)=>{const a=furyPoint(v.x,v.y,p);data[i*4]=a[0]/W*2-1;data[i*4+1]=1-a[1]/H*2;data[i*4+2]=v.x/W;data[i*4+3]=v.y/H;});return{data,indices:m.indices};
 }
 function furySurface(image,p={}){
  if(!image.complete||!image.naturalWidth)return null;
  if(!furyRenderer&&!furyFailed){try{furyRenderer=create(image,{fury:furyMesh},()=>{furyRenderer=null;furyFailed=true;furyKey=null},()=>{furyRenderer=null;furyFailed=false;furyKey=null});if(!furyRenderer)furyFailed=true;}catch(_){furyFailed=true;}}
  const key=JSON.stringify(p),panel=Math.max(0,Math.min(3,p.frame|0));
  if(furyFailed){
   if(!furyCanvas){furyCanvas=document.createElement('canvas');furyCanvas.width=W;furyCanvas.height=H;furyTextures=Array.from({length:4},(_,i)=>{const c=document.createElement('canvas');c.width=W;c.height=H;c.getContext('2d').drawImage(image,i%2*W,Math.floor(i/2)*H,W,H,0,0,W,H);return c;});}
   if(furyKey!==key){const cx=furyCanvas.getContext('2d');cx.clearRect(0,0,W,H);canvasMesh(cx,furyTextures[panel],furyGeometry(p,true));furyKey=key;}return furyCanvas;
  }
  const r=furyRenderer;if(r.key!==key){const{gl}=r,m=furyGeometry(p);gl.bindBuffer(gl.ARRAY_BUFFER,r.buffer);gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.bindTexture(gl.TEXTURE_2D,r.texture);gl.uniform2f(r.grid,2,2);gl.uniform1f(r.panel,panel);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,r.indexBuffers.fury);gl.bufferData(gl.ARRAY_BUFFER,m.data,gl.DYNAMIC_DRAW);gl.drawElements(gl.TRIANGLES,m.indices.length,gl.UNSIGNED_SHORT,0);r.key=key;}return r.canvas;
 }
 // Cocoon coordinates use the same normalized rig surface. Texture UVs retain
 // each landscape frame's aspect ratio when the surface is drawn in the world.
 const cocoonRoots=[[104,169],[256,223],[412,175]],cocoonMesh=mesh(0,0,W,H,16),cocoonCoarse=mesh(0,0,W,H,32);
 function cocoonPoint(px,py,p={}){
  const t=p.clock||0,stage=Math.max(0,Math.min(3,p.frame|0)),ground=1-clamp(p.hoist||0);
  let pin=ease((548-py)/52)*ground+1-ground;
  for(const a of cocoonRoots)pin*=ease((Math.hypot(px-a[0],py-a[1])-12)/34);
  // A soft local wave; the first two poses protect the visible Queen's face
  // and planted palms rather than flexing her anatomy with the cable shell.
  const face=stage<2?1-.94*Math.exp(-(((px-332)/67)**2+((py-290)/125)**2)):1;
  const living=pin*face,breath=Math.sin(t*2.05),wave=Math.sin(t*2.05-px*.012-.35);
  const shock=p.shock||0;
  return[px+living*((px-256)*.008*breath+1.4*wave+2.0*shock*Math.sin(t*43-px*.06)),py+living*(3.1*Math.sin(t*2.05-px*.009)+1.2*(p.beat||0)+2.6*shock*Math.sin(t*39+px*.045))];
 }
 function cocoonGeometry(p={},coarse=false){
  const m=coarse?cocoonCoarse:cocoonMesh,data=new Float32Array(m.vertices.length*4);
  m.vertices.forEach((v,i)=>{const a=cocoonPoint(v.x,v.y,p);data[i*4]=a[0]/W*2-1;data[i*4+1]=1-a[1]/H*2;data[i*4+2]=v.x/W;data[i*4+3]=v.y/H;});return{data,indices:m.indices};
 }
 let cocoonRenderer=null,cocoonFailed=false,cocoonCanvas=null,cocoonKey=null;
 const cocoonTextures=new Map();
 function cocoonSurface(image,p={}){
  if(!image?.complete||!image.naturalWidth)return null;
  if(!cocoonRenderer&&!cocoonFailed){try{cocoonRenderer=create(image,{cocoon:cocoonMesh},()=>{cocoonRenderer=null;cocoonFailed=true;cocoonKey=null;cocoonTextures.clear()},()=>{cocoonRenderer=null;cocoonFailed=false;cocoonKey=null;cocoonTextures.clear()});if(!cocoonRenderer)cocoonFailed=true;}catch(_){cocoonFailed=true;}}
  const key=[image.src,p.frame,Math.round((p.clock||0)*60),Math.round((p.hoist||0)*100),Math.round((p.beat||0)*30),Math.round((p.shock||0)*50)].join(':');
  if(cocoonFailed){
   if(!cocoonCanvas){cocoonCanvas=document.createElement('canvas');cocoonCanvas.width=W;cocoonCanvas.height=H;}
   if(!cocoonTextures.has(image)){const c=document.createElement('canvas');c.width=W;c.height=H;c.getContext('2d').drawImage(image,0,0,W,H);cocoonTextures.set(image,c)}
   if(cocoonKey!==key){const cx=cocoonCanvas.getContext('2d');cx.clearRect(0,0,W,H);canvasMesh(cx,cocoonTextures.get(image),cocoonGeometry(p,true));cocoonKey=key;}return cocoonCanvas;
  }
  const r=cocoonRenderer,{gl}=r;
  if(!cocoonTextures.has(image)){
   const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
   for(const target of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,target,gl.LINEAR);
   for(const target of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,target,gl.CLAMP_TO_EDGE);
   cocoonTextures.set(image,tex);
  }
  if(r.key!==key){const m=cocoonGeometry(p);gl.bindBuffer(gl.ARRAY_BUFFER,r.buffer);gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.bindTexture(gl.TEXTURE_2D,cocoonTextures.get(image));gl.uniform2f(r.grid,1,1);gl.uniform1f(r.panel,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,r.indexBuffers.cocoon);gl.bufferData(gl.ARRAY_BUFFER,m.data,gl.DYNAMIC_DRAW);gl.drawElements(gl.TRIANGLES,m.indices.length,gl.UNSIGNED_SHORT,0);r.key=key;}return r.canvas;
 }
 globalThis.HimikoRootkitRig=Object.freeze({cocoonSurface,cocoonPoint,cocoonGeometry,cocoonRoots,surface,floatingSurface,furySurface,furyPoint,furyGeometry,furySupports,furyHeads,hairUpdate,hairNodes,hairGeometry,hairPoint,hairGuides,hairLimits,floatingGeometry,floatingChoreography,floatingPoint,floatingJoints,ready:()=>true,geometry,legGeometry,legPoint,bodyPoint,bonePoint,choreography,ownership,parts,joints,
  snapshot:()=>({active:!!renderer,fallback:failed,textureOnly:true,authoredPoses:1,parts:16,sharedJoints:true,independentScaling:false,articulatedLegs:2,kneeRotationRigid:true,wholeBody:true,hairGuides:6,hairSegments:24,hairSeparateTexture:true,hairFixedStep:hairStep})});
})();
