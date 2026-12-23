/* The journey, summer 1997: a small island airport, a jet cabin, and an academy dormitory at night.
   Also defines G.roomKit, the indoor kit shared with world-gym.js: geometry with ray-traced light baked
   into vertex colours and floor light maps when the world is built, so the rooms need no real lights. */
(() => {
'use strict';
const G = window.G = window.G || {};
G.worlds = G.worlds || {};

/* =====================================================================
   KIT
   ===================================================================== */
const K = G.roomKit = {}, PI = Math.PI;
const clamp = K.clamp = (x, a, b) => x < a ? a : x > b ? b : x, lerp = K.lerp = (a, b, t) => a + (b - a) * t;
const sm = K.sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const cols = {}, C = K.C = h => h.isColor ? h : cols[h] || (cols[h] = new THREE.Color(h));

/* tileable value noise and fractal sums, u and v in 0..1 */
K.noise = seed => {
  const r = G.rng(seed), g = new Float32Array(65536); for (let i = 0; i < 65536; i++) g[i] = r();
  const n = (u, v, p) => {
    const x = u * p, y = v * p, xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const a = ((xi % p) + p) % p, b = a + 1 === p ? 0 : a + 1, c = (((yi % p) + p) % p) << 8, d = (((yi + 1) % p + p) % p) << 8;
    const q = g[c + a], s = g[d + a], t = q + (g[c + b] - q) * fx; return t + (s + (g[d + b] - s) * fx - t) * fy;
  };
  const T = 256, bake = {};
  n.fbm = (u, v, p, o) => {
    const key = p * 10 + o; let t = bake[key];
    if (!t) { t = bake[key] = new Float32Array(T * T); for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) { let s = 0, a = .5, w = 0, q = p; for (let k = 0; k < o && q <= 256; k++) { s += n(i / T, j / T, q) * a; w += a; a *= .55; q *= 2; } t[j * T + i] = s / w; } }
    const x = u * T, y = v * T, xf = Math.floor(x), yf = Math.floor(y), fx = x - xf, fy = y - yf, x0 = xf & 255, x1 = (xf + 1) & 255, y0 = (yf & 255) << 8, y1 = ((yf + 1) & 255) << 8, a = t[y0 + x0], b = t[y1 + x0], c = a + (t[y0 + x1] - a) * fx;
    return c + (b + (t[y1 + x1] - b) * fx - c) * fy;
  };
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
  constructor() { this.a = []; }
  box(x, y, z, sx, sy, sz, ry = 0) { this.a.push(x, z, Math.cos(ry), Math.sin(ry), sx / 2, sz / 2, y, y + sy); return this; }
  cast(px, py, pz, dx, dy, dz, max) { // distance to the first box, or max. A box that holds the start point is ignored
    const a = this.a, iy = 1 / (dy || 1e-9); let best = max;
    for (let i = 0; i < a.length; i += 8) {
      let t0 = (a[i + 6] - py) * iy, t1 = (a[i + 7] - py) * iy; if (t0 > t1) { const q = t0; t0 = t1; t1 = q; }
      if (t1 < 0 || t0 > best) continue;
      const rx = px - a[i], rz = pz - a[i + 1], c = a[i + 2], s = a[i + 3]; let lx = rx, lz = rz, ex = dx, ez = dz;
      if (s !== 0) { lx = rx * c - rz * s; lz = rx * s + rz * c; ex = dx * c - dz * s; ez = dx * s + dz * c; }
      const ix = 1 / (ex || 1e-9), iz = 1 / (ez || 1e-9);
      let u0 = (-a[i + 4] - lx) * ix, u1 = (a[i + 4] - lx) * ix; if (u0 > u1) { const q = u0; u0 = u1; u1 = q; } if (u0 > t0) t0 = u0; if (u1 < t1) t1 = u1; if (t0 > t1) continue;
      u0 = (-a[i + 5] - lz) * iz; u1 = (a[i + 5] - lz) * iz; if (u0 > u1) { const q = u0; u0 = u1; u1 = q; } if (u0 > t0) t0 = u0; if (u1 < t1) t1 = u1;
      if (t0 <= t1 && t0 > 1e-3 && t0 < best) best = t0;
    }
    return best;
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
      if (occ.cast(px, py, pz, dx, dy, dz, .98) < .98) continue;
      r += S[i + 6] * w; g += S[i + 7] * w; b += S[i + 8] * w;
    }
    out[0] = r; out[1] = g; out[2] = b;
  };
  L.sunAt = (x, y, z) => { // 0..1: does the sun reach this point through a window? Edges soften with distance
    if (!sun) return 0; let best = 0, far = 60;
    if (!sun.panes) best = 1;
    else for (const p of sun.panes) {
      const X = p.ax === 'x', t = X ? (p.at - x) / sd.x : (p.at - z) / sd.z; if (t <= -.02) continue;
      const a = X ? z + sd.z * t : x + sd.x * t, h = y + sd.y * t, s = Math.min(a - p.a0, p.a1 - a, h - p.y0, p.y1 - h), w = .006 + t * .009; if (s <= -w) continue;
      const k = sm(-w, w, s); if (k > best) { best = k; far = t + (p.far || 0); }
    }
    if (best <= 0) return 0;
    return occ.cast(x, y, z, sd.x, sd.y, sd.z, far) < far ? 0 : best;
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
  const L = { dir: d, sunCol: [sc.r * sk, sc.g * sk, sc.b * sk], sunAt: (x, y, z) => occ && occ.cast(x, y, z, d.x, d.y, d.z, 80) < 80 ? 0 : 1 };
  L.soft = (x, y, z, nx, ny, nz, out) => { const m = ny * .5 + .5; let a = 1; if (occ && o.reach) { a = 0; for (let i = 0; i < 5; i++) { const h = i * 1.2566, dx = nx + Math.cos(h) * .8, dy = ny + (i % 2) * .6, dz = nz + Math.sin(h) * .8; a += .25 + .75 * occ.cast(x + nx * .02, y + ny * .02, z + nz * .02, dx, dy, dz, o.reach) / o.reach; } a /= 5; } out[0] = lerp(dn.r, up.r, m) * a; out[1] = lerp(dn.g, up.g, m) * a; out[2] = lerp(dn.b, up.b, m) * a; };
  L.at = (x, y, z, nx, ny, nz, out) => { L.soft(x, y, z, nx, ny, nz, out); const c = nx * d.x + ny * d.y + nz * d.z; if (c <= 0) return; const k = c * sk * L.sunAt(x + nx * .03, y + ny * .03, z + nz * .03); out[0] += sc.r * k; out[1] += sc.g * k; out[2] += sc.b * k; };
  return L;
};

/* geometry collector: colours are albedo until build(light) bakes them. o.lit = fixed brightness, not baked */
const FACES = [[0, 0, 1, 1, 0, 0, 0, 1, 0, '+z'], [0, 0, -1, -1, 0, 0, 0, 1, 0, '-z'], [1, 0, 0, 0, 0, -1, 0, 1, 0, '+x'], [-1, 0, 0, 0, 0, 1, 0, 1, 0, '-x'], [0, 1, 0, 1, 0, 0, 0, 0, -1, '+y'], [0, -1, 0, 1, 0, 0, 0, 0, 1, '-y']];
class Geo {
  constructor(res = 1, occ = null) { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; this.f = []; this.res = res; this.occ = occ; this.m = null; }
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
    const k = 1 / (o.k || 1), O = o.o || [0, 0], uv = o.uv || [O[0], O[1], O[0] + w * k, O[1] + h * k], col = C(o.col || '#ffffff'), base = this.p.length / 3, s = o.s || [1, 1];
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
      const uv = o.uv ? [(o.uv[0] + o.uv[2]) / 2, (o.uv[1] + o.uv[3]) / 2] : [.5, .5], sh = o.edge || 1.12;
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
    const col = C(o.col || '#ffffff'), uv = o.uv || [0, 0, 1, 1], N = []; for (let j = 0; j < prof.length - 1; j++) { const a = prof[j], b = prof[j + 1], l = Math.hypot(b[1] - a[1], a[0] - b[0]) || 1; N.push([(b[1] - a[1]) / l, (a[0] - b[0]) / l]); }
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
    const n = o.seg || 6, d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(d[0], d[1], d[2]) || 1, col = C(o.col || '#ffffff'), r1 = o.r1 === undefined ? r : o.r1, uv = o.uv || [0, 0, 1, 1]; d[0] /= L; d[1] /= L; d[2] /= L;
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
    const col = C(o.col || '#ffffff'), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, uv = o.uv || [0, 0, 1, 1], base = this.p.length / 3;
    for (let i = 0; i < P.count; i++) this.v(P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i), lerp(uv[0], uv[2], U ? U.getX(i) : 0), lerp(uv[1], uv[3], U ? U.getY(i) : 0), col, o.shade ? o.shade(P.getX(i), P.getY(i), P.getZ(i)) : 1, o.lit);
    if (g.index) for (let i = 0; i < g.index.count; i++) this.i.push(base + g.index.getX(i)); else for (let i = 0; i < P.count; i++) this.i.push(base + i); g.dispose(); return this;
  }
  tube(pts, r, o = {}) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), o.n || pts.length * 4, r, o.seg || 6), o); }
  /* bake: every vertex colour becomes albedo x light */
  colors(L) { const N = this.f.length, out = new Float32Array(N * 3), q = [1, 1, 1], p = this.p, n = this.n, c = this.c; for (let i = 0, k = 0; i < N; i++, k += 3) { if (this.f[i] >= 0) q[0] = q[1] = q[2] = this.f[i]; else if (L) L.at(p[k], p[k + 1], p[k + 2], n[k], n[k + 1], n[k + 2], q); else q[0] = q[1] = q[2] = 1; out[k] = c[k] * q[0]; out[k + 1] = c[k + 1] * q[1]; out[k + 2] = c[k + 2] * q[2]; } return out; }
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
  const [w, h] = o.lm, sf = o.soft || 12, cw = Math.ceil(w / sf) + 1, ch = Math.ceil(h / sf) + 1, soft = new Float32Array(cw * ch * 3), q = [0, 0, 0], y = o.y || 0, X = i => lerp(o.x0, o.x1, i / w), Z = j => lerp(o.z0, o.z1, j / h), S = o.max || 3;
  for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) { L.soft(clamp(X(i * sf), o.x0 + .03, o.x1 - .03), y, clamp(Z(j * sf), o.z0 + .03, o.z1 - .03), 0, 1, 0, q); soft.set(q, (j * cw + i) * 3); }
  const sc = L.sunCol, ny = L.dir ? L.dir.y : 0;
  return G.canvasTex(w, h, g => K.px(g, w, h, (u, v, out, x, r) => {
    const a = (x + .5) / sf, b = (r + .5) / sf, i = a | 0, j = b | 0, fx = a - i, fy = b - j, k = (j * cw + i) * 3, d = k + cw * 3, s = sc ? L.sunAt(X(x + .5), y + .004, Z(r + .5)) * ny : 0;
    for (let t = 0; t < 3; t++) { const e = lerp(lerp(soft[k + t], soft[k + 3 + t], fx), lerp(soft[d + t], soft[d + 3 + t], fx), fy) + (sc ? sc[t] * s : 0); out[t] = ENC[Math.min(4096, e / S * 4096) | 0]; }
  }));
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
K.cell = (n, x, y, w = 1, h = 1, e = .003) => [x / n + e, 1 - (y + h) / n + e, (x + w) / n - e, 1 - y / n - e]; // atlas cell on an n x n grid, top left origin

/* =====================================================================
   SIMPLE FIRST VERSIONS (walkable; detail follows)
   ===================================================================== */
const parts = {};
G.worlds.journey = (opts = {}) => (parts[opts.part] || parts.airport)(opts);

const grey = () => G.canvasTex(256, 256, (g, w, h) => { const n = K.noise(3); K.px(g, w, h, (u, v, o) => { const k = 205 + n.fbm(u, v, 8, 4) * 50; o[0] = o[1] = o[2] = k; }); }, { repeat: true });
const shell = (g, x0, x1, z0, z1, H, col, res) => { // four walls facing in
  g.quad([x0, 0, z1], [x0, 0, z0], [x0, H, z0], [x0, H, z1], { col, res }); g.quad([x1, 0, z0], [x1, 0, z1], [x1, H, z1], [x1, H, z0], { col, res });
  g.quad([x0, 0, z0], [x1, 0, z0], [x1, H, z0], [x0, H, z0], { col, res }); g.quad([x1, 0, z1], [x0, 0, z1], [x0, H, z1], [x1, H, z1], { col, res });
};
const simple = (name, o) => {
  const group = new THREE.Group(), occ = new Occ(), g = new Geo(1, occ), L = K.light(occ, { up: '#8a8f98', down: '#6a6660', areas: [] }); group.name = name;
  shell(g, o.x0, o.x1, o.z0, o.z1, o.H, o.wall); (o.boxes || []).forEach(b => g.box(b[0], 0, b[1], b[2], b[3], b[4], { col: b[5] || '#8a7a66', occ: 1 }));
  const tex = grey(); group.add(g.mesh(L, K.mat(tex), 'room'), K.floor(L, { x0: o.x0, x1: o.x1, z0: o.z0, z1: o.z1, tex, k: 2, lm: [256, 256], max: 1.5 }));
  const w = Object.assign({ group, height: () => 0, bounds: { x0: o.x0, x1: o.x1, z0: o.z0, z1: o.z1 }, goals: [], colliders: (o.boxes || []).map(b => ({ type: 'box', x: b[0], z: b[1], hx: b[2] / 2, hz: b[4] / 2, rot: 0, h: b[3] })), sky: { top: '#5f86ad', horizon: '#d8c8b0', bottom: '#5a6a78', stars: 0, moon: false }, light: { sun: .8, sunColor: '#fff0d8', sunDir: [.85, .42, -.32], hemi: .7, hemiSky: '#cfd8e2', hemiGround: '#5a5248', exposure: 1, fog: '#aebcc6', fogDensity: .001 }, props: {}, people: [], update() {}, dispose() { K.dispose(group); } }, o.w);
  return w;
};
parts.airport = () => simple('airport', { x0: -7.5, x1: 7.5, z0: -17.5, z1: 17, H: 4.4, wall: '#d9d2c2', boxes: [[-5.9, 10.5, 1, 1.05, 3.4], [3.9, 3, 2.8, .8, 1.2], [3.9, -3, 2.8, .8, 1.2]], w: { spawn: { x: -1, z: 13.5, yaw: 0 }, anchors: { family1: { x: -1.3, y: 0, z: 6.6, yaw: 0 }, family2: { x: -.5, y: 0, z: 7.2, yaw: 0 }, family3: { x: .5, y: 0, z: 7.2, yaw: 0 }, family4: { x: 1.3, y: 0, z: 6.6, yaw: 0 }, checkin: { x: -4.4, y: 0, z: 10.5, yaw: PI / 2 }, window: { x: 6.2, y: 0, z: -7.6, yaw: -PI / 2 }, gate: { x: 0, y: 0, z: -12.4, yaw: 0 }, exit: { x: 0, y: 0, z: -16, yaw: 0 } } } });
parts.plane = () => simple('plane', { x0: -1.75, x1: 1.75, z0: -9, z1: 9, H: 2.3, wall: '#d8d8d2', boxes: [[-1.12, 0, 1.2, 1.1, 14], [1.12, 4, 1.2, 1.1, 6], [1.12, -4, 1.2, 1.1, 6]], w: { spawn: { x: 0, z: 7.8, yaw: 0 }, setView() {}, anchors: { seat: { x: 0, y: 0, z: -2, yaw: 0 }, window: { x: 1, y: 0, z: 0, yaw: -PI / 2 }, exit: { x: 0, y: 0, z: -8, yaw: 0 } } } });
parts.lisbon = () => simple('lisbon', { x0: -4, x1: 4, z0: -12, z1: 4, H: 3, wall: '#8a93a0', boxes: [[-3.3, -1, 1, 1.7, 2], [-3.3, 2, 1, 1.7, 2]], w: { spawn: { x: 0, z: 2, yaw: 0 }, anchors: { bed: { x: -2, y: 0, z: 2, yaw: PI / 2 }, window: { x: 2, y: 0, z: 2.6, yaw: PI }, phone: { x: 0, y: 0, z: -9, yaw: 0 }, corridor: { x: 0, y: 0, z: -4, yaw: 0 }, exit: { x: 0, y: 0, z: -11, yaw: 0 } } } });
K.simple = simple;
})();
