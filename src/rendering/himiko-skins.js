/* Catálogo da aparência única da Himiko. */
(() => {
  'use strict';
  const STORAGE_KEY = 'himiko_last_stand_skin_v1';
  const SKIN_ID = 'neon_v2';
  const states = Object.freeze(['idle', 'run', 'run_shoot', 'shoot', 'cast', 'hurt', 'dash', 'death']);
  const root = 'assets/himiko/skins/neon-v2/';
  const src = file => root + file + (file==='himiko_run_shoot_neon_v2_upgraded.png'?'?v=5.2.1-clean-hair':'?v=5.2.0-source-v2-only');
  const asset = data => Object.freeze(data);
  // Barrel tips in the existing 512×384 running cells; flashes in 3/6 are already painted in the art.
  const runMuzzles = Object.freeze([[370,131],[369,131],[372,140],[369,143],[365,145],[369,147],[365,158]].map(Object.freeze));
  const processed = Object.freeze({
    idle: asset({ src: src('himiko_idle_neon_v2.png'), width: 1536, height: 768, cols: 4, rows: 2, frames: 8, boxW: 108, boxH: 108, baseline: 37, anchorX: 192, ground: 356 }),
    run: asset({ src: src('himiko_run_shoot_neon_v2_upgraded.png'), width: 2048, height: 768, cols: 4, rows: 2, frames: 7, boxW: 144, boxH: 108, baseline: 37, anchorX: 256, ground: 356, muzzles:runMuzzles, embeddedMuzzleFrames:Object.freeze([3,6]) }),
    run_shoot: asset({ src: src('himiko_run_shoot_neon_v2_upgraded.png'), width: 2048, height: 768, cols: 4, rows: 2, frames: 7, boxW: 144, boxH: 108, baseline: 37, anchorX: 256, ground: 356, muzzles:runMuzzles, embeddedMuzzleFrames:Object.freeze([3,6]) }),
    shoot: asset({ src: src('himiko_shoot_neon_v2.png'), width: 1536, height: 768, cols: 4, rows: 2, frames: 8, boxW: 108, boxH: 108, baseline: 37, anchorX: 192, ground: 356 }),
    cast: asset({ src: src('himiko_cast_neon_v2.png'), width: 2048, height: 1536, cols: 4, rows: 4, frames: 16, boxW: 144, boxH: 108, baseline: 37, anchorX: 256, ground: 356 }),
    hurt: asset({ src: src('himiko_hurt_neon_v2.png'), width: 1152, height: 768, cols: 3, rows: 2, frames: 6, boxW: 108, boxH: 108, baseline: 37, anchorX: 192, ground: 356 }),
    dash: asset({ src: src('himiko_dash_neon_v2.png'), width: 2048, height: 768, cols: 4, rows: 2, frames: 8, boxW: 144, boxH: 108, baseline: 37, anchorX: 256, ground: 356 }),
    death: asset({ src: src('himiko_death_neon_v2.png'), width: 1536, height: 1536, cols: 4, rows: 4, frames: 16, boxW: 108, boxH: 108, baseline: 37, anchorX: 192, ground: 356 })
  });
  const assets = Object.freeze({
    ...(globalThis.HimikoNeonArt?.sheets || processed),
    shoot: asset({ ...(globalThis.HimikoNeonArt?.sheets?.shoot || processed.shoot), muzzleAngles:Object.freeze([.65,0,0,-.48,0,0,.65,.65]) }),
    run: processed.run,
    run_shoot: processed.run_shoot,
    death: processed.death
  });
  const animation = Object.freeze({
    version: '5.2.0-source-v2-only', states, castStyle: 'bazooka',
    castDuration: .88, castReleaseAt: .55, shootDuration: .5,
    hurtDuration: .44, dashDuration: .48, deathDuration: 2.8, assets
  });
  const skin = Object.freeze({
    id: SKIN_ID, name: 'HIMIKO NEON V2', subtitle: 'ARTILHEIRA ARCANA',
    description: 'A assistente digital de Azarath.', accent: '#35d9ff', animation
  });
  function select() {
    try { localStorage.setItem(STORAGE_KEY, SKIN_ID); } catch (_) {}
    return skin;
  }
  select();
  globalThis.HimikoSkins = Object.freeze({
    version: '2.0.0-single-skin', list: () => [skin], get: () => skin,
    active: () => skin, currentId: () => SKIN_ID, select
  });
})();
