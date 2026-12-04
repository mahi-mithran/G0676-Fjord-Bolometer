// Pure data. Chamber = 800x500. Rig starts (60,250); exit gate (760,250).
// source: [x, y, isDecoy]; wall: [x, y, w, h]; switch: [x, y]
const th = (bg1, bg2, aur, glow) => ({ bg: [bg1, bg2], aur, glow });
export const levels = [
  { name: 'Midnight Inlet', diff: 'Easy', theme: th('#050b24', '#0b1d4a', '#3b6cff', '#7fb0ff'), time: 120, fric: 'high', bergs: null,
    chambers: [{ sources: [[480, 120], [600, 380]] }] },
  { name: 'Aurora Sound', diff: 'Easy+', theme: th('#03140f', '#073a2c', '#3dffa0', '#8dffd0'), time: 130, fric: 'alt', period: 9, bergs: null,
    chambers: [{ sources: [[420, 90], [560, 400], [680, 160]] }, { sources: [[300, 400], [480, 100], [650, 330]] }] },
  { name: 'Violet Dusk Narrows', diff: 'Medium', theme: th('#140824', '#2d1250', '#b45cff', '#e0a8ff'), time: 140, fric: 'alt', period: 14,
    bergs: { first: 12, every: 10, warn: 2.5, limit: 6, speed: 45 },
    chambers: [{ sources: [[380, 100], [520, 400], [680, 120]] }, { sources: [[250, 120], [430, 390], [640, 260]] }] },
  { name: 'Ember Skerries', diff: 'Medium+', theme: th('#1c0605', '#4a1208', '#ff5a2a', '#ffb070'), time: 170, fric: 'alt', period: 8,
    bergs: { first: 10, every: 8, warn: 2.2, limit: 6, speed: 55 },
    chambers: [
      { walls: [[300, 150, 24, 200]], sources: [[420, 250], [560, 110], [650, 400]] },
      { walls: [[250, 0, 24, 180], [250, 320, 24, 180]], sources: [[160, 60], [450, 250], [700, 90]] },
      { walls: [[380, 200, 160, 24], [380, 300, 160, 24]], sources: [[460, 262], [300, 80], [620, 430]] }] },
  { name: 'Silver Calving Bay', diff: 'Hard', theme: th('#10151c', '#2a3846', '#d8e8ff', '#ffffff'), time: 200, fric: 'switch',
    bergs: { first: 9, every: 7, warn: 2, limit: 7, speed: 60 },
    chambers: [
      { switches: [[200, 400]], sources: [[420, 100], [560, 380], [680, 200, 1]] },
      { switches: [[150, 100]], walls: [[400, 100, 24, 300]], sources: [[300, 400], [520, 120], [640, 380, 1]] },
      { switches: [[300, 250]], sources: [[200, 80], [500, 420], [700, 120], [450, 250, 1]] },
      { switches: [[120, 430]], walls: [[350, 0, 24, 220], [350, 300, 24, 200]], sources: [[200, 120], [550, 250], [700, 430], [500, 60, 1]] }] },
  { name: 'Golden Sunrise Fjord', diff: 'Final', theme: th('#1a1204', '#5a3a0a', '#ffd34a', '#fff0b0'), time: 260, fric: 'alt', period: 7,
    bergs: { first: 8, every: 6, warn: 1.8, limit: 9, speed: 65 },
    chambers: [
      { switches: [[180, 420]], sources: [[400, 90], [600, 400], [700, 150, 1]] },
      { walls: [[300, 120, 24, 260]], sources: [[200, 100], [450, 250], [650, 420], [600, 80, 1]] },
      { walls: [[400, 0, 24, 200], [400, 300, 24, 200]], switches: [[200, 250]], sources: [[250, 400], [560, 250], [700, 60], [560, 420, 1]] },
      { rush: true, walls: [[500, 180, 24, 140]], sources: [[250, 120], [250, 400], [650, 90], [650, 420]] }] },
];
