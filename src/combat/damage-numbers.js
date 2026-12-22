/* Feedback de dano: normal compacto; crítico maior, vermelho; infecção, verde. */
let damageNumbers=[];
function shortDamage(value){let n=Math.max(1,Math.round(value));if(n<10000)return String(n);if(n<1000000)return Math.floor(n/1000)+'k';if(n<1000000000)return Math.floor(n/1000000)+'kk';return Math.floor(n/1000000000)+'kkk'}
function markCriticalDamage(enemy,amount){if(!enemy||amount<=0)return;enemy._criticalDamagePending=(enemy._criticalDamagePending||0)+amount}
function markVirusDamage(enemy,amount){if(!enemy||amount<=0)return;enemy._virusDamagePending=(enemy._virusDamagePending||0)+amount}
function addDamageNumber(enemy,value,kind='normal'){
 if(value<.05)return;let critical=kind==='critical',virus=kind==='virus',lift=critical?27:virus?23:18,current=damageNumbers.find(f=>f.enemy===enemy&&f.kind===kind&&f.life>.34);
 if(current){current.value+=value;current.life=.5;current.x=enemy.x;current.y=enemy.y-enemy.r-lift;return}
 damageNumbers.push({enemy,value,x:enemy.x,y:enemy.y-enemy.r-lift,life:.5,offset:r(critical?-4:virus?-5:-7,critical?4:virus?5:7),critical,kind})
}
function recordEnemyDamage(e){
 let old=e._damageNumberHp;if(old===undefined){e._damageNumberHp=e.hp;return}
 let total=Math.max(0,old-e.hp),pending=Math.max(0,e._criticalDamagePending||0),critical=Math.min(total,pending),virusPending=Math.max(0,e._virusDamagePending||0),virus=Math.min(total-critical,virusPending),normal=Math.max(0,total-critical-virus);
 e._damageNumberHp=e.hp;e._criticalDamagePending=Math.max(0,pending-critical);e._virusDamagePending=Math.max(0,virusPending-virus);addDamageNumber(e,normal);addDamageNumber(e,virus,'virus');addDamageNumber(e,critical,'critical')
}
const damageNumberKill=kill;
kill=function(e){recordEnemyDamage(e);damageNumberKill(e)};
const damageNumberUpdate=update;
update=function(dt){enemies.forEach(e=>{if(e._damageNumberHp===undefined)e._damageNumberHp=e.hp});damageNumberUpdate(dt);enemies.forEach(recordEnemyDamage);damageNumbers.forEach(f=>{f.life-=dt;f.y-=dt*26});damageNumbers=damageNumbers.filter(f=>f.life>0)};
const damageNumberDraw=draw;
draw=function(){damageNumberDraw();x.save();x.textAlign='center';damageNumbers.forEach(f=>{x.globalAlpha=Math.min(1,f.life*3);x.font=(f.critical?'13px':'9px')+' "Press Start 2P"';if(f.critical){x.lineWidth=3;x.strokeStyle='#24030b';x.strokeText(shortDamage(f.value),f.x+f.offset,f.y);x.fillStyle='#ff334f'}else if(f.kind==='virus'){x.lineWidth=2;x.strokeStyle='#093d22';x.strokeText(shortDamage(f.value),f.x+f.offset,f.y);x.fillStyle='#73ff90'}else x.fillStyle='#ffe29a';x.fillText(shortDamage(f.value),f.x+f.offset,f.y)});x.restore()};

globalThis.HimikoDamageNumbers=Object.freeze({
 version:'1.2.0-virus-green',markCriticalDamage,markVirusDamage,
 snapshot:()=>damageNumbers.map(entry=>({value:entry.value,critical:entry.critical,kind:entry.kind,life:entry.life,x:entry.x,y:entry.y}))
});
