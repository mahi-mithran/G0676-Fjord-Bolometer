export const FRIC = { high: { accel: 1400, damp: 9, bounce: 0.1 }, zero: { accel: 260, damp: 0.12, bounce: 0.85 } };
export const newFric = (L) => ({ mode: L.fric === 'zero' ? 'zero' : 'high', t: 0 });
export const toggleFric = (f) => { f.mode = f.mode === 'high' ? 'zero' : 'high'; f.t = 0; };
/** Advances the alternation timer (only for 'alt' levels). Returns true when state flipped. */
export function updateFric(f, L, dt) {
  if (L.fric !== 'alt') return false;
  f.t += dt;
  if (f.t >= L.period) { toggleFric(f); return true; }
  return false;
}
/** Returns friction HUD metadata including countdown ratio and imminent-flip warning. */
export function fricStatus(f, L) {
  const mode = f.mode, label = mode === 'zero' ? 'ZERO' : 'HIGH';
  if (!L || L.fric !== 'alt') return { mode, label, remaining: null, ratio: 0, soon: false, kind: L?.fric === 'switch' ? 'switch' : 'fixed' };
  const remaining = Math.max(0, L.period - f.t);
  return { mode, label, remaining, ratio: Math.min(1, f.t / L.period), soon: remaining <= 2, kind: 'alt' };
}
/** Returns 0..1 intensity of zero-friction inertia drift based on rig speed. */
export function driftIntensity(r, mode) {
  if (mode !== 'zero') return 0;
  return Math.max(0, Math.min(1, (Math.hypot(r.vx, r.vy) - 20) / 260));
}
