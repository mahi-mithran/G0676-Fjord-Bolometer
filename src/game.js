import { levels } from './levels.js';
import { newRig, updateRig } from './rig.js';
import { newHeat, scanStep, done, mapped, total, heatSignal } from './heat.js';
import { newFric, updateFric, toggleFric } from './friction.js';
import { newBergs, updateBergs } from './icebergs.js';
export const GATE = { x: 760, y: 250, r: 34 };
export const MAX_PARTICLES = 180, MAX_RINGS = 24, MAX_TEXT = 16;
export class Game {
  /** view: {show(scene, game), hud(game)}; input: {read()}; rng: () => [0,1) */
  constructor(view, input, rng = Math.random) {
    Object.assign(this, { view, input, rng, scene: 'menu', raf: 0, last: 0, li: 0, ci: 0, score: 0, base: 0, clock: 0, reason: '', auto: 0, summary: '' });
    this.fx = { p: [], txt: [], rings: [], wake: [], shake: 0 }; this.L = null; this.ch = null; this.cool = 0;
    this.show('menu');
  }
  show(s) { this.scene = s; this.view.show(s, this); }
  start() { this.score = 0; this.li = 0; this.loadLevel(); }
  restart() { this.start(); }
  resetLevel() { if (!this.L) return; this.score = this.base; this.loadLevel(); }
  menu() { this.L = null; this.fx = { p: [], txt: [], rings: [], wake: [], shake: 0 }; this.show('menu'); }
  loadLevel() {
    this.L = levels[this.li]; this.base = this.score; this.hull = 100; this.time = this.L.time;
    this.fric = newFric(this.L); this.bergs = newBergs(this.L); this.stats = { hit: 0, miss: 0 }; this.ci = 0;
    this.fx = { p: [], txt: [], rings: [], wake: [], shake: 0 }; this.loadChamber(); this.show('playing'); this.view.hud(this);
  }
  loadChamber() {
    this.ch = this.L.chambers[this.ci]; this.rig = newRig(60, 250); this.heat = newHeat(this.ch);
    this.bergs.list = []; this.cool = 1; this.tgt = null; this.fx.wake = []; this.signal = heatSignal(this.heat, this.rig);
  }
  announce(msg) { this.view.announce?.(msg); }
  pause() { if (this.scene === 'playing') { this.show('paused'); this.announce('Game paused'); } else if (this.scene === 'paused') { this.show('playing'); this.announce('Game resumed'); } }
  sound(name, mag = 1) { this.view.sfx?.(name, mag); }
  over(reason) {
    this.sound('over'); this.announce(`Game over: ${reason}`);
    this.reason = reason;
    const tip = reason === 'Hull destroyed'
      ? 'Watch the red drop lanes and clear them before the calving timer closes.'
      : reason === 'Route blocked'
        ? 'Map sources quickly before calving icebergs seal the lower channel.'
        : 'Follow the warm thermal arc around your rig to locate heat sources faster.';
    this.failInfo = {
      reason, tip, level: this.li + 1, name: this.L?.name || '',
      chamber: this.ci + 1, chambers: this.L?.chambers?.length || 1,
      mapped: this.heat ? mapped(this.heat) : 0, total: this.heat ? total(this.heat) : 0,
      timeLeft: Math.ceil(this.time || 0), hull: Math.round(this.hull || 0),
      blocked: this.bergs?.blocked || 0, limit: this.L?.bergs?.limit || 0,
    };
    this.burst(this.rig.x, this.rig.y, '#ff6a5a', 40);
    this.ring(this.rig.x, this.rig.y, '#ff6a5a', 150, 0.85, 4);
    this.fx.shake = 14; this.show('over');
  }
  text(t, x, y, c = '#fff') { this.fx.txt.push({ t, x, y, c, l: 1.4 }); if (this.fx.txt.length > MAX_TEXT) this.fx.txt.shift(); }
  ring(x, y, c, maxR = 85, life = 0.65, lw = 3) { this.fx.rings.push({ x, y, c, maxR, l: life, maxL: life, lw }); if (this.fx.rings.length > MAX_RINGS) this.fx.rings.shift(); }
  burst(x, y, c, n = 16, sp = 160) {
    for (let i = 0; i < n; i++) { const a = this.rng() * 6.283, v = sp * (0.3 + this.rng()); this.fx.p.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 0.6 + this.rng() * 0.5, c }); }
    if (this.fx.p.length > MAX_PARTICLES) this.fx.p.splice(0, this.fx.p.length - MAX_PARTICLES);
  }
  step(dt, a) {
    dt = Math.min(dt, 0.05); this.clock += dt; const fx = this.fx;
    fx.p = fx.p.filter((p) => { p.x += p.vx * dt; p.y += p.vy * dt; return (p.l -= dt) > 0; });
    fx.txt = fx.txt.filter((t) => { t.y -= 24 * dt; return (t.l -= dt) > 0; }); fx.shake = Math.max(0, fx.shake - dt * 30);
    fx.rings = fx.rings.filter((q) => (q.l -= dt) > 0);
    fx.wake = fx.wake.filter((w) => (w.l -= dt) > 0);
    if (this.scene === 'levelDone') { this.auto -= dt; this.view.hud(this); if (this.auto <= 0) this.next(); return; }
    if (this.scene === 'win' && this.rng() < 0.4) this.burst(100 + this.rng() * 600, 80 + this.rng() * 300, ['#ffd34a', '#7fb0ff', '#3dffa0', '#ff7a5a'][(this.rng() * 4) | 0], 14, 200);
    if (this.scene !== 'playing') return;
    const L = this.L, r = this.rig;
    this.time -= dt; if (this.time <= 0) { this.time = 0; return this.over('Time ran out'); }
    if (updateFric(this.fric, L, dt)) { this.sound('fric'); const fm = this.fric.mode === 'zero' ? 'Zero friction' : 'High friction'; this.announce(fm); this.text(fm.toUpperCase(), 400, 60, '#9fe'); fx.shake = 4; }
    const bump = updateRig(r, a, this.fric.mode, dt, this.ch.walls);
    if (bump && bump.speed > 75) {
      this.sound('bump', Math.min(1, bump.speed / 300));
      r.hitT = Math.max(r.hitT || 0, Math.min(0.26, bump.speed / 1200));
      fx.shake = Math.max(fx.shake, Math.min(6, bump.speed / 65));
      this.burst(bump.x, bump.y, '#d6f2ff', Math.min(10, Math.round(bump.speed / 45)), 110);
      this.ring(bump.x, bump.y, '#bfeaff', 28 + Math.min(26, bump.speed / 14), 0.32, 2);
    }
    const spd = Math.hypot(r.vx, r.vy);
    if (spd > 28) { fx.wake.push({ x: r.x, y: r.y, l: 0.55, maxL: 0.55, r: 6 + Math.min(8, spd / 45) }); if (fx.wake.length > 36) fx.wake.shift(); }
    if (r.thrust && this.rng() < 0.6) { const ba = r.thrustAng + Math.PI; this.burst(r.x + Math.cos(ba) * 14, r.y + Math.sin(ba) * 14, '#9fdcff', 1, 50); }
    this.cool -= dt;
    for (const [x, y] of this.ch.switches || []) if (this.cool <= 0 && Math.hypot(r.x - x, r.y - y) < 26) {
      this.cool = 1; if (L.fric === 'switch') { toggleFric(this.fric); this.sound('fric'); this.text(this.fric.mode === 'zero' ? 'ZERO FRICTION' : 'HIGH FRICTION', x, y - 20, '#9fe'); this.burst(x, y, '#9fe', 18); }
    }
    const sc = scanStep(this.heat, r, dt, this.ch.walls || [], this.stats); this.tgt = sc.tgt;
    this.signal = heatSignal(this.heat, r);
    for (const e of sc.ev) {
      if (e.type === 'reveal') { this.score += 100; this.sound('reveal'); this.announce('Heat source mapped'); this.text('+100 SOURCE', e.s.x, e.s.y - 20, '#ffb070'); this.burst(e.s.x, e.s.y, '#ff9a3a', 30); this.ring(e.s.x, e.s.y, '#ffcf70', 110, 0.7, 3.5); this.ring(e.s.x, e.s.y, '#ff8a3a', 70, 0.45, 2); fx.shake = 5; if (done(this.heat)) { this.sound('unlock'); this.announce('Exit unlocked'); this.text('EXIT UNLOCKED', 600, 250, '#7fff9f'); this.ring(GATE.x, GATE.y, '#7fff9f', 130, 0.9, 4); } }
      else { this.sound('decoy'); this.text('DECOY', e.s.x, e.s.y - 20, '#8ab'); this.burst(e.s.x, e.s.y, '#6a8fb0', 10); this.ring(e.s.x, e.s.y, '#7b9ab8', 65, 0.5, 2); }
    }
    for (const e of updateBergs(this.bergs, L, r, dt, !!this.ch.rush, this.rng)) {
      if (e.type === 'warn') { this.sound('warn'); this.text('CALVING!', 400, 100, '#ff8a6a'); }
      if (e.type === 'drop') { this.sound('drop'); this.burst(e.x, e.y, '#dff6ff', 14, 130); fx.shake = Math.max(fx.shake, 4); }
      if (e.type === 'hit') { this.hull -= 20; this.sound('hit'); r.hitT = 0.45; fx.shake = 12; this.burst(e.x, e.y, '#fff', 24); this.ring(r.x, r.y, '#ff6a5a', 72, 0.45, 3); this.text('-20 HULL', r.x, r.y - 20, '#f66'); }
      if (e.type === 'block') { this.sound('block'); this.text(`ROUTE BLOCKED ${this.bergs.blocked}/${L.bergs.limit}`, 400, 440, '#f88'); this.burst(e.x ?? 400, e.y ?? 486, '#a8dcff', 16, 120); this.ring(e.x ?? 400, e.y ?? 486, '#8ac6f2', 52, 0.55, 2.5); }
    }
    if (L.bergs && this.bergs.blocked >= L.bergs.limit) return this.over('Route blocked');
    if (this.hull <= 0) { this.hull = 0; return this.over('Hull destroyed'); }
    if (done(this.heat) && Math.hypot(r.x - GATE.x, r.y - GATE.y) < GATE.r) this.chamberDone();
    this.view.hud(this);
  }
  chamberDone() {
    this.burst(GATE.x, GATE.y, '#7fff9f', 30); this.ring(GATE.x, GATE.y, '#7fff9f', 140, 0.75, 4);
    if (++this.ci < this.L.chambers.length) { this.loadChamber(); this.text(`CHAMBER ${this.ci + 1}`, 400, 250, '#fff'); return; }
    const acc = this.stats.hit / Math.max(0.01, this.stats.hit + this.stats.miss);
    const sp = Math.round(this.time * 5), ac = Math.round(acc * 300), hl = Math.round(this.hull * 3);
    this.score += sp + ac + hl;
    this.doneInfo = { speed: sp, accBonus: ac, accPct: Math.round(acc * 100), hullBonus: hl, totalBonus: sp + ac + hl, timeLeft: Math.ceil(this.time), hull: Math.round(this.hull) };
    this.summary = `Speed +${sp} · Accuracy +${ac} (${this.doneInfo.accPct}%) · Hull +${hl}`;
    for (let i = 0; i < 3; i++) this.burst(200 + i * 200, 180 + (i % 2) * 80, ['#7fff9f', '#ffd34a', '#7fb0ff'][i], 18, 210);
    this.auto = 4; this.autoMax = 4; this.sound(this.li === levels.length - 1 ? 'win' : 'levelDone'); this.show(this.li === levels.length - 1 ? 'win' : 'levelDone');
  }
  next() { if (this.scene !== 'levelDone') return; this.li++; this.loadLevel(); }
  /** Single rAF loop for the page lifetime. */
  run(draw) {
    if (this.raf) return;
    const tick = (t) => { const dt = Math.min(0.05, (t - (this.last || t)) / 1000); this.last = t; this.step(dt, this.input.read()); draw(this, dt); this.raf = requestAnimationFrame(tick); };
    this.raf = requestAnimationFrame(tick);
  }
}
export { mapped, total };
/** Computes compact level and chamber progress metrics for the HUD. */
export function levelProgress(g) {
  if (!g.L) return { level: 0, totalLevels: levels.length, name: '', diff: '', chamber: 0, chambers: 0, mapped: 0, total: 0, ratio: 0, timeLow: false };
  const m = mapped(g.heat), t = total(g.heat), n = g.L.chambers.length;
  const chFrac = t ? m / t : 0;
  return {
    level: g.li + 1,
    totalLevels: levels.length,
    name: g.L.name,
    diff: g.L.diff,
    chamber: g.ci + 1,
    chambers: n,
    mapped: m,
    total: t,
    ratio: Math.min(1, (g.ci + chFrac) / Math.max(1, n)),
    timeLow: g.time <= 15,
  };
}
/** Returns contextual non-blocking guidance hint for the current game state. */
export function getHint(g) {
  if (!g.L || g.scene !== 'playing') return '';
  const m = mapped(g.heat), t = total(g.heat);
  if (done(g.heat)) return g.li === 0 ? 'All sources mapped! Enter the green EXIT gate on the right.' : '';
  if (g.li === 0) {
    if (g.tgt) return 'Keep holding SCAN until the lock ring reaches 100%!';
    if (m === 0 && g.signal && g.signal.dist < 280) return 'Hold Space or mouse button to scan along the dashed aim line.';
    if (m === 0) return 'Follow the warm arc around your rig · WASD/Arrows move · Mouse/Q/E aim.';
    return `Great! ${t - m} source${t - m === 1 ? '' : 's'} remaining — follow the warm signal arc.`;
  }
  const elapsed = g.L.time - g.time;
  if (g.ch?.rush) return 'Collapse chamber: calving speed doubled — stay clear of red lanes!';
  if (g.ci === 0 && elapsed < 10) {
    if (g.li === 1) return 'Friction alternates — cyan border means zero-friction drift!';
    if (g.li === 2) return 'Watch red lanes — calving icebergs damage hull & block the route.';
    if (g.li === 3) return 'Walls block your scan beam — reposition for a clear line of sight.';
    if (g.li === 4) return 'Pass over SW diamonds to toggle friction · Cool blue rings are decoys.';
  }
  return '';
}
