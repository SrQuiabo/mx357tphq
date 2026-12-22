/*
 * Caçada de recuperação: os slimes não roubam uma recompensa abstrata; eles
 * carregam cópias reais do grimório.  O livro-registro guarda o impacto de
 * cada cópia nova para que uma fuga possa desfazer somente aquela cópia.
 */
(function(){
  const VERSION='1.1.0-temporary-card-heist';
  const trackedFields=[
    'damage','maxHp','maxMana','shots','fire','pierce','armorPierce','speed',
    'crit','projSpeed','armor','shield','lunarShieldCapacity','lunarShieldPower',
    'dashCd','size','echo','regen','physical','gravity','thorns','chaos',
    'lastBreathPower','library','librarySacrifice','leech'
  ];
  const awakeningFlags=[
    'soulHeart','starSalvo','rapidAwake','riftAwake','phantomAwake','destinyAwake',
    'cometAwake','bloodAwake','eclipseAwake','moonAwake','gravityAwake',
    'thornsAwake','crescentAwake','judgmentAwake','chaosAwake','lastBreathAwake',
    'libraryAwake','libraryFate','cometFist','robotAwake','phaseShield','contactShock',
    'lastBreath'
  ];
  const multiplicativeFields={fire:['fire'],speed:['speed'],projectile:['projSpeed'],dash:['dashCd'],curse:['damage'],storm:['damage']};
  let activeHeist=null;

  function numericSnapshot(){
    const snapshot={};
    for(const key of trackedFields)snapshot[key]=Number.isFinite(P[key])?P[key]:0;
    return snapshot;
  }
  function flagSnapshot(){
    const snapshot={};
    for(const key of awakeningFlags)snapshot[key]=Boolean(P[key]);
    return snapshot;
  }
  function recordDifference(card,before,after,flagsBefore=null,flagsAfter=null){
    const key=card[3],ratios={},deltas={};
    const ratioKeys=new Set(multiplicativeFields[key]||[]);
    for(const field of trackedFields){
      const from=before[field]||0,to=after[field]||0;
      if(ratioKeys.has(field)&&Math.abs(from)>.000001){ratios[field]=to/from;continue}
      const delta=to-from;
      if(Math.abs(delta)>.000001)deltas[field]=delta;
    }
    return {name:card[0],key,icon:card[1],multiplier:1,deltas,ratios,flagsBefore,flagsAfter};
  }
  function applyDifference(record,direction){
    const remove=direction<0;
    const ratioEntries=Object.entries(record.ratios||{});
    if(remove){
      for(const [field,ratio] of ratioEntries)if(Number.isFinite(ratio)&&Math.abs(ratio)>.000001)P[field]/=ratio;
      for(const [field,delta] of Object.entries(record.deltas||{}))P[field]-=delta;
    }else{
      for(const [field,delta] of Object.entries(record.deltas||{}))P[field]+=delta;
      for(const [field,ratio] of ratioEntries)P[field]*=ratio;
    }
    P.maxHp=Math.max(1,P.maxHp);P.maxMana=Math.max(0,P.maxMana);P.hp=Math.min(P.hp,P.maxHp);P.mana=Math.min(P.mana,P.maxMana);
  }
  function cardColor(card){
    return globalThis.HimikoCardPresentation?.snapshot(card).color||'#c9a8ff';
  }
  function fallbackRecord(card){
    const key=card[3],value=card[4]||0,deltas={},ratios={};
    if(key==='damage'||key==='flat')deltas.damage=value;
    else if(key==='health')deltas.maxHp=value;
    else if(key==='shots')deltas.shots=1;
    else if(key==='pierce')deltas.pierce=1;
    else if(key==='crit')deltas.crit=value;
    else if(key==='armor')deltas.armor=value;
    else if(key==='physical')deltas.physical=value;
    else if(key==='size')deltas.size=value;
    else if(key==='fire')ratios.fire=Math.max(.01,1-value);
    else if(key==='speed')ratios.speed=1+value;
    else if(key==='projectile')ratios.projSpeed=1+value;
    else if(key==='dash')ratios.dashCd=Math.max(.01,1-value);
    return {name:card[0],key,icon:card[1],multiplier:1,deltas,ratios,flagsBefore:null,flagsAfter:null};
  }
  function removableCard(card){
    if(!card||(P.cards[card[0]]||0)<=0)return false;
    if(globalThis.specialCardKeys?.has(card[3]))return false;
    /* Estas cartas criam entidades/estados persistentes próprios. Elas podem
       aparecer como recompensas, mas não entram no roubo do slime. */
    return !['drone','library','leech','lastbreath','chaos','fragmentation','lightning','virus','shots','fire','pierce','speed','health','shield','physical'].includes(card[3]);
  }
  function chooseStolenCards(){
    const copies=(P.order||[]).map(index=>cards[index]).filter(removableCard);
    for(let i=copies.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[copies[i],copies[j]]=[copies[j],copies[i]]}
    return copies.slice(0,3).map((card,index)=>({
      id:`heist-${Date.now()}-${index}-${card[3]}`,card,recovered:false,lost:false,color:cardColor(card)
    }));
  }
  function suspendAwakening(card){
    const key=card[3],name=card[0];
    if(!activeHeist||activeHeist.awakenings[key])return false;
    if((P.cards[name]||0)!==5||!P.awakened?.includes(key))return false;
    const record=P.cardTheftAwakenings?.[key]||null;
    const kind=P.awakeningKinds?.[key]||'awake',glitchMode=Boolean(P.glitchModes?.[key]);
    const flagsBefore=record?.flagsBefore||flagSnapshot(),flagsAfter=record?.flagsAfter||flagSnapshot();
    if(record)applyDifference(record,-1);
    for(const [flag,value] of Object.entries(flagsBefore))P[flag]=value;
    P.awakened=P.awakened.filter(awake=>awake!==key);
    if(P.cardTheftAwakenings)delete P.cardTheftAwakenings[key];
    /* Despertar Glitch não passa pelo registro numérico comum: sua regra vive
       em glitchModes. Ela também precisa desaparecer enquanto está roubada. */
    if(P.awakeningKinds)delete P.awakeningKinds[key];
    if(P.glitchModes)delete P.glitchModes[key];
    if(Array.isArray(P.glitchAwakenings))P.glitchAwakenings=P.glitchAwakenings.filter(awake=>awake!==key);
    activeHeist.awakenings[key]={card,record,flagsAfter,kind,glitchMode,restored:false};
    return true;
  }
  function restoreAwakening(card){
    const key=card[3],held=activeHeist?.awakenings?.[key];
    if(!held||held.restored||(P.cards[card[0]]||0)<5)return false;
    if(held.record)applyDifference(held.record,1);
    for(const [flag,value] of Object.entries(held.flagsAfter||{}))P[flag]=value;
    if(!P.awakened.includes(key))P.awakened.push(key);
    P.cardTheftAwakenings=P.cardTheftAwakenings||{};
    if(held.record)P.cardTheftAwakenings[key]=held.record;
    P.awakeningKinds=P.awakeningKinds||{};
    P.awakeningKinds[key]=held.kind;
    if(held.glitchMode||held.kind==='glitch'){
      P.glitchModes=P.glitchModes||{};P.glitchModes[key]=true;
      P.glitchAwakenings=Array.isArray(P.glitchAwakenings)?P.glitchAwakenings:[];
      if(!P.glitchAwakenings.includes(key))P.glitchAwakenings.push(key);
    }
    held.restored=true;
    return true;
  }
  function suspendCopy(entry){
    const card=entry.card,name=card[0],count=P.cards[name]||0;
    if(count<=0)return false;
    /* Aos cinco exemplares, perder uma cópia também suspende o despertar.
       A ficha fica guardada e só volta quando a quinta cópia regressar. */
    suspendAwakening(card);
    const ledger=P.cardTheftLedger?.[name]||[];
    entry.record=ledger.pop()||fallbackRecord(card);
    entry.orderIndex=(P.order||[]).lastIndexOf(cards.indexOf(card));
    applyDifference(entry.record,-1);
    P.cards[name]=count-1;
    if(entry.orderIndex>=0)P.order.splice(entry.orderIndex,1);
    entry.suspended=true;
    return true;
  }
  function begin(){
    activeHeist={cards:chooseStolenCards(),resolved:false,awakenings:{}};
    activeHeist.cards=activeHeist.cards.filter(suspendCopy);
    P.bonusCardHeist=activeHeist;
    renderInventory();
    return activeHeist.cards;
  }
  function attachSlimes(slimes){
    if(!activeHeist?.cards.length)return;
    const slots=[0,2,4];
    activeHeist.cards.forEach((entry,index)=>{
      const slime=slimes[slots[index]??index];
      if(!slime)return;
      slime.stolenCard={id:entry.id,name:entry.card[0],key:entry.card[3],icon:entry.card[1],color:entry.color};
      slime.heistEntry=entry;
    });
  }
  function recover(slime){
    const entry=slime?.heistEntry;
    if(!entry||entry.recovered)return null;
    if(entry.suspended){
      const card=entry.card,name=card[0];
      applyDifference(entry.record,1);
      P.cards[name]=(P.cards[name]||0)+1;
      P.order.push(cards.indexOf(card));
      P.cardTheftLedger=P.cardTheftLedger||{};
      (P.cardTheftLedger[name]||(P.cardTheftLedger[name]=[])).push(entry.record);
      entry.suspended=false;
      restoreAwakening(card);
    }
    entry.recovered=true;
    renderInventory();
    return entry;
  }
  function settle(){
    if(!activeHeist||activeHeist.resolved)return {recovered:[],lost:[]};
    activeHeist.resolved=true;
    const recovered=activeHeist.cards.filter(entry=>entry.recovered),lost=[];
    for(const entry of activeHeist.cards)if(!entry.recovered){
      entry.lost=true;
      entry.unawakened=Boolean(activeHeist.awakenings[entry.card[3]]&&!activeHeist.awakenings[entry.card[3]].restored);
      lost.push(entry);
    }
    renderInventory();
    return {recovered,lost};
  }
  function drawIntro(){
    if(!P.bonus||!activeHeist?.cards.length)return;
    const cardsToDraw=activeHeist.cards;
    const positions=[[-154,-36],[154,-36],[-154,44]];
    const panic=P.bonusIntro<1.55;
    for(let i=0;i<cardsToDraw.length;i++){
      const entry=cardsToDraw[i],offset=positions[i],w=34,h=36,px=P.x+offset[0],py=P.y+offset[1];
      const jitter=panic?Math.sin(performance.now()/45+i*9)*3:0;
      x.save();x.translate(px+jitter,py);x.globalAlpha=.96;
      x.fillStyle='#0b0815';x.fillRect(-w/2,-h/2,w,h);x.strokeStyle=panic?'#ff6f9b':entry.color;x.lineWidth=2;x.strokeRect(-w/2,-h/2,w,h);
      x.fillStyle=entry.color;x.fillRect(-w/2+4,-h/2+4,w-8,15);x.fillStyle='#120c1f';x.font='12px "Press Start 2P"';x.textAlign='center';x.fillText(entry.card[1],0,-h/2+15);
      x.fillStyle='#f0eaff';x.font='4px "Press Start 2P"';x.fillText(entry.card[0].slice(0,8),0,h/2-7);
      if(panic){x.fillStyle='#ff7e9f';x.font='4px "Press Start 2P"';x.fillText('!',0,h/2+1)}
      x.restore();
    }
  }
  function drawSlimeCard(slime){
    const card=slime?.stolenCard;if(!card)return;
    const y=-30-Math.sin((slime.pulse||0)*7)*2;
    x.save();x.translate(slime.x,slime.y+y);x.globalAlpha=.96;x.fillStyle='#090611';x.fillRect(-15,-10,30,20);x.strokeStyle=card.color;x.lineWidth=1.5;x.strokeRect(-15,-10,30,20);x.fillStyle=card.color;x.font='12px "Press Start 2P"';x.textAlign='center';x.fillText(card.icon,0,4);x.restore();
  }

  /* Registra cópias reais de agora em diante. */
  const applyBase=applyCard;
  applyCard=function(card,multiplier,die){
    const before=numericSnapshot(),result=applyBase(card,multiplier,die),after=numericSnapshot();
    P.cardTheftLedger=P.cardTheftLedger||{};
    const record=recordDifference(card,before,after);
    record.multiplier=multiplier;
    (P.cardTheftLedger[card[0]]||(P.cardTheftLedger[card[0]]=[])).push(record);
    return result;
  };
  const secretBase=secret;
  secret=function(card){
    const before=numericSnapshot(),flagsBefore=flagSnapshot(),result=secretBase(card),after=numericSnapshot(),flagsAfter=flagSnapshot();
    P.cardTheftAwakenings=P.cardTheftAwakenings||{};
    P.cardTheftAwakenings[card[3]]=recordDifference(card,before,after,flagsBefore,flagsAfter);
    return result;
  };
  /* A apresentação polida esconde a Himiko durante o despertar. As três
     cartas ficam no mesmo passe visual, ao redor dela, sem cobrir a sprite. */
  const polishedBonusDraw=drawBonusPolished;
  drawBonusPolished=function(px,py){
    polishedBonusDraw(px,py);
    if(P.bonus&&P.bonusIntro>0)drawIntro();
    /* As cartas roubadas passam a existir no chão depois do chute no slime.
       São desenhadas sem texto, com o mesmo emblema e paleta do sistema de
       escolha, mas só são recuperadas quando a Himiko se aproxima. */
    if(P.bonus)globalThis.HimikoBonusPhase?.drawDrops?.();
  };
  globalThis.HimikoBonusCardTheft=Object.freeze({
    version:VERSION,begin,attachSlimes,recover,settle,drawIntro,drawSlimeCard,
    snapshot:()=>({active:Boolean(activeHeist),cards:(activeHeist?.cards||[]).map(entry=>({name:entry.card[0],recovered:entry.recovered,lost:entry.lost,unawakened:entry.unawakened||false}))})
  });
})();
