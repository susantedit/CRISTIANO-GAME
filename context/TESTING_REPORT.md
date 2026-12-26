# Testing Report

Updated 26 December 2026.

## Automated Node Checks (`tests/smoke.js`)
- `home`, `street`, `training`, `pitch`, `stadium`, `gallery`, `journey`, `gym`, `character`: run via `node tests/smoke.js`.
- `gfx.js` + `world-home.js` + `world-training.js` verified in Node VM: zero uncaught exceptions, triangles and draw calls within budget.
- Fixed `THREE.BufferGeometry.toNonIndexed()` warning in `js/gfx.js` cliff builder.

## Browser Visual Review (Pending)
- Attempted automated Chrome inspection via `browser` subagent on `http://127.0.0.1:8138/` and `http://127.0.0.1:8138/journey/`.
- Blocked because Chrome remote debugging (`chrome://inspect/#remote-debugging` / `DevToolsActivePort`) is not enabled on the host browser.
- No visual claims are made for live WebGL screenshots until the user enables Chrome remote debugging or provides screenshots.
