// The footballer: one skinned mesh lofted in code, one canvas atlas per kit, procedural animation.
// G.makeCharacter(opts) => ch. A generic number 7, not a likeness of anyone.
(function () {
'use strict';
const G = window.G = window.G || {};
const PI = Math.PI, TAU = PI * 2;
const { sin, cos, min, max, abs, sqrt, exp, pow, atan2, asin, acos } = Math;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const mix = (a, b, t) => a + (b - a) * t;
const ss = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const bell = (d, s) => exp(-(d * d) / (2 * s * s));

/* ------------------------------------------------------------------ skeleton */
const HIPS = 0, SPINE = 1, CHEST = 2, NECK = 3, HEAD = 4;
const CLAV = 5, ARM = 6, FORE = 7, HAND = 8, FING = 9;        // right; left = +5
const THIGH = 15, SHIN = 16, FOOT = 17, TOE = 18;             // right; left = +4
const NB = 23;
const PARENT = [-1, 0, 1, 2, 3, 2, 5, 6, 7, 8, 2, 10, 11, 12, 13, 0, 15, 16, 17, 0, 19, 20, 21];
const NAMES = ['hips', 'spine', 'chest', 'neck', 'head', 'clavR', 'armR', 'foreR', 'handR', 'fingR', 'clavL', 'armL', 'foreL', 'handL', 'fingL',
  'thighR', 'shinR', 'footR', 'toeR', 'thighL', 'shinL', 'footL', 'toeL'];
const mirrorBone = b => b < 5 ? b : b < 10 ? b + 5 : b < 15 ? b - 5 : b < 19 ? b + 4 : b - 4;
const BIND = 0.72;   // upper arm angle away from the body in the bind pose

// Measurements in metres. The child has its own proportions, it is not a scaled adult.
const ADULT = {
  height: 1.87, hip: .965, hipX: .094, knee: .52, ankle: .092, footK: 1, girthL: 1, girthA: 1,
  waist: 1.10, chest: 1.29, neck: 1.545, headJ: 1.64, shX: .192, shY: 1.492, ua: .295, fa: .262, handK: 1,
  chin: 1.622, headH: .238, headW: 1, face: 1, noseK: 1, jawK: 1,
  tw: y => 1, neckR: 1
};
const CHILD = {
  height: 1.35, hip: .668, hipX: .068, knee: .362, ankle: .070, footK: .77, girthL: .69, girthA: .60,
  waist: .765, chest: .905, neck: 1.072, headJ: 1.150, shX: .124, shY: 1.035, ua: .200, fa: .178, handK: .74,
  chin: 1.122, headH: .216, headW: 1.0, face: .84, noseK: .52, jawK: .80,
  tw: y => mix(.74, .665, ss(1.0, 1.4, y)), neckR: .72
};
// Heights in the ring tables are adult heights; this carries them to the other body.
function heightMap(D) {
  const a = ADULT, A = [0, a.ankle, a.knee, a.hip, a.waist, a.chest, a.shY, a.neck, a.chin], B = [0, D.ankle, D.knee, D.hip, D.waist, D.chest, D.shY, D.neck, D.chin];
  return y => { let i = 0; while (i < A.length - 2 && y > A[i + 1]) i++; return B[i] + (y - A[i]) * (B[i + 1] - B[i]) / (A[i + 1] - A[i]); };
}
function boneOffsets(D) {
  const o = [[0, D.hip, 0], [0, D.waist - D.hip, 0], [0, D.chest - D.waist, 0], [0, D.neck - D.chest, .012], [0, D.headJ - D.neck, -.018]];
  const clavY = D.shY - .012 * D.girthA;
  o[CLAV] = [.035 * D.girthA, clavY - D.chest, 0];
  o[ARM] = [D.shX - .035 * D.girthA, D.shY - clavY, .004];
  o[FORE] = [0, -D.ua, 0]; o[HAND] = [0, -D.fa, 0]; o[FING] = [0, -.092 * D.handK, 0];
  o[THIGH] = [D.hipX, 0, 0]; o[SHIN] = [0, D.knee - D.hip, 0]; o[FOOT] = [0, D.ankle - D.knee, 0]; o[TOE] = [0, .022 * D.footK - D.ankle, -.128 * D.footK];
  for (const b of [CLAV, ARM, FORE, HAND, FING, THIGH, SHIN, FOOT, TOE]) { const v = o[b]; o[mirrorBone(b)] = [-v[0], v[1], v[2]]; }
  return o;
}

/* ------------------------------------------------------------------ atlas */
const AT = 1024;
const R = {
  torso: [0, 0, 1024, 440], shorts: [0, 444, 512, 200], sleeve: [516, 444, 508, 200],
  head: [0, 648, 512, 376], leg: [516, 648, 184, 184], arm: [704, 648, 184, 184], hair: [892, 648, 132, 184],
  sock: [516, 836, 184, 188], boot: [704, 836, 184, 188], dark: [900, 844, 40, 40], collar: [950, 844, 66, 40], sole: [900, 894, 50, 50], inner: [962, 894, 50, 50], glove: [900, 954, 116, 62]
};
const uvAt = (r, u, v) => [(r[0] + 2 + u * (r[2] - 4)) / AT, 1 - (r[1] + 2 + v * (r[3] - 4)) / AT];

/* ------------------------------------------------------------------ head shape, shared by geometry and paint */
// front height, side height, back height, front depth, back depth, half width
const HT = [
  [.012, .046, .066, .046, .036, .032], [.002, .041, .061, .076, .058, .047], [.009, .046, .065, .089, .074, .0575], [.024, .056, .074, .0885, .083, .0640],
  [.040, .068, .084, .0895, .089, .0680], [.055, .080, .095, .0905, .093, .0708], [.070, .092, .106, .0915, .096, .0728], [.085, .103, .116, .0915, .098, .0742],
  [.100, .113, .125, .0900, .0995, .0750], [.113, .122, .133, .0888, .1005, .0752], [.126, .131, .140, .0915, .1010, .0752], [.142, .145, .150, .0935, .1010, .0755],
  [.162, .163, .165, .0925, .0970, .0750], [.182, .182, .182, .0870, .0895, .0720], [.200, .200, .200, .0765, .0780, .0645], [.215, .215, .215, .0615, .0620, .0520],
  [.226, .226, .226, .0420, .0480, .0370], [.2325, .2325, .2325, .0200, .0230, .0180]
];
const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
function headRow(t, k) { const n = HT.length - 1, f = clamp(t, 0, 1) * n, i = min(n - 1, f | 0), g = j => HT[clamp(j, 0, n)][k]; return cr(g(i - 1), g(i), g(i + 1), g(i + 2), f - i); }
const warp = t => t + .38 * cos(t);        // more columns on the face
function headPoint(D, a, t, raw) {         // a = angle, right 0, front PI/2; result relative to the chin, forward is -z
  const c = cos(a), s = sin(a), f = s > 0;
  const w = s * s, y0 = headRow(t, 1) * (1 - w) + headRow(t, f ? 0 : 2) * w;
  const e = f ? .90 : .97, dep = headRow(t, f ? 3 : 4);
  const low = 1 - ss(.02, .11, y0);
  let W = headRow(t, 5) * (1 - (1 - D.jawK) * low * .6);
  let x = Math.sign(c) * pow(abs(c), e) * W, z = -Math.sign(s) * pow(abs(s), e) * dep, y = y0;
  if (f && !raw) {
    const ax = abs(x), n = D.noseK, k = ss(.15, .55, s);
    const ny = y < .074 ? bell(y - .074, .0062) : (1 - ss(.074, .120, y)) * .82 + .18 * (1 - ss(.10, .135, y));
    z -= n * .0225 * ny * bell(x, y < .085 ? .0088 : .0064) * k;                                         // nose
    z -= n * .0065 * bell(y - .070, .006) * bell(ax - .0125, .0055);                                     // nostril wings
    z += .0105 * bell(y - .1135, .0085) * bell(ax - .031, .0135) * k;                                    // eye sockets
    z -= .0042 * bell(y - .1130, .0052) * bell(ax - .031, .0085);                                        // eyeball
    z -= .0048 * D.jawK * bell(y - .1295, .0055) * bell(ax - .028, .018) * k;                            // brow
    z -= .0042 * bell(y - .089, .011) * bell(ax - .046, .013);                                           // cheekbone
    z += .0035 * bell(y - .056, .014) * bell(ax - .046, .012);                                           // hollow under it
    z -= .0055 * (bell(y - .0475, .0036) + .9 * bell(y - .0385, .0036)) * bell(x, .0165);                // lips
    z += .0025 * bell(y - .0432, .0018) * bell(x, .018);
    z += .0040 * bell(y - .029, .0045) * bell(x, .017);
    z -= .0060 * D.jawK * bell(y - .014, .009) * bell(x, .017);                                          // chin
  }
  if (D === CHILD && !raw && f) { const q = .006 * bell(y - .062, .022) * bell(abs(x) - .046, .020); x += Math.sign(x) * q; z -= q; }
  const sc = D.headH / .2325, H = D.headW;
  // a child has a shorter face under a bigger skull
  const yy = D.face === 1 ? y : (y < .13 ? y * D.face : .13 * D.face + (y - .13) * (.2325 - .13 * D.face) / (.2325 - .13));
  return [x * H, yy * sc, z * H];
}
function headTAt(D, a, y) { let lo = .06, hi = 1; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (headPoint(D, a, m, true)[1] < y) lo = m; else hi = m; } return (lo + hi) / 2; }

/* ------------------------------------------------------------------ mesh builder */
function buildGeometry(D, o) {
  const pos = [], uv = [], col = [], si = [], sw = [], idx = [];
  const V = (p, t, w, ao) => {
    pos.push(p[0], p[1], p[2]); uv.push(t[0], t[1]); col.push(ao, ao, ao);
    w = w.filter(q => q[1] > .002).sort((a, b) => b[1] - a[1]).slice(0, 4);
    let s = 0; for (const q of w) s += q[1];
    for (let i = 0; i < 4; i++) { si.push(w[i] ? w[i][0] : 0); sw.push(w[i] ? w[i][1] / s : 0); }
    return pos.length / 3 - 1;
  };
  const P = i => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
  const W = i => [0, 1, 2, 3].map(k => [si[i * 4 + k], sw[i * 4 + k]]);
  // Joins rings of equal length. The first solid strip decides which side is out.
  function skinRings(rings, { skip, ref = 0, cap } = {}) {
    let c = [0, 0, 0], n = 0, dot = 0;
    const A = rings[ref], B = rings[ref + 1];
    for (const i of A.concat(B)) { const p = P(i); c[0] += p[0]; c[1] += p[1]; c[2] += p[2]; n++; }
    c = c.map(v => v / n);
    for (let i = 0; i < A.length - 1; i++) {
      const a = P(A[i]), b = P(A[i + 1]), d = P(B[i]);
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
      dot += (u[1] * v[2] - u[2] * v[1]) * (a[0] - c[0]) + (u[2] * v[0] - u[0] * v[2]) * (a[1] - c[1]) + (u[0] * v[1] - u[1] * v[0]) * (a[2] - c[2]);
    }
    const f = dot < 0;
    for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < rings[j].length - 1; i++) {
      if (skip && skip(j, i)) continue;
      const a = rings[j][i], b = rings[j][i + 1], d = rings[j + 1][i], e = rings[j + 1][i + 1];
      if (f) idx.push(a, d, b, b, d, e); else idx.push(a, b, d, b, e, d);
    }
    if (cap) {
      const L = rings[rings.length - 1];
      for (let i = 0; i < L.length - 1; i++) if (f) idx.push(L[i], cap, L[i + 1]); else idx.push(L[i], L[i + 1], cap);
    }
    return f;
  }
  function mirrored(fn) {
    const v0 = pos.length / 3, i0 = idx.length; fn(); const v1 = pos.length / 3, i1 = idx.length;
    for (let i = v0; i < v1; i++) {
      pos.push(-pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); uv.push(uv[i * 2], uv[i * 2 + 1]); col.push(col[i * 3], col[i * 3], col[i * 3]);
      for (let k = 0; k < 4; k++) { si.push(mirrorBone(si[i * 4 + k])); sw.push(sw[i * 4 + k]); }
    }
    const d = v1 - v0;
    for (let i = i0; i < i1; i += 3) idx.push(idx[i] + d, idx[i + 2] + d, idx[i + 1] + d);
  }
  const Y = heightMap(D), gL = D.girthL, gA = D.girthA;

  /* shirt body: 36 columns, armholes left open, the sleeve grows out of the edge */
  const N = 36, HW = 4;
  //       side y, front y, back y, half width, front, back, power
  const T = [
    [.945, .945, .945, .163, .112, .126, 2.3], [.853, .845, .845, .186, .128, .138, 2.3], [.862, .853, .853, .191, .133, .143, 2.3], [.93, .93, .93, .186, .127, .143, 2.3],
    [1.00, 1.00, 1.00, .176, .118, .131, 2.35], [1.07, 1.07, 1.07, .165, .113, .115, 2.4], [1.14, 1.14, 1.14, .161, .114, .108, 2.45], [1.21, 1.21, 1.21, .167, .121, .112, 2.5],
    [1.28, 1.28, 1.28, .178, .131, .121, 2.5], [1.335, 1.34, 1.34, .187, .137, .128, 2.5], [1.375, 1.385, 1.385, .193, .136, .131, 2.45], [1.415, 1.425, 1.425, .191, .130, .131, 2.4],
    [1.455, 1.462, 1.462, .189, .120, .129, 2.35], [1.492, 1.495, 1.497, .184, .108, .124, 2.3], [1.524, 1.522, 1.530, .172, .094, .115, 2.25], [1.546, 1.540, 1.556, .150, .082, .103, 2.2],
    [1.564, 1.551, 1.575, .122, .073, .089, 2.1], [1.580, 1.558, 1.588, .095, .068, .076, 2.0], [1.592, 1.562, 1.597, .0745, .066, .066, 2.0]];
  const H0 = 10, H1 = 14;       // rings the armhole spans
  const torsoW = (x, y) => {
    const ax = abs(x) / D.tw(y);
    const a = ss(.95, 1.14, y), b = ss(1.13, 1.35, y), th = .34 * (1 - ss(.84, .99, y)), r = ss(-.07, .07, x);
    const sh = ss(.085, .19, ax) * ss(1.33, 1.46, y), arm = ss(.13, .195, ax) * ss(1.33, 1.42, y) * .42, nk = .45 * ss(1.55, 1.60, y);
    const body = (1 - .55 * sh) * (1 - arm) * (1 - nk), C = x > 0 ? CLAV : CLAV + 5;
    return [[HIPS, (1 - a) * (1 - th)], [THIGH, (1 - a) * th * r], [THIGH + 4, (1 - a) * th * (1 - r)], [SPINE, a * (1 - b)], [CHEST, a * b * body], [C, a * b * .55 * sh * (1 - arm)], [C + 1, a * b * arm], [NECK, nk * a * b]];
  };
  const tp = [];
  for (const r of T) {
    const row = [], k = D.tw(r[0]);
    for (let i = 0; i <= N; i++) {
      const a = (i % N) / N * TAU, c = cos(a), s = sin(a), f = s > 0, e = 2 / r[6], w = s * s;
      let x = Math.sign(c) * pow(abs(c), e) * r[3] * k, z = -Math.sign(s) * pow(abs(s), e) * (f ? r[4] : r[5]) * k;
      const y = r[0] * (1 - w) + (f ? r[1] : r[2]) * w, ax = abs(x) / k;
      if (f) z -= .011 * k * bell(y - 1.385, .042) * bell(ax - .078, .042) * (D === CHILD ? .3 : 1);                    // chest
      else { z += k * (.010 * bell(y - 1.41, .05) * bell(ax - .088, .035) - .011 * bell(ax, .022) * ss(1.0, 1.1, y) * (1 - ss(1.45, 1.55, y))); } // shoulder blades, spine groove
      if (y < 1.27) { const q = (1 - ss(1.0, 1.27, y)) * k; const d = .0042 * q * sin(a * 7 + y * 9) + .003 * q * sin(a * 11 - y * 23); x += c * d; z -= s * d; } // loose cloth
      row.push([x, y, z]);
    }
    tp.push(row);
  }
  const vlen = [0]; for (let j = 1; j < T.length; j++) { let L = 0; for (const i of [2, 9, 18, 27]) { const a = tp[j][i], b = tp[j - 1][i]; L += Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 4; } vlen.push(j === 1 ? 0 : vlen[j - 1] + L); }
  const TL = vlen[T.length - 1];
  const tr = tp.map((row, j) => row.map((p, i) => {
    const side = pow(abs(cos(i / N * TAU)), 6);
    let ao = j === 0 ? .3 : 1;
    ao *= 1 - .30 * side * bell(p[1] - 1.36, .07) - .10 * side * (1 - ss(1.1, 1.3, p[1]));
    const w = torsoW(p[0], p[1]); return V([p[0], Y(p[1]), p[2]], uvAt(j === 0 ? R.inner : R.torso, i / N, j === 0 ? .5 : 1 - vlen[j] / TL), w, ao);
  }));
  const hole = (j, i) => j >= H0 && j < H1 && (i < HW || i >= N - HW || (i >= N / 2 - HW && i < N / 2 + HW));
  skinRings(tr, { skip: hole, ref: 5 });
  // collar: a raised band that turns inwards
  {
    const base = T.length - 1, k = D.tw(1.6), rr = [];
    [[1, 0, 1], [1.05, .006, 1], [1.02, .017, 1], [.93, .017, .75], [.88, -.02, .3]].forEach(([m, up, ao], q) => rr.push(tp[base].map((p, i) => V([p[0] * m, Y(p[1] + up), p[2] * m + (q ? .001 : 0)], uvAt(R.collar, i / N, [0, .2, .8, .95, 1][q]), torsoW(p[0] * .8, p[1]), ao))));
    skinRings(rr, { ref: 1 });
  }

  /* sleeve and arm, right side then mirrored */
  const S = [D.shX, D.shY, .004], ax = [sin(BIND), -cos(BIND), 0], lat = [cos(BIND), sin(BIND), 0];
  const armW = d => {
    const e = ss(D.ua - .045 * gA, D.ua + .045 * gA, d), w = ss(D.ua + D.fa - .022 * gA, D.ua + D.fa + .022 * gA, d);
    return [[ARM, 1 - e], [FORE, e * (1 - w)], [HAND, w]];
  };
  const along = (d, a, rl, rm, rf, rb, bend = 0) => { // a: 0 inner side, PI/2 front, PI outer
    const c = -cos(a), s = sin(a), q = c > 0 ? rl : rm, z = s > 0 ? rf : rb;
    return [S[0] + ax[0] * d + lat[0] * c * q, S[1] + ax[1] * d + lat[1] * c * q, S[2] - s * z + bend];
  };
  mirrored(() => {
    const loop = [];
    for (let i = 0; i < HW; i++) loop.push([H0, i]);
    for (let j = H0; j < H1; j++) loop.push([j, HW]);
    for (let i = HW; i > -HW; i--) loop.push([H1, (i + N) % N]);
    for (let j = H1; j > H0; j--) loop.push([j, N - HW]);
    for (let i = -HW; i < 0; i++) loop.push([H0, i + N]);
    loop.push([H0, 0]);
    const M = loop.length - 1, rings = [];
    const len = o.long ? D.ua + D.fa - .012 : D.ua * .66;
    rings.push(loop.map(([j, i], k) => { const v = tr[j][i]; return V(P(v), uvAt(R.sleeve, k / M, 0), W(v), .80 + .2 * ss(.1, .4, k / M < .5 ? k / M : 1 - k / M)); }));
    // the first rings turn from the armhole plane to the arm axis
    const turn = [[.030, .22, .0590, .074, .069], [.064, .10, .0635, .071, .071], [.10, .03, .0650, .068, .071]];
    const put = (d, tilt, ro, ri, rf, v, ao, reg, off = 0) => {
      const row = [];
      for (let k = 0; k <= M; k++) {
        const a = (k % M) / M * TAU, c = -cos(a), s = sin(a), g = gA, rl = mix(ri, ro, ss(-1, 1, c));
        const wr = .0022 * g * sin(a * 5 + d * 60) * ss(.05, .15, d / g);
        const p = [S[0] + ax[0] * (d + tilt * c * rl * g) + lat[0] * c * (rl * g + wr) , S[1] + ax[1] * (d + tilt * c * rl * g) + lat[1] * c * (rl * g + wr), S[2] - s * (rf * g + wr) + off];
        const t = ss(-.02 * g, .10 * g, d), own = armW(d), A = .62 + .38 * t;
        const w = d < .12 * g ? [[ARM, A], [CLAV, (1 - A) * .55], [CHEST, (1 - A) * .45]] : own;
        row.push(V(p, uvAt(reg || R.sleeve, k / M, v), w, ao * (1 - .24 * pow(max(0, cos(a)), 2) * (1 - ss(.06, .2, d / g)))));
      }
      rings.push(row);
    };
    for (const [d, t, a, a2, b] of turn) put(d * gA, t, a, a2, b, d * gA / len, 1);
    if (o.long) {
      for (const [f, a, b] of [[.52, .058, .063], [.86, .051, .054], [1.0, .051, .053], [1.12, .052, .053], [1.35, .050, .052], [1.75, .038, .041]]) { const d = f <= 1 ? f * D.ua : D.ua + (f - 1) * D.fa; put(d, 0, a, a, b, d / len, 1); }
      put(len, 0, .035, .035, .037, 1, .95); put(len - .004, 0, .029, .029, .031, .5, .5, R.inner);
    } else {
      put(len * .80, 0, .0655, .0650, .071, .80, 1); put(len, 0, .0675, .0670, .0735, 1, .95); put(len - .002, 0, .059, .058, .063, .5, .28, R.inner);
    }
    skinRings(rings, { ref: 3 });

    /* bare arm, wrist and palm as one tube */
    const L1 = D.ua, L2 = D.ua + D.fa, h = D.handK, hk = o.gloves ? 1.16 : 1, Q = 14, tube = [];
    const muscle = D === CHILD ? .4 : 1;
    const arm = [ // distance, outer, inner, front, back
      [L1 * .36, .050, .048, .053 + .003 * muscle, .049], [L1 * .56, .0475, .0455, .0525 + .004 * muscle, .0475], [L1 * .74, .044, .042, .048 + .002 * muscle, .045], [L1 * .90, .0405, .039, .041, .042],
      [L1, .041, .0395, .0395, .043], [L1 + D.fa * .12, .043, .040, .0425, .042], [L1 + D.fa * .27, .042, .0395, .0455, .041], [L1 + D.fa * .5, .037, .035, .0405, .037], [L1 + D.fa * .76, .029, .0275, .0325, .031], [L2 - .012, .0225, .0215, .029, .0285]].slice(o.long ? 8 : 0);
    const handReg = o.gloves ? R.glove : R.arm;
    arm.forEach(([d, a, b, c, e], j) => tube.push(range(Q, k => { const t = (k % Q) / Q * TAU; return V(along(d, t, a * gA, b * gA, c * gA, e * gA), uvAt(R.arm, k / Q, .86 * d / L2), armW(d), d < D.ua * .8 ? .72 : 1 - .1 * max(0, cos(t))); })));
    const palm = [[.012, .0205, .021, .0305, .030], [.036, .0185, .0215, .040, .036], [.066, .0165, .0195, .0435, .040], [.092, .0135, .0145, .042, .040], [.101, .007, .008, .036, .034]];
    const pr = palm.map(([d, a, b, c, e], j) => range(Q, k => { const t = (k % Q) / Q * TAU; return V(along(L2 + d * h, t, a * h * hk, b * h * hk, c * h * hk, e * h * hk), uvAt(handReg, k / Q, o.gloves ? .1 + d * 4 : .86 + d * .6), armW(L2 + d * h), 1 - .12 * max(0, cos(t))); }));
    skinRings(tube.concat(pr), { ref: o.long ? 0 : 2, cap: V(along(L2 + .103 * h, 0, 0, 0, 0, 0), uvAt(handReg, .5, .5), [[HAND, 1]], .9) });
    if (o.gloves) { // cuff
      const cf = [[-.045, .029, .9], [-.052, .037, 1], [.02, .032, 1]].map(([d, r, ao]) => range(Q, k => { const t = (k % Q) / Q * TAU; return V(along(L2 + d * h, t, r * h, r * h, r * 1.18 * h, r * 1.14 * h), uvAt(R.collar, k / Q, .4), armW(L2 + d * h), ao); }));
      skinRings(cf, { ref: 1 });
    }
    // fingers: base (front offset), length, radius, spread, start curl
    const finger = (z, d0, len, r, spread, inward, curl0, bone, thumb) => {
      const fat = !!o.gloves, n = fat ? 5 : 6, seg = fat ? [0, .12, .52, .92] : [0, .10, .42, .72, .93], rr = [], c0 = L2 + d0 * h;
      let px = inward, pd = 0, ang = curl0, last = 0, base = null;
      seg.forEach((f, j) => {
        const st = (f - last) * len * h; last = f;
        px += sin(ang) * st; pd += cos(ang) * st;
        const rad = r * h * hk * (fat ? [.95, 1.08, 1.04, .72] : [.92, 1.02, .96, .88, .62])[j], sp = z * h - spread * pd;
        rr.push(range(n, k => {
          const t = (k % n) / n * TAU, u = -cos(t) * rad, v = sin(t) * rad;
          // u is across the bend, v is along the knuckles
          const q = u * cos(ang) - px, dd = c0 + pd + u * sin(ang);
          return V([S[0] + ax[0] * dd + lat[0] * q, S[1] + ax[1] * dd + lat[1] * q, S[2] + sp - v], uvAt(handReg, .12 + .76 * k / n, o.gloves ? .6 + f * .35 : .93 + .06 * f), thumb ? [[HAND, 1]] : [[bone, ss(-.02, .05, f + .02)], [HAND, 1 - ss(-.02, .05, f + .02)]], j ? 1 - .1 * f : .75);
        }));
        base = [px, pd, sp, ang]; if (j) ang += thumb ? .16 : (fat ? [0, .14, .30, 0] : [0, .10, .26, .22, 0])[j];
      });
      const e = r * h * .5, q = -(base[0] + sin(base[3]) * e), dd = c0 + base[1] + cos(base[3]) * e;
      skinRings(rr, { ref: 1, cap: V([S[0] + ax[0] * dd + lat[0] * q, S[1] + ax[1] * dd + lat[1] * q, S[2] + base[2]], uvAt(handReg, .5, .98), [[thumb ? HAND : bone, 1]], .95) });
    };
    finger(-.0315, .090, .078, .0088, .10, .000, .14, FING); finger(-.0105, .094, .086, .0092, .02, .000, .17, FING);
    finger(.0105, .092, .080, .0088, -.05, .000, .21, FING); finger(.0300, .084, .064, .0078, -.13, .001, .26, FING);
    finger(-.029, .026, .078, .0112, .42, .010 * h, .38, HAND, true);
  });

  /* shorts: a waist that splits into two legs around three crotch points */
  mirrored(() => {
    const M = 22, rows = [];
    const half = [[1.03, .150, .098, .108, .9], [.965, .172, .113, .128, 1], [.905, .177, .108, .129, .74], [.868, .183, .112, .130, .82]];
    const shW = (x, y) => { const t = .95 * (1 - ss(.80, 1.0, y)), r = ss(-.045, .045, x); return [[HIPS, 1 - t], [THIGH, t * r], [THIGH + 4, t * (1 - r)]]; };
    const vOf = y => clamp((1.03 - y) / .42, 0, 1);
    half.forEach(([y, w, f, b, ao], j) => {
      const row = range(18, k => { const a = -PI / 2 + k / 18 * PI, s = sin(a), g = mix(gL, D.tw(y), .8), x = k === 0 || k === 18 ? 0 : pow(cos(a), .9) * w * g, z = -Math.sign(s) * pow(abs(s), .9) * (s > 0 ? f : b) * g; return V([x, Y(y), z], uvAt(R.shorts, k / M, vOf(y)), shW(x, y), ao); });
      if (j === 3) { [[-.055, .842], [0, .832], [.06, .842]].forEach(([z, yy], q) => row.push(V([0, Y(yy), z * gL], uvAt(R.shorts, (19 + q) / M, .5), shW(0, yy), .5))); row.push(V(P(row[0]), uvAt(R.shorts, 1, vOf(y)), W(row[0]), ao)); }
      rows.push(row);
    });
    skinRings(rows.slice(0, 3).concat([rows[3].slice(0, 19)]), { ref: 1 });
    const hx = D.hipX / gL, legs = [rows[3]];
    // height, centre, outer, inner, front, back
    [[.815, .001, .101, .088, .117, .128, 1, .62], [.75, .003, .102, .086, .112, .119, 1, .66], [.685, .005, .106, .085, .112, .114, 1, .78], [.628, .008, .112, .084, .116, .113, 1, .85], [.627, .008, .106, .078, .110, .107, .45, .45], [.68, .004, .092, .072, .096, .096, .2, .2]].forEach(([y, c, ro, ri, f, b, ao, aoIn], j) => legs.push(range(M, k => {
      const a = ((k % M) - 9) / M * TAU, cc = cos(a), s = sin(a), e = .94;
      const wr = j < 5 ? .0035 * sin(a * 5 + y * 30) + .0025 * sin(a * 8 - y * 50) : 0;
      const x = (hx + c + Math.sign(cc) * pow(abs(cc), e) * ((cc > 0 ? ro : ri) + wr)) * gL, z = -Math.sign(s) * pow(abs(s), e) * ((s > 0 ? f : b) + wr) * gL + .004;
      return V([max(.002, x), Y(y), z], uvAt(j > 3 ? R.inner : R.shorts, k / M, j > 3 ? .5 : vOf(y)), shW(.1, y), cc < 0 ? mix(ao, aoIn, -cc) : ao);
    })));
    skinRings(legs, { ref: 2 });

    /* leg, sock */
    const Q = 16, cx = D.hipX;
    const legW = y => { const k = ss(.52 + .062, .52 - .062, y), f = ss(.115, .075, y); return [[THIGH, 1 - k], [SHIN, k * (1 - f)], [FOOT, k * f]]; };
    const mus = D === CHILD ? .985 : 1;
    const ring = (y, ro, ri, f, b, cz, reg, v, ao) => range(Q, k => {
      const a = ((k % Q) + .5) / Q * TAU, c = cos(a), s = sin(a);
      return V([cx + c * (c > 0 ? ro : ri) * gL * mus, Y(y), (cz || 0) * gL - s * (s > 0 ? f : b) * gL * mus], uvAt(reg, k / Q, v), legW(y), ao);
    });
    const vl = y => (.74 - y) / .30;
    skinRings([[.74, .080, .076, .088, .084, 0, .4], [.672, .077, .071, .086, .079, 0, .5], [.622, .071, .065, .080, .072, 0, .62], [.585, .0645, .0605, .0715, .0645, 0, .86], [.552, .060, .058, .0655, .0575, -.002, 1], [.530, .0585, .0575, .0665, .0530, -.004, 1], [.507, .0565, .0560, .0655, .0520, -.003, 1], [.482, .0545, .0535, .0570, .0545, 0, 1], [.455, .0535, .0520, .0535, .0585, 0, .8], [.435, .051, .050, .050, .056, 0, .5]]
      .map(([y, a, b, c, d, e, ao]) => ring(y, a, b, c, d, e, R.leg, vl(y), ao)), { ref: 3 });
    const vs = y => (.468 - y) / .40;
    skinRings([[.462, .0520, .0510, .0520, .0560, .5], [.468, .0565, .0550, .0565, .0605, 1], [.452, .0580, .0565, .0570, .0635, 1], [.42, .0580, .0570, .0555, .0690, 1], [.375, .0580, .0575, .0525, .0725, 1], [.325, .0545, .0540, .0495, .0690, 1], [.27, .0480, .0475, .0455, .0590, 1], [.215, .0415, .0410, .0410, .0485, 1], [.165, .0375, .0365, .0385, .0420, 1], [.125, .0370, .0355, .0390, .0400, .9], [.085, .0340, .0330, .0400, .0400, .6]]
      .map(([y, a, b, c, d, ao]) => ring(y, a, b, c, d, y < .2 ? .004 : .002, R.sock, vs(y), ao)), { ref: 3 });

    /* boot: sections from heel to toe over a flat sole */
    const F = D.footK, B = 16, br = [];
    const sec = [ // back, half width, top, bottom, centre shift
      [.076, .013, .070, .020, 0], [.070, .027, .088, .007, 0], [.050, .0365, .109, .001, 0], [.022, .0410, .119, 0, 0], [-.010, .0415, .116, .001, 0], [-.040, .0405, .100, .003, .001], [-.075, .0430, .083, .003, .003],
      [-.110, .0485, .069, .001, .004], [-.145, .0500, .057, 0, .002], [-.178, .0450, .047, .002, -.003], [-.203, .0340, .038, .005, -.007], [-.217, .0180, .030, .009, -.010]];
    const toeOut = .10;
    sec.forEach(([z, w, top, bot, sx], j) => br.push(range(B, k => {
      const a = (k % B) / B * TAU, c = cos(a), s = sin(a), mid = bot + .021;
      let x = c * w * (s < 0 ? 1.0 : 1 - .16 * s), y = s >= 0 ? mid + s * (top - mid) : mid + max(-1, s * 1.45) * (mid - bot);
      if (s < -.2 && s > -.8) x *= 1.035;                 // sole lip
      x += sx; const X = (x * cos(toeOut) - z * sin(toeOut)) * F, Z = (z * cos(toeOut) + x * sin(toeOut)) * F;
      const tw = ss(-.105, -.15, z);
      return V([cx + X, y * F, Z], uvAt(R.boot, j / (sec.length - 1), k / B), [[TOE, tw], [FOOT, 1 - tw]], s < -.7 ? .6 : 1);
    })));
    const cap = (z, y, u) => V([cx + (-z * sin(toeOut) - (z < 0 ? .010 : 0)) * F, y * F, z * F], uvAt(R.boot, u, .25), [[z < 0 ? TOE : FOOT, 1]], 1);
    const bf = skinRings(br, { ref: 4, cap: cap(-.223, .019, 1) });
    { const L = br[0], c = cap(.0785, .045, 0); for (let i = 0; i < B; i++) if (bf) idx.push(L[i], L[i + 1], c); else idx.push(L[i], c, L[i + 1]); }
  });

  /* neck, head, ears, hair */
  const HZ = D === CHILD ? -.012 : -.020, n = D.neckR;
  const headAt = p => [p[0], p[1] + D.chin, p[2] + HZ];
  const neckW = y => { const a = ss(D.neck - .03, D.neck + .035, y), b = ss(D.headJ - .035, D.headJ + .03, y); return [[CHEST, 1 - a], [NECK, a * (1 - b)], [HEAD, a * b]]; };
  {
    const dn = D.chin - D.neck, Q = 18;
    skinRings([[-.035, .070, .058, .064, .016, .45], [.10 * dn, .0615, .0555, .060, .012, .8], [.55 * dn, .0560, .0540, .0565, .005, .86], [dn * 1.0, .0545, .0540, .0560, -.001, .74], [dn + .035, .0535, .0530, .0590, -.004, .62], [dn + .068, .048, .045, .058, -.006, .55]].map(([d, w, f, b, z, ao]) => range(Q, k => {
      const a = (k % Q) / Q * TAU, c = cos(a), s = sin(a), y = D.neck + d + (s > 0 ? 0 : .012 * s * -1 * n);
      const st = .0035 * bell(abs(c) - .55, .2) * (s > 0 ? 1 : 0);
      return V([c * (w + st) * n, y, z - s * ((s > 0 ? f : b) + st) * n], uvAt(R.arm, k / Q, .04 + .12 * (d + .03) / dn), neckW(y), ao);
    })), { ref: 1 });
  }
  const HN = 36, hw = [[HEAD, 1]], ts = [], K = HT.length - 1;
  for (let i = 0; i <= K; i++) { ts.push(i / K); if (i >= 3 && i <= 10) ts.push((i + .5) / K); }
  const faceAO = (x, y, a) => {
    let v = 1; if (sin(a) > 0) { const q = abs(x); v -= .20 * bell(y - .119, .007) * bell(q - .026, .013) + .16 * bell(y - .063, .005) * bell(x, .013) + .10 * bell(y - .031, .004) * bell(x, .016); }
    return v * (.70 + .30 * ss(-.004, .035, y - .02 * abs(cos(a)) - (sin(a) < 0 ? .04 : 0)));
  };
  const hr = ts.map(t => range(HN, i => { const a = warp((i % HN) / HN * TAU), p = headPoint(D, a, t); return V(headAt(p), uvAt(R.head, i / HN, 1 - t), hw, faceAO(p[0], p[1], a)); }));
  skinRings(hr, { ref: 12, cap: V(headAt([0, D.headH, -.002]), uvAt(R.head, .5, 0), hw, 1) });

  mirrored(() => { // ear: a cupped, tilted shell
    const E = 10, c = [.0755 * D.headW, .1115 * D.face * D.headH / .2325, .010], k = D.headH / .2325 * (D === CHILD ? 1 : 1);
    const er = [[1.0, -.006, 1], [1.06, .008, .95], [1.0, .0135, 1], [.72, .0125, .9], [.45, .0055, .62]].map(([m, out, ao]) => range(E, i => {
      const a = (i % E) / E * TAU, y = sin(a) * .0285 * m, z = cos(a) * (.0150 + .003 * sin(a)) * m + sin(a) * .004;
      return V(headAt([c[0] + (out * .8 + z * .22 - .0015) * k, c[1] + y * k, c[2] + z * k]), uvAt(R.arm, .2 + .5 * i / E, .3), hw, ao);
    }));
    skinRings(er, { ref: 0, cap: V(headAt([c[0] + .005 * k, c[1], c[2]]), uvAt(R.arm, .5, .3), hw, .55) });
  });

  { // hair: a cap lofted off the skull, short at the sides, longer and brushed up on top
    const hs = [0, .035, .12, .25, .40, .55, .70, .84, .94], sc = D.headH / .2325;
    const line = a => { // hairline height
      const s = sin(a), c = abs(cos(a));
      if (s > 0) { const f = ss(.0, .75, s); return mix(.128, .1755 - .006 * bell(c - .52, .12), f) - .016 * bell(s - .10, .09); }
      return mix(.128, .066, ss(.12, .55, -s));
    };
    const rows = hs.map((h, j) => range(HN, i => {
      const a = warp((i % HN) / HN * TAU), y0 = line(a), fy = D.face === 1 ? y0 : (y0 < .13 ? y0 * D.face : .13 * D.face + (y0 - .13) * (.2325 - .13 * D.face) / (.2325 - .13));
      const t0 = headTAt(D, a, fy * sc), t = mix(t0, 1, h), p = headPoint(D, a, t, true), y = p[1] / sc, s = sin(a);
      const top = ss(.150, .200, y), front = ss(.2, .9, s);
      const strand = .0026 * sin(a * 13 + y * 60) + .0018 * sin(a * 23 - y * 90);
      let th = j === 0 ? -.0025 : mix(.0030, D === CHILD ? .0135 : .0175, top) + top * front * (D === CHILD ? .001 : .0085) * (1 - ss(.6, 1, h)) + strand * (.35 + top);
      if (j === 1) th = mix(th * .35, th * .8, top); if (j === 2) th *= .9;
      const d = [p[0], (p[1] - .115 * sc) * (.35 + .9 * top), p[2]], L = Math.hypot(d[0], d[1], d[2]) || 1;
      return V(headAt([p[0] + d[0] / L * th, p[1] + d[1] / L * th, p[2] + d[2] / L * th - (j ? top * front * .004 : 0)]), uvAt(R.hair, i / HN, h), hw, j < 2 ? .85 : 1);
    }));
    skinRings(rows, { ref: 3, cap: V(headAt([0, D.headH + .017, .004]), uvAt(R.hair, .5, 1), hw, 1) });
  }

  /* smooth normals across every shared position, including atlas seams */
  const nv = pos.length / 3, key = new Map(), id = new Int32Array(nv), acc = [];
  for (let i = 0; i < nv; i++) { const k = Math.round(pos[i * 3] * 2e4) + ',' + Math.round(pos[i * 3 + 1] * 2e4) + ',' + Math.round(pos[i * 3 + 2] * 2e4); let q = key.get(k); if (q === undefined) { q = acc.length / 3; acc.push(0, 0, 0); key.set(k, q); } id[i] = q; }
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const q of [idx[i], idx[i + 1], idx[i + 2]]) { const e = id[q] * 3; acc[e] += nx; acc[e + 1] += ny; acc[e + 2] += nz; }
  }
  const nor = new Float32Array(nv * 3);
  for (let i = 0; i < nv; i++) { const e = id[i] * 3, L = Math.hypot(acc[e], acc[e + 1], acc[e + 2]) || 1; nor[i * 3] = acc[e] / L; nor[i * 3 + 1] = acc[e + 1] / L; nor[i * 3 + 2] = acc[e + 2] / L; }
  const g = new THREE.BufferGeometry(), F32 = THREE.Float32BufferAttribute;
  g.setAttribute('position', new F32(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new F32(uv, 2)); g.setAttribute('color', new F32(col, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new F32(sw, 4));
  g.setIndex(idx); g.computeBoundingSphere();
  return g;
}
function range(n, f) { const a = []; for (let i = 0; i <= n; i++) a.push(f(i)); return a; }

/* ------------------------------------------------------------------ kit painting */
const DEF = { shirt: '#c8102e', shirt2: '#ffffff', pattern: 'plain', shorts: '#ffffff', socks: '#111111', trim: '#ffffff', number: '7', skin: '#c68e6a', hair: '#1d1512', boots: '#f2f2f2', gloves: false, child: false, long: false };
const css = c => typeof c === 'number' ? '#' + c.toString(16).padStart(6, '0') : String(c);
function rgb(c) { c = css(c).replace('#', ''); if (c.length === 3) c = c.replace(/./g, '$&$&'); const n = parseInt(c, 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
const lum = c => { const [r, g, b] = rgb(c); return (.3 * r + .59 * g + .11 * b) / 255; };
const tone = (c, k, a = 1) => { const q = rgb(c).map(v => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)); return `rgba(${q[0]},${q[1]},${q[2]},${a})`; };
const dk = a => `rgba(10,12,28,${a})`, lt = a => `rgba(255,255,255,${a})`;

function paint(g, k, D) {
  const rng = G.rng ? G.rng(7) : (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(4711);
  const fill = (r, c, p = 2) => { g.fillStyle = c; g.fillRect(r[0] - p, r[1] - p, r[2] + 2 * p, r[3] + 2 * p); };
  const grad = (r, stops, horiz) => { const q = horiz ? g.createLinearGradient(r[0], 0, r[0] + r[2], 0) : g.createLinearGradient(0, r[1], 0, r[1] + r[3]); stops.forEach(s => q.addColorStop(s[0], s[1])); g.fillStyle = q; g.fillRect(r[0] - 2, r[1] - 2, r[2] + 4, r[3] + 4); };
  const blob = (x, y, rx, ry, c0, c1, rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, c0); q.addColorStop(1, c1); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };
  const line = (pts, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(pts[0], pts[1]); if (pts.length === 6) g.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); else for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke(); };
  // a soft crease: a tapered dark valley with a lit ridge beside it, built from thin nested lens shapes
  const lens = (x0, y0, x1, y1, x2, y2, w, c, o) => {
    const dx = x2 - x0, dy = y2 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l; g.fillStyle = c; g.beginPath();
    for (let q = 0; q < 2; q++) for (let i = 0; i <= 10; i++) { const u = q ? 1 - i / 10 : i / 10, v = 1 - u, k = o + (q ? -1 : 1) * w * .5 * pow(sin(PI * u), .8), x = v * v * x0 + 2 * u * v * x1 + u * u * x2 + nx * k, y = v * v * y0 + 2 * u * v * y1 + u * u * y2 + ny * k; if (q || i) g.lineTo(x, y); else g.moveTo(x, y); }
    g.closePath(); g.fill();
  };
  const fold = (x0, y0, x1, y1, x2, y2, w, a) => { const d = x2 > x0 ? 1 : -1; for (let i = 0; i < 6; i++) lens(x0, y0, x1, y1, x2, y2, w * 2.3 * (1 - i * .155), dk(a * .115), 0); for (let i = 0; i < 5; i++) lens(x0, y0, x1, y1, x2, y2, w * 1.9 * (1 - i * .18), lt(a * .075), -d * w * 1.25); };

  g.fillStyle = '#777'; g.fillRect(0, 0, AT, AT);
  /* shirt */
  const T = R.torso, S1 = css(k.shirt), S2 = css(k.shirt2), TR = css(k.trim);
  const cloth = (r, across) => {
    fill(r, S1); g.fillStyle = S2;
    if (k.pattern === 'stripes') { const w = across; for (let x = r[0] + w / 2; x < r[0] + r[2]; x += 2 * w) g.fillRect(x, r[1] - 2, min(w, r[0] + r[2] - x), r[3] + 4); }
    else if (k.pattern === 'hoops') { const h = r === T ? 44 : 50; for (let y = r[1] + h * .5; y < r[1] + r[3]; y += 2 * h) g.fillRect(r[0] - 2, y, r[2] + 4, min(h, r[1] + r[3] - y)); }
  };
  cloth(T, 1024 / 24); 
  if (k.pattern === 'halves') { g.fillStyle = S2; g.fillRect(256, 0, 512, 442); }
  // side panels
  if (k.pattern === 'plain') { for (const x of [0, 512, 1024]) { g.fillStyle = tone(S1, lum(S1) > .5 ? -.12 : -.28); g.fillRect(x - 27, 170, 54, 272); g.fillStyle = TR; g.fillRect(x - 30, 170, 4, 272); g.fillRect(x + 26, 170, 4, 272); } }
  const light = lum(S1) > .6 ? .75 : 1;
  // body shading painted into the cloth
  for (const x of [256, 768]) { blob(x - 92, 150, 105, 62, lt(.085), lt(0)); blob(x + 92, 150, 105, 62, lt(.085), lt(0)); }
  for (const x of [0, 512, 1024]) blob(x, 270, 95, 230, dk(.17), dk(0));
  blob(256, 185, 26, 110, dk(.10), dk(0)); blob(256, 212, 170, 26, dk(.10), dk(0)); blob(768, 270, 24, 190, dk(.15), dk(0));
  blob(690, 175, 70, 26, dk(.10), dk(0), .5); blob(846, 175, 70, 26, dk(.10), dk(0), -.5);
  const F = (...a) => fold(...a.slice(0, 6), a[6], a[7] * light);
  for (const [c, s] of [[128, 1], [384, -1], [640, 1], [896, -1]]) { // pull lines from the armpits and drape at the waist
    F(c - 100 * s, 175, c - 40 * s, 205, c + 25 * s, 262, 11, .42); F(c - 104 * s, 205, c - 60 * s, 250, c - 10 * s, 330, 12, .40); F(c - 108 * s, 250, c - 80 * s, 300, c - 58 * s, 392, 12, .34);
    F(c + 90 * s, 262, c + 40 * s, 312, c - 50 * s, 330, 11, .34); F(c + 60 * s, 345, c + 10 * s, 372, c - 70 * s, 362, 11, .34); F(c + 96 * s, 352, c + 70 * s, 392, c + 66 * s, 440, 11, .30); F(c + 10 * s, 380, c + 4 * s, 410, c + 14 * s, 440, 10, .30);
  }
  for (let i = 0; i < 26; i++) { const x = rng() * 1024, y = 240 + rng() * 170, l = 26 + rng() * 40, d = rng() < .5 ? -1 : 1; F(x, y, x + d * l * .5, y + l * .35, x + d * l * .8, y + l, 6, .22); }
  grad([0, 412, 1024, 28], [[0, dk(0)], [1, dk(.20)]]); g.fillStyle = tone(S1, -.35, .55); g.fillRect(0, 429, 1024, 2);
  if (k.pattern === 'plain') { g.fillStyle = TR; g.fillRect(0, 427, 1024, 17); }
  /* numbers */
  const under = k.pattern === 'halves' ? S2 : S1, dif = c => abs(lum(c) - lum(under));
  let ink = k.numberColor ? css(k.numberColor) : dif(TR) > .28 ? TR : lum(under) > .5 ? '#14161c' : '#ffffff', edge = lum(ink) > .5 ? '#14161c' : '#ffffff';
  const num = (x, y, px, sx) => {
    g.save(); g.translate(x, y); g.scale(sx, 1); g.font = `700 ${px}px "Barlow Condensed", "Arial Narrow", Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    if (k.pattern !== 'plain') { g.lineWidth = px * .10; g.strokeStyle = edge; g.strokeText(String(k.number), 0, 0); } else { g.lineWidth = px * .035; g.strokeStyle = tone(under, -.45); g.strokeText(String(k.number), 0, 0); }
    g.fillStyle = ink; g.fillText(String(k.number), 0, 0); g.restore();
  };
  if (k.number !== '' && k.number != null && k.number !== false) { num(768, 196, 215, 1.45); num(256, 158, 62, 1.45); }

  /* sleeves */
  const L = R.sleeve; cloth(L, L[2] / 10); if (k.pattern === 'halves') fill(L, S1);
  grad(L, [[0, dk(.16)], [.22, dk(0)], [.8, dk(0)], [1, dk(.12)]], true);
  for (let i = 0; i < 9; i++) { const x = L[0] + 20 + i * 54, y = L[1] + 20 + rng() * 60; F(x, y, x + 30, y + 40, x + 14, y + 100, 11, .32); }
  g.fillStyle = TR; g.fillRect(L[0] - 2, L[1] + L[3] - (k.long ? 12 : 22), L[2] + 4, k.long ? 14 : 24); g.fillStyle = dk(.25); g.fillRect(L[0] - 2, L[1] + L[3] - (k.long ? 14 : 24), L[2] + 4, 2);

  /* shorts */
  const H = R.shorts, C = css(k.shorts), hl = lum(C) > .6 ? .8 : 1.1; fill(H, C);
  const sx = H[0] + 2 + 508 * 9 / 22; g.fillStyle = TR === C ? tone(S1, 0) : TR; g.fillRect(sx - 8, H[1], 16, H[3]);
  grad(H, [[0, dk(.25)], [.3, dk(.03)], [1, dk(0)]]);
  blob(H[0] + 460, H[1] + 110, 70, 110, dk(.24), dk(0)); blob(H[0], H[1] + 130, 60, 90, dk(.15), dk(0));
  for (const [x, d] of [[60, 1], [110, 1], [165, -1], [250, 1], [300, -1], [350, -1], [395, -1]]) fold(H[0] + x + 22 * d, H[1] + 70 + rng() * 25, H[0] + x + 8 * d, H[1] + 130, H[0] + x - 4 * d, H[1] + 200, 12, .42 * hl);
  fold(H[0] + 400, H[1] + 95, H[0] + 340, H[1] + 100, H[0] + 290, H[1] + 78, 11, .4 * hl); fold(H[0] + 25, H[1] + 100, H[0] + 80, H[1] + 118, H[0] + 130, H[1] + 92, 11, .4 * hl);
  g.fillStyle = dk(.16); g.fillRect(H[0], H[1] + 187, H[2], 2);

  /* skin */
  const SK = css(k.skin), warm = 'rgba(178,62,40,', deep = tone(SK, -.55).replace(/,1\)$/, ',');
  const Lg = R.leg; fill(Lg, SK); // angle 0 outer, quarter front, half inner, three quarters back; height .74 to .44
  blob(Lg[0] + 46, Lg[1] + 124, 26, 17, warm + '.20)', warm + '0)'); blob(Lg[0] + 46, Lg[1] + 122, 13, 9, lt(.14), lt(0)); blob(Lg[0] + 46, Lg[1] + 146, 24, 7, deep + '.28)', deep + '0)'); blob(Lg[0] + 26, Lg[1] + 112, 7, 24, deep + '.22)', deep + '0)'); blob(Lg[0] + 68, Lg[1] + 110, 8, 22, deep + '.22)', deep + '0)');
  blob(Lg[0] + 138, Lg[1] + 128, 26, 9, deep + '.30)', deep + '0)'); blob(Lg[0] + 122, Lg[1] + 100, 5, 40, deep + '.22)', deep + '0)'); blob(Lg[0] + 156, Lg[1] + 100, 5, 40, deep + '.22)', deep + '0)');
  const Am = R.arm; fill(Am, SK); // 0 inner, quarter front, half outer
  blob(Am[0] + 46, Am[1] + 88, 22, 6, deep + '.25)', deep + '0)'); blob(Am[0] + 138, Am[1] + 90, 15, 10, warm + '.18)', warm + '0)'); blob(Am[0] + 70, Am[1] + 62, 6, 30, deep + '.20)', deep + '0)'); blob(Am[0] + 104, Am[1] + 116, 5, 34, deep + '.14)', deep + '0)');
  grad([Am[0], Am[1] + 158, Am[2], 26], [[0, warm + '0)'], [1, warm + '.16)']]);
  g.fillStyle = deep + '.25)'; for (let i = 0; i < 4; i++) g.fillRect(Am[0] + 84 + i * 8, Am[1] + 170, 2, 12);

  /* head */
  const Hd = R.head, HR = css(k.hair); fill(Hd, SK);
  const at = (x, y) => { // metres from the chin centre line to pixels
    let lo = 0, hi = PI / 2, a = PI / 2; const t = headTAt(D, PI / 2, y);
    for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (headPoint(D, m, t, true)[0] > abs(x)) lo = m; else hi = m; } a = (lo + hi) / 2;
    let p = 0, q = PI / 2; for (let i = 0; i < 18; i++) { const m = (p + q) / 2; if (warp(m) < a) p = m; else q = m; }
    let u = (p + q) / 2 / TAU; if (x < 0) u = .5 - u; const e = uvAt(Hd, u, 1 - t); return [e[0] * AT, (1 - e[1]) * AT];
  };
  const mm = abs(at(.01, .115)[0] - at(-.01, .115)[0]) / 20, my = abs(at(0, .10)[1] - at(0, .12)[1]) / 20, fy = D.face * D.headH / .2325; // pixels in a millimetre
  const sp = (x, y, w, h, c, a) => { const p = at(x, y * fy); blob(p[0], p[1], w * mm, h * my, c + a + ')', c + '0)'); };
  sp(0, .118, 95, 60, 'rgba(255,225,190,', .10);
  for (const s of [-1, 1]) {
    sp(s * .044, .082, 24, 16, warm, .20); sp(s * .031, .1165, 19, 13, deep, D === CHILD ? .22 : .42); sp(s * .013, .112, 6, 14, deep, .30); sp(s * .052, .055, 20, 26, deep, D === CHILD ? .05 : .20); sp(s * .0085, .066, 4.6, 2.6, 'rgba(50,16,10,', .85); sp(s * .011, .080, 4, 16, deep, .22);
  }
  sp(0, .080, 5, 22, 'rgba(255,240,220,', .16); sp(0, .074, 9, 7, warm, .16); sp(0, .030, 20, 5, deep, .32); sp(0, .001, 90, 12, deep, .35);
  if (D !== CHILD) for (let i = -4; i <= 4; i++) sp(i * .014, .022 + abs(i) * .0032, 17, 20, 'rgba(40,34,38,', .075);
  const poly = (pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach((p, i) => { const q = at(p[0], p[1] * fy); if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.closePath(); g.fill(); };
  // mouth
  poly([[-.024, .0433], [-.012, .0478], [-.004, .0492], [0, .0482], [.004, .0492], [.012, .0478], [.024, .0433], [.012, .0372], [0, .0355], [-.012, .0372]], 'rgba(150,62,54,.50)');
  poly([[-.0245, .0436], [-.012, .0440], [0, .0434], [.012, .0440], [.0245, .0436], [.012, .0425], [0, .0420], [-.012, .0425]], 'rgba(60,18,18,.80)');
  for (const s of [-1, 1]) {
    const kid = D === CHILD, e = (x, y) => [s * (.0315 + x * (kid ? 1.14 : 1.06)), .1135 + y * (kid ? 1.62 : 1.12)];
    poly([e(-.0145, -.0012), e(-.009, .0034), e(-.001, .0052), e(.007, .0043), e(.0145, .0008), e(.008, -.0034), e(-.001, -.0044), e(-.009, -.0032)], '#ece6df');
    const ring = (r, c, dx = 0, dy = 0) => { const q = []; for (let i = 0; i < 12; i++) q.push(e(-.0002 + dx + cos(i / 12 * TAU) * r, clamp(.0004 + dy + sin(i / 12 * TAU) * r, -.0044, .0049))); poly(q, c); };
    ring(.0054, '#3a2214'); ring(.0040, '#5a3720'); ring(.0024, '#0d0806'); ring(.0011, 'rgba(255,255,255,.9)', -.0016 * s, .0016);
    poly([e(-.0155, -.0014), e(-.009, .0037), e(-.001, .0056), e(.007, .0047), e(.0165, .0014), e(.008, .0062), e(-.001, .0074), e(-.0095, .0054)], 'rgba(24,12,9,.92)');
    poly([e(-.012, -.0026), e(-.001, -.0044), e(.013, -.0002), e(-.001, -.0054)], 'rgba(60,28,20,.55)');
    poly([[s * .0125, .1265], [s * .020, .1300], [s * .034, .1335], [s * .044, .1322], [s * .0515, .1262], [s * .043, .1282], [s * .033, .1288], [s * .020, .1248], [s * .0130, .1222]].map(p => kid ? [p[0], .1275 + (p[1] - .1275) * .62 + .003] : p), tone(HR, -.1, kid ? .72 : .92));
  }
  // cropped hair painted under the cap: sideburns and nape fade out softly
  const yv = v => Hd[1] + v * Hd[3];
  for (let i = 0; i < Hd[2]; i += 2) { // column by column, so the edge towards the face is feathered as well
    const u = i / Hd[2], d = min(u, .5 - u), a = u > .5 ? .92 : .85 * (1 - ss(.012, .052, d)); if (a <= .01) continue;
    const nape = u > .5 ? ss(.02, .10, min(u - .5, 1 - u)) : 0, y0 = yv(mix(.48, .68, nape)), y1 = yv(mix(.68, .87, nape)), q = g.createLinearGradient(0, y0, 0, y1);
    q.addColorStop(0, tone(HR, 0, a)); q.addColorStop(.5, tone(HR, 0, a * .55)); q.addColorStop(1, tone(HR, 0, 0)); g.fillStyle = q; g.fillRect(Hd[0] + i, Hd[1], 2, y1 - Hd[1]);
  }
  g.fillStyle = tone(HR, 0, 1); g.fillRect(Hd[0], Hd[1], Hd[2], Hd[3] * .20);
  const h = R.hair; fill(h, HR); // strands
  for (let i = 0; i < 90; i++) { const x = h[0] + rng() * h[2], y = h[1] + rng() * h[3], l = 20 + rng() * 40; line([x, y, x + 4 - rng() * 8, min(h[1] + h[3], y + l)], 1 + rng() * 1.6, i % 2 ? tone(HR, .16, .28) : tone(HR, -.5, .35)); }
  grad([h[0], h[1], h[2], 40], [[0, dk(.25)], [1, dk(0)]]);

  /* socks, boots, small patches */
  const K = R.sock, SO = css(k.socks); fill(K, SO); const st = lum(TR) - lum(SO); g.fillStyle = abs(st) > .2 ? TR : S1 === SO ? S2 : S1; g.fillRect(K[0] - 2, K[1] + 10, K[2] + 4, 7); g.fillRect(K[0] - 2, K[1] + 22, K[2] + 4, 7);
  for (let x = 0; x < K[2]; x += 6) { g.fillStyle = lum(SO) > .5 ? dk(.07) : lt(.06); g.fillRect(K[0] + x, K[1], 2, K[3]); }
  blob(K[0] + 46, K[1] + 90, 13, 80, lt(.13), lt(0)); blob(K[0] + 138, K[1] + 60, 40, 60, lt(.06), lt(0)); blob(K[0] + 92, K[1] + 90, 26, 90, dk(.15), dk(0)); grad([K[0], K[1] + 150, K[2], 38], [[0, dk(0)], [1, dk(.35)]]);
  for (let i = 0; i < 3; i++) fold(K[0] + 20, K[1] + 150 + i * 10, K[0] + 90, K[1] + 158 + i * 10, K[0] + 160, K[1] + 149 + i * 10, 5, .4);
  const B = R.boot, BO = css(k.boots), ac = abs(lum(BO) - lum(S1)) > .15 ? S1 : lum(BO) > .5 ? '#15171c' : '#e8e8e8'; fill(B, BO); // u heel to toe; v 0 outer, quarter top, half inner, lower half sole
  g.fillStyle = tone(ac, 0, .95); g.fillRect(B[0] - 2, B[1] - 2, 26, B[3]); 
  grad([B[0], B[1], B[2], 94], [[0, dk(.22)], [.25, dk(0)], [.5, lt(.18)], [.75, dk(0)], [1, dk(.22)]]);
  g.fillStyle = tone(BO, -.45); g.fillRect(B[0] + 64, B[1] + 38, 56, 18); for (let i = 0; i < 6; i++) { g.fillStyle = lum(BO) > .5 ? '#fafafa' : '#dddddd'; g.fillRect(B[0] + 67 + i * 9, B[1] + 34, 4, 26); }
  line([B[0] + 26, B[1] + 6, B[0] + 80, B[1] + 14, B[0] + 128, B[1] + 34], 2, dk(.3)); line([B[0] + 26, B[1] + 88, B[0] + 80, B[1] + 80, B[0] + 128, B[1] + 60], 2, dk(.3)); line([B[0] + 146, B[1] + 8, B[0] + 138, B[1] + 47, B[0] + 146, B[1] + 86], 2, dk(.25));
  g.fillStyle = tone(BO, lum(BO) > .5 ? -.72 : .55); g.fillRect(B[0] - 2, B[1] + 104, B[2] + 4, 72); g.fillStyle = dk(.45); g.fillRect(B[0] - 2, B[1] + 102, B[2] + 4, 3); g.fillRect(B[0] - 2, B[1] + 175, B[2] + 4, 3);
  fill(R.dark, '#15161a'); fill(R.sole, '#22242a'); fill(R.inner, tone(S1, -.45)); 
  fill(R.collar, TR); g.fillStyle = dk(.2); g.fillRect(R.collar[0], R.collar[1], R.collar[2], 3);
  const gl = R.glove; fill(gl, k.gloves && k.gloves !== true ? css(k.gloves) : '#f3f4f2'); g.fillStyle = TR === '#ffffff' ? '#d8302a' : TR; g.fillRect(gl[0] + 40, gl[1], 34, 40); grad(gl, [[0, dk(.1)], [.5, dk(0)], [1, dk(.2)]]);
}

const kits = new Map(), geos = new Map();
function getKit(k) {
  const id = JSON.stringify([k.shirt, k.shirt2, k.pattern, k.shorts, k.socks, k.trim, k.number, k.numberColor, k.skin, k.hair, k.boots, k.gloves, !!k.child, !!k.long]);
  let e = kits.get(id);
  if (!e) {
    const c = document.createElement('canvas'); c.width = c.height = AT;
    const g = c.getContext('2d'), D = k.child ? CHILD : ADULT, tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 4;
    e = { id, tex, n: 0 }; kits.set(id, e); paint(g, k, D);
    const f = document.fonts, face = '700 200px "Barlow Condensed"'; // the number is drawn again when the web font arrives
    if (f && f.load && !(f.check && f.check(face))) f.load(face).then(l => { if (e.n > 0 && l && l.length) { paint(g, k, D); tex.needsUpdate = true; } }).catch(() => {});
  }
  e.n++; return e;
}
function dropKit(e) { if (--e.n <= 0) { e.tex.dispose(); kits.delete(e.id); } }

/* ------------------------------------------------------------------ small quaternion maths on flat arrays */
const qset = (a, i, x, y, z, w) => { a[i] = x; a[i + 1] = y; a[i + 2] = z; a[i + 3] = w; };
function qmul(o, k, a, i, b, j) {
  const ax = a[i], ay = a[i + 1], az = a[i + 2], aw = a[i + 3], bx = b[j], by = b[j + 1], bz = b[j + 2], bw = b[j + 3];
  o[k] = ax * bw + aw * bx + ay * bz - az * by; o[k + 1] = ay * bw + aw * by + az * bx - ax * bz; o[k + 2] = az * bw + aw * bz + ax * by - ay * bx; o[k + 3] = aw * bw - ax * bx - ay * by - az * bz;
}
const T1 = new Float32Array(4), T2 = new Float32Array(4), T3 = new Float32Array(4), VO = new Float32Array(3);
function qrot(q, i, x, y, z) { // VO = q * v
  const qx = q[i], qy = q[i + 1], qz = q[i + 2], w = q[i + 3], tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x);
  VO[0] = x + w * tx + qy * tz - qz * ty; VO[1] = y + w * ty + qz * tx - qx * tz; VO[2] = z + w * tz + qx * ty - qy * tx;
}
const inv = (o, a, i) => qset(o, 0, -a[i], -a[i + 1], -a[i + 2], a[i + 3]);
// swing, then away from the body, then twist (applied twist first)
function qXZY(o, i, x, y, z) { qset(T1, 0, sin(x / 2), 0, 0, cos(x / 2)); qset(T2, 0, 0, 0, sin(z / 2), cos(z / 2)); qmul(T3, 0, T1, 0, T2, 0); qset(T1, 0, 0, sin(y / 2), 0, cos(y / 2)); qmul(o, i, T3, 0, T1, 0); }
function qYXZ(o, i, x, y, z) { qset(T1, 0, 0, sin(y / 2), 0, cos(y / 2)); qset(T2, 0, sin(x / 2), 0, 0, cos(x / 2)); qmul(T3, 0, T1, 0, T2, 0); qset(T1, 0, 0, 0, sin(z / 2), cos(z / 2)); qmul(o, i, T3, 0, T1, 0); }
function qslerp(o, k, a, i, b, j, t) {
  let bx = b[j], by = b[j + 1], bz = b[j + 2], bw = b[j + 3], d = a[i] * bx + a[i + 1] * by + a[i + 2] * bz + a[i + 3] * bw;
  if (d < 0) { d = -d; bx = -bx; by = -by; bz = -bz; bw = -bw; }
  let p = 1 - t, q = t; if (d < .9995) { const h = acos(d), s = sin(h); p = sin(p * h) / s; q = sin(q * h) / s; }
  const x = a[i] * p + bx * q, y = a[i + 1] * p + by * q, z = a[i + 2] * p + bz * q, w = a[i + 3] * p + bw * q, L = 1 / (sqrt(x * x + y * y + z * z + w * w) || 1);
  o[k] = x * L; o[k + 1] = y * L; o[k + 2] = z * L; o[k + 3] = w * L;
}

/* ------------------------------------------------------------------ authored poses
   Channels. Hips: hx right, air height above the ground, hz back; rx leans back, ry turns left, rz rolls left.
   s* spine, n* head. Arms: Ax swings forward, Az lifts sideways, Ay turns inward, Ae elbow, Ah wrist, Af finger curl.
   Legs: Tx swings forward, Tz apart, Ty turns out, K knee, F toes up, O toe bend, G keeps the sole level. */
const CH = ['hx', 'air', 'hz', 'rx', 'ry', 'rz', 'sx', 'sy', 'sz', 'nx', 'ny', 'nz'], SIDE = ['Ax', 'Az', 'Ay', 'Ae', 'Ah', 'Af', 'Tx', 'Tz', 'Ty', 'K', 'F', 'O', 'G'];
const C0 = CH.length, CS = SIDE.length, NC = C0 + 2 * CS;
const CI = {}; CH.forEach((c, i) => CI[c] = i); SIDE.forEach((c, i) => { CI['R' + c] = C0 + i; CI['L' + c] = C0 + CS + i; });
const REST = { RAz: .13, LAz: .13, RAx: .02, LAx: .02, RAe: .28, LAe: .28, RAy: .25, LAy: .25, RAf: .25, LAf: .25, RTx: .06, LTx: .06, RTz: .03, LTz: .03, RK: .12, LK: .12, RG: 1, LG: 1 };
function expand(o) { const r = {}; for (const k in o) if (CI[k] === undefined) { if (SIDE.indexOf(k) < 0) throw new Error('character channel ' + k); r['R' + k] = r['L' + k] = o[k]; } for (const k in o) if (CI[k] !== undefined) r[k] = o[k]; return r; }
function compile(keys) { // values carry on from key to key; monotone cubic tangents, so no overshoot
  const n = keys.length, t = new Float32Array(n), v = new Float32Array(n * NC), m = new Float32Array(n * NC), cur = new Float32Array(NC);
  for (const k in REST) cur[CI[k]] = REST[k];
  keys.forEach(([tt, o], i) => { t[i] = tt; if (o === 'rest') { cur.fill(0); for (const k in REST) cur[CI[k]] = REST[k]; } else { const e = expand(o); for (const k in e) cur[CI[k]] = e[k]; } v.set(cur, i * NC); });
  for (let i = 1; i < n - 1; i++) for (let c = 0; c < NC; c++) {
    const a = (v[i * NC + c] - v[(i - 1) * NC + c]) / (t[i] - t[i - 1]), b = (v[(i + 1) * NC + c] - v[i * NC + c]) / (t[i + 1] - t[i]);
    m[i * NC + c] = a * b <= 0 ? 0 : 2 * a * b / (a + b);
  }
  return { n, t, v, m };
}
function sample(k, time, out) {
  let i = 0; while (i < k.n - 2 && time > k.t[i + 1]) i++;
  const h = k.t[i + 1] - k.t[i], u = clamp((time - k.t[i]) / h, 0, 1), u2 = u * u, u3 = u2 * u, a = 2 * u3 - 3 * u2 + 1, b = u3 - 2 * u2 + u, c = 3 * u2 - 2 * u3, d = u3 - u2, p = i * NC, q = p + NC;
  for (let j = 0; j < NC; j++) out[j] = a * k.v[p + j] + b * h * k.m[p + j] + c * k.v[q + j] + d * h * k.m[q + j];
}
const still = o => { const v = new Float32Array(NC); for (const k in REST) v[CI[k]] = REST[k]; const e = expand(o); for (const k in e) v[CI[k]] = e[k]; return v; };
const NEG = [CI.hx, CI.ry, CI.rz, CI.sy, CI.sz, CI.ny, CI.nz];
function flip(v) { for (const i of NEG) v[i] = -v[i]; for (let i = 0; i < CS; i++) { const a = v[C0 + i]; v[C0 + i] = v[C0 + CS + i]; v[C0 + CS + i] = a; } }

const UP = still({ rx: -.06, sx: .10, nx: .18, RAx: 1.9, LAx: 1.5, Az: .55, Ae: .65, RTx: .95, RK: 1.35, LTx: -.15, LK: .35, F: -.55, G: 0 });
const DOWN = still({ rx: -.10, sx: -.08, nx: -.12, Ax: .45, Az: 1.05, Ae: .55, RTx: .42, RK: .62, LTx: .12, LK: .50, F: -.18, G: .3 });

const ACT = {};
const def = (name, o, ...sets) => { o.sets = sets.map(compile); o.dur = o.dur || sets[0][sets[0].length - 1][0]; ACT[name] = o; };
{
  // Right foot. The left foot plants, the hips open and close, the shin whips through, the left arm opens then crosses.
  const kick = q => [
    [0, { rx: -.05, ry: -.25 * q, RTx: -.25, RK: .9, LTx: .55, LK: .45, LAz: .8, LAx: -.1, LAe: .5, RAx: .1, RAz: .35, RAe: .8, RG: 0 }],
    [.10, { rx: .06, rz: .10 * q, ry: -.62 * q, sy: .30 * q, sx: .10, RTx: -.55 - .25 * q, RTz: .16, RK: 1.0 + .75 * q, RF: -.5, LTx: .50, LK: .42, LAz: .7 + .7 * q, LAx: -.35 * q, LAe: .35, RAx: .30, RAz: .45, RAe: .9, nx: -.42 }],
    [.20, { rx: .10, rz: .16 * q, ry: -.28 * q, sy: .06, sx: -.05, RTx: -.10, RTz: .20, RK: .9 + .98 * q, RF: -.75, LTx: .22, LK: .48, LAz: .6 + .7 * q, LAx: .05, RAx: -.05, nx: -.5 }],
    [.28, { rx: .12, rz: .17 * q, ry: .16 * q, sy: -.18 * q, sx: -.20 * q, RTx: .42 + .06 * q, RTz: .13, RK: .34, RF: -.85, LTx: .02, LK: .40, LAz: .5 + .55 * q, LAx: .45, RAx: -.45 * q, RAz: .55, RAe: .6, nx: -.5 }],
    [.40, { rx: .10, rz: .10 * q, ry: .42 * q, sy: -.42 * q, sx: -.34 * q, RTx: .75 + .85 * q, RTz: -.02, RK: .22, RF: -.7, LTx: -.12, LK: .18, LF: -.30 * q, LAz: .45, LAx: .5 + .45 * q, LAe: .5, LAy: .7, RAx: -.4 - .6 * q, RAz: .6, nx: -.25 }],
    [.55, { rx: -.02, rz: .03, ry: .46 * q, sy: -.30 * q, sx: -.22, RTx: .7 + .55 * q, RK: .75, RF: -.4, LTx: -.08, LK: .22, LF: -.15 * q, LAx: .75, RAx: -.6, nx: -.08 }],
    [.74, { rx: -.10, ry: .16 * q, sy: -.1, sx: -.10, RTx: .52, RK: .45, RF: 0, RG: 1, LTx: -.18, LK: .30, LAx: .35, LAz: .3, RAx: -.2, RAz: .3, nx: 0 }],
    [.95, 'rest']];
  def('kick', { contact: .28, lock: .60, in: .07, out: .30, plant: [.08, .46] }, kick(.45), kick(1.12));
  def('header', { contact: .40, lock: .78, in: .09, out: .22 }, [
    [0, {}], [.14, { rx: -.35, sx: -.15, nx: .25, Tx: 1.0, K: 1.35, Ax: -.75, Az: .35, Ae: .6 }],
    [.27, { rx: .12, sx: .32, nx: .28, air: .22, Tx: -.15, K: .55, F: -.6, G: 0, Ax: 1.1, Az: .75, Ae: 1.0 }],
    [.35, { rx: .16, sx: .40, nx: .20, air: .40, Tx: -.35, K: 1.0, Ax: 1.0, Az: .95 }],
    [.42, { rx: -.12, sx: -.38, nx: -.38, air: .41, Tx: .40, K: .5, Ax: -.35, Az: .75, Ae: 1.2 }],
    [.55, { rx: -.10, sx: -.25, nx: -.15, air: .22, Tx: .25, K: .35, F: -.35, Ax: .1, Az: .8 }],
    [.68, { air: 0, rx: -.16, sx: -.1, Tx: .55, K: .85, F: 0, G: 1, Ax: .2, Az: .6, Ae: .6 }], [.98, 'rest']]);
  def('jump', { lock: 0, in: .07, out: .22 }, [
    [0, {}], [.13, { rx: -.32, sx: -.12, nx: .2, Tx: .95, K: 1.3, Ax: -.8, Az: .25, Ae: .4 }],
    [.27, { rx: .02, sx: .12, nx: .15, air: .18, Tx: -.05, K: .10, F: -.75, G: 0, Ax: 2.3, Az: .35, Ae: .35 }],
    [.45, { air: .50, RTx: .85, RK: 1.2, LTx: .1, LK: .55, F: -.4, Ax: 1.8, Az: .7, Ae: .5 }],
    [.64, { air: .20, rx: -.08, sx: 0, nx: -.1, Tx: .30, K: .40, F: -.2, Ax: .8, Az: .95 }],
    [.75, { air: 0, rx: -.22, Tx: .72, K: 1.05, F: 0, G: 1, Ax: .25, Az: .7 }], [1.05, 'rest']]);
  const wide = { Tz: .36, Ty: .22, Tx: .04, K: .10, rx: .02, sx: .20, nx: .20, Ax: -.42, Az: .66, Ae: .03, Ay: -.25, Ah: -.15, Af: -.10, G: 1 };
  def('leap', { lock: 2.75, in: .10, out: .25 }, [
    [0, {}], [.20, { rx: -.42, sx: -.18, nx: .25, Tx: 1.15, K: 1.6, Ax: -.95, Az: .25, Ae: .3 }],
    [.36, { rx: 0, sx: .12, ry: .25, air: .16, Tx: -.05, K: .08, F: -.8, G: 0, RAx: 2.75, LAx: 2.3, Az: .15, Ae: .25, Af: .6 }],
    [.60, { sx: .18, ry: 1.75, air: .66, RTx: -.15, RK: .95, LTx: .30, LK: .65, Tz: .12, F: -.7, RAx: 2.95, LAx: 2.7, Az: .18, nx: .1 }],
    [.84, { ry: 2.95, air: .30, sx: -.05, nx: -.05, Tx: .22, Tz: .36, K: .28, F: -.35, Ax: 2.2, Az: .55, Ae: .75, Af: .9 }],
    [.97, { ry: PI, air: 0, rx: -.18, sx: -.22, Tx: .55, Tz: .42, Ty: .2, K: .85, F: 0, G: 1, Ax: .85, Az: .80, Ae: .55 }],
    [1.10, Object.assign({}, wide, { rx: -.10, sx: .02, Tx: .42, K: .62, Tz: .40, Ax: -.50, Az: .62 })],
    [1.34, Object.assign({}, wide)], [1.95, Object.assign({}, wide, { sx: .23, nx: .26, Az: .70 })], [2.30, Object.assign({}, wide, { sx: .15, nx: .1, Az: .55 })],
    [2.50, { ry: PI + .9, Tz: .10, Ty: 0, RTx: .45, RK: .75, LTx: 0, LK: .15, sx: 0, nx: 0, Ax: 0, Az: .3, Ae: .3, Ay: .2, Ah: 0, Af: .25 }],
    [2.72, { ry: PI * 2 - .75, RTx: -.05, RK: .15, LTx: .45, LK: .75 }], [2.95, { ry: PI * 2, Tx: .06, Tz: .03, K: .12, Az: .13, Ax: .02 }], [3.10, {}]]);
  def('arms', { lock: 2.3, in: .22, out: .3 }, [
    [0, {}], [.18, { rx: -.12, sx: -.12, Tx: .35, K: .55, Ax: .5, Az: .35, Ae: 1.1 }], [.55, { rx: .03, sx: .22, nx: .24, Tx: .04, RTx: .16, Tz: .16, K: .08, Ax: .12, Az: 1.52, Ay: -.9, Ae: .12, Ah: -.15, Af: -.05 }],
    [1.0, { sy: .22, ny: .25, Az: 1.60, sx: .26 }], [1.6, { sy: -.22, ny: -.25, Az: 1.50 }], [2.1, { sy: 0, ny: 0, Az: 1.45, sx: .18 }], [2.65, 'rest']]);
  def('slide', { lock: 2.7, in: .12, out: .25, move: 1 }, [
    [0, {}], [.18, { rx: -.30, sx: -.1, RTx: .95, RK: .8, LTx: -.35, LK: .9, Ax: -.5, Az: .5 }],
    [.42, { rx: .22, sx: .05, Tx: .20, Tz: .22, K: 1.95, F: -1.25, O: 0, G: 0, Ax: .3, Az: 1.1, Ae: .4 }],
    [.75, { rx: .42, sx: .22, nx: .22, Tx: .10, K: 2.09, Tz: .26, Ax: -.10, Az: 1.35, Ay: -.8, Ae: .15, Af: .9 }], [1.5, { rx: .36, sx: .26, nx: .3, Tx: .12, K: 2.05, Az: 1.55, Ae: .55 }],
    [1.95, { rx: -.10, sx: -.05, nx: 0, RTx: .35, RK: 1.82, Tz: .10, LTx: 1.45, LK: 1.50, LF: 0, LG: 1, Az: .4, Ax: .4, Ae: .9 }],
    [2.4, { rx: -.35, RTx: .15, RK: 1.0, RF: -.5, LTx: 1.0, LK: 1.0, Ax: .1, Az: .25, Ae: .5 }], [2.95, 'rest']]);
  def('calm', { lock: 2.3, in: .2, out: .3 }, [
    [0, {}], [.35, { sx: .06, nx: .04, Tz: .09, Ax: 1.05, Az: .32, Ay: .15, Ae: .75, Ah: -.55, Af: -.05 }], [.70, { Ax: .62, Ae: .72, Ah: -.85, nx: -.05 }], [1.0, { Ax: .98, Ae: .85, Ah: -.5 }], [1.35, { Ax: .58, Ae: .70, Ah: -.85, nx: .04 }],
    [1.7, { Ax: .80, Ae: .8 }], [2.1, { Ax: .5, Ae: .65, nx: .08 }], [2.65, 'rest']]);
  // Keeper, to the right. Three sets: low, high, straight up.
  const dive = q => [
    [0, {}], [.16, { rx: -.30, rz: -.16, sx: -.10, hx: .10, RTx: .95, RK: 1.35, RTz: .32, LTx: .75, LK: .95, LTz: .35, Ax: .75, Az: .35, Ae: .8, Af: -.05 }],
    [.32, { rx: -.08, rz: mix(-.95, -.62, q), hx: .50, air: mix(.02, .22, q), sx: .05, RTx: .15, RK: .25, RTz: .25, RF: -.6, RG: 0, LTx: .85, LK: 1.15, LTz: .20, LG: 0, LF: -.4, RAx: mix(2.0, 2.6, q), LAx: 2.3, RAz: .2, LAz: 0, Ae: .35 }],
    [.52, { rz: mix(-1.46, -1.20, q), hx: 1.15, air: mix(.05, .72, q), sz: mix(-.02, -.12, q), RTx: -.12, RK: .22, RTz: -.04, LTx: .45, LK: .85, RAx: 2.95, LAx: 2.85, RAz: .02, LAz: -.12, Ae: .06, nz: .25 }],
    [.86, { rz: -1.52, hx: 1.62, air: 0, sz: 0, RTx: .10, RK: .45, LTx: .60, LK: .9, RAx: 2.7, LAx: 2.4, Ae: .35 }],
    [1.10, { rz: -1.50, hx: 1.70, rx: -.10, RTx: .8, RK: 1.3, LTx: 1.0, LK: 1.4, RAx: 1.9, LAx: 1.4, Ae: 1.1, Af: .5, nz: .15 }],
    [1.48, { rz: -.62, rx: -.50, RTz: .1, sx: -.25, hx: 1.45, RTx: 1.1, RK: 2.0, LTx: 1.55, LK: 1.65, LG: 1, RAx: .9, RAz: .55, RAe: .3, LAx: .9, LAe: .7, nz: 0, nx: .2 }],
    [1.80, { rz: -.10, rx: -.42, hx: .95, RTx: 1.15, RK: 1.45, RG: 1, RF: 0, LTx: .55, LK: 1.0, LF: 0, RAx: .3, LAx: .3, RAz: .3, LAz: .3, Ae: .6 }],
    [2.05, { rx: -.12, rz: .05, hx: .40, RTx: .15, RTz: .0, RK: .35, LTx: .35, LTz: .25, LK: .55 }], [2.35, 'rest']];
  const tip = [[0, {}], [.16, { rx: -.32, sx: -.1, nx: .3, Tx: 1.0, K: 1.4, Ax: .6, Az: .3, Ae: .8, Af: -.05 }], [.32, { rx: .02, sx: .1, air: .20, Tx: -.05, K: .12, F: -.7, G: 0, Ax: 2.6, Az: .1, Ae: .25 }],
    [.52, { air: .48, sx: .16, nx: .25, RTx: .6, RK: .9, LTx: 0, LK: .4, Ax: 2.95, Az: .05, Ae: .05 }], [.86, { air: 0, rx: -.22, sx: 0, nx: 0, Tx: .7, K: 1.05, F: 0, G: 1, Ax: 1.6, Az: .4, Ae: .7 }], [1.10, { rx: -.1, Tx: .3, K: .5, Ax: .6 }], [1.48, 'rest'], [1.80, {}], [2.05, {}], [2.35, {}]];
  def('dive', { contact: .52, lock: 2.05, in: .07, out: .28 }, dive(0), dive(1), tip);
  def('lift', { lock: 3.1, in: .22, out: .35, holdAt: 2.1 }, [
    [0, {}], [.35, { rx: -.22, sx: -.18, nx: -.35, Tx: .55, K: .75, Ax: .62, Az: -.02, Ay: .35, Ae: .85, Af: .45 }], [.60, { rx: -.10, sx: -.02, nx: -.1, Tx: .25, K: .35, Ax: 1.25, Ae: 1.35 }],
    [.95, { rx: .04, sx: .20, nx: .42, Tx: -.02, K: .02, Tz: .12, F: -.20, Ax: 2.85, Az: .02, Ay: .25, Ae: .12 }], [1.20, { Tx: .16, K: .28, F: 0, sx: .15, Ax: 2.70, Ae: .42 }], [1.48, { Tx: 0, K: .04, sx: .22, Ax: 2.88, Ae: .12 }],
    [1.76, { Tx: .12, K: .22, Ax: 2.72, Ae: .36, sy: .10 }], [2.1, { Tx: .02, K: .06, Ax: 2.86, Ae: .14, sy: 0 }], [2.55, { sx: .2, nx: .4 }], [2.95, { rx: -.05, sx: 0, nx: -.1, Ax: 1.25, Ae: 1.25 }], [3.45, 'rest']]);
  def('interact', { contact: .45, lock: .95, in: .15, out: .3 }, [
    [0, {}], [.18, { sx: .02, RAx: .4, RAe: 1.3, nx: -.1 }], [.45, { rx: -.10, sx: -.12, sy: .22, nx: -.10, RTx: .28, RK: .25, LTx: -.10, LK: .10, RAx: 1.25, RAz: .04, RAe: .18, RAh: .1, RAf: .05, LAx: -.15 }], [.70, { RAx: 1.22, RAe: .22, RAf: .7 }], [1.25, 'rest']]);
  // Overhead kick: left knee drives up, the body lays back, the legs scissor, he falls on his back and gets up.
  def('overhead', { contact: .52, lock: 2.65, in: .08, out: .3 }, [
    [0, {}], [.16, { rx: -.12, sx: -.05, nx: .45, Tx: .95, K: 1.35, Ax: -.7, Az: .4, Ae: .5 }],
    [.30, { rx: .55, sx: .05, nx: .25, air: .30, LTx: 1.65, LK: 1.15, RTx: -.25, RK: .55, F: -.6, G: 0, Ax: .5, Az: 1.0, Ae: .5 }],
    [.42, { rx: 1.22, sx: -.10, nx: -.10, air: .80, LTx: 1.45, LK: .75, RTx: .65, RK: 1.35, Az: 1.25, Ax: .0 }],
    [.52, { rx: 1.62, sx: -.25, nx: -.30, air: .98, LTx: .55, LK: .85, RTx: 1.75, RK: .12, RF: -.6, Az: 1.35, Ax: -.2 }],
    [.66, { rx: 1.80, sx: -.30, air: .72, LTx: .30, LK: .95, RTx: 1.95, RK: .25, Az: 1.2, Ax: -.45 }],
    [.90, { rx: 1.62, sx: -.22, nx: -.35, air: 0, LTx: .55, LK: .9, RTx: 1.15, RK: .55, Az: .95, Ax: -.30, Ae: .25 }],
    [1.15, { rx: 1.50, sx: -.10, nx: -.12, RTx: .75, RK: 1.15, LTx: .80, LK: 1.35, F: -.3, G: .5 }],
    [1.50, { rx: .85, sx: -.45, nx: -.15, RTx: 1.35, RK: 1.95, LTx: 1.30, LK: 1.90, G: 1, F: 0, Ax: -.55, Az: .45, Ae: .15 }],
    [1.90, { rx: -.42, sx: -.38, nx: .30, RTx: 1.60, RK: 2.10, LTx: 1.55, LK: 1.85, Ax: .75, Az: .3, Ae: .5 }],
    [2.30, { rx: -.42, sx: -.15, nx: .1, Tx: .95, K: 1.05, Ax: .3 }], [2.85, 'rest']]);
  // Ramos-inspired tackles: each with a distinct biomechanical silhouette
  // 1. Slide: lateral hip drop, trailing leg tucked under glute, lead leg extended straight
  def('tackle-slide', { contact: .22, lock: .85, in: .07, out: .26, move: true }, [
    [0, {}],
    [.11, { rx: .36, rz: -.45, ry: -.25, RTx: .75, RK: .45, LTx: 1.15, LK: 1.85, LAz: .95, RAz: .75 }],
    [.24, { rx: .82, rz: -.78, ry: -.38, sx: .15, nx: -.32, RTx: 1.56, RK: .02, RF: .28, LTx: 1.48, LK: 2.25, LAx: .35, LAz: 1.38, RAx: -.45, RAz: 1.05 }],
    [.60, { rx: .78, rz: -.72, ry: -.32, RTx: 1.46, RK: .08, LTx: 1.38, LK: 2.15, LAz: 1.25 }],
    [1.06, 'rest']
  ]);
  // 2. Scissor: airborne leap, opposite hip/chest twist, both legs swing wide then snap shut
  def('tackle-scissor', { contact: .28, lock: .96, in: .07, out: .26, move: true }, [
    [0, {}],
    [.10, { rx: .25, ry: .55, sy: -.45, air: .16, RTx: .85, RTz: .48, RK: .35, LTx: .65, LTz: .48, LK: .45, RAz: 1.15, LAz: 1.15 }],
    [.24, { rx: .95, ry: .98, sy: -.78, rz: .46, air: .28, nx: -.28, RTx: 1.58, RTz: .62, RK: .15, LTx: 1.44, LTz: .58, LK: .22, RAx: -.65, RAz: 1.32, LAx: .58, LAz: 1.28 }],
    [.44, { rx: 1.05, ry: -.35, sy: .35, rz: .32, air: .06, RTx: 1.42, RTz: -.26, RK: .24, LTx: 1.36, LTz: -.24, LK: .30, RAz: 1.05, LAz: 1.05 }],
    [.72, { rx: .52, ry: -.12, RTx: 1.05, RK: 1.25, LTx: .95, LK: 1.35 }],
    [1.18, 'rest']
  ]);
  // 3. Standing Block: upright torso, planted support leg, quick horizontal poke
  def('tackle-stand', { contact: .17, lock: .48, in: .06, out: .2, plant: [.05, .36] }, [
    [0, {}],
    [.17, { rx: -.28, sx: -.14, sy: .22, nx: .14, RTx: 1.26, RK: .10, RF: .38, LTx: -.42, LK: .58, RAx: -.52, RAz: .62, LAx: .72, LAz: .48 }],
    [.36, { rx: -.18, sx: -.08, RTx: .85, RK: .35, LTx: -.22, LK: .35 }],
    [.68, 'rest']
  ]);
  // 4. Shoulder Barge: upright physical dip, tucked elbow, sideways shoulder drive
  def('tackle-barge', { contact: .18, lock: .54, in: .07, out: .22, move: true }, [
    [0, {}],
    [.15, { rx: -.24, rz: .44, sy: -.56, sz: .36, nx: .20, Tx: .48, K: .68, RAx: .36, RAz: .12, RAe: 1.56, LAx: -.32, LAz: .48, LAe: .90 }],
    [.38, { rx: -.18, rz: .28, sy: -.30, sz: .20, Tx: .30, K: .45, RAx: .25, RAe: 1.35 }],
    [.76, 'rest']
  ]);
  // 5. Crunch: forward head-first diving lunge (distinct from backward/side slide)
  def('tackle-crunch', { contact: .24, lock: .96, in: .06, out: .28, move: true }, [
    [0, {}],
    [.10, { rx: -.42, sx: -.22, nx: .25, air: .12, Tx: .75, K: 1.05, RAx: .85, RAz: .65, LAx: .85, LAz: .65 }],
    [.24, { rx: -1.16, sx: -.28, nx: .42, air: .18, RTx: 1.38, RK: .06, RF: .5, LTx: -.55, LK: .45, RAx: 1.85, RAz: .55, RAe: .25, LAx: 1.75, LAz: .55, LAe: .25 }],
    [.54, { rx: -.95, sx: -.18, nx: .35, air: 0, RTx: .95, RK: .65, LTx: -.25, LK: .85, RAx: 1.35, RAe: .85, LAx: 1.35, LAe: .85 }],
    [.82, { rx: -.45, Tx: 1.15, K: 1.45, RAx: .55, LAx: .55 }],
    [1.20, 'rest']
  ]);
  ACT.tackle = ACT['tackle-slide'];
  G.TACKLES = ['tackle-slide', 'tackle-scissor', 'tackle-stand', 'tackle-barge', 'tackle-crunch'];
}

/* ------------------------------------------------------------------ gait, keyed by ground speed */
const GV = [0.9, 1.6, 4.5, 8];
const GAIT = {
  stride: [1.12, 1.50, 2.75, 4.05], duty: [.64, .62, .325, .215], ahead: [.46, .46, .37, .30], drop: [.012, .020, .050, .062], bob: [-.012, -.020, .030, .034], lean: [.02, .04, .17, .31],
  a1: [-.22, -.28, -.42, -.44], h1: [.17, .20, .44, .56], a2: [.02, .03, .00, .10], h2: [.13, .145, .38, .50], a3: [.28, .36, .43, .52], h3: [.105, .125, .25, .37], land: [-.22, -.28, .02, .14], push: [.55, .72, .95, 1.05], p1: [.4, .55, 1.15, 1.25], p3: [-.1, -.2, .02, .05],
  arm: [.26, .40, .70, 1.02], bias: [.02, .04, .00, .10], elbow: [.25, .38, 1.42, 1.58], pump: [.10, .16, .30, .38], out: [.12, .12, .20, .20], yaw: [.06, .09, .14, .17], sway: [.03, .035, .035, .03]
};
const GK = Object.keys(GAIT), GI = {}; GK.forEach((k, i) => GI[k] = i);
function gaitAt(v, out) { let i = 0; while (i < 2 && v > GV[i + 1]) i++; const t = ss(0, 1, (v - GV[i]) / (GV[i + 1] - GV[i])) * .5 + .5 * clamp((v - GV[i]) / (GV[i + 1] - GV[i]), 0, 1); for (let k = 0; k < GK.length; k++) { const a = GAIT[GK[k]]; out[k] = a[i] + (a[i + 1] - a[i]) * t; } }
const herm = (a, ma, b, mb, h, u) => { const u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * h * ma + (3 * u2 - 2 * u3) * b + (u3 - u2) * h * mb; };

/* ------------------------------------------------------------------ the character */
G.makeCharacter = function (opts) {
  let kit = Object.assign({}, DEF, opts);
  const D = kit.child ? CHILD : ADULT, K = (D.hip - D.ankle) / (ADULT.hip - ADULT.ankle), off = boneOffsets(D), FK_ = D.footK;
  const geoOf = k => { const id = `${!!k.child}|${!!k.long}|${!!k.gloves}`; if (!geos.has(id)) geos.set(id, buildGeometry(D, k)); return geos.get(id); };
  const group = new THREE.Group(); group.name = 'character';
  const bones = NAMES.map((n, i) => { const b = new THREE.Bone(); b.name = n; b.position.set(off[i][0], off[i][1], off[i][2]); return b; });
  PARENT.forEach((p, i) => { if (p >= 0) bones[p].add(bones[i]); });
  bones[ARM].rotation.z = BIND; bones[ARM + 5].rotation.z = -BIND;
  let tex = getKit(kit);
  const usePbr = !G.gfx || G.gfx.level !== 'low';
  const mat = usePbr
    ? new THREE.MeshStandardMaterial({ map: tex.tex, vertexColors: true, roughness: .72, metalness: .04, envMap: G.env, envMapIntensity: .42 })
    : new THREE.MeshLambertMaterial({ map: tex.tex, vertexColors: true });
  if (usePbr) {
    mat.onBeforeCompile = sh => {
      sh.uniforms.uSunDir = G._uSunDir || (G._uSunDir = { value: new THREE.Vector3(.4, 1, .3).normalize() });
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vChWorld;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvChWorld = worldPosition.xyz;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uSunDir;\nvarying vec3 vChWorld;')
        .replace('#include <dithering_fragment>', `
vec3 chV = normalize(cameraPosition - vChWorld);
vec3 chL = normalize(uSunDir);
float rim = pow(1.0 - max(dot(normal, chV), 0.0), 3.2);
float back = pow(clamp(dot(chV, -chL), 0.0, 1.0), 2.5);
// Warm skin/fabric subsurface wrap + subtle Fresnel rim light
float warmMask = smoothstep(0.05, 0.35, diffuseColor.r - diffuseColor.b * 0.6);
gl_FragColor.rgb += diffuseColor.rgb * vec3(1.0, 0.58, 0.38) * (back * 0.28 + 0.08) * warmMask;
gl_FragColor.rgb += vec3(0.95, 0.88, 0.78) * rim * 0.14;
#include <dithering_fragment>`);
    };
    mat.customProgramCacheKey = () => 'char_pbr_sss_v1';
  }
  const mesh = new THREE.SkinnedMesh(geoOf(kit), mat); mesh.castShadow = true; mesh.receiveShadow = false; mesh.frustumCulled = false;
  mesh.add(bones[0]); group.add(mesh); mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(bones));
  const hand = new THREE.Object3D(); hand.name = 'hand'; group.add(hand);

  const PN = 3 + NB * 4, pose = () => { const p = new Float32Array(PN); for (let i = 0; i < NB; i++) p[6 + i * 4] = 1; return p; };
  const loc = pose(), actP = pose(), airP = pose(), out = pose(), snap = pose(), gq = new Float32Array(NB * 4), gp = new Float32Array(NB * 3);
  const c1 = new Float32Array(NC), c2 = new Float32Array(NC), g = new Float32Array(GK.length), foot = new Float32Array(3), tq = new Float32Array(4), tq2 = new Float32Array(4);
  const OFF = new Float32Array(NB * 3); off.forEach((o, i) => OFF.set(o, i * 3));
  const LT = D.hip - D.knee, LS = D.knee - D.ankle;
  let t = 0, sp = 0, phase = 0, air = 0, vyS = 0, turnS = 0, drib = 0, squash = 0, squashV = 0, wasG = true, airSide = false;
  let act = null, at = 0, actW = 0, mirror = false, blendB = 0, blendC = 0, reach = 1, hold = 0, snapW = 0, airK = 1, plX = 0, plZ = 0, planted = false;

  function fk(P, last) { // global rotation and place of each bone, in the character's own space
    gp[0] = P[0]; gp[1] = P[1]; gp[2] = P[2]; gq[0] = P[3]; gq[1] = P[4]; gq[2] = P[5]; gq[3] = P[6];
    for (let b = 1; b < NB; b++) { const p = PARENT[b]; qrot(gq, p * 4, OFF[b * 3], OFF[b * 3 + 1], OFF[b * 3 + 2]); gp[b * 3] = gp[p * 3] + VO[0]; gp[b * 3 + 1] = gp[p * 3 + 1] + VO[1]; gp[b * 3 + 2] = gp[p * 3 + 2] + VO[2]; qmul(gq, b * 4, gq, p * 4, P, 3 + b * 4); }
  }
  const pt = (b, x, y, z) => { qrot(gq, b * 4, x, y, z); return gp[b * 3 + 1] + VO[1]; };
  function lowFeet() {
    let m = 9;
    for (let s = 0; s < 8; s += 4) { m = min(m, pt(FOOT + s, 0, -D.ankle, .066 * FK_), pt(FOOT + s, .056 * FK_, .030 * FK_ - D.ankle, -.09 * FK_), pt(FOOT + s, -.056 * FK_, .030 * FK_ - D.ankle, -.09 * FK_), pt(FOOT + s, .044 * FK_, .06 * FK_ - D.ankle, 0), pt(FOOT + s, -.044 * FK_, .06 * FK_ - D.ankle, 0), pt(FOOT + s, .046 * FK_, -D.ankle + .004, -.10 * FK_), pt(FOOT + s, -.046 * FK_, -D.ankle + .004, -.10 * FK_), pt(FOOT + s, .038 * FK_, -D.ankle + .004, .03 * FK_), pt(FOOT + s, -.038 * FK_, -D.ankle + .004, .03 * FK_), pt(TOE + s, 0, -.022 * FK_, -.035 * FK_), pt(TOE + s, 0, -.014 * FK_, -.090 * FK_)); }
    return m;
  }
  function lowBody() {
    let m = lowFeet(); const k = D.girthL;
    m = min(m, gp[SHIN * 3 + 1] - .060 * k, gp[(SHIN + 4) * 3 + 1] - .060 * k, pt(HIPS, .10 * k, -.02, .10 * k) - .03 * k, pt(HIPS, -.10 * k, -.02, .10 * k) - .03 * k, pt(HIPS, .14 * k, -.02, 0) - .03 * k, pt(HIPS, -.14 * k, -.02, 0) - .03 * k);
    m = min(m, pt(CHEST, .10 * k, .12 * k, .10 * k) - .035 * k, pt(CHEST, -.10 * k, .12 * k, .10 * k) - .035 * k, pt(CHEST, .16 * k, .10 * k, 0) - .02 * k, pt(CHEST, -.16 * k, .10 * k, 0) - .02 * k, pt(HEAD, 0, .09, -.01) - .105);
    for (let s = 0; s < 10; s += 5) m = min(m, gp[(FORE + s) * 3 + 1] - .042 * k, gp[(HAND + s) * 3 + 1] - .03 * k, pt(HAND + s, 0, -.15 * D.handK, 0) - .015);
    return m;
  }
  function arms(P, i, x, z, y, e, wr, curl) { // i: 0 right, 5 left
    const s = i ? -1 : 1, lift = ss(.75, 2.9, max(abs(x) > 1.2 ? x : 0, z)) * .42; // the shoulder girdle rides up with a raised arm
    qset(tq, 0, 0, 0, sin(s * lift / 2), cos(s * lift / 2)); P.set(tq, 3 + (CLAV + i) * 4);
    qXZY(tq2, 0, x, s * y, s * z); inv(tq, tq, 0); qmul(P, 3 + (ARM + i) * 4, tq, 0, tq2, 0);
    qset(P, 3 + (FORE + i) * 4, sin(e / 2), 0, 0, cos(e / 2)); qset(P, 3 + (HAND + i) * 4, sin(wr / 2), 0, 0, cos(wr / 2));
    qset(P, 3 + (FING + i) * 4, 0, 0, sin(-s * curl / 2), cos(curl / 2));
  }
  function trunk(P, rx, ry, rz, sx, sy, sz, nx, ny, nz) {
    qYXZ(P, 3, rx, ry, rz); qYXZ(P, 3 + SPINE * 4, sx * .5, sy * .45, sz * .5); qYXZ(P, 3 + CHEST * 4, sx * .5, sy * .55, sz * .5);
    qYXZ(P, 3 + NECK * 4, nx * .4, ny * .4, nz * .4); qYXZ(P, 3 + HEAD * 4, nx * .6, ny * .6, nz * .6);
  }
  function level(P, i, k, pitch) { // turn the sole flat, keeping the direction of the shin; fk of hips to shin must be current
    const q = (SHIN + i) * 4; qrot(gq, q, 1, 0, 0); const yaw = atan2(-VO[2], VO[0]); // the knee axis gives the heading
    qYXZ(tq, 0, pitch, yaw, 0); inv(tq2, gq, q); qmul(tq, 0, tq2, 0, tq, 0); const f = 3 + (FOOT + i) * 4; qslerp(P, f, P, f, tq, 0, k);
  }
  function fromChannels(v, P) {
    P[0] = v[CI.hx] * K; P[1] = 0; P[2] = v[CI.hz] * K;
    trunk(P, v[3], v[4], v[5], v[6], v[7], v[8], v[9], v[10], v[11]);
    for (let s = 0; s < 2; s++) {
      const o = C0 + s * CS, sg = s ? -1 : 1, i = s * 4; arms(P, s * 5, v[o], v[o + 1], v[o + 2], v[o + 3], v[o + 4], v[o + 5]);
      qXZY(P, 3 + (THIGH + i) * 4, v[o + 6], -sg * v[o + 8], sg * v[o + 7]); const kn = -v[o + 9] / 2; qset(P, 3 + (SHIN + i) * 4, sin(kn), 0, 0, cos(kn));
      const f = v[o + 10] / 2; qset(P, 3 + (FOOT + i) * 4, sin(f), 0, 0, cos(f)); const e = v[o + 11] / 2; qset(P, 3 + (TOE + i) * 4, sin(e), 0, 0, cos(e));
    }
    fk(P); for (let s = 0; s < 2; s++) { const o = C0 + s * CS; if (v[o + 12] > .001) level(P, s * 4, v[o + 12], v[o + 10]); }
  }
  // Where the ankle is when the sole is pitched (toes down positive) over a flat foot at `a` ahead of the hips.
  const ankleOver = (a, p) => { const h = D.ankle; if (p >= 0) { const l = .128 * FK_; foot[0] = a + l - l * cos(p) + h * sin(p); foot[1] = l * sin(p) + h * cos(p); } else { const l = .062 * FK_; foot[0] = a - l + l * cos(p) + h * sin(p); foot[1] = h * cos(p) - l * sin(p); } foot[2] = p; };
  function step(ph, L) { // one foot through its cycle: flat ground speed in stance, a keyed arc in swing
    const du = g[GI.duty], f0 = L * g[GI.ahead], push = g[GI.push], land = g[GI.land];
    if (ph < du) { const u = ph / du; const p = land * (1 - ss(0, land < 0 ? .22 : .35, u)) + push * pow(ss(land < 0 ? .52 : .42, 1.06, u), 1.25); ankleOver(f0 - L * u, p); return; }
    const u = (ph - du) / (1 - du), vb = -L / du * (1 - du);
    ankleOver(f0 - L, push * pow(ss(land < 0 ? .52 : .42, 1.06, 1), 1.25)); const ax = foot[0], ay = foot[1], ap = foot[2]; ankleOver(f0, land); const bx = foot[0], by = foot[1];
    const x1 = g[GI.a1] * K, x2 = g[GI.a2] * K, x3 = g[GI.a3] * K, h1 = g[GI.h1] * K, h2 = g[GI.h2] * K, h3 = g[GI.h3] * K, d = 1 - .25 * drib;
    const u1 = .24, u2 = .50, u3 = .77, m1 = (x2 - ax) / u2 * .9, m2 = (x3 - x1) / (u3 - u1), m3 = (bx - x2) / (1 - u2) * .8;
    const H1 = mix(ay, h1, d), H2 = mix(by, h2, d), H3 = mix(by, h3, d), n1 = (H2 - ay) / u2 * .6, n2 = (H3 - H1) / (u3 - u1), n3 = (by - H2) / (1 - u2);
    if (u < u1) { const q = u / u1; foot[0] = herm(ax, vb * .35, x1, m1, u1, q); foot[1] = herm(ay, (H1 - ay) / u1 * 1.2, H1, n1, u1, q); foot[2] = mix(ap, g[GI.p1], ss(0, 1, q)); }
    else if (u < u2) { const q = (u - u1) / (u2 - u1); foot[0] = herm(x1, m1, x2, m2, u2 - u1, q); foot[1] = herm(H1, n1, H2, n2, u2 - u1, q); foot[2] = mix(g[GI.p1], .35 * g[GI.p1], ss(0, 1, q)); }
    else if (u < u3) { const q = (u - u2) / (u3 - u2); foot[0] = herm(x2, m2, x3, m3, u3 - u2, q); foot[1] = herm(H2, n2, H3, n3, u3 - u2, q); foot[2] = mix(.35 * g[GI.p1], g[GI.p3], ss(0, 1, q)); }
    else { const q = (u - u3) / (1 - u3); foot[0] = herm(x3, m3, bx, vb * .5, 1 - u3, q); foot[1] = herm(H3, n3, by, -.12 * K, 1 - u3, q); foot[2] = mix(g[GI.p3], land, ss(0, 1, q)); }
  }
  function legIK(P, i, x, y, z, pitch, yaw) { // hips of P set; target = ankle
    const s = i ? -1 : 1; qrot(P, 3, s * D.hipX, 0, 0); const dx = x - P[0] - VO[0], dy = y - P[1] - VO[1], dz = z - P[2] - VO[2];
    inv(tq, P, 3); qrot(tq, 0, dx, dy, dz); let lx = VO[0], ly = VO[1], lz = VO[2], L = sqrt(lx * lx + ly * ly + lz * lz) || 1e-4; const M = (LT + LS) * .9985;
    lx /= L; ly /= L; lz /= L; L = clamp(L, .25 * (LT + LS), M);
    const a = asin(clamp(lx, -1, 1)), b = atan2(-lz, -ly), al = acos(clamp((LT * LT + L * L - LS * LS) / (2 * LT * L), -1, 1)), kn = PI - acos(clamp((LT * LT + LS * LS - L * L) / (2 * LT * LS), -1, 1));
    qXZY(P, 3 + (THIGH + i) * 4, b, -s * .06, a); qset(tq, 0, sin(al / 2), 0, 0, cos(al / 2)); qmul(P, 3 + (THIGH + i) * 4, P, 3 + (THIGH + i) * 4, tq, 0);
    qset(P, 3 + (SHIN + i) * 4, sin(-kn / 2), 0, 0, cos(kn / 2));
    qmul(tq, 0, P, 3, P, 3 + (THIGH + i) * 4); qmul(tq, 0, tq, 0, P, 3 + (SHIN + i) * 4); inv(tq2, tq, 0); qYXZ(tq, 0, -pitch, yaw, 0); qmul(P, 3 + (FOOT + i) * 4, tq2, 0, tq, 0);
    const toe = clamp(pitch, 0, .75) * (y < D.ankle + .16 * K ? 1 : .35) / 2; qset(P, 3 + (TOE + i) * 4, sin(toe), 0, 0, cos(toe));
  }
  function locomotion(dt, speed) {
    const v = sp / K; gaitAt(clamp(v, GV[0], GV[3]), g); // gait is chosen by speed for this leg length
    const st = g[GI.stride] * K * (1 - .27 * drib) * mix(1, .75, clamp((GV[0] - v) / GV[0], 0, 1)) * (v > 8 ? v / 8 : 1);
    const move = ss(.10, .75, v), id = 1 - move;
    phase += dt * max(speed, 0) / st; phase -= Math.floor(phase);
    const L = st * g[GI.duty], ph = phase * TAU, du = g[GI.duty], c = cos(ph), breathe = sin(t * 1.55), sway = sin(t * .62), look = sin(t * .37) * sin(t * .23 + 1);
    const tn = turnS * min(1, .25 + v / 6), lean = g[GI.lean] * move + drib * .06 * move, bob = g[GI.bob] * cos(2 * (ph - du * PI)), run = ss(2, 5, v);
    // hips
    const roll = tn * .26 * move, hipY = D.hip - K * (g[GI.drop] * move + drib * .035 * move + .012 * id) - K * bob * move * (1 - .4 * drib) - squash + .0018 * breathe * id;
    P0(loc, -sin(roll) * D.hip * .72 + K * (sway * .026 * id + g[GI.sway] * move * .55 * cos(ph - du * PI) * (1 - .6 * run)), hipY - (1 - cos(roll)) * D.hip * .5, K * .02 * move);
    const yaw = g[GI.yaw] * move * c + tn * .10, dip = (.045 * cos(ph - du * PI)) * move + sway * .035 * id;
    trunk(loc, -lean * .55, yaw, roll + dip, -lean * .55 - .02 * id + .012 * breathe * id - squash * 1.2, -2.05 * g[GI.yaw] * move * c + tn * .12, -dip * 1.5 - roll * .15,
      lean * .72 + .02 - drib * .42 * mix(.75, 1, move) + squash * .8, 1.0 * g[GI.yaw] * move * c + tn * .22 + look * .28 * id * (1 - drib), -roll * .55);
    // legs
    for (let s = 0; s < 2; s++) {
      const sg = s ? -1 : 1; let p = phase + s * .5; p -= Math.floor(p); step(p, L); const narrow = mix(.094, .055, run) * K;
      const ia = (s ? -.055 : .045) * K, a = mix(foot[0], ia, id), h = mix(foot[1], D.ankle, id), pi = foot[2] * move;
      legIK(loc, s * 4, sg * mix(narrow, .118 * K, id), h, -a, pi, -sg * mix(.02, .10, id) + tn * .05);
    }
    // arms work against the legs
    const A = g[GI.arm] * (1 - .30 * drib), pump = g[GI.pump];
    for (let s = 0; s < 2; s++) {
      const w = (s ? 1 : -1) * cos(ph - .25), x = g[GI.bias] + A * w * (w < 0 ? 1.0 : .86);
      arms(loc, s * 5, mix(.03 + .012 * breathe, x, move), mix(.125 + .012 * breathe + (s ? -1 : 1) * sway * .02, g[GI.out] + (w < 0 ? .10 * -w * run : 0) + drib * .24 + abs(tn) * .10, move),
        mix(.22, mix(.15, w > 0 ? .55 * w : .05, run), move), mix(.24, g[GI.elbow] + pump * w * (w < 0 ? .7 : 1), move), mix(.05, -.05, run), mix(.22, mix(.3, .75, run), move));
    }
  }
  function P0(P, x, y, z) { P[0] = x; P[1] = y; P[2] = z; }
  function mixPose(o, a, b, w) { for (let i = 0; i < 3; i++) o[i] = a[i] + (b[i] - a[i]) * w; for (let i = 0; i < NB; i++) qslerp(o, 3 + i * 4, a, 3 + i * 4, b, 3 + i * 4, w); }

  const REF = new Float32Array(3);
  const ch = {
    get phase() { return phase; }, // 0 right foot lands, .5 left foot lands (for step sounds)
    group, mesh, bones, hand, height: D.height, busy: false, contact: ACT.kick.contact, action: null,
    move: 0, // metres per second the current one-shot would like to travel forward (knee slide); the game may use it
    update(dt, s) {
      dt = clamp(dt || 0, 0, .05); s = s || REF; t += dt;
      const speed = abs(s.speed || 0), grounded = s.grounded !== false, k = r => 1 - exp(-dt * r);
      sp += (speed - sp) * k(speed < sp ? 9 : 7); turnS += (clamp((s.turn || 0) / 3, -1, 1) - turnS) * k(7); drib += ((s.dribble ? 1 : 0) - drib) * k(6); vyS += ((s.vy || 0) - vyS) * k(14);
      if (grounded && !wasG) squashV += clamp(abs(vyS) * .16, .25, 1.1) * K; wasG = grounded;
      squashV += (-squash * 190 - squashV * 21) * dt; squash = clamp(squash + squashV * dt, -.02, .20 * K);
      air += ((grounded ? 0 : 1) - air) * k(grounded ? 16 : 11); airK = act && !grounded ? max(0, airK - dt * 5) : min(1, airK + dt * 5);
      if (grounded && air < .05) airSide = phase > .5;
      locomotion(dt, speed);
      let lift = 0;
      if (air > .003) { const w = ss(-2.2, 1.6, vyS); for (let i = 0; i < NC; i++) c1[i] = mix(DOWN[i], UP[i], w); if (airSide) flip(c1); fromChannels(c1, airP); fk(airP); airP[1] = D.hip * .93; mixPose(out, loc, airP, air); } else out.set(loc);
      if (act) {
        const A = act; if (!(hold > 0 && at >= A.holdAt)) at += dt; else hold -= dt;
        if (at >= A.dur) { act = null; ch.busy = false; ch.action = null; ch.move = 0; }
        else {
          sample(A.sets[0], at, c1);
          if (blendB > 0) { sample(A.sets[1], at, c2); for (let i = 0; i < NC; i++) c1[i] += (c2[i] - c1[i]) * blendB; }
          if (blendC > 0) { sample(A.sets[2], at, c2); for (let i = 0; i < NC; i++) c1[i] += (c2[i] - c1[i]) * blendC; }
          c1[0] *= reach; if (mirror) flip(c1);
          fromChannels(c1, actP); fk(actP); lift = c1[CI.air] * K * airK; actP[1] = -lowBody() + lift;
          if (A.plant) { // hold the standing foot still while the body passes over it
            const f = (mirror ? FOOT : FOOT + 4) * 3, w = ss(A.plant[0] - .06, A.plant[0] + .03, at) * (1 - ss(A.plant[1], A.plant[1] + .22, at));
            if (at > A.plant[0] && !planted) { planted = true; plX = gp[f]; plZ = gp[f + 2] + .10 * K; }
            if (planted) { actP[0] += (plX - gp[f]) * w; actP[2] += (plZ - gp[f + 2]) * w; }
          }
          actW = ss(0, A.in, at) * (1 - ss(A.dur - A.out, A.dur, at)); mixPose(out, out, actP, actW);
          ch.busy = at < A.lock; ch.move = A.move ? 5.5 * ss(.1, .3, at) * (1 - ss(.4, 1.5, at)) * K : 0;
        }
      }
      if (snapW > 0) { snapW = max(0, snapW - dt / .14); if (snapW > 0) mixPose(out, out, snap, ss(0, 1, snapW)); }
      // nothing goes under the ground
      fk(out); const low = act ? lowBody() : lowFeet(); if (low < 0) { out[1] -= low; for (let b = 0; b < NB; b++) gp[b * 3 + 1] -= low; }
      for (let i = 0; i < NB; i++) bones[i].quaternion.set(out[3 + i * 4], out[4 + i * 4], out[5 + i * 4], out[6 + i * 4]);
      bones[0].position.set(out[0], out[1], out[2]);
      let hx = 0, hy = 0, hz = 0; for (let i = 0; i < 10; i += 5) { pt(HAND + i, 0, -.07 * D.handK, 0); hx += (gp[(HAND + i) * 3] + VO[0]) / 2; hy += (gp[(HAND + i) * 3 + 1] + VO[1]) / 2; hz += (gp[(HAND + i) * 3 + 2] + VO[2]) / 2; }
      hand.position.set(hx, hy, hz); hand.quaternion.set(gq[0], gq[1], gq[2], gq[3]).slerp(IDQ, .6);
    },
    act(name, o) {
      o = o || {}; const A = name === 'celebrate' ? ACT[o.kind] || ACT.leap : name === 'tackle' && o.kind ? ACT[o.kind] || ACT['tackle-slide'] : ACT[name]; if (!A) return 0;
      if (act) { snap.set(out); snapW = 1; }
      act = A; at = 0; actW = 0; planted = false; mirror = false; blendB = blendC = 0; reach = 1; hold = A.holdAt ? max(0, o.hold || 0) : 0; airK = 1;
      if (name === 'kick') { blendB = clamp(o.power === undefined ? .6 : o.power, 0, 1); mirror = !!o.left; }
      if (name === 'interact') mirror = !!o.left;
      if (name === 'dive') { const d = o.dir === undefined ? 1 : clamp(o.dir, -1, 1); mirror = d < 0; blendB = clamp(o.high === undefined ? .5 : +o.high, 0, 1); blendC = 1 - ss(.08, .45, abs(d)); reach = o.travel === undefined ? min(1, .35 + .65 * abs(d)) : o.travel / 1.7; }
      if (A.contact) ch.contact = A.contact; ch.busy = A.lock > 0; ch.action = name; return A.dur + hold;
    },
    setKit(o) {
      kit = Object.assign({}, kit, o, { child: kit.child }); const n = getKit(kit); dropKit(tex); tex = n; mat.map = n.tex; mesh.geometry = geoOf(kit);
    },
    dispose() { if (group.parent) group.parent.remove(group); mesh.skeleton.dispose(); mat.dispose(); dropKit(tex); }
  };
  ch.update(0, REF);
  return ch;
};
const IDQ = new THREE.Quaternion();
})();
