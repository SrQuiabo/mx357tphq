/* Assassino de Processos: corpo articulado em onda serpentina contínua.
   A corrida não troca poses estáticas: cada segmento recebe a mesma onda
   defasada, da cabeça até a cauda. */
(() => {
  'use strict';

  const VERSION = '1.3.0-consistent-life-death-scale';
  const ROOT = 'assets/viruses/process-assassin-v1/';
  const RIG = ROOT + 'rig/';
  const partFiles = Object.freeze({
    head: 'process-assassin-head-rgba-v1.png',
    segment: 'process-assassin-segment-rgba-v1.png',
    segmentFolded: 'process-assassin-segment-folded-rgba-v1.png',
    tail: 'process-assassin-tail-rgba-v1.png'
  });
  const part = Object.fromEntries(Object.entries(partFiles).map(([name, file]) => {
    const image = new Image();
    image.src = RIG + file;
    return [name, image];
  }));
  const deathArt = new Image();
  deathArt.src = ROOT + 'process-assassin-death-6frames-rgba-v1.png';
  const deaths = [];
  const previousDetailedVirus = drawDetailedVirus;
  const LIVE_SCALE = 1.3;
  const DEATH_SIZE = 92;

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const angleDelta = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
  const normalizeAngle = angle => Math.atan2(Math.sin(angle), Math.cos(angle));
  const allReady = () => Object.values(part).every(image => image.complete && image.naturalWidth > 0 && image.naturalHeight > 0);

  function headingFor(enemy) {
    const previous = enemy._assassinSerpentPoint || { x: enemy.x, y: enemy.y };
    let dx = enemy.x - previous.x;
    let dy = enemy.y - previous.y;
    if (Math.hypot(dx, dy) < .025) {
      dx = P.x - enemy.x;
      dy = P.y - enemy.y;
    }
    const wanted = Math.atan2(dy, dx);
    const current = Number.isFinite(enemy._assassinSerpentHeading) ? enemy._assassinSerpentHeading : wanted;
    /* Suaviza mudanças de alvo sem o corpo quebrar quando Himiko cruza o inimigo. */
    enemy._assassinSerpentHeading = current + angleDelta(current, wanted) * .18;
    enemy._assassinSerpentPoint = { x: enemy.x, y: enemy.y };
    return enemy._assassinSerpentHeading;
  }

  function worldPoint(enemy, tailAxis, local) {
    const cosine = Math.cos(tailAxis), sine = Math.sin(tailAxis);
    return {
      x: enemy.x + local.x * cosine - local.y * sine,
      y: enemy.y + local.x * sine + local.y * cosine
    };
  }

  function buildSpine(enemy, now) {
    const movementHeading = headingFor(enemy);
    const tailAxis = movementHeading + Math.PI;
    const horizontalIntent = Math.cos(movementHeading);
    let mirror = enemy._assassinSerpentMirror;
    if (mirror !== 1 && mirror !== -1) mirror = horizontalIntent >= 0 ? -1 : 1;
    /* Histerese: perto do eixo vertical, mantém o lado anterior para evitar
       que a arte pisque entre normal e espelhada a cada pequeno desvio. */
    if (horizontalIntent > .18) mirror = -1;
    else if (horizontalIntent < -.18) mirror = 1;
    enemy._assassinSerpentMirror = mirror;
    /* Nunca gira a ilustração além de 90 graus. Quando a cabeça muda para o
       hemisfério direito, espelha o rig e subtrai meia-volta da rotação. */
    const visualTailAxis = normalizeAngle(tailAxis + (mirror === -1 ? Math.PI : 0));
    const count = 5;
    const spacing = 10.2 * LIVE_SCALE;
    const speedRatio = clamp((enemy.spd || 150) / 150, .65, 1.5);
    const phase = now * (7.2 + speedRatio * 2.3) + (enemy._assassinSerpentSeed ?? (enemy._assassinSerpentSeed = Math.random() * Math.PI * 2));
    const amplitude = (4.4 + speedRatio * 2.3) * LIVE_SCALE;
    const points = [];
    for (let index = 0; index <= count + 1; index++) {
      const progress = index / (count + 1);
      const envelope = .16 + progress * .84;
      points.push({
        x: 10 * LIVE_SCALE + index * spacing,
        y: Math.sin(phase - progress * Math.PI * 2.1) * amplitude * envelope
      });
    }
    return { movementHeading, tailAxis, visualTailAxis, mirror, points, phase };
  }

  function tangent(points, index) {
    const before = points[Math.max(0, index - 1)];
    const after = points[Math.min(points.length - 1, index + 1)];
    return Math.atan2(after.y - before.y, after.x - before.x);
  }

  function drawPart(image, at, width, height, rotation, mirror, filter, alpha = 1, rise = 0) {
    x.save();
    x.imageSmoothingEnabled = false;
    x.translate(Math.round(at.x), Math.round(at.y) + rise);
    x.rotate(rotation);
    x.scale(mirror, 1);
    if (filter) x.filter = filter;
    x.globalAlpha = alpha;
    x.drawImage(image, -width / 2, -height / 2, width, height);
    x.restore();
  }

  function drawShadow(enemy, tailAxis, alpha = 1) {
    x.save();
    x.translate(enemy.x + Math.cos(tailAxis) * 28 * LIVE_SCALE, enemy.y + Math.sin(tailAxis) * 28 * LIVE_SCALE + 5);
    x.rotate(tailAxis);
    x.globalAlpha = .28 * alpha;
    x.fillStyle = '#04050b';
    x.beginPath();
    x.ellipse(0, 0, 43 * LIVE_SCALE, 8 * LIVE_SCALE, 0, 0, Math.PI * 2);
    x.fill();
    x.restore();
  }

  function drawSerpent(enemy) {
    if (!allReady()) return previousDetailedVirus(enemy);
    const arrival = enemy.rootkitSummonOwner ? HimikoRootkitBattle.minionPose(enemy) : { alpha: 1, y: 0 };
    const now = performance.now() / 1000;
    const spine = buildSpine(enemy, now);
    const hitFilter = enemy.hit > 0 ? 'brightness(1.36) saturate(.78)' : '';
    const { points, tailAxis, visualTailAxis, mirror, phase } = spine;
    drawShadow(enemy, tailAxis, arrival.alpha);

    /* Desenha de trás para frente para as junções ficarem escondidas sob a placa seguinte. */
    const tailPoint = worldPoint(enemy, tailAxis, points.at(-1));
    const tailRotation = visualTailAxis + tangent(points, points.length - 1);
    drawPart(part.tail, tailPoint, 25 * LIVE_SCALE, 16 * LIVE_SCALE, tailRotation, mirror, hitFilter, arrival.alpha, arrival.y);

    for (let index = points.length - 2; index >= 1; index--) {
      const local = points[index];
      /* A passada também viaja pelo corpo. O segmento seguinte começa sua
         recuperação depois do anterior, como nas pernas de uma centopeia. */
      const gaitPhase = phase * 1.34 - index * 1.36;
      const gait = Math.sin(gaitPhase);
      const steppingPart = gait >= 0 ? part.segment : part.segmentFolded;
      const point = worldPoint(enemy, tailAxis, {
        x: local.x,
        y: local.y + gait * .45 * LIVE_SCALE
      });
      const rotation = visualTailAxis + tangent(points, index) + gait * .026;
      const lift = gait < 0 ? .55 * LIVE_SCALE * -gait : 0;
      const foldedNarrowing = gait < 0 ? .92 : 1;
      drawPart(steppingPart, { x: point.x, y: point.y - lift }, 15.6 * LIVE_SCALE, 13.2 * LIVE_SCALE * foldedNarrowing, rotation, mirror, hitFilter, arrival.alpha, arrival.y);
    }

    const headPoint = worldPoint(enemy, tailAxis, points[0]);
    const headRotation = visualTailAxis + tangent(points, 0);
    drawPart(part.head, headPoint, 29 * LIVE_SCALE, 27 * LIVE_SCALE, headRotation, mirror, hitFilter, arrival.alpha, arrival.y);
    enemy.assassinSerpentHeading = spine.movementHeading;
    enemy.assassinSerpentState = 'run';
  }

  function drawDeath(death) {
    if (!deathArt.complete || deathArt.naturalWidth < 1) return;
    const elapsed = performance.now() / 1000 - death.since;
    const duration = .69;
    const progress = clamp(elapsed / duration, 0, 1);
    const frame = Math.min(5, Math.floor(progress * 6));
    const sourceWidth = deathArt.naturalWidth / 6;
    x.save();
    x.imageSmoothingEnabled = false;
    x.globalAlpha = progress > .82 ? (1 - progress) / .18 : 1;
    x.translate(Math.round(death.x), Math.round(death.y));
    x.rotate(death.visualTailAxis);
    x.scale(death.mirror, 1);
    x.drawImage(deathArt, frame * sourceWidth, 0, sourceWidth, deathArt.naturalHeight, -DEATH_SIZE / 2, -DEATH_SIZE / 2, DEATH_SIZE, DEATH_SIZE);
    x.restore();
  }

  drawDetailedVirus = function (enemy) {
    if (enemy?.type === 'assassin' && !enemy.boss) return drawSerpent(enemy);
    return previousDetailedVirus(enemy);
  };

  const previousKill = kill;
  kill = function (enemy) {
    const aliveAssassin = enemy?.type === 'assassin' && !enemy.boss && !enemy.dead;
    if (aliveAssassin) {
      const heading = Number.isFinite(enemy._assassinSerpentHeading) ? enemy._assassinSerpentHeading : Math.atan2(P.y - enemy.y, P.x - enemy.x);
      const tailAxis = heading + Math.PI;
      const mirror = enemy._assassinSerpentMirror === -1 ? -1 : 1;
      const visualTailAxis = normalizeAngle(tailAxis + (mirror === -1 ? Math.PI : 0));
      deaths.push({ x: enemy.x, y: enemy.y, visualTailAxis, mirror, since: performance.now() / 1000 });
    }
    return previousKill(enemy);
  };

  const previousFactory = makeEnemy;
  makeEnemy = function (type, boss = false, mini = false) {
    const enemy = previousFactory(type, boss, mini);
    if (enemy?.type === 'assassin' && !enemy.boss) {
      enemy.r = Math.max(enemy.r, 15);
      enemy.assassinCollisionProfile = 'head-core-15';
      enemy._assassinSerpentSeed = Math.random() * Math.PI * 2;
      enemy._assassinSerpentMirror = null;
    }
    return enemy;
  };

  const previousDraw = draw;
  draw = function () {
    previousDraw();
    const now = performance.now() / 1000;
    for (const death of deaths) drawDeath(death);
    for (let index = deaths.length - 1; index >= 0; index--) {
      if (now - deaths[index].since >= .69) deaths.splice(index, 1);
    }
  };

  globalThis.HimikoProcessAssassinArt = Object.freeze({
    version: VERSION,
    assets: Object.freeze(Object.fromEntries(Object.entries(partFiles).map(([name, file]) => [name, RIG + file]))),
    deathAsset: ROOT + 'process-assassin-death-6frames-rgba-v1.png',
    liveScale: LIVE_SCALE,
    deathSize: DEATH_SIZE,
    movement: 'upright-continuous-serpentine-wave-with-metachronal-step-poses',
    ready: allReady
  });
})();
