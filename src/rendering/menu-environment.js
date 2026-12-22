/* Independent sunset, cloud, city and display layers; authored pixels stay immutable. */
(() => {
  'use strict';
  const W=1672,H=941,TAU=Math.PI*2;
  const assets=Object.freeze({city:'environment-v2/city.png',cloudsFar:'environment-v2/clouds-far.png',cloudsNear:'environment-v2/clouds-near.png'});
  const screens=Object.freeze([
    {name:'HIMIKO',corners:[638,309,710,309,638,360,710,360],kind:0},
    {name:'NEXUS',corners:[849,537,915,537,849,586,915,586],kind:1},
    {name:'LIVE',corners:[585,552,618,552,585,648,618,648],kind:2}
  ]);
  const vertex=`
    precision highp float;
    attribute vec2 aQuad;
    uniform vec4 uTop,uBottom;
    varying vec2 vUV,vWorld;
    void main(){
      vUV=aQuad;vWorld=mix(mix(uTop.xy,uTop.zw,aQuad.x),mix(uBottom.xy,uBottom.zw,aQuad.x),aQuad.y);
      gl_Position=vec4(vWorld.x/${W.toFixed(1)}*2.0-1.0,1.0-vWorld.y/${H.toFixed(1)}*2.0,0.0,1.0);
    }`;
  const fragment=`
    precision highp float;
    uniform sampler2D uImage;
    uniform float uLayer,uTime,uIntensity,uKind,uWater,uLights,uTraffic,uHaze;
    uniform vec4 uTint;
    varying vec2 vUV,vWorld;
    const float TAU=6.28318530718;
    float g(vec2 p,vec2 center,vec2 radius){vec2 d=(p-center)/radius;return exp(-dot(d,d));}
    float circle(vec2 p,float r,float width){return 1.0-smoothstep(width,width+.008,abs(length(p)-r));}
    void main(){
      vec2 p=vWorld;float phase=uTime*TAU/24.0;vec4 c;
      if(uLayer<.5){
        float horizon=smoothstep(30.0,620.0,p.y);
        vec3 sky=mix(vec3(.155,.025,.11),vec3(.86,.055,.14),horizon);
        sky=mix(sky,vec3(1.0,.27,.16),g(p,vec2(1010.0,460.0),vec2(450.0,280.0))*.52);
        sky+=vec3(.055,.006,.012)*g(p,vec2(1400.0,180.0),vec2(800.0,250.0));
        c=vec4(sky,1.0);
      }else if(uLayer<1.5){
        vec2 q=(p-vec2(1004.0,355.0))/108.0;float r=length(q);
        float disk=1.0-smoothstep(.986,1.004,r),halo=exp(-r*r*.72)*.23;
        vec3 solar=mix(vec3(1.0,.48,.22),vec3(1.0,.72,.42),clamp(.5-q.y*.38,0.0,1.0));
        c=vec4(solar,max(disk,halo)*(1.0+.008*sin(phase)*uIntensity));
      }else if(uLayer<2.5){
        c=texture2D(uImage,vUV)*uTint;
      }else if(uLayer<3.5){
        vec2 uv=vUV;
        // Reflections ripple inside the river, before the balcony rail and after the bridges.
        float rail=881.0-p.x*.071;
        float river=g(p,vec2(1010.0,786.0),vec2(160.0,75.0))*smoothstep(728.0,752.0,p.y)*(1.0-smoothstep(rail-25.0,rail-10.0,p.y));
        uv.x+=sin(p.y*.22+phase*5.0)*.85/${W.toFixed(1)}*river*uIntensity*uWater;
        c=texture2D(uImage,uv);
        float warmWindow=smoothstep(.35,.72,c.r)*smoothstep(.09,.26,c.g)*(1.0-smoothstep(.55,.8,c.b));
        float district=g(p,vec2(652.0,455.0),vec2(40.0,76.0))+g(p,vec2(1317.0,596.0),vec2(60.0,150.0));
        c.rgb+=vec3(.035,.019,.007)*warmWindow*district*sin(phase*2.0+.3)*uIntensity*uLights;
        float beacon=g(p,vec2(668.0,43.0),vec2(3.3,4.2))+g(p,vec2(864.0,269.0),vec2(3.0,4.0))*.75+g(p,vec2(187.0,123.0),vec2(4.0,4.0))*.55;
        c.rgb+=vec3(.19,.035,.018)*beacon*(.5+.5*sin(phase*10.0))*uIntensity*uLights;
        float displayGlow=g(p,vec2(674.0,335.0),vec2(68.0,55.0))+g(p,vec2(882.0,565.0),vec2(74.0,46.0))*.6;
        c.rgb+=vec3(.028,.004,.032)*displayGlow*(.75+.25*sin(phase*3.0))*uIntensity*uLights;
        float mist=g(p,vec2(1005.0+25.0*sin(phase),519.0),vec2(385.0,89.0));
        c.rgb=mix(c.rgb,vec3(.57,.15,.24),.034*mist*uIntensity*uHaze);
      }else if(uLayer<4.5){
        // Display graphics animate on their own surfaces; scanlines never cover the scene.
        vec2 q=vUV;float t=phase*uIntensity;
        vec3 base=vec3(.026,.012,.048),emission=vec3(.0);
        if(uKind<.5){
          vec2 ring=(q-vec2(.5,.64))*vec2(1.0,.75);
          float glow=circle(ring,.218,.008)+.45*circle(ring,.158,.004);
          float angle=atan(ring.y,ring.x),arc=smoothstep(.25,.90,.5+.5*cos(angle-t*2.0));
          emission+=vec3(.14,.35,.64)*glow*(.40+.60*arc);
          float pulse=g(q,vec2(.5,.64),vec2(.1,.13))*(.45+.2*sin(t*2.0));
          emission+=vec3(.43,.075,.36)*pulse;
        }else if(uKind<1.5){
          float wave=.62+.065*sin(q.x*18.0+t*4.0)+.03*sin(q.x*34.0-t*6.0);
          emission+=vec3(.15,.70,.65)*(1.0-smoothstep(.012,.029,abs(q.y-wave)));
          float grid=(1.0-smoothstep(.015,.035,abs(fract(q.x*8.0)-.5)))*.06;
          emission+=vec3(.08,.25,.35)*grid;
        }else{
          float bar=1.0-smoothstep(.08,.12,abs(fract(q.y*7.0-t/TAU*2.0)-.5));
          emission+=vec3(.68,.13,.43)*bar*smoothstep(.09,.16,q.x)*(1.0-smoothstep(.78,.91,q.x))*.5;
        }
        vec4 label=texture2D(uImage,q);vec3 screen=base+emission;
        screen=mix(screen,label.rgb,label.a);
        screen*=.96+.04*sin(q.y*340.0);
        float sweep=exp(-pow((q.y-(.5+.45*sin(t)))/.08,2.0));
        c=vec4(screen+vec3(.022,.009,.024)*sweep*uIntensity,1.0);
      }else{
        // Distant traffic follows two fixed bridge lanes; the architecture does not move.
        float traffic=0.0;
        for(int i=0;i<5;i++){
          float f=float(i),s=fract(uTime/24.0+f*.20);
          float x=770.0+440.0*s,y=717.0-39.0*sin(s*3.14159265);
          traffic+=g(p,vec2(x,y),vec2(2.0,1.1));
          float back=fract(-uTime/24.0+f*.20+.09);
          traffic+=g(p,vec2(750.0+400.0*back,725.0-32.0*sin(back*3.14159265)),vec2(1.8,1.0))*.6;
        }
        c=vec4(vec3(1.0,.54,.34),min(.85,traffic)*uIntensity*uTraffic);
      }
      gl_FragColor=c;
    }`;
  function labelTexture(name,kind){
    const canvas=document.createElement('canvas');canvas.width=768;canvas.height=kind===2?1536:576;
    const ctx=canvas.getContext('2d');ctx.textAlign='center';ctx.fillStyle='#ffe3ec';
    ctx.font='800 '+(kind===2?134:113)+'px sans-serif';ctx.fillText(name,384,kind===2?230:163);
    ctx.fillStyle=kind===1?'#88efd9':'#d695c0';ctx.font='600 33px monospace';
    if(kind!==2)ctx.fillText(kind===0?'LAST STAND':'LINK / ONLINE',384,kind===0?525:510);
    ctx.fillStyle='#ea6490';ctx.fillRect(73,kind===2?293:207,622,4);
    return canvas;
  }
  function create(gl,options={}){
    let ready=false,destroyed=false;const textures=[],shaders=[],dimensions={};
    const visible={sun:true,cloudsFar:true,cloudsNear:true,city:true,screens:true,lights:true,water:true,traffic:true,haze:true};
    function shader(type,source){const s=gl.createShader(type);shaders.push(s);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
    const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    const names=['uTop','uBottom','uImage','uLayer','uTime','uIntensity','uTint','uKind','uWater','uLights','uTraffic','uHaze'];
    const locations=Object.fromEntries(names.map(n=>[n,gl.getUniformLocation(program,n)])),attribute=gl.getAttribLocation(program,'aQuad');
    const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW);
    function texture(image){
      const t=gl.createTexture();textures.push(t);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
      for(const [key,value] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,key,value);
      return t;
    }
    const labels=screens.map(s=>texture(labelTexture(s.name,s.kind))),images={};
    const base=options.assetBase||'assets/menu/portrait/';
    const sources=options.sources||Object.fromEntries(Object.entries(assets).map(([key,file])=>[key,base+file]));
    const loaded=(async()=>{
      const results=await Promise.all(Object.entries(assets).map(async([key])=>[key,await options.loadImage(sources[key])]));
      if(destroyed)return false;
      for(const [key,image] of results){dimensions[key]=[image.width,image.height];images[key]=texture(image);}
      ready=true;return true;
    })();
    function draw(layer,rect,tex,tint=[1,1,1,1],kind=0){
      const points=rect.length===8?rect:[rect[0],rect[1],rect[0]+rect[2],rect[1],rect[0],rect[1]+rect[3],rect[0]+rect[2],rect[1]+rect[3]];
      gl.uniform4fv(locations.uTop,points.slice(0,4));gl.uniform4fv(locations.uBottom,points.slice(4));
      gl.uniform1f(locations.uLayer,layer);gl.uniform1f(locations.uKind,kind);gl.uniform4fv(locations.uTint,tint);
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex||images.city);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    }
    function render(time,intensity=1){
      if(!ready||destroyed)return;
      const t=((time%24)+24)%24,phase=TAU*t/24;
      gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.enableVertexAttribArray(attribute);gl.vertexAttribPointer(attribute,2,gl.FLOAT,false,8,0);
      gl.uniform1i(locations.uImage,0);gl.uniform1f(locations.uTime,intensity?t:0);gl.uniform1f(locations.uIntensity,intensity);
      for(const [uniform,name] of [['uWater','water'],['uLights','lights'],['uTraffic','traffic'],['uHaze','haze']])gl.uniform1f(locations[uniform],visible[name]?1:0);
      draw(0,[0,0,W,H]);
      if(visible.sun)draw(1,[650,0,710,710]);
      if(visible.cloudsFar)draw(2,[340+20*Math.sin(phase-.5)*intensity,-95,1490,660],images.cloudsFar,[1,.75,.82,.54]);
      if(visible.cloudsNear)draw(2,[330+34*Math.sin(phase+.3)*intensity,-70+2*Math.sin(phase*2)*intensity,1640,750],images.cloudsNear,[1,.78,.92,.85]);
      if(visible.city)draw(3,[0,0,W,H],images.city);
      if(visible.screens&&visible.city)screens.forEach((s,i)=>draw(4,s.corners,labels[i],[1,1,1,1],s.kind));
      if(visible.traffic&&visible.city&&intensity)draw(5,[720,663,530,78]);
    }
    function destroy(){if(destroyed)return;destroyed=true;ready=false;textures.forEach(t=>gl.deleteTexture(t));gl.deleteBuffer(buffer);gl.deleteProgram(program);shaders.forEach(s=>gl.deleteShader(s));}
    return {loaded,render,destroy,setVisible(name,value){if(Object.hasOwn(visible,name))visible[name]=!!value;},snapshot(){return {ready,visible:{...visible},dimensions:{...dimensions},screens:screens.map(s=>s.name),sun:[1004,355,108]};}};
  }
  globalThis.HimikoMenuEnvironment=Object.freeze({create,assets,screens});
})();
