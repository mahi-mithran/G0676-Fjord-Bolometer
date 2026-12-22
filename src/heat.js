export const RANGE = 300, SCAN_TIME = 0.8;
export const RANGE_TICKS = [100, 200, RANGE];
const W = 800, H = 500;
export const newHeat = (ch) => ch.sources.map(([x, y, d]) => ({ x, y, decoy: !!d, rev: false, c: 0, revT: 0 }));
export const mapped = (h) => h.filter((s) => !s.decoy && s.rev).length;
export const total = (h) => h.filter((s) => !s.decoy).length;
export const done = (h) => mapped(h) === total(h);
export const chargePct = (s) => Math.max(0, Math.min(100, Math.round((s?.c || 0) * 100)));
const inWall = (x, y, ws) => ws.some(([a, b, w, hh]) => x >= a && x <= a + w && y >= b && y <= b + hh);
/** Traces the sensor ray from rig along ang up to max px, stopping at walls or bounds. */
export function rayEnd(r, walls = [], max = RANGE, ang = r.ang) {
  const dx = Math.cos(ang), dy = Math.sin(ang);
  let last = 0, blocked = false;
  for (let t = 4; t <= max; t += 4) {
    const x = r.x + dx * t, y = r.y + dy * t;
    if (x < 0 || x > W || y < 0 || y > H || inWall(x, y, walls)) { blocked = true; break; }
    last = t;
  }
  if (!blocked) last = max;
  return { x: r.x + dx * last, y: r.y + dy * last, dist: last, blocked };
}
/** Builds a wall-clipped fan polygon for the sensor scan beam cone. */
export function beamPolygon(r, walls = [], max = RANGE, halfAngle = 0.12, rays = 9) {
  const pts = [{ x: r.x, y: r.y }];
  for (let i = 0; i < rays; i++) {
    const t = rays === 1 ? 0 : (i / (rays - 1)) * 2 - 1;
    const end = rayEnd(r, walls, max, r.ang + t * halfAngle);
    pts.push({ x: end.x, y: end.y });
  }
  return pts;
}
/** Returns bolometer proximity reading {strength: 0..1, ang, dist} for nearest unrevealed real source. */
export function heatSignal(h, r) {
  let best = Infinity, ang = null;
  for (const s of h) {
    if (s.rev || s.decoy) continue;
    const d = Math.hypot(s.x - r.x, s.y - r.y);
    if (d < best) { best = d; ang = Math.atan2(s.y - r.y, s.x - r.x); }
  }
  if (ang === null) return { strength: 0, ang: null, dist: Infinity };
  return { strength: Math.max(0.08, Math.min(1, 1 - best / 560)), ang, dist: best };
}
export function canSee(r, s, walls = []) {
  const d = Math.hypot(s.x - r.x, s.y - r.y);
  for (let t = 10; t < d; t += 10) if (inWall(r.x + (s.x - r.x) * t / d, r.y + (s.y - r.y) * t / d, walls)) return false;
  return true;
}
/** Charges the nearest unrevealed source in the beam. Updates stats {hit, miss}. */
export function scanStep(h, r, dt, walls, st) {
  const ev = []; let tgt = null, best = 1e9;
  for (const s of h) {
    if (s.rev) { s.revT = Math.min(1, (s.revT ?? 1) + dt * 2.2); continue; }
    const d = Math.hypot(s.x - r.x, s.y - r.y);
    let da = Math.atan2(s.y - r.y, s.x - r.x) - r.ang; da = Math.abs(Math.atan2(Math.sin(da), Math.cos(da)));
    if (d < RANGE && da < 0.1 + 18 / Math.max(d, 1) && canSee(r, s, walls) && d < best) { best = d; tgt = s; }
  }
  if (!r.scanning) { for (const s of h) if (!s.rev) s.c = Math.max(0, s.c - dt * 1.5); return { ev, tgt: null }; }
  if (!tgt) { st.miss += dt; return { ev, tgt: null }; }
  st.hit += dt; tgt.c += dt / SCAN_TIME;
  if (tgt.c >= 1) { tgt.rev = true; ev.push({ type: tgt.decoy ? 'decoy' : 'reveal', s: tgt }); }
  return { ev, tgt };
}
