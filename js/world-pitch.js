/* Two small island grounds, both called with G.worlds.pitch({style}).
   'andorinha' (1992-95): a dirt pitch cut into a Funchal hillside, late afternoon. Uphill is -Z, the sea is +Z, the sun is in the west (-X).
   'nacional'  (1995-97): a worn grass pitch under steep green mountains, misty morning. The stand is -Z, the clubhouse is -X, the sun is in the east.
   Goals stand at the X ends. Uses G.envKit from world-street.js. No crests, brands or sponsor boards anywhere. */
(() => {
'use strict';
const G = window.G = window.G || {};
G.worlds = G.worlds || {};
const { sin, cos, abs, min, max, floor, round, hypot, atan2, pow, exp, sign, PI } = Math;
const UP = [0, 1, 0];

/* =====================================================================
   SHARED: cloth and nets that move, water, instancing, decals
   ===================================================================== */
/* a soft sheet: f(u, v, o) fills o = [x, y, z, sway, texture u, texture v, shade] */
class Cloth {
  constructor() { this.p = []; this.u = []; this.c = []; this.w = []; this.i = []; }
  patch(nu, nv, f, col) {
    const b = this.w.length, o = [0, 0, 0, 0, 0, 0, 1], c = G.envKit.C(col || '#ffffff');
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { o[3] = 0; o[6] = 1; f(i / nu, j / nv, o); this.p.push(o[0], o[1], o[2]); this.w.push(o[3]); this.u.push(o[4], o[5]); this.c.push(c.r * o[6], c.g * o[6], c.b * o[6]); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b + j * (nu + 1) + i, d = a + nu + 1; this.i.push(a, d, d + 1, a, d + 1, a + 1); }
    return this;
  }
  mesh(mat, name) {
    const g = new THREE.BufferGeometry(), F = (n, a, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s));
    F('position', this.p, 3); F('uv', this.u, 2); F('color', this.c, 3); F('sw', this.w, 1); g.setIndex(this.i); g.computeVertexNormals(); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.name = name; m.frustumCulled = false; m.matrixAutoUpdate = false; return m;
  }
}
/* vertex wind. sw is how freely a point moves: above 0 it billows down the wind, below 0 it ripples like a flag */
const WIND = `
  vec3 wq = position; float g1 = sin(uT * 1.1 + wq.x * .7 + wq.z * .5), g2 = sin(uT * 2.7 + wq.x * 1.9 - wq.y * 1.6 + wq.z * 1.3);
  if (sw > 0.) { transformed += uW * sw * (.55 + g1 * .45 + g2 * .28); float hq = distance(wq, uH.xyz); transformed.x += sign(uH.x) * uH.w * min(1., sw * 6.) * exp(-hq * hq * 1.1); }
  else if (sw < 0.) { float f1 = sin(uT * 6.5 + sw * 11.) * -sw; transformed.z += f1 * .3; transformed.y += f1 * .07 + sw * .1; }`;
/* the same for instanced plants: the root stays, the tips lean */
const WINDTREE = `
  vec3 wq = vec3(instanceMatrix[3].xyz); float g1 = sin(uT * .9 + wq.x * .23 + wq.z * .17), g2 = sin(uT * 2.3 + wq.x * 1.3 + position.x * 2.1 + position.z * 1.7);
  transformed.xz += sw * (g1 * .6 + g2 * .4 + .3) * vec2(.8, .5); transformed.y -= sw * (g2 * .3 + .1);`;
const wind = (mat, U, body) => {
  mat.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = 'uniform float uT; uniform vec3 uW; uniform vec4 uH; attribute float sw;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + body); };
  mat.customProgramCacheKey = () => 'wind' + body.length; return mat;
};
/* hides the repeat of a ground texture: the same picture again, seven times larger, as light and dark */
const macro = (mat, avg, k) => {
  mat.userData.macro = [avg, k];
  mat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
    { vec3 q1 = texture2D(map, vUv * .137 + .31).rgb, q2 = texture2D(map, vec2(-vUv.y, vUv.x) * .39 + .17).rgb; float l = (q1.r + q1.g + q2.r + q2.g) * .25 / ${avg.toFixed(3)}; diffuseColor.rgb *= mix(1., l, ${k.toFixed(2)}); }`); };
  mat.customProgramCacheKey = () => 'macro' + avg + k; return mat;
};
/* water: puddles (alpha from a painted mask) and the sea (no mask). Reflects the sky colours and the sun */
const water = (U, sky, light, o) => {
  const c = h => new THREE.Color(h), m = new THREE.ShaderMaterial({
    transparent: !!o.map, depthWrite: !o.map, polygonOffset: !!o.map, polygonOffsetFactor: -3, polygonOffsetUnits: -3, defines: o.map ? { MASK: 1 } : {},
    uniforms: { uT: U.uT, map: { value: o.map || null }, top: { value: c(sky.top) }, hor: { value: c(sky.horizon) }, deep: { value: c(o.deep) }, sunC: { value: c(light.sunColor) }, sunD: { value: new THREE.Vector3(...(o.sunDir || light.sunDir)).normalize() }, fogC: { value: c(light.fog) }, fogK: { value: o.fogK || light.fogDensity }, chop: { value: o.chop } },
    vertexShader: 'varying vec3 vW; varying vec2 vQ; varying float vD; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vQ = uv; vec4 e = viewMatrix * w; vD = -e.z; gl_Position = projectionMatrix * e; }',
    fragmentShader: `uniform float uT, fogK, chop; uniform sampler2D map; uniform vec3 top, hor, deep, sunC, sunD, fogC; varying vec3 vW; varying vec2 vQ; varying float vD;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      void main(){
        float a = 1., wet = 1.;
        #ifdef MASK
          float m = texture2D(map, vQ).r; wet = smoothstep(.5, .6, m); a = max(smoothstep(.06, .5, m) * .62, wet * .97); if (a < .01) discard;
          vec2 q = vW.xz * 5. + uT * .6;
        #else
          vec2 q = vW.xz * .035 + uT * .12;
        #endif
        vec3 n = normalize(vec3((ns(q) + ns(q * 2.7 - uT * .3) - 1.) * chop, 1., (ns(q + 17.) + ns(q * 2.7 + 9.) - 1.) * chop)), v = normalize(cameraPosition - vW), r = reflect(-v, n); r.y = abs(r.y);
        float f = .06 + .94 * pow(1. - max(dot(n, v), 0.), 4.);
        vec3 s = mix(hor, top, pow(smoothstep(0., .62, r.y), .75)) + sunC * (pow(max(dot(r, sunD), 0.), 260.) * 6. + pow(max(dot(r, sunD), 0.), 18.) * .35);
        vec3 col = mix(deep, mix(deep * .55, s, clamp(f, 0., 1.)), wet);
        float fg = 1. - exp(-fogK * fogK * vD * vD); gl_FragColor = vec4(mix(col, fogC, fg), a);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }` });
  m.name = 'water'; m.userData.soft = { deep: o.deep, hor: sky.horizon, top: sky.top, mask: !!o.map }; return m;
};

const kit = (seed, name) => {
  const K = G.envKit, { Batch, C, lerp, clamp, sm, frame, fbox, fquad } = K;
  const rnd = G.rng(seed), R = (a, b) => a + (b - a) * rnd(), pick = a => a[(rnd() * a.length) | 0], N = K.noise(rnd);
  const group = new THREE.Group(); group.name = name;
  const U = { uT: { value: 0 }, uW: { value: new THREE.Vector3(.1, 0, -.04) }, uH: { value: new THREE.Vector4(0, -99, 0, 0) } };
  const colliders = [], B = {}, M = {};
  const Q = { K, Batch, C, lerp, clamp, sm, frame, fbox, fquad, rnd, R, pick, N, group, U, colliders, B, M, height: () => 0 };
  const ht = (x, z) => Q.height(x, z);
  Q.batch = (...names) => names.forEach(n => { B[n] = new Batch(); });
  const box = Q.box = (x, z, hx, hz, h, rot = 0, o) => { const c = { type: 'box', x, z, hx, hz, rot, h }; colliders.push(o ? Object.assign(c, o) : c); };
  const post = Q.post = (x, z, r, h) => colliders.push({ type: 'circle', x, z, r, h, noCam: r < .3 });

  /* ---------- contact shadows (the kit's own foot strip faces down, so this one is wound for either side) ---------- */
  const blob = Q.blob = (x, z, rx, rz, ry = 0, s = 1) => K.blob(B.shade, ht, x, z, rx, rz, ry, s);
  Q.foot = (x0, z0, x1, z1, nx, nz, w) => {
    const n = max(1, Math.ceil(hypot(x1 - x0, z1 - z0) / 2.5)), P = (t, d) => { const X = lerp(x0, x1, t) + nx * d, Z = lerp(z0, z1, t) + nz * d; return [X, ht(lerp(x0, x1, t) + nx * .05, lerp(z0, z1, t) + nz * .05) + .014, Z]; }, flip = (x1 - x0) * nz - (z1 - z0) * nx > 0;
    for (let i = 0; i < n; i++) { let a = i / n, b = (i + 1) / n; if (!flip) [a, b] = [b, a]; B.shade.quad(P(a, w), P(b, w), P(b, 0), P(a, 0), [.52, .98, .98, .02], '#ffffff', null, UP); }
  };

  /* ---------- instancing: list of [x, y, z, scale, turn, scale y, colour] ---------- */
  const mt = new THREE.Matrix4(), qt = new THREE.Quaternion(), pv = new THREE.Vector3(), sv = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  Q.inst = (geo, mat, list, nm) => {
    const im = new THREE.InstancedMesh(geo, mat, max(1, list.length)); im.name = nm; im.frustumCulled = false; im.count = list.length;
    list.forEach((o, i) => { im.setMatrixAt(i, mt.compose(pv.set(o[0], o[1], o[2]), qt.setFromAxisAngle(up, o[4] || 0), sv.set(o[3], o[5] || o[3], o[3]))); if (o[6]) im.setColorAt(i, C(o[6])); });
    group.add(im); return im;
  };
  /* gives a finished geometry its sway weights */
  Q.sway = (geo, f) => { const p = geo.attributes.position, w = new Float32Array(p.count); for (let i = 0; i < p.count; i++) w[i] = f(p.getX(i), p.getY(i), p.getZ(i)); geo.setAttribute('sw', new THREE.BufferAttribute(w, 1)); return geo; };

  /* ---------- goals: a frame, and a net that hangs, sags and moves ---------- */
  Q.net = new Cloth(); Q.cloth = new Cloth(); Q.goals = [];
  Q.goal = (b, x, z, yaw, w, h, d, r, o = {}) => {
    const f = [-sin(yaw), -cos(yaw)], s = [f[1], -f[0]], P = (a, y, e) => [x + s[0] * a - f[0] * e, y, z + s[1] * a - f[1] * e], W = w / 2, D = d * .42, rc = o.rect, wh = '#f6f3ea', gy = o.back || '#8e8f88', S = { sides: 10, cap: 1, rect: rc, ao: .72 }, T = { sides: 6, rect: rc };
    b.rod(P(-W - r, -.05, 0), P(-W - r, h + r, 0), r, wh, S).rod(P(W + r, -.05, 0), P(W + r, h + r, 0), r, wh, S).rod(P(-W - 2 * r, h + r, 0), P(W + 2 * r, h + r, 0), r, wh, { sides: 10, cap: 1, rect: rc });
    for (const q of [-W - r, W + r]) b.rod(P(q, h + r, 0), P(q, h - .02, D), r * .45, gy, T).rod(P(q, h - .02, D), P(q, .03, d), r * .45, gy, T).rod(P(q, .03, 0), P(q, .03, d), r * .45, gy, T);
    b.rod(P(-W - r, .03, d), P(W + r, .03, d), r * .45, gy, T);
    const n = Q.net, k = 1 / .5, bd = v => lerp(D, d, pow(v, .8)) - .16 * sin(PI * v), nu = round(w * 2), sag = o.sag || .08;
    n.patch(nu, 3, (u, v, q) => { const p = P(lerp(-W, W, u), h - .02 - sag * sin(PI * v) - sag * .8 * v * abs(sin(PI * u * 4)), D * v); q[0] = p[0]; q[1] = p[1]; q[2] = p[2]; q[3] = .5 * sin(PI * u) * sin(PI * v) + .02; q[4] = u * w * k; q[5] = v * D * k; });
    n.patch(nu, 7, (u, v, q) => { const p = P(lerp(-W, W, u), max(.03, (h - .02) * (1 - v) - sag * .8 * (1 - v) * abs(sin(PI * u * 4))), bd(v) + .05 * sin(u * 23) * v); q[0] = p[0]; q[1] = p[1]; q[2] = p[2]; q[3] = sin(PI * u) * (.12 + .9 * sin(PI * min(1, v * .92))); q[4] = u * w * k; q[5] = (D + v * h) * k; });
    for (const e of [-W, W]) n.patch(4, 7, (u, v, q) => { const p = P(e, max(.03, (h - .02) * (1 - v)), bd(v) * u); q[0] = p[0] + s[0] * .05 * sin(PI * u) * sin(PI * v) * sign(e); q[1] = p[1]; q[2] = p[2] + s[1] * .05 * sin(PI * u) * sin(PI * v) * sign(e); q[3] = .6 * sin(PI * u) * sin(PI * v) + .02; q[4] = u * bd(v) * k; q[5] = v * h * k; });
    Q.goals.push({ x, z, yaw, w, h, d }); const c = P(0, 0, d * .55); blob(c[0], c[2], hypot(d * .75, 0), W * 1.08, 0, .34); for (const q of [-W - r, W + r]) { const p = P(q, 0, 0); blob(p[0], p[2], r * 3.4, r * 3.4); }
  };
  /* a shirt on a line or a peg: the frame's u runs along the line */
  Q.shirt = (c, F, u, y, d, col, trim, s = 1, sw = 1, rect, sh = () => 1) => {
    const put = (o, a, b, e, w, tu, tv, k) => { const p = F.P(u + a * s, y - b * s, d + e); o[0] = p[0]; o[1] = p[1]; o[2] = p[2]; o[3] = w * sw; o[4] = lerp(rect[0], rect[2], tu); o[5] = lerp(rect[3], rect[1], tv); o[6] = k * sh(p[0], p[1], p[2]); }, ph = u * 7;
    c.patch(4, 5, (a, v, o) => { const x = a * 2 - 1, hw = .235 + .02 * sin(v * 3), nk = v === 0 && abs(x) < .3 ? .05 : 0; put(o, x * hw, v * .62 + nk + .03 * abs(x) * (1 - v), .02 * sin(x * 5 + ph) * v, .06 + v * .5, a, v, .9 + .1 * cos(x * 6 + ph) - (v > .95 ? .06 : 0)); }, col);
    for (const e of [-1, 1]) { c.patch(2, 2, (a, v, o) => { const A = lerp(.2, .4, v), Y = lerp(.0, .2, v); put(o, e * (A + a * .03 * v - (1 - v) * .0), Y + lerp(.02, .17 - v * .03, e > 0 ? 1 - a : a), .01, .1 + v * .2, a, v * .4, .84 + .1 * a); }, col); }
    c.patch(3, 1, (a, v, o) => { const x = (a * 2 - 1) * .085; put(o, x, .012 + v * .035 + .04 * (1 - pow(a * 2 - 1, 2)), .012, .06, a, 0, 1); }, trim);
  };

  /* ---------- far land: a grid with its own spacing ---------- */
  Q.terrain = (xs, zs, f, col, mat, k, nm) => {
    const b = new Batch(), t = new THREE.Color(), n = xs.length;
    for (const z of zs) for (const x of xs) { const e = 3, a = f(x - e, z) - f(x + e, z), d = f(x, z - e) - f(x, z + e), l = hypot(a, 2 * e, d), y = f(x, z); col(t, x, y, z, 2 * e / l); b.v(x, y, z, a / l, 2 * e / l, d / l, x / k, -z / k, t, 1); }
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, c = a + n; b.i.push(a, c, c + 1, a, c + 1, a + 1); }
    const m = b.mesh(mat, nm); group.add(m); return m;
  };
  /* far houses: painted boxes under hipped roofs */
  Q.town = (spots, walls, roofMat) => {
    const face = G.canvasTex(256, 256, (g, w, h) => { // lower half: the tall stone footing on the downhill side
      const q = G.rng(5); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#8d857a'; g.fillRect(0, 128, w, 128); for (let i = 0; i < 260; i++) { const k = 90 + q() * 70 | 0; g.fillStyle = `rgb(${k},${k * .95 | 0},${k * .88 | 0})`; g.fillRect(q() * w, 130 + q() * 126, 8 + q() * 12, 5 + q() * 6); } const c = g.createLinearGradient(0, 0, 0, 128); c.addColorStop(0, 'rgba(60,54,50,.45)'); c.addColorStop(.14, 'rgba(60,54,50,0)'); c.addColorStop(.8, 'rgba(60,54,50,0)'); c.addColorStop(1, 'rgba(60,54,50,.4)'); g.fillStyle = c; g.fillRect(0, 0, w, 128); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const x = 24 + i * 60, y = 22 + j * 54; if (q() < .16) continue; g.fillStyle = q() < .6 ? '#46664f' : '#7a5a44'; g.fillRect(x - 7, y, 34, 28); g.fillStyle = '#39424d'; g.fillRect(x, y, 20, 28); } });
    const bg = new THREE.BoxGeometry(1, 1, 1), rb = new Batch(), T = [0, 0, 5, 2.5]; rb.quad([-.5, 0, .5], [.5, 0, .5], [.12, 1, 0], [-.12, 1, 0], T).quad([.5, 0, .5], [.5, 0, -.5], [.12, 1, 0], [.12, 1, 0], T).quad([.5, 0, -.5], [-.5, 0, -.5], [-.12, 1, 0], [.12, 1, 0], T).quad([-.5, 0, -.5], [-.5, 0, .5], [-.12, 1, 0], [-.12, 1, 0], T);
    const wm = new THREE.InstancedMesh(bg, new THREE.MeshLambertMaterial({ map: face }), spots.length), rm = new THREE.InstancedMesh(rb.geometry(), roofMat, spots.length); wm.name = 'town'; rm.name = 'townroofs'; wm.frustumCulled = rm.frustumCulled = false;
    spots.forEach((o, i) => { const w = R(7, 11), l = R(6.5, 9), h = R(3.6, 6.8), ry = o[3] === undefined ? R(-.5, .5) + (rnd() < .5 ? PI / 2 : 0) : o[3]; qt.setFromAxisAngle(up, ry); wm.setMatrixAt(i, mt.compose(pv.set(o[0], o[1] - .6, o[2]), qt, sv.set(w, h * 2, l))); rm.setMatrixAt(i, mt.compose(pv.set(o[0], o[1] - .6 + h, o[2]), qt, sv.set(w + .9, 2, l + .9))); wm.setColorAt(i, C(pick(walls))); rm.setColorAt(i, C(pick(['#ffffff', '#e6cfc0', '#d8b8a4', '#f4dccb']))); });
    group.add(wm, rm);
  };

  /* ---------- birds: the wings are a V, and turning the V inside out is the flap ---------- */
  Q.birds = (n, o) => {
    const b = new Batch(), s = o.size, c = o.col || '#1c2230'; for (const e of [-1, 1]) { const w = (x, y, z) => [x * s * e, y * s, z * s]; const A = w(.05, 0, -.12), D = w(.05, 0, .14), T = w(.46, .13, -.06), E = w(1, .3, .24); e > 0 ? b.quad(D, E, T, A, [0, 0, 1, 1], c, null, UP) : b.quad(A, T, E, D, [0, 0, 1, 1], c, null, UP); }
    b.quad([-.02 * s, .01, .46 * s], [.02 * s, .01, .46 * s], [.07 * s, .02, -.3 * s], [-.07 * s, .02, -.3 * s], [0, 0, 1, 1], c, null, UP);
    const im = new THREE.InstancedMesh(b.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), n), L = []; im.name = 'birds'; im.frustumCulled = false; group.add(im);
    for (let i = 0; i < n; i++) L.push([R(0, 6.28), R(.8, 1.25), R(.55, 1), R(o.y0, o.y1), R(.7, 1.3), R(0, 6.28)]);
    const e = new THREE.Euler(0, 0, 0, 'YXZ'), pos = (q, t, v) => { const a = q[0] + t * o.speed * q[1]; v.set(o.x + sin(a) * o.rx * q[2] + sin(a * 2.3 + q[5]) * o.rx * .16, q[3] + sin(a * 1.7 + q[5]) * o.dy, o.z + sin(a * (o.loop || 2) + q[5]) * o.rz * q[2]); }, a = new THREE.Vector3(), d = new THREE.Vector3();
    return t => { for (let i = 0; i < n; i++) { const q = L[i]; pos(q, t, a); pos(q, t + .05, d); const yaw = atan2(-(d.x - a.x), -(d.z - a.z)), beat = sin(t * o.flap * q[4] + q[5]), glide = sin(t * .7 + q[5]) > (o.glide || .2) ? .55 : beat; e.set(clamp((d.y - a.y) * 4, -.6, .6), yaw, sin(t * .9 + q[5]) * .5); mt.compose(a, qt.setFromEuler(e), sv.set(1, glide, 1)); im.setMatrixAt(i, mt); } im.instanceMatrix.needsUpdate = true; };
  };
  /* drifting motes or wisps in a box; the wind carries them round for ever */
  Q.drift = (n, o) => {
    const p = [], w = []; for (let i = 0; i < n; i++) { p.push(R(o.x0, o.x1), o.y0 + pow(rnd(), 2) * (o.y1 - o.y0), R(o.z0, o.z1)); w.push(R(.5, 1.5)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('sw', new THREE.Float32BufferAttribute(w, 1));
    const m = new THREE.Points(g, wind(new THREE.PointsMaterial({ map: G.glowTex, color: o.col, size: o.size, transparent: true, opacity: o.op, depthWrite: false, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending }), U, `transformed.x = mod(position.x - ${o.x0.toFixed(1)} + uT * sw * ${o.v.toFixed(2)}, ${(o.x1 - o.x0).toFixed(1)}) + ${o.x0.toFixed(1)}; transformed.y += sin(uT * .5 * sw + position.z) * ${(o.bob || .15).toFixed(2)}; transformed.z += sin(uT * .3 + position.x) * .4;`));
    m.name = 'drift'; m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 3; group.add(m); return m;
  };
  return Q;
};

/* =====================================================================
   PAINTED TEXTURES
   ===================================================================== */
const T = { repeat: true };
const speck = (g, rnd, x, y, w, h, n, c, s = 2) => { for (let i = 0; i < n; i++) { g.fillStyle = c(rnd()); g.fillRect(x + rnd() * w, y + rnd() * h, s * (.5 + rnd()), s * (.5 + rnd())); } };
/* hard island earth: packed fines, small stones, pits left by studs. One tile = 3.2 m */
const dirtTex = (K, rnd, N) => G.canvasTex(512, 512, (g, W, H) => {
  K.px(g, W, H, (u, v, o) => { const a = N.fbm(u, v, 5, 4) - .5, b = N.fbm(u, v, 22, 3) - .5, c = N(u, v, 64) - .5, k = .93 + a * .3 + b * .34 + c * .13; o[0] = 172 * k + a * 8; o[1] = 142 * k; o[2] = 109 * k - a * 10; });
  for (let i = 0; i < 1500; i++) { const x = rnd() * W, y = rnd() * H, r = .7 + pow(rnd(), 3) * 3.6, a = rnd() * 3; g.fillStyle = 'rgba(66,44,28,.45)'; g.beginPath(); g.ellipse(x + r * .4, y + r * .5, r * 1.1, r * .8, a, 0, 6.29); g.fill(); const q = 150 + rnd() * 70 | 0; g.fillStyle = `rgb(${q},${q * .9 | 0},${q * .78 | 0})`; g.beginPath(); g.ellipse(x, y, r, r * .7, a, 0, 6.29); g.fill(); }
  for (let i = 0; i < 90; i++) { const x = rnd() * W, y = rnd() * H, a = rnd() * 6.28; for (let k = 0; k < 6; k++) { const p = x + cos(a) * (k % 3) * 8 - sin(a) * (k > 2 ? 9 : 0), q = y + sin(a) * (k % 3) * 8 + cos(a) * (k > 2 ? 9 : 0); g.fillStyle = 'rgba(82,56,36,.5)'; g.beginPath(); g.arc(p, q, 1.9, 0, 6.29); g.fill(); g.fillStyle = 'rgba(232,202,160,.35)'; g.fillRect(p - 1.4, q - 2.6, 2.8, 1); } }
  g.lineWidth = 1; for (let i = 0; i < 26; i++) { let x = rnd() * W, y = rnd() * H, a = rnd() * 6.28; g.strokeStyle = 'rgba(80,54,34,.3)'; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { a += (rnd() - .5) * 1.6; x += cos(a) * 9; y += sin(a) * 9; g.lineTo(x, y); } g.stroke(); }
}, T);
/* tired winter turf: thin blades, clover, straw. One tile = 2.6 m */
const turfTex = (K, rnd, N) => G.canvasTex(512, 512, (g, W, H) => {
  K.px(g, W, H, (u, v, o) => { const a = N.fbm(u, v, 6, 4) - .5, b = N(u, v, 60) - .5, c = N.fbm(u, v, 26, 3) - .5, k = .9 + a * .34 + b * .2 + c * .3; o[0] = 104 * k + a * 30; o[1] = 122 * k; o[2] = 72 * k; });
  for (let i = 0; i < 6000; i++) { const x = rnd() * W, y = rnd() * H, l = 4 + rnd() * 9, q = rnd(); g.strokeStyle = q < .45 ? `rgba(58,78,38,${.16 + rnd() * .3})` : q < .88 ? `rgba(148,172,98,${.14 + rnd() * .3})` : 'rgba(202,188,128,.42)'; g.lineWidth = 1 + rnd() * .8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - .5) * 8, y - l); g.stroke(); }
  for (let i = 0; i < 240; i++) { const x = rnd() * W, y = rnd() * H; g.fillStyle = `rgba(70,104,52,${.3 + rnd() * .3})`; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(x + cos(k * 2.1) * 2.6, y + sin(k * 2.1) * 2.6, 2.4, 0, 6.29); g.fill(); } }
}, T);
/* dry-laid volcanic stone: dark, rough, wedged with chips, with pale lichen. One tile = 2.4 m */
const basaltTex = (K, rnd, N) => {
  const n = 9, m = 14, jx = [], jy = [], tone = [], hue = []; for (let i = 0; i < n * m; i++) { jx.push(.12 + rnd() * .76); jy.push(.24 + rnd() * .52); tone.push(.66 + rnd() * .5); hue.push(rnd()); }
  return G.canvasTex(512, 512, (g, W, H) => K.px(g, W, H, (u, v, o) => {
    const x = u * n + (N(u, v, 40) - .5) * .34, y = v * m + (N(u + .3, v, 40) - .5) * .34, cx = floor(x), cy = floor(y); let a = 9, b = 9, id = 0, ey = 0;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const p = ((cx + i) % n + n) % n + (((cy + j) % m + m) % m) * n, dx = abs(cx + i + jx[p] - x), dy = cy + j + jy[p] - y, ay = abs(dy) * .95, d = max(dx * .82, ay) * .62 + Math.sqrt(dx * dx + ay * ay) * .38; if (d < a) { b = a; a = d; id = p; ey = dy; } else if (d < b) b = d; }
    const f = N.fbm(u, v, 20, 4), q = N(u, v, 63), e = K.sm(.0, .13, b - a + (f - .5) * .12), t = tone[id] * (.52 + f * .72 + (q - .5) * .26) * K.lerp(.42, 1, e) * (1 + ey * .42 * e), h = hue[id], l = K.sm(.6, .78, N.fbm(u, v, 13, 3)) * .42 * e;
    o[0] = K.lerp((h < .16 ? 134 : 116) * t, 170, l); o[1] = K.lerp((h < .16 ? 112 : 109) * t, 166, l); o[2] = K.lerp((h < .16 ? 98 : 104) * t, 144, l);
  }), T);
};
/* corrugated sheet with rust. One tile = 1.2 m, ribs run up the picture */
const tinTex = (K, rnd, N) => G.canvasTex(256, 256, (g, W, H) => K.px(g, W, H, (u, v, o) => { const s = .72 + .3 * cos(u * 6.2832 * 12 + .5), r = K.sm(.46, .74, N.fbm(u, v * .5, 6, 4) + (v > .9 ? .16 : 0)), k = s * (.9 + (N(u, v, 40) - .5) * .16); o[0] = K.lerp(172, 142, r) * k; o[1] = K.lerp(176, 86, r) * k; o[2] = K.lerp(174, 54, r) * k; }), T);
/* line patterns used as an alpha map, so far away they fade to a veil instead of breaking up */
const wireTex = () => G.canvasTex(128, 128, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#fff'; g.lineWidth = 6; g.lineCap = 'round'; const L = (a, b, c, d) => { for (const o of [-128, 0, 128]) { g.beginPath(); g.moveTo(a * 128 + o, b * 128); g.lineTo(c * 128 + o, d * 128); g.stroke(); } }; L(0, 0, 0, .3); L(0, .3, .5, .5); L(1, .3, .5, .5); L(.5, .5, .5, .8); L(.5, .8, 0, 1); L(.5, .8, 1, 1); }, { repeat: true, srgb: false });
const netTex = () => G.canvasTex(128, 128, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#fff'; g.lineWidth = 3.4; g.beginPath(); for (let i = 0; i <= 4; i++) { g.moveTo(i * 32, -4); g.lineTo(i * 32, 132); g.moveTo(-4, i * 32); g.lineTo(132, i * 32); } g.stroke(); g.fillStyle = '#fff'; for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) { g.beginPath(); g.arc(i * 32, j * 32, 3.4, 0, 6.29); g.fill(); } }, { repeat: true, srgb: false });
/* flat marks for the ground. Top: line strips. Below: a grid of 256 px cells */
const D = { chalk: [.002, 1 - .058, .998, 1 - .004], paint: [.002, 1 - .121, .998, 1 - .067], cell: (x, y) => [x / 4 + .004, 1 - (y + 2) / 4 + .004, (x + 1) / 4 - .004, 1 - (y + 1) / 4 - .004] };
Object.assign(D, { studs: D.cell(0, 0), mud: D.cell(1, 0), litter: D.cell(2, 0), stain: D.cell(3, 0), dapple: D.cell(0, 1), bare: D.cell(1, 1), drip: D.cell(2, 1), sunbeam: D.cell(3, 1), skid: D.cell(0, 2), clover: D.cell(1, 2), crack: D.cell(2, 2), leafy: D.cell(3, 2), dark: [.865, .615, .885, .635] });
const decalTex = (K, rnd, N) => G.canvasTex(1024, 1024, g => {
  const S = 256, part = (px, py, w, h, fn) => { const im = g.createImageData(w, h), o = [0, 0, 0, 0]; for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { fn(x / w, y / h, o); im.data[i] = o[0]; im.data[i + 1] = o[1]; im.data[i + 2] = o[2]; im.data[i + 3] = max(0, min(255, o[3])); } g.putImageData(im, px, py); };
  const cell = (x, y, fn) => part(x * S, (y + 1) * S, S, S, fn), fade = (u, v) => K.sm(1, .55, hypot(u * 2 - 1, v * 2 - 1)), at = (x, y) => [x * S, (y + 1) * S];
  part(0, 0, 1024, 62, (u, v, o) => { const e = K.sm(0, .3, v) * K.sm(1, .7, v), a = N.fbm(u * 2, v * .12, 30, 4), b = N(u * 8, v * .5, 60); o[0] = 246; o[1] = 240; o[2] = 224; o[3] = 14 + 210 * K.sm(.3, .72, a * .7 + b * .35) * (.35 + .65 * e); });
  part(0, 68, 1024, 60, (u, v, o) => { const e = K.sm(0, .16, v) * K.sm(1, .84, v), a = N.fbm(u * 2, v * .12, 24, 4); o[0] = 242; o[1] = 244; o[2] = 236; o[3] = 26 + 220 * K.sm(.22, .5, a) * (.4 + .6 * e); });
  { const [X, Y] = at(0, 0); for (let i = 0; i < 20; i++) { const x = X + 40 + rnd() * 176, y = Y + 40 + rnd() * 176, a = rnd() * 6.28, c = cos(a), s = sin(a); for (const [p, q] of [[-15, -6], [-15, 6], [-5, -8], [-5, 8], [14, -6], [14, 6]]) { const u = x + c * p - s * q, v = y + s * p + c * q; g.fillStyle = 'rgba(46,28,16,.5)'; g.beginPath(); g.arc(u, v, 3.4, 0, 6.29); g.fill(); g.fillStyle = 'rgba(250,226,186,.22)'; g.beginPath(); g.arc(u - 1.6, v - 3, 2, 0, 6.29); g.fill(); } } }
  cell(1, 0, (u, v, o) => { const f = N.fbm(u, v, 7, 4), q = N.fbm(u, v, 30, 2), k = .8 + (q - .5) * .9; o[0] = 104 * k; o[1] = 78 * k; o[2] = 52 * k; o[3] = 235 * K.sm(.34, .6, f * .7 + fade(u, v) * .55 - .12) * K.sm(0, .2, fade(u, v)); });
  { const [X, Y] = at(2, 0); for (let i = 0; i < 90; i++) { const a = rnd() * 6.28, d = pow(rnd(), .7) * 112, x = X + 128 + cos(a) * d, y = Y + 128 + sin(a) * d, r = rnd() * 3; g.fillStyle = 'rgba(30,20,10,.35)'; g.beginPath(); g.ellipse(x + 2, y + 2, 7, 3, r, 0, 6.29); g.fill(); g.fillStyle = pick(rnd, ['#a8763c', '#8a5a2c', '#c09a4c', '#6d6a34', '#b98a56']); g.beginPath(); g.ellipse(x, y, 5 + rnd() * 4, 2 + rnd() * 1.6, r, 0, 6.29); g.fill(); } }
  cell(3, 0, (u, v, o) => { o[0] = 58; o[1] = 38; o[2] = 24; o[3] = 150 * K.sm(.3, .85, fade(u, v) * .8 + (N.fbm(u, v, 6, 4) - .5) * .8) * K.sm(0, .3, fade(u, v)); });
  cell(0, 1, (u, v, o) => { const f = N(u, v, 9) * .5 + N.fbm(u, v, 13, 3) * .7; o[0] = 34; o[1] = 24; o[2] = 30; o[3] = 150 * K.sm(.44, .66, f + fade(u, v) * .16) * K.sm(0, .45, fade(u, v)); });
  cell(1, 1, (u, v, o) => { const f = N.fbm(u, v, 8, 4), q = N.fbm(u, v, 32, 2), k = .86 + (q - .5) * .7; o[0] = 156 * k; o[1] = 128 * k; o[2] = 88 * k; o[3] = 225 * K.sm(.4, .72, f * .75 + fade(u, v) * .4 - .06) * K.sm(0, .25, fade(u, v)); });
  cell(2, 1, (u, v, o) => { const f = N(u, v * .06, 40) * .7 + N(u, v * .1, 18) * .4; o[0] = 62; o[1] = 56; o[2] = 46; o[3] = 175 * K.sm(.5, .95, f + .25 - v * .75) * K.sm(0, .05, u) * K.sm(1, .95, u) * K.sm(1, .6, v); });
  cell(3, 1, (u, v, o) => { o[0] = 255; o[1] = 214; o[2] = 150; o[3] = 190 * K.sm(0, .06, u) * K.sm(1, .94, u) * K.sm(0, .4, v); });
  cell(0, 2, (u, v, o) => { const l = N(u * .1, v, 34), e = K.sm(0, .25, u) * K.sm(1, .5, u) * K.sm(0, .3, v) * K.sm(1, .7, v); o[0] = 70; o[1] = 46; o[2] = 28; o[3] = 170 * K.sm(.5, .85, l) * e; });
  cell(1, 2, (u, v, o) => { const f = N.fbm(u, v, 10, 4), k = .8 + (N(u, v, 60) - .5) * .8; o[0] = 78 * k; o[1] = 100 * k; o[2] = 48 * k; o[3] = 200 * K.sm(.42, .66, f * .7 + fade(u, v) * .4 - .06) * K.sm(0, .3, fade(u, v)); });
  { const [X, Y] = at(2, 2); g.lineWidth = 2; for (let i = 0; i < 7; i++) { let x = X + 128, y = Y + 128, a = i * .9 + rnd(); g.strokeStyle = 'rgba(40,32,26,.6)'; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 8; k++) { a += (rnd() - .5) * 1.1; x += cos(a) * 13; y += sin(a) * 13; g.lineTo(x, y); } g.stroke(); } }
  cell(3, 2, (u, v, o) => { const f = N.fbm(u, v, 12, 3), k = .7 + (N(u, v, 50) - .5) * .9; o[0] = 96 * k; o[1] = 92 * k; o[2] = 46 * k; o[3] = 215 * K.sm(.4, .66, f * .7 + fade(u, v) * .42 - .08) * K.sm(0, .35, fade(u, v)); });
});
const pick = (rnd, a) => a[(rnd() * a.length) | 0];
/* the shape of standing water: bright = deep. Fits any puddle */
const puddleTex = (K, rnd, N) => G.canvasTex(256, 256, (g, W, H) => K.px(g, W, H, (u, v, o) => { const d = hypot(u * 2 - 1, v * 2 - 1), k = 255 * K.clamp((1 - d) * 1.15 + (N.fbm(u, v, 5, 4) - .5) * .95 * K.sm(1, .6, d), 0, 1); o[0] = o[1] = o[2] = k; }), { srgb: false });
/* a banana leaf: pale rib, ribs across, torn edge. The colour picture is solid, the shape is in the alpha map */
const leafTex = (K, rnd, N) => [G.canvasTex(128, 256, (g, W, H) => K.px(g, W, H, (u, v, o) => { const a = abs(u - .5) * 2, k = .74 + .16 * sin((v * 40 + a * 5) * 3.1) * a + (N.fbm(u, v, 8, 3) - .5) * .5, b = K.sm(.09, .03, a), e = K.sm(.8, 1, a) * .5; o[0] = K.lerp(118 * k, 206, b) + e * 60; o[1] = K.lerp(156 * k, 214, b) + e * 24; o[2] = K.lerp(64 * k, 140, b); })),
  G.canvasTex(128, 256, (g, W, H) => { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i <= 24; i++) { const v = i / 24; g.lineTo(64 - 60 * pow(sin(PI * min(1, .06 + v * .94)), .55) * (.94 + .06 * sin(i * 2.6)), 256 - v * 256); } for (let i = 24; i >= 0; i--) { const v = i / 24; g.lineTo(64 + 60 * pow(sin(PI * min(1, .06 + v * .94)), .55) * (.94 + .06 * sin(i * 3.1)), 256 - v * 256); } g.fill(); g.strokeStyle = '#000'; for (let i = 0; i < 17; i++) { const e = i % 2 ? 1 : -1, y = 24 + rnd() * 200, l = 20 + rnd() * 32; g.lineWidth = 2 + rnd() * 4; g.beginPath(); g.moveTo(64 + e * 64, y - 14); g.lineTo(64 + e * (64 - l), y + 6); g.stroke(); } g.fillStyle = '#fff'; g.fillRect(61, 0, 6, 256); }, { srgb: false })];
/* a grey, leafy texture that breaks up far hillsides */
const scrubTex = (K, rnd, N) => G.canvasTex(256, 256, (g, W, H) => { K.px(g, W, H, (u, v, o) => { const a = N.fbm(u, v, 9, 4), b = N(u, v, 48), k = 140 + a * 110 + (b - .5) * 60; o[0] = k; o[1] = k; o[2] = k * .94; }); for (let i = 0; i < 700; i++) { const x = rnd() * W, y = rnd() * H, r = 2 + rnd() * 5; g.fillStyle = 'rgba(40,40,36,.28)'; g.beginPath(); g.arc(x + 2, y + 2, r, 0, 6.29); g.fill(); g.fillStyle = `rgba(230,230,214,${.1 + rnd() * .22})`; g.beginPath(); g.arc(x, y, r * .8, 0, 6.29); g.fill(); } }, T);
const cloudTex = (K, rnd, N) => G.canvasTex(256, 128, (g, W, H) => K.px(g, W, H, (u, v, o) => { const e = max(0, 1 - hypot((u - .5) * 2.05, (v - .55) * 2.3)), f = N.fbm(u, v, 5, 5); o[0] = o[1] = o[2] = 255; o[3] = 235 * K.sm(.36, .95, e * .85 + f * .56) * K.sm(0, .18, e); }));

/* props atlas, 4 x 4 cells of 256 px, shared by both grounds */
const atlas = (K, rnd, N, nac) => {
  const A = { win: K.cell(4, 0, 0), shut: K.cell(4, 1, 0), door: K.cell(4, 2, 0, 1, 2), wood: K.cell(4, 3, 0), white: K.cell(4, 3, 1, 1, 1, .03), tile: K.cell(4, 0, 1), plast: K.cell(4, 1, 1), sign: K.cell(4, 0, 2, 2, 1), board: K.cell(4, 2, 2), papers: K.cell(4, 3, 2), conc: K.cell(4, 0, 3), rust: K.cell(4, 1, 3, 1, 1, .02), chip: K.cell(4, 2, 3, 1, 1, .02), cloth: K.cell(4, 3, 3, 1, 1, .02) };
  A.map = G.canvasTex(1024, 1024, g => {
    const b = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, S = 256;
    const cell = (cx, cy, fn) => { const im = g.createImageData(S, S), o = [0, 0, 0, 255]; for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i += 4) { fn(x / S, y / S, o); im.data[i] = o[0]; im.data[i + 1] = o[1]; im.data[i + 2] = o[2]; im.data[i + 3] = 255; } g.putImageData(im, cx * S, cy * S); };
    b(0, 0, 1024, 1024, '#efeee8');
    // casement window
    b(0, 0, S, S, nac ? '#dfe0da' : '#4c6b57'); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const px = 16 + i * 116, py = 14 + j * 118, l = g.createLinearGradient(px, py, px + 70, py + 110); l.addColorStop(0, nac ? '#b9c8d0' : '#d8b98c'); l.addColorStop(.35, '#5d6b72'); l.addColorStop(1, '#262d32'); g.fillStyle = l; g.fillRect(px, py, 108, 108); b(px, py, 108, 5, 'rgba(0,0,0,.45)'); b(px, py, 4, 108, 'rgba(0,0,0,.35)'); if (i + j === 1) b(px + 40, py, 68, 108, 'rgba(226,220,204,.34)'); }
    speck(g, rnd, 0, 0, S, S, 200, q => `rgba(60,54,44,${q * .3})`);
    // louvred shutter, tinted by the vertex colour
    b(S, 0, S, S, '#c9c9c0'); for (let j = 0; j < 17; j++) { const y = 16 + j * 13.4; b(S + 20, y, 216, 9, '#dcdcd4'); b(S + 20, y + 9, 216, 4.4, '#4c4c48'); } b(S, 122, S, 14, '#d2d2c8');
    // plank door with a brace, tinted
    b(512, 0, S, 512, '#cfcac0'); for (let i = 0; i < 6; i++) { b(512 + i * 43, 0, 3, 512, '#6a645a'); b(515 + i * 43, 0, 2, 512, '#e9e5da'); } for (let i = 0; i < 130; i++) b(512 + rnd() * 250, rnd() * 512, 1.4, 30 + rnd() * 90, `rgba(70,58,44,${.08 + rnd() * .18})`); for (const y of [54, 250, 440]) { b(512, y, S, 26, '#b9b3a6'); b(512, y + 26, S, 4, 'rgba(40,34,26,.6)'); } b(512, 470, S, 42, 'rgba(56,44,30,.4)'); g.fillStyle = '#5c574c'; g.beginPath(); g.arc(738, 262, 9, 0, 6.29); g.fill();
    // weathered planks
    for (let i = 0; i < 6; i++) { const k = 178 + rnd() * 44 | 0; b(768, i * 43, S, 43, `rgb(${k},${k * .96 | 0},${k * .9 | 0})`); b(768, i * 43, S, 3, '#6d6459'); for (let q = 0; q < 16; q++) b(768 + rnd() * 190, i * 43 + 5 + rnd() * 34, 30 + rnd() * 60, 1.4, 'rgba(84,70,52,.26)'); b(778 + rnd() * 10, i * 43 + 18, 4, 4, '#5a5148'); }
    cell(3, 1, (u, v, o) => { const k = 238 + (N.fbm(u, v, 12, 3) - .5) * 26; o[0] = k; o[1] = k; o[2] = k * .985; });
    // small wall tiles, one cell = 1.2 m
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const k = 222 + rnd() * 24 | 0; b(i * 32, S + j * 32, 32, 32, '#9a9a92'); b(i * 32 + 1.5, S + j * 32 + 1.5, 29, 29, `rgb(${k},${k},${k - 6})`); b(i * 32 + 3, S + j * 32 + 3, 26, 3, 'rgba(255,255,255,.5)'); } speck(g, rnd, 0, S, S, S, 160, q => `rgba(110,96,70,${q * .22})`, 4);
    cell(1, 1, (u, v, o) => { const a = N.fbm(u, v, 5, 4), c = N(u, v, 50), k = 196 + a * 60 + (c - .5) * 12, d = max(0, a - .6) * 90; o[0] = k; o[1] = k - 3 - d * .4; o[2] = k - 12 - d; });
    // the hand-painted sign: two boards, brush letters, no crest and no club name
    { b(0, 512, 512, S, '#ece4cd'); b(0, 638, 512, 4, '#8f836b'); for (let i = 0; i < 90; i++) b(rnd() * 480, 512 + rnd() * S, 30 + rnd() * 70, 1.4, 'rgba(120,100,70,.2)'); b(0, 512, 512, 16, '#35617c'); b(0, 752, 512, 16, '#35617c'); const word = (s, y, px, c) => { g.font = `bold ${px}px "Trebuchet MS", Verdana, sans-serif`; g.textBaseline = 'middle'; let w = 0; for (const q of s) w += g.measureText(q).width + 3; let x = 256 - w / 2; for (const q of s) { g.save(); g.translate(x, y + (rnd() - .5) * 6); g.rotate((rnd() - .5) * .05); g.fillStyle = c; g.fillText(q, 0, 0); g.restore(); x += g.measureText(q).width + 3; } };
      word('CAMPO', 582, 84, '#24485f'); word('DE JOGOS', 698, 72, '#24485f'); speck(g, rnd, 0, 512, 512, S, 420, q => `rgba(236,228,205,${q * .9})`, 3); for (const [x, y] of [[14, 540], [498, 540], [14, 740], [498, 740]]) { g.fillStyle = '#6a4a30'; g.beginPath(); g.arc(x, y, 5, 0, 6.29); g.fill(); } }
    // blackboard: a pitch and eleven marks
    { b(512, 512, S, S, '#5b452f'); b(524, 524, 232, 232, '#2c3a34'); speck(g, rnd, 524, 524, 228, 228, 300, q => `rgba(210,216,206,${q * .12})`, 7); g.strokeStyle = 'rgba(232,234,224,.75)'; g.lineWidth = 3; g.strokeRect(548, 542, 184, 180); g.beginPath(); g.moveTo(548, 632); g.lineTo(732, 632); g.stroke(); g.beginPath(); g.arc(640, 632, 24, 0, 6.29); g.stroke(); g.strokeRect(598, 542, 84, 30); g.strokeRect(598, 692, 84, 30);
      for (const [x, y] of [[640, 708], [570, 672], [616, 676], [664, 676], [710, 672], [586, 634], [640, 652], [694, 634], [582, 592], [640, 584], [698, 592]]) { g.beginPath(); g.moveTo(x - 6, y - 6); g.lineTo(x + 6, y + 6); g.moveTo(x + 6, y - 6); g.lineTo(x - 6, y + 6); g.stroke(); } g.strokeStyle = 'rgba(240,206,120,.8)'; g.beginPath(); g.moveTo(698, 586); g.quadraticCurveTo(700, 556, 664, 554); g.stroke(); }
    // cork board with plain sheets
    { b(768, 512, S, S, '#8b6f4e'); speck(g, rnd, 768, 512, S, S, 500, q => `rgba(60,44,28,${q * .4})`); for (const [x, y, w, h, c] of [[782, 528, 92, 112, '#f4f0e2'], [890, 524, 118, 84, '#eef0e6'], [896, 622, 90, 120, '#f7efd6'], [784, 656, 98, 92, '#e9ebe2']]) { b(x + 3, y + 4, w, h, 'rgba(30,20,10,.4)'); b(x, y, w, h, c); b(x + 8, y + 9, w * .6, 6, '#4b4f50'); for (let q = y + 26; q < y + h - 8; q += 10) b(x + 8, q, w * (.45 + rnd() * .38), 3, 'rgba(60,64,66,.55)'); g.fillStyle = '#b8443a'; g.beginPath(); g.arc(x + w / 2, y + 4, 4, 0, 6.29); g.fill(); } }
    cell(0, 3, (u, v, o) => { const a = N.fbm(u, v, 6, 4), c = N(u, v, 60), k = 150 + a * 80 + (c - .5) * 26; o[0] = k; o[1] = k * .97; o[2] = k * .91; });
    cell(1, 3, (u, v, o) => { const a = N.fbm(u, v, 9, 4), k = .6 + a * .8; o[0] = 150 * k; o[1] = 92 * k; o[2] = 60 * k; });
    cell(2, 3, (u, v, o) => { const a = N.fbm(u, v, 14, 4), r = K.sm(.6, .68, a), k = 230 + (N(u, v, 40) - .5) * 20; o[0] = K.lerp(k, 120, r); o[1] = K.lerp(k, 74, r); o[2] = K.lerp(k * .96, 48, r); });
    cell(3, 3, (u, v, o) => { const k = 232 + 11 * sin(u * 15 + N(u, v, 5) * 5) + (N(u, v, 60) - .5) * 12; o[0] = k; o[1] = k; o[2] = k * .985; });
  });
  return A;
};

/* =====================================================================
   BUILDING PARTS: walls with openings, rooms with baked light, roofs, plants
   ===================================================================== */
const parts = (Q, A) => {
  const { K, Batch, C, lerp, clamp, sm, frame, fbox, fquad, rnd, R, N, B, box } = Q;
  /* outside wall skin in the plaster texture, dark at the foot, the corners and under the eaves. dado = [height, colour] */
  Q.wall = (F, u0, u1, y0, y1, col, o = {}) => {
    const b = B.wall, k = 2.6, cut = [y0, y0 + .12, y0 + .9]; if (o.dado) cut.push(o.dado[0], o.dado[0]); cut.push(y1 - .45, y1); const ys = cut.filter((v, i) => v >= y0 && v <= y1 && (i === 0 || v >= cut[i - 1])), us = [u0, u0 + min(.4, (u1 - u0) / 3)]; const m = max(1, round((u1 - u0 - .8) / 2.4)); for (let i = 1; i < m; i++) us.push(lerp(u0 + .4, u1 - .4, i / m)); us.push(u1 - min(.4, (u1 - u0) / 3), u1);
    const sv = y => (o.free ? 1 : lerp(.55, 1, sm(y0, y0 + .9, y))) * lerp(1, o.eave || .72, sm(y1 - .45, y1, y)), id = [], n = us.length; let past = false;
    ys.forEach((y, j) => { if (o.dado && j && y === ys[j - 1]) past = true; const c = C(o.dado && !past ? o.dado[1] : col); us.forEach((u, i) => { const p = F.P(u, y, 0), e = (i === 0 && !o.l0) || (i === n - 1 && !o.l1) ? .82 : 1, q = .93 + .14 * N((p[0] + p[2]) / 41 + 3, y / 41 + 3, 20); id.push(b.v(p[0], p[1], p[2], F.nx, 0, F.nz, (p[0] + p[2] + u * .001) / k, y / k, c, sv(y) * e * q)); }); });
    for (let j = 0; j < ys.length - 1; j++) { if (ys[j + 1] - ys[j] < 1e-4) continue; for (let i = 0; i < n - 1; i++) { const a = id[j * n + i]; b.i.push(a, a + 1, a + n + 1, a, a + n + 1, a + n); } }
  };
  /* a run of wall broken by openings: list of {c, w, y0, h} along u */
  Q.wallRun = (F, L, y0, y1, col, holes, o = {}) => {
    let u = 0; for (const h of holes.slice().sort((a, b) => a.c - b.c)) { const a = h.c - h.w / 2, b = h.c + h.w / 2; if (a - u > .02) Q.wall(F, u, a, y0, y1, col, o); if (h.y0 > y0 + .02) Q.wall(F, a, b, y0, h.y0, col, Object.assign({}, o, { dado: null, l0: 1, l1: 1, eave: 1 })); Q.wall(F, a, b, h.y0 + h.h, y1, col, { free: 1, l0: 1, l1: 1 }); u = b; } Q.wall(F, u, L, y0, y1, col, o);
  };
  Q.window = (F, u, y, w, h, o = {}) => {
    fquad(B.prop, F, u, y, .025, w, h, A.win, '#ffffff', [1, 1, .66, .66]); const t = o.trim || '#d9d2c2';
    fbox(B.prop, F, u, y - .1, 0, w + .26, .1, .15, { r: A.white, col: t, under: 1 }); fbox(B.prop, F, u, y + h, 0, w + .16, .08, .08, { r: A.white, col: t, under: 1 }); for (const s of [-1, 1]) fbox(B.prop, F, u + s * (w / 2 + .04), y, 0, .08, h, .07, { r: A.white, col: t });
    if (o.shut) for (const s of [-1, 1]) { const c = F.P(u + s * (w * .76 + .1), 0, .09); B.prop.box(c[0], y, c[2], w * .48, h, .04, { ry: F.ry - s * R(.08, .24), r: A.shut, col: o.shut, ao: .85, under: 1 }); }
    if (o.drip !== 0) fquad(B.decal, F, u, y - 1.1, .008, w + .2, 1, D.drip, '#ffffff');
  };
  Q.door = (F, u, y, w, h, col, trim = '#d9d2c2') => { fquad(B.prop, F, u, y, .03, w, h, A.door, col, [.75, .75, .85, .85]); for (const s of [-1, 1]) fbox(B.prop, F, u + s * (w / 2 + .06), y, 0, .12, h, .09, { r: A.white, col: trim }); fbox(B.prop, F, u, y + h, 0, w + .24, .12, .09, { r: A.white, col: trim, under: 1 }); };
  /* the lining and the leaf of a doorway you can walk through. ang = how far the leaf stands open */
  Q.doorway = (F, u, w, h, th, col, side, ang) => {
    for (const s of [-1, 1]) { const p = F.P(u + s * (w / 2 + .035), 0, -th / 2); B.prop.box(p[0], 0, p[2], .09, h + .05, th + .08, { ry: F.ry, r: A.white, col: '#c9c0ae' }); } const p = F.P(u, 0, -th / 2); B.prop.box(p[0], h, p[2], w + .16, .09, th + .08, { ry: F.ry, r: A.white, col: '#c9c0ae', under: 1 });
    const hx = u + side * w / 2, e = F.P(hx + side * cos(ang) * w / 2, 0, sin(ang) * w / 2 + .05); B.prop.box(e[0], .04, e[2], w - .04, h - .08, .045, { ry: F.ry - side * ang, r: A.door, col, ao: .8, under: 1 });
  };
  /* room lined with unlit, hand-shaded panels, so the sun outside never shows through the walls.
     o: x0 x1 z0 z1 H, side '-x' | '+x' and door [centre z, width, height], wall, dado [h, rect, col], floor, light(x, y, z) */
  Q.room = o => {
    const { x0, x1, z0, z1, H } = o, [dc, dw, dh] = o.door, I = B.inside;
    const lit = Q.lit = (x, y, z) => { const e = min(x - x0, x1 - x, z - z0, z1 - z), ao = .74 + .26 * sm(0, .55, max(0, second(x - x0, x1 - x, z - z0, z1 - z, y, H - y))); return o.light(x, y, z) * ao * (e < -.05 ? 1 : 1); };
    const second = (...a) => { a.sort((p, q) => p - q); return a[1]; };
    const panel = (F, u0, u1, y0, y1, r, col, step = 1) => { const nu = max(1, round((u1 - u0) / step)), nv = max(1, round((y1 - y0) / step)); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = lerp(u0, u1, i / nu), b = lerp(u0, u1, (i + 1) / nu), c = lerp(y0, y1, j / nv), d = lerp(y0, y1, (j + 1) / nv), P = [F.P(a, c, 0), F.P(b, c, 0), F.P(b, d, 0), F.P(a, d, 0)]; I.quad(...P, r, col, P.map(p => lit(...p))); } };
    const S = { '-x': [frame(1, 0, x0, z1), z1 - z0, z1 - dc], '+x': [frame(-1, 0, x1, z0), z1 - z0, dc - z0], '-z': [frame(0, 1, x0, z0), x1 - x0, -9], '+z': [frame(0, -1, x1, z1), x1 - x0, -9] };
    for (const k in S) { const [F, L, u] = S[k], open = k === o.side, runs = open ? [[0, u - dw / 2], [u + dw / 2, L]] : [[0, L]]; for (const [a, b] of runs) { if (b - a < .02) continue; if (o.dado) { panel(F, a, b, 0, o.dado[0], o.dado[1], o.dado[2]); panel(F, a, b, o.dado[0], H, o.wall[0], o.wall[1]); } else panel(F, a, b, 0, H, o.wall[0], o.wall[1]); } if (open) panel(F, u - dw / 2, u + dw / 2, dh, H, o.wall[0], o.wall[1]); }
    const nx = round((x1 - x0) / 1), nz = round((z1 - z0) / 1), ox = o.side === '-x' ? -.24 : 0, oX = o.side === '+x' ? .24 : 0;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = lerp(x0, x1, i / nx), b = lerp(x0, x1, (i + 1) / nx), c = lerp(z0, z1, j / nz), d = lerp(z0, z1, (j + 1) / nz), f = [[a, .012, d], [b, .012, d], [b, .012, c], [a, .012, c]], t = [[a, H, c], [b, H, c], [b, H, d], [a, H, d]]; I.quad(...f, o.floor[0], o.floor[1], f.map(p => lit(...p)), UP); I.quad(...t, o.ceil[0], o.ceil[1], t.map(p => lit(...p) * .8), [0, -1, 0]); }
    const th = [[ox ? x0 + ox : x1, .012, dc + dw / 2], [ox ? x0 : x1 + oX, .012, dc + dw / 2], [ox ? x0 : x1 + oX, .012, dc - dw / 2], [ox ? x0 + ox : x1, .012, dc - dw / 2]]; I.quad(...th, o.floor[0], o.floor[1], th.map(p => o.light(...p)), UP);
    // something solid for the sun's shadow map, so nobody inside is lit through the roof
    const c = Q.caster, w = .1; c.box((x0 + x1) / 2, H + .02, (z0 + z1) / 2, x1 - x0 + .4, .1, z1 - z0 + .4, { under: 1 }); const seg = (a, b, p, q) => c.box((a + b) / 2, 0, (p + q) / 2, max(w, b - a), H, max(w, q - p), {}); seg(x0, x1, z0 - w, z0); seg(x0, x1, z1, z1 + w); const dx = o.side === '-x' ? x0 - w : x1, bx = o.side === '-x' ? x1 : x0 - w; seg(bx, bx + w, z0, z1); seg(dx, dx + w, z0, dc - dw / 2); seg(dx, dx + w, dc + dw / 2, z1);
    // colliders
    const t = .11, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hx = (x1 - x0) / 2, hz = (z1 - z0) / 2; box(cx, z0 - t, hx + .2, t, H); box(cx, z1 + t, hx + .2, t, H); const fx = o.side === '-x' ? x0 - t : x1 + t, kx = o.side === '-x' ? x1 + t : x0 - t; box(kx, cz, t, hz + .2, H);
    const g0 = dc - dw / 2, g1 = dc + dw / 2; box(fx, (z0 - .2 + g0) / 2, t, (g0 - z0 + .2) / 2, H); box(fx, (g1 + z1 + .2) / 2, t, (z1 + .2 - g1) / 2, H); box(fx, dc, .02, dw / 2, H, 0, { ballOnly: true, noCam: true });
  };
  Q.caster = new Batch();
  /* a box, a rod or a quad inside a room: shaded by the room's own light */
  Q.inBox = (x, y, z, w, h, d, o = {}) => { const k = Q.lit(x, y + h / 2, z), c = C(o.col || '#ffffff').clone().multiplyScalar(k * (o.k || 1)); B.inside.box(x, y, z, w, h, d, Object.assign({ under: 1, ao: .72 }, o, { col: c, r: o.r || A.white })); };
  Q.inRod = (a, b, r, col, sides = 6) => { const k = Q.lit((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); B.inside.rod(a, b, r, C(col).clone().multiplyScalar(k), { sides, rect: A.white, cap: 1 }); };
  /* hipped roof with a tiled skin, a fascia and ridge tiles */
  Q.hip = (x0, x1, z0, z1, y, e, pitch, tint) => {
    const a = x0 - e, b = x1 + e, c = z0 - e, d = z1 + e, w = b - a, l = d - c, hs = min(w, l) / 2, H = hs * pitch, ax = w > l, r0 = ax ? [a + hs, y + H, (c + d) / 2] : [(a + b) / 2, y + H, c + hs], r1 = ax ? [b - hs, y + H, (c + d) / 2] : [(a + b) / 2, y + H, d - hs], k = B.roof, cc = C(tint);
    const face = (p, q, s, t) => { const L = hypot(q[0] - p[0], q[2] - p[2]), ux = (q[0] - p[0]) / L, uz = (q[2] - p[2]) / L, sl = hypot(hs, H), n0 = k.p.length / 3, nl = hypot(H, hs), n = [-uz * H / nl, hs / nl, ux * H / nl]; [[p, .72], [q, .72], [s, 1.05], [t, 1.05]].forEach(([v, sh]) => k.v(v[0], v[1], v[2], n[0], n[1], n[2], ((v[0] - p[0]) * ux + (v[2] - p[2]) * uz) / 2, (v[1] - y) / H * sl / 2, cc, sh)); k.i.push(n0, n0 + 1, n0 + 2); if (s !== t) k.i.push(n0, n0 + 2, n0 + 3); };
    const SW = [a, y, d], SE = [b, y, d], NE = [b, y, c], NW = [a, y, c]; if (ax) { face(SW, SE, r1, r0); face(SE, NE, r1, r1); face(NE, NW, r0, r1); face(NW, SW, r0, r0); } else { face(SW, SE, r1, r1); face(SE, NE, r0, r1); face(NE, NW, r0, r0); face(NW, SW, r1, r0); }
    for (const [p, q] of [[SW, ax ? r0 : r1], [SE, r1], [NE, ax ? r1 : r0], [NW, r0], [r0, r1]]) k.rod([p[0], p[1] + .02, p[2]], [q[0], q[1] + .02, q[2]], .1, tint, { sides: 5, rect: [.02, 0, .1, 2] });
    const f = .15; for (const [X, Z, W, L] of [[(a + b) / 2, d, w, .06], [(a + b) / 2, c, w, .06], [a, (c + d) / 2, .06, l], [b, (c + d) / 2, .06, l]]) B.prop.box(X, y - f, Z, W, f, L, { r: A.white, col: '#cfc6b4', ao: .8 }); B.prop.quad([a, y - f, c], [b, y - f, c], [b, y - f, d], [a, y - f, d], A.white, '#8d8578', [.7, .7, .7, .7]);
  };
  /* a plain island house, seen from outside only. faces: which sides get windows */
  Q.house = (x0, x1, z0, z1, y, fl, col, o = {}) => {
    const H = fl * 2.8 + .3, tr = o.trim || '#a7a196', sh = o.shut || '#3f6b52', fr = { S: [frame(0, 1, x0, z1), x1 - x0], N: [frame(0, -1, x1, z0), x1 - x0], E: [frame(1, 0, x1, z1), z1 - z0], W: [frame(-1, 0, x0, z0), z1 - z0] }, y0 = y - (o.deep || 1);
    for (const k in fr) { const [F, L] = fr[k]; Q.wall(F, 0, L, y0, y + H, col, { dado: o.dado ? [y + .9, o.dado] : null }); if (!(o.faces || 'S').includes(k)) continue; const n = max(1, floor(L / 2.9)); for (let j = 0; j < fl; j++) for (let i = 0; i < n; i++) { const u = (i + .5) * L / n; if (j === 0 && i === (n >> 1) && !o.noDoor) Q.door(F, u, y, 1, 2.15, o.door || '#5b3a26', tr); else Q.window(F, u, y + j * 2.8 + .95, 1, 1.25, { trim: tr, shut: sh }); } }
    Q.hip(x0, x1, z0, z1, y + H, .45, .42, o.roof || '#f0d5c6');
  };
  /* a ball that stays where it is */
  Q.ball = (x, y, z, r = .11, col = '#efece2', b = B.prop) => { b.lathe(x, y - r, z, [[.001, 0], [r * .7, r * .3], [r, r], [r * .7, r * 1.7], [.001, r * 2]], 10, col, { rect: A.white, ao: .5 }); for (let i = 0; i < 6; i++) { const a = i * 1.0472 + x * 9, h = i % 2 ? .75 : -.05 + (i % 3) * .2, w = Math.sqrt(1 - h * h), u = [cos(a) * w, h, sin(a) * w], c = [x + u[0] * r * 1.02, y + u[1] * r * 1.02, z + u[2] * r * 1.02], s = r * .33, tx = -sin(a) * s, tz = cos(a) * s, ax = -u[1] * cos(a) * s, ay = w * s, az = -u[1] * sin(a) * s; b.quad([c[0] + tx - ax, c[1] - ay, c[2] + tz - az], [c[0] - tx - ax, c[1] - ay, c[2] - tz - az], [c[0] - tx * .8 + ax, c[1] + ay, c[2] - tz * .8 + az], [c[0] + tx * .8 + ax, c[1] + ay, c[2] + tz * .8 + az], A.white, '#2b2f31'); } };
  Q.cone = (x, z, y = 0, col = '#d8622c') => { B.prop.box(x, y, z, .32, .025, .32, { r: A.white, col, ry: x * 3 }); B.prop.lathe(x, y + .02, z, [[.125, 0], [.085, .15], [.06, .26], [.03, .38], [.001, .385]], 10, col, { rect: A.white, ao: .75 }); if (!y) Q.blob(x, z, .3, .3); };
  Q.bench = (x, z, ry, L, col, back) => { const c = cos(ry), s = sin(ry), y = Q.height(x, z); for (let i = 0; i < 3; i++) { const d = -.15 + i * .15; B.prop.box(x + d * s, y + .43, z + d * c, L, .045, .13, { ry, r: A.wood, col, under: 1 }); } if (back) for (let i = 0; i < 2; i++) B.prop.box(x - .28 * s, y + .62 + i * .17, z - .28 * c, L, .13, .035, { ry, r: A.wood, col, under: 1 }); const n = max(2, round(L / 1.4)); for (let i = 0; i < n; i++) { const e = lerp(-L / 2 + .25, L / 2 - .25, i / (n - 1)); B.prop.box(x + e * c, y, z - e * s, .08, .43, .4, { ry, r: A.wood, col: '#6f5b45' }); if (back) B.prop.box(x + e * c - .25 * s, y + .4, z - e * s - .25 * c, .06, .54, .05, { ry, r: A.wood, col: '#6f5b45' }); } Q.blob(x, z, L * .62, .5, ry); box(x, z, L / 2, .26, .47, ry, { noCam: true }); };
  Q.cornerFlag = (x, z, col) => { B.prop.rod([x, 0, z], [x, 1.5, z], .02, '#e9e2cc', { sides: 6, cap: 1, rect: A.wood }); Q.cloth.patch(4, 2, (u, v, o) => { o[0] = x + .02 + u * .4; o[1] = 1.47 - v * .3 * (1 - u * .35) - u * .05; o[2] = z; o[3] = -u * .55; o[4] = lerp(A.cloth[0], A.cloth[2], u); o[5] = lerp(A.cloth[3], A.cloth[1], v); }, col); Q.post(x, z, .04, 1.5); Q.blob(x, z, .15, .15); };
  /* a banana plant about 3.4 m tall: sheathed stem, arching torn leaves, a few dead ones hanging */
  Q.banana = leaves => {
    const st = new Batch(), b = new Batch(), h = 1.9; st.rod([0, -.3, 0], [.05, h, .03], .15, '#8e8a54', { sides: 6, r1: .085, ao: .5, rect: A.wood });
    const strip = (a, el, L, wd, col, droop, seg) => { const ca = cos(a), sa = sin(a); let r = .06, y = h - .1, e = el; const pts = []; for (let i = 0; i <= seg; i++) { pts.push([r, y, e]); r += cos(e) * L / seg; y += sin(e) * L / seg; e -= droop / seg * (1 + i * .5); }
      const base = b.p.length / 3, cc = C(col); pts.forEach(([q, yy, ee], i) => { const t = i / seg, w = wd * (i === 0 ? .6 : 1), fold = .16 * wd; for (const s of [-1, 0, 1]) { const up = s ? fold : 0; b.v(ca * q - sa * w * s - ca * sin(ee) * up, yy + cos(ee) * up, sa * q + ca * w * s - sa * sin(ee) * up, -ca * sin(ee) - sa * -s * .35, cos(ee), -sa * sin(ee) + ca * -s * .35, .5 + s * .5, t, cc, lerp(.62, 1.12, t)); } });
      for (let i = 0; i < seg; i++) for (let s = 0; s < 2; s++) { const k = base + i * 3 + s; b.i.push(k, k + 1, k + 4, k, k + 4, k + 3); } };
    for (let i = 0; i < leaves; i++) { const a = i * 2.4 + R(-.2, .2), t = i / leaves; strip(a, lerp(1.35, .62, t) + R(-.1, .1), R(1.9, 2.5), .31, pick(rnd, ['#ffffff', '#f0f4c8', '#dff0b8', '#eef6d4']), R(1.5, 2.1), leaves > 6 ? 5 : 3); }
    if (leaves > 6) for (let i = 0; i < 3; i++) strip(i * 2.1 + 1, -.9, 1.3, .16, '#a8783c', .9, 2);
    return [b.geometry(), st.geometry()];
  };
  /* grass and weeds: crossed cards, both windings, lit from above */
  Q.tuft = () => { const b = new Batch(); for (let i = 0; i < 3; i++) { const a = i * 1.047 + .3, c = cos(a) * .5, s = sin(a) * .5, P = [[-c, -.04, -s], [c, -.04, s], [c, .92, s], [-c, .92, -s]], r = K.FOL.grass[0], sh = [.5, .5, 1.05, 1.05]; b.quad(...P, r, '#ffffff', sh, UP).quad(P[1], P[0], P[3], P[2], [r[2], r[1], r[0], r[3]], '#ffffff', sh, UP); } return b.geometry(); };
  Q.rock = () => { const b = new Batch(); b.lobe(rnd, 0, .28, 0, .55, .42, .45, [0, 0, 1, 1], '#ffffff', 7, 3); return b.geometry(); };
  Q.bush = (x, y, z, rx, ry, rz, rects, ca, cb, n) => { B.leaf.lobe(rnd, x, y, z, rx * .78, ry * .74, rz * .78, K.FOL.dense, ca, 8, 4); B.leaf.leaves(rnd, x, y, z, rx, ry, rz, n, min(rx, rz) * .8, rects, ca, cb, { lo: -.6, dark: .5 }); };
  /* adds every batch as one mesh, then the nets, cloth and moving things */
  Q.finish = o => {
    for (const k in B) { if (!B[k].i.length) continue; const m = B[k].mesh(Q.M[k], k, !/shade|decal|inside|puddle|glass|lamp/.test(k)); if (k === 'prop') m.castShadow = true; if (/shade|decal/.test(k)) m.renderOrder = 1; if (k === 'puddle') m.renderOrder = 2; Q.group.add(m); }
    if (Q.caster.i.length) { const m = Q.caster.mesh(new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), 'caster'); m.castShadow = true; m.renderOrder = -5; Q.group.add(m); }
    const net = Q.net.mesh(wind(new THREE.MeshBasicMaterial({ color: o.netCol, alphaMap: netTex(), transparent: true, opacity: .8, depthWrite: false, side: THREE.DoubleSide }), Q.U, WIND), 'net'); net.renderOrder = 2; Q.group.add(net);
    const cl = Q.cloth.mesh(wind(K.lam({ map: A.map, side: THREE.DoubleSide }), Q.U, WIND), 'cloth'); cl.castShadow = true; cl.receiveShadow = true; Q.group.add(cl);
  };
};
/* what both grounds share at run time */
const run = (Q, o) => {
  const { U, group, K } = Q; let hit = 9, amp = 0;
  const w = {
    group, height: Q.height, colliders: Q.colliders, goals: Q.goals,
    netHit(i, y, z, lx) { const g = Q.goals[i]; if (!g) return; U.uH.value.set(g.x + sign(g.x) * g.d * .8, max(.3, y || 1), z || 0, 0); hit = 0; amp = .55; },
    /* fewer plants, stones and motes on weak devices */
    setDetail(l) { const k = l === 'low' ? .4 : l === 'medium' ? .75 : 1; for (const m of o.thin) { m.userData.full = m.userData.full || m.count; m.count = floor(m.userData.full * k); } for (const m of o.motes) m.visible = l !== 'low'; },
    update(dt, t) {
      if (hit < 2) { hit += dt; U.uH.value.w = hit < 2 ? amp * exp(-hit * 3.4) * cos(hit * 11) : 0; }
      if (G.reduced) return;
      U.uT.value = t; for (const f of o.life) f(t, dt);
    },
    dispose() { K.dispose(group); }
  };
  return Object.assign(w, o.world);
};

/* =====================================================================
   ANDORINHA, 1992-95
   ===================================================================== */
const andorinha = () => {
  const Q = kit(1992, 'pitch-andorinha'), { K, Batch, C, lerp, clamp, sm, frame, fbox, fquad, rnd, R, N, group, B, M, box, post, blob } = Q;
  const A = atlas(K, rnd, N, false); parts(Q, A);
  const sky = { top: '#4f7fb4', horizon: '#f0d2a6', bottom: '#dcbf9c', glow: '#ffb862', glowDir: [-.74, .2, .46], stars: 0, moon: false, clouds: .32 };
  const light = { sun: 1.75, sunColor: '#ffcf96', sunDir: [-.74, .42, .5], hemi: .82, hemiSky: '#bccbe2', hemiGround: '#9a7a5a', exposure: 1.0, fog: '#dcc0a0', fogDensity: .00135 };
  const SD = [.74 / .42, -.5 / .42]; // where a shadow falls, per metre of height

  /* ---------- the ground you walk on: a level cut into the hill, and a ramp down from the road ---------- */
  const X0 = -36.6, X1 = 47, Z0 = -23, Z1 = 23.4, RZ = -18.55, UPH = 2.4;
  const rampY = x => UPH * (.35 * K.lin(35, 45.5, x) + .65 * sm(35, 45.5, x));
  const height = Q.height = (x, z) => x > 35 && z < RZ ? rampY(x) : 0;

  /* ---------- materials ---------- */
  const dec = decalTex(K, rnd, N), pud = puddleTex(K, rnd, N), [leafMap, leafAlpha] = leafTex(K, rnd, N), roofT = K.tiles(rnd), stone = basaltTex(K, rnd, N), scrub = scrubTex(K, rnd, N);
  Q.M = Object.assign(M, {
    dirt: macro(K.lam({ map: dirtTex(K, rnd, N) }), .27, .55), wall: K.lam({ map: K.plaster(rnd) }), stone: K.lam({ map: stone }), prop: K.lam({ map: A.map }), roof: K.lam({ map: roofT }), tin: K.lam({ map: tinTex(K, rnd, N) }),
    leaf: K.foliage(rnd), shade: K.shadow(), decal: K.lam({ map: dec, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    inside: new THREE.MeshBasicMaterial({ map: A.map, vertexColors: true }), beam: new THREE.MeshBasicMaterial({ map: dec, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
    puddle: water(Q.U, sky, light, { map: pud, deep: '#6b4c33', chop: .05 })
  });
  Q.batch('dirt', 'wall', 'stone', 'prop', 'roof', 'tin', 'leaf', 'shade', 'decal', 'inside', 'beam', 'puddle');
  const mark = (r, x, z, rx, rz, ry = 0, col = '#ffffff', s = 1, y = .008) => { const c = cos(ry), q = sin(ry), P = (a, d) => { const X = x + a * c + d * q, Z = z - a * q + d * c; return [X, height(X, Z) + y, Z]; }; B.decal.quad(P(-rx, rz), P(rx, rz), P(rx, -rz), P(-rx, -rz), r, col, [s, s, s, s], UP); };

  /* ---------- dirt: pale where feet have packed it, dark where water stands, weeds at the edges ---------- */
  const puddles = [[-26.6, 2.6, 1.9, 1.15, .4], [-19, -13.4, 2.4, 1.2, -.3], [14, 15.6, 2.1, .95, .15], [27.4, -1.7, 1.6, 1.05, .9], [33.6, 10.5, 1.7, 1.2, -.5], [4.5, -8.4, 1.3, .8, .5], [36.4, -4.2, 1.5, .8, 1.3]];
  const tc = new THREE.Color(), base = C('#ffffff'), pale = C('#ffeccb'), damp = C('#8f7058'), weed = C('#9d9c5e'), red = C('#efd0b4');
  const tint = (x, z) => {
    const n = N.fbm(x / 60 + 5, z / 60 + 5, 9, 4), m = N(x / 64 + 3, z / 64 + 3, 34), ax = abs(x), az = abs(z), wear = max(sm(6.5, 1, hypot((ax - 28.5) * .9, z)), .8 * sm(9, 1.5, hypot(x, z * 1.2)), .5 * sm(5, 1, abs(z)) * sm(32, 20, ax));
    tc.copy(base).lerp(red, sm(.5, .72, n) * .75).lerp(pale, clamp(wear * (.5 + m * .7), 0, 1)); let d = 0; for (const p of puddles) d = max(d, sm(2.5, .8, hypot((x - p[0]) / p[2], (z - p[1]) / p[3]))); tc.lerp(damp, d * .75);
    const e = max(sm(20.4, 22.8, z), sm(-21, -22.8, z), sm(-33.6, -36, x)) * (x > 34 && z < 21 ? .25 : 1); return tc.lerp(weed, clamp(e * (.35 + m), 0, .85));
  };
  const tone = (x, z) => .95 + (N.fbm(x / 90 + 4, z / 90 + 4, 20, 3) - .5) * .5 - .16 * sm(.5, .72, N.fbm(x / 60 + 9, z / 60 + 2, 14, 3));
  B.dirt.field(-37.4, X1 + .2, RZ, 24, 94, 47, height, 3.2, tint, tone); B.dirt.field(-37.4, 35, Z0 - .2, RZ, 80, 5, height, 3.2, tint, tone); B.dirt.field(35, 53, Z0 - .2, RZ, 24, 4, rampOnly, 3.2, tint, tone);
  function rampOnly(x) { return rampY(x); }

  /* faint chalk, rubbed out where the play is */
  const LW = .13, ln = (x0, z0, x1, z1, w = LW) => { const L = hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / L * w / 2, nz = (x1 - x0) / L * w / 2, n = max(1, round(L / 2.2)); for (let i = 0; i < n; i++) { const P = (t, s) => [lerp(x0, x1, t) + nx * s, .01, lerp(z0, z1, t) + nz * s], a = i / n, b = (i + 1) / n, u = rnd() * .8, q = u + L / n / 12, x = lerp(x0, x1, (a + b) / 2), z = lerp(z0, z1, (a + b) / 2), f = 1 - .3 * N(x / 40 + 2, z / 40 + 2, 20); B.decal.quad(P(a, 1), P(b, 1), P(b, -1), P(a, -1), [u, D.chalk[1], q, D.chalk[3]], '#ffffff', [f, f, f, f], UP); } };
  const arc = (x, z, r, a, b, n) => { for (let i = 0; i < n; i++) { const p = lerp(a, b, i / n), q = lerp(a, b, (i + 1) / n); ln(x + cos(p) * r, z + sin(p) * r, x + cos(q) * r, z + sin(q) * r); } };
  const rect = (x0, x1, z0, z1) => { ln(x0, z0, x1, z0); ln(x1, z0, x1, z1); ln(x1, z1, x0, z1); ln(x0, z1, x0, z0); };
  rect(-30, 30, -19, 19); ln(0, -19, 0, 19); arc(0, 0, 5, 0, PI * 2, 26);
  for (const s of [-1, 1]) { ln(s * 30, -10.5, s * 20, -10.5); ln(s * 20, -10.5, s * 20, 10.5); ln(s * 20, 10.5, s * 30, 10.5); ln(s * 30, -5, s * 26, -5); ln(s * 26, -5, s * 26, 5); ln(s * 26, 5, s * 30, 5); mark(D.chalk, s * 22, 0, .13, .13); }
  for (const p of puddles) { const c = cos(p[4]), q = sin(p[4]), P = (a, d) => [p[0] + a * c + d * q, .012, p[1] - a * q + d * c]; B.puddle.quad(P(-p[2], p[3]), P(p[2], p[3]), P(p[2], -p[3]), P(-p[2], -p[3]), [0, 0, 1, 1], '#ffffff', null, UP); }
  for (let i = 0; i < 74; i++) { const e = i % 5, x = e < 2 ? (e ? 1 : -1) * R(21, 30) : R(-26, 26), z = e < 2 ? R(-6, 6) : R(-15, 15); mark(D.studs, x, z, 1.05, 1.05, R(0, 6), '#ffffff', 1, .006); }
  for (let i = 0; i < 22; i++) mark(D.skid, R(-27, 27), R(-14, 14), R(.5, 1.1), R(.2, .4), R(0, 6)); for (let i = 0; i < 26; i++) mark(D.stain, R(-34, 44), R(-20, 21), R(.8, 2.6), R(.6, 1.7), R(0, 6), '#ffffff', 1, .004);
  for (let i = 0; i < 30; i++) { const s = i % 3; mark(D.clover, s === 0 ? R(-35, 34) : s === 1 ? R(-36, -33) : R(-34, 34), s === 0 ? R(20.4, 23) : s === 1 ? R(-20, 22) : R(-22.6, -20.8), R(.9, 1.9), R(.5, 1.1), R(0, 6), '#e8e4b8', 1, .005); }
  for (const [x, z] of [[41.5, 16.5], [43, 19], [39.5, 18.5], [-33.6, 3], [-34, 8], [-20, 22.4], [2, 22.6], [18, -22], [-14, -22.2], [34, -22]]) mark(D.litter, x, z, 1.3, 1.1, R(0, 6));
  for (const [x, z, a, b, r] of [[-31.4, 1.6, 6, 4, .5], [-28.2, -1.4, 4.4, 3.4, -.4], [-33.6, 4.6, 4, 3, .9]]) mark(D.dapple, x, z, a, b, r, '#ffffff', 1, .007); // the tree behind the fence, on the goal mouth

  /* ---------- goals: old tube, chipped paint ---------- */
  Q.goal(B.prop, 30, 0, PI / 2, 5.5, 2.1, 1.5, .055, { rect: A.chip, back: '#9a7f68', sag: .12 }); Q.goal(B.prop, -30, 0, -PI / 2, 5.5, 2.1, 1.5, .055, { rect: A.chip, back: '#9a7f68', sag: .12 });
  for (const s of [-1, 1]) { for (const e of [-2.8, 2.8]) for (const [a, h] of [[.55, 1.5]]) mark(D.dapple, s * 30 + SD[0] * a, e + SD[1] * a, 1.7, .06, atan2(-SD[1], SD[0]), '#ffffff', .8, .006); for (const q of [-19, 19]) Q.cornerFlag(s * 30, q, '#b8392e'); }

  /* ---------- the retaining wall of volcanic stone, and the ramp ---------- */
  const topY = x => 3.3 + .22 * (N(x / 64 + 1, .3, 22) - .5) + 2.3 * sm(33, 46, x);
  for (let i = 0; i < 46; i++) { const a = -40 + i * 2.1, b = a + 2.1, g = x => (x > 35 ? rampY(x) : 0) - .15, s = R(.88, 1.1), P = (x, y, z) => [x, y, z]; B.stone.quad(P(a, g(a), -22.92), P(b, g(b), -22.92), P(b, g(b) + 1, -22.98), P(a, g(a) + 1, -22.98), [a / 2.4, 0, b / 2.4, .42], '#ffffff', [.5 * s, .5 * s, s, s]); B.stone.quad(P(a, g(a) + 1, -22.98), P(b, g(b) + 1, -22.98), P(b, topY(b), -23.2), P(a, topY(a), -23.2), [a / 2.4, .42, b / 2.4, 1.4], '#ffffff', [s, s, s, s]);
    if (a > -38) { const m = (a + b) / 2, y = topY(m); for (let k = 0; k < 3; k++) B.stone.box(a + .35 + k * .7, y - .06, -23.32 + R(-.05, .05), R(.5, .72), R(.16, .3), R(.42, .56), { col: '#cfc8c2', k: 1.7, ry: R(-.08, .08) }); } }
  for (let i = 0; i < 15; i++) { const a = 24 - i * 3.2, b = a - 3.2, t = z => max(.25, lerp(3.2, -1.2, (z + 23) / 46.9) + .3), s = R(.86, 1.08); if (a > 14) continue; B.stone.quad([-37.3, -.2, a], [-37.3, -.2, b], [-37.4, t(b), b], [-37.4, t(a), a], [-a / 2.4, 0, -b / 2.4, 1.3], '#f0eae4', [.5 * s, .5 * s, s, s]); B.stone.box(-37.6, t((a + b) / 2) - .06, (a + b) / 2, .5, .2, 3.2, { k: 1.7, col: '#cfc8c2' }); }
  Q.foot(-37, Z0 + .1, 35, Z0 + .1, 0, 1, 1.1); Q.foot(35, Z0 + .1, 46, Z0 + .1, 0, 1, .7);
  for (const x of [-26.4, -9.8, 11.6, 25.2]) { B.prop.rod([x, 1.1, -23.1], [x, 1.04, -22.72], .06, '#8a8378', { sides: 8, rect: A.conc }); fquad(B.decal, frame(0, 1, x, -22.94), 0, .02, .03, .8, 1.05, D.drip, '#ffffff'); mark(D.stain, x, -22.1, .9, .9, 0, '#ffffff', 1, .01); }
  for (let i = 0; i < 9; i++) { const a = 35.2 + i * 1.32, b = a + 1.36, y = rampY((a + b) / 2) + .82; B.stone.box((a + b) / 2, -.1, RZ, 1.36, y + .1, .34, { k: 2.4, ao: .6, col: '#f0ece6' }); B.stone.box((a + b) / 2, y, RZ, 1.4, .12, .46, { k: 1.7, col: '#d8d2cb', under: 1 }); box((a + b) / 2, RZ, .7, .18, y + .1, 0, { noCam: y < 1.8 }); } Q.foot(35.2, RZ + .18, 47, RZ + .18, 0, 1, .9);
  { // gate at the top of the ramp: two pillars, an iron-framed wooden gate standing half open
    const x = 46.3, y = UPH; for (const z of [-22.6, -18.9]) { B.wall.box(x, y - .3, z, .55, 2.6, .55, { k: 2.6, col: '#efe6d4', ao: .6 }); B.stone.box(x, y + 2.3, z, .72, .14, .72, { k: 1.7, col: '#cfc8c2', under: 1 }); blob(x, z, .7, .7); box(x, z, .3, .3, 2.6); }
    for (const [z, ry] of [[-21.55, .5], [-19.95, -.35]]) { B.prop.box(x + .25, y + .1, z, .05, 1.55, 1.55, { ry, r: A.door, col: '#5f8a72', under: 1 }); } box(x + .3, -20.75, .12, 1.9, 1.9); }

  /* ---------- the chicken-wire fence: leaning posts, wire that sags between them ---------- */
  const fence = new Batch(), wires = new Cloth();
  const wire = (x0, z0, x1, z1, h, step, kn) => {
    const L = hypot(x1 - x0, z1 - z0), n = round(L / step), px = [], ux = (x1 - x0) / L, uz = (z1 - z0) / L; for (let i = 0; i <= n; i++) px.push([lerp(x0, x1, i / n), lerp(z0, z1, i / n), R(-.12, .12), R(-.09, .14), h * R(.95, 1.05)]);
    px.forEach(([x, z, a, b, q], i) => { const wd = i % 3 !== 1; B.prop.rod([x, -.2, z], [x + a * -uz + b * ux * .4, q + .08, z + a * ux + b * uz * .4], wd ? .05 : .03, wd ? '#a08c74' : '#8d6a50', { sides: 6, cap: 1, r1: wd ? .042 : .03, rect: wd ? A.wood : A.rust, ao: .6 }); blob(x, z, .22, .22); });
    for (let i = 0; i < n; i++) { const p = px[i], q = px[i + 1], sg = R(.07, .24), bu = R(-.16, .16), lift = rnd() < .25 ? R(.1, .3) : 0; wires.patch(6, 4, (u, v, o) => { const s = sin(PI * u), H = lerp(p[4], q[4], u) - sg * 4 * u * (1 - u), y = lerp(-.04 + lift * s, H, 1 - v), t = y / h, off = lerp(p[2], q[2], u) * t + bu * s * sin(PI * v) + .05 * sin(u * 9 + i); o[0] = lerp(p[0], q[0], u) - uz * off; o[1] = y; o[2] = lerp(p[1], q[1], u) + ux * off; o[3] = .16 * s * sin(PI * v); o[4] = (i + u) * step / .15; o[5] = y / .18; o[6] = 1; });
      for (const e of [0, 1]) { let a = null; for (let k = 0; k <= 5; k++) { const u = k / 5, H = (e ? .52 : 1) * (lerp(p[4], q[4], u) - sg * 4 * u * (1 - u)), t = H / h, off = lerp(p[2], q[2], u) * t + (e ? bu * sin(PI * u) : 0), c = [lerp(p[0], q[0], u) - uz * off, H, lerp(p[1], q[1], u) + ux * off]; if (a) B.prop.rod(a, c, .008, '#8b7c6c', { sides: 3, rect: A.rust }); a = c; } } }
    box((x0 + x1) / 2, (z0 + z1) / 2, abs(ux) * L / 2 + .06, abs(uz) * L / 2 + .06, kn || h, 0, { noCam: true, soft: true });
  };
  wire(X0, Z1, 38.4, Z1, 1.95, 2.5, 2.4); wire(41.6, Z1, X1, Z1, 1.95, 2.7, 2.4); wire(X0, -22.6, X0, Z1, 3.3, 2.9);
  for (let i = 0; i < 40; i++) { const x = -36 + i * 1.9; if (abs(x - 40) > 1.8 && x < 38) B.stone.box(x, -.08, Z1 + R(-.05, .1), R(1.2, 1.9), R(.16, .34), R(.26, .4), { k: 1.7, col: '#d2cbc4', ry: R(-.07, .07), ao: .6 }); }
  Q.foot(X0, Z1 - .15, 38, Z1 - .15, 0, -1, .6); Q.foot(X0 + .1, -22, X0 + .1, 23, 1, 0, .6);
  for (let i = 0; i <= 16; i++) { const z = Z1 - i * 46 / 16, n = 3, l = 3.3; for (let k = 0; k < n; k++) { const P = (t, s) => [X0 + .1 + SD[0] * l * t - s * .035, .01, z + SD[1] * l * t - s * .05], a = k / n, b = (k + 1) / n; if (P(b, 0)[2] < -22.6) break; B.decal.quad(P(b, 1), P(b, -1), P(a, -1), P(a, 1), D.dark, '#ffffff', null, UP); } } // long evening shadows of the posts
  { // the way out: a low wooden gate and steps down to the town
    for (const x of [38.5, 41.5]) { B.wall.box(x, -.2, Z1, .4, 1.75, .4, { k: 2.6, col: '#efe6d4', ao: .55 }); blob(x, Z1 - .05, .5, .5); box(x, Z1, .22, .22, 1.7); } B.prop.box(39.55, .1, Z1 + .5, 1.3, 1.05, .05, { ry: -.75, r: A.door, col: '#5f8a72', under: 1 }); box(40, Z1 + .25, 1.4, .1, 1.6, 0, { noCam: true });
    for (let i = 0; i < 9; i++) B.stone.box(40, -.35 - i * .24, Z1 + .5 + i * .42, 2.8, .24, .46, { k: 2.4, col: '#e2dcd4', ao: .7 }); }

  /* ---------- changing block: painted concrete, blue to the shoulder, white above ---------- */
  const lampLight = (dx, dz, bx, bz, amb, day, bulb) => (x, y, z) => { const d = hypot(x - dx, z - dz, (y - .9) * .6), b = hypot(x - bx, z - bz, y - 2.6); return amb + day * exp(-d / 2.1) + bulb / (1 + b * b * .55); };
  const BLUE = '#5f93ad', shedC = '#8fa08a', TRIM = '#d9d0bd';
  {
    const x0 = 38, x1 = 44.4, z0 = -16.8, z1 = -7.4, H = 3.15, F = frame(-1, 0, x0, z0), da = { dado: [1.25, BLUE] };
    Q.wallRun(F, z1 - z0, 0, H, '#f6eedd', [{ c: 4.4, w: 1.5, y0: 0, h: 2.4 }], da); Q.wall(frame(0, 1, x0, z1), 0, x1 - x0, 0, H, '#efe5d2', da); Q.wall(frame(0, -1, x1, z0), 0, x1 - x0, 0, H, '#e6dcca', da); Q.wall(frame(1, 0, x1, z1), 0, z1 - z0, 0, H, '#e2d8c6', da);
    B.wall.box((x0 + x1) / 2 - .15, H, (z0 + z1) / 2, x1 - x0 + .9, .2, z1 - z0 + .5, { k: 2.6, col: '#cfc5b4', under: 1, ao: .8 }); for (const u of [1.6, 7]) fquad(B.decal, F, u, 1.95, .01, 1.7, 1.2, D.drip, '#ffffff'); fquad(B.decal, F, 2.6, .05, .012, 1.4, 1.3, D.crack, '#ffffff', [.6, .6, .6, .6]); fquad(B.decal, F, 6.1, .02, .011, 2, .6, D.stain, '#ffffff');
    Q.doorway(F, 4.4, 1.5, 2.4, .22, '#4d7d95', 1, 1.9); Q.door(F, 8.6, .06, .86, 2.05, '#4d7d95', TRIM); for (const u of [1.3, 2.4]) { fquad(B.prop, F, u, 2.25, .02, .72, .5, A.win, '#ffffff'); fbox(B.prop, F, u, 2.18, 0, .9, .07, .1, { r: A.white, col: TRIM, under: 1 }); }
    fbox(B.prop, F, 6.95, 1.02, 0, 1.36, 1.12, .05, { r: A.wood, col: '#7c6248', under: 1 }); fquad(B.prop, F, 6.95, 1.07, .056, 1.26, 1.02, A.board, '#ffffff'); // team board
    { const s = F.P(4.5, 0, .3); for (const u of [2.7, 6.3]) { const p = F.P(u, H + .2, .22); B.prop.rod(p, [p[0], H + 1.5, p[2]], .035, '#7f6a52', { sides: 5, rect: A.wood }); } const S = frame(-1, 0, s[0] + .05, z0); fbox(B.prop, S, 4.5, H + .28, -.04, 4.2, 1.35, .05, { r: A.wood, col: '#a58d6c', under: 1, skip: '' }); fquad(B.prop, S, 4.5, H + .3, .016, 4.12, 1.31, A.sign, '#ffffff'); } // the painted sign on the roof edge
    B.prop.lathe(43, H + .2, -9, [[.55, 0], [.62, .1], [.62, 1], [.5, 1.08], [.001, 1.12]], 14, '#8fa3ab', { rect: A.white, ao: .6 }); // water tank
    Q.foot(x0 - .02, z0, x0 - .02, z1, -1, 0, 1); Q.foot(x0, z1 + .02, x1, z1 + .02, 0, 1, .9); box((x0 + x1) / 2, -8.85, (x1 - x0) / 2, 1.45, H); 
    const st = F.P(8.6, 0, .3); B.wall.box(st[0], 0, st[2], .5, .06, 1.1, { k: 2, col: '#cfc5b4', ry: 0 });
    Q.room({ x0: 38.22, x1: 44.2, z0: -16.6, z1: -10.4, H: 3.1, side: '-x', door: [-12.4, 1.5, 2.4], wall: [A.plast, '#f3ecdc'], dado: [1.25, A.plast, '#76a6bd'], floor: [A.conc, '#d8d0c4'], ceil: [A.plast, '#d9d3c6'], light: lampLight(38.2, -12.4, 41.2, -13.6, .3, .85, .55) });
    const I = (...a) => Q.inBox(...a), wood = { r: A.wood, col: '#b08f68' }; // benches, pegs, clothes, bags
    I(41.2, .44, -16.32, 5.6, .06, .42, wood); I(43.95, .44, -13.5, .42, .06, 5, wood); I(41.2, .44, -10.64, 5.6, .06, .36, wood); for (const x of [38.9, 40.8, 42.6, 43.8]) { I(x, 0, -16.32, .07, .44, .36, { col: '#77624c' }); I(x, 0, -10.64, .07, .44, .3, { col: '#77624c' }); } for (const z of [-15, -13, -11.4]) I(43.95, 0, z, .36, .44, .07, { col: '#77624c' });
    I(41.2, 1.62, -16.57, 5.6, .1, .04, wood); I(44.17, 1.62, -13.5, .04, .1, 5, wood); for (let i = 0; i < 9; i++) Q.inRod([38.9 + i * .58, 1.66, -16.55], [38.9 + i * .58, 1.7, -16.44], .012, '#4a4640', 4);
    Q.inside = new Cloth(); const n = frame(0, 1, 38.22, -16.6), e = frame(-1, 0, 44.2, -16.6), cc = ['#a8483c', '#d9d4c4', '#5a7890', '#c9a75c', '#7d8f6c', '#e6e0d0']; for (const [i, u] of [[0, .68], [1, 1.84], [2, 3], [3, 4.16], [4, 4.74]]) Q.shirt(Q.inside, n, u, 1.68, .14, cc[i], cc[i], .82, 0, A.cloth, Q.lit); for (const [i, u] of [[5, 1.6], [0, 3.1], [2, 4.4]]) Q.shirt(Q.inside, e, u, 1.68, .14, cc[i], cc[i], .82, 0, A.cloth, Q.lit);
    for (const [x, z, w, c, ry] of [[39.6, -16.3, .5, '#6d4a34', .1], [42.9, -16.25, .46, '#3f5468', -.2], [43.95, -12.1, .4, '#7c3c34', 1.4], [40.2, -10.7, .44, '#51614a', .1]]) { I(x, .5, z, w, .26, .26, { col: c, ry }); I(x, .74, z, w * .5, .05, .05, { col: '#d8cfb8', ry }); } for (let i = 0; i < 9; i++) { const x = 39 + (i >> 1) * .95 + (i & 1) * .14; I(x, .02, i < 6 ? -16.05 : -10.95, .09, .08, .24, { col: i % 3 ? '#2d2724' : '#e6e0d2' }); }
    Q.inRod([41.2, 3.1, -13.6], [41.2, 2.72, -13.6], .008, '#3a3632', 3); Q.ballLamp = [41.2, 2.66, -13.6]; B.beam.lathe(41.2, 2.6, -13.6, [[.001, 0], [.05, .05], [.03, .12]], 8, '#ffe0a0', { rect: [.86, .3, .87, .31], ao: 1 });
    { const d = -12.4, X = 38.24, w = .72, hh = 2.35; B.beam.quad([X, .02, d + w], [X + hh * SD[0], .02, d + w + hh * SD[1]], [X + hh * SD[0], .02, d - w + hh * SD[1]], [X, .02, d - w], [D.sunbeam[0], D.sunbeam[1], D.sunbeam[2], D.sunbeam[3]], '#c08a50', null, UP); }
  }

  /* ---------- the kit shed: planks, a tin roof, and the shirts his father looked after ---------- */
  const plank = (F, u0, u1, y0, y1, col) => { const nu = max(1, round((u1 - u0) / 1.3)), nv = max(1, round((y1 - y0) / 1.1)); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = lerp(u0, u1, i / nu), b = lerp(u0, u1, (i + 1) / nu), c = lerp(y0, y1, j / nv), d = lerp(y0, y1, (j + 1) / nv), s = R(.86, 1.08), lo = c < .2 ? .55 : 1, hi = d > 2.9 ? .7 : 1; B.prop.quad(F.P(a, c, 0), F.P(b, c, 0), F.P(b, d, 0), F.P(a, d, 0), A.wood, col, [s * lo, s * lo, s * hi, s * hi]); } };
  const shed = { x0: 39.2, x1: 45.2, z0: -1, z1: 5, d: 2.7 };
  {
    const { x0, x1, z0, z1, d } = shed, F = frame(-1, 0, x0, z0), H = 3.3, u = d - z0;
    plank(F, 0, u - .75, 0, H, shedC); plank(F, u + .75, z1 - z0, 0, H, shedC); plank(F, u - .75, u + .75, 2.35, H, shedC); plank(frame(0, 1, x0, z1), 0, x1 - x0, 0, H, shedC); plank(frame(0, -1, x1, z0), 0, x1 - x0, 0, H, shedC); plank(frame(1, 0, x1, z1), 0, z1 - z0, 0, H, shedC);
    for (const [x, z] of [[x0, z0], [x0, z1], [x1, z0], [x1, z1]]) B.prop.box(x, 0, z, .14, H, .14, { r: A.wood, col: '#7d8a76' });
    const fy = 3.62, by = 3.3, a = x0 - .75, b = x1 + .35, c = z0 - .45, e = z1 + .45, Lx = (b - a) / 1.2, Lz = (e - c) / 1.2; B.tin.quad([a, fy, c], [a, fy, e], [b, by, e], [b, by, c], [0, 0, Lz, Lx], '#ffffff', [.9, .9, 1.05, 1.05]); B.tin.quad([a, fy - .03, e], [a, fy - .03, c], [b, by - .03, c], [b, by - .03, e], [0, 0, Lz, Lx], '#8f8a84', [.6, .6, .6, .6]); for (const z of [z0 - .2, 2, z1 + .2]) B.prop.rod([a + .05, fy - .1, z], [x1, by - .08, z], .045, '#8a7258', { sides: 4, rect: A.wood }); B.prop.box(a + .02, fy - .1, (c + e) / 2, .03, .12, e - c, { r: A.wood, col: '#8a7258', under: 1 });
    for (const [x, z, s] of [[40.4, .4, .3], [42.6, 3.4, .36], [44.2, .2, .32], [41.2, 4.6, .28]]) B.stone.box(x, lerp(fy, by, (x - a) / (b - a)) - .02, z, s, s * .6, s * .8, { k: 1.6, ry: x, col: '#c8c1ba' });
    Q.doorway(F, u, 1.5, 2.35, .22, '#6f9b86', 1, 2.25); fquad(B.prop, F, .95, 1.35, .02, .85, .7, A.win, '#ffffff'); for (const s of [-.46, .46]) fbox(B.prop, F, .95 + s, 1.3, 0, .06, .8, .06, { r: A.white, col: TRIM }); for (const y of [1.28, 2.06]) fbox(B.prop, F, .95, y, 0, 1, .06, .08, { r: A.white, col: TRIM, under: 1 });
    Q.foot(x0 - .02, z0, x0 - .02, z1, -1, 0, 1.1); Q.foot(x0, z1 + .02, x1, z1 + .02, 0, 1, 1); Q.foot(x0, z0 - .02, x1, z0 - .02, 0, -1, .9);
    Q.room({ x0: x0 + .22, x1: x1 - .1, z0: z0 + .1, z1: z1 - .1, H: 3.2, side: '-x', door: [d, 1.5, 2.35], wall: [A.wood, '#b7a185'], floor: [A.conc, '#cbbfae'], ceil: [A.wood, '#8f7d66'], light: lampLight(x0 + .2, d, 42.4, 2, .27, .95, .5) });
    const I = Q.inBox, wd = { r: A.wood, col: '#a58560' }, X = x1 - .1, W = ['#f0ebdc', '#dcd8c8', '#4d7391', '#e8e2d0', '#38556f']; // shelves of folded shirts
    for (const y of [.5, 1.12, 1.74, 2.3]) { I(X - .26, y, 2, .5, .045, 4.4, wd); if (y < 2.2) for (let i = 0; i < 9; i++) { const z = .1 + i * .47; if ((i * 7 + round(y * 5)) % 5 === 0) continue; const k = 2 + ((i * 3 + round(y * 7)) % 3); for (let q = 0; q < k; q++) I(X - .27 + R(-.02, .02), y + .045 + q * .062, z, .32, .058, .36, { r: A.cloth, col: W[(i + q * 2 + round(y * 3)) % 5], ry: R(-.06, .06), ao: .7 }); } } for (const z of [-.15, 1.3, 2.75, 4.15]) I(X - .26, 0, z, .46, 2.34, .05, wd);
    for (let i = 0; i < 12; i++) I(X - .3 + (i % 2) * .02, .0, -.02 + (i >> 1) * .74 + (i & 1) * .13, .24, .09, .09, { col: i % 4 < 2 ? '#2c2522' : '#4a3a2e' }); // boots in pairs
    I(41.8, 1.96, z0 + .13, 4.4, .1, .04, wd); const n = frame(0, 1, x0 + .22, z0 + .1); for (let i = 0; i < 6; i++) { Q.inRod([39.42 + .55 + i * .74, 1.99, z0 + .15], [39.42 + .55 + i * .74, 2.02, z0 + .25], .012, '#4a4640', 4); Q.shirt(Q.inside, n, .55 + i * .74, 1.99, .13, i % 3 === 2 ? '#4d7391' : '#eee8d8', '#3f6480', .9, 0, A.cloth, Q.lit); } // the team's shirts on pegs
    I(42, .44, z1 - .36, 3.4, .06, .4, wd); for (const x of [40.6, 43.4]) I(x, 0, z1 - .36, .07, .44, .36, { col: '#77624c' }); I(41, .5, z1 - .36, .5, .3, .34, { r: A.wood, col: '#c2a274' }); for (let i = 0; i < 4; i++) Q.inRod([40.85 + i * .1, .8, z1 - .36], [40.85 + i * .1, .92, z1 - .36], .035, '#7f9f8c'); I(43, .5, z1 - .4, .34, .2, .22, { col: '#5a3a2c' }); I(43, .52, z1 - .515, .28, .15, .01, { col: '#c9b98c' }); // bottles, an old radio
    for (const [x, y, z] of [[40.05, 1.35, -.45], [40.25, 1.22, -.4], [40.05, 1.12, -.35], [40.2, 1.05, -.52]]) { const k = Q.lit(x, y, z); Q.ball(x, y, z, .11, C('#e8e0cc').clone().multiplyScalar(k), B.inside); } Q.inRod([40.14, 2.6, -.42], [40.14, 1.42, -.42], .008, '#d8d0bc', 3); I(39.95, 0, 4.1, .3, .3, .3, { col: '#6f8da0' }); I(39.95, .3, 4.1, .2, .06, .14, { col: '#d9b04e' }); // balls in a string bag, a bucket and sponge
    { const X2 = x0 + .24, w = .72, hh = 2.3; B.beam.quad([X2, .02, d + w], [X2 + hh * SD[0], .02, d + w + hh * SD[1]], [X2 + hh * SD[0], .02, d - w + hh * SD[1]], [X2, .02, d - w], D.sunbeam, '#c8925a', null, UP); } Q.inRod([42.4, 3.2, 2], [42.4, 2.75, 2], .008, '#3a3632', 3); B.beam.lathe(42.4, 2.62, 2, [[.001, 0], [.05, .05], [.03, .12]], 8, '#ffe0a0', { rect: [.86, .3, .87, .31], ao: 1 });
    Q.bench(38.72, .15, -PI / 2, 1.7, '#a98d68'); Q.bench(38.5, 7.8, -PI / 2, 2, '#a98d68');
    // shirts drying between the shed and a post
    const L = frame(-1, 0, 39.6, 5), ln2 = u => 2.62 - .3 * 4 * (u / 8.6) * (1 - u / 8.6); let p = null; for (let i = 0; i <= 10; i++) { const u = i * .86, q = L.P(u, ln2(u), 0); if (p) B.prop.rod(p, q, .008, '#d8d0bc', { sides: 3, rect: A.white }); p = q; } B.prop.rod([39.6, -.1, 13.6], [39.66, 2.72, 13.6], .05, '#8d765b', { sides: 6, cap: 1, rect: A.wood, ao: .6 }); post(39.6, 13.6, .08, 2.6); blob(39.6, 13.6, .3, .3);
    for (let i = 0; i < 8; i++) { const u = .7 + i * .98; Q.shirt(Q.cloth, L, u, ln2(u) - .02, 0, i % 4 === 2 ? '#4d7391' : ['#f4eedf', '#ebe4d2'][i % 2], '#3f6480', .92, 1, A.cloth); for (const e of [-.2, .2]) { const q = L.P(u + e, ln2(u) - .05, 0); B.prop.box(q[0], q[1], q[2], .02, .08, .02, { r: A.wood, col: '#d8b98a' }); } }
    // concrete wash tub with a tap
    B.wall.box(42.2, 0, 5.75, 1.6, .82, .72, { k: 2.6, col: '#c4bbac', ao: .55, skip: '+y' }); B.prop.quad([41.5, .74, 6.05], [42.9, .74, 6.05], [42.9, .74, 5.45], [41.5, .74, 5.45], A.conc, '#6f8890', [.8, .8, .6, .6]); for (const [a2, b2, c2, d2] of [[42.2, 6.08, 1.6, .08], [42.2, 5.42, 1.6, .08], [41.44, 5.75, .08, .72], [42.96, 5.75, .08, .72]]) B.wall.box(a2, .78, b2, c2, .06, d2, { k: 2.6, col: '#d3cabb' }); B.prop.rod([42.2, .8, 5.25], [42.2, 1.25, 5.25], .02, '#8d7a62', { rect: A.rust }); B.prop.rod([42.2, 1.22, 5.25], [42.2, 1.18, 5.5], .018, '#8d7a62', { rect: A.rust }); box(42.2, 5.75, .82, .4, .85); blob(42.2, 5.9, 1.2, .8); mark(D.stain, 41.6, 6.9, 1.2, .8);
    for (const [x, z, c] of [[40.7, 6, '#7f9aa8'], [43.6, 6.1, '#b0503c']]) { B.prop.lathe(x, 0, z, [[.12, 0], [.16, .28], [.17, .29], [.15, .28], [.12, .04], [.001, .04]], 12, c, { rect: A.white, ao: .6 }); blob(x, z, .3, .3); }
  }
  /* the eastern wall, with the road and the neighbours above it */
  for (let i = 0; i < 20; i++) { const a = RZ + i * 2.1, b = min(Z1 + .2, a + 2.1), t = z => UPH + .75 - 2.1 * sm(8, 22, z), s = R(.88, 1.08); B.stone.quad([X1, -.15, a], [X1, -.15, b], [X1 + .12, t(b), b], [X1 + .12, t(a), a], [a / 2.4, 0, b / 2.4, 1.35], '#ffffff', [.5 * s, .5 * s, s, s]); B.stone.box(X1 + .3, t((a + b) / 2) - .05, (a + b) / 2, .5, .18, b - a, { k: 1.7, col: '#cfc8c2' }); } Q.foot(X1 - .02, RZ, X1 - .02, Z1, -1, 0, .9); box(X1 + .2, 2, .2, 22, 3);
  box(4, Z0 - .2, 43, .3, 4.2);

  /* ---------- benches for the parents, odds and ends ---------- */
  for (const x of [-7.6, -2.6, 2.4]) Q.bench(x, -21.75, 0, 3.6, '#a98d68', true);
  for (const [x, z] of [[24.6, -21.6], [25.1, -21.9], [35.6, 4.4], [36.1, 4.9]]) { Q.ball(x, .11, z, .11, '#cfc0a4'); blob(x, z, .17, .17); } for (let i = 0; i < 5; i++) Q.cone(-20 + i * 10, 13.4, 0, '#c9a24c');
  B.prop.box(36.9, 0, 6.2, .62, .34, .42, { r: A.wood, col: '#b08e62', ry: .2, ao: .55 }); blob(36.9, 6.2, .55, .42, .2); box(36.9, 6.2, .31, .21, .34, .2);
  for (let i = 0; i < 3; i++) B.prop.lathe(45.6, .0 + i * .2, -4.6 + i * .05, [[.36, 0], [.36, .19], [.22, .19], [.22, 0]], 14, '#2f2c2a', { rect: A.white, ao: .6 }); post(45.6, -4.6, .38, .6); blob(45.6, -4.6, .6, .6); for (let i = 0; i < 5; i++) B.prop.box(45.4 + R(-.1, .1), i * .05, -12 + R(-.05, .05), 1.4, .045, .22, { r: A.wood, col: '#a08c74', ry: 1.5 + R(-.06, .06), under: 1 }); box(45.4, -12, .15, .72, .3);
  { // lamp pole on the ramp side and the wire to the shed
    const x = 36.4, z = -6; B.prop.rod([x, -.2, z], [x, 7.2, z], .1, '#8f7d68', { sides: 7, r1: .07, rect: A.wood, ao: .6 }); B.prop.rod([x, 6.8, z], [x - 1, 7, z], .025, '#5a5650', { rect: A.rust }); B.prop.lathe(x - 1.05, 6.82, z, [[.17, 0], [.12, .12], [.03, .18]], 10, '#6d7a72', { rect: A.white }); post(x, z, .13, 6); blob(x, z, .4, .4); const wr = (a, b, sag) => { let p = a; for (let i = 1; i <= 7; i++) { const t = i / 7, q = [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - sag * 4 * t * (1 - t), lerp(a[2], b[2], t)]; B.prop.rod(p, q, .012, '#2a2826', { sides: 3, rect: A.white }); p = q; } }; wr([x, 7, z], [40, 3.3, -9.2], .4); wr([x, 7, z], [40, 3.6, .2], .5); wr([x, 7, z], [52, 9, -14], .7); }

  /* ---------- plants ---------- */
  const tree = (x, y, z, h, r, ca, cb) => { const top = []; B.leaf.rod([x, y - .4, z], [x + .2, y + h * .5, z - .1], .24, '#cbbda8', { sides: 8, r1: .15, rect: K.FOL.bark, ao: .5 }); for (let i = 0; i < 6; i++) { const a = i * 1.05 + rnd() * .5, q = [x + .2 + cos(a) * r * .62, y + h * R(.72, .95), z - .1 + sin(a) * r * .62]; B.leaf.rod([x + .2, y + h * .48, z - .1], q, .11, '#c2b49f', { sides: 5, r1: .04, rect: K.FOL.bark }); top.push(q); } top.push([x + .2, y + h, z - .1]); for (const q of top) Q.bush(q[0], q[1], q[2], r * .56, r * .4, r * .56, K.FOL.leaf, ca, cb, 40); };
  tree(-42.4, -.6, 7.6, 6.8, 3.3, '#5f7a3e', '#94a55a'); tree(43.6, 0, 16.4, 5.2, 2.7, '#5b7540', '#8b9c56'); post(43.7, 16.4, .28, 4); blob(43.7, 16.4, .9, .9); blob(44.6, 15.6, 3.2, 2.6, 0, .8); tree(-44, 2.6, -15, 6, 2.9, '#56713c', '#87994f');
  for (const [x, w, h] of [[-19, 2.6, 1.5], [-17.2, 1.7, 1.2], [30.4, 2, 1.2]]) { const y = topY(x); for (let i = 0; i < 4; i++) Q.bush(x + R(-w, w) * .4, y + .1 - i * h * .34, -22.9 + .06 * i, w * .42, .42, .32, K.FOL.boug, '#f2e4e4', '#ffffff', 26); } // bougainvillea over the wall
  for (let i = 0; i < 26; i++) { const x = R(-36, 34), y = R(.3, 2.9); B.leaf.leaves(rnd, x, y, -22.95, .22, .16, .14, 7, .42, K.FOL.fern, '#6c8a48', '#93a860', { lo: -.2, dark: .6 }); }
  const cx = [], ok = (x, z) => !(x > 34.5 && z < 22.4 && z > -23) && !(abs(x) < 30.6 && abs(z) < 19.6);
  for (let i = 0; i < 1100; i++) { const s = i % 6, x = s < 3 ? R(-36.3, 47) : s === 3 ? R(-36.5, -32.5) : s === 4 ? R(-36, 34) : R(35, 46.8), z = s < 2 ? 23.3 - pow(rnd(), 1.8) * 3 : s === 2 ? R(23.4, 25.5) : s === 3 ? R(-22, 23) : s === 4 ? -22.85 + pow(rnd(), 2) * 1.8 : R(21, 23.3); if (z < 23.35 && !ok(x, z)) continue; if (z < -20.8 && abs(x + 2.6) < 7.6) continue; if (abs(x - 40) < 1.6 && z > 20) continue; const q = R(.16, .5) * (z > 23.4 ? 1.5 : 1); cx.push([x, z > 23.4 ? -.15 : 0, z, q * 1.3, rnd() * 3, q, pick(rnd, ['#a9a860', '#c4b26c', '#8d9a52', '#d2bd7e', '#7f9148'])]); }
  for (const [x0, z] of [[34.8, 6], [46.6, -9], [46.7, 2], [46.6, 12], [44.6, -7.2], [37.8, -7.1], [38.9, 5.2], [39, -1.2]]) for (let i = 0; i < 9; i++) { const q = R(.14, .34); cx.push([x0 + R(-.3, .3), 0, z + R(-1, 1), q * 1.2, rnd() * 3, q, '#a9a860']); }
  const tufts = Q.inst(Q.tuft(), M.leaf, cx, 'tufts');
  const rk = []; for (let i = 0; i < 430; i++) { const s = i % 5, x = s < 2 ? R(-36, 37) : s === 2 ? R(-36.3, -31.6) : s === 3 ? R(-36, 35) : R(31.5, 46.5), z = s < 2 ? 23.2 - pow(rnd(), 1.5) * 3.4 : s === 2 ? R(-22, 22) : s === 3 ? -22.8 + pow(rnd(), 1.6) * 2.4 : R(-6, 22); if (s === 4 && (x > 38 && z < 14)) continue; if (z < -20.9 && abs(x + 2.6) < 7.4) continue; const q = .05 + pow(rnd(), 3) * .34; rk.push([x, -q * .1, z, q, rnd() * 6, q * R(.6, 1.1), pick(rnd, ['#7d736a', '#8f8174', '#6a635e', '#a08d78', '#5f5a57'])]); }
  const rocks = Q.inst(Q.rock(), K.lam({}), rk, 'rocks');

  /* ---------- the hillside: banana terraces, houses, the town and the bay ---------- */
  const SEA = -130, TR = 4.6, TH = 1.75;
  const far = (x, z) => {
    let y; if (x > -37.4 && x < 47.3 && z > -23.1 && z < 23.9) return -1.6;
    if (z <= -23) { const t = -23 - z; y = t < TR * 6 ? topY(clamp(x, -40, 33)) - .12 + TH * floor(t / TR) + (x > 33 ? 2.3 * sm(33, 46, x) : 0) : 3.2 + TH * 6 + (t - TR * 6) * .37 + (x > 33 ? 2.3 * sm(33, 46, x) : 0); }
    else if (z >= 23.9) y = -1.2 - (z - 23.9) * .36; else y = x > 0 ? UPH - 3.6 * sm(4, 23, z) : lerp(3.2, -1.2, (z + 23) / 46.9);
    const n = sm(60, 160, hypot(x, z)); y += sm(90, 460, abs(x)) * (1 - sm(120, 560, z)) * (130 + 40 * sin(x * .011 + 1) + 22 * sin(z * .02 + x * .006)) + sm(-60, -420, z) * (60 + 60 * N.fbm(x / 1500 + .5, z / 1500 + .5, 9, 3)) + n * 16 * (N.fbm(x / 700 + .5, z / 700 + .5, 12, 3) - .5);
    return max(SEA - 8, y);
  };
  {
    const xs = [-37.6, -37.2, 47.2, 47.6], zs = [-23.05, 23.85, 24]; for (let i = -22; i <= 22; i++) xs.push(i * 4.2); for (let i = 1; i <= 15; i++) { const d = 92 + pow(i, 1.75) * 9.4; xs.push(-d, d); } for (let i = 0; i < 6; i++) zs.push(-23 - TR * (i + 1) + .03, -23 - TR * (i + 1) - .03, -23 - TR * (i + .5)); for (let i = -5; i <= 14; i++) zs.push(i * 4 + (i > 5 ? 2 : 0)); for (let i = 1; i <= 20; i++) { zs.push(-51 - pow(i, 1.6) * 6); zs.push(58 + pow(i, 1.6) * 5); }
    const num = (a, b) => a - b, g1 = C('#8f8a55'), g2 = C('#6f8048'), g3 = C('#b09668'), hz = C('#8c9a68'); xs.sort(num); zs.sort(num);
    Q.terrain(xs, zs, far, (t, x, y, z, ny) => { const n = N.fbm(x / 400 + .5, z / 400 + .5, 22, 3), d = hypot(x, z); t.copy(g1).lerp(n > .5 ? g2 : g3, min(1, abs(n - .5) * 3.4)); if (d < 90 && z < -22) t.lerp(g3, .5); t.lerp(hz, sm(200, 700, d) * .6).multiplyScalar(.8 + ny * .25); }, K.lam({ map: scrub }), 13, 'hills');
    for (let k = 1; k < 7; k++) for (let i = 0; i < 26; i++) { const a = -92 + i * 7.4, b = a + 7.4, z = -23 - TR * k + .12, y0 = far(a + 3, z + .2) - .2, s = R(.85, 1.08), hh = TH + .28; B.stone.quad([a, y0, z], [b, y0, z], [b, y0 + hh, z - .1], [a, y0 + hh, z - .1], [a / 2.4, 0, b / 2.4, .8], '#e6ded4', [.5 * s, .5 * s, s, s]); B.stone.quad([a, y0 + hh, z - .1], [b, y0 + hh, z - .1], [b, y0 + hh, z - .5], [a, y0 + hh, z - .5], [a / 2.4, 0, b / 2.4, .16], '#cfc8c2'); }
  }
  const bp = [], bq = []; // banana plants, close and far
  for (let k = 0; k < 6; k++) for (let i = 0; i < 46; i++) { const x = -78 + i * 3 + R(-1, 1) + (k % 2) * 1.2, z = -23 - TR * k - R(1.2, 3.9); if (x > 44 && k < 2) continue; (k < 3 && abs(x) < 52 ? bp : bq).push([x, far(x, z), z, R(.78, 1.12), rnd() * 6.28, R(.8, 1.15), pick(rnd, ['#ffffff', '#f0f0dc', '#e2ecd0', '#fff4d6'])]); }
  for (let i = 0; i < 130; i++) { const x = R(-60, 62), z = R(25.2, 50); if (abs(x - 40) < 3 && z < 34) continue; if (z < 38 && (sin(x * .21 + 1.1) < .1 || abs(x + 15) < 6)) continue; if (x > 3 && x < 16 && z > 29 && z < 41) continue; (z < 34 ? bp : bq).push([x, far(x, z) - .2, z, R(.8, 1.1), rnd() * 6.28, R(.8, 1.1), pick(rnd, ['#ffffff', '#f0f0dc', '#e2ecd0'])]); } for (let i = 0; i < 34; i++) { const x = R(-62, -39.5), z = R(-21, 24); if (hypot(x + 42.4, z - 7.6) < 2.6 || hypot(x + 44, z + 15) < 2.6) continue; bp.push([x, far(x, z) - .1, z, R(.8, 1.1), rnd() * 6.28, R(.8, 1.1), '#f4f4e0']); }
  const lf = wind(K.lam({ map: leafMap, alphaMap: leafAlpha, alphaTest: .42, side: THREE.DoubleSide }), Q.U, WINDTREE), sway = g => Q.sway(g, (x, y, z) => .12 * pow(min(1, hypot(x, z) / 1.6), 2)); const [g1, s1] = Q.banana(9), [g2, s2] = Q.banana(6);
  const near = Q.inst(sway(g1), lf, bp, 'banana'), stems = Q.inst(s1, M.prop, bp, 'stems'), farB = Q.inst(sway(g2), lf, bq, 'bananafar'); stems.castShadow = near.castShadow = false;
  // neighbours: above the terraces, beside the road, one roof below the fence
  const top = -23 - TR * 6 - 5, W1 = ['#f3e9d6', '#ecd9b8', '#e9c9b0', '#f2efe4', '#d9e0dc', '#efd9a8'];
  Q.house(-50, -38, top - 9, top, far(-44, top), 2, W1[1]); Q.house(-29, -19, top - 8, top + .5, far(-24, top), 1, W1[3], { dado: '#7fa3b4' }); Q.house(-8, 3, top - 9, top, far(-2, top), 2, W1[2], { shut: '#6b4a34' }); Q.house(14, 24, top - 8, top + .6, far(19, top), 2, W1[0]); Q.house(33, 45, top - 9, top, far(39, top), 1, W1[5], { dado: '#a4604a' });
  Q.house(4.5, 13.5, 31, 38.5, -4.3, 1, W1[1], { faces: 'N', noDoor: true, deep: 3 }); Q.house(-33, -23.5, 36, 44, -7.6, 2, W1[3], { faces: 'N', noDoor: true, deep: 3, dado: '#7fa3b4' }); Q.house(26, 34.5, 38, 46, -8.2, 2, W1[2], { faces: 'N', noDoor: true, deep: 3 });
  Q.house(52.6, 61, -35, -25.4, UPH, 2, W1[3], { faces: 'SW', deep: 3 }); Q.house(52.6, 60, -20, -11, UPH, 2, W1[4], { faces: 'SW', deep: 3, shut: '#7a4436' }); Q.house(52.8, 61, -6, 3.6, UPH, 1, W1[1], { faces: 'SW', deep: 4 }); B.dirt.field(47, 54, -40, 8, 6, 24, () => UPH - .02, 3.2, '#d8cfc4', () => .9);
  {
    const sp = [], put = (x, z, ry) => { const d = max(abs(x), abs(z)); if (d < 62 && ry === undefined) return; const y = far(x, z); if (y < SEA + 4) return; if (d < 240) for (const s of sp) if (abs(s[0] - x) < 11.5 && abs(s[2] - z) < 11) return; sp.push([x, y, z, ry]); };
    for (const [x, z] of [[-30, 58], [-12, 62], [8, 57], [24, 63], [44, 56], [58, 44], [66, 60], [-52, 52], [-66, 36], [-70, 14], [-68, -8], [70, 18], [72, -4], [74, -30]]) put(x, z, R(-.12, .12)); for (let i = 0; i < 300; i++) put(R(-190, 190), R(-190, 210)); for (let i = 0; i < 620; i++) put(R(-560, 560), R(-420, 380));
    Q.town(sp, W1, M.roof);
    const L = [], g = new Batch(); g.lobe(rnd, 0, .35, 0, 1, .8, 1, [0, 0, 2, 1], '#ffffff', 6, 3); for (let i = 0; i < 2600 && L.length < 820; i++) { const f = rnd() < .5 ? 170 : 560, x = R(-f, f), z = R(-f * .8, f * .7), y = far(x, z); if (max(abs(x), abs(z)) < 58 || y < SEA + 1) continue; const k = R(2.6, 6); L.push([x, y, z, k, rnd() * 6, k * R(.7, 1.1), pick(rnd, ['#6b7d45', '#7c8a50', '#5d7040', '#8c9458'])]); } Q.groves = Q.inst(g.geometry(), K.lam({ map: scrub }), L, 'groves');
    const sg = new THREE.PlaneGeometry(9000, 2500, 12, 24).rotateX(-PI / 2), sp2 = sg.attributes.position; for (let i = 0; i < sp2.count; i++) { const k = clamp((sp2.getZ(i) + 1250) / 2500, 0, 1); sp2.setY(i, 120 * k * k); } // the far edge is lifted, so the horizon stands at eye level as it does from a hill
    const s = new THREE.Mesh(sg, water(Q.U, sky, light, { deep: '#3d6b86', chop: .2, sunDir: [-.74, .3, .5], fogK: .0004 })); s.name = 'sea'; s.position.set(0, SEA, 1440); s.updateMatrix(); group.add(s);
    { const g = new Batch(); for (const [x0, w, h] of [[1000, 330, 34], [1340, 210, 26], [1590, 120, 14]]) for (let i = 0; i < 12; i++) { const y = k => -14 + h * sin(PI * k / 12) ** .6 * (.7 + .5 * N(k / 12 + x0, .2, 12)), a = x0 + w * i / 12, b = x0 + w * (i + 1) / 12; g.quad([a, -24, 1720], [b, -24, 1720 - w / 12 * .5], [b, y(i + 1), 1720 - w / 12 * .5], [a, y(i), 1720], [0, 0, 1, 1]); } const m = g.mesh(new THREE.MeshBasicMaterial({ color: '#c6b3a4', fog: false, side: THREE.DoubleSide }), 'islands'); group.add(m); } // the Desertas, low on the horizon
    // layers of warm haze between the town and the water
    const hz = new Batch(), cl = cloudTex(K, rnd, N); for (const [x, y, z, w, h, k] of [[-160, -74, 250, 260, 34, 1], [120, -82, 280, 300, 36, 1], [-420, -60, 200, 340, 60, .9], [420, -58, 220, 340, 60, .9], [0, -100, 360, 520, 40, 1]]) hz.quad([x - w, y - h, z], [x + w, y - h, z], [x + w, y + h, z], [x - w, y + h, z], [1, 0, 0, 1], '#ffffff', [k, k, k, k]); const hm = hz.mesh(new THREE.MeshBasicMaterial({ map: cl, color: '#efd3b0', transparent: true, depthWrite: false, opacity: .42, fog: false, side: THREE.DoubleSide }), 'haze'); hm.renderOrder = 2; group.add(hm); Q.haze = hm;
  }

  /* ---------- assemble ---------- */
  Q.finish({ netCol: '#efe6d2' });
  const wm = wires.mesh(wind(new THREE.MeshBasicMaterial({ color: '#8d8272', alphaMap: wireTex(), transparent: true, opacity: .95, depthWrite: false, side: THREE.DoubleSide }), Q.U, WIND), 'wire'); wm.renderOrder = 2; group.add(wm);
  const ic = Q.inside.mesh(new THREE.MeshBasicMaterial({ map: A.map, vertexColors: true, side: THREE.DoubleSide }), 'insidecloth'); group.add(ic);
  const motes = Q.drift(110, { x0: -36, x1: 46, z0: -21, z1: 22, y0: .1, y1: 2.6, size: .06, col: '#ffe0ac', op: .6, v: .55, add: true }), wisps = Q.drift(16, { x0: -34, x1: 40, z0: -17, z1: 18, y0: .15, y1: .5, size: 3.4, col: '#dcb88e', op: .1, v: 1.1, bob: .1 });
  const swallows = Q.birds(11, { size: .34, x: 2, z: 0, rx: 30, rz: 15, y0: 2.6, y1: 7, dy: 1.8, speed: .34, flap: 19, glide: .3, col: '#1d2434' }), high = Q.birds(6, { size: .8, x: 20, z: 80, rx: 60, rz: 26, y0: 14, y1: 26, dy: 3, speed: .12, flap: 6, glide: -.2, col: '#e8e2d6' });
  group.traverse(o => { o.updateMatrix(); });
  swallows(0); high(0);

  const at = (x, z, yaw) => ({ x, y: height(x, z), z, yaw });
  const boy = (o = {}) => Object.assign({ age: 'small', clothes: 'kit', shirt: '#c9c4b6', shirt2: '#3f5f86', pattern: 'plain', shorts: '#34404f', socks: '#d8d5cc', trim: '#3f5f86', number: '', boots: '#3b332c' }, o), grown = (shirt, shorts, o = {}) => Object.assign({ age: 'adult', clothes: 'casual', shirt, shorts, number: '' }, o);
  const world = run(Q, {
    thin: [tufts, rocks, farB, Q.groves], motes: [motes, wisps], life: [swallows, high, t => { Q.haze.position.x = sin(t * .02) * 14; Q.haze.updateMatrix(); }],
    world: {
      style: 'andorinha', surface: 'dirt', spawn: { x: 43.6, z: -20.7, yaw: PI / 2 }, bounds: { x0: -36.4, x1: 46.2, z0: -22.8, z1: 23.2 }, sky, light,
      anchors: { gate: at(44.2, -20.7, -PI / 2), shed: at(37.4, 2.7, -PI / 2), changing: at(36.6, -12.4, -PI / 2), bench: at(-2.6, -20.2, 0), touchline: at(0, -19.6, PI), pitch: at(0, 0, 0), passing: at(-9, 3, PI / 2), shoot: at(17.5, 0, -PI / 2), sprintStart: at(-20, 12, -PI / 2), sprintEnd: at(20, 12, -PI / 2), board: at(36.8, -9.85, -PI / 2), exit: at(40, 21.6, PI) },
      people: [
        { x: 37.9, z: 5.5, yaw: PI / 2 - .2, role: 'father', kit: grown('#7c8794', '#4a4038') }, { x: 4.5, z: -14.6, yaw: PI + .15, role: 'coach', kit: grown('#3f5f86', '#2c3038') },
        ...[[-3.4, -10.6, .12], [-1.7, -10.1, -.05], [.1, -10.5, .08], [1.9, -9.9, -.1], [3.6, -10.7, .05], [5.2, -10, -.16]].map(([x, z, a], i) => ({ x, z, yaw: a, role: 'teammate', kit: boy({ age: i % 3 === 1 ? 'child' : 'small' }) })),
        { x: -6.4, z: -20.6, yaw: PI - .2, role: 'mother', kit: grown('#8f5a4a', '#3c4654', { long: true, clothes: 'dress' }) }, { x: -4.9, z: -20.4, yaw: PI + .2, role: 'friend', kit: grown('#b9ab8c', '#4a4038') }, { x: 3.4, z: -20.5, yaw: PI, role: 'friend', kit: grown('#5f7058', '#3a3a40') }
      ]
    }
  });
  return world;
};

/* =====================================================================
   NACIONAL, 1995-97
   ===================================================================== */
const nacional = () => {
  const Q = kit(1995, 'pitch-nacional'), { K, Batch, C, lerp, clamp, sm, frame, fbox, fquad, rnd, R, N, group, B, M, box, post, blob } = Q;
  const A = atlas(K, rnd, N, true); parts(Q, A);
  const sky = { top: '#5f97c9', horizon: '#dde7ea', bottom: '#c8d4d4', glow: '#ffeccb', glowDir: [.72, .26, .42], stars: 0, moon: false, clouds: .8 };
  const light = { sun: 1.5, sunColor: '#fff0d4', sunDir: [.7, .5, .42], hemi: .95, hemiSky: '#cddcea', hemiGround: '#7c8468', exposure: 1.0, fog: '#ced9db', fogDensity: .0023 };
  const SD = [-1.4, -.84];

  /* ---------- the ground: flat, with steps you can climb in the stand ---------- */
  const SF = -34.4, SW = 15, RD = .9, RH = .38; // stand: front edge, half width, row depth and height
  const height = Q.height = (x, z) => { if (z > SF || z < SF - 5 * RD || abs(x) > SW) return 0; const t = SF - z; return abs(x) < 1.1 ? RH / 2 * (min(9, floor(t / (RD / 2))) + 1) : RH * (min(4, floor(t / RD)) + 1); };
  const flat = () => 0;

  /* ---------- materials ---------- */
  const dec = decalTex(K, rnd, N), pud = puddleTex(K, rnd, N), scrub = scrubTex(K, rnd, N);
  Q.M = Object.assign(M, {
    grass: macro(K.lam({ map: turfTex(K, rnd, N) }), .165, .6), dirt: macro(K.lam({ map: dirtTex(K, rnd, N) }), .27, .55), wall: K.lam({ map: K.plaster(rnd) }), stone: K.lam({ map: basaltTex(K, rnd, N) }), prop: K.lam({ map: A.map }), roof: K.lam({ map: K.tiles(rnd) }), tin: K.lam({ map: tinTex(K, rnd, N) }),
    leaf: K.foliage(rnd), shade: K.shadow(), decal: K.lam({ map: dec, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    inside: new THREE.MeshBasicMaterial({ map: A.map, vertexColors: true }), beam: new THREE.MeshBasicMaterial({ map: dec, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
    puddle: water(Q.U, sky, light, { map: pud, deep: '#4d4030', chop: .04 })
  });
  Q.batch('grass', 'dirt', 'wall', 'stone', 'prop', 'roof', 'tin', 'leaf', 'shade', 'decal', 'inside', 'beam', 'puddle');
  const mark = (r, x, z, rx, rz, ry = 0, col = '#ffffff', s = 1, y = .008) => { const c = cos(ry), q = sin(ry), P = (a, d) => [x + a * c + d * q, y, z - a * q + d * c]; B.decal.quad(P(-rx, rz), P(rx, rz), P(rx, -rz), P(-rx, -rz), r, col, [s, s, s, s], UP); };

  /* ---------- turf ---------- */
  const tc = new THREE.Color(), g0 = C('#ffffff'), g1 = C('#d6dcae'), worn = C('#ffdc9e'), lush = C('#c4e0a4'), rough = C('#e9e2bc');
  const wear = (x, z) => { const ax = abs(x), az = abs(z), m = N(x / 64 + 3, z / 64 + 3, 30); return clamp(max(1.15 * sm(9, 1.5, hypot((ax - 43.6) * 1.15, z * .8)), .8 * sm(5.5, .8, hypot(x, z)), .55 * sm(1.5, .2, hypot(ax - 34, z)), .5 * sm(3.2, .4, abs(az - 25.6)) * sm(43, 30, ax), .7 * sm(3.4, .6, abs(x + 20)) * sm(29, 33, z), .5 * sm(3, .4, abs(z - 33)) * sm(2, 7, abs(x))) * (.45 + m * .95), 0, 1); };
  const tint = (x, z) => { const n = N.fbm(x / 80 + 5, z / 80 + 5, 9, 4), out = max(sm(46, 50, abs(x)), sm(29, 33, abs(z))); return tc.copy(g0).lerp(n > .5 ? g1 : lush, min(1, abs(n - .5) * 3.6)).lerp(rough, out * .7).lerp(worn, wear(x, z)); };
  const tone = (x, z) => 1 + (N.fbm(x / 90 + 4, z / 90 + 4, 20, 3) - .5) * .46 - .1 * wear(x, z);
  B.grass.field(-50.4, 54.2, -36.1, 38.2, 96, 68, flat, 2.6, tint, tone);
  B.dirt.field(-55.6, -50.4, -36.1, 38.2, 5, 60, flat, 3.2, (x, z) => tc.set('#cfc9ba').lerp(C('#a79c84'), N(x / 64 + 1, z / 64 + 1, 30)), (x, z) => 1 - .22 * sm(-54.4, -55.6, x));
  for (let i = 0; i < 26; i++) mark(i % 2 ? D.clover : D.leafy, -50.5 + R(-.5, .5), -35 + i * 2.8, R(.6, 1.1), R(1, 2), R(-.3, .3), '#e4ecc8', 1, .006); // the track's edge is not a line

  /* ---------- white lines, painted over last week's ---------- */
  const LW = .12, ln = (x0, z0, x1, z1, w = LW) => { const L = hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / L * w / 2, nz = (x1 - x0) / L * w / 2, n = max(1, round(L / 2.4)); for (let i = 0; i < n; i++) { const P = (t, s) => [lerp(x0, x1, t) + nx * s, .011, lerp(z0, z1, t) + nz * s], a = i / n, b = (i + 1) / n, u = rnd() * .75, q = u + L / n / 12, f = 1 - .42 * wear(lerp(x0, x1, (a + b) / 2), lerp(z0, z1, (a + b) / 2)); B.decal.quad(P(a, 1), P(b, 1), P(b, -1), P(a, -1), [u, D.paint[1], q, D.paint[3]], '#fbfaf2', [f, f, f, f], UP); } };
  const arc = (x, z, r, a, b, n) => { for (let i = 0; i < n; i++) { const p = lerp(a, b, i / n), q = lerp(a, b, (i + 1) / n); ln(x + cos(p) * r, z + sin(p) * r, x + cos(q) * r, z + sin(q) * r); } };
  const rect = (x0, x1, z0, z1) => { ln(x0, z0, x1, z0); ln(x1, z0, x1, z1); ln(x1, z1, x0, z1); ln(x0, z1, x0, z0); };
  rect(-45, 45, -28, 28); ln(0, -28, 0, 28); arc(0, 0, 9.15, 0, PI * 2, 44); mark(D.paint, 0, 0, .16, .16);
  for (const s of [-1, 1]) { ln(s * 45, -20.1, s * 28.5, -20.1); ln(s * 28.5, -20.1, s * 28.5, 20.1); ln(s * 28.5, 20.1, s * 45, 20.1); ln(s * 45, -9.1, s * 39.5, -9.1); ln(s * 39.5, -9.1, s * 39.5, 9.1); ln(s * 39.5, 9.1, s * 45, 9.1); mark(D.paint, s * 34, 0, .16, .16); const a = Math.acos(5.5 / 9.15), c = s > 0 ? PI : 0; arc(s * 34, 0, 9.15, c - a, c + a, 14); for (const q of [-1, 1]) { const b = atan2(-q, -s); arc(s * 45, q * 28, 1, b - PI / 4, b + PI / 4, 5); Q.cornerFlag(s * 45, q * 28, '#f0ede2'); } }
  // mud: goal mouths, the centre, the wings, where the subs warm up
  for (const s of [-1, 1]) { for (const [x, z, a, b, r] of [[43.4, 0, 3.6, 2.4, .1], [42.2, 2.4, 2.6, 1.8, .7], [42.6, -2.8, 2.8, 1.7, -.5], [39.8, .6, 2.4, 1.7, 1.2], [44.4, -1, 2, 1.6, .3]]) mark(D.mud, s * x, z, a, b, r, '#ffffff', 1, .005); for (const [x, z, a, b] of [[38.6, 3.6, 2, 1.4], [37.4, -3, 2.2, 1.4], [34, .1, 1.1, .8], [32, 1.6, 1.6, 1]]) mark(D.bare, s * x, z, a, b, R(0, 6), '#ffffff', 1, .005); }
  for (const [x, z, a, b] of [[0, .4, 2.6, 1.8], [-1.8, -1, 1.8, 1.4], [2.2, 1.4, 1.6, 1.1]]) mark(D.mud, x, z, a, b, R(0, 6), '#ffffff', 1, .005);
  for (let i = 0; i < 34; i++) { const e = i % 3, x = R(-42, 42), z = e === 0 ? R(24, 27.4) * (i % 2 ? 1 : -1) : R(-22, 22); mark(pick(rnd, [D.bare, D.bare, D.clover, D.leafy]), x, z, R(.7, 2), R(.5, 1.2), R(0, 6), '#ffffff', 1, .005); }
  for (let i = 0; i < 64; i++) { const e = i % 4, x = e < 2 ? (e ? 1 : -1) * R(34, 44) : R(-30, 30), z = e < 2 ? R(-6, 6) : R(-24, 24); mark(D.studs, x, z, 1.05, 1.05, R(0, 6), '#e8dcc4', .8, .0065); } for (let i = 0; i < 20; i++) mark(D.skid, R(-40, 40), R(-20, 20), R(.6, 1.2), R(.2, .4), R(0, 6), '#ffffff', 1, .006);
  for (const [x, z, a, b] of [[-20, 32, 1.8, 2.4], [-20.6, 35, 2, 1.8], [-9, 32.2, 3, .9], [9, 32.2, 3, .9], [-50.6, -8.8, 1.6, 2.2], [-48.6, -8.2, 1.4, 1.2], [0, -33.2, 2.4, 1]]) mark(D.bare, x, z, a, b, R(-.2, .2), '#ffffff', 1, .005);
  for (const [x, z, a, b, r] of [[-43.6, 1.8, 1.5, .8, .3], [43.2, -2, 1.7, .9, -.4], [-52.8, 18, 1.6, .9, 1.3], [-52.2, -20, 1.8, 1, 1.7], [1.6, -.8, 1, .6, .4], [-19.2, 33.4, 1.1, .7, .8]]) { const c = cos(r), q = sin(r), P = (u, d) => [x + u * c + d * q, .013, z - u * q + d * c]; B.puddle.quad(P(-a, b), P(a, b), P(a, -b), P(-a, -b), [0, 0, 1, 1], '#ffffff', null, UP); }

  /* ---------- goals, rail, dugouts, floodlights ---------- */
  Q.goal(B.prop, 45, 0, PI / 2, 7.32, 2.44, 2, .06, { rect: A.white, back: '#a9adab' }); Q.goal(B.prop, -45, 0, -PI / 2, 7.32, 2.44, 2, .06, { rect: A.white, back: '#a9adab' });
  const rail = (x0, z0, x1, z1) => { const L = hypot(x1 - x0, z1 - z0), n = max(1, round(L / 3)), hor = abs(x1 - x0) > abs(z1 - z0); for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), z = lerp(z0, z1, i / n); B.prop.box(x, -.05, z, .13, 1.02, .13, { r: A.conc, col: '#e9e6da', ao: .6 }); blob(x, z, .24, .24); } for (const y of [.92, .5]) { let a = null; for (let i = 0; i <= n; i++) { const p = [lerp(x0, x1, i / n), y + R(-.015, .015), lerp(z0, z1, i / n)]; if (a) B.prop.rod(a, p, .034, '#f3f1e8', { sides: 6, rect: A.chip }); a = p; } } box((x0 + x1) / 2, (z0 + z1) / 2, hor ? L / 2 : .07, hor ? .07 : L / 2, 1, 0, { noCam: true }); };
  rail(-49.6, -31.6, -1.6, -31.6); rail(1.6, -31.6, 49.6, -31.6); rail(49.6, -31.6, 49.6, 18.4); rail(49.6, 24, 49.6, 31.6); rail(49.6, 31.6, 12.2, 31.6); rail(5.8, 31.6, -5.8, 31.6); rail(-12.2, 31.6, -17.4, 31.6); rail(-22.6, 31.6, -49.6, 31.6); rail(-49.6, 31.6, -49.6, 8.4); rail(-49.6, 1.4, -49.6, -5.4); rail(-49.6, -12.4, -49.6, -31.6);
  const dugout = x => { // a tube frame under milky sheets, on a concrete slab, facing the pitch
    const z = 34, w = 5.8, L = x - w / 2, R2 = x + w / 2, pr = [[1.02, .1], [1.05, 1.15], [.86, 1.75], [.45, 2.12], [-.72, 2.26]]; B.prop.box(x, 0, z, w + .2, .1, 2, { r: A.conc, col: '#d8d6cc', ao: .7 });
    for (let i = 0; i < pr.length - 1; i++) { const [a, p] = pr[i], [b, q] = pr[i + 1], n = 4; for (let k = 0; k < n; k++) { const u = lerp(L, R2, k / n), v = lerp(L, R2, (k + 1) / n), c = i ? '#cfdcd8' : '#3c4144', s = R(.9, 1.04); B.prop.quad([v, p, z + a], [u, p, z + a], [u, q, z + b], [v, q, z + b], A.white, c, [s, s, s, s]); const e = [[u, p, z + a - .02], [v, p, z + a - .02], [v, q, z + b - .02], [u, q, z + b - .02]]; B.prop.quad(...e, A.white, c, [.62, .62, .82, .82]); } for (let k = 0; k <= 4; k++) { const u = lerp(L, R2, k / 4); B.prop.rod([u, p, z + a], [u, q, z + b], .032, '#f1f0e8', { sides: 5, rect: A.chip }); } }
    for (const e of [L, R2]) { for (const f of [0, 1]) { const P = [[e, .1, z + 1.02], [e, .1, z - .1], [e, 2.18, z - .1], [e, 1.9, z + .7]]; B.prop.quad(...(f ? P : [P[1], P[0], P[3], P[2]]), A.white, '#c3d1cd', [.8, .8, 1, 1]); } B.prop.rod([e, .1, z - .66], [e, 2.25, z - .7], .036, '#f1f0e8', { sides: 6, rect: A.chip, cap: 1 }); }
    for (let i = 0; i < 9; i++) { const u = L + .5 + i * .6; B.prop.box(u, .5, z + .5, .44, .06, .4, { r: A.white, col: i % 3 ? '#e9e8e0' : '#4a4e50', under: 1 }); B.prop.box(u, .56, z + .7, .44, .34, .05, { r: A.white, col: i % 3 ? '#e9e8e0' : '#4a4e50' }); } B.prop.box(x, .1, z + .55, w - .4, .4, .1, { r: A.white, col: '#565c5e' });
    blob(x, z, 3.7, 1.8); Q.foot(L, z - 1, R2, z - 1, 0, -1, .5); box(x, z + .55, w / 2, .5, 2.2, 0, { noCam: true }); for (const e of [L, R2]) box(e, z + .2, .05, .9, 2.1, 0, { noCam: true }); };
  dugout(-9); dugout(9);
  for (const [x, z] of [[-35, -34.4], [35, -34.4], [-35, 35.8], [35, 35.8]]) { // floodlight poles
    B.prop.lathe(x, 0, z, [[.4, 0], [.4, .2], [.19, .22], [.16, 5], [.09, 14.6]], 10, '#a9aeab', { rect: A.white, ao: .55 }); post(x, z, .4, 14); blob(x, z, .95, .95); const s = -sign(z), F = frame(0, s, x, z); for (const y of [13.5, 14.4]) { B.prop.rod(F.P(-1.5, y, .1), F.P(1.5, y, .1), .05, '#8d9492', { sides: 5, rect: A.white }); for (let i = 0; i < 3; i++) { const u = -1.1 + i * 1.1; fbox(B.prop, F, u, y - .22, .14, .62, .46, .24, { r: A.white, col: '#5d6464', under: 1, skip: '' }); fquad(B.prop, F, u, y - .18, .386, .54, .38, A.white, '#e3ecf0'); } } B.prop.box(x + .24, 1.1, z, .1, .5, .3, { r: A.white, col: '#8d9492', under: 1 }); }

  /* ---------- the covered stand: five concrete steps of plastic seats ---------- */
  {
    const conc = (P, c, s) => B.prop.quad(...P, A.conc, c, s), nx = 20; for (let i = 0; i < 5; i++) { const z = SF - i * RD, y = RH * i, Y = y + RH, zb = z - RD; for (let k = 0; k < nx; k++) { const a = lerp(-SW, SW, k / nx), b = lerp(-SW, SW, (k + 1) / nx), s = R(.92, 1.06); conc([[a, y, z], [b, y, z], [b, Y, z], [a, Y, z]], '#e4e1d6', [.62 * s, .62 * s, s, s]); conc([[a, Y, z], [b, Y, z], [b, Y, zb], [a, Y, zb]], '#e4e1d6', [s, s, .66 * s, .66 * s]); } }
    for (let i = 0; i < 10; i += 2) B.prop.box(0, RH * (i / 2), SF - i / 2 * RD - .225, 2.1, RH / 2, .45, { r: A.conc, col: '#f1eee2', ao: .7 }); // half steps in the gangway
    const F = frame(0, 1, -SW, SF - 5 * RD - .1), H = 4.75; Q.wall(F, 0, SW * 2, RH * 5, H, '#efece2', { dado: [RH * 5 + 1, '#5a5f61'] }); Q.wall(frame(0, -1, SW + .2, SF - 5 * RD - .3), 0, SW * 2 + .4, 0, H, '#dcd8cc'); for (const s of [-1, 1]) for (const f of [0, 1]) { const x = s * (SW + (f ? .2 : 0)), P = [[x, 0, SF], [x, 0, SF - 4.7], [x, H, SF - 4.7], [x, 3.4, SF - 3.4], [x, 1.35, SF]], out = (s > 0) === !!f, q = (a, b, c, d) => B.wall.quad(...(out ? [a, b, c, d] : [b, a, d, c]), [0, 0, 1.4, 1.1], '#e6e2d6', [.7, .7, 1, 1]); q(P[0], P[1], P[2], P[3]); q(P[0], P[3], P[4], P[4]); }
    for (const s of [-1, 1]) { const a = s * 1.25, b = s * SW, m = (a + b) / 2; B.wall.box(m, 0, SF + .16, abs(b - a), 1.02, .16, { k: 2.6, col: '#f1eee4', ao: .6 }); B.prop.box(m, 1.02, SF + .16, abs(b - a) + .06, .07, .24, { r: A.conc, col: '#c9c6bc', under: 1 }); B.prop.box(m, .32, SF + .248, abs(b - a), .3, .012, { r: A.white, col: '#54595b' }); box(m, SF + .16, abs(b - a) / 2, .1, 1.02, 0, { noCam: true }); Q.foot(min(a, b), SF + .26, max(a, b), SF + .26, 0, 1, .7); } box(0, SF + .16, 1.2, .1, 1.3, 0, { ballOnly: true, noCam: true });
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) box(s * 7.95, SF - i * RD - .68, 6.75, .2, .5, 0, { noCam: true }); box(0, SF - 4.75, SW + .3, .18, 5); for (const s of [-1, 1]) box(s * (SW + .1), SF - 2.3, .14, 2.45, 2.6);
    // roof: thin steel, ribbed sheet, a white edge
    const x0 = -SW - .9, x1 = SW + .9, zf = SF + 1.5, zb = SF - 5.3, yf = 5.7, yb = 4.7, U1 = (x1 - x0) / 1.2, V1 = 5.7; B.tin.quad([x0, yf, zf], [x1, yf, zf], [x1, yb, zb], [x0, yb, zb], [0, 0, U1, V1], '#e6efe9', [1, 1, .9, .9]); B.tin.quad([x1, yf - .05, zf], [x0, yf - .05, zf], [x0, yb - .05, zb], [x1, yb - .05, zb], [0, 0, U1, V1], '#c9d2ce', [.86, .86, .6, .6]); B.prop.box(0, yf - .3, zf, x1 - x0, .34, .06, { r: A.white, col: '#f2f1ea', under: 1, ao: .9 }); B.prop.box(0, yf - .2, zf + .035, x1 - x0, .08, .012, { r: A.white, col: '#54595b' });
    for (let i = 0; i < 6; i++) { const x = lerp(-SW + .5, SW - .5, i / 5) * (i === 2 || i === 3 ? 1.12 : 1), yy = z => lerp(yf, yb, (zf - z) / (zf - zb)) - .1; B.prop.rod([x, 0, SF + .34], [x, yy(SF + .34), SF + .34], .06, '#e4e6e0', { sides: 8, rect: A.chip, ao: .6 }); B.prop.rod([x, yy(zf), zf], [x, yy(zb), zb], .055, '#c6cac5', { sides: 4, rect: A.white }); B.prop.rod([x, yy(SF + .3) - 1, SF + .34], [x, yy(SF - 1.4), SF - 1.4], .035, '#c6cac5', { sides: 4, rect: A.white }); post(x, SF + .34, .09, 5); blob(x, SF + .36, .3, .3); } for (const z of [SF - .6, SF - 2.6, SF - 4.4]) B.prop.rod([x0 + .1, lerp(yf, yb, (zf - z) / (zf - zb)) - .08, z], [x1 - .1, lerp(yf, yb, (zf - z) / (zf - zb)) - .08, z], .035, '#c6cac5', { sides: 4, rect: A.white });
    const sb = new Batch(), W = A.white; sb.box(0, .4, 0, .43, .045, .38, { r: W, under: 1, ao: .8 }).box(0, .44, -.18, .43, .33, .05, { r: W, ao: .8 }).box(0, 0, -.05, .07, .4, .16, { r: W, ao: .6, col: '#6a6e6e' }); const seats = []; for (let i = 0; i < 5; i++) for (const s of [-1, 1]) for (let k = 0; k < 24; k++) { if (rnd() < .035) continue; seats.push([s * (1.5 + k * .56), RH * (i + 1), SF - i * RD - .66, 1, R(-.03, .03), 1, k >> 2 & 1 ? pick(rnd, ['#4f5557', '#5b6163', '#484d50']) : pick(rnd, ['#eceae0', '#dfddd2', '#f3f1e8', '#d6d3c4'])]); } const im = Q.inst(sb.geometry(), M.prop, seats, 'seats'); im.receiveShadow = true;
  }

  /* ---------- the clubhouse, with a changing room and a kit store you can walk into ---------- */
  const lampLight = (dx, dz, bx, bz, amb, day, bulb, win) => (x, y, z) => { const d = hypot(x - dx, z - dz, (y - .9) * .6), b = hypot(x - bx, z - bz, y - 2.8), w = win ? .42 * exp(-hypot(x - win[0], (y - 2.4) * 1.3, max(0, abs(z - win[1]) - 1.6)) / 1.9) : 0; return amb + day * exp(-d / 2.3) + bulb / (1 + b * b * .4) + w; };
  const CX = -55.4, cz0 = -17, cz1 = 11, CH = 3.55, CF = frame(1, 0, CX, cz1), uz = z => cz1 - z;
  {
    const dd = { dado: [.95, '#8f938e'] }; Q.wallRun(CF, cz1 - cz0, 0, CH, '#f6f2e6', [{ c: uz(-9), w: 1.5, y0: 0, h: 2.4 }, { c: uz(4.8), w: 1.9, y0: 0, h: 2.5 }], dd); Q.wall(frame(0, 1, -66, cz1), 0, -66 * -1 + CX, 0, CH, '#ebe6d8', dd); Q.wall(frame(0, -1, CX, cz0), 0, 66 + CX, 0, CH, '#e4dfd2', dd); Q.wall(frame(-1, 0, -66, cz0), 0, cz1 - cz0, 0, CH, '#ddd8ca', dd); Q.hip(-66, CX, cz0, cz1, CH, .6, .46, '#f2dccd');
    for (const z of [-15.3, .4, 9.3]) Q.window(CF, uz(z), 1.05, 1.3, 1.25, { trim: '#c9c7bd', shut: '#3f5a4c' }); Q.door(CF, uz(-1.4), .1, .95, 2.15, '#3f5a4c', '#c9c7bd'); Q.doorway(CF, uz(-9), 1.5, 2.4, .22, '#3f5a4c', -1, 2.2); for (const s of [-1, 1]) { const p = CF.P(uz(4.8) + s * 1.42, 0, .06); B.prop.box(p[0], .05, p[2], .92, 2.4, .05, { ry: CF.ry, r: A.door, col: '#3f5a4c', under: 1 }); } fbox(B.prop, CF, uz(4.8), 2.5, 0, 2.1, .1, .1, { r: A.conc, col: '#c9c7bd', under: 1 });
    fbox(B.prop, CF, uz(-3.75), .98, 0, 1.5, 1.14, .06, { r: A.wood, col: '#7c6248', under: 1 }); fquad(B.prop, CF, uz(-3.75), 1.03, .066, 1.4, 1.04, A.papers, '#ffffff'); // noticeboard
    // a flat canopy on thin posts runs along the front
    B.wall.box(CX + 1.15, 3.02, (cz0 + cz1) / 2, 2.3, .16, cz1 - cz0, { k: 2.6, col: '#e6e2d6', under: 1, ao: .8 }); B.prop.box(CX + 2.32, 3.0, (cz0 + cz1) / 2, .04, .2, cz1 - cz0 + .06, { r: A.white, col: '#54595b', under: 1 }); for (const z of [-16.6, -11.4, -6.4, -.6, 2.6, 7.2, 10.7]) { B.prop.rod([CX + 2.1, 0, z], [CX + 2.1, 3.02, z], .055, '#eceae0', { sides: 8, rect: A.chip, ao: .6 }); post(CX + 2.1, z, .08, 3); blob(CX + 2.1, z, .26, .26); }
    B.prop.quad([CX, .02, cz1], [CX + 2.4, .02, cz1], [CX + 2.4, .02, cz0], [CX, .02, cz0], A.conc, '#cfccc0', [.8, 1, 1, .8], UP); Q.foot(CX + .02, cz1, CX + .02, cz0, 1, 0, 1.3); B.shade.quad([CX, .03, cz1], [CX + 2.6, .03, cz1], [CX + 2.6, .03, cz0], [CX, .03, cz0], [.52, .02, .98, .98], '#ffffff', null, UP);
    for (const [a, b] of [[cz0 - .1, -13.4], [-5, 1.8], [7.8, cz1 + .1]]) box(CX - .12, (a + b) / 2, .14, (b - a) / 2, CH); box(-60.8, cz1 + .1, 5.5, .14, CH); box(-60.8, cz0 - .1, 5.5, .14, CH);
    // changing room
    Q.room({ x0: -63.6, x1: CX - .22, z0: -13.2, z1: -5.2, H: 3.1, side: '+x', door: [-9, 1.5, 2.4], wall: [A.plast, '#f6f1e2'], dado: [1.8, A.tile, '#f4f7f4'], floor: [A.conc, '#c4bfb4'], ceil: [A.plast, '#e2ded2'], light: lampLight(CX - .2, -9, -59.6, -9.2, .34, .62, .5, [-63.5, -9.2]) });
    const I = Q.inBox, wd = { r: A.wood, col: '#b99a70' }; Q.inside = new Cloth(); const dk = '#565c5e';
    I(-59.6, .44, -12.92, 6.6, .06, .42, wd); I(-59.6, .44, -5.48, 6.6, .06, .42, wd); for (const z of [-12.92, -5.48]) for (const x of [-62.6, -60.6, -58.6, -56.6]) I(x, 0, z, .06, .44, .38, { col: dk }); I(-59.6, 1.92, -13.16, 6.6, .11, .04, wd); I(-59.6, 1.92, -5.24, 6.6, .11, .04, wd);
    const n = frame(0, 1, -63.6, -13.2), s = frame(0, -1, CX - .22, -5.2); for (let i = 0; i < 8; i++) { Q.inRod([-62.75 + i * .82, 1.98, -13.12], [-62.75 + i * .82, 2.01, -13], .012, '#4a4e50', 4); if (i !== 3) Q.shirt(Q.inside, n, .85 + i * .82, 1.98, .15, i % 2 ? '#f0eee4' : '#3a3e41', i % 2 ? '#3a3e41' : '#f0eee4', .98, 0, A.cloth, Q.lit); if (i % 3 !== 1) Q.shirt(Q.inside, s, .8 + i * .82, 1.98, .15, ['#7f2f2a', '#f0eee4', '#50657a', '#c4a862', '#f0eee4', '#3a3e41', '#6f8068', '#f0eee4'][i], '#e8e4d6', .95, 0, A.cloth, Q.lit); }
    for (const z of [-12.2, -10.9]) for (let y = 0; y < 2; y++) { I(-63.36, y * .98, z, .46, .96, 1.24, { col: y ? '#aab4b2' : '#9da8a6' }); for (const e of [-.32, .32]) { I(-63.12, y * .98 + .06, z + e, .02, .84, .56, { col: '#c3cccA'.toLowerCase() }); I(-63.1, y * .98 + .5, z + e + .2, .03, .06, .03, { col: '#5a5f60' }); } } box(-63.36, -11.55, .26, 1.3, 1.95); // lockers
    for (const [a, b] of [[-9.4, -8.2], [-8.0, -6.8]]) { I(-63.57, 2.06, (a + b) / 2, .03, .62, b - a, { col: '#eef6fb', k: 1.7, ao: 1 }); for (const q of [a, (a + b) / 2, b]) I(-63.55, 2.04, q, .05, .66, .05, { col: '#8f938e' }); } I(-63.55, 2, -8.1, .07, .06, 2.7, { col: '#c9c7bd' }); // frosted windows
    fquad(B.inside, frame(1, 0, -63.57, -5.2), 1.1, 1.98 - .9, .02, 1.4, 1.05, A.board, '#ffffff', [.8, .8, .9, .9]); // tactics board
    I(-60, .72, -9.1, 1.9, .1, .68, { col: '#6e4a3c' }); for (const x of [-60.8, -59.2]) for (const z of [-9.36, -8.84]) I(x, 0, z, .06, .72, .06, { col: dk }); I(-60.6, .82, -9.1, .5, .05, .42, { r: A.cloth, col: '#f2f0e6' }); I(-59.4, .82, -9, .3, .18, .22, { col: '#e8e6dc' }); I(-59.4, .87, -8.885, .12, .035, .012, { col: '#b8322c' }); I(-59.4, .83, -8.885, .035, .12, .012, { col: '#b8322c' }); box(-60, -9.1, .96, .36, .8); // table with a towel and the first-aid box
    for (const [x, z, c, r] of [[-61.6, -12.86, '#3a3e41', .1], [-58, -12.88, '#7a332c', -.15], [-57, -5.5, '#50657a', .1], [-60.9, -5.46, '#3a3e41', -.1]]) { I(x, .5, z, .56, .28, .28, { col: c, ry: r }); I(x, .77, z, .3, .05, .05, { col: '#e8e4d6', ry: r }); } for (let i = 0; i < 12; i++) I(-62.4 + (i >> 1) * 1.02 + (i & 1) * .14, .02, i % 4 < 2 ? -12.6 : -5.86, .095, .09, .26, { col: i % 5 ? '#232425' : '#e8e6dc' });
    for (const x of [-61.4, -57.8]) { I(x, 3.0, -9.2, .16, .07, 1.5, { col: '#f7fbff', k: 1.9, ao: 1 }); } const bm = (dx, dc, w, h) => B.beam.quad([dx, .025, dc - w], [dx - h * 1.4, .025, dc - w - h * .84], [dx - h * 1.4, .025, dc + w - h * .84], [dx, .025, dc + w], D.sunbeam, '#a89878', null, UP); bm(CX - .24, -9, .72, 2.3);
    // kit store: a rack of balls, cones, bibs, goal nets
    Q.room({ x0: -61, x1: CX - .22, z0: 2, z1: 7.6, H: 3.1, side: '+x', door: [4.8, 1.9, 2.5], wall: [A.plast, '#e9e4d6'], floor: [A.conc, '#bab5aa'], ceil: [A.plast, '#d6d2c6'], light: lampLight(CX - .2, 4.8, -58.4, 4.8, .32, .75, .42) });
    const J = Q.inBox; for (const z of [2.6, 4, 5.4, 6.9]) for (const x of [-60.86, -60.4]) J(x, 0, z, .05, 2.2, .05, { col: dk }); for (const y of [.3, .92, 1.54, 2.14]) { J(-60.63, y, 4.75, .5, .04, 4.4, { r: A.rust, col: '#c8d0ce' }); if (y < 1.6) for (let i = 0; i < 16; i++) { if ((i * 5 + round(y * 9)) % 7 === 0) continue; const z = 2.75 + i * .265, x = -60.63 + (i % 2 ? .05 : -.05); Q.ball(x, y + .15, z, .11, C('#efede4').clone().multiplyScalar(Q.lit(x, y, z)), B.inside); } } for (let i = 0; i < 4; i++) J(-60.63, 2.18, 3 + i * 1.1, .4, .3, .8, { col: ['#c9b48a', '#8fa0a4', '#c9b48a', '#a4604a'][i] });
    for (let i = 0; i < 7; i++) { const k = Q.lit(-57.4, .5, 2.6); B.inside.lathe(-57.4, .02 + i * .09, 2.55, [[.14, 0], [.09, .16], [.05, .3], [.03, .4], [.001, .405]], 10, C('#d8622c').clone().multiplyScalar(k), { rect: A.white, ao: .8 }); } J(-57.4, 0, 2.55, .34, .03, .34, { col: '#d8622c' }); J(-58.6, 0, 7.24, .9, .5, .5, { r: A.wood, col: '#b99a70' }); for (let i = 0; i < 6; i++) J(-58.85 + i * .1, .42, 7.24 + (i % 2) * .1, .2, .14, .3, { r: A.cloth, col: ['#d6c23c', '#c94b2f', '#d6c23c'][i % 3], ry: i }); J(-57, 0, 7.2, .7, .34, .6, { r: A.cloth, col: '#f0f0ea', ry: .2 }); box(-60.63, 4.75, .3, 2.3, 2.3); box(-58.6, 7.24, .46, .26, .5); post(-57.4, 2.55, .2, 1); bm(CX - .24, 4.8, .92, 2.4);
    for (const z of [.4]) { B.prop.rod([-54.1, 0, z], [-54.1, 0, z], .01, '#fff'); } Q.bench(CX + .5, -14.8, PI / 2, 1.9, '#a98d68', true); Q.bench(CX + .5, 9.2, PI / 2, 1.7, '#a98d68', true);
  }

  /* ---------- edges: volcanic wall under the bank, a white wall by the road, a low wall in the east ---------- */
  const topN = x => 1.85 + .3 * (N(x / 64 + 1, .3, 20) - .5), bw = (F, L, top, o = {}) => { const n = round(L / 2.4); for (let i = 0; i < n; i++) { const a = L * i / n, b = L * (i + 1) / n, s = R(.88, 1.08), ta = top(a), tb = top(b); B.stone.quad(F.P(a, -.1, 0), F.P(b, -.1, 0), F.P(b, tb, -.12), F.P(a, ta, -.12), [a / 2.4, 0, b / 2.4, (ta + tb) / 4.8], '#eef0ea', [.52 * s, .52 * s, s, s]); const c = F.P((a + b) / 2, 0, -.3); B.stone.box(c[0], (ta + tb) / 2 - .08, c[2], L / n + .04, R(.16, .24), .5, { ry: F.ry, k: 1.7, col: '#cfd0c8' }); } };
  bw(frame(0, 1, -56, -36), 40.7, u => topN(u)); bw(frame(0, 1, SW + .3, -36), 40, u => topN(u + 70)); Q.foot(-55.4, -35.95, -15.3, -35.95, 0, 1, 1); Q.foot(15.3, -35.95, 54, -35.95, 0, 1, 1); box(-35.7, -36.2, 20.3, .3, 2.4); box(34.8, -36.2, 19.5, .3, 2.4);
  bw(frame(-1, 0, 53.4, -36), 56, () => 1.15); bw(frame(-1, 0, 53.4, 23.8), 15, () => 1.15); Q.foot(53.35, -36, 53.35, 20, -1, 0, .8); Q.foot(53.35, 24, 53.35, 38, -1, 0, .8); box(53.6, -8, .28, 28, 1.6); box(53.6, 31, .28, 7.2, 1.6); box(53.7, 22, .1, 2, 1.6, 0, { noCam: true });
  for (const [a, b] of [[-55.4, -23], [-17, 54]]) { const L = b - a; Q.wall(frame(0, -1, b, 37.8), 0, L, 0, 1.55, '#f3f0e4', { eave: .95 }); B.wall.box((a + b) / 2, 0, 38, L, 1.5, .36, { k: 2.6, col: '#e9e5d8', skip: '-z' }); B.prop.box((a + b) / 2, 1.5, 37.98, L + .06, .09, .52, { r: A.conc, col: '#d5d2c6', under: 1 }); Q.foot(a, 37.78, b, 37.78, 0, -1, .8); box((a + b) / 2, 38, L / 2, .2, 1.7); for (let i = 0; i < L / 7; i++) fquad(B.decal, frame(0, -1, b, 37.79), 2 + i * 7 + R(-1, 1), .35, .01, R(1.5, 3), 1.1, D.drip, '#ffffff'); }
  Q.wall(frame(1, 0, CX, 38), 0, 27, 0, 1.55, '#f3f0e4', { eave: .95 }); box(CX - .1, 24.5, .14, 13.5, 1.7); B.wall.box(CX - .2, 1.48, 24.5, .5, .09, 27, { k: 2.6, col: '#d5d2c6', under: 1 }); bw(frame(1, 0, CX, -17), 19, () => 1.6); box(CX - .1, -26.5, .14, 9.5, 2);
  { // road gate: two pillars, iron bars, one leaf open
    const F = frame(0, -1, -17, 37.9); for (const u of [0, 6]) { fbox(B.wall, F, u, 0, -.35, .7, 2.6, .7, { col: '#f3f0e4', k: 2.6, skip: '', ao: .6 }); fbox(B.prop, F, u, 2.6, -.42, .84, .12, .84, { r: A.conc, col: '#d5d2c6', under: 1, skip: '' }); const p = F.P(u, 0, 0); blob(p[0], p[2], .8, .8); box(p[0], p[2], .36, .36, 2.7); }
    for (const [u, a] of [[.35, .1], [5.65, -.1]]) { const c = cos(a), s = sin(a), sg = u < 3 ? 1 : -1, P = (d, y) => F.P(u + sg * d * c, y, -abs(d * s) - .1); for (const y of [.15, 1.1, 2]) B.prop.rod(P(0, y), P(2.6, y), .028, '#3f5a4c', { sides: 5, rect: A.white }); for (let i = 0; i <= 17; i++) B.prop.rod(P(i * 2.6 / 17, .15), P(i * 2.6 / 17, i % 17 ? 2.12 : 2.2), i % 17 ? .011 : .032, '#3f5a4c', { sides: 4, rect: A.white }); } box(-20, 38, 3, .08, 2.2); }
  for (const z of [20, 24]) { B.wall.box(53.6, 0, z, .5, 1.7, .5, { k: 2.6, col: '#f3f0e4', ao: .6 }); blob(53.6, z, .6, .6); box(53.6, z, .26, .26, 1.7); } B.prop.box(53.9, .1, 22.6, .05, 1.1, 2.2, { ry: .5, r: A.door, col: '#3f5a4c', under: 1 });

  /* ---------- the training corner ---------- */
  for (let i = 0; i < 8; i++) Q.cone(20 + i * 2, 34.3); for (let i = 0; i < 6; i++) B.prop.lathe(17.4 + (i % 3) * .75, 0, 36 + (i > 2 ? .55 : 0), [[.1, 0], [.045, .055], [.04, .055]], 10, i % 2 ? '#f0f0e8' : '#d6c23c', { rect: A.white });
  { const x = 15, z = 35.4; for (const u of [-.95, .95]) for (const d of [-.24, .24]) B.prop.rod([x + u, 0, z + d], [x + u, 1.25, z + d * .6], .022, '#6d7472', { sides: 6, rect: A.white }); for (const y of [.28, .66, 1.04]) { for (const d of [-.13, .13]) B.prop.rod([x - .95, y, z + d], [x + .95, y, z + d], .014, '#6d7472', { sides: 5, rect: A.white }); for (let i = 0; i < 7; i++) if ((i + round(y * 3)) % 4) Q.ball(x - .78 + i * .26, y + .085, z); } blob(x, z, 1.35, .6); box(x, z, 1, .28, 1.2, 0, { noCam: true }); }
  for (const [x, z] of [[13.2, 34.2], [13.6, 34.5], [-23.4, 30.6], [47.4, -4.6]]) { Q.ball(x, .11, z); blob(x, z, .17, .17); } for (const x of [-13.4, 13.1]) { B.prop.box(x, 0, 32.9, .6, .3, .4, { r: A.white, col: '#3f5a4c', ao: .55 }); for (let i = 0; i < 6; i++) B.prop.lathe(x - .2 + (i % 3) * .2, .22, 32.8 + (i > 2 ? .18 : 0), [[.035, 0], [.035, .17], [.015, .2], [.015, .235], [.001, .24]], 8, '#dfeee6', { rect: A.white }); blob(x, 32.9, .5, .36); box(x, 32.9, .3, .2, .4); }
  for (let i = 0; i <= 9; i++) B.prop.box(38 + i * .45, .003, 34.3, .04, .015, .5, { r: A.white, col: '#e9e4c8' }); for (const q of [-1, 1]) B.prop.box(40.02, .003, 34.3 + q * .25, 4.1, .015, .03, { r: A.white, col: '#d6c23c' });
  { // flagpole by the clubhouse: a plain two-colour flag
    const x = -51.6, z = 13.4; B.prop.lathe(x, 0, z, [[.24, 0], [.24, .3], [.06, .32], [.045, 4], [.03, 8]], 10, '#e4e6e0', { rect: A.white, ao: .6 }); post(x, z, .2, 6); blob(x, z, .5, .5); for (const [k, c] of [[0, '#f3f1e8'], [1, '#3a3e41']]) Q.cloth.patch(9, 3, (u, v, o) => { o[0] = x + .05 + u * 1.9; o[1] = 7.8 - (k + v) * .55 - u * .1; o[2] = z; o[3] = -u * 1.1; o[4] = lerp(A.cloth[0], A.cloth[2], u); o[5] = lerp(A.cloth[3], A.cloth[1], v); }, c); }

  /* ---------- plants ---------- */
  const tl = []; for (let i = 0; i < 1500; i++) { const s = i % 7, x = s < 2 ? R(-55, 53) : s === 2 ? R(50, 53.2) : s === 3 ? (rnd() < .5 ? R(-49.4, -46) : R(46, 49.5)) : R(-49, 49), z = s === 0 ? -35.9 + pow(rnd(), 2) * 2.4 : s === 1 ? 37.7 - pow(rnd(), 2) * 1.8 : s === 2 ? R(-35, 37) : s === 3 ? R(-31, 31) : (rnd() < .5 ? -1 : 1) * R(29.2, 31.5); if (abs(x) < 16 && z < -33.4) continue; if (abs(x + 20) < 2.8 && z > 29) continue; if (abs(z - 22) < 1.6 && x > 49) continue; if (x < -46 && abs(z + 9) < 2.4) continue; const q = R(.12, .34) * (s < 2 ? 1.35 : 1); tl.push([x, 0, z, q * 1.4, rnd() * 3, q, pick(rnd, ['#a3b468', '#8da556', '#b9ba78', '#7f9a4c', '#c4bd84'])]); }
  for (let i = 0; i < 260; i++) { const x = R(-56, 54), z = -36.6 - rnd() * 2.6; if (abs(x) < 16) continue; const q = R(.3, .75); tl.push([x, 1.75, z, q * 1.2, rnd() * 3, q, pick(rnd, ['#8da556', '#7f9a4c', '#b9ba78'])]); }
  const tufts = Q.inst(Q.tuft(), M.leaf, tl, 'tufts');
  for (let i = 0; i < 24; i++) { const x = (i % 2 ? 1 : -1) * R(17, 52); B.leaf.leaves(rnd, x, R(.3, 1.8), -35.94, .3, .22, .14, 9, .5, K.FOL.fern, '#5f8246', '#88a45c', { lo: -.2, dark: .6 }); }
  for (let i = 0; i < 17; i++) { const z = -33 + i * 4.2; if (abs(z - 22) < 3.4) continue; Q.bush(55, 1.3, z, 1.4, 1.15, 2.3, i % 4 === 1 ? K.FOL.boug.slice(1) : K.FOL.leaf, '#6f8f56', '#a2b678', 42); } // hedge over the east wall (hydrangeas and laurel)
  const pine = () => { const b = new Batch(), h = R(8.5, 11), lx = R(-.5, .5), lz = R(-.4, .4), P = t => [lx * t, h * t, lz * t]; b.rod([0, -.6, 0], P(.55), .24, '#e0c8b0', { sides: 7, r1: .16, rect: K.FOL.bark, ao: .5 }).rod(P(.55), P(.96), .16, '#c9b49e', { sides: 6, r1: .05, rect: K.FOL.bark }); const L = [[...P(1), .8]]; for (let i = 0; i < 9; i++) { const t = .45 + .5 * i / 9, a = i * 2.4, d = lerp(2.3, .9, i / 9); L.push([lx * t + cos(a) * d, h * t + R(.1, .5), lz * t + sin(a) * d, lerp(1.15, .8, i / 9)]); b.rod(P(t - .04), [lx * t + cos(a) * d, h * t + .1, lz * t + sin(a) * d], .06, '#b9a48e', { sides: 4, r1: .02, rect: K.FOL.bark }); } for (const q of L) { b.lobe(rnd, q[0], q[1], q[2], 1.05 * q[3], .5 * q[3], 1.05 * q[3], K.FOL.dense, '#7f9a68', 7, 3); b.leaves(rnd, q[0], q[1] + .1, q[2], 1.35 * q[3], .75 * q[3], 1.35 * q[3], 18, 1.15, K.FOL.pine, '#6f8f58', '#9ab47a', { lo: -.7, dark: .5 }); } return b.geometry(); };
  const laurel = () => { const b = new Batch(), h = R(2.4, 3.2); b.rod([0, -.6, 0], [.2, h, .1], .3, '#c4b8a6', { sides: 7, r1: .2, rect: K.FOL.bark, ao: .5 }); const L = [[.2, h + 2.9, .1, 1.15]]; for (let i = 0; i < 6; i++) { const a = i * 1.05 + R(-.3, .3), d = R(1.3, 2); L.push([.2 + cos(a) * d, h + R(.8, 2.2), .1 + sin(a) * d, R(.9, 1.15)]); } for (const q of L) { b.rod([.2, h, .1], [q[0], q[1], q[2]], .13, '#c4b8a6', { sides: 5, r1: .04, rect: K.FOL.bark }); b.lobe(rnd, q[0], q[1], q[2], 1.12 * q[3], .95 * q[3], 1.12 * q[3], K.FOL.dense, '#7c9a5c', 8, 4); b.leaves(rnd, q[0], q[1], q[2], 1.42 * q[3], 1.2 * q[3], 1.42 * q[3], 34, .95, K.FOL.leaf, '#5f7f45', '#8fa862', { lo: -.85, dark: .45 }); } return b.geometry(); };

  /* ---------- mountains, forest, cloud ---------- */
  const far = (x, z) => {
    if (x > -66.5 && x < 53.9 && z > -36.4 && z < 38.4) return -1.4;
    const dn = max(0, -36.2 - z), ds = max(0, z - 38), de = max(0, x - 53.8), dw = max(0, -66.2 - x), side = max(de, dw) * (1 - .75 * sm(0, 260, ds)), u = Math.sqrt(dn * dn + side * side * .62);
    const w1 = N.fbm(x / 1500 + .5, z / 1500 + .5, 14, 4), r = 1 - abs(2 * w1 - 1), r2 = 1 - abs(2 * N.fbm(x / 700 + .2, z / 700 + .7, 16, 3) - 1), k = sm(24, 330, u);
    return 1.6 * sm(0, .5, dn) + .1 * min(u, 60) + k * (70 + 210 * r * r + 60 * r2) - (1 - sm(0, 120, side)) * (.7 * sm(0, 3, ds) + ds * .2) + sm(20, 90, u) * 7 * (r2 - .5);
  };
  {
    const xs = [-66.6, -66.3, 53.8, 54], zs = [-36.5, -36.3, 38.3, 38.6]; for (let i = -16; i <= 16; i++) xs.push(i * 7); for (let i = 1; i <= 34; i++) { const d = 112 + i * 11 + pow(i, 2) * .25; xs.push(-d, d); } for (let i = -5; i <= 5; i++) zs.push(i * 7); for (let i = 1; i <= 46; i++) zs.push(-38 - i * 9.5 - i * i * .04); for (let i = 1; i <= 14; i++) zs.push(40 + pow(i, 1.6) * 8); const num = (a, b) => a - b; xs.sort(num); zs.sort(num);
    const f1 = C('#5c7a48'), f2 = C('#48663c'), gr = C('#93a163'), rk = C('#8f8474'); Q.terrain(xs, zs, far, (t, x, y, z, ny) => { const n = N.fbm(x / 300 + .5, z / 300 + .5, 18, 3), m = N.fbm(x / 500 + .1, z / 500 + .8, 11, 3); t.copy(f1).lerp(f2, n).lerp(gr, sm(.5, .62, m) * .8).lerp(rk, sm(.62, .5, ny + (n - .5) * .3) * .85); if (hypot(x, z) < 90) t.lerp(gr, .4); }, K.lam({ map: scrub }), 26, 'mountains');
    const p1 = [], p2 = [], put = (l, x, z, s) => { if (x > -67.5 && x < 55.5 && z > -39.2 && z < 40) return; if (abs(x + 20) < 6 && z > 38 && z < 80) return; l.push([x, far(x, z) - .3, z, s, rnd() * 6.28, s * R(.88, 1.14), pick(rnd, ['#ffffff', '#e6ecd8', '#f4f0dc'])]); };
    for (let i = 0; i < 40; i++) put(i % 3 ? p1 : p2, R(-62, 58), R(-60, -41), R(.8, 1.15)); for (let i = 0; i < 22; i++) { put(i % 2 ? p1 : p2, R(-90, -69), R(-36, 46), R(.8, 1.15)); put(i % 2 ? p2 : p1, R(58, 84), R(-40, 46), R(.75, 1.1)); } for (let i = 0; i < 12; i++) put(p2, R(-60, 60), R(43, 60), R(.7, .95)); for (const [x, z] of [[-18, -41.5], [-24, -43], [18.5, -41.5], [25, -42.5], [-6, -43], [7, -43.5]]) put(p1, x, z, 1);
    const L1 = p1.length >> 1, a = Q.inst(pine(), M.leaf, p1.slice(0, L1), 'pineA'), b = Q.inst(pine(), M.leaf, p1.slice(L1), 'pineB'), c = Q.inst(laurel(), M.leaf, p2, 'laurel'); void a; void b; void c;
    const g = new Batch(); g.lobe(rnd, 0, .45, 0, 1, .9, 1, [0, 0, 2, 1], '#ffffff', 6, 3); const L = []; for (let i = 0; i < 4200 && L.length < 1250; i++) { const w = rnd() < .55 ? 130 : 330, x = R(-w, w), z = R(-w * 1.15, w * .42); if (max(abs(x + 6) - 62, abs(z) - 38) < 22) continue; const m = N.fbm(x / 500 + .1, z / 500 + .8, 11, 3); if (m > .56) continue; const k = R(2.4, 5.4); L.push([x, far(x, z), z, k, rnd() * 6, k * R(.9, 1.5), pick(rnd, ['#4d6b3e', '#5a7a46', '#64824c', '#415c37'])]); } Q.groves = Q.inst(g.geometry(), K.lam({ map: scrub }), L, 'groves');
    const cl = cloudTex(K, rnd, N), mk = (list, op, nm, order) => { const h = new Batch(); for (const [x, y, z, w, q] of list) { const d = hypot(x, z) || 1, ux = -z / d * w, uz = x / d * w; h.quad([x + ux, y - q, z + uz], [x - ux, y - q, z - uz], [x - ux, y + q, z - uz], [x + ux, y + q, z + uz], [0, 0, 1, 1], '#ffffff'); } const m = h.mesh(new THREE.MeshBasicMaterial({ map: cl, color: '#eef3f4', transparent: true, opacity: op, depthWrite: false, fog: false, side: THREE.DoubleSide }), nm); m.frustumCulled = false; m.renderOrder = order; group.add(m); return m; };
    Q.c1 = mk([[-230, 150, -300, 190, 44], [60, 172, -330, 230, 46], [280, 140, -250, 170, 40], [-60, 118, -270, 150, 22], [-330, 120, -90, 150, 36], [330, 118, -60, 150, 34]], .92, 'cloud', 1); Q.c2 = mk([[-120, 74, -210, 130, 15], [130, 66, -190, 140, 14], [10, 96, -240, 160, 14], [-190, 48, -90, 80, 10], [180, 44, -80, 80, 10], [-60, -2, 150, 180, 16], [130, -4, 170, 180, 17]], .6, 'mist', 2);
  }
  // a few farmhouses on the lower slopes
  { const sp = []; for (const [x, z] of [[-96, -84], [-118, -60], [-88, -118], [96, -92], [112, -58], [84, -124], [128, -112], [-112, 6], [104, 12], [-40, -128], [44, -132], [-120, 44], [90, 60], [30, 78], [-52, 84]]) sp.push([x, far(x, z), z]); Q.town(sp, ['#f3ede0', '#ece2ca', '#f2efe4', '#e6d3bc'], M.roof); }

  /* ---------- assemble ---------- */
  Q.finish({ netCol: '#f4f4ee' }); group.add(Q.inside.mesh(new THREE.MeshBasicMaterial({ map: A.map, vertexColors: true, side: THREE.DoubleSide }), 'insidecloth'));
  const wisps = Q.drift(20, { x0: -50, x1: 54, z0: -30, z1: 36, y0: .3, y1: 1.4, size: 8, col: '#e8f0f2', op: .1, v: .7, bob: .2 }), motes = Q.drift(70, { x0: -46, x1: 50, z0: -28, z1: 34, y0: .2, y1: 3, size: .05, col: '#fff6dc', op: .5, v: .35, add: true });
  const birds = Q.birds(9, { size: .3, x: 4, z: -14, rx: 34, rz: 20, y0: 6, y1: 13, dy: 2, speed: .26, flap: 15, glide: .1, col: '#23282c' }), hawk = Q.birds(2, { size: .85, x: 10, z: -90, rx: 46, rz: 24, y0: 40, y1: 52, dy: 3, speed: .1, flap: 4, glide: -.6, loop: 1, col: '#4a4034' });
  group.traverse(o => { o.updateMatrix(); }); birds(0); hawk(0);

  const at = (x, z, yaw) => ({ x, y: height(x, z), z, yaw });
  const boy = (o = {}) => Object.assign({ age: 'child', child: true, clothes: 'kit', shirt: '#f0eee4', shirt2: '#2b2e30', pattern: 'stripes', shorts: '#2b2e30', socks: '#2b2e30', trim: '#2b2e30', number: '', boots: '#232425' }, o), grown = (shirt, shorts, o = {}) => Object.assign({ age: 'adult', clothes: 'casual', shirt, shorts, number: '' }, o);
  return run(Q, {
    thin: [tufts, Q.groves], motes: [motes, wisps], life: [birds, hawk, t => { Q.c1.position.x = sin(t * .012) * 34; Q.c1.updateMatrix(); Q.c2.position.x = sin(t * .017 + 1) * 40; Q.c2.updateMatrix(); }],
    world: {
      style: 'nacional', surface: 'grass', spawn: { x: -20, z: 34.6, yaw: -.3 }, bounds: { x0: -63.5, x1: 53, z0: -39, z1: 37.4 }, sky, light,
      anchors: { gate: at(-20, 35.8, PI), shed: at(-52.6, 4.8, PI / 2), changing: at(-52.6, -9, PI / 2), bench: at(-9, 32.4, PI), touchline: at(0, 29.3, 0), pitch: at(0, 0, 0), passing: at(-13, 6, -PI / 2), shoot: at(29, 0, -PI / 2), sprintStart: at(-20, 21, -PI / 2), sprintEnd: at(20, 21, -PI / 2), board: at(-53, -3.75, PI / 2), exit: at(51.2, 22, -PI / 2) },
      people: [
        { x: 3.2, z: -12.6, yaw: PI + .1, role: 'coach', kit: grown('#2f4a3c', '#2b2e30') },
        ...[[-5.4, -7.6, .3], [-3.3, -7, .15], [-1.2, -7.4, .05], [.9, -6.9, -.05], [3, -7.5, 0], [5.1, -7, -.15], [7.2, -7.6, -.3]].map(([x, z, a], i) => ({ x, z, yaw: a, role: 'teammate', kit: boy(i % 3 === 2 ? { shirt: '#d6c23c', pattern: 'plain' } : {}) })),
        { x: -30, z: 32.6, yaw: 0, role: 'father', kit: grown('#7c8794', '#4a4038') }, { x: -28.6, z: 32.7, yaw: .15, role: 'friend', kit: grown('#5b5348', '#33363a', { clothes: 'coat' }) },
        { x: -4.6, z: -34.7, yaw: PI, role: 'friend', kit: grown('#8f5a4a', '#3c4654', { long: true, clothes: 'dress' }) }, { x: 3.4, z: -35.6, yaw: PI + .2, role: 'friend', kit: grown('#50657a', '#3a3a40') }, { x: 6.2, z: -34.7, yaw: PI - .1, role: 'friend', kit: grown('#8a8468', '#40382f') }
      ]
    }
  });
};

G.worlds.pitch = (opts = {}) => opts.style === 'nacional' ? nacional() : andorinha();
})();
