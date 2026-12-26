# Performance Report

Updated 26 December 2026.

## Node Smoke-Test Geometry & Draw Call Measurements

Measured with `node tests/smoke.js` and `js/gfx.js` active (default Medium/High desktop profile):

| World | Triangles (without gfx.js) | Triangles (with gfx.js) | Draw Calls | Lights | Build Time |
|---|---|---|---|---|---|
| `home` | 133,458 | 210,766 | 50–53 | 2 | ~1,066 ms |
| `street` | 113,650 | — | 23 | 4 | ~1,249 ms |
| `training` | 161,938 | 199,598 | 20–21 | 0 | ~1,230 ms |
| `pitch` (`nacional`) | 265,402 | — | 32 | 0 | ~2,094 ms |
| `stadium` (`bernabeu`) | 118,604 | — | 20 | 3 | ~1,205 ms |
| `gallery` (`goat`) | 8,984 | — | 5 | 0 | ~79 ms |

All worlds remain within the `docs/CONTRACT.md` budget (< 350,000 triangles, < 120 draw calls, <= 4 world lights).

## Live Browser FPS
- Not yet measured in this session because Chrome remote debugging (`DevToolsActivePort`) was unavailable. Use `G.gfx.showFps(true)` and `G.gfx.info()` in the browser to record live FPS on Intel HD 4000 (Low) and dedicated GPU / Android.
