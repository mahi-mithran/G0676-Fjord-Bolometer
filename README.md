# [G0676] Fjord Bolometer
Pilot a glacier-floe bolometer rig through dark fjord chambers. Aim the radiant sensor, hold a scan to reveal hidden heat sources, map them all to unlock the exit, and leave before calving icebergs block the route. Chambers alternate between HIGH friction (heavy, exact) and ZERO friction (drifting, bouncing).

## Run
ES modules do not load from `file://`. From this folder run `python -m http.server 8000` and open http://localhost:8000 (or use VS Code Live Server).

## Controls
WASD/Arrows thrust · Q/E rotate sensor · mouse move aims, hold button to scan · Space scan · R reset level · Esc pause. Touch: thrust pad, SCAN button, drag on the field to aim.

## Levels
1 Midnight Inlet (tutorial, high friction) · 2 Aurora Sound (zero friction appears) · 3 Violet Dusk Narrows (first icebergs) · 4 Ember Skerries (walls, faster alternation) · 5 Silver Calving Bay (decoys, friction switches) · 6 Golden Sunrise Fjord (everything + collapse chamber with doubled calving).

## Structure
`src/levels.js` data · `game.js` state/scenes/loop · `input.js` · `renderer.js` · `rig.js` · `heat.js` · `friction.js` · `icebergs.js` · `main.js` wiring · `test/run.mjs` headless tests (`node test/run.mjs`).
