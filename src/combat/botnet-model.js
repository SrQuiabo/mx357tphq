/* Isolated mechanics prototype. Coordinates describe floor positions; z is visual height. */
(function(root){
 'use strict';
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const pitch=96/(2*Math.PI),oldOuter=Math.sqrt(180*180+2*pitch*89*64);
 const MODULE_COUNT=1+Math.ceil(((oldOuter+2*96)**2-180*180)/(2*pitch*64)),MODULE_HP=120;
 class BotnetPrototype {
  constructor(random=Math.random){this.random=random;this.reset()}
  reset(stage=1){this.stage=stage;this.mode='active';this.hp=900;this.routes=[];this.distance=0;this.tail=0;this.warning=null;this.bullets=[];this.effects=[];this.time=0;this.fire=0;this.serial=0;this.recoil=0;this.center={x:500,y:315};this.modules=Array.from({length:MODULE_COUNT},(_,id)=>({id,slot:id,hp:MODULE_HP,maxHp:MODULE_HP,deadAt:null}));this.moduleMaxHp=MODULE_HP;this.headVisible=false;this.escapeHp=45;this.head={x:500,y:80,z:0};this.nextRoute({x:500,y:320})}
  beginFormation(player){this.mode='forming';this.center={x:player.x,y:player.y};this.formation=0;this.spiralAngle=0;this.combatTime=0;this.closureDistance=0;this.closureRate=1;this.bullets=[]}
  nextRoute(player){if(this.stage===3){this.beginFormation(player);return}let a,b,arch=this.stage===1;
   if(arch){a={x:clamp(player.x,95,905),y:clamp(player.y,95,545)};let angle=this.random()*Math.PI*2;b={x:clamp(a.x+Math.cos(angle)*270,70,930),y:clamp(a.y+Math.sin(angle)*270,75,560)};if(Math.hypot(b.x-a.x,b.y-a.y)<130)b.x=a.x<500?a.x+240:a.x-240}
   else{let side=Math.floor(this.random()*4),horizontal=side<2,lane=horizontal?clamp(player.y,60,575):clamp(player.x,45,955);a=horizontal?{x:side===0?30:970,y:lane}:{x:lane,y:side===2?45:590};b=horizontal?{x:side===0?970:30,y:lane}:{x:lane,y:side===2?590:45};
    // Aim at the player when the warning starts; never retarget during the rush.
   }
   this.warning={a,b,arch,horizontal:a.y===b.y,remaining:arch?1.05:.85};
  }
  addRoute(w){let len=Math.hypot(w.b.x-w.a.x,w.b.y-w.a.y);this.routes.push({...w,start:this.distance,len});this.warning=null;this.head=this.sample(this.distance);this.headVisible=true}
  sample(d){let r=this.routes.findLast(r=>d>=r.start&&d<=r.start+r.len);if(!r)return null;let t=clamp((d-r.start)/r.len,0,1);return{x:r.a.x+(r.b.x-r.a.x)*t,y:r.a.y+(r.b.y-r.a.y)*t,z:r.arch?Math.sin(t*Math.PI)*135:0,angle:Math.atan2(r.b.y-r.a.y,r.b.x-r.a.x),route:r}}
  segments(){if(this.stage===3){let live=this.modules.filter(m=>m.hp>0).length,progress=clamp((this.formation||0)/6,0,1),base=this.mode==='forming'?180+920*(1-progress):Math.max(70,180-(this.closureDistance||0));return this.modules.filter(m=>(this.mode!=='forming'||m.slot<=progress*(this.modules.length-1))&&(m.deadAt===null||this.time-m.deadAt<.45)).map(m=>{
    // Approximately constant carriage spacing, not a constant angle that stretches outer joints.
    let pitch=96/(2*Math.PI),rad=Math.sqrt(base*base+2*pitch*m.slot*64),theta=(rad-base)/pitch+(this.spiralAngle||0);
    return{...m,x:this.center.x+Math.cos(theta)*rad,y:this.center.y+Math.sin(theta)*rad*.68,z:0,angle:theta-Math.PI/2,r:22,live}
   })}
   let result=[],offset=(this.time*(this.stage===1?360:530))%64;for(let d=this.tail+offset;d<=this.distance;d+=64){let p=this.sample(d);if(p)result.push({...p,id:Math.floor(d/64),hp:40,r:22})}return result;
  }
  damage(amount,id){if(this.mode!=='active'&&this.mode!=='escape')return false;if(this.stage<3){this.hp=Math.max(0,this.hp-amount);if(!this.hp)this.finishPhase();return true}
   if(this.mode==='escape'){this.escapeHp=Math.max(0,this.escapeHp-amount);if(!this.escapeHp)this.mode='won';return true}
   let m=this.modules.find(m=>m.id===id);if(!m||m.hp<=0)return false;m.hp=Math.max(0,m.hp-amount);if(!m.hp){m.deadAt=this.time;this.recoil+=30;if(this.modules.every(m=>m.hp===0)){this.mode='escape';this.bullets=[];this.head={x:500,y:100,z:0}}}return true;
  }
  finishPhase(){if(this.stage>=3||this.mode!=='active')return;this.mode='drain';this.warning=null;this.bullets=[];/* Head completes its final exit; tail starts at original entry. */}
  update(dt,player){dt=Math.min(dt,.05);this.time+=dt;this.effects=this.effects.filter(e=>(e.life-=dt)>0);if(this.mode==='won')return;
   if(this.mode==='drain'){let last=this.routes.at(-1),end=last?last.start+last.len:0;if(last){this.distance=Math.min(end,this.distance+700*dt);this.head=this.sample(this.distance)||this.head;this.headVisible=this.distance<end;}this.tail=Math.min(this.distance,this.tail+650*dt);if(this.tail>=end){let next=this.stage+1;this.reset(next);if(next===3)this.beginFormation(player)}return}
   if(this.mode==='forming'){this.formation=Math.min(6,this.formation+dt);this.spiralAngle-=dt*3;/* Inner head leads; outer modules trail behind it. */this.center.x+=(player.x-this.center.x)*Math.min(1,dt*4);this.center.y+=(player.y-this.center.y)*Math.min(1,dt*4);if(this.formation>=6){this.mode='active';this.combatTime=0;this.fire=.8}return}
   if(this.mode==='escape'){let angle=Math.atan2(this.head.y-player.y,this.head.x-player.x);this.head.x=clamp(this.head.x+Math.cos(angle)*100*dt,60,940);this.head.y=clamp(this.head.y+Math.sin(angle)*100*dt,70,570);return}
   if(this.stage===3){this.combatTime+=dt;this.spiralAngle-=dt*.65;let alive=this.modules.filter(m=>m.hp>0);let lost=1-alive.length/this.modules.length,targetRate=1+3*lost;this.closureRate+=(targetRate-this.closureRate)*(1-Math.exp(-dt*2));this.closureDistance+=dt*.65/(2*Math.PI)*12*this.closureRate;alive.forEach((m,i)=>{let target=this.modules.length-alive.length+i;m.slot=Math.min(target,m.slot+dt*5)})}
   if(this.stage<3){if(this.warning){this.warning.remaining-=dt;if(this.warning.remaining<=0)this.addRoute(this.warning)}else{let r=this.routes.at(-1);this.distance=Math.min(r.start+r.len,this.distance+(this.stage===1?360:530)*dt);this.head=this.sample(this.distance)||this.head;if(this.distance>=r.start+r.len){this.headVisible=false;this.nextRoute(player)}}}
   this.fire-=dt;if(this.fire<=0&&this.mode==='active'){this.fire=.48;let s=this.segments().filter(s=>s.hp>0);if(s.length){let p=s[this.serial++%s.length],a=Math.atan2(player.y-(p.y-p.z),player.x-p.x);this.bullets.push({x:p.x,y:p.y-p.z,vx:Math.cos(a)*135,vy:Math.sin(a)*135,life:6})}}
   for(let b of this.bullets){b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt}this.bullets=this.bullets.filter(b=>b.life>0&&b.x>0&&b.x<1000&&b.y>0&&b.y<630);
  }
 }
 if(typeof module!=='undefined')module.exports=BotnetPrototype;else root.BotnetPrototype=BotnetPrototype;
})(typeof window==='undefined'?globalThis:window);
