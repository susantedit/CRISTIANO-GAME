/* The stadiums: one parametric bowl, six clearly different characters.
   Pitch 105 x 68 on X, tunnel under the south (+Z) stand. Everything static is
   merged; the crowd, flags, flashes and rain are animated in shaders only. */
(() => {
'use strict';
const G = window.G = window.G || {};
G.worlds = G.worlds || {};
const PI = Math.PI, C = h => new THREE.Color(h), V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const sstep = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };

/* ---------- merged geometry builder ---------- */
class Builder {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; }
  vert(p, n, u, v, c) { this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.u.push(u, v); this.c.push(c.r, c.g, c.b); }
  // counter-clockwise a b c d; uv rect [u0,v0,u1,v1]; cols one colour or four
  quad(a, b, c, d, col, uv, nor) {
    let n = nor;
    if (!n) { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; const l = Math.hypot(...n) || 1; n = [n[0] / l, n[1] / l, n[2] / l]; n = [n, n, n, n]; }
    const k = Array.isArray(col) ? col : [col, col, col, col], w = uv || [0, 0, 1, 1];
    const V4 = [[a, w[0], w[1]], [b, w[2], w[1]], [c, w[2], w[3]], [d, w[0], w[3]]];
    for (const i of [0, 1, 2, 0, 2, 3]) this.vert(V4[i][0], n[i], V4[i][1], V4[i][2], k[i]);
  }
  quad2(a, b, c, d, col, uv) { this.quad(a, b, c, d, col, uv); this.quad(b, a, d, c, col, uv); }
  // box centred on x,z with its base at y; rot about Y as in Object3D
  box(x, y, z, sx, sy, sz, col, rot = 0, bottom = false) {
    const co = Math.cos(rot), si = Math.sin(rot), P = (a, b, c) => [x + a * co * sx / 2 + c * si * sz / 2, y + b * sy, z - a * si * sx / 2 + c * co * sz / 2];
    const q = (a, b, c, d) => this.quad(P(...a), P(...b), P(...c), P(...d), col);
    q([-1, 0, 1], [1, 0, 1], [1, 1, 1], [-1, 1, 1]); q([1, 0, -1], [-1, 0, -1], [-1, 1, -1], [1, 1, -1]);
    q([1, 0, 1], [1, 0, -1], [1, 1, -1], [1, 1, 1]); q([-1, 0, -1], [-1, 0, 1], [-1, 1, 1], [-1, 1, -1]);
    q([-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]);
    if (bottom) q([-1, 0, -1], [1, 0, -1], [1, 0, 1], [-1, 0, 1]);
  }
  beam(a, b, r, col, sides = 4, r2 = r) {
    const d = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), s = Math.abs(d.y) > .9 ? V(1, 0, 0) : V(0, 1, 0), u = V().crossVectors(d, s).normalize(), v = V().crossVectors(u, d).normalize();
    const ring = i => { const t = (i + .5) / sides * PI * 2, x = Math.cos(t), y = Math.sin(t); return [u.x * x - v.x * y, u.y * x - v.y * y, u.z * x - v.z * y]; };
    for (let i = 0; i < sides; i++) {
      const n0 = ring(i), n1 = ring(i + 1), at = (p, n, k) => [p[0] + n[0] * k, p[1] + n[1] * k, p[2] + n[2] * k];
      const nor = sides > 5 ? [n0, n1, n1, n0] : null;
      this.quad(at(a, n0, r), at(a, n1, r), at(b, n1, r2), at(b, n0, r2), col, null, nor);
    }
  }
  geo() {
    const g = new THREE.BufferGeometry();
    [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['color', this.c, 3]].forEach(([k, a, s]) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)));
    return g;
  }
  mesh(mat, name) { const m = new THREE.Mesh(this.geo(), mat); m.name = name; m.matrixAutoUpdate = false; return m; }
}

/* ---------- the six styles ---------- */
const TR = .8;
const DUSK_P = { top: '#1c3160', horizon: '#f0a04a', bottom: '#1a1410', glow: '#ffb050', glowDir: [-1, .1, -.25], stars: .05, clouds: .55 };
const DUSK_R = { top: '#152a58', horizon: '#dd8450', bottom: '#1a130e', glow: '#ff8a48', glowDir: [1, .08, -.35], stars: .2, clouds: .2 };
const NIGHT = { top: '#04070e', horizon: '#18222f', bottom: '#05070a', glow: '#000000', glowDir: [0, .1, 1], stars: .55, moon: false };
const LN = { sun: .8, sunColor: '#f3f6ff', sunDir: [.35, 1, .3], hemi: .5, hemiSky: '#b4c4d8', hemiGround: '#28301f', exposure: 1.05, fog: '#141c26', fogDensity: .0036 };
const STYLES = {
  oldtrafford: {
    grass: [.76,.49,.8],    hx: 60, hz: 42, r0: 9, pal: ['#c4161c', '#c4161c', '#f2efe9', '#1b1b1d'], seat: ['#a31218', '#a31218', '#8f0f15'], letter: '#e8e4dc',
    tiers: [{ d0: 1.2, y0: 1, ri: .4, rows: 22 }, { d0: 15, y0: 13.4, ri: .54, rows: { S: 11, SW: 11, W: 20, NW: 20, N: 31, NE: 20, E: 20, SE: 11 } }],
    wall: '#7f1216', concrete: '#7d7f82', back: '#3a2523', steel: '#eceff0', facade: 'brick', run: '#3c5a30',
    sky: { ...NIGHT, horizon: '#222a33', stars: .1, clouds: .8 }, light: { ...LN, fog: '#1b232c', fogDensity: .0052, sun: .72 }, flood: 1, rain: true
  },
  bernabeu: {
    grass: [.68,.44,.72],    hx: 59.5, hz: 41.5, r0: 14, pal: ['#f4f4f2', '#f4f4f2', '#e9e9ee', '#2a3f8f'], seat: ['#1f3f9a', '#e4e6ea', '#1f3f9a'], letter: '#ffffff',
    tiers: [{ d0: 1.2, y0: 1, ri: .42, rows: 18 }, { d0: 13, y0: 11.6, ri: .54, rows: 14 }, { d0: 21.5, y0: 22.4, ri: .64, rows: 14 }, { d0: 30, y0: 34.6, ri: .72, rows: 14 }],
    wall: '#e6e8ec', concrete: '#9a9da3', back: '#c3c8d0', steel: '#f4f6f8', facade: 'bands', run: '#46703a',
    sky: { ...NIGHT }, light: { ...LN, sun: .85, fog: '#18202c' }, flood: 1.1
  },
  turin: {
    grass: [.74,.47,.78],    hx: 57.5, hz: 38, r0: 7, pal: ['#f1f1f1', '#17171a', '#17171a', '#d9d9d9'], seat: ['#ececec', '#1b1b1e'], letter: '#ffffff',
    tiers: [{ d0: 1.2, y0: 1, ri: .46, rows: 20 }, { d0: 14.5, y0: 13.6, ri: .62, rows: 15 }],
    wall: '#141416', concrete: '#8b8c8f', back: '#1c1c20', steel: '#f2f2f2', facade: 'panels', run: '#41672f',
    sky: { ...NIGHT, top: '#050913', horizon: '#1e2c44' }, light: { ...LN, fog: '#141b27' }, flood: 1
  },
  portugal: {
    grass: [1.15,.95,2.1],    hx: 60, hz: 42, r0: 17, pal: ['#c8102e', '#046a38', '#c8102e', '#f3cf2a'], seat: ['#b01026', '#0a6b3a', '#b01026'], letter: '#f5d34a',
    tiers: [{ d0: 1.2, y0: 1, ri: .42, rows: 24 }, { d0: 20.5, y0: 13, ri: .56, rows: { S: 20, SW: 12, W: 9, NW: 12, N: 20, NE: 12, E: 9, SE: 12 } }],
    wall: '#0a5a30', concrete: '#b4a692', back: '#cfc3ae', steel: '#f3efe6', facade: 'panels', run: '#4d6a34',
    sky: DUSK_P, light: { ...LN, sun: 1.05, sunColor: '#ffcf94', sunDir: [-1, .62, -.3], hemi: .62, hemiSky: '#e8b98c', hemiGround: '#4a3f28', fog: '#c98f55', fogDensity: .0024, exposure: 1.02 }, flood: .35
  },
  riyadh: {
    grass: [1.2,1,2.2],    hx: 59, hz: 41, r0: 12, pal: ['#fcd116', '#fcd116', '#1f3a93', '#f4f1e6'], seat: ['#f0c419', '#22409c', '#f0c419'], letter: '#fff3b0',
    tiers: [{ d0: 1.2, y0: 1, ri: .4, rows: 24 }, { d0: 20.6, y0: 12.4, ri: .5, rows: 7 }],
    wall: '#22409c', concrete: '#cbb48f', back: '#d9c39c', steel: '#ead9b8', facade: 'lattice', run: '#5b6c39',
    sky: DUSK_R, light: { ...LN, sun: .95, sunColor: '#ffc08c', sunDir: [1, .6, -.35], hemi: .58, hemiSky: '#dba887', hemiGround: '#5a4630', fog: '#a8714e', fogDensity: .003, exposure: 1.02 }, flood: .45
  },
  final: {
    grass: [.7,.45,.74],    hx: 60, hz: 42, r0: 18, pal: ['#efe9da', '#c9a24a', '#c8102e', '#17181b'], seat: ['#2a2b2f', '#232427', '#3a3425'], letter: '#e9c874',
    tiers: [{ d0: 1.2, y0: 1, ri: .4, rows: 22 }, { d0: 16, y0: 13.8, ri: .5, rows: 9 }, { d0: 20, y0: 22.8, ri: .62, rows: 32 }],
    wall: '#17181b', concrete: '#5c5d61', back: '#141518', steel: '#3b3c41', facade: 'panels', run: '#33502a',
    sky: { ...NIGHT, top: '#020308', horizon: '#0c0f16', stars: .9 }, light: { ...LN, sun: .85, hemi: .5, fog: '#0c0e13', fogDensity: .003, sunColor: '#fff6e6' }, flood: 1.15, dark: true
  }
};

/* ---------- textures (cached where they do not depend on options) ---------- */
let detailTex, crowdTex, seatTex;
function getDetail() { // mown grass blades around mid grey, tiles, sampled at two scales
  return detailTex || (detailTex = G.canvasTex(512, 512, (g, W, H) => {
    const r = G.rng(11); g.fillStyle = 'rgb(118,122,112)'; g.fillRect(0, 0, W, H); g.lineCap = 'round';
    for (let i = 0; i < 15000; i++) {
      const x = r() * W, y = r() * H, a = (r() - .5) * 1.5, l = 5 + r() * 13, v = (i / 15000) * 120 + r() * 95 | 0;
      g.strokeStyle = `rgb(${v * .93 | 0},${Math.min(255, v * 1.06) | 0},${v * .72 | 0})`; g.lineWidth = .9 + r() * 1.3;
      const dx = Math.sin(a) * l, dy = Math.cos(a) * l;
      for (const ox of x < 20 ? [0, W] : x > W - 20 ? [0, -W] : [0]) for (const oy of y > H - 20 ? [0, -H] : [0]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + dx, y + oy + dy); g.stroke(); }
    }
  }, { repeat: true, srgb: false }));
}
function getCrowd() { // masks: R shirt, G skin, B hair and trousers. 4 people wide, 3 poses high
  return crowdTex || (crowdTex = G.canvasTex(512, 512, (g, W, H) => {
    g.clearRect(0, 0, W, H); const cw = 128, ch = H / 3, r = G.rng(5);
    const sk = v => `rgb(0,${v},0)`, sh = v => `rgb(${v},0,0)`, dk = v => `rgb(0,0,${v})`;
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) {
      const x = i * cw + 64 + (r() - .5) * 10, up = j === 2, top = j * ch + (up ? 44 : 58) + r() * 8, base = (j + 1) * ch - 1, w = 33 + r() * 7;
      g.lineWidth = 15; g.lineCap = 'round'; g.lineJoin = 'round';
      g.fillStyle = dk(120); g.fillRect(x - w * .8, base - 26, w * 1.6, 26);
      const s = 205 + r() * 50 | 0;
      g.fillStyle = sh(s); g.beginPath(); g.moveTo(x - w, top + 46); g.lineTo(x - w * .45, top + 33); g.lineTo(x + w * .45, top + 33); g.lineTo(x + w, top + 46); g.lineTo(x + w * .82, base - 14); g.lineTo(x - w * .82, base - 14); g.closePath(); g.fill();
      g.fillStyle = sh(s * .72 | 0); g.fillRect(x - w * .8, top + 78, w * 1.6, 5); // fold shade
      const arm = (sd, hx, hy, ex, ey) => { g.strokeStyle = sh(s * .84 | 0); g.beginPath(); g.moveTo(x + sd * (w - 5), top + 48); g.lineTo(x + sd * ex, ey); g.stroke(); g.strokeStyle = sk(225); g.lineWidth = 11; g.beginPath(); g.moveTo(x + sd * ex, ey); g.lineTo(x + sd * hx, hy); g.stroke(); g.lineWidth = 15; };
      if (up) { arm(-1, 40, top - 30, 46, top + 12); arm(1, i % 2 ? 30 : 44, top - 34, 45, top + 10); }
      else if (j === 1 && i % 2) { arm(-1, 12, top + 56, w + 2, top + 78); arm(1, 12, top + 56, w + 2, top + 78); }
      else { arm(-1, w * .6, base - 20, w + 4, top + 82); arm(1, w * .6, base - 20, w + 4, top + 82); }
      g.fillStyle = sk(190); g.fillRect(x - 7, top + 24, 14, 14);
      g.fillStyle = dk(255); g.beginPath(); g.arc(x, top + 10, 17, 0, PI * 2); g.fill();
      g.fillStyle = sk(250); g.beginPath(); g.arc(x, top + 16, 14.5, 0, PI * 2); g.fill();
      if (j === 1 && i === 2) { g.fillStyle = sh(255); g.fillRect(x - 19, top - 8, 38, 13); } // cap
    }
  }, { srgb: false }));
}
function getSeat() { // R seat mask, G light. U one bay (12 m, aisle first), V tread 0-.5 (from the front) then riser .5-1
  return seatTex || (seatTex = G.canvasTex(1024, 128, (g, W, H) => {
    const a = W * .1; g.fillStyle = 'rgb(0,150,0)'; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgb(0,96,0)'; g.fillRect(0, 0, W, 64); // riser, upper canvas half
    for (let i = 0; i < 22; i++) {
      const w = (W - a - 6) / 22, x = a + 4 + i * w;
      g.fillStyle = 'rgb(255,205,0)'; g.fillRect(x + 3, 3, w - 6, 50);
      g.fillStyle = 'rgb(255,125,0)'; g.fillRect(x + 3, 42, w - 6, 11);
      g.fillStyle = 'rgb(255,165,0)'; g.fillRect(x + 4, 66, w - 8, 26);
    }
    g.fillStyle = 'rgb(0,190,0)'; g.fillRect(4, 0, a - 8, H); g.fillStyle = 'rgb(0,255,0)'; g.fillRect(6, 118, a - 12, 9); g.fillStyle = 'rgb(0,80,0)'; g.fillRect(4, 58, a - 8, 6); g.fillRect(a * .5 - 2, 0, 4, H);
  }, { srgb: false, repeat: true }));
}
const facades = {
  brick: g => { const r = G.rng(3); g.fillStyle = '#6d4a3f'; g.fillRect(0, 0, 512, 512); for (let y = 0; y < 512; y += 12) for (let x = -20; x < 512; x += 32) { const v = (r() - .5) * 26; g.fillStyle = `rgb(${128 + v | 0},${62 + v * .6 | 0},${46 + v * .5 | 0})`; g.fillRect(x + (y / 12 % 2 ? 16 : 0), y, 30, 10); } g.fillStyle = '#1d242b'; for (let i = 0; i < 4; i++) g.fillRect(40 + i * 128, 120, 52, 180); g.fillStyle = '#c9c3b8'; g.fillRect(0, 330, 512, 16); },
  bands: g => { g.fillStyle = '#c6ccd4'; g.fillRect(0, 0, 512, 512); for (let y = 0; y < 512; y += 64) { g.fillStyle = '#eef1f5'; g.fillRect(0, y, 512, 34); g.fillStyle = '#7d8794'; g.fillRect(0, y + 34, 512, 8); g.fillStyle = '#4a5768'; g.fillRect(0, y + 42, 512, 22); } },
  panels: g => { const r = G.rng(8); g.fillStyle = '#3a3d42'; g.fillRect(0, 0, 512, 512); for (let y = 0; y < 512; y += 64) for (let x = 0; x < 512; x += 128) { const v = 150 + r() * 50 | 0; g.fillStyle = `rgb(${v},${v},${v + 4})`; g.fillRect(x + 3, y + 3, 122, 58); } },
  lattice: g => { // eight-point stars cut through a pale stone screen
    g.clearRect(0, 0, 512, 512); g.fillStyle = '#ead6b0'; g.fillRect(0, 0, 512, 512); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
    const star = (x, y, R, k, n, o) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / n * PI + o, q = i % 2 ? R * k : R; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); };
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) star(x * 128 + 64, y * 128 + 64, 50, .74, 8, 0);
    for (let y = 1; y < 4; y++) for (let x = 0; x < 4; x++) star(x * 128, y * 128, 24, .62, 4, 0);
    g.globalCompositeOperation = 'source-over'; g.fillStyle = '#cdb384'; g.fillRect(0, 0, 512, 12); g.fillRect(0, 500, 512, 12);
  }
};

/* ---------- shader patches ---------- */
const PICK = `
  float hs(float x){ return fract(sin(x)*43758.5453); }
  uniform vec3 uPal[4]; uniform float uT, uCheer;
  vec3 shirtOf(float h){ return (h<.34?uPal[0]:h<.62?uPal[1]:h<.86?uPal[2]:uPal[3])*(.62+.5*hs(h*311.7)); }
  vec3 skinOf(float h){ return mix(vec3(.56,.33,.22),vec3(.13,.065,.04),h*h); }
  vec3 hairOf(float h){ return mix(vec3(.018,.014,.011),vec3(.2,.11,.05),step(.72,h)*h); }`;
const link = (sh, U) => { for (const k in U) sh.uniforms[k] = U[k]; };

function crowdNearMat(U) { // 30 triangles: colour.r tells the part, uv.y how far the hands rise
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = sh => {
    link(sh, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + PICK).replace('#include <color_vertex>', `
      float who=hs(instanceMatrix[3].x*12.9898+instanceMatrix[3].z*78.233), kd=color.r;
      vColor = kd<.5||(kd>2.5&&kd<3.5) ? shirtOf(who)*(kd>2.5?.8:1.) : kd<1.5 ? skinOf(fract(who*13.)) : kd<2.5 ? hairOf(fract(who*7.)) : vec3(.03,.035,.05);`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      float on=step(fract(who*37.),uCheer*1.05-.04), beat=abs(sin(uT*(5.2+who*1.6)+who*40.));
      transformed += uv.y*on*vec3(uv.x*.1,.82+.12*beat,-.18);
      transformed.y += on*(.16+.24*beat*uCheer)+.012*sin(uT*1.3+who*50.);`);
  };
  return m;
}
function crowdCardMat(U) { // one card holds four people; colours, poses, gaps and bouncing are decided per person in the shader
  const m = new THREE.MeshLambertMaterial({ map: getCrowd(), alphaTest: .42 });
  m.onBeforeCompile = sh => {
    link(sh, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vSeed;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vSeed=fract(sin(instanceMatrix[3].x*12.9898+instanceMatrix[3].z*78.233+instanceMatrix[3].y*3.7)*43758.5453);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vSeed;\n' + PICK).replace('#include <map_fragment>', `
      float id=min(3.,floor(vUv.x*4.)), h=hs(vSeed*91.7+id*37.31+1.3), h2=fract(h*17.31), on=step(fract(h*37.),uCheer*1.05-.04);
      float row=on>.5?0.:(h2<.55?2.:1.), beat=abs(sin(uT*(5.2+h*1.6)+h*40.));
      float cy=vUv.y-on*(.04+.12*beat*uCheer);
      vec4 mk=cy<0.?vec4(0.,0.,.4,1.):texture2DGradEXT(map,vec2(vUv.x,(row+clamp(cy,.004,.996))/3.),dFdx(vUv)*vec2(1.,.333),dFdy(vUv)*vec2(1.,.333));
      if(h<.05) mk.a=0.;
      mk.rgb/=max(mk.a,.02);
      diffuseColor=vec4(shirtOf(h)*mk.r*mk.r+skinOf(fract(h*13.))*mk.g*mk.g+(hairOf(fract(h*7.))+.012)*mk.b,mk.a);`);
  };
  return m;
}
function seatMat(conc) {
  const m = new THREE.MeshLambertMaterial({ map: getSeat(), vertexColors: true }), u = { value: C(conc) };
  m.onBeforeCompile = sh => {
    sh.uniforms.uConc = u;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uConc;').replace('#include <map_fragment>', 'vec4 sm=texture2D(map,vUv); diffuseColor.rgb=mix(uConc,vColor,sm.r)*(sm.g*1.25);').replace('#include <color_fragment>', '');
  };
  return m;
}
function grassPatch(m, amount, lean) { // detail blades, plus stripes that turn light or dark with the viewing direction
  const tex = { value: getDetail() };
  m.onBeforeCompile = sh => {
    sh.uniforms.uDet = tex; sh.uniforms.uAmt = { value: amount }; sh.uniforms.uLean = { value: lean };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vW=(modelMatrix*vec4(position,1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform sampler2D uDet; uniform float uAmt,uLean;').replace('#include <color_fragment>', `#include <color_fragment>
      vec3 d1=texture2D(uDet,vW.xz*.82).rgb, d2=texture2D(uDet,vec2(vW.z*.143+vW.x*.06,vW.x*-.151+vW.z*.05)).rgb;
      vec3 dt=(d1*2.15)*(.62+d2.g*.8);
      diffuseColor.rgb*=mix(vec3(1.),dt,uAmt);
      vec2 vd=normalize(vW.xz-cameraPosition.xz); float st=clamp(sin(vW.x*.5984)*9.,-1.,1.)*step(abs(vW.x),52.5)*step(abs(vW.z),34.);
      diffuseColor.rgb*=1.+uLean*st*(.35+vd.y*.9);`);
  };
  return m;
}

/* ---------- world ---------- */
G.worlds.stadium = (opts = {}) => {
  const style = STYLES[opts.style] ? opts.style : 'oldtrafford', S = STYLES[style], low = G.quality === 'low', rnd = G.rng(style.length * 977 + 13);
  const group = new THREE.Group(); group.name = 'stadium-' + style;
  const { hx, hz, r0 } = S, Lx = hx - r0, Lz = hz - r0, pal = (opts.palette && opts.palette.length ? opts.palette : S.pal).slice(0, 4);
  while (pal.length < 4) pal.push(pal[0]);
  const U = { uPal: { value: pal.map(C) }, uT: { value: 0 }, uCheer: { value: .08 } };
  const colliders = [], tex = [], add = m => { group.add(m); return m; };
  const track = t => { tex.push(t); return t; };

  /* sections run clockwise seen from below (t x n = up): S, SW, W, NW, N, NE, E, SE */
  const line = (side, th, from, to) => { // from/to along the tangent, metres
    const n = [Math.round(Math.cos(th)), Math.round(Math.sin(th))], t = [-n[1], n[0]], dist = side === 'S' || side === 'N' ? hz : hx;
    return { side, line: true, n, t, len: to - from, segs: 1, bays: Math.max(1, Math.round((to - from) / 12)), at: (u, d) => { const s = lerp(from, to, u); return [n[0] * (dist + d) + t[0] * s, n[1] * (dist + d) + t[1] * s]; }, nor: () => n, width: () => to - from };
  };
  const arc = (side, th, cx, cz) => {
    const bays = Math.max(4, Math.round((r0 + 14) * PI / 2 / 10));
    return { side, len: (r0 + 10) * PI / 2, segs: Math.max(6, bays), bays, at: (u, d) => { const a = th + u * PI / 2; return [cx + Math.cos(a) * (r0 + d), cz + Math.sin(a) * (r0 + d)]; }, nor: u => [Math.cos(th + u * PI / 2), Math.sin(th + u * PI / 2)], width: d => (r0 + d) * PI / 2 };
  };
  const mains = [line('S', PI / 2, -Lx, Lx), arc('SW', PI / 2, -Lx, Lz), line('W', PI, -Lz, Lz), arc('NW', PI, -Lx, -Lz), line('N', PI * 1.5, -Lx, Lx), arc('NE', PI * 1.5, Lx, -Lz), line('E', 0, -Lz, Lz), arc('SE', 0, Lx, Lz)];
  // two cuts in the south stand: the players' tunnel and an exit gate. (t = -x on the south side)
  const EX = 27, CUT = 3.2, ECUT = 2.1, j0 = Math.ceil(2.55 / S.tiers[0].ri), zp = hz + 1.2 + j0 * TR, TLEN = 14, zb = zp + TLEN, lintel = 1 + j0 * S.tiers[0].ri;
  const south = [line('S', PI / 2, -Lx, -EX - ECUT), line('S', PI / 2, -EX - ECUT, -EX + ECUT), line('S', PI / 2, -EX + ECUT, -CUT), line('S', PI / 2, -CUT, CUT), line('S', PI / 2, CUT, Lx)];
  south[1].cut = south[3].cut = true;
  const secs = [...south, ...mains.slice(1)];
  const rowsOf = (T, sec) => typeof T.rows === 'number' ? T.rows : T.rows[sec.side] || 0;
  const topOf = sec => { const T = S.tiers[S.tiers.length - 1], r = rowsOf(T, sec); return { d: T.d0 + r * TR, y: T.y0 + r * T.ri }; };
  const ramp = z => -1.05 * sstep((z - hz - .5) / 13);

  const stone = new Builder(), seats = new Builder(), lit = new Builder(), led = new Builder(), tun = new Builder(), tunW = new Builder(), fac = new Builder(), screenB = new Builder();
  const col = {}, k = h => col[h] || (col[h] = C(h));
  const sh = (h, m) => C(h).multiplyScalar(m);

  /* sweep a profile [[d, y, colour]] along a section; yo(u, pointIndex) lifts points */
  function sweep(B, sec, prof, color, o = {}) {
    const n = o.segs || sec.segs, u0 = o.u0 || 0, u1 = o.u1 === undefined ? 1 : o.u1;
    let v = 0;
    for (let j = 0; j < prof.length - 1; j++) {
      const A = prof[j], D = prof[j + 1], dd = D[0] - A[0], dy = D[1] - A[1], l = Math.hypot(dd, dy) || 1, ca = A[2] || color, cb = D[2] || color, len = sec.width((A[0] + D[0]) / 2) * (u1 - u0);
      const reps = o.tile ? Math.max(1, Math.round(len / o.tile)) : 1, v1 = o.vt ? v + l / o.vt : j + 1;
      for (let i = 0; i < n; i++) {
        const a = lerp(u0, u1, i / n), b = lerp(u0, u1, (i + 1) / n), na = sec.nor(a), nb = sec.nor(b), ya = o.yo ? [o.yo(a, j), o.yo(b, j), o.yo(b, j + 1), o.yo(a, j + 1)] : [0, 0, 0, 0];
        const P = (u, q, y) => { const p = sec.at(u, q[0]); return [p[0], q[1] + y, p[1]]; }, N = m => [-dy / l * m[0], dd / l, -dy / l * m[1]];
        const flip = o.mirror ? [reps * (1 - i / n), v, reps * (1 - (i + 1) / n), v1] : [reps * i / n, v, reps * (i + 1) / n, v1];
        B.quad(P(a, A, ya[0]), P(b, A, ya[1]), P(b, D, ya[2]), P(a, D, ya[3]), ca !== cb ? [ca, ca, cb, cb] : ca, flip, o.yo ? null : [N(na), N(nb), N(nb), N(na)]);
      }
      v = v1;
    }
  }

  /* ---------- stands ---------- */
  const near = [], cards = [], fansAt = [];
  const NEAR = low ? 4 : 6, wallC = k(S.wall), conc = k(S.concrete);
  const yawTo = n => Math.atan2(-n[0], -n[1]);
  secs.forEach((sec, si) => {
    S.tiers.forEach((T, ti) => {
      const rows = rowsOf(T, sec), start = sec.cut && ti === 0 ? j0 : 0; if (!rows) return;
      if (ti === 0 && !start) sweep(stone, sec, [[0, -.3], [0, 1.12], [.22, 1.12], [.22, 1], [1.2, 1]].map((p, i) => [p[0], p[1], i < 2 ? wallC : conc]), wallC);
      if (ti > 0) { // soffit, fascia and parapet of the upper tier
        const prev = S.tiers[ti - 1], pr = rowsOf(prev, sec), pd = prev.d0 + pr * TR, py = prev.y0 + pr * prev.ri, ys = Math.max(T.y0 + Math.max(0, pd - T.d0) * T.ri / TR - 1.4, py + 2.2);
        sweep(stone, sec, [[pd + .1, py], [pd + .1, ys]], sh(S.back, .75));
        sweep(stone, sec, [[pd + .1, ys], [T.d0 - .35, T.y0 - .8], [T.d0 - .35, T.y0 + 1], [T.d0 - .12, T.y0 + 1], [T.d0 - .12, T.y0], [T.d0, T.y0]].map((p, i) => [p[0], p[1], i < 1 ? sh(S.concrete, .35) : i < 3 ? wallC : conc]), wallC);
        // warm windows of the lounges behind the lower tier
        const nb = sec.cut ? 1 : sec.bays * 3;
        for (let i = 0; i < nb; i++) { const a = (i + .1) / nb, b = (i + .9) / nb, w = .35 + rnd() * .65, c = C(rnd() < .8 ? '#ffc98a' : '#cfe0ff').multiplyScalar(w), A = sec.at(a, pd), B = sec.at(b, pd), y0 = py + .9, y1 = Math.min(ys - .3, py + 3.2); lit.quad([A[0], y0, A[1]], [B[0], y0, B[1]], [B[0], y1, B[1]], [A[0], y1, A[1]], c); }
        if ((ti === 1 || style === 'final') && (sec.side !== 'S' || si === 0)) sweep(led, sec.side === 'S' ? mains[0] : sec, [[T.d0 - .38, T.y0 - .45], [T.d0 - .38, T.y0 + .45]], k('#ffffff'), { tile: 29 });
        if (style === 'final') sweep(lit, sec, [[T.d0 - .4, T.y0 + .92], [T.d0 - .4, T.y0 + 1.0]], C('#e9b95c').multiplyScalar(1.4));
      }
      const nb = sec.cut ? 1 : sec.bays, per = sec.line ? 1 : Math.max(1, Math.round(sec.segs / nb));
      for (let j = start; j < rows; j++) {
        const d = T.d0 + j * TR, y0 = T.y0 + j * T.ri, y1 = y0 + T.ri, w = sec.width(d + .4) / nb;
        for (let b = 0; b < nb; b++) {
          const sc = S.seat, block = Math.floor((b + si * 2) / 2), pat = style === 'turin' ? (block + (j / 5 | 0)) % 2 : style === 'bernabeu' ? (ti % 2 ? 1 : j > 13 ? 1 : 0) : style === 'riyadh' ? (j % 8 > 5 ? 1 : 0) : style === 'portugal' ? (block % 3 === 1 ? 1 : 0) : (block + ti) % sc.length;
          const c = sh(sc[pat % sc.length], .85 + .15 * rnd()), uu = sec.cut ? [.12, .4] : [0, 1];
          for (let q = 0; q < per; q++) sweep(seats, { ...sec, segs: 1 }, [[d, y0], [d, y1], [d + TR, y1]], c, { segs: 1, u0: (b + q / per) / nb, u1: (b + (q + 1) / per) / nb });
          // retarget the uvs just written: riser .5-1, tread 0-.5
          const uv = seats.u, cnt = per * 24, off = uv.length - cnt;
          for (let q = 0; q < per * 2; q++) { const riser = q % 2 === 0, seg = q >> 1, a = lerp(uu[0], uu[1], seg / per), e = lerp(uu[0], uu[1], (seg + 1) / per), v0 = riser ? .5 : 0, v1 = riser ? 1 : .5, o = off + q * 12, F = [a, v0, e, v0, e, v1, a, v0, e, v1, a, v1]; for (let z = 0; z < 12; z++) uv[o + z] = F[z]; }
          // people
          const vom = !sec.cut && b % 2 === 1 && j >= (ti ? 3 : 8) && j <= (ti ? 9 : 14), a0 = sec.cut ? .04 : vom ? 2.1 / w : .11, usable = 1 - a0 - .01, full = w * usable;
          if (ti === 0 && j - start < NEAR && !(sec.cut && j - start > 2)) {
            const n = Math.floor(full / .62);
            for (let i = 0; i < n; i++) { if (rnd() < .06) continue; const u = (b + a0 + usable * (i + .5 + (rnd() - .5) * .25) / n) / nb, p = sec.at(u, d + .42), s = .93 + rnd() * .16; near.push(p[0], y1 + .4, p[1], yawTo(sec.nor(u)) + (rnd() - .5) * .3, s); }
          } else {
            const n = Math.max(1, Math.round(full / 2.5));
            for (let i = 0; i < n; i++) { const u = (b + a0 + usable * (i + .5) / n) / nb, p = sec.at(u, d + .45), W = full / n / 2.5, nn = sec.nor(u); cards.push(p[0], y1, p[1], yawTo(nn), W); if (rnd() < .05) fansAt.push(p[0], y1 + 1.1, p[1], yawTo(nn)); }
          }
        }
      }
      // vomitories: a dark mouth on every other aisle
      if (!sec.cut) for (let b = 1; b < nb; b += 2) {
        const j = ti ? 3 : 8; if (j + 6 > rows) continue;
        const u = (b + .6 / (sec.width(T.d0 + j * TR) / nb)) / nb, d0 = T.d0 + j * TR + .05, yb = T.y0 + j * T.ri, dep = 2.5 / T.ri * TR, n = sec.nor(u), t = [-n[1], n[0]], q = sec.at(u, d0), W = 1.25;
        const P = (s, d, y) => [q[0] + t[0] * s + n[0] * d, y, q[1] + t[1] * s + n[1] * d], cc = sh(S.concrete, .8);
        stone.quad(P(-W, 0, yb), P(W, 0, yb), P(W, 0, yb + 2.6), P(-W, 0, yb + 2.6), cc);
        stone.quad(P(-W, 0, yb + 2.6), P(W, 0, yb + 2.6), P(W, dep, yb + 2.6), P(-W, dep, yb + 2.6), conc);
        stone.quad(P(-W, dep, yb), P(-W, 0, yb), P(-W, 0, yb + 2.6), P(-W, dep, yb + 2.6), cc); stone.quad(P(W, 0, yb), P(W, dep, yb), P(W, dep, yb + 2.6), P(W, 0, yb + 2.6), cc);
        lit.quad(P(-W + .25, -.03, yb + .02), P(W - .25, -.03, yb + .02), P(W - .25, -.03, yb + 2.3), P(-W + .25, -.03, yb + 2.3), [C('#0b0a09'), C('#0b0a09'), C('#2b2721'), C('#2b2721')]);
      }
    });
  });

  /* ---------- roofs, back walls, facade: the silhouette of each ground ---------- */
  const edges = []; // where lamps hang: {sec, d, y, yo}
  const white = k('#ffffff'), steel = k(S.steel), facC = k(S.dark ? '#5a5c64' : '#ffffff');
  const P3 = (sec, u, d, y) => { const p = sec.at(u, d); return [p[0], y, p[1]]; };
  const roof = (sec, prof, topC, underC, o = {}) => { // prof from the inner lip outwards; thickness .5
    const T = prof.map(p => [p[0], p[1] + (o.th || .5), p[2] ? topC : topC]), un = prof.slice().reverse().map((p, i, a) => [p[0], p[1], C(underC).multiplyScalar(lerp(.28, 1, i / (a.length - 1)))]);
    sweep(stone, sec, T, topC, o); sweep(lit, sec, un, null, o); sweep(stone, sec, [[prof[0][0], prof[0][1]], [prof[0][0], prof[0][1] + (o.th || .5)]], o.lip || topC, o);
  };
  const outer = (sec, d, y, tile = 14, dt = 1.5) => sweep(fac, sec, [[d, y], [d + dt, y * .5], [d + dt, -3]], facC, { tile, vt: 14 });
  const backWall = (sec, d, y, y1) => { sweep(stone, sec, [[d, y], [d, y + 1.1], [d + .02, y1]].map((p, i) => [p[0], p[1], i < 2 ? sh(S.back, 1.1) : sh(S.back, .5)]), null); };
  mains.forEach(sec => {
    const t = topOf(sec);
    if (style === 'oldtrafford') {
      const y = t.y + 5.5, yi = y + 1.2, di = 4;
      backWall(sec, t.d, t.y, y + .4); outer(sec, t.d + 2, y);
      roof(sec, [[di, yi], [t.d + 2.6, y]], k('#8d959b'), '#8b939b'); edges.push({ sec, d: di, y: yi });
      const n = sec.line ? Math.round(sec.len / 9) : 5; // white cantilever trusses above the roof
      for (let i = sec.line ? 0 : 1; i <= (sec.line ? n : n - 1); i++) {
        const u = clamp(i / n, .004, .996), a = P3(sec, u, di, yi + .7), b = P3(sec, u, t.d + 2, y + .6), c = P3(sec, u, t.d - 2, y + 7.5), m1 = P3(sec, u, lerp(di, t.d, .5), lerp(yi, y + 7.5, .5) + .4), g1 = P3(sec, u, lerp(di, t.d, .28), lerp(yi, y, .28) + .6), g2 = P3(sec, u, lerp(di, t.d, .7), lerp(yi, y, .7) + .6);
        stone.beam(a, c, .24, steel); stone.beam(c, b, .3, steel); stone.beam(g1, m1, .14, steel); stone.beam(m1, g2, .14, steel); stone.beam(g2, c, .14, steel);
      }
      if (sec.line) { // a deep white front truss along the roof edge
        const m = Math.round(sec.len / 5); for (let i = 0; i < m; i++) { const a = i / m, b = (i + 1) / m, c = (i + .5) / m, h = 2.6; stone.beam(P3(sec, a, di - .1, yi + .3), P3(sec, b, di - .1, yi + .3), .16, steel); if (i < m - 1) stone.beam(P3(sec, c, di - .1, yi + h), P3(sec, c + 1 / m, di - .1, yi + h), .16, steel); stone.beam(P3(sec, a, di - .1, yi + .3), P3(sec, c, di - .1, yi + h), .1, steel); stone.beam(P3(sec, c, di - .1, yi + h), P3(sec, b, di - .1, yi + .3), .1, steel); }
        for (const u of [0, 1]) { const T = S.tiers[1], q = [[T.d0, -3], [t.d + 3.5, -3], [t.d + 2, t.y], [T.d0, T.y0 - 1]].map(v => P3(sec, u, v[0], v[1])); fac.quad2(q[0], q[1], q[2], q[3], facC, [0, 0, 2, 1.6]); }
        for (const u of [0, 1]) { // glazed gable screens close the step between stands of different height
          const T = S.tiers[1], p = [[T.d0, T.y0 - 1], [t.d + 2, t.y - 1], [t.d + 2, y], [di + 6, yi]].map(q => P3(sec, u, q[0], q[1])); stone.quad2(p[0], p[1], p[2], p[3], sh('#56636e', .55)); stone.beam(P3(sec, u, di + 6, yi), P3(sec, u, T.d0, T.y0), .2, steel); stone.beam(P3(sec, u, lerp(T.d0, t.d, .5), lerp(T.y0, t.y, .5)), P3(sec, u, lerp(T.d0, t.d, .5), y + .5), .14, steel);
        }
      }
    } else if (style === 'bernabeu') {
      const y = t.y + 7.5;
      backWall(sec, t.d, t.y, y);
      roof(sec, [[12, y + 3.4], [19, y + 5.4], [28, y + 5.6], [37, y + 3.8], [t.d + 3, y - .6]], k('#dfe4ea'), '#c4ced9', { th: 1.6, lip: k('#ffffff') }); edges.push({ sec, d: 12, y: y + 3.4 });
      sweep(fac, sec, [[t.d + 3, y + 1.6], [t.d + 8, y - 5], [t.d + 9.5, y - 20], [t.d + 6, -3]], facC, { tile: 40, vt: 12 });
      sweep(lit, sec, [[11.9, y + 3.5], [11.9, y + 4.1]], C('#dbe8ff').multiplyScalar(1.1));
      if (!sec.line) { // round corner towers with a rising ramp, standing clear of the bowl
        const [cx, cz] = sec.at(.5, t.d + 4), R = 8, H = y + 15, n = 20, w = k('#e9edf2'), g = k('#8d99a8');
        for (let i = 0; i < n; i++) { const a = i / n * PI * 2, b = (i + 1) / n * PI * 2, A = [Math.cos(a), Math.sin(a)], B = [Math.cos(b), Math.sin(b)];
          for (let q = 0; q < 9; q++) { const s0 = (q + i / n) * H / 9.5, s1 = (q + (i + 1) / n) * H / 9.5, hh = H / 19; const pt = (D, r, yy) => [cx + D[0] * r, yy, cz + D[1] * r]; stone.quad(pt(B, R, s1), pt(A, R, s0), pt(A, R, s0 + hh), pt(B, R, s1 + hh), w); stone.quad(pt(B, R - .5, s1 + hh), pt(A, R - .5, s0 + hh), pt(A, R - .5, s0 + hh * 2), pt(B, R - .5, s1 + hh * 2), g); } stone.quad([cx, H + 1.5, cz], [cx + B[0] * (R - .25), H, cz + B[1] * (R - .25)], [cx + A[0] * (R - .25), H, cz + A[1] * (R - .25)], [cx, H + 1.5, cz], w); stone.quad([cx + B[0] * (R - .25), H - 9, cz + B[1] * (R - .25)], [cx + A[0] * (R - .25), H - 9, cz + A[1] * (R - .25)], [cx + A[0] * (R - .25), H, cz + A[1] * (R - .25)], [cx + B[0] * (R - .25), H, cz + B[1] * (R - .25)], g); }
      }
    } else if (style === 'turin') {
      const y = t.y + 5, yi = y + 1;
      backWall(sec, t.d, t.y, y); outer(sec, t.d + 1.5, y, 14, 4);
      roof(sec, [[5, yi], [t.d + 2, y]], k('#e8e8ea'), '#b9bcc2', { th: .35, lip: k('#ffffff') }); edges.push({ sec, d: 5, y: yi });
      if (sec.side === 'N' || sec.side === 'S') { const n = 8; for (let i = 0; i <= n; i++) stone.beam(P3(sec, clamp(i / n, .01, .99), 5, yi + .4), P3(sec, clamp(i / n, .01, .99), t.d + 2, y + 1), .16, k('#d5d5d8')); }
    } else if (style === 'portugal') {
      const y = t.y + 1.3; sweep(stone, sec, [[t.d, t.y], [t.d, y], [t.d + 1, y]], sh(S.back, .9)); if (sec.line && t.y > 20) for (const u of [0, 1]) { const T = S.tiers[1], q = [[T.d0, -3], [t.d + 4, -3], [t.d + 1, y], [T.d0, T.y0]].map(v => P3(sec, u, v[0], v[1])); fac.quad2(q[0], q[1], q[2], q[3], facC, [0, 0, 1.5, 1.6]); } outer(sec, t.d + 1, y, 14, 5);
      if (sec.line && t.y > 20) { // free-standing arched canopies over the long stands, ends open to the sunset
        const yo = u => 9 * Math.sin(PI * u), n = 14, di = 9, yi = y + 5;
        roof(sec, [[di, yi], [t.d - 6, yi + 1.2], [t.d + 4, yi - 1]], k('#efe9dc'), '#c98f62', { segs: n, yo, th: .4, lip: k('#ffffff') }); edges.push({ sec, d: di, y: yi, yo });
        for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, h = u => yi + yo(u) + 6 * Math.sin(PI * u) - .5; stone.beam(P3(sec, a, di + 1, h(a)), P3(sec, b, di + 1, h(b)), .5, k('#c8102e'), 6); if (i) stone.beam(P3(sec, a, di + 1, h(a)), P3(sec, a, di + 1, yi + yo(a)), .1, steel); }
        for (let i = 0; i <= 7; i++) { const u = clamp(i / 7, .01, .99); stone.beam(P3(sec, u, t.d + .5, t.y), P3(sec, u, t.d + 2, yi + yo(u) - .6), .22, steel); }
      } else for (let i = 0; i < 5; i++) { const u = (i + .5) / 5; stone.beam(P3(sec, u, t.d + .5, y), P3(sec, u, t.d + .5, y + 7), .07, steel); fansAt.push(...P3(sec, u, t.d + .5, y + 6.2), yawTo(sec.nor(u))); }
    } else if (style === 'riyadh') {
      const y = t.y; sweep(stone, sec, [[t.d, y], [t.d, y + 1], [t.d + 3, y + 1]], k(S.back));
      sweep(fac, sec, [[t.d + 3, y + 1], [t.d + 4.2, y + 10]], facC, { tile: 9, vt: 9 }); sweep(fac, sec, [[t.d + 4.4, y + 10], [t.d + 6, -3]], facC, { tile: 9, vt: 9 });
      sweep(stone, sec, [[t.d + 2.4, y + 9.7], [t.d + 2.4, y + 10.6], [t.d + 6, y + 10.6], [t.d + 6, y + 9.7]], k('#e6d3ac'));
      const n = Math.max(4, Math.round(sec.width(t.d) / 13)) * 2, yo = (u, j) => (Math.round(u * n) % 2 ? 1 : 0) * [3.6, 1.6][j ? 1 : 0]; // pleated tent canopy
      const cv = [[t.d - 9, y + 8.4], [t.d + 3, y + 10.8]]; sweep(stone, sec, cv, k('#efe0c0'), { segs: n, yo: (u, j) => yo(u, j) });
      sweep(lit, sec, [[cv[1][0], cv[1][1] - .05, C('#6e5434')], [cv[0][0], cv[0][1] - .05, C('#c79a66')]], null, { segs: n, yo: (u, j) => yo(u, 1 - j) });
      for (let i = 0; i < n; i += 2) stone.beam(P3(sec, i / n, t.d + .4, y), P3(sec, i / n, t.d - 1, y + 10.2), .2, k('#d8c39b')); edges.push({ sec, d: t.d - 9, y: y + 8.2 });
    } else { // final
      const y = t.y + 6; backWall(sec, t.d, t.y, y);
      roof(sec, [[14, y + 5], [24, y + 4.6], [t.d + 4, y]], k('#24252a'), '#34353b', { th: 2.2, lip: k('#1c1d21') }); edges.push({ sec, d: 14, y: y + 5 });
      sweep(lit, sec, [[13.9, y + 5.9], [13.9, y + 6.3]], C('#e9b95c').multiplyScalar(1.5)); sweep(lit, sec, [[24.6, y + 4.4], [24, y + 4.4]], C('#c79643'));
      sweep(fac, sec, [[t.d + 4, y + 2], [t.d + 10, y - 14], [t.d + 6, -3]], facC, { tile: 20, vt: 14 });
      const n = sec.line ? 10 : 5; for (let i = 0; i < n; i++) stone.beam(P3(sec, (i + .5) / n, 15, y + 4.6), P3(sec, (i + .5) / n, t.d + 3, y - .4), .22, k('#4a4b50'));
    }
  });
  if (style === 'turin') { // two tall leaning masts behind the goals, cables down to the roof edge
    const y = topOf(mains[2]).y + 6;
    [-1, 1].forEach(s => {
      const top = [s * (hx + 38), 78, 0], w = k('#f4f4f4');
      [-1, 1].forEach(q => { stone.beam([s * (hx + 24), -2, q * 9], [s * (hx + 33), 52, q * 2.4], 1.05, w, 8, .8); stone.beam([s * (hx + 33), 52, q * 2.4], top, .8, w, 8, .35); });
      stone.beam([s * (hx + 30.2), 36, -4.6], [s * (hx + 30.2), 36, 4.6], .5, w); stone.beam([s * (hx + 33), 52, -2.4], [s * (hx + 33), 52, 2.4], .5, w);
      for (let i = -4; i <= 4; i++) { stone.beam(top, [s * (hx + 5.4), y, i * 7.2], .09, k('#d8dade')); if (i % 2 === 0) stone.beam(top, [s * (hx + 74), 0, i * 6], .1, k('#b8babe')); }
      [-1, 1].forEach(q => stone.beam(top, [s * 30, y, q * (hz + 5)], .1, k('#d8dade')));
      lit.box(top[0], top[1], top[2], .5, .7, .5, C('#ff3020').multiplyScalar(1.5));
    });
  }

  /* ---------- pitch, lines, surrounds ---------- */
  const pw = hx * 2, pd = hz * 2;
  const pitchTex = track(G.canvasTex(1024, 720, (g, W, H) => {
    const X = m => (m + hx) / pw * W, Z = m => (m + hz) / pd * H, r = G.rng(21), s = W / pw;
    g.fillStyle = S.run; g.fillRect(0, 0, W, H);
    g.fillStyle = '#54733a'; g.fillRect(X(-55), Z(-36.6), 110 * s, 73.2 * s);
    for (let i = 0; i < 20; i++) { g.fillStyle = i % 2 ? '#50703a' : '#5c7c3e'; g.fillRect(X(-52.5 + i * 5.25), Z(-34), 5.25 * s + 1, 68 * s); }
    for (let i = 0; i < 260; i++) { const x = r() * W, y = r() * H, q = 14 + r() * 60, c = g.createRadialGradient(x, y, 0, x, y, q), d = r() < .5 ? '40,58,24' : '122,132,72'; c.addColorStop(0, `rgba(${d},.10)`); c.addColorStop(1, `rgba(${d},0)`); g.fillStyle = c; g.fillRect(x - q, y - q, q * 2, q * 2); }
    const wear = (x, z, q, a) => { const c = g.createRadialGradient(X(x), Z(z), 0, X(x), Z(z), q * s); c.addColorStop(0, `rgba(108,98,60,${a})`); c.addColorStop(1, 'rgba(108,98,60,0)'); g.fillStyle = c; g.fillRect(X(x) - q * s, Z(z) - q * s, q * 2 * s, q * 2 * s); };
    [-1, 1].forEach(q => { wear(q * 50.5, 0, 4, .4); wear(q * 41.5, 0, 1.4, .4); wear(q * 51, 2, 2, .25); }); wear(0, 0, 2.4, .2); wear(0, 35.5, 5, .22); wear(-24, 36, 9, .14);
  }));
  const pg = new THREE.PlaneGeometry(pw, pd); pg.rotateX(-PI / 2);
  const pitch = add(new THREE.Mesh(pg, grassPatch(new THREE.MeshLambertMaterial({ map: pitchTex, color: new THREE.Color(...S.grass) }), 1, .16))); pitch.name = 'pitch'; pitch.receiveShadow = true;
  const lines = new Builder(), LW = .06, lc = k('#dfe2d6'), LY = .012;
  const strip = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), tx = (x1 - x0) / l * LW, tz = (z1 - z0) / l * LW; x0 -= tx; z0 -= tz; x1 += tx; z1 += tz; lines.quad([x0 - tz, LY, z0 + tx], [x1 - tz, LY, z1 + tx], [x1 + tz, LY, z1 - tx], [x0 + tz, LY, z0 - tx], lc); };
  const ringL = (cx, cz, r, a0, a1, n) => { for (let i = 0; i < n; i++) { const a = lerp(a0, a1, i / n), b = lerp(a0, a1, (i + 1) / n), p = (q, R) => [cx + Math.cos(q) * R, LY, cz + Math.sin(q) * R]; lines.quad(p(b, r - LW), p(b, r + LW), p(a, r + LW), p(a, r - LW), lc); } };
  const rect = (x0, z0, x1, z1) => { strip(x0, z0, x1, z0); strip(x1, z0, x1, z1); strip(x1, z1, x0, z1); strip(x0, z1, x0, z0); };
  rect(-52.5, -34, 52.5, 34); strip(0, -34, 0, 34); ringL(0, 0, 9.15, 0, PI * 2, 72); ringL(0, 0, .09, 0, PI * 2, 12);
  [-1, 1].forEach(s => {
    rect(s * 52.5, -20.16, s * 36, 20.16); rect(s * 52.5, -9.16, s * 47, 9.16); ringL(s * 41.5, 0, .09, 0, PI * 2, 12);
    const a = Math.acos(5.5 / 9.15), b = s < 0 ? 0 : PI; ringL(s * 41.5, 0, 9.15, b - a, b + a, 24);
    [-1, 1].forEach(z => { const q = Math.atan2(-z, -s); ringL(s * 52.5, z * 34, 1, q - PI / 4, q + PI / 4, 10); });
  });
  const lineMat = grassPatch(new THREE.MeshLambertMaterial({ color: '#ffffff', vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), .42, 0);
  const lm = add(lines.mesh(lineMat, 'lines')); lm.receiveShadow = true;
  stone.quad([-420, -3, 420], [420, -3, 420], [420, -3, -420], [-420, -3, -420], sh(S.sky === NIGHT ? '#0c0f0d' : S.concrete, S.dark ? .06 : .2));

  /* boards round the pitch, dugouts, corner flags, goal frames */
  const board = (x0, z0, x1, z1) => { // front faces the pitch when going with the pitch on the left
    const l = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(-(z1 - z0), x1 - x0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, nx = (z1 - z0) / l, nz = -(x1 - x0) / l;
    stone.box(cx - nx * .12, 0, cz - nz * .12, l, .92, .2, k('#0d0e10'), a);
    led.quad([x1, .06, z1], [x0, .06, z0], [x0, .9, z0], [x1, .9, z1], k('#ffffff'), [0, 0, l / 29, 1]);
    colliders.push({ type: 'box', x: cx - nx * .12, z: cz - nz * .12, hx: l / 2, hz: .14, rot: a, h: .92 });
  };
  const bz = style === 'turin' ? 36.6 : 37.4, bx = 56.1;
  board(50, -bz, -50, -bz); board(-bx, -31, -bx, 31); board(bx, 31, bx, -31); board(-51, bz, -20.5, bz); board(EX + 4, bz, 51, bz);
  const bench = (x) => {
    const z = hz - 1.15, w = 8.4, c = sh(S.wall, .9), g = k('#2a2d31');
    stone.box(x, 0, z + .85, w, 2.15, .12, g); stone.box(x, 0, z, w, .16, 1.7, k('#5e6165'));
    [-1, 1].forEach(s => stone.box(x + s * w / 2, 0, z + .1, .1, 2.0, 1.6, g));
    const n = 5; for (let i = 0; i < n; i++) { const a = i / n * PI / 2, b = (i + 1) / n * PI / 2, p = q => [z + .85 - Math.sin(q) * 1.65, 2.15 + (Math.cos(q) - 1) * .55 + .12]; const A = p(a), B = p(b); stone.quad2([x - w / 2, B[1], B[0]], [x - w / 2, A[1], A[0]], [x + w / 2, A[1], A[0]], [x + w / 2, B[1], B[0]], c); }
    for (let i = 0; i < 9; i++) { const sx = x - 3.6 + i * .9, sc = k(pal[0]); stone.box(sx, .36, z + .25, .56, .12, .52, sc); stone.box(sx, .48, z + .52, .56, .72, .1, sc); }
    colliders.push({ type: 'box', x, z: z + .05, hx: w / 2 + .05, hz: .95, rot: 0, h: 2.2 });
  };
  bench(-13); bench(13);
  const gw = k('#f3f4f2');
  [-1, 1].forEach(sx => {
    const x = sx * 52.5; [-3.72, 3.72].forEach(z => { stone.beam([x, 0, z], [x, 2.5, z], .06, gw, 8); stone.beam([x + sx * 2, 0, z], [x + sx * 1.5, 2.4, z], .025, gw); stone.beam([x, 2.5, z], [x + sx * 1.5, 2.42, z], .025, gw); });
    stone.beam([x, 2.5, -3.78], [x, 2.5, 3.78], .06, gw, 8); stone.beam([x + sx * 2.05, .03, -3.72], [x + sx * 2.05, .03, 3.72], .03, gw);
    [-1, 1].forEach(sz => { stone.beam([x, 0, sz * 34], [x, 1.55, sz * 34], .02, k('#f2d544')); });
  });

  /* nets: one woven surface per goal (roof, back, two sides) */
  const netMat = new THREE.LineBasicMaterial({ color: '#dfe5e2', transparent: true, opacity: .42 });
  const nets = [-1, 1].map(sx => {
    const pos = [], idx = [], x = sx * 52.5, nu = 50, prof = []; // profile in (depth, y)
    for (let i = 0; i <= 10; i++) prof.push([i / 10 * 1.5, 2.46 - .05 * i / 10 - Math.sin(i / 10 * PI) * .06]); for (let i = 1; i <= 17; i++) prof.push([1.5 + .55 * i / 17 + Math.sin(i / 17 * PI) * .1, 2.41 * (1 - i / 17) + .02]);
    prof.forEach((p, j) => { for (let i = 0; i <= nu; i++) { const o = pos.length / 3; pos.push(x + sx * p[0], p[1], -3.68 + 7.36 * i / nu); if (i < nu) idx.push(o, o + 1); if (j < prof.length - 1) idx.push(o, o + nu + 1); } });
    [-3.68, 3.68].forEach(z => { const nx = 14, ny = 17, b = pos.length / 3; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const y = 2.42 * j / ny + .02, D = 2.05 - .55 * j / ny, o = b + j * (nx + 1) + i; pos.push(x + sx * D * i / nx, y, z); if (i < nx) idx.push(o, o + 1); if (j < ny) idx.push(o, o + nx + 1); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const l = add(new THREE.LineSegments(g, netMat)); l.name = 'net'; l.frustumCulled = false;
    return { attr: g.attributes.position, base: Float32Array.from(pos), sx, on: false, t: 0, y: 1, z: 0 };
  });
  function stepNet(n, dt) { // a damped bulge travelling out from the hit
    n.t += dt; const a = n.attr.array, b = n.base, env = Math.exp(-n.t * 2.4), push = n.t < .07 ? n.t / .07 : 1, done = env < .012;
    for (let i = 0; i < a.length; i += 3) {
      const dy = b[i + 1] - n.y, dz = b[i + 2] - n.z, q = dy * dy + dz * dz, depth = Math.min(1, Math.abs(b[i] - n.sx * 52.5) / 1.5); if (q > 14 || depth < .05) continue;
      const w = done ? 0 : env * push * depth * Math.exp(-q / 1.3) * .62 * (.42 + .58 * Math.cos(n.t * 11 - Math.sqrt(q) * 2.6));
      a[i] = b[i] + n.sx * w; a[i + 1] = b[i + 1] + w * .22; a[i + 2] = b[i + 2];
    }
    n.attr.needsUpdate = true; if (done) n.on = false;
  }

  /* ---------- tunnel and exit gate ---------- */
  const warm = C(pal[0]), warmL = warm.r + warm.g + warm.b > 2.4 || warm.r + warm.g + warm.b < .1 ? C(pal[3]) : warm;
  function passage(cx, half, cut, z1, floor, main) {
    const T0 = S.tiers[0], hTop = z => 1.12 + Math.max(0, z - hz - .3) / TR * T0.ri + .45, wc = sh(S.wall, 1), n = 6;
    for (let i = 0; i < n; i++) { // open cut through the front rows
      const a = lerp(hz, zp, i / n), b = lerp(hz, zp, (i + 1) / n), fa = floor(a), fb = floor(b), ta = Math.min(lintel + .55, hTop(a)), tb = Math.min(lintel + .55, hTop(b));
      [-1, 1].forEach(s => { const x = cx + s * half, X = cx + s * cut; const q = [[x, fa, a], [x, fb, b], [x, tb, b], [x, ta, a]], r = [[x, ta, a], [x, tb, b], [X, tb, b], [X, ta, a]], o = [[X, fa, a], [X, fb, b], [X, tb, b], [X, ta, a]]; if (s > 0) { stone.quad(q[0], q[1], q[2], q[3], wc); stone.quad(r[0], r[1], r[2], r[3], conc); stone.quad(o[1], o[0], o[3], o[2], wc); } else { stone.quad(q[1], q[0], q[3], q[2], wc); stone.quad(r[1], r[0], r[3], r[2], conc); stone.quad(o[0], o[1], o[2], o[3], wc); } });
      stone.quad([cx - half, fb, b], [cx + half, fb, b], [cx + half, fa, a], [cx - half, fa, a], k('#3f4247'));
    }
    [-1, 1].forEach(s => stone.box(cx + s * (half + cut) / 2, 0, hz - .02, cut - half, 1.57, .1, wc));
    const H = main ? 2.75 : 2.35, fl = floor(zp), L = lintel + .55; // portal face
    stone.quad([cx + cut, H + fl, zp - .04], [cx - cut, H + fl, zp - .04], [cx - cut, L, zp - .04], [cx + cut, L, zp - .04], wc);
    stone.quad([cx - cut, L, zp - .04], [cx - cut, L, zp + .3], [cx + cut, L, zp + .3], [cx + cut, L, zp - .04], conc);
    const e = C(main ? '#ffffff' : '#9ff0c0').multiplyScalar(1.2); lit.quad([cx + half, H + fl, zp - .06], [cx - half, H + fl, zp - .06], [cx - half, H + fl + .07, zp - .06], [cx + half, H + fl + .07, zp - .06], e);
    const steps = main ? 28 : 5, lamp = 3.5, bright = (z, y) => { const u = ((z - zp) / lamp) % 1, near = 1 - Math.abs(u - .5) * 2; return .3 + .42 * near * (.5 + y / 5) + .5 * Math.exp(-(z - zp) / 2.2); };
    for (let i = 0; i < steps; i++) {
      const a = lerp(zp, z1, i / steps), b = lerp(zp, z1, (i + 1) / steps), fa = floor(a), fb = floor(b), s = v => new THREE.Color(v, v, v * .98), A0 = s(bright(a, .3)), A1 = s(bright(a, 2.6)), B0 = s(bright(b, .3)), B1 = s(bright(b, 2.6)), ua = (a - zp) / 7, ub = (b - zp) / 7;
      tunW.quad([cx + half, fa, a], [cx + half, fb, b], [cx + half, fb + H, b], [cx + half, fa + H, a], [A0, B0, B1, A1], [ua, 0, ub, 1]);
      tunW.quad([cx - half, fb, b], [cx - half, fa, a], [cx - half, fa + H, a], [cx - half, fb + H, b], [B0, A0, A1, B1], [2 - ub, 0, 2 - ua, 1]);
      const m = (c, h, v) => C(h).multiplyScalar(c.r * v);
      const fA = m(A0, '#5a6068', 1), fB = m(B0, '#5a6068', 1), fc = [[cx - half, fb, b], [cx + half, fb, b], [cx + half, fa, a], [cx - half, fa, a]];
      tun.quad(fc[0], fc[1], fc[2], fc[3], [fB, fB, fA, fA]);
      tun.quad([cx - half, fa + H, a], [cx + half, fa + H, a], [cx + half, fb + H, b], [cx - half, fb + H, b], [m(A1, '#8c9096', .6), m(A1, '#8c9096', .6), m(B1, '#8c9096', .6), m(B1, '#8c9096', .6)]);
      [-1, 1].forEach(q => { const x = cx + q * (half - .12), w = .05, c = C('#fff3da').multiplyScalar(1.5); tun.quad([x - w, fb + .015, b], [x + w, fb + .015, b], [x + w, fa + .015, a], [x - w, fa + .015, a], c); });
    }
    if (main) {
      for (let i = 0; i < 4; i++) { const z = zp + (i + .5) * lamp, y = floor(z) + H - .07; tun.box(cx, y, z, 2.2, .06, .28, C('#fdf6e6').multiplyScalar(1.6), 0, true); tun.box(cx, y - .02, z - .9, half * 2, .16, .14, k('#3c4046'), 0, true); }
      [-1.7, 1.7].forEach(x => tun.beam([cx + x, floor(zp) + H - .16, zp], [cx + x, floor(z1) + H - .16, z1], .07, k('#6f757d'), 6));
    }
    // back wall with double doors
    const f1 = floor(z1), W = half; tun.quad([cx + W, f1, z1], [cx - W, f1, z1], [cx - W, f1 + H, z1], [cx + W, f1 + H, z1], main ? k('#5b6067') : k('#2c3036'));
    const dw = main ? 1.1 : .75; [-1, 1].forEach(s => { tun.box(cx + s * dw / 2, f1, z1 - .06, dw - .04, 2.15, .08, main ? C(warmL).multiplyScalar(.55) : k('#dff6e6')); tun.box(cx + s * .12, f1 + .95, z1 - .14, .05, .3, .05, k('#c9ccd0')); });
    colliders.push({ type: 'box', x: cx, z: z1 + .4, hx: half + 1, hz: .4, rot: 0, h: 3.2 });
    [-1, 1].forEach(s => colliders.push({ type: 'box', x: cx + s * (half + .35), z: (hz + z1) / 2, hx: .35, hz: (z1 - hz) / 2, rot: 0, h: 4.4 }));
  }
  passage(0, 2.5, CUT, zb, ramp, true); passage(EX, 1.4, ECUT, zp + 2.6, () => 0, false);
  const wallTex = track(G.canvasTex(1024, 420, (g, W, H) => {
    const r = G.rng(4); g.fillStyle = '#e4e2dc'; g.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 28) for (let x = -40; x < W; x += 80) { const v = 222 + r() * 14 | 0; g.fillStyle = `rgb(${v},${v - 2},${v - 8})`; g.fillRect(x + (y / 28 % 2 ? 40 : 0) + 1, y + 1, 78, 26); }
    g.globalAlpha = .93; g.fillStyle = '#' + warmL.getHexString(); g.fillRect(0, H * .55, W, H * .45); g.fillStyle = pal[2]; g.fillRect(0, H * .5, W, H * .03); g.globalAlpha = 1;
    g.fillStyle = 'rgba(255,255,255,.92)'; g.font = '800 130px "Barlow Condensed", Impact, sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText('7', W * .5, H * .77);
    g.fillStyle = 'rgba(30,30,32,.8)'; g.font = '700 54px "Barlow Condensed", Impact, sans-serif'; g.fillText('TO THE PITCH', W * .5, H * .3);
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, H - 14, W, 14);
  }, { repeat: true }));
  const tunWm = add(tunW.mesh(new THREE.MeshBasicMaterial({ map: wallTex, vertexColors: true }), 'tunnel-walls')), tunM = add(tun.mesh(new THREE.MeshBasicMaterial({ vertexColors: true }), 'tunnel'));
  const endGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: G.glowTex, color: S.dark ? '#5a6680' : '#e8f0ff', transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); endGlow.scale.set(8, 6, 1); endGlow.position.set(0, 1.5, zp + .3); add(endGlow);

  /* podium for the finale */
  const POD = { x: 0, z: -14, r: 4.6, h: .3 };
  if (style === 'final') {
    const n = 40, c = k('#1d1e22'), P = (a, r, y) => [POD.x + Math.cos(a) * r, y, POD.z + Math.sin(a) * r];
    for (let i = 0; i < n; i++) { const a = i / n * PI * 2, b = (i + 1) / n * PI * 2; stone.quad(P(b, POD.r + .7, 0), P(a, POD.r + .7, 0), P(a, POD.r, POD.h), P(b, POD.r, POD.h), k('#2a2b30')); stone.quad(P(b, POD.r, POD.h), P(a, POD.r, POD.h), P(a, 0, POD.h), P(b, 0, POD.h), c); lit.quad(P(b, POD.r - .1, POD.h + .008), P(a, POD.r - .1, POD.h + .008), P(a, POD.r - .2, POD.h + .008), P(b, POD.r - .2, POD.h + .008), C('#e9b95c').multiplyScalar(1.4)); }
  }

  /* giant screens at both ends */
  const te = topOf(mains[2]), SCR = { oldtrafford: [7, te.y + 1, 17], bernabeu: [15, te.y + 2.5, 24], turin: [8, te.y - .2, 16], portugal: [te.d - 2, te.y + 9, 20], riyadh: [te.d - 11, te.y + 9.4, 19], final: [17, te.y + 2.6, 26] }[style];
  [-1, 1].forEach(s => {
    const x = s * (hx + SCR[0]), w = SCR[2], h = w * 9 / 16, y = SCR[1], c = k('#0b0c0e');
    stone.box(x + s * .35, y - h / 2 - .3, 0, .6, h + .6, w + .6, c, 0, true);
    if (s < 0) screenB.quad([x, y - h / 2, w / 2], [x, y - h / 2, -w / 2], [x, y + h / 2, -w / 2], [x, y + h / 2, w / 2], white); else screenB.quad([x, y - h / 2, -w / 2], [x, y - h / 2, w / 2], [x, y + h / 2, w / 2], [x, y + h / 2, -w / 2], white);
    [-w / 3, w / 3].forEach(z => stone.beam([x + s * .5, y - (style === 'portugal' || style === 'riyadh' ? h / 2 + 6 : -h / 2), z], [x + s * .5, y + h / 2 + 3, z], .16, steel));
  });

  /* ---------- meshes ---------- */
  const lambert = o => new THREE.MeshLambertMaterial(Object.assign({ vertexColors: true }, o));
  const stoneM = add(stone.mesh(lambert(), 'structure')), seatM = add(seats.mesh(seatMat(S.concrete), 'seats'));
  const facTex = track(G.canvasTex(512, 512, facades[S.facade], { repeat: true }));
  const facMat = lambert({ map: facTex }); if (S.facade === 'lattice') { facMat.alphaTest = .5; facMat.side = THREE.DoubleSide; }
  add(fac.mesh(facMat, 'facade'));
  const litMat = new THREE.MeshBasicMaterial({ vertexColors: true }), litM = add(lit.mesh(litMat, 'glow-strips'));
  const text = (opts.led || 'NUMBER 7') + '     ';
  const ledTex = track(G.canvasTex(2048, 64, (g, W, H) => {
    g.fillStyle = '#040405'; g.fillRect(0, 0, W, H); g.font = '700 46px "Barlow Condensed", Impact, sans-serif'; g.textBaseline = 'middle';
    const w = Math.max(60, g.measureText(text).width), n = Math.max(1, Math.round(W / w)), step = W / n; // whole repeats, so the scroll never shows a seam
    for (let i = 0; i < n; i++) { g.save(); g.translate(i * step, H / 2 + 2); g.scale(Math.min(1.25, step / w), 1); g.fillStyle = i % 2 ? '#ffffff' : S.letter; g.fillText(text, 6, 0); g.restore(); }
    g.fillStyle = 'rgba(0,0,0,.28)'; for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 1);
  }, { repeat: true }));
  const ledMat = new THREE.MeshBasicMaterial({ map: ledTex, toneMapped: false }); add(led.mesh(ledMat, 'led'));
  const scrTex = track(G.canvasTex(512, 288, (g, W, H) => { const c = g.createLinearGradient(0, 0, W, H); c.addColorStop(0, '#0b0d12'); c.addColorStop(1, '#2a2d34'); g.fillStyle = c; g.fillRect(0, 0, W, H); g.fillStyle = S.letter; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 250px "Barlow Condensed", Impact, sans-serif'; g.fillText('7', W / 2, H / 2 + 14); }));
  const screenMat = new THREE.MeshBasicMaterial({ map: scrTex, toneMapped: false }); add(screenB.mesh(screenMat, 'screens'));

  /* crowd */
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), T = V(), Sc = V(), Y = V(0, 1, 0);
  const place = (im, i, x, y, z, yaw, sx, sy) => im.setMatrixAt(i, M.compose(T.set(x, y, z), Q.setFromAxisAngle(Y, yaw), Sc.set(sx, sy, 1)));
  const person = (() => {
    const p = [], n = [], u = [], c = [], N = 3, v = (x, y, z, nx, ny, nz, kd, s = 0, up = 0) => { p.push(x, y, z); n.push(nx, ny, nz); u.push(s, up); c.push(kd, 0, 0); };
    const half = (y0, r0x, y1, r1x, flat, kd, oz = 0) => { for (let i = 0; i < N; i++) { const a = (i / N - .5) * PI, b = ((i + 1) / N - .5) * PI, q = (t, r, y) => [Math.sin(t) * r, y, Math.cos(t) * r * flat + oz, Math.sin(t), .15, Math.cos(t)]; const A = q(a, r0x, y0), B = q(b, r0x, y0), D = q(b, r1x, y1), E = q(a, r1x, y1); (r1x ? [A, B, D, A, D, E] : [A, B, D]).forEach(k2 => v(...k2, kd)); } };
    half(-.08, .2, .5, .24, .62, 0); half(.5, .24, .58, 0, .62, 0); half(.54, .075, .78, .1, 1, 1, .02); half(.78, .1, .85, 0, 1, 2, .02); // torso, shoulders, face, hair: 24
    const f = (a, b, d, e, m, kd) => [a, b, d, a, d, e].forEach(q => v(q[0], q[1], q[2], m[0], m[1], m[2], kd, q[3] || 0, q[4] || 0));
    f([-.17, -.3, .3], [.17, -.3, .3], [.17, -.02, .3], [-.17, -.02, .3], [0, .3, .95], 4); // knees: 2
    [-1, 1].forEach(s => { const a = s * .2, b = s * .29, h = s * .1, h2 = s * .18; const q = s > 0 ? [[h, .1, .3, s, 1], [h2, .1, .3, s, 1], [b, .5, .03], [a, .5, .08]] : [[h2, .1, .3, s, 1], [h, .1, .3, s, 1], [a, .5, .08], [b, .5, .03]]; f(...q, [0, .35, .93], 3); }); // arms: 4
    const g = new THREE.BufferGeometry(); [['position', p, 3], ['normal', n, 3], ['uv', u, 2], ['color', c, 3]].forEach(([q, a, s]) => g.setAttribute(q, new THREE.Float32BufferAttribute(a, s))); return g;
  })();
  const nN = near.length / 5, fans = add(new THREE.InstancedMesh(person, crowdNearMat(U), nN)); fans.name = 'crowd-near'; fans.frustumCulled = false;
  for (let i = 0; i < nN; i++) place(fans, i, near[i * 5], near[i * 5 + 1], near[i * 5 + 2], near[i * 5 + 3], 1, near[i * 5 + 4]);
  const cg = new THREE.PlaneGeometry(2.5, 1.72); cg.translate(0, .86, 0);
  const nC = cards.length / 5, far = add(new THREE.InstancedMesh(cg, crowdCardMat(U), nC)); far.name = 'crowd-cards'; far.frustumCulled = false;
  for (let i = 0; i < nC; i++) place(far, i, cards[i * 5], cards[i * 5 + 1] - .02, cards[i * 5 + 2], cards[i * 5 + 3], cards[i * 5 + 4], 1);

  /* flags: waved in the vertex shader, two palette colours, plus the four corner flags */
  const nF = Math.min(fansAt.length / 4 | 0, style === 'portugal' ? 90 : 26), fg = new THREE.PlaneGeometry(1.9, 1.25, 6, 2); fg.translate(.95, 0, 0);
  const flagMat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, vertexColors: true });
  { const c = new Float32Array(fg.attributes.position.count * 3); fg.setAttribute('color', new THREE.BufferAttribute(c, 3)); for (let i = 0; i < c.length; i += 3) c[i] = fg.attributes.uv.getX(i / 3); }
  flagMat.onBeforeCompile = shd => {
    link(shd, U);
    shd.vertexShader = shd.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT,uCheer;\nvarying float vS;').replace('#include <color_vertex>', 'vS=color.r; vColor=vec3(1.);').replace('#include <begin_vertex>', `#include <begin_vertex>
      float fp=instanceMatrix[3].x*1.7+instanceMatrix[3].z, wv=sin(uT*(5.+3.*uCheer)-position.x*3.2+fp);
      transformed.z+=wv*.22*position.x; transformed.y+=.1*wv*position.x+sin(uT*2.4+fp)*.25*step(.6,length(instanceMatrix[0].xyz)); transformed.x*=.93;`);
    shd.fragmentShader = shd.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uPal[4];\nvarying float vS;').replace('#include <color_fragment>', 'diffuseColor.rgb=vS<.4?uPal[1]:uPal[0];');
  };
  const flags = add(new THREE.InstancedMesh(fg, flagMat, nF + 4)); flags.name = 'flags'; flags.frustumCulled = false;
  const flagSkip = Math.max(1, (fansAt.length / 4) / nF);
  for (let i = 0; i < nF; i++) { const o = (style === 'portugal' ? (i < 30 ? fansAt.length / 4 - 1 - i : (i - 30) * flagSkip | 0) : i * flagSkip | 0) * 4; place(flags, i, fansAt[o], fansAt[o + 1] + 1, fansAt[o + 2], fansAt[o + 3] + rnd() - .5, 1, 1); }
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b], i) => place(flags, nF + i, a * 52.5, 1.37, b * 34, i, .25, .27));

  /* floodlights: lamp panels plus glow points, eight banks round the ground */
  const lampB = new Builder(), lampBank = [], gp = [], gBank = [], BANKS = 8;
  edges.forEach(e => {
    const w = e.sec.width(e.d), n = Math.max(3, Math.round(w / 4.2));
    for (let i = 0; i < n; i++) {
      const u = (i + .5) / n, y = e.y + (e.yo ? e.yo(u) : 0) - .15, nn = e.sec.nor(u), t = [-nn[1], nn[0]], p = e.sec.at(u, e.d + .1), W = 1.35, bank = ((Math.atan2(p[1], p[0]) / (PI * 2) + 1) % 1 * BANKS) | 0;
      const q = (s, d, yy) => [p[0] + t[0] * s + nn[0] * d, yy, p[1] + t[1] * s + nn[1] * d];
      lampB.quad(q(-W, .5, y - 1), q(W, .5, y - 1), q(W, 0, y), q(-W, 0, y), white); lampBank.push(bank);
      if (i % 2 === 0) { gp.push(...q(0, -.2, y - .5)); gBank.push(bank); }
    }
  });
  const lampMesh = add(lampB.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false }), 'lamps')), lampCol = lampMesh.geometry.attributes.color;
  const pts = (size, op) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(gp.length), 3)); const m = add(new THREE.Points(g, new THREE.PointsMaterial({ size, map: G.glowTex, vertexColors: true, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }))); m.frustumCulled = false; m.name = 'glow'; return g.attributes.color; };
  const glowA = pts(7.5, .85), glowB = pts(low ? 24 : 32, S.rain ? .11 : .075); // second set: soft haze round each rig

  /* camera flashes, twinkling in the shader */
  const FL = low ? 220 : 420, fp = new Float32Array(FL * 3), ph = new Float32Array(FL);
  for (let i = 0; i < FL; i++) { const j = (rnd() * nC | 0) * 5; fp[i * 3] = cards[j]; fp[i * 3 + 1] = cards[j + 1] + 1.1; fp[i * 3 + 2] = cards[j + 2]; ph[i] = rnd(); }
  const flg = new THREE.BufferGeometry(); flg.setAttribute('position', new THREE.BufferAttribute(fp, 3)); flg.setAttribute('ph', new THREE.BufferAttribute(ph, 1));
  const flash = add(new THREE.Points(flg, new THREE.ShaderMaterial({
    uniforms: { uT: U.uT, uCheer: U.uCheer, map: { value: G.glowTex } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute float ph; uniform float uT,uCheer; varying float vA; void main(){ float t=uT*(.35+ph*.3)+ph*97.; float cyc=floor(t), f=fract(t); float go=step(fract(sin(cyc*12.98+ph*78.2)*43758.5),.1+uCheer*.75); vA=go*(1.-smoothstep(0.,.05,f)); vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; gl_PointSize=vA>.01?min(40.,1300./-mv.z):0.; }',
    fragmentShader: 'uniform sampler2D map; varying float vA; void main(){ if(vA<.01) discard; gl_FragColor=vec4(vec3(1.,1.,.96),texture2D(map,gl_PointCoord).a*vA); }'
  }))); flash.frustumCulled = false; flash.name = 'flashes'; flash.visible = !G.reduced;

  /* drizzle that travels with the camera */
  if (S.rain) {
    const n = low ? 420 : 800, a = new Float32Array(n * 6), e = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { const x = rnd() * 26, y = rnd() * 12, z = rnd() * 26; a.set([x, y, z, x, y, z], i * 6); e[i * 2 + 1] = 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('e', new THREE.BufferAttribute(e, 1));
    const m = add(new THREE.LineSegments(g, new THREE.ShaderMaterial({ uniforms: { uT: U.uT, uHz: { value: zp } }, transparent: true, depthWrite: false,
      vertexShader: 'attribute float e; uniform float uT,uHz; varying float vA; void main(){ vec3 b=vec3(26.,12.,26.); vec3 p=position+vec3(uT*.7,-uT*7.5,0.); p=mod(p-cameraPosition,b)-b*.5+cameraPosition; vA=(p.z>uHz&&abs(p.x)<4.)||p.y<0.?0.:.2*(1.-e*.7); p+=e*vec3(-.02,.24,0.); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
      fragmentShader: 'varying float vA; void main(){ gl_FragColor=vec4(.78,.84,.92,vA); }' }))); m.frustumCulled = false; m.name = 'rain';
  }
  /* a 7 of light on the grass (finale) */
  let sevenMat = null;
  if (style === 'final') {
    const st = track(G.canvasTex(512, 512, (g, W, H) => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 450px "Barlow Condensed", Impact, sans-serif'; g.shadowColor = 'rgba(255,214,140,.9)'; g.shadowBlur = 34; g.fillStyle = 'rgba(255,226,170,.85)'; g.fillText('7', W / 2, H / 2 + 15); }));
    sevenMat = new THREE.MeshBasicMaterial({ map: st, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    const g = new THREE.PlaneGeometry(34, 34); g.rotateX(-PI / 2); const m = add(new THREE.Mesh(g, sevenMat)); m.position.set(0, .02, 0); m.name = 'seven';
  }

  /* ---------- lights ---------- */
  const fA = new THREE.DirectionalLight('#eef3ff', 0), fB = new THREE.DirectionalLight('#eef3ff', 0), fH = new THREE.HemisphereLight('#dfe8f5', '#37452b', 0);
  fA.position.set(-50, 45, 40); fB.position.set(50, 45, -40); add(fA); add(fB); add(fH);
  const light = Object.assign({}, S.light), sunFull = light.sun, hemiFull = light.hemi; let lightK = -1;
  function setLights(v) {
    v = clamp(v, 0, 1); if (Math.abs(v - lightK) < .0005) return; lightK = v;
    let sum = 0; const bank = setLights.b;
    for (let i = 0; i < BANKS; i++) { const o = (i * 3) % BANKS, q = clamp((v * BANKS - o) * 2.2, 0, 1); bank[i] = q; sum += q / BANKS; }
    const a = lampCol.array; for (let i = 0; i < lampBank.length; i++) { const q = .035 + bank[lampBank[i]] * 1.5; for (let j = 0; j < 18; j++) a[i * 18 + j] = q * (j % 3 === 2 ? 1.02 : .98); } lampCol.needsUpdate = true;
    for (const at of [glowA, glowB]) { for (let i = 0; i < gBank.length; i++) { const q = bank[gBank[i]]; at.array[i * 3] = q * .93; at.array[i * 3 + 1] = q * .97; at.array[i * 3 + 2] = q; } at.needsUpdate = true; }
    fA.intensity = .32 * S.flood * sum; fB.intensity = .32 * S.flood * sum; fH.intensity = .28 * S.flood * sum;
    const dusk = S.sky === DUSK_P || S.sky === DUSK_R; litMat.color.setScalar(dusk ? .75 + .25 * sum : (S.dark ? .015 : .07) * (1 - sum) + sum); ledMat.color.setScalar(S.dark ? .03 + .97 * clamp(v * 3, 0, 1) : dusk ? .9 : .25 + .75 * sum);
    if (sevenMat) sevenMat.opacity = .5 * sstep((v - .7) / .3);
    if (!dusk) { light.sun = lerp(.05, sunFull, sum); light.hemi = lerp(S.dark ? .16 : .24, hemiFull, sum); if (G.world === world && G.sun) { G.sun.intensity = light.sun; G.hemi.intensity = light.hemi; } }
    endGlow.material.color.set(S.dark ? '#5a6680' : '#e8f0ff').lerp(white, sum);
  }
  setLights.b = new Float32Array(BANKS);

  /* ---------- colliders, ground ---------- */
  const wallBox = (x, z, hw, rot) => colliders.push({ type: 'box', x, z, hx: hw, hz: .22, rot, h: 1.12, noCam: true });
  wallBox(0, -hz - .22, Lx, 0); [-1, 1].forEach(s => wallBox(s * (hx + .22), 0, Lz, PI / 2));
  [[-Lx, -2.5], [2.5, EX - 1.4], [EX + 1.4, Lx]].forEach(([a, b]) => wallBox((a + b) / 2, hz + .22, (b - a) / 2, 0));
  [1, 3, 5, 7].forEach(i => { const s = mains[i], n = 6, w = (r0 + .22) * Math.tan(PI / 4 / n) + .05; for (let q = 0; q < n; q++) { const u = (q + .5) / n, p = s.at(u, .22), nn = s.nor(u); wallBox(p[0], p[1], w, Math.atan2(-nn[0], -nn[1])); } });
  [-1, 1].forEach(a => [-1, 1].forEach(b => colliders.push({ type: 'circle', x: a * 52.5, z: b * 34, r: .05, h: 1.5, noCam: true, soft: true })));
  const T0 = S.tiers[0], dTop = T0.d0 + T0.rows * TR;
  function height(x, z) {
    if (z > hz) { if (Math.abs(x) < CUT) return ramp(z); if (Math.abs(x - EX) < ECUT) return 0; }
    const ax = Math.abs(x) - Lx, az = Math.abs(z) - Lz, d = ax > 0 && az > 0 ? Math.hypot(ax, az) - r0 : Math.max(Math.abs(x) - hx, Math.abs(z) - hz);
    if (d > .44) return d < 1.2 ? 1 : 1 + (Math.min(d, dTop) - 1.2) / TR * T0.ri + .2;
    if (style === 'final') { const q = Math.hypot(x - POD.x, z - POD.z); if (q < POD.r + .7) return POD.h * clamp((POD.r + .7 - q) / .7, 0, 1); }
    return 0;
  }
  const bounds = { x0: -hx - 7, x1: hx + 7, z0: -hz - 7, z1: zb };
  const A = (x, z, yaw) => ({ x, y: height(x, z), z, yaw });
  const anchors = {
    tunnel: A(0, zp + 7.6, 0), tunnelMid: A(0, zp + 3.6, 0), tunnelExit: A(0, hz - 1.6, 0), bench: A(-13, hz - 3.6, PI), centre: A(0, 0, 0),
    spotR: A(41.5, 0, -PI / 2), spotL: A(-41.5, 0, PI / 2), freekick: A(28, 6.5, Math.atan2(-(52.5 - 28), 6.5)), cornerR: A(51.6, 33.1, 0), podium: A(POD.x, POD.z + (style === 'final' ? 0 : 0), PI), screenView: A(24, -10, Math.atan2(-(hx - 24), -10)), exit: A(EX, zp + .9, PI)
  };

  /* ---------- run time ---------- */
  let cheerNow = .08, cheerHold = 0, cheerTarget = .08, screenReq = 0, screenOwn = null;
  const update = (dt, t, p) => {
    U.uT.value = t % 3600;
    if (cheerHold > 0) cheerHold -= dt; else cheerTarget += (.08 - cheerTarget) * (1 - Math.exp(-dt * .3));
    cheerNow += (cheerTarget - cheerNow) * (1 - Math.exp(-dt * (cheerTarget > cheerNow ? 6 : 1.2))); U.uCheer.value = G.reduced ? Math.min(.08, cheerNow) : cheerNow;
    ledTex.offset.x = G.reduced ? 0 : (t * .02) % 1;
    for (let i = 0; i < 2; i++) if (nets[i].on) stepNet(nets[i], dt);
    if (p) { const q = clamp((p.z - zp) / 7, 0, 1); endGlow.material.opacity = .55 * q; endGlow.visible = q > .02; }
  };
  const world = {
    group, spawn: { x: 0, z: zp + 8.6, yaw: 0 }, height, bounds, colliders, surface: 'grass',
    goals: [{ x: -52.5, z: 0, yaw: -PI / 2, w: 7.32, h: 2.44, d: 2 }, { x: 52.5, z: 0, yaw: PI / 2, w: 7.32, h: 2.44, d: 2 }],
    anchors, sky: S.sky, light, update, setLights, style,
    cheer(level = 1) { cheerTarget = clamp(level, .04, 1); cheerHold = 1.6 + level * 2.6; },
    netHit(i, y, z) { const n = nets[i]; if (!n) return; n.on = true; n.t = 0; n.y = clamp(y, .1, 2.4); n.z = clamp(z || 0, -3.6, 3.6); },
    setScreen(url) {
      if (!url) return; const id = ++screenReq;
      G.loadTex(url).then(src => {
        if (id !== screenReq) return; const t = src.clone(), a = src.image.width / src.image.height, s = 16 / 9; t.needsUpdate = true;
        if (a > s) { t.repeat.set(s / a, 1); t.offset.set((1 - s / a) / 2, 0); } else { t.repeat.set(1, a / s); t.offset.set(0, (1 - a / s) * .7); }
        screenMat.map = t; screenMat.needsUpdate = true; if (screenOwn) screenOwn.dispose(); screenOwn = t;
      }).catch(() => {});
    },
    dispose() {
      screenReq++; group.traverse(o => { if (o.geometry && !o.isSprite) o.geometry.dispose(); if (o.material) o.material.dispose(); if (o.isInstancedMesh) o.dispose(); });
      tex.forEach(t => t.dispose()); if (screenOwn) screenOwn.dispose();
    }
  };
  setLights(opts.lights !== undefined ? opts.lights : S.dark ? 0 : 1);
  world.stats = { near: nN, cards: nC, people: nN + nC * 4 };
  return world;
};
})();
