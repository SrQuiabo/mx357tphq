/* Estimadores para diagnóstico e ofertas; a vida dos bosses usa a fase. */
function himikoProtocolDpsEstimate(){
 let api=globalThis.HimikoNewCards;
 if(!api)return 0;
 let lightning=api.lightning?.(),virus=api.virus?.(),rate=1000/Math.max(1,P.fire),total=0;
 if(lightning?.copies>0&&P.lightningPower>0){
  let echo=P.glitchModes?.lightning?1.42:lightning.awakened?1.12:1;
  total+=P.damage*lightning.damageRatio/Math.max(.3,lightning.interval)*.72*echo
 }
 if(virus?.copies>0&&virus.power>0){
  /* Em uma luta de 13 s, as pilhas sobem gradualmente. Usamos sete
     segundos de disparos para representar a média, não o pico perfeito. */
  let averageStacks=Math.min(virus.cap,Math.max(1,rate*7))*.62;
  total+=P.damage*virus.power*averageStacks/.55*.72
 }
 return Math.max(0,total)
}
function himikoSustainedDpsEstimate(){let rate=1000/Math.max(1,P.fire),crit=typeof expectedCritMultiplier==='function'?expectedCritMultiplier(P.crit||0):1+(P.crit||0),shots=P.shots+(P.echo||0)+(P.volleyFortune||0)*.72,shot=P.damage*shots*rate*crit;if(P.starSalvo)shot+=P.damage*.88*rate*crit;if(P.crescentAwake)shot+=P.damage*.45*rate*crit;if(P.endShot!==undefined)shot+=P.damage*.285*rate*crit;if(P.cometAwake)shot+=P.damage*.23*rate*crit;if(P.rapidAwake)shot+=P.damage*.21*rate*crit;let companionInterval=BALANCE_CONFIG.companionCadenceSeconds(P.fire),drones=P.drones.reduce((n,d)=>n+BALANCE_CONFIG.companionShotDamage(P.damage,d.d)/companionInterval,0),robot=P.robot?BALANCE_CONFIG.companionShotDamage(P.damage,P.robot.power)/companionInterval:0,shadow=P.himikoShadow?.active?BALANCE_CONFIG.companionShotDamage(P.damage,P.himikoShadow.damageScale)/Math.max(.01,companionInterval/Math.max(.01,P.himikoShadow.cadenceScale)):0,catStats=globalThis.HimikoCat?.combatStats?.(),cat=P.catAttackEnabled&&catStats?P.damage*catStats.damageScale/Math.max(.35,catStats.interval):0,protocols=himikoProtocolDpsEstimate();return Math.max(24,(shot+drones+robot+shadow+cat+P.physical*.35)*1.18+protocols)}
function himikoMagicDamageBudget(){let cost=typeof classMagicCost==='function'?classMagicCost():25,casts=Math.max(0,Math.min(5,Math.floor((P.mana+.001)/Math.max(1,cost)))),power=typeof schoolSpellPower==='function'?schoolSpellPower():P.damage,perCast=0;if(P.magic===1)perCast=power*4.25;if(P.magic===2)perCast=power*3.7;if(P.magic===3)perCast=himikoSustainedDpsEstimate()*1.6;if(P.magic===4)perCast=power*2.4;if(P.magic===5){/* O satélite não é uma bomba de dano: ele replica os disparos feitos durante
  oito segundos. Estimar pela cadência real impede que o boss ganhe vida
  fantasma contra a Atiradora, sobretudo no primeiro ciclo. */let rate=1000/Math.max(1,P.fire),crit=typeof expectedCritMultiplier==='function'?expectedCritMultiplier(P.crit||0):1+(P.crit||0),volley=Math.max(1,P.shots+(P.echo||0)+(P.volleyFortune||0)*.72);perCast=P.damage*volley*rate*crit*.48*8*.76}let mastery=globalThis.HimikoClassMastery?.tier?.()||0,scale=({1:[1,1.06,1.1,1.3],2:[1,1.05,1.22,1.38],3:[1,1.04,1.14,1.26],4:[1,1.08,1.12,1.18],5:[1,1.12,1.3,1.48]}[P.magic]||[1,1,1,1])[mastery]||1;return perCast*scale*(P.magic===3||P.magic===4?Math.min(1,casts):casts)}
function himikoDpsEstimate(){return Math.max(28,himikoSustainedDpsEstimate()+himikoMagicDamageBudget()/14)}
const durationBossEnemy=makeEnemy;
makeEnemy=function(type,boss=false,mini=false){let e=durationBossEnemy(type,boss,mini);if(boss){e.dpsTarget=BALANCE_CONFIG.referenceDps(phase);e.attackLabel='RAJADA ARCANA'}return e};
const variedBossShoot=enemyShoot;
enemyShoot=function(e){if(!e.boss)return variedBossShoot(e);let a=Math.atan2(e.teleY-e.y,e.teleX-e.x),attack=e.attack||'common';if(attack==='spiral'){for(let i=0;i<16;i++)enemyBullets.push(bullet('e',e.x,e.y,i*Math.PI*2/16+(e.spin||0),165,e.shot*.72,4,e.color,e.pierce,0));e.spin=(e.spin||0)+.42;return}if(attack==='seekers'){for(let z of[-.23,0,.23])enemyBullets.push(bullet('e',e.x,e.y,a+z,145,e.shot*.9,6,'#ffe29a',e.pierce,.92));return}if(attack==='sweep'){for(let z of[-.54,-.36,-.18,0,.18,.36,.54])enemyBullets.push(bullet('e',e.x,e.y,a+z,275,e.shot*.72,4,'#b58aff',e.pierce,0));return}variedBossShoot(e)};
const variedBossUpdate=updateEnemy;
updateEnemy=function(e,dt){let wasTele=e.tele;variedBossUpdate(e,dt);if(!e.boss||wasTele>0||e.tele<=0)return;let choices=[['common','RAJADA ARCANA',.24,.54],['burst','EXPLOSÃO CONCENTRADA',.18,.72],['nova','NOVA DO VAZIO',.15,.98],['spiral','ESPIRAL RÚNICA',.15,.96],['seekers','ORBITAIS PERSEGUIDORES',.14,.82],['sweep','LEQUE CELESTE',.14,.67]],roll=Math.random(),sum=0,pick=choices.find(q=>(sum+=q[2])>=roll)||choices[0];e.attack=pick[0];e.attackLabel=pick[1];e.tele=pick[3];};
const variedBossDraw=draw;
draw=function(){variedBossDraw();for(let e of enemies){if(!e.boss||e.tele<=0||!['nova','spiral'].includes(e.attack))continue;x.save();x.strokeStyle='#ff70db';x.lineWidth=2;x.beginPath();x.arc(e.x,e.y,38+Math.sin(performance.now()/75)*6,0,Math.PI*2);x.stroke();x.restore()}};
