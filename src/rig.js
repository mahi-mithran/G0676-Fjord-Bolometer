import { FRIC } from './friction.js';
export const R = 14, W = 800, H = 500;
export const norm = (a) => { a %= Math.PI * 2; return a < -Math.PI ? a + Math.PI * 2 : a > Math.PI ? a - Math.PI * 2 : a; };
export const newRig = (x, y) => ({ x, y, vx: 0, vy: 0, ang: 0, angV: 0, scanning: false, thrust: 0, thrustAng: 0 });
/** a = {dx,dy,rot,scan,aimTo}. Returns true if a wall/bound bump happened. */
export function updateRig(r, a, mode, dt, walls = []) {
  const f = FRIC[mode];
  if (a.aimTo) {
    const target = Math.atan2(a.aimTo.y - r.y, a.aimTo.x - r.x);
    const diff = norm(target - r.ang);
    const step = Math.sign(diff) * Math.min(Math.abs(diff), Math.max(Math.abs(diff) * Math.min(1, dt * 22), 14 * dt));
    r.ang = norm(r.ang + step);
    r.angV = 0;
  } else {
    const targetV = (a.rot || 0) * 2.8;
    const blend = 1 - Math.exp(-(a.rot ? 16 : 20) * dt);
    r.angV = (r.angV || 0) + (targetV - (r.angV || 0)) * blend;
    if (Math.abs(r.angV) < 0.002 && !a.rot) r.angV = 0;
    r.ang = norm(r.ang + r.angV * dt);
  }
  r.scanning = !!a.scan;
  const dx = a.dx, dy = a.dy, l = Math.hypot(dx, dy) || 1;
  r.thrust = dx || dy ? 1 : 0;
  if (r.thrust) r.thrustAng = Math.atan2(dy, dx);
  r.vx += (dx / l) * f.accel * dt; r.vy += (dy / l) * f.accel * dt;
  const d = Math.exp(-f.damp * dt); r.vx *= d; r.vy *= d;
  const sp = Math.hypot(r.vx, r.vy); if (sp > 420) { r.vx *= 420 / sp; r.vy *= 420 / sp; }
  r.x += r.vx * dt; r.y += r.vy * dt;
  let hit = false;
  if (r.x < R) { r.x = R; r.vx = Math.abs(r.vx) * f.bounce; hit = true; }
  if (r.x > W - R) { r.x = W - R; r.vx = -Math.abs(r.vx) * f.bounce; hit = true; }
  if (r.y < R) { r.y = R; r.vy = Math.abs(r.vy) * f.bounce; hit = true; }
  if (r.y > H - R) { r.y = H - R; r.vy = -Math.abs(r.vy) * f.bounce; hit = true; }
  for (const [x, y, w, h] of walls) {
    const cx = Math.max(x, Math.min(r.x, x + w)), cy = Math.max(y, Math.min(r.y, y + h));
    const ox = r.x - cx, oy = r.y - cy, dd = Math.hypot(ox, oy);
    if (dd < R && dd > 0) {
      const nx = ox / dd, ny = oy / dd; r.x = cx + nx * R; r.y = cy + ny * R;
      const vn = r.vx * nx + r.vy * ny;
      if (vn < 0) { r.vx -= (1 + f.bounce) * vn * nx; r.vy -= (1 + f.bounce) * vn * ny; }
      hit = true;
    }
  }
  return hit;
}
