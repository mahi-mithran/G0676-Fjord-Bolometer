// Persistent high scores and lifetime statistics with safe storage fallback.
const KEY = 'fjord_bolometer_stats_v1';
const blank = () => ({ bestScore: 0, runs: 0, wins: 0, sourcesMapped: 0, levelsCleared: 0, bestLevel: {} });

function getDefaultStore() {
  try {
    if (typeof localStorage !== 'undefined') return localStorage;
  } catch {}
  const mem = new Map();
  return { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
}

export function createStats(store = getDefaultStore()) {
  let data = blank();
  const load = () => {
    try {
      const raw = store.getItem(KEY);
      if (raw) data = { ...blank(), ...JSON.parse(raw) };
    } catch { data = blank(); }
    return data;
  };
  const save = () => { try { store.setItem(KEY, JSON.stringify(data)); } catch {} };
  load();
  return {
    get data() { return data; },
    startRun() { data.runs++; save(); },
    recordLevel(levelIndex, score, timeLeft, sourcesCount = 0) {
      data.levelsCleared++;
      data.sourcesMapped += sourcesCount;
      const k = String(levelIndex + 1), prev = data.bestLevel[k];
      if (!prev || score > prev.score) data.bestLevel[k] = { score, timeLeft: Math.round(timeLeft) };
      if (score > data.bestScore) data.bestScore = score;
      save();
    },
    recordWin(finalScore) {
      data.wins++;
      const isBest = finalScore > data.bestScore;
      if (isBest) data.bestScore = finalScore;
      save();
      return isBest;
    },
    reset() { data = blank(); save(); },
  };
}
