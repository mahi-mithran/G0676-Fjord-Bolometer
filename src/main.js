import { Game, mapped, total, levelProgress } from './game.js';
import { levels } from './levels.js';
import { createInput } from './input.js';
import { createRenderer } from './renderer.js';
import { fricStatus } from './friction.js';
import { createAudio } from './audio.js';
const audio = createAudio();
const $ = (id) => document.getElementById(id);
const cv = $('cv'), body = document.body;
const view = {
  sfx(name, mag) { audio.play(name, mag); },
  show(scene, g) {
    body.dataset.scene = scene; if (g.L) body.dataset.level = g.li + 1;
    if (scene === 'over') {
      $('reason').textContent = g.reason;
      const f = g.failInfo;
      $('overGrid').innerHTML = f ? `<div class="stat-chip">CHAMBER<b>${f.chamber}/${f.chambers}</b></div><div class="stat-chip">MAPPED<b>${f.mapped}/${f.total}</b></div><div class="stat-chip">HULL<b>${f.hull}%</b></div><div class="stat-chip">TIME<b>${f.timeLeft}s</b></div>` : '';
      $('overTip').textContent = f ? `Tip: ${f.tip}` : '';
    }
    if (scene === 'paused' && g.L) {
      $('pauseInfo').textContent = `Level ${g.li + 1} (${g.L.name}) · Chamber ${g.ci + 1}/${g.L.chambers.length} · ${mapped(g.heat)}/${total(g.heat)} mapped · Hull ${Math.round(g.hull)}%`;
    }
    if (scene === 'levelDone') {
      $('sum').textContent = g.summary;
      const d = g.doneInfo;
      $('doneGrid').innerHTML = d ? `<div class="stat-chip">SPEED<b>+${d.speed}</b></div><div class="stat-chip">ACCURACY<b>+${d.accBonus} (${d.accPct}%)</b></div><div class="stat-chip">HULL<b>+${d.hullBonus}</b></div><div class="stat-chip">SCORE<b>${g.score}</b></div>` : '';
      $('autoBar').style.width = '100%';
    }
    if (scene === 'win') $('wsum').textContent = `${g.summary} · Final score ${g.score}`;
    const f = document.querySelector(`#${scene} button`); if (f) f.focus(); else if (scene === 'playing') cv.focus();
  },
  hud(g) {
    if (g.scene === 'levelDone' && g.autoMax) { $('autoBar').style.width = `${Math.max(0, Math.min(100, (g.auto / g.autoMax) * 100))}%`; return; }
    const lp = levelProgress(g);
    $('lvl').textContent = `${lp.level} / ${levels.length}`; $('score').textContent = g.score; $('time').textContent = Math.ceil(g.time);
    $('time').className = lp.timeLow ? 'low' : '';
    $('hull').value = g.hull; $('src').textContent = `${lp.mapped} / ${lp.total} sources`; $('ch').textContent = `${lp.chamber}/${lp.chambers}`;
    $('lvlName').textContent = `${lp.name} · ${lp.diff}`;
    $('chPips').innerHTML = Array.from({ length: lp.chambers }, (_, i) => `<span class="pip${i < g.ci ? ' done' : i === g.ci ? ' cur' : ''}"></span>`).join('');
    $('srcPips').innerHTML = Array.from({ length: lp.total }, (_, i) => `<span class="pip src${i < lp.mapped ? ' done' : ''}"></span>`).join('');
    $('lvlProg').style.width = `${Math.round(lp.ratio * 100)}%`;
    const fs = fricStatus(g.fric, g.L);
    $('fr').textContent = fs.kind === 'alt' ? `${fs.label} ${Math.ceil(fs.remaining)}s` : fs.kind === 'switch' ? `${fs.label} SW` : fs.label;
    $('fr').className = fs.mode === 'zero' ? 'zero' : 'high';
    $('blk').textContent = g.L.bergs ? `${g.bergs.blocked}/${g.L.bergs.limit}` : '–';
  },
};
const syncMute = () => { const b = $('mbtn'); b.textContent = audio.muted ? 'Muted' : 'Sound'; b.setAttribute('aria-pressed', String(audio.muted)); };
const toggleMute = () => { audio.toggle(); syncMute(); };
const game = new Game(view, createInput(cv, document, { pause: () => game.pause(), reset: () => game.resetLevel(), mute: toggleMute }));
syncMute();
const on = (id, fn) => $(id).addEventListener('click', fn);
on('mbtn', toggleMute);
on('start', () => game.start()); on('again', () => game.restart()); on('again2', () => game.restart());
on('cont', () => game.next()); on('resume', () => game.pause()); on('pbtn', () => game.pause());
on('rbtn', () => game.restart()); on('lbtn', () => game.resetLevel()); on('retry', () => game.resetLevel());
on('pReset', () => game.resetLevel()); on('pRestart', () => game.restart());
['m1', 'm2', 'm3'].forEach((i) => on(i, () => game.menu()));
game.run(createRenderer(cv));
