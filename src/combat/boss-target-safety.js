/* Final target guard: late boss modules must always lock onto Himiko's body. */
(()=>{
  'use strict';
  const target=()=>({x:P.x,y:P.y,r:P.r,kind:'himiko'});
  const mark=e=>{if(!e)return;const t=target();e.teleX=t.x;e.teleY=t.y;e.targetType='himiko';if(e.actionTarget?.kind==='drone'||e.actionTarget?.kind==='robot'||e.actionTarget?.sourceType==='himikoShadow')e.actionTarget=t;};
  if(typeof enemyShoot==='function'){
    const base=enemyShoot;
    enemyShoot=function(e,...args){if(e?.boss)mark(e);return base(e,...args)};
  }
  if(typeof executeBossSignature==='function'){
    const base=executeBossSignature;
    executeBossSignature=function(e,...args){mark(e);return base(e,...args)};
  }
  globalThis.HimikoBossTargetSafety=Object.freeze({version:'1.0.0',target});
})();
