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
      const h = 1 - v, wet = sm(.3, .02, h - (a[x] - .5) * .55 - (s2[x] - .5) * .12), run = Math.max(0, s[x] - .5) * 1.7 * sm(.45, 1, h + (s2[x] - .5) * .5), bare = sm(.6, .66, b[x] + wet * .13 - h * .05);
      let k = 212 + (a[x] - .5) * 54 + (b[x] - .5) * 30 + (d[x] - .5) * 12, r = k, e = k - 3, f = k - 11;
      r *= 1 - wet * .4; e *= 1 - wet * .35; f *= 1 - wet * .44; r *= 1 - run * .34; e *= 1 - run * .3; f *= 1 - run * .32;
      const c = 142 + (d[x] - .5) * 40 + (a[x] - .5) * 40; o[0] = lerp(r, c, bare); o[1] = lerp(e, c - 5, bare); o[2] = lerp(f, c - 16, bare);
    }, v => { a = A(v); b = B(v); d = D(v); s = S(v * .06); s2 = S2(v * .3); });
    for (let i = 0; i < 9; i++) crack(g, R(0, W), R(0, H), 9, 13, 'rgba(84,72,60,.34)', 1);
    for (let i = 0; i < 26; i++) stain(g, R(0, W), H - R(0, 60), R(14, 46), '70,82,58', R(.08, .26)); // moss
  }, T));

  /* the yard floor is one picture, 13.4 x 10.4 m, with its own shadows, wet places and moss painted in */
  t.yard = keep('home-yard', 102, () => G.canvasTex(1024, 1024, (g, W, Hh) => {
    const n = K.noise(rnd), A = n.frow(W, 6, 5), B = n.row(W, 150), D = n.frow(W, 20, 3), sx = W / (Y.veg - Y.x0), sz = Hh / (Y.z1 - H.z1), X = x => (x - Y.x0) * sx, Z = z => (z - H.z1) * sz; let a, b, d;
    K.px(g, W, Hh, (u, v, o, x) => { const k = 146 + (a[x] - .5) * 74 + (b[x] - .5) * 26 + (d[x] - .5) * 30, gr = sm(.5, .72, a[x]) * 8; o[0] = k + 3; o[1] = k - 3 + gr * .4; o[2] = k - 15 - gr; }, v => { a = A(v); b = B(v); d = D(v); });
    for (const [x, z, w, h, c] of [[1.4, -.6, 2.5, 1.7, 'rgba(178,172,160,.55)'], [-5.7, 4.6, 1.9, 1.3, 'rgba(96,92,86,.5)'], [3.6, 5.2, 1.6, 1.4, 'rgba(170,160,144,.5)']]) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 16; i++) { const q = i / 16 * 6.283, r = .8 + rnd() * .25; g.lineTo(X(x + w / 2 + Math.cos(q) * w / 2 * r), Z(z + h / 2 + Math.sin(q) * h / 2 * r)); } g.fill(); } // patched cement
    for (const x of [-4.1, -.6, 2.9]) { box(g, X(x), 0, 3, Hh, 'rgba(44,40,34,.55)'); box(g, X(x) + 3, 0, 1.5, Hh, 'rgba(230,222,205,.18)'); } for (const z of [.2, 3.7]) { box(g, 0, Z(z), W, 3, 'rgba(44,40,34,.55)'); box(g, 0, Z(z) + 3, W, 1.5, 'rgba(230,222,205,.18)'); }
    for (let i = 0; i < 260; i++) { const x = [-4.1, -.6, 2.9][i % 3], z = [.2, 3.7][i % 2]; i & 1 ? stain(g, X(x) + R(-4, 6), R(0, Hh), R(3, 10), '78,98,52', R(.1, .5)) : stain(g, R(0, W), Z(z) + R(-4, 6), R(3, 10), '78,98,52', R(.1, .5)); }
    for (let i = 0; i < 16; i++) crack(g, R(0, W), R(0, Hh), 16, 17, 'rgba(40,36,30,.6)', R(1, 2.2));
    for (let i = 0; i < 34; i++) stain(g, R(0, W), R(0, Hh), R(18, 90), i % 3 ? '52,46,38' : '196,186,164', R(.06, .2));
    stain(g, X(1.9), Z(-1.9), 125, '46,44,42', .55); stain(g, X(2.5), Z(-1.2), 80, '46,44,42', .42); // wet under the wash tank
    g.strokeStyle = 'rgba(236,234,226,.5)'; g.lineWidth = 3.4; const hop = [[0, 0], [0, 1], [-.5, 2], [.5, 2], [0, 3], [-.5, 4], [.5, 4]]; for (const [i, j] of hop) for (let q = 0; q < 2; q++) g.strokeRect(X(2 + i * .46) + R(-1, 1), Z(3.4 - j * .46) + R(-1, 1), .46 * sx, .46 * sz); // chalk hopscotch
    for (let i = 0; i < 900; i++) { const q = R(80, 190) | 0; box(g, R(0, W), R(0, Hh), R(1, 4), R(1, 3), `rgba(${q},${q - 8},${q - 20},${R(.2, .7)})`); }
    const side = (x0, y0, x1, y1, c) => { const q = g.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, c); q.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); g.fillStyle = q; g.fillRect(0, 0, W, Hh); };
    side(0, 0, 0, 62, 'rgba(26,24,20,.62)'); side(0, Hh, 0, Hh - 46, 'rgba(34,36,24,.5)'); side(0, 0, 46, 0, 'rgba(34,36,24,.5)'); side(W, 0, W - 40, 0, 'rgba(70,52,34,.6)');
  }));

  /* the lane: ribbed cement in the middle so that nobody slips, round basalt stones at both sides */
  t.lane = keep('home-lane', 103, () => G.canvasTex(512, 512, (g, W, H) => {
    const n = K.noise(rnd), A = n.frow(W, 5, 4), B = n.row(W, 90), N = 16, jit = []; for (let i = 0; i < N * N; i++) jit.push(rnd()); let a, b;
    K.px(g, W, H, (u, v, o, x) => {
      const e = Math.min(u, 1 - u) + (a[x] - .5) * .02; let k, w = 0;
      if (e < .16) { const gx = u * N, gy = v * N, i = Math.floor(gx), j = Math.floor(gy), q = jit[(j % N) * N + i % N], dx = gx - i - .5, dy = gy - j - .5, r = Math.sqrt(dx * dx + dy * dy) / (.46 + q * .1); k = lerp(92 + q * 46, 40, sm(.62, 1, r)) + (b[x] - .5) * 22 + (dx - dy < 0 ? 9 : -5); w = -4; }
      else { const f = (v * 26) % 1, rib = f < .2 ? -34 : f < .32 ? 16 : 0; k = 148 + (a[x] - .5) * 70 + (b[x] - .5) * 24 + rib - sm(.24, .16, e) * 30; w = 10; }
      o[0] = k; o[1] = k - w * .3; o[2] = k - w;
    }, v => { a = A(v); b = B(v); });
    for (let i = 0; i < 40; i++) stain(g, R(0, W), R(0, H), R(12, 60), i % 2 ? '50,46,38' : '86,98,60', R(.06, .22));
  }, T));

  /* worn cement tiles of the front room: 8 x 8 tiles, one picture = 1.68 m */
  t.tile = keep('home-tile', 104, () => G.canvasTex(512, 512, (g, W, H) => {
    const S = 64; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
      const x = i * S, y = j * S, k = R(.84, 1.06), red = (i + j) & 1, c = red ? [152, 78, 56] : [206, 190, 158]; box(g, x, y, S, S, '#6f6456'); box(g, x + 1.5, y + 1.5, S - 3, S - 3, `rgb(${c.map(v => clamp(v * k, 0, 255) | 0)})`);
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

/*BUILD*/
})();
