# Fjord Bolometer — Feature Progress

Baseline commit: `49441c0` (`Add Fjord Bolometer game`)  
Branch: `main`  
Test runner: `test/run.mjs` executed via headless Chrome ES module harness (Node.js not installed in environment).

| # | Feature | Commit Message | Status | Tests | Notes |
|---|---|---|---|---|---|
| 01 | Sensor aim indicator | `feat(01/25): add sensor aim indicator` | Done | 38/38 PASS | Commit `51e8bfe`. Added `rayEnd` raycast helper in `src/heat.js`, dashed aim sightline and crosshair reticle in `src/renderer.js`, and 3 raycast tests in `test/run.mjs`. |
| 02 | Smooth sensor rotation | `feat(02/25): improve sensor rotation` | Done | 40/40 PASS | Commit `f8a3165`. Shortest-arc `aimTo` interpolation and eased `angV` damping for Q/E rotation in `src/rig.js`; 2 rotation regression tests. |
| 03 | Scan beam animation | `feat(03/25): add scan beam animation` | Done | 41/41 PASS | Commit `0685f42`. Added wall-clipped `beamPolygon` in `src/heat.js`, animated radial gradient beam cone and travelling sweep waves in `src/renderer.js` (reduced-motion safe); 1 regression test. |
| 04 | Scan charge feedback | `feat(04/25): add scan charge feedback` | Done | 42/42 PASS | Commit `9e68dd0`. Added `chargePct` helper, pulsing thermal core, segmented charge ring, percentage readout, and decaying partial charge arcs in `src/renderer.js`; 1 regression test. |
| 05 | Heat source reveal animation | `feat(05/25): improve heat source reveal` | Done | 44/44 PASS | Commit `2e08dd4`. Added `revT` bloom timer in `src/heat.js`, eased darkness cutout + glowing thermal core + distinct decoy ring in `src/renderer.js`; 2 regression tests. |
| 06 | Heat detection indicator | `feat(06/25): add heat detection indicator` | Done | 46/46 PASS | Commit `6a9a835`. Added `heatSignal` in `src/heat.js`, wired `game.signal` in `src/game.js`, directional bolometer arc on rig (thermal for unrevealed real sources, emerald for unlocked exit); 2 regression tests. |
| 07 | Scan completion effects | `feat(07/25): add scan completion effects` | Done | 48/48 PASS | Commit `5793466`. Added `fx.rings` shockwave system in `src/game.js` and `src/renderer.js` for source reveals, exit unlock wave, and decoy fizzle rings; 2 regression tests. |
| 08 | Sensor range indicator | `feat(08/25): add sensor range indicator` | Done | 49/49 PASS | Commit `ddfcce5`. Added `RANGE_TICKS` in `src/heat.js` and dashed range arc/ring with perpendicular distance ticks in `src/renderer.js`; 1 regression test. |
| 09 | Rig movement feedback | `feat(09/25): improve rig movement feedback` | Done | 52/52 PASS | Commit `0d9fb8b`. Added `thrustAng` in `src/rig.js`, `fx.wake` trail in `src/game.js`, directional thruster plume and velocity tick in `src/renderer.js`; 3 regression tests. |
| 10 | Friction state indicator | `feat(10/25): add friction state indicator` | Done | 53/53 PASS | Commit `4ffc517`. Added `fricStatus` helper in `src/friction.js`, top countdown bar and imminent-flip border pulse in `src/renderer.js`, and HUD countdown/switch readout in `src/main.js`; 1 regression test. |
| 11 | Zero-friction drift feedback | `feat(11/25): improve zero friction drift feedback` | Done | 54/54 PASS | Commit `ff590a2`. Added `driftIntensity` in `src/friction.js`, icy velocity streaks and frost halo on rig during zero-friction drift in `src/renderer.js`; 1 regression test. |
| 12 | Collision feedback | `feat(12/25): add collision feedback` | Done | 55/55 PASS | Commit `1d694c3`. `updateRig` returns collision metadata `{x,y,nx,ny,speed}` and decays `hitT`; contact ripples, spark bursts, shake, and hull flash on impact; 2 regression tests (replacing 1). |
| 13 | Iceberg warning system | `feat(13/25): add iceberg warning system` | Done | 56/56 PASS | Commit `5bbdc4b`. Added `warnProgress` in `src/icebergs.js`, danger lane corridor, dashed drop rails, countdown ring, and escalating urgency pulse in `src/renderer.js`; 1 regression test. |
| 14 | Iceberg movement and calving effects | `feat(14/25): improve iceberg movement and calving effects` | Done | 57/57 PASS | Commit `462843d`. Added iceberg rotation, deterministic `seed`, `'drop'` calving event, shatter bursts, splash rings, and wake trails; 1 regression test. |
| 15 | Chamber hazard indicators | `feat(15/25): add chamber hazard indicators` | Done | 58/58 PASS | Commit `3fc7cd2`. Added `chamberHazards` helper in `src/icebergs.js`, pulsing switch halos with cutout visibility, collapse `2×` banner, and bottom route-blockage gauge in `src/renderer.js`; 1 regression test. |
| 16 | Level progress HUD | `feat(16/25): add level progress HUD` | Done | 59/59 PASS | Commit `396f481`. Added `levelProgress` helper in `src/game.js`, level name/difficulty badge, chamber & source pips, progress bar, and low-time highlight in `index.html`, `styles/main.css`, `src/main.js`; 1 regression test. |
| 17 | Level completion effects | `feat(17/25): improve level completion effects` | Done | 60/60 PASS | Commit `e91a1fa`. Added `doneInfo` bonus chips, auto-advance bar, rotating exit portal ring, locked gate seal, and celebratory bursts; 1 regression test. |
| 18 | Failure and retry feedback | `feat(18/25): improve failure and retry feedback` | Done | 61/61 PASS | Commit `c2d8460`. Added `failInfo` stats and cause-specific retry tips in `src/game.js`, `#overGrid`/`#overTip` UI, and crimson failure vignette in `src/renderer.js`; 1 regression test. |
| 19 | Tutorial improvements | `feat(19/25): improve tutorial guidance` | Done | 62/62 PASS | Commit `cbe98fc`. Added `getHint` contextual tutorial helper in `src/game.js` and non-blocking hint pill in `src/renderer.js` covering Level 1 progression and new mechanics on Levels 2–6; 1 regression test. |
| 20 | Pause and controls overlay | `feat(20/25): add pause and controls overlay` | Done | 63/63 PASS | Upgraded `#paused` with mission status, 6-card controls & legend grid, Reset/Restart actions, and `P` shortcut; 1 regression test. |
| 21 | Sound effects and mute control | `feat(21/25): add sound effects and mute control` | Pending | — | — |
| 22 | Ambient fjord atmosphere | `feat(22/25): add ambient fjord atmosphere` | Pending | — | — |
| 23 | High scores and statistics | `feat(23/25): add persistent scores and statistics` | Pending | — | — |
| 24 | Mobile and keyboard accessibility | `feat(24/25): improve mobile and keyboard accessibility` | Pending | — | — |
| 25 | Performance and visual polish | `feat(25/25): optimize performance and visual polish` | Pending | — | — |
