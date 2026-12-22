/* Hitbox composta da Himiko e colisão precisa com a laje irregular. */
(() => {
  'use strict';

  const VERSION = '1.8.0';
  const STEP = 4;
  const EPSILON = .35;
  const SWEEP_ITERATIONS = 7;
  const DAMAGE_HITBOX_SCALE = .88;
  const FALLBACK_FLOOR = Object.freeze([[42,276],[48,224],[65,185],[92,155],[125,130],[165,109],[205,89],[245,59],[278,48],[315,45],[346,53],[374,80],[405,103],[438,117],[475,125],[510,123],[545,111],[580,102],[614,86],[650,78],[688,62],[726,70],[765,76],[802,87],[838,106],[871,137],[899,177],[916,224],[924,282],[918,342],[902,385],[878,414],[850,430],[815,441],[780,448],[740,455],[700,460],[660,465],[610,467],[560,468],[510,469],[460,470],[410,469],[360,474],[315,472],[275,464],[235,454],[195,448],[155,440],[118,428],[86,411],[62,390],[45,358],[37,318]]);
  /* A área de dano acompanha apenas o corpo que pode ser atingido no jogo:
     começa na cintura e termina nos pés. Cabelo, chapéu, braços e cajado são
     silhueta visual e não devem transformar um quase-desvio em dano. */
  const LOCAL_HURTBOXES = Object.freeze([
    Object.freeze({ id: 'waist', x: 0, y: -12, rx: 8.35, ry: 7.9 }),
    Object.freeze({ id: 'hips', x: 0, y: 1, rx: 9.25, ry: 7 }),
    Object.freeze({ id: 'left-leg', x: -5.5, y: 15, rx: 3.95, ry: 11.45 }),
    Object.freeze({ id: 'right-leg', x: 5.5, y: 15, rx: 3.95, ry: 11.45 }),
    Object.freeze({ id: 'left-boot', x: -6.5, y: 29, rx: 4.85, ry: 6.15 }),
    Object.freeze({ id: 'right-boot', x: 6.5, y: 29, rx: 4.85, ry: 6.15 })
  ]);
  const LOCAL_FEET = Object.freeze([
    Object.freeze({ id: 'left-foot', x: -6.5, y: 31.5, r: 5.25 }),
    Object.freeze({ id: 'right-foot', x: 6.5, y: 31.5, r: 5.25 })
  ]);
  /* Ponto lógico único para partículas, magia, dano visual e telemetria. Ele
     fica no centro do sprite, separado da área de dano inferior. */
  const LOCAL_EFFECT_ANCHOR = Object.freeze({ id: 'effect-center', x: 0, y: 0 });
  /*
   * Pegada de locomoção em perspectiva 3/4. A largura projetada no chão
   * preserva as bordas laterais, mas cabeça, cabelo e chapéu podem sobrepor o
   * fundo do cenário. Só a região que toca a laje decide o limite superior.
   */
  const LOCAL_ARENA_SILHOUETTE = Object.freeze([
    Object.freeze({ id: 'projected-stance', x: 0, y: 22, rx: 32, ry: 5 }),
    Object.freeze({ id: 'boots', x: 0, y: 31, rx: 14, ry: 6 })
  ]);

  let debug = false;
  let blockedArenaMoves = 0;
  let blockedFurnitureMoves = 0;
  let movedSubsteps = 0;
  let slideMoves = 0;

  function floorPolygon() {
    const training = globalThis.HimikoTraining;
    if (training?.active?.()) return training.floorPolygon();
    const supplied = globalThis.HimikoLivingRoom?.floorPolygon?.();
    return Array.isArray(supplied) && supplied.length >= 3 ? supplied : FALLBACK_FLOOR;
  }

  function furnitureColliders() {
    if (globalThis.HimikoTraining?.active?.()) return [];
    const supplied = globalThis.HimikoLivingRoom?.furnitureColliders?.();
    if (Array.isArray(supplied)) return supplied;
    return blocks;
  }

  function pointInPolygon(px, py, polygon = floorPolygon()) {
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const [xi, yi] = polygon[i], [xj, yj] = polygon[j];
      if (((yi > py) !== (yj > py)) && px < (xj - xi) * (py - yi) / ((yj - yi) || 1e-9) + xi) inside = !inside;
    }
    return inside;
  }

  function segmentDistanceSquared(px, py, ax, ay, bx, by) {
    const vx = bx - ax, vy = by - ay;
    const lengthSquared = vx * vx + vy * vy;
    const t = lengthSquared ? Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / lengthSquared)) : 0;
    const dx = px - (ax + vx * t), dy = py - (ay + vy * t);
    return dx * dx + dy * dy;
  }

  function closestPointOnSegment(px, py, ax, ay, bx, by) {
    const vx = bx - ax, vy = by - ay;
    const lengthSquared = vx * vx + vy * vy;
    const t = lengthSquared ? Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / lengthSquared)) : 0;
    return { x: ax + vx * t, y: ay + vy * t, t };
  }

  function nearestFloorFrame(px = P.x, py = P.y) {
    const polygon = floorPolygon();
    const anchorX = px, anchorY = py + 27;
    let centerX = 0, centerY = 0;
    for (const point of polygon) { centerX += point[0]; centerY += point[1]; }
    centerX /= polygon.length; centerY /= polygon.length;
    let nearest = null;
    for (let index = 0; index < polygon.length; index++) {
      const a = polygon[index], b = polygon[(index + 1) % polygon.length];
      const point = closestPointOnSegment(anchorX, anchorY, a[0], a[1], b[0], b[1]);
      const distance = (anchorX - point.x) ** 2 + (anchorY - point.y) ** 2;
      if (!nearest || distance < nearest.distance) nearest = { a, b, point, distance };
    }
    const edgeX = nearest.b[0] - nearest.a[0], edgeY = nearest.b[1] - nearest.a[1];
    const edgeLength = Math.hypot(edgeX, edgeY) || 1;
    const inwardX = centerX - nearest.point.x, inwardY = centerY - nearest.point.y;
    const inwardLength = Math.hypot(inwardX, inwardY) || 1;
    return {
      tangentX: edgeX / edgeLength, tangentY: edgeY / edgeLength,
      inwardX: inwardX / inwardLength, inwardY: inwardY / inwardLength
    };
  }

  function circleInsideFloor(cx, cy, radius) {
    const polygon = floorPolygon();
    if (!pointInPolygon(cx, cy, polygon)) return false;
    const clearance = radius + EPSILON;
    for (let i = 0; i < polygon.length; i++) {
      const a = polygon[i], b = polygon[(i + 1) % polygon.length];
      if (segmentDistanceSquared(cx, cy, a[0], a[1], b[0], b[1]) < clearance * clearance) return false;
    }
    return true;
  }

  function feetAt(px = P.x, py = P.y) {
    return LOCAL_FEET.map(foot => ({ ...foot, x: px + foot.x, y: py + foot.y }));
  }

  function effectAnchorAt(px = P.x, py = P.y) {
    return { id: LOCAL_EFFECT_ANCHOR.id, x: px + LOCAL_EFFECT_ANCHOR.x, y: py + LOCAL_EFFECT_ANCHOR.y };
  }

  function hurtboxesAt(px = P.x, py = P.y) {
    if (state === 'dead' || state === 'dying') return [];
    const animationState = globalThis.HimikoAnimation?.state?.() || '';
    const lean = animationState === 'dash' ? (P.facing || 1) * 3 : animationState === 'run' || animationState === 'run_shoot' ? (P.facing || 1) * 1.5 : 0;
    return LOCAL_HURTBOXES.map(part => ({ ...part, x: px + part.x + lean, y: py + part.y }));
  }

  function arenaBodyAt(px = P.x, py = P.y) {
    const animationState = globalThis.HimikoAnimation?.state?.() || '';
    const lean = animationState === 'dash' ? (P.facing || 1) * 3 : animationState === 'run' || animationState === 'run_shoot' ? (P.facing || 1) * 1.5 : 0;
    return LOCAL_ARENA_SILHOUETTE.map(part => ({ ...part, x: px + part.x + lean, y: py + part.y }));
  }

  function ellipseInsideFloor(part) {
    if (!pointInPolygon(part.x, part.y)) return false;
    for (let index = 0; index < 24; index++) {
      const angle = index * Math.PI * 2 / 24;
      const px = part.x + Math.cos(angle) * (part.rx + EPSILON);
      const py = part.y + Math.sin(angle) * (part.ry + EPSILON);
      if (!pointInPolygon(px, py)) return false;
    }
    return true;
  }

  function bodyInsideFloor(px = P.x, py = P.y) {
    return feetAt(px, py).every(foot => circleInsideFloor(foot.x, foot.y, foot.r))
      && arenaBodyAt(px, py).every(ellipseInsideFloor);
  }

  function circleHitsRect(circle, rectangle) {
    const nx = Math.max(rectangle.x, Math.min(circle.x, rectangle.x + rectangle.w));
    const ny = Math.max(rectangle.y, Math.min(circle.y, rectangle.y + rectangle.h));
    const dx = circle.x - nx, dy = circle.y - ny;
    return dx * dx + dy * dy < circle.r * circle.r;
  }

  function positionStatus(px, py) {
    if (!bodyInsideFloor(px, py)) return 'arena';
    const feet = feetAt(px, py);
    if (furnitureColliders().some(collider => feet.some(foot => circleHitsRect(foot, collider)))) return 'furniture';
    return 'valid';
  }

  function validPosition(px, py) { return positionStatus(px, py) === 'valid'; }

  function commitPlayerDelta(dx, dy) {
    const nx = P.x + dx, ny = P.y + dy;
    if (positionStatus(nx, ny) !== 'valid') return false;
    P.x = nx; P.y = ny;
    return true;
  }

  function sweepPlayerDelta(dx, dy) {
    if (positionStatus(P.x + dx, P.y + dy) === 'valid') {
      P.x += dx; P.y += dy;
      return 1;
    }
    let low = 0, high = 1;
    for (let iteration = 0; iteration < SWEEP_ITERATIONS; iteration++) {
      const middle = (low + high) / 2;
      if (positionStatus(P.x + dx * middle, P.y + dy * middle) === 'valid') low = middle;
      else high = middle;
    }
    if (low > .01) { P.x += dx * low; P.y += dy * low; }
    return low;
  }

  function tryArenaSlide(dx, dy) {
    const requested = Math.hypot(dx, dy);
    if (!(requested > 0)) return false;
    const frame = nearestFloorFrame();
    const projection = dx * frame.tangentX + dy * frame.tangentY;
    /* Empurrar reto contra a borda deve parar, não escolher sozinho um lado. */
    if (Math.abs(projection) < requested * .24) return false;
    const tangentX = frame.tangentX * projection, tangentY = frame.tangentY * projection;
    const inwardAmount = Math.min(.7, requested * .14);
    const candidates = [];
    for (const scale of [1, .78, .56, .34, .18]) {
      candidates.push({ dx: tangentX * scale, dy: tangentY * scale });
      candidates.push({
        dx: tangentX * scale + frame.inwardX * inwardAmount,
        dy: tangentY * scale + frame.inwardY * inwardAmount
      });
    }
    /* Eixos são apenas uma última alternativa para quinas quase horizontais/verticais. */
    candidates.push({ dx, dy: 0 }, { dx: 0, dy });
    let best = null, bestScore = -Infinity;
    const ux = dx / requested, uy = dy / requested;
    for (const candidate of candidates) {
      const length = Math.hypot(candidate.dx, candidate.dy);
      if (length < .01 || length > requested * 1.02) continue;
      if (positionStatus(P.x + candidate.dx, P.y + candidate.dy) !== 'valid') continue;
      const progress = candidate.dx * ux + candidate.dy * uy;
      const score = progress * 1.3 + length;
      if (score > bestScore) { best = candidate; bestScore = score; }
    }
    if (!best) return false;
    P.x += best.dx; P.y += best.dy;
    slideMoves++;
    return true;
  }

  function movePlayerStep(dx, dy) {
    const targetStatus = positionStatus(P.x + dx, P.y + dy);
    if (targetStatus === 'valid') {
      P.x += dx; P.y += dy; movedSubsteps++;
      return true;
    }
    if (targetStatus === 'arena') blockedArenaMoves++;
    else blockedFurnitureMoves++;

    const startX = P.x, startY = P.y;
    const fraction = targetStatus === 'arena' ? sweepPlayerDelta(dx, dy) : 0;
    const remainingX = dx * (1 - fraction), remainingY = dy * (1 - fraction);
    const slid = targetStatus === 'arena' && tryArenaSlide(remainingX, remainingY);
    if (!slid && targetStatus === 'furniture') {
      const options = Math.abs(dx) >= Math.abs(dy) ? [[dx, 0], [0, dy]] : [[0, dy], [dx, 0]];
      for (const option of options) if (commitPlayerDelta(option[0], option[1])) { slideMoves++; break; }
    }
    const moved = Math.hypot(P.x - startX, P.y - startY) > .001;
    if (moved) movedSubsteps++;
    return moved;
  }

  function movePlayer(dx, dy) {
    if (!Number.isFinite(dx) || !Number.isFinite(dy) || (!dx && !dy)) return;
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / STEP));
    const sx = dx / steps, sy = dy / steps;
    for (let index = 0; index < steps; index++) movePlayerStep(sx, sy);
  }

  function ellipseIntersectsCircle(part, circle, padding = 0) {
    const radius = Math.max(0, Number(circle.r) || 0) + Math.max(0, padding);
    const rx = part.rx + radius, ry = part.ry + radius;
    const dx = circle.x - part.x, dy = circle.y - part.y;
    return dx * dx / (rx * rx) + dy * dy / (ry * ry) <= 1;
  }

  function intersectsCircle(circle, padding = 0) {
    if (!circle || !Number.isFinite(circle.x) || !Number.isFinite(circle.y)) return false;
    return hurtboxesAt().some(part => ellipseIntersectsCircle(part, circle, padding));
  }

  // Sweep against the same six inflated ellipses used by endpoint hits.
  // Hair, staff and the upper torso remain outside the damage region.
  function intersectsProjectile(circle) {
    if (!circle || !Number.isFinite(circle.x) || !Number.isFinite(circle.y)) return false;
    const startX = Number.isFinite(circle.previousX) ? circle.previousX : circle.x;
    const startY = Number.isFinite(circle.previousY) ? circle.previousY : circle.y;
    const radius = Math.max(0, Number(circle.r) || 0);
    return hurtboxesAt().some(part => {
      const rx = part.rx + radius, ry = part.ry + radius;
      const sx = (startX - part.x) / rx, sy = (startY - part.y) / ry;
      const dx = (circle.x - startX) / rx, dy = (circle.y - startY) / ry;
      const length = dx * dx + dy * dy;
      const t = length ? Math.max(0, Math.min(1, -(sx * dx + sy * dy) / length)) : 0;
      return (sx + dx * t) ** 2 + (sy + dy * t) ** 2 <= 1;
    });
  }

  function drawEllipse(part, color) {
    x.beginPath(); x.ellipse(part.x, part.y, part.rx, part.ry, 0, 0, Math.PI * 2);
    x.strokeStyle = color; x.stroke();
  }

  function drawDebug() {
    if (!debug || state === 'dead') return;
    const polygon = floorPolygon();
    x.save(); x.lineWidth = 1; x.setLineDash([5, 4]); x.globalAlpha = .82;
    x.beginPath(); x.moveTo(polygon[0][0], polygon[0][1]);
    for (let i = 1; i < polygon.length; i++) x.lineTo(polygon[i][0], polygon[i][1]);
    x.closePath(); x.strokeStyle = '#62e7ff'; x.stroke(); x.setLineDash([]);
    for (const part of hurtboxesAt()) drawEllipse(part, '#ff5fb7');
    for (const part of arenaBodyAt()) drawEllipse(part, '#55e7ff');
    for (const foot of feetAt()) { x.beginPath(); x.arc(foot.x, foot.y, foot.r, 0, Math.PI * 2); x.strokeStyle = '#8dff78'; x.stroke(); }
    const anchor = effectAnchorAt();
    x.strokeStyle = '#fff1a8'; x.beginPath(); x.moveTo(anchor.x - 3, anchor.y); x.lineTo(anchor.x + 3, anchor.y); x.moveTo(anchor.x, anchor.y - 3); x.lineTo(anchor.x, anchor.y + 3); x.stroke();
    x.strokeStyle = '#ffb84d';
    for (const collider of furnitureColliders()) x.strokeRect(collider.x + .5, collider.y + .5, collider.w - 1, collider.h - 1);
    x.fillStyle = '#090612dd'; x.fillRect(13, 144, 210, 26); x.strokeStyle = '#62e7ff'; x.strokeRect(13.5, 144.5, 209, 25);
    x.fillStyle = '#ffffff'; x.font = '6px "Press Start 2P"'; x.textAlign = 'left';
    x.fillText('CIANO: BORDA · VERDE: PES · LARANJA: MOVEIS', 21, 160); x.restore();
  }

  const previousMove = move;
  move = function (agent, dx, dy, radius) {
    if (agent === P) return movePlayer(dx, dy);
    return previousMove(agent, dx, dy, radius);
  };

  const previousDraw = draw;
  draw = function () {
    const result = previousDraw();
    drawDebug();
    return result;
  };

  const previousDevAction = devAction;
  const previousDevPanel = devPanel;
  devAction = function (action) {
    if (action === 'hitbox') { debug = !debug; devPanel(); return; }
    if (action === 'edge-up' || action === 'edge-left' || action === 'edge-right') {
      debug = true; P.x = 480; P.y = 270; P.inv = Math.max(P.inv, 1.25);
      if (action === 'edge-up') move(P, 0, -1000, P.r);
      if (action === 'edge-left') move(P, -1000, 0, P.r);
      if (action === 'edge-right') move(P, 1000, 0, P.r);
      devMode = false; paused = false; inspectGrimoire = false; O.style.display = 'none';
      notice = action === 'edge-up' ? 'TESTE: LIMITE SUPERIOR' : action === 'edge-left' ? 'TESTE: LIMITE ESQUERDO' : 'TESTE: LIMITE DIREITO';
      return;
    }
    return previousDevAction(action);
  };
  devPanel = function () {
    previousDevPanel();
    if (!devMode) return;
    const shop = O.querySelector('.shop');
    if (shop && !shop.querySelector('[data-hitbox-test]')) {
      const button = document.createElement('button');
      button.className = 'btn'; button.dataset.hitboxTest = '1';
      button.textContent = debug ? 'OCULTAR HITBOX' : 'MOSTRAR HITBOX';
      button.onclick = () => devAction('hitbox'); shop.appendChild(button);
      for (const [action, label] of [['edge-up', 'TESTAR BORDA ↑'], ['edge-left', 'TESTAR BORDA ←'], ['edge-right', 'TESTAR BORDA →']]) {
        const edgeButton = document.createElement('button'); edgeButton.className = 'btn';
        edgeButton.dataset.hitboxEdge = action; edgeButton.textContent = label;
        edgeButton.onclick = () => devAction(action); shop.appendChild(edgeButton);
      }
    }
  };

  globalThis.HimikoPlayerHitbox = Object.freeze({
    version: VERSION,
      localHurtboxes: () => LOCAL_HURTBOXES.map(part => ({ ...part })),
      localFeet: () => LOCAL_FEET.map(foot => ({ ...foot })),
      localArenaSilhouette: () => LOCAL_ARENA_SILHOUETTE.map(part => ({ ...part })),
      localEffectAnchor: () => ({ ...LOCAL_EFFECT_ANCHOR }),
      hurtboxes: hurtboxesAt,
      feet: feetAt,
      effectAnchor: effectAnchorAt,
    intersectsCircle,
    intersectsProjectile,
    validPosition,
    positionStatus,
    pointInFloor: pointInPolygon,
    circleInsideFloor,
    bodyInsideFloor,
    setDebug(value) { debug = Boolean(value); return debug; },
    snapshot: () => ({
      version: VERSION,
      shape: 'compound-ellipses',
      hurtboxParts: LOCAL_HURTBOXES.length,
      damageRegion: 'waist-to-feet',
      effectAnchor: effectAnchorAt(),
      damageHitboxScale:DAMAGE_HITBOX_SCALE,
      damageHitboxAreaRatio:+(DAMAGE_HITBOX_SCALE*DAMAGE_HITBOX_SCALE).toFixed(4),
      movementShape: 'perspective-ground-footprint-ellipses',
      movementParts: LOCAL_ARENA_SILHOUETTE.length,
      floorShape: 'irregular-polygon',
      floorPoints: floorPolygon().length,
      furnitureShape: 'feet-versus-ground-footprints',
      furnitureColliders: furnitureColliders().length,
      position: positionStatus(P.x, P.y),
      debug,
      blockedArenaMoves,
      blockedFurnitureMoves,
      movedSubsteps,
      slideMoves,
      boundaryResponse:'swept-tangent-slide'
    })
  });
})();
