/* Layered portrait rig. Pose data, transient interaction and GPU resources stay outside game saves. */
(() => {
  'use strict';
  const W=1672,H=941,DURATION=24,Data=globalThis.HimikoPortraitData;
  const files=Object.freeze({background:'cenario.png',character:'himiko.png',blink:'himiko-piscada.png',cat:'gato.png',catBlink:'gato-piscada.png',angry:'himiko-irritada.png'});
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const smooth=(a,b,x)=>{const z=clamp((x-a)/(b-a),0,1);return z*z*(3-2*z);};
  const imageCache=new Map(); let active=null;
  // Local file origins cannot upload sibling PNGs to WebGL. The generated
  // media bundle contains the same bytes as data URLs; HTTP/Electron use PNGs.
  const moduleURL=globalThis.document?.currentScript?.src;
  const projectURL=moduleURL?new URL('../../',moduleURL).href:null;
  let fileTexturesLoaded=null;
  function imageSource(url){
    if(globalThis.location?.protocol!=='file:'||!projectURL)return Promise.resolve(url);
    const absolute=new URL(url,document.baseURI).href;
    if(!absolute.startsWith(projectURL))return Promise.resolve(url);
    const ref=decodeURIComponent(absolute.slice(projectURL.length)).split(/[?#]/)[0];
    if(!ref.startsWith('assets/menu/'))return Promise.resolve(url);
    if(!fileTexturesLoaded)fileTexturesLoaded=new Promise((resolve,reject)=>{
      const finish=()=>globalThis.HimikoPortraitFileTextures?resolve(globalThis.HimikoPortraitFileTextures):reject(Error('Pacote local do menu ausente'));
      if(globalThis.HimikoPortraitFileTextures){finish();return;}
      const script=document.createElement('script');script.async=true;
      script.src=new URL('assets/menu/portrait/file-textures.js?v=1',projectURL).href;
      script.onload=()=>{script.remove();finish();};
      script.onerror=()=>{script.remove();fileTexturesLoaded=null;reject(Error('Falha ao carregar o pacote local do menu'));};
      document.head.appendChild(script);
    });
    return fileTexturesLoaded.then(sources=>{
      if(!sources[ref])throw Error('Camada ausente no pacote local: '+ref);
      return sources[ref];
    });
  }
  const HAIR_STEP=1/120,TAU=Math.PI*2;
  function bustResponse(pose,elapsed,hits){
    const result=[0,0];if(!pose.bustSides)return result;
    for(const hit of hits){
      if(hit.region!=='bust')continue;
      const age=elapsed-hit.at;if(age<0||age>2.3)continue;
      const target=hit.bustTarget||Data.bustTargetAt(hit.x,hit.y,pose);
      for(let side=0;side<2;side++){
        if(target!=='both'&&target!==(side===0?'left':'right'))continue;
        result[side]+=Math.exp(-4.6*age)*Math.sin((side===0?13.8:12.9)*age)*hit.strength;
      }
    }
    return result.map(value=>clamp(value,-.8,.8));
  }
  // Offsets follow the approved artwork; the first point of each lock stays pinned.
  class PortraitHairMotion {
    constructor(pose,wind=1){
      this.pose=pose;this.wind=wind;this.remainder=0;
      this.guides=pose.hair.map(h=>[pose.head[0]+Math.sign(h[0]-pose.head[0])*pose.head[2]*.5,pose.neck[1]-82,h[0],h[1]+h[3]*.6]);
      this.locks=this.guides.map(()=>Array.from({length:4},()=>({x:0,y:0,vx:0,vy:0})));
    }
    clear(){this.remainder=0;for(const lock of this.locks)for(const n of lock)n.x=n.y=n.vx=n.vy=0;}
    step(phase,elapsed,hits){
      const rootAX=-3.8*(TAU/12)**2*Math.sin(TAU*phase/12)-.8*(TAU/8)**2*Math.sin(TAU*phase/8);
      const rootAY=4.5*(TAU/6)**2*Math.sin(TAU*phase/6);
      for(let side=0;side<2;side++){
        const guide=this.guides[side],lock=this.locks[side];
        for(let i=1;i<4;i++){
          const weight=i/3,n=lock[i],prior=lock[i-1];
          const px=guide[0]+(guide[2]-guide[0])*weight,py=guide[1]+(guide[3]-guide[1])*weight;
          const windX=side===0?20*Math.sin(TAU*phase/8-py*.011)+5*Math.sin(TAU*phase/4.8-py*.021):23*Math.sin(TAU*phase/8-py*.010-.65)+5.5*Math.sin(TAU*phase/4.8-py*.017+.8);
          let tx=(windX*this.wind-rootAX*.16)*weight,ty=(4.2*Math.sin(TAU*phase/8-py*.012+.8)*this.wind-rootAY*.12)*weight;
          for(const hit of hits){
            const age=elapsed-hit.at;if(age<0||age>2.3)continue;
            const direction=hit.x<this.pose.neck[0]?1:-1;
            if(hit.region==='head'){
              const wave=Math.exp(-8*age)*Math.sin(22*age)*hit.strength;
              tx+=8*direction*wave*weight;ty+=1.8*wave*weight;
            }else if(hit.region==='hair'){
              const near=Math.exp(-(((px-hit.x)/220)**2+((py-hit.y)/230)**2));
              const wave=Math.exp(-2.7*age)*Math.sin(10*age)*hit.strength;
              tx+=31*wave*near*weight;ty+=5*wave*near*weight;
            }
          }
          const k=[0,200,120,75][i],damping=[0,24,20,16][i];
          tx=tx*.8+prior.x*.2;ty=ty*.8+prior.y*.2;
          n.vx+=(k*(tx-n.x)-damping*n.vx)*HAIR_STEP;n.vy+=(k*(ty-n.y)-damping*n.vy)*HAIR_STEP;
          n.x+=n.vx*HAIR_STEP;n.y+=n.vy*HAIR_STEP;
          if(Math.abs(n.x)>32){n.x=clamp(n.x,-32,32);n.vx=0;}
          if(Math.abs(n.y)>7){n.y=clamp(n.y,-7,7);n.vy=0;}
        }
      }
    }
    advance(dt,phase,elapsed=phase,hits=[]){
      if(!Number.isFinite(dt)||dt<0)return;
      if(dt>.15){this.sampleAt(phase,elapsed,hits);return;}
      this.remainder+=dt;
      while(this.remainder+1e-10>=HAIR_STEP){this.remainder-=HAIR_STEP;this.step(phase-this.remainder,elapsed-this.remainder,hits);}
    }
    sampleAt(phase,elapsed=phase,hits=[]){
      // Rebuild a short, fixed history for seeks and captures: repeated timestamps have the same pixels.
      this.clear();for(let i=1;i<=480;i++)this.step(phase-4+i*HAIR_STEP,elapsed-4+i*HAIR_STEP,hits);
    }
    offsets(side){return new Float32Array(this.locks[side].flatMap(n=>[n.x,n.y]));}
    snapshot(){return this.locks.map(lock=>lock.map(n=>[n.x,n.y]));}
  }
  function clientToArtwork(clientX,clientY,rect,fit='cover') {
    if(!(rect.width>0&&rect.height>0))return null;
    const scale=(fit==='contain'?Math.min:Math.max)(rect.width/W,rect.height/H);
    const x=(clientX-rect.left-(rect.width-W*scale)/2)/scale,y=(clientY-rect.top-(rect.height-H*scale)/2)/scale;
    return x>=0&&x<W&&y>=0&&y<H?{x,y}:null;
  }
  function blinkAt(t) {
    let b=0;
    for(const s of [3.18,7.67,12.26,12.65,17.91,22.48]){
      const d=(t-s+DURATION)%DURATION;
      if(d<.071)b=Math.max(b,smooth(0,.071,d));else if(d<.108)b=1;else if(d<.262)b=Math.max(b,1-smooth(.108,.262,d));
    }return b;
  }
  const vertex=`
    precision highp float;
    attribute vec2 aPosition,aBust;
    attribute vec4 aRig,aCloth,aDetail,aLegs;
    uniform vec2 uSize,uNeck,uHip,uShoulderL,uShoulderR;
    uniform vec4 uChest,uCat;
    uniform vec4 uBustL,uBustR;
    uniform vec2 uBustMotion;
    uniform float uTime,uLayer,uIntensity,uAnnoyed,uCrouched;
    uniform vec4 uImpulses[4];
    uniform vec4 uHairGuideL,uHairGuideR;
    uniform vec2 uHairL[4],uHairR[4];
    varying vec2 vUV;
    const float TAU=6.28318530718;
    vec2 rotateAt(vec2 p,vec2 anchor,float a){vec2 q=p-anchor;return vec2(cos(a)*q.x-sin(a)*q.y,sin(a)*q.x+cos(a)*q.y)-q;}
    vec2 hairOffset(vec2 p,vec4 guide,vec2 a,vec2 b,vec2 c,vec2 d){
      vec2 axis=guide.zw-guide.xy;float s=clamp(dot(p-guide.xy,axis)/max(1.0,dot(axis,axis)),0.0,1.0)*3.0;
      if(s<1.0)return mix(a,b,smoothstep(0.0,1.0,s));
      if(s<2.0)return mix(b,c,smoothstep(0.0,1.0,s-1.0));
      return mix(c,d,smoothstep(0.0,1.0,s-2.0));
    }
    vec2 bustOffset(vec2 p,vec4 anchor,float wave,float support){
      vec2 local=(p-anchor.xy)/anchor.zw;
      // Skin, neckline and fabric follow the same curved patch, with a small elastic strain.
      // The upper attachments are pinned in aBust; vertical stretch gently narrows the volume.
      vec2 offset=vec2(-local.x*anchor.z*.025,15.0+local.y*anchor.w*.025);
      return offset*wave*support;
    }
    void main(){
      vec2 p=aPosition;vUV=p/uSize;float t=uTime;
      if(uLayer>1.5&&uLayer<2.5){
        float breath=sin(TAU*t/6.0);
        float head=aRig.x,upper=aRig.y,hair=aCloth.x+aCloth.y;
        // Feet and seated contact points stay stable; ribcage and shoulders lead inhalation.
        vec2 m=vec2((3.8*sin(TAU*t/12.0)+.8*sin(TAU*t/8.0))*upper,-4.5*breath*upper);
        m.y-=2.8*breath*aDetail.x;
        m.x+=(p.x-uChest.x)*.019*breath*aDetail.x;
        m+=rotateAt(p,uNeck,.0075*sin(TAU*t/12.0-.65))*head;
        // Independent shoulder pivots. A bent arm has less travel against the knee.
        m+=rotateAt(p,uShoulderL,.009*sin(TAU*t/12.0-.35))*(aRig.z+.35*aDetail.y)*(1.0-.7*uCrouched);
        m+=rotateAt(p,uShoulderR,-.007*sin(TAU*t/12.0-.75))*(aRig.w+.35*aDetail.z)*(1.0-.65*uCrouched);
        m+=hairOffset(p,uHairGuideL,uHairL[0],uHairL[1],uHairL[2],uHairL[3])*aCloth.x;
        m+=hairOffset(p,uHairGuideR,uHairR[0],uHairR[1],uHairR[2],uHairR[3])*aCloth.y;
        m.x+=3.6*sin(TAU*t/4.8-p.y*.019)*aCloth.z;
        m.x+=7.2*sin(TAU*t/8.0-p.y*.012+.9)*aCloth.w;
        m.y+=1.1*sin(TAU*t/4.8-p.x*.018)*aCloth.w;
        m+=rotateAt(p,uNeck,.004*sin(TAU*t/8.0-.6))*aDetail.w;
        m+=vec2(3.2,-1.4)*uAnnoyed*upper;
        vec2 bustMotion=bustOffset(p,uBustL,uBustMotion.x,aBust.x)+bustOffset(p,uBustR,uBustMotion.y,aBust.y);
        for(int i=0;i<4;i++){
          vec4 h=uImpulses[i];float k=h.w,s=h.z;
          float near=exp(-dot((p-h.xy)/vec2(150.0,175.0),(p-h.xy)/vec2(150.0,175.0)));
          float direction=h.x<uNeck.x?1.0:-1.0;
          if(k>.5&&k<1.5){
            // A flick rotates the skull as a unit, with a short neck recoil. No face squash.
            m+=rotateAt(p,uNeck,s*.038*direction)*head;
            m+=vec2(3.8*direction,1.4)*s*head;
          }else if(k<2.5&&k>1.5){
            m+=vec2(31.0,5.0)*s*near*aCloth.z;
          }else if(k<4.5&&k>3.5){
            float left=1.0-step(uNeck.x,h.x);
            float arm=mix(aRig.w+aDetail.z,aRig.z+aDetail.y,left);
            m+=rotateAt(p,mix(uShoulderR,uShoulderL,left),s*.026*direction)*min(1.0,arm+aLegs.z);
          }else if(k<5.5&&k>4.5){
            m+=vec2(16.0,-3.0)*s*near*aCloth.w;
          }else if(k<6.5&&k>5.5){
            m+=vec2(2.6,-2.0)*s*near*min(1.0,aLegs.x+aLegs.y);
          }else if(k<7.5&&k>6.5){
            m+=rotateAt(p,uNeck,s*.02*direction)*aDetail.w;
          }else if(k>7.5){
            m+=vec2(4.2,-2.0)*s*upper;
          }
        }
        m+=clamp(bustMotion,vec2(-8.0,-14.0),vec2(8.0,14.0));
        p+=m*uIntensity;
      }else if(uLayer>.5&&uLayer<1.5){
        float head=1.0-smoothstep(uCat.y+25.0,uCat.y+88.0,p.y);
        float breath=sin(TAU*t/4.8-.4);
        float contact=1.0-smoothstep(uCat.y+55.0,925.0,p.y);
        float glance=sin(TAU*t/24.0+.6);
        // The neck leads the look; the seated body and paws remain supported.
        vec2 m=rotateAt(p,vec2(uCat.x,uCat.y+47.0),.032*sin(TAU*t/12.0+.6)+.014*glance)*head;
        m+=vec2(3.8*glance,-1.7*sin(TAU*t/6.0+.8))*head;
        m.y-=2.2*breath*contact;
        m.x+=(p.x-uCat.x)*.012*breath*contact*(1.0-head);
        // Each ear flicks around its own base, then settles independently.
        float ears=1.0-smoothstep(uCat.y-48.0,uCat.y-23.0,p.y);
        float left=1.0-smoothstep(uCat.x-10.0,uCat.x+10.0,p.x);
        float flickL=pow(max(0.0,sin(TAU*t/12.0+1.0)),18.0)*sin(TAU*t/1.2);
        float flickR=pow(max(0.0,sin(TAU*t/8.0-.8)),22.0)*sin(TAU*t/.8+.7);
        m+=rotateAt(p,vec2(uCat.x-uCat.z*.34,uCat.y-27.0),.11*flickL)*ears*left;
        m+=rotateAt(p,vec2(uCat.x+uCat.z*.40,uCat.y-27.0),-.095*flickR)*ears*(1.0-left);
        p+=m*uIntensity;
      }
      gl_Position=vec4(p.x/uSize.x*2.0-1.0,1.0-p.y/uSize.y*2.0,0.0,1.0);
    }`;
  const fragment=`
    precision highp float;
    uniform sampler2D uImage,uBlinkImage,uCatBlinkImage,uAngryImage;
    uniform float uTime,uLayer,uBlink,uCatBlink,uIntensity,uAnnoyed,uOpacity,uHasCatBlink;
    uniform vec2 uSize;
    uniform vec4 uEyeL,uEyeR,uMouth,uFace,uGrade,uCatEyeL,uCatEyeR;
    uniform vec4 uFaceLight;
    uniform vec3 uFaceGain;
    varying vec2 vUV;
    float g(vec2 p,vec2 c,vec2 r){return exp(-dot((p-c)/r,(p-c)/r));}
    float mask(vec2 p,vec4 e){return 1.0-smoothstep(.68,1.05,length((p-e.xy)/e.zw));}
    float skyMask(vec2 p){
      // Sky fades before the roofs. Towers, antennas and the sun stay in place.
      float sky=smoothstep(480.0,520.0,p.x)*(1.0-smoothstep(1620.0,1672.0,p.x));
      sky*=smoothstep(0.0,35.0,p.y)*(1.0-smoothstep(300.0,385.0,p.y));
      float tower=(1.0-smoothstep(46.0,80.0,abs(p.x-650.0)))*smoothstep(28.0,62.0,p.y);
      float midTower=(1.0-smoothstep(23.0,49.0,abs(p.x-868.0)))*smoothstep(258.0,292.0,p.y);
      float rightTower=(1.0-smoothstep(22.0,50.0,abs(p.x-1560.0)))*smoothstep(215.0,255.0,p.y);
      float sun=1.0-smoothstep(.92,1.30,length((p-vec2(1004.0,386.0))/vec2(90.0,94.0)));
      return sky*(1.0-tower)*(1.0-midTower)*(1.0-rightTower)*(1.0-sun);
    }
    void main(){
      vec2 uv=vUV,p=uv*uSize;
      if(uLayer<.5){
        float phase=uTime*6.2831853/24.0;
        float band=smoothstep(110.0,310.0,p.y);
        float drift=mix(19.0*sin(phase-.5),29.0*sin(phase+.45),band);
        drift+=4.0*sin(phase*2.0-p.y*.008);
        vec2 clouds=vec2(drift,1.8*sin(phase*2.0+p.x*.003));
        uv+=clouds/uSize*skyMask(p)*uIntensity;
        float water=g(p,vec2(938.0,751.0),vec2(148.0,73.0));
        uv.x+=sin(p.y*.20+uTime*6.2831853/4.8)*.27/uSize.x*water*uIntensity;
      }
      vec4 c=texture2D(uImage,uv);
      if(uLayer>1.5&&uLayer<2.5){
        float eyes=max(mask(p,uEyeL),mask(p,uEyeR));
        vec2 faceUV=(p-uFace.xy)/uFace.zw;
        c.rgb=mix(c.rgb,texture2D(uAngryImage,faceUV).rgb,max(eyes,mask(p,uMouth))*uAnnoyed);
        c.rgb=mix(c.rgb,texture2D(uBlinkImage,faceUV).rgb,eyes*uBlink);
        // Match the preserved face to the retouched body's light, including expression textures.
        float faceLight=1.0-smoothstep(.55,1.15,length((p-uFaceLight.xy)/uFaceLight.zw));
        float skin=smoothstep(.32,.48,c.r)*smoothstep(.08,.18,c.r-max(c.g,c.b));
        c.rgb=mix(c.rgb,min(c.rgb*uFaceGain,vec3(1.0)),faceLight*skin);
        c.rgb=pow(max(c.rgb,vec3(0.0)),vec3(uGrade.w))*uGrade.rgb;
        c.a=clamp(c.a*1.011,0.0,1.0)*uOpacity;
      }else if(uLayer>.5&&uLayer<1.5){
        float eyes=max(mask(p,uCatEyeL),mask(p,uCatEyeR));
        c.rgb=mix(c.rgb,texture2D(uCatBlinkImage,vUV).rgb,eyes*uCatBlink*uHasCatBlink);
        c.rgb*=vec3(.83,.77,.83);c.a=clamp(c.a*1.011,0.0,1.0)*uOpacity;
      }else if(uLayer<.5){
        float neon=g(p,vec2(648.0,337.0),vec2(24.0,38.0))+g(p,vec2(729.0,642.0),vec2(11.0,22.0))*.8;
        c.rgb+=vec3(.016,.003,.012)*neon*(.5+.5*sin(uTime*6.2831853/8.0+.3))*uIntensity;
        float beacon=g(p,vec2(669.0,180.0),vec2(5.0,8.0))+g(p,vec2(875.0,334.0),vec2(4.0,8.0));
        c.rgb+=vec3(.042,.010,.017)*beacon*(.5+.5*sin(uTime*6.2831853/2.4))*uIntensity;
      }
      gl_FragColor=c;
    }`;
  function loadImage(url){
    if(!imageCache.has(url))imageCache.set(url,imageSource(url).then(source=>new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(Error('Falha ao carregar camada: '+url));image.src=source;})).catch(error=>{imageCache.delete(url);throw error;}));
    return imageCache.get(url);
  }
  function create(canvas,options={}) {
    const gl=canvas.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:!!options.capture,premultipliedAlpha:false});
    if(!gl)throw Error('WebGL indisponível');
    function resizeCanvas(){
      const width=canvas.getBoundingClientRect().width||W;
      const scale=clamp(options.resolutionScale||(options.capture?1:width/W*(globalThis.devicePixelRatio||1)),1,3);
      canvas.width=Math.round(W*scale);canvas.height=Math.round(H*scale);
    }
    resizeCanvas();
    const media=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
    let reduced=!!media?.matches,ready=false,destroyed=false,manual=false,playing=options.playing!==false,original=false,intensity=1;
    let time=0,elapsed=0,last=performance.now(),raf=0,lastHit=-Infinity,angrySince=-Infinity,winceSince=-Infinity,lastReaction=null;
    let program,vertexCount=0,poseId='nexus',current,previous=null,transitionAt=-Infinity,poseRequest=0,requestedPose='nexus',loadingPose=false,environment=null,environmentOnly=!!options.environmentOnly;
    const base=options.assetBase||'assets/menu/portrait/';
    const sources=options.sources||Object.fromEntries(Object.entries(files).map(([k,f])=>[k,base+f]));
    const textures=new Set(),buffers=new Set(),locations={},attributes={},shaders=[],impulses=[],listeners=[],poseCache=new Map();
    const dialogue=Data.createDialogue(options.random);
    function on(node,event,fn,opts){node.addEventListener(event,fn,opts);listeners.push(()=>node.removeEventListener(event,fn,opts));}
    function shader(type,source){const s=gl.createShader(type);shaders.push(s);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
    function setup(){
      program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
      for(const n of ['uSize','uTime','uLayer','uIntensity','uImage','uBlinkImage','uCatBlinkImage','uAngryImage','uBlink','uCatBlink','uAnnoyed','uImpulses[0]','uNeck','uHip','uShoulderL','uShoulderR','uChest','uCat','uCrouched','uFace','uEyeL','uEyeR','uMouth','uGrade','uOpacity','uHasCatBlink','uCatEyeL','uCatEyeR','uHairGuideL','uHairGuideR','uHairL[0]','uHairR[0]'])locations[n]=gl.getUniformLocation(program,n);
      for(const n of ['aPosition','aRig','aCloth','aDetail','aLegs','aBust'])attributes[n]=gl.getAttribLocation(program,n);
      for(const n of ['uFaceLight','uFaceGain','uBustL','uBustR','uBustMotion'])locations[n]=gl.getUniformLocation(program,n);
      gl.uniform2f(locations.uSize,W,H);gl.uniform1i(locations.uImage,0);gl.uniform1i(locations.uBlinkImage,1);gl.uniform1i(locations.uCatBlinkImage,2);gl.uniform1i(locations.uAngryImage,3);
      gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(.015,.01,.025,1);
    }
    function texture(image){
      const t=gl.createTexture();textures.add(t);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
      for(const [key,value] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,key,value);
      return t;
    }
    function mesh(id){
      const cols=168,rows=95,vertices=[];
      function point(x,y){vertices.push(x,y,...Data.weightsAt(x,y,id),...Data.bustWeightsAt(x,y,id));}
      for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const a=x*W/cols,b=(x+1)*W/cols,c=y*H/rows,d=(y+1)*H/rows;point(a,c);point(b,c);point(a,d);point(a,d);point(b,c);point(b,d);}
      const buffer=gl.createBuffer();buffers.add(buffer);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);vertexCount=vertices.length/20;return buffer;
    }
    function bindMesh(buffer){
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      for(const [n,size,offset] of [['aPosition',2,0],['aRig',4,2],['aCloth',4,6],['aDetail',4,10],['aLegs',4,14],['aBust',2,18]]){gl.enableVertexAttribArray(attributes[n]);gl.vertexAttribPointer(attributes[n],size,gl.FLOAT,false,80,offset*4);}
    }
    async function loadPose(id){
      if(poseCache.has(id))return poseCache.get(id);
      const promise=(async()=>{
        const map=id==='nexus'?sources:(options.poseSources?.[id]||{character:base+'poses/'+id+'-character.png',cat:base+'poses/'+id+'-cat.png',blink:base+'poses/'+id+'-blink.png',angry:base+'poses/'+id+'-angry.png',original:base+'../title-pose-'+id+'.png'});
        const images=await Promise.all(Object.entries(map).map(async([k,v])=>[k,await loadImage(v)]));
        if(destroyed)return null;
        const asset={id,cfg:Data.poses[id],textures:{},mesh:mesh(id),hair:new PortraitHairMotion(Data.poses[id])};
        asset.hair.sampleAt(time,elapsed);
        for(const [k,img] of images){asset.textures[k]=texture(img);if(k==='character'){
          const mask=document.createElement('canvas');mask.width=W;mask.height=H;const ctx=mask.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,W,H);
          const bytes=ctx.getImageData(0,0,W,H).data;asset.alpha=new Uint8Array(W*H);for(let i=0;i<asset.alpha.length;i++)asset.alpha[i]=bytes[i*4+3];
        }}
        asset.textures.catBlink ||=asset.textures.cat;
        return asset;
      })();poseCache.set(id,promise);
      try{return await promise;}catch(e){poseCache.delete(id);throw e;}
    }
    function annoyance(){const age=elapsed-angrySince;return age<0?0:smooth(0,.09,age)*(1-smooth(3.1,4.8,age));}
    function wince(){const a=elapsed-winceSince;return a<0?0:smooth(0,.035,a)*(1-smooth(.16,.38,a));}
    const profiles={head:[1,22,8],hair:[2,10,2.7],bust:[3,13,3.5],arm:[4,13,4.8],hand:[4,15,5.4],coat:[5,11,3.4],leg:[6,16,6.8],accessory:[7,16,4.4],body:[8,12,5],back:[8,12,5],weapon:[4,17,6]};
    function render(t=time){
      if(!ready||destroyed)return;
      const wrapped=((t%DURATION)+DURATION)%DURATION,angry=annoyance();
      gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(program);
      gl.uniform1f(locations.uTime,wrapped);gl.uniform1f(locations.uIntensity,reduced?0:intensity);
      gl.uniform1f(locations.uAnnoyed,angry);gl.uniform1f(locations.uBlink,Math.max(blinkAt(wrapped)*(1-angry*.65),wince()));
      let catBlink=0;
      for(const start of [4.8,9.4,17.2]){
        const age=(wrapped-start+DURATION)%DURATION;
        if(age<.15)catBlink=Math.max(catBlink,smooth(0,.15,age));
        else if(age<.24)catBlink=1;
        else if(age<.56)catBlink=Math.max(catBlink,1-smooth(.24,.56,age));
      }
      gl.uniform1f(locations.uCatBlink,catBlink);
      const waves=new Float32Array(16);
      impulses.forEach((hit,i)=>{const age=Math.max(0,elapsed-hit.at),[kind,freq,damp]=profiles[hit.region];const s=reduced?0:Math.exp(-damp*age)*Math.sin(freq*age)*hit.strength;waves.set([hit.x,hit.y,s,kind],i*4);});
      gl.uniform4fv(locations['uImpulses[0]'],waves);
      function layer(tex,num){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1f(locations.uLayer,num);gl.drawArrays(gl.TRIANGLES,0,vertexCount);}
      bindMesh(current.mesh);
      if(original&&current.textures.original){layer(current.textures.original,6);options.onFrame?.(time);return;}
      if(environment){environment.render(wrapped,reduced?0:intensity);gl.useProgram(program);}
      else layer(background,0);
      if(environmentOnly){options.onFrame?.(time);return;}
      function drawPose(asset,opacity){
        const c=asset.cfg;bindMesh(asset.mesh);
        gl.uniform4fv(locations.uBustL,c.bustSides?.[0]||[0,0,1,1]);gl.uniform4fv(locations.uBustR,c.bustSides?.[1]||[0,0,1,1]);
        gl.uniform2fv(locations.uBustMotion,reduced||options.bustMotion===false?[0,0]:bustResponse(c,elapsed,impulses));
        gl.uniform4fv(locations.uFaceLight,c.faceLight||[0,0,1,1]);gl.uniform3fv(locations.uFaceGain,c.faceGain||[1,1,1]);
        gl.uniform4fv(locations.uHairGuideL,asset.hair.guides[0]);gl.uniform4fv(locations.uHairGuideR,asset.hair.guides[1]);
        gl.uniform2fv(locations['uHairL[0]'],asset.hair.offsets(0));gl.uniform2fv(locations['uHairR[0]'],asset.hair.offsets(1));
        for(const [key,v] of [['uNeck',c.neck],['uHip',c.hip],['uShoulderL',c.shoulders[0]],['uShoulderR',c.shoulders[1]]])gl.uniform2fv(locations[key],v);
        for(const [key,v] of [['uChest',c.chest||[c.neck[0],c.neck[1]+110,1,1]],['uCat',c.cat],['uFace',c.face],['uEyeL',c.eyes[0]],['uEyeR',c.eyes[1]],['uMouth',c.mouth],['uGrade',c.grade],['uCatEyeL',c.catEyes?.[0]||[0,0,1,1]],['uCatEyeR',c.catEyes?.[1]||[0,0,1,1]]])gl.uniform4fv(locations[key],v);
        gl.uniform1f(locations.uCrouched,c.crouched?1:0);gl.uniform1f(locations.uOpacity,opacity);gl.uniform1f(locations.uHasCatBlink,c.catEyes?1:0);
        for(const [unit,key] of [[1,'blink'],[2,'catBlink'],[3,'angry']]){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,asset.textures[key]);}
        layer(asset.textures.cat,1);layer(asset.textures.character,2);
      }
      const fade=reduced||manual?1:smooth(0,.24,elapsed-transitionAt);
      if(previous&&fade<1)drawPose(previous,1-fade);else previous=null;
      drawPose(current,fade);options.onFrame?.(time);
    }
    function isCharacter(x,y){
      if(!current||x<0||x>=W||y<0||y>=H)return false;
      // Small tolerance covers the displacement of fine animated hair tips.
      const a=current.alpha,at=(xx,yy)=>xx>=0&&xx<W&&yy>=0&&yy<H&&a[Math.floor(yy)*W+Math.floor(xx)]>90;
      if(at(x,y))return true;
      if(Data.regionAt(x,y,poseId)==='hair')return at(x-14,y)||at(x+14,y)||at(x,y-5)||at(x,y+5);
      return false;
    }
    function pokeAt(x,y){
      if(!ready||destroyed||original||loadingPose||options.canInteract?.()===false||!isCharacter(x,y))return null;
      const now=performance.now();if(now-lastHit<140)return null;lastHit=now;manual=false;playing=true;
      const region=Data.regionAt(x,y,poseId),reaction=dialogue.next(region,elapsed);
      const bustTarget=region==='bust'?Data.bustTargetAt(x,y,poseId):null;
      const strength=region==='head'?1:region==='weapon'?.45:1;
      if(impulses.length>=4)impulses.shift();impulses.push({x,y,region,bustTarget,at:elapsed,strength});
      if(reaction.angry)angrySince=elapsed;
      if(region==='head')winceSince=elapsed;
      lastReaction={...reaction,region,x,y,pose:poseId,motion:profiles[region][0],...(bustTarget?{bustTarget}:{})};
      options.onReaction?.(lastReaction);render();return lastReaction;
    }
    async function setPose(id){
      if(!Data.poses[id]||destroyed)return false;
      if(requestedPose===id&&loadingPose)return false;
      const request=++poseRequest;requestedPose=id;loadingPose=id!==poseId;
      if(id===poseId){loadingPose=false;return true;}
      try{
        const asset=await loadPose(id);if(destroyed||request!==poseRequest||!asset)return false;
        previous=current;current=asset;poseId=id;transitionAt=playing&&!manual?elapsed:elapsed-.24;loadingPose=false;
        impulses.length=0;lastReaction=null;winceSince=-Infinity;angrySince=-Infinity;
        current.hair.sampleAt(time,elapsed);
        options.onPose?.(id,asset.cfg.label);render();return true;
      }catch(error){if(request===poseRequest){loadingPose=false;requestedPose=poseId;options.onPoseError?.(error);}return false;}
    }
    function pointFromEvent(e){return clientToArtwork(e.clientX,e.clientY,canvas.getBoundingClientRect(),options.fit||'cover');}
    on(canvas,'pointerdown',e=>{if(e.button!==0||e.isPrimary===false)return;const p=pointFromEvent(e);if(p&&pokeAt(p.x,p.y)){e.preventDefault();e.stopPropagation();}});
    on(canvas,'pointermove',e=>{const p=pointFromEvent(e);canvas.style.cursor=!original&&p&&isCharacter(p.x,p.y)?'pointer':'default';});
    on(canvas,'keydown',e=>{if((e.key==='Enter'||e.key===' ')&&!e.repeat){e.preventDefault();e.stopPropagation();const c=Data.poses[poseId];pokeAt(c.eyes[0][0],c.eyes[0][1]+20);}else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();cycle(e.key==='ArrowRight'?1:-1);}});
    function cycle(step){const ids=Object.keys(Data.poses),index=ids.indexOf(requestedPose);return setPose(ids[(index+step+ids.length)%ids.length]);}
    function resetHair(){current?.hair.sampleAt(time,elapsed,impulses);previous?.hair.sampleAt(time,elapsed);last=performance.now();}
    function onMotionChange(e){reduced=e.matches;resetHair();render();}media?.addEventListener?.('change',onMotionChange);
    on(document,'visibilitychange',resetHair);
    on(window,'resize',()=>{resizeCanvas();render();});
    on(canvas,'webglcontextlost',e=>{e.preventDefault();fail(Error('Contexto gráfico interrompido'));});
    function tick(now){
      if(destroyed)return;if(options.autoDispose&&!canvas.isConnected){destroy();return;}
      const gap=(now-last)/1000,dt=clamp(gap,0,.08);last=now;
      if(!manual&&playing&&!document.hidden){elapsed+=dt;if(!reduced){time=(time+dt)%DURATION;if(gap>.15)current?.hair.sampleAt(time,elapsed,impulses);else current?.hair.advance(dt,time,elapsed,impulses);}while(impulses.length&&elapsed-impulses[0].at>2.3)impulses.shift();if(!reduced||elapsed-angrySince<5||impulses.length||previous)render();}
      raf=requestAnimationFrame(tick);
    }
    function destroy(){
      if(destroyed)return;destroyed=true;ready=false;poseRequest++;cancelAnimationFrame(raf);listeners.forEach(f=>f());media?.removeEventListener?.('change',onMotionChange);
      environment?.destroy();environment=null;textures.forEach(t=>gl.deleteTexture(t));buffers.forEach(b=>gl.deleteBuffer(b));if(program)gl.deleteProgram(program);shaders.forEach(s=>gl.deleteShader(s));poseCache.clear();current=null;previous=null;impulses.length=0;
    }
    function fail(e){if(!destroyed){destroy();options.onError?.(e);}}
    let background;
    const api={
      get ready(){return ready;},width:W,height:H,duration:DURATION,
      play(){manual=false;playing=true;last=performance.now();},pause(){playing=false;},
      seek(t){manual=true;time=((t%DURATION)+DURATION)%DURATION;elapsed=t;current?.hair.sampleAt(time,elapsed,impulses);render();},renderAt(t){manual=true;time=((t%DURATION)+DURATION)%DURATION;elapsed=t;current?.hair.sampleAt(time,elapsed,impulses);render();},
      setIntensity(v){intensity=clamp(v,0,1.5);render();},showOriginal(value){original=!!value;render();},
      setEnvironmentLayer(name,value){environment?.setVisible(name,value);render();},showEnvironmentOnly(value){environmentOnly=!!value;render();},
      getState(){return {time,playing,original,intensity,ready,destroyed,reduced,pose:poseId,requestedPose,loadingPose,annoyed:annoyance(),wince:wince(),impulses:impulses.length,lastReaction,hair:current?.hair.snapshot()||null,bust:current&&!reduced&&options.bustMotion!==false?bustResponse(current.cfg,elapsed,impulses).map(v=>v*intensity):[0,0],environment:environment?.snapshot()||null,environmentOnly,resolution:[canvas.width,canvas.height],webglError:destroyed?null:gl.getError()};},
      pokeAt,isCharacter,setPose,cycle,destroy
    };
    api.loaded=(async()=>{try{
      setup();
      if(globalThis.HimikoMenuEnvironment&&options.environment!==false)environment=HimikoMenuEnvironment.create(gl,{assetBase:base,sources:options.environmentSources,loadImage});
      const [asset]=await Promise.all([loadPose('nexus'),environment?.loaded]);
      if(destroyed)return false;current=asset;background=current.textures.background;ready=true;render();options.onReady?.(api);last=performance.now();raf=requestAnimationFrame(tick);return true;
    }catch(e){fail(e);return false;}})();
    return api;
  }
  function unmount(){if(!active)return;active.observer?.disconnect();clearTimeout(active.speechTimer);active.instance.destroy();active=null;}
  function mount(scene){
    unmount();const canvas=scene?.querySelector?.('[data-menu-portrait]');if(!canvas?.getContext)return null;
    const video=scene.querySelector('.title-menu-video'),speech=scene.querySelector('[data-portrait-speech]'),label=scene.querySelector('[data-portrait-label]');
    const entry={scene,instance:null,observer:null,speechTimer:null};
    function fallback(error){if(error)console.warn('Falha no retrato interativo do menu:',error);scene.classList.remove('title-portrait-ready');canvas.hidden=true;if(scene.isConnected)video?.play?.()?.catch?.(()=>{});}
    try{entry.instance=create(canvas,{
      autoDispose:true,canInteract:()=>scene.isConnected&&scene.dataset.exiting!=='1',
      onReady(){if(!scene.isConnected)return;scene.classList.add('title-portrait-ready');scene.classList.remove('title-pose-active');video?.pause?.();},
      onPose(id,text){if(speech){speech.hidden=true;speech.style.left=((Data.poses[id].head[0]-470)/W*100)+'%';}if(label)label.textContent=text;scene.dataset.portraitPose=id;},
      onReaction(reaction){if(!speech)return;clearTimeout(entry.speechTimer);speech.textContent=reaction.text;speech.hidden=false;speech.classList.toggle('annoyed',reaction.angry);entry.speechTimer=setTimeout(()=>{speech.hidden=true;},Math.max(2400,reaction.text.length*62));},
      onError:fallback
    });}catch(error){fallback(error);return null;}
    active=entry;
    if(typeof MutationObserver==='function'&&scene.parentNode){entry.observer=new MutationObserver(()=>{if(!scene.isConnected&&active===entry)unmount();});entry.observer.observe(scene.parentNode,{childList:true});}
    return entry.instance;
  }
  globalThis.HimikoMenuPortrait=Object.freeze({create,mount,unmount,assets:files,clientToArtwork,HairMotion:PortraitHairMotion,bustResponse,regionAt:Data.regionAt,setPose:id=>active?.instance.setPose(id),cycle:step=>active?.instance.cycle(step),snapshot:()=>active?.instance.getState()||null,width:W,height:H});
})();
