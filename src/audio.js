// Zero-dependency Web Audio synthesizer with persistent mute toggle.
const KEY = 'fjord_bolometer_muted';
function readMuted() { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } }
function saveMuted(m) { try { localStorage.setItem(KEY, m ? '1' : '0'); } catch {} }

export function createAudio() {
  let ctx = null, muted = readMuted();
  const Ctx = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  const ensure = () => {
    if (muted || !Ctx) return null;
    if (!ctx) { try { ctx = new Ctx(); } catch { return null; } }
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch {} }
    return ctx;
  };
  const tone = (freq, dur, type = 'sine', vol = 0.08, slide = 0) => {
    const c = ensure(); if (!c) return;
    const now = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, now);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    o.connect(g); g.connect(c.destination);
    o.start(now); o.stop(now + dur + 0.02);
  };
  return {
    get muted() { return muted; },
    setMuted(m) { muted = !!m; saveMuted(muted); return muted; },
    toggle() { return this.setMuted(!muted); },
    play(name, mag = 1) {
      if (muted) return;
      switch (name) {
        case 'reveal': tone(520, 0.16, 'triangle', 0.09, 260); setTimeout(() => tone(780, 0.22, 'sine', 0.07), 70); break;
        case 'decoy': tone(240, 0.18, 'sawtooth', 0.05, -90); break;
        case 'unlock': [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.24, 'triangle', 0.08), i * 85)); break;
        case 'bump': tone(140, 0.1, 'triangle', Math.min(0.1, 0.03 + 0.06 * mag), -60); break;
        case 'fric': tone(340, 0.14, 'sine', 0.06, 180); break;
        case 'warn': tone(190, 0.26, 'sawtooth', 0.05, -35); break;
        case 'drop': tone(120, 0.18, 'triangle', 0.06, -55); break;
        case 'hit': tone(95, 0.28, 'sawtooth', 0.11, -50); break;
        case 'block': tone(160, 0.2, 'square', 0.05, -70); break;
        case 'levelDone': [440, 554, 659, 880].forEach((f, i) => setTimeout(() => tone(f, 0.28, 'triangle', 0.08), i * 90)); break;
        case 'win': [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.36, 'triangle', 0.09), i * 110)); break;
        case 'over': [260, 210, 150].forEach((f, i) => setTimeout(() => tone(f, 0.28, 'sawtooth', 0.06, -30), i * 130)); break;
      }
    },
  };
}
