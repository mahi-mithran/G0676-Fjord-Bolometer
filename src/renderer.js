import { GATE, getHint } from './game.js';
import { done, RANGE, RANGE_TICKS, rayEnd, beamPolygon } from './heat.js';
import { fricStatus, driftIntensity } from './friction.js';
import { warnProgress, chamberHazards } from './icebergs.js';
/** Generates deterministic drifting frost/snow motes for ambient fjord atmosphere. */
export function createSnowField(count = 42) {
  return Array.from({ length: count }, (_, i) => ({
    x: (i * 197 + 43) % 800,
    y: (i * 131 + 17) % 500,
    vx: 6 + (i % 5) * 4,
    vy: 14 + (i % 7) * 5,
    r: 0.9 + (i % 3) * 0.55,
    a: 0.16 + (i % 4) * 0.08,
  }));
}
export function sampleSnow(field, clock, calm = false) {
  const t = calm ? 0 : clock;
  return field.map((m) => ({ x: (m.x + t * m.vx) % 800, y: (m.y + t * m.vy) % 500, r: m.r, a: m.a }));
}
export function createRenderer(cv) {
  const g = cv.getContext('2d'), m = document.createElement('canvas'); m.width = 800; m.height = 500; const mg = m.getContext('2d');
  const bgC = document.createElement('canvas'); bgC.width = 800; bgC.height = 500; const bgG = bgC.getContext('2d');
  let cachedLi = -99;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (dpr > 1) { cv.width = 800 * dpr; cv.height = 500 * dpr; }
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  let calm = mq.matches;
  const onMq = (e) => { calm = e.matches; };
  mq.addEventListener ? mq.addEventListener('change', onMq) : mq.addListener?.(onMq);
  const snow = createSnowField(42);
  const drawRidgesTo = (ctx, col, baseY, amp, freq, phase) => {
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-20, 520);
    for (let x = -20; x <= 820; x += 40) {
      const y = baseY - Math.abs(Math.sin(x * freq + phase)) * amp - Math.sin(x * freq * 2.1 + phase * 1.7) * (amp * 0.25);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(820, 520); ctx.closePath(); ctx.fill();
  };
  const ensureBg = (li, T) => {
    if (cachedLi === li) return;
    cachedLi = li;
    const gr = bgG.createLinearGradient(0, 0, 0, 500);
    if (!T) { gr.addColorStop(0, '#04091b'); gr.addColorStop(1, '#0b1e44'); }
    else { gr.addColorStop(0, T.bg[0]); gr.addColorStop(1, T.bg[1]); }
    bgG.fillStyle = gr; bgG.fillRect(0, 0, 800, 500);
    drawRidgesTo(bgG, T ? 'rgba(0,0,0,0.2)' : 'rgba(12,24,52,0.55)', 385, 92, 0.0065, Math.max(0, li) * 1.3 + 0.4);
    drawRidgesTo(bgG, T ? 'rgba(0,0,0,0.32)' : 'rgba(6,14,32,0.75)', 430, 54, 0.01, Math.max(0, li) * 0.9 + 2.1);
  };
  return (s) => {
    g.save(); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, 800, 500);
    if (!s.L) {
      ensureBg(-1, null); g.drawImage(bgC, 0, 0);
      for (let i = 0; i < 3; i++) {
        g.fillStyle = '#3b6cff'; g.globalAlpha = 0.09; g.beginPath(); g.moveTo(0, 0);
        for (let x = 0; x <= 800; x += 40) g.lineTo(x, 70 + i * 45 + Math.sin(x / 120 + (calm ? 0 : s.clock * 0.3) + i * 2) * 28);
        g.lineTo(800, 0); g.fill();
      }
      g.globalAlpha = 1;
      for (const p of sampleSnow(snow, s.clock, calm)) { g.globalAlpha = p.a; g.fillStyle = '#dff3ff'; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); }
      g.globalAlpha = 1; g.restore(); return;
    }
    const T = s.L.theme, zero = s.fric.mode === 'zero', c = s.clock;
    if (!calm && s.fx.shake) g.translate((Math.random() - 0.5) * s.fx.shake, (Math.random() - 0.5) * s.fx.shake);
    ensureBg(s.li, T); g.drawImage(bgC, 0, 0);
    for (let i = 0; i < 3; i++) { g.fillStyle = T.aur; g.globalAlpha = 0.1; g.beginPath(); g.moveTo(0, 0);
      for (let x = 0; x <= 800; x += 40) g.lineTo(x, 60 + i * 50 + Math.sin(x / 120 + (calm ? 0 : c * 0.4) + i * 2) * 30); g.lineTo(800, 0); g.fill(); }
    g.globalAlpha = 1;
    g.fillStyle = 'rgba(235,248,255,0.45)';
    for (let i = 0; i < 36; i++) {
      const sx = (i * 173 + 29) % 800, sy = (i * 67 + 11) % 210;
      const tw = calm ? 0.55 : 0.35 + 0.45 * Math.sin(c * 1.4 + i * 2.3);
      g.globalAlpha = Math.max(0.12, tw * 0.7); g.fillRect(sx, sy, 1.6, 1.6);
    }
    g.globalAlpha = 1;
    g.strokeStyle = 'rgba(180,225,255,0.12)'; g.lineWidth = 1;
    for (let i = 0; i < 5; i++) {
      const wy = 456 + i * 9, shift = calm ? 0 : Math.sin(c * 1.1 + i * 1.7) * 18;
      g.beginPath(); g.moveTo(40 + shift, wy); g.lineTo(760 + shift, wy); g.stroke();
    }
    if (zero) { g.fillStyle = '#fff'; for (let i = 0; i < 50; i++) g.fillRect((i * 97) % 800, (i * 53) % 500, 1.5, 1.5); }
    g.fillStyle = 'rgba(207,232,243,.22)'; for (const [x, y, w, h] of s.ch.walls || []) g.fillRect(x, y, w, h);
    const ok = done(s.heat);
    g.save();
    g.lineWidth = 2; g.fillStyle = ok ? 'rgba(90,255,150,.38)' : 'rgba(255,90,90,.22)';
    g.beginPath(); g.arc(GATE.x, GATE.y, GATE.r, 0, 7); g.fill();
    g.strokeStyle = ok ? '#7fff9f' : '#ff6a6a'; g.stroke();
    g.translate(GATE.x, GATE.y);
    if (ok) {
      g.rotate(calm ? 0 : c * 1.6);
      g.setLineDash([10, 7]); g.strokeStyle = '#d4ffe0'; g.lineWidth = 2.5;
      g.beginPath(); g.arc(0, 0, GATE.r + 7, 0, 7); g.stroke(); g.setLineDash([]);
      g.fillStyle = '#eafff0'; g.font = 'bold 10px system-ui,sans-serif'; g.textAlign = 'center';
      g.rotate(calm ? 0 : -c * 1.6); g.fillText('EXIT', 0, 4);
    } else {
      g.strokeStyle = 'rgba(255,110,110,0.55)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(-7, -7); g.lineTo(7, 7); g.moveTo(7, -7); g.lineTo(-7, 7); g.stroke();
    }
    g.restore();
    for (const q of s.heat) if (q.rev) {
      const k = 1 - Math.pow(1 - (q.revT ?? 1), 3), rad = 24 + 56 * k;
      const gr = g.createRadialGradient(q.x, q.y, 0, q.x, q.y, rad);
      if (q.decoy) { gr.addColorStop(0, `rgba(130,170,210,${0.62 * k})`); gr.addColorStop(1, 'rgba(60,90,140,0)'); }
      else { gr.addColorStop(0, `rgba(255,244,175,${0.98 * k})`); gr.addColorStop(0.35, `rgba(255,140,40,${0.72 * k})`); gr.addColorStop(0.7, `rgba(60,120,255,${0.36 * k})`); gr.addColorStop(1, 'rgba(30,60,200,0)'); }
      g.fillStyle = gr; g.fillRect(q.x - rad, q.y - rad, rad * 2, rad * 2);
      g.save();
      if (q.decoy) {
        g.strokeStyle = 'rgba(155,190,220,0.85)'; g.lineWidth = 2; g.setLineDash([4, 3]);
        g.beginPath(); g.arc(q.x, q.y, 10 * k + 3, 0, 7); g.stroke();
      } else {
        const coreR = (calm ? 7 : 6.5 + Math.sin(c * 4 + q.x) * 1.4) * Math.max(0.2, k);
        g.fillStyle = '#fff8dc'; g.beginPath(); g.arc(q.x, q.y, coreR, 0, 7); g.fill();
      }
      g.restore();
    }
    for (const [x, y] of s.ch.switches || []) {
      const sp = calm ? 1 : 0.85 + 0.15 * Math.sin(c * 4);
      g.save();
      g.strokeStyle = 'rgba(150,255,238,0.45)'; g.lineWidth = 2;
      g.beginPath(); g.arc(x, y, 22 * sp, 0, 7); g.stroke();
      g.fillStyle = '#9fe'; g.beginPath(); g.moveTo(x, y - 14); g.lineTo(x + 14, y); g.lineTo(x, y + 14); g.lineTo(x - 14, y); g.closePath(); g.fill();
      g.fillStyle = '#06242a'; g.font = 'bold 9px system-ui,sans-serif'; g.textAlign = 'center'; g.fillText('SW', x, y + 3);
      g.restore();
    }
    mg.globalCompositeOperation = 'source-over'; mg.clearRect(0, 0, 800, 500); mg.fillStyle = 'rgba(1,3,10,.93)'; mg.fillRect(0, 0, 800, 500);
    mg.globalCompositeOperation = 'destination-out';
    const hole = (x, y, r) => { const q = mg.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(0,0,0,1)'); q.addColorStop(1, 'rgba(0,0,0,0)'); mg.fillStyle = q; mg.fillRect(x - r, y - r, 2 * r, 2 * r); };
    hole(s.rig.x, s.rig.y, 110); for (const q of s.heat) if (q.rev) { const k = 1 - Math.pow(1 - (q.revT ?? 1), 3); hole(q.x, q.y, 28 + 62 * k); }
    for (const [sx, sy] of s.ch.switches || []) hole(sx, sy, 52);
    hole(GATE.x, GATE.y, 60);
    g.drawImage(m, 0, 0);
    g.strokeStyle = 'rgba(207,232,243,.35)'; for (const [x, y, w, h] of s.ch.walls || []) g.strokeRect(x, y, w, h);
    const fs = fricStatus(s.fric, s.L);
    const borderCol = zero ? '#7fe8ff' : '#ffb25a';
    g.strokeStyle = fs.soon && !calm && Math.sin(c * 14) > 0 ? '#ffffff' : borderCol;
    g.lineWidth = fs.soon ? 6 : 5; g.strokeRect(2, 2, 796, 496);
    if (fs.kind === 'alt') {
      const rem = 1 - fs.ratio;
      g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(280, 7, 240, 6);
      g.fillStyle = fs.soon ? '#ffffff' : borderCol; g.fillRect(280, 7, 240 * rem, 6);
    }
    const hz = chamberHazards(s.L, s.ch, s.bergs);
    if (hz.rush) {
      g.save();
      g.globalAlpha = calm ? 0.9 : 0.72 + 0.28 * Math.sin(c * 9);
      g.fillStyle = 'rgba(130,22,12,0.82)'; g.fillRect(302, 18, 196, 22);
      g.strokeStyle = '#ff7a5a'; g.lineWidth = 1.5; g.strokeRect(302, 18, 196, 22);
      g.fillStyle = '#ffe5d8'; g.font = 'bold 11px system-ui,sans-serif'; g.textAlign = 'center';
      g.fillText('▲ COLLAPSE · 2× CALVING ▲', 400, 33);
      g.restore();
    }
    if (hz.bergs && hz.blockedRatio > 0) {
      g.save();
      g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(240, 483, 320, 7);
      g.fillStyle = hz.blockedRatio >= 0.7 ? '#ff5247' : '#ff9860';
      g.fillRect(240, 483, 320 * hz.blockedRatio, 7);
      g.restore();
    }
    for (const b of s.bergs.list) {
      if (b.wt > 0) {
        const wp = warnProgress(b, s.L), urgent = wp > 0.65;
        const pulse = calm ? 0.55 : 0.35 + 0.45 * Math.abs(Math.sin(c * (urgent ? 16 : 8)));
        g.save();
        g.fillStyle = urgent ? `rgba(255,90,65,${0.09 + wp * 0.1})` : `rgba(255,120,85,${0.06 + wp * 0.06})`;
        g.fillRect(b.x - b.r, 0, b.r * 2, 500);
        g.strokeStyle = urgent ? '#ff5a45' : '#ff8a6a'; g.globalAlpha = pulse * 0.6; g.lineWidth = 1.5; g.setLineDash([6, 8]);
        g.beginPath(); g.moveTo(b.x - b.r, 0); g.lineTo(b.x - b.r, 490); g.moveTo(b.x + b.r, 0); g.lineTo(b.x + b.r, 490); g.stroke();
        g.setLineDash([]);
        g.globalAlpha = Math.max(0.4, pulse); g.fillStyle = urgent ? '#ff5a45' : '#ff8a6a';
        g.beginPath(); g.ellipse(b.x, 490, b.r * 1.4, 8, 0, 0, 7); g.fill();
        g.beginPath(); g.arc(b.x, 22, 13, 0, 7); g.fillStyle = 'rgba(20,5,5,0.75)'; g.fill();
        g.strokeStyle = urgent ? '#ff6a52' : '#ffaa7a'; g.lineWidth = 3;
        g.beginPath(); g.arc(b.x, 22, 13, -1.57, -1.57 + 6.283 * wp); g.stroke();
        g.fillStyle = '#fff'; g.font = 'bold 12px system-ui,sans-serif'; g.textAlign = 'center'; g.fillText('▼', b.x, 26);
        g.restore();
      }
      else {
        const seed = b.seed || 0;
        g.save();
        const wakeG = g.createLinearGradient(b.x, b.y - b.r * 2.4, b.x, b.y);
        wakeG.addColorStop(0, 'rgba(190,235,255,0)'); wakeG.addColorStop(1, 'rgba(200,240,255,0.28)');
        g.fillStyle = wakeG; g.fillRect(b.x - b.r * 0.72, b.y - b.r * 2.4, b.r * 1.44, b.r * 2.4);
        g.translate(b.x, b.y); g.rotate(b.rot || 0);
        const ig = g.createLinearGradient(-b.r, -b.r, b.r, b.r);
        ig.addColorStop(0, '#f5fbff'); ig.addColorStop(0.55, '#cfe9f8'); ig.addColorStop(1, '#7ab0d4');
        g.fillStyle = ig; g.strokeStyle = 'rgba(255,255,255,0.72)'; g.lineWidth = 1.5;
        g.beginPath();
        for (let i = 0; i < 7; i++) {
          const a = i / 7 * 6.283, rad = b.r * (0.78 + 0.27 * (((i * 7 + seed) % 3) / 2));
          if (i === 0) g.moveTo(Math.cos(a) * rad, Math.sin(a) * rad); else g.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        g.closePath(); g.fill(); g.stroke();
        g.fillStyle = 'rgba(255,255,255,0.35)';
        g.beginPath(); g.moveTo(-b.r * 0.45, -b.r * 0.2); g.lineTo(0, -b.r * 0.65); g.lineTo(b.r * 0.35, -b.r * 0.15); g.closePath(); g.fill();
        g.restore();
      }
    }
    const r = s.rig, walls = s.ch.walls || [], aim = rayEnd(r, walls, RANGE);
    if (r.scanning) {
      const poly = beamPolygon(r, walls, RANGE, 0.12, 11);
      g.save();
      g.beginPath(); g.moveTo(poly[0].x, poly[0].y);
      for (let i = 1; i < poly.length; i++) g.lineTo(poly[i].x, poly[i].y);
      g.closePath();
      const bgr = g.createRadialGradient(r.x, r.y, 12, r.x, r.y, RANGE);
      const pulse = calm ? 0.24 : 0.2 + 0.08 * Math.sin(c * 24);
      bgr.addColorStop(0, `rgba(255,215,120,${pulse + 0.16})`);
      bgr.addColorStop(0.55, `rgba(255,155,55,${pulse})`);
      bgr.addColorStop(1, 'rgba(255,120,40,0.04)');
      g.fillStyle = bgr; g.fill();
      g.clip();
      g.strokeStyle = 'rgba(255,235,175,0.42)'; g.lineWidth = 2;
      const waves = calm ? [0.45, 0.8] : [0, 0.33, 0.66].map((o) => (c * 0.9 + o) % 1);
      for (const w of waves) {
        const rad = 18 + w * (RANGE - 18);
        g.globalAlpha = calm ? 0.22 : (1 - w) * 0.55;
        g.beginPath(); g.arc(r.x, r.y, rad, r.ang - 0.14, r.ang + 0.14); g.stroke();
      }
      g.restore();
      g.save(); g.strokeStyle = 'rgba(255,205,115,0.5)'; g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(poly[0].x, poly[0].y); g.lineTo(poly[1].x, poly[1].y);
      g.moveTo(poly[0].x, poly[0].y); g.lineTo(poly[poly.length - 1].x, poly[poly.length - 1].y); g.stroke();
      g.restore();
    }
    g.save();
    g.strokeStyle = r.scanning ? 'rgba(255,205,120,0.32)' : T.glow;
    g.globalAlpha = r.scanning ? 0.42 : 0.16;
    g.lineWidth = 1;
    g.setLineDash([4, 8]);
    g.beginPath();
    if (r.scanning) g.arc(r.x, r.y, RANGE, 0, 7);
    else g.arc(r.x, r.y, RANGE, r.ang - 0.55, r.ang + 0.55);
    g.stroke();
    g.setLineDash([]);
    const ca = Math.cos(r.ang), sa = Math.sin(r.ang), nx = -sa, ny = ca;
    g.globalAlpha = r.scanning ? 0.48 : 0.25;
    for (const tk of RANGE_TICKS) {
      if (tk > aim.dist) break;
      const tx = r.x + ca * tk, ty = r.y + sa * tk, sz = tk === RANGE ? 6 : 3.5;
      g.beginPath(); g.moveTo(tx - nx * sz, ty - ny * sz); g.lineTo(tx + nx * sz, ty + ny * sz); g.stroke();
    }
    g.restore();
    g.save();
    g.strokeStyle = r.scanning ? 'rgba(255,190,90,.85)' : T.glow;
    g.globalAlpha = r.scanning ? 0.7 : 0.42;
    g.lineWidth = 1.5;
    g.setLineDash([6, 6]);
    g.beginPath(); g.moveTo(r.x + Math.cos(r.ang) * 20, r.y + Math.sin(r.ang) * 20); g.lineTo(aim.x, aim.y); g.stroke();
    g.setLineDash([]);
    g.globalAlpha = aim.blocked ? 0.75 : 0.55;
    g.beginPath(); g.arc(aim.x, aim.y, aim.blocked ? 4 : 6, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(aim.x - 9, aim.y); g.lineTo(aim.x - 4, aim.y); g.moveTo(aim.x + 4, aim.y); g.lineTo(aim.x + 9, aim.y);
    g.moveTo(aim.x, aim.y - 9); g.lineTo(aim.x, aim.y - 4); g.moveTo(aim.x, aim.y + 4); g.lineTo(aim.x, aim.y + 9); g.stroke();
    g.restore();
    const sig = s.signal;
    if (sig && sig.ang !== null) {
      const span = 0.25 + sig.strength * 0.65, rad = 22 + (calm ? 0 : Math.sin(c * (4 + sig.strength * 8)) * 1.5);
      g.save();
      g.strokeStyle = sig.strength > 0.65 ? '#ff9d4a' : '#ffcf7a';
      g.globalAlpha = 0.28 + sig.strength * 0.58;
      g.lineWidth = 2 + sig.strength * 2;
      g.beginPath(); g.arc(r.x, r.y, rad, sig.ang - span, sig.ang + span); g.stroke();
      g.restore();
    } else if (ok) {
      const ga = Math.atan2(GATE.y - r.y, GATE.x - r.x);
      g.save(); g.strokeStyle = '#7fff9f'; g.globalAlpha = calm ? 0.55 : 0.45 + 0.25 * Math.sin(c * 6); g.lineWidth = 2.5;
      g.beginPath(); g.arc(r.x, r.y, 22, ga - 0.35, ga + 0.35); g.stroke(); g.restore();
    }
    for (const w of s.fx.wake || []) {
      const k = Math.max(0, w.l / w.maxL);
      g.save(); g.globalAlpha = k * 0.22; g.fillStyle = zero ? '#7fe8ff' : '#9fdcff';
      g.beginPath(); g.arc(w.x, w.y, w.r * (0.4 + 0.6 * k), 0, 7); g.fill(); g.restore();
    }
    const rsp = Math.hypot(r.vx, r.vy);
    if (r.thrust) {
      const len = (calm ? 18 : 16 + Math.sin(c * 42) * 5) + Math.min(8, rsp / 40);
      g.save(); g.translate(r.x, r.y); g.rotate(r.thrustAng + Math.PI);
      const pg = g.createLinearGradient(12, 0, 12 + len, 0);
      pg.addColorStop(0, zero ? 'rgba(160,245,255,0.92)' : 'rgba(255,220,145,0.9)'); pg.addColorStop(1, 'rgba(120,210,255,0)');
      g.fillStyle = pg; g.beginPath(); g.moveTo(12, -5.5); g.lineTo(12 + len, 0); g.lineTo(12, 5.5); g.closePath(); g.fill(); g.restore();
    }
    if (rsp > 40) {
      const va = Math.atan2(r.vy, r.vx), vl = Math.min(34, 18 + rsp / 22);
      g.save(); g.strokeStyle = 'rgba(210,240,255,0.35)'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(r.x + Math.cos(va) * 16, r.y + Math.sin(va) * 16); g.lineTo(r.x + Math.cos(va) * vl, r.y + Math.sin(va) * vl); g.stroke(); g.restore();
    }
    const di = driftIntensity(r, s.fric.mode);
    if (di > 0.02) {
      const va = Math.atan2(r.vy, r.vx), px = -Math.sin(va), py = Math.cos(va);
      g.save();
      g.strokeStyle = '#9ff2ff'; g.globalAlpha = 0.25 + di * 0.45; g.lineWidth = 1.4;
      for (const off of [-9, 0, 9]) {
        const len = 14 + di * (off === 0 ? 30 : 20);
        const sx = r.x - Math.cos(va) * 12 + px * off, sy = r.y - Math.sin(va) * 12 + py * off;
        g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx - Math.cos(va) * len, sy - Math.sin(va) * len); g.stroke();
      }
      g.globalAlpha = 0.2 + di * 0.35; g.lineWidth = 2;
      g.beginPath(); g.arc(r.x, r.y, 17, 0, 7); g.stroke();
      g.restore();
    }
    g.save(); g.translate(r.x, r.y); g.rotate(r.ang);
    const hf = r.hitT || 0;
    g.fillStyle = hf > 0.25 ? '#ffd4cc' : '#dff3ff'; g.strokeStyle = hf > 0.25 ? '#ff6a5a' : hf > 0 ? '#ffffff' : T.glow; g.lineWidth = hf > 0 ? 3 : 2;
    g.beginPath(); g.arc(0, 0, 14, 0, 7); g.fill(); g.stroke();
    g.fillStyle = T.glow; g.fillRect(4, -3, 22, 6); g.restore();
    for (const q of s.heat) if (!q.rev && q.c > 0.01 && q !== s.tgt) {
      g.save(); g.strokeStyle = 'rgba(255,176,112,0.45)'; g.lineWidth = 2.5;
      g.beginPath(); g.arc(q.x, q.y, 18, -1.57, -1.57 + 6.283 * Math.min(1, q.c)); g.stroke(); g.restore();
    }
    if (s.tgt) {
      const p = Math.min(1, s.tgt.c), glowR = 8 + p * 18, pulse = calm ? 1 : 0.92 + 0.1 * Math.sin(c * 22);
      g.save();
      const cg = g.createRadialGradient(s.tgt.x, s.tgt.y, 0, s.tgt.x, s.tgt.y, glowR * pulse);
      cg.addColorStop(0, `rgba(255,230,150,${0.25 + p * 0.55})`); cg.addColorStop(1, 'rgba(255,140,40,0)');
      g.fillStyle = cg; g.beginPath(); g.arc(s.tgt.x, s.tgt.y, glowR * pulse, 0, 7); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 4; g.beginPath(); g.arc(s.tgt.x, s.tgt.y, 23, 0, 7); g.stroke();
      g.strokeStyle = p > 0.75 ? '#ffe08a' : '#ffb070'; g.lineWidth = 4;
      g.beginPath(); g.arc(s.tgt.x, s.tgt.y, 23, -1.57, -1.57 + 6.283 * p); g.stroke();
      g.font = 'bold 11px system-ui,sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff3d6';
      g.fillText(`${Math.round(p * 100)}%`, s.tgt.x, s.tgt.y + 38);
      g.restore();
    }
    for (const q of s.fx.rings || []) {
      const k = 1 - Math.max(0, q.l / q.maxL), rad = 10 + (q.maxR - 10) * (1 - Math.pow(1 - k, 2));
      g.save(); g.globalAlpha = Math.max(0, (1 - k) * 0.85); g.strokeStyle = q.c; g.lineWidth = q.lw * (1 - k * 0.5);
      g.beginPath(); g.arc(q.x, q.y, rad, 0, 7); g.stroke(); g.restore();
    }
    for (const p of sampleSnow(snow, c, calm)) { g.globalAlpha = p.a; g.fillStyle = '#e6f6ff'; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); }
    g.globalAlpha = 1;
    for (const p of s.fx.p) { g.globalAlpha = Math.min(1, p.l * 2); g.fillStyle = p.c; g.fillRect(p.x - 2, p.y - 2, 4, 4); } g.globalAlpha = 1;
    g.font = 'bold 16px system-ui,sans-serif'; g.textAlign = 'center';
    for (const t of s.fx.txt) { g.globalAlpha = Math.min(1, t.l); g.fillStyle = t.c; g.fillText(t.t, t.x, t.y); } g.globalAlpha = 1;
    const hint = getHint(s);
    if (hint) {
      g.save(); g.font = '600 12px system-ui,sans-serif'; g.textAlign = 'center';
      const tw = Math.min(720, g.measureText(hint).width + 24), hy = hz.bergs && hz.blockedRatio > 0 ? 454 : 464;
      g.fillStyle = 'rgba(4,12,28,0.78)'; g.strokeStyle = 'rgba(140,210,255,0.35)'; g.lineWidth = 1;
      g.beginPath(); g.roundRect ? g.roundRect(400 - tw / 2, hy, tw, 24, 6) : g.rect(400 - tw / 2, hy, tw, 24); g.fill(); g.stroke();
      g.fillStyle = '#e6f5ff'; g.fillText(hint, 400, hy + 16);
      g.restore();
    }
    if (s.scene === 'over') {
      const vg = g.createRadialGradient(400, 250, 140, 400, 250, 500);
      vg.addColorStop(0, 'rgba(180,25,20,0)'); vg.addColorStop(1, 'rgba(180,25,20,0.42)');
      g.fillStyle = vg; g.fillRect(0, 0, 800, 500);
    }
    g.restore();
  };
}
