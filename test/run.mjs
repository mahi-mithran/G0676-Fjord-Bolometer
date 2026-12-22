import { Game, levelProgress, getHint, MAX_PARTICLES, MAX_RINGS } from '../src/game.js';
import { levels } from '../src/levels.js';
import { newRig, updateRig, W, H, R } from '../src/rig.js';
import { canSee, done, rayEnd, beamPolygon, chargePct, heatSignal, RANGE, RANGE_TICKS } from '../src/heat.js';
import { updateFric, newFric, fricStatus, driftIntensity } from '../src/friction.js';
import { warnProgress, updateBergs, chamberHazards } from '../src/icebergs.js';
import { createAudio } from '../src/audio.js';
import { createSnowField, sampleSnow } from '../src/renderer.js';
import { createStats } from '../src/stats.js';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const mk = () => { let seed = 7; const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const v = { scenes: [], show(s) { this.scenes.push(s); }, hud() {} }; const inp = { read: () => ({ dx: 0, dy: 0, rot: 0, scan: false, aimTo: null }) };
  return { g: new Game(v, inp, rng), v }; };
const idle = { dx: 0, dy: 0, rot: 0, scan: false, aimTo: null };
// scripted solution: place rig at a clear spot with line of sight, aim, hold scan; then place at the gate. 6s transit allowance per source.
function solveChamber(g, log) {
  for (const s of g.heat) {
    if (s.decoy) continue;
    let placed = false;
    for (const [ox, oy] of [[-120, 0], [0, -120], [0, 120], [-80, -80], [-80, 80], [120, 0], [-200, 0], [0, -200], [0, 200]]) {
      const x = s.x + ox, y = s.y + oy, r = g.rig; r.x = x; r.y = y; r.vx = r.vy = 0;
      const clear = x > 20 && x < 780 && y > 20 && y < 480 && !(g.ch.walls || []).some(([a, b, w, h]) => x > a - 16 && x < a + w + 16 && y > b - 16 && y < b + h + 16);
      if (clear && canSee(r, s, g.ch.walls || [])) { placed = true; break; }
    }
    if (!placed) throw new Error('no scan position for source');
    const aim = { ...idle, scan: true, rot: 0 }; g.rig.ang = Math.atan2(s.y - g.rig.y, s.x - g.rig.x);
    for (let i = 0; i < 300 && !s.rev && g.scene === 'playing'; i++) g.step(1 / 30, aim);
    g.time -= 6; log.t += 6;
  }
  g.rig.x = 740; g.rig.y = 250; g.rig.vx = g.rig.vy = 0; g.step(1 / 30, idle);
}
{ // 2 + 7 full flow
  const { g, v } = mk(); g.start(); const log = { t: 0 };
  for (let li = 0; li < 6; li++) {
    ok(g.li === li && g.scene === 'playing', `level ${li + 1} loaded`);
    const n = levels[li].chambers.length; let ch = 0;
    while (g.scene === 'playing' && ch < n) { solveChamber(g, log); ch++; }
    ok(g.bergs.blocked < (levels[li].bergs?.limit ?? 99) && g.time > 0, `level ${li + 1} winnable (time left ${g.time.toFixed(0)}/${levels[li].time}, blocked ${g.bergs.blocked}, hull ${g.hull})`);
    if (li < 5) { ok(g.scene === 'levelDone', `level ${li + 1} -> levelDone`); if (li === 0) ok(g.doneInfo && g.doneInfo.totalBonus === g.doneInfo.speed + g.doneInfo.accBonus + g.doneInfo.hullBonus, 'levelDone records bonus breakdown'); g.step(0.05, idle); g.next(); }
  }
  ok(g.scene === 'win', 'victory screen reached after level 6'); ok(g.score > 0, 'score ' + g.score);
  const { g: pg } = mk(); pg.start(); pg.li = 1; pg.loadLevel();
  const p0 = levelProgress(pg); pg.heat.find((s) => !s.decoy).rev = true; const p1 = levelProgress(pg); pg.time = 10; const p2 = levelProgress(pg);
  ok(p0.ratio === 0 && p1.ratio > p0.ratio && p1.ratio < 0.5 && p2.timeLow, 'levelProgress tracks chamber/source ratio and low-time flag');
  const { g: hg } = mk(); hg.start();
  const h1 = getHint(hg); hg.heat.forEach((s) => (s.rev = true)); const hExit = getHint(hg);
  hg.li = 4; hg.loadLevel(); const h5 = getHint(hg);
  hg.li = 5; hg.loadLevel(); hg.ci = 3; hg.loadChamber(); const hRush = getHint(hg);
  ok(/Follow/i.test(h1) && /EXIT/i.test(hExit) && /SW/i.test(h5) && /Collapse/i.test(hRush), 'getHint returns contextual tutorial guidance across levels');
  // restart
  g.restart(); ok(g.li === 0 && g.score === 0 && g.hull === 100 && g.scene === 'playing' && g.fx.p.length === 0, 'restart resets everything');
}
{ // game over: hull, block, timeout
  let { g } = mk(); g.start(); g.li = 2; g.loadLevel(); g.hull = 20; g.bergs.list.push({ x: g.rig.x, y: g.rig.y, r: 28, wt: 0, vy: 50 }); g.step(0.016, idle);
  ok(g.scene === 'over' && g.reason === 'Hull destroyed', 'game over: hull destroyed');
  ok(g.failInfo && g.failInfo.reason === 'Hull destroyed' && g.failInfo.tip.length > 10 && g.failInfo.hull === 0, 'failInfo records hull failure details and tip');
  ({ g } = mk()); g.start(); g.li = 2; g.loadLevel(); g.bergs.blocked = 5; g.bergs.list.push({ x: 700, y: 478, r: 28, wt: 0, vy: 100 }); g.step(0.05, idle);
  ok(g.scene === 'over' && g.reason === 'Route blocked', 'game over: route blocked');
  ok(warnProgress({ wt: 2.5 }, levels[2]) === 0 && Math.abs(warnProgress({ wt: 1.25 }, levels[2]) - 0.5) < 0.01 && warnProgress({ wt: 0 }, levels[2]) === 1, 'warnProgress tracks iceberg calving countdown');
  const bs = { list: [{ x: 300, y: 30, r: 28, wt: 0.02, vy: 0, rot: 0, vrot: 1 }], blocked: 0, t: 99 };
  const dropEv = updateBergs(bs, levels[2], { x: 60, y: 250, vx: 0, vy: 0 }, 0.05, false, () => 0.5);
  updateBergs(bs, levels[2], { x: 60, y: 250, vx: 0, vy: 0 }, 0.1, false, () => 0.5);
  ok(dropEv.some((e) => e.type === 'drop') && bs.list[0].rot > 0 && bs.list[0].y > 30, 'calving emits drop event and rotates falling berg');
  const hz1 = chamberHazards(levels[0], levels[0].chambers[0], { blocked: 0 });
  const hz5 = chamberHazards(levels[4], levels[4].chambers[0], { blocked: 0 });
  const hz6 = chamberHazards(levels[5], levels[5].chambers[3], { blocked: 3 });
  ok(!hz1.bergs && !hz1.rush && hz5.switches && hz5.decoys && hz6.rush && Math.abs(hz6.blockedRatio - 1 / 3) < 0.01, 'chamberHazards identifies rush, switches, decoys, and blockage ratio');
  ({ g } = mk()); g.start(); g.time = 0.01; g.step(0.05, idle); ok(g.scene === 'over' && g.reason === 'Time ran out', 'game over: timeout');
}
{ // physics
  const hi = newRig(400, 250), zr = newRig(400, 250);
  for (let i = 0; i < 20; i++) { updateRig(hi, { ...idle, dx: 1 }, 'high', 1 / 60); updateRig(zr, { ...idle, dx: 1 }, 'zero', 1 / 60); }
  const vh = hi.vx, vz = zr.vx; for (let i = 0; i < 30; i++) { updateRig(hi, idle, 'high', 1 / 60); updateRig(zr, idle, 'zero', 1 / 60); }
  ok(hi.vx < vh * 0.02 && zr.vx > vz * 0.8, `high stops (${vh.toFixed(0)}->${hi.vx.toFixed(2)}), zero drifts (${vz.toFixed(0)}->${zr.vx.toFixed(0)})`);
  const b = newRig(700, 250); b.vx = 400; for (let i = 0; i < 60; i++) updateRig(b, idle, 'zero', 1 / 60);
  ok(b.vx < 0 && b.x <= W - R && b.x >= R, 'zero-friction wall bounce, stays in bounds');
  const f = newFric({ fric: 'alt' }); let flips = 0; for (let i = 0; i < 100 * 60; i++) if (updateFric(f, { fric: 'alt', period: 9 }, 1 / 60)) flips++;
  ok(flips === 11, `friction alternates every 9s (${flips} flips in 100s)`);
  const fsAlt = fricStatus({ mode: 'high', t: 7.5 }, { fric: 'alt', period: 9 });
  const fsSw = fricStatus({ mode: 'zero', t: 0 }, { fric: 'switch' });
  ok(fsAlt.kind === 'alt' && fsAlt.soon && Math.abs(fsAlt.remaining - 1.5) < 0.01 && fsSw.kind === 'switch' && !fsSw.soon, 'fricStatus reports alt countdown, imminent warning, and switch kind');
  ok(driftIntensity({ vx: 200, vy: 0 }, 'high') === 0 && driftIntensity({ vx: 280, vy: 0 }, 'zero') === 1 && driftIntensity({ vx: 150, vy: 0 }, 'zero') > 0, 'driftIntensity scales in zero friction and is 0 in high');
  const w = newRig(100, 250); w.vx = 400; let bump = null; for (let i = 0; i < 30; i++) bump = updateRig(w, idle, 'zero', 1 / 60, [[200, 200, 24, 100]]) || bump;
  ok(w.x < 200 && bump && bump.nx < -0.5 && bump.speed > 200, 'rig cannot pass through wall and reports collision metadata');
  ok(updateRig(newRig(400, 250), idle, 'high', 1 / 60) === null, 'no collision returns null');
  const sr = newRig(400, 250); sr.ang = 3.0;
  updateRig(sr, { ...idle, aimTo: { x: 300, y: 236 } }, 'high', 1 / 60);
  ok(sr.ang > 3.0 || sr.ang < -2.9, 'sensor aim rotates via shortest arc across PI seam');
  const qr = newRig(400, 250); updateRig(qr, { ...idle, rot: 1 }, 'high', 1 / 60);
  const v1 = qr.angV; for (let i = 0; i < 20; i++) updateRig(qr, { ...idle, rot: 1 }, 'high', 1 / 60);
  const v2 = qr.angV; for (let i = 0; i < 30; i++) updateRig(qr, idle, 'high', 1 / 60);
  ok(v1 > 0 && v2 > v1 && Math.abs(qr.angV) < 0.05, 'Q/E rotation eases smoothly and damps on release');
  const mv = newRig(200, 250); updateRig(mv, { ...idle, dy: 1 }, 'high', 1 / 60);
  ok(mv.thrust === 1 && Math.abs(mv.thrustAng - Math.PI / 2) < 0.01, 'rig thrustAng follows movement direction');
  const { g: wg } = mk(); wg.start(); for (let i = 0; i < 10; i++) wg.step(1 / 60, { ...idle, dx: 1 });
  ok(wg.fx.wake.length > 0, 'moving rig spawns wake trail');
  wg.loadChamber(); ok(wg.fx.wake.length === 0, 'chamber load clears wake trail');
}
{ // scan
  const { g } = mk(); g.start(); const s = g.heat[0]; g.rig.x = s.x - 150; g.rig.y = s.y; g.rig.ang = 0;
  for (let i = 0; i < 20; i++) g.step(1 / 60, { ...idle, scan: true }); ok(!s.rev, 'partial hold does not reveal');
  for (let i = 0; i < 60; i++) g.step(1 / 60, { ...idle, scan: true }); ok(s.rev, 'held scan reveals source');
  ok(g.fx.rings.length > 0, 'scan completion spawns shockwave rings');
  ok(s.revT > 0 && s.revT <= 1, 'reveal animation progresses after reveal');
  for (let i = 0; i < 40; i++) g.step(1 / 60, idle); ok(s.revT === 1, 'reveal animation completes at 1');
  for (let i = 0; i < 30; i++) g.step(1 / 60, idle); ok(g.fx.rings.length === 0, 'shockwave rings decay cleanly');
  ok(!done(g.heat), 'exit locked with sources remaining'); g.heat.forEach((x) => (x.rev = true)); ok(done(g.heat), 'all mapped unlocks exit');
  const rw = rayEnd({ x: 100, y: 250, ang: 0 }, [[200, 200, 24, 100]], RANGE);
  ok(rw.blocked && rw.x <= 200 && rw.dist < RANGE, 'sensor aim ray stops at wall');
  const rb = rayEnd({ x: 700, y: 250, ang: 0 }, [], RANGE);
  ok(rb.blocked && rb.x <= W && rb.dist < 110, 'sensor aim ray stops at arena bound');
  const rf = rayEnd({ x: 200, y: 250, ang: 0 }, [], RANGE);
  ok(!rf.blocked && rf.dist === RANGE, 'sensor aim ray reaches full range in open space');
  const bp = beamPolygon({ x: 100, y: 250, ang: 0 }, [[200, 200, 24, 100]], RANGE, 0.12, 9);
  ok(bp.length === 10 && bp.slice(1).every((p) => p.x <= 200), 'scan beam polygon clips to wall');
  ok(chargePct({ c: -0.2 }) === 0 && chargePct({ c: 0.456 }) === 46 && chargePct({ c: 1.5 }) === 100, 'chargePct clamps to 0..100');
  const hMock = [{ x: 200, y: 250, decoy: false, rev: false }, { x: 120, y: 250, decoy: true, rev: false }];
  const sigNear = heatSignal(hMock, { x: 150, y: 250 }), sigFar = heatSignal(hMock, { x: 600, y: 250 });
  ok(sigNear.strength > sigFar.strength && Math.abs(sigNear.dist - 50) < 0.1, 'heatSignal ignores decoys and rises closer to real source');
  hMock[0].rev = true;
  ok(heatSignal(hMock, { x: 150, y: 250 }).strength === 0, 'heatSignal returns 0 when all real sources revealed');
  ok(RANGE_TICKS.length === 3 && RANGE_TICKS[RANGE_TICKS.length - 1] === RANGE && RANGE_TICKS.every((v, i) => v > 0 && (i === 0 || v > RANGE_TICKS[i - 1])), 'sensor range ticks align with RANGE');
}
{ // pause / reset / menu
  const { g } = mk(); g.start(); g.li = 2; g.loadLevel(); g.bergs.t = 0.05; g.step(0.04, { ...idle, dx: 1 }); g.pause();
  const snap = JSON.stringify([g.rig, g.fric, g.bergs, g.time, g.heat]); for (let i = 0; i < 100; i++) g.step(0.03, { ...idle, dx: 1, scan: true });
  ok(g.scene === 'paused' && snap === JSON.stringify([g.rig, g.fric, g.bergs, g.time, g.heat]), 'pause freezes rig, scan, friction timer, icebergs, clock');
  g.pause(); ok(g.scene === 'playing', 'resume'); g.score = 500; g.rig.x = 300; g.resetLevel(); ok(g.rig.x === 60 && g.li === 2 && g.hull === 100 && g.bergs.list.length === 0, 'reset level');
  g.pause(); g.rig.x = 240; g.resetLevel(); ok(g.scene === 'playing' && g.rig.x === 60, 'reset level from paused resumes cleanly');
  g.menu(); ok(g.scene === 'menu' && g.L === null, 'return to menu');
  const au = createAudio(); au.setMuted(true); const m1 = au.muted; au.toggle(); const m2 = au.muted;
  const sfxLog = []; const sv = { show() {}, hud() {}, sfx(n) { sfxLog.push(n); } };
  const sg = new Game(sv, { read: () => idle }, () => 0.5); sg.start();
  const s0 = sg.heat[0]; sg.rig.x = s0.x - 100; sg.rig.y = s0.y; sg.rig.ang = 0;
  for (let i = 0; i < 60; i++) sg.step(1 / 60, { ...idle, scan: true });
  sg.over('Time ran out');
  ok(m1 === true && m2 === false && sfxLog.includes('reveal') && sfxLog.includes('over'), 'audio mute toggles safely and game emits sfx events');
  const sf = createSnowField(20), sCalm = sampleSnow(sf, 12, true), sMove = sampleSnow(sf, 12, false);
  ok(sCalm.every((p, i) => p.x === sf[i].x && p.y === sf[i].y) && sMove.every((p) => p.x >= 0 && p.x < W && p.y >= 0 && p.y < H), 'ambient snow stays in bounds and freezes in reduced motion');
  const mem = new Map(), stStore = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  const st = createStats(stStore); st.startRun(); st.recordLevel(0, 1200, 90, 2); const nb = st.recordWin(4500);
  const st2 = createStats(stStore);
  ok(nb && st2.data.bestScore === 4500 && st2.data.runs === 1 && st2.data.wins === 1 && st2.data.sourcesMapped === 2, 'persistent stats save and reload best scores accurately');
  const broken = createStats({ getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } });
  broken.startRun(); broken.recordWin(500);
  ok(broken.data.bestScore === 500 && broken.data.wins === 1, 'stats gracefully fall back when storage throws');
  const notes = []; const ag = new Game({ show() {}, hud() {}, announce(m) { notes.push(m); } }, { read: () => idle }, () => 0.5);
  ag.start(); ag.pause(); ag.pause(); ag.over('Time ran out');
  ok(notes.some((n) => /paused/i.test(n)) && notes.some((n) => /resumed/i.test(n)) && notes.some((n) => /Game over/i.test(n)), 'accessibility live announcements fire for pause, resume, and game over');
  const { g: cap } = mk(); cap.start();
  cap.burst(400, 250, '#fff', 500); for (let i = 0; i < 60; i++) cap.ring(400, 250, '#fff');
  ok(cap.fx.p.length <= MAX_PARTICLES && cap.fx.rings.length <= MAX_RINGS, 'FX particle and ring pools remain capped for performance');
}
console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0);
