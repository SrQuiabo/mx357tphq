/* Orbe Veloz: cadência controlada, em vez de velocidade de projétil. */
const cadenceCardTotal=cardTotal;
cardTotal=function(c){
 if(c[3]==='projectile'){return `${P.cards[c[0]]||0}${(P.cards[c[0]]||0)>=5?' · DESPERTA':''} · INTERVALO ${Math.round(P.fire)} ms · ${(1000/Math.max(1,P.fire)).toFixed(2)} ATAQUES/s (TEÓRICO)`}
 return cadenceCardTotal(c);
};
const cadenceCardApply=applyCard;
applyCard=function(c,m,d){
 if(c[3]==='projectile'){
  let bonus=c[4]*m;
  P.fire=Math.max(1,P.fire*(1-bonus));
  cadenceCardApply(c,m,d);
  P.projSpeed/=1+bonus;
  return;
 }
 cadenceCardApply(c,m,d);
};
uniqueAwakeningText.projectile='RITMO CELESTE: a cada 6 disparos, a próxima rajada recebe três estrelas extras.';
const cadenceSecret=secret;
secret=function(c){
 cadenceSecret(c);
 if(c[3]==='projectile'){
  P.cometAwake=false; P.cadenceAwake=true; P.cadenceCount=0;
 }
};
const cadenceAwakeShoot=shoot;
shoot=function(){
 let before=P.bullets.length;
 cadenceAwakeShoot();
 if(!P.cadenceAwake||P.bullets.length<=before)return;
 if(++P.cadenceCount%6===0){
  let a=P.angle;
  for(let z of[-.18,0,.18])P.bullets.push(bullet('p',P.x,P.y,a+z,P.projSpeed*.92,P.damage*.58,3,'#b8e8ff',P.pierce));
  particles.push({x:P.x,y:P.y,r:8,life:.24,c:'#b8e8ff'});
 }
};
