/* The family house in Santo Antonio, Funchal, on a bright day in the 1980s: two rooms, a yard, a lane, and the
   sea far below. Uphill is -Z, the sea is +Z. Needs G.envKit from world-street.js when it is built (not when it loads). */
(() => {
'use strict';
const Math = window.Math, G = window.G = window.G || {};
G.worlds = G.worlds || {};

/* ---------- plan of the place, in metres ---------- */
const FL = .16, WH = 2.95, TOP = FL + WH;                         // floor level, wall height, top of the walls
const H = { x0: -5.2, x1: 6.4, z0: -8.2, z1: -3, px: 1.17 };       // the house; px = the wall between the two rooms
const Y = { x0: -7.4, x1: 11, z1: 7.4, veg: 6 };                   // the yard; the vegetable patch starts at veg
const LANE = { x0: -11, x1: -7.6 }, GATE = [.4, 2.4], SEA = -150;
const GRN = '#3f7156', WOOD = '#8a6442', DARK = '#3b2c20';

/* =====================================================================
   PAINTED TEXTURES
   ===================================================================== */
const paint = K => {
  let rnd; const { clamp, lerp, sm } = K, R = (a, b) => a + (b - a) * rnd(), T = { repeat: true }, t = {};
  const keep = (key, seed, make) => K.keep(key, rnd = G.rng(seed), make); // every picture has its own random numbers, so a kept one changes nothing else
  const box = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const crack = (g, x, y, n, step, c, lw) => { let a = rnd() * 6.28; g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < n; k++) { a += (rnd() - .5) * 1.1; x += Math.cos(a) * step; y += Math.sin(a) * step; g.lineTo(x, y); } g.stroke(); };
  const stain = (g, x, y, r, c, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(.6, `rgba(${c},${a * .6})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };

  /* old limewash. One picture = 6.4 m wide and one wall (3.2 m) high, so the damp always sits at the foot */
  t.wall = keep('home-wall', 101, () => G.canvasTex(1024, 512, (g, W, H) => {
    const n = K.noise(rnd), A = n.frow(W, 4, 5, 2), B = n.frow(W, 11, 4, 2), D = n.row(W, 60, 2), S = n.row(W, 46), S2 = n.row(W, 17); let a, b, d, s, s2;
    K.px(g, W, H, (u, v, o, x) => {
      const h = 1 - v, wet = sm(.3, .02, h - (a[x] - .5) * .55 - (s2[x] - .5) * .12), run = Math.max(0, s[x] - .5) * 1.7 * sm(.45, 1, h + (s2[x] - .5) * .5), bare = sm(.67, .72, b[x] + wet * .13 - h * .1) * .8;
      let k = 212 + (a[x] - .5) * 54 + (b[x] - .5) * 30 + (d[x] - .5) * 12, r = k, e = k - 3, f = k - 11;
      r *= 1 - wet * .4; e *= 1 - wet * .35; f *= 1 - wet * .44; r *= 1 - run * .34; e *= 1 - run * .3; f *= 1 - run * .32;
      const c = 158 + (d[x] - .5) * 40 + (a[x] - .5) * 40; o[0] = lerp(r, c, bare); o[1] = lerp(e, c - 5, bare); o[2] = lerp(f, c - 16, bare);
    }, v => { a = A(v); b = B(v); d = D(v); s = S(v * .06); s2 = S2(v * .3); });
    for (let i = 0; i < 9; i++) crack(g, R(0, W), R(0, H), 9, 13, 'rgba(84,72,60,.34)', 1);
    for (let i = 0; i < 26; i++) stain(g, R(0, W), H - R(0, 60), R(14, 46), '70,82,58', R(.08, .26)); // moss
  }, T));

  /* the yard floor is one picture, 13.4 x 10.4 m, with its own shadows, wet places and moss painted in */
  t.yard = keep('home-yard', 102, () => G.canvasTex(2048, 1536, (g, W2, H2) => { // the grain is painted at half size, cracks and grit at full size
    const W = 1024, Hh = 1024, c2 = document.createElement('canvas'); c2.width = W; c2.height = 768;
    const n = K.noise(rnd), A = n.frow(W, 6, 5), B = n.row(W, 256), D = n.frow(W, 20, 3), sx = W / (Y.veg - Y.x0), sz = Hh / (Y.z1 - H.z1), X = x => (x - Y.x0) * sx, Z = z => (z - H.z1) * sz; let a, b, d;
    K.px(c2.getContext('2d'), W, 768, (u, v, o, x) => { const k = 122 + (a[x] - .5) * 74 + (b[x] - .5) * 26 + (d[x] - .5) * 30, gr = sm(.5, .72, a[x]) * 8; o[0] = k + 3; o[1] = k - 3 + gr * .4; o[2] = k - 15 - gr; }, v => { a = A(v); b = B(v * .75 % 1); d = D(v); }); g.drawImage(c2, 0, 0, W2, H2); g.save(); g.scale(W2 / W, H2 / Hh);
    for (const [x, z, w, h, c] of [[1.4, -.6, 2.5, 1.7, 'rgba(178,172,160,.55)'], [-5.7, 4.6, 1.9, 1.3, 'rgba(96,92,86,.5)'], [3.6, 5.2, 1.6, 1.4, 'rgba(170,160,144,.5)']]) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 16; i++) { const q = i / 16 * 6.283, r = .8 + rnd() * .25; g.lineTo(X(x + w / 2 + Math.cos(q) * w / 2 * r), Z(z + h / 2 + Math.sin(q) * h / 2 * r)); } g.fill(); } // patched cement
    for (const x of [-4.1, -.6, 2.9]) { box(g, X(x), 0, 3, Hh, 'rgba(44,40,34,.55)'); box(g, X(x) + 3, 0, 1.5, Hh, 'rgba(230,222,205,.18)'); } for (const z of [.2, 3.7]) { box(g, 0, Z(z), W, 3, 'rgba(44,40,34,.55)'); box(g, 0, Z(z) + 3, W, 1.5, 'rgba(230,222,205,.18)'); }
    for (let i = 0; i < 260; i++) { const x = [-4.1, -.6, 2.9][i % 3], z = [.2, 3.7][i % 2]; i & 1 ? stain(g, X(x) + R(-4, 6), R(0, Hh), R(3, 10), '78,98,52', R(.1, .5)) : stain(g, R(0, W), Z(z) + R(-4, 6), R(3, 10), '78,98,52', R(.1, .5)); }
    for (let i = 0; i < 16; i++) crack(g, R(0, W), R(0, Hh), 16, 17, 'rgba(40,36,30,.6)', R(1, 2.2));
    for (let i = 0; i < 34; i++) stain(g, R(0, W), R(0, Hh), R(18, 90), i % 3 ? '52,46,38' : '196,186,164', R(.06, .2));
    stain(g, X(1.9), Z(-1.9), 125, '46,44,42', .55); stain(g, X(2.5), Z(-1.2), 80, '46,44,42', .42); // wet under the wash tank
    g.strokeStyle = 'rgba(236,234,226,.5)'; g.lineWidth = 3.4; const hop = [[0, 0], [0, 1], [-.5, 2], [.5, 2], [0, 3], [-.5, 4], [.5, 4]]; for (const [i, j] of hop) for (let q = 0; q < 2; q++) g.strokeRect(X(2 + i * .46) + R(-1, 1), Z(3.4 - j * .46) + R(-1, 1), .46 * sx, .46 * sz); // chalk hopscotch
    for (let i = 0; i < 4200; i++) { const q = R(66, 190) | 0; box(g, R(0, W), R(0, Hh), R(.5, 1.8), R(.5, 1.8), `rgba(${q},${q - 8},${q - 20},${R(.2, .7)})`); }
    const side = (x0, y0, x1, y1, c) => { const q = g.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, c); q.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); g.fillStyle = q; g.fillRect(0, 0, W, Hh); };
    side(0, 0, 0, 62, 'rgba(26,24,20,.62)'); side(0, Hh, 0, Hh - 46, 'rgba(34,36,24,.5)'); side(0, 0, 46, 0, 'rgba(34,36,24,.5)'); side(W, 0, W - 40, 0, 'rgba(70,52,34,.6)'); g.restore();
  }));

  /* the lane: ribbed cement in the middle so that nobody slips, round basalt stones at both sides */
  t.lane = keep('home-lane', 103, () => G.canvasTex(512, 512, (g, W, H) => {
    const n = K.noise(rnd), A = n.frow(W, 5, 4), B = n.row(W, 90), N = 16, jit = []; for (let i = 0; i < N * N; i++) jit.push(rnd()); let a, b;
    K.px(g, W, H, (u, v, o, x) => {
      const e = Math.min(u, 1 - u) + (a[x] - .5) * .02; let k, w = 0;
      if (e < .16) { const gx = u * N, gy = v * N, i = Math.floor(gx), j = Math.floor(gy), q = jit[(j % N) * N + i % N], dx = gx - i - .5, dy = gy - j - .5, r = Math.sqrt(dx * dx + dy * dy) / (.46 + q * .1); k = lerp(96 + q * 46, 52, sm(.62, 1, r)) + (b[x] - .5) * 22 + (dx - dy < 0 ? 9 : -5); w = -4; }
      else { const f = (v * 26) % 1, rib = f < .2 ? -30 : f < .32 ? 14 : 0; k = 126 + (a[x] - .5) * 70 + (b[x] - .5) * 24 + rib - sm(.24, .16, e) * 30; w = 10; }
      o[0] = k; o[1] = k - w * .3; o[2] = k - w;
    }, v => { a = A(v); b = B(v); });
    for (let i = 0; i < 40; i++) stain(g, R(0, W), R(0, H), R(12, 60), i % 2 ? '50,46,38' : '86,98,60', R(.06, .22));
  }, T));

  /* worn cement tiles of the front room: 8 x 8 tiles, one picture = 1.68 m */
  t.tile = keep('home-tile', 104, () => G.canvasTex(512, 512, (g, W, H) => {
    const S = 64; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
      const x = i * S, y = j * S, k = R(.84, 1.06), red = (i + j) & 1, c = red ? [146, 84, 62] : [194, 177, 146]; box(g, x, y, S, S, '#6f6456'); box(g, x + 1.5, y + 1.5, S - 3, S - 3, `rgb(${c.map(v => clamp(v * k, 0, 255) | 0)})`);
      g.save(); g.translate(x + 32, y + 32); g.strokeStyle = red ? 'rgba(214,190,150,.5)' : 'rgba(110,62,46,.42)'; g.lineWidth = 2.5; for (let q = 0; q < 4; q++) { g.rotate(1.5708); g.beginPath(); g.arc(30, 30, 17, 3.1416, 4.7124); g.stroke(); } g.fillStyle = red ? 'rgba(214,190,150,.4)' : 'rgba(110,62,46,.35)'; g.beginPath(); g.arc(0, 0, 5, 0, 6.29); g.fill(); g.restore();
      if (rnd() < .5) { g.fillStyle = `rgba(228,216,190,${R(.05, .24)})`; g.beginPath(); g.ellipse(x + R(16, 48), y + R(16, 48), R(10, 26), R(8, 20), rnd() * 3, 0, 6.29); g.fill(); }
      if (rnd() < .14) { g.fillStyle = 'rgba(92,80,66,.85)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + R(8, 26), y); g.lineTo(x, y + R(8, 26)); g.fill(); }
    }
    for (let i = 0; i < 20; i++) stain(g, R(0, W), R(0, H), R(14, 70), '44,34,26', R(.08, .22)); for (let i = 0; i < 5; i++) crack(g, R(0, W), R(0, H), 8, 20, 'rgba(50,40,32,.6)', 1.4);
  }, T));

  /* boards run up the picture (v), ten across; one picture = 1.6 m. Tinted for floor, doors, furniture and ceiling */
  t.wood = keep('home-wood', 105, () => G.canvasTex(512, 512, (g, W, H) => {
    const n = K.noise(rnd), tone = []; for (let i = 0; i < 10; i++) tone.push(R(.78, 1.12)); const G1 = n.row(W, 64), G2 = n.frow(W, 8, 4), F = n.row(W, 130, 1); let a, b, f;
    K.px(g, W, H, (u, v, o, x) => { const p = u * 10, i = Math.floor(p), q = p - i, s = tone[i] * (.72 + a[x] * .3 + (b[x] - .5) * .35 + (f[x] - .5) * .1) * (1 - .55 * sm(.045, .0, Math.min(q, 1 - q))); o[0] = 226 * s; o[1] = 214 * s; o[2] = 196 * s; }, v => { a = G1(v * .08); b = G2(v * .5); f = F(v * .3); });
    for (let i = 0; i < 9; i++) { const x = (Math.floor(rnd() * 10) + R(.3, .7)) * 51.2, y = R(0, H); g.fillStyle = 'rgba(52,36,24,.6)'; g.beginPath(); g.ellipse(x, y, 4, 8, 0, 0, 6.29); g.fill(); } for (let i = 0; i < 10; i++) for (const y of [90, 346]) { g.fillStyle = 'rgba(40,34,30,.8)'; g.beginPath(); g.arc(i * 51.2 + 25, y, 1.8, 0, 6.29); g.fill(); }
  }, T));

  /* corrugated iron, rusty; one picture = 1.6 m, ribs run up the picture */
  t.tin = keep('home-tin', 106, () => G.canvasTex(256, 256, (g, W, H) => {
    const n = K.noise(rnd), A = n.frow(W, 4, 4), S = n.row(W, 30); let a, s;
    K.px(g, W, H, (u, v, o, x) => { const r = .68 + .32 * Math.cos(u * 6.2832 * 14), rust = sm(.42, .66, a[x] + (s[x] - .5) * .35), k = 172 * r; o[0] = lerp(k, 138 * r + 12, rust); o[1] = lerp(k + 3, 78 * r + 8, rust); o[2] = lerp(k + 5, 46 * r + 6, rust); }, v => { a = A(v); s = S(v * .12); });
  }, T));

  /* earth and rough grass; one picture = 4 m */
  t.soil = keep('home-soil', 107, () => G.canvasTex(512, 512, (g, W, H) => {
    const n = K.noise(rnd), A = n.frow(W, 6, 5), B = n.row(W, 120), D = n.frow(W, 22, 3); let a, b, d;
    K.px(g, W, H, (u, v, o, x) => { const k = 178 + (a[x] - .5) * 90 + (b[x] - .5) * 44 + (d[x] - .5) * 90; o[0] = k; o[1] = k * .985; o[2] = k * .93; }, v => { a = A(v); b = B(v); d = D(v); });
    for (let i = 0; i < 500; i++) { const k = R(90, 230) | 0; box(g, R(0, W), R(0, H), R(2, 6), R(2, 5), `rgba(${k},${k},${k - 10},.5)`); }
  }, T));

  /* leaves, clothes and chalk, cut out by alpha: 4 x 4 cells of 256 px */
  t.bits = keep('home-bits', 108, () => G.canvasTex(1024, 1024, (g) => {
    const S = 256, P = (pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y]) => g.lineTo(x, y)); g.fill(); };
    for (let c = 0; c < 2; c++) { // banana leaves, torn by the wind, base at the left
      const x0 = c * 512 + 8, y0 = 128, L = 496, w = q => 104 * Math.pow(Math.sin(Math.min(1, q * 1.02) * 3.05 + .06), .6); g.fillStyle = '#c4cfa6';
      g.beginPath(); for (let i = 0; i <= 40; i++) g.lineTo(x0 + i / 40 * L, y0 - w(i / 40)); for (let i = 40; i >= 0; i--) g.lineTo(x0 + i / 40 * L, y0 + w(i / 40)); g.fill();
      for (let i = 0; i < 84; i++) { const q = .03 + i / 84 * .94, s = i & 1 ? 1 : -1; g.strokeStyle = `rgba(${rnd() < .5 ? '110,128,76' : '226,234,196'},${R(.2, .55)})`; g.lineWidth = R(1, 3); g.beginPath(); g.moveTo(x0 + q * L, y0); g.lineTo(x0 + q * L + 26, y0 + s * w(q)); g.stroke(); }
      g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 15 + c * 9; i++) { const q = R(.12, .94), s = rnd() < .5 ? 1 : -1, d = R(.1, .75); P([[x0 + q * L + 8, y0 + s * w(q) * d], [x0 + q * L + 22, y0 + s * 120], [x0 + q * L + 32 + R(0, 14), y0 + s * 120]], '#000'); } g.globalCompositeOperation = 'source-over';
      P([[x0 - 4, y0 - 8], [x0 + L, y0 - 1], [x0 + L, y0 + 1], [x0 - 4, y0 + 8]], '#e6ecc0');
    }
    { const x = 128, y = S + 250; P([[x - 9, y], [x - 5, y - 200], [x + 5, y - 200], [x + 9, y]], '#dfe6cf'); g.fillStyle = '#aebc9d'; g.beginPath(); for (let i = 0; i <= 60; i++) { const a = 2.2 + i / 60 * 5.02, r = 92 + 12 * Math.sin(i * 1.9) + R(-5, 5); g.lineTo(x + Math.cos(a) * r * .84, y - 138 + Math.sin(a) * r); } g.fill(); g.strokeStyle = '#e4ead6'; for (let i = 0; i < 9; i++) { const a = -1.57 + (i - 4) * .42; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y - 84 - Math.abs(4 - i) * -4); g.lineTo(x + Math.cos(a) * 66, y - 138 + Math.sin(a) * 78); g.stroke(); } P([[x - 7, y - 60], [x - 2, y - 218], [x + 2, y - 218], [x + 7, y - 60]], '#e8eddb'); } // kale
    const heap = (cx, cy, n, r, fn) => { for (let i = 0; i < n; i++) { const a = R(0, 6.28), d = Math.sqrt(rnd()) * r; fn(cx + Math.cos(a) * d, cy + Math.sin(a) * d, a, i / n); } };
    heap(384, 384, 60, 80, (x, y, a, q) => { const k = 100 + q * 110 | 0; g.fillStyle = `rgb(${k},${k},${k * .86 | 0})`; g.beginPath(); g.ellipse(x, y, 30, 22, a, 0, 6.29); g.fill(); g.strokeStyle = 'rgba(240,244,220,.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 26, y + Math.sin(a) * 26); g.stroke(); }); // cabbage
    heap(640, 384, 90, 104, (x, y, a, q) => { const k = 96 + q * 120 | 0; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = `rgb(${k},${k},${k * .84 | 0})`; g.beginPath(); g.moveTo(20, 0); g.quadraticCurveTo(-4, -20, -14, -10); g.quadraticCurveTo(-6, 0, -14, 10); g.quadraticCurveTo(-4, 20, 20, 0); g.fill(); g.restore(); }); // sweet potato
    heap(896, 384, 110, 108, (x, y, a, q) => { const k = 90 + q * 130 | 0; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = `rgb(${k},${k},${k * .82 | 0})`; g.beginPath(); g.moveTo(16, 0); g.quadraticCurveTo(0, -12, -14, 0); g.quadraticCurveTo(0, 12, 16, 0); g.fill(); g.restore(); }); // beans and vine
    const folds = (x, y, w, h) => { for (let i = 0; i < 14; i++) { const q = x + rnd() * w; g.fillStyle = `rgba(70,70,90,${R(.05, .16)})`; g.fillRect(q, y, R(4, 14), h); } }, only = (cx, cy, fn) => { g.save(); fn(cx * S, cy * S); g.restore(); };
    const cloth = '#f4f2ec', sh = 'rgba(70,70,84,.45)';
    only(0, 2, (x, y) => { P([[x + 78, y + 14], [x + 178, y + 14], [x + 246, y + 62], [x + 218, y + 112], [x + 190, y + 92], [x + 190, y + 242], [x + 66, y + 242], [x + 66, y + 92], [x + 38, y + 112], [x + 10, y + 62]], cloth); g.fillStyle = sh; g.beginPath(); g.ellipse(x + 128, y + 14, 28, 12, 0, 0, 6.29); g.fill(); for (let i = 0; i < 7; i++) box(g, x + R(70, 180), y + 30, R(4, 9), 205, 'rgba(70,70,90,.1)'); for (const s of [66, 187]) box(g, x + s, y + 92, 3, 150, sh); }); // T-shirt
    only(1, 2, (x, y) => { P([[x + 88, y + 12], [x + 168, y + 12], [x + 214, y + 40], [x + 248, y + 176], [x + 216, y + 184], [x + 192, y + 96], [x + 192, y + 246], [x + 64, y + 246], [x + 64, y + 96], [x + 40, y + 184], [x + 8, y + 176], [x + 42, y + 40]], cloth); P([[x + 100, y + 8], [x + 128, y + 44], [x + 156, y + 8]], '#a9a7ac'); box(g, x + 126, y + 44, 4, 200, sh); for (let i = 0; i < 6; i++) box(g, x + 134, y + 62 + i * 30, 5, 5, '#8a8890'); for (let i = 0; i < 6; i++) box(g, x + R(68, 182), y + 50, R(4, 9), 190, 'rgba(70,70,90,.12)'); }); // shirt
    only(2, 2, (x, y) => { P([[x + 62, y + 8], [x + 194, y + 8], [x + 206, y + 250], [x + 142, y + 250], [x + 128, y + 90], [x + 114, y + 250], [x + 50, y + 250]], cloth); box(g, x + 62, y + 8, 132, 14, 'rgba(60,60,74,.4)'); box(g, x + 126, y + 22, 4, 66, sh); for (const q of [82, 172]) box(g, x + q, y + 30, 4, 215, 'rgba(70,70,90,.24)'); }); // trousers
    only(3, 2, (x, y) => { P([[x + 90, y + 8], [x + 166, y + 8], [x + 176, y + 88], [x + 236, y + 246], [x + 20, y + 246], [x + 80, y + 88]], cloth); for (let i = 0; i < 10; i++) P([[x + 84 + i * 9, y + 92], [x + 90 + i * 9, y + 92], [x + 36 + i * 20, y + 246], [x + 26 + i * 20, y + 246]], 'rgba(70,70,90,.2)'); box(g, x + 78, y + 84, 100, 7, sh); }); // a girl's dress
    box(g, 0, 768, S, S, cloth); folds(0, 768, S, S); box(g, 0, 1004, S, 5, 'rgba(70,70,90,.3)');
    { const x = 256, y = 768; box(g, x, y, S, S, 'rgba(0,0,0,0)'); g.strokeStyle = '#efece2'; for (let q = 0; q < 3; q++) { g.lineWidth = R(2, 5); g.beginPath(); g.moveTo(x + 14 + R(-3, 3), y + 254); g.lineTo(x + 16 + R(-3, 3), y + 20 + R(-3, 3)); g.lineTo(x + 240 + R(-3, 3), y + 18 + R(-3, 3)); g.lineTo(x + 242 + R(-3, 3), y + 254); g.stroke(); } } // a goal in chalk
    g.strokeStyle = '#b9bdb8'; g.lineWidth = 4; for (let i = -8; i < 16; i++) { g.beginPath(); g.moveTo(512 + clamp(i * 32, 0, 256), 768 + clamp(-i * 32, 0, 256)); g.lineTo(512 + clamp(i * 32 + 256, 0, 256), 768 + clamp(256 - i * 32, 0, 256)); g.stroke(); g.beginPath(); g.moveTo(768 - clamp(i * 32, 0, 256), 768 + clamp(-i * 32, 0, 256)); g.lineTo(768 - clamp(i * 32 + 256, 0, 256), 768 + clamp(256 - i * 32, 0, 256)); g.stroke(); } // wire
    for (let i = 0; i < 40; i++) { const x = R(790, 1010); g.fillStyle = `rgb(${R(150, 215) | 0},${R(150, 215) | 0},${R(110, 150) | 0})`; P([[x - 3, 1020], [x + R(-20, 20), 1020 - R(90, 220)], [x + 3, 1020]], g.fillStyle); } // weeds
  }));

  /* things with a flat face: 4 x 4 cells of 256 px */
  t.atlas = keep('home-atlas', 109, () => G.canvasTex(1024, 1024, (g) => {
    const S = 256;
    for (let c = 0; c < 2; c++) { const x = c * S; box(g, x, 0, S, S, '#8f8a80'); for (const q of [4, 188]) { box(g, x + q, 6, 64, 244, '#3f6c52'); for (let j = 0; j < 20; j++) box(g, x + q + 6, 14 + j * 11.6, 52, 4, '#2a4a38'); } box(g, x + 70, 6, 116, 244, '#e6dfcf'); for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) { const px = x + 78 + i * 52, py = 14 + j * 78, q = g.createLinearGradient(px, py, px + 40, py + 70); q.addColorStop(0, '#8fa9bb'); q.addColorStop(.5, '#4a5c68'); q.addColorStop(1, '#2c363c'); g.fillStyle = q; g.fillRect(px, py, 46, 70); if (c) box(g, px + (i ? 14 : 0), py, 32, 70, 'rgba(236,230,214,.75)'); } box(g, x + 70, 6, 116, 9, 'rgba(30,30,30,.4)'); }
    box(g, 512, 0, S, S, '#b7ae9e'); box(g, 532, 8, 216, 248, '#3d6a50'); for (let i = 0; i < 8; i++) { box(g, 532 + i * 27, 8, 3, 248, '#264536'); box(g, 536 + i * 27, 8 + R(0, 150), 14, R(30, 90), 'rgba(150,170,150,.14)'); } box(g, 532, 60, 216, 10, '#335a44'); box(g, 532, 196, 216, 10, '#335a44'); box(g, 720, 128, 10, 16, '#c0a060');
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const x = 768 + i * 42.67, y = j * 42.67, q = R(205, 238) | 0; box(g, x, y, 43, 43, '#a59c8c'); box(g, x + 1.5, y + 1.5, 40, 40, `rgb(${q},${q - 3},${q - 14})`); if (rnd() < .2) { g.strokeStyle = 'rgba(66,98,146,.8)'; g.lineWidth = 3; g.beginPath(); g.arc(x + 21, y + 21, 11, 0, 6.29); g.stroke(); box(g, x + 18, y + 18, 7, 7, 'rgba(66,98,146,.8)'); } if (rnd() < .2) { g.strokeStyle = 'rgba(90,80,70,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y + R(5, 38)); g.lineTo(x + 41, y + R(5, 38)); g.stroke(); } }
    const wool = ['#a8433a', '#d9a441', '#4f6f8c', '#5d7f56', '#e4d8bf', '#7c4a66', '#c8743f']; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const x = i * 42.67, y = 256 + j * 42.67; for (let q = 0; q < 4; q++) box(g, x + q * 5.4, y + q * 5.4, 42.67 - q * 10.8, 42.67 - q * 10.8, q ? wool[(i * 3 + j * 5 + q * 2) % 7] : '#3a322e'); } // crochet blanket
    const st = ['#8c3b34', '#d8cbb0', '#46617a', '#d8cbb0', '#b98438', '#6b5748']; for (let i = 0; i < 24; i++) box(g, 256, 256 + i * 10.67, S, 11, st[(i * 5 + (i >> 2)) % 6]); for (let i = 0; i < 64; i++) box(g, 256 + i * 4, 256, 1, S, 'rgba(30,24,20,.12)');
    box(g, 512, 256, S, S, '#eee7d6'); for (let i = 0; i < 8; i++) { box(g, 512 + i * 32, 256, 16, S, 'rgba(178,52,44,.5)'); box(g, 512, 256 + i * 32, S, 16, 'rgba(178,52,44,.5)'); } for (let i = 0; i < 9; i++) stain(g, R(530, 750), R(270, 500), R(6, 26), '110,84,50', .2); // oilcloth
    box(g, 768, 256, S, S, '#dcd3bd'); for (let i = 0; i < 90; i++) { const x = R(776, 1016), y = R(262, 506), c = ['#a94f45', '#c98a3c', '#56704f'][i % 3]; for (let q = 0; q < 5; q++) { g.fillStyle = c; g.beginPath(); g.arc(x + Math.cos(q * 1.257) * 5, y + Math.sin(q * 1.257) * 5, 3.6, 0, 6.29); g.fill(); } box(g, x - 1.5, y - 1.5, 3, 3, '#f0e2b0'); } for (let i = 0; i < 9; i++) box(g, 772 + i * 29, 256, 10, S, 'rgba(60,46,36,.2)'); // printed curtain
    for (let i = 0; i < 26; i++) for (let q = 0; q < 12; q++) box(g, q * 21.4, 512 + i * 9.85, 22, 9, ['#9a4b3f', '#c9b48c', '#4d6474', '#6d7d55', '#b7813e', '#7d6a5c', '#d9cfb8'][(i * 4 + (rnd() * 3 | 0)) % 7]); // rag rug
    box(g, 256, 512, S, S, '#a98452'); for (let i = 0; i < 32; i++) for (let j = 0; j < 32; j++) box(g, 256 + i * 8, 512 + j * 8, (i + j) & 1 ? 8 : 3, (i + j) & 1 ? 3 : 8, (i + j) & 1 ? '#7a5a34' : '#caa56c'); // wicker
    box(g, 512, 512, S, S, '#5a4a3a'); for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) box(g, 514 + i * 32, 516 + j * 64, 27, 60, ['#a33e33', '#d0b06a', '#44607a', '#5f7f5c', '#ddd4bf', '#8b5c33'][(i * 5 + j * 3) % 6]), box(g, 514 + i * 32, 532 + j * 64, 27, 14, 'rgba(244,236,214,.7)'); // tins, or the backs of school books
    box(g, 768, 512, S, S, '#ece8dd'); box(g, 780, 556, 232, 168, '#d9d4c7'); box(g, 800, 580, 192, 108, '#3a3633'); box(g, 806, 586, 180, 96, '#23211f'); box(g, 800, 562, 192, 8, '#9d9a94'); for (let i = 0; i < 5; i++) { g.fillStyle = '#2c2a28'; g.beginPath(); g.arc(800 + i * 48, 534, 11, 0, 6.29); g.fill(); box(g, 799 + i * 48, 524, 3, 9, '#ddd'); } box(g, 768, 736, S, 32, '#b9b4a8'); for (let i = 0; i < 12; i++) stain(g, R(772, 1020), R(520, 760), R(4, 16), '120,70,36', .35); // gas stove
    box(g, 0, 768, 128, 128, '#efe7d2'); g.strokeStyle = '#3c6fae'; g.lineWidth = 5; g.beginPath(); g.moveTo(10, 866); g.quadraticCurveTo(40, 848, 64, 866); g.quadraticCurveTo(92, 884, 120, 862); g.stroke(); box(g, 40, 812, 40, 34, '#c4573f'); P3(g, [[34, 812], [60, 788], [86, 812]], '#7d4a32'); g.fillStyle = '#e8b534'; g.beginPath(); g.arc(102, 794, 11, 0, 6.29); g.fill(); // a child's drawing
    box(g, 128, 768, 128, 128, '#e9e2d0'); box(g, 140, 860, 104, 24, '#6d9a4f'); g.fillStyle = '#2d2b2a'; g.beginPath(); g.arc(214, 854, 9, 0, 6.29); g.fill(); g.strokeStyle = '#a33e33'; g.lineWidth = 6; g.beginPath(); g.moveTo(170, 860); g.lineTo(176, 822); g.lineTo(196, 846); g.moveTo(176, 822); g.lineTo(158, 836); g.stroke(); g.fillStyle = '#a9764f'; g.beginPath(); g.arc(178, 808, 11, 0, 6.29); g.fill();
    box(g, 0, 896, 128, 128, '#6b4a2c'); box(g, 8, 904, 112, 112, '#d9c28a'); g.fillStyle = '#34527c'; g.beginPath(); g.moveTo(64, 916); g.quadraticCurveTo(92, 950, 90, 1012); g.lineTo(38, 1012); g.quadraticCurveTo(36, 950, 64, 916); g.fill(); g.fillStyle = '#e8d9c0'; g.beginPath(); g.arc(64, 940, 10, 0, 6.29); g.fill(); g.strokeStyle = '#c9a03c'; g.lineWidth = 3; g.beginPath(); g.arc(64, 938, 17, 0, 6.29); g.stroke(); // a small holy picture
    box(g, 128, 896, 128, 128, '#ddd5c0'); box(g, 136, 904, 112, 52, '#7ba0b4'); box(g, 136, 936, 112, 20, '#56763f'); for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) box(g, 138 + i * 16, 964 + j * 11, 9, 5, j === 0 ? '#a33e33' : '#6b665c'); // calendar
    box(g, 256, 768, S, 128, '#57412c'); box(g, 268, 780, 160, 104, '#26282a'); g.fillStyle = '#5d6b6c'; g.beginPath(); g.ellipse(348, 832, 72, 46, 0, 0, 6.29); g.fill(); g.fillStyle = 'rgba(226,236,236,.3)'; g.beginPath(); g.ellipse(326, 814, 26, 12, -.4, 0, 6.29); g.fill(); for (const y of [800, 832]) { g.fillStyle = '#cfc6b2'; g.beginPath(); g.arc(470, y, 11, 0, 6.29); g.fill(); } for (let i = 0; i < 6; i++) box(g, 446, 856 + i * 5, 50, 2, '#2a1f16'); // television
    box(g, 256, 896, S, 128, '#7d2f28'); box(g, 268, 908, 120, 104, '#c9b88f'); for (let i = 0; i < 12; i++) box(g, 272, 914 + i * 8, 112, 3, '#8b7a54'); box(g, 400, 912, 100, 36, '#e6dcc0'); for (let i = 0; i < 9; i++) box(g, 406 + i * 10, 918, 2, 14, '#6d5a3c'); box(g, 448, 912, 3, 36, '#c03a2c'); for (const x of [420, 474]) { g.fillStyle = '#e0d6bc'; g.beginPath(); g.arc(x, 982, 14, 0, 6.29); g.fill(); } // radio
    box(g, 512, 768, S, S, '#f3f1ea'); box(g, 768, 768, S, S, '#4a3b2b'); for (let i = 0; i < 6; i++) { const k = R(170, 210) | 0; box(g, 768, 772 + i * 42.7, S, 35, `rgb(${k},${k * .84 | 0},${k * .62 | 0})`); for (let q = 0; q < 8; q++) box(g, 768 + R(0, 180), 776 + i * 42.7 + R(0, 26), R(20, 70), 1.5, 'rgba(80,56,32,.3)'); } // white, crate slats
  }));
  t.face = G.canvasTex(256, 128, (g, w, h) => { const q = G.rng(5); box(g, 0, 0, w, h, '#fff'); const c = g.createLinearGradient(0, 0, 0, h); c.addColorStop(0, 'rgba(70,62,54,.45)'); c.addColorStop(.12, 'rgba(70,62,54,0)'); c.addColorStop(.75, 'rgba(70,62,54,0)'); c.addColorStop(1, 'rgba(70,62,54,.5)'); g.fillStyle = c; g.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { const x = 14 + i * 41, y = 20 + j * 54; if (q() < .12) continue; box(g, x - 7, y, 34, 28, '#4d6f58'); box(g, x, y, 20, 28, q() < .5 ? '#46535d' : '#5b6a74'); } });
  return t;
};
const P3 = (g, pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y]) => g.lineTo(x, y)); g.fill(); };

G.worlds.home = () => {
  const K = G.envKit, { Batch, C, lerp, clamp, sm, lin, frame, fquad } = K, rnd = G.rng(5285), R = (a, b) => a + (b - a) * rnd(), pick = a => a[(rnd() * a.length) | 0];
  const group = new THREE.Group(); group.name = 'home';

  /* ---------- walkable ground ---------- */
  const ease = t => t <= -1 ? 0 : t < 1 ? (t + 1) * (t + 1) / 4 : t;
  const laneY = z => .15 * (ease(-.6 - z) - ease(z - 3.4));       // level by the gate, steep above and below
  const height = (x, z) => {
    if (x < LANE.x1) return laneY(z);
    if (x < Y.x0 + .1) return z > GATE[0] - .3 && z < GATE[1] + .3 ? laneY(z) * (1 - lin(LANE.x1, Y.x0, x)) : laneY(z);
    if (x > H.x0 && x < H.x1 && z > H.z0 && z < H.z1) return FL;
    if (x > -2 && x < .25 && z >= H.z1 && z < -2.58) return .08;
    return .1 * sm(Y.veg - .1, Y.veg + .3, x) * sm(-2.7, -2.3, z);
  };

  /* ---------- materials, batches, colliders ---------- */
  const tx = paint(K), M = {
    wall: K.lam({ map: tx.wall }), lime: K.lam({ map: K.plaster(G.rng(40)) }), tile: K.lam({ map: tx.tile }), wood: K.lam({ map: tx.wood }), paint: K.lam({}), atlas: K.lam({ map: tx.atlas }), stone: K.lam({ map: K.stone(G.rng(41), [158, 153, 148]) }), yard: K.lam({ map: tx.yard }), lane: K.lam({ map: tx.lane }),
    soil: K.lam({ map: tx.soil }), leaf: K.foliage(G.rng(42)), bits: K.lam({ map: tx.bits, alphaTest: .5, side: THREE.DoubleSide }), tin: K.lam({ map: tx.tin, side: THREE.DoubleSide }), roof: K.lam({ map: K.tiles(G.rng(43)) }), shade: K.shadow(),
    metal: new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .8, roughness: .4, envMap: G.env, envMapIntensity: .75 })
  };
  const B = {}, N = {}, O = {}; for (const k in M) B[k] = new Batch();                      // B: here, N: the neighbours, O: our own roof
  for (const k of ['wall', 'roof', 'atlas', 'stone']) N[k] = new Batch(); for (const k of ['wall', 'roof', 'wood', 'tin', 'paint']) O[k] = new Batch();
  const colliders = [], solid = (x0, x1, z0, z1, h, o) => colliders.push(Object.assign({ type: 'box', x: (x0 + x1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, rot: 0, h }, o));
  const post = (x, z, r, h) => colliders.push({ type: 'circle', x, z, r, h, noCam: r < .3 });
  const keepIn = (x0, x1, z0, z1) => solid(x0, x1, z0, z1, 12, { ballOnly: true, noCam: true }); // a high ball comes back into the yard
  const bx = (b, x0, x1, y0, y1, z0, z1, o) => b.box((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, o);
  const cell = (x, y, w = 1, h = 1, e) => K.cell(4, x, y, w, h, e), half = (x, y, i, j) => K.cell(8, x * 2 + i, y * 2 + j), blob = (x, z, rx, rz, ry, s) => K.blob(B.shade, height, x, z, rx, rz || rx, ry || 0, s === undefined ? 1 : s);
  const A = { win: [cell(0, 0), cell(1, 0)], door: cell(2, 0), azul: cell(3, 0), quilt: cell(0, 1), stripe: cell(1, 1), oil: cell(2, 1), print: cell(3, 1), rug: cell(0, 2), wicker: cell(1, 2), tins: cell(2, 2), stove: cell(3, 2), draw1: half(0, 3, 0, 0), draw2: half(0, 3, 1, 0), saint: half(0, 3, 0, 1), cal: half(0, 3, 1, 1), tv: K.cell(4, 1, 3, 1, .5), radio: K.cell(4, 1, 3.5, 1, .5), white: cell(2, 3, 1, 1, .03), slat: cell(3, 3) };
  const L_ = { ban: [K.cell(4, 0, 0, 2, 1), K.cell(4, 2, 0, 2, 1)], kale: cell(0, 1), cabb: cell(1, 1), pot: cell(2, 1), bean: cell(3, 1), tee: cell(0, 2), shirt: cell(1, 2), trou: cell(2, 2), dress: cell(3, 2), sheet: cell(0, 3, 1, 1, .02), goal: cell(1, 3), wire: cell(2, 3), weed: cell(3, 3) };

  /* ---------- walls with openings: two painted faces, reveals, colliders ---------- */
  const face = (b, F, L, y0, y1, holes, st) => {
    const base = st.base, us = [0, .32, L - .32, L], vs = [y0, base + .12, base + .5, y1 - .45, y1]; for (const q of st.bands || []) vs.push(base + q[0]); holes.forEach(q => { us.push(q[0], q[1]); vs.push(q[2], q[3]); });
    const tidy = (a, lo, hi) => [...new Set(a.map(v => clamp(v, lo, hi)))].sort((m, n) => m - n).filter((v, i, l) => !i || v - l[i - 1] > 1e-4), U = tidy(us, 0, L), V = tidy(vs, y0, y1);
    const sh = (u, y) => lerp(st.foot, 1, sm(0, .5, y - base)) * lerp(1, st.eave, sm(y1 - .45, y1, y)) * lerp(st.cor, 1, sm(0, .32, Math.min(u, L - u)));
    for (let i = 0; i < U.length - 1; i++) for (let j = 0; j < V.length - 1; j++) {
      const a = U[i], c = U[i + 1], d = V[j], e = V[j + 1], um = (a + c) / 2, vm = (d + e) / 2; if (holes.some(q => um > q[0] && um < q[1] && vm > q[2] && vm < q[3])) continue;
      let col = st.col; for (const q of st.bands || []) if (vm - base < q[0]) { col = q[1]; break; }
      b.quad(F.P(a, d, 0), F.P(c, d, 0), F.P(c, e, 0), F.P(a, e, 0), b === B.lime ? [(a + st.uo) / 2.6, d / 2.6, (c + st.uo) / 2.6, e / 2.6] : [(a + st.uo) / 6.4, clamp((d - base) / 3.2, .004, .996), (c + st.uo) / 6.4, clamp((e - base) / 3.2, .004, .996)], col, [sh(a, d), sh(c, d), sh(c, e), sh(a, e)]);
    }
  };
  const wall = (ax, c, a, b, t, cuts, plus, minus) => {
    const X = ax === 'x', y0 = -.05;
    for (const s of [1, -1]) { const st = s > 0 ? plus : minus; if (!st) continue; const F = X ? frame(0, s, s > 0 ? a : b, c + s * t / 2) : frame(s, 0, c + s * t / 2, s > 0 ? b : a), U = q => X === (s > 0) ? q - a : b - q; face(B.wall, F, b - a, Math.min(y0, st.base), TOP, cuts.map(q => { const m = U(q[0]), n = U(q[1]); return [Math.min(m, n), Math.max(m, n), q[2] ? FL + q[2] : -1, FL + q[3]]; }), st); }
    const jc = '#e4dbc6', r = [.1, .5, .13, .9], r2 = [.1, .5, .3, .53];
    for (const q of cuts) { const lo = FL + q[2], hi = FL + q[3], m = c - t / 2, n = c + t / 2, s = [.6, .6, .8, .8], w = B.wall;
      if (X) { w.quad([q[0], lo, n], [q[0], lo, m], [q[0], hi, m], [q[0], hi, n], r, jc, s); w.quad([q[1], lo, m], [q[1], lo, n], [q[1], hi, n], [q[1], hi, m], r, jc, s); w.quad([q[0], hi, m], [q[1], hi, m], [q[1], hi, n], [q[0], hi, n], r2, jc, [.6, .6, .6, .6]); if (q[2]) w.quad([q[0], lo, n], [q[1], lo, n], [q[1], lo, m], [q[0], lo, m], r2, jc); }
      else { w.quad([m, lo, q[0]], [n, lo, q[0]], [n, hi, q[0]], [m, hi, q[0]], r, jc, s); w.quad([n, lo, q[1]], [m, lo, q[1]], [m, hi, q[1]], [n, hi, q[1]], r, jc, s); w.quad([m, hi, q[0]], [n, hi, q[0]], [n, hi, q[1]], [m, hi, q[1]], r2, jc, [.6, .6, .6, .6]); if (q[2]) w.quad([m, lo, q[1]], [n, lo, q[1]], [n, lo, q[0]], [m, lo, q[0]], r2, jc); } }
    const p = [a, ...cuts.flatMap(q => [q[0], q[1]]), b].sort((m, n) => m - n); for (let i = 0; i < p.length - 1; i++) { const u0 = p[i], u1 = p[i + 1], q = cuts.find(k => k[0] <= u0 + 1e-6 && k[1] >= u1 - 1e-6); if (u1 - u0 < 1e-6 || (q && !q[2])) continue; X ? solid(u0, u1, c - t / 2, c + t / 2, WH) : solid(c - t / 2, c + t / 2, u0, u1, WH); }
  };
  const OUT = (uo, o) => Object.assign({ base: 0, foot: .74, eave: .66, cor: .86, col: '#f4ecda', bands: [[.42, '#a8a196'], [.46, '#6f6a62']], uo }, o);
  const ROOM = (uo, o) => Object.assign({ base: FL, foot: .62, eave: .78, cor: .7, col: '#f2e8d2', bands: [[.1, '#6b5a46'], [1.02, '#a3bfa9'], [1.06, '#6f8a78']], uo }, o), BED = uo => ROOM(uo, { col: '#f3ebdb', bands: [[.1, '#6b5a46'], [1.02, '#a9bccb'], [1.06, '#72869a']] });
  const doorF = [-1.55, -.2, 0, 2.4], winM = [-4.1, -3, .95, 2.1], winB = [3.2, 4.4, .95, 2.1], winK = [-1.7, -.8, 1.35, 2.1], winE = [-6.1, -5.1, .95, 2.05], doorB = [-5.3, -3.95, 0, 2.4], xi0 = H.x0 + .2, xi1 = H.x1 - .2, zi0 = H.z0 + .2, zi1 = H.z1 - .2, pa = H.px - .075, pb = H.px + .075;
  wall('x', H.z1 - .1, H.x0, H.x1, .2, [doorF, winM, winB], OUT(0), null); wall('x', H.z0 + .1, H.x0, H.x1, .2, [winK], null, OUT(2));
  wall('z', H.x0 + .1, H.z0, H.z1, .2, [], null, OUT(1)); wall('z', H.x1 - .1, H.z0, H.z1, .2, [winE], OUT(3), null);
  { // the inner faces, room by room, so that the corners sit right
    const inner = (F, L, cuts, st) => face(st.damp ? B.wall : B.lime, F, L, FL, TOP, cuts.map(q => [q[0], q[1], q[2] ? FL + q[2] : -1, FL + q[3]]), st);
    inner(frame(0, -1, pa, zi1), pa - xi0, [[pa - doorF[1], pa - doorF[0], 0, 2.4], [pa - winM[1], pa - winM[0], .95, 2.1]], ROOM(.4)); inner(frame(0, 1, xi0, zi0), pa - xi0, [[winK[0] - xi0, winK[1] - xi0, 1.35, 2.1]], ROOM(2.2, { damp: 1 })); inner(frame(1, 0, xi0, zi1), zi1 - zi0, [], ROOM(4.1)); inner(frame(-1, 0, pa, zi0), zi1 - zi0, [[doorB[0] - zi0, doorB[1] - zi0, 0, 2.4]], ROOM(1.3));
    inner(frame(0, -1, xi1, zi1), xi1 - pb, [[xi1 - winB[1], xi1 - winB[0], .95, 2.1]], BED(3.3)); inner(frame(0, 1, pb, zi0), xi1 - pb, [], Object.assign(BED(5), { damp: 1 })); inner(frame(-1, 0, xi1, zi0), zi1 - zi0, [[winE[0] - zi0, winE[1] - zi0, .95, 2.05]], BED(.9)); inner(frame(1, 0, pb, zi1), zi1 - zi0, [[zi1 - doorB[1], zi1 - doorB[0], 0, 2.4]], BED(2.7));
    const jc = '#cfc4ac', s = [.55, .55, .8, .8]; B.wood.quad([pa, FL, doorB[0]], [pb, FL, doorB[0]], [pb, FL + 2.4, doorB[0]], [pa, FL + 2.4, doorB[0]], [0, 0, .1, 1.5], jc, s); B.wood.quad([pb, FL, doorB[1]], [pa, FL, doorB[1]], [pa, FL + 2.4, doorB[1]], [pb, FL + 2.4, doorB[1]], [0, 0, .1, 1.5], jc, s); B.wood.quad([pa, FL + 2.4, doorB[0]], [pb, FL + 2.4, doorB[0]], [pb, FL + 2.4, doorB[1]], [pa, FL + 2.4, doorB[1]], [0, 0, .1, .8], jc, [.55, .55, .55, .55]);
    solid(pa, pb, zi0, doorB[0], WH); solid(pa, pb, doorB[1], zi1, WH);
    B.wall.quad([H.x0, TOP, H.z1], [H.x1, TOP, H.z1], [H.x1, TOP, zi1], [H.x0, TOP, zi1], [0, .8, 1.8, .84], '#b9b0a0'); B.wall.quad([H.x0, TOP, zi0], [H.x1, TOP, zi0], [H.x1, TOP, H.z0], [H.x0, TOP, H.z0], [0, .8, 1.8, .84], '#b9b0a0'); for (const [a, b] of [[H.x0, xi0], [pa, pb], [xi1, H.x1]]) B.wall.quad([a, TOP, zi1], [b, TOP, zi1], [b, TOP, zi0], [a, TOP, zi0], [0, .8, .05, .9], '#b9b0a0'); // the tops, seen when the roof is away
  }
  for (const [a, b] of [[doorB[0] - .09, doorB[0]], [doorB[1], doorB[1] + .09]]) bx(B.wood, pa - .02, pb + .02, FL, FL + 2.48, a, b, { col: '#7d6a50', k: 1.6 }); bx(B.wood, pa - .02, pb + .02, FL + 2.4, FL + 2.49, doorB[0] - .09, doorB[1] + .09, { col: '#7d6a50', k: 1.6, under: 1 });

  /* windows: worn frames, shutters folded back on the outside, a stone sill */
  const win = (ax, c, q, sx) => { // sx: which way is out
    const w = q[1] - q[0], y0 = FL + q[2], y1 = FL + q[3], P = (u0, u1, a, b, d0, d1, bat, o) => ax === 'x' ? bx(bat, u0, u1, a, b, c + d0, c + d1, o) : bx(bat, c + d0, c + d1, a, b, u0, u1, o), wc = '#ddd3bd', o = { col: wc, k: 1.6, under: 1, ao: .85 };
    for (const [a, b] of [[q[0], q[0] + .06], [q[1] - .06, q[1]], [(q[0] + q[1]) / 2 - .035, (q[0] + q[1]) / 2 + .035]]) P(a, b, y0, y1, -.03, .03, B.wood, o); for (const [a, b] of [[y0, y0 + .06], [y1 - .06, y1], [lerp(y0, y1, .62), lerp(y0, y1, .62) + .04]]) P(q[0], q[1], a, b, -.028, .028, B.wood, o);
    P(q[0] - .1, q[1] + .1, y0 - .1, y0, sx > 0 ? .08 : -.18, sx > 0 ? .18 : -.08, B.stone, { col: '#cfc7b8', k: 1.7, under: 1 });
    if (w > .95) for (const s of [0, 1]) { const u0 = s ? q[1] + .05 : q[0] - .05 - w / 2, d = [.11, .15]; P(u0, u0 + w / 2, y0 - .02, y1 + .02, sx > 0 ? d[0] : -d[1], sx > 0 ? d[1] : -d[0], B.wood, { col: GRN, k: 1.6, under: 1, ao: .8 }); for (const f of [.16, .8]) P(u0 + .02, u0 + w / 2 - .02, lerp(y0, y1, f), lerp(y0, y1, f) + .08, sx > 0 ? .15 : -.17, sx > 0 ? .17 : -.15, B.wood, { col: '#35604a', k: 1.6, under: 1 }); }
  };
  win('x', H.z1 - .1, winM, 1); win('x', H.z1 - .1, winB, 1); win('x', H.z0 + .1, winK, -1); win('z', H.x1 - .1, winE, 1);
  const curtain = (F, u, w, y0, y1, r, col, bunch = 1) => { const n = 8; for (let i = 0; i < n; i++) { const a = u + w * i / n, b = u + w * (i + 1) / n, d = i & 1 ? .02 : .075, e = i & 1 ? .075 : .02; B.atlas.quad(F.P(a, y0, d), F.P(b, y0, e), F.P(b, y1, e), F.P(a, y1, d), [lerp(r[0], r[2], i / n * bunch), r[1], lerp(r[0], r[2], (i + 1) / n * bunch), r[3]], col, i & 1 ? [.6, .95, 1, .7] : [.95, .6, .7, 1]); } };

  /* ---------- floors ---------- */
  const near = (x0, x1, z0, z1, k, d) => (x, z) => 1 - k * sm(d, 0, Math.min(x - x0, x1 - x, z - z0, z1 - z));
  B.tile.field(xi0, pb, zi0, zi1, 22, 18, () => FL, 1.68, '#ffffff', near(xi0, pa, zi0, zi1, .5, .5)); B.wood.field(pb, xi1, zi0, zi1, 18, 18, () => FL, 1.6, '#b98f66', near(pb, xi1, zi0, zi1, .5, .5));
  bx(B.stone, doorF[0], doorF[1], 0, FL + .012, H.z1 - .22, H.z1 + .05, { col: '#d9d0c0', k: 1.7 }); bx(B.stone, -2, .25, -.05, .08, H.z1, -2.58, { col: '#cbc3b4', k: 1.7 }); K.foot(B.shade, () => 0, -2, -2.58, .25, -2.58, 0, 1, .22);
  { const f = (x, z) => height(x, z), b = B.yard, k = b.p.length / 3, nx = 26, nz = 20, x1 = Y.veg + .1; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = lerp(Y.x0 - .22, x1, i / nx), z = lerp(H.z1 - .7, Y.z1, j / nz); b.v(x, z < H.z1 + .1 || (x > -2 && x < .25 && z < -2.4) ? 0 : f(Math.max(x, Y.x0 + .11), z) * (x > Y.veg - .2 ? 0 : 1), z, 0, 1, 0, clamp((x - Y.x0) / (Y.veg - Y.x0), .002, .998), 1 - clamp((z - H.z1) / (Y.z1 - H.z1), .002, .998), C('#ffffff'), 1); } for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = k + j * (nx + 1) + i, c = a + nx + 1; b.i.push(a, c, c + 1, a, c + 1, a + 1); } }

  /* ---------- our own roof: hidden while the player is inside, but it still throws its shadow ---------- */
  {
    const x0 = H.x0 - .28, x1 = H.x1 + .28, ye = TOP + .07, yr = ye + 1.12, zr = (H.z0 + H.z1) / 2, zs = H.z1 + .52, zn = H.z0 - .42, tint = '#e6cdbd', sl = Math.hypot(zs - zr, yr - ye), n = 12;
    for (let i = 0; i < n; i++) { const a = lerp(x0, x1, i / n), b = lerp(x0, x1, (i + 1) / n), dip = q => -.05 * Math.sin(clamp((q - x0) / (x1 - x0), 0, 1) * 3.1416) + .012 * Math.sin(q * 2.7), t = C(tint).clone().multiplyScalar(R(.86, 1.08)); O.roof.quad([a, ye, zs], [b, ye, zs], [b, yr + dip(b), zr], [a, yr + dip(a), zr], [a / 2, 0, b / 2, sl / 2], t, [.82, .82, 1, 1]); O.roof.quad([b, ye, zn], [a, ye, zn], [a, yr + dip(a), zr], [b, yr + dip(b), zr], [b / 2, 0, a / 2, sl / 2], t, [.82, .82, 1, 1]); O.roof.rod([a, yr + dip(a) + .03, zr], [b, yr + dip(b) + .03, zr], .11, tint, { sides: 6, rect: [.02, 0, .1, 1] }); }
    for (let i = 0, m = Math.floor((x1 - x0) / .25); i < m; i++) { const x = x0 + (i + .5) * .25; O.roof.rod([x, ye - .045 + R(-.012, .012), zs + .08], [x, ye + .1, zs - .26], .088, tint, { sides: 5, cap: 1, rect: [.055, .3, .07, .42] }); }
    const up = (x, z, d) => [x, lerp(ye, yr, z > zr ? (zs - z) / (zs - zr) : (z - zn) / (zr - zn)) + d, z];           // a rusty sheet over the leak, held by stones
    O.tin.quad(up(3.5, -3.1, .05), up(5.6, -3.0, .05), up(5.5, -4.75, .05), up(3.6, -4.85, .05), [0, 0, 1.3, 1.1], '#ffffff'); for (const [x, z] of [[3.75, -3.35], [5.35, -3.3], [3.8, -4.6], [5.3, -4.5], [4.5, -3.9]]) { const p = up(x, z, .1); O.paint.lobe(rnd, p[0], p[1], p[2], .13, .09, .11, [0, 0, 1, 1], '#8b867e', 6, 4); }
    for (const [x, s] of [[H.x0, -1], [H.x1, 1]]) { const q = [[x, TOP - .02, H.z1], [x, TOP - .02, H.z0], [x, yr - .06, zr]]; s > 0 ? O.wall.quad(q[0], q[1], q[2], q[2], [0, .7, .9, .99], '#efe6d3', [.75, .75, 1, 1]) : O.wall.quad(q[1], q[0], q[2], q[2], [0, .7, .9, .99], '#efe6d3', [.75, .75, 1, 1]); }
    const dn = (xa, xb, za, zb, y, col, s) => O.wood.quad([xa, y, za], [xb, y, za], [xb, y, zb], [xa, y, zb], [xa / 1.6, za / 1.6, xb / 1.6, zb / 1.6], col, [s, s, s, s]); dn(H.x0, H.x1, H.z0, H.z1, TOP, '#c3ae8e', .8); dn(x0, x1, H.z1, zs, ye - .1, '#a99270', .7); dn(x0, x1, zn, H.z0, ye - .1, '#a99270', .7);
    bx(O.wood, x0, x1, ye - .13, ye, zs - .03, zs, { col: '#b9ab92', k: 1.6 }); for (const x of [x0, x1 - .03]) for (const [za, zb] of [[zs, zr], [zn, zr]]) O.wood.rod([x + .015, ye - .05, za], [x + .015, yr - .04, zb], .06, '#a89a82', { sides: 4 });
    bx(O.wall, -.35, .2, yr - 1.1, yr + .75, -7.4, -6.85, { col: '#d8cfbe', k: 3.2 }); bx(O.roof, -.45, .3, yr + .75, yr + .84, -7.5, -6.75, { col: '#d9b7a2', k: 2, under: 1 }); // chimney over the stove
    const ax = 2.4, ay = yr; O.paint.rod([ax, ay - .1, zr], [ax, ay + 1.9, zr], .02, '#8d9090', { sides: 5 }); O.paint.rod([ax - .75, ay + 1.75, zr], [ax + .75, ay + 1.75, zr], .012, '#9a9d9d'); for (let i = 0; i < 7; i++) { const x = ax - .7 + i * .23, w = .34 - i * .028; O.paint.rod([x, ay + 1.75, zr - w], [x, ay + 1.75, zr + w], .008, '#9a9d9d', { sides: 3 }); } // television aerial
    for (const [x, z] of [[-1.9, -5.4], [3.6, -5.5]]) { O.paint.rod([x, TOP, z], [x, FL + 2.12, z], .008, '#2c2a28', { sides: 3 }); O.paint.lathe(x, FL + 2.0, z, [[.001, 0], [.03, .015], [.036, .045], [.018, .085], [.018, .13]], 8, '#fff2cf', { ao: 1.3 }); }
  }

  /* ---------- the parents' room, closed: a lower part of the house under an iron roof ---------- */
  face(B.wall, frame(0, 1, -7.4, -3.6), 2.2, -.05, 2.55, [], OUT(5)); face(B.wall, frame(-1, 0, -7.4, -8.2), 4.6, laneY(-8.2) * 0 - .6, 2.75, [], OUT(3.6)); solid(-7.4, H.x0, H.z0, -3.6, 3);
  { const p = [[-7.72, 2.62], [-5.2, 3.0]], n = 5; for (let i = 0; i < n; i++) { const a = lerp(-8.4, -3.3, i / n), b = lerp(-8.4, -3.3, (i + 1) / n + .02), d = i * .004; B.tin.quad([p[0][0], p[0][1] + d, b], [p[1][0], p[1][1] + d, b], [p[1][0], p[1][1] + d, a], [p[0][0], p[0][1] + d, a], [i * .37, 0, i * .37 + .64, 1.6].map((v, q) => q & 1 ? v : v), '#ffffff', [.9, .8, .8, .9]); } for (const [x, z] of [[-7.3, -4], [-6.4, -5.2], [-7.2, -6.4], [-5.7, -3.8], [-6.2, -7.6]]) B.paint.lobe(rnd, x, 2.72 + (x + 7.4) * .15, z, .13, .1, .12, [0, 0, 1, 1], pick(['#8b867e', '#77726a']), 6, 4); bx(B.wood, -7.4, -5.2, 2.45, 2.58, -3.62, -3.5, { col: '#8d7a5e', k: 1.6, under: 1 }); }
  B.bits.quad([-7.05, .05, -3.585], [-5.55, .05, -3.585], [-5.55, 1.35, -3.585], [-7.05, 1.35, -3.585], L_.goal, '#ffffff');                                     // the goal somebody drew
  { const F = frame(1, 0, xi0, -3.45); fquad(B.wood, F, .42, FL, .03, .84, 2.05, [0, 0, .52, 1.28], '#7a5b3e', [.7, .7, .9, .9]); for (const u of [-.03, .87]) K.fbox(B.wood, F, u, FL, 0, .08, 2.1, .05, { col: '#6b543b', k: 1.6 }); K.fbox(B.wood, F, .42, FL + 2.05, 0, .98, .08, .05, { col: '#6b543b', k: 1.6, under: 1 }); K.fbox(B.paint, F, .74, FL + 1, .03, .03, .11, .05, { col: '#b99b58' }); }

  /* ---------- furniture ---------- */
  const props = {}, STL = '#b9bcbd', loc = (x, z, ry) => { const c = Math.cos(ry), s = Math.sin(ry); return (a, b) => [x + a * c + b * s, z - a * s + b * c]; };
  const part = (b, P, ry, a, y, d, w, h, l, o) => { const p = P(a, d); b.box(p[0], y, p[1], w, h, l, Object.assign({ ry, k: 1.6, under: 1, ao: .75 }, o)); };
  const chair = (x, z, ry, col) => { const P = loc(x, z, ry), y = height(x, z), o = { col }; for (const a of [-.17, .17]) { part(B.wood, P, ry, a, y, .16, .035, .43, .035, o); part(B.wood, P, ry, a, y, -.17, .035, .9, .035, o); part(B.wood, P, ry, a, y + .2, 0, .022, .022, .32, o); } part(B.atlas, P, ry, 0, y + .42, 0, .39, .035, .38, { r: A.wicker, col: '#e8d6b4' }); for (const h of [.6, .78]) part(B.wood, P, ry, 0, y + h, -.17, .34, .07, .02, o); part(B.wood, P, ry, 0, y + .24, .16, .33, .025, .025, o); blob(x, z, .34); post(x, z, .2, .88); };
  const table = (x, z, w, d, h, col, ry = 0) => { const P = loc(x, z, ry), y = height(x, z); for (const a of [-1, 1]) for (const b of [-1, 1]) part(B.wood, P, ry, a * (w / 2 - .05), y, b * (d / 2 - .05), .055, h - .03, .055, { col }); part(B.wood, P, ry, 0, y + h - .13, 0, w - .08, .1, d - .08, { col }); part(B.wood, P, ry, 0, y + h - .03, 0, w, .03, d, { col, ao: 1 }); blob(x, z, w * .68, d * .75, ry, .9); colliders.push({ type: 'box', x, z, hx: w / 2, hz: d / 2, rot: ry, h }); };
  const turn = (b, x, y, z, prof, n, col, o) => b.lathe(x, y, z, prof, n, col, o);
  const pan = (x, y, z, r, h, o = {}) => { turn(B.metal, x, y, z, [[.001, .002], [r * .94, 0], [r, .02], [r, h], [r * 1.05, h + .006], [r * .95, h], [r * .93, h * .3], [.001, h * .28]], 14, o.col || STL, { ao: .8 }); for (const s of [-1, 1]) if (!o.long) B.metal.rod([x + s * r, y + h * .78, z - .025], [x + s * (r + .03), y + h * .78, z + .025], .008, '#3a3634', { sides: 4 }); if (o.long) B.paint.rod([x + r, y + h * .8, z], [x + r + .19, y + h * .95, z + .05], .011, '#2f2a27', { sides: 5, cap: 1 }); if (o.lid) { turn(B.metal, x, y + h, z, [[r * 1.03, 0], [r * .96, .012], [r * .3, .035], [.014, .04], [.02, .06], [.001, .065]], 14, o.col || STL); } };
  const pot = (x, z, r, h, kind, big, y0) => { // clay pots, with whatever grows in them
    const y = y0 === undefined ? height(x, z) : y0, c = pick(['#b4694a', '#a85f42', '#c07a56', '#9a968c', '#5f7f94']); B.leaf.lathe(x, y, z, [[r * .7, 0], [r * .95, h * .75], [r * 1.12, h * .78], [r * 1.12, h], [r * .85, h], [r * .8, h * .85], [.001, h * .85]], 10, c, { rect: K.FOL.pot, ao: .6 });
    if (kind === 'fern') for (let i = 0; i < 9; i++) { const a = i * 2.4, q = r * 3.2, dx = Math.cos(a) * q, dz = Math.sin(a) * q, nx = -Math.sin(a) * r * 1.8, nz = Math.cos(a) * r * 1.8, T = big * R(.8, 1.15), s = R(.8, 1.1), b = B.leaf; b.quad([x - nx, y + h * .8, z - nz], [x + nx, y + h * .8, z + nz], [x + dx + nx, y + h + T, z + dz + nz], [x + dx - nx, y + h + T, z + dz - nz], K.FOL.fern[0], '#6b9152', [.45 * s, .45 * s, s, s], [Math.cos(a) * .5, .8, Math.sin(a) * .5]); const k = b.p.length / 3 - 4; b.i.push(k + 2, k + 1, k, k + 3, k + 2, k); }
    else B.leaf.leaves(rnd, x, y + h * 1.35, z, r * 1.3, r * 1.25, r * 1.3, 16, r * 1.7, K.FOL[kind], kind === 'ger' ? '#eeeee6' : '#66864d', '#ffffff', { lo: -.3, dark: .6 });
    if (y0 === undefined) { blob(x, z, r * 2.1); post(x, z, r * 1.1, h * 1.4); }
  };

  /* the kitchen, along the back wall of the front room */
  {
    const zb = zi0, y = FL + .9, F = frame(0, 1, 0, zb);
    bx(B.stone, -3.3, .04, y - .07, y, zb, -7.4, { col: '#d2cabb', k: 1.7, under: 1 }); for (const a of [-3.3, -1.9, -.08]) bx(B.wall, a, a + .12, FL, y - .07, zb, -7.44, { col: '#dcd3c0', k: 3.2, ao: .6 });
    curtain(frame(0, 1, 0, -7.52), -3.18, 1.28, FL + .05, y - .08, A.print, '#e9dfca'); curtain(frame(0, 1, 0, -7.52), -1.78, 1.7, FL + .05, y - .08, A.print, '#dfe3d2'); solid(-3.3, .72, zb, -7.38, .92);
    for (let i = 0; i < 5; i++) { const w = .86; fquad(B.atlas, F, -2.87 + i * w, y, .012, w, .44, [A.azul[0], A.azul[1], A.azul[2], (A.azul[1] + A.azul[3]) / 2], '#ffffff', [.72, .72, 1, 1]); }
    B.paint.quad([-1.52, y + .004, -7.5], [-.98, y + .004, -7.5], [-.98, y + .004, -7.88], [-1.52, y + .004, -7.88], [0, 0, 1, 1], '#57534d', [1.1, 1.1, .6, .6]); for (const [a, b, c, d] of [[-1.56, -.94, -7.5, -7.46], [-1.56, -.94, -7.92, -7.88], [-1.56, -1.52, -7.9, -7.48], [-.98, -.94, -7.9, -7.48]]) bx(B.stone, a, b, y, y + .035, c, d, { col: '#ddd6c8', k: 1.7 });
    B.metal.rod([-1.25, y + .3, zb], [-1.25, y + .3, zb + .16], .013, '#b7a06a', { sides: 6 }); B.metal.rod([-1.25, y + .3, zb + .16], [-1.25, y + .22, zb + .18], .012, '#b7a06a', { sides: 6, cap: 1 }); B.metal.rod([-1.3, y + .35, zb + .1], [-1.2, y + .35, zb + .1], .009, '#b7a06a');
    pan(-1.8, y, -7.62, .1, .1); for (let i = 0; i < 6; i++) B.paint.rod([-2.35 + i * .055, y + .13, -7.78], [-2.33 + i * .055, y + .15, -7.785], .11, i % 3 ? '#efece3' : '#c7d3da', { sides: 14, cap: 1 }); bx(B.wood, -2.42, -2.0, y, y + .03, -7.86, -7.68, { col: '#a78458', k: 1.6 }); // plates in the rack
    bx(B.wood, -3.15, -2.72, y, y + .025, -7.78, -7.5, { col: '#c29a6a', k: 1.6 }); B.paint.lobe(rnd, -2.98, y + .08, -7.64, .13, .06, .085, [0, 0, 1, 1], '#b07a3c', 9, 6); B.paint.lobe(rnd, -2.79, y + .065, -7.66, .06, .045, .075, [0, 0, 1, 1], '#c08a48', 8, 5); // bread
    for (let i = 0; i < 5; i++) B.paint.lobe(rnd, -.62 + i * .07 + R(-.01, .01), y + .05, -7.68 + (i % 2) * .08, .04, .038, .04, [0, 0, 1, 1], i % 2 ? '#c98f4a' : '#b9743c', 7, 5); // onions
    // the stove: gas, white enamel, chipped
    const sx0 = .1, sx1 = .66, ys = FL + .87; bx(B.paint, sx0, sx1, FL + .05, ys, zb + .03, -7.42, { col: '#e9e5da', ao: .7 }); fquad(B.atlas, frame(0, 1, sx0, -7.415), .28, FL + .06, 0, .55, .8, A.stove, '#ffffff', [.75, .75, 1, 1]); bx(B.paint, sx0 - .01, sx1 + .01, ys, ys + .03, zb + .02, -7.4, { col: '#f1eee4', under: 1 }); bx(B.paint, sx0, sx1, ys + .03, ys + .24, zb + .01, zb + .04, { col: '#e9e5da' });
    for (const a of [.24, .52]) for (const b of [-7.8, -7.56]) { turn(B.paint, a, ys + .03, b, [[.075, 0], [.07, .012], [.035, .014], [.03, .024], [.001, .024]], 10, '#2a2827', { ao: 1 }); for (const q of [0, 1.571]) B.paint.rod([a - Math.cos(q) * .1, ys + .052, b - Math.sin(q) * .1], [a + Math.cos(q) * .1, ys + .052, b + Math.sin(q) * .1], .006, '#1f1d1c', { sides: 3 }); }
    pan(.24, ys + .058, -7.78, .115, .17, { lid: 1 }); pan(.52, ys + .058, -7.56, .09, .07, { long: 1, col: '#8f8a86' }); turn(B.metal, .52, ys + .058, -7.8, [[.001, 0], [.085, 0], [.092, .03], [.075, .11], [.035, .135], [.012, .14], [.016, .165], [.001, .17]], 12, '#c4c6c6'); B.metal.rod([.6, ys + .1, -7.8], [.665, ys + .18, -7.78], .012, '#c4c6c6', { r1: .007 }); B.paint.rod([.46, ys + .2, -7.8], [.58, ys + .2, -7.8], .008, '#2b2725'); for (const q of [.46, .58]) B.paint.rod([q, ys + .2, -7.8], [q + (q < .5 ? .01 : -.01), ys + .13, -7.8], .005, '#2b2725'); // kettle
    turn(B.paint, .88, FL, -7.74, [[.13, 0], [.14, .03], [.14, .4], [.11, .47], [.05, .5], [.05, .56], [.001, .57]], 14, '#b9582b', { ao: .6 }); B.paint.rod([.88, FL + .56, -7.74], [.7, FL + .62, -7.85], .009, '#26231f'); B.paint.rod([.7, FL + .62, -7.85], [.66, FL + .4, -7.88], .009, '#26231f'); blob(.88, -7.74, .26); post(.88, -7.74, .15, .56);
    // shelves, tins, ladles
    bx(B.wood, -3.25, -1.92, FL + 1.55, FL + 1.58, zb, zb + .22, { col: '#9b7a50', k: 1.6, under: 1 }); for (const a of [-3.1, -2.1]) bx(B.wood, a, a + .03, FL + 1.4, FL + 1.55, zb, zb + .16, { col: '#86673f', k: 1.6 }); for (let i = 0; i < 7; i++) { const x = -3.14 + i * .115, h = [.17, .13, .2, .15, .2, .12, .16][i]; turn(B.atlas, x, FL + 1.58, zb + .11, [[.048, 0], [.048, h], [.001, h]], 10, '#ffffff', { rect: [A.tins[0] + i * .031, A.tins[1] + .064 * (i % 3), A.tins[0] + i * .031 + .026, A.tins[1] + .064 * (i % 3) + .056], ao: .9 }); }
    { const G2 = frame(0, 1, -2.32, zb + .02), y2 = FL + 1.58; bx(B.paint, -2.32, -1.96, y2, y2 + .2, zb + .02, zb + .17, { col: '#7d2f28', ao: .9 }); fquad(B.atlas, G2, .18, y2 + .005, .153, .35, .19, A.radio, '#ffffff'); B.metal.rod([-2.0, y2 + .2, zb + .06], [-1.88, y2 + .5, zb + .04], .004, STL, { sides: 3 }); }
    B.paint.rod([-.42, FL + 1.72, zb + .03], [.95, FL + 1.72, zb + .03], .009, '#4a4340'); for (let i = 0; i < 6; i++) { const x = -.3 + i * .22, l = [.3, .24, .33, .22, .28, .3][i]; B.metal.rod([x, FL + 1.72, zb + .045], [x, FL + 1.72 - l, zb + .045], .006, STL); if (i % 2) B.metal.rod([x, FL + 1.72 - l - .1, zb + .03], [x, FL + 1.72 - l - .1, zb + .06], .1 + (i % 3) * .015, i === 3 ? '#a9693e' : '#8f9193', { sides: 14, cap: 1 }); else turn(B.metal, x, FL + 1.68 - l, zb + .06, [[.001, 0], [.03, .01], [.042, .035], [.036, .035], [.001, .012]], 8, STL); }
    fquad(B.atlas, F, -.5, FL + 1.42, .01, .24, .3, A.cal, '#ffffff'); 
    // dresser with plates
    const w = '#7c5a3a', x0 = -4.92, x1 = -4.0; bx(B.wood, x0, x1, FL, FL + .86, zb, zb + .42, { col: w, k: 1.6, ao: .6 }); bx(B.wood, x0 - .02, x1 + .02, FL + .86, FL + .9, zb, zb + .45, { col: '#8b6845', k: 1.6, under: 1 }); for (const a of [x0, x1 - .03]) bx(B.wood, a, a + .03, FL + .9, FL + 1.86, zb, zb + .24, { col: w, k: 1.6 }); bx(B.wood, x0, x1, FL + .9, FL + 1.86, zb, zb + .02, { col: '#694a30', k: 1.6 }); for (const h of [1.2, 1.52, 1.84]) bx(B.wood, x0, x1, FL + h, FL + h + .025, zb, zb + .24, { col: '#8b6845', k: 1.6, under: 1 });
    for (const h of [1.225, 1.545]) for (let i = 0; i < 4; i++) B.paint.rod([x0 + .14 + i * .21, FL + h + .1, zb + .06], [x0 + .14 + i * .21, FL + h + .11, zb + .04], .1, ['#ece7da', '#bfcdd6', '#ece7da', '#d8c7a4'][(i + (h > 1.4 ? 1 : 0)) % 4], { sides: 14, cap: 1 }); for (let i = 0; i < 4; i++) turn(B.paint, x0 + .14 + i * .21, FL + .9, zb + .3, [[.028, 0], [.04, .07], [.034, .07], [.026, .02], [.001, .018]], 9, i % 2 ? '#d9e2e4' : '#e8dfc8'); for (const a of [-4.69, -4.23]) { bx(B.wood, a - .2, a + .2, FL + .1, FL + .8, zb + .42, zb + .435, { col: '#8b6845', k: 1.6 }); B.paint.rod([a + (a < -4.5 ? .15 : -.15), FL + .48, zb + .435], [a + (a < -4.5 ? .15 : -.15), FL + .48, zb + .46], .014, '#c0a062', { sides: 6, cap: 1 }); } solid(x0, x1, zb, zb + .44, 1.15); blob(-4.46, zb + .4, .7, .4);
  }
  { // the table under the window, laid for a big family
    const x = -3.5, z = -4.0, y = FL + .75; table(x, z, 1.35, .82, .75, '#7d5c3b'); const e = .012; B.atlas.quad([x - .7, y + e, z + .43], [x + .7, y + e, z + .43], [x + .7, y + e, z - .43], [x - .7, y + e, z - .43], A.oil, '#ffffff'); for (const s of [-1, 1]) { const q = [[x - s * .7, y - .2, z - s * .435], [x + s * -.7 * -1, y - .2, z - s * .435]]; B.atlas.quad([x + s * .7, y - .2, z - s * .432], [x - s * .7, y - .2, z - s * .432], [x - s * .7, y + e, z - s * .43], [x + s * .7, y + e, z - s * .43], [A.oil[0], A.oil[1], A.oil[2], A.oil[1] + .05], '#e9e4d8', [.7, .7, 1, 1]); B.atlas.quad([x + s * .702, y - .2, z + s * .43], [x + s * .702, y - .2, z - s * .43], [x + s * .7, y + e, z - s * .43], [x + s * .7, y + e, z + s * .43], [A.oil[0], A.oil[1], A.oil[2] - .09, A.oil[1] + .05], '#ded9cc', [.7, .7, 1, 1]); }
    turn(B.paint, x, y + e, z - .05, [[.07, 0], [.15, .05], [.17, .075], [.155, .072], [.08, .02], [.001, .018]], 14, '#c9b896'); for (let i = 0; i < 6; i++) { const a = -.7 + i * .28; let p = [x + Math.sin(a) * .03, y + .1, z - .05]; for (let q = 1; q <= 4; q++) { const n = [x + Math.sin(a) * (.03 + q * .038), y + .1 + .035 * q - .009 * q * q, z - .05 - Math.cos(a) * (q * .036)]; B.paint.rod(p, n, q < 4 ? .017 : .012, q === 4 ? '#6d5a2c' : '#d8b23e', { sides: 5 }); p = n; } } // bananas
    turn(B.paint, x + .4, y + e, z + .1, [[.05, 0], [.07, .06], [.045, .15], [.055, .19], [.046, .19], [.001, .1]], 12, '#8fa9b5'); for (const [a, b, c] of [[-.45, .2, '#ece7da'], [-.3, -.25, '#ece7da'], [.15, .26, '#d9c9a4'], [.28, -.26, '#ece7da']]) turn(B.paint, x + a, y + e, z + b, [[.05, 0], [.1, .012], [.115, .02], [.1, .016], [.001, .006]], 14, c); for (const [a, b] of [[-.55, .02], [.5, -.2], [-.12, .27]]) turn(B.paint, x + a, y + e, z + b, [[.028, 0], [.034, .085], [.03, .085], [.001, .01]], 9, '#c3d1cf');
    chair(x - .33, z - .62, .08, '#6f4f33'); chair(x + .36, z - .6, -.1, '#8a6a47'); chair(x + .92, z + .05, -1.62, '#75563a'); curtain(frame(0, -1, winM[1], zi1), -.12, .42, FL + .8, FL + 2.25, A.print, '#f1e8d6'); curtain(frame(0, -1, winM[1], zi1), .8, .42, FL + .8, FL + 2.25, A.print, '#f1e8d6'); B.paint.rod([-4.3, FL + 2.27, zi1 - .05], [-2.8, FL + 2.27, zi1 - .05], .012, '#5a4632');
  }
  { // television, coats, basket
    bx(B.wood, .6, pa - .01, FL + .08, FL + .5, -3.88, -3.24, { col: '#7a5839', k: 1.6, ao: .6, under: 1 }); for (const a of [.64, 1.04]) for (const b of [-3.84, -3.28]) bx(B.wood, a - .02, a + .02, FL, FL + .1, b - .02, b + .02, { col: '#5d432c', k: 1.6 }); bx(B.wood, .64, pa - .03, FL + .5, FL + .9, -3.84, -3.28, { col: '#6a4c31', k: 1.6 }); fquad(B.atlas, frame(-1, 0, .635, -3.84), .28, FL + .5, 0, .56, .4, A.tv, '#ffffff'); for (const s of [-1, 1]) B.metal.rod([.85, FL + .9, -3.56], [.85, FL + 1.25, -3.56 + s * .2], .004, STL, { sides: 3 }); solid(.58, pa, -3.9, -3.2, .95); blob(.8, -3.56, .4, .45);
    const F = frame(0, -1, pa, zi1); bx(B.wood, .02, .92, FL + 1.55, FL + 1.63, zi1 - .03, zi1, { col: '#80603f', k: 1.6, under: 1 }); for (const [u, r, c, w, h] of [[.36, L_.shirt, '#5f6f7d', .5, .66], [.76, L_.tee, '#8d4c3d', .4, .46]]) B.bits.quad(F.P(u - w / 2, FL + 1.6 - h, .06), F.P(u + w / 2, FL + 1.6 - h, .08), F.P(u + w / 2, FL + 1.6, .05), F.P(u - w / 2, FL + 1.6, .05), r, c, [.75, .75, 1, 1]);
    turn(B.atlas, .72, FL, -6.0, [[.17, 0], [.24, .24], [.25, .28], [.23, .28], [.2, .2], [.001, .19]], 14, '#f1e2c4', { rect: A.wicker, ao: .6 }); for (let i = 0; i < 9; i++) B.paint.lobe(rnd, .72 + Math.cos(i * 2.4) * .12 * (i ? 1 : 0), FL + .22, -6.0 + Math.sin(i * 2.4) * .12 * (i ? 1 : 0), .055, .045, .05, [0, 0, 1, 1], i % 3 ? '#a98a5c' : '#8d6f45', 7, 4); blob(.72, -6, .42); post(.72, -6, .25, .42);
    B.wood.rod([.2, FL + 2.62, zb0()], [.2, FL + 2.38, zb0()], .014, '#5b412a'); B.wood.rod([.12, FL + 2.54, zb0()], [.28, FL + 2.54, zb0()], .014, '#5b412a'); // a plain wooden cross
    const rug = (x0, x1, z0, z1, r, c) => { const y = FL + .012; B.atlas.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], r, c || '#ffffff'); }; rug(-1.35, -.4, -4.05, -3.4, A.rug, '#d8d0c4'); rug(2.75, 4.65, -5.75, -4.55, A.rug); 
  }
  function zb0() { return zi0 + .015; }

  /* the children's room: two bunk beds for four */
  const bunk = (x0, x1, z0, z1, head, q1, q2) => { // head: which end the pillows are at, along the long side
    const X = x1 - x0 > z1 - z0, c = '#80603e', o = { col: c, k: 1.6, under: 1, ao: .7 }; for (const x of [x0, x1 - .07]) for (const z of [z0, z1 - .07]) bx(B.wood, x, x + .07, FL, FL + 1.72, z, z + .07, o);
    for (const [y, q] of [[.34, q1], [1.18, q2]]) { const Y0 = FL + y; bx(B.wood, x0, x1, Y0, Y0 + .11, z0, z0 + .035, o); bx(B.wood, x0, x1, Y0, Y0 + .11, z1 - .035, z1, o); bx(B.wood, x0, x0 + .035, Y0, Y0 + .11, z0, z1, o); bx(B.wood, x1 - .035, x1, Y0, Y0 + .11, z0, z1, o); bx(B.wood, x0 + .03, x1 - .03, Y0 + .03, Y0 + .06, z0 + .03, z1 - .03, { col: '#6d5033', k: 1.6, under: 1 });
      bx(B.paint, x0 + .04, x1 - .04, Y0 + .06, Y0 + .2, z0 + .04, z1 - .04, { col: '#e7dfcc', ao: .8 }); const l = X ? x1 - x0 : z1 - z0, f = .36 / l, a = head > 0 ? f : 0, b = head > 0 ? 1 : 1 - f; X ? bx(B.atlas, lerp(x0, x1, a), lerp(x0, x1, b) - .03, Y0 + .1, Y0 + .225, z0 + .03, z1 - .025, { r: q, ao: .75 }) : bx(B.atlas, x0 + .025, x1 - .03, Y0 + .1, Y0 + .225, lerp(z0, z1, a), lerp(z0, z1, b) - .03, { r: q, ao: .75 });
      const pc = head > 0 ? .2 : l - .2; X ? B.paint.lobe(rnd, x0 + pc, Y0 + .25, (z0 + z1) / 2, .17, .07, (z1 - z0) * .4, [0, 0, 1, 1], '#efe9dc', 10, 6) : B.paint.lobe(rnd, (x0 + x1) / 2, Y0 + .25, z0 + pc, (x1 - x0) * .4, .07, .17, [0, 0, 1, 1], '#efe9dc', 10, 6); }
    for (const y of [1.5, 1.64]) X ? bx(B.wood, x0, x1, FL + y, FL + y + .06, z1 - .03, z1, o) : bx(B.wood, x0, x0 + .03, FL + y, FL + y + .06, z0, z1, o);
    const e = head > 0 ? 1 : 0, L = X ? [lerp(x0, x1, e ? .8 : .1), z1 + .04] : [x0 - .04, lerp(z0, z1, e ? .8 : .1)]; for (const s of [0, .3]) X ? B.wood.rod([L[0] + s, FL, L[1] + .1], [L[0] + s, FL + 1.55, L[1]], .02, c, { sides: 5 }) : B.wood.rod([L[0] - .1, FL, L[1] + s], [L[0], FL + 1.55, L[1] + s], .02, c, { sides: 5 }); for (let i = 1; i < 6; i++) { const t = i / 6; X ? B.wood.rod([L[0], FL + 1.55 * t, L[1] + .1 * (1 - t)], [L[0] + .3, FL + 1.55 * t, L[1] + .1 * (1 - t)], .014, c) : B.wood.rod([L[0] - .1 * (1 - t), FL + 1.55 * t, L[1]], [L[0] - .1 * (1 - t), FL + 1.55 * t, L[1] + .3], .014, c); }
    solid(x0, x1, z0, z1, 1.7); blob((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) * .72, (z1 - z0) * .75);
  };
  bunk(1.32, 3.24, zi0 + .02, zi0 + .86, 1, A.quilt, A.stripe); bunk(xi1 - .88, xi1 - .02, zi0 + .02, zi0 + 1.88, 1, A.stripe, A.quilt);
  { // chest, desk, wardrobe, toys
    const chest = (x0, x1, z0, z1, h, rows, c) => { bx(B.wood, x0, x1, FL + .04, FL + h, z0, z1, { col: c, k: 1.6, ao: .6 }); bx(B.wood, x0 - .02, x1 + .02, FL + h, FL + h + .03, z0, z1 + .02, { col: '#94714b', k: 1.6, under: 1 }); for (let i = 0; i < rows; i++) { const a = FL + .1 + i * (h - .12) / rows, q = (h - .12) / rows - .03; bx(B.wood, x0 + .03, x1 - .03, a, a + q, z1, z1 + .015, { col: '#8f6c46', k: 1.6 }); for (const s of [.28, .72]) B.paint.rod([lerp(x0, x1, s), a + q / 2, z1 + .01], [lerp(x0, x1, s), a + q / 2, z1 + .04], .015, '#c4a468', { sides: 6, cap: 1 }); } solid(x0, x1, z0, z1, h); blob((x0 + x1) / 2, (z0 + z1) / 2 + .05, (x1 - x0) * .75, (z1 - z0) * .9); };
    chest(3.52, 4.4, zi0, zi0 + .42, .82, 3, '#7b5a39'); const y = FL + .85; for (let i = 0; i < 6; i++) bx(B.atlas, 3.6 + i * .035, 3.6 + i * .035 + .03, y, y + [.2, .23, .19, .22, .2, .17][i], zi0 + .06, zi0 + .22, { r: [A.tins[0] + i * .031, A.tins[1], A.tins[0] + i * .031 + .026, A.tins[1] + .058] }); turn(B.paint, 4.2, y, zi0 + .2, [[.05, 0], [.06, .02], [.02, .05], [.055, .09], [.06, .13], [.001, .16]], 12, '#c2b28a');
    fquad(B.atlas, frame(0, 1, 3.96, zi0), 0, FL + 1.42, .012, .36, .36, A.saint, '#ffffff'); { const F = frame(1, 0, pb, -5.45); [[.62, 1.35, .3, A.draw1], [1.02, 1.42, .28, A.draw2], [1.42, 1.3, .3, A.draw1]].forEach(([u, h, w, r], i) => fquad(B.atlas, F, u, FL + h, .008 + i * .001, w, w, i === 2 ? [r[2], r[1], r[0], r[3]] : r, ['#ffffff', '#f3ead6', '#efe9d8'][i])); }
    table(4.78, -3.52, .95, .5, .62, '#8a6845'); bx(B.paint, 4.54, 4.82, FL + .625, FL + .635, -3.66, -3.46, { col: '#f1ecdc', ry: 0 }); bx(B.atlas, 4.9, 5.14, FL + .625, FL + .66, -3.62, -3.44, { r: A.stripe }); B.paint.rod([4.6, FL + .645, -3.42], [4.78, FL + .645, -3.4], .006, '#c0392b', { sides: 5 }); chair(4.7, -3.86, 3.0, '#a9824f');
    bx(B.wood, 5.42, xi1 - .01, FL + .05, FL + 1.85, zi1 - .5, zi1 - .01, { col: '#6e5034', k: 1.6, ao: .6 }); for (const [a, b] of [[5.44, 5.8], [5.82, xi1 - .03]]) bx(B.wood, a, b, FL + .12, FL + 1.78, zi1 - .515, zi1 - .5, { col: '#846242', k: 1.6 }); bx(B.wood, 5.48, xi1 - .08, FL + 1.85, FL + 2.08, zi1 - .42, zi1 - .06, { col: '#5a3d2a', k: 1.6 }); for (const a of [5.62, 5.95]) bx(B.paint, a, a + .03, FL + 1.85, FL + 2.085, zi1 - .425, zi1 - .055, { col: '#2f2620' }); solid(5.42, xi1, zi1 - .5, zi1, 1.85); blob(5.8, zi1 - .3, .55, .45); // wardrobe, with the family suitcase on top
    const lorry = (x, z, ry) => { const P = loc(x, z, ry), y = FL + .02; part(B.paint, P, ry, 0, y + .035, 0, .11, .025, .3, { col: '#a33a2e' }); part(B.paint, P, ry, 0, y + .06, -.1, .1, .08, .09, { col: '#c9963a' }); part(B.paint, P, ry, 0, y + .06, .05, .11, .05, .18, { col: '#3f6a8a' }); for (const a of [-.06, .06]) for (const b of [-.09, .09]) { const p = P(a - .01, b), q = P(a + .01, b); B.paint.rod([p[0], y + .03, p[1]], [q[0], y + .03, q[1]], .032, '#22201e', { sides: 10, cap: 1 }); } blob(x, z, .16, .22, ry); }; lorry(3.35, -5.2, .7);
    for (let i = 0; i < 7; i++) B.paint.lobe(rnd, 4.1 + R(-.2, .2), FL + .025, -5.1 + R(-.2, .2), .013, .013, .013, [0, 0, 1, 1], pick(['#3c6fa0', '#b5423a', '#4f8a5a', '#d2b04a']), 6, 4); B.paint.lobe(rnd, 2.3, FL + .11, zi0 + .55, .11, .11, .11, [0, 0, 1, 1], '#b9ac96', 10, 8); // marbles, and a ball made of old socks
    for (const [x, z, a] of [[1.6, zi0 + 1.1, .1], [1.74, zi0 + 1.1, .16], [2.0, zi0 + 1.08, -.1], [2.13, zi0 + 1.1, -.05]]) { const P = loc(x, z, a); part(B.paint, P, a, 0, FL + .005, 0, .075, .05, .2, { col: x < 1.9 ? '#3a2b22' : '#5c6d7c' }); part(B.paint, P, a, 0, FL + .05, -.05, .065, .035, .09, { col: x < 1.9 ? '#2c201a' : '#4b5a68' }); }
    { const F = frame(1, 0, pb, -3.3); for (const u of [.1, .34]) B.paint.rod(F.P(u, FL + 1.4, .0), F.P(u, FL + 1.42, .06), .01, '#3a3432'); part(B.atlas, loc(pb + .07, -3.52, 0), 0, 0, FL + 1.02, 0, .1, .32, .3, { r: A.wicker, col: '#8f6a4a' }); B.bits.quad(F.P(.28, FL + .7, .05), F.P(.6, FL + .7, .07), F.P(.6, FL + 1.42, .04), F.P(.28, FL + 1.42, .04), L_.tee, '#4f7a9a', [.8, .8, 1, 1]); }
    for (const [u, w] of [[-.14, .42], [.92, .42]]) curtain(frame(0, -1, winB[1], zi1), u, w, FL + .85, FL + 2.25, A.print, '#dfe6ea'); B.paint.rod([2.95, FL + 2.27, zi1 - .05], [4.65, FL + 2.27, zi1 - .05], .012, '#5a4632'); curtain(frame(1, 0, pb, doorB[1] + .5), .02, .34, FL + .06, FL + 2.38, A.print, '#d7c8b4'); B.paint.rod([pb + .05, FL + 2.42, doorB[0] - .15], [pb + .05, FL + 2.42, doorB[1] + .5], .012, '#5a4632');
  }

  /* ---------- family photographs: dark frames until the lead sets a picture ---------- */
  const PH = [[1.5, 1.38, .5, .66], [.82, 1.55, .5, .38], [.84, 1.1, .4, .32], [2.18, 1.6, .46, .36], [2.2, 1.08, .36, .44], [1.5, .8, .42, .3], [.36, 1.36, .3, .38], [2.62, 1.38, .28, .36]], pw = new THREE.Group(), pics = []; pw.name = 'photoWall'; pw.position.set(xi0, FL, -5.9);
  { const b = new Batch(), z = u => 1.5 - u, q = (x, y0, y1, u0, u1, c, s) => b.quad([x, y0, z(u0)], [x, y0, z(u1)], [x, y1, z(u1)], [x, y1, z(u0)], [0, 0, 1, 1], c, s);
    PH.forEach(([u, y, w, h], i) => { const f = .035, c = ['#3c2a1c', '#6a4c2e', '#2a2420', '#8b6b3c'][i % 4], W = w / 2 + f, Z = h / 2 + f; b.box(.014, y - Z, z(u), .028, Z * 2, W * 2, { col: c, ao: .85, under: 1 }); q(.0285, y - h / 2, y + h / 2, u - w / 2, u + w / 2, '#e6dcc6'); q(.0015, y - Z - .05, y + Z, u - W + .02, u + W + .035, '#8d8270'); b.rod([.012, y + Z, z(u)], [.004, y + Z + .07, z(u)], .003, '#2c2622', { sides: 3 });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w - .05, h - .05), new THREE.MeshLambertMaterial({ color: '#2b2622' })); m.name = 'photo' + i; m.position.set(.0305, y, z(u)); m.rotation.y = Math.PI / 2; m.userData.aspect = (w - .05) / (h - .05); pics.push(m); pw.add(m); });
    const m = b.mesh(M.paint, 'frames', true); pw.add(m); }
  props.photoWall = pw; group.add(pw);
  const setPhoto = (i, tex) => { const m = pics[i]; if (!m || !tex) return; const t = tex.clone(), im = tex.image, a = im && im.width ? im.width / im.height : 1, q = m.userData.aspect; if (a > q) { t.repeat.set(q / a, 1); t.offset.set((1 - q / a) / 2, 0); } else { t.repeat.set(1, a / q); t.offset.set(0, (1 - a / q) * .6); } t.needsUpdate = true; if (m.material.map) m.material.map.dispose(); m.material.map = t; m.material.color.set('#ffffff'); m.material.needsUpdate = true; };

  /* ---------- the yard ---------- */
  const lowWall = (ax, c, a, b, t, h, below, o = {}) => { // whitewashed on both sides, uneven stone on top
    const X = ax === 'x', L = b - a; for (const s of [1, -1]) { const d = s > 0 ? below[0] : below[1], F = X ? frame(0, s, s > 0 ? a : b, c + s * t / 2) : frame(s, 0, c + s * t / 2, s > 0 ? b : a); face(B.wall, F, L, d, h, [], { base: d > -.2 ? 0 : -.35, foot: .66, eave: .97, cor: .85, col: o.col || '#efe6d3', bands: [], uo: (o.uo || 0) + (s > 0 ? 0 : 2) }); }
    for (const e of [a, b]) X ? B.wall.quad([e, -.4, c - (e === a ? -t / 2 : t / 2) * -1], [e, -.4, c + (e === a ? t / 2 : -t / 2)], [e, h, c + (e === a ? t / 2 : -t / 2)], [e, h, c - (e === a ? t / 2 : -t / 2)], [0, 0, .04, .4], '#e4dac6') : 0;
    const n = Math.max(1, Math.round(L / .8)); for (let i = 0; i < n; i++) { const p = lerp(a, b, i / n), q = lerp(a, b, (i + 1) / n), k = R(.82, 1.05), cc = C('#b7b0a4').clone().multiplyScalar(k), y = h + R(-.012, .012); X ? bx(B.stone, p, q, y, y + .075, c - t / 2 - .035, c + t / 2 + .035, { col: cc, k: 1.7, under: 1 }) : bx(B.stone, c - t / 2 - .035, c + t / 2 + .035, y, y + .075, p, q, { col: cc, k: 1.7, under: 1 }); }
    X ? solid(a, b, c - t / 2, c + t / 2, 1.2) : solid(c - t / 2, c + t / 2, a, b, 1.2); X ? keepIn(a, b, c - t / 2, c + t / 2) : keepIn(c - t / 2, c + t / 2, a, b);
  };
  const stoneWall = (ax, c, a, b, t, lo, hi, o = {}) => { // dry basalt; lo and hi may follow the slope
    const X = ax === 'x', n = Math.max(1, Math.ceil((b - a) / 1.6)); for (let i = 0; i < n; i++) { const p = lerp(a, b, i / n), q = lerp(a, b, (i + 1) / n), m = (p + q) / 2, y0 = lo.call ? lo(m) : lo, y1 = hi.call ? hi(m) : hi, col = C(o.col || '#a39c93').clone().multiplyScalar(R(.88, 1.08)); X ? bx(B.stone, p, q, y0, y1, c - t / 2, c + t / 2, { col, k: 2, ao: .55 }) : bx(B.stone, c - t / 2, c + t / 2, y0, y1, p, q, { col, k: 2, ao: .55 }); if (o.cap !== 0) X ? bx(B.stone, p - .01, q + .01, y1, y1 + .1, c - t / 2 - .05, c + t / 2 + .05, { col: '#b5aea2', k: 1.7, under: 1 }) : bx(B.stone, c - t / 2 - .05, c + t / 2 + .05, y1, y1 + .1, p - .01, q + .01, { col: '#b5aea2', k: 1.7, under: 1 }); }
  };
  const creeper = (x0, z0, x1, z1, nx, nz, yb, yt, n, rects, a, b, size = .5) => { for (let i = 0; i < n; i++) { const t = rnd(), k = Math.sin(t * 3.14 + .2) * .6 + .4, x = lerp(x0, x1, t), z = lerp(z0, z1, t), y = lerp(yt, lerp(yt, yb, k), Math.pow(rnd(), 1.3)); B.leaf.leaves(rnd, x + nx * .1, y, z + nz * .1, .2 + Math.abs(nz) * .2, .22, .2 + Math.abs(nx) * .2, 3, size, rects, a, b, { lo: -.4, dark: .6 }); } };
  lowWall('z', Y.x0 - .02, -3.6, GATE[0], .24, 1.05, [-.05, -1], { uo: 1 }); lowWall('z', Y.x0 - .02, GATE[1], Y.z1, .24, 1.05, [-.05, -1.6], { uo: 3 }); lowWall('x', Y.z1 + .1, Y.x0, Y.x1, .24, .66, [-.6, -.05], { uo: 0 });
  stoneWall('x', -3.1, H.x1, Y.x1 + .3, .35, -.1, 2.3); solid(H.x1, Y.x1, -3.3, -2.92, 2.4); stoneWall('z', Y.x1 + .12, -2.9, Y.z1 + .2, .35, -.1, 1.9); solid(Y.x1 - .04, Y.x1 + .3, -3, Y.z1, 2); keepIn(Y.x1 - .04, Y.x1 + .3, -3, Y.z1);
  for (const z of [GATE[0] - .16, GATE[1] + .16]) { bx(B.wall, Y.x0 - .22, Y.x0 + .18, -.5, 1.85, z - .2, z + .2, { col: '#f0e7d5', k: 3.2, ao: .55 }); bx(B.stone, Y.x0 - .28, Y.x0 + .24, 1.85, 1.95, z - .26, z + .26, { col: '#bdb6a9', k: 1.7, under: 1 }); solid(Y.x0 - .22, Y.x0 + .18, z - .2, z + .2, 1.95, { noCam: true }); blob(Y.x0, z, .42); }
  props.gate = new THREE.Group(); props.gate.name = 'gate'; { const b = new Batch(), w = GATE[1] - GATE[0] - .1; for (let i = 0; i < 9; i++) { const h = 1.05 + .1 * Math.sin(i / 8 * 3.14); b.box(0, .08, -.09 - i * (w - .1) / 8.4, .022, h, .085, { col: C(GRN).clone().multiplyScalar(R(.75, 1.1)), k: 1.6, under: 1 }); } for (const y of [.25, .95]) b.box(.028, y, -w / 2, .035, .09, w - .06, { col: '#35604a', k: 1.6, under: 1 }); const m = b.mesh(M.wood, 'gateLeaf', true); m.castShadow = true; props.gate.add(m); } props.gate.position.set(Y.x0, 0, GATE[1] - .05); props.gate.rotation.y = -1.75; props.gate.userData = { open: -1.75, closed: 0 }; group.add(props.gate);
  creeper(Y.x0 - .02, 2.9, Y.x0 - .02, 5.2, .6, 0, .35, 1.5, 34, K.FOL.boug, '#c9b3bd', '#eed3e0', .42); creeper(Y.x0 - .02, 2.8, Y.x0 - .02, 5.4, .3, 0, .3, 1.4, 22, K.FOL.leaf, '#4f7040', '#7c9b55', .4); creeper(Y.x0 - .05, 3, Y.x0 - .05, 5, -.8, 0, .1, 1.5, 30, K.FOL.boug, '#c9b3bd', '#eed3e0', .42); creeper(Y.x1 - .1, -1.6, Y.x1 - .1, 6.4, -.6, 0, .3, 2.1, 70, K.FOL.leaf, '#5c7d43', '#84a45c', .42); creeper(7, -2.86, 10.6, -2.86, 0, .8, .5, 2.4, 30, K.FOL.leaf, '#4f7040', '#7c9b55', .4);

  props.door = new THREE.Group(); props.door.name = 'door'; { const b = new Batch(), w = doorF[1] - doorF[0] - .03, h = 2.36; b.box(w / 2, 0, 0, w, h, .045, { r: [0, 0, .7, 1.45], col: GRN, under: 1, ao: .7 }); for (const y of [.25, 1.15, 2.0]) b.box(w / 2, y, .03, w - .06, .11, .02, { col: '#35604a', k: 1.6, under: 1 }); b.rod([w - .09, 1.08, .03], [w - .09, 1.08, .075], .02, '#c2a05c', { sides: 7, cap: 1, rect: [.02, .02, .06, .06] }); const m = b.mesh(M.wood, 'doorLeaf', true); m.castShadow = true; props.door.add(m); } props.door.position.set(doorF[0] + .015, FL + .015, H.z1 - .225); props.door.rotation.y = 2.98; props.door.userData = { open: 2.98, closed: 0 }; group.add(props.door);
  solid(doorF[0] - 1.35, doorF[0] - .02, zi1 - .22, zi1, 2.3, { noCam: true });

  { // the wash tank: cement, a ribbed slope to scrub on, a tap on the wall
    const x0 = 1.15, x1 = 2.55, z0 = H.z1, z1 = -2.36, h = .8, o = { col: '#b9b3a6', k: 1.7, ao: .55 }; bx(B.stone, x0, x1, 0, h, z1 - .09, z1, o); bx(B.stone, x0, x1, 0, h, z0, z0 + .07, o); bx(B.stone, x0, x0 + .09, 0, h, z0, z1, o); bx(B.stone, x1 - .09, x1, 0, h, z0, z1, o); bx(B.stone, 1.72, 1.8, 0, h - .04, z0, z1, o);
    const wt = B.paint; wt.quad([1.8, .66, z1 - .09], [x1 - .09, .66, z1 - .09], [x1 - .09, .66, z0 + .07], [1.8, .66, z0 + .07], [0, 0, 1, 1], '#3e5a58', [1.1, 1.1, .5, .5]); for (let i = 0; i < 9; i++) { const a = x0 + .09 + i * .06, y = .74 - i * .035; B.stone.quad([a, y, z1 - .09], [a + .045, y + .008, z1 - .09], [a + .045, y + .008, z0 + .07], [a, y, z0 + .07], [0, 0, .05, .3], '#c6c0b3'); B.stone.quad([a + .045, y + .008, z1 - .09], [a + .06, y - .035, z1 - .09], [a + .06, y - .035, z0 + .07], [a + .045, y + .008, z0 + .07], [0, 0, .02, .3], '#837d72'); }
    B.metal.rod([2.15, 0, z0 + .03], [2.15, 1.12, z0 + .03], .014, '#8f9192', { sides: 6 }); B.metal.rod([2.15, 1.12, z0 + .03], [2.15, 1.1, z0 + .2], .014, '#b59c62', { sides: 6 }); B.metal.rod([2.15, 1.1, z0 + .2], [2.15, 1.02, z0 + .21], .012, '#b59c62', { sides: 6 }); B.metal.rod([2.1, 1.17, z0 + .1], [2.2, 1.17, z0 + .1], .009, '#b59c62'); bx(B.paint, 1.24, 1.36, .75, .79, -2.8, -2.72, { col: '#d9c98a' }); solid(x0, x1, z0, z1 + .02, .82); blob(1.85, z1, .95, .35);
    B.atlas.box(1.74, .8, z1 - .03, .3, .03, .22, { r: A.stripe, ry: .2 });
  }
  const bucket = (x, z, r, h, col, b = B.paint, water) => { const y = height(x, z); turn(b, x, y, z, [[r * .72, 0], [r * .98, h * .94], [r * 1.05, h * .95], [r * 1.05, h], [r * .95, h], [r * .74, h * .2], [.001, h * .18]], 14, col, { ao: .65 }); if (water) turn(B.paint, x, y + h * .7, z, [[r * .86, 0], [.001, .001]], 12, '#4e6a68'); let p = null; for (let i = 0; i <= 6; i++) { const a = i / 6 * 3.1416, q = [x + Math.cos(a) * r, y + h * .92 - Math.sin(a) * r * .15, z + Math.sin(a) * r * .95]; if (p) b.rod(p, q, .006, '#6f6f6c', { sides: 3 }); p = q; } blob(x, z, r * 2); post(x, z, r, h); };
  bucket(2.95, -2.45, .15, .28, '#a9acad', B.metal, 1); bucket(5.55, -2.45, .15, .27, '#3b6f9f'); bucket(-3.3, 5.75, .17, .3, '#a83f34'); bucket(7.1, -2.2, .14, .26, '#a4a7a7', B.metal);
  { // a bench under the window, flower pots, logs
    bx(B.wood, -4.25, -2.75, .4, .45, -2.78, -2.44, { col: '#9a7a52', k: 1.6, under: 1 }); for (const a of [-4.1, -2.95]) bx(B.wood, a, a + .06, 0, .4, -2.76, -2.46, { col: '#7b5f3f', k: 1.6 }); solid(-4.25, -2.75, -2.8, -2.43, .46); blob(-3.5, -2.58, 1, .36); pot(-4.02, -2.62, .1, .17, 'ger', 0, .45); pot(-3.7, -2.6, .085, .15, 'leaf', 0, .45); pot(-3.02, -2.62, .1, .18, 'ger', 0, .45);
    pot(-2.25, -2.7, .17, .3, 'fern', .5); pot(.52, -2.72, .15, .26, 'ger'); pot(.86, -2.55, .11, .19, 'leaf'); pot(-7.05, -3.2, .19, .32, 'fern', .6); pot(-6.95, 6.95, .2, .34, 'ger'); for (const [x, k] of [[-5.9, 'ger'], [-2.2, 'leaf'], [1.4, 'ger'], [4.6, 'leaf']]) pot(x, Y.z1 + .1, .1, .17, k, 0, .73);
    for (let i = 0; i < 17; i++) { const r = Math.floor(i / 6), y = .07 + r * .115, x = 5.42 + (i % 6) * .135 + (r & 1 ? .06 : 0) + .28; B.wood.rod([x, y, -2.97], [x + R(-.02, .02), y, -2.62 + R(-.03, .03)], .058, pick(['#8a6b4a', '#7a5d40', '#9b7a55']), { sides: 7, cap: 1, rect: [.02, 0, .08, .25] }); } solid(5.65, 6.4, -3, -2.58, .4); blob(6, -2.75, .6, .35);
    B.join; const tyre = (x, z) => { const n = 18, m = 7, k = B.paint.p.length / 3, c0 = C('#2c2b2a'); for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const a = i / n * 6.2832, q = j / m * 6.2832, rr = .24 + .075 * Math.cos(q), nx = Math.cos(a) * Math.cos(q), ny = Math.sin(a) * Math.cos(q), nz = Math.sin(q); B.paint.v(x + Math.cos(a) * rr, .315 + Math.sin(a) * rr, z + .065 * Math.sin(q) + Math.sin(a) * .06, nx, ny, nz, 0, 0, c0, .7 + .4 * (ny * .5 + .5)); } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = k + i * (m + 1) + j, b = a + m + 1; B.paint.i.push(a, b, b + 1, a, b + 1, a + 1); } blob(x, z - .03, .36, .16); solid(x - .3, x + .3, z - .12, z + .12, .6); }; tyre(1.9, 7.12);
    const cr = (x, z, ry) => { const P = loc(x, z, ry); for (const [a, d, w, l] of [[0, .18, .52, .02], [0, -.18, .52, .02], [.25, 0, .02, .36], [-.25, 0, .02, .36]]) part(B.atlas, P, ry, a, 0, d, w, .3, l, { r: A.slat, col: '#d9c09a' }); part(B.wood, P, ry, 0, .02, 0, .5, .02, .36, { col: '#8a6b47' }); blob(x, z, .44, .32, ry); colliders.push({ type: 'box', x, z, hx: .27, hz: .2, rot: ry, h: .42 }); }; cr(4.35, 6.75, .12); cr(5.0, 6.8, -.2); for (let i = 0; i < 9; i++) B.paint.lobe(rnd, 4.35 + R(-.18, .18), .25 + (i > 5 ? .05 : 0), 6.75 + R(-.11, .11), .05, .045, .05, [0, 0, 1, 1], i % 3 ? '#c9772e' : '#d8973a', 7, 5); // a crate of oranges
  }

  /* ---------- washing on the line, moved by the wind ---------- */
  const P1 = [-7.02, 2.28, 3.35], P2 = [-2.75, 2.24, 7.02]; for (const p of [P1, P2]) { B.wood.rod([p[0], 0, p[2]], [p[0], p[1] + .12, p[2]], .045, '#8c7354', { sides: 7, cap: 1, rect: [0, 0, .1, 1.4] }); blob(p[0], p[2], .2); post(p[0], p[2], .07, 2.3); }
  const cloth = new Batch(), sag = t => -.16 * 4 * t * (1 - t), on = t => [lerp(P1[0], P2[0], t), lerp(P1[1], P2[1], t) + sag(t), lerp(P1[2], P2[2], t)], LL = Math.hypot(P2[0] - P1[0], P2[2] - P1[2]), ux = (P2[0] - P1[0]) / LL, uz = (P2[2] - P1[2]) / LL; { let p = P1; for (let i = 1; i <= 12; i++) { const q = on(i / 12); B.paint.rod(p, q, .006, '#d9d4c4', { sides: 3 }); p = q; } }
  let wt = .09; for (const [r, w, h, c] of [[L_.sheet, .95, 1.1, '#f3f0e6'], [L_.tee, .42, .46, '#c5483a'], [L_.trou, .42, .72, '#4d6077'], [L_.dress, .5, .68, '#e0b250'], [L_.tee, .38, .42, '#f1eee4'], [L_.shirt, .56, .66, '#8fb0c4'], [L_.trou, .34, .5, '#7a6a52'], [L_.sheet, .5, .62, '#a9c3b0']]) {
    const k = cloth.p.length / 3, n = 4, cc = C(c); for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const t = wt + w / LL * i / n, p = on(t); cloth.v(p[0], p[1] - .015 - h * j / n - (j ? 0 : .02 * Math.sin(i / n * 3.14)), p[2], uz, 0, -ux, lerp(r[0], r[2], i / n), lerp(r[3], r[1], j / n), cc, 1 - .1 * (i % 2)); } for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = k + j * (n + 1) + i, b = a + n + 1; cloth.i.push(a, b, b + 1, a, b + 1, a + 1); }
    for (const e of [.08, .92]) { const p = on(wt + w / LL * e); B.wood.box(p[0], p[1] - .05, p[2], .014, .075, .018, { col: '#c9a877', k: 1.6 }); } wt += (w + .1) / LL; }
  const wash = cloth.mesh(M.bits, 'washing', true); wash.castShadow = true; wash.frustumCulled = false; group.add(wash); const wp = wash.geometry.attributes.position; wp.setUsage(THREE.DynamicDrawUsage); const wBase = wp.array.slice(), wTop = new Float32Array(wp.count); for (let i = 0; i < wp.count; i++) { const o = i % 25, k = i - o + o % 5; wTop[i] = wBase[k * 3 + 1] - wBase[i * 3 + 1]; }
  turn(B.atlas, -4.75, 0, 6.35, [[.2, 0], [.27, .22], [.28, .25], [.25, .25], [.2, .15], [.001, .14]], 14, '#f1e2c4', { rect: A.wicker, ao: .6 }); B.paint.lobe(rnd, -4.75, .24, 6.35, .2, .1, .18, [0, 0, 1, 1], '#eae6dc', 9, 5); blob(-4.75, 6.35, .5); post(-4.75, 6.35, .28, .42);

  /* ---------- vegetables, hens, a cat ---------- */
  const VX = Y.veg + .1; B.soil.field(VX - .18, Y.x1, -2.92, Y.z1, 40, 34, (x, z) => .1 * sm(VX - .2, VX + .2, x) + (x > VX + .3 && z > -1.6 && z < 6.9 ? .055 * Math.cos((x - 6.75) / .72 * 6.2832) : 0), 4, '#86694c', (x, z) => .85 + .2 * Math.cos((x - 6.75) / .72 * 6.2832) - .35 * sm(-2.5, -2.9, z) - .3 * sm(7, 7.4, z) - .25 * sm(10.6, 11, x)); bx(B.stone, VX - .22, VX - .1, -.05, .13, -2.5, Y.z1, { col: '#a59d92', k: 1.7 });
  const cards = (b, x, y, z, n, r, size, rect, ca, cb, lean, o = {}) => { for (let i = 0; i < n; i++) { const a = i * 2.4 + rnd(), c = Math.cos(a), s = Math.sin(a), w = size * R(.75, 1.15) / 2, h = size * R(.8, 1.15), l = lean * R(.7, 1.3), up = Math.cos(l) * h, out = Math.sin(l) * h, k = C(ca).clone().lerp(C(cb), rnd()), t = R(.85, 1.1), y0 = y + (o.climb || 0) * i / n; b.quad([x + c * r + s * w, y0, z + s * r - c * w], [x + c * r - s * w, y0, z + s * r + c * w], [x + c * (r + out) - s * w, y0 + up, z + s * (r + out) + c * w], [x + c * (r + out) + s * w, y0 + up, z + s * (r + out) - c * w], rect, k, [.5 * t, .5 * t, t, t], [c * .45, .85, s * .45]); } };
  for (let i = 0; i < 11; i++) for (const x of [10.35, 9.63]) { const z = -1.5 + i * .8 + R(-.08, .08), h = R(.35, .8), X = x + R(-.05, .05); B.paint.rod([X, .08, z], [X + R(-.04, .04), .1 + h, z], .024, '#a7ab84', { sides: 5, r1: .017 }); cards(B.bits, X, .06 + h * .75, z, 9, .02, .42, L_.kale, '#5f8a6a', '#86a868', 1.15, { climb: h * .35 }); blob(X, z, .3); }
  for (let i = 0; i < 12; i++) { const z = -1.4 + i * .72, x = 8.91 + R(-.05, .05); cards(B.bits, x, .1, z, 5, .02, .3, L_.cabb, '#7fa07c', '#a6bd8a', 1.1); B.leaf.lobe(rnd, x, .2, z, .11, .1, .11, K.FOL.dense, '#a9c48c', 8, 5); blob(x, z, .3); } for (let i = 0; i < 46; i++) { const z = R(-1.5, 6.8), x = 8.19 + R(-.24, .24), s = R(.32, .5); const y = R(.1, .2); B.bits.quad([x - s / 2, y, z + s / 2], [x + s / 2, y + R(-.04, .04), z + s / 2], [x + s / 2, y + R(0, .1), z - s / 2], [x - s / 2, y + R(-.04, .04), z - s / 2], L_.pot, pick(['#6b8f4c', '#7fa257', '#5b7f45']), null, [0, 1, 0]); }
  for (let i = 0; i < 9; i++) { const z = -1.2 + i * .95, x = 7.47; for (const s of [-1, 1]) B.wood.rod([x + s * .24, .05, z], [x - s * .05, 1.62, z + .02], .013, '#b79a68', { sides: 4 }); for (let q = 0; q < 6; q++) { const y = .2 + q * .24, e = .22 * (1 - q / 7); cards(B.bits, x, y, z, 2, e * .5, .42, L_.bean, '#5d8a45', '#86ac58', .7); } if (i < 8) B.wood.rod([x, 1.55, z], [x, 1.56, z + .95], .012, '#b79a68', { sides: 4 }); blob(x, z, .35); } for (let i = 0; i < 26; i++) cards(B.bits, 6.72 + R(-.12, .12), .08, R(-1.5, 6.8), 1, .02, R(.16, .3), L_.weed, '#7d9a55', '#a6b56a', .5);
  for (const [x, z] of [[-7.2, -1.2], [-7.22, 6.2], [-6.4, 7.25], [-.8, 7.28], [3.0, 7.26], [5.85, 1.6], [5.9, 4.9], [-5.1, -3.45], [6, 6.9], [10.7, -2.7]]) cards(B.bits, x, height(x, z) - .01, z, 4, .03, R(.2, .34), L_.weed, '#6f9048', '#a3b265', .45);
  { // hen house: planks and wire
    const x0 = 8.9, x1 = 10.6, z0 = -2.85, z1 = -2.0, y = .1, o = { col: '#8b7354', k: 1.6, under: 1 }; for (const a of [x0, x1 - .05]) for (const b of [z0, z1 - .05]) bx(B.wood, a, a + .05, y, y + .85, b, b + .05, o); bx(B.wood, x0, x0 + .7, y + .1, y + .8, z0, z1, { col: '#97805e', k: 1.6 }); bx(B.paint, x0 + .2, x0 + .45, y + .14, y + .42, z1, z1 + .006, { col: '#241d17' }); bx(B.wood, x0, x1, y + .8, y + .85, z1 - .04, z1, o); B.bits.quad([x0 + .7, y, z1], [x1, y, z1], [x1, y + .85, z1], [x0 + .7, y + .85, z1], [L_.wire[0], L_.wire[1], L_.wire[2], L_.wire[3]], '#ffffff'); B.tin.quad([x0 - .12, y + .86, z1 + .15], [x1 + .12, y + .86, z1 + .15], [x1 + .12, y + 1.08, z0], [x0 - .12, y + 1.08, z0], [0, 0, 1.2, .7], '#ffffff'); solid(x0, x1, z0, z1, 1); blob(9.75, -2.35, 1.2, .65); }
  const hen = (body, dark, x, z, ph) => { const b = new Batch(), r = [0, 0, 1, 1]; b.lobe(rnd, 0, .235, .01, .095, .1, .15, r, body, 10, 7); b.lobe(rnd, 0, .29, .12, .05, .085, .08, r, dark, 7, 5); b.quad([-.012, .27, .1], [.012, .27, .1], [.03, .44, .23], [-.03, .44, .23], r, dark); b.quad([.012, .27, .1], [-.012, .27, .1], [-.03, .44, .23], [.03, .44, .23], r, dark); b.rod([0, .27, -.09], [0, .4, -.15], .055, body, { sides: 7, r1: .03 }); b.lobe(rnd, 0, .425, -.165, .034, .036, .042, r, body, 8, 5); b.rod([0, .42, -.195], [0, .408, -.235], .013, '#c9963f', { sides: 4, r1: .002 }); for (let i = 0; i < 3; i++) b.lobe(rnd, 0, .465 - i * .006, -.18 + i * .02, .008, .017, .013, r, '#c23b2e', 5, 3); b.lobe(rnd, 0, .385, -.195, .008, .018, .01, r, '#c23b2e', 5, 3); for (const s of [-1, 1]) { b.lobe(rnd, s * .085, .24, .03, .025, .07, .11, r, dark, 7, 5); b.rod([s * .04, .15, .01], [s * .04, .01, -.005], .008, '#c9963f', { sides: 4 }); b.box(s * .04, .002, -.02, .035, .008, .055, { col: '#c9963f' }); }
    const m = b.mesh(M.paint, 'hen', false); m.castShadow = true; m.matrixAutoUpdate = true; m.rotation.order = 'YXZ'; group.add(m); return { m, x, z, ph }; };
  const hens = [hen('#8e4e28', '#5a2f1b', 5.0, 3.6, 0), hen('#e7dfce', '#cfc4ad', 4.3, 4.6, 2.1), hen('#3c322c', '#241f1c', 6.9, -.6, 4.2)];
  { const r = [0, 0, 1, 1], c = '#c98a48', y = .74, x = 3.25, z = Y.z1 + .1, b = B.paint; b.lobe(rnd, x, y + .075, z, .19, .085, .115, r, c, 11, 7); b.lobe(rnd, x - .16, y + .1, z - .05, .062, .055, .06, r, '#d59a58', 9, 6); for (const s of [-1, 1]) b.rod([x - .165 + s * .03, y + .14, z - .05], [x - .17 + s * .038, y + .185, z - .05], .02, c, { sides: 4, r1: .002 }); let p = [x + .17, y + .04, z]; for (let i = 1; i <= 6; i++) { const a = i / 6 * 2.4, q = [x + .17 * Math.cos(a) + .02, y + .03, z - .13 * Math.sin(a)]; b.rod(p, q, .02, i > 4 ? '#8f5c2c' : c, { sides: 5 }); p = q; } } // a ginger cat asleep on the wall

  /* ---------- broom and ball ---------- */
  props.broom = new THREE.Group(); props.broom.name = 'broom'; { const b = new Batch(), r = [0, 0, 1, 1]; b.rod([0, .3, 0], [0, 1.42, 0], .014, '#b58e58', { sides: 7, cap: 1, r1: .012 }); b.lathe(0, 0, 0, [[.11, 0], [.12, .02], [.085, .2], [.045, .34], [.02, .4], [.001, .41]], 12, '#b89150', { ao: .75 }); for (let i = 0; i < 26; i++) { const a = i * 2.4, q = .055 + .06 * (i % 3) / 2; b.rod([Math.cos(a) * .035, .3, Math.sin(a) * .035], [Math.cos(a) * (q + .035), R(-.005, .03), Math.sin(a) * (q + .035)], .007, pick(['#c9a25c', '#a37d42', '#8d6a36']), { sides: 3 }); } for (const y of [.25, .3]) b.rod([0, y, 0], [0, y + .014, 0], .062 - (y - .25) * .25, '#7c3a2c', { sides: 12, cap: 1 }); const m = b.mesh(M.paint, 'broomMesh', true); m.castShadow = true; props.broom.add(m); void r; }
  props.broom.position.set(4.95, .005, -2.66); props.broom.rotation.set(-.19, 0, .05); props.broom.userData = { rest: { x: 4.95, y: .005, z: -2.66, rx: -.19, rz: .05 } }; group.add(props.broom); blob(4.95, -2.66, .28);
  props.ball = new THREE.Group(); props.ball.name = 'ball'; { const b = new Batch(), n = 22, m = 14, cs = [C('#b9ab92'), C('#8e3a2c')]; const k = 0; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, q = (j / m - .5) * 3.1416, w = Math.cos(q), y = Math.sin(q); b.v(Math.cos(a) * w * .11, y * .11, -Math.sin(a) * w * .11, Math.cos(a) * w, y, -Math.sin(a) * w, 0, 0, cs[(Math.floor(i / n * 6) + (Math.abs(y) > .72 ? 1 : 0)) & 1], .85 + .15 * Math.sin(i * 1.7 + j * 2.3)); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = k + j * (n + 1) + i, c = a + n + 1; b.i.push(a, a + 1, c + 1, a, c + 1, c); } const q = b.mesh(M.paint, 'ballMesh', true); q.castShadow = true; props.ball.add(q); } props.ball.position.set(3.3, .11, 6.5); props.ball.rotation.set(.5, .3, .2); group.add(props.ball);

  const sweepSpots = [[-2.7, -1.5], [.7, -1.5], [2.7, -.9], [4.7, .5], [4.2, 2.6], [1.0, 1.4], [.9, 4.5], [-1.8, 5.2], [-3.3, 1.2], [-5.6, .3]].map(([x, z]) => ({ x, z })), piles = K.piles(sweepSpots, height); group.add(piles.mesh);
  for (let i = 0; i < 70; i++) { const x = R(-7.1, 5.8), z = Math.pow(rnd(), .6) * 9.6 - 2.5, s = R(.03, .055), a = rnd() * 6.28, c = Math.cos(a) * s, e = Math.sin(a) * s; if (x > -2.1 && x < .4 && z < -2.4) continue; B.bits.quad([x - c + e, .012, z - e - c], [x + c + e, .02, z + e - c], [x + c - e, .014, z + e + c], [x - c - e, .012, z - e + c], [.52, .555, .55, .575], pick(['#8a6a35', '#a5803c', '#6f5a2c']), null, [0, 1, 0]); } // loose leaves
  const people = [
    { x: -.05, z: -6.95, yaw: -.25, role: 'mother', kit: { clothes: 'dress', shirt: '#7c4a4a', shorts: '#4e3b3a', age: 'adult', long: true, number: '' } },
    { x: -9.35, z: 5.2, yaw: -.55, role: 'father', kit: { clothes: 'casual', shirt: '#c9c1ae', shorts: '#4a4a46', age: 'adult', number: '' } },
    { x: 1.4, z: 5.9, yaw: .5, role: 'brother', kit: { clothes: 'casual', shirt: '#5f7d5a', shorts: '#4c5563', age: 'child', number: '' } },
    { x: -5.3, z: 2.9, yaw: 2.5, role: 'sister', kit: { clothes: 'dress', shirt: '#b0694c', shorts: '#b0694c', age: 'child', long: true, number: '' } },
    { x: 3.3, z: 1.0, yaw: .9, role: 'sister', kit: { clothes: 'dress', shirt: '#6d86a4', shorts: '#6d86a4', age: 'child', long: true, number: '' } }];

  /* ---------- the lane ---------- */
  B.lane.field(LANE.x0 - .05, LANE.x1 + .25, -30, 27, 6, 76, (x, z) => x > LANE.x1 && z > GATE[0] - .1 && z < GATE[1] + .1 ? height(x, z) : laneY(z), 3.4, '#ffffff', x => 1 - .3 * sm(.45, 0, Math.min(x - LANE.x0, LANE.x1 - x + .1)));
  { const u = B.lane.u, p = B.lane.p; for (let i = 0; i < u.length / 2; i++) u[i * 2] = clamp((p[i * 3] - LANE.x0) / 3.4, .002, .998); }
  stoneWall('z', LANE.x0 - .2, -30, 27, .4, z => laneY(z) - 1.5, z => laneY(z) + 1.55); solid(LANE.x0 - .4, LANE.x0 + .02, -14, 18, 2, {}); keepIn(LANE.x0 - .4, LANE.x0 + .02, -14, 18); stoneWall('z', LANE.x1 + .22, -30, H.z0, .4, z => laneY(z) - .4, 3.5); solid(LANE.x1, LANE.x1 + .4, -14, H.z0 + .1, 3); solid(LANE.x1, -7.38, H.z0, -3.55, 3);
  stoneWall('z', LANE.x1 + .22, Y.z1 + .2, 27, .4, z => laneY(z) - 7, z => laneY(z) + 1.1); solid(LANE.x1, LANE.x1 + .4, Y.z1, 18, 1.3); keepIn(LANE.x1, LANE.x1 + .4, Y.z1, 18);
  K.foot(B.shade, height, LANE.x0, -14, LANE.x0, 18, 1, 0, .55); K.foot(B.shade, height, LANE.x1 - .01, 18, LANE.x1 - .01, GATE[1] + .3, -1, 0, .5); K.foot(B.shade, height, LANE.x1 - .01, GATE[0] - .3, LANE.x1 - .01, -14, -1, 0, .5);
  creeper(LANE.x0 + .03, -7.5, LANE.x0 + .03, -2.5, .8, 0, .9, 2.4, 60, K.FOL.boug, '#c4aeb8', '#ead0dc', .46); creeper(LANE.x0 + .03, -8, LANE.x0 + .03, -2, .8, 0, .9, 2.3, 34, K.FOL.leaf, '#4f7040', '#7c9b55', .42); creeper(LANE.x0 + .03, 5, LANE.x0 + .03, 11.5, .8, 0, -.4, .9, 48, K.FOL.leaf, '#567541', '#86a259', .45); creeper(LANE.x1 + .02, -13.5, LANE.x1 + .02, -8.6, -.8, 0, 2, 3.6, 60, K.FOL.leaf, '#4f7040', '#7c9b55', .5);
  for (const z of [-13.7, 17.75]) { // a gate across the lane, at both ends of the walk
    const y = laneY(z); for (const x of [LANE.x0 + .16, LANE.x1 - .1]) { bx(B.stone, x - .2, x + .2, y - .3, y + 1.55, z - .2, z + .2, { col: '#a39c93', k: 1.7, ao: .55 }); bx(B.stone, x - .25, x + .25, y + 1.55, y + 1.65, z - .25, z + .25, { col: '#bdb6a9', k: 1.7, under: 1 }); } const a = LANE.x0 + .38, b = LANE.x1 - .32, n = 22; for (const h of [.2, 1.1]) B.paint.rod([a, y + h, z], [b, y + h, z], .02, '#2f4d3d', { sides: 5 }); for (let i = 0; i <= n; i++) { const x = lerp(a, b, i / n); B.paint.rod([x, y + .08, z], [x, y + 1.18 + .08 * Math.sin(i / n * 3.14), z], i % 11 ? .009 : .022, '#2f4d3d', { sides: 4 }); } solid(LANE.x0, LANE.x1, z - .15, z + .15, 1.3, { noCam: true }); }
  const pole = (x, z, y, h) => { B.wood.rod([x, y, z], [x, y + h, z], .1, '#8b7a63', { sides: 8, r1: .07, rect: [0, 0, .2, 3] }); bx(B.wood, x - .5, x + .5, y + h - .4, y + h - .32, z - .04, z + .04, { col: '#7b6b55', k: 1.6, under: 1 }); for (const a of [-.42, 0, .42]) B.paint.lathe(x + a, y + h - .32, z, [[.03, 0], [.045, .04], [.02, .09], [.001, .1]], 7, '#d8d4c8'); };
  pole(-7.95, 9.4, laneY(9.4), 6.2); post(-7.95, 9.4, .14, 6); blob(-7.95, 9.4, .35); pole(-10.75, -10.6, laneY(-10.6), 6); post(-10.75, -10.6, .14, 6); pole(-10.7, 25, laneY(25), 6.4);
  const wire = (a, b, s, r = .011) => { let p = a; for (let i = 1; i <= 9; i++) { const t = i / 9, q = [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - s * 4 * t * (1 - t), lerp(a[2], b[2], t)]; B.paint.rod(p, q, r, '#1f1f20', { sides: 3 }); p = q; } }; const p0 = laneY(9.4) + 5.95, p1 = laneY(-10.6) + 5.75; for (const a of [-.42, .42]) { wire([-7.95 + a, p0, 9.4], [-10.75 + a, p1, -10.6], .6); wire([-7.95 + a, p0, 9.4], [-10.7 + a, laneY(25) + 6.15, 25], .5); } wire([-7.95, p0, 9.4], [-5.1, 2.9, -2.9], .35);

  /* ---------- neighbours: stacked down the hill under clay roofs ---------- */
  const far = (x, z) => { // the hillside as far as the bay
    let y = z < -9 ? 3.1 + (-9 - z) * .32 : z > 7.6 ? -3.8 - (z - 7.6) * .32 : lerp(3.1, -3.8, sm(-9, 7.6, z)); if (z < -260) y += (-260 - z) * .12;
    const k = sm(70, 430, Math.abs(x + 10)) * (1 - sm(200, 560, z)), r = sm(-30, -260, z) + sm(60, 260, z) * .4; y += k * (105 + 26 * Math.sin(x * .013 + 1) + 14 * Math.sin(z * .021)) + r * (15 * Math.sin(x * .016) + 9 * Math.sin(x * .037 + z * .02)); return Math.max(SEA - 8, y);
  };
  const wallC = ['#f3ede0', '#f6f2e8', '#ecd6ac', '#f1e9da', '#e6c99a', '#efe0cb', '#e9e6dc'], roofC = ['#ffffff', '#f1e2d6', '#ffe9d6', '#e6d5cc'];
  const hip = (x0, x1, z0, z1, y, e, p, tint) => { const b = N.roof, X0 = x0 - e, X1 = x1 + e, Z0 = z0 - e, Z1 = z1 + e, w = X1 - X0, l = Z1 - Z0, hs = Math.min(w, l) / 2, h = hs * p, X = w > l, a = X ? [X0 + hs, y + h, (Z0 + Z1) / 2] : [(X0 + X1) / 2, y + h, Z0 + hs], c = X ? [X1 - hs, y + h, (Z0 + Z1) / 2] : [(X0 + X1) / 2, y + h, Z1 - hs], s = Math.hypot(hs, h) / 2, S = [.8, .8, 1.02, 1.02], q = (m, n, u, v, L) => { const t = hs / L; b.quad(m, n, u, v, [0, 0, L / 2, s], tint, S); const k = b.u.length; if (u === v) { b.u[k - 4] = b.u[k - 2] = L / 4; } else { b.u[k - 4] = L / 2 * (1 - t); b.u[k - 2] = L / 2 * t; } };
    const SW = [X0, y, Z1], SE = [X1, y, Z1], NE = [X1, y, Z0], NW = [X0, y, Z0]; X ? (q(SW, SE, c, a, w), q(SE, NE, c, c, l), q(NE, NW, a, c, w), q(NW, SW, a, a, l)) : (q(SW, SE, c, c, w), q(SE, NE, a, c, l), q(NE, NW, a, a, w), q(NW, SW, c, a, l)); for (const [m, n] of [[SW, X ? a : c], [SE, c], [NE, X ? c : a], [NW, a], [a, c]]) if (Math.hypot(m[0] - n[0], m[2] - n[2]) > .1) b.rod([m[0], m[1] + .02, m[2]], [n[0], n[1] + .02, n[2]], .1, tint, { sides: 4, rect: [.02, 0, .1, 2] }); N.wall.quad([X0, y - .02, Z0], [X1, y - .02, Z0], [X1, y - .02, Z1], [X0, y - .02, Z1], [0, .5, .5, .9], '#a89c8a', [.6, .6, .6, .6]); };
  let ni = 0; const house = (x0, x1, z0, z1, y, fl, faces, o = {}) => {
    const col = o.col || wallC[ni++ % wallC.length], H1 = fl * 2.75 + .3, top = y + H1; for (const [f, nx, nz, ox, oz, L] of [['S', 0, 1, x0, z1, x1 - x0], ['N', 0, -1, x1, z0, x1 - x0], ['E', 1, 0, x1, z1, z1 - z0], ['W', -1, 0, x0, z0, z1 - z0]]) {
      const F = frame(nx, nz, ox, oz); for (const [a, b, s] of [[y - (o.deep || 4), y, [.6, .6, .85, .85]], [y, top - .5, [.9, .9, 1, 1]], [top - .5, top, [1, 1, .68, .68]]]) N.wall.quad(F.P(0, a, 0), F.P(L, a, 0), F.P(L, b, 0), F.P(0, b, 0), [0, a / 2.6, L / 2.6, b / 2.6], col, s); if (!faces.includes(f)) continue;
      const n = Math.max(1, Math.floor(L / 2.5)); for (let i = 0; i < n; i++) for (let q = 0; q < fl; q++) { const u = (i + .5) * L / n; if (!q && o.door === f && i === (o.di || 0)) fquad(N.atlas, F, u, y + .05, .03, 1.15, 2.15, A.door, '#ffffff'); else { fquad(N.atlas, F, u, y + .95 + q * 2.75, .04, 1.55, 1.3, A.win[(i + q + ni) % 2], '#ffffff', [.95, .95, .85, .85]); N.stone.box(...(p => [p[0], y + .84 + q * 2.75, p[2]])(F.P(u, 0, .08)), 1.7, .1, .16, { ry: F.ry, col: '#c4bcae', k: 1.7, under: 1 }); } } }
    hip(x0, x1, z0, z1, top, .45, .46, pick(roofC)); if (o.chim !== 0) { const cx = lerp(x0, x1, .35), cz = lerp(z0, z1, .4); N.wall.box(cx, top + .2, cz, .55, 1.9, .55, { col: '#ece4d4', k: 3.2 }); N.roof.box(cx, top + 2.1, cz, .75, .12, .75, { col: '#e8cdbd', k: 2, under: 1 }); }
  };
  house(-20.5, -12.4, -12.6, -5, laneY(-8) + .2, 2, 'ES', { door: 'E' }); house(-20, -12.8, -3.6, 4, .3, 1, 'ES', { door: 'E', di: 1 }); house(-21, -12.4, 5.4, 13, laneY(9) - .1, 2, 'ENS', { door: 'E' }); house(-20, -12.6, 15, 22.4, laneY(19) - .3, 2, 'ENS'); house(-20, -12.5, -23, -15, laneY(-18), 2, 'ES');
  house(-6.5, 1.6, -22.5, -15.5, 5, 1, 'SEW', { door: 'S', di: 1 }); house(6.6, 14.5, -19, -12, 4.2, 1, 'SEW', { door: 'S' }); house(17, 25, -13, -5, 2.6, 1, 'SW'); house(18, 26, 0, 8, -.8, 1, 'SWN'); house(-15, -4, -39, -31, laneY(-31) + .3, 2, 'S', { door: 'S' }); house(17, 26, -28, -20, 7.6, 2, 'SW'); house(5, 13, -34, -26, 9.6, 2, 'S');
  house(-6.4, 2.4, 13.4, 20.4, -8.2, 2, 'NEW'); house(6, 14, 11.5, 18, -7.2, 2, 'NW'); house(-6, 3, 26, 33, -12.4, 2, 'N'); house(7, 15.6, 24, 31.5, -12, 2, 'N'); house(-15.5, -7, 28.5, 36, -9.6, 2, 'NE'); house(-28, -20, 28, 36, -11.4, 2, 'NE'); house(20, 29, 15, 23, -8.8, 2, 'NW'); house(-32, -24, -3, 5, .8, 2, 'E'); house(-31, -24, 12, 20, -4.6, 2, 'E'); house(-32, -24.5, -18, -10, 6, 2, 'E');
  stoneWall('x', Y.z1 + .42, -7.6, 11.6, .3, -5.4, -.35, { cap: 0 }); stoneWall('x', -9.2, LANE.x1 + .3, 14, .4, -.2, 3.25); stoneWall('z', 13.9, -12, 9, .4, z => far(14, z) - 3, z => far(14, z) + .3);
  { // our own ground beside the house, seen over the walls
    B.soil.field(6.4, 14, -9, -3.1, 6, 5, () => 1.2, 4, '#7d8a54'); B.soil.field(11.2, 14, -3.1, 7.6, 3, 8, () => .4, 4, '#7d8a54'); }

  /* ---------- hills, town, groves, bananas, bay ---------- */
  const inside_ = (x, z) => x > -34 && x < 31 && z > -41 && z < 38, up = new THREE.Vector3(0, 1, 0), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), scatter = {};
  const drop = (x, z) => x > -13 && x < 14 && z > -31 && z < 9 ? 3 : x > -13 && x < -5 && z < 29 ? 2.5 : 0;
  const farH = (x, z) => {
    const n2 = G.noise2;
    const ridge = n2 ? (n2.ridged(x * .005, z * .005, 4, 33) * 44 + n2.fbm(x * .01, z * .01, 4, 19) * 18) : 0;
    return far(x, z) - drop(x, z) + ridge * sm(60, 320, Math.hypot(x, z));
  };
  if (G.terrain) {
    const ter = G.terrain.build({
      seed: 1988, x0: -480, x1: 480, z0: -460, z1: 420,
      height: farH, waterY: SEA, snowY: 145,
      grassColor: '#567844', rockColor: '#5c554c', soilColor: '#756248', mossColor: '#3f6136', wetColor: '#1f2326',
      exclude: inside_, name: 'hills'
    });
    group.add(ter.group);
  } else {
    const b = new Batch(), xs = [], zs = []; for (let i = -24; i <= 24; i++) xs.push(Math.sign(i) * (Math.abs(i) < 7 ? Math.abs(i) * 9 : 54 + Math.pow(Math.abs(i) - 6, 1.75) * 5)); for (let i = 0; i <= 44; i++) zs.push(i < 8 ? -600 + i * 60 : i < 30 ? -120 + (i - 8) * 9 : 78 + Math.pow(i - 29, 1.7) * 7);
    const c1 = C('#62834a'), c2 = C('#a3935f'), c3 = C('#4c6d42'), t = new THREE.Color(), n = K.noise(G.rng(9));
    for (const z of zs) for (const x of xs) { const e = 6, y = far(x, z) - drop(x, z), a = far(x - e, z) - far(x + e, z), d = far(x, z - e) - far(x, z + e), l = Math.hypot(a, 2 * e, d), q = n.fbm(((x + 900) / 1800) % 1, ((z + 900) / 1800) % 1, 24, 3); t.copy(c3).lerp(c1, sm(.3, .5, q)).lerp(c2, sm(.52, .74, q)); b.v(x, y, z, a / l, 2 * e / l, d / l, x / 9, -z / 9, t, 1); }
    const w = xs.length; for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i, c = a + w; b.i.push(a, c, c + 1, a, c + 1, a + 1); } group.add(b.mesh(M.soil, 'hills'));
  }
  {
    const bg = new THREE.BoxGeometry(1, 1, 1), rb = new Batch(); for (const [a, b] of [[[-.5, 0, .5], [.5, 0, .5]], [[.5, 0, .5], [.5, 0, -.5]], [[.5, 0, -.5], [-.5, 0, -.5]], [[-.5, 0, -.5], [-.5, 0, .5]]]) rb.quad(a, b, [0, 1, 0], [0, 1, 0], [0, 0, 5, 2.5]);
    const spots = [], place = (x, z) => { const d = Math.max(Math.abs(x), Math.abs(z)); if (inside_(x, z)) return; const y = far(x, z); if (y < SEA + 3) return; for (const s of spots) if (Math.abs(s[0] - x) < 11.5 && Math.abs(s[2] - z) < 11.5 && d < 190) return; spots.push([x, y, z]); }; for (let i = 0; i < 300; i++) place(R(-140, 140), R(-110, 190)); for (let i = 0; i < 520; i++) place(R(-440, 440), R(-300, 470));
    const wm = new THREE.InstancedMesh(bg, K.lam({ vertexColors: false, map: tx.face }), spots.length), rm = new THREE.InstancedMesh(rb.geometry(), M.roof, spots.length); wm.name = 'town'; rm.name = 'townroofs'; spots.forEach((o, i) => { const w = R(8, 12), l = R(7, 10), h = R(5, 8.5); q4.setFromAxisAngle(up, R(-.4, .4) + (rnd() < .5 ? 1.571 : 0)); wm.setMatrixAt(i, m4.compose(v3.set(o[0], o[1] - 1.8 + h / 2, o[2]), q4, s3.set(w, h, l))); rm.setMatrixAt(i, m4.compose(v3.set(o[0], o[1] - 1.8 + h, o[2]), q4, s3.set(w + .9, 2, l + .9))); wm.setColorAt(i, C(pick(wallC))); }); wm.frustumCulled = rm.frustumCulled = false; group.add(wm, rm); scatter.town = [wm, rm];
  }
  let grassIm = null;
  if (G.foliage) {
    const spSpots = [];
    for (let i = 0; i < 650 && spSpots.length < 150; i++) {
      const x = R(-240, 240), z = R(-240, 140);
      if (inside_(x, z)) continue;
      const y = farH(x, z);
      if (y < SEA + 3) continue;
      const slope = Math.abs(farH(x + 2, z) - farH(x - 2, z)) + Math.abs(farH(x, z + 2) - farH(x, z - 2));
      if (slope > 3.2) continue;
      spSpots.push({ x, y: y - 0.1, z, scale: R(0.85, 1.5), rot: rnd() * 6.283, color: pick(['#dce8c9', '#cbe0b7', '#e6eed0']) });
    }
    group.add(G.foliage.spruceInstanced(spSpots, { name: 'home-spruce' }));
    grassIm = G.foliage.grassField(
      { x0: -120, x1: 120, z0: -120, z1: 90 },
      farH,
      { count: 10200, seed: 1986, waterY: SEA, exclude: inside_, name: 'home-grass' }
    );
    group.add(grassIm);
    group.add(G.foliage.flowersInstanced({ x0: -100, x1: 100, z0: -100, z1: 75 }, farH, { count: 800, seed: 1987, waterY: SEA, exclude: inside_, name: 'home-flowers' }));
    group.add(G.foliage.stonesInstanced({ x0: -150, x1: 150, z0: -150, z1: 95 }, farH, { count: 240, seed: 1989, exclude: inside_, name: 'home-stones' }));
  } else { // round tree crowns between the roofs
    const g = new Batch(); g.lobe(rnd, 0, .35, 0, 1, .8, 1, [0, 0, 1, 1], '#ffffff', 7, 4); const L = []; for (let i = 0; i < 1700 && L.length < 640; i++) { const f = rnd() < .5 ? 130 : 420, x = R(-f, f), z = R(-f * .7, f); if (far(x, z) > SEA + 1 && !inside_(x, z)) L.push([x, far(x, z), z]); }
    const im = new THREE.InstancedMesh(g.geometry(), K.lam({}), L.length); im.name = 'groves'; L.forEach((o, i) => { const k = R(2, 4.6); im.setMatrixAt(i, m4.compose(v3.set(o[0], o[1], o[2]), q4.setFromAxisAngle(up, rnd() * 6), s3.set(k * R(.8, 1.4), k * R(.7, 1.1), k))); im.setColorAt(i, C(pick(['#4c7040', '#5d8046', '#6d8c4b', '#527348']))); }); im.frustumCulled = false; group.add(im); scatter.groves = [im];
  }
  { // banana plants: one clump, many times
    const g = new Batch(), leaf = (x, y, z, a, L, w, lift, r) => { const c = Math.cos(a), s = Math.sin(a), n = 5; let px = x, py = y, pz = z, e = lift; const P = []; for (let i = 0; i <= n; i++) { P.push([px, py, pz, e]); const d = L / n; px += c * Math.cos(e) * d; pz += s * Math.cos(e) * d; py += Math.sin(e) * d; e -= .42; } for (let i = 0; i < n; i++) { const A1 = P[i], B1 = P[i + 1], u0 = lerp(r[0], r[2], i / n), u1 = lerp(r[0], r[2], (i + 1) / n), N1 = [c * -Math.sin(A1[3]) * .6, .8, s * -Math.sin(A1[3]) * .6], h = w / 2; g.quad([A1[0] - s * h, A1[1], A1[2] + c * h], [B1[0] - s * h, B1[1], B1[2] + c * h], [B1[0] + s * h, B1[1], B1[2] - c * h], [A1[0] + s * h, A1[1], A1[2] - c * h], [u0, r[1], u1, r[3]], i > 3 ? '#a4a856' : '#86ad50', [.75, .95, .95, .75], N1); } };
    for (const [x, z, h] of [[0, 0, 2.3], [.75, .5, 1.6], [-.6, .65, 1.9]]) { g.rod([x, -.6, z], [x + .06, h, z], .13, '#b3a672', { sides: 7, r1: .075, rect: L_.sheet, ao: .55 }); for (let i = 0; i < 8; i++) leaf(x + .06, h - .06, z, i * 2.4 + x, R(1.35, 1.9), R(.42, .56), R(.75, 1.25), L_.ban[i % 2]); }
    const L = []; for (const [x, z, y] of [[12.6, -1.5, .4], [12.9, 2, .4], [12.5, 5.4, .4], [8.3, -5.4, 1.2], [10.9, -6.4, 1.2], [12.9, -5.6, 1.2], [7.4, -7.6, 1.2], [-5.6, -11, 3.1], [-2.2, -11.5, 3.1], [1.5, -11.2, 3.1], [4.6, -11.8, 3.1], [9, -10.6, 3.1], [12, -10.8, 3.1], [-3.6, 10.8, -4.8], [.4, 11.4, -5], [3.9, 10.4, -4.7], [7.6, 10, -4.6], [-6.2, 11.6, -5.2], [15.6, 9, -4.2], [4.2, 17, -6.8], [4.6, 21.5, -8.2], [-11.9, 13.8, -1.8], [-12, 4.8, -.2], [-11.9, -4.4, .9], [-12.3, -13.8, 2.4]]) L.push([x, y, z]);
    for (let i = 0; i < 260 && L.length < 100; i++) { const x = R(-60, 62), z = R(-70, 80), y = far(x, z); if ((x > -33 && x < 30 && z > -40 && z < 9) || (x > -30 && x < 30 && z < 37)) continue; L.push([x, y, z]); }
    const im = new THREE.InstancedMesh(g.geometry(), M.bits, L.length); im.name = 'bananas'; L.forEach((o, i) => { const k = R(.85, 1.3); im.setMatrixAt(i, m4.compose(v3.set(o[0], o[1], o[2]), q4.setFromAxisAngle(up, rnd() * 6.28), s3.set(k, k * R(.9, 1.15), k))); }); im.frustumCulled = false; group.add(im); scatter.bananas = [im];
  }
  const tree = (x, z, y, h, r, ca, cb) => { const top = []; B.leaf.rod([x, y - .4, z], [x + .15, y + h * .55, z - .1], .19, '#cdbfae', { sides: 7, r1: .12, rect: K.FOL.bark, ao: .5 }); for (let i = 0; i < 5; i++) { const a = i * 1.257 + rnd() * .5, q = [x + .15 + Math.cos(a) * r * .6, y + h * R(.78, .95), z - .1 + Math.sin(a) * r * .6]; B.leaf.rod([x + .15, y + h * .53, z - .1], q, .09, '#c4b6a5', { sides: 5, r1: .04, rect: K.FOL.bark }); top.push(q); } top.push([x + .15, y + h * 1.02, z - .1]); for (const q of top) { B.leaf.lobe(rnd, q[0], q[1] + .1, q[2], r * .4, r * .27, r * .4, K.FOL.dense, ca); B.leaf.leaves(rnd, q[0], q[1] + .1, q[2], r * .56, r * .42, r * .56, 44, r * .34, K.FOL.leaf, ca, cb); } };
  tree(12.7, 8.6, -2.6, 5, 2.2, '#5b7d3f', '#94ab5c'); tree(6.9, -9.9, 3.2, 4.2, 2, '#557539', '#8aa354'); tree(-9.4, 21, -4.4, 5.4, 2.2, '#5b7d3f', '#94ab5c'); tree(-22, -1, 1.4, 4.6, 2.2, '#4f6f3a', '#7f9a50');
  let waterPlanar = null;
  { // the bay under the sun, and the bare islands far out to the south-east
    if (G.water) {
      waterPlanar = G.water.create({ width: 9000, depth: 3800, x: 300, y: SEA, z: 2200, deep: '#123346', shallow: '#2a5f72', skyTop: '#2f6cb0', skyHor: '#c9dbe6', sunColor: '#fff0d2', name: 'sea' });
      group.add(waterPlanar.mesh);
    } else {
      const t = G.canvasTex(256, 512, (g, w, h) => { const n = K.noise(G.rng(12)), A1 = n.row(w, 40), A2 = n.row(w, 24); let a, b; K.px(g, w, h, (u, v, o, x) => { const f = sm(0, .55, v), gl = Math.exp(-Math.pow((u - .62 - .1 * v) / (.05 + .1 * v), 2)) * (.1 + .34 * sm(.55, .8, a[x]) * (1 - sm(.15, .5, v))), k = (b[x] - .5) * .08 * (1 - v); o[0] = 255 * clamp(lerp(.1, .4, f) + k + gl, 0, 1); o[1] = 255 * clamp(lerp(.33, .6, f) + k + gl, 0, 1); o[2] = 255 * clamp(lerp(.5, .74, f) + k + gl * .9, 0, 1); }, v => { a = A1(v * 7 % 1); b = A2(v * 5 % 1); }); });
      const g = new THREE.PlaneGeometry(9000, 3800); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, fog: false })); m.name = 'sea'; m.position.set(300, SEA, 2200); group.add(m);
    }
    const b = new Batch(), isl = (x, z, L, h) => { const n = 16, P = i => { const q = i / n; return [x + (q - .5) * L, SEA + h * Math.pow(Math.abs(Math.sin(q * 3.1416)), .6) * (.7 + .3 * Math.sin(q * 17 + x)), z + (q - .5) * L * .25]; }; for (let i = 0; i < n; i++) { const a = P(i), c = P(i + 1); b.quad([a[0], SEA - 2, a[2] - 20], [a[0], a[1], a[2]], [c[0], c[1], c[2]], [c[0], SEA - 2, c[2] - 20], [0, 0, 1, 1], '#a08d6e', null, [0, .7, -.7]); b.quad([c[0], SEA - 2, c[2] - 20], [c[0], c[1], c[2]], [a[0], a[1], a[2]], [a[0], SEA - 2, a[2] - 20], [0, 0, 1, 1], '#a08d6e', null, [0, .7, -.7]); } }; isl(620, 1550, 360, 62); isl(860, 1500, 170, 34); isl(330, 1620, 120, 24); const q = b.mesh(K.lam({}), 'islands'); q.matrixAutoUpdate = false; group.add(q);
    const bo = new Batch(), boat = (x, z, k, c) => { bo.box(x, SEA, z, 7 * k, 1.6 * k, 2.2 * k, { col: c }); bo.box(x - k, SEA + 1.6 * k, z, 2.4 * k, 1.5 * k, 1.6 * k, { col: '#f4f1ea' }); }; boat(60, 560, 1.4, '#b5483a'); boat(-90, 640, 1.2, '#3c6a8c'); boat(150, 760, 5, '#e9e6dd'); boat(-20, 520, 1, '#e9e6dd'); group.add(bo.mesh(M.paint, 'boats'));
  }
  const setDetail = l => { const k = l === 'low' ? .45 : l === 'medium' ? .75 : 1; for (const g in scatter) if (g !== 'town') for (const m of scatter[g]) { m.userData.full = m.userData.full || m.count; m.count = Math.round(m.userData.full * k); } if (grassIm) { grassIm.userData.full = grassIm.userData.full || grassIm.count; grassIm.count = Math.round(grassIm.userData.full * (l === 'low' ? .2 : l === 'medium' ? .6 : 1)); } hens.forEach((h, i) => { h.m.visible = l !== 'low' || !i; }); }; // low: thinner groves, one hen

  /* small life: washing in the wind, hens that walk a little and peck a little */
  const life = t => {
    const a = wp.array; for (let i = 0, n = wp.count; i < n; i++) { const d = wTop[i], x = wBase[i * 3], z = wBase[i * 3 + 2], g = .55 + .45 * Math.sin(t * .7 + x * .4), k = (d * d * .16 + d * .05) * g, s = Math.sin(t * 2.1 + x * 1.7 + d * 2.2) * k + k * .7; a[i * 3] = x + uz * s; a[i * 3 + 1] = wBase[i * 3 + 1] + d * k * .12; a[i * 3 + 2] = z - ux * s; } wp.needsUpdate = true;
    for (let i = 0; i < 3; i++) { const h = hens[i], q = t * .16 + h.ph, f = q - Math.floor(q), go = Math.min(1, f / .45), w = (Math.floor(q) + go * go * (3 - 2 * go)) * 1.35, r = .55 + .2 * i, x = h.x + Math.cos(w) * r, z = h.z + Math.sin(w) * r; h.m.position.set(x, height(x, z) + (f < .45 ? Math.abs(Math.sin(t * 9)) * .008 : 0), z); h.m.rotation.set(f > .5 ? -.95 * Math.pow(Math.max(0, Math.sin((f - .5) * 37.7)), .5) : 0, -w - Math.PI, 0); }
  };

  /* ---------- assemble ---------- */
  const roofG = new THREE.Group(), roofMats = []; roofG.name = 'roof'; for (const k in O) { const m = M[k].clone(); roofMats.push(m); const q = O[k].mesh(m, 'own-' + k, false); q.castShadow = k === 'wood' || k === 'wall'; roofG.add(q); } group.add(roofG);
  const recv = { wall: 1, lime: 1, tile: 1, wood: 1, yard: 1, lane: 1, soil: 1, stone: 1, atlas: 1, paint: 1 }, cast = { wall: 1, lime: 1, wood: 1, paint: 1, bits: 1, atlas: 1, metal: 1, tin: 1 };
  for (const k in B) if (B[k].p.length) { const m = B[k].mesh(M[k], k, recv[k]); m.castShadow = !!cast[k]; if (k === 'shade') m.renderOrder = 1; group.add(m); }
  for (const k in N) if (N[k].p.length) group.add(N[k].mesh(k === 'wall' ? M.lime : M[k], 'near-' + k, false));
  for (const [x, y, z, i, d] of [[-1.7, 2.35, -5.5, 1, 9], [3.7, 2.35, -5.6, .9, 8]]) { const l = new THREE.PointLight('#ffd9a6', i, d, 2); l.position.set(x, y, z); group.add(l); }
  group.traverse(o => { o.updateMatrix(); });
  let inside = false; const hideRoof = v => { inside = v; roofMats.forEach(m => { m.colorWrite = m.depthWrite = !v; }); };

  const at = (x, z, yaw) => ({ x, y: height(x, z), z, yaw });
  const anchors = { door: at(-.9, -1.9, 0), kitchen: at(-1, -6, 0), bedroom: at(3.7, -4.9, 0), photo: at(-3.5, -5.9, Math.PI / 2), yard: at(-1, 3, 0), washing: at(-4, 3.9, 2.377), broom: at(4.7, -1.5, 0), ball: at(3.3, 5.6, Math.PI), lane: at(-9.2, 1.4, Math.PI / 2), view: at(0, 6.2, Math.PI), exit: at(-9.3, 15.4, Math.PI) };
  return {
    group, spawn: { x: -.9, z: 1.6, yaw: 0 }, height, bounds: { x0: -11, x1: 11, z0: -14, z1: 18 }, colliders, goals: [], anchors, props, people, sweepSpots, waterPlanar,
    clearSpot: i => piles.clear(i), resetSpots: () => piles.reset(), setPhoto,
    sky: { top: '#2f6cb0', horizon: '#c9dbe6', bottom: '#8fa6b4', glow: '#fff0cf', glowDir: [.5, .6, .6], stars: 0, moon: false, clouds: .55 },
    light: { sun: 1.7, sunColor: '#fff0d2', sunDir: [.45, .8, .52], hemi: .8, hemiSky: '#bcd2ec', hemiGround: '#94805f', exposure: .98, fog: '#bfd2de', fogDensity: .0008 },
    setDetail,
    update(dt, t, p) {
      if (p) { const into = p.x > H.x0 && p.x < H.x1 && p.z > H.z0 && p.z < (inside ? H.z1 + .12 : H.z1 - .06); if (into !== inside) hideRoof(into); }
      piles.update(dt); if (!G.reduced) life(t);
    },
    dispose() { if (waterPlanar) waterPlanar.dispose(); K.dispose(group); }
  };
};
})();
