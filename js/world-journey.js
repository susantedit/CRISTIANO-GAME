/* The journey, summer 1997: a small island airport, a jet cabin, and an academy dormitory at night.
   Also defines G.roomKit, the indoor kit shared with world-gym.js: geometry with ray-traced light baked
   into vertex colours and floor light maps when the world is built, so the rooms need no real lights. */
(() => {
'use strict';
const G = window.G = window.G || {}, Math = window.Math, THREE = window.THREE; // local names: these are read millions of times while baking
G.worlds = G.worlds || {};

/* =====================================================================
   KIT
   ===================================================================== */
const K = G.roomKit = {}, PI = Math.PI;
const clamp = K.clamp = (x, a, b) => x < a ? a : x > b ? b : x, lerp = K.lerp = (a, b, t) => a + (b - a) * t;
const sm = K.sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const cols = {}, C = K.C = h => h.isColor ? h : cols[h] || (cols[h] = new THREE.Color(h));

/* tileable value noise and fractal sums, u and v in 0..1. All seeds share one table and its baked sums, moved about */
const NT = { g: null, bake: {} };
const vn = (u, v, p) => {
  const x = u * p, y = v * p, xi = Math.floor(x) | 0, yi = Math.floor(y) | 0; let fx = x - xi, fy = y - yi, a = xi % p, c = yi % p; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); if (a < 0) a += p; if (c < 0) c += p;
  const b = a + 1 === p ? 0 : a + 1, d = (c + 1 === p ? 0 : c + 1) << 8, g = NT.g; c <<= 8; const q = g[c + a], s = g[d + a], t = q + (g[c + b] - q) * fx; return t + (s + (g[d + b] - s) * fx - t) * fy;
};
K.noise = seed => {
  if (!NT.g) { const r = G.rng(1), g = NT.g = new Float32Array(65536); for (let i = 0; i < 65536; i++) g[i] = r(); }
  const ox = (seed * .61803) % 1, oy = (seed * .7548) % 1, n = (u, v, p) => vn(u + ox, v + oy, p), T = 256;
  n.fbm = (u, v, p, o) => {
    const key = p * 10 + o; let t = NT.bake[key];
    if (!t) { t = NT.bake[key] = new Float32Array(T * T); let a = .5, w = 0, q = p; const g = NT.g, A = new Int32Array(T), B = new Int32Array(T), F = new Float64Array(T); for (let k = 0; k < o && q <= 256; k++) { for (let i = 0; i < T; i++) { const x = i / T * q, f = x - (A[i] = x | 0); F[i] = f * f * (3 - 2 * f); B[i] = A[i] + 1 === q ? 0 : A[i] + 1; } for (let j = 0, m = 0; j < T; j++) { const c = A[j] << 8, d = B[j] << 8, fy = F[j]; for (let i = 0; i < T; i++, m++) { const l = A[i], r = B[i], fx = F[i], y0 = g[c + l], y1 = g[d + l], e = y0 + (g[c + r] - y0) * fx; t[m] += (e + (y1 + (g[d + r] - y1) * fx - e) * fy) * a; } } w += a; a *= .55; q *= 2; } for (let m = 0; m < T * T; m++) t[m] /= w; }
    const x = (u + ox) * T + 4096, y = (v + oy) * T + 4096, xf = x | 0, yf = y | 0, fx = x - xf, fy = y - yf, x0 = xf & 255, x1 = (xf + 1) & 255, y0 = (yf & 255) << 8, y1 = ((yf + 1) & 255) << 8, a = t[y0 + x0], b = t[y1 + x0], c = a + (t[y0 + x1] - a) * fx;
    return c + (b + (t[y1 + x1] - b) * fx - c) * fy;
  };
  n.grain = (x, y) => NT.g[((y * 7 + seed * 31) & 255) << 8 | ((x * 5 + seed * 17) & 255)]; // white noise by pixel
  return n;
};
/* per pixel painter: fn(u, v, out[r,g,b,a], x, y), v downwards */
K.px = (g, w, h, fn, X = 0, Y = 0) => {
  const im = g.createImageData(w, h), d = im.data, o = [0, 0, 0, 255];
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { o[3] = 255; fn((x + .5) / w, (y + .5) / h, o, x, y); d[i] = o[0]; d[i + 1] = o[1]; d[i + 2] = o[2]; d[i + 3] = o[3]; }
  g.putImageData(im, X, Y);
};

/* things that block light while baking; boxes only */
class Occ {
  constructor() { this.a = []; this.t = null; this.n = 0; this.last = -1; }
  box(x, y, z, sx, sy, sz, ry = 0) { this.a.push(x, z, Math.cos(ry), Math.sin(ry), sx / 2, sz / 2, y, y + sy); return this; }
  /* tree of bounds over the boxes, made when the first ray is cast (and again if boxes were added). Node: x0 y0 z0 x1 y1 z1, first, count
     (count 0: the first child is the next node and `first` is the second child). Rays skip whole groups of boxes; the answers are the same */
  tree() {
    const a = this.a, N = a.length / 8, B = [], ix = [], T = []; this.n = a.length; this.last = -1;
    for (let i = 0; i < N; i++) { const k = i * 8, c = Math.abs(a[k + 2]), s = Math.abs(a[k + 3]), ex = a[k + 4] * c + a[k + 5] * s + 1e-4, ez = a[k + 4] * s + a[k + 5] * c + 1e-4; B.push([a[k] - ex, Math.min(a[k + 6], a[k + 7]) - 1e-4, a[k + 1] - ez, a[k] + ex, Math.max(a[k + 6], a[k + 7]) + 1e-4, a[k + 1] + ez]); ix.push(i); }
    const order = [], make = l => {
      const at = T.length, q = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const i of l) for (let k = 0; k < 3; k++) { q[k] = Math.min(q[k], B[i][k]); q[k + 3] = Math.max(q[k + 3], B[i][k + 3]); }
      T.push(...q, 0, 0); if (l.length <= 2) { T[at + 6] = order.length; T[at + 7] = l.length; order.push(...l); return; }
      let best = 1e99, ax = 0, cut = 1; const area = m => { const e = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const i of m) for (let k = 0; k < 3; k++) { e[k] = Math.min(e[k], B[i][k]); e[k + 3] = Math.max(e[k + 3], B[i][k + 3]); } const x = e[3] - e[0], y = e[4] - e[1], z = e[5] - e[2]; return x * y + y * z + z * x; }, by = k => l.slice().sort((p, r) => B[p][k] + B[p][k + 3] - B[r][k] - B[r][k + 3]);
      for (let k = 0; k < 3; k++) { const m = by(k), st = Math.max(1, l.length >> 4); for (let c = 1; c < l.length; c += st) { const w = area(m.slice(0, c)) * c + area(m.slice(c)) * (l.length - c); if (w < best) { best = w; ax = k; cut = c; } } }
      const m = by(ax); make(m.slice(0, cut)); T[at + 6] = T.length; make(m.slice(cut));
    };
    if (N) make(ix); this.t = new Float64Array(T); this.s = new Int32Array(64); const b = this.b = new Float64Array(N * 8); order.forEach((i, j) => { for (let k = 0; k < 8; k++) b[j * 8 + k] = a[i * 8 + k]; });
  }
  one(i, px, py, pz, dx, dy, dz, iy, best) { // distance to one box, or best
    const a = this.b; let t0 = (a[i + 6] - py) * iy, t1 = (a[i + 7] - py) * iy; if (t0 > t1) { const q = t0; t0 = t1; t1 = q; }
    if (t1 < 0 || t0 > best) return best;
    const rx = px - a[i], rz = pz - a[i + 1], c = a[i + 2], s = a[i + 3]; let lx = rx, lz = rz, ex = dx, ez = dz;
    if (s !== 0) { lx = rx * c - rz * s; lz = rx * s + rz * c; ex = dx * c - dz * s; ez = dx * s + dz * c; }
    const ix = 1 / (ex || 1e-9), iz = 1 / (ez || 1e-9);
    let u0 = (-a[i + 4] - lx) * ix, u1 = (a[i + 4] - lx) * ix; if (u0 > u1) { const q = u0; u0 = u1; u1 = q; } if (u0 > t0) t0 = u0; if (u1 < t1) t1 = u1; if (t0 > t1) return best;
    u0 = (-a[i + 5] - lz) * iz; u1 = (a[i + 5] - lz) * iz; if (u0 > u1) { const q = u0; u0 = u1; u1 = q; } if (u0 > t0) t0 = u0; if (u1 < t1) t1 = u1;
    return t0 <= t1 && t0 > 1e-3 && t0 < best ? t0 : best;
  }
  /* distance to the first box, or max. A box that holds the start point is ignored. any: stop at the first box found */
  cast(px, py, pz, dx, dy, dz, max, any) {
    if (!this.t || this.n !== this.a.length) this.tree();
    const T = this.t, S = this.s, iy = 1 / (dy || 1e-9), jx = 1 / (dx || 1e-9), jz = 1 / (dz || 1e-9); let best = max, sp = 0, n = 0; if (!T.length) return max;
    if (any && this.last >= 0) { const d = this.one(this.last, px, py, pz, dx, dy, dz, iy, best); if (d < max) return d; } // the box that hid the last ray often hides this one
    for (;;) {
      let t0 = (T[n] - px) * jx, t1 = (T[n + 3] - px) * jx, q; if (t0 > t1) { q = t0; t0 = t1; t1 = q; }
      let u0 = (T[n + 1] - py) * iy, u1 = (T[n + 4] - py) * iy; if (u0 > u1) { q = u0; u0 = u1; u1 = q; } if (u0 > t0) t0 = u0; if (u1 < t1) t1 = u1;
      u0 = (T[n + 2] - pz) * jz; u1 = (T[n + 5] - pz) * jz; if (u0 > u1) { q = u0; u0 = u1; u1 = q; } if (u0 > t0) t0 = u0; if (u1 < t1) t1 = u1;
      if (t0 <= t1 && t1 >= 0 && t0 < best) {
        const k = T[n + 7]; if (k === 0) { S[sp++] = T[n + 6]; n += 8; continue; }
        for (let i = T[n + 6] * 8, e = i + k * 8; i < e; i += 8) { const d = this.one(i, px, py, pz, dx, dy, dz, iy, best); if (d < best) { best = d; if (any) { this.last = i; return best; } } }
      }
      if (sp === 0) return best; n = S[--sp];
    }
  }
}
K.Occ = Occ;

/* light: {up, down (ambient colours), reach (corner darkening, metres), areas:[{o,u,v,col,k,nu,nv}] one-sided glowing
   rectangles facing u x v, sun:{dir,col,panes:[{ax,at,a0,a1,y0,y1}]}} */
const NA = 10, HEM = []; for (let i = 0; i < NA; i++) { const r = Math.sqrt((i + .5) / NA), a = i * 2.39996; HEM.push([Math.cos(a) * r, Math.sin(a) * r, Math.sqrt(1 - r * r)]); }
K.light = (occ, o) => {
  const S = [], up = C(o.up || '#445'), dn = C(o.down || '#333'), reach = o.reach || 1.6, sun = o.sun, sc = sun && C(sun.col), sk = sun ? sun.k || 1 : 0, sd = sun && new THREE.Vector3(...sun.dir).normalize();
  for (const a of o.areas || []) {
    const nu = a.nu || 2, nv = a.nv || 2, n = new THREE.Vector3(...a.u).cross(new THREE.Vector3(...a.v)), A = n.length() / (nu * nv) / PI * (a.k || 1), c = C(a.col || '#ffffff'); n.normalize();
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const p = (i + .5) / nu, q = (j + .5) / nv; S.push(a.o[0] + a.u[0] * p + a.v[0] * q, a.o[1] + a.u[1] * p + a.v[1] * q, a.o[2] + a.u[2] * p + a.v[2] * q, n.x, n.y, n.z, c.r * A, c.g * A, c.b * A); }
  }
  const L = { dir: sd };
  L.soft = (x, y, z, nx, ny, nz, out) => {
    const px = x + nx * .02, py = y + ny * .02, pz = z + nz * .02; let r = 0, g = 0, b = 0;
    let tx = nz, ty = 0, tz = -nx; if (Math.abs(ny) > .9) { tx = 1; tz = 0; } let q = Math.hypot(tx, tz); tx /= q; tz /= q; const d0 = tx * nx + tz * nz; tx -= d0 * nx; ty = -d0 * ny; tz -= d0 * nz; q = Math.hypot(tx, ty, tz); tx /= q; ty /= q; tz /= q;
    const bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx;
    for (let i = 0; i < NA; i++) {
      const h = HEM[i], dx = tx * h[0] + bx * h[1] + nx * h[2], dy = ty * h[0] + by * h[1] + ny * h[2], dz = tz * h[0] + bz * h[1] + nz * h[2], t = occ.cast(px, py, pz, dx, dy, dz, reach) / reach, k = (.18 + .82 * t) / NA, m = dy * .5 + .5;
      r += (dn.r + (up.r - dn.r) * m) * k; g += (dn.g + (up.g - dn.g) * m) * k; b += (dn.b + (up.b - dn.b) * m) * k;
    }
    for (let i = 0; i < S.length; i += 9) {
      const dx = S[i] - px, dy = S[i + 1] - py, dz = S[i + 2] - pz, cp = nx * dx + ny * dy + nz * dz; if (cp <= 0) continue;
      const cs = -(S[i + 3] * dx + S[i + 4] * dy + S[i + 5] * dz); if (cs <= 0) continue;
      const r2 = dx * dx + dy * dy + dz * dz + .06, w = cp * cs / (r2 * r2); if (w * (S[i + 6] + S[i + 7] + S[i + 8]) < .002) continue;
      if (occ.cast(px, py, pz, dx, dy, dz, .98, true) < .98) continue;
      r += S[i + 6] * w; g += S[i + 7] * w; b += S[i + 8] * w;
    }
    out[0] = r; out[1] = g; out[2] = b;
  };
  const PN = []; if (sun && sun.panes) for (const p of sun.panes.slice().sort((a, b) => a.ax < b.ax ? -1 : a.ax > b.ax ? 1 : a.at - b.at)) { const X = p.ax === 'x' ? 1 : 0, l = PN[PN.length - 1]; let e = l && l.X === X && l.at === p.at ? l : null; if (!e) PN.push(e = { X, at: p.at, far: p.far || 0, a0: 1e9, a1: -1e9, y0: 1e9, y1: -1e9, r: [] }); e.r.push(p.a0, p.a1, p.y0, p.y1); e.a0 = Math.min(e.a0, p.a0); e.a1 = Math.max(e.a1, p.a1); e.y0 = Math.min(e.y0, p.y0); e.y1 = Math.max(e.y1, p.y1); }
  L.sunAt = (x, y, z) => { // 0..1: does the sun reach this point through a window? Edges soften with distance
    if (!sun) return 0; let best = 0, far = 60;
    if (!sun.panes) best = 1;
    else for (let i = 0; i < PN.length; i++) {
      const e = PN[i], t = e.X ? (e.at - x) / sd.x : (e.at - z) / sd.z; if (t <= -.02) continue;
      const a = e.X ? z + sd.z * t : x + sd.x * t, h = y + sd.y * t, w = .006 + t * .009, r = e.r; if (h < e.y0 - w || h > e.y1 + w || a < e.a0 - w || a > e.a1 + w) continue;
      for (let j = 0; j < r.length; j += 4) { const s = Math.min(a - r[j], r[j + 1] - a, h - r[j + 2], r[j + 3] - h); if (s <= -w) continue; const k = s >= w ? 1 : sm(-w, w, s); if (k > best) { best = k; far = t + e.far; } if (k === 1) break; }
    }
    if (best <= 0) return 0;
    return occ.cast(x, y, z, sd.x, sd.y, sd.z, far, true) < far ? 0 : best;
  };
  L.at = (x, y, z, nx, ny, nz, out) => {
    L.soft(x, y, z, nx, ny, nz, out); if (!sun) return;
    const c = nx * sd.x + ny * sd.y + nz * sd.z; if (c <= .02) return; const k = L.sunAt(x + nx * .02, y + ny * .02, z + nz * .02) * c * sk; if (k) { out[0] += sc.r * k; out[1] += sc.g * k; out[2] += sc.b * k; }
  };
  L.sunCol = sun && [sc.r * sk, sc.g * sk, sc.b * sk];
  return L;
};
/* open air: sky from above, ground bounce from below, sun with occlusion */
K.open = (occ, o) => {
  const up = C(o.up), dn = C(o.down), sc = C(o.col), sk = o.k || 1, d = new THREE.Vector3(...o.dir).normalize();
  const L = { dir: d, sunCol: [sc.r * sk, sc.g * sk, sc.b * sk], sunAt: (x, y, z) => occ && occ.cast(x, y, z, d.x, d.y, d.z, 80, true) < 80 ? 0 : 1 };
  L.soft = (x, y, z, nx, ny, nz, out) => { const m = ny * .5 + .5; let a = 1; if (occ && o.reach) { a = 0; for (let i = 0; i < 5; i++) { const h = i * 1.2566, dx = nx + Math.cos(h) * .8, dy = ny + (i % 2) * .6, dz = nz + Math.sin(h) * .8; a += .25 + .75 * occ.cast(x + nx * .02, y + ny * .02, z + nz * .02, dx, dy, dz, o.reach) / o.reach; } a /= 5; } out[0] = lerp(dn.r, up.r, m) * a; out[1] = lerp(dn.g, up.g, m) * a; out[2] = lerp(dn.b, up.b, m) * a; };
  L.at = (x, y, z, nx, ny, nz, out) => { L.soft(x, y, z, nx, ny, nz, out); const c = nx * d.x + ny * d.y + nz * d.z; if (c <= 0) return; const k = c * sk * L.sunAt(x + nx * .03, y + ny * .03, z + nz * .03); out[0] += sc.r * k; out[1] += sc.g * k; out[2] += sc.b * k; };
  return L;
};

/* geometry collector: colours are albedo until build(light) bakes them. o.lit = fixed brightness, not baked */
const FACES = [[0, 0, 1, 1, 0, 0, 0, 1, 0, '+z'], [0, 0, -1, -1, 0, 0, 0, 1, 0, '-z'], [1, 0, 0, 0, 0, -1, 0, 1, 0, '+x'], [-1, 0, 0, 0, 0, 1, 0, 1, 0, '-x'], [0, 1, 0, 1, 0, 0, 0, 0, -1, '+y'], [0, -1, 0, 1, 0, 0, 0, 0, 1, '-y']];
class Geo {
  constructor(res = 1, occ = null) { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; this.f = []; this.res = res; this.occ = occ; this.m = null; this.uv = null; }
  at(x, y, z, ry = 0, rx = 0, rz = 0, s = 1) { this.m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(s, s, s)); return this; }
  off() { this.m = null; return this; }
  v(x, y, z, nx, ny, nz, u, v, c, s = 1, lit = -1) {
    if (this.m) { const e = this.m.elements, X = e[0] * x + e[4] * y + e[8] * z + e[12], Y = e[1] * x + e[5] * y + e[9] * z + e[13]; z = e[2] * x + e[6] * y + e[10] * z + e[14]; x = X; y = Y; const A = e[0] * nx + e[4] * ny + e[8] * nz, B = e[1] * nx + e[5] * ny + e[9] * nz, D = e[2] * nx + e[6] * ny + e[10] * nz, l = Math.hypot(A, B, D) || 1; nx = A / l; ny = B / l; nz = D / l; }
    this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(u, v); this.c.push(c.r * s, c.g * s, c.b * s); this.f.push(lit); return this.p.length / 3 - 1;
  }
  /* corners counter-clockwise from the bottom left. o: col, uv [u0,v0,u1,v1] or k (metres per tile), o (uv offset), res, lit, s [bottom, top] shade */
  quad(a, b, c, d, o = {}) {
    const e = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], f = [d[0] - b[0], d[1] - b[1], d[2] - b[2]]; let n = o.n;
    if (!n) { n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; const l = Math.hypot(n[0], n[1], n[2]) || 1; n = [n[0] / l, n[1] / l, n[2] / l]; }
    const D = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), w = Math.max(D(a, b), D(c, d)), h = Math.max(D(a, d), D(b, c)), res = o.res || this.res, nu = o.lit !== undefined ? 1 : Math.max(1, Math.ceil(w / res - .01)), nv = o.lit !== undefined ? 1 : Math.max(1, Math.ceil(h / res - .01));
    const k = 1 / (o.k || 1), O = o.o || [0, 0], uv = o.uv || (!o.k && this.uv) || [O[0], O[1], O[0] + w * k, O[1] + h * k], col = C(o.col || '#ffffff'), base = this.p.length / 3, s = o.s || [1, 1];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const p = i / nu, q = j / nv, P = t => lerp(lerp(a[t], b[t], p), lerp(d[t], c[t], p), q);
      this.v(P(0), P(1), P(2), n[0], n[1], n[2], o.rot ? lerp(uv[0], uv[2], q) : lerp(uv[0], uv[2], p), o.rot ? lerp(uv[1], uv[3], p) : lerp(uv[1], uv[3], q), col, lerp(s[0], s[1], q), o.lit);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const t = base + j * (nu + 1) + i; this.i.push(t, t + 1, t + nu + 2, t, t + nu + 2, t + nu + 1); }
    return this;
  }
  /* box: x,z centre, y bottom. o: ry, bev (rounded edge), skip '+x-x+y-y+z-z', uv for every face, occ (blocks light), plus quad options */
  box(x, y, z, sx, sy, sz, o = {}) {
    if (o.occ && this.occ) this.occ.box(x, y, z, sx, sy, sz, o.ry || 0);
    const c = Math.cos(o.ry || 0), s = Math.sin(o.ry || 0), H = [sx / 2, sy / 2, sz / 2], b = Math.min(o.bev || 0, H[0] * .9, H[1] * .9, H[2] * .9), skip = o.skip || '', cy = y + H[1];
    const W = (a, q, d) => [x + a * c + d * s, cy + q, z - a * s + d * c], N = (a, q, d) => [a * c + d * s, q, -a * s + d * c], col = C(o.col || '#ffffff');
    for (const f of FACES) {
      if (skip.indexOf(f[9]) >= 0) continue; const hn = Math.abs(f[0]) * H[0] + Math.abs(f[1]) * H[1] + Math.abs(f[2]) * H[2], hr = Math.abs(f[3]) * H[0] + Math.abs(f[4]) * H[1] + Math.abs(f[5]) * H[2] - b, hu = Math.abs(f[6]) * H[0] + Math.abs(f[7]) * H[1] + Math.abs(f[8]) * H[2] - b;
      const P = (r, u) => W(f[0] * hn + f[3] * hr * r + f[6] * hu * u, f[1] * hn + f[4] * hr * r + f[7] * hu * u, f[2] * hn + f[5] * hr * r + f[8] * hu * u);
      this.quad(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), Object.assign({}, o, { n: N(f[0], f[1], f[2]), s: o.s && f[7] ? o.s : undefined, uv: o.uvs && o.uvs[f[9]] || o.uv }));
    }
    if (b > 0) { // the bevel shares its neighbours' normals, so edges catch the light
      const q0 = o.uv || this.uv, uv = q0 ? [(q0[0] + q0[2]) / 2, (q0[1] + q0[3]) / 2] : [.5, .5], sh = o.edge || 1.12;
      for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) {
        const f = FACES[i], g = FACES[j]; if (f[0] * g[0] + f[1] * g[1] + f[2] * g[2] !== 0 || skip.indexOf(f[9]) >= 0 || skip.indexOf(g[9]) >= 0) continue;
        const t = [f[1] * g[2] - f[2] * g[1], f[2] * g[0] - f[0] * g[2], f[0] * g[1] - f[1] * g[0]], pt = (n, m, e) => [0, 1, 2].map(q => n[q] * H[q] + m[q] * (H[q] - b) + t[q] * e * (H[q] - b));
        const q = [[pt(f, g, -1), f], [pt(g, f, -1), g], [pt(g, f, 1), g], [pt(f, g, 1), f]].map(([p, n]) => { const w = W(p[0], p[1], p[2]), m = N(n[0], n[1], n[2]); return this.v(w[0], w[1], w[2], m[0], m[1], m[2], uv[0], uv[1], col, sh, o.lit); });
        this.i.push(q[0], q[1], q[2], q[0], q[2], q[3]);
      }
      for (const a of [-1, 1]) for (const q of [-1, 1]) for (const d of [-1, 1]) { if ((a > 0 ? skip.indexOf('+x') : skip.indexOf('-x')) >= 0 || (q > 0 ? skip.indexOf('+y') : skip.indexOf('-y')) >= 0 || (d > 0 ? skip.indexOf('+z') : skip.indexOf('-z')) >= 0) continue; const V = [[a * H[0], q * (H[1] - b), d * (H[2] - b), a, 0, 0], [a * (H[0] - b), q * H[1], d * (H[2] - b), 0, q, 0], [a * (H[0] - b), q * (H[1] - b), d * H[2], 0, 0, d]].map(e => { const w = W(e[0], e[1], e[2]), m = N(e[3], e[4], e[5]); return this.v(w[0], w[1], w[2], m[0], m[1], m[2], uv[0], uv[1], col, sh, o.lit); }); if (a * q * d > 0) this.i.push(V[0], V[1], V[2]); else this.i.push(V[0], V[2], V[1]); }
    }
    return this;
  }
  /* turned shape about a vertical axis: profile [[r, y], ...] bottom to top; hard edges stay hard */
  lathe(x, y, z, prof, seg = 16, o = {}) {
    const col = C(o.col || '#ffffff'), uv = o.uv || this.uv || [0, 0, 1, 1], N = []; for (let j = 0; j < prof.length - 1; j++) { const a = prof[j], b = prof[j + 1], l = Math.hypot(b[1] - a[1], a[0] - b[0]) || 1; N.push([(b[1] - a[1]) / l, (a[0] - b[0]) / l]); }
    const mix = (a, b) => { if (!b || a[0] * b[0] + a[1] * b[1] < .6) return a; const l = Math.hypot(a[0] + b[0], a[1] + b[1]); return [(a[0] + b[0]) / l, (a[1] + b[1]) / l]; };
    for (let j = 0; j < prof.length - 1; j++) {
      const base = this.p.length / 3, e = [[prof[j], mix(N[j], N[j - 1]), j], [prof[j + 1], mix(N[j], N[j + 1]), j + 1]];
      for (const [q, n, t] of e) for (let i = 0; i <= seg; i++) { const a = i / seg * PI * 2, c = Math.cos(a), s = Math.sin(a); this.v(x + c * q[0], y + q[1], z - s * q[0], c * n[0], n[1], -s * n[0], lerp(uv[0], uv[2], i / seg), lerp(uv[1], uv[3], t / (prof.length - 1)), col, 1, o.lit); }
      for (let i = 0; i < seg; i++) { const k = base + i, q = k + seg + 1; if (prof[j][0] > 1e-4) this.i.push(k, k + 1, q + 1); if (prof[j + 1][0] > 1e-4) this.i.push(k, q + 1, q); }
    }
    return this;
  }
  /* round bar between two points */
  rod(a, b, r, o = {}) {
    const n = o.seg || 6, d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(d[0], d[1], d[2]) || 1, col = C(o.col || '#ffffff'), r1 = o.r1 === undefined ? r : o.r1, uv = o.uv || this.uv || [0, 0, 1, 1]; d[0] /= L; d[1] /= L; d[2] /= L;
    const q = Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0]; let e = [d[1] * q[2] - d[2] * q[1], d[2] * q[0] - d[0] * q[2], d[0] * q[1] - d[1] * q[0]]; const m = Math.hypot(e[0], e[1], e[2]); e = e.map(t => t / m); const f = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]];
    const ns = Math.max(1, Math.ceil(L / (o.res || this.res))), base = this.p.length / 3;
    for (let j = 0; j <= ns; j++) { const t = j / ns, R = lerp(r, r1, t); for (let i = 0; i <= n; i++) { const w = i / n * PI * 2, x = Math.cos(w), y = Math.sin(w), nx = e[0] * x + f[0] * y, ny = e[1] * x + f[1] * y, nz = e[2] * x + f[2] * y; this.v(a[0] + d[0] * L * t + nx * R, a[1] + d[1] * L * t + ny * R, a[2] + d[2] * L * t + nz * R, nx, ny, nz, lerp(uv[0], uv[2], i / n), lerp(uv[1], uv[3], t), col, 1, o.lit); } }
    for (let j = 0; j < ns; j++) for (let i = 0; i < n; i++) { const k = base + j * (n + 1) + i, t = k + n + 1; this.i.push(k, k + 1, t + 1, k, t + 1, t); }
    if (o.cap) for (const [p, R, s] of [[a, r, -1], [b, r1, 1]]) { const k = this.v(p[0], p[1], p[2], d[0] * s, d[1] * s, d[2] * s, uv[0], uv[1], col, 1, o.lit); for (let i = 0; i <= n; i++) { const w = i / n * PI * 2, x = Math.cos(w) * R, y = Math.sin(w) * R; this.v(p[0] + e[0] * x + f[0] * y, p[1] + e[1] * x + f[1] * y, p[2] + e[2] * x + f[2] * y, d[0] * s, d[1] * s, d[2] * s, uv[0], uv[1], col, 1, o.lit); } for (let i = 0; i < n; i++) s > 0 ? this.i.push(k, k + 1 + i, k + 2 + i) : this.i.push(k, k + 2 + i, k + 1 + i); }
    return this;
  }
  bar(pts, r, o = {}) { for (let i = 0; i < pts.length - 1; i++) this.rod(pts[i], pts[i + 1], r, o); return this; }
  /* any three.js geometry */
  add(g, o = {}) {
    const col = C(o.col || '#ffffff'), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, uv = o.uv || this.uv || [0, 0, 1, 1], base = this.p.length / 3;
    for (let i = 0; i < P.count; i++) this.v(P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i), lerp(uv[0], uv[2], U ? U.getX(i) : 0), lerp(uv[1], uv[3], U ? U.getY(i) : 0), col, o.shade ? o.shade(P.getX(i), P.getY(i), P.getZ(i)) : 1, o.lit);
    if (g.index) for (let i = 0; i < g.index.count; i++) this.i.push(base + g.index.getX(i)); else for (let i = 0; i < P.count; i++) this.i.push(base + i); g.dispose(); return this;
  }
  /* height field, f(x,z) -> y; col(x, z, y) -> THREE.Color; uv covers the whole patch once unless k is given */
  field(x0, x1, z0, z1, nx, nz, f, col, o = {}) {
    const base = this.p.length / 3, e = Math.min((x1 - x0) / nx, (z1 - z0) / nz) * .5, uv = o.uv || [0, 0, 1, 1];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = lerp(x0, x1, i / nx), z = lerp(z0, z1, j / nz), y = f(x, z), a = f(x - e, z) - f(x + e, z), b = f(x, z - e) - f(x, z + e), l = Math.hypot(a, 2 * e, b); this.v(x, y, z, a / l, 2 * e / l, b / l, o.k ? x / o.k : lerp(uv[0], uv[2], i / nx), o.k ? -z / o.k : lerp(uv[3], uv[1], j / nz), col(x, z, y), 1, o.lit); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = base + j * (nx + 1) + i, b = a + nx + 1; this.i.push(a, b, b + 1, a, b + 1, a + 1); } return this;
  }
  tube(pts, r, o = {}) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), o.n || pts.length * 4, r, o.seg || 6), o); }
  /* bake: every vertex colour becomes albedo x light */
  colors(L) { // faces that meet share corners with the same direction, so each place is lit once and looked up after that
    const N = this.f.length, out = new Float32Array(N * 3), q = [1, 1, 1], p = this.p, n = this.n, c = this.c, f = this.f; let size = 1024; while (size < N * 2) size *= 2; const slot = L ? new Int32Array(size) : null, key = L ? new Int32Array(N * 4) : null, light = L ? new Float32Array(N * 3) : null;
    for (let i = 0, k = 0; i < N; i++, k += 3) {
      if (f[i] >= 0) q[0] = q[1] = q[2] = f[i]; else if (!L) q[0] = q[1] = q[2] = 1;
      else {
        const a = Math.round(p[k] * 5000), b = Math.round(p[k + 1] * 5000), d = Math.round(p[k + 2] * 5000), e = Math.round(n[k] * 100 + 100) << 16 | Math.round(n[k + 1] * 100 + 100) << 8 | Math.round(n[k + 2] * 100 + 100);
        let h = Math.imul(Math.imul(Math.imul(Math.imul(a, 73856093) ^ b, 19349663) ^ d, 83492791) ^ e, 1640531527); h = (h ^ h >>> 15) & size - 1; let t;
        while ((t = slot[h]) && !(key[t * 4 - 4] === a && key[t * 4 - 3] === b && key[t * 4 - 2] === d && key[t * 4 - 1] === e)) h = h + 1 & size - 1;
        if (t) { t = t * 3 - 3; q[0] = light[t]; q[1] = light[t + 1]; q[2] = light[t + 2]; }
        else { L.at(p[k], p[k + 1], p[k + 2], n[k], n[k + 1], n[k + 2], q); slot[h] = i + 1; key[i * 4] = a; key[i * 4 + 1] = b; key[i * 4 + 2] = d; key[i * 4 + 3] = e; light[k] = q[0]; light[k + 1] = q[1]; light[k + 2] = q[2]; }
      }
      out[k] = c[k] * q[0]; out[k + 1] = c[k + 1] * q[1]; out[k + 2] = c[k + 2] * q[2];
    } return out;
  }
  build(L) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.BufferAttribute(this.colors(L), 3));
    g.setIndex(this.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1)); g.computeBoundingSphere(); return g;
  }
  mesh(L, mat, name) { const m = new THREE.Mesh(this.build(L), mat); m.name = name; return m; }
}
K.Geo = Geo;
K.mat = (map, o) => new THREE.MeshBasicMaterial(Object.assign({ map, vertexColors: true }, o));

/* a lit floor: tiled texture x a light map with crisp sun shapes. o: x0,x1,z0,z1,y, tex, k (metres per tile), lm [w,h], soft (texels per soft sample), max (brightest light) */
const ENC = new Uint8ClampedArray(4097); for (let i = 0; i <= 4096; i++) { const x = i / 4096; ENC[i] = 255 * (x <= .0031308 ? x * 12.92 : 1.055 * Math.pow(x, 1 / 2.4) - .055) + .5; }
K.lightmap = (L, o) => {
  const [w, h] = o.lm, sf = o.soft || 12, cw = Math.ceil(w / sf) + 1, ch = Math.ceil(h / sf) + 1, soft = new Float32Array(cw * ch * 4), q = [0, 0, 0, 1], y = o.y || 0, X = i => lerp(o.x0, o.x1, i / w), Z = j => lerp(o.z0, o.z1, j / h), S = o.max || 3;
  for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) { L.soft(clamp(X(i * sf), o.x0 + .03, o.x1 - .03), y, clamp(Z(j * sf), o.z0 + .03, o.z1 - .03), 0, 1, 0, q); if (o.tint) q[3] = o.tint(X(i * sf), Z(j * sf)); soft.set(q, (j * cw + i) * 4); }
  const sc = L.sunCol || [0, 0, 0], ny = L.dir ? L.dir.y : 0, E = 4096 / S;
  return G.canvasTex(w, h, g => { const im = g.createImageData(w, h), d = im.data;
    for (let r = 0, m = 0; r < h; r++) { const b = (r + .5) / sf, j = b | 0, fy = b - j, z = Z(r + .5); for (let x = 0; x < w; x++, m += 4) {
      const a = (x + .5) / sf, i = a | 0, fx = a - i, k = (j * cw + i) * 4, q2 = k + cw * 4, px = X(x + .5), s = ny ? L.sunAt(px, y + .004, z) * ny : 0, A = (1 - fx) * (1 - fy), B = fx * (1 - fy), D = (1 - fx) * fy, F = fx * fy, f = (soft[k + 3] * A + soft[k + 7] * B + soft[q2 + 3] * D + soft[q2 + 7] * F) * E;
      for (let t = 0; t < 3; t++) { const e = (soft[k + t] * A + soft[k + 4 + t] * B + soft[q2 + t] * D + soft[q2 + 4 + t] * F + sc[t] * s) * f; d[m + t] = ENC[e > 4096 ? 4096 : e | 0]; } d[m + 3] = 255;
    } }
    g.putImageData(im, 0, 0);
  });
};
K.floor = (L, o) => {
  const g = new THREE.BufferGeometry(), y = o.y || 0, k = o.k || 1, x0 = o.x0, x1 = o.x1, z0 = o.z0, z1 = o.z1;
  g.setAttribute('position', new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([x0 / k, -z1 / k, x1 / k, -z1 / k, x1 / k, -z0 / k, x0 / k, -z0 / k], 2)); g.setAttribute('uv2', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const mat = new THREE.MeshBasicMaterial(Object.assign({ map: o.tex, lightMap: K.lightmap(L, o), lightMapIntensity: o.max || 3 }, o.mat)), m = new THREE.Mesh(g, mat); m.name = o.name || 'floor'; return m;
};
/* catches the player's real shadow, but only where the sun really falls */
K.catcher = (panes, dir, y, opacity) => {
  const d = new THREE.Vector3(...dir).normalize(), p = [], n = [], ix = []; panes.forEach((q, i) => { const P = (a, h) => { const t = (h - y) / d.y, x = q.ax === 'x' ? q.at : a, z = q.ax === 'x' ? a : q.at; p.push(x - d.x * t, y, z - d.z * t); n.push(0, 1, 0); }; P(q.a0, Math.max(y, q.y0)); P(q.a1, Math.max(y, q.y0)); P(q.a1, q.y1); P(q.a0, q.y1); const b = i * 4; ix.push(b, b + 1, b + 2, b, b + 2, b + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(ix);
  const m = new THREE.Mesh(g, new THREE.ShadowMaterial({ opacity, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.receiveShadow = true; m.name = 'shadow-catcher'; m.renderOrder = 2; return m;
};
/* the same meshes again, upside down under a glossy floor (or behind a wall mirror): m = reflection matrix */
K.mirror = (list, m) => { const g = new THREE.Group(); g.name = 'reflection'; g.matrixAutoUpdate = false; g.matrix.copy(m); list.forEach(o => { const q = new THREE.Mesh(o.geometry, o.material); q.name = 'mirror-' + o.name; g.add(q); }); return g; };
K.flipY = y => new THREE.Matrix4().set(1, 0, 0, 0, 0, -1, 0, 2 * y, 0, 0, 1, 0, 0, 0, 0, 1);
K.flipX = x => new THREE.Matrix4().set(-1, 0, 0, 2 * x, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
/* the player's own reflection: the skinned meshes drawn once more through the same bones */
K.ghost = (root, m) => {
  let who = null, list = []; const drop = () => { list.forEach(q => root.remove(q)); list = []; };
  return {
    update(show) {
      const ch = G.player && G.player.ch; if (!ch || !ch.group) return;
      if (ch !== who) { drop(); who = ch; ch.group.traverse(o => { if (!o.isSkinnedMesh) return; const q = new THREE.SkinnedMesh(o.geometry, o.material); q.bindMode = 'detached'; q.bind(o.skeleton, o.bindMatrix); q.bindMode = 'detached'; q.matrixAutoUpdate = false; q.matrix.copy(m).multiply(o.bindMatrix); q.frustumCulled = false; q.name = 'player-reflection'; root.add(q); list.push(q); }); }
      const v = show && ch.group.visible; for (let i = 0; i < list.length; i++) list[i].visible = v;
    }, drop
  };
};
K.dispose = group => group.traverse(o => { if (o.name === 'player-reflection') return; if (o.geometry) o.geometry.dispose(); const m = o.material; if (m) { for (const k of ['map', 'lightMap', 'emissiveMap', 'alphaMap']) if (m[k] && m[k] !== G.glowTex) m[k].dispose(); m.dispose(); } if (o.isInstancedMesh) o.dispose(); });
/* three.js mixes fog in after the screen encoding: this returns the fog colour that will match a sky colour on screen */
K.fogOf = hex => { const v = parseInt(hex.slice(1), 16), f = s => { const x = (v >> s & 255) / 255; return Math.round(255 * (x <= .0031308 ? x * 12.92 : 1.055 * Math.pow(x, 1 / 2.4) - .055)).toString(16).padStart(2, '0'); }; return '#' + f(16) + f(8) + f(0); };
K.cell = (n, x, y, w = 1, h = 1, e = .003) => [x / n + e, 1 - (y + h) / n + e, (x + w) / n - e, 1 - y / n - e]; // atlas cell on an n x n grid, top left origin

const parts = {};
G.worlds.journey = (opts = {}) => (parts[opts.part] || parts.airport)(opts);

/* =====================================================================
   shared furniture and surfaces
   ===================================================================== */
const wallX = K.wallX = (g, x, dir, z0, z1, y0, y1, o = {}) => { const k = o.k || 1; o = Object.assign({ o: [z0 / k, y0 / k] }, o); return dir > 0 ? g.quad([x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1], o) : g.quad([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], o); };
const wallZ = K.wallZ = (g, z, dir, x0, x1, y0, y1, o = {}) => { const k = o.k || 1; o = Object.assign({ o: [x0 / k, y0 / k] }, o); return dir > 0 ? g.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], o) : g.quad([x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z], o); };
const flat = K.flat = (g, y, x0, x1, z0, z1, o = {}) => g.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], o);
const ceil = K.ceil = (g, y, x0, x1, z0, z1, o = {}) => g.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], o);
/* a movable thing: baked where it stands, then given its own origin. Returns the mesh */
K.prop = (world, name, L, mat, uv, x, y, z, ry, fn, res = .5) => { const g = new Geo(res); g.uv = uv; g.at(x, y, z, ry); fn(g); const geo = g.build(L); geo.translate(-x, -y, -z); const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.name = name; world.group.add(m); if (world.props) world.props[name] = m; return m; };
const box = (x, z, hx, hz, h = 3, o) => Object.assign({ type: 'box', x, z, hx, hz, rot: 0, h }, o), round = (x, z, r, h = 3, o) => Object.assign({ type: 'circle', x, z, r, h }, o);
K.cbox = box; K.cround = round;
K.plaster = (seed, tint = [1, 1, 1]) => G.canvasTex(512, 512, (g, w, h) => {
  const n = K.noise(seed), r = G.rng(seed + 1);
  K.px(g, w, h, (u, v, o, X, Y) => { const a = n.fbm(u, v, 4, 5), b = n.fbm(u, v, 32, 3), c = n.grain(X, Y), k = 212 + (a - .5) * 44 + (b - .5) * 22 + (c - .5) * 10, s = Math.max(0, a - .6) * 60; o[0] = k * tint[0]; o[1] = (k - s * .4) * tint[1]; o[2] = (k - 4 - s) * tint[2]; });
  g.strokeStyle = 'rgba(70,62,52,.16)'; g.lineWidth = 1; for (let i = 0; i < 9; i++) { let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) { x += (r() - .5) * 30; y += 5 + r() * 16; g.lineTo(x, y); } g.stroke(); }
  for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(60,54,46,${.05 + r() * .1})`; const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 60, y + (r() - .5) * 14); g.stroke(); }
}, { repeat: true });
const paint = (g, x, y, S, seed, base, amp = 26) => { const n = K.noise(seed); K.px(g, S, S, (u, v, o, X, Y) => { const k = 1 + ((n.fbm(u, v, 4, 5) - .5) * amp + (n.grain(X, Y) - .5) * amp * .4) / 128; o[0] = base[0] * k; o[1] = base[1] * k; o[2] = base[2] * k; }, x, y); };
K.paint = paint;
const text = (g, s, x, y, size, col, o = {}) => { g.fillStyle = col; g.textAlign = o.align || 'center'; g.textBaseline = 'middle'; let z = size; const f = () => { g.font = `${o.w || 700} ${z}px ${o.font || 'Arial, Helvetica, sans-serif'}`; }; f(); if (o.max) while (z > 8 && g.measureText(s).width > o.max) { z -= 2; f(); } g.fillText(s, x, y); };
K.text = text;

/* moulded waiting-room seat facing -Z, one unit .54 wide */
const SEAT = [[-.24, .4], [-.215, .425], [-.05, .4], [.12, .395], [.2, .44], [.235, .54], [.27, .7], [.305, .84], [.31, .855]];
const seatShell = (g, col) => {
  const N = SEAT.length, M = 5, base = g.p.length / 3, col2 = C(col);
  for (const side of [0, 1]) for (let j = 0; j < N; j++) { const a = SEAT[Math.max(0, j - 1)], b = SEAT[Math.min(N - 1, j + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nz = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, s = side ? -1 : 1; for (let i = 0; i < M; i++) { const t = i / (M - 1) * 2 - 1, e = t * t * .035, w = .245 - (j > 6 ? .02 * (j - 6) : 0) - (j < 1 ? .015 : 0); g.v(t * w, SEAT[j][1] + ny * e - side * .012 * ny, SEAT[j][0] + nz * e - side * .012 * nz, -t * .35 * s, ny * s, nz * s, g.uv[0] + (g.uv[2] - g.uv[0]) * (t * .5 + .5), g.uv[1] + (g.uv[3] - g.uv[1]) * j / N, col2, 1 - (j === 2 || j === 3 ? .1 : 0) * (1 - t * t)); } }
  for (const side of [0, 1]) for (let j = 0; j < N - 1; j++) for (let i = 0; i < M - 1; i++) { const a = base + side * N * M + j * M + i, b = a + M; side ? g.i.push(a, b + 1, a + 1, a, b, b + 1) : g.i.push(a, a + 1, b + 1, a, b + 1, b); }
};
/* n joined seats on a steel beam, centre x,z, facing yaw ry; every shell slightly different */
const seatRow = (g, x, z, ry, n, col, r, occ) => {
  const w = .56, c = Math.cos(ry), s = Math.sin(ry), W = n * w, P = (a, d) => [x + a * c + d * s, z - a * s + d * c];
  for (let i = 0; i < n; i++) { const p = P((i - (n - 1) / 2) * w, 0), k = .88 + r() * .2; g.at(p[0], 0, p[1], ry); seatShell(g, C(col).clone().multiplyScalar(k)); }
  g.at(x, 0, z, ry); g.box(0, .3, .03, W, .055, .07, { col: '#33363a', res: .8 });
  for (let i = 0; i <= n; i++) { const a = (i - n / 2) * w; if (i % 2 === 0 || i === n) { g.box(a * .94, .03, .03, .045, .28, .06, { col: '#3b3e43' }); g.box(a * .94, 0, .03, .06, .03, .56, { col: '#54585e', bev: .01 }); } g.bar([[a, .33, .2], [a, .6, .2], [a, .62, -.2]], .011, { col: '#5a5e64', seg: 5 }); g.box(a, .612, -.02, .045, .025, .34, { col: '#1c1d1f', bev: .008 }); }
  g.off(); if (occ) { occ.box(x, .37, z, W, .05, .4, ry); const b = P(0, .27); occ.box(b[0], .45, b[1], W, .38, .05, ry); }
};
/* suitcases, h along Y. kind 0 hard shell, 1 soft with straps */
const suitcase = (g, x, y, z, ry, w, h, d, col, kind = 0, tilt = 0) => {
  g.at(x, y, z, ry, tilt); g.box(0, 0, 0, w, h, d, { col, bev: kind ? .035 : .05, res: .3, uvs: g.CASE && { '+z': g.CASE[kind], '-z': g.CASE[kind] } });
  if (kind) for (const q of [-.28, .28]) g.box(q * w, -.004, 0, .035, h + .012, d + .012, { col: '#2b241c' }); else for (const q of [-.33, 0, .33]) g.box(q * w, .02, 0, .012, h - .04, d + .01, { col: C(col).clone().multiplyScalar(.6) });
  g.bar([[-.07, h, 0], [-.06, h + .035, 0], [.06, h + .035, 0], [.07, h, 0]], .009, { col: '#17181a' }); g.box(0, h * .78, d / 2 + .003, .07, .03, .008, { col: '#b9b2a0' }); g.off();
};
/* the boy's holdall, about 60 cm long, origin on the floor */
const holdall = g => {
  const N = 10, S = 14, r = .145, L = .56, col = C('#23406b'), base = g.p.length / 3;
  for (let j = 0; j <= N; j++) { const t = j / N, e = Math.min(1, Math.min(t, 1 - t) * 7 + .55), sag = 1 - .16 * Math.sin(t * PI); for (let i = 0; i <= S; i++) { const a = i / S * PI * 2, y = Math.sin(a), x = Math.cos(a); g.v((t - .5) * L, r * .93 + y * r * e * (y > 0 ? sag : .93), x * r * 1.12 * e, 0, y, x, g.uv[0] + (g.uv[2] - g.uv[0]) * t, g.uv[1] + (g.uv[3] - g.uv[1]) * i / S, col, 1 + .06 * Math.sin(t * 23 + a * 2)); } }
  for (let j = 0; j < N; j++) for (let i = 0; i < S; i++) { const a = base + j * (S + 1) + i, b = a + S + 1; g.i.push(a, b, b + 1, a, b + 1, a + 1); }
  for (const s of [-1, 1]) { const k = g.v(s * L / 2, r * .93, 0, s, 0, 0, g.uv[0], g.uv[1], col, .8); for (let i = 0; i <= S; i++) { const a = i / S * PI * 2; g.v(s * L / 2, r * .93 + Math.sin(a) * r * .55, Math.cos(a) * r * .62, s, 0, 0, g.uv[0], g.uv[1], col, .8); } for (let i = 0; i < S; i++) s < 0 ? g.i.push(k, k + 1 + i, k + 2 + i) : g.i.push(k, k + 2 + i, k + 1 + i); }
  for (const q of [-.15, .15]) { const p = []; for (let i = 0; i <= 12; i++) { const a = -2.4 + i / 12 * 4.8; p.push([q, r * .93 + Math.cos(a) * r * 1.0, Math.sin(a) * r * 1.15]); } g.tube(p, .011, { col: '#d9d4c6', seg: 5, n: 14 }); }
  for (const s of [-1, 1]) g.tube([[-.15, .25, s * .06], [-.09, .34, s * .05], [.09, .335, s * .05], [.15, .25, s * .06]], .01, { col: '#d9d4c6', seg: 5, n: 12 });
  g.box(0, .262, 0, .4, .006, .016, { col: '#8d8f93' }); g.box(.24, .1, .1, .05, .07, .1, { col: '#efe9d8', bev: .004 });
};
K.seatRow = seatRow; K.suitcase = suitcase; K.holdall = holdall;
/* a broad-leaved plant in a pot */
const plant = (g, x, z, r, h, seed) => {
  const rn = G.rng(seed); g.lathe(x, 0, z, [[.17, 0], [.22, .02], [.25, .36], [.27, .38], [.27, .42], [.23, .42], [.22, .37], [0, .37]], 16, { col: '#6f6a62' }); 
  for (let i = 0; i < 15; i++) { const a = i * 2.4 + rn() * .5, L = h * (.55 + rn() * .5), lean = .16 + rn() * .5, w = .07 + rn() * .05, col = C('#3f6b36').clone().lerp(C('#8aa04c'), rn() * .5), P = []; for (let k = 0; k <= 6; k++) { const t = k / 6; P.push([t * t * lean * L + t * .05, .38 + L * (t - .32 * t * t * lean * 2), t]); }
    const c = Math.cos(a), s = Math.sin(a), wd = t => t < .35 ? .008 : w * Math.sin((t - .35) / .65 * PI * .93 + .12), base = g.p.length / 3;
    for (const side of [1, -1]) for (const [d, y, t] of P) for (const e of [-1, 0, 1]) { const q = wd(t) * e, dy = Math.abs(e) * wd(t) * .5; g.v(x + c * d - s * q, y + dy, z + s * d + c * q, -c * .5 * side, .8 * side, -s * .5 * side, g.uv[0] + .3 * (g.uv[2] - g.uv[0]) * (e + 1), g.uv[1], col, .5 + t * .6 + (e === 0 ? .12 : 0)); }
    for (let q = 0; q < 2; q++) for (let k = 0; k < 6; k++) for (let e = 0; e < 2; e++) { const A = base + q * 21 + k * 3 + e; q ? g.i.push(A, A + 1, A + 4, A, A + 4, A + 3) : g.i.push(A, A + 4, A + 1, A, A + 3, A + 4); } }
};
K.plant = plant;

/* a small twin jet in two pieces (painted body; wings, tail, engines, wheels), nose towards -Z, centre of the cabin at the origin of the current transform, wheels on y = 0. L about 32 m */
const jetBody = g => {
  const cy = 3.35, R = 1.88, uvBody = [0, 0, 1, 1], J = [[-15.2, .02, -.62], [-14.95, .34, -.58], [-14.4, .78, -.46], [-13.5, 1.22, -.28], [-12.3, 1.62, -.1], [-11, 1.82, -.02], [-9.5, R, 0], [-5, R, 0], [0, R, 0], [5, R, 0], [8, R, 0], [10.5, 1.66, .2], [13, 1.2, .56], [15.2, .66, .94], [16.6, .2, 1.2]], S = 26, base = g.p.length / 3, wh = C('#f1f0ec');
  J.forEach((q, j) => { const a = J[Math.max(0, j - 1)], b = J[Math.min(J.length - 1, j + 1)], sl = -(b[1] - a[1]) / (b[0] - a[0]); for (let i = 0; i <= S; i++) { const t = i / S * PI * 2, x = Math.sin(t), y = -Math.cos(t), l = Math.hypot(1, sl); g.v(x * q[1], cy + q[2] + y * q[1], q[0], x / l, y / l, sl / l, lerp(uvBody[0], uvBody[2], (q[0] + 15.2) / 31.8), lerp(uvBody[1], uvBody[3], i / S), wh); } });
  for (let j = 0; j < J.length - 1; j++) for (let i = 0; i < S; i++) { const a = base + j * (S + 1) + i, b = a + S + 1; g.i.push(a, a + 1, b + 1, a, b + 1, b); }
};
const jetParts = (g, plain) => {
  const cy = 3.35;
  const foil = (r, t, th0, th1, col) => { // [leading z, trailing z, x, y] at root and tip
    const pr = [[0, 0], [.12, .5], [.4, .5], [1, 0]], P = (e, th, k, s) => [e[2], e[3] + pr[k][1] * th * s, lerp(e[0], e[1], pr[k][0])], up = Math.sign(t[2] - r[2]) || 1; for (const s of [1, -1]) for (let k = 0; k < 3; k++) { const A = P(r, th0, k, s), B = P(t, th1, k, s), D = P(t, th1, k + 1, s), E = P(r, th0, k + 1, s); s * up > 0 ? g.quad(E, D, B, A, { col, uv: plain, res: 3 }) : g.quad(A, B, D, E, { col, uv: plain, res: 3 }); } };
  for (const s of [-1, 1]) {
    foil([-3.6, 2.6, s * 1.3, cy - 1.15], [2.2, 3.9, s * 13.8, cy - .2], .72, .2, '#c9cdd0'); foil([11.6, 14.6, s * .5, cy + 1.0], [14.3, 15.7, s * 5.4, cy + 1.45], .3, .1, '#d3d6d8');
    g.box(s * 13.8, cy - .2, 3, .1, .06, .4, { col: s < 0 ? '#c43a30' : '#2f8a4e', uv: plain });
    // engine
    const e = [s * 4.7, cy - 1.85, -2.9]; const en = new THREE.LatheGeometry([[.62, -1.75], [.86, -1.7], [.96, -1.3], [.98, -.2], [.86, 1], [.6, 1.75], [.42, 1.75]].map(p => new THREE.Vector2(p[0], p[1])), 20); en.rotateX(PI / 2); en.translate(...e); g.add(en, { col: '#dcdcd8', uv: plain }); const fan = new THREE.CircleGeometry(.84, 20); fan.rotateY(PI); fan.translate(e[0], e[1], e[2] - 1.55); g.add(fan, { col: '#24262a', uv: plain }); const ex = new THREE.CircleGeometry(.6, 16); ex.translate(e[0], e[1], e[2] + 1.72); g.add(ex, { col: '#1b1c1e', uv: plain }); g.box(e[0], e[1] + .8, e[2] + .6, .2, .75, 2.6, { col: '#c8cacb', uv: plain });
    g.rod([s * 2.5, .5, 1.9], [s * 2.3, cy - 1.2, 1.7], .1, { col: '#8f9499', uv: plain, seg: 8 }); for (const q of [-.24, .24]) { const w = new THREE.CylinderGeometry(.52, .52, .3, 18); w.rotateZ(PI / 2); w.translate(s * 2.5 + q, .52, 1.9); g.add(w, { col: '#1b1c1e', uv: plain }); }
  }
  g.quad([-.06, cy + 1.3, 9.2], [-.06, cy + 1.3, 15.6], [-.04, cy + 6.6, 16.4], [-.04, cy + 6.6, 14.3], { col: '#23406b', uv: plain, n: [-1, 0, 0], res: 3 }); g.quad([.06, cy + 1.3, 15.6], [.06, cy + 1.3, 9.2], [.04, cy + 6.6, 14.3], [.04, cy + 6.6, 16.4], { col: '#23406b', uv: plain, n: [1, 0, 0], res: 3 }); g.quad([0, cy + 1.3, 9.2], [-.06, cy + 1.3, 9.3], [-.04, cy + 6.6, 14.35], [0, cy + 6.6, 14.3], { col: '#d9dde0', uv: plain }); g.quad([.06, cy + 1.3, 9.3], [0, cy + 1.3, 9.2], [0, cy + 6.6, 14.3], [.04, cy + 6.6, 14.35], { col: '#d9dde0', uv: plain });
  g.rod([0, .4, -10.4], [0, cy - 1.6, -10.4], .09, { col: '#8f9499', uv: plain, seg: 8 }); for (const q of [-.2, .2]) { const w = new THREE.CylinderGeometry(.36, .36, .22, 16); w.rotateZ(PI / 2); w.translate(q, .36, -10.4); g.add(w, { col: '#1b1c1e', uv: plain }); }
};
/* side view of the cabin wrapped round the body: u runs nose to tail, v from the belly up one side, over the top and down the other */
const drawJet = (g, x, y, w, h) => {
  g.fillStyle = '#f3f2ee'; g.fillRect(x, y, w, h); const n = G.rng(41), V = t => y + h * (1 - t), side = [.29, .71], U = z => x + w * (z + 15.2) / 31.8, m = w / 31.8;
  g.fillStyle = '#b9bcbe'; g.fillRect(x, V(.17), w, h * .17); g.fillRect(x, V(1), w, h * .17);
  for (const s of side) { const up = s < .5 ? 1 : -1, Y = t => V(s + up * t); g.fillStyle = '#23406b'; g.fillRect(U(-13), Math.min(Y(-.055), Y(-.085)), 28 * m, h * .03); g.fillStyle = '#c9a24e'; g.fillRect(U(-12.4), Math.min(Y(-.095), Y(-.104)), 27 * m, h * .009);
    for (let z = -9.4; z < 8.6; z += .56) { g.fillStyle = '#8d9296'; g.beginPath(); g.ellipse(U(z), Y(.02), m * .15, h * .019, 0, 0, 7); g.fill(); g.fillStyle = '#20262d'; g.beginPath(); g.ellipse(U(z), Y(.02), m * .11, h * .0145, 0, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(70,74,78,.75)'; g.lineWidth = 1.4; for (const z of [-11.1, 9.6]) g.strokeRect(U(z), Math.min(Y(-.075), Y(.085)), m * .9, h * .16);
    g.fillStyle = '#1b2026'; for (const [a, b, c] of [[-14.25, .62, .1], [-13.55, .55, .115]]) { g.beginPath(); g.moveTo(U(a), Y(.075)); g.lineTo(U(a + b), Y(.055)); g.lineTo(U(a + b), Y(c + .01)); g.lineTo(U(a) + m * .16, Y(c + .035)); g.closePath(); g.fill(); } }
  g.strokeStyle = 'rgba(90,94,98,.16)'; g.lineWidth = 1; for (let z = -13; z < 15; z += 1.7) { g.beginPath(); g.moveTo(U(z), y); g.lineTo(U(z), y + h); g.stroke(); }
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(70,64,56,${n() * .05})`; g.fillRect(x + n() * w, y + n() * h, 20 + n() * 90, 1 + n() * 3); }
};

/* =====================================================================
   AIRPORT, 1997. The gate is -Z, the runway and the sea are +X (east, into the morning sun)
   ===================================================================== */
const FLAPS = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:-./';
parts.airport = () => {
  const X = 7.5, Z0 = -14, Z1 = 17, H = 4.4, group = new THREE.Group(), occ = new Occ(), rnd = G.rng(1997), low = G.quality === 'low'; group.name = 'airport';
  const world = { group, props: {}, people: [] }, col = [], SUN = [.87, .365, -.33], bays = [], NB = 8, BW = 3.4, ZB = 14.4;
  const uv = K.cell, PLAIN = uv(8, 0, 0, 1, 1, .012);

  /* ---------- light ---------- */
  const panes = [], areas = [], hulls = []; for (let i = 0; i < NB; i++) { const z1 = ZB - i * BW - .2, z0 = z1 - BW + .4, zm = (z0 + z1) / 2; bays.push([z0, z1]); hulls.push({ ax: 'x', at: X + .12, a0: z0, a1: z1, y0: .44, y1: 3.86 }); for (const [a, b] of [[z0 + .05, zm - .035], [zm + .035, z1 - .05]]) for (const [c, d] of [[.49, 2.72], [2.79, 3.82]]) panes.push({ ax: 'x', at: X + .12, a0: a, a1: b, y0: c, y1: d });
    areas.push({ o: [X - .02, .44, z1], u: [0, 3.42, 0], v: [0, 0, z0 - z1], col: '#d4e4f4', k: 1.75, nu: 2, nv: 2 }, { o: [-1.2, .03, z1 + 1.2], u: [7.2, 0, 0], v: [0, 0, z0 - z1 + .4], col: '#ffd9a0', k: .5, nu: 3, nv: 1 }); }
  areas.push({ o: [1.3, 0, Z0 - .1], u: [0, 2.6, 0], v: [-2.6, 0, 0], col: '#fff2dc', k: 2.6, nu: 1, nv: 2 }); areas.push({ o: [-1.5, 0, Z1 + .05], u: [0, 2.5, 0], v: [3, 0, 0], col: '#e8eef2', k: 1.2, nu: 1, nv: 2 });
  for (let i = 0; i < 4; i++) areas.push({ o: [-5.2, H - .1, 13 - i * 7.6], u: [2.6, 0, 0], v: [0, 0, .5], col: '#f4f1df', k: 13, nu: 2, nv: 1 });
  occ.box(0, -.3, 1.5, 15, .28, 31).box(0, H, 1.5, 15, .3, 31).box(-X - .15, 0, 1.5, .3, H, 31).box(4.55, 0, Z0 - .12, 6.1, H, .24).box(-4.55, 0, Z0 - .12, 6.1, H, .24).box(0, 2.62, Z0 - .12, 3, H - 2.62, .24).box(0, 0, Z1 + .15, 15, H, .3);
  for (let i = 0; i <= NB; i++) occ.box(X + .1, 0, ZB - i * BW, .35, H, .4); // piers
  const L = K.light(occ, { up: '#757a80', down: '#80745f', reach: 1.5, areas, sun: { dir: SUN, col: '#ffdba2', k: 4.6, panes } });

  /* ---------- walls, ceiling, piers ---------- */
  const W = new Geo(.85, occ), A = new Geo(.8, occ), T = new Geo(.6, occ), cream = '#e3dccb', dado = 1.12; A.uv = PLAIN; A.CASE = [uv(8, 6, 3), uv(8, 7, 3)];
  const V = { k: 3, col: cream }, D = { k: .56 };
  wallX(W, -X, 1, Z0, Z1, dado, H, V); wallX(T, -X, 1, Z0, Z1, 0, dado, D);
  for (const s of [-1, 1]) { const a = s < 0 ? -X : 1.35, b = s < 0 ? -1.35 : X; wallZ(W, Z0, 1, a, b, dado, H, V); wallZ(T, Z0, 1, a, b, 0, dado, D); }
  wallZ(W, Z0, 1, -1.35, 1.35, 2.62, H, V); wallZ(W, Z1, -1, -X, X, dado, H, V); wallZ(T, Z1, -1, -X, X, 0, dado, D);
  for (const [d, a, b] of [[1, -1.35, 0], [-1, 1.35, 0]]) wallX(W, a, d, Z0 - .24, Z0, 0, 2.62, V); ceil(W, 2.62, -1.35, 1.35, Z0 - .24, Z0, V);
  wallX(W, X, -1, Z0, Z1, 3.86, H, V); wallX(T, X, -1, Z0, Z1, 0, .44, { k: .56 }); // above and below the glass
  for (let i = 0; i <= NB; i++) { const z = ZB - i * BW, a = i === 0 ? Z1 : z + .2, b = i === NB ? Z0 : z - .2; wallX(W, X, -1, b, a, .44, 3.86, V); if (i > 0) wallZ(W, z + .2, 1, X, X + .2, .44, 3.86, V); if (i < NB) wallZ(W, z - .2, -1, X, X + .2, .44, 3.86, V); }
  flat(W, .44, X - .16, X + .2, Z0, Z1, { k: 3, col: '#cfc8b8' }); wallX(W, X - .16, -1, Z0, Z1, .36, .44, { k: 3, col: '#cfc8b8' }); ceil(W, 3.86, X, X + .2, Z0, Z1, V);
  ceil(W, H, -X, X, Z0, Z1, { k: 3, col: '#d9d5ca', res: 1.2 });
  for (let i = 0; i <= NB; i++) { const z = ZB - i * BW; W.box(0, H - .42, z, 2 * X, .42, .34, { k: 3, col: '#d3cdbf', skip: '+y+x-x', res: 1 }); occ.box(0, H - .42, z, 2 * X, .42, .34); }
  // brown aluminium window frames
  const BR = '#4a3a2c'; bays.forEach(([z0, z1]) => { const zm = (z0 + z1) / 2, x = X + .12; for (const z of [z0 + .025, zm, z1 - .025]) A.box(x, .44, z, .09, 3.42, z === zm ? .07 : .05, { col: BR, res: .7 }); for (const y of [.44, 2.72, 3.81]) A.box(x, y, zm, .09, y === 2.72 ? .07 : .05, z1 - z0, { col: BR, res: .8 }); A.box(x - .07, 1.35, zm + .12, .03, .14, .03, { col: '#a9a59a' }); });
  // skirting, dado rail, conduits
  A.box(-X + .02, dado, 1.5, .05, .05, 31, { col: '#5a4632', res: 1 }); for (const s of [-1, 1]) A.box(s * 4.42, dado, Z0 + .02, 6.1, .05, .05, { col: '#5a4632' }); A.box(0, dado, Z1 - .02, 15, .05, .05, { col: '#5a4632' });
  // round columns
  for (const z of [13, 4.6, -3.2, -10.6]) { A.lathe(-3.7, 0, z, [[.25, 0], [.25, .16], [.235, .17], [.235, 1.2], [.235, 2.2], [.235, 3.2], [.235, H - .42], [.235, H]], 20, { col: '#d6cfbf' }); A.lathe(-3.7, .0, z, [[.256, 0], [.256, .2], [.236, .205]], 20, { col: '#77736b' }); occ.box(-3.7, 0, z, .4, H, .4); col.push(round(-3.7, z, .25)); }
  // ceiling lights, fans of cable
  for (let i = 0; i < NB; i++) for (const x of [-5, -1.2, 2.6]) { const z = ZB - (i + .5) * BW; A.box(x, H - .1, z, 1.5, .1, .24, { col: '#c9c7be', skip: '-y+y' }); const on = !(i === 2 && x === -5); A.quad([x - .73, H - .101, z - .1], [x + .73, H - .101, z - .1], [x + .73, H - .101, z + .1], [x - .73, H - .101, z + .1], { col: '#fbfbf0', lit: on ? 1.25 : .3 }); }

  /* ---------- check-in ---------- */
  A.box(-5.15, 0, 11.6, .7, .98, 2.3, { col: '#7a5636', occ: 1, bev: .015, uvs: { '+x': uv(8, 0, 2, 3, 1) } }); A.box(-5.15, .98, 11.6, .82, .045, 2.4, { col: '#2f2d2a', bev: .012 }); A.box(-4.86, 1.02, 11.6, .3, .16, 2.3, { col: '#8a6440', bev: .012 }); A.box(-4.84, 1.18, 11.6, .36, .035, 2.4, { col: '#2f2d2a', bev: .01 });
  A.box(-5.15, 0, 8.55, .7, .98, 1.5, { col: '#7a5636', occ: 1, bev: .015, uvs: { '+x': uv(8, 0, 2, 2, 1) } }); A.box(-5.15, .98, 8.55, .82, .045, 1.6, { col: '#2f2d2a', bev: .012 });
  // the scale between the desks: steel deck, rollers, a lit dial on a post
  A.box(-5.1, 0, 9.87, 1.05, .2, 1.02, { col: '#5e6266', occ: 1, bev: .015 }); A.box(-5.1, .2, 9.87, 1.0, .03, .96, { col: '#b8bcbf', bev: .01, uvs: { '+y': uv(8, 5, 3) } }); for (let i = 0; i < 9; i++) A.rod([-5.55 + i * .112, .245, 9.45], [-5.55 + i * .112, .245, 10.29], .022, { col: '#cfd2d4', seg: 6 });
  A.rod([-5.55, .2, 9.42], [-5.55, 1.32, 9.42], .028, { col: '#8c9094', seg: 8 }); A.box(-5.55, 1.3, 9.42, .1, .3, .34, { col: '#2a2c2f', bev: .02 }); A.quad([-5.495, 1.33, 9.57], [-5.495, 1.33, 9.27], [-5.495, 1.57, 9.27], [-5.495, 1.57, 9.57], { uv: uv(8, 4, 3), lit: 1.1 });
  // belt behind, and its hatch with rubber strips
  A.box(-6.95, 0, 9.4, .85, .42, 6.6, { col: '#4c4f53', occ: 1, bev: .01 }); A.box(-6.95, .42, 9.4, .68, .02, 6.5, { col: '#1e1f21', uvs: { '+y': uv(8, 7, 2) } }); A.box(-7.42, 0, 5.9, .2, 1.35, 1.1, { col: '#2a2520' }); for (let i = 0; i < 8; i++) A.box(-7.02 + (i % 2) * .01, .44, 5.72, .1, .78, .012, { col: '#26272a' }); A.box(-6.95, .42, 5.9, .95, .95, .34, { col: '#6b6e72', skip: '+z', bev: .01, occ: 1 });
  A.box(-7.4, 1.9, 9.6, .1, .55, 4.6, { col: '#22252a', bev: .02 }); A.quad([-7.34, 1.94, 11.85], [-7.34, 1.94, 7.35], [-7.34, 2.41, 7.35], [-7.34, 2.41, 11.85], { uv: uv(8, 0, 1, 8, 1), lit: 1.15 });
  for (const z of [11.2, 8.5]) { A.box(-5.3, 1.03, z, .36, .3, .36, { col: '#c9c2ae', bev: .03 }); A.quad([-5.485, 1.07, z - .14], [-5.485, 1.07, z + .14], [-5.485, 1.29, z + .14], [-5.485, 1.29, z - .14], { uv: uv(8, 7, 4), lit: .8 }); A.box(-5.42, 1.025, z + .38, .16, .03, .4, { col: '#b9b29e', bev: .008 }); A.lathe(-6.1, 0, z + .1, [[.24, 0], [.05, .05], [.03, .45], [.2, .47], [.21, .52], [0, .53]], 12, { col: '#33353a' }); A.box(-6.3, .62, z + .1, .05, .34, .38, { col: '#33353a', bev: .02 }); }
  suitcase(A, -5.12, .27, 9.86, 1.5, .62, .44, .2, '#6b2f2a', 0); suitcase(A, -6.92, .44, 10.9, .3, .6, .42, .2, '#3d5a4c', 1, -1.45); suitcase(A, -6.95, .44, 7.6, 1.7, .56, .4, .2, '#8a7044', 1, 1.5);
  col.push(box(-5.15, 11.6, .41, 1.2, 1.2), box(-5.15, 8.55, .41, .8, 1.02), box(-5.1, 9.87, .52, .51, .5), box(-6.95, 9.4, .45, 3.5, .45), box(-6.95, 5.9, .5, .3, 1.35), box(-6, 13.2, 1.4, .06, 1.1), box(-5.95, 7.6, .8, .06, 1.1));
  A.box(-6.05, 0, 13.2, 2.8, 1.05, .05, { col: '#7a5636', bev: .01, occ: 1 }); A.box(-6, 0, 7.6, 1.55, 1.05, .05, { col: '#7a5636', bev: .01, occ: 1 });

  /* ---------- seats ---------- */
  const OR = '#a2572f', S = new Geo(.5); S.uv = PLAIN;
  for (const z of [2.7, -1.5, -5.0]) { for (const s of [1, -1]) seatRow(S, 4.35, z + s * .36, s > 0 ? PI : 0, 5, OR, rnd, occ); A.box(4.35, 0, z, .3, .3, .06, { col: '#3b3e43' }); col.push(box(4.35, z, 1.48, .68, .8, { noCam: true })); }
  for (const z of [.8, -7.2]) { seatRow(S, -6.85, z, -PI / 2, 5, OR, rnd, occ); col.push(box(-6.9, z, .42, 1.45, .8, { noCam: true })); }

  /* ---------- the line only passengers cross ---------- */
  const post = (x, z) => { A.lathe(x, 0, z, [[.17, 0], [.17, .015], [.05, .04], [.024, .06], [.024, .9], [.04, .92], [.04, .97], [0, .985]], 14, { col: '#a8abad' }); col.push(round(x, z, .1, .95, { noCam: true })); }, belt = (x0, x1, z) => { const n = 8; for (let i = 0; i < n; i++) { const f = t => .86 - .1 * Math.sin(t * PI), a = lerp(x0, x1, i / n), b = lerp(x0, x1, (i + 1) / n), p = f(i / n), q = f((i + 1) / n); for (const d of [1, -1]) { const P = [[a, p, z], [b, q, z], [b, q + .05, z], [a, p + .05, z]]; d > 0 ? A.quad(...P, { col: '#7a1f22', n: [0, 0, 1] }) : A.quad(P[1], P[0], P[3], P[2], { col: '#7a1f22', n: [0, 0, -1] }); } } col.push(box((x0 + x1) / 2, z, Math.abs(x1 - x0) / 2, .04, .95, { noCam: true })); };
  const LZ = 4.75; for (const x of [1.95, 3.7, 5.45, 7.2]) post(x, LZ); belt(1.95, 3.7, LZ); belt(3.7, 5.45, LZ); belt(5.45, 7.2, LZ); for (const x of [-1.95, -3.35]) post(x, LZ); belt(-3.35, -1.95, LZ); belt(-7.4, -3.95, LZ);
  A.rod([1.95, .95, LZ], [1.95, 1.5, LZ], .015, { col: '#a8abad' }); A.box(1.95, 1.42, LZ, .74, .32, .03, { col: '#ffffff', skip: '+x-x+y-y', uvs: { '+z': uv(8, 0, 4, 2, 1), '-z': uv(8, 0, 4, 2, 1) } });

  /* ---------- gate ---------- */
  const zf = Z0 - .12; for (const x of [-1.3, 1.3]) A.box(x, 0, zf, .1, 2.62, .14, { col: BR }); A.box(0, 2.5, zf, 2.7, .12, .14, { col: BR }); // frame
  for (const s of [-1, 1]) { const x = s * 1.28; A.at(x, 0, zf - .06, s * 1.45); for (const q of [.03, 1.2]) A.box(-s * q, .02, 0, .06, 2.44, .045, { col: BR }); for (const [y, h] of [[.02, .22], [1.02, .07], [2.38, .08]]) A.box(-s * .61, y, 0, 1.17, h, .045, { col: BR }); A.rod([-s * 1.1, .95, .05], [-s * 1.1, 1.35, .05], .014, { col: '#c4bfae' }); A.off(); }
  A.box(0, 2.78, Z0 + .1, 3.1, .56, .2, { col: '#17191d', bev: .02 }); A.quad([-1.5, 2.81, Z0 + .205], [1.5, 2.81, Z0 + .205], [1.5, 3.31, Z0 + .205], [-1.5, 3.31, Z0 + .205], { uv: uv(8, 0, 5, 6, 1), lit: 1.35 });
  A.box(2.35, 0, -12.7, .95, 1.08, .55, { col: '#7a5636', occ: 1, bev: .015, uvs: { '+z': uv(8, 0, 2, 1, 1) } }); A.box(2.35, 1.08, -12.72, 1.05, .04, .66, { col: '#2f2d2a', bev: .01 }); A.box(2.6, 1.12, -12.75, .22, .05, .3, { col: '#d8d2c0', bev: .008 }); A.box(2.1, 1.12, -12.7, .2, .09, .16, { col: '#1b1c1f', bev: .02 }); col.push(box(2.35, -12.7, .52, .33, 1.12));
  // clock case
  A.at(-2.75, 3.12, Z0 + .06, 0, PI / 2); A.lathe(0, -.06, 0, [[.4, 0], [.4, .1], [.36, .12], [.355, .1]], 28, { col: '#26282b' }); A.off();
  { const g = new THREE.CircleGeometry(.36, 32); g.translate(-2.75, 3.12, Z0 + .1); A.add(g, { uv: uv(8, 6, 4), lit: .95 }); }

  /* ---------- things on the walls ---------- */
  const frame = (x, y, z, w, h, cell, face) => { if (face === 'x') { A.box(x + .02, y, z, .04, h, w, { col: '#8d8a83', bev: .008 }); A.quad([x + .045, y + .04, z + w / 2 - .04], [x + .045, y + .04, z - w / 2 + .04], [x + .045, y + h - .04, z - w / 2 + .04], [x + .045, y + h - .04, z + w / 2 - .04], { uv: cell, res: .5 }); } else { A.box(x, y, z + .02, w, h, .04, { col: '#8d8a83', bev: .008 }); A.quad([x - w / 2 + .04, y + .04, z + .045], [x + w / 2 - .04, y + .04, z + .045], [x + w / 2 - .04, y + h - .04, z + .045], [x - w / 2 + .04, y + h - .04, z + .045], { uv: cell, res: .5 }); } };
  frame(-X, 1.45, 3.2, 1.1, 1.65, uv(8, 0, 6, 2, 2, .002), 'x'); frame(-X, 1.45, -1.6, 1.1, 1.65, uv(8, 2, 6, 2, 2, .002), 'x'); frame(-X, 1.45, -5.6, 1.1, 1.65, uv(8, 4, 6, 2, 2, .002), 'x'); frame(-X, 1.45, -9.4, 1.1, 1.65, uv(8, 0, 6, 2, 2, .002), 'x'); frame(4.6, 1.45, Z0, 1.1, 1.65, uv(8, 2, 6, 2, 2, .002)); frame(-4.9, 1.4, Z0, 1.6, 1.1, uv(8, 6, 5, 2, 1, .002));
  // entrance doors to the street, bright behind frosted glass
  for (const x of [-1.5, -.02, .02, 1.5]) A.box(x, 0, Z1 - .06, .07, 2.5, .08, { col: BR }); A.box(0, 2.44, Z1 - .06, 3.05, .08, .08, { col: BR }); A.quad([1.5, .1, Z1 - .04], [-1.5, .1, Z1 - .04], [-1.5, 2.44, Z1 - .04], [1.5, 2.44, Z1 - .04], { col: '#cfdbe2', lit: .95 }); A.box(0, 2.62, Z1 - .08, 1.5, .34, .14, { col: '#17191d', bev: .02 }); A.quad([.72, 2.65, Z1 - .155], [-.72, 2.65, Z1 - .155], [-.72, 2.93, Z1 - .155], [.72, 2.93, Z1 - .155], { uv: uv(8, 2, 4, 2, 1), lit: 1.2 });
  // bins, plants, a trolley with cases
  for (const [x, z] of [[2.45, -7.2], [-3.1, -9.6], [2.5, 9.6]]) { A.lathe(x, 0, z, [[.16, 0], [.16, .62], [.17, .64], [.17, .68], [.13, .68], [.12, .64], [0, .64]], 16, { col: '#8f9396' }); col.push(round(x, z, .17, .68, { noCam: true })); }
  plant(A, 6.6, 15.4, .3, 1.5, 4); plant(A, -6.7, -12.8, .3, 1.7, 9); plant(A, 6.55, -12.9, .3, 1.5, 12); plant(A, -6.7, 15.6, .3, 1.4, 21); for (const [x, z] of [[6.6, 15.4], [-6.7, -12.8], [6.55, -12.9], [-6.7, 15.6]]) col.push(round(x, z, .28, .45, { noCam: true }));
  { const x = 3.7, z = 11.2, ry = .5; A.at(x, 0, z, ry); A.box(0, .16, 0, .62, .03, .95, { col: '#aeb2b5', bev: .01 }); A.bar([[-.29, .18, .45], [-.29, .98, .55], [.29, .98, .55], [.29, .18, .45]], .016, { col: '#aeb2b5' }); A.rod([-.29, .5, .49], [.29, .5, .49], .012, { col: '#aeb2b5' }); A.rod([-.27, 1.0, .57], [.27, 1.0, .57], .024, { col: '#7a1f22', seg: 8 }); for (const [a, b] of [[-.26, .36], [.26, .36], [0, -.4]]) { const w = new THREE.CylinderGeometry(.075, .075, .035, 12); w.rotateZ(PI / 2); w.translate(a, .077, b); A.add(w, { col: '#1b1c1e', uv: PLAIN }); } A.off(); const c = Math.cos(ry), s = Math.sin(ry), P = (a, d) => [x + a * c + d * s, z - a * s + d * c]; let p = P(0, .28); suitcase(A, p[0], .19, p[1], ry, .56, .72, .22, '#30466b', 0); p = P(.02, .02); suitcase(A, p[0], .19, p[1], ry + .05, .52, .5, .2, '#7d6a4a', 1); p = P(0, -.25); suitcase(A, p[0], .19, p[1], ry - .06, .42, .34, .16, '#4a3328', 1); col.push(box(x, z, .36, .55, 1, { rot: ry, noCam: true })); occ.box(x, .16, z, .6, .7, .9, ry); }
  suitcase(A, 5.9, 0, 3.1, .3, .5, .66, .22, '#2f3b34', 0); suitcase(A, -5.9, 0, -.9, 1.2, .44, .56, .2, '#6e4a2e', 1);

  /* ---------- textures ---------- */
  const terrazzo = G.canvasTex(1024, 1024, (g, w) => {
    const n = K.noise(71), r = G.rng(72); K.px(g, w, w, (u, v, o, X, Y) => { const a = n.fbm(u, v, 4, 5), b = n.grain(X, Y), k = 168 + (a - .5) * 46 + (b - .5) * 16; o[0] = k; o[1] = k * .965; o[2] = k * .9; });
    const pal = ['#8d8476', '#6b655c', '#d8d0c0', '#efe9dc', '#a08a70', '#4e4a45', '#b9a88c', '#8a6f5c']; for (let i = 0; i < 5200; i++) { const x = r() * w, y = r() * w, s = 1.5 + r() * r() * 7, a = r() * 6.28; g.fillStyle = pal[r() * pal.length | 0]; g.globalAlpha = .35 + r() * .5; g.beginPath(); for (let k = 0; k < 5; k++) { const q = a + k * 1.257, m = s * (.6 + r() * .5); g.lineTo(x + Math.cos(q) * m, y + Math.sin(q) * m * .8); } g.fill(); }
    g.globalAlpha = 1; g.fillStyle = 'rgba(60,48,30,.75)'; for (const q of [0, 512]) { g.fillRect(q, 0, 3, w); g.fillRect(0, q, w, 3); } g.fillStyle = 'rgba(220,190,120,.55)'; for (const q of [1, 513]) { g.fillRect(q, 0, 1, w); g.fillRect(0, q, w, 1); }
    for (let i = 0; i < 50; i++) { g.strokeStyle = `rgba(40,34,28,${.05 + r() * .12})`; g.lineWidth = .6 + r(); const x = r() * w, y = r() * w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 200, y + (r() - .5) * 200); g.stroke(); }
  }, { repeat: true });
  const azulejo = G.canvasTex(512, 512, (g, w) => { // 4 x 4 tiles, blue on worn white glaze
    const n = K.noise(33), r = G.rng(34), S = 128; g.fillStyle = '#e9e8e0'; g.fillRect(0, 0, w, w); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = i * S, y = j * S, k = 222 + r() * 22 | 0; g.fillStyle = `rgb(${k},${k},${k - 6})`; g.fillRect(x, y, S, S); g.save(); g.translate(x + 64, y + 64); g.globalAlpha = .75 + r() * .25; g.rotate(((i + j) % 2) * PI / 2); g.strokeStyle = '#2d4f88'; g.lineWidth = 7; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 64, s * 64, 44, 0, 7); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(s * 64, s * 64, 57, 0, 7); g.stroke(); g.lineWidth = 7; } g.fillStyle = '#3a619e'; for (let q = 0; q < 4; q++) { g.rotate(PI / 2); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(12, -12, 0, -26); g.quadraticCurveTo(-12, -12, 0, 0); g.fill(); } g.fillStyle = '#c9a24e'; g.beginPath(); g.arc(0, 0, 5, 0, 7); g.fill(); g.restore(); g.globalAlpha = 1; }
    g.fillStyle = 'rgba(96,92,84,.85)'; for (let i = 0; i < 4; i++) { g.fillRect(i * S - 1, 0, 3, w); g.fillRect(0, i * S - 1, w, 3); } for (let i = 0; i < 26; i++) { g.strokeStyle = 'rgba(70,64,54,.25)'; g.lineWidth = 1; let x = r() * w, y = r() * w; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - .5) * 60; y += (r() - .5) * 60; g.lineTo(x, y); } g.stroke(); }
  }, { repeat: true });
  const atlas = G.canvasTex(2048, 2048, (g, W2) => {
    const S = 256, r = G.rng(5), R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x * S, y * S, w * S, h * S); }; g.fillStyle = '#888888'; g.fillRect(0, 0, W2, W2); paint(g, 0, 0, S, 7, [236, 236, 236], 34);
    // 8 x 1 check-in sign
    R(0, 1, 8, 1, '#1b1e23'); text(g, 'CHECK-IN', 420, 330, 112, '#f4f1e6', { align: 'center' }); text(g, 'REGISTO DE BAGAGEM', 1330, 330, 104, '#f2c545', { align: 'center', max: 1200 }); text(g, 'BAGGAGE', 420, 450, 60, '#aeb2b8'); text(g, 'VOOS DOMESTICOS   DOMESTIC FLIGHTS', 1330, 450, 56, '#aeb2b8', { max: 1200 });
    // laminate desk front
    { const n = K.noise(15); K.px(g, 768, S, (u, v, o) => { const q = n(u * 1.4, v, 24) * .5 + n.fbm(u, v * .3, 16, 4) * .5, k = 205 + (q - .5) * 90; o[0] = k; o[1] = k * .97; o[2] = k * .94; }, 0, 2 * S); g.fillStyle = 'rgba(20,14,8,.8)'; for (const x of [0, 256, 512]) g.fillRect(x, 2 * S, 3, S); g.fillStyle = 'rgba(30,22,14,.55)'; g.fillRect(0, 3 * S - 26, 768, 26); for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(20,14,10,${.1 + r() * .2})`; g.fillRect(r() * 740, 3 * S - 30 - r() * 60, 10 + r() * 50, 1 + r() * 2); } }
    R(7, 2, 1, 1, '#9a9a9a'); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${i % 2 ? 0 : 255},${i % 2 ? 0 : 255},${i % 2 ? 0 : 255},.12)`; g.fillRect(7 * S, 2 * S + i * 6.4, S, 2); }
    // scale dial, scale deck, suitcase faces
    R(4, 3, 1, 1, '#101214'); g.fillStyle = '#1d2a1c'; g.fillRect(4 * S + 18, 3 * S + 50, 220, 104); text(g, '08.4', 4 * S + 118, 3 * S + 104, 88, '#7ee06a', { font: 'Consolas, monospace' }); text(g, 'KG', 4 * S + 210, 3 * S + 200, 40, '#c8ccd0'); text(g, 'MAX 20', 4 * S + 80, 3 * S + 200, 34, '#c8ccd0');
    paint(g, 5 * S, 3 * S, S, 17, [205, 208, 210], 30); g.fillStyle = 'rgba(30,32,36,.5)'; for (let i = 0; i < 9; i++) g.fillRect(5 * S + 8 + i * 28, 3 * S + 12, 5, 232);
    paint(g, 6 * S, 3 * S, S, 18, [225, 225, 225], 30); for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(6 * S + 14 + i * 30, 3 * S + 14, 6, 228); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(6 * S + 22 + i * 30, 3 * S + 14, 4, 228); } paint(g, 7 * S, 3 * S, S, 19, [225, 220, 212], 60); g.strokeStyle = 'rgba(30,24,18,.6)'; g.lineWidth = 4; g.strokeRect(7 * S + 30, 3 * S + 104, 196, 124); g.setLineDash([6, 5]); g.lineWidth = 1.5; g.strokeRect(7 * S + 38, 3 * S + 112, 180, 108); g.setLineDash([]);
    // signs
    R(0, 4, 2, 1, '#1c1f24'); text(g, 'SÓ PASSAGEIROS', S, 4 * S + 92, 54, '#f2c545', { max: 470 }); text(g, 'Passengers only beyond this point', S, 4 * S + 168, 30, '#f4f1e6', { max: 470 }); R(2, 4, 2, 1, '#14301f'); text(g, 'SAÍDA  EXIT', 3 * S, 4 * S + 128, 80, '#eef6ee', { max: 470 });
    R(4, 4, 2, 1, '#e8e4d8');
    R(0, 5, 6, 1, '#16181c'); g.fillStyle = '#f2c545'; g.fillRect(28, 5 * S + 28, 220, 200); text(g, '1', 138, 5 * S + 136, 190, '#16181c'); text(g, 'PORTA DE EMBARQUE', 880, 5 * S + 92, 92, '#f4f1e6', { max: 1160 }); text(g, 'Gate   Domestic departures', 880, 5 * S + 186, 60, '#b9bdc3', { max: 1160, w: 400 });
    // clock face, twenty past eight
    R(6, 4, 1, 1, '#f3f0e4'); g.save(); g.translate(6.5 * S, 4.5 * S); for (let i = 0; i < 60; i++) { g.save(); g.rotate(i * PI / 30); g.fillStyle = '#17181a'; i % 5 ? g.fillRect(-1, -121, 2, 8) : g.fillRect(-4, -121, 8, 26); g.restore(); } for (const [a, l, w] of [[(8 + 40 / 60) / 12, 66, 11], [40 / 60, 100, 7]]) { g.save(); g.rotate(a * PI * 2); g.fillStyle = '#17181a'; g.fillRect(-w / 2, -l, w, l + 16); g.restore(); } g.restore();
    R(7, 4, 1, 1, '#06180c'); for (let i = 0; i < 11; i++) { g.fillStyle = '#59c46a'; g.fillRect(7 * S + 18, 4 * S + 20 + i * 20, 40 + r() * 170, 7); }
    // notice board with papers
    R(6, 5, 2, 1, '#7d6143'); for (let i = 0; i < 9; i++) { const x = 6 * S + 16 + (i % 5) * 98 + r() * 8, y = 5 * S + 16 + (i / 5 | 0) * 118 + r() * 10; g.save(); g.translate(x, y); g.rotate((r() - .5) * .08); g.fillStyle = ['#efe9da', '#e6e0c8', '#d8e2e4'][i % 3]; g.fillRect(0, 0, 78, 100); g.fillStyle = 'rgba(40,40,46,.6)'; for (let k = 0; k < 9; k++) g.fillRect(8, 12 + k * 9, 24 + r() * 38, 2.5); g.fillStyle = '#a3302a'; g.beginPath(); g.arc(39, 5, 4, 0, 7); g.fill(); g.restore(); }
    // three travel posters
    const P = (cx, f) => { g.save(); g.translate(cx * S, 6 * S); f(512, 512); g.restore(); }, ridge = (y, amp, c, s) => { const q = G.rng(s); g.fillStyle = c; g.beginPath(); g.moveTo(0, 512); let h = y; for (let x = 0; x <= 512; x += 16) { h += (q() - .5) * amp; h = clamp(h, y - amp * 2, y + amp * 2); g.lineTo(x, h); } g.lineTo(512, 512); g.fill(); };
    const sky = (a, b) => { const q = g.createLinearGradient(0, 0, 0, 400); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 0, 512, 512); };
    P(0, () => { sky('#3f7fae', '#f0d9a8'); ridge(210, 60, '#6d8a92', 3); ridge(270, 50, '#3f6654', 8); g.fillStyle = '#24598a'; g.fillRect(0, 330, 512, 182); ridge(380, 26, '#2c4a34', 5); for (let i = 0; i < 60; i++) { g.fillStyle = ['#e7e2d2', '#c8643a'][i % 2]; g.fillRect(60 + r() * 380, 300 + r() * 60, 9, 7); } g.fillStyle = '#f3efe2'; g.fillRect(0, 424, 512, 88); text(g, 'MADEIRA', 256, 470, 78, '#1f3d5c'); });
    P(2, () => { sky('#e6b45e', '#f5e4bd'); g.fillStyle = '#d8552e'; g.beginPath(); g.arc(360, 150, 56, 0, 7); g.fill(); g.fillStyle = '#1f5077'; g.fillRect(0, 260, 512, 260); for (let i = 0; i < 26; i++) { g.fillStyle = 'rgba(245,228,189,.35)'; g.fillRect(270 + r() * 170, 266 + i * 6, 30 + r() * 60, 2); } g.fillStyle = '#f2efe6'; g.beginPath(); g.moveTo(120, 330); g.lineTo(210, 330); g.lineTo(192, 360); g.lineTo(138, 360); g.fill(); g.beginPath(); g.moveTo(166, 320); g.lineTo(166, 180); g.lineTo(236, 312); g.fill(); g.fillStyle = '#17324a'; g.fillRect(0, 424, 512, 88); text(g, 'PORTO SANTO', 256, 470, 60, '#f5e4bd'); });
    P(4, () => { sky('#8fb7c9', '#f3e7cf'); g.fillStyle = '#c9b69a'; for (let i = 0; i < 26; i++) { const h = 60 + r() * 120; g.fillStyle = ['#d9c4a0', '#c99a6c', '#e8dcc4', '#b98260'][i % 4]; g.fillRect(i * 20, 380 - h, 22, h + 60); g.fillStyle = '#9a4a30'; g.fillRect(i * 20 - 2, 376 - h, 26, 8); } g.strokeStyle = '#8c2d22'; g.lineWidth = 7; g.beginPath(); g.moveTo(0, 250); g.quadraticCurveTo(130, 320, 200, 170); g.quadraticCurveTo(330, 330, 420, 170); g.quadraticCurveTo(470, 260, 512, 260); g.stroke(); g.fillRect(196, 160, 9, 230); g.fillRect(416, 160, 9, 230); g.fillStyle = '#8c2d22'; g.fillRect(0, 424, 512, 88); text(g, 'LISBOA', 256, 470, 82, '#f3e7cf'); });
  });
  const mW = K.mat(K.plaster(61)), mT = K.mat(azulejo), mA = K.mat(atlas);
  const room = W.mesh(L, mW, 'walls'), tiles = T.mesh(L, mT, 'azulejo'), things = A.mesh(L, mA, 'things'), seats = S.mesh(L, mA, 'seats');
  group.add(room, tiles, things, seats);

  /* ---------- floor: worn pale track from the doors to the gate ---------- */
  const worn = K.noise(8), floor = K.floor(L, { x0: -X, x1: X + .02, z0: Z0 - .24, z1: Z1, tex: terrazzo, k: 2, lm: [352, 704], soft: 11, max: 3, name: 'terrazzo', mat: { transparent: true, opacity: .8 }, tint: (x, z) => { const p = Math.exp(-((x - .1 - Math.sin(z * .3) * .3) ** 2) / 2.6), d = worn.fbm((x + 8) / 16, (z + 18) / 36, 8, 4); return (1 + p * .1) * (.86 + d * .26) * (1 - .3 * sm(.25, 0, Math.min(X - Math.abs(x), z + 14, 17 - z))); } }); floor.renderOrder = 1; group.add(floor);
  { // what the polished floor shows: the room, upside down, with bright windows
    const m = K.mirror([room, tiles, things, seats], K.flipY(-.002)), g = new Geo(9); bays.forEach(([z0, z1]) => { g.quad([X + .13, .44, z0], [X + .13, .44, z1], [X + .13, 1.5, z1], [X + .13, 1.5, z0], { col: '#8f9aa0', lit: 1 }); g.quad([X + .13, 1.5, z0], [X + .13, 1.5, z1], [X + .13, 3.86, z1], [X + .13, 3.86, z0], { col: '#ffe9c4', lit: 1.7 }); }); g.quad([-1.3, 0, Z0 - .3], [1.3, 0, Z0 - .3], [1.3, 2.5, Z0 - .3], [-1.3, 2.5, Z0 - .3], { col: '#fff0d4', lit: 1.7 }); m.add(new THREE.Mesh(g.build(), new THREE.MeshBasicMaterial({ vertexColors: true }))); group.add(m);
  }
  group.add(K.catcher(hulls, SUN, .008, .55));

  /* ---------- outside: canopy, apron, jet, runway, sea ---------- */
  const out = new Occ(), GY = -3.2, jx = 24, jz = -10.5, jr = .16, jc = Math.cos(jr), js = Math.sin(jr), JP = (a, d) => [jx + a * jc + d * js, jz - a * js + d * jc];
  out.box(jx, GY + 1.75, jz, 3.4, 3.4, 27, jr).box(jx, GY + 2.2, jz + .5, 26, .3, 3.6, jr); { const p = JP(0, 14); out.box(p[0], GY + 4.5, p[1], .3, 5.4, 4, jr); for (const s of [-1, 1]) { const q = JP(s * 4.7, -2.9); out.box(q[0], GY + .8, q[1], 1.8, 1.7, 3.4, jr); } } out.box(0, GY, 1.5, 15.6, 8, 31.2).box(0, 2.75, -16, 5, .16, 3.8);
  const LO = K.open(out, { up: '#a9c2de', down: '#8a8478', col: '#ffdca8', k: 2.5, dir: SUN }), O = new Geo(4, out); O.uv = PLAIN;
  O.at(jx, GY, jz, jr); jetParts(O, PLAIN); O.off();
  // canopy at the gate, posts, rails, steps
  O.box(0, 2.75, -16, 5, .16, 3.8, { col: '#d8d4c8', under: 1, res: 1 }); for (const x of [-2.35, 2.35]) for (const z of [-14.6, -17.6]) O.rod([x, 0, z], [x, 2.75, z], .05, { col: '#6d7175', seg: 8 }); for (const x of [-2.35, 2.35]) for (const y of [.5, 1]) O.rod([x, y, -14.3], [x, y, -17.7], .02, { col: '#8b8f93' });
  O.box(0, -.18, -16.05, 5, .18, 3.6, { col: '#a9a598', res: .8, under: 1 }); for (let i = 0; i < 16; i++) O.box(0, -.18 - i * .19, -18 - i * .3, 3.4, .19, .32, { col: i % 2 ? '#a39f92' : '#aaa699' }); for (const x of [-1.75, 1.75]) for (const y of [.55, 1]) O.rod([x, y, -17.8], [x, y - 3, -22.6], .02, { col: '#8b8f93' });
  wallZ(O, Z0 - .24, -1, 1.35, 9, GY, 5, { col: '#ddd6c6', uv: PLAIN, res: 2 }); wallZ(O, Z0 - .24, -1, -30, -1.35, GY, 5, { col: '#ddd6c6', uv: PLAIN, res: 2 }); wallX(O, X + .24, 1, Z0 - .24, 40, GY, .44, { col: '#ddd6c6', uv: PLAIN, res: 2 });
  { const p = JP(-1.95, -10.7), g = O; g.at(p[0] - 1.9, GY, p[1], jr); for (let i = 0; i < 11; i++) g.box(-2.6 + i * .31, .25 + i * .19, 0, .33, .06, 1.15, { col: '#8f9498' }); for (const s of [-.6, .6]) { g.bar([[-2.8, 1.1, s], [.6, 3.2, s], [1.7, 3.2, s]], .03, { col: '#d9dbdc' }); g.bar([[-2.7, .25, s], [.6, 2.25, s], [1.7, 2.25, s], [1.7, 3.2, s]], .035, { col: '#d9dbdc' }); g.rod([.6, .3, s], [.6, 2.25, s], .05, { col: '#8b8f93' }); g.rod([1.4, .3, s], [1.4, 2.25, s], .05, { col: '#8b8f93' }); } g.box(1.15, 2.2, 0, 1.2, .07, 1.2, { col: '#8f9498' }); g.box(.1, .2, 0, 3.4, .16, 1.3, { col: '#c8a23a' }); g.off(); }
  { const g = O; g.at(0, GY + .15, 0); let x = 17.5, z = 1.5; for (let i = 0; i < 3; i++) { g.box(x, .15, z + i * 2.6, 1.3, .12, 2.1, { col: '#5a6a72' }); g.bar([[x - .62, .27, z + i * 2.6 - 1], [x - .62, 1.35, z + i * 2.6 - 1], [x + .62, 1.35, z + i * 2.6 - 1], [x + .62, .27, z + i * 2.6 - 1]], .03, { col: '#5a6a72' }); if (i) for (let q = 0; q < 5; q++) g.box(x - .35 + (q % 2) * .6, .27 + (q >> 1) * .3, z + i * 2.6 - .5 + (q % 3) * .4, .55, .28, .38, { col: ['#6b2f2a', '#30466b', '#4b4f45', '#8a7044', '#2a2c30'][q], bev: .03 }); for (const w of [-.7, .7]) for (const s of [-.5, .5]) { const c = new THREE.CylinderGeometry(.17, .17, .1, 10); c.rotateZ(PI / 2); c.translate(x + s, .02, z + i * 2.6 + w); g.add(c, { col: '#1b1c1e', uv: PLAIN }); } } g.box(x, .1, z - 2.7, 1.25, .62, 2.2, { col: '#c8a23a', bev: .08 }); g.box(x, .7, z - 2.2, 1.1, .5, .1, { col: '#2a2c30' }); for (const [a, b] of [[19.6, -14], [20, -20.5], [31, 2.6]]) g.lathe(a, -.15, b, [[.2, 0], [.2, .04], [.13, .05], [.03, .6], [0, .61]], 10, { col: '#d8632c' }); g.off(); }
  // perimeter lamps
  for (let i = 0; i < 4; i++) O.rod([72, GY, -70 + i * 42], [72, GY + 9, -70 + i * 42], .12, { col: '#7d8286', seg: 6 });
  const jt = G.canvasTex(1024, 512, (g, w, h) => drawJet(g, 0, 0, w, h)); jt.wrapS = jt.wrapT = THREE.ClampToEdgeWrapping;
  // the body of the jet needs its own picture; everything else outside uses the plain cell of the atlas
  { const J2 = new Geo(4, out); J2.at(jx, GY, jz, jr); jetBody(J2); group.add(J2.mesh(LO, K.mat(jt), 'jet-body')); }
  group.add(O.mesh(LO, mA, 'outside'));
  const conc = G.canvasTex(512, 512, (g, w) => { const n = K.noise(55), r = G.rng(56); K.px(g, w, w, (u, v, o, X, Y) => { const a = n.fbm(u, v, 4, 5), b = n.grain(X, Y), k = 196 + (a - .5) * 26 + (b - .5) * 18; o[0] = k; o[1] = k * .995; o[2] = k * .98; }); g.fillStyle = 'rgba(40,38,34,.6)'; g.fillRect(0, 0, 3, w); g.fillRect(0, 0, w, 3); for (let i = 0; i < 14; i++) { const x = r() * w, y = r() * w, q = 12 + r() * 50, c = g.createRadialGradient(x, y, 0, x, y, q); c.addColorStop(0, 'rgba(34,30,26,.28)'); c.addColorStop(1, 'rgba(34,30,26,0)'); g.fillStyle = c; g.fillRect(x - q, y - q, q * 2, q * 2); } }, { repeat: true });
  group.add(K.floor(LO, { x0: 7.7, x1: 74, z0: -60, z1: 50, y: GY, tex: conc, k: 6, lm: [256, 384], soft: 16, max: 2.4, name: 'apron', mat: { color: new THREE.Color('#a4a5a3') } }), K.floor(LO, { x0: -40, x1: 7.7, z0: -60, z1: Z0 - .24, y: GY, tex: conc, k: 6, lm: [128, 128], soft: 16, max: 2.4, name: 'apron-gate', mat: { color: new THREE.Color('#a4a5a3') } }));
  const far = new Geo(1e9), line = (x0, x1, z0, z1, c, y = GY + .03) => flat(far, y, x0, x1, z0, z1, { col: c, lit: 1 }); line(20.6, 20.85, -60, 50, '#c9a43c'); line(40, 40.25, -60, 50, '#c9a43c'); line(20.85, 34, -9.1, -8.85, '#c9a43c');
  line(74, 80, -400, 400, '#6d7448', GY - .05); line(80, 108, -500, 500, '#4d5054', GY - .1); for (let z = -390; z < 400; z += 30) line(93.4, 94.6, z, z + 18, '#d8d6cc', GY - .06); line(81, 81.7, -500, 500, '#d8d6cc', GY - .06); line(106.3, 107, -500, 500, '#d8d6cc', GY - .06); line(108, 113, -600, 600, '#7a7a50', GY - .2);
  { const xs = [113, 150, 200, 270, 380, 560, 900, 1500, 2400], cA = C('#2f5f80'), cB = C('#a9b9bb'); for (let i = 0; i < xs.length - 1; i++) { const a = i / (xs.length - 2), c0 = cA.clone().lerp(cB, a), c1 = cA.clone().lerp(cB, (i + 1) / (xs.length - 2)), n = far.p.length / 3; for (const [x, z, c] of [[xs[i], -1, c0], [xs[i], 1, c0], [xs[i + 1], 1, c1], [xs[i + 1], -1, c1]]) far.v(x, -24, z * (900 + x * .9), 0, 1, 0, 0, 0, c, 1, 1); far.i.push(n, n + 1, n + 2, n, n + 2, n + 3); } }
  { const r = G.rng(77); for (const [z0, z1, x, h, c] of [[-150, 420, 1750, 74, '#7f93a4'], [520, 760, 1850, 46, '#8b9cab'], [-420, -330, 1900, 22, '#93a3b0']]) { let a = 0; const N = 26; const hs = []; for (let i = 0; i <= N; i++) { a = a * .72 + (r() - .4) * h * .5; hs.push(Math.max(2, (h * .55 + a) * Math.pow(Math.max(0, Math.sin(PI * i / N)), .55))); } for (let i = 0; i < N; i++) far.quad([x, -26, lerp(z0, z1, i / N)], [x, -26, lerp(z0, z1, (i + 1) / N)], [x, -24 + hs[i + 1], lerp(z0, z1, (i + 1) / N)], [x, -24 + hs[i], lerp(z0, z1, i / N)], { col: c, lit: 1 }); } }
  const farM = new THREE.Mesh(far.build(), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); farM.name = 'sea'; group.add(farM);
  // sun glitter on the water, slowly moving
  const spark = G.canvasTex(256, 256, (g, w) => { const n = K.noise(91); K.px(g, w, w, (u, v, o) => { const a = n(u, v * 1, 64) * n(u + .3, v, 32) * 2.1, k = sm(.62, .95, a); o[0] = 255 * k; o[1] = 226 * k; o[2] = 170 * k; }); }, { repeat: true });
  const gl = new THREE.BufferGeometry(); { const p = [], u = [], c = [], ix = [], d = [.93, -.352], n = [.352, .93], R = [130, 240, 430, 760, 1300, 2200]; R.forEach((q, i) => { for (const s of [-1, 0, 1]) { const w = q * .2; p.push(d[0] * q + n[0] * w * s, -23.7, d[1] * q + n[1] * w * s); u.push(s * w / 60, Math.log(q) * 9); const k = s ? 0 : .35 + i * .16; c.push(k, k, k); } if (i) for (let s = 0; s < 2; s++) { const a = (i - 1) * 3 + s; ix.push(a, a + 1, a + 4, a, a + 4, a + 3); } }); gl.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); gl.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); gl.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); gl.setIndex(ix); }
  const glit = new THREE.Mesh(gl, new THREE.MeshBasicMaterial({ map: spark, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide })); glit.name = 'glitter'; group.add(glit);

  /* ---------- glass, with old smears ---------- */
  { const t = G.canvasTex(256, 256, (g, w) => { const n = K.noise(12); K.px(g, w, w, (u, v, o) => { const a = n.fbm(u, v, 5, 4), b = n(u * 1, v * .25, 40); o[0] = 255; o[1] = 244; o[2] = 224; o[3] = 10 + sm(.5, .8, a) * 26 + b * 9; }); }, { repeat: true }), g = new Geo(9); bays.forEach(([z0, z1]) => g.quad([X + .12, .46, z0], [X + .12, .46, z1], [X + .12, 3.84, z1], [X + .12, 3.84, z0], { k: 3, lit: .8 })); const m = new THREE.Mesh(g.build(), new THREE.MeshBasicMaterial({ map: t, vertexColors: true, transparent: true, depthWrite: false })); m.name = 'glass'; m.renderOrder = 3; group.add(m); }
  /* ---------- light hanging in the air under each window ---------- */
  { const d = new THREE.Vector3(...SUN).normalize(), p = [], c = [], ix = []; bays.forEach(([z0, z1], b) => { for (let q = 0; q < 3; q++) { const z = lerp(z0, z1, (q + .5) / 3), o = p.length / 3, P = (y, t, k) => { p.push(X - d.x * t, y - d.y * t, z - d.z * t); c.push(k, k * .86, k * .6); }, T1 = 3.84 / d.y, T0 = .5 / d.y; P(.5, 0, .014); P(3.84, 0, .018); P(3.84, T1 * .55, .009); P(.5, T0 * .55, .012); P(3.84, T1, 0); P(.5, T0, .003); ix.push(o, o + 1, o + 2, o, o + 2, o + 3, o + 3, o + 2, o + 4, o + 3, o + 4, o + 5); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.name = 'shafts'; m.renderOrder = 4; if (!low) group.add(m); }

  /* ---------- departures board: real flap cells ---------- */
  const board = new THREE.Group(); board.name = 'board'; board.position.set(-1.75, 2.62, .2); group.add(board); world.props.board = board;
  const COLS = 40, ROWS = 6, CW = .118, CH = .172, BWD = COLS * CW + .3, bg = new Geo(.6); bg.uv = PLAIN;
  { bg.at(board.position.x, board.position.y, board.position.z); bg.box(0, 0, 0, BWD, 1.66, .3, { col: '#1a1c20', bev: .02 }); for (const x of [-1.8, 1.8]) bg.rod([x, 1.66, 0], [x, 1.8, 0], .025, { col: '#8b8f93' }); bg.quad([-BWD / 2 + .1, 1.3, .152], [BWD / 2 - .1, 1.3, .152], [BWD / 2 - .1, 1.62, .152], [-BWD / 2 + .1, 1.62, .152], { uv: [0, .76, 1, .99], lit: 1 }); bg.quad([BWD / 2 - .06, .06, -.151], [-BWD / 2 + .06, .06, -.151], [-BWD / 2 + .06, 1.6, -.151], [BWD / 2 - .06, 1.6, -.151], { uv: [0, .02, 1, .27], lit: .92 }); bg.off(); }
  const flapTex = G.canvasTex(512, 512, (g, w) => { g.fillStyle = '#0d0e10'; g.fillRect(0, 0, w, w); for (let i = 0; i < FLAPS.length; i++) { const x = (i % 8) * 64, y = (i >> 3) * 80; const q = g.createLinearGradient(0, y, 0, y + 80); q.addColorStop(0, '#2a2c30'); q.addColorStop(.49, '#1c1e21'); q.addColorStop(.51, '#26282c'); q.addColorStop(1, '#17181b'); g.fillStyle = q; g.fillRect(x + 3, y + 3, 58, 74); text(g, FLAPS[i], x + 32, y + 43, 62, '#f2efe2', { font: 'Arial, Helvetica, sans-serif' }); g.fillStyle = '#050506'; g.fillRect(x + 3, y + 39, 58, 2); } });
  const headTex = G.canvasTex(1024, 512, (g, w, h) => { h = 256; g.fillStyle = '#d9d2bf'; g.fillRect(0, 256, w, 256); paint(g, 128, 256, 128, 9, [217, 210, 191], 30); g.fillStyle = '#23406b'; g.fillRect(0, 384, w, 128); text(g, 'BOA VIAGEM', 512, 434, 76, '#f4f1e6'); text(g, 'Have a good journey', 512, 490, 28, '#f2c545', { w: 400 }); g.fillStyle = '#17191d'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2c545'; g.fillRect(12, 14, 6, 60); text(g, 'PARTIDAS', 34, 46, 58, '#f2c545', { align: 'left' }); text(g, 'Departures', 330, 48, 44, '#c8ccd2', { align: 'left', w: 400 }); [['HORA', 34], ['VOO  FLIGHT', 180], ['PORTA', 700], ['OBSERVAÇÕES', 800]].forEach(([s, x]) => text(g, s, x, 104, 24, '#9aa0a8', { align: 'left' })); paint(g, 0, 256, 128, 3, [236, 236, 236], 30); });
  { const g = bg.build(L); g.translate(-board.position.x, -board.position.y, -board.position.z); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) if (!(bg.f[i] >= 0)) u.setXY(i, .06, .38); const m = new THREE.Mesh(g, K.mat(headTex)); m.name = 'board-case'; board.add(m); }
  const cells = [], target = new Uint8Array(COLS * ROWS), now = new Uint8Array(COLS * ROWS), wait = new Float32Array(COLS * ROWS), cp = [], cu = new Float32Array(COLS * ROWS * 8), ci = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const x = (c - COLS / 2) * CW, y = 1.27 - (r + 1) * (CH + .035), o = cp.length / 3; cp.push(x + .003, y, .156, x + CW - .003, y, .156, x + CW - .003, y + CH, .156, x + .003, y + CH, .156); ci.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3)); const fuv = new THREE.BufferAttribute(cu, 2); fuv.setUsage(THREE.DynamicDrawUsage); fg.setAttribute('uv', fuv); fg.setIndex(ci); const flaps = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ map: flapTex, color: new THREE.Color(.95, .95, .92) })); flaps.name = 'flaps'; board.add(flaps);
  const setCell = (i, k) => { const x = (k % 8) / 8, y = 1 - ((k >> 3) + 1) * 80 / 512, o = i * 8; now[i] = k; cu[o] = cu[o + 6] = x + .005; cu[o + 2] = cu[o + 4] = x + .12; cu[o + 1] = cu[o + 3] = y + .005; cu[o + 5] = cu[o + 7] = y + .151; };
  const write = (r, s, quick) => { s = (s + ' '.repeat(COLS)).slice(0, COLS).toUpperCase(); for (let c = 0; c < COLS; c++) { const i = r * COLS + c, k = Math.max(0, FLAPS.indexOf(s[c])); target[i] = k; if (quick) setCell(i, k); else wait[i] = c * .02; } };
  const rowOf = (t, d, g, o) => (t + ' ' + d + ' '.repeat(26)).slice(0, 28) + g + ' ' + o;
  const list = [['09:15', 'FUNCHAL - LISBOA', '1', 'NO HORARIO'], ['09:40', 'FUNCHAL - PORTO SANTO', '2', 'NO HORARIO'], ['10:25', 'FUNCHAL - PORTO', '1', ''], ['11:10', 'FUNCHAL - LONDRES', '2', ''], ['12:30', 'FUNCHAL - LISBOA', '1', ''], ['13:05', 'FUNCHAL - PORTO SANTO', '2', '']];
  list.forEach((q, r) => write(r, rowOf(...q), true)); fuv.needsUpdate = true;
  world.callFlight = (s = 'EMBARQUE') => write(0, rowOf('09:15', 'FUNCHAL - LISBOA', '1', s)); // the flaps turn; the lead may call this at the farewell

  /* ---------- clock hand, bag ---------- */
  const hand = new THREE.Mesh(new THREE.PlaneGeometry(.012, .34).translate(0, .1, 0), new THREE.MeshBasicMaterial({ color: '#b3261e' })); hand.position.set(-2.75, 3.12, Z0 + .108); hand.name = 'second-hand'; group.add(hand);
  K.prop(world, 'bag', L, mA, uv(8, 7, 3, 1, 1, .02), .95, 0, 5.55, .7, holdall, .3);
  world.props.scale = { x: -5.1, y: .27, z: 9.87 }; // where a bag sits on the scale

  /* ---------- walking, people, light ---------- */
  col.push(box(-X - .1, 1.5, .15, 16, 4.4), box(X + .1, 1.5, .28, 16, 4.4), box(4.45, Z0 - .12, 3.12, .16, 4.4), box(-4.45, Z0 - .12, 3.12, .16, 4.4), box(0, Z1 + .1, 8, .15, 4.4), box(-2.4, -16, .1, 1.8, 1.05, { noCam: true }), box(2.4, -16, .1, 1.8, 1.05, { noCam: true }), box(1.42, -14.8, .08, .62, 2.5, { noCam: true }), box(-1.42, -14.8, .08, .62, 2.5, { noCam: true }));
  const F = [[-1.45, 6.35, -.42, 'mother'], [-.55, 7.0, -.12, 'father'], [.55, 7.0, .12, 'brother'], [1.45, 6.35, .42, 'sister']]; // an arc that opens towards the gate
  F.forEach(([x, z, yaw, role]) => world.people.push({ x, z, yaw, role, kit: 'casual' }));
  [[-3.95, 11.4, PI / 2, 'coat'], [6.4, -3.3, -PI / 2, 'coat'], [2.35, -13.35, PI, 'suit'], [-1.2, 14.8, -2.4, 'casual']].forEach(([x, z, yaw, kit]) => world.people.push({ x, z, yaw, role: 'traveller', kit }));
  [[3.79, 3.06, PI], [4.91, -1.86, 0], [-6.85, .24, -PI / 2]].forEach(([x, z, yaw]) => world.people.push({ x, z, yaw, role: 'traveller', kit: 'casual', act: 'sit', seat: .42 }));
  const a = (x, z, yaw) => ({ x, y: 0, z, yaw }), lamp = { k: 0 };
  Object.assign(world, {
    spawn: { x: .4, z: 12.8, yaw: .06 }, height: () => 0, bounds: { x0: -X, x1: X, z0: -17.7, z1: Z1 }, goals: [], colliders: col, surface: 'tile',
    anchors: { family1: a(F[0][0], F[0][1], F[0][2]), family2: a(F[1][0], F[1][1], F[1][2]), family3: a(F[2][0], F[2][1], F[2][2]), family4: a(F[3][0], F[3][1], F[3][2]), checkin: a(-4.05, 9.9, PI / 2), window: a(6.5, -8.2, -PI / 2), gate: a(0, -12.7, 0), exit: a(0, -16.2, 0), farewell: a(0, 5.5, PI) },
    sky: { top: '#4f86b8', horizon: '#d2dee2', bottom: '#8fa3ac', glow: '#c87630', glowDir: [.87, .2, -.33], stars: 0, clouds: .45, moon: false },
    light: { sun: 1.15, sunColor: '#ffe0b0', sunDir: SUN, hemi: .78, hemiSky: '#dfe6ee', hemiGround: '#8a7a62', exposure: 1, fog: K.fogOf('#d2dee2'), fogDensity: .00042 },
    update(dt, t, p) {
      hand.rotation.z = -Math.floor(t) * PI / 30; spark.offset.set(t * .004, t * .013);
      let any = false; for (let i = 0; i < now.length; i++) { if (now[i] === target[i]) continue; wait[i] -= dt; if (wait[i] > 0) continue; wait[i] = .045; setCell(i, (now[i] + 1) % FLAPS.length); any = true; } if (any) fuv.needsUpdate = true;
      if (G.sun && p) { const k = p.z < Z0 ? 1 : L.sunAt(p.x, 1, p.z); lamp.k += (k - lamp.k) * Math.min(1, dt * 6); G.sun.intensity = .55 + lamp.k * 1.1; } // walking through the light shapes
    },
    dispose() { K.dispose(group); }
  });
  return world;
};
const grey = () => G.canvasTex(256, 256, (g, w, h) => { const n = K.noise(3); K.px(g, w, h, (u, v, o) => { const k = 205 + n.fbm(u, v, 8, 4) * 50; o[0] = o[1] = o[2] = k; }); }, { repeat: true });
const shell = (g, x0, x1, z0, z1, H, col, res) => { // four walls facing in
  g.quad([x0, 0, z1], [x0, 0, z0], [x0, H, z0], [x0, H, z1], { col, res }); g.quad([x1, 0, z0], [x1, 0, z1], [x1, H, z1], [x1, H, z0], { col, res });
  g.quad([x0, 0, z0], [x1, 0, z0], [x1, H, z0], [x0, H, z0], { col, res }); g.quad([x1, 0, z1], [x0, 0, z1], [x0, H, z1], [x1, H, z1], { col, res });
};
const simple = K.simple = (name, o) => {
  const group = new THREE.Group(), occ = new Occ(), g = new Geo(1, occ), L = K.light(occ, { up: '#8a8f98', down: '#6a6660', areas: [] }); group.name = name;
  shell(g, o.x0, o.x1, o.z0, o.z1, o.H, o.wall); (o.boxes || []).forEach(b => g.box(b[0], 0, b[1], b[2], b[3], b[4], { col: b[5] || '#8a7a66', occ: 1 }));
  const tex = grey(); group.add(g.mesh(L, K.mat(tex), 'room'), K.floor(L, { x0: o.x0, x1: o.x1, z0: o.z0, z1: o.z1, tex, k: 2, lm: [256, 256], max: 1.5 }));
  return Object.assign({ group, height: () => 0, bounds: { x0: o.x0, x1: o.x1, z0: o.z0, z1: o.z1 }, goals: [], colliders: (o.boxes || []).map(b => ({ type: 'box', x: b[0], z: b[1], hx: b[2] / 2, hz: b[4] / 2, rot: 0, h: b[3] })), sky: { top: '#5f86ad', horizon: '#d8c8b0', bottom: '#5a6a78', stars: 0, moon: false }, light: { sun: .8, sunColor: '#fff0d8', sunDir: [.85, .42, -.32], hemi: .7, hemiSky: '#cfd8e2', hemiGround: '#5a5248', exposure: 1, fog: '#aebcc6', fogDensity: .001 }, props: {}, people: [], update() {}, dispose() { K.dispose(group); } }, o.w);
};
/* =====================================================================
   THE CABIN. The nose is +Z: he boards at the front (+Z) and walks aft (-Z), past people who face him.
   Every wall faces inwards only, so the camera can stand outside and look in.
   setView(k): 0 the island, about .5 inside cloud, 1 the river and roofs of Lisbon
   ===================================================================== */
parts.plane = () => {
  const group = new THREE.Group(), cabin = new THREE.Group(), sky = new THREE.Group(), occ = new Occ(), rnd = G.rng(97), low = G.quality === 'low'; group.name = 'plane'; group.add(cabin, sky);
  const world = { group: cabin, props: {}, people: [] }, uv = K.cell, PLAIN = uv(4, 0, 0, 1, 1, .02), Z1 = 8.4, Z0 = -8.4, PITCH = .84, ROWS = 16, zr = i => 6.2 - i * PITCH, GAP = 6, SUN = [.72, .5, .42];
  // inside line of the hull, floor to crown: [half width, height]
  const HULL = [[1.6, 0], [1.68, .32], [1.73, .68], [1.735, 1.0], [1.7, 1.32], [1.62, 1.56]], BIN = [[1.62, 1.56], [1.52, 1.6], [1.12, 1.63], [1.02, 1.68], [.955, 1.84], [.93, 2.04], [.96, 2.1]], TOP = [[.96, 2.1], [.86, 2.18], [.6, 2.27], [.3, 2.31], [0, 2.32]];
  const hx = y => { for (let i = 0; i < HULL.length - 1; i++) if (y <= HULL[i + 1][1]) return lerp(HULL[i][0], HULL[i + 1][0], (y - HULL[i][1]) / (HULL[i + 1][1] - HULL[i][1])); return 1.62; };

  /* ---------- light: small windows, cove strips, sun ovals ---------- */
  const panes = [], areas = [], WY = 1.09, WW = .125, WH = .19; for (let i = -1; i <= ROWS; i++) { const z = zr(i) + .12; panes.push({ ax: 'x', at: 1.8, a0: z - WW, a1: z + WW, y0: WY - WH, y1: WY + WH }); if (i % 2 === 0) for (const s of [-1, 1]) areas.push(s > 0 ? { o: [1.7, WY - WH, z + .55], u: [0, .4, 0], v: [0, 0, -1.1], col: '#dcecfb', k: 2.4, nu: 1, nv: 1 } : { o: [-1.7, WY - WH, z - .55], u: [0, .4, 0], v: [0, 0, 1.1], col: '#cfe2f6', k: 1.7, nu: 1, nv: 1 }); }
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) areas.push({ o: [s > 0 ? .55 : -.9, 2.22, 6.9 - i * 2.7], u: [.35, 0, 0], v: [0, 0, 1.6], col: '#fff0d8', k: 2.6, nu: 1, nv: 2 });
  occ.box(0, -.3, 0, 4, .28, 18); for (const s of [-1, 1]) occ.box(s * 1.36, 1.64, 0, .6, .44, 16.8);
  const L = K.light(occ, { up: '#9aa0a8', down: '#77706a', reach: .9, areas, sun: { dir: SUN, col: '#ffe6bd', k: 3.4, panes } });

  /* ---------- shell ---------- */
  const A = new Geo(.42, occ); A.uv = PLAIN;
  const strip = (prof, s, col, o = {}) => { for (let i = 0; i < prof.length - 1; i++) { const a = prof[i], b = prof[i + 1]; s > 0 ? A.quad([a[0], a[1], Z0], [a[0], a[1], Z1], [b[0], b[1], Z1], [b[0], b[1], Z0], Object.assign({ col }, o)) : A.quad([-a[0], a[1], Z1], [-a[0], a[1], Z0], [-b[0], b[1], Z0], [-b[0], b[1], Z1], Object.assign({ col }, o)); } };
  const cream = '#ded9cc', y0 = .72, y1 = 1.46, low2 = HULL.filter(q => q[1] < y0).concat([[hx(y0), y0]]), up2 = [[hx(y1), y1], [1.62, 1.56]];
  for (const s of [-1, 1]) {
    strip(low2, s, '#8f969d'); strip(up2, s, cream); strip(BIN, s, '#e4e0d5'); strip(TOP, s, '#e9e6dd');
    // window belt: one module per row, a real oval hole with a deep reveal
    for (let i = -1; i <= ROWS; i++) {
      const zc = zr(i) + .12, z0 = i === ROWS ? Z0 : zc - PITCH / 2, z1 = i === -1 ? Z1 : zc + PITCH / 2, N = 28, base = A.p.length / 3, wall = C(cream), P = (z, y, d, nx, ny, nz, c, k) => A.v(s * (hx(y) + d), y, z, nx, ny, nz, PLAIN[0] + .1 + (z - z0) * .1, PLAIN[1] + .05 + y * .08, c, k);
      for (let q = 0; q < N; q++) { const a = q / N * PI * 2, c = Math.cos(a), t = Math.sin(a), sup = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e), oz = zc + WW * sup(c, .72), oy = WY + WH * sup(t, .72), ez = c > 0 ? z1 - zc : zc - z0, ey = t > 0 ? y1 - WY : WY - y0, k = Math.min(Math.abs(ez / (c || 1e-6)), Math.abs(ey / (t || 1e-6))), rz = zc + c * k, ry = WY + t * k;
        P(rz, ry, 0, -s, 0, 0, wall, 1); P(zc + (oz - zc) * 1.28, WY + (oy - WY) * 1.22, 0, -s, 0, 0, wall, .96); P(zc + (oz - zc) * 1.1, WY + (oy - WY) * 1.08, .012, -s, 0, 0, wall, 1.1); P(oz, oy, .04, -s * .4, -t * .9, -c * .9, wall, .9); P(oz, oy, .075, 0, -t, -c, wall, .8); }
      for (let q = 0; q < N; q++) for (let e = 0; e < 4; e++) { const a = base + q * 5 + e, b = base + ((q + 1) % N) * 5 + e; s > 0 ? A.i.push(a, a + 1, b + 1, a, b + 1, b) : A.i.push(a, b + 1, a + 1, a, b, b + 1); }
      // corners of the module that the rays above cut off
      for (const [e, f] of [[z0, y0], [z0, y1], [z1, y0], [z1, y1]]) { let b0 = -1, d0 = 1e9, b1 = -1, d1 = 1e9; for (let q = 0; q < N; q++) { const o = (base + q * 5) * 3, z = A.p[o + 2], y = A.p[o + 1]; if (Math.abs(y - f) < 1e-3 && Math.abs(z - e) < d0) { d0 = Math.abs(z - e); b0 = base + q * 5; } if (Math.abs(z - e) < 1e-3 && Math.abs(y - f) < d1) { d1 = Math.abs(y - f); b1 = base + q * 5; } } if (b0 < 0 || b1 < 0) continue; const k = P(e, f, 0, -s, 0, 0, wall, 1), flip = ((e === z0) === (f === y0)) === (s > 0); flip ? A.i.push(k, b0, b1) : A.i.push(k, b1, b0); }
      if (rnd() < .3 && i !== GAP && i !== 9) { const h = .1 + rnd() * .2, x = s * (hx(WY) + .05); const q = [[x, WY + WH - h, zc - s * WW], [x, WY + WH - h, zc + s * WW], [x, WY + WH, zc + s * WW * .8], [x, WY + WH, zc - s * WW * .8]]; A.quad(q[1], q[0], q[3], q[2], { col: '#d8d3c4' }); } // a blind pulled part way
      A.box(s * (hx(.98) - .001), y0, z0, .012, y1 - y0, .012, { col: '#b8b3a6' });
    }
    // bins: door gaps, latches; call panel with lit signs above every row
    for (let i = 0; i <= ROWS; i += 2) { const z = zr(i) + PITCH / 2; A.box(s * .942, 1.72, z, .02, .34, .014, { col: '#a9a59a' }); A.box(s * .95, 1.76, z - PITCH, .02, .03, .12, { col: '#8f8b82' }); }
    for (let i = 0; i < ROWS; i++) { const z = zr(i); A.box(s * 1.3, 1.6, z, .36, .025, .3, { col: '#d3cec0', bev: .008 }); const Q = [[s * 1.3 - .15, 1.598, z - .1], [s * 1.3 + .15, 1.598, z - .1], [s * 1.3 + .15, 1.598, z + .1], [s * 1.3 - .15, 1.598, z + .1]]; A.quad(...Q, { uv: uv(4, 1, 0), lit: .95 }); }
    A.box(s * .9, 2.115, 0, .1, .02, 16.7, { col: '#fff3dc', lit: 1.25 }); A.box(s * .52, .002, 0, .025, .006, 16.4, { col: '#d9b765', lit: .55 }); // cove light, path strip
  }

  /* ---------- seats ---------- */
  const S = new Geo(.34, occ); S.uv = uv(4, 2, 0, 1, 1, .02); const CLOTH = uv(4, 3, 0, 1, 1, .02), BACK = uv(4, 0, 1, 1, 1, .01), blue = '#3d5273';
  const seatPair = (s, z) => {
    for (const q of [0, 1]) { const x = s * (.8 + q * .54); S.at(x, 0, z, 0); const k = C(blue).clone().multiplyScalar(.92 + rnd() * .16);
      S.box(0, .33, .02, .47, .13, .47, { col: k, bev: .035 }); S.at(x, .4, z - .19, 0, -.16); S.box(0, 0, -.05, .47, .66, .1, { col: k, bev: .04, uvs: { '-z': BACK }, skip: '-y' }); S.box(0, .5, .012, .34, .2, .05, { col: k, bev: .025 }); S.quad([-.15, .52, .0385], [.15, .52, .0385], [.15, .69, .0385], [-.15, .69, .0385], { col: '#e6e1d4', uv: CLOTH }); S.quad([-.15, .69, .0385], [.15, .69, .0385], [.15, .705, -.1], [-.15, .705, -.1], { col: '#e6e1d4', uv: CLOTH }); S.off(); }
    for (const q of [0, 1, 2]) { const x = s * (.535 + q * .535); S.box(x, .57, z + .03, .05, .04, .42, { col: '#5f666d', bev: .012, uv: PLAIN }); S.box(x, .36, z - .1, .035, .22, .1, { col: '#4b5157', uv: PLAIN }); }
    for (const x of [.72, 1.42]) { S.box(s * x, 0, z - .02, .035, .34, .05, { col: '#8b9096', uv: PLAIN }); S.box(s * x, .02, z, .03, .03, .46, { col: '#8b9096', uv: PLAIN }); }
    occ.box(s * 1.07, .33, z + .02, 1.05, .12, .46); occ.box(s * 1.07, .45, z - .26, 1.0, .62, .1);
  };
  for (let i = 0; i < ROWS; i++) for (const s of [-1, 1]) if (!(s > 0 && i === GAP)) seatPair(s, zr(i));

  /* ---------- both ends ---------- */
  // front: galley, crew door, curtain; back: two doors and the way out
  const endWall = (z, d, x0, x1, h = 2.32) => wallZ(A, z, d, x0, x1, 0, h, { col: '#d6d1c3', uv: PLAIN });
  endWall(Z1, -1, -1.74, 1.74); endWall(Z0, 1, -1.74, 1.74);
  A.box(0, 0, Z1 - .02, .86, 2.02, .04, { col: '#b9b5a9', bev: .01 }); A.box(.33, .95, Z1 - .06, .03, .12, .05, { col: '#6b6f74' }); A.box(0, 2.06, Z1 - .05, .5, .16, .05, { col: '#17191d' }); A.quad([.24, 2.07, Z1 - .076], [-.24, 2.07, Z1 - .076], [-.24, 2.21, Z1 - .076], [.24, 2.21, Z1 - .076], { uv: uv(4, 1, 1, 1, .5), lit: 1.2 });
  for (const s of [-1, 1]) { A.box(s * 1.18, 0, Z1 - .45, 1.0, 1.98, .06, { col: '#c5c0b2', bev: .01, occ: 1 }); const N = 16, z = Z1 - .72; for (let i = 0; i < N; i++) { const f = q => .03 * Math.sin(q * 2.6 + s), xa = s * (.66 + i / N * .5), xb = s * (.66 + (i + 1) / N * .5), a = [xa, .06, z + f(i)], b = [xb, .06, z + f(i + 1)], c = [xb, 2.02, z + f(i + 1)], e = [xa, 2.02, z + f(i)], sh = C('#6b2a2a').clone().multiplyScalar(.75 + .35 * Math.cos(i * 2.6)); for (const w of [1, -1]) (s * w > 0) ? A.quad(a, b, c, e, { col: sh }) : A.quad(b, a, e, c, { col: sh }); } A.rod([s * .6, 2.03, z], [s * 1.6, 2.03, z], .012, { col: '#a9a59a' }); }
  for (const s of [-1, 1]) { A.box(s * 1.15, 0, Z0 + .5, 1.06, 2.1, .9, { col: '#d2cdbf', bev: .015, occ: 1 }); A.box(s * .608, .12, Z0 + .5, .02, 1.86, .6, { col: '#bdb8aa', bev: .008 }); A.box(s * .6, 1.0, Z0 + .74, .03, .05, .05, { col: '#6b6f74' }); A.quad(...(s > 0 ? [[.595, 1.62, Z0 + .4], [.595, 1.62, Z0 + .6], [.595, 1.82, Z0 + .6], [.595, 1.82, Z0 + .4]] : [[-.595, 1.62, Z0 + .6], [-.595, 1.62, Z0 + .4], [-.595, 1.82, Z0 + .4], [-.595, 1.82, Z0 + .6]]), { uv: uv(4, 2, 1), lit: 1 }); }
  A.box(0, 0, Z0 + .03, .92, 2.04, .06, { col: '#aeb3b6', bev: .02 }); A.box(0, 1.35, Z0 + .07, .2, .3, .02, { col: '#dcecf8', lit: 1.4 }); A.box(0, .95, Z0 + .08, .34, .06, .04, { col: '#c43a30' }); A.box(0, 2.1, Z0 + .06, .6, .17, .06, { col: '#17191d' }); A.quad([-.29, 2.105, Z0 + .092], [.29, 2.105, Z0 + .092], [.29, 2.265, Z0 + .092], [-.29, 2.265, Z0 + .092], { uv: uv(4, 1, 1, 1, .5), lit: 1.25 });
  // blanket and pillow left on a seat, a magazine, a paper cup
  A.box(-1.34, .46, zr(4) + .04, .36, .07, .3, { col: '#a59a83', bev: .03 }); A.box(.8, .46, zr(2) + .05, .2, .012, .28, { col: '#b03a30', ry: .3 }); A.box(-.8, .46, zr(12), .34, .09, .26, { col: '#e6e1d4', bev: .04, ry: .2 });

  /* ---------- textures ---------- */
  const atlas = G.canvasTex(1024, 1024, (g, W) => {
    const Q = 256, n = K.noise(5), r = G.rng(6); g.fillStyle = '#999999'; g.fillRect(0, 0, W, W); paint(g, 0, 0, Q, 7, [238, 238, 238], 16);
    g.fillStyle = '#e8e4d6'; g.fillRect(Q, 0, Q, Q); g.fillStyle = '#17191d'; g.fillRect(Q + 14, 60, 104, 74); g.fillRect(Q + 138, 60, 104, 74); g.strokeStyle = '#f2c545'; g.lineWidth = 7; g.beginPath(); g.arc(Q + 66, 97, 24, 0, 7); g.stroke(); g.fillStyle = '#f4f1e6'; g.fillRect(Q + 40, 92, 52, 9); g.beginPath(); g.moveTo(Q + 156, 92); g.lineTo(Q + 224, 92); g.moveTo(Q + 156, 106); g.lineTo(Q + 224, 106); g.stroke(); for (const x of [60, 128, 196]) { g.fillStyle = '#8a877c'; g.beginPath(); g.arc(Q + x, 190, 20, 0, 7); g.fill(); g.fillStyle = '#2a2c30'; g.beginPath(); g.arc(Q + x, 190, 11, 0, 7); g.fill(); }
    K.px(g, Q, Q, (u, v, o, X, Y) => { const w = ((X >> 1) + (Y >> 1)) & 1, k = 205 + w * 18 + (n.grain(X, Y) - .5) * 44 + (n.fbm(u, v, 4, 5) - .5) * 30, d = ((X % 32) - 16) ** 2 + ((Y % 32 + ((X >> 5) & 1) * 16) % 32 - 16) ** 2 < 9; o[0] = d ? 255 : k; o[1] = d ? 236 : k; o[2] = d ? 170 : k; }, 2 * Q, 0);
    K.px(g, Q, Q, (u, v, o, X, Y) => { const k = 226 + (((X >> 1) & 1) ^ ((Y >> 1) & 1)) * 10 + (n.grain(X, Y) - .5) * 22, e = Math.min(u, 1 - u, v, 1 - v) < .05 ? .82 : 1; o[0] = k * e; o[1] = k * e; o[2] = k * .97 * e; }, 3 * Q, 0);
    // back of a seat: table, pocket, card
    K.px(g, Q, Q, (u, v, o, X, Y) => { const k = 205 + (n.grain(X, Y) - .5) * 40; o[0] = o[1] = o[2] = k; }, 0, Q); g.fillStyle = '#b8b3a5'; g.fillRect(24, Q + 60, 208, 84); g.strokeStyle = 'rgba(20,20,24,.7)'; g.lineWidth = 3; g.strokeRect(24, Q + 60, 208, 84); g.fillStyle = '#6d7278'; g.fillRect(112, Q + 52, 32, 14); g.fillStyle = 'rgba(20,24,34,.55)'; g.fillRect(24, Q + 162, 208, 6); g.fillStyle = '#e8e0cc'; g.fillRect(52, Q + 152, 60, 14); g.fillStyle = '#b03a30'; g.fillRect(124, Q + 148, 74, 18);
    g.fillStyle = '#103d22'; g.fillRect(Q, Q, Q, Q / 2); text(g, 'SAÍDA  EXIT', Q + 128, Q + 66, 40, '#eafbe9', { max: 236 }); g.fillStyle = '#e4e0d2'; g.fillRect(2 * Q, Q, Q, Q); g.fillStyle = '#23406b'; g.beginPath(); g.arc(2 * Q + 128, Q + 66, 26, 0, 7); g.fill(); g.fillRect(2 * Q + 96, Q + 98, 64, 90); g.fillRect(2 * Q + 100, Q + 186, 24, 54); g.fillRect(2 * Q + 132, Q + 186, 24, 54);
  });
  const mA = K.mat(atlas), shell2 = A.mesh(L, mA, 'cabin'), seats = S.mesh(L, mA, 'seats'); cabin.add(shell2, seats);
  const carpet = G.canvasTex(256, 256, (g, w) => { const n = K.noise(44); K.px(g, w, w, (u, v, o, X, Y) => { const k = .8 + (n.grain(X, Y) - .5) * .5 + (n.fbm(u, v, 4, 5) - .5) * .4, d = ((X + Y) % 64 < 3) || ((X - Y + 256) % 64 < 3) ? 1.45 : 1, s = ((X % 64) - 32) ** 2 + ((Y % 64) - 32) ** 2 < 10; o[0] = (s ? 190 : 70 * d) * k; o[1] = (s ? 160 : 82 * d) * k; o[2] = (s ? 96 : 104 * d) * k; }); }, { repeat: true });
  cabin.add(K.floor(L, { x0: -1.62, x1: 1.62, z0: Z0, z1: Z1, tex: carpet, k: .7, lm: [128, 512], soft: 8, max: 3, name: 'carpet', tint: (x, z) => 1.5 - .35 * Math.exp(-x * x / .12) }));
  cabin.add(K.catcher(panes, SUN, .006, .4));

  /* ---------- outside: wing and engine on both sides ---------- */
  const open = K.open(null, { up: '#a9c6e6', down: '#8fa3b4', col: '#fff0d2', k: 2.4, dir: SUN }), O = new Geo(3); O.uv = PLAIN;
  for (const s of [-1, 1]) { // wing swept back, seen through the rear windows
    const P = (x, z, y) => [s * x, y, z], a = [[1.9, -2.4, -.75], [1.9, -7.4, -.75], [13, -8.9, .15], [13, -7.3, .15]], up = i => P(a[i][0], a[i][1], a[i][2] + .16), dn = i => P(a[i][0], a[i][1], a[i][2] - .12);
    s > 0 ? O.quad(up(1), up(2), up(3), up(0), { col: '#cfd3d6', res: 2 }) : O.quad(up(2), up(1), up(0), up(3), { col: '#cfd3d6', res: 2 }); s > 0 ? O.quad(dn(0), dn(3), up(3), up(0), { col: '#e6e8ea', res: 2 }) : O.quad(dn(3), dn(0), up(0), up(3), { col: '#e6e8ea', res: 2 }); s > 0 ? O.quad(dn(2), dn(1), up(1), up(2), { col: '#b9bdc0', res: 2 }) : O.quad(dn(1), dn(2), up(2), up(1), { col: '#b9bdc0', res: 2 });
    const q = (t, z) => [s * lerp(1.9, 13, t), lerp(-.75, .15, t) + .17, z]; O.bar([q(.05, -6.75), q(.95, -8.55)], .012, { col: '#6d7277', seg: 4 }); O.bar([q(.3, -5.6), q(.3, -7.6)], .012, { col: '#6d7277', seg: 4 }); O.bar([q(.62, -6.9), q(.62, -8.2)], .012, { col: '#6d7277', seg: 4 });
    const e = new THREE.LatheGeometry([[.5, -1.5], [.72, -1.45], [.82, -1.1], [.84, 0], [.7, 1], [.5, 1.5]].map(p => new THREE.Vector2(p[0], p[1])), 18); e.rotateX(-PI / 2); e.translate(s * 4.6, -1.5, -2.6); O.add(e, { col: '#dfe1e2' });
  }
  cabin.add(O.mesh(open, mA, 'wing'));

  /* ---------- outside: sea, island, cloud, Lisbon ---------- */
  const HZ = '#cfe0ea', sea = new Geo(1e9), xs = [0, 120, 260, 480, 900, 1700, 2500], ca = C('#1f4f78'), cb = C('#7ea5bb'); for (let i = 0; i < xs.length - 1; i++) for (let q = 0; q < 24; q++) { const P = (r, a) => [Math.cos(a) * r, 0, Math.sin(a) * r], a0 = q / 24 * PI * 2, a1 = (q + 1) / 24 * PI * 2, n = sea.p.length / 3; for (const [r, a, k] of [[xs[i], a0, i], [xs[i + 1], a0, i + 1], [xs[i + 1], a1, i + 1], [xs[i], a1, i]]) { const p = P(r, a), c = ca.clone().lerp(cb, k / (xs.length - 1)); sea.v(p[0], 0, p[2], 0, 1, 0, p[0] / 90, p[2] / 90, c, 1, 1); } sea.i.push(n, n + 2, n + 1, n, n + 3, n + 2); }
  const waves = G.canvasTex(256, 256, (g, w) => { const n = K.noise(91); K.px(g, w, w, (u, v, o) => { const a = n.fbm(u, v, 8, 4), b = n(u, v, 48) * n(u, v, 31), k = 196 + (a - .5) * 90 + sm(.55, .85, b) * 60; o[0] = k; o[1] = k; o[2] = k; }); }, { repeat: true });
  const seaM = sea.mesh(null, K.mat(waves), 'sea'); sky.add(seaM);
  const nz = K.noise(64), IX = 470, W2 = 190, L2 = 400, ih = (x, z) => { // the island: a high spine cut by ravines
    const u = (x - IX) / W2, v = z / L2, edge = 1 - Math.pow(Math.pow(Math.abs(u), 2.4) + Math.pow(Math.abs(v) * (1.02 + .1 * Math.sin(v * 7)), 2.6), .5) + (nz.fbm(u * .3 + .5, v * .3 + .5, 8, 4) - .5) * .42; if (edge <= 0) return -4;
    const rib = Math.abs(nz.fbm(.5 + u * .06, .5 + v * .42, 16, 3) - .5) * 2, big = nz.fbm(u * .25 + .5, v * .35 + .5, 4, 5); return 3 + Math.pow(Math.min(1, edge * 1.25), .72) * (52 + big * 128) * (1 - .5 * (1 - rib) * (1 - Math.min(1, edge)));
  };
  const I = new Geo(1e9), g1 = C('#4d6b36'), g2 = C('#2f4a2c'), rk = C('#7a5f49'), lt = C('#9aa35c'), wh = C('#f2efe6'), tc = new THREE.Color(), rn = G.rng(14);
  I.field(IX - W2 * 1.15, IX + W2 * 1.15, -L2 * 1.12, L2 * 1.12, low ? 56 : 84, low ? 100 : 150, ih, (x, z, y) => { const n = nz.fbm(x / 140 + 9, z / 140 + 9, 8, 4), s = Math.abs(ih(x + 3, z) - ih(x - 3, z)) / 6; tc.copy(g1).lerp(g2, sm(30, 90, y) * .8 + n * .3).lerp(lt, sm(.55, .7, n) * sm(70, 20, y) * .7).lerp(rk, sm(.75, 1.4, s) * .75 + sm(95, 130, y) * .6); if (y < 4.5) tc.copy(rk).multiplyScalar(.8); return tc; });
  { const N = I.p.length / 3; for (let i = 0; i < (low ? 500 : 1100); i++) { const z = (rn() * 1.5 - .85) * L2, x = IX - W2 * (.5 + rn() * .55), y = ih(x, z); if (y < 4 || y > 62 || rn() < y / 90) continue; const s = 1.2 + rn() * 1.4; I.box(x, y - .5, z, s, s * .9, s, { col: rn() < .72 ? wh : '#c9663e', uv: [.1, .1, .12, .12] }); } I.n0 = N; }
  const landTex = G.canvasTex(256, 256, (g, w) => { const n = K.noise(23); K.px(g, w, w, (u, v, o, X, Y) => { const k = 210 + (n.fbm(u, v, 16, 4) - .5) * 110 + (n.grain(X, Y) - .5) * 26; o[0] = o[1] = o[2] = k; }); }, { repeat: true }); const mLand = K.mat(landTex); I.u = I.u.map(v => v * 5);
  const sunI = K.open(null, { up: '#8fa8c4', down: '#5a6a5c', col: '#ffe9c4', k: 2.1, dir: [-.45, .55, .5] }), island = new THREE.Group(); island.name = 'island'; island.add(I.mesh(sunI, mLand, 'island-land'));
  const puff = G.canvasTex(512, 512, (g, w) => { const n = K.noise(29); K.px(g, w, w, (u, v, o) => { const a = n.fbm(u, v, 4, 5), b = n.fbm(u, v, 8, 4), k = sm(.46, .74, a * .7 + b * .3), l = n.fbm(u + .012, v + .012, 4, 5) - a; o[0] = 238 + l * 260; o[1] = 242 + l * 240; o[2] = 248 + l * 190; o[3] = 255 * k; }); }, { repeat: true });
  const surf = new Geo(1e9); { const N = 90, R = a => { let r = .2; const c = Math.cos(a), s = Math.sin(a); while (r < 1.3 && ih(IX + c * r * W2, s * r * L2) > 0) r += .008; return r; }, rr = []; for (let i = 0; i <= N; i++) rr.push(R(i / N * PI * 2)); for (let i = 0; i < N; i++) { const P = (k, m) => { const a = k / N * PI * 2, r = rr[k] + m; return [IX + Math.cos(a) * r * W2, .6, Math.sin(a) * r * L2]; }; surf.quad(P(i + 1, -.03), P(i, -.03), P(i, .012 + rn() * .02), P(i + 1, .012 + rn() * .02), { col: '#eaf4f6', lit: .95, n: [0, 1, 0] }); } } island.add(new THREE.Mesh(surf.build(), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  const cloudQuad = (x, y, z, sx, sz, t, op) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: puff.clone(), transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide })); m.material.map.needsUpdate = true; m.material.map.repeat.set(t, t * sz / sx); m.position.set(x, y, z); m.renderOrder = 1; return m; };
  const cap = cloudQuad(IX + 20, 92, 20, 420, 900, 1.6, .85); island.add(cap); sky.add(island);

  /* Lisbon: the river mouth, terracotta roofs, one red bridge (the only one open in 1997) */
  const lisbon = new THREE.Group(); lisbon.name = 'lisbon'; lisbon.visible = false; const n2 = K.noise(83), LX = 430, river = z => LX + 40 + 46 * Math.sin(z / 260) + 12 * Math.sin(z / 70), wide = z => 74 + 90 * sm(180, 520, z) + 14 * Math.sin(z / 120);
  const lh = (x, z) => { const d = Math.abs(x - river(z)) - wide(z); return d < 0 ? -3 : 1.5 + sm(0, 60, d) * (6 + 34 * n2.fbm(x / 900 + 3, z / 900 + 3, 8, 4)); };
  const LS = 1024, X0 = 60, X9 = 960, Z9 = 700, town = G.canvasTex(LS, LS, (g, w) => {
    const pal = [[196, 112, 78], [208, 132, 92], [182, 96, 70], [226, 206, 176], [236, 228, 212], [170, 150, 128]], q = G.rng(9), tone = []; for (let i = 0; i < 4096; i++) tone.push(q());
    let row = -1, mid = 0, half = 0; K.px(g, w, w, (u, v, o, X, Y) => {
      const x = lerp(X0, X9, u), z = lerp(-Z9, Z9, v); if (Y !== row) { row = Y; mid = river(z); half = wide(z); } const d = Math.abs(x - mid) - half, city = n2.fbm(x / 1400 + 1, z / 1400 + 1, 8, 4) + (x < LX ? .12 : -.05) - Math.max(0, d - 230) / 900, a = n2.fbm(x / 700, z / 700, 16, 4);
      if (city > .5) { const wx = x + (a - .5) * 60, wz = z + (n2.fbm(x / 600 + .3, z / 600, 16, 4) - .5) * 60, bx = Math.floor(wx / 7.5), bz = Math.floor(wz / 5.5), fx = wx / 7.5 - bx, fz = wz / 5.5 - bz, t = tone[((bx * 73 + bz * 151) & 4095)], st = fx < .16 || fz < .18, c = pal[(t * 6) | 0], k = st ? .62 : .78 + ((t * 97) % 1) * .4; if (st) { o[0] = 150; o[1] = 142; o[2] = 130; } else { o[0] = c[0] * k; o[1] = c[1] * k; o[2] = c[2] * k; } if (((bx * 7 + bz * 13) & 63) < 4) { o[0] = 88; o[1] = 112; o[2] = 66; } }
      else { const f = tone[((Math.floor(x / 34 + a * 3) * 19 + Math.floor(z / 26 + a * 4) * 61) & 4095)], k = .8 + a * .4; o[0] = (120 + f * 70) * k; o[1] = (126 + f * 42) * k; o[2] = (74 + f * 34) * k; }
      const e = n2.grain(X, Y) * .14 + .93; o[0] *= e; o[1] *= e; o[2] *= e;
    });
  });
  { const T = new Geo(1e9), one = C('#ffffff'); T.field(X0, X9, -Z9, Z9, 60, 90, lh, () => one, {}); const m = T.mesh(K.open(null, { up: '#7f94ac', down: '#6a6458', col: '#ffe6c0', k: 1.55, dir: [-.4, .6, .45] }), K.mat(town), 'lisbon-land'); lisbon.add(m);
    const b = new Geo(1e9), zb = -150, rx = river(zb), wd = wide(zb), red = '#a8402f', dy = 17, D = x => [x, dy, zb]; b.box(rx, dy - 1.2, zb, wd * 2 + 70, 2.2, 5, { col: red }); for (const s of [-1, 1]) { const x = rx + s * wd * .55; for (const q of [-3, 3]) b.box(x, -2, zb + q, 3.4, 52, 1.8, { col: red }); b.box(x, 46, zb, 3, 3, 8, { col: red }); b.box(x, 24, zb, 3, 2, 8, { col: red }); } for (const q of [-3, 3]) { const p = [], c = wd * .55; for (let i = -14; i <= 14; i++) { const x = i / 14 * wd * 1.1, a = Math.abs(x) <= c ? 20 + 28 * (x / c) ** 2 : 48 - 30 * (Math.abs(x) - c) / (wd * .55); p.push([rx + x, a, zb + q]); } b.bar(p, .55, { col: red, seg: 4 }); } for (const [x, k] of [[-1, 1], [1, 1]]) for (let i = 0; i < 4; i++) b.box(rx + x * (wd + 8 + i * 14), -2, zb, 3, dy, 4, { col: '#b9b2a4' }); const bm = b.mesh(sunI, mLand, 'bridge'); lisbon.add(bm); }
  sky.add(lisbon);
  const deck = cloudQuad(0, -62, 0, 3400, 3400, 5, .5), veil = [-1, 1].map(s => { const m = new THREE.Mesh(new THREE.PlaneGeometry(44, 16), new THREE.MeshBasicMaterial({ map: puff.clone(), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false, color: '#f4f7fa' })); m.material.map.needsUpdate = true; m.material.map.repeat.set(1.4, .6); m.position.set(s * 15, 0, 0); m.rotation.y = s * PI / 2; m.renderOrder = 2; m.name = 'cloud-veil'; return m; }), white = [-1, 1].map(s => { const m = new THREE.Mesh(new THREE.PlaneGeometry(90, 40), new THREE.MeshBasicMaterial({ color: '#e9eff3', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.position.set(s * 24, 0, 0); m.rotation.y = s * PI / 2; m.renderOrder = 2; m.name = 'cloud-white'; return m; });
  deck.name = 'cloud-deck'; sky.add(deck, ...veil, ...white);

  let view = 0; world.setView = k => {
    k = view = clamp(k, 0, 1); const a = sm(0, .52, k), b = sm(.5, 1, k), c = Math.max(0, 1 - Math.abs(k - .5) / .17), alt = -128 - 60 * sm(0, .45, k) + 74 * sm(.55, 1, k);
    seaM.position.y = alt; island.position.set(a * 260, alt, lerp(60, -1500, a)); island.visible = k < .56; lisbon.position.set(-60 * b, alt, lerp(1300, 120, b)); lisbon.visible = k > .44;
    deck.position.y = alt * .46; deck.material.opacity = lerp(.42, .95, sm(.12, .4, k)) * (1 - .62 * sm(.6, .9, k)); veil.forEach(m => { m.material.opacity = c * .95; m.visible = c > .01; }); white.forEach(m => { m.material.opacity = Math.min(1, c * 1.5) * .92; m.visible = c > .01; });
  };
  world.setView(0);

  /* ---------- walking, people ---------- */
  const mBag = K.prop(world, 'bag', L, mA, PLAIN, .8, .46, zr(9) + .04, .1, g => holdall(g), .3); cabin.add(mBag); // on the empty seat beside his
  const yaw = PI, sit = (i, x) => world.people.push({ x, z: zr(i) + .02, yaw, role: 'traveller', kit: rnd() < .5 ? 'casual' : 'coat', act: 'sit', seat: .46 });
  sit(1, -1.34); sit(3, .8); sit(5, -.8); sit(8, -1.34); sit(11, 1.34); sit(13, -.8);
  const an = (x, z, y = 0) => ({ x, y: 0, z, yaw: y }), zg = zr(GAP), col = [K.cbox(-1.14, 0, .62, 8.4, 1.1, { noCam: true })];
  col.push(K.cbox(1.14, (Z1 + zg + .5) / 2, .62, (Z1 - zg - .5) / 2, 1.1, { noCam: true }), K.cbox(1.14, (Z0 + zg - .52) / 2, .62, (zg - .52 - Z0) / 2, 1.1, { noCam: true }));
  world.group = group;
  return Object.assign(world, {
    spawn: { x: 0, z: 7.1, yaw: 0 }, height: () => 0, bounds: { x0: -1.75, x1: 1.75, z0: Z0 + .05, z1: Z1 - .05 }, goals: [], colliders: col, surface: 'carpet', seatSpot: { x: 1.34, y: .46, z: zr(9) + .02, yaw: PI },
    anchors: { seat: an(.05, zr(9), PI), window: an(1.12, zg - .02, -PI / 2), exit: an(0, -7.3, 0) },
    sky: { top: '#2f6fb0', horizon: HZ, bottom: '#9fb9c9', glow: '#7a5a2c', glowDir: [.72, .3, .42], stars: 0, clouds: .3, moon: false },
    light: { sun: 1.0, sunColor: '#fff0d6', sunDir: SUN, hemi: .85, hemiSky: '#e6eaee', hemiGround: '#8f877c', exposure: 1, fog: K.fogOf(HZ), fogDensity: .00085 },
    update(dt, t) { // engine hum in the frame, a slow lean, cloud running past
      const v = t * .9; puffRun(deck, 0, -t * .0022); puffRun(cap, 0, -t * .0012); if (veil[0].visible) { puffRun(veil[0], -v * .55, 0); puffRun(veil[1], v * .55, 0); }
      if (!G.reduced) { cabin.position.y = Math.sin(t * 61) * .0011 + Math.sin(t * 43.7) * .0009 + Math.sin(t * 1.9) * .002; cabin.position.x = Math.sin(t * 53.3) * .0007; sky.rotation.z = Math.sin(t * .17) * .02 + Math.sin(t * .41) * .006; sky.rotation.x = Math.sin(t * .11) * .006; }
    },
    dispose() { K.dispose(group); puff.dispose(); }
  });
};
const puffRun = (m, x, y) => { const o = m.material.map.offset; o.x = x % 1; o.y = y % 1; };
parts.lisbon = () => simple('lisbon', { x0: -4, x1: 4, z0: -12, z1: 4, H: 3, wall: '#8a93a0', boxes: [[-3.3, -1, 1, 1.7, 2], [-3.3, 2, 1, 1.7, 2]], w: { spawn: { x: 0, z: 2, yaw: 0 }, anchors: { bed: { x: -2, y: 0, z: 2, yaw: PI / 2 }, window: { x: 2, y: 0, z: 2.6, yaw: PI }, phone: { x: 0, y: 0, z: -9, yaw: 0 }, corridor: { x: 0, y: 0, z: -4, yaw: 0 }, exit: { x: 0, y: 0, z: -11, yaw: 0 } } } });
})();
