/* Pure side-view encounter. Coordinates remain in world space at every zoom. */
(() => {
  'use strict';
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const ease=v=>{v=clamp(v,0,1);return v*v*v*(v*(v*6-15)+10);};
  const arena=Object.freeze({left:-130,right:1090,floor:500,gravity:1050,jump:550});
  const platforms=Object.freeze([{x:-150,w:1260,y:500},{x:40,w:220,y:390},{x:700,w:220,y:390},{x:380,w:200,y:300}].map(Object.freeze));
  class Colossus {
    constructor(){this.time=0;this.rest=1.15;this.serial=0;this.action=null;this.events=[];this.waves=[];this.blasts=[];this.hands=[{x:95,y:451,r:48},{x:865,y:451,r:48}];}
    emit(kind,extra={}){this.events.push({kind,...extra});}
    takeEvents(){return this.events.splice(0);}
    begin(kind,p){
      if(this.action)return false;
      const a={kind,age:0,id:++this.serial};
      const target=x=>clamp(x,arena.left+35,arena.right-35);
      if(kind==='slam'||kind==='double'||kind==='siege'){
        const hand=this.serial%2;
        const spots=kind==='double'?[target(p.x),target(p.x+(p.x>480?-170:170))]:[target(p.x)];
        a.strikes=spots.map((x,i)=>({x,hand:(hand+i)%2,from:{...this.hands[(hand+i)%2]},at:(kind==='siege'?1.3:1.05)+i*.58,hit:false,r:68}));
        a.duration=kind==='double'?2.85:kind==='siege'?3.25:2.3;
      }else if(kind!=='bomb')return false;
      if(kind==='bomb'||kind==='siege'){
        a.targets=(kind==='siege'?[target(p.x-235),target(p.x+235)]:[target(p.x),target(p.x-220),target(p.x+220),target(p.x+(this.serial%2?340:-340))]).filter((v,i,all)=>all.indexOf(v)===i);
        if(kind==='siege')a.targets=a.targets.filter(x=>Math.abs(x-p.x)>=170);
        a.fired=0;if(kind==='bomb')a.duration=2.95;
      }
      this.action=a;this.emit('prepare',{attack:kind});return true;
    }
    update(dt,p){
      dt=clamp(Number(dt)||0,0,.05);this.time+=dt;
      for(const w of this.waves){w.previousX=w.x;w.x+=w.vx*dt;w.life-=dt;}
      this.waves=this.waves.filter(w=>w.life>0&&w.x>arena.left-50&&w.x<arena.right+50);
      for(const b of this.blasts)b.age+=dt;
      this.blasts=this.blasts.filter(b=>b.age<.55);
      const a=this.action;
      if(!a){this.rest-=dt;if(this.rest<=0&&!this.blasts.length)this.begin(['slam','bomb','double','siege','double','bomb'][this.serial%6],p);return;}
      a.age+=dt;
      if(a.strikes)for(const s of a.strikes){
        const h=this.hands[s.hand],t=a.age;
        const lift=clamp((t-Math.max(0,s.at-1.05))/.46,0,1),ease=lift*lift*(3-2*lift);
        h.x=s.from.x+(s.x-s.from.x)*ease;
        if(t<s.at-.24)h.y=s.from.y+(120-s.from.y)*ease;
        else if(t<s.at)h.y=120+331*clamp((t-s.at+.24)/.24,0,1)**2;
        else if(t<s.at+.8)h.y=451;
        else h.y=451-Math.sin(clamp((t-s.at-.8)/.4,0,1)*Math.PI)*30;
        if(!s.hit&&t>=s.at){
          s.hit=true;this.emit('slam',{x:s.x,r:s.r,token:a.id+':'+s.hand});
          for(const dir of [-1,1])this.waves.push({x:s.x,previousX:s.x,y:481,r:17,vx:dir*300,life:4.2,hit:false});
        }
      }
      if(a.targets)while(a.fired<a.targets.length&&a.age>=.85+a.fired*.34){this.emit('bomb',{x:a.targets[a.fired++],y:480});}
      if(a.age>=a.duration){this.action=null;this.rest=a.kind==='siege'?.8:.6;this.emit('recover');}
    }
    blast(x,y){const b={x,y,r:92,age:0,hit:false};this.blasts.push(b);return b;}
    static defeatFrame(age){
      age=Math.max(0,age);
      const pull=ease((age-3.1)/4.25),close=ease((age-7.05)/1.55),restore=ease((age-8.45)/4.8);
      const slump=ease(age/2.5),strain=Math.sin(Math.PI*pull),breath=Math.sin(age*2.6)*strain;
      return {pull,close,restore,roomAge:8*(1-restore),
        // Shoulders yield first; the tips drag, brace and release independently.
        fall:[ease((age-.2)/1.85),ease((age-.65)/2.05)],
        handPull:[ease((age-3.9)/3.65),ease((age-4.35)/3.35)],
        rupture:ease((age-1.15)/2.5),bodyAlpha:1-ease((age-6.95)/.75),
        edge:ease((age-.4)/2.2),portalAlpha:ease((age-.25)/2.4),
        growth:Math.max(.025,1-pull*.975),
        turn:-.045*slump*(1-pull)+pull*.32+breath*.025,
        offsetX:Math.sin(age*1.55)*slump*(1-pull)*7,
        offsetY:22*slump*(1-pull)-30*pull+breath*4,
        squash:1-.09*strain,
        // Continue the living animation clock and let it lose energy, rather than reset it.
        motionTime:.82*1.6*(1-Math.exp(-age/1.6))+.18*age,
        portalScale:(1-close)*(1+.022*Math.sin(age*2.8)*slump*(1-pull)),
        aftermath:ease((age-8)/.8)*(1-restore)};
    }
    static transitionFrame(age,origin={x:480,y:270}){
      // The room, feet and new floor share one projection. No end-of-scene teleport.
      const turn=ease((age-2.05)/4.25),pitch=ease((age-2.35)/3.8);
      const scaleX=1+.3*pitch,scaleY=1-.965*pitch,floorY=470+30*pitch;
      const settle=ease((age-5.9)/.7);
      const footY=floorY+(origin.y+32-470)*scaleY;
      return {turn,pitch,scaleX,scaleY,floorY,settle,
        roomAlpha:1-ease((age-5.35)/1.1),backgroundAlpha:1-ease((age-2.35)/2.1),
        ground:ease((age-4.45)/1.65),emerge:ease((age-5.05)/1.75),
        player:{x:480+(origin.x-480)*scaleX,y:footY+(500-footY)*settle-32},
        ledges:[0,1,2].map(i=>ease((age-4.55-i*.2)/1.65))};
    }
    static stepPlayer(body,dt,input){
      // Coyote time and jump buffering make the shift of perspective forgiving.
      dt=clamp(dt,0,.05);body.coyote=body.grounded?.1:Math.max(0,(body.coyote||0)-dt);
      body.buffer=input.jumpPressed?.12:Math.max(0,(body.buffer||0)-dt);
      if(body.buffer>0&&body.coyote>0){body.vy=-arena.jump;body.grounded=false;body.coyote=body.buffer=0;}
      const feet=body.y+32;
      body.vy=(body.vy||0)+arena.gravity*dt;body.y+=body.vy*dt;body.grounded=false;
      if(body.vy>=0)for(const p of platforms){
        if(body.x+10<p.x||body.x-10>p.x+p.w||feet>p.y+.1||body.y+32<p.y)continue;
        body.y=p.y-32;body.vy=0;body.grounded=true;break;
      }
      body.x=clamp(body.x,arena.left+18,arena.right-18);
      if(body.y>arena.floor-32){body.y=arena.floor-32;body.vy=0;body.grounded=true;}
      return body;
    }
  }
  Colossus.arena=arena;Colossus.platforms=platforms;Colossus.defeatDuration=13.6;
  globalThis.HimikoKrakenColossusModel=Colossus;
  if(typeof module!=='undefined')module.exports=Colossus;
})();
