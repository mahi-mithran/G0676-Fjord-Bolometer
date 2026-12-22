import { Game, mapped, total } from './game.js';
import { levels } from './levels.js';
import { createInput } from './input.js';
import { createRenderer } from './renderer.js';
import { fricStatus } from './friction.js';
const $ = (id) => document.getElementById(id);
const cv = $('cv'), body = document.body;
const view = {
  show(scene, g) {
    body.dataset.scene = scene; if (g.L) body.dataset.level = g.li + 1;
    if (scene === 'over') $('reason').textContent = g.reason;
    if (scene === 'levelDone') $('sum').textContent = g.summary;
    if (scene === 'win') $('wsum').textContent = `${g.summary} · Final score ${g.score}`;
    const f = document.querySelector(`#${scene} button`); if (f) f.focus(); else if (scene === 'playing') cv.focus();
  },
  hud(g) {
    $('lvl').textContent = `${g.li + 1} / ${levels.length}`; $('score').textContent = g.score; $('time').textContent = Math.ceil(g.time);
    $('hull').value = g.hull; $('src').textContent = `${mapped(g.heat)} / ${total(g.heat)} sources`; $('ch').textContent = `${g.ci + 1}/${g.L.chambers.length}`;
    const fs = fricStatus(g.fric, g.L);
    $('fr').textContent = fs.kind === 'alt' ? `${fs.label} ${Math.ceil(fs.remaining)}s` : fs.kind === 'switch' ? `${fs.label} SW` : fs.label;
    $('fr').className = fs.mode === 'zero' ? 'zero' : 'high';
    $('blk').textContent = g.L.bergs ? `${g.bergs.blocked}/${g.L.bergs.limit}` : '–';
  },
};
const game = new Game(view, createInput(cv, document, { pause: () => game.pause(), reset: () => game.resetLevel() }));
const on = (id, fn) => $(id).addEventListener('click', fn);
on('start', () => game.start()); on('again', () => game.restart()); on('again2', () => game.restart());
on('cont', () => game.next()); on('resume', () => game.pause()); on('pbtn', () => game.pause());
on('rbtn', () => game.restart()); on('lbtn', () => game.resetLevel()); on('retry', () => game.resetLevel());
['m1', 'm2', 'm3'].forEach((i) => on(i, () => game.menu()));
game.run(createRenderer(cv));
