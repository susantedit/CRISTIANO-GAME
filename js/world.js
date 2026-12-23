/* The 3D world: a Madeira street at dusk, a floodlit stadium that changes
   colours with each club, and a trophy plinth for the finale.
   Scroll drives the camera along one spline through every chapter. */
(() => {
'use strict';
const root = document.documentElement;
const canvas = document.getElementById('gl');
if (!window.THREE) { root.classList.add('no-gl'); return; }
THREE.ColorManagement.legacyMode = false;

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
catch (e) { root.classList.add('no-gl'); return; }

const coarse = matchMedia('(pointer:coarse)').matches;
const weak = (navigator.hardwareConcurrency || 4) <= 4 || coarse;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, weak ? 1 : 1.5));
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 4000);
scene.fog = new THREE.FogExp2(0x0c121a, 0.003);

/* ---------- helpers ---------- */
const C = h => new THREE.Color(h);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
let seed = 7;
const rand = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const R = (a, b) => a + (b - a) * rand();
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = x => { x = clamp(x, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const maxAniso = renderer.capabilities.getMaxAnisotropy();

function canvasTex(w, h, draw, opt = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (opt.srgb !== false) t.encoding = THREE.sRGBEncoding;
  if (opt.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = maxAniso;
  t.userData.canvas = c;
  return t;
}
const glowTex = canvasTex(128, 128, (g, w, h) => {
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.15, 'rgba(255,255,255,.6)');
  r.addColorStop(.45, 'rgba(255,255,255,.12)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, w, h);
});
function glow(color, size, opacity = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.set(size, size, 1);
  return s;
}
const lambert = (color, extra) => new THREE.MeshLambertMaterial(Object.assign({ color }, extra));

/* ---------- environment map for metals (built once, offline scene) ---------- */
const env = (() => {
  const es = new THREE.Scene();
  es.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.MeshBasicMaterial({ color: '#1a1e24', side: THREE.BackSide })));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshBasicMaterial({ color: '#1f3a22' }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -8; es.add(floor);
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    const p = new THREE.Mesh(new THREE.PlaneGeometry(14, 4), new THREE.MeshBasicMaterial({ color: C('#ffffff').multiplyScalar(4), side: THREE.DoubleSide }));
    p.position.set(Math.cos(a) * 30, 18, Math.sin(a) * 30); p.lookAt(0, 0, 0); es.add(p);
  }
  const warm = new THREE.Mesh(new THREE.PlaneGeometry(40, 10), new THREE.MeshBasicMaterial({ color: C('#ffcf8a').multiplyScalar(1.5), side: THREE.DoubleSide }));
  warm.position.set(0, 4, -40); es.add(warm);
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(es, 0.03);
  pm.dispose();
  return rt.texture;
})();

/* ---------- sky, stars, moon (follow the camera) ---------- */
const skyG = new THREE.Group(); scene.add(skyG);
const skyU = {
  top: { value: C('#03050a') }, hor: { value: C('#152030') }, bot: { value: C('#05070a') },
  gdir: { value: V(-.35, .06, 1).normalize() }, gcol: { value: C('#000000') }
};
const sky = new THREE.Mesh(new THREE.SphereGeometry(3000, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform vec3 top; uniform vec3 hor; uniform vec3 bot; uniform vec3 gcol; uniform vec3 gdir; varying vec3 vP;
    void main(){ vec3 d = normalize(vP); float h = d.y;
      vec3 c = h > 0.0 ? mix(hor, top, smoothstep(0.0, 0.5, h)) : mix(hor, bot, smoothstep(0.0, 0.1, -h));
      float g = pow(max(dot(d, gdir), 0.0), 5.0) * (1.0 - smoothstep(0.0, 0.45, abs(h)));
      c += gcol * g;
      gl_FragColor = linearToOutputTexel(vec4(c, 1.0)); }`
}));
sky.renderOrder = -2; skyG.add(sky);

const starGeo = new THREE.BufferGeometry();
{
  const n = 1400, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const th = R(0, Math.PI * 2), y = R(.06, 1), r = Math.sqrt(1 - y * y);
    a[i * 3] = Math.cos(th) * r * 2600; a[i * 3 + 1] = y * 2600; a[i * 3 + 2] = Math.sin(th) * r * 2600;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(a, 3));
}
const starMat = new THREE.PointsMaterial({ color: '#dfe8ff', size: 1.6, sizeAttenuation: false, transparent: true, opacity: .6, fog: false, depthWrite: false });
const stars = new THREE.Points(starGeo, starMat); stars.renderOrder = -1; skyG.add(stars);

const moonDir = V(-.33, .2, 1).normalize();
const moonTex = canvasTex(256, 256, (g) => {
  const r = g.createRadialGradient(118, 110, 10, 128, 128, 120);
  r.addColorStop(0, '#fbfaf3'); r.addColorStop(.85, '#d9d6cb'); r.addColorStop(1, 'rgba(210,206,195,0)');
  g.fillStyle = r; g.beginPath(); g.arc(128, 128, 118, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(120,118,110,.18)';
  [[95, 100, 22], [150, 90, 14], [140, 150, 26], [90, 160, 12], [170, 130, 9]].forEach(([x, y, s]) => { g.beginPath(); g.arc(x, y, s, 0, Math.PI * 2); g.fill(); });
});
const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex, fog: false, transparent: true, depthWrite: false }));
moon.scale.set(80, 80, 1); moon.position.copy(moonDir).multiplyScalar(2400); skyG.add(moon);
const moonHalo = glow('#9fb6e8', 520, .22); moonHalo.material.fog = false; moonHalo.position.copy(moon.position); skyG.add(moonHalo);

/* ---------- lights ---------- */
const hemi = new THREE.HemisphereLight('#9fb4c8', '#1a261a', .4); scene.add(hemi);
const moonLight = new THREE.DirectionalLight('#9db2e0', .3); moonLight.position.copy(moonDir).multiplyScalar(100); scene.add(moonLight);
const spots = [];
[[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
  const s = new THREE.SpotLight('#f4f7ff', .9, 0, .95, .85, 1);
  s.position.set(sx * 46, 30, sz * 40); s.target.position.set(sx * 14, 0, sz * 6);
  scene.add(s, s.target); spots.push(s);
});

/* =====================================================================
   STADIUM  (pitch along X: 105 x 68, centred at origin)
   ===================================================================== */
const stadium = new THREE.Group(); scene.add(stadium);

const pitchTex = canvasTex(2048, 1434, (g, W, H) => {
  const s = W / 120, X = m => (m + 60) * s, Z = m => (m + 42) * s;
  for (let i = 0; i < 24; i++) { g.fillStyle = i % 2 ? '#4d6a31' : '#5a783a'; g.fillRect(i * W / 24, 0, W / 24 + 1, H); }
  const img = g.getImageData(0, 0, W, H), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - .5) * 22; d[i] += n * .6; d[i + 1] += n; d[i + 2] += n * .4; }
  g.putImageData(img, 0, 0);
  // wear in the goalmouths
  [-50, 50].forEach(x => { const r = g.createRadialGradient(X(x), Z(0), 0, X(x), Z(0), 5 * s); r.addColorStop(0, 'rgba(96,86,54,.35)'); r.addColorStop(1, 'rgba(96,86,54,0)'); g.fillStyle = r; g.fillRect(0, 0, W, H); });
  g.strokeStyle = 'rgba(244,244,238,.93)'; g.lineWidth = .12 * s; g.fillStyle = 'rgba(244,244,238,.93)';
  g.strokeRect(X(-52.5), Z(-34), 105 * s, 68 * s);
  g.beginPath(); g.moveTo(X(0), Z(-34)); g.lineTo(X(0), Z(34)); g.stroke();
  g.beginPath(); g.arc(X(0), Z(0), 9.15 * s, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.arc(X(0), Z(0), .22 * s, 0, Math.PI * 2); g.fill();
  [-1, 1].forEach(sx => {
    const gx = sx * 52.5;
    g.strokeRect(Math.min(X(gx), X(gx - sx * 16.5)), Z(-20.16), 16.5 * s, 40.32 * s);
    g.strokeRect(Math.min(X(gx), X(gx - sx * 5.5)), Z(-9.16), 5.5 * s, 18.32 * s);
    const spx = gx - sx * 11;
    g.beginPath(); g.arc(X(spx), Z(0), .22 * s, 0, Math.PI * 2); g.fill();
    const a = Math.acos(5.5 / 9.15), base = sx < 0 ? 0 : Math.PI;
    g.beginPath(); g.arc(X(spx), Z(0), 9.15 * s, base - a, base + a); g.stroke();
    [-1, 1].forEach(sz => { g.beginPath(); g.arc(X(gx), Z(sz * 34), 1 * s, 0, Math.PI * 2); g.stroke(); });
  });
});
const pitch = new THREE.Mesh(new THREE.PlaneGeometry(120, 84), lambert('#c3bba6', { map: pitchTex }));
pitch.rotation.x = -Math.PI / 2; stadium.add(pitch);
const apron = new THREE.Mesh(new THREE.PlaneGeometry(200, 160), lambert('#1e3320'));
apron.rotation.x = -Math.PI / 2; apron.position.y = -.02; stadium.add(apron);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(1100, 1100), lambert('#0c0f0d'));
ground.rotation.x = -Math.PI / 2; ground.position.y = -.06; stadium.add(ground);

/* goals and nets */
const white = new THREE.MeshStandardMaterial({ color: '#f4f4f2', roughness: .35, metalness: .1, envMap: env, envMapIntensity: .6 });
const netMat = new THREE.LineBasicMaterial({ color: '#e8ece8', transparent: true, opacity: .5 });
function netGrid(o, u, v, nu, nv) {
  const pos = new Float32Array((nu + 1) * (nv + 1) * 3), idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const k = (j * (nu + 1) + i) * 3;
    pos[k] = o.x + u.x * i / nu + v.x * j / nv; pos[k + 1] = o.y + u.y * i / nu + v.y * j / nv; pos[k + 2] = o.z + u.z * i / nu + v.z * j / nv;
    if (i < nu) idx.push(j * (nu + 1) + i, j * (nu + 1) + i + 1);
    if (j < nv) idx.push(j * (nu + 1) + i, (j + 1) * (nu + 1) + i);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx);
  return { line: new THREE.LineSegments(geo, netMat), base: pos.slice(), nu, nv };
}
let backNet = null;
[-1, 1].forEach(sx => {
  const gx = sx * 52.5, g = new THREE.Group();
  const post = new THREE.CylinderGeometry(.06, .06, 2.44, 16);
  [-3.66, 3.66].forEach(z => { const m = new THREE.Mesh(post, white); m.position.set(gx, 1.22, z); g.add(m); });
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 7.44, 16), white);
  bar.rotation.x = Math.PI / 2; bar.position.set(gx, 2.44, 0); g.add(bar);
  const back = netGrid(V(gx + sx * 2, 0, -3.66), V(0, 0, 7.32), V(0, 2, 0), 36, 10);
  g.add(back.line);
  g.add(netGrid(V(gx, 2.44, -3.66), V(0, 0, 7.32), V(sx * 2, -.44, 0), 36, 10).line);
  [-3.66, 3.66].forEach(z => g.add(netGrid(V(gx, 0, z), V(sx * 2, 0, 0), V(0, 2.3, 0), 10, 11).line));
  if (sx > 0) backNet = back;
  stadium.add(g);
});
/* corner flags */
[[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
  const p = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, 1.5, 6), white); p.position.set(sx * 52.5, .75, sz * 34); stadium.add(p);
  const f = new THREE.Mesh(new THREE.PlaneGeometry(.45, .32), lambert('#f2c400', { side: THREE.DoubleSide })); f.position.set(sx * 52.5 + .23, 1.32, sz * 34); stadium.add(f);
});

/* stands: four sides, raked rows of concrete, a crowd of instances, roof, rim lights */
const ROWS = 30, ROWD = .8, RISE = .55, BASE = 1.0, SEAT = weak ? .95 : .8;
const sides = [
  { rot: 0, L: 112, d0: 41 }, { rot: Math.PI, L: 112, d0: 41 },
  { rot: Math.PI / 2, L: 76, d0: 57 }, { rot: -Math.PI / 2, L: 76, d0: 57 }
];
const stepGeo = new THREE.BoxGeometry(1, 1, 1);
const concrete = lambert('#3b3e42');
const steps = new THREE.InstancedMesh(stepGeo, concrete, sides.length * ROWS);
steps.frustumCulled = false; stadium.add(steps);
const seats = [];
const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3(), tmpP = new THREE.Vector3();
const yAxis = V(0, 1, 0);
let si = 0;
const ledTexs = [];
function ledCanvasTex() {
  const t = canvasTex(2048, 64, (g, w, h) => { g.fillStyle = '#050505'; g.fillRect(0, 0, w, h); }, {});
  t.wrapS = THREE.RepeatWrapping; ledTexs.push(t); return t;
}
const ledTex = ledCanvasTex();
const ledMat = new THREE.MeshBasicMaterial({ map: ledTex, toneMapped: false });
const rimMat = new THREE.MeshBasicMaterial({ color: '#eef4ff', toneMapped: false });
const roofMat = lambert('#15181c');
const facadeMat = lambert('#202328');
const TOP = BASE + RISE * ROWS;
sides.forEach(sd => {
  const q = new THREE.Quaternion().setFromAxisAngle(yAxis, sd.rot);
  const toWorld = (x, y, z) => V(x, y, z).applyQuaternion(q);
  for (let i = 0; i < ROWS; i++) {
    const h = BASE + RISE * (i + 1);
    tmpP.copy(toWorld(0, h / 2, sd.d0 + ROWD / 2 + i * ROWD));
    tmpS.set(sd.L, h, ROWD);
    steps.setMatrixAt(si++, tmpM.compose(tmpP, q, tmpS));
    for (let x = -sd.L / 2 + .8; x < sd.L / 2 - .8; x += SEAT) {
      if (rand() < .06) continue;
      seats.push({ p: toWorld(x + R(-.08, .08), h + .38 + R(-.05, .08), sd.d0 + ROWD * .45 + i * ROWD), q, r: rand(), s: rand() });
    }
  }
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.copy(toWorld(x, y, z)); m.quaternion.copy(q); stadium.add(m); return m; };
  const roofY = TOP + 7.5;
  add(new THREE.BoxGeometry(sd.L + 6, .8, 22), roofMat, 0, roofY, sd.d0 + 6 + 11);
  add(new THREE.BoxGeometry(sd.L + 6, roofY + .4, .7), facadeMat, 0, (roofY + .4) / 2, sd.d0 + ROWS * ROWD + .6);
  add(new THREE.BoxGeometry(sd.L - 2, .3, .4), rimMat, 0, roofY - .55, sd.d0 + 6.3);
  // pitch-side LED boards and a ribbon board on the stand fascia
  const ledLen = sd.L > 100 ? 100 : 62;
  const board = add(new THREE.PlaneGeometry(ledLen, .9), ledMat, 0, .45, sd.d0 - (sd.L > 100 ? 4 : 1.5));
  board.rotateY(Math.PI);
  const ribbon = add(new THREE.PlaneGeometry(sd.L - 2, .5), ledMat, 0, BASE + RISE * 13 + .3, sd.d0 + ROWD * 13 - .02);
  ribbon.rotateY(Math.PI);
  for (let x = -sd.L / 2 + 4; x <= sd.L / 2 - 4; x += 7) {
    const gsp = glow('#e9f1ff', 9, .5); gsp.position.copy(toWorld(x, roofY - .7, sd.d0 + 6.1)); stadium.add(gsp);
  }
});
steps.instanceMatrix.needsUpdate = true;

// one spectator: shoulders and torso in the shirt colour, a head with its own skin and hair tone
const crowdGeo = (() => {
  const pos = [], nor = [], col = [];
  const push = (geo, x, y, z, shade) => {
    const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i) + x, p.getY(i) + y, p.getZ(i) + z); nor.push(n.getX(i), n.getY(i), n.getZ(i)); col.push(...shade); }
  };
  const flat = g => g.scale(1, 1, .62), HEAD = [-1, 0, 0]; // -1 marks head vertices for the shader below
  push(flat(new THREE.CylinderGeometry(.27, .2, .58, 6, 1, true)), 0, -.1, 0, [1, 1, 1]);
  push(flat(new THREE.ConeGeometry(.27, .07, 6, 1, true)), 0, .225, 0, [1, 1, 1]);
  push(new THREE.CylinderGeometry(.105, .085, .2, 6, 1, true), 0, .33, .02, HEAD);
  push(new THREE.ConeGeometry(.105, .06, 6, 1, true), 0, .46, .02, HEAD);
  const g = new THREE.BufferGeometry();
  [['position', pos], ['normal', nor], ['color', col]].forEach(([k, a]) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)));
  return g;
})();
for (let i = seats.length - 1; i > 0; i--) { const j = (rand() * (i + 1)) | 0; [seats[i], seats[j]] = [seats[j], seats[i]]; } // shuffled, so a smaller count thins the crowd evenly
const crowdMat = lambert('#ffffff', { emissive: '#070707', vertexColors: true });
crowdMat.onBeforeCompile = sh => {
  sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', `#include <color_vertex>
    if (color.r < 0.0) {
      float who = fract(sin(instanceMatrix[3].x * 12.9898 + instanceMatrix[3].z * 78.233) * 43758.5453);
      vec3 skin = mix(vec3(.56, .33, .22), vec3(.13, .065, .04), who * who);
      vec3 hair = mix(vec3(.02, .015, .012), vec3(.2, .11, .05), fract(who * 7.0));
      vColor.rgb = position.y > .4 ? hair : skin;
    }`);
};
const crowd = new THREE.InstancedMesh(crowdGeo, crowdMat, seats.length);
crowd.frustumCulled = false;
seats.forEach((s, i) => { tmpS.set(1, .9 + s.s * .25, 1); crowd.setMatrixAt(i, tmpM.compose(s.p, s.q, tmpS)); crowd.setColorAt(i, C('#888888')); });
crowd.instanceMatrix.needsUpdate = true;
stadium.add(crowd);

/* camera flashes in the crowd */
const FL = weak ? 260 : 520;
const flashGeo = new THREE.BufferGeometry();
const flashPos = new Float32Array(FL * 3), flashCol = new Float32Array(FL * 3), flashLife = new Float32Array(FL);
for (let i = 0; i < FL; i++) {
  const s = seats[(rand() * seats.length) | 0];
  flashPos[i * 3] = s.p.x; flashPos[i * 3 + 1] = s.p.y + .5; flashPos[i * 3 + 2] = s.p.z;
}
flashGeo.setAttribute('position', new THREE.BufferAttribute(flashPos, 3));
flashGeo.setAttribute('color', new THREE.BufferAttribute(flashCol, 3));
const flashes = new THREE.Points(flashGeo, new THREE.PointsMaterial({ size: 1.4, map: glowTex, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
flashes.frustumCulled = false; stadium.add(flashes);

/* giant screens at both ends */
const screenMat = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
const screenTexs = {};
[-1, 1].forEach(sx => {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(23.2, 13.6, .6), roofMat);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(22, 12.4), screenMat); scr.position.z = .31;
  g.add(frame, scr);
  g.position.set(sx * 78, TOP + 15, 0); g.rotation.y = sx > 0 ? -Math.PI / 2 : Math.PI / 2;
  stadium.add(g);
});
const SCREEN_ASPECT = 22 / 12.4;
const loader = new THREE.TextureLoader();
function setScreen(src) {
  if (!src) return;
  const apply = t => { screenMat.map = t; screenMat.needsUpdate = true; };
  if (screenTexs[src]) return apply(screenTexs[src]);
  loader.load(src, t => {
    t.encoding = THREE.sRGBEncoding;
    const a = t.image.width / t.image.height;
    if (a > SCREEN_ASPECT) { t.repeat.set(SCREEN_ASPECT / a, 1); t.offset.set((1 - t.repeat.x) / 2, 0); }
    else { t.repeat.set(1, a / SCREEN_ASPECT); t.offset.set(0, (1 - t.repeat.y) / 2); }
    screenTexs[src] = t; apply(t);
  }, undefined, () => {});
}

/* city lights around the stadium */
function lightField(n, gen, size, op) {
  const geo = new THREE.BufferGeometry(), p = new Float32Array(n * 3), c = new Float32Array(n * 3);
  const warm = C('#ffc27a'), cool = C('#dfe9ff'), tc = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const v = gen(i); p[i * 3] = v.x; p[i * 3 + 1] = v.y; p[i * 3 + 2] = v.z;
    tc.copy(rand() < .7 ? warm : cool).multiplyScalar(R(.5, 1.1)); c[i * 3] = tc.r; c[i * 3 + 1] = tc.g; c[i * 3 + 2] = tc.b;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: op, fog: false, depthWrite: false }));
  pts.frustumCulled = false;
  return pts;
}
stadium.add(lightField(weak ? 1500 : 2600, () => {
  let a, r; do { a = R(0, Math.PI * 2); r = R(130, 900); } while (Math.cos(a) * r < -380);
  return V(Math.cos(a) * r, R(0, 1) < .85 ? R(0, 14) : R(14, 60), Math.sin(a) * r);
}, 2, .75));

/* =====================================================================
   THE STREET  (Funchal, Madeira — a steep calçada street at dusk)
   ===================================================================== */
const X0 = -700;
const street = new THREE.Group(); scene.add(street);
const hz = z => (z < 40 ? (40 - z) * .075 : 0);

function calcada(light) {
  return canvasTex(1024, 1024, (g, W, H) => {
    g.fillStyle = light ? '#8f8a80' : '#232325'; g.fillRect(0, 0, W, H);
    const S = 13;
    for (let y = 0; y < H; y += S) for (let x = 0; x < W; x += S) {
      const band = (y + 70 * Math.sin(x / W * Math.PI * 4)) % 256;
      const isWhite = light ? rand() > .04 : (band + 256) % 256 < 118;
      const v = R(-14, 14);
      g.fillStyle = isWhite ? `rgb(${218 + v},${213 + v},${202 + v})` : `rgb(${44 + v},${44 + v},${47 + v})`;
      const jx = R(-1.5, 1.5), jy = R(-1.5, 1.5);
      g.beginPath();
      if (g.roundRect) g.roundRect(x + 1.2 + jx, y + 1.2 + jy, S - 2.4, S - 2.4, 3); else g.rect(x + 1.2 + jx, y + 1.2 + jy, S - 2.4, S - 2.4);
      g.fill();
    }
  }, { repeat: true });
}
function slopedStrip(w, x, lift, mat, rep) {
  const geo = new THREE.PlaneGeometry(w, 134, 1, 67); geo.rotateX(-Math.PI / 2); geo.translate(0, 0, -23);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, hz(p.getZ(i)) + lift);
  geo.computeVertexNormals();
  const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * rep[0], uv.getY(i) * rep[1]);
  const m = new THREE.Mesh(geo, mat); m.position.x = X0 + x; street.add(m); return m;
}
slopedStrip(7, 0, 0, lambert('#ffffff', { map: calcada(false) }), [1.75, 33]);
const walk = lambert('#ffffff', { map: calcada(true) });
slopedStrip(1.3, -4.15, .12, walk, [.33, 33]);
slopedStrip(1.3, 4.15, .12, walk, [.33, 33]);
const prom = new THREE.Mesh(new THREE.PlaneGeometry(80, 12), lambert('#2a2b2d')); prom.rotation.x = -Math.PI / 2; prom.position.set(X0, .01, 46); street.add(prom);
const wall = new THREE.Mesh(new THREE.BoxGeometry(80, .9, .5), lambert('#d7d2c6')); wall.position.set(X0, .45, 51.5); street.add(wall);

/* houses: whitewashed and ochre walls, basalt trim, terracotta hipped roofs, green shutters */
const wallCols = ['#eee8db', '#e7d3ad', '#f3efe6', '#e3c39a', '#dcdcd2', '#efd9c2', '#e9e1cf'];
const roofGeo = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4); roofGeo.rotateY(Math.PI / 4);
const roofTile = lambert('#8a5b45');
const plaster = canvasTex(512, 512, (g, w, h) => { // weathered limewash: blotches, rain streaks, damp at the foot
  g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { const x = R(0, w), y = R(0, h), q = R(14, 80), c = g.createRadialGradient(x, y, 0, x, y, q), k = rand() < .6 ? '96,84,68' : '255,252,244'; c.addColorStop(0, `rgba(${k},${R(.03, .11)})`); c.addColorStop(1, `rgba(${k},0)`); g.fillStyle = c; g.fillRect(x - q, y - q, q * 2, q * 2); }
  for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(70,62,52,${R(.03, .1)})`; g.fillRect(R(0, w), R(0, h * .5), R(1, 5), R(40, 260)); }
  const d = g.createLinearGradient(0, h * .72, 0, h); d.addColorStop(0, 'rgba(60,54,46,0)'); d.addColorStop(1, 'rgba(60,54,46,.4)'); g.fillStyle = d; g.fillRect(0, 0, w, h);
});
const pane = canvasTex(128, 192, (g, w, h) => { // a sash window: painted frame, glass, uneven light
  g.fillStyle = '#8d8069'; g.fillRect(0, 0, w, h);
  const cw = (w - 30) / 2, chh = (h - 40) / 3;
  for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) { const y = 10 + j * (chh + 10), c = g.createLinearGradient(0, 0, 0, h); c.addColorStop(0, '#fff0d0'); c.addColorStop(1, '#e7b56e'); g.fillStyle = c; g.fillRect(10 + i * (cw + 10), y, cw, chh); }
});
const trim = lambert('#2b2b2d');
const winSpots = [];
const houseBox = new THREE.BoxGeometry(1, 1, 1);
[-1, 1].forEach(s => {
  let z = 38;
  while (z > -90) {
    const w = R(5, 9), zc = z - w / 2, d = 8;
    const yb = hz(z) - .6, H = R(6.5, 11.5) + w * .075;
    const m = new THREE.Mesh(houseBox, lambert(wallCols[(rand() * wallCols.length) | 0], { map: plaster }));
    m.scale.set(d, H, w - .15); m.position.set(X0 + s * (4.8 + d / 2), yb + H / 2, zc); street.add(m);
    const base = new THREE.Mesh(houseBox, trim); base.scale.set(d + .1, 1.1, w - .1); base.position.set(m.position.x, yb + .55 + .6, zc); street.add(base);
    const rh = R(1.4, 2.2);
    const rf = new THREE.Mesh(roofGeo, roofTile); rf.scale.set(d + .7, rh, w + .5); rf.position.set(m.position.x, yb + H + rh / 2, zc); street.add(rf);
    const floors = Math.floor((H - 1.6) / 3), cols = Math.max(1, Math.floor(w / 2.3));
    const door = (rand() * cols) | 0;
    for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) {
      const wz = zc - w / 2 + (c + .5) * w / cols;
      const ground0 = hz(wz) + .12;
      const y = f === 0 ? ground0 + 1.25 : ground0 + 1.7 + f * 3;
      if (y + 1 > yb + H) continue;
      winSpots.push({ x: X0 + s * 4.77, y, z: wz, s, door: f === 0 && c === door, lit: rand() < .42 });
    }
    z -= w;
  }
});
const winGeo = new THREE.PlaneGeometry(1, 1);
function inst(mat, list, fn) {
  const im = new THREE.InstancedMesh(winGeo, mat, Math.max(1, list.length));
  list.forEach((w, i) => { fn(w, tmpP, tmpS); tmpQ.setFromAxisAngle(yAxis, w.s > 0 ? -Math.PI / 2 : Math.PI / 2); im.setMatrixAt(i, tmpM.compose(tmpP, tmpQ, tmpS)); });
  im.count = list.length; im.frustumCulled = false; street.add(im); return im;
}
const lit = winSpots.filter(w => w.lit && !w.door), dark = winSpots.filter(w => !w.lit && !w.door), doors = winSpots.filter(w => w.door);
inst(new THREE.MeshBasicMaterial({ color: C('#ffc477').multiplyScalar(1.1), map: pane }), lit, (w, p, s) => { p.set(w.x, w.y, w.z); s.set(.95, 1.45, 1); });
inst(lambert('#39434d', { map: pane }), dark, (w, p, s) => { p.set(w.x, w.y, w.z); s.set(.95, 1.45, 1); });
inst(lambert('#3b2a1e'), doors, (w, p, s) => { p.set(w.x, w.y - .15, w.z); s.set(1.1, 2.3, 1); });
const shut = winSpots.filter(w => !w.door);
const shutters = [];
shut.forEach(w => { shutters.push({ x: w.x - w.s * .02, y: w.y, z: w.z - .72, s: w.s }, { x: w.x - w.s * .02, y: w.y, z: w.z + .72, s: w.s }); });
inst(lambert('#2c5b3d'), shutters, (w, p, s) => { p.set(w.x, w.y, w.z); s.set(.5, 1.5, 1); });

/* church at the top of the street, the view the boy grew up looking at */
{
  const cz = -98, cy = hz(-90);
  const wc = lambert('#efebe2', { emissive: '#2a2622' });
  const main = new THREE.Mesh(houseBox, wc); main.scale.set(13, 15, 10); main.position.set(X0, cy + 7.5, cz); street.add(main);
  [-6.5, 6.5].forEach(x => { const p = new THREE.Mesh(houseBox, trim); p.scale.set(.8, 15.2, .8); p.position.set(X0 + x, cy + 7.6, cz + 5); street.add(p); });
  const gable = new THREE.Mesh(roofGeo, wc); gable.scale.set(13.5, 4, 10.5); gable.position.set(X0, cy + 17, cz); street.add(gable);
  const tower = new THREE.Mesh(houseBox, wc); tower.scale.set(4.2, 24, 4.2); tower.position.set(X0 + 8.6, cy + 12, cz + 1); street.add(tower);
  const cap = new THREE.Mesh(roofGeo, trim); cap.scale.set(4.6, 4, 4.6); cap.position.set(X0 + 8.6, cy + 26, cz + 1); street.add(cap);
  const bell = new THREE.Mesh(winGeo, new THREE.MeshBasicMaterial({ color: '#ffbf6b' })); bell.scale.set(1.4, 2.2, 1); bell.position.set(X0 + 8.6, cy + 20, cz + 3.12); street.add(bell);
  const doorC = new THREE.Mesh(winGeo, lambert('#3b2a1e')); doorC.scale.set(2.6, 4.4, 1); doorC.position.set(X0, cy + 2.2, cz + 5.02); street.add(doorC);
  const rose = glow('#ffc57d', 3.2, .9); rose.position.set(X0, cy + 11, cz + 5.3); street.add(rose);
  const rw = new THREE.Mesh(new THREE.CircleGeometry(1.1, 32), new THREE.MeshBasicMaterial({ color: '#ffcf8c' })); rw.position.set(X0, cy + 11, cz + 5.03); street.add(rw);
}

/* wall lanterns + warm light pools */
const lampMat = new THREE.MeshBasicMaterial({ color: C('#ffd08a').multiplyScalar(1.4) });
for (let z = 30, k = 0; z > -86; z -= 13, k++) {
  const s = k % 2 ? 1 : -1, y = hz(z) + 4.6;
  const box = new THREE.Mesh(houseBox, lampMat); box.scale.set(.3, .45, .3); box.position.set(X0 + s * 4.5, y, z); street.add(box);
  const g = glow('#ffb35e', 4.2, .75); g.position.copy(box.position); street.add(g);
}
const streetLights = [22, 2, -20].map((z, k) => {
  const l = new THREE.PointLight('#ffb168', 1.3, 30, 2);
  l.position.set(X0 + (k % 2 ? 3.6 : -3.6), hz(z) + 4.4, z); street.add(l); return l;
});

/* Funchal's amphitheatre of hills, lit up at night, and the sea */
{
  const geo = new THREE.PlaneGeometry(1300, 900, 52, 36); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  const H = (x, z) => Math.max(0, (-z - 110) * .34 + 22 * Math.sin(x * .011) + 14 * Math.sin(x * .027 + z * .013));
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i) - 560; p.setY(i, H(x, z)); }
  geo.computeVertexNormals();
  const hill = new THREE.Mesh(geo, lambert('#0b100c')); hill.position.set(X0, 0, -560); street.add(hill);
  street.add(lightField(weak ? 1800 : 3200, () => {
    const x = R(-620, 620), z = R(-120, -900);
    return V(X0 + x, H(x, z) + R(.5, 3), z);
  }, 2, .85));
  street.add(lightField(500, () => V(X0 + R(-650, 650) * (rand() < .5 ? 1 : 1), R(0, 18), R(-110, 40)), 2, .7));
}
const sea = new THREE.Mesh(new THREE.PlaneGeometry(2600, 2200), new THREE.MeshPhongMaterial({ color: '#0c1a26', specular: '#a8764f', shininess: 26, emissive: '#2a2024' }));
sea.rotation.x = -Math.PI / 2; sea.position.set(X0, -.4, 1150); street.add(sea);
const pathTex = canvasTex(64, 512, (g, w, h) => {
  for (let y = 0; y < h; y++) { const a = (1 - y / h) * .9; for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(220,230,255,${a * Math.random() * .5})`; g.fillRect(Math.random() * w, y, R(4, 26), 1); } }
});
const moonPath = new THREE.Mesh(new THREE.PlaneGeometry(90, 1500), new THREE.MeshBasicMaterial({ map: pathTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .55 }));
moonPath.rotation.x = -Math.PI / 2; moonPath.rotation.z = Math.atan2(moonDir.x, moonDir.z);
moonPath.position.set(X0 + moonDir.x / moonDir.z * 800, -.3, 60 + 750); street.add(moonPath);

/* =====================================================================
   BALL (a classic 32-panel ball computed from a truncated icosahedron)
   ===================================================================== */
const ballTex = (() => {
  const ico = new THREE.IcosahedronGeometry(1, 0).attributes.position;
  const verts = [], faces = [];
  for (let i = 0; i < ico.count; i++) {
    const v = V(ico.getX(i), ico.getY(i), ico.getZ(i)).normalize();
    if (!verts.some(u => u.distanceTo(v) < 1e-3)) verts.push(v);
  }
  for (let i = 0; i < ico.count; i += 3) faces.push(V(ico.getX(i) + ico.getX(i + 1) + ico.getX(i + 2), ico.getY(i) + ico.getY(i + 1) + ico.getY(i + 2), ico.getZ(i) + ico.getZ(i + 1) + ico.getZ(i + 2)).normalize());
  const centres = verts.map(v => [v, 1]).concat(faces.map(v => [v, 0]));
  return canvasTex(1024, 512, (g, W, H) => {
    const img = g.createImageData(W, H), d = img.data;
    for (let y = 0; y < H; y++) {
      const th = (y + .5) / H * Math.PI;
      for (let x = 0; x < W; x++) {
        const ph = (x + .5) / W * Math.PI * 2;
        const dx = -Math.cos(ph) * Math.sin(th), dy = Math.cos(th), dz = Math.sin(ph) * Math.sin(th);
        let b1 = -2, b2 = -2, pent = 0;
        for (const [c, p] of centres) {
          const dot = c.x * dx + c.y * dy + c.z * dz;
          if (dot > b1) { b2 = b1; b1 = dot; pent = p; } else if (dot > b2) b2 = dot;
        }
        const seam = b1 - b2 < .012;
        const v = seam ? 70 : pent ? 22 : 238;
        const k = (y * W + x) * 4; d[k] = v; d[k + 1] = v; d[k + 2] = v + (pent ? 2 : 0); d[k + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
  });
})();
const ball = new THREE.Mesh(new THREE.SphereGeometry(.11, 48, 32), new THREE.MeshStandardMaterial({ map: ballTex, roughness: .42, metalness: 0, envMap: env, envMapIntensity: .5 }));
scene.add(ball);
const shadowTex = canvasTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(0,0,0,.55)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
const ballShadow = new THREE.Mesh(new THREE.PlaneGeometry(.5, .5), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
ballShadow.rotation.x = -Math.PI / 2; scene.add(ballShadow);

/* =====================================================================
   FINALE: trophy plinth, a 7 of light on the pitch, falling confetti
   ===================================================================== */
const silver = new THREE.MeshStandardMaterial({ color: '#e2e6ea', metalness: 1, roughness: .17, envMap: env, envMapIntensity: 1.4, side: THREE.DoubleSide });
const gold = new THREE.MeshStandardMaterial({ color: '#e6be62', metalness: 1, roughness: .2, envMap: env, envMapIntensity: 1.4 });
const lathe = (pts, mat) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), 56), mat);
function bigEars(label) {
  const g = new THREE.Group();
  g.add(lathe([[0, 0], [.26, 0], [.27, .04], [.2, .08], [.13, .14], [.085, .3], [.075, .42], [.1, .49], [.2, .58], [.29, .72], [.33, .86], [.34, .9], [.32, .9], [.29, .76], [.0, .62]], silver));
  [-1, 1].forEach(s => {
    const c = new THREE.CatmullRomCurve3([V(s * .3, .84, 0), V(s * .56, .9, 0), V(s * .66, .66, 0), V(s * .52, .4, 0), V(s * .14, .38, 0)]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 48, .026, 10), silver));
  });
  g.userData.label = label; return g;
}
function ballonDor(label) {
  const g = new THREE.Group();
  g.add(lathe([[0, 0], [.16, 0], [.16, .035], [.11, .065], [.075, .28], [.055, .34], [0, .34]], gold));
  const b = new THREE.Mesh(new THREE.SphereGeometry(.17, 48, 32), gold); b.position.y = .5; g.add(b);
  g.userData.label = label; return g;
}
function euro(label) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.22, .24, .14, 48), new THREE.MeshStandardMaterial({ color: '#2a2622', roughness: .3, envMap: env }));
  base.position.y = .07; g.add(base);
  const cup = lathe([[0, 0], [.17, 0], [.12, .05], [.07, .14], [.055, .5], [.08, .64], [.15, .88], [.16, .98], [.15, .99], [0, .9]], silver);
  cup.position.y = .14; g.add(cup);
  g.userData.label = label; return g;
}
function nations(label) {
  const g = new THREE.Group();
  g.add(lathe([[0, 0], [.15, 0], [.15, .05], [.09, .09], [.045, .45], [.1, .78], [.13, .94], [.08, 1.04], [0, 1.06]], silver));
  g.userData.label = label; return g;
}
const finale = new THREE.Group(); scene.add(finale);
const plinth = new THREE.Mesh(new THREE.CylinderGeometry(3.7, 3.9, .5, 72), new THREE.MeshStandardMaterial({ color: '#141414', roughness: .6, metalness: .1, envMap: env, envMapIntensity: .35 }));
plinth.position.y = .25; finale.add(plinth);
const trophies = [];
const CL = ['Champions League 2008, Manchester United', 'Champions League 2014, Real Madrid', 'Champions League 2016, Real Madrid', 'Champions League 2017, Real Madrid', 'Champions League 2018, Real Madrid'];
const BD = ["Ballon d'Or 2008", "Ballon d'Or 2013", "Ballon d'Or 2014", "Ballon d'Or 2016", "Ballon d'Or 2017"];
CL.forEach((l, i) => { const t = bigEars(l), a = Math.PI + (i + .5) / 5 * Math.PI; t.scale.setScalar(1.35); t.position.set(Math.cos(a) * 2.9, .5, Math.sin(a) * 2.9 * .8); t.rotation.y = -Math.atan2(t.position.x, -t.position.z) * .5; trophies.push(t); });
BD.forEach((l, i) => { const t = ballonDor(l), a = Math.PI * .2 + i / 4 * Math.PI * .6; t.scale.setScalar(1.35); t.position.set(Math.cos(a) * 2.2, .5, Math.sin(a) * 1.6); trophies.push(t); });
{ const t = euro('UEFA Euro 2016, Portugal'); t.scale.setScalar(1.55); t.position.set(0, .5, -.5); trophies.push(t); }
[['UEFA Nations League 2019, Portugal', -1.25], ['UEFA Nations League 2025, Portugal', 1.25]].forEach(([l, x]) => { const t = nations(l); t.scale.setScalar(1.3); t.position.set(x, .5, -.2); trophies.push(t); });
trophies.forEach(t => finale.add(t));
const finaleLight = new THREE.PointLight('#fff1d6', 0, 18, 2); finaleLight.position.set(0, 6, 4); finale.add(finaleLight);

const sevenMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
const seven = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), sevenMat);
seven.rotation.x = -Math.PI / 2; seven.position.y = .04; scene.add(seven);
function drawSeven() {
  sevenMat.map = canvasTex(1024, 1024, (g, w, h) => {
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '800 900px "Barlow Condensed", Impact, sans-serif';
    g.shadowColor = 'rgba(255,214,140,.9)'; g.shadowBlur = 60;
    g.fillStyle = 'rgba(255,226,170,.85)'; g.fillText('7', w / 2, h / 2 + 30);
  });
  sevenMat.needsUpdate = true;
}
(document.fonts ? document.fonts.load('800 100px "Barlow Condensed"') : Promise.resolve()).then(drawSeven, drawSeven);

const CF = weak ? 600 : 1400;
const confGeo = new THREE.BufferGeometry();
const confPos = new Float32Array(CF * 3), confCol = new Float32Array(CF * 3), confV = new Float32Array(CF);
{
  const cols = ['#f2cf7a', '#ffffff', '#c8102e', '#0a7a3e'].map(C);
  for (let i = 0; i < CF; i++) {
    confPos[i * 3] = R(-22, 22); confPos[i * 3 + 1] = R(0, 34); confPos[i * 3 + 2] = R(-18, 18);
    const c = cols[(rand() * cols.length) | 0]; confCol[i * 3] = c.r; confCol[i * 3 + 1] = c.g; confCol[i * 3 + 2] = c.b; confV[i] = R(.9, 2.2);
  }
}
confGeo.setAttribute('position', new THREE.BufferAttribute(confPos, 3));
confGeo.setAttribute('color', new THREE.BufferAttribute(confCol, 3));
const confMat = new THREE.PointsMaterial({ size: .16, vertexColors: true, transparent: true, opacity: 0, depthWrite: false });
const confetti = new THREE.Points(confGeo, confMat); confetti.frustumCulled = false; scene.add(confetti);

/* =====================================================================
   CHAPTERS: camera keys + look of the world per chapter
   ===================================================================== */
const night = { sky: ['#02040a', '#111b28', '#05070a'], glow: '#000000', fog: ['#0b1119', .0028], stars: .75, hemi: .42, spot: .95, street: 0, moonL: .15, exp: 1.05 };
const CH = {
  intro:    { p: [X0 + 1.3, hz(24.5) + .85, 24.5], t: [X0 + .1, hz(9) + 1.9, 9], ball: [X0 + .65, hz(18.5) + .23, 18.5],
              sky: ['#0b1730', '#c66a3c', '#0a0f18'], glow: '#ff8f4f', fog: ['#2a2d33', .0021], stars: .25, hemi: .32, spot: 0, street: 1.3, moonL: .35, exp: 1.12 },
  madeira:  { p: [X0 - 1.2, hz(-34) + 9, -34], t: [X0 + 1, 1.5, 34], ball: [X0 + .65, hz(18.5) + .23, 18.5],
              sky: ['#081124', '#a2573a', '#081018'], glow: '#ff7f45', fog: ['#5b3a35', .0017], stars: .45, hemi: .3, spot: 0, street: 1.3, moonL: .4, exp: 1.1 },
  sporting: { p: [6, 21, 45], t: [-2, 0, -12], ball: [0, .11, 0], crowd: ['#00843d', '#00843d', '#ffffff', '#0b5e30'], led: 'SPORTING CP  ·  LISBON  ·  1997–2003', ...night },
  united:   { p: [21, 2.3, 34], t: [42, 1.7, 0], ball: [27, .11, 6], crowd: ['#da291c', '#da291c', '#ffffff', '#1b1b1b'], led: 'MANCHESTER UNITED  ·  2003–2009  ·  NUMBER 7', ...night },
  madrid:   { p: [-55, 19, 38], t: [4, 1, -4], ball: [41.5, .11, 0], crowd: ['#ffffff', '#f3f3f3', '#febe10', '#1d2b5c'], led: 'REAL MADRID  ·  2009–2018  ·  450 GOALS IN 438 GAMES', ...night },
  juventus: { p: [-49, 3.2, 31], t: [-18, 3.2, -6], ball: [-45.5, .11, 27.5], crowd: ['#ffffff', '#111111', '#111111', '#d9d9d9'], led: 'JUVENTUS  ·  TURIN  ·  2018–2021', ...night },
  return:   { p: [0, 2.4, 39.5], t: [0, 4.5, 0], ball: [0, .11, 0], crowd: ['#da291c', '#da291c', '#ffffff', '#1b1b1b'], led: 'MANCHESTER UNITED  ·  THE RETURN  ·  2021–2022', ...night },
  nassr:    { p: [62, 44, -52], t: [0, 0, 0], ball: [0, .11, 0], crowd: ['#fcd116', '#fcd116', '#1a2c74', '#ffffff'], led: 'AL NASSR  ·  RIYADH  ·  SINCE 2023', ...night,
              sky: ['#0a1428', '#b45c37', '#0a0d14'], glow: '#ff8448', fog: ['#2e2723', .0024], stars: .2 },
  portugal: { p: [8, 1.7, 9], t: [-22, 4.6, -10], ball: [1.6, .11, 4.2], crowd: ['#c8102e', '#c8102e', '#046a38', '#ffd200'], led: 'PORTUGAL  ·  234 CAPS  ·  146 GOALS', ...night },
  records:  { p: [0, 92, 22], t: [0, 0, 0], ball: [0, .11, 0], crowd: ['#c8102e', '#ffffff', '#da291c', '#fcd116', '#00843d', '#111111'], led: 'RECORDS  ·  MOST INTERNATIONAL GOALS IN HISTORY', ...night, seven: .9 },
  goat:     { p: [0, 2.7, 6.6], t: [0, 1.25, 0], ball: [0, .61, 2.9], crowd: ['#ffffff', '#e6be62', '#c8102e', '#046a38'], led: 'CRISTIANO RONALDO  ·  THE GREATEST OF ALL TIME', ...night,
              sky: ['#03050a', '#1d1a12', '#06060a'], glow: '#6a5222', fog: ['#0f0e0b', .0026], seven: .2, troph: 1, exp: 1.1 }
};
const secs = [...document.querySelectorAll('[data-key]')].filter(s => CH[s.dataset.key]);
const keys = secs.map(s => s.dataset.key);
const N = keys.length;
const curP = keys.map(k => V(...CH[k].p));
const curT = keys.map(k => V(...CH[k].t));
const isStreet = k => k === 'intro' || k === 'madeira';
const pal = {};
keys.forEach(k => { pal[k] = (CH[k].crowd || CH.sporting.crowd).map(C); });
const skyC = {};
keys.forEach(k => { skyC[k] = { s: CH[k].sky.map(C), g: C(CH[k].glow), f: C(CH[k].fog[0]) }; });

/* crowd colour mixing between two chapters */
const ca = new THREE.Color(), cb = new THREE.Color();
let lastCrowd = -1;
function paintCrowd(k0, k1, f) {
  const A = pal[k0], B = pal[k1];
  for (let i = 0; i < seats.length; i++) {
    const s = seats[i];
    ca.copy(A[(s.r * A.length) | 0]); cb.copy(B[(s.r * B.length) | 0]);
    ca.lerp(cb, f).multiplyScalar(.62 + s.s * .45);
    crowd.setColorAt(i, ca);
  }
  crowd.instanceColor.needsUpdate = true;
}

/* LED boards text */
function setLED(text, color) {
  ledTexs.forEach(t => {
    const c = t.userData.canvas, g = c.getContext('2d');
    g.fillStyle = '#040404'; g.fillRect(0, 0, c.width, c.height);
    g.font = '700 40px "Barlow Condensed", Impact, sans-serif'; g.textBaseline = 'middle';
    g.fillStyle = color;
    const unit = text + '      ', w = g.measureText(unit).width;
    for (let x = 10; x < c.width; x += w) g.fillText(unit, x, c.height / 2 + 2);
    t.needsUpdate = true;
  });
}

/* =====================================================================
   SCROLL → chapter float
   ===================================================================== */
let centres = [];
function measure() {
  centres = secs.map(s => { const r = s.getBoundingClientRect(); return r.top + scrollY + r.height / 2; });
}
function chapterAt() {
  const y = scrollY + innerHeight / 2;
  if (y <= centres[0]) return 0;
  for (let i = 0; i < N - 1; i++) if (y < centres[i + 1]) return i + (y - centres[i]) / (centres[i + 1] - centres[i]);
  return N - 1;
}
const dwell = c => { const i = Math.floor(c), f = c - i; return i + smooth((f - .22) / .56); };

/* =====================================================================
   INTERACTION: drag to look around, click the ball, hover trophies
   ===================================================================== */
let yawU = 0, pitchU = 0, mx = 0, my = 0, drag = null;
const tip = document.getElementById('tip');
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pick(e) {
  ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hits = ray.intersectObjects([ball, ...(finale.visible ? trophies : [])], true);
  if (!hits.length) return null;
  let o = hits[0].object; while (o && o !== ball && !o.userData.label) o = o.parent;
  return o;
}
canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, yaw: yawU, pitch: pitchU, moved: 0 }; });
addEventListener('pointermove', e => {
  mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5;
  if (drag && !kick.on) {
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved = Math.max(drag.moved, Math.abs(dx) + Math.abs(dy));
    yawU = clamp(drag.yaw - dx * .005, -1.1, 1.1); pitchU = clamp(drag.pitch + dy * .003, -.35, .35);
  } else if (kick.on) canvas.style.cursor = 'crosshair';
  else if (e.target === canvas && !coarse) {
    const o = pick(e);
    canvas.style.cursor = o ? 'pointer' : 'grab';
    if (o && o.userData.label) { tip.textContent = o.userData.label; tip.style.transform = `translate(${e.clientX + 14}px, ${e.clientY + 14}px)`; tip.hidden = false; }
    else tip.hidden = true;
  }
});
addEventListener('pointerup', e => {
  if (drag && drag.moved < 6 && e.target === canvas && kick.on) aimAt(e);
  else if (drag && drag.moved < 6 && e.target === canvas) {
    const o = pick(e);
    if (o === ball) { isStreet(keys[Math.round(cs)]) ? juggle() : (keys[Math.round(cs)] === 'united' ? kickMode(true) : juggle()); }
    else if (o && o.userData.label) { tip.textContent = o.userData.label; tip.style.transform = `translate(${e.clientX + 14}px, ${e.clientY + 14}px)`; tip.hidden = false; }
  }
  drag = null;
});
addEventListener('pointercancel', () => { drag = null; });

const snd = () => (window.Snd && window.Snd.on ? window.Snd : null);
let anim = null; // ball animation
function juggle() {
  if (anim) return;
  anim = { type: 'juggle', t: 0, dur: 2.4 };
  snd() && snd().kick(.5);
}
const S0 = V(27, .11, 6), CTRL = V(41, 5.2, 2.2), GOAL = V(52.35, 2.12, -3.05);
/* free kick mode: the camera drops behind the ball and the visitor aims at the goal */
const kick = { on: false, blend: 0, shots: 0, goals: 0, y: 0 };
const KP = V(12.5, 2.1, 9.4), KT = V(52.5, 1.75, -.4);
const say = t => { const n = document.getElementById('score'); if (n) n.textContent = t; };
function kickMode(on) {
  kick.on = on; kick.y = scrollY; root.classList.toggle('kicking', on);
  if (on) { kick.shots = kick.goals = 0; yawU = pitchU = 0; say('Tap the goal to aim. The ball will swerve late.'); }
}
addEventListener('scroll', () => { if (kick.on && Math.abs(scrollY - kick.y) > 120) kickMode(false); }, { passive: true });
const goalPlane = new THREE.Plane(V(1, 0, 0), -52.35), aim = new THREE.Vector3();
function aimAt(e) {
  ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  if (ray.ray.intersectPlane(goalPlane, aim)) shoot(aim);
}
function shoot(at) {
  if (anim) return;
  const err = () => (Math.random() + Math.random() - 1);
  GOAL.set(52.35, clamp((at ? at.y : 2.1) + err() * .45, .15, 6), clamp((at ? at.z : -3) + err() * .6, -9, 9));
  CTRL.set(41, GOAL.y * .8 + 3, lerp(S0.z, GOAL.z, .4));
  const inGoal = Math.abs(GOAL.z) < 3.55 && GOAL.y < 2.36;
  kick.shots++;
  anim = { type: 'shot', t: 0, dur: 2.6, hit: false, inGoal };
  snd() && snd().kick(1);
}
const bz = new THREE.Vector3();
function ballAnim(dt, basePos) {
  if (!anim) return basePos;
  anim.t += dt;
  const t = anim.t;
  if (anim.type === 'juggle') {
    const n = 4, ph = t / anim.dur * n, k = Math.floor(ph), f = ph - k;
    const prev = anim.k; anim.k = k;
    if (prev !== undefined && k !== prev && k < n) snd() && snd().kick(.35);
    bz.copy(basePos); bz.y += Math.sin(f * Math.PI) * (k === n - 1 ? .6 : 1.25) * (t < anim.dur ? 1 : 0);
    ball.rotation.x += dt * 9;
    if (t >= anim.dur) anim = null;
    return bz;
  }
  // knuckleball free kick: almost no spin, a late dip and a wobble
  const fly = 1.05;
  if (t < fly) {
    const u = t / fly, iu = 1 - u;
    bz.set(iu * iu * S0.x + 2 * iu * u * CTRL.x + u * u * GOAL.x, iu * iu * S0.y + 2 * iu * u * CTRL.y + u * u * GOAL.y, iu * iu * S0.z + 2 * iu * u * CTRL.z + u * u * GOAL.z);
    bz.z += Math.sin(u * 23) * .14 * u; bz.y += Math.sin(u * 17) * .05 * u;
    ball.rotation.y += dt * .6;
    return bz;
  }
  if (!anim.hit) {
    anim.hit = true;
    if (anim.inGoal) { ripple.t = 0; ripple.on = true; kick.goals++; snd() && snd().roar(1); flashBoost = 1; }
    const corner = anim.inGoal && Math.abs(GOAL.z) > 2.5 && GOAL.y > 1.6;
    say((corner ? 'Top corner!' : anim.inGoal ? 'Goal!' : GOAL.y > 2.36 ? 'Over the bar.' : 'Wide.') + ' ' + kick.goals + ' from ' + kick.shots);
  }
  if (!anim.inGoal) {
    const m = (t - fly);
    bz.set(GOAL.x + m * 7, Math.max(.11, GOAL.y - 4 * m * m), GOAL.z + (GOAL.z - S0.z) * m * .25);
    if (t >= anim.dur) anim = null;
    return bz;
  }
  const u = Math.min(1, (t - fly) / .9);
  bz.set(GOAL.x + 1.75 * smooth(u * 1.6), Math.max(.11, GOAL.y - 2.1 * u * u), GOAL.z + .4 * u);
  if (t >= anim.dur) anim = null;
  return bz;
}
const ripple = { on: false, t: 0 };
function updateNet(dt) {
  if (!ripple.on || !backNet) return;
  ripple.t += dt;
  const pos = backNet.line.geometry.attributes.position, b = backNet.base, amp = Math.exp(-ripple.t * 2.2);
  for (let i = 0; i < pos.count; i++) {
    const z = b[i * 3 + 2], y = b[i * 3 + 1];
    const d2 = (z - GOAL.z) ** 2 + (y - GOAL.y) ** 2;
    pos.array[i * 3] = b[i * 3] + amp * .7 * Math.exp(-d2 / 1.6) * (Math.cos(ripple.t * 14 - Math.sqrt(d2) * 3) * .5 + .5);
  }
  pos.needsUpdate = true;
  if (amp < .01) { ripple.on = false; pos.array.set(b); pos.needsUpdate = true; }
}

/* =====================================================================
   LOOP
   ===================================================================== */
let baseFov = 50, lens = '', cs = 0, nearest = -1, yawAuto = 0, flashBoost = 0, last = performance.now(), running = true;
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; baseFov = w / h < .8 ? 64 : 50; lens = '';
  measure();
}
let lastW = innerWidth;
addEventListener('resize', () => { if (coarse && innerWidth === lastW) { measure(); return; } lastW = innerWidth; resize(); });
addEventListener('load', measure);
document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) { last = performance.now(); requestAnimationFrame(frame); } });

const tc = new THREE.Color(), off = new THREE.Vector3(), right = new THREE.Vector3(), camPos = new THREE.Vector3(), camTgt = new THREE.Vector3(), ballBase = new THREE.Vector3();
function mixState(k0, k1, f, name, dflt) { const a = CH[k0][name] ?? dflt, b = CH[k1][name] ?? dflt; return lerp(a, b, f); }

function onChapter(i) {
  const k = keys[i], sec = secs[i];
  root.style.setProperty('--acc', sec.dataset.acc || '#c8102e');
  document.querySelectorAll('.rail a').forEach(a => {
    const on = a.getAttribute('href') === '#' + sec.id; a.classList.toggle('on', on);
    if (on) { a.setAttribute('aria-current', 'true'); a.parentNode.scrollLeft = a.offsetLeft - a.parentNode.clientWidth / 2 + a.offsetWidth / 2; } else a.removeAttribute('aria-current');
  });
  if (CH[k].led) setLED(CH[k].led, sec.dataset.led || '#ffffff');
  setScreen(sec.dataset.img);
  const s = snd();
  if (s) { s.scene(isStreet(k) ? 'street' : k === 'goat' ? 'goat' : 'stadium'); if (!isStreet(k) && nearest >= 0) s.whistle(); if (k === 'goat') s.roar(.8); }
  if (!isStreet(k)) flashBoost = Math.max(flashBoost, .6);
}
window.addEventListener('snd:on', () => { if (nearest >= 0) { const k = keys[nearest]; snd() && snd().scene(isStreet(k) ? 'street' : k === 'goat' ? 'goat' : 'stadium'); } });

// slow machine: drop the render resolution step by step until it runs smoothly
let slow = 0, ratio = renderer.getPixelRatio(), fps = 60;
function tune(d) {
  if (d <= 0 || d >= .4) return;
  fps += (1 / d - fps) * .05;
  slow = d > .04 ? slow + 1 : Math.max(0, slow - 1);
  if (slow > 45 && ratio <= .6 && crowd.count > 6000) { crowd.count = (crowd.count * .7) | 0; slow = 0; }
  if (slow > 45 && ratio > .6) { ratio = Math.max(.6, ratio * .8); renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); slow = 0; }
}
function frame(now) {
  if (!running) return;
  const real = Math.min(.4, (now - last) / 1000), dt = Math.min(.15, real); last = now;
  tune(real);
  const target = kick.on ? keys.indexOf('united') : dwell(chapterAt());
  cs = reduce ? Math.round(target) : cs + (target - cs) * (1 - Math.exp(-real * 3.2));
  const i0 = Math.min(N - 1, Math.floor(cs)), i1 = Math.min(N - 1, i0 + 1), f = cs - i0;
  const k0 = keys[i0], k1 = keys[i1];
  const near = Math.round(cs);
  if (near !== nearest) { onChapter(near); nearest = near; }

  // camera
  const leave = isStreet(k0) && !isStreet(k1); // street to stadium: climb first, then cross
  const go = leave ? smooth((f - .2) / .8) : f;
  camPos.lerpVectors(curP[i0], curP[i1], go); camTgt.lerpVectors(curT[i0], curT[i1], leave ? smooth(f * 1.1) : f);
  if (leave) camPos.y += Math.sin(Math.min(1, f * 1.6) * Math.PI / 2) * 95 * (1 - go);
  const goatF = keys[near] === 'goat' ? 1 - Math.abs(cs - near) * 2 : 0;
  yawAuto = reduce ? 0 : Math.sin(now * .00022) * .55 * Math.max(0, goatF);
  if (!drag) { yawU *= 1 - Math.min(1, dt * .25); pitchU *= 1 - Math.min(1, dt * .25); }
  off.subVectors(camPos, camTgt);
  off.applyAxisAngle(yAxis, yawU + yawAuto + (reduce ? 0 : Math.sin(now * .00013) * .03));
  const len = off.length();
  off.y += pitchU * len * .6 + (reduce ? 0 : -my * len * .04);
  camPos.copy(camTgt).add(off);
  right.crossVectors(off, yAxis).normalize();
  if (!reduce) camPos.addScaledVector(right, mx * Math.min(6, len * .05));
  const minY = isStreet(keys[near]) ? hz(camPos.z) + .5 : .6;
  camPos.y = Math.max(camPos.y, minY);
  kick.blend += ((kick.on ? 1 : 0) - kick.blend) * (reduce ? 1 : 1 - Math.exp(-real * 4));
  if (kick.blend < .002) kick.blend = 0;
  if (kick.blend) { camPos.lerp(KP, kick.blend); camTgt.lerp(KT, kick.blend); }
  // the text slab sits on the left, so shift the picture to the right of it
  const W = innerWidth, H = innerHeight, hero = clamp(1 - cs, 0, 1);
  const shift = W > 900 ? -.17 * (1 - kick.blend) * (1 - hero * .5) : 0;
  const fov = lerp(baseFov, W / H < .8 ? 40 : 24, kick.blend), sig = W + ',' + H + ',' + shift.toFixed(4) + ',' + fov.toFixed(3);
  if (sig !== lens) { lens = sig; camera.fov = fov; camera.setViewOffset(W, H, shift * W, 0, W, H); }
  camera.position.copy(camPos); camera.lookAt(camTgt);
  skyG.position.copy(camPos);

  // world look
  const A = skyC[k0], B = skyC[k1];
  skyU.top.value.copy(A.s[0]).lerp(B.s[0], f); skyU.hor.value.copy(A.s[1]).lerp(B.s[1], f); skyU.bot.value.copy(A.s[2]).lerp(B.s[2], f);
  skyU.gcol.value.copy(A.g).lerp(B.g, f);
  scene.fog.color.copy(A.f).lerp(B.f, f);
  scene.fog.density = lerp(CH[k0].fog[1], CH[k1].fog[1], f);
  starMat.opacity = mixState(k0, k1, f, 'stars', .6);
  hemi.intensity = mixState(k0, k1, f, 'hemi', .4);
  const sp = mixState(k0, k1, f, 'spot', .95); spots.forEach(s => s.intensity = sp);
  const sl = mixState(k0, k1, f, 'street', 0); streetLights.forEach(l => l.intensity = sl);
  moonLight.intensity = mixState(k0, k1, f, 'moonL', .15);
  renderer.toneMappingExposure = mixState(k0, k1, f, 'exp', 1.05);
  sevenMat.opacity = mixState(k0, k1, f, 'seven', 0) * (0.85 + Math.sin(now * .002) * .15 * (reduce ? 0 : 1));
  const tr = mixState(k0, k1, f, 'troph', 0);
  finale.visible = tr > .01;
  if (finale.visible) { finale.position.y = (1 - smooth(tr)) * -1.2; finaleLight.intensity = tr * .55; }
  confMat.opacity = tr;
  street.visible = cs < 1.85; stadium.visible = cs > 1.1;

  if (Math.abs(cs - lastCrowd) > .002) { paintCrowd(k0, k1, f); lastCrowd = cs; }

  // ball
  const b0 = CH[k0].ball, b1 = CH[k1].ball;
  const far = isStreet(k0) !== isStreet(k1);
  const bf = far ? (f < .5 ? 0 : 1) : smooth(f);
  ballBase.set(lerp(b0[0], b1[0], bf), lerp(b0[1], b1[1], bf), lerp(b0[2], b1[2], bf));
  const bp = ballAnim(real, ballBase);
  ball.position.copy(bp);
  const groundY = isStreet(keys[near]) ? hz(bp.z) + .13 : (finale.visible && Math.hypot(bp.x, bp.z) < 3.7 ? .51 + finale.position.y : .01);
  ballShadow.position.set(bp.x, groundY + .005, bp.z);
  const hgt = Math.max(0, bp.y - groundY - .11);
  ballShadow.scale.setScalar(1 + hgt * .8); ballShadow.material.opacity = 1 / (1 + hgt * 1.5);
  updateNet(dt);

  // crowd flashes
  if (stadium.visible && !reduce) {
    flashBoost = Math.max(0, flashBoost - dt * .35);
    const rate = .004 + flashBoost * .05 + Math.max(0, goatF) * .03;
    for (let i = 0; i < FL; i++) {
      flashLife[i] = Math.max(0, flashLife[i] - dt * 9);
      if (flashLife[i] === 0 && Math.random() < rate) flashLife[i] = 1;
      const v = flashLife[i] * 1.6; flashCol[i * 3] = v; flashCol[i * 3 + 1] = v; flashCol[i * 3 + 2] = v * .95;
    }
    flashGeo.attributes.color.needsUpdate = true;
  }
  // LED scroll
  ledTex.offset.x = (now * .00002) % 1;

  // confetti
  if (tr > .01 && !reduce) {
    for (let i = 0; i < CF; i++) {
      confPos[i * 3 + 1] -= confV[i] * dt;
      confPos[i * 3] += Math.sin(now * .001 + i) * dt * .4;
      if (confPos[i * 3 + 1] < .05) confPos[i * 3 + 1] = R(26, 34);
    }
    confGeo.attributes.position.needsUpdate = true;
  }

  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

resize();
cs = dwell(chapterAt());
root.classList.add('gl-ready');
requestAnimationFrame(frame);

window.World = { kickMode, juggle, state: () => ({ fps: Math.round(fps), ratio, crowd: crowd.count, cs, key: keys[nearest], calls: renderer.info.render.calls, tris: renderer.info.render.triangles, kick: { ...kick } }) };
})();
