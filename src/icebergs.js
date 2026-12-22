export const newBergs = (L) => ({ list: [], blocked: 0, t: L.bergs ? L.bergs.first : 0 });
/** Returns 0..1 warning countdown progress for a pending calving iceberg. */
export function warnProgress(b, L) {
  const total = L?.bergs?.warn || 1;
  return Math.max(0, Math.min(1, 1 - Math.max(0, b.wt) / total));
}
/** rush doubles the calving rate (final collapse chamber). Returns events. */
/** Summarizes active chamber hazards for overlays and tests. */
export function chamberHazards(L, ch, bergs) {
  const limit = L?.bergs?.limit || 0;
  return {
    rush: !!ch?.rush,
    bergs: !!L?.bergs,
    switches: (ch?.switches || []).length > 0,
    decoys: (ch?.sources || []).some((s) => !!s[2]),
    blockedRatio: limit ? Math.min(1, (bergs?.blocked || 0) / limit) : 0,
  };
}
export function updateBergs(b, L, rig, dt, rush, rng) {
  const ev = [], c = L.bergs; if (!c) return ev;
  b.t -= dt * (rush ? 2 : 1);
  if (b.t <= 0) {
    b.t = c.every;
    b.list.push({ x: 120 + rng() * 580, y: 30, r: 28, wt: c.warn, vy: 0, rot: rng() * 6.283, vrot: (rng() - 0.5) * 1.4, seed: Math.floor(rng() * 100) });
    ev.push({ type: 'warn' });
  }
  for (let i = b.list.length - 1; i >= 0; i--) {
    const g = b.list[i];
    if (g.wt > 0) { g.wt -= dt; if (g.wt <= 0) { g.vy = c.speed * 2.2; ev.push({ type: 'drop', x: g.x, y: g.y }); } continue; }
    g.y += g.vy * dt;
    g.rot = (g.rot || 0) + (g.vrot || 0) * dt;
    if (Math.hypot(g.x - rig.x, g.y - rig.y) < g.r + 14) {
      const a = Math.atan2(rig.y - g.y, rig.x - g.x); rig.vx += Math.cos(a) * 320; rig.vy += Math.sin(a) * 320;
      b.list.splice(i, 1); ev.push({ type: 'hit', x: g.x, y: g.y }); continue;
    }
    if (g.y > 480) { b.list.splice(i, 1); b.blocked++; ev.push({ type: 'block', x: g.x, y: 486 }); }
  }
  return ev;
}
