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
