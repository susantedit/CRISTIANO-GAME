/* An academy training ground outside Lisbon on a clear morning. North is -Z (the academy building),
   the pitch is centred on the origin with goals at x = +-30. Uses G.envKit from world-street.js. */
(() => {
'use strict';
const G = window.G = window.G || {};
G.worlds = G.worlds || {};

G.worlds.training = () => {
  const K = G.envKit, { Batch, C, lerp, clamp, sm, frame, fbox, fquad } = K;
  const rnd = G.rng(2002), R = (a, b) => a + (b - a) * rnd(), pick = a => a[(rnd() * a.length) | 0];
  const group = new THREE.Group(); group.name = 'training';
  const height = () => 0;
  const T = { repeat: true }, WH = '#f4f4ef', GN = '#2f7a4f', DK = '#33383a', ST = '#9aa09f';
  const colliders = [];
  const box = (x, z, hx, hz, h, rot = 0, o) => colliders.push(Object.assign({ type: 'box', x, z, hx, hz, rot, h }, o));
  const post = (x, z, r, h) => colliders.push({ type: 'circle', x, z, r, h, noCam: r < .3 });

  /* ---------- textures ---------- */
  const N = K.noise(rnd);
  const grassTex = G.canvasTex(512, 512, (g, W, H) => { // close-cut turf, one tile = 2.5 m
    K.px(g, W, H, (u, v, o) => { const a = N.fbm(u, v, 6, 4), b = N(u, v, 128), c = N(u, v, 60), k = .94 + (a - .5) * .26 + (b - .5) * .3 + (c - .5) * .16; o[0] = 108 * k + (a - .5) * 22; o[1] = 127 * k; o[2] = 86 * k; });
    for (let i = 0; i < 5200; i++) { const x = rnd() * W, y = rnd() * H, l = 5 + rnd() * 9, q = rnd(); g.strokeStyle = q < .45 ? `rgba(70,88,50,${.16 + rnd() * .26})` : q < .93 ? `rgba(150,170,112,${.16 + rnd() * .28})` : 'rgba(196,184,124,.4)'; g.lineWidth = 1 + rnd() * .8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - .5) * 6, y - l); g.stroke(); }
  }, T);
  const paveTex = G.canvasTex(512, 512, (g, W, H) => { // concrete pavers in running bond, one tile = 2.4 m
    const t = []; for (let i = 0; i < 64; i++) t.push(.88 + rnd() * .2);
    K.px(g, W, H, (u, v, o) => { const r = Math.floor(v * 8), x = u * 4 + (r & 1) * .5, c = Math.floor(x), fx = x - c, fy = v * 8 - r, d = Math.min(Math.min(fx, 1 - fx) * .6, Math.min(fy, 1 - fy) * .3), e = sm(.004, .02, d), k = lerp(118, 196 * t[r * 4 + c % 4] + (N.fbm(u, v, 16, 4) - .5) * 44, e); o[0] = k; o[1] = k * .975; o[2] = k * .92; });
  }, T);
  /* atlas 4 x 4 cells: window, door, papers, wood, white, green net pad, stripes */
  const A = { win: K.cell(4, 0, 0), win2: K.cell(4, 1, 0), door: K.cell(4, 2, 0, 1, 2), wood: K.cell(4, 3, 0), white: K.cell(4, 3, 1, 1, 1, .03), papers: K.cell(4, 0, 1, 2, 1), seat: K.cell(4, 0, 2), man: K.cell(4, 1, 2), stripe: K.cell(4, 2, 2), plan: K.cell(4, 3, 2), pad: K.cell(4, 0, 3) };
  const atlas = G.canvasTex(1024, 1024, g => {
    const b = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    b(0, 0, 1024, 1024, '#efefe9');
    for (let c = 0; c < 2; c++) { const x = c * 256; b(x, 0, 256, 256, '#d9dad4'); for (let i = 0; i < 2; i++) { const px = x + 12 + i * 118, l = g.createLinearGradient(px, 0, px + 114, 256); l.addColorStop(0, '#a9c4d6'); l.addColorStop(.45, '#54697a'); l.addColorStop(1, '#2c3842'); g.fillStyle = l; g.fillRect(px, 12, 114, 232); b(px, 12, 114, 7, 'rgba(0,0,0,.4)'); if (c === i) { b(px, 12, 60, 232, 'rgba(232,230,218,.6)'); for (let k = 0; k < 6; k++) b(px + 4 + k * 10, 12, 3, 232, 'rgba(120,124,124,.35)'); } } b(x, 250, 256, 6, '#8f938f'); }
    b(512, 0, 256, 512, '#d4d5cf'); for (let i = 0; i < 2; i++) { const px = 526 + i * 118, l = g.createLinearGradient(0, 0, 0, 512); l.addColorStop(0, '#8fb0c4'); l.addColorStop(.6, '#40525e'); l.addColorStop(1, '#28323a'); g.fillStyle = l; g.fillRect(px, 14, 110, 484); b(px, 250, 110, 8, '#c3c6c1'); b(i ? px + 6 : px + 98, 210, 7, 110, '#e8eae6'); }
    for (let i = 0; i < 6; i++) { const k = 196 + rnd() * 34 | 0; b(768, i * 43, 256, 43, `rgb(${k},${k * .97 | 0},${k * .92 | 0})`); b(768, i * 43, 256, 3, '#8a8276'); for (let q = 0; q < 12; q++) b(768 + rnd() * 190, i * 43 + 5 + rnd() * 34, 30 + rnd() * 60, 1.4, 'rgba(90,76,58,.24)'); }
    b(768, 256, 256, 256, '#f3f3ef');
    // pinned papers: plain sheets, a timetable, a pitch sketch
    b(0, 256, 512, 256, '#8b6f4e'); for (let i = 0; i < 900; i++) b(rnd() * 512, 256 + rnd() * 256, 2, 2, `rgba(60,44,28,${rnd() * .3})`);
    for (const [x, y, w, h, c, k] of [[24, 278, 96, 124, '#f6f4ec', 1], [138, 284, 130, 92, '#eef2ea', 2], [290, 274, 84, 110, '#fbf7e4', 1], [392, 282, 98, 128, '#f3f5f4', 3], [148, 394, 100, 92, '#e8efe2', 1], [276, 402, 98, 84, '#fdfcf6', 1], [34, 420, 86, 66, '#dfe9e2', 1]]) { b(x + 3, y + 4, w, h, 'rgba(30,20,10,.4)'); b(x, y, w, h, c); if (k === 1) { b(x + 8, y + 9, w * .6, 6, '#3f7a56'); for (let q = y + 24; q < y + h - 10; q += 10) b(x + 8, q, w * (.5 + rnd() * .35), 3, 'rgba(60,64,66,.6)'); } if (k === 2) { for (let q = 0; q < 6; q++) for (let r = 0; r < 4; r++) b(x + 8 + q * 19.5, y + 10 + r * 19, 17, 16, r ? (q + r) % 3 ? '#d5ddd4' : '#9cc0a6' : '#3f7a56'); } if (k === 3) { b(x + 8, y + 8, w - 16, h - 16, '#5f8a4e'); g.strokeStyle = '#f0f2ea'; g.lineWidth = 2; g.strokeRect(x + 14, y + 14, w - 28, h - 28); g.beginPath(); g.moveTo(x + 14, y + h / 2); g.lineTo(x + w - 14, y + h / 2); g.stroke(); g.beginPath(); g.arc(x + w / 2, y + h / 2, 13, 0, 6.29); g.stroke(); } g.fillStyle = '#c8443a'; g.beginPath(); g.arc(x + w / 2, y + 4, 4, 0, 6.29); g.fill(); }
    b(0, 512, 256, 256, '#e6e8e4'); for (let i = 0; i < 4; i++) { b(i * 64 + 4, 520, 56, 240, '#f8f8f5'); b(i * 64 + 4, 640, 56, 8, '#a9aeaa'); b(i * 64, 512, 4, 256, '#6e7472'); }
    b(256, 512, 256, 256, '#eceee9'); b(256, 600, 256, 34, '#c9cdc7');
    for (let i = 0; i < 8; i++) b(512 + i * 32, 512, 32, 256, i % 2 ? '#f5f5f0' : '#3b8258');
    b(768, 512, 256, 256, '#4c7a45'); g.strokeStyle = '#eef0e8'; g.lineWidth = 5; g.strokeRect(790, 534, 212, 212); g.beginPath(); g.arc(896, 640, 34, 0, 6.29); g.stroke(); g.beginPath(); g.moveTo(790, 640); g.lineTo(1002, 640); g.stroke();
  });
  const barkFol = K.foliage(rnd);
  const glassTex = G.canvasTex(1024, 256, (g, W, H) => { // the lobby behind the glass, with sky in the upper panes
    const l = g.createLinearGradient(0, 0, 0, H); l.addColorStop(0, '#8fb4cb'); l.addColorStop(.3, '#5e7f92'); l.addColorStop(.55, '#39505c'); l.addColorStop(.82, '#5a6252'); l.addColorStop(1, '#3a4038'); g.fillStyle = l; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(255,232,190,.75)'; g.fillRect(40 + i * 112, 66, 46, 5); } g.fillStyle = 'rgba(224,214,192,.4)'; g.fillRect(0, 74, W, 110); g.fillStyle = 'rgba(38,48,50,.65)'; g.fillRect(0, 184, W, 72);
    g.fillStyle = 'rgba(196,164,122,.85)'; g.fillRect(420, 160, 190, 58); g.fillStyle = 'rgba(240,240,232,.75)'; g.fillRect(410, 152, 210, 9); for (const x of [120, 200, 760, 850]) { g.fillStyle = 'rgba(62,122,82,.9)'; g.fillRect(x, 178, 56, 28); g.fillRect(x, 160, 10, 46); }
    for (const x of [70, 330, 690, 950]) { g.fillStyle = 'rgba(60,92,56,.85)'; g.beginPath(); g.arc(x, 150, 24, 0, 6.29); g.fill(); g.fillStyle = 'rgba(200,196,186,.9)'; g.fillRect(x - 11, 178, 22, 30); }
    g.fillStyle = 'rgba(210,232,244,.16)'; for (const x of [30, 280, 520, 830]) { g.beginPath(); g.moveTo(x + 90, 0); g.lineTo(x + 170, 0); g.lineTo(x + 60, H); g.lineTo(x - 20, H); g.fill(); }
  });
  const meshTex = G.canvasTex(128, 128, g => { g.strokeStyle = '#5b8a6c'; g.lineWidth = 7; g.beginPath(); for (const p of [0, 64, 128]) { g.moveTo(p, -4); g.lineTo(p, 132); } g.stroke(); g.lineWidth = 9; g.beginPath(); for (const p of [0, 128]) { g.moveTo(-4, p); g.lineTo(132, p); } g.stroke(); }, T);
  const M = {
    grass: K.lam({ map: grassTex }), pave: K.lam({ map: paveTex }), wall: K.lam({ map: K.plaster(rnd) }), join: K.lam({ map: atlas }), prop: K.lam({ map: atlas }), metal: K.lam({}), leaf: barkFol,
    lines: K.lam({ polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), shade: K.shadow(), fence: K.lam({ map: meshTex, alphaTest: .4, side: THREE.DoubleSide }),
    glass: new THREE.MeshStandardMaterial({ map: glassTex, vertexColors: true, roughness: .12, metalness: .15, envMap: G.env, envMapIntensity: .7 })
  };
  const B = {}; for (const k in M) B[k] = new Batch();
  const blob = (x, z, rx, rz, ry = 0, s = 1) => K.blob(B.shade, height, x, z, rx, rz, ry, s);
  const foot = (...a) => K.foot(B.shade, height, ...a);

  /* ---------- turf, lines, paths ---------- */
  const W2 = 33, H2 = 23, tone = (x, z) => .97 + (N.fbm((x + 128) / 256, (z + 128) / 256, 24, 3) - .5) * .22, worn = C('#ffd9a0'), tc = new THREE.Color();
  const wear = (x, z) => Math.max(.75 * sm(4.4, .6, Math.hypot((Math.abs(x) - 28.6) * 1.1, z * .8)), .3 * sm(3, .5, Math.hypot(x, z)), .22 * sm(1.6, .2, Math.abs(Math.abs(x) - 21) + Math.abs(z)));
  const col = (a, b) => (x, z) => tc.copy(a).lerp(worn, clamp(wear(x, z) * (.7 + N(x / 64 + 2, z / 64 + 2, 64) * .6), 0, 1));
  const g1 = C('#ffffff'), g2 = C('#d2dacb'), rough = C('#e9e4cd');
  for (let i = -7; i < 7; i++) { const x0 = Math.max(-W2, i * 5), x1 = Math.min(W2, (i + 1) * 5); if (x1 > x0) B.grass.field(x0, x1, -H2, H2, 4, 34, height, 2.5, col(i & 1 ? g1 : g2), tone); } // mown bands
  for (let i = 0; i < 4; i++) B.grass.field(-W2, 27, H2 + i * 3, H2 + (i + 1) * 3, 24, 2, height, 2.5, i & 1 ? g2 : g1, tone); // the practice strip
  const outer = (x0, x1, z0, z1) => B.grass.field(x0, x1, z0, z1, Math.max(1, Math.round((x1 - x0) / 3)), Math.max(1, Math.round((z1 - z0) / 3)), height, 2.5, rough, tone);
  outer(-W2, 38, H2 + 12, 47); outer(27, 38, H2, H2 + 12); outer(-40, -W2, -26, 47); outer(-60, -40, 10, 47); outer(W2, 38, -26, H2); outer(42, 60, -26, -20); outer(42, 60, -14, 47); outer(-W2, W2, -26, -H2);
  const pave = (x0, x1, z0, z1, sh) => B.pave.field(x0, x1, z0, z1, Math.max(1, Math.round((x1 - x0) / 3)), Math.max(1, Math.round((z1 - z0) / 3)), height, 2.4, '#ffffff', sh || (() => 1));
  pave(38, 42, -26, 49); pave(-44, 60, -33.2, -26, (x, z) => 1 - .22 * sm(-30.5, -33, z)); pave(-44.2, -40, -26, 10, x => 1 - .2 * sm(-42.6, -44, x)); pave(42, 60, -20, -14);
  const kerb = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), h = Math.abs(x1 - x0) > Math.abs(z1 - z0); B.wall.box((x0 + x1) / 2, -.05, (z0 + z1) / 2, h ? L : .12, .075, h ? .12 : L, { col: '#d2d0c8', k: 1, ao: .7 }); };
  kerb(38, -26, 38, 47); kerb(42, -14, 42, 47); kerb(42, -26, 42, -20); kerb(-40, -26, 38, -26); kerb(-40, -26, -40, 10);
  const LW = .11, ln = (x0, z0, x1, z1, w = LW) => { const L = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / L * w / 2, nz = (x1 - x0) / L * w / 2, y = .006, n = Math.max(1, Math.round(L / 2)); for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, P = (t, s) => [lerp(x0, x1, t) + nx * s, y, lerp(z0, z1, t) + nz * s], s = R(.86, 1); B.lines.quad(P(a, 1), P(b, 1), P(b, -1), P(a, -1), [0, 0, 1, 1], '#f1f1e8', [s, s, s, s], [0, 1, 0]); } };
  const arc = (x, z, r, a, b, n) => { for (let i = 0; i < n; i++) { const p = lerp(a, b, i / n), q = lerp(a, b, (i + 1) / n); ln(x + Math.cos(p) * r, z + Math.sin(p) * r, x + Math.cos(q) * r, z + Math.sin(q) * r); } };
  const rect = (x0, x1, z0, z1) => { ln(x0, z0, x1, z0); ln(x1, z0, x1, z1); ln(x1, z1, x0, z1); ln(x0, z1, x0, z0); };
  rect(-30, 30, -20, 20); ln(0, -20, 0, 20); arc(0, 0, 6, 0, Math.PI * 2, 40);
  for (const s of [-1, 1]) { rect(Math.min(s * 30, s * 19), Math.max(s * 30, s * 19), -12.5, 12.5); rect(Math.min(s * 30, s * 26), Math.max(s * 30, s * 26), -7, 7); const a = Math.acos(2.2 / 5.5); arc(s * 21.2, 0, 5.5, (s > 0 ? Math.PI : 0) - a, (s > 0 ? Math.PI : 0) + a, 14); ln(s * 21.2 - .12, 0, s * 21.2 + .12, 0, .24); for (const q of [-1, 1]) arc(s * 30, q * 20, .9, s > 0 ? (q > 0 ? Math.PI : Math.PI / 2) : (q > 0 ? -Math.PI / 2 : 0), s > 0 ? (q > 0 ? Math.PI * 1.5 : Math.PI) : (q > 0 ? 0 : Math.PI / 2), 6); }
  ln(-.12, 0, .12, 0, .24); rect(-15, 15, 25, 33);

  /* ---------- goals, ball-stop nets, flags, masts ---------- */
  const net = [], nets2 = [], goals = [];
  for (const s of [1, -1]) { K.goal(B.metal, net, s * 30, 0, 0, s * Math.PI / 2, 7.32, 2.44, 2); goals.push({ x: s * 30, z: 0, yaw: s * Math.PI / 2, w: 7.32, h: 2.44, d: 2 }); blob(s * 31, 0, 1.4, 4.3, 0, .35);
    for (let i = 0; i <= 5; i++) { const z = -12.5 + i * 5; B.metal.rod([s * 35.5, 0, z], [s * 35.5, 6, z], .055, '#5c6f64', { sides: 6, cap: 1, ao: .7 }); blob(s * 35.5, z, .28, .28); } B.metal.rod([s * 35.5, 6, -12.5], [s * 35.5, 6, 12.5], .018, DK); K.net(nets2, [s * 35.5, .05, -12.5], [0, 0, 25], [0, 5.95, 0], 100, 24); box(s * 35.5, 0, .1, 12.6, 6, 0, { noCam: true });
    for (const q of [-1, 1]) { B.metal.rod([s * 30, 0, q * 20], [s * 30, 1.5, q * 20], .018, '#f3f3ec', { sides: 5, cap: 1 }); const e = [[s * 30, 1.48, q * 20], [s * 30 + .4, 1.36, q * 20 + .05], [s * 30, 1.2, q * 20]]; for (const d of [1, -1]) B.metal.quad(d > 0 ? e[0] : e[2], d > 0 ? e[2] : e[0], e[1], e[1], [0, 0, 1, 1], GN); post(s * 30, q * 20, .04, 1.5); blob(s * 30, q * 20, .16, .16); } }
  for (const x of [-35, 35]) for (const z of [-24.6, 24.6]) { // floodlight masts
    B.metal.lathe(x, 0, z, [[.42, 0], [.42, .16], [.2, .18], [.17, 5], [.09, 17.6]], 10, '#a7adab', { ao: .55 }); post(x, z, .42, 16); blob(x, z, .95, .95); const sx = -Math.sign(x), sz = -Math.sign(z), ry = Math.atan2(sx, sz), F = frame(Math.sin(ry), Math.cos(ry), x, z);
    for (const y of [16.7, 17.5]) { B.metal.rod(F.P(-1.6, y, .12), F.P(1.6, y, .12), .05, '#8d9492', { sides: 5 }); for (let i = 0; i < 4; i++) { const u = -1.2 + i * .8; fbox(B.metal, F, u, y - .2, .16, .58, .44, .2, { col: '#5b6262', under: 1, skip: '' }); fquad(B.metal, F, u, y - .16, .365, .5, .36, [0, 0, 1, 1], '#dfe9ee'); } }
  }

  /* ---------- the slalom and training kit ---------- */
  const cones = []; for (let i = 0; i < 8; i++) { const x = -8.4 + i * 2.4, z = 29; cones.push({ x, z }); B.prop.box(x, 0, z, .34, .025, .34, { r: A.white, col: '#d8622c' }); B.prop.lathe(x, .02, z, [[.13, 0], [.09, .16], [.06, .28], [.03, .42], [.001, .425]], 12, '#e46a2e', { rect: A.white }); B.prop.lathe(x, .02, z, [[.0945, .15], [.063, .28]], 12, '#f4f2ea', { rect: A.white, ao: 1 }); blob(x, z, .34, .34); }
  for (let i = 0; i < 14; i++) { const x = -13 + (i % 7) * .9, z = i < 7 ? 25.9 : 27.1; if (i < 12) B.prop.lathe(x + R(-.05, .05), 0, z, [[.1, 0], [.045, .055], [.04, .055]], 10, i % 2 ? '#f0f0e8' : '#4a9a68', { rect: A.white }); } // flat markers
  for (let i = 0; i <= 10; i++) B.lines.box(6 + i * .45, 0, 32, .04, .02, .5, { col: '#e9e4c8' }); for (const q of [-1, 1]) B.lines.box(8.25, 0, 32 + q * .25, 4.54, .02, .03, { col: '#4a9a68' }); // agility ladder
  const mannequin = (x, z, ry) => { // free-kick dummy: a flat moulded figure on a sprung foot
    const F = frame(Math.sin(ry), Math.cos(ry), x, z), o = [[0, .1], [.12, .11], [.16, .5], [.17, .86], [.23, 1.05], [.25, 1.36], [.2, 1.5], [.075, 1.56], [.075, 1.6], [.11, 1.66], [.12, 1.76], [.09, 1.86], [0, 1.9]];
    for (let i = 0; i < o.length - 1; i++) { const [a, p] = o[i], [b, q] = o[i + 1], cc = q > .9 && q <= 1.5 ? '#3f9063' : '#e9ebe4'; for (const s of [1, -1]) { const e = .035 * s, P = [F.P(-a * s, p, e), F.P(a * s, p, e), F.P(b * s, q, e), F.P(-b * s, q, e)]; B.prop.quad(...P, A.white, cc, [.9, .9, 1, 1]); const S1 = [F.P(a * s, p, .035), F.P(a * s, p, -.035), F.P(b * s, q, -.035), F.P(b * s, q, .035)]; B.prop.quad(...(s > 0 ? S1 : [S1[1], S1[0], S1[3], S1[2]]), A.white, cc, [.6, .6, .7, .7]); } }
    B.prop.lathe(x, 0, z, [[.24, 0], [.24, .05], [.05, .09], [.04, .14]], 12, DK, { rect: A.white }); blob(x, z, .5, .34, ry); post(x, z, .24, 1.9); };
  for (let i = 0; i < 4; i++) mannequin(-19.6 + i * .12, 6.2 + i * .62, Math.PI / 2 + .18); mannequin(20.4, 25.6, .3); mannequin(21.3, 25.4, -.1); mannequin(22.2, 25.7, .15);
  const ballTex = A.white; const ballAt = (x, y, z, r = .11) => { const o = 5; B.prop.lathe(x, y - r, z, [[.001, 0], [r * .7, r * .3], [r, r], [r * .7, r * 1.7], [.001, r * 2]], 10, '#f2f2ec', { rect: ballTex, ao: .55 }); for (let i = 0; i < o; i++) { const a = i * 1.2566 + x * 9, u = [Math.cos(a) * .82, .42 * (i % 2 ? 1 : .5), Math.sin(a) * .82], c = [x + u[0] * r * 1.03, y + u[1] * r * 1.03, z + u[2] * r * 1.03], s = r * .34, tx = -Math.sin(a) * s, tz = Math.cos(a) * s; B.prop.quad([c[0] + tx, c[1] - s * .8, c[2] + tz], [c[0] - tx, c[1] - s * .8, c[2] - tz], [c[0] - tx * .8, c[1] + s * .8, c[2] - tz * .8], [c[0] + tx * .8, c[1] + s * .8, c[2] + tz * .8], A.white, '#2b2f31'); } };
  { // ball rack
    const x = 18, z = 25.4; for (const u of [-.95, .95]) for (const d of [-.24, .24]) B.prop.rod([x + u, 0, z + d], [x + u, 1.25, z + d * .6], .022, '#6d7472', { sides: 6, rect: A.white }); for (const y of [.28, .66, 1.04]) { for (const d of [-.13, .13]) B.prop.rod([x - .95, y, z + d], [x + .95, y, z + d], .014, '#6d7472', { sides: 5, rect: A.white }); for (let i = 0; i < 7; i++) if (y < 1 || i % 3) ballAt(x - .78 + i * .26, y + .085, z); } blob(x, z, 1.35, .6); box(x, z, 1, .28, 1.2); }
  for (const [x, z] of [[15.4, 26.2], [15.75, 26.45], [15.3, 26.6], [-22.3, 8.2]]) { ballAt(x, .11, z); blob(x, z, .17, .17); }
  const crate = (x, z, ry, c) => { B.prop.box(x, 0, z, .62, .3, .4, { ry, r: A.white, col: c, ao: .55 }); for (let i = 0; i < 6; i++) { const u = -.2 + (i % 3) * .2, d = i < 3 ? -.09 : .09, X = x + u * Math.cos(ry) + d * Math.sin(ry), Z = z - u * Math.sin(ry) + d * Math.cos(ry); B.prop.lathe(X, .2, Z, [[.035, 0], [.035, .17], [.015, .2], [.015, .235], [.001, .24]], 8, i % 2 ? '#dfeee6' : '#7fb894', { rect: A.white }); } blob(x, z, .5, .36, ry); box(x, z, .31, .2, .4, ry); };
  crate(13.2, 34.6, .2, GN); crate(-4.2, -23, -.1, GN);
  const bench = (x, z, ry) => { const c = Math.cos(ry), s = Math.sin(ry); for (let i = 0; i < 3; i++) { const d = -.18 + i * .16; B.prop.box(x + d * s, .43, z + d * c, 2, .045, .13, { ry, r: A.wood, col: '#b98f60', under: 1 }); } for (let i = 0; i < 2; i++) B.prop.box(x - .3 * s, .62 + i * .17, z - .3 * c, 2, .13, .04, { ry, r: A.wood, col: '#b98f60', under: 1 }); for (const e of [-.8, .8]) { B.prop.box(x + e * c, 0, z - e * s, .06, .43, .42, { ry, r: A.white, col: DK }); B.prop.box(x + e * c - .3 * s, .4, z - e * s - .3 * c, .05, .52, .05, { ry, r: A.white, col: DK }); } blob(x, z, 1.35, .52, ry); box(x - .06 * s, z - .06 * c, 1, .3, .9, ry); };
  bench(-6, 35.4, Math.PI); bench(2.5, 35.4, Math.PI); bench(10, 35.4, Math.PI); bench(-12, -31.4, 0); bench(27, -31.4, 0); bench(-34, 14, Math.PI / 2);
  const dugout = (x, z) => { const w = 5.6; // curved clear shelter over a row of white seats
    B.prop.box(x, 0, z, w, .12, 1.5, { r: A.white, col: '#b9bcb6' }); for (let i = 0; i < 7; i++) { const u = x - w / 2 + .5 + i * .765; B.prop.box(u, .42, z - .25, .5, .09, .44, { r: A.white, col: '#f0f1ec', under: 1 }); B.prop.box(u, .5, z - .47, .5, .5, .07, { r: A.white, col: '#f0f1ec' }); B.prop.box(u, .12, z - .3, .08, .32, .2, { r: A.white, col: DK }); }
    const pr = [[-.75, .1], [-.8, 1], [-.72, 1.6], [-.45, 1.98], [0, 2.14], [.62, 2.16]]; for (let i = 0; i < pr.length - 1; i++) { const [a, p] = pr[i], [b, q] = pr[i + 1], L = x - w / 2, Q = x + w / 2; B.prop.quad([Q, p, z + a], [L, p, z + a], [L, q, z + b], [Q, q, z + b], A.white, i === 0 ? GN : '#c4d6d2', [.8, .8, 1, 1]); B.prop.quad([L, p, z + a + .02], [Q, p, z + a + .02], [Q, q, z + b + .02], [L, q, z + b + .02], A.white, i === 0 ? '#25603f' : '#8ba39d', [.7, .7, .8, .8]); for (const e of [L, x, Q]) B.prop.rod([e, p, z + a], [e, q, z + b], .035, WH, { sides: 5, rect: A.white }); }
    for (const e of [x - w / 2, x + w / 2]) { B.prop.quad([e, .1, z + .1], [e, .1, z - .75], [e, 1.6, z - .72], [e, 1.9, z + .1], A.white, '#b4c8c2'); B.prop.quad([e, .1, z - .75], [e, .1, z + .1], [e, 1.9, z + .1], [e, 1.6, z - .72], A.white, '#b4c8c2'); B.prop.rod([e, .1, z + .6], [e, 2.16, z + .62], .03, WH, { sides: 5, rect: A.white }); }
    blob(x, z, 3.7, 1.5); foot(x - w / 2, z + .75, x + w / 2, z + .75, 0, 1, .4); box(x, z - .2, w / 2, .62, 2.1); };
  dugout(-9, -23.8); dugout(9, -23.8);

  /* ---------- the academy building ---------- */
  const face = (F, w, y0, h, c, sh = 1) => { const us = [0, .6, w - .6, w], vs = [y0, y0 + .5, y0 + 1.4, y0 + h - .5, y0 + h], sv = [.66, .8, .97, 1, .8], id = [], cc = C(c); for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) { const p = F.P(us[i], vs[j], 0); id.push(B.wall.v(p[0], p[1], p[2], F.nx, 0, F.nz, us[i] / 3, vs[j] / 3, cc, sv[j] * sh * (i % 3 ? 1 : .86))); } for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) { const a = id[j * 4 + i]; B.wall.i.push(a, a + 1, a + 5, a, a + 5, a + 4); } };
  const block = (x0, x1, z0, z1, h, c, y0 = 0) => { const w = x1 - x0, l = z1 - z0; face(frame(0, 1, x0, z1), w, y0, h, c); face(frame(0, -1, x1, z0), w, y0, h, c); face(frame(1, 0, x1, z1), l, y0, h, c); face(frame(-1, 0, x0, z0), l, y0, h, c); const t = y0 + h; B.wall.quad([x0, t - .3, z1], [x1, t - .3, z1], [x1, t - .3, z0], [x0, t - .3, z0], [0, 0, w / 3, l / 3], '#b9b8b0'); // roof with a metal parapet cap
    for (const [x, z, a, b] of [[(x0 + x1) / 2, z1, w + .16, .22], [(x0 + x1) / 2, z0, w + .16, .22], [x0, (z0 + z1) / 2, .22, l + .16], [x1, (z0 + z1) / 2, .22, l + .16]]) B.metal.box(x, t, z, a, .09, b, { col: '#c3c8c5', under: 1 }); };
  const window_ = (F, u, y, w, h, r) => { fquad(B.join, F, u, y, .02, w, h, r || pick([A.win, A.win2]), '#ffffff', [1, 1, .72, .72]); fbox(B.join, F, u, y - .08, 0, w + .2, .08, .14, { r: A.white, col: '#d5d7d2', under: 1 }); fbox(B.join, F, u, y + h, 0, w + .2, .07, .1, { r: A.white, col: '#d5d7d2', under: 1 }); for (const s of [-1, 1]) fbox(B.join, F, u + s * (w / 2 + .05), y, 0, .1, h, .1, { r: A.white, col: '#d5d7d2' }); };
  {
    const zf = -33.2; block(-20, -8, -46, zf, 4.2, WH); block(16, 30, -46, zf, 4.2, WH); block(-8, 16, -47, zf - .5, 5.6, '#fbfbf7');
    const F = frame(0, 1, -8, zf - .5), n = 12, w = 24; // glass front in twelve bays
    for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; fquad(B.glass, F, (i + .5) * 2, .18, .06, 2, 4, [a, 0, b, 1], '#ffffff', [.85, .85, .8, .8]); } for (let i = 0; i <= n; i++) fbox(B.metal, F, i * 2, .1, .03, .07, 4.1, .12, { col: '#dfe3e0' }); for (const y of [.1, 2.5, 4.16]) fbox(B.metal, F, 12, y, .03, w, .08, .11, { col: '#dfe3e0', under: 1 });
    for (const s of [-1, 1]) { fquad(B.join, F, 10 + s * .53, .06, .16, 1.04, 2.42, [s < 0 ? A.door[0] : (A.door[0] + A.door[2]) / 2, A.door[1], s < 0 ? (A.door[0] + A.door[2]) / 2 : A.door[2], A.door[3]], '#ffffff'); fbox(B.metal, F, 10 + s * 1.12, 0, .05, .1, 2.55, .18, { col: GN }); } fbox(B.metal, F, 10, 2.48, .05, 2.34, .12, .18, { col: GN, under: 1 });
    // canopy on slim columns, a green fascia line
    B.wall.box(4, 3.36, zf + 1.1, 25, .24, 3.3, { col: WH, k: 3, under: 1, ao: .72 }); B.metal.box(4, 3.42, zf + 2.76, 25, .1, .04, { col: GN }); for (const x of [-7.6, -1.8, 9.8, 15.6]) { B.metal.rod([x, 0, zf + 2.4], [x, 3.38, zf + 2.4], .075, '#eceeea', { sides: 10, ao: .6 }); blob(x, zf + 2.4, .28, .28); post(x, zf + 2.4, .1, 3.3); }
    B.shade.quad([-8.5, .012, zf + 3], [16.5, .012, zf + 3], [16.5, .012, zf - .5], [-8.5, .012, zf - .5], [.52, .3, .98, .97], '#ffffff', null, [0, 1, 0]);
    fbox(B.wall, F, 12, 0, 0, w, .12, .5, { col: '#c9c8c0', k: 2 });
    for (const [x0, u0] of [[-20, 12], [16, 14]]) { const Q = frame(0, 1, x0, zf), m = Math.round(u0 / 3); for (let i = 0; i < m; i++) window_(Q, (i + .5) * u0 / m, 1, 2, 1.7); fbox(B.metal, Q, u0 / 2, 3.42, 0, u0, .1, .05, { col: GN }); fbox(B.wall, Q, u0 / 2, 0, 0, u0, .3, .05, { col: '#a9aaa4', k: 2 }); foot(x0, zf + .05, x0 + u0, zf + .05, 0, 1, .8); }
    for (const [x, z, h] of [[-3, -40, 1.1], [10, -41, .9], [22, -39, .8]]) { B.metal.box(x, h > 1 ? 5.3 : h > .85 ? 5.3 : 3.9, z, 2.2, h, 1.6, { col: '#b8bdba' }); }
    box(5, -40, 25, 6.8, 5); for (const [a, b] of [[-44, -20], [30, 46.4]]) { B.wall.box((a + b) / 2, 0, zf, b - a, 1.5, .3, { col: WH, k: 3, ao: .65 }); B.metal.box((a + b) / 2, 1.5, zf, b - a + .1, .07, .4, { col: '#c3c8c5', under: 1 }); box((a + b) / 2, zf, (b - a) / 2, .16, 2.4); foot(a, zf + .16, b, zf + .16, 0, 1, .7); }
  }
  { // dormitory: two storeys, small balconies, an outside door
    const x1 = -44.2, x0 = -55, z0 = -21, z1 = 9; block(x0, x1, z0, z1, 6.8, '#f2efe6'); const F = frame(1, 0, x1, z1), n = 10, L = 30; fbox(B.wall, F, L / 2, 0, 0, L, .4, .06, { col: '#a9aaa4', k: 2 }); fbox(B.wall, F, L / 2, 3.25, 0, L, .16, .08, { col: '#d8d8d0', k: 2, under: 1 });
    for (let i = 0; i < n; i++) { const u = (i + .5) * L / n; if (i === 5) { fquad(B.join, F, u, .14, .03, 1.7, 2.3, A.door, '#ffffff'); fbox(B.metal, F, u, 2.46, 0, 2.2, .12, 1.1, { col: GN, under: 1 }); fbox(B.wall, F, u, 0, 0, 2.3, .14, .9, { col: '#c9c8c0', k: 2 }); for (const s of [-1, 1]) fbox(B.metal, F, u + s * .92, .1, 0, .12, 2.36, .1, { col: GN }); } else window_(F, u, 1.05, 1.35, 1.35);
      window_(F, u, 3.72, 1.35, 2, A.win); fbox(B.wall, F, u, 3.5, 0, 2, .14, .62, { col: '#e4e3dc', k: 2, under: 1, ao: .7 }); for (const y of [4.45, 4.1]) B.metal.rod(F.P(u - 1, y, .6), F.P(u + 1, y, .6), .018, '#e6e9e6'); for (let k = 0; k <= 10; k++) B.metal.rod(F.P(u - 1 + k * .2, 3.64, .6), F.P(u - 1 + k * .2, 4.45, .6), k % 10 ? .008 : .02, '#e6e9e6', { sides: 3 }); for (const s of [-1, 1]) B.metal.rod(F.P(u + s, 4.45, 0), F.P(u + s, 4.45, .6), .018, '#e6e9e6'); if (i === 2 || i === 7) for (let k = 0; k < 3; k++) { const c = pick(['#4a9a68', '#f4f4ee', '#8fb7a0']); const a = F.P(u - .7 + k * .5, 3.95, .625), b = F.P(u - .3 + k * .5, 3.95, .625), t = F.P(u - .3 + k * .5, 4.46, .625), s = F.P(u - .7 + k * .5, 4.46, .625); B.join.quad(a, b, t, s, A.white, c, [.85, .85, 1, 1]); } }
    for (const [nx, nz, x, z] of [[0, 1, x0, z1], [0, -1, x1, z0]]) { const Q = frame(nx, nz, x, z); for (let i = 0; i < 3; i++) for (const y of [1.05, 3.9]) window_(Q, 1.8 + i * 3.6, y, 1.2, 1.35); }
    foot(x1 + .05, z1, x1 + .05, z0, 1, 0, .9); foot(x0, z1 + .05, x1, z1 + .05, 0, 1, .9); box((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, 15, 7); const c = F.P(16.5, 0, .45); box(c[0], c[2], .45, 1.15, .14); }
  { // noticeboard with a small roof
    const x = 19.4, z = -29.6, F = frame(0, 1, x, z); for (const s of [-1, 1]) { fbox(B.prop, F, s * 1.02, 0, -.05, .1, 2.15, .1, { r: A.wood, col: '#8d6f4c', skip: '' }); blob(x + s * 1.02, z, .22, .22); } fbox(B.prop, F, 0, .85, -.04, 1.96, 1.12, .07, { r: A.wood, col: '#8d6f4c', under: 1, skip: '' }); fquad(B.prop, F, 0, .91, .035, 1.84, 1, A.papers, '#ffffff'); for (const s of [-1, 1]) B.prop.quad([x - 1.25 * s, 2.08, z + .32 * s], [x + 1.25 * s, 2.08, z + .32 * s], [x + 1.25 * s, 2.3, z], [x - 1.25 * s, 2.3, z], A.wood, GN, [.8, .8, 1, 1]); B.prop.quad([x - 1.25, 2.07, z - .32], [x + 1.25, 2.07, z - .32], [x + 1.25, 2.07, z + .32], [x - 1.25, 2.07, z + .32], A.wood, '#5b6a5c', [.6, .6, .6, .6]); box(x, z, 1.1, .09, 2.1, 0, { noCam: true }); }
  for (const [x, z] of [[-4.6, -31.4], [12.4, -31.4], [-41.2, -9.2], [-41.2, -2.2], [36.6, 43.6], [43.4, 43.6]]) { B.wall.box(x, 0, z, .8, .62, .8, { col: '#dadad2', k: 2, ao: .6 }); B.leaf.leaves(rnd, x, .85, z, .42, .36, .42, 46, .42, K.FOL.leaf, '#7d9c5c', '#a3bb78', { lo: -.2, dark: .5 }); blob(x, z, .72, .72); box(x, z, .4, .4, .9); }

  /* ---------- fences and gates ---------- */
  const fence = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 2.8)), hor = Math.abs(x1 - x0) > Math.abs(z1 - z0); B.fence.quad([x0, .08, z0], [x1, .08, z1], [x1, 2.25, z1], [x0, 2.25, z0], [0, 0, L / .2, 9], '#ffffff'); for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), z = lerp(z0, z1, i / n); B.metal.rod([x, 0, z], [x, 2.35, z], .035, '#4c7a5e', { sides: 5, cap: 1, ao: .7 }); blob(x, z, .18, .18); } B.metal.rod([x0, 2.25, z0], [x1, 2.25, z1], .022, '#4c7a5e'); B.wall.box((x0 + x1) / 2, -.02, (z0 + z1) / 2, hor ? L : .2, .14, hor ? .2 : L, { col: '#bdbcb4', k: 2, ao: .7 }); box((x0 + x1) / 2, (z0 + z1) / 2, hor ? L / 2 : .06, hor ? .06 : L / 2, 2.3); };
  fence(-44.2, 46.4, 37.4, 46.4); fence(42.6, 46.4, 46.4, 46.4); fence(46.4, 46.4, 46.4, -13.4); fence(46.4, -20.6, 46.4, -33.2); fence(-44.2, 9.2, -44.2, 46.4);
  const gate = (x, z, nx, nz, w) => { const F = frame(nx, nz, x, z); for (const s of [-1, 1]) { fbox(B.wall, F, s * (w / 2 + .3), 0, -.3, .6, 2.7, .6, { col: WH, k: 3, skip: '', ao: .65 }); fbox(B.metal, F, s * (w / 2 + .3), 2.7, -.36, .72, .1, .72, { col: '#c3c8c5', under: 1, skip: '' }); fbox(B.metal, F, s * (w / 2 + .3), 2.05, .31, .6, .12, .02, { col: GN }); const p = F.P(s * (w / 2 + .3), 0, 0); blob(p[0], p[2], .75, .75); box(p[0], p[2], .32, .32, 2.8); }
    for (const y of [.12, 1.1, 2.0]) B.metal.rod(F.P(-w / 2, y, 0), F.P(w / 2, y, 0), .032, GN, { sides: 5 }); const n = Math.round(w / .14); for (let i = 0; i <= n; i++) B.metal.rod(F.P(-w / 2 + i / n * w, .12, 0), F.P(-w / 2 + i / n * w, 2.0, 0), i % 14 ? .011 : .03, GN, { sides: i % 14 ? 3 : 5 }); const c = F.P(0, 0, 0); box(c[0], c[2], Math.abs(nz) * w / 2 + .05, Math.abs(nx) * w / 2 + .05, 2); };
  gate(40, 46.4, 0, -1, 4); gate(46.4, -17, -1, 0, 6);
  for (let i = 0; i < 230; i++) { const k = i % 4, t = rnd(), x = k === 0 ? lerp(-44, 37, t) : k === 1 ? 46.1 : k === 2 ? -43.9 : lerp(-32, 36, t), z = k === 0 ? 46.1 - rnd() * .5 : k === 1 ? lerp(-12, 46, t) : k === 2 ? lerp(10, 46, t) : 36.4 + rnd() * .6, s = R(.3, .62), a = rnd() * 3.14, c = Math.cos(a) * s * .6, q = Math.sin(a) * s * .6, sh = R(.8, 1.1), P = [[x - c, -.03, z - q], [x + c, -.03, z + q], [x + c, s, z + q], [x - c, s, z - q]], n = [0, 1, 0]; B.leaf.quad(P[0], P[1], P[2], P[3], K.FOL.grass[0], '#a7b46c', [.5, .5, sh, sh], n); B.leaf.quad(P[1], P[0], P[3], P[2], K.FOL.grass[0], '#a7b46c', [.5, .5, sh, sh], n); } // unmown tufts

  /* ---------- stone pines and cork oaks ---------- */
  const tube = (b, pts, r, rect) => { for (let i = 0; i < pts.length - 1; i++) b.rod(pts[i], pts[i + 1], r[i], '#ffffff', { sides: 8, r1: r[i + 1], rect, ao: i ? 1 : .6 }); };
  const pine = () => { // bare leaning trunk, forked, under a wide flat umbrella
    const b = new Batch(), h = R(6.6, 8.2), lx = R(-.7, .7), lz = R(-.5, .5), f = [lx, h * .66, lz], w = R(2.9, 3.6); tube(b, [[0, -.1, 0], [lx * .25, h * .3, lz * .4], f], [.3, .23, .19], K.FOL.bark); const L = [[lx, h + .55, lz, 1]];
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + R(-.3, .3), d = w * R(.55, .72); L.push([lx + Math.cos(a) * d, h + R(-.15, .35), lz + Math.sin(a) * d, R(.8, 1)]); } for (const q of L) { const m = [lerp(f[0], q[0], .5), lerp(f[1], q[1], .62), lerp(f[2], q[2], .5)]; b.rod(f, m, .1, '#ffffff', { sides: 5, r1: .07, rect: K.FOL.bark }).rod(m, [q[0], q[1] - .1, q[2]], .07, '#ffffff', { sides: 5, r1: .03, rect: K.FOL.bark }); }
    for (const q of L) { b.lobe(rnd, q[0], q[1], q[2], 1.35 * q[3], .52 * q[3], 1.35 * q[3], K.FOL.dense, '#b9d08c', 8, 4); b.leaves(rnd, q[0], q[1] + .04, q[2], 1.6 * q[3], .72 * q[3], 1.6 * q[3], 30, 1.15, K.FOL.pine, '#93ae68', '#bccd8a', { lo: -.75, dark: .5 }); } return b; };
  const oak = () => { // short thick trunk, stripped cork below, a broad broken crown
    const b = new Batch(), h = R(2, 2.6), lx = R(-.3, .3), f = [lx, h, R(-.3, .3)]; b.rod([0, -.1, 0], [lx * .6, h * .62, f[2] * .6], .4, '#d9ae90', { sides: 9, r1: .33, rect: K.FOL.cork, ao: .6 }); b.rod([lx * .6, h * .6, f[2] * .6], f, .37, '#ffffff', { sides: 9, r1: .3, rect: K.FOL.cork }); const L = [[lx, h + 2.6, f[2], 1.1]];
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + R(-.4, .4), d = R(1.5, 2.3); L.push([lx + Math.cos(a) * d, h + R(1, 2.1), f[2] + Math.sin(a) * d, R(.8, 1.1)]); } for (const q of L) b.rod(f, [q[0], q[1], q[2]], .2, '#ffffff', { sides: 6, r1: .06, rect: K.FOL.cork });
    for (const q of L) { b.lobe(rnd, q[0], q[1], q[2], 1.05 * q[3], .82 * q[3], 1.05 * q[3], K.FOL.dense, '#adc286', 8, 5); b.leaves(rnd, q[0], q[1], q[2], 1.35 * q[3], 1.08 * q[3], 1.35 * q[3], 52, .8, K.FOL.leaf, '#8a9d66', '#b2be88', { lo: -.85, dark: .5 }); } return b; };
  const kinds = [pine(), pine(), oak(), oak()], spots = [[], [], [], []], put = (k, x, z, s, solid) => { spots[k].push([x, z, s, rnd() * 6.283]); if (solid) { post(x, z, k < 2 ? .34 * s : .45 * s, 6); blob(x, z, .9 * s, .9 * s); if (x > -44 && x < 46) { const r = (k < 2 ? 3.9 : 3.2) * s; blob(x - r * .75, z - r * .65, r * 1.25, r, .7, 1); } } };
  for (const [k, x, z, s] of [[0, -38.4, 17, 1], [2, -39.4, 27, 1.05], [1, -37.6, 37.5, 1.1], [3, -26, 41.5, 1], [2, -10, 41.8, .92], [0, 4, 41.8, .95], [3, 16, 42.2, .95], [2, 36, 5, .8], [3, 44.2, 30, .7], [0, -36.6, -23.9, .8]]) put(k, x, z, s, true);
  for (let i = 0; i < 44; i++) { const e = i % 4, t = rnd(); const x = e === 0 ? R(50, 74) : e === 1 ? R(-80, -58) : lerp(-60, 66, t), z = e === 0 ? lerp(-12, 60, t) : e === 1 ? R(-40, 60) : e === 2 ? R(51, 72) : R(-74, -52); if (Math.abs(x - 40) < 7 && z > 40) continue; if (e === 0 && Math.abs(z + 17) < 8) continue; put((rnd() * 4) | 0, x, z, R(.85, 1.3)); }
  const mt = new THREE.Matrix4(), q = new THREE.Quaternion(), pv = new THREE.Vector3(), sv = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  kinds.forEach((b, k) => { const im = new THREE.InstancedMesh(b.geometry(), M.leaf, spots[k].length); im.name = (k < 2 ? 'pine' : 'oak') + k; im.frustumCulled = false; spots[k].forEach((o, i) => im.setMatrixAt(i, mt.compose(pv.set(o[0], 0, o[1]), q.setFromAxisAngle(up, o[3]), sv.set(o[2], o[2], o[2])))); group.add(im); });

  /* ---------- the plain, far trees, hills, a few clouds ---------- */
  { const b = new Batch(), hh = (x, z) => { const d = Math.max(Math.abs(x) - 62, Math.abs(z) - 62, 0), r = Math.hypot(x, z); return -.12 + sm(20, 160, d) * (2.4 * Math.sin(x * .017) + 2 * Math.sin(z * .021 + 1)) + sm(330, 900, r) * (62 + 34 * Math.sin(Math.atan2(z, x) * 5 + 1) + 20 * Math.sin(Math.atan2(z, x) * 13)); };
    const xs = []; for (let i = -20; i <= 20; i++) xs.push(Math.sign(i) * Math.pow(Math.abs(i) / 20, 2.1) * 1250); const a1 = C('#8c9a5a'), a2 = C('#b9a768'), a3 = C('#6f8450'), t = new THREE.Color(); for (const z of xs) for (const x of xs) { const e = 8, a = hh(x - e, z) - hh(x + e, z), d = hh(x, z - e) - hh(x, z + e), l = Math.hypot(a, 2 * e, d), n = N(x / 2600 + .5, z / 2600 + .5, 28); t.copy(a1).lerp(n > .5 ? a2 : a3, Math.abs(n - .5) * 2); b.v(x, hh(x, z), z, a / l, 2 * e / l, d / l, 0, 0, t, 1); } const n = xs.length; for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, c = a + n; b.i.push(a, c, c + 1, a, c + 1, a + 1); } group.add(b.mesh(K.lam({}), 'plain'));
    const g = new Batch(); g.lobe(rnd, 0, 2.9, 0, 2.2, 1.6, 2.2, [0, 0, 1, 1], '#ffffff', 7, 4); g.lobe(rnd, 1.5, 2.4, .6, 1.4, 1.1, 1.4, [0, 0, 1, 1], '#ffffff', 6, 3); g.rod([0, -.5, 0], [0, 2, 0], .28, '#6b5a48', { sides: 4 }); const L = []; for (let i = 0; i < 900 && L.length < 330; i++) { const x = R(-420, 420), z = R(-420, 420), d = Math.hypot(x, z); if (Math.max(Math.abs(x), Math.abs(z)) < 84 || N(x / 900 + .5, z / 900 + .5, 16) < .46) continue; L.push([x, hh(x, z), z, R(1, 1.9)]); }
    const im = new THREE.InstancedMesh(g.geometry(), K.lam({}), L.length), c = new THREE.Color(); im.name = 'fartrees'; im.frustumCulled = false; L.forEach((o, i) => { im.setMatrixAt(i, mt.compose(pv.set(o[0], o[1], o[2]), q.setFromAxisAngle(up, rnd() * 6), sv.set(o[3], o[3] * R(.85, 1.15), o[3]))); im.setColorAt(i, c.set(pick(['#5c7244', '#6d8350', '#7b8d58', '#546b42']))); }); group.add(im);
    if (G.foliage) {
      const spSpots = [];
      for (let i = 0; i < 320 && spSpots.length < 90; i++) {
        const x = R(-240, 240), z = R(-240, 240);
        if (Math.abs(x) < 52 && Math.abs(z) < 52) continue;
        spSpots.push({ x, y: hh(x, z) - 0.1, z, scale: R(0.9, 1.45), rot: rnd() * 6.283, color: pick(['#d9e6c8', '#cbe0b7']) });
      }
      group.add(G.foliage.spruceInstanced(spSpots, { name: 'training-spruce' }));
    }
    const ct = G.canvasTex(512, 256, (g, W, H) => K.px(g, W, H, (u, v, o) => { const e = Math.max(0, 1 - Math.hypot((u - .5) * 2.1, (v - .55) * 2.5)), f = N.fbm(u, v, 5, 5); o[0] = 255; o[1] = 252; o[2] = 246; o[3] = 215 * sm(.42, .95, e * .75 + f * .62); })), cb = new Batch(); for (const [a, y, w, h] of [[-.5, 260, 520, 120], [.35, 330, 620, 130], [1.3, 240, 480, 90], [2.4, 300, 560, 120], [3.6, 250, 520, 100], [4.6, 320, 600, 130]]) { const d = 1050, x = Math.sin(a) * d, z = -Math.cos(a) * d, ux = Math.cos(a) * w * .8, uz = Math.sin(a) * w * .8; cb.quad([x - ux, y - h * .8, z - uz], [x + ux, y - h * .8, z + uz], [x + ux, y + h * .8, z + uz], [x - ux, y + h * .8, z - uz], [0, 0, 1, 1]); } const cm = cb.mesh(new THREE.MeshBasicMaterial({ map: ct, transparent: true, depthWrite: false, fog: false, opacity: .8, side: THREE.DoubleSide }), 'clouds'); cm.renderOrder = -1; cm.frustumCulled = false; group.add(cm);
  }

  let grassEdge = null;
  if (G.foliage) {
    grassEdge = G.foliage.grassField(
      { x0: -60, x1: 60, z0: -40, z1: 48 },
      () => 0,
      { count: 10000, seed: 2003, exclude: (x, z) => (x > -34 && x < 34 && z > -24 && z < 34) || (x > 37.5 && x < 42.5) || (z < -25.5), name: 'training-grass' }
    );
    group.add(grassEdge);
  }

  /* ---------- assemble ---------- */
  for (const k in B) { const m = B[k].mesh(M[k], k, k === 'grass' || k === 'pave' || k === 'lines' || k === 'wall'); if (k === 'prop') { m.castShadow = true; m.receiveShadow = true; } if (k === 'shade') m.renderOrder = 1; group.add(m); }
  group.add(K.lines(net, '#ffffff', .6, 'net'), K.lines(nets2, '#dfe6e0', .16, 'ballstop'));

  const at = (x, z, yaw) => ({ x, y: 0, z, yaw });
  const setDetail = l => { if (grassEdge) { grassEdge.userData.full = grassEdge.userData.full || grassEdge.count; grassEdge.count = Math.round(grassEdge.userData.full * (l === 'low' ? .2 : l === 'medium' ? .6 : 1)); } };
  return {
    group, spawn: { x: 39.6, z: 38, yaw: .72 }, height, bounds: { x0: -44.2, x1: 46.4, z0: -33.2, z1: 46.4 }, colliders, goals, cones, setDetail,
    anchors: { gate: at(40, 43.6, Math.PI), building: at(2, -29.2, 0), dorm: at(-41.4, -7.5, Math.PI / 2), noticeboard: at(19.4, -28, 0), slalomStart: at(-12.5, 29, -Math.PI / 2), slalomEnd: at(12.5, 29, -Math.PI / 2), shoot: at(12.5, 0, -Math.PI / 2), pitch: at(0, 0, 0), exit: at(43.6, -17, -Math.PI / 2) },
    sky: { top: '#4a8bcf', horizon: '#d3e2e8', bottom: '#b9c0a6', glow: '#ffdca0', glowDir: [.62, .3, .5], stars: 0, moon: false },
    light: { sun: 1.6, sunColor: '#ffecd0', sunDir: [.62, .55, .52], hemi: .8, hemiSky: '#c9def0', hemiGround: '#8f8c6c', exposure: 1.0, fog: '#cfdde2', fogDensity: .0017 },
    update() {},
    dispose() { K.dispose(group); }
  };
};
})();
