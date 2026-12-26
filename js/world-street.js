/* Santo Antonio, Funchal, at dusk: a hillside street of calcada, whitewashed houses and tiled roofs
   that opens on a small walled concrete court. Also defines G.envKit, the geometry and texture
   helpers shared with world-training.js (load this file first). */
(() => {
'use strict';
const Math = window.Math; // a local name: much quicker to reach inside the painting loops
const G = window.G = window.G || {};
G.worlds = G.worlds || {};

/* =====================================================================
   KIT: batched geometry with vertex colours, painted textures, foliage
   ===================================================================== */
const K = G.envKit = {};
const clamp = K.clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const lin = K.lin = (a, b, x) => clamp((x - a) / (b - a), 0, 1);
const sm = K.sm = (a, b, x) => { x = lin(a, b, x); return x * x * (3 - 2 * x); };
const lerp = K.lerp = (a, b, t) => a + (b - a) * t;
const cols = {};
const C = K.C = h => h.isColor ? h : cols[h] || (cols[h] = new THREE.Color(h));

/* tileable value noise, p cells per unit square */
K.noise = (rnd) => {
  const N = 64, g = new Float32Array(N * N); for (let i = 0; i < g.length; i++) g[i] = rnd();
  const n = (u, v, p) => { // u, v in 0..1, wraps
    const x = u * p, y = v * p, x0 = Math.floor(x) | 0, y0 = Math.floor(y) | 0; let fx = x - x0, fy = y - y0;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); p |= 0;
    let a = x0 % p, c = y0 % p; if (a < 0) a += p; if (c < 0) c += p;
    const b = (a + 1 === p ? 0 : a + 1) & 63, d = ((c + 1 === p ? 0 : c + 1) & 63) << 6; a &= 63; c = (c & 63) << 6;
    const q = g[c + a], r = g[d + a], s = q + (g[c + b] - q) * fx; return s + (r + (g[d + b] - r) * fx - s) * fy;
  };
  const T = 256, bake = {}; // fractal sums are baked once into 256 px tables, then read back smoothly
  /* the same numbers for a whole row of W pixels at once (u = x / W * su), which is many times quicker */
  n.row = (W, p, su = 1) => {
    const A = new Int32Array(W), E = new Int32Array(W), F = new Float64Array(W), out = new Float64Array(W), q = p | 0;
    for (let i = 0; i < W; i++) { const x = i / W * su * p, x0 = Math.floor(x), f = x - x0, a = x0 % q; F[i] = f * f * (3 - 2 * f); A[i] = a & 63; E[i] = (a + 1 === q ? 0 : a + 1) & 63; }
    return v => {
      const y = v * p, y0 = Math.floor(y); let fy = y - y0; fy = fy * fy * (3 - 2 * fy); const c0 = y0 % q, c = (c0 & 63) << 6, d = ((c0 + 1 === q ? 0 : c0 + 1) & 63) << 6;
      for (let i = 0; i < W; i++) { const a = A[i], b = E[i], f = F[i], m = g[c + a], r = g[d + a], s = m + (g[c + b] - m) * f; out[i] = s + (r + (g[d + b] - r) * f - s) * fy; }
      return out;
    };
  };
  const baked = (p, o) => {
    const t = new Float32Array(T * T), rows = [], amp = []; let a = .5, w = 0, q = p; for (let k = 0; k < o; k++) { rows.push(n.row(T, q)); amp.push(a); w += a; a *= .55; q *= 2; }
    for (let j = 0; j < T; j++) { const L = rows.map(r => r(j / T)); for (let i = 0; i < T; i++) { let s = 0; for (let k = 0; k < o; k++) s += L[k][i] * amp[k]; t[j * T + i] = s / w; } } return t;
  };
  n.frow = (W, p, o, su = 1) => {
    const t = bake[p * 10 + o] || (bake[p * 10 + o] = baked(p, o)), A = new Int32Array(W), E = new Int32Array(W), F = new Float64Array(W), out = new Float64Array(W);
    for (let i = 0; i < W; i++) { const x = i / W * su * T, x0 = Math.floor(x); F[i] = x - x0; A[i] = x0 & 255; E[i] = (x0 + 1) & 255; }
    return v => {
      const y = v * T, yf = Math.floor(y), fy = y - yf, y0 = (yf & 255) << 8, y1 = ((yf + 1) & 255) << 8;
      for (let i = 0; i < W; i++) { const f = F[i], a = t[y0 + A[i]], b = t[y1 + A[i]], c = a + (t[y0 + E[i]] - a) * f; out[i] = c + (b + (t[y1 + E[i]] - b) * f - c) * fy; }
      return out;
    };
  };
  n.fbm = (u, v, p, o) => {
    const key = p * 10 + o; let t = bake[key];
    if (!t) t = bake[key] = baked(p, o);
    const x = u * T, y = v * T, xf = Math.floor(x), yf = Math.floor(y), fx = x - xf, fy = y - yf, x0 = xf & 255, x1 = (xf + 1) & 255, y0 = (yf & 255) << 8, y1 = ((yf + 1) & 255) << 8, a = t[y0 + x0], b = t[y1 + x0], c = a + (t[y0 + x1] - a) * fx;
    return c + (b + (t[y1 + x1] - b) * fx - c) * fy;
  };
  return n;
};
/* per pixel painter: fn(u, v, out[r,g,b,a]) with v downwards. line(v), if given, runs once before each row */
K.px = (g, w, h, fn, line) => {
  const im = g.createImageData(w, h), d = im.data, o = [0, 0, 0, 255];
  for (let y = 0, i = 0; y < h; y++) { if (line) line(y / h); for (let x = 0; x < w; x++, i += 4) { o[3] = 255; fn(x / w, y / h, o, x, y); d[i] = o[0]; d[i + 1] = o[1]; d[i + 2] = o[2]; d[i + 3] = o[3]; } }
  g.putImageData(im, 0, 0);
};
/* a texture painted once and kept: building the same world again hands out a copy that shares the picture.
   The random numbers the painting used are skipped, so everything that follows stays exactly the same. */
const kept = {};
K.keep = (key, rnd, make) => {
  const v0 = rnd(), id = key + v0, had = kept[id]; let n = 0, first = true;
  if (had) { for (let i = 0; i < had.n; i++) rnd(); const t = had.t.clone(); t.userData = { canvas: had.pic }; t.needsUpdate = true; return t; }
  const t = make(() => { if (first) { first = false; return v0; } n++; return rnd(); }); if (!(G.gfx && G.gfx.level === 'low')) { const pic = t.userData.canvas; t.userData = {}; kept[id] = { t: t.clone(), n, pic }; t.userData = { canvas: pic }; } return t;
};

const UP = [0, 1, 0];
class Batch {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  v(x, y, z, nx, ny, nz, u, v, c, s) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(u, v); this.c.push(c.r * s, c.g * s, c.b * s); return this.p.length / 3 - 1; }
  /* corners counter-clockwise from the bottom left; r = [u0,v0,u1,v1]; s = four shades */
  quad(a, b, c, d, r, col, s, n) {
    col = C(col || '#ffffff'); s = s || [1, 1, 1, 1];
    if (!n) {
      const e = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], f = [d[0] - b[0], d[1] - b[1], d[2] - b[2]];
      n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
      const l = Math.hypot(n[0], n[1], n[2]) || 1; n[0] /= l; n[1] /= l; n[2] /= l;
    }
    const i = this.v(a[0], a[1], a[2], n[0], n[1], n[2], r[0], r[1], col, s[0]);
    this.v(b[0], b[1], b[2], n[0], n[1], n[2], r[2], r[1], col, s[1]);
    this.v(c[0], c[1], c[2], n[0], n[1], n[2], r[2], r[3], col, s[2]);
    this.v(d[0], d[1], d[2], n[0], n[1], n[2], r[0], r[3], col, s[3]);
    this.i.push(i, i + 1, i + 2, i, i + 2, i + 3); return this;
  }
  /* box: x,z centre, y bottom. o: ry, col, k (uv metres per tile), r (atlas rect), ao (shade at the foot), skip '+x-x+y-y+z-z', tilt */
  box(x, y, z, sx, sy, sz, o = {}) {
    const c = Math.cos(o.ry || 0), s = Math.sin(o.ry || 0), hx = sx / 2, hz = sz / 2, ao = o.ao === undefined ? .8 : o.ao, col = o.col, k = 1 / (o.k || 1), skip = o.skip || '';
    const P = (a, b, d) => [x + a * c + d * s, y + b, z - a * s + d * c];
    const f = (tag, A, B, D, E, w, h, sh) => { if (skip.indexOf(tag) < 0) this.quad(A, B, D, E, o.r || [0, y * k, w * k, (y + h) * k], col, sh); };
    const side = [ao, ao, 1, 1];
    f('+z', P(-hx, 0, hz), P(hx, 0, hz), P(hx, sy, hz), P(-hx, sy, hz), sx, sy, side);
    f('-z', P(hx, 0, -hz), P(-hx, 0, -hz), P(-hx, sy, -hz), P(hx, sy, -hz), sx, sy, side);
    f('+x', P(hx, 0, hz), P(hx, 0, -hz), P(hx, sy, -hz), P(hx, sy, hz), sz, sy, side);
    f('-x', P(-hx, 0, -hz), P(-hx, 0, hz), P(-hx, sy, hz), P(-hx, sy, -hz), sz, sy, side);
    f('+y', P(-hx, sy, hz), P(hx, sy, hz), P(hx, sy, -hz), P(-hx, sy, -hz), sx, sz);
    if (o.under) f('-y', P(-hx, 0, -hz), P(hx, 0, -hz), P(hx, 0, hz), P(-hx, 0, hz), sx, sz, [ao, ao, ao, ao]);
    return this;
  }
  /* round bar between two points */
  rod(a, b, r, col, o = {}) {
    const n = o.sides || 4, r1 = o.r1 === undefined ? r : o.r1, d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(d[0], d[1], d[2]) || 1; d[0] /= L; d[1] /= L; d[2] /= L;
    const q = Math.abs(d[1]) > .9 ? [1, 0, 0] : UP; let e = [d[1] * q[2] - d[2] * q[1], d[2] * q[0] - d[0] * q[2], d[0] * q[1] - d[1] * q[0]]; const m = Math.hypot(e[0], e[1], e[2]); e = e.map(v => v / m);
    const f = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]], cc = C(col || '#ffffff'), rr = o.rect || [0, 0, 1, 1], base = this.p.length / 3, ao = o.ao === undefined ? 1 : o.ao;
    for (let i = 0; i <= n; i++) {
      const t = i / n * Math.PI * 2 + .785, x = Math.cos(t), y = Math.sin(t), nx = e[0] * x + f[0] * y, ny = e[1] * x + f[1] * y, nz = e[2] * x + f[2] * y, u = lerp(rr[0], rr[2], i / n);
      this.v(a[0] + nx * r, a[1] + ny * r, a[2] + nz * r, nx, ny, nz, u, rr[1], cc, ao); this.v(b[0] + nx * r1, b[1] + ny * r1, b[2] + nz * r1, nx, ny, nz, u, rr[3], cc, 1);
    }
    for (let i = 0; i < n; i++) { const k = base + i * 2; this.i.push(k, k + 2, k + 3, k, k + 3, k + 1); }
    if (o.cap) for (const [ctr, rad, dir, off] of [[b, r1, 1, 1], [a, r, -1, 0]]) {
      const k = this.v(ctr[0], ctr[1], ctr[2], d[0] * dir, d[1] * dir, d[2] * dir, rr[0], rr[1], cc, 1);
      for (let i = 0; i <= n; i++) { const j = (base + i * 2 + off) * 3; this.v(this.p[j], this.p[j + 1], this.p[j + 2], d[0] * dir, d[1] * dir, d[2] * dir, rr[0], rr[1], cc, 1); }
      for (let i = 0; i < n; i++) dir > 0 ? this.i.push(k, k + 1 + i, k + 2 + i) : this.i.push(k, k + 2 + i, k + 1 + i);
    }
    return this;
  }
  /* turned shape: profile [[r,y],...] bottom to top */
  lathe(x, y, z, prof, n, col, o = {}) {
    const cc = C(col || '#ffffff'), rr = o.rect || [0, 0, 1, 1], base = this.p.length / 3, m = prof.length, H = prof[m - 1][1] || 1;
    for (let j = 0; j < m; j++) {
      const a = prof[Math.max(0, j - 1)], b = prof[Math.min(m - 1, j + 1)]; let nr = b[1] - a[1], ny = a[0] - b[0]; const l = Math.hypot(nr, ny) || 1; nr /= l; ny /= l;
      for (let i = 0; i <= n; i++) { const t = i / n * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); this.v(x + c * prof[j][0], y + prof[j][1], z - s * prof[j][0], c * nr, ny, -s * nr, lerp(rr[0], rr[2], i / n), lerp(rr[1], rr[3], j / (m - 1)), cc, lerp(o.ao === undefined ? .7 : o.ao, 1, clamp(prof[j][1] / Math.abs(H), 0, 1))); }
    }
    for (let j = 0; j < m - 1; j++) for (let i = 0; i < n; i++) { const k = base + j * (n + 1) + i, q = k + n + 1; this.i.push(k, k + 1, q + 1, k, q + 1, q); }
    return this;
  }
  /* height field patch, f(x,z) -> y, uv in metres / k, shade(x,z) */
  field(x0, x1, z0, z1, nx, nz, f, k, col, shade) {
    const cc = col && col.call ? null : C(col || '#ffffff'), base = this.p.length / 3, e = .15;
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = lerp(x0, x1, i / nx), z = lerp(z0, z1, j / nz); let a = f(x - e, z) - f(x + e, z), b = f(x, z - e) - f(x, z + e); const l = Math.hypot(a, 2 * e, b);
      this.v(x, f(x, z), z, a / l, 2 * e / l, b / l, x / k, -z / k, cc || C(col(x, z)), shade ? shade(x, z) : 1);
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = base + j * (nx + 1) + i, b = a + nx + 1; this.i.push(a, b, b + 1, a, b + 1, a + 1); }
    return this;
  }
  /* leaf cards on an ellipsoid, lit as one soft volume; both windings so nothing vanishes */
  leaves(rnd, x, y, z, rx, ry, rz, n, size, rects, ca, cb, o = {}) {
    const A = C(ca), B = C(cb), t = new THREE.Color();
    for (let q = 0; q < n; q++) {
      const lo = o.lo === undefined ? -.5 : o.lo, h = lo + (1 - lo) * rnd(), an = rnd() * 6.283, w = Math.sqrt(1 - h * h), nx = Math.cos(an) * w, nz = Math.sin(an) * w, k = .8 + rnd() * .3;
      const px = x + nx * rx * k, py = y + h * ry * k, pz = z + nz * rz * k, r = rects[(rnd() * rects.length) | 0], s = size * (.7 + rnd() * .6) / 2;
      // tangent frame, tilted a little from the surface
      let ax = -Math.sin(an) + (rnd() - .5) * .9, ay = (rnd() - .5) * .9, az = Math.cos(an) + (rnd() - .5) * .9; let l = Math.hypot(ax, ay, az); ax /= l; ay /= l; az /= l;
      const jx = nx + (rnd() - .5) * .8, jy = h + (rnd() - .5) * .8, jz = nz + (rnd() - .5) * .8; let bx = jy * az - jz * ay, by = jz * ax - jx * az, bz = jx * ay - jy * ax; l = Math.hypot(bx, by, bz) || 1; bx /= l; by /= l; bz /= l;
      const sp = rnd() * 6.283, cs = Math.cos(sp) * s, sn = Math.sin(sp) * s, ux = ax * cs + bx * sn, uy = ay * cs + by * sn, uz = az * cs + bz * sn, vx = bx * cs - ax * sn, vy = by * cs - ay * sn, vz = bz * cs - az * sn;
      const sh = lerp(o.dark || .45, 1.1, clamp((h * .5 + .5) * .75 + (k - .8), 0, 1)) * (.85 + rnd() * .3); t.copy(A).lerp(B, rnd());
      const nl = Math.hypot(nx, h + .25, nz), N = [nx / nl, (h + .25) / nl, nz / nl], a = [px - ux - vx, py - uy - vy, pz - uz - vz], b = [px + ux - vx, py + uy - vy, pz + uz - vz], c = [px + ux + vx, py + uy + vy, pz + uz + vz], d = [px - ux + vx, py - uy + vy, pz - uz + vz], S = [sh, sh, sh, sh];
      this.quad(a, b, c, d, r, t, S, N); const i = this.p.length / 3 - 4; this.i.push(i + 2, i + 1, i, i + 3, i + 2, i);
    }
    return this;
  }
  /* low-poly lobe: a noisy sphere, for the dark heart of a crown */
  lobe(rnd, x, y, z, rx, ry, rz, rect, col, seg = 8, rings = 5) {
    const base = this.p.length / 3, cc = C(col), j = []; for (let i = 0; i < seg * (rings + 1); i++) j.push(.86 + rnd() * .26);
    for (let r = 0; r <= rings; r++) for (let i = 0; i <= seg; i++) { const a = i / seg * 6.283, b = (r / rings - .5) * 3.1416, w = Math.cos(b), h = Math.sin(b), k = r === 0 || r === rings ? 1 : j[r * seg + i % seg]; this.v(x + Math.cos(a) * w * rx * k, y + h * ry * k, z - Math.sin(a) * w * rz * k, Math.cos(a) * w, h, -Math.sin(a) * w, lerp(rect[0], rect[2], i / seg), lerp(rect[1], rect[3], r / rings), cc, lerp(.72, 1.05, h * .5 + .5)); }
    for (let r = 0; r < rings; r++) for (let i = 0; i < seg; i++) { const k = base + r * (seg + 1) + i, q = k + seg + 1; this.i.push(k, k + 1, q + 1, k, q + 1, q); }
    return this;
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1)); g.computeBoundingSphere(); return g;
  }
  mesh(mat, name, recv) { const m = new THREE.Mesh(this.geometry(), mat); m.name = name; m.receiveShadow = !!recv; m.matrixAutoUpdate = false; return m; }
}
K.Batch = Batch;
K.lam = o => new THREE.MeshLambertMaterial(Object.assign({ vertexColors: true }, o));

/* atlas cell in a n x n grid, inset against bleeding */
K.cell = (n, x, y, w = 1, h = 1, e = .004) => [x / n + e, 1 - (y + h) / n + e, (x + w) / n - e, 1 - y / n - e];

/* ---------- textures shared by both worlds ---------- */
K.plaster = rnd0 => K.keep('plaster', rnd0, rnd => G.canvasTex(512, 512, (g, w, h) => { // limewash: trowel marks, blotches, hairline cracks; tiles both ways
  const n = K.noise(rnd), A = n.frow(w, 4, 5), B = n.frow(w, 24, 3), D = n.row(w, 60); let la, lb, lc;
  K.px(g, w, h, (u, v, o, x) => { const a = la[x], b = lb[x], c = lc[x], k = 206 + a * 52 + (b - .5) * 26 + (c - .5) * 12, st = Math.max(0, a - .62) * 70; o[0] = k; o[1] = k - 2 - st * .3; o[2] = k - 7 - st; }, v => { la = A(v); lb = B(v); lc = D(v); });
  g.strokeStyle = 'rgba(90,80,68,.22)'; g.lineWidth = 1;
  for (let i = 0; i < 7; i++) { let x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 7; k++) { x += (rnd() - .5) * 26; y += 6 + rnd() * 14; g.lineTo(x, y); } g.stroke(); }
}, { repeat: true }));
K.stone = (rnd0, base) => K.keep('stone' + base, rnd0, rnd => G.canvasTex(512, 512, (g, w, h) => { // coursed stone blocks, one tile = 2 m
  const n = K.noise(rnd), rows = 6, off = [], tone = []; for (let i = 0; i < rows; i++) { const c = []; let x = 0; while (x < .86) { c.push(x); x += .15 + rnd() * .14; } off.push(c); tone.push(c.map(() => .78 + rnd() * .4)); }
  const A = n.row(w, 40), B = n.frow(w, 12, 4); let la, lb;
  K.px(g, w, h, (u, v, o, x) => {
    const r = Math.floor(v * rows), fv = v * rows - r, c = off[r]; let k = c.length - 1; while (k > 0 && c[k] > u) k--; const x0 = c[k], x1 = k + 1 < c.length ? c[k + 1] : 1;
    const wob = (la[x] - .5) * .012, d = Math.min(u - x0 + wob, x1 - u + wob, fv / rows + wob, (1 - fv) / rows + wob), e = sm(.002, .011, d), hi = sm(.03, .008, (fv) / rows) * .12;
    const s = tone[r][k] * (.72 + lb[x] * .56) * lerp(.52, 1, e) + hi * e; o[0] = base[0] * s; o[1] = base[1] * s; o[2] = base[2] * s;
  }, v => { la = A(v); lb = B(v); });
}, { repeat: true }));
K.tiles = rnd0 => K.keep('tiles', rnd0, rnd => G.canvasTex(512, 512, (g, w, h) => { // clay canal tiles: 8 columns, 6 rows, one tile = 2 m
  const n = K.noise(rnd), t = []; for (let i = 0; i < 48; i++) t.push(.8 + rnd() * .34);
  const A = n.frow(w, 10, 4), B = n.frow(w, 5, 3), wavy = []; for (let c = 0; c < 8; c++) wavy.push(.06 * Math.sin(c * 2.4)); let la, lb;
  K.px(g, w, h, (u, v, o, x) => {
    const c = Math.floor(u * 8), fu = u * 8 - c, vv = v * 6 + wavy[c], r = Math.floor(vv), fv = vv - r, a = (fu - .5) * 2, ridge = Math.sqrt(Math.max(0, 1 - a * a * 1.15));
    let s = .3 + ridge * .72 + (a < 0 ? .1 : -.08) * ridge; s *= 1 - .5 * sm(.86, 1, fv); s *= 1 + .16 * sm(.12, 0, fv); s *= t[((r % 6 + 6) % 6) * 8 + c]; s *= .8 + la[x] * .42;
    const moss = Math.max(0, lb[x] - .58) * 1.6; o[0] = 186 * s * (1 - moss * .4); o[1] = 104 * s; o[2] = 72 * s;
  }, v => { la = A(v); lb = B(v); });
}, { repeat: true }));
K.shadow = () => { // left half: soft blob, right half: strip that fades away from a wall (dark at v = 0)
  const t = G.canvasTex(128, 64, (g, w, h) => K.px(g, w, h, (u, v, o) => { o[0] = 12; o[1] = 12; o[2] = 18; if (u < .5) { const d = Math.hypot(u * 4 - 1, v * 2 - 1); o[3] = 200 * Math.pow(clamp(1 - d, 0, 1), 1.1); } else o[3] = 165 * Math.pow(v, 2.2) * (v > .97 ? 1 : 1); }));
  return new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
};
/* foliage atlas, 4 x 4 cells of 256 px */
K.FOL = { leaf: [K.cell(4, 0, 0), K.cell(4, 1, 0)], pine: [K.cell(4, 2, 0), K.cell(4, 3, 0)], boug: [K.cell(4, 0, 1), K.cell(4, 1, 1)], fern: [K.cell(4, 2, 1)], ger: [K.cell(4, 3, 1)], bark: K.cell(4, 0, 2), cork: K.cell(4, 1, 2), dense: K.cell(4, 2, 2, 1, 1, .02), grass: [K.cell(4, 3, 2)], pot: K.cell(4, 0, 3, 1, 1, .02) };
K.foliage = rnd0 => new THREE.MeshLambertMaterial({ vertexColors: true, alphaTest: .45, map: K.keep('foliage', rnd0, rnd => G.canvasTex(1024, 1024, (g, W) => {
  const S = 256, n = K.noise(rnd), R = (a, b) => a + (b - a) * rnd();
  const leaf = (x, y, L, wd, a, f) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = f; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * .45, -wd, L, 0); g.quadraticCurveTo(L * .45, wd, 0, 0); g.fill(); g.restore(); };
  const grey = (a, b) => { const k = R(a, b) | 0; return `rgb(${k},${k},${(k * .92) | 0})`; };
  for (let c = 0; c < 2; c++) for (let i = 0; i < 150; i++) { const a = R(0, 6.28), d = Math.sqrt(rnd()) * 96; leaf(c * S + 128 + Math.cos(a) * d, 128 + Math.sin(a) * d, R(20, 34), R(6, 10), a + R(-1.2, 1.2), grey(120 + i * .5, 175 + i * .5)); }
  for (let c = 2; c < 4; c++) for (let q = 0; q < 34; q++) { const a0 = R(0, 6.28), d = Math.sqrt(rnd()) * 74, x = c * S + 128 + Math.cos(a0) * d, y = 128 + Math.sin(a0) * d; g.strokeStyle = grey(110 + q * 3, 160 + q * 2.6); g.lineWidth = 2.2; for (let i = 0; i < 15; i++) { const a = i / 15 * 6.28 + R(-.2, .2), L = R(26, 44); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); } }
  for (let c = 0; c < 2; c++) for (let i = 0; i < 120; i++) { const a = R(0, 6.28), d = Math.sqrt(rnd()) * 100, x = c * S + 128 + Math.cos(a) * d, y = S + 128 + Math.sin(a) * d; if (rnd() < .28) leaf(x, y, R(18, 28), 8, R(0, 6.28), `rgb(${R(60, 90) | 0},${R(96, 128) | 0},${R(48, 66) | 0})`); else { const k = R(.75, 1.05); for (let p = 0; p < 3; p++) leaf(x, y, R(14, 19), 8, a + p * 2.09, `rgb(${235 * k | 0},${74 * k | 0},${150 * k | 0})`); } }
  for (let i = 0; i < 26; i++) leaf(2 * S + 128, S + 246, R(120, 225), R(7, 12), -1.57 + R(-.85, .85), grey(120, 235));
  for (let i = 0; i < 80; i++) { const a = R(0, 6.28), d = Math.sqrt(rnd()) * 90, x = 3 * S + 128 + Math.cos(a) * d, y = S + 128 + Math.sin(a) * d; if (i < 50) { g.fillStyle = `rgb(${R(70, 100) | 0},${R(110, 150) | 0},${R(56, 76) | 0})`; g.beginPath(); g.arc(x, y, R(12, 19), 0, 6.29); g.fill(); } else { g.fillStyle = rnd() < .5 ? '#d8402f' : '#e8705a'; for (let p = 0; p < 6; p++) { g.beginPath(); g.arc(x + R(-9, 9), y + R(-9, 9), 5, 0, 6.29); g.fill(); } } }
  const part = (cx, cy, fn) => { const im = g.createImageData(S, S), o = [0, 0, 0, 255]; for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i += 4) { fn(x / S, y / S, o); im.data[i] = o[0]; im.data[i + 1] = o[1]; im.data[i + 2] = o[2]; im.data[i + 3] = 255; } g.putImageData(im, cx * S, cy * S); };
  part(0, 2, (u, v, o) => { const p = n(u + .05 * n(u, v, 8), v * .35, 14), f = n.fbm(u, v, 16, 3), s = .45 + sm(.3, .62, p) * .5 + (f - .5) * .5; o[0] = 176 * s; o[1] = 142 * s; o[2] = 116 * s; });
  part(1, 2, (u, v, o) => { const p = n(u + .08 * n(u, v, 6), v * .5, 16), f = n.fbm(u, v, 12, 4), s = .6 + sm(.25, .7, p) * .3 + (f - .5) * .4; o[0] = 158 * s; o[1] = 140 * s; o[2] = 124 * s; });
  part(2, 2, (u, v, o) => { const s = 60 + n.fbm(u, v, 14, 4) * 130; o[0] = s; o[1] = s; o[2] = s * .9; });
  for (let i = 0; i < 46; i++) { const x = 3 * S + R(20, 236); leaf(x, 2 * S + 252, R(90, 225), R(3.5, 6), -1.57 + R(-.32, .32), grey(140, 240)); }
  part(0, 3, (u, v, o) => { const s = .8 + n.fbm(u, v, 10, 3) * .35; o[0] = 220 * s; o[1] = 220 * s; o[2] = 216 * s; });
})) });
/* line grid for nets */
K.net = (pos, o, u, v, nu, nv) => { for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const P = (a, b) => pos.push(o[0] + u[0] * a / nu + v[0] * b / nv, o[1] + u[1] * a / nu + v[1] * b / nv, o[2] + u[2] * a / nu + v[2] * b / nv); if (i < nu) { P(i, j); P(i + 1, j); } if (j < nv) { P(i, j); P(i, j + 1); } } };
/* a goal: mouth centre x,z on ground y, yaw = the way it faces. Frame goes into batch b, net lines into pos */
K.goal = (b, pos, x, y, z, yaw, w, h, d, r = .06) => {
  const f = [-Math.sin(yaw), -Math.cos(yaw)], s = [f[1], -f[0]], P = (a, q, e) => [x + s[0] * a - f[0] * e, y + q, z + s[1] * a - f[1] * e], W = w / 2, o = { sides: 10, cap: 1 }, wh = '#f2f2ee', gy = '#a9adab', D = d * .45;
  b.rod(P(-W - r, 0, 0), P(-W - r, h + r, 0), r, wh, o).rod(P(W + r, 0, 0), P(W + r, h + r, 0), r, wh, o).rod(P(-W - 2 * r, h + r, 0), P(W + 2 * r, h + r, 0), r, wh, o);
  for (const q of [-W - r, W + r]) { b.rod(P(q, h + r, 0), P(q, h, D), r * .5, gy, { sides: 6 }).rod(P(q, h, D), P(q, .04, d), r * .5, gy, { sides: 6 }).rod(P(q, .04, 0), P(q, .04, d), r * .5, gy, { sides: 6 }); }
  b.rod(P(-W - r, .04, d), P(W + r, .04, d), r * .5, gy, { sides: 6 }).rod(P(-W - r, h, D), P(W + r, h, D), r * .4, gy, { sides: 6 });
  const V = (a, c) => [a[0] - c[0], a[1] - c[1], a[2] - c[2]], g = .13, nu = Math.round(w / g);
  K.net(pos, P(-W, h, 0), V(P(W, h, 0), P(-W, h, 0)), V(P(-W, h, D), P(-W, h, 0)), nu, Math.round(D / g));
  K.net(pos, P(-W, .02, d), V(P(W, 0, d), P(-W, 0, d)), V(P(-W, h, D), P(-W, .02, d)), nu, Math.round(h / g));
  for (const q of [-W, W]) for (let i = 0, n = Math.round(h / g); i <= n; i++) { // sides: clipped rows and columns
    const yy = i / n * h, e = lerp(d, D, i / n); pos.push(...P(q, yy, 0), ...P(q, yy, e)); const t = i / n * d, top = t < D ? h : h * (d - t) / (d - D); pos.push(...P(q, 0, t), ...P(q, top, t));
  }
};
K.lines = (pos, color, op, name) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false })); m.name = name; m.matrixAutoUpdate = false; return m; };
K.points = (list, size, color, op, name, fog = true) => { // [x,y,z,shade]
  const g = new THREE.BufferGeometry(), p = [], c = []; list.forEach(q => { p.push(q[0], q[1], q[2]); const s = q[3] === undefined ? 1 : q[3]; c.push(s, s, s); });
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ map: G.glowTex, size, color, vertexColors: true, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog })); m.name = name; m.matrixAutoUpdate = false; return m;
};
/* contact shadows conform to the ground: blob, or a strip along a wall foot */
K.blob = (b, f, x, z, rx, rz, ry = 0, s = 1) => { const c = Math.cos(ry), q = Math.sin(ry), P = (a, d) => { const X = x + a * c + d * q, Z = z - a * q + d * c; return [X, f(X, Z) + .012, Z]; }; b.quad(P(-rx, rz), P(rx, rz), P(rx, -rz), P(-rx, -rz), [.004, .01, .492, .99], '#ffffff', [s, s, s, s], UP); };
K.foot = (b, f, x0, z0, x1, z1, nx, nz, w) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(L / 2)); for (let i = 0; i < n; i++) { const P = (t, d) => { const X = lerp(x0, x1, t) + nx * d, Z = lerp(z0, z1, t) + nz * d; return [X, f(X + nx * .02, Z + nz * .02) + .014, Z]; }; b.quad(P(i / n, 0), P((i + 1) / n, 0), P((i + 1) / n, w), P(i / n, w), [.52, .02, .98, .98], '#ffffff', null, UP); } };
/* a facade frame: u runs along the wall, y up, d outwards */
K.frame = (nx, nz, x, z) => ({ nx, nz, ux: nz, uz: -nx, ry: Math.atan2(nx, nz), P: (u, y, d) => [x + nz * u + nx * d, y, z - nx * u + nz * d] });
K.fbox = (b, F, u, y, d, w, h, t, o) => { const p = F.P(u, y, d + t / 2); b.box(p[0], y, p[2], w, h, t, Object.assign({ ry: F.ry, skip: '-z' }, o)); };
K.fquad = (b, F, u, y, d, w, h, r, col, s) => b.quad(F.P(u - w / 2, y, d), F.P(u + w / 2, y, d), F.P(u + w / 2, y + h, d), F.P(u - w / 2, y + h, d), r, col, s);
/* little heaps of leaves and dust to sweep away: one instanced mesh, one picture. spots = [{x, z}], f = ground height */
K.piles = (spots, f, size = 1) => {
  const rnd = G.rng(777), R = (a, b) => a + (b - a) * rnd(), n = spots.length, b = new Batch(), tones = ['#8a5a2e', '#a9782f', '#6f4a2a', '#b08a3c', '#7d7038', '#94452c'];
  const map = K.keep('piles', G.rng(778), r => G.canvasTex(256, 256, (g, W) => { // top left: dust with grit. The rest: three dry leaves
    const P = (a, c) => a + (c - a) * r(), leaf = (cx, cy, wd, lobes) => { g.save(); g.translate(cx, cy); g.fillStyle = '#f2ead8'; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.2832, q = 50 * (1 - lobes * .32 * Math.abs(Math.sin(a * 2.5))); g.lineTo(Math.cos(a) * q, Math.sin(a) * q * wd); } g.fill(); g.strokeStyle = 'rgba(70,50,30,.55)'; g.lineWidth = 3; g.beginPath(); g.moveTo(-60, 0); g.lineTo(46, 0); g.stroke(); g.lineWidth = 1.6; for (let i = -3; i < 4; i++) { g.beginPath(); g.moveTo(i * 12, 0); g.lineTo(i * 12 + 14, 30 * wd); g.moveTo(i * 12, 0); g.lineTo(i * 12 + 14, -30 * wd); g.stroke(); } g.restore(); };
    for (let i = 0; i < 26; i++) { const a = P(0, 6.28), d = Math.sqrt(r()) * 34, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, q = P(12, 26), c = g.createRadialGradient(x, y, 0, x, y, q); c.addColorStop(0, 'rgba(120,100,74,.4)'); c.addColorStop(1, 'rgba(120,100,74,0)'); g.fillStyle = c; g.fillRect(x - q, y - q, q * 2, q * 2); }
    for (let i = 0; i < 420; i++) { const a = P(0, 6.28), d = Math.pow(r(), .7) * 58, k = P(60, 190) | 0; g.fillStyle = 'rgba(' + k + ',' + (k * .86 | 0) + ',' + (k * .66 | 0) + ',' + P(.4, .95) + ')'; g.fillRect(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, P(1, 3), P(1, 3)); }
    leaf(192, 64, .52, 0); leaf(64, 192, .9, 1); leaf(192, 192, .36, 0);
  }));
  const cell = (i, j) => [i / 2 + .008, .5 - j / 2 + .008, i / 2 + .492, .992 - j / 2], cells = [cell(1, 0), cell(0, 1), cell(1, 1)];
  b.quad([-.62, .012, .62], [.62, .012, .62], [.62, .012, -.62], [-.62, .012, -.62], cell(0, 0), '#ffffff', null, UP);
  for (let i = 0; i < 46; i++) { // leaves lie flat at the rim and stack up in the middle
    const a = rnd() * 6.283, d = Math.pow(rnd(), .75) * .52, x = Math.cos(a) * d, z = Math.sin(a) * d, y = .02 + .1 * Math.max(0, 1 - d / .4) * rnd() + i * .0004, s = R(.055, .1), c = Math.cos(a * 3) * s, e = Math.sin(a * 3) * s, t1 = R(-.035, .035), t2 = R(-.03, .03), sh = R(.75, 1.1), S = [sh, sh, sh, sh];
    b.quad([x - c + e, y - t1 - t2, z - e - c], [x + c + e, y + t1 - t2, z + e - c], [x + c - e, y + t1 + t2, z + e + c], [x - c - e, y - t1 + t2, z - e + c].map(v => v), cells[i % 3], tones[(rnd() * 6) | 0], S, UP); const k = b.p.length / 3 - 4; b.i.push(k + 2, k + 1, k, k + 3, k + 2, k);
  }
  const mesh = new THREE.InstancedMesh(b.geometry(), new THREE.MeshLambertMaterial({ map, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), n), m = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
  mesh.name = 'sweepings'; mesh.frustumCulled = false; mesh.renderOrder = 2; mesh.receiveShadow = true; const k = new Float32Array(n).fill(1), going = new Uint8Array(n), turn = spots.map(() => rnd() * 6.283), big = spots.map(() => R(.85, 1.2) * size);
  const put = i => { const p = spots[i], e = .3, s = Math.max(.0001, k[i]) * big[i], a = turn[i] + (1 - k[i]) * 2.4, y = f(p.x, p.z); Y.set(f(p.x - e, p.z) - f(p.x + e, p.z), 2 * e, f(p.x, p.z - e) - f(p.x, p.z + e)).normalize(); X.set(Math.cos(a), 0, Math.sin(a)); Z.crossVectors(X, Y).normalize(); X.crossVectors(Y, Z); m.makeBasis(X.multiplyScalar(s), Y.multiplyScalar(s), Z.multiplyScalar(s)).setPosition(p.x, y, p.z); mesh.setMatrixAt(i, m); mesh.instanceMatrix.needsUpdate = true; };
  for (let i = 0; i < n; i++) put(i);
  return { mesh, clear(i) { if (i >= 0 && i < n) going[i] = 1; }, reset() { for (let i = 0; i < n; i++) { going[i] = 0; k[i] = 1; put(i); } }, update(dt) { for (let i = 0; i < n; i++) if (going[i] && k[i] > 0) { k[i] = Math.max(0, k[i] - dt * 3); put(i); } } };
};
K.dispose = (group) => group.traverse(o => { if (o.geometry) o.geometry.dispose(); const m = o.material; if (m) { for (const k of ['map', 'emissiveMap']) if (m[k] && m[k] !== G.glowTex) m[k].dispose(); m.dispose(); } if (o.isInstancedMesh) o.dispose(); });

/* =====================================================================
   THE STREET. Uphill is -Z (the church), the sea is +Z.
   ===================================================================== */
G.worlds.street = () => {
  const rnd = G.rng(1985), R = (a, b) => a + (b - a) * rnd(), pick = a => a[(rnd() * a.length) | 0];
  const group = new THREE.Group(); group.name = 'street';

  /* ---------- walkable ground ---------- */
  const TOP = 70 * .06;
  const ramp = t => t <= -2 ? 0 : t < 2 ? (t + 2) * (t + 2) / 8 : t;
  const base = z => .06 * (70 - ramp(70 - ramp(34 - z)));
  const HC = base(-4.5);                                                      // level of the court
  const apron = z => sm(-16, -13, z) * (1 - sm(4, 7, z));
  const raw = (x, z) => {
    const b = base(z);
    if (x > 4.8) return b + (HC - b) * sm(4.8, 8, x) * apron(z);
    if (x < -6) return b + 1.5 * lin(-6, -12.6, x) * (1 - lin(24, 31.5, z)) * sm(-27, -21.2, z); // the upper lane
    return b;
  };
  const strip = (z, a, b) => sm(a, a + .6, z) * (1 - sm(b - .6, b, z));
  const kerbM = (x, z) => x < 0 ? Math.max(strip(z, -35.4, -21.1), strip(z, -16.9, 31.4)) : Math.max(strip(z, -35.4, -12.9), strip(z, 3, 31.4));
  const height = (x, z) => { const a = Math.abs(x); return raw(x, z) + (a > 3.4 && a < 6 ? .08 * lin(3.4, 3.62, a) * kerbM(x, z) : 0); };

  /* ---------- materials ---------- */
  const T = { repeat: true };
  const setts = (key, white) => K.keep(key, rnd, rnd => G.canvasTex(1024, 1024, (g, W, H) => { // calcada: hand-cut setts about 6 cm, one tile = 4 m
    const n = K.noise(rnd), N = 64, jit = new Float32Array(N * N * 3); for (let i = 0; i < jit.length; i++) jit[i] = rnd();
    const light = new Uint8Array(N * N); for (let i = 0; i < N * N; i++) light[i] = white((i % N + .5) / N, (Math.floor(i / N) + .5) / N, jit[i * 3 + 1]) ? 1 : 0; // colour is chosen once per stone
    const A = n.row(W, 60), B = n.frow(W, 5, 3); let la, lb;
    K.px(g, W, H, (u, v, o, x) => {
      const gy = v * N, row = Math.floor(gy), gx = u * N + (row & 1) * .5, cx = Math.floor(gx), q = ((row * N) + (cx % N)) * 3, fx = gx - cx, fy = gy - row;
      const x0 = .05 + jit[q] * .09, x1 = .95 - jit[q + 1] * .09, y0 = .05 + jit[q + 2] * .08, y1 = .95 - jit[q] * .08, d = Math.min(fx - x0, x1 - fx, fy - y0, y1 - fy), e = sm(-.01, .11, d);
      const isW = light[q / 3], t = (jit[q + 2] - .5) * 30, f = (la[x] - .5) * 14, wear = lb[x];
      const k = isW ? 190 + t + f - (1 - wear) * 34 : 58 + t * .5 + f * .7 + wear * 16, m = isW ? 104 : 38;
      o[0] = lerp(m, k, e); o[1] = lerp(m - 3, k * (isW ? .975 : .985), e); o[2] = lerp(m - 8, k * (isW ? .91 : 1.0), e);
    }, v => { la = A(v); lb = B(v); });
  }, T));
  const wave = (u, v) => { const p = v - .5 + .085 * Math.sin(u * 6.2832 * 2); return Math.abs(p) < .055 || Math.abs(p - .16) < .022 || Math.abs(p + .16) < .022; };
  const M = {
    road: K.lam({ map: setts('road', (u, v, j) => wave(u, v) || j > .997) }),
    walk: K.lam({ map: setts('walk', (u, v, j) => { const x = (u * 4) % 1 - .5, y = (v * 4) % 1 - .5; return !(Math.abs(x) + Math.abs(y) < .2 && Math.abs(x) + Math.abs(y) > .1) && j < .975; }) }),
    wall: K.lam({ map: K.plaster(rnd) }), stone: K.lam({ map: K.stone(rnd, [196, 191, 187]) }), roof: K.lam({ map: K.tiles(rnd) }),
    iron: K.lam({}), leaf: K.foliage(rnd), shade: K.shadow()
  };
  /* joinery atlas, 4 x 4 cells of 256 px */
  const A = { win: [K.cell(4, 0, 0), K.cell(4, 1, 0), K.cell(4, 2, 0)], shut: K.cell(4, 3, 0), door: [K.cell(4, 0, 1, 1, 2), K.cell(4, 1, 1, 1, 2), K.cell(4, 2, 1, 1, 2)], azul: K.cell(4, 3, 1), sign: K.cell(4, 0, 3, 2, 1), wood: K.cell(4, 2, 3), white: K.cell(4, 3, 3, 1, 1, .03), cloth: K.cell(4, 3, 2, 1, 1, .02) };
  const atlas = G.canvasTex(1024, 1024, (g, W) => {
    const S = 256, n = K.noise(rnd), box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    for (let c = 0; c < 3; c++) { // casements: white frame, dusky glass, a hint of curtain
      const x = c * S; box(x, 0, S, S, '#e9e4d6'); box(x + 8, 8, 240, 240, '#b9b2a2');
      for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) {
        const px = x + 20 + i * 112, py = 16 + j * 77, gr = g.createLinearGradient(px, py, px + 60, py + 74); gr.addColorStop(0, c === 1 ? '#5d6f86' : '#46566a'); gr.addColorStop(.5, '#27323f'); gr.addColorStop(1, '#1b232c'); g.fillStyle = gr; g.fillRect(px, py, 104, 70);
        if (c !== 2) { g.fillStyle = 'rgba(214,206,190,.42)'; g.fillRect(i ? px + 52 : px, py, 52, 70); for (let k = 0; k < 5; k++) { g.fillStyle = 'rgba(60,58,60,.25)'; g.fillRect((i ? px + 54 : px + 2) + k * 10, py, 3, 70); } }
        box(px, py, 104, 5, 'rgba(0,0,0,.45)'); box(px, py, 4, 70, 'rgba(0,0,0,.35)');
      }
    }
    box(768, 0, S, S, '#c9c9c0'); // louvred shutter, tinted by vertex colour
    for (let j = 0; j < 17; j++) { const y = 16 + j * 13.4; box(788, y, 216, 9, '#dcdcd4'); box(788, y + 9, 216, 4.4, '#4c4c48'); } box(768, 122, S, 14, '#d2d2c8'); box(768, 0, 4, S, '#77776f'); box(1020, 0, 4, S, '#77776f');
    for (let c = 0; c < 3; c++) { // panelled doors
      const x = c * S, y = S; box(x, y, S, 512, '#cfcac0'); for (let i = 0; i < 40; i++) box(x + rnd() * S, y, 1 + rnd() * 2, 512, `rgba(70,60,50,${.04 + rnd() * .08})`);
      const rows = c === 0 ? [[24, 150], [190, 130], [336, 152]] : c === 1 ? [[24, 210], [250, 238]] : [[22, 104], [142, 104], [262, 104], [382, 108]];
      for (let i = 0; i < 2; i++) rows.forEach(([a, h], k) => { const px = x + 20 + i * 114, py = y + a; box(px, py, 102, h, '#6b665e'); box(px + 5, py + 5, 97, h - 5, '#e6e2d8'); box(px + 9, py + 9, 88, h - 18, c === 1 && k === 0 ? '#2d3742' : '#bcb7ac'); });
      box(x + 124, y, 8, 512, '#77726a'); g.fillStyle = '#b9995a'; g.beginPath(); g.arc(x + 146, y + 270, 9, 0, 6.29); g.fill(); box(x, y + 470, S, 42, 'rgba(40,34,28,.28)');
    }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { // blue and white tiles
      const x = 768 + i * 64, y = 256 + j * 64; box(x, y, 64, 64, '#8c97a4'); box(x + 1.5, y + 1.5, 61, 61, '#e8ebe8'); g.fillStyle = '#3f6596'; g.strokeStyle = '#3f6596'; g.lineWidth = 3;
      for (let q = 0; q < 4; q++) { g.save(); g.translate(x + 32, y + 32); g.rotate(q * Math.PI / 2); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(9, -14, 0, -23); g.quadraticCurveTo(-9, -14, 0, 0); g.fill(); g.beginPath(); g.arc(32, 32, 13, Math.PI, Math.PI * 1.5); g.stroke(); g.restore(); }
      g.fillStyle = '#d2a744'; g.beginPath(); g.arc(x + 32, y + 32, 4.5, 0, 6.29); g.fill();
    }
    box(768, 512, S, S, '#f1f0ec'); for (let i = 0; i < 26; i++) box(768 + rnd() * 240, 512, 3 + rnd() * 9, S, `rgba(90,90,110,${.03 + rnd() * .1})`);
    // the club's plain sign: a painted board with a ball and two bands, no name and no crest
    box(0, 768, 512, S, '#e7e2d2'); box(0, 768, 512, 26, '#2f5d43'); box(0, 998, 512, 26, '#2f5d43'); for (const x of [96, 416]) box(x - 50, 890, 100, 12, '#2f5d43');
    g.fillStyle = '#f7f5ee'; g.beginPath(); g.arc(256, 896, 66, 0, 6.29); g.fill(); g.strokeStyle = '#2a2c2c'; g.lineWidth = 6; g.beginPath(); g.arc(256, 896, 66, 0, 6.29); g.stroke(); g.fillStyle = '#2a2c2c';
    g.beginPath(); for (let i = 0; i < 5; i++) { const a = -1.571 + i * 1.2566; g.lineTo(256 + Math.cos(a) * 24, 896 + Math.sin(a) * 24); } g.fill();
    for (let i = 0; i < 5; i++) { const a = -1.571 + i * 1.2566; g.beginPath(); g.moveTo(256 + Math.cos(a) * 24, 896 + Math.sin(a) * 24); g.lineTo(256 + Math.cos(a) * 48, 896 + Math.sin(a) * 48); g.stroke(); g.beginPath(); for (const [q, d] of [[-.24, 64], [-.17, 48], [.17, 48], [.24, 64]]) g.lineTo(256 + Math.cos(a + q) * d, 896 + Math.sin(a + q) * d); g.fill(); }
    for (let i = 0; i < 8; i++) { const k = 190 + rnd() * 36 | 0; box(512, 768 + i * 32, S, 32, `rgb(${k},${k - 6},${k - 14})`); box(512, 768 + i * 32, S, 3, '#6d675e'); for (let q = 0; q < 10; q++) box(512 + rnd() * 200, 772 + i * 32 + rnd() * 24, 30 + rnd() * 60, 1.5, 'rgba(80,70,58,.2)'); }
    box(768, 768, S, S, '#f4f4f0');
  });
  M.join = K.lam({ map: atlas }); M.cloth = K.lam({ map: atlas, side: THREE.DoubleSide });
  const litTex = G.canvasTex(256, 256, (g, w, h) => { // a lit room behind a casement
    g.fillStyle = '#6a5a40'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) { const x = 20 + i * 112, y = 16 + j * 77, gr = g.createRadialGradient(128, 90, 10, 128, 110, 190); gr.addColorStop(0, '#fff0c4'); gr.addColorStop(.5, '#f3b863'); gr.addColorStop(1, '#a8632b'); g.fillStyle = gr; g.fillRect(x, y, 104, 70); g.fillStyle = 'rgba(120,62,26,.32)'; g.fillRect(i ? x + 60 : x, y, 44, 70); for (let k = 0; k < 4; k++) { g.fillStyle = 'rgba(90,44,18,.25)'; g.fillRect((i ? x + 62 : x + 2) + k * 11, y, 4, 70); } }
    g.fillStyle = 'rgba(60,34,18,.75)'; g.beginPath(); g.arc(182, 226, 17, 0, 6.29); g.fill(); g.fillRect(166, 236, 32, 12);
  });
  M.lit = new THREE.MeshBasicMaterial({ map: litTex, vertexColors: true });
  const B = {}; for (const k in M) B[k] = new Batch();
  const colliders = [], glows = [];
  const solid = (x0, x1, z0, z1, h) => colliders.push({ type: 'box', x: (x0 + x1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, rot: 0, h });
  const post = (x, z, r, h) => colliders.push({ type: 'circle', x, z, r, h, noCam: r < .3 });
  const BAS = '#8b8787', GRN = '#3d7053', IRON = '#26282a';

  /* ---------- ground meshes ---------- */
  const edge = (x, z) => 1 - .3 * sm(1.6, 3.4, Math.abs(x));                   // gutters are darker
  B.road.field(-3.4, 3.4, -36, 32, 6, 68, height, 4, '#ffffff', edge);
  for (const [s, a, b] of [[-1, -36, 32], [1, -36, -12.3], [1, 3, 32]]) {
    B.walk.field(s < 0 ? -4.85 : 3.58, s < 0 ? -3.58 : 4.85, a, b, 1, Math.round((b - a) / .5), height, 4, '#ffffff', (x) => Math.abs(x) > 4.2 ? .74 : 1);
    const n = Math.round(b - a) * 2; for (let i = 0; i < n; i++) { // kerb stones
      const z0 = lerp(a, b, i / n), z1 = lerp(a, b, (i + 1) / n), t = (z) => raw(s * 3.5, z) + .08 * kerbM(s * 3.5, z) + .004, lo = z => raw(s * 3.4, z) - .03, sh = .8 + rnd() * .3, L = [z0 / 2, 0, z1 / 2, .1];
      if (s > 0) { B.stone.quad([3.4, lo(z0), z0], [3.4, lo(z1), z1], [3.4, t(z1), z1], [3.4, t(z0), z0], L, BAS, [.5, .5, sh, sh]); B.stone.quad([3.4, t(z0), z0], [3.4, t(z1), z1], [3.6, t(z1), z1], [3.6, t(z0), z0], L, '#b7b3af', [sh, sh, sh, sh]); }
      else { B.stone.quad([-3.4, lo(z1), z1], [-3.4, lo(z0), z0], [-3.4, t(z0), z0], [-3.4, t(z1), z1], L, BAS, [.5, .5, sh, sh]); B.stone.quad([-3.6, t(z0), z0], [-3.6, t(z1), z1], [-3.4, t(z1), z1], [-3.4, t(z0), z0], L, '#b7b3af', [sh, sh, sh, sh]); }
    }
  }
  B.walk.field(3.4, 8, -12.3, 3, 8, 15, height, 4, '#efe9df', (x, z) => 1 - .28 * sm(.8, 0, Math.min(3 - z, z + 12.3)));
  B.walk.field(-14, 14, -44, -36, 14, 5, height, 4, '#fbf6ec', (x, z) => 1 - .3 * sm(-42.6, -44, z) - .2 * sm(12.6, 14, Math.abs(x)));
  B.road.field(-32, 14, 32, 47, 23, 8, height, 4, '#ffffff', (x, z) => 1 - .3 * Math.max(sm(45.6, 47, z), sm(33.4, 32, z) * (Math.abs(x) > 3.4 ? 1 : 0)));
  B.walk.field(-6, -4.8, -20.5, -17.5, 1, 3, height, 4, '#d8d0c4'); B.walk.field(-13.6, -12.6, -20.5, -17.5, 1, 3, height, 4, '#d8d0c4');
  B.road.field(-17.5, -13.5, -21, 24, 3, 40, height, 4, '#e9e4da', x => 1 - .35 * sm(1.1, 2, Math.abs(x + 15.5)));
  /* stone steps: treads follow the walkable ramp */
  const steps = (n, a, b, axis, c0, c1, H) => { for (let i = 0; i < n; i++) {
    const p = lerp(a, b, i / n), q = lerp(a, b, (i + 1) / n), m = (p + q) / 2, s = .86 + rnd() * .2;
    if (axis === 'x') { const y = z => H(m, z), yb = z => H(m - (q - p), z), lo = [c1, c0]; // climbs towards -x
      B.stone.quad([p, yb(lo[0]) - .02, lo[0]], [p, yb(lo[1]) - .02, lo[1]], [p, y(lo[1]), lo[1]], [p, y(lo[0]), lo[0]], [0, 0, 1.5, .1], '#a9a5a0', [.5, .5, s, s]);
      B.stone.quad([q, y(c1), c1], [p, y(c1), c1], [p, y(c0), c0], [q, y(c0), c0], [m, 0, m + .33, 1.5], '#d6d0c6', [.7, s, s, .7]);
    } else { const y = x => H(x, m), yb = x => H(x, m + (q - p)); // climbs towards -z
      B.stone.quad([c0, yb(c0) - .02, q], [c1, yb(c1) - .02, q], [c1, y(c1), q], [c0, y(c0), q], [0, 0, 2, .1], '#a9a5a0', [.5, .5, s, s]);
      B.stone.quad([c0, y(c0), q], [c1, y(c1), q], [c1, y(c1), p], [c0, y(c0), p], [0, m, 2, m + .33], '#d6d0c6', [s, s, .7, .7]); }
  } };
  steps(10, -6, -12.6, 'x', -20.5, -17.5, raw); steps(11, 24, 31.5, 'z', -17.5, -13.5, raw); B.walk.field(-17.5, -13.5, 31.5, 32, 1, 1, height, 4);

  /* ---------- houses ---------- */
  const { frame, fbox, fquad } = K;
  /* wall with corners, foot and eaves shaded */
  const wallFace = (F, w, y0, H, col, gy) => {
    const us = w > 3 ? [0, .5, w - .5, w] : [0, w], g = gy === undefined ? y0 : gy, vs = [y0, g + .1, g + 1.1, y0 + H - .7, y0 + H], sv = [.5, .58, .95, 1, .62], cc = C(col);
    const id = []; for (let j = 0; j < vs.length; j++) for (let i = 0; i < us.length; i++) { const p = F.P(us[i], vs[j], 0), e = (us.length > 2 && (i === 0 || i === us.length - 1)) ? .78 : 1; id.push(B.wall.v(p[0], p[1], p[2], F.nx, 0, F.nz, (p[0] + p[2]) / 2.6, vs[j] / 2.6, cc, sv[j] * e)); }
    for (let j = 0; j < vs.length - 1; j++) for (let i = 0; i < us.length - 1; i++) { const a = id[j * us.length + i], b = a + 1, c = b + us.length, d = a + us.length; B.wall.i.push(a, b, c, a, c, d); }
  };
  const window_ = (F, u, y, w, h, o) => {
    const lit = rnd() < o.lit, d = .02; if (lit) fquad(B.lit, F, u, y, d, w, h, [0, 0, 1, 1], '#ffffff', Array(4).fill(.75 + rnd() * .3)); else fquad(B.join, F, u, y, d, w, h, pick(A.win), '#ffffff', [1, 1, .7, .7]);
    if (lit) glows.push([...F.P(u, y + h / 2, .25), .16]);
    const t = o.trim, k = 1.6; fbox(B.stone, F, u, y - .13, 0, w + .42, .13, .17, { col: t, k, under: 1 }); fbox(B.stone, F, u, y + h, 0, w + .3, .16, .09, { col: t, k, under: 1 });
    fbox(B.stone, F, u - w / 2 - .075, y, 0, .15, h, .08, { col: t, k }); fbox(B.stone, F, u + w / 2 + .075, y, 0, .15, h, .08, { col: t, k });
    if (o.shut) for (const s of [-1, 1]) { const c = F.P(u + s * (w / 2 + .17 + w * .235), 0, .11); B.join.box(c[0], y, c[2], w * .47, h, .045, { ry: F.ry - s * (.1 + rnd() * .16), r: A.shut, col: o.shut, ao: .85, under: 1 }); }
  };
  const doorAt = (F, u, o) => {
    const P = F.P(u, 0, .1), Q = F.P(u - .7, 0, .1), S = F.P(u + .7, 0, .1), g = Math.max(height(P[0], P[2]), height(Q[0], Q[2]), height(S[0], S[2])), y = g + .3, w = o.dw || 1.02, h = o.dh || 2.12;
    fquad(B.join, F, u, y, .03, w, h, o.dr || pick(A.door), o.dc || pick([GRN, '#5b3a26', '#6d2f28', '#31526b', '#4a3524']), [.75, .75, .85, .85]);
    const k = 1.6; for (const s of [-1, 1]) fbox(B.stone, F, u + s * (w / 2 + .1), y - .3, 0, .2, h + .3, .12, { col: o.trim, k }); fbox(B.stone, F, u, y + h, 0, w + .56, .22, .15, { col: o.trim, k, under: 1 });
    fbox(B.stone, F, u, g - .45, 0, w + .36, .75, .34, { col: '#c4beb4', k, ao: .5 }); fbox(B.stone, F, u, g - .45, 0, w + .7, .6, .66, { col: '#b8b2a8', k, ao: .5 });
    const c = F.P(u, 0, .33); colliders.push({ type: 'box', x: c[0], z: c[2], hx: Math.abs(F.ux) * (w + .7) / 2 + Math.abs(F.nx) * .33, hz: Math.abs(F.uz) * (w + .7) / 2 + Math.abs(F.nz) * .33, rot: 0, h: .3 });
    K.foot(B.shade, height, ...(() => { const a = F.P(u - w / 2 - .35, 0, .66), b = F.P(u + w / 2 + .35, 0, .66); return [a[0], a[2], b[0], b[2]]; })(), F.nx, F.nz, .3);
    return y;
  };
  const balcony = (F, u, y, w) => {
    fbox(B.stone, F, u, y - .16, 0, w, .16, .92, { col: '#c9c3b8', k: 1.6, under: 1, ao: .7 }); for (const s of [-1, 1]) fbox(B.stone, F, u + s * w * .36, y - .5, 0, .14, .34, .5, { col: '#b0aaa0', k: 1.6, under: 1 });
    const rail = (a, b) => { B.iron.rod(a.map((v, i) => i === 1 ? y + .95 : v), b.map((v, i) => i === 1 ? y + .95 : v), .024, IRON); B.iron.rod(a.map((v, i) => i === 1 ? y + .08 : v), b.map((v, i) => i === 1 ? y + .08 : v), .014, IRON); const n = Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / .14); for (let i = 0; i <= n; i++) { const x = lerp(a[0], b[0], i / n), z = lerp(a[2], b[2], i / n); B.iron.rod([x, y, z], [x, y + .95, z], .009, IRON, { sides: 3 }); } };
    const a = F.P(u - w / 2 + .05, y, .87), b = F.P(u + w / 2 - .05, y, .87); rail(a, b); rail(F.P(u - w / 2 + .05, y, 0), a); rail(b, F.P(u + w / 2 - .05, y, 0));
    for (let i = 0; i < 2; i++) { const p = F.P(u + (i ? 1 : -1) * w * .3, 0, .62); pot(p[0], y, p[2], .13, .24, i ? K.FOL.ger : K.FOL.leaf); }
  };
  const pot = (x, y, z, r, h, rects, big) => {
    const c = pick(['#b4694a', '#a85f42', '#c07a56', '#8f8f88']); B.leaf.lathe(x, y, z, [[r * .7, 0], [r * .95, h * .75], [r * 1.12, h * .78], [r * 1.12, h], [r * .85, h], [r * .8, h * .85], [.001, h * .85]], 10, c, { rect: K.FOL.pot, ao: .6 });
    if (big) { for (let i = 0; i < 9; i++) { const a = i * 2.4, q = r * 3.2, dx = Math.cos(a) * q, dz = Math.sin(a) * q, nx = -Math.sin(a) * r * 1.8, nz = Math.cos(a) * r * 1.8, H = big * (.8 + rnd() * .35), s = .8 + rnd() * .3, N = [Math.cos(a) * .5, .8, Math.sin(a) * .5]; const p = [x - nx, y + h * .8, z - nz], b = [x + nx, y + h * .8, z + nz], c1 = [x + dx + nx, y + h + H, z + dz + nz], d = [x + dx - nx, y + h + H, z + dz - nz]; B.leaf.quad(p, b, c1, d, rects[0], '#5f7f4c', [.4 * s, .4 * s, s, s], N); const k = B.leaf.p.length / 3 - 4; B.leaf.i.push(k + 2, k + 1, k, k + 3, k + 2, k); } }
    else B.leaf.leaves(rnd, x, y + h * 1.35, z, r * 1.25, r * 1.2, r * 1.25, 14, r * 1.7, rects, rects === K.FOL.ger ? '#e9e9e0' : '#5f7d49', rects === K.FOL.ger ? '#ffffff' : '#7c9658', { lo: -.3, dark: .55 });
  };
  const floorPot = (x, z, r, h, rects, big) => { if (colliders.some(c => c.h < 1 && c.type === 'box' && Math.abs(x - c.x) < c.hx + r && Math.abs(z - c.z) < c.hz + r)) return; pot(x, height(x, z), z, r, h, rects, big); K.blob(B.shade, height, x, z, r * 2.1, r * 2.1); post(x, z, r * 1.1, h * 1.5); };
  const EAVE = .42;
  const roof = (x0, x1, z0, z1, y, ex, ez, pitch, tint, fronts) => { // hipped, with a tiled skin, fascia, soffit and clay eave ends
    const a = x0 - ex, b = x1 + ex, c = z0 - ez, d = z1 + ez, w = b - a, l = d - c, hs = Math.min(w, l) / 2, H = hs * pitch, alongX = w > l, r0 = alongX ? [a + hs, y + H, (c + d) / 2] : [(a + b) / 2, y + H, c + hs], r1 = alongX ? [b - hs, y + H, (c + d) / 2] : [(a + b) / 2, y + H, d - hs];
    const tri = (p, q, s, t) => { // slope face, uv along the eave and up the slope
      const L = Math.hypot(q[0] - p[0], q[2] - p[2]), ex_ = [(q[0] - p[0]) / L, (q[2] - p[2]) / L], sl = Math.hypot(hs, H), U = v => ((v[0] - p[0]) * ex_[0] + (v[2] - p[2]) * ex_[1]) / 2, V = v => (v[1] - y) / H * sl / 2, k = B.roof, n0 = k.p.length / 3; let n = [ex_[1] * H, hs, -ex_[0] * H]; n = [-n[0], n[1], -n[2]]; const nl = Math.hypot(...n); n = n.map(v => v / nl);
      const cc = C(tint); [[p, .72], [q, .72], [s, 1.06], [t, 1.06]].forEach(([v, sh]) => k.v(v[0], v[1], v[2], n[0], n[1], n[2], U(v), V(v), cc, sh)); k.i.push(n0, n0 + 1, n0 + 2); if (s !== t) k.i.push(n0, n0 + 2, n0 + 3);
    };
    const SW = [a, y, d], SE = [b, y, d], NE = [b, y, c], NW = [a, y, c];
    if (alongX) { tri(SW, SE, r1, r0); tri(SE, NE, r1, r1); tri(NE, NW, r0, r1); tri(NW, SW, r0, r0); } else { tri(SW, SE, r1, r1); tri(SE, NE, r0, r1); tri(NE, NW, r0, r0); tri(NW, SW, r1, r0); }
    const cr = '#b5654a'; for (const [p, q] of [[SW, alongX ? r0 : r1], [SE, r1], [NE, alongX ? r1 : r0], [NW, r0], [r0, r1]]) B.roof.rod([p[0], p[1] + .02, p[2]], [q[0], q[1] + .02, q[2]], .1, tint, { sides: 5, rect: [.02, 0, .1, 2] });
    const f = .14, wd = '#d9d2c4'; // fascia and soffit
    B.wall.quad([a, y - f, d], [b, y - f, d], [b, y, d], [a, y, d], [0, 0, 2, .05], wd, [.7, .7, .7, .7]); B.wall.quad([b, y - f, c], [a, y - f, c], [a, y, c], [b, y, c], [0, 0, 2, .05], wd, [.7, .7, .7, .7]); B.wall.quad([b, y - f, d], [b, y - f, c], [b, y, c], [b, y, d], [0, 0, 2, .05], wd, [.7, .7, .7, .7]); B.wall.quad([a, y - f, c], [a, y - f, d], [a, y, d], [a, y, c], [0, 0, 2, .05], wd, [.7, .7, .7, .7]);
    B.wall.quad([a, y - f, c], [b, y - f, c], [b, y - f, d], [a, y - f, d], [0, 0, 2, 2], wd, [.5, .5, .5, .5]);
    const caps = (p, q, nx, nz) => { const L = Math.hypot(q[0] - p[0], q[2] - p[2]), n = Math.floor(L / .25); for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = lerp(p[0], q[0], t), z = lerp(p[2], q[2], t), s = .1; B.roof.rod([x + nx * .1, y - .035 + (rnd() - .5) * .015, z + nz * .1], [x - nx * .26, y + .26 * pitch, z - nz * .26], .088, tint, { sides: 5, cap: 1, rect: [.055, .3, .07, .42] }); } };
    if (fronts.includes('S')) caps(SW, SE, 0, 1); if (fronts.includes('N')) caps(NE, NW, 0, -1); if (fronts.includes('E')) caps(SE, NE, 1, 0); if (fronts.includes('W')) caps(NW, SW, -1, 0);
  };
  const wallCols = ['#f2eee4', '#e8d2a4', '#f6f3ec', '#e2bd86', '#e6e4da', '#efd6bd', '#f1ebdc', '#d9a87c'];
  const roofCols = ['#ffffff', '#f1e2d6', '#ffe9d6', '#e6d5cc'];
  let hi = 0;
  const house = o => {
    const { x0, x1, z0, z1 } = o, w = x1 - x0, l = z1 - z0, fl = o.fl || 2, FH = 2.85, col = o.col || wallCols[(hi * 3 + (hi >> 1)) % wallCols.length], trim = o.trim || pick(['#98928c', '#8b8787', '#bdb6aa']), shut = o.shut === undefined ? pick([GRN, GRN, '#437a5c', '#4d7350']) : o.shut, tint = pick(roofCols); hi++;
    const fr = { S: [0, 1, x0, z1, w], N: [0, -1, x1, z0, w], E: [1, 0, x1, z1, l], W: [-1, 0, x0, z0, l] }, faces = o.faces || '', gs = {};
    let gmin = 1e9, gmax = -1e9; for (const f in fr) { const [nx, nz, ox, oz, L] = fr[f], F = frame(nx, nz, ox, oz); let a = 1e9, b = -1e9; for (let i = 0; i <= 8; i++) { const p = F.P(L * i / 8, 0, .1), g = height(p[0], p[2]); a = Math.min(a, g); b = Math.max(b, g); } gs[f] = [a, b]; if (faces.includes(f)) { gmin = Math.min(gmin, a); gmax = Math.max(gmax, b); } }
    if (gmax < 0) { gmin = gs.E[0]; gmax = gs.E[1]; } const y0 = gmin - .5, top = gmax + fl * FH + (o.up === undefined ? .35 + rnd() * .5 : o.up), H = top - y0;
    for (const f in fr) {
      const [nx, nz, ox, oz, L] = fr[f], F = frame(nx, nz, ox, oz), on = faces.includes(f); wallFace(F, L, y0, H, col, on ? gs[f][0] : y0 + .5); if (!on) continue;
      const g = u => { const p = F.P(u, 0, .1); return height(p[0], p[2]); }, n = Math.max(1, Math.floor((L - .6) / 2.35)), cw = L / n;
      for (let i = 0, m = Math.ceil(L); i < m; i++) { const a = L * i / m, b = L * (i + 1) / m, A1 = F.P(a, g(a) - .3, .05), B1 = F.P(b, g(b) - .3, .05), C1 = F.P(b, g(b) + .62, .05), D1 = F.P(a, g(a) + .62, .05); B.stone.quad(A1, B1, C1, D1, [a / 2, 0, b / 2, .46], trim, [.5, .5, 1, 1]); B.stone.quad(D1, C1, F.P(b, g(b) + .62, 0), F.P(a, g(a) + .62, 0), [0, 0, .5, .05], trim); } // basalt foot
      fbox(B.stone, F, L / 2, top - .3, 0, L, .16, .1, { col: trim, k: 1.6, under: 1 }); for (const u of [.16, L - .16]) fbox(B.stone, F, u, y0, 0, .32, H - .3, .06, { col: trim, k: 1.6, ao: .6 });
      const dc = o.door === f ? (o.dcol === undefined ? (rnd() * n) | 0 : o.dcol) : -1, bal = o.balc === f && fl > 1 ? (n > 1 ? (rnd() * n) | 0 : 0) : -1;
      for (let i = 0; i < n; i++) {
        const u = (i + .5) * cw, ww = Math.min(.95, cw - 1.25);
        if (i === dc) { const y = doorAt(F, u, Object.assign({ trim }, o)); if (o.azulejo) for (const s of [-1, 1]) fquad(B.join, F, u + s * 1.02, y + .75, .025, .5, .5, A.azul, '#ffffff'); }
        else if (!o.noGround) window_(F, u, g(u) + 1.05, ww, 1.25, { lit: o.lit || .3, trim, shut });
        for (let q = 1; q < fl; q++) { const y = gmax + q * FH + .85; if (q === 1 && i === bal) { const by = gmax + FH + .12; fquad(rnd() < .5 ? B.lit : B.join, F, u, by, .03, 1.1, 2.1, [0, 0, 1, 1].map((v, k) => B.lit && v), '#ffffff'); balcony(F, u, by, Math.min(2.3, cw - .1)); for (const s of [-1, 1]) fbox(B.stone, F, u + s * .64, by, 0, .16, 2.2, .08, { col: trim, k: 1.6 }); fbox(B.stone, F, u, by + 2.1, 0, 1.44, .18, .1, { col: trim, k: 1.6, under: 1 }); } else window_(F, u, y, ww, 1.3, { lit: o.lit || .34, trim, shut }); }
      }
      const a = F.P(0, 0, .05), b = F.P(L, 0, .05); K.foot(B.shade, height, a[0], a[2], b[0], b[2], nx, nz, .75);
    }
    const ex = o.ex === undefined ? EAVE : o.ex, ez = o.ez === undefined ? .04 : o.ez; roof(x0, x1, z0, z1, top, ex, ez, o.pitch || .42, tint, faces);
    if (rnd() < .6) { const cx = lerp(x0, x1, .3 + rnd() * .3), cz = lerp(z0, z1, .3 + rnd() * .4); B.wall.box(cx, top, cz, .55, 1.9, .55, { col: '#e9e2d4', k: 2.6 }); B.roof.box(cx, top + 1.9, cz, .75, .12, .75, { col: '#ffffff', k: 2, under: 1 }); }
    solid(x0, x1, z0, z1, 12); return { top, gmin, gmax };
  };
  const E1 = 4.8, E2 = 13.6;
  // west side of the street (they also face the upper lane), then the alley
  house({ x0: -13.5, x1: -E1, z0: 25, z1: 32, faces: 'ESW', door: 'E', fl: 2, balc: 'S', ez: .3 });
  house({ x0: -13.5, x1: -E1, z0: 17.5, z1: 25, faces: 'EW', door: 'E', fl: 3, balc: 'E' });
  const HOME = house({ x0: -13.5, x1: -E1, z0: 11, z1: 17.5, faces: 'EW', door: 'E', fl: 1, dcol: 1, col: '#f7f3ea', trim: '#8b8787', shut: GRN, dc: GRN, dr: A.door[0], azulejo: 1, lit: 1, up: .5, pitch: .5 });
  house({ x0: -13.5, x1: -E1, z0: 3.4, z1: 11, faces: 'EW', door: 'E', fl: 2, balc: 'E' });
  house({ x0: -13.5, x1: -E1, z0: -4, z1: 3.4, faces: 'EW', door: 'E', fl: 3 });
  house({ x0: -13.5, x1: -E1, z0: -10.8, z1: -4, faces: 'EW', door: 'W', fl: 2 });
  house({ x0: -13.5, x1: -E1, z0: -17.5, z1: -10.8, faces: 'EWN', door: 'E', fl: 2, balc: 'E', ez: .3 });
  house({ x0: -13.5, x1: -E1, z0: -28, z1: -20.5, faces: 'ES', door: 'E', fl: 2, ez: .3 });
  house({ x0: -13.5, x1: -E1, z0: -36, z1: -28, faces: 'EN', door: 'E', fl: 3, balc: 'E', ez: .3 });
  // east side
  house({ x0: E1, x1: E2, z0: 25.6, z1: 32, faces: 'WS', door: 'W', fl: 2, ez: .3 });
  house({ x0: E1, x1: E2, z0: 19, z1: 25.6, faces: 'W', door: 'W', fl: 3, balc: 'W' });
  house({ x0: E1, x1: E2, z0: 12.5, z1: 19, faces: 'W', door: 'W', fl: 2 });
  const CLUB = house({ x0: E1, x1: 14.5, z0: 3.3, z1: 12.5, faces: 'WN', door: 'W', fl: 1, dcol: 1, dw: 1.9, dh: 2.3, dr: A.door[2], dc: '#3a7053', col: '#efe9da', shut: '#3a7053', up: 1.1, lit: .9, pitch: .4 });
  house({ x0: E1, x1: E2, z0: -20.4, z1: -12.3, faces: 'WS', door: 'W', fl: 2, balc: 'W', ez: .3 });
  house({ x0: E1, x1: E2, z0: -28, z1: -20.4, faces: 'W', door: 'W', fl: 3 });
  house({ x0: E1, x1: E2, z0: -36, z1: -28, faces: 'WN', door: 'W', fl: 2, balc: 'W', ez: .3 });
  // west side of the lane
  house({ x0: -26, x1: -17.5, z0: 24, z1: 32, faces: 'ES', door: 'S', fl: 2, balc: 'S', ez: .3 });
  house({ x0: -26, x1: -17.5, z0: 16, z1: 24, faces: 'E', door: 'E', fl: 2 });
  house({ x0: -26, x1: -17.5, z0: 8.5, z1: 16, faces: 'E', door: 'E', fl: 1, ez: .3 });
  house({ x0: -26, x1: -17.5, z0: -10, z1: -2.4, faces: 'E', door: 'E', fl: 2, balc: 'E', ez: .3 });
  house({ x0: -26, x1: -17.5, z0: -21, z1: -10, faces: 'E', door: 'E', fl: 3 });
  // club sign and a little awning over the door
  { const F = frame(-1, 0, E1, 3.3), y = CLUB.top - 1.02; fbox(B.join, F, 4.6, y, .02, 3.1, .74, .07, { r: A.white, col: '#cfc8b8', under: 1 }); fquad(B.join, F, 4.6, y + .04, .1, 2.98, .66, [A.sign[0], A.sign[1] + .05, A.sign[2], A.sign[3] - .05]); fbox(B.iron, F, 4.6, y + .95, .3, 2, .05, .08, { col: IRON, under: 1 }); fbox(B.lit, F, 4.6, y + .92, .3, 1.9, .03, .07, { under: 1, r: [.4, .5, .6, .6] }); }

  /* ---------- church on its small square ---------- */
  {
    const y = TOP, w = '#f8f4ea', F = frame(0, 1, -5.5, -44.4), H = 8.6, W = 11, t = '#8f8b8a';
    wallFace(F, W, y - .4, H + .4, w, y); wallFace(frame(-1, 0, -5.5, -62), 17.6, y - 1, H + 1, w); wallFace(frame(1, 0, 5.5, -44.4), 17.6, y - 1, H + 1, w);
    for (const u of [.4, 3.5, W - 3.5, W - .4]) fbox(B.stone, F, u, y - .3, 0, .62, H + .3, .16, { col: t, k: 1.6, ao: .6 }); fbox(B.stone, F, W / 2, y - .3, 0, W, .95, .2, { col: t, k: 1.6, ao: .6 }); fbox(B.stone, F, W / 2, y + H - .1, 0, W + .5, .32, .36, { col: t, k: 1.6, under: 1 });
    // curved baroque gable, built in strips
    const prof = q => { q = Math.abs(q); return q < .36 ? 3.3 + .55 * Math.cos(q / .36 * 1.57) : q < .62 ? 3.3 - 1.9 * sm(.36, .62, q) : 1.4 - 1.25 * Math.pow((q - .62) / .38, .7); };
    for (let i = 0; i < 28; i++) { const a = i / 28 * 2 - 1, b = (i + 1) / 28 * 2 - 1, ua = (a + 1) * W / 2, ub = (b + 1) * W / 2, Y = y + H + .2; B.wall.quad(F.P(ua, Y, 0), F.P(ub, Y, 0), F.P(ub, Y + prof(b), 0), F.P(ua, Y + prof(a), 0), [ua / 2.6, 0, ub / 2.6, 1], w, [.8, .8, 1, 1]); const p = F.P(ua, Y + prof(a), .02), q = F.P(ub, Y + prof(b), .02); B.stone.rod(p, q, .16, t, { sides: 6, rect: [0, 0, .3, .2] }); B.wall.quad(F.P(ub, Y, -.4), F.P(ua, Y, -.4), F.P(ua, Y + prof(a), -.4), F.P(ub, Y + prof(b), -.4), [0, 0, .2, 1], w, [.7, .7, .7, .7]); }
    // portal: arch rings, timber doors, round window, niches
    fquad(B.join, F, W / 2, y + .42, .05, 2.3, 3.1, [A.door[2][0], A.door[2][1], A.door[2][2], A.door[2][3]], '#5b3a26', [.8, .8, .8, .8]);
    for (const s of [-1, 1]) { fbox(B.stone, F, W / 2 + s * 1.4, y, 0, .5, 3.5, .3, { col: t, k: 1.6, ao: .6 }); fbox(B.stone, F, W / 2 + s * 1.4, y + 3.3, 0, .68, .22, .4, { col: t, k: 1.6, under: 1 }); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI, b = (i + 1) / 12 * Math.PI, P = (q, r, d) => F.P(W / 2 + Math.cos(q) * r, y + 3.5 + Math.sin(q) * r * .8, d); B.stone.rod(P(a, 1.4, .14), P(b, 1.4, .14), .24, t, { sides: 6, rect: [0, 0, .3, .3] }); B.lit.quad(P(a, 0, .04), P(a, 0, .04), P(a, 1.25, .04), P(b, 1.25, .04), [.3, .4, .5, .6], '#e9a45a', null, [0, 0, 1]); }
    for (let i = 0; i < 20; i++) { const a = i / 20 * 6.2832, b = (i + 1) / 20 * 6.2832, P = (q, r, d) => F.P(W / 2 + Math.cos(q) * r, y + 7 + Math.sin(q) * r, d); B.lit.quad(P(a, 0, .05), P(a, 0, .05), P(a, .85, .05), P(b, .85, .05), [.3, .5, .45, .65], i % 5 ? '#ffd59a' : '#d8803c', null, [0, 0, 1]); B.stone.rod(P(a, .95, .06), P(b, .95, .06), .13, t, { sides: 6, rect: [0, 0, .3, .2] }); }
    glows.push([0, y + 7, -44, .5], [0, y + 4, -44, .25]);
    for (const s of [-1, 1]) window_(F, W / 2 + s * 3.45, y + 4.3, .95, 1.7, { lit: 1, trim: t });
    for (let i = 0; i < 3; i++) { fbox(B.stone, F, W / 2, y - .1, .2, 4.2 + (2 - i) * .7, .1 + (i + 1) * .14, 1.5 - i * .42, { col: '#c4beb4', k: 1.6, ao: .55 }); } solid(-2.8, 2.8, -44.4, -42.7, .5); K.foot(B.shade, height, -2.8, -42.7, 2.8, -42.7, 0, 1, .35);
    // tower
    const tw = 3.8, tx = 7.6, tz = -46.6, th = 14.5; for (const [nx, nz, x, z] of [[0, 1, tx - tw / 2, tz + tw / 2], [1, 0, tx + tw / 2, tz + tw / 2], [-1, 0, tx - tw / 2, tz - tw / 2], [0, -1, tx + tw / 2, tz - tw / 2]]) {
      const Q = frame(nx, nz, x, z); wallFace(Q, tw, y - .6, th + .6, w, y); for (const u of [.25, tw - .25]) fbox(B.stone, Q, u, y - .6, 0, .5, th + .6, .1, { col: t, k: 1.6, ao: .6 }); for (const h of [7.4, 11, th - .1]) fbox(B.stone, Q, tw / 2, y + h, 0, tw + .5, .28, .26, { col: t, k: 1.6, under: 1 });
      fquad(B.lit, Q, tw / 2, y + 11.7, .03, 1.1, 1.7, [.1, .5, .4, .8], '#a85c26'); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI, b = (i + 1) / 8 * Math.PI, P = q => Q.P(tw / 2 + Math.cos(q) * .55, y + 13.4 + Math.sin(q) * .5, .05); B.lit.quad(Q.P(tw / 2, y + 13.4, .03), Q.P(tw / 2, y + 13.4, .03), P(a), P(b), [.1, .5, .2, .6], '#a85c26', null, [nx, 0, nz]); B.stone.rod(P(a), P(b), .1, t, { sides: 5, rect: [0, 0, .2, .2] }); } for (const s of [-1, 1]) fbox(B.stone, Q, tw / 2 + s * .65, y + 11.7, 0, .2, 1.7, .1, { col: t, k: 1.6 });
      B.iron.lathe(tx + nx * 1.7, y + 12.3, tz + nz * 1.7, [[.34, 0], [.27, .12], [.2, .45], [.12, .6], [.001, .62]], 10, '#8a6a3c');
    }
    const ty = y + th + .18; B.roof.quad([tx - 2.1, ty, tz + 2.1], [tx + 2.1, ty, tz + 2.1], [tx, ty + 3.6, tz], [tx, ty + 3.6, tz], [0, 0, 2, 2], '#ffffff', [.75, .75, 1, 1]); B.roof.quad([tx + 2.1, ty, tz + 2.1], [tx + 2.1, ty, tz - 2.1], [tx, ty + 3.6, tz], [tx, ty + 3.6, tz], [0, 0, 2, 2], '#ffffff', [.75, .75, 1, 1]); B.roof.quad([tx - 2.1, ty, tz - 2.1], [tx - 2.1, ty, tz + 2.1], [tx, ty + 3.6, tz], [tx, ty + 3.6, tz], [0, 0, 2, 2], '#ffffff', [.75, .75, 1, 1]);
    for (const [cx, cy, cz] of [[tx, ty + 3.5, tz], [0, y + H + 3.95, -44.4]]) { B.iron.rod([cx, cy, cz], [cx, cy + 1.25, cz], .05, IRON); B.iron.rod([cx - .35, cy + .85, cz], [cx + .35, cy + .85, cz], .045, IRON); }
    roof(-5.5, 5.5, -62, -44.8, y + H, .3, 0, .45, '#ffffff', ''); K.foot(B.shade, height, -5.5, -44.2, 9.6, -44.2, 0, 1, .9);
    solid(-6, 6, -62, -44.35, 12); solid(5.5, 10, -50, -44.35, 15);
  }

  /* ---------- garden and retaining walls ---------- */
  const gwall = (x0, z0, x1, z1, h, th, o = {}) => { // rendered wall with a stone or tile coping, follows the ground
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(L / (o.seg || 3))), ry = Math.atan2(-(z1 - z0), x1 - x0), b = o.stone ? B.stone : B.wall;
    for (let i = 0; i < n; i++) { const a = i / n, c = (i + 1) / n, xm = lerp(x0, x1, (a + c) / 2), zm = lerp(z0, z1, (a + c) / 2), g = o.y === undefined ? height(xm, zm) : o.y; const d = o.deep || .6;
      b.box(xm, g - d, zm, L / n, d - .1, th, { ry, col: o.col || '#ece5d6', k: o.stone ? 2 : 2.6, ao: .5, skip: '+y' }); b.box(xm, g - .1, zm, L / n, h + .1, th, { ry, col: o.col || '#ece5d6', k: o.stone ? 2 : 2.6, ao: .62, skip: '+y' });
      if (o.tile) { for (const s of [-1, 1]) { const dx = Math.sin(ry) * s, dz = Math.cos(ry) * s, P = (t, e, y) => [lerp(x0, x1, t) + dx * e, g + h + y, lerp(z0, z1, t) + dz * e], e = th / 2 + .14; s > 0 ? B.roof.quad(P(a, e, 0), P(c, e, 0), P(c, 0, .2), P(a, 0, .2), [0, 0, L / n / 2, .18], '#ffffff', [.75, .75, 1, 1]) : B.roof.quad(P(c, e, 0), P(a, e, 0), P(a, 0, .2), P(c, 0, .2), [0, 0, L / n / 2, .18], '#ffffff', [.75, .75, 1, 1]); } }
      else B.stone.box(xm, g + h, zm, L / n + .02, .12, th + .12, { ry, col: o.cop || '#a5a09a', k: 1.7, under: 1 }); }
    const hx = Math.abs(x1 - x0) / 2 || th / 2, hz = Math.abs(z1 - z0) / 2 || th / 2; colliders.push({ type: 'box', x: (x0 + x1) / 2, z: (z0 + z1) / 2, hx, hz, rot: 0, h: o.h || 12 }); // tall on purpose: a high ball must not leave the play area
  };
  const plant = (x0, z0, x1, z1, nx, nz, yb, yt, n, rects, a, b, size = .55) => { for (let i = 0; i < n; i++) { const t = rnd(), k = Math.sin(t * 3.14) * .5 + .5, x = lerp(x0, x1, t), z = lerp(z0, z1, t), y = height(x, z) + lerp(yt, lerp(yt, yb, k), Math.pow(rnd(), 1.3)); B.leaf.leaves(rnd, x + nx * .1, y, z + nz * .1, .2 + Math.abs(nz) * .2, .22, .2 + Math.abs(nx) * .2, 3, size, rects, a, b, { lo: -.4, dark: .6 }); } };
  // square: side walls, trees
  gwall(-14, -44.3, -14, -36, 2.3, .35, { tile: 1 }); gwall(14, -44.3, 14, -36, 2.3, .35, { tile: 1 }); gwall(-14, -44.3, -5.6, -44.3, 2.6, .35, { tile: 1 }); gwall(9.6, -44.3, 14, -44.3, 2.6, .35, { tile: 1 });
  K.foot(B.shade, height, -13.8, -44.1, -5.6, -44.1, 0, 1, .8); K.foot(B.shade, height, -13.8, -44, -13.8, -36, 1, 0, .8); K.foot(B.shade, height, 13.8, -36, 13.8, -44, -1, 0, .8);
  // lane: garden wall between houses with bougainvillea, and the wall at its top end
  gwall(-17.7, -2.4, -17.7, 8.5, 2.2, .4, { tile: 1, stone: 1, col: '#b4aea6' }); gwall(-17.5, -21.2, -13.5, -21.2, 2.4, .4, { tile: 1 }); K.foot(B.shade, height, -17.48, 8.5, -17.48, -2.4, 1, 0, .7);
  plant(-17.45, -1.6, -17.45, 7.6, 1, 0, .5, 2.5, 120, K.FOL.boug, '#ffffff', '#ffd9ec'); plant(-17.2, -21, -13.8, -21, 0, 1, 1.2, 2.6, 26, K.FOL.leaf, '#5b7a45', '#7a9452');
  for (let i = 0; i < 16; i++) B.leaf.leaves(rnd, -18.3 - rnd() * 1.4, height(-17.5, 3) + 2.3 + rnd() * 1.2, -1.5 + i * .62, .8, .6, .6, 14, .75, i % 3 ? K.FOL.boug : K.FOL.leaf, i % 3 ? '#ffffff' : '#59773f', i % 3 ? '#ffd0e6' : '#7b9850');
  // terrace: back wall with bougainvillea, parapet and iron railing to the sea, east wall with the way out
  gwall(-32.3, 32, -26, 32, 2.4, .4, { tile: 1 }); plant(-31.8, 32.3, -26.4, 32.3, 0, 1, .3, 2.6, 90, K.FOL.boug, '#ffffff', '#ffd9ec'); K.foot(B.shade, height, -32, 32.2, -26, 32.2, 0, 1, .7);
  gwall(-32.3, 47.2, 14.2, 47.2, .42, .4, { stone: 1, col: '#b4aea6', deep: 6, h: 1.2 }); gwall(-32.3, 32, -32.3, 47.2, .42, .4, { stone: 1, col: '#b4aea6', deep: 6, h: 1.2 });
  const railing = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / .16), Y = .54; for (const [h, r] of [[1.12, .028], [.62, .014]]) B.iron.rod([x0, h, z0], [x1, h, z1], r, IRON, { sides: 5 }); for (let i = 0; i <= n; i++) { const t = i / n, x = lerp(x0, x1, t), z = lerp(z0, z1, t), big = i % 14 === 0; B.iron.rod([x, Y, z], [x, big ? 1.2 : 1.12, z], big ? .026 : .009, IRON, { sides: big ? 5 : 3 }); if (big) B.iron.lathe(x, 1.18, z, [[.03, 0], [.05, .04], [.03, .09], [.001, .1]], 6, IRON); } };
  railing(-32.3, 47.2, 14, 47.2); railing(-32.3, 32.3, -32.3, 47.2); K.foot(B.shade, height, -32, 47, 14, 47, 0, -1, .5);
  gwall(14.2, 32, 14.2, 38.4, 2.9, .4, { tile: 1 }); gwall(14.2, 41.6, 14.2, 47.2, 2.9, .4, { tile: 1 }); K.foot(B.shade, height, 14, 47, 14, 32, -1, 0, .7); plant(13.95, 33, 13.95, 37.6, -1, 0, .9, 3, 46, K.FOL.leaf, '#567541', '#7a9452');
  { // the way out: a stone portal with green gates
    const F = frame(-1, 0, 14, 38.4), t = '#9d9791'; fbox(B.wall, F, 1.6, 0, -.4, 3.2, 3.9, .4, { col: '#ece5d6', k: 2.6, ao: .6 }); for (const u of [.3, 2.9]) fbox(B.stone, F, u, -.2, 0, .6, 3.4, .22, { col: t, k: 1.6, ao: .55 }); fbox(B.stone, F, 1.6, 3.15, 0, 3.5, .34, .3, { col: t, k: 1.6, under: 1 }); fbox(B.stone, F, 1.6, 3.85, 0, 3.5, .2, .24, { col: t, k: 1.6, under: 1 });
    fquad(B.join, F, 1.1, .02, .04, 1, 3.1, A.door[0], GRN, [.6, .6, .8, .8]); fquad(B.join, F, 2.1, .02, .04, 1, 3.1, A.door[0], GRN, [.6, .6, .8, .8]); solid(13.9, 14.6, 38.4, 41.6, 12); }

  /* ---------- the court ---------- */
  const X0 = 8, X1 = 32, Z0 = -12, Z1 = 3;
  const courtTex = G.canvasTex(2048, 1280, (g, W, H) => {
    const n = K.noise(rnd), S = W / 24, X = x => (x - X0) * S, Z = z => (z - Z0) * S;
    const half = document.createElement('canvas'); half.width = W / 2; half.height = H / 2; // the grain is painted at half size to save load time
    const nA = n.frow(W / 2, 9, 4), nB = n.row(W / 2, 160, 2), nC = n.frow(W / 2, 3, 3); let la, lb, lc;
    K.px(half.getContext('2d'), W / 2, H / 2, (u, v, o, x) => { const a = la[x], b = lb[x], c = lc[x], k = 126 + (a - .5) * 46 + (b - .5) * 22 + (c - .5) * 34; o[0] = k; o[1] = k - 3; o[2] = k - 10; }, v => { la = nA(v); lb = nB(v); lc = nC(v); });
    g.drawImage(half, 0, 0, W, H);
    for (let i = 1; i < 4; i++) { g.fillStyle = 'rgba(48,46,44,.5)'; g.fillRect(W * i / 4 - 1.5, 0, 3, H); } g.fillRect(0, H / 2 - 1.5, W, 3);
    for (let i = 0; i < 9; i++) { let x = rnd() * W, y = rnd() * H, a = rnd() * 6.28; g.strokeStyle = 'rgba(44,42,40,.55)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 14; k++) { a += (rnd() - .5) * 1.1; x += Math.cos(a) * 34; y += Math.sin(a) * 34; g.lineTo(x, y); } g.stroke(); }
    for (let i = 0; i < 26; i++) { const x = rnd() * W, y = rnd() * H, r = 20 + rnd() * 90, c = g.createRadialGradient(x, y, 0, x, y, r); c.addColorStop(0, 'rgba(40,38,38,.2)'); c.addColorStop(1, 'rgba(40,38,38,0)'); g.fillStyle = c; g.fillRect(x - r, y - r, r * 2, r * 2); }
    const line = 'rgba(232,228,214,.86)', L = .08 * S; g.strokeStyle = line; g.lineWidth = L; g.strokeRect(X(9), Z(-11), 22 * S, 13 * S); g.beginPath(); g.moveTo(X(20), Z(-11)); g.lineTo(X(20), Z(2)); g.stroke(); g.beginPath(); g.arc(X(20), Z(-4.5), 2.4 * S, 0, 6.2832); g.stroke();
    g.strokeStyle = 'rgba(206,166,70,.7)'; for (const [cx, a] of [[31, 1.5708], [9, -1.5708]]) { g.beginPath(); g.arc(X(cx), Z(-4.5), 5 * S, a, a + 3.1416); g.stroke(); }
    g.fillStyle = line; for (const x of [25, 15, 20]) { g.beginPath(); g.arc(X(x), Z(-4.5), .12 * S, 0, 6.29); g.fill(); }
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${118 + rnd() * 20 | 0},${114 + rnd() * 20 | 0},${104 + rnd() * 20 | 0},${rnd() * .7})`; const s = 2 + rnd() * 7; g.fillRect(rnd() * W, rnd() * H, s, s * .7); } // paint worn away
    for (const [x0, y0, x1, y1] of [[0, 0, 0, 90], [0, H, 0, H - 90], [W, 0, W - 90, 0], [0, 0, 60, 0]]) { const c = g.createLinearGradient(x0, y0, x1, y1); c.addColorStop(0, 'rgba(18,17,20,.5)'); c.addColorStop(1, 'rgba(18,17,20,0)'); g.fillStyle = c; g.fillRect(0, 0, W, H); }
  });
  M.court = new THREE.MeshLambertMaterial({ map: courtTex }); { const g = new THREE.PlaneGeometry(24, 15); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, M.court); m.name = 'court'; m.position.set(20, HC, -4.5); m.receiveShadow = true; group.add(m); }
  // scuffed rendered walls: dirty foot, ball marks
  const scuff = G.canvasTex(1024, 256, (g, W, H) => {
    const n = K.noise(rnd), nA = n.frow(W, 5, 5), nB = n.row(W, 90, 2); let la, lb; K.px(g, W, H, (u, v, o, x) => { const a = la[x], b = lb[x], k = 196 + (a - .5) * 74 + (b - .5) * 16; o[0] = k; o[1] = k - 5; o[2] = k - 17; }, v => { la = nA(v); lb = nB(v); }); const G1 = g.createLinearGradient(0, H * .55, 0, H); G1.addColorStop(0, 'rgba(66,58,48,0)'); G1.addColorStop(1, 'rgba(58,50,42,.62)'); g.fillStyle = G1; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 90; i++) { const x = rnd() * W, y = H * (.25 + rnd() * .65), r = 7 + rnd() * 4, c = g.createRadialGradient(x, y, r * .3, x, y, r), a = .05 + rnd() * .2; c.addColorStop(0, `rgba(74,66,58,${a})`); c.addColorStop(.7, `rgba(74,66,58,${a * .8})`); c.addColorStop(1, 'rgba(74,66,58,0)'); g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, r * (.6 + rnd() * .4), rnd() * 3, 0, 6.29); g.fill(); }
    for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(78,70,60,${.06 + rnd() * .14})`; g.fillRect(rnd() * W, 0, 2 + rnd() * 5, 40 + rnd() * 160); }
    for (let i = 0; i < 9; i++) { const x = rnd() * W, y = H * (.4 + rnd() * .5); g.fillStyle = '#8c857a'; g.beginPath(); for (let k = 0; k < 8; k++) g.lineTo(x + Math.cos(k * .785) * (8 + rnd() * 16), y + Math.sin(k * .785) * (6 + rnd() * 11)); g.fill(); }
  }, T);
  M.scuff = K.lam({ map: scuff }); B.scuff = new Batch();
  const cw = (x0, z0, x1, z1, nx, nz, h, back) => { // inner face, painted band, coping, outer face
    const L = Math.hypot(x1 - x0, z1 - z0), P = (t, y, d) => [lerp(x0, x1, t) + nx * d, HC + y, lerp(z0, z1, t) + nz * d], n = Math.ceil(L / 4); for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, e = i === 0 ? .72 : 1, f = i === n - 1 ? .72 : 1; B.scuff.quad(P(a, 0, 0), P(b, 0, 0), P(b, h, 0), P(a, h, 0), [a * L / 12.8, 0, b * L / 12.8, h / 3.2], '#f3ecdc', [e * .85, f * .85, f, e]); if (h > 2) B.scuff.quad(P(a, .02, .004), P(b, .02, .004), P(b, 1.05, .004), P(a, 1.05, .004), [a * L / 12.8 + .3, 0, b * L / 12.8 + .3, .33], '#8fae9a', [e * .8, f * .8, f, e]); }
    B.wall.quad(P(1, -back, -.3), P(0, -back, -.3), P(0, h, -.3), P(1, h, -.3), [0, 0, L / 2.6, (h + back) / 2.6], '#e6dfd0', [.55, .55, 1, 1]);
    B.stone.box((x0 + x1) / 2 - nx * .15, HC + h, (z0 + z1) / 2 - nz * .15, Math.abs(nz) ? L + .1 : .44, .12, Math.abs(nx) ? L + .1 : .44, { col: '#a8a39c', k: 1.7, under: 1 });
    colliders.push({ type: 'box', x: (x0 + x1) / 2 - nx * .15, z: (z0 + z1) / 2 - nz * .15, hx: Math.abs(nz) ? L / 2 : .16, hz: Math.abs(nx) ? L / 2 : .16, rot: 0, h: h > 2 || nz < 0 ? 12 : 3 }); const c = P(0, 0, 0), d = P(1, 0, 0); K.foot(B.shade, height, c[0], c[2], d[0], d[2], nx, nz, .7);
  };
  cw(X0, Z0, X1, Z0, 0, 1, 3.1, 4); cw(X1, Z0, X1, Z1, -1, 0, 3.1, 4); cw(X1, Z1, X0 + .0, Z1, 0, -1, 1.0, 4); cw(X0, Z1, X0, -.5, 1, 0, 1.0, .6); cw(X0, -8.5, X0, Z0, 1, 0, 1.0, .6);
  for (const z of [-.5, -8.5]) { B.wall.box(X0 - .15, HC - .5, z, .46, 1.9, .46, { col: '#f1ebdc', k: 2.6, ao: .55 }); B.stone.box(X0 - .15, HC + 1.4, z, .58, .12, .58, { col: '#a8a39c', k: 1.7, under: 1 }); post(X0 - .15, z, .26, 1.6); }
  // chain link fence on posts
  M.fence = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, alphaTest: .35, map: G.canvasTex(128, 128, (g, w) => { g.strokeStyle = '#aab0b0'; g.lineWidth = 7; for (const s of [1, -1]) for (let i = -1; i <= 2; i++) { g.beginPath(); g.moveTo(i * 64 - 32, s > 0 ? -32 : 160); g.lineTo(i * 64 + 160, s > 0 ? 160 : -32); g.stroke(); } }, T) }); B.fence = new Batch();
  const fence = (x0, z0, x1, z1, y0, y1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 2.6)); B.fence.quad([x0, HC + y0, z0], [x1, HC + y0, z1], [x1, HC + y1, z1], [x0, HC + y1, z0], [0, 0, L / .22, (y1 - y0) / .22], '#ffffff'); for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), z = lerp(z0, z1, i / n); B.iron.rod([x, HC + y0 - .1, z], [x, HC + y1 + .05, z], .032, '#6f7674', { sides: 6, cap: 1 }); } for (const y of [y1, y0 + .04]) B.iron.rod([x0, HC + y, z0], [x1, HC + y, z1], .022, '#6f7674', { sides: 5 }); };
  fence(X1, Z1 + .15, X0, Z1 + .15, 1.1, 3.2); fence(X0 - .15, Z1, X0 - .15, -.5, 1.1, 2.6); fence(X0 - .15, -8.5, X0 - .15, Z0, 1.1, 2.6); fence(X1 + .15, Z0, X1 + .15, Z1, 3.2, 4.7); fence(X0, Z0 - .15, X1, Z0 - .15, 3.2, 4.4);
  const netPos = []; K.goal(B.iron, netPos, 30.6, HC, -4.5, Math.PI / 2, 3, 2, 1, .05);
  { // floodlight pole
    const x = 8.6, z = -11.4, y = HC; B.iron.rod([x, y, z], [x, y + 7.6, z], .09, '#80868a', { sides: 8, r1: .055, ao: .6 }); B.iron.box(x, y, z, .36, .1, .36, { col: '#6a6f72' }); B.iron.rod([x - .3, y + 7.5, z - .3], [x + .6, y + 7.5, z + .6], .035, '#80868a'); post(x, z, .2, 7); K.blob(B.shade, height, x + .05, z + .05, .45, .45);
    for (const [dx, dz] of [[-.05, .55], [.55, -.05]]) { B.iron.box(x + dx, y + 7.3, z + dz, .5, .36, .2, { ry: -.785 + 1.57, col: '#4d5254', under: 1 }); const F = frame(.707, .707, x + dx + .1, z + dz + .1); fquad(B.lit, F, 0, y + 7.33, .02, .44, .3, [.35, .5, .6, .7], '#fff6e0', [1.5, 1.5, 1.5, 1.5]); glows.push([x + dx + .3, y + 7.45, z + dz + .3, 1.5]); } }
  // bench, ball crate, chalked-on corner clutter
  const bench = (x, z, ry) => { const y = height(x, z), c = Math.cos(ry), s = Math.sin(ry); for (let i = 0; i < 3; i++) { const d = -.18 + i * .16; B.join.box(x + d * s, y + .43, z + d * c, 1.7, .045, .13, { ry, r: A.wood, col: '#9a7650', under: 1 }); } for (let i = 0; i < 2; i++) B.join.box(x - .3 * s, y + .62 + i * .17, z - .3 * c, 1.7, .13, .04, { ry, r: A.wood, col: '#9a7650', under: 1 }); for (const e of [-.65, .65]) { B.iron.box(x + e * c, y, z - e * s, .06, .43, .42, { ry, col: IRON }); B.iron.box(x + e * c - .3 * s, y + .4, z - e * s - .3 * c, .05, .52, .05, { ry, col: IRON }); } K.blob(B.shade, height, x, z, 1.15, .5, ry); colliders.push({ type: 'box', x: x - .06 * s, z: z - .06 * c, hx: .86, hz: .3, rot: ry, h: .9 }); };
  bench(-24, 44.9, Math.PI); bench(-14.5, 44.9, Math.PI); bench(8.2, 44.9, Math.PI); bench(-9, -42.8, 0); bench(14, 2.3, Math.PI);
  const crate = (x, z, ry, w = .5) => { const y = height(x, z); B.join.box(x, y, z, w, .34, .38, { ry, r: A.wood, col: '#b08e62', ao: .6 }); K.blob(B.shade, height, x, z, w * .85, .42, ry); colliders.push({ type: 'box', x, z, hx: w / 2, hz: .19, rot: ry, h: .34 }); };
  crate(5.25, 11.75, .1); crate(5.3, 4.1, -.15, .6); crate(-5.35, 4.6, .08);

  /* ---------- pots, trees, lanterns, wires, washing ---------- */
  for (const [x, z, r, h, k, b] of [[-4.5, 14.1, .17, .3, 'ger'], [-4.5, 11.4, .15, .26, 'leaf'], [-4.5, 16.9, .2, .34, 'fern', .55], [-4.5, 24.2, .18, .32, 'ger'], [-4.5, 9.9, .2, .36, 'fern', .6], [-4.5, -3.2, .17, .3, 'leaf'], [-4.5, -11.6, .2, .34, 'ger'], [-4.5, -27.2, .2, .34, 'fern', .6], [-4.5, -29, .16, .28, 'ger'], [4.5, 31.2, .2, .36, 'fern', .6], [4.5, 18.4, .17, .3, 'ger'], [4.5, 13.1, .15, .27, 'leaf'], [4.5, -20, .2, .34, 'ger'], [4.5, -28.6, .18, .3, 'leaf'], [-13.95, 10.2, .2, .34, 'fern', .6], [-17.05, 9.2, .18, .3, 'ger'], [-17.05, -9.4, .2, .34, 'leaf'], [-13.95, -3.2, .17, .3, 'ger'], [-17.05, 23.4, .2, .34, 'fern', .6], [-13, 33, .24, .42, 'fern', .8], [-6, 32.8, .22, .4, 'ger'], [13.3, 38, .26, .44, 'fern', .8], [13.3, 42.1, .26, .44, 'fern', .8], [-3.6, -43.7, .26, .44, 'fern', .8], [3.6, -43.7, .26, .44, 'fern', .8]]) floorPot(x, z, r, h, K.FOL[k], b);
  const tree = (x, z, h, r, ca, cb, rects) => { // spreading street tree in a stone ring
    const y = height(x, z), top = []; B.leaf.rod([x, y, z], [x + .15, y + h * .55, z - .1], .2, '#d8cdbd', { sides: 8, r1: .13, rect: K.FOL.bark, ao: .5 }); for (let i = 0; i < 5; i++) { const a = i * 1.257 + rnd() * .5, q = [x + .15 + Math.cos(a) * r * .6, y + h * (.8 + rnd() * .15), z - .1 + Math.sin(a) * r * .6]; B.leaf.rod([x + .15, y + h * .53, z - .1], q, .1, '#cfc4b4', { sides: 5, r1: .04, rect: K.FOL.bark }); top.push(q); } top.push([x + .15, y + h * 1.02, z - .1]);
    for (const q of top) { B.leaf.lobe(rnd, q[0], q[1] + .1, q[2], r * .4, r * .27, r * .4, K.FOL.dense, ca); B.leaf.leaves(rnd, q[0], q[1] + .1, q[2], r * .56, r * .42, r * .56, 46, r * .36, rects, ca, cb); }
    B.stone.lathe(x, y, z, [[.72, -.2], [.72, .3], [.55, .3], [.55, .12], [.001, .12]], 12, '#b9b3aa', { rect: [0, 0, 2, .3], ao: .6 }); K.blob(B.shade, height, x, z, 1.35, 1.35); K.blob(B.shade, height, x, z, r * 1.5, r * 1.5, 0, 1); post(x, z, .74, .35); post(x, z, .22, 4); };
  tree(-10.4, -39.6, 4.6, 2.3, '#4f6b3c', '#7a8f52', K.FOL.leaf); tree(10.6, -39.4, 4.3, 2.1, '#4f6b3c', '#84965a', K.FOL.leaf); tree(-20, 38.6, 4.8, 2.4, '#4d693b', '#7c9152', K.FOL.leaf); tree(9.8, 36.4, 4.2, 2, '#57703f', '#879a5c', K.FOL.leaf);
  const lamps = [];
  const lantern = (x, y, z, nx, nz) => { const P = (d, h) => [x + nx * d, y + h, z + nz * d]; B.iron.rod(P(0, .3), P(.55, .42), .022, IRON); B.iron.rod(P(0, .05), P(.4, .39), .016, IRON); B.iron.box(x + nx * .02, y - .05, z + nz * .02, nx ? .04 : .12, .5, nz ? .04 : .12, { col: IRON });
    const c = P(.55, 0); B.lit.lathe(c[0], c[1], c[2], [[.07, 0], [.125, .3]], 6, '#ffe2a8', { rect: [.35, .5, .6, .7], ao: 1.2 }); B.iron.lathe(c[0], c[1] + .3, c[2], [[.17, 0], [.08, .1], [.02, .14], [.001, .18]], 6, IRON); B.iron.lathe(c[0], c[1] - .05, c[2], [[.001, 0], [.075, .03], [.075, .055]], 6, IRON); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; B.iron.rod([c[0] + Math.cos(a) * .073, c[1], c[2] - Math.sin(a) * .073], [c[0] + Math.cos(a) * .13, c[1] + .3, c[2] - Math.sin(a) * .13], .008, IRON, { sides: 3 }); }
    glows.push([c[0], c[1] + .15, c[2], .85]); lamps.push([c[0], c[2]]); };
  for (const [s, z] of [[-1, 28], [1, 22.3], [-1, 14.35], [1, 11.4], [-1, -.5], [1, -16.5], [-1, -16.9], [-1, -24], [1, -31]]) lantern(s * 4.75, height(s * 4.7, z) + 3.1, z, -s, 0);
  for (const [z] of [[20], [4.5], [-12]]) lantern(-13.55, height(-14, z) + 3, z, -1, 0); lantern(-9.2, 3.2, 32.05, 0, 1); lantern(-21.8, 3.2, 32.05, 0, 1); lantern(13.95, 3.1, 37.6, -1, 0); lantern(13.95, 3.1, 42.4, -1, 0); lantern(-3.2, TOP + 3.1, -44.35, 0, 1); lantern(3.2, TOP + 3.1, -44.35, 0, 1);
  // warm pools under the lanterns
  M.pool = new THREE.MeshBasicMaterial({ map: G.glowTex, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); B.pool = new Batch();
  for (const [x, z] of lamps) { const r = 3.4, n = 4, b = B.pool, k = b.p.length / 3, cc = C('#ff9d4a'), lim = v => v; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const X = x + (i / n * 2 - 1) * r, Z = z + (j / n * 2 - 1) * r; b.v(X, height(X, Z) + .02, Z, 0, 1, 0, i / n, j / n, cc, .3); } for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = k + j * (n + 1) + i, d = a + n + 1; b.i.push(a, d, d + 1, a, d + 1, a + 1); } }
  const wire = (a, b, sag, r, col) => { let p = a; for (let i = 1; i <= 8; i++) { const t = i / 8, q = [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - sag * 4 * t * (1 - t), lerp(a[2], b[2], t)]; B.iron.rod(p, q, r, col || '#1c1d1f', { sides: 3 }); p = q; } };
  for (const [z0, z1, h] of [[29, 27, 6], [23.5, 24.6, 7], [20.5, 14, 5.6], [8, 13, 5], [-14, -13, 5.8], [-24, -22, 6.4], [-30, -33, 6.2]]) wire([-4.75, height(-4.7, z0) + h, z0], [4.75, height(4.7, z1) + h - .4, z1], .45, .012);
  wire([-4.8, 8.6, 20], [-4.8, 8.4, -10], .5, .012); wire([13.6, 9, 24], [8.6, HC + 7.4, -11.4], .9, .012);
  // washing: one mesh that sways
  const cloth = new Batch(), dye = ['#f4f2ec', '#c94b3c', '#e9c46a', '#5f86a8', '#f4f2ec', '#7d9c78', '#d98c7a', '#eae3d2'];
  const washing = (a, b, sag, n) => { wire(a, b, sag, .008, '#cfcabc'); for (let i = 0; i < n; i++) { const t0 = (i + .22 + rnd() * .1) / n, L = Math.hypot(b[0] - a[0], b[2] - a[2]), w = Math.min(.8 / n * L, .55 + rnd() * .5) / L, h = .55 + rnd() * .55, cc = C(dye[(i * 3 + n) % dye.length]), P = t => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - sag * 4 * t * (1 - t), lerp(a[2], b[2], t)], k = cloth.p.length / 3, nx = -(b[2] - a[2]) / L, nz = (b[0] - a[0]) / L; for (let j = 0; j <= 3; j++) for (let q = 0; q <= 3; q++) { const p = P(t0 + w * q / 3); cloth.v(p[0], p[1] - h * j / 3, p[2], nx, 0, nz, lerp(A.cloth[0], A.cloth[2], q / 3), lerp(A.cloth[3], A.cloth[1], j / 3), cc, 1 - .12 * (q % 2)); } for (let j = 0; j < 3; j++) for (let q = 0; q < 3; q++) { const e = k + j * 4 + q; cloth.i.push(e, e + 4, e + 5, e, e + 5, e + 1); } } };
  washing([-4.75, base(21) + 5.6, 21.4], [4.75, base(20.5) + 5.5, 20.4], .35, 6); washing([-4.75, base(-7.5) + 5.4, -7.2], [-4.75 + 9.4, base(-13) + 5.4, -13], .4, 7); washing([-13.55, base(13) + 4.1, 13.6], [-17.45, base(12) + 4.1, 12.4], .15, 3);
  const washMesh = cloth.mesh(M.cloth, 'washing'); washMesh.frustumCulled = false; washMesh.castShadow = true; group.add(washMesh); delete B.cloth;
  const wp = washMesh.geometry.attributes.position; wp.setUsage(THREE.DynamicDrawUsage); const wBase = wp.array.slice(), wTop = new Float32Array(wp.count); for (let i = 0; i < wp.count; i++) wTop[i] = wBase[(i - (i % 16) + (i % 4)) * 3 + 1] - wBase[i * 3 + 1];

  /* ---------- beyond the walls: the amphitheatre of hills, roofs, bay ---------- */
  const SEA = -46;
  const far = (x, z) => {
    let y = z < -40 ? 1.2 + (-40 - z) * .3 : z > 47 ? -5 - (z - 47) * .3 : base(z) - 3;
    const k = sm(60, 420, Math.abs(x)) * (1 - sm(180, 620, z)), r = sm(0, -260, z);
    const n2 = G.noise2;
    const ridge = n2 ? (n2.ridged(x * .0055, z * .0055, 4, 21) * 58 + n2.fbm(x * .011, z * .011, 4, 7) * 24) : (26 * Math.sin(x * .013 + 1) + 14 * Math.sin(z * .021));
    y += k * (96 + ridge) + r * (n2 ? n2.ridged(x * .007, z * .007, 3, 41) * 32 : (18 * Math.sin(x * .016) + 11 * Math.sin(x * .037 + z * .02)));
    return Math.max(SEA - 6, y);
  };
  const inside = (x, z) => x > -41 && x < 43 && z > -70 && z < 62;
  if (G.terrain) {
    const ter = G.terrain.build({
      seed: 1985, x0: -480, x1: 480, z0: -460, z1: 380,
      height: (x, z) => inside(x, z) ? base(z) - 4 : far(x, z),
      waterY: SEA, snowY: 135, grassColor: '#4a6b42', rockColor: '#56514b', soilColor: '#614d3a', mossColor: '#365430', wetColor: '#1f2326',
      exclude: inside, name: 'hills'
    });
    group.add(ter.group);
  } else {
    const b = new Batch(), xs = [], zs = []; for (let i = -22; i <= 22; i++) xs.push(Math.sign(i) * (Math.abs(i) < 5 ? Math.abs(i) * 14 : 70 + Math.pow(Math.abs(i) - 5, 1.75) * 5.2)); for (let i = 0; i <= 38; i++) zs.push(i < 8 ? -620 + i * 60 : i < 24 ? -140 + (i - 8) * 14 : 84 + Math.pow(i - 23, 1.7) * 8.5);
    const c1 = C('#4f6d4c'), c2 = C('#7d7a5e'), t = new THREE.Color(), N = K.noise(rnd);
    for (const z of zs) for (const x of xs) { const e = 6, y = far(x, z), a = far(x - e, z) - far(x + e, z), d = far(x, z - e) - far(x, z + e), l = Math.hypot(a, 2 * e, d); t.copy(c1).lerp(c2, N.fbm((x + 900) / 1800, (z + 900) / 1800, 20, 3)); b.v(x, y, z, a / l, 2 * e / l, d / l, 0, 0, t, 1); }
    const n = xs.length; for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, c = a + n; b.i.push(a, c, c + 1, a, c + 1, a + 1); } group.add(b.mesh(K.lam({}), 'hills'));
  }
  { // the town: instanced houses with painted windows and hipped roofs
    const face = (lit) => G.canvasTex(256, 128, (g, w, h) => { const q = G.rng(5); g.fillStyle = lit ? '#000' : '#fff'; g.fillRect(0, 0, w, h); if (!lit) { const c = g.createLinearGradient(0, 0, 0, h); c.addColorStop(0, 'rgba(60,54,50,.4)'); c.addColorStop(.12, 'rgba(60,54,50,0)'); c.addColorStop(.8, 'rgba(60,54,50,0)'); c.addColorStop(1, 'rgba(60,54,50,.5)'); g.fillStyle = c; g.fillRect(0, 0, w, h); } for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { const on = q() < .4, x = 14 + i * 41, y = 20 + j * 54; if (lit) { if (on) { g.fillStyle = q() < .8 ? '#ffb45c' : '#ffe0b0'; g.fillRect(x, y, 20, 28); } } else { g.fillStyle = '#4a6350'; g.fillRect(x - 7, y, 34, 28); g.fillStyle = '#39424d'; g.fillRect(x, y, 20, 28); } } });
    const bg = new THREE.BoxGeometry(1, 1, 1), rb = new Batch(); rb.quad([-.5, 0, .5], [.5, 0, .5], [0, 1, 0], [0, 1, 0], [0, 0, 5, 2.5]); rb.quad([.5, 0, .5], [.5, 0, -.5], [0, 1, 0], [0, 1, 0], [0, 0, 5, 2.5]); rb.quad([.5, 0, -.5], [-.5, 0, -.5], [0, 1, 0], [0, 1, 0], [0, 0, 5, 2.5]); rb.quad([-.5, 0, -.5], [-.5, 0, .5], [0, 1, 0], [0, 1, 0], [0, 0, 5, 2.5]);
    const spots = []; const place = (x, z, big) => { const d = Math.max(Math.abs(x), Math.abs(z)); if (inside(x, z)) return; const y = far(x, z); if (y < SEA + 2) return; for (const s of spots) if (Math.abs(s[0] - x) < 11 && Math.abs(s[2] - z) < 11 && d < 160) return; spots.push([x, y, z, big]); };
    for (let i = 0; i < 260; i++) place(R(-130, 130), R(-130, 150)); for (let i = 0; i < 420; i++) place(R(-430, 430) , R(-330, 330));
    // hand-placed neighbours that close the gaps in the skyline
    for (const [x, z] of [[-37, 20], [-37, 5], [-36, -12], [-36, -27], [-24, -34], [-22, -50], [22, 12], [24, 24], [38, 14], [40, -2], [40, -18], [26, -22], [20, -32], [36, -34], [22, -50], [-10, -72], [12, -72]]) spots.push([x, far(x, z), z, 1]);
    const wm = new THREE.InstancedMesh(bg, new THREE.MeshLambertMaterial({ map: face(false), emissive: '#ffffff', emissiveMap: face(true), emissiveIntensity: 1.5 }), spots.length), rm = new THREE.InstancedMesh(rb.geometry(), M.roof, spots.length); wm.name = 'town'; rm.name = 'townroofs';
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0); spots.forEach((o, i) => { const w = R(8, 12), l = R(7, 10), h = (o[3] ? 7.5 : R(5, 9)), ry = o[3] ? (rnd() < .5 ? 0 : 1.571) : R(-.5, .5) + (rnd() < .5 ? 1.571 : 0); q.setFromAxisAngle(up, ry); wm.setMatrixAt(i, m.compose(p.set(o[0], o[1] - 1.5 + h / 2, o[2]), q, s.set(w, h, l))); rm.setMatrixAt(i, m.compose(p.set(o[0], o[1] - 1.5 + h, o[2]), q, s.set(w + .9, 2.1, l + .9))); wm.setColorAt(i, C(pick(wallCols))); });
    wm.frustumCulled = rm.frustumCulled = false; group.add(wm, rm);
  }
  let spruceGrp = null, grassIm = null;
  if (G.foliage) {
    const spSpots = [];
    for (let i = 0; i < 600 && spSpots.length < 160; i++) {
      const x = R(-240, 240), z = R(-240, 120);
      if (inside(x, z)) continue;
      const y = far(x, z);
      if (y < SEA + 3) continue;
      const slope = Math.abs(far(x + 2, z) - far(x - 2, z)) + Math.abs(far(x, z + 2) - far(x, z - 2));
      if (slope > 3.2) continue;
      spSpots.push({ x, y: y - 0.1, z, scale: R(0.85, 1.55), rot: rnd() * 6.283, color: pick(['#d9e6c8', '#c8dbb6', '#e4eccf']) });
    }
    spruceGrp = G.foliage.spruceInstanced(spSpots, { name: 'madeira-spruce' });
    group.add(spruceGrp);

    grassIm = G.foliage.grassField(
      { x0: -140, x1: 140, z0: -140, z1: 90 },
      far,
      { count: 10500, seed: 882, waterY: SEA, exclude: inside, name: 'madeira-grass' }
    );
    group.add(grassIm);
    group.add(G.foliage.flowersInstanced({ x0: -120, x1: 120, z0: -120, z1: 80 }, far, { count: 900, seed: 883, waterY: SEA, exclude: inside, name: 'madeira-flowers' }));
    group.add(G.foliage.stonesInstanced({ x0: -180, x1: 180, z0: -180, z1: 110 }, far, { count: 280, seed: 884, exclude: inside, name: 'madeira-stones' }));
  } else {
    const g = new Batch(); g.lobe(rnd, 0, .35, 0, 1, .8, 1, [0, 0, 1, 1], '#ffffff', 6, 3); const L = []; for (let i = 0; i < 1500 && L.length < 620; i++) { const f = rnd() < .45 ? 130 : 420, x = R(-f, f), z = R(-f * .8, f * .6), y = far(x, z); if (y > SEA + 1 && !inside(x, z)) L.push([x, y, z]); }
    const im = new THREE.InstancedMesh(g.geometry(), K.lam({}), L.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color(); im.name = 'groves';
    L.forEach((o, i) => { const k = R(2.4, 5.5); im.setMatrixAt(i, m.compose(p.set(o[0], o[1], o[2]), q.setFromAxisAngle(up, rnd() * 6), s.set(k * R(.8, 1.5), k * R(.7, 1.1), k))); im.setColorAt(i, c.set(pick(['#3f5c38', '#4d6a3d', '#5c7446', '#465f45']))); }); im.frustumCulled = false; group.add(im);
  }
  { const L = []; for (let i = 0; i < 1500; i++) { const x = R(-1, 1) * 900, z = R(-600, 420), y = far(x, z); if (y > SEA + 1 && !inside(x, z) && Math.hypot(x, z) > 110) L.push([x, y + 3.5, z, .4 + rnd() * .8]); } for (let i = 0; i < 9; i++) L.push([R(-260, 260), SEA + 2, R(330, 620), 1.2]); const m = K.points(L, 5.5, '#ffb566', .95, 'citylights', false); group.add(m); }
  let waterPlanar = null;
  if (G.water) {
    waterPlanar = G.water.create({ width: 7000, depth: 3400, x: -900, y: SEA, z: 1790, deep: '#0f2534', shallow: '#214b59', skyTop: '#26365f', skyHor: '#e39a6c', sunColor: '#ffb47c', name: 'sea' });
    group.add(waterPlanar.mesh);
  } else { // the bay: last light on the water
    const t = G.canvasTex(512, 512, (g, w, h) => { const n = K.noise(rnd), nA = n.row(w, 60), nB = n.row(w, 50); let la, lb; K.px(g, w, h, (u, v, o, x) => { const d = v, f = sm(.0, .8, d), path = Math.exp(-Math.pow((u - .5 + .12 * d) / (.03 + .05 * f), 2)) * (la[x] > .5 - .3 * d ? 1 : .15) * .8, r = (lb[x] - .5) * .06 * (1 - d); const k = clamp(f * .75 + r + path * .6, 0, 1); o[0] = lerp(34, 206, k); o[1] = lerp(62, 140, k); o[2] = lerp(92, 122, k); }, v => { la = nA(v); lb = nB(v); }); });
    const g = new THREE.PlaneGeometry(7000, 3400, 1, 1); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t })); m.name = 'sea'; m.position.set(-900, SEA, 1790); group.add(m); }

  /* ---------- assemble ---------- */
  for (const k in B) { const m = B[k].mesh(M[k], k, k === 'road' || k === 'walk' || k === 'stone' || k === 'wall'); if (k === 'shade') m.renderOrder = 1; if (k === 'pool') m.renderOrder = 2; group.add(m); }
  group.add(K.lines(netPos, '#e6e8e2', .55, 'net'), K.points(glows, 2.6, '#ffae5c', .8, 'glows'));
  const lights = [[0, base(17) + 4, 17, 1.0, 22, '#ffb06a'], [0, base(-24) + 4.2, -24, 1.0, 24, '#ffb06a'], [12, HC + 7, -8, 1.5, 34, '#ffe6c0'], [-8, 4, 37, .9, 24, '#ffb06a']].map(([x, y, z, i, d, c]) => { const l = new THREE.PointLight(c, i, d, 2); l.position.set(x, y, z); group.add(l); return l; });
  group.traverse(o => { o.updateMatrix(); });

  const at = (x, z, yaw) => ({ x, y: height(x, z), z, yaw });
  const setDetail = l => {
    const k = l === 'low' ? 0.25 : l === 'medium' ? 0.6 : 1.0;
    if (grassIm) { grassIm.userData.full = grassIm.userData.full || grassIm.count; grassIm.count = Math.round(grassIm.userData.full * k); }
  };
  return {
    group, spawn: { x: 0, z: 36, yaw: 0 }, height, bounds: { x0: -32.3, x1: 32, z0: -44.4, z1: 47.2 }, colliders, waterPlanar, setDetail,
    goals: [{ x: 30.6, z: -4.5, yaw: Math.PI / 2, w: 3, h: 2, d: 1 }],
    anchors: { ball: at(.6, 27, 0), home: at(-3.2, 12.62, Math.PI / 2), club: at(3.3, 7.9, -Math.PI / 2), church: at(0, -40.8, 0), viewpoint: at(-19, 45.6, Math.PI), court: at(20, -4.5, -Math.PI / 2), courtgoal: at(29.6, -4.5, -Math.PI / 2), exit: at(12.3, 40, -Math.PI / 2) },
    sky: { top: '#26365f', horizon: '#e39a6c', bottom: '#5c4a4c', glow: '#ff9a4c', glowDir: [-.62, .08, .78], stars: .18, moon: false, clouds: .55 },
    light: { sun: 1.15, sunColor: '#ffb47c', sunDir: [-.62, .42, .66], hemi: .92, hemiSky: '#a3add0', hemiGround: '#7d6757', exposure: 1.12, fog: '#b98672', fogDensity: .0016 },
    update(dt, t) {
      if (G.reduced) return; const a = wp.array;
      for (let i = 0, n = wp.count; i < n; i++) { const d = wTop[i], k = d * d * .1 + d * .04; a[i * 3] = wBase[i * 3] + Math.sin(t * 1.3 + wBase[i * 3] * .9) * k * .5; a[i * 3 + 2] = wBase[i * 3 + 2] + Math.sin(t * 1.7 + wBase[i * 3] * 1.7 + wBase[i * 3 + 2]) * k; } wp.needsUpdate = true;
    },
    dispose() { if (waterPlanar) waterPlanar.dispose(); K.dispose(group); }
  };
};
})();
