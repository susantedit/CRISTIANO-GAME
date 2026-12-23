/* Checks a world or the character without a browser.
   node tests/smoke.js home '{"style":"x"}'      builds G.worlds.home and checks it against docs/CONTRACT.md
   node tests/smoke.js character                 runs every one-shot action and looks for bad numbers */
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..'), [, , name = 'street', json = '{}'] = process.argv;
(async () => {
  const lib = path.join(__dirname, '.cache', 'three-0.149.0.min.js');
  if (!fs.existsSync(lib)) { const r = await fetch('https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js'); if (!r.ok) throw new Error('three.js download failed: ' + r.status); const text = await r.text(); fs.mkdirSync(path.dirname(lib), { recursive: true }); fs.writeFileSync(lib + '.' + process.pid, text); fs.renameSync(lib + '.' + process.pid, lib); }
  const src = fs.readFileSync(lib, 'utf8');
  const ctx2d = new Proxy({}, { get: (t, k) => k in t ? t[k] : k === 'measureText' ? s => ({ width: String(s).length * 10 }) : /^create.*Gradient$/.test(k) ? () => ({ addColorStop() {} }) : k === 'createPattern' ? () => ({}) : k === 'getImageData' || k === 'createImageData' ? (a, b, w, h) => { const W = w || a, H = h || b; return { width: W, height: H, data: new Uint8ClampedArray(W * H * 4) }; } : () => {}, set: (t, k, v) => (t[k] = v, true) });
  const el = () => ({ width: 1, height: 1, style: {}, getContext: () => ctx2d, addEventListener() {}, appendChild() {}, setAttribute() {} });
  const w = { console, performance, setTimeout, clearTimeout, URL, Math, devicePixelRatio: 1, innerWidth: 1366, innerHeight: 768, addEventListener() {}, matchMedia: () => ({ matches: false }), navigator: { hardwareConcurrency: 4, userAgent: '' }, document: { createElement: el, createElementNS: el, getElementById: el, addEventListener() {}, fonts: { ready: Promise.resolve(), load: () => Promise.resolve([]) } } };
  w.window = w.self = w.globalThis = w; vm.createContext(w); vm.runInContext(src, w); const THREE = w.THREE; THREE.ColorManagement.legacyMode = false;
  const G = w.G = { worlds: {}, quality: 'high', reduced: false, env: null, time: 0 };
  G.clamp = (x, a, b) => Math.min(b, Math.max(a, x)); G.lerp = (a, b, t) => a + (b - a) * t; G.ease = x => { x = G.clamp(x, 0, 1); return x * x * (3 - 2 * x); }; G.damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  G.angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
  G.rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  G.canvasTex = (W, H, draw, o = {}) => { if (W > 2048 || H > 2048) console.log('WARN texture over 2048:', W, H); const c = el(); c.width = W; c.height = H; draw(ctx2d, W, H); const t = new THREE.Texture(c); if (o.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.userData = { canvas: c }; return t; };
  G.glowTex = new THREE.Texture(); G.loadTex = () => Promise.resolve(new THREE.Texture());
  G.mergeGeos = list => { const s = list.map(g => g.index ? g.toNonIndexed() : g), n = s.reduce((a, g) => a + g.attributes.position.count, 0), out = new THREE.BufferGeometry(), names = [['position', 3], ['normal', 3], ['uv', 2]]; if (s.some(g => g.attributes.color)) names.push(['color', 3]); for (const [k, z] of names) { const a = new Float32Array(n * z).fill(k === 'color' ? 1 : 0); let o = 0; for (const g of s) { if (g.attributes[k]) a.set(g.attributes[k].array, o); o += g.attributes.position.count * z; } out.setAttribute(k, new THREE.BufferAttribute(a, z)); } return out; };
  const bad = []; const load = f => vm.runInContext(fs.readFileSync(path.join(root, 'js', f), 'utf8'), w, { filename: f });
  load('character.js');
  if (name === 'character') {
    for (const child of [false, true]) { const ch = G.makeCharacter({ child }); let n = 0; const names = G.ACTIONS || ['kick', 'header', 'jump', 'lift', 'interact', 'overhead', 'dive'], kinds = G.CELEBRATIONS || ['leap', 'arms', 'slide', 'calm'];
      for (const [a, o] of [...names.map(x => [x, {}]), ...kinds.map(kind => ['celebrate', { kind }])]) { const dur = ch.act(a, o); if (!(dur > 0)) bad.push(`act ${a} ${o.kind || ''} returned ${dur}`); for (let t = 0; t < (dur || 0) + .5; t += 1 / 30) { ch.update(1 / 30, { speed: 0, grounded: true, vy: 0, turn: 0 }); ch.group.updateMatrixWorld(true); for (const b of ch.bones) if (!isFinite(b.quaternion.x + b.quaternion.w + b.position.y)) { bad.push(`${a} ${o.kind || ''}: bad number in ${b.name}`); t = 99; break; } } if (ch.busy) bad.push(`${a} ${o.kind || ''}: still busy after it ended`); n++; }
      console.log(child ? 'child' : 'adult', 'height', ch.height.toFixed(2), 'actions checked', n, 'triangles', (ch.mesh.geometry.index ? ch.mesh.geometry.index.count : ch.mesh.geometry.attributes.position.count) / 3 | 0); }
  } else {
    for (const f of fs.readdirSync(path.join(root, 'js'))) if (/^world-.*\.js$/.test(f)) load(f);
    if (!G.worlds[name]) { console.log('No such world. Have:', Object.keys(G.worlds).join(', ')); process.exit(1); }
    const t0 = Date.now(), W = G.worlds[name](JSON.parse(json)); let tri = 0, calls = 0, lights = 0;
    for (const k of ['group', 'spawn', 'height', 'bounds', 'colliders', 'anchors', 'sky', 'light', 'update', 'dispose']) if (!W[k]) bad.push('missing ' + k);
    W.group.updateMatrixWorld(true);
    W.group.traverse(o => { if (o.isLight) lights++; if (!(o.isMesh || o.isPoints || o.isSprite || o.isLine) || !o.visible) return; const g = o.geometry, m = Array.isArray(o.material) ? o.material.length : 1; calls += m; if (o.isMesh) tri += (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); const p = g.attributes.position; if (p) for (let i = 0; i < p.array.length; i++) if (!isFinite(p.array[i])) { bad.push('bad vertex in ' + (o.name || o.type)); break; } });
    const inside = p => p.x >= W.bounds.x0 && p.x <= W.bounds.x1 && p.z >= W.bounds.z0 && p.z <= W.bounds.z1;
    const hit = (p, r) => W.colliders.find(c => { if ((c.h ?? 3) < .4) return false; if (c.type === 'circle') return Math.hypot(p.x - c.x, p.z - c.z) < c.r + r; const s = Math.sin(c.rot || 0), q = Math.cos(c.rot || 0), dx = p.x - c.x, dz = p.z - c.z, lx = dx * q - dz * s, lz = dx * s + dz * q; return Math.abs(lx) < c.hx + r && Math.abs(lz) < c.hz + r; });
    for (const [k, p] of [['spawn', W.spawn], ...Object.entries(W.anchors)]) { if (!isFinite(p.x + p.z)) bad.push(`${k}: bad place`); else if (!inside(p)) bad.push(`${k} is outside the bounds`); else if (k === 'spawn' && hit(p, .3)) bad.push('spawn is inside a solid thing'); else if (hit(p, .3)) console.log('note: anchor', k, 'touches a solid thing'); if (!isFinite(W.height(p.x, p.z))) bad.push(`${k}: height is not a number`); }
    // can the player walk from the start to every anchor?
    const C = .4, nx = Math.ceil((W.bounds.x1 - W.bounds.x0) / C), nz = Math.ceil((W.bounds.z1 - W.bounds.z0) / C), seen = new Uint8Array(nx * nz), cell = p => [Math.floor((p.x - W.bounds.x0) / C), Math.floor((p.z - W.bounds.z0) / C)], at = (i, j) => ({ x: W.bounds.x0 + (i + .5) * C, z: W.bounds.z0 + (j + .5) * C });
    if (nx * nz < 400000) { const q = [cell(W.spawn)]; seen[q[0][1] * nx + q[0][0]] = 1; while (q.length) { const [i, j] = q.pop(), a = at(i, j); for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + di, z = j + dj; if (x < 0 || z < 0 || x >= nx || z >= nz || seen[z * nx + x]) continue; const b = at(x, z); if (hit(b, .3) || Math.abs(W.height(b.x, b.z) - W.height(a.x, a.z)) > .45) continue; seen[z * nx + x] = 1; q.push([x, z]); } }
      for (const [k, p] of Object.entries(W.anchors)) { let ok = false; for (let j = 0; j < nz && !ok; j++) for (let i = 0; i < nx; i++) if (seen[j * nx + i]) { const a = at(i, j); if (Math.hypot(a.x - p.x, a.z - p.z) < 1.8) { ok = true; break; } } if (!ok) bad.push(`cannot walk to ${k}`); } }
    for (let i = 0; i < 60; i++) W.update(1 / 30, i / 30, W.spawn); if (W.cheer) W.cheer(1); W.dispose();
    console.log(`${name}: ${tri | 0} triangles, ${calls} draw calls, ${lights} lights, ${W.colliders.length} colliders, built in ${Date.now() - t0} ms`); console.log('anchors:', Object.keys(W.anchors).join(', '));
    if (tri > 350000) bad.push('over 350k triangles'); if (calls > 120) bad.push('over 120 draw calls'); if (lights > 4) bad.push('over 4 lights');
  }
  console.log(bad.length ? 'FAIL\n- ' + [...new Set(bad)].join('\n- ') : 'PASS'); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.log('FAIL', e.stack.split('\n').slice(0, 6).join('\n')); process.exit(1); });
