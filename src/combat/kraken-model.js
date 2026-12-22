/* Encounter geometry and clocks. Telegraphs and collisions share the same records. */
(() => {
  'use strict';
  const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const TAU = Math.PI * 2;

  function segmentCircle(ax, ay, bx, by, cx, cy, r) {
    const dx = bx - ax, dy = by - ay, ox = ax - cx, oy = ay - cy;
    const a = dx * dx + dy * dy, c = ox * ox + oy * oy - r * r;
    if (c <= 0) return 0;
    if (a < 1e-9) return null;
    const b = ox * dx + oy * dy, disc = b * b - a * c;
    if (disc < 0) return null;
    const t = (-b - Math.sqrt(disc)) / a;
    return t >= 0 && t <= 1 ? t : null;
  }

  class KrakenModel {
    constructor({ x = 480, y = 230, bounds = { left: 40, right: 920, top: 50, bottom: 470 }, valid = () => true, walkable = () => true } = {}) {
      Object.assign(this, { x, y, bounds, valid, walkable, stage: 1, time: 0, rest: 1.05, serial: 0, salvo: 0, action: null, events: [], stopped: false });
    }
    emit(kind, extra = {}) { this.events.push({ kind, ...extra }); }
    takeEvents() { return this.events.splice(0); }
    cancel() { this.action = null; this.events = []; this.rest = 1.2; }
    stop() { this.cancel(); this.stopped = true; }
    setStage(stage) { this.cancel(); this.stage = stage; this.salvo = stage === 2 ? 2 : 0; this.serial = 0; this.stopped = false; this.rest = 1.05; }
    members() { return this.stage === 1 ? [0,1,2,3,4,5,6,7] : this.stage === 2 ? [0,1,2,5,6] : [2,6]; }
    socket(id) { const a = -Math.PI / 2 + id * TAU / 8; return { x: this.x + Math.cos(a) * 44, y: this.y + Math.sin(a) * 44 }; }

    // Search real walkable paths; empty area on the other side of furniture is not enough.
    escape(player, lane, radius, warning) {
      const step = 16, margin = (player.r || 24) + 10, budget = Math.max(0, player.speed || 180) * Math.max(0, warning - .35);
      const queue = [{ x: player.x, y: player.y, distance: 0 }], seen = new Set(['0,0']);
      for (let i = 0; i < queue.length && i < 6000; i++) {
        const p = queue[i];
        if ((Array.isArray(lane) ? lane : [{y:lane,r:radius}]).every(l => Math.abs(p.y - l.y) > l.r + margin)) return p;
        if (p.distance + step > budget) continue;
        for (const [dx, dy] of [[step, 0], [-step, 0], [0, step], [0, -step]]) {
          const x = p.x + dx, y = p.y + dy, key = Math.round((x - player.x) / step) + ',' + Math.round((y - player.y) / step);
          if (seen.has(key)) continue;
          seen.add(key);
          if ([.25, .5, .75, 1].every(t => this.walkable(p.x + dx * t, p.y + dy * t))) queue.push({ x, y, distance: p.distance + step });
        }
      }
      return null;
    }
    begin(kind, player) {
      if (this.action || this.stopped) return false;
      const a = { kind, age: 0, id: ++this.serial, released: false };
      if (kind === 'tips') {
        const count = Math.min(this.stage === 2 ? 5 : 3, 2 + this.salvo), tips = [], base = Math.atan2(player.y - this.y, player.x - this.x);
        Object.assign(a,{firstFire:this.stage===2?1.2:1.35,aimLead:this.stage===2?.36:.42,cadence:this.stage===2?.15:.18,rounds:this.stage===2?5:4});
        // A half-circle, never a closed ring around the player. Leave the opposite side open.
        for (let i = 0; i < count; i++) {
          const angle = base + (i - (count - 1) / 2) * (count > 3 ? .65 : .85);
          let spot = null;
          for (const radius of [120, 150, 180, 210]) {
            const x = player.x + Math.cos(angle) * radius, y = player.y + Math.sin(angle) * radius;
            if (this.valid(x, y, 29) && Math.hypot(x - this.x, y - this.y) > 105 && tips.every(t => Math.hypot(t.x - x, t.y - y) > 72)) { spot = { x, y }; break; }
          }
          if (spot) tips.push({ ...spot, member: (this.stage === 2 ? [0,1,2,5,6] : [1,3,5])[i], angle: 0, locked: false, shots: 0, fireAt: a.firstFire + i * .13 });
        }
        if (!tips.length) return false;
        Object.assign(a, { tips, duration: tips[tips.length-1].fireAt+(a.rounds-1)*a.cadence+.65 }); this.salvo++;
      } else if (kind === 'train') {
        const b = this.bounds, r = (b.bottom - b.top) * .15, warning = 1.45;
        let chosen = null;
        for (const y of [clamp(player.y, b.top + r + 12, b.bottom - r - 12), (b.top + b.bottom) / 2, b.top + r + 22, b.bottom - r - 22]) {
          const route = this.escape(player, y, r, warning);
          if (route) { chosen = { y, route }; break; }
        }
        if (!chosen) return false;
        Object.assign(a, { ...chosen, r, warning, travel: .76, hold: .16, retract: .74, duration: warning + .76 + .16 + .74 + .28, side: this.serial % 2 ? 1 : -1, member: 2 });
        a.lanes = [{ y:a.y, r, side:a.side, member:2 }];
        if (this.stage === 2) {
          const height=b.bottom-b.top;
          const lanes=[{y:b.top+height*.2,r,side:1,member:2},{y:b.bottom-height*.2,r,side:-1,member:6}];
          const route=this.escape(player,lanes,r,1.75);
          if(route){a.lanes=lanes;a.route=route;a.warning=1.75;a.duration=a.warning+a.travel+a.hold+a.retract+.28;}
        }
      } else if (kind === 'shield') {
        const angle = Math.atan2(player.y - this.y, player.x - this.x), d = Math.hypot(player.x - this.x, player.y - this.y);
        if (d < 160) return false;
        const entry = { x: this.x + Math.cos(angle) * 93, y: this.y + Math.sin(angle) * 93, r: 34, angle };
        const b = this.bounds;
        let exit = null;
        // Opposite side of the arena from the shield, fixed for the whole action.
        for (const inset of [65, 110, 160, 210]) {
          const x = entry.x >= (b.left + b.right) / 2 ? b.left + inset : b.right - inset;
          for (const y of [player.y, (b.top + b.bottom) / 2, player.y - 80, player.y + 80]) {
            if (this.valid(x, y, 37) && Math.hypot(x - player.x, y - player.y) > 90 && Math.hypot(x - entry.x, y - entry.y) > 210) { exit = { x, y, r: 34, angle: angle + Math.PI }; break; }
          }
          if (exit) break;
        }
        if (!exit || !this.valid(entry.x, entry.y, 36)) return false;
        Object.assign(a, { entry, exit, warning: .85, activeUntil: 3.2, duration: 3.65, pulse: 0 });
      } else return false;
      this.action = a; this.emit('prepare', { attack: kind }); return true;
    }
    update(dt, player, hasResidualShots = false) {
      if (this.stopped) return;
      dt = clamp(Number(dt) || 0, 0, .05); this.time += dt;
      const a = this.action;
      if (!a) {
        this.rest -= dt;
        // Begin the next warning while the last volley exits; do not wait indefinitely.
        if (this.rest > 0 || (hasResidualShots&&this.rest>-(this.stage===2?.2:.35))) return;
        const sequence=this.stage===2?['tips','train','tips','shield','train','tips']:['tips','train','tips','shield'];
        const kind = sequence[this.serial % sequence.length];
        if (!this.begin(kind, player)) { this.rest = .25; }
        return;
      }
      a.age += dt;
      if (a.kind === 'tips') for (const t of a.tips) {
        if (!t.locked && a.age >= t.fireAt - a.aimLead) { t.angle = Math.atan2(player.y - t.y, player.x - t.x); t.locked = true; }
        while (t.shots < a.rounds && a.age >= t.fireAt + t.shots * a.cadence) {
          t.shots++;this.emit('shot', { x: t.x, y: t.y, angle: t.angle, member: t.member, speed:this.stage===2?320:285 });
        }
      }
      if (a.kind !== 'tips' && !a.released && a.age >= a.warning) { a.released = true; this.emit('release', { attack: a.kind }); }
      if (a.kind === 'shield') a.pulse = Math.max(0, a.pulse - dt);
      if (a.age >= a.duration) { this.action = null; this.rest = this.stage===2?.4:.6; this.emit('recover'); }
    }
    trainSegment(age = this.action?.age, lane = this.action?.lanes?.[0] || this.action) {
      const a = this.action;
      if (a?.kind !== 'train' || age < a.warning || age >= a.warning + a.travel + a.hold + a.retract) return null;
      const b = this.bounds, start = lane.side === 1 ? b.left : b.right, end = lane.side === 1 ? b.right-18 : b.left+18;
      const elapsed=age-a.warning,returning=elapsed>a.travel+a.hold;
      const progress=returning?1-clamp((elapsed-a.travel-a.hold)/a.retract):clamp(elapsed/a.travel);
      const eased=progress*progress*(3-2*progress),head=mix(start,end,eased);
      // The base never leaves its portal. Withdrawal retraces the same lane.
      return { left: Math.min(head, start), right: Math.max(head, start), head, tail:start, y: lane.y, r: lane.r, progress:eased, motion:returning?'retract':elapsed<a.travel?'advance':'hold' };
    }
    shieldActive() { const a = this.action; return a?.kind === 'shield' && a.age >= a.warning && a.age < a.activeUntil; }
    intercept(b) {
      if (!this.shieldActive() || b.krakenTraversed || b.owner !== 'p' || !(b.life > 0) || b.classMeleeMarker) return null;
      const a = this.action, px = b.previousX ?? b.x, py = b.previousY ?? b.y;
      let first = null;
      for (const [name, p] of [['entry', a.entry], ['exit', a.exit]]) {
        const t = segmentCircle(px, py, b.x, b.y, p.x, p.y, p.r + (b.r || 0));
        if (t !== null && (!first || t < first.t)) first = { name, t };
      }
      if (!first) return null;
      a.pulse = .3;
      return { hostile: first.name === 'entry', from: a[first.name], to: first.name === 'entry' ? a.exit : a.entry };
    }
  }
  KrakenModel.segmentCircle = segmentCircle;
  globalThis.HimikoKrakenModel = KrakenModel;
  if (typeof module !== 'undefined') module.exports = KrakenModel;
})();
