/** Reports actions only. read() returns {dx,dy,rot,scan,aimTo}; on = {pause, reset}. */
export function createInput(canvas, root, on) {
  const k = new Set(), s = { aimTo: null, mouse: false, touch: new Set() };
  const pos = (e) => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * 800 / r.width, y: (e.clientY - r.top) * 500 / r.height }; };
  addEventListener('keydown', (e) => {
    if ((e.code === 'Space' || e.code.startsWith('Arrow')) && !(e.target instanceof HTMLButtonElement)) e.preventDefault();
    if (e.repeat) return; k.add(e.code);
    if (e.code === 'Escape' || e.code === 'KeyP') on.pause(); if (e.code === 'KeyR') on.reset(); if (e.code === 'KeyM' && on.mute) on.mute();
  });
  addEventListener('keyup', (e) => k.delete(e.code));
  const releaseAll = () => { k.clear(); s.touch.clear(); s.mouse = false; };
  addEventListener('blur', releaseAll);
  document.addEventListener('visibilitychange', () => { if (document.hidden) releaseAll(); });
  canvas.addEventListener('pointermove', (e) => { s.aimTo = pos(e); });
  canvas.addEventListener('pointerdown', (e) => { s.aimTo = pos(e); if (e.pointerType === 'mouse') s.mouse = true; });
  addEventListener('pointerup', () => { s.mouse = false; });
  root.querySelectorAll('[data-act]').forEach((b) => {
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      try { b.setPointerCapture(e.pointerId); } catch {}
      s.touch.add(b.dataset.act);
    });
    ['pointerup', 'pointerleave', 'pointercancel', 'lostpointercapture'].forEach((t) => b.addEventListener(t, () => s.touch.delete(b.dataset.act)));
  });
  return {
    read() {
      const h = (...c) => c.some((x) => k.has(x)), t = (a) => s.touch.has(a);
      const o = {
        dx: (h('KeyD', 'ArrowRight') || t('right') ? 1 : 0) - (h('KeyA', 'ArrowLeft') || t('left') ? 1 : 0),
        dy: (h('KeyS', 'ArrowDown') || t('down') ? 1 : 0) - (h('KeyW', 'ArrowUp') || t('up') ? 1 : 0),
        rot: (h('KeyE') ? 1 : 0) - (h('KeyQ') ? 1 : 0), scan: h('Space') || s.mouse || t('scan'), aimTo: s.aimTo,
      };
      s.aimTo = null; return o;
    },
  };
}
