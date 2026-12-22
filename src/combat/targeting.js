/* Shared target anchor: companions are allies and never valid boss targets. */
(()=>{
  'use strict';
  const point=()=>({x:P.x,y:P.y,r:P.r,kind:'himiko'});
  const angle=e=>{const t=point();return Math.atan2(t.y-e.y,t.x-e.x)};
  globalThis.HimikoCombatTarget=Object.freeze({point,angle,isCompanion:value=>Boolean(value?.kind==='drone'||value?.kind==='robot'||value?.sourceType==='drone'||value?.sourceType==='himikoShadow')});
})();
