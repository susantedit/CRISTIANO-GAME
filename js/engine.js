/* Engine: renderer, sky, light, input, player controller, follow camera, ball physics, loop.
   Everything here is independent of the story. Chapters and challenges live in game.js. */
(() => {
'use strict';
const G = window.G = window.G || {};
G.worlds = G.worlds || {};
const canvas = document.getElementById('gl');
if (!window.THREE) { G.failed = 'The 3D library could not be loaded. Check your connection and reload.'; return; }
THREE.ColorManagement.legacyMode = false;

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
catch (e) { G.failed = 'This browser could not start WebGL, which the game needs.'; return; }

const coarse = matchMedia('(pointer:coarse)').matches;
G.touch = coarse;
G.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
G.quality = coarse || (navigator.hardwareConcurrency || 4) <= 4 ? 'low' : 'high';
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
let ratio = Math.min(window.devicePixelRatio || 1, G.quality === 'low' ? 1 : 1.5);
renderer.setPixelRatio(ratio);

const scene = G.scene = new THREE.Scene();
const camera = G.camera = new THREE.PerspectiveCamera(58, 1, .1, 2600);
scene.fog = new THREE.FogExp2(0x101418, .003);
G.renderer = renderer;

/* ---------- helpers ---------- */
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = G.clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = G.lerp = (a, b, t) => a + (b - a) * t;
const ease = G.ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
G.damp = damp; G.angDiff = angDiff;
G.rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
G.canvasTex = (w, h, draw, opt = {}) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (opt.srgb !== false) t.encoding = THREE.sRGBEncoding;
  if (opt.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = aniso; t.userData = { canvas: c };
  return t;
};
G.glowTex = G.canvasTex(128, 128, g => {
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.15, 'rgba(255,255,255,.6)'); r.addColorStop(.45, 'rgba(255,255,255,.12)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
});
const texCache = {};
G.loadTex = url => texCache[url] || (texCache[url] = new Promise((ok, no) => new THREE.TextureLoader().load(url, t => { t.encoding = THREE.sRGBEncoding; t.anisotropy = aniso; ok(t); }, undefined, () => { delete texCache[url]; no(new Error('Missing picture: ' + url)); })));
G.mergeGeos = list => {
  const src = list.map(g => g.index ? g.toNonIndexed() : g), n = src.reduce((a, g) => a + g.attributes.position.count, 0), out = new THREE.BufferGeometry();
  const names = [['position', 3], ['normal', 3], ['uv', 2]]; if (src.some(g => g.attributes.color)) names.push(['color', 3]);
  names.forEach(([k, s]) => {
    const a = new Float32Array(n * s); let o = 0;
    src.forEach(g => { const at = g.attributes[k], c = g.attributes.position.count * s; if (at) a.set(at.array.subarray(0, c), o); else if (k === 'color') a.fill(1, o, o + c); o += c; });
    out.setAttribute(k, new THREE.BufferAttribute(a, s));
  });
  return out;
};

/* reflections for metal and glass */
G.env = (() => {
  const es = new THREE.Scene(), basic = (c, m = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(m), side: THREE.DoubleSide });
  es.add(new THREE.Mesh(new THREE.SphereGeometry(50, 24, 12), basic('#1a1d21')));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), basic('#23281f')); floor.rotation.x = -Math.PI / 2; floor.position.y = -8; es.add(floor);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, p = new THREE.Mesh(new THREE.PlaneGeometry(14, 4), basic('#ffffff', 4)); p.position.set(Math.cos(a) * 30, 18, Math.sin(a) * 30); p.lookAt(0, 0, 0); es.add(p); }
  const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(es, .03).texture; pm.dispose(); return t;
})();

/* ---------- sky ---------- */
const skyG = new THREE.Group(); scene.add(skyG);
const col = h => new THREE.Color(h);
const skyU = { top: { value: col('#0b1730') }, hor: { value: col('#c66a3c') }, bot: { value: col('#0a0f18') }, gcol: { value: col('#000') }, gdir: { value: V(0, .1, 1) }, cloud: { value: 0 }, time: (G._uTime = G._uTime || { value: 0 }) };
const dome = new THREE.Mesh(new THREE.SphereGeometry(2000, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform vec3 top,hor,bot,gcol,gdir; uniform float cloud, time; varying vec3 vP;
    float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
    void main(){ vec3 d=normalize(vP); float h=d.y;
      vec3 c=h>0.?mix(hor,top,pow(smoothstep(0.,.62,h),.75)):mix(hor,bot,smoothstep(0.,.1,-h));
      float mu=max(dot(d,normalize(gdir)),0.);
      c+=gcol*(pow(mu,6.)*.7+pow(mu,64.)*.9)*(1.-smoothstep(0.,.65,abs(h)));
      if(h>.02){ vec2 q=d.xz/(h+.18)*1.5+vec2(time*.004,time*.002); float n=ns(q)*.5+ns(q*2.1+7.)*.27+ns(q*4.3)*.15+ns(q*8.7)*.08;
        float m=smoothstep(.48,.78,n)*smoothstep(.02,.25,h); c=mix(c,mix(hor,vec3(1.),.48)+gcol*(.25+.35*pow(mu,4.)),m*cloud); }
      gl_FragColor=linearToOutputTexel(vec4(c,1.)); }`
}));
dome.renderOrder = -3; dome.frustumCulled = false; skyG.add(dome);
const starMat = new THREE.PointsMaterial({ color: '#dfe8ff', size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false });
{
  const r = G.rng(3), a = new Float32Array(1200 * 3);
  for (let i = 0; i < 1200; i++) { const t = r() * 6.283, y = .06 + r() * .94, q = Math.sqrt(1 - y * y); a.set([Math.cos(t) * q * 1900, y * 1900, Math.sin(t) * q * 1900], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
  const s = new THREE.Points(g, starMat); s.renderOrder = -2; s.frustumCulled = false; skyG.add(s);
}
const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: G.glowTex, color: '#e8ecf6', fog: false, transparent: true, depthWrite: false })); moon.scale.set(150, 150, 1); skyG.add(moon);

const hemi = new THREE.HemisphereLight('#9fb4c8', '#1a261a', .5); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffffff', 1); scene.add(sun, sun.target);
sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0012; sun.shadow.normalBias = .03;
Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 70 });
const sunDir = V(.4, 1, .3).normalize();
G._uSunDir = G._uSunDir || { value: sunDir.clone() };
G.sun = sun; G.hemi = hemi;

const fpsHud = document.createElement('div');
fpsHud.style.cssText = 'position:fixed;left:16px;bottom:14px;z-index:35;padding:4px 8px;background:rgba(12,13,16,.78);color:#e6e2d8;font:600 12px/1.3 monospace;pointer-events:none;border:1px solid #2e3136';
fpsHud.hidden = !(G.gfx && G.gfx.showFpsFlag);
document.body.appendChild(fpsHud);
if (G.gfx) G.gfx._hud = fpsHud;

G._applyGfx = (lvl, cfg) => {
  ratio = Math.min(window.devicePixelRatio || 1, cfg.maxPixelRatio || 1.5) * (cfg.scale || 1);
  renderer.setPixelRatio(ratio);
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.shadowMap.type = cfg.softShadow ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
  const maxTex = renderer.capabilities.maxTextureSize || 2048;
  const sz = Math.min(cfg.shadowSize || 1024, maxTex);
  if (sun.shadow.mapSize.x !== sz) {
    sun.shadow.mapSize.set(sz, sz);
    if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  }
  const r = cfg.shadowRange || 14;
  Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 90 });
  sun.shadow.camera.updateProjectionMatrix();
  if (!cfg.bloom && G.post && G.post.dispose) G.post.dispose();
};
if (G.gfx) G._applyGfx(G.gfx.level, G.gfx.cfg);

function applyLook(w) {
  const s = w.sky || {}, l = w.light || {};
  skyU.top.value.set(s.top || '#0b1730'); skyU.hor.value.set(s.horizon || '#33485f'); skyU.bot.value.set(s.bottom || '#0a0f18'); skyU.gcol.value.set(s.glow || '#000000');
  skyU.gdir.value.set(...(s.glowDir || [0, .1, 1])); skyU.cloud.value = s.clouds ?? (s.stars > .5 ? .06 : .5);
  starMat.opacity = s.stars || 0; moon.visible = !!s.moon; moon.position.set(...(s.moonDir || [-.33, .3, 1])).normalize().multiplyScalar(1800);
  hemi.intensity = l.hemi ?? .5; hemi.color.set(l.hemiSky || '#9fb4c8'); hemi.groundColor.set(l.hemiGround || '#1a261a');
  sun.intensity = l.sun ?? .6; sun.color.set(l.sunColor || '#ffffff'); sunDir.set(...(l.sunDir || [.4, 1, .3])).normalize(); if (sunDir.y < .35) { sunDir.y = .35; sunDir.normalize(); }
  renderer.toneMappingExposure = l.exposure ?? 1.05;
  scene.fog.color.set(l.fog || '#101418'); scene.fog.density = l.fogDensity ?? .003;
}

/* ---------- input ---------- */
const keys = {};
const inp = G.input = { mx: 0, mz: 0, sprint: false, walk: false, shoot: false, enabled: false };
const pressed = {};
const hit = n => { pressed[n] = true; };
G.take = n => { const v = pressed[n]; pressed[n] = false; return !!v; };
G.clearInput = () => { for (const k in keys) keys[k] = false; for (const k in pressed) pressed[k] = false; inp.shoot = false; joy.x = joy.y = 0; };
const typing = e => /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
addEventListener('keydown', e => {
  if (typing(e)) return;
  if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat) G.onPause && G.onPause(); return; }
  if (!inp.enabled) return;
  if (/^(Space|Arrow|Tab)/.test(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys[e.code] = true;
  if (e.code === 'KeyE' || e.code === 'Enter') hit('interact');
  if (e.code === 'Space') hit('jump');
  if (e.code === 'KeyC') hit('celebrate');
  if (e.code === 'KeyR') hit('reset');
  if (e.code === 'KeyX') inp.walk = !inp.walk;
  if (e.code === 'KeyF') { inp.shoot = true; hit('tap'); }
  if (e.code === 'KeyQ') { cam.yaw = P.yaw; cam.pitch = -.14; }
  if (e.code === 'Digit1') hit('tackle-slide');
  if (e.code === 'Digit2') hit('tackle-scissor');
  if (e.code === 'Digit3') hit('tackle-stand');
  if (e.code === 'Digit4') hit('tackle-barge');
  if (e.code === 'Digit5') hit('tackle-crunch');
});
addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'KeyF') inp.shoot = false; });
addEventListener('blur', () => G.clearInput());

const cam = G.cam = { yaw: 0, pitch: -.14, dist: 4.4, cur: 4.4, override: null, sens: 1, invert: false, side: .55, over: .55, fov: 58, shake: 0 };
function look(dx, dy) { cam.yaw -= dx * .0024 * cam.sens; cam.pitch = clamp(cam.pitch - dy * .002 * cam.sens * (cam.invert ? -1 : 1), -.75, .55); }
let locked = false, dragging = false, wantLock = false;
G.lock = () => {
  if (coarse || !canvas.requestPointerLock) return; wantLock = true;
  try { const p = canvas.requestPointerLock(); p && p.catch && p.catch(() => { wantLock = false; }); } catch (e) { wantLock = false; }
};
G.unlock = () => { wantLock = false; if (document.pointerLockElement) document.exitPointerLock(); };
document.addEventListener('pointerlockchange', () => {
  locked = document.pointerLockElement === canvas;
  if (!locked) { inp.shoot = false; if (wantLock && inp.enabled) { wantLock = false; G.onPause && G.onPause(true); } }
});
canvas.addEventListener('mousedown', e => {
  if (!inp.enabled || coarse) return;
  if (locked) { if (e.button === 0) { inp.shoot = true; hit('tap'); } }
  else { dragging = true; G.lock(); }
});
addEventListener('mouseup', e => { dragging = false; if (e.button === 0) inp.shoot = false; });
addEventListener('mousemove', e => { if (inp.enabled && (locked || dragging)) look(clamp(e.movementX, -160, 160), clamp(e.movementY, -160, 160)); });
canvas.addEventListener('contextmenu', e => e.preventDefault());

/* touch: left thumb moves, right thumb looks, buttons on top */
const joy = { id: null, x: 0, y: 0, ox: 0, oy: 0 }, swipe = { id: null, x: 0, y: 0 };
const joyEl = document.getElementById('joy');
canvas.addEventListener('pointerdown', e => {
  if (!inp.enabled || e.pointerType === 'mouse') return;
  if (e.clientX < innerWidth * .45 && joy.id === null) { joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY; joyEl.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; joyEl.classList.add('on'); }
  else if (swipe.id === null) { swipe.id = e.pointerId; swipe.x = e.clientX; swipe.y = e.clientY; }
});
addEventListener('pointermove', e => {
  if (e.pointerId === joy.id) {
    let x = (e.clientX - joy.ox) / 52, y = (e.clientY - joy.oy) / 52; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    joy.x = x; joy.y = y; joyEl.firstElementChild.style.transform = `translate(${x * 34}px,${y * 34}px)`;
  } else if (e.pointerId === swipe.id) { look((e.clientX - swipe.x) * 2.3, (e.clientY - swipe.y) * 2); swipe.x = e.clientX; swipe.y = e.clientY; }
});
const lift = e => { if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; joyEl.classList.remove('on'); joyEl.firstElementChild.style.transform = ''; } if (e.pointerId === swipe.id) swipe.id = null; };
addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
G.bindTouch = (el, name) => {
  el.addEventListener('pointerdown', e => { e.preventDefault(); if (!inp.enabled) return; if (name === 'shoot') { inp.shoot = true; hit('tap'); } else hit(name); });
  if (name === 'shoot') ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => el.addEventListener(n, () => { inp.shoot = false; }));
};
function readInput() {
  let x = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), z = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
  const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; }
  inp.sprint = !!(keys.ShiftLeft || keys.ShiftRight);
  if (joy.id !== null) { x = joy.x; z = -joy.y; inp.sprint = Math.hypot(x, z) > .94; }
  inp.mx = inp.enabled ? x : 0; inp.mz = inp.enabled ? z : 0;
}

/* ---------- collisions ---------- */
let world = null; const dyn = G.dyn = []; // dyn: moving colliders such as the wall, keeper and defenders
const cl = { nx: 0, nz: 0, d: 0 };
function pushOut(c, x, z, r) { // sets cl to the outward normal and depth; true when touching
  if (c.type === 'circle') {
    const dx = x - c.x, dz = z - c.z, q = Math.hypot(dx, dz) || 1e-4; if (q >= c.r + r) return false;
    cl.nx = dx / q; cl.nz = dz / q; cl.d = c.r + r - q; return true;
  }
  const a = c.rot || 0, co = Math.cos(a), si = Math.sin(a), dx = x - c.x, dz = z - c.z, lx = dx * co - dz * si, lz = dx * si + dz * co;
  const px = clamp(lx, -c.hx, c.hx), pz = clamp(lz, -c.hz, c.hz); let ex = lx - px, ez = lz - pz, q = Math.hypot(ex, ez), d;
  if (q > r) return false;
  if (q > 1e-5) { ex /= q; ez /= q; d = r - q; }
  else { const ox = c.hx - Math.abs(lx), oz = c.hz - Math.abs(lz); if (ox < oz) { ex = Math.sign(lx) || 1; ez = 0; d = ox + r; } else { ex = 0; ez = Math.sign(lz) || 1; d = oz + r; } }
  cl.nx = ex * co + ez * si; cl.nz = -ex * si + ez * co; cl.d = d; return true;
}
const topOf = c => (c.y0 || 0) + world.height(c.x, c.z) + (c.h ?? 3);

/* ---------- player ---------- */
const P = G.player = { x: 0, y: 0, z: 0, vx: 0, vz: 0, vy: 0, yaw: 0, grounded: true, ch: null, r: .34, frozen: false, has: false, dist: 0, face: null };
G.setCharacter = opts => { if (P.ch) { scene.remove(P.ch.group); P.ch.dispose && P.ch.dispose(); } P.ch = G.makeCharacter(opts); scene.add(P.ch.group); };
G.placePlayer = (x, z, yaw) => { P.x = x; P.z = z; P.y = world.height(x, z); P.vx = P.vz = P.vy = 0; P.yaw = yaw; P.grounded = true; cam.yaw = yaw; cam.pitch = -.14; syncPlayer(); };
function syncPlayer() { if (P.ch) { P.ch.group.position.set(P.x, P.y, P.z); P.ch.group.rotation.y = P.yaw; } }
let stepAcc = 0;
function movePlayer(dt) {
  const busy = P.frozen || P.hold || (P.ch && P.ch.busy), s = Math.sin(cam.yaw), c = Math.cos(cam.yaw);
  let ix = busy ? 0 : inp.mx * c - inp.mz * s, iz = busy ? 0 : -inp.mx * s - inp.mz * c;
  if (K.on && !busy) { const q = Math.hypot(P.vx, P.vz), w = q > 2 ? .93 : 0; ix = q ? P.vx / q * w : 0; iz = q ? P.vz / q * w : 0; } // loading a shot: keep your run, A and D bend the ball
  const mag = Math.min(1, Math.hypot(ix, iz)), small = P.ch && P.ch.height < 1.5 ? .82 : 1;
  const top = (inp.walk ? 1.7 : inp.sprint ? 7.6 : 4.3) * small * (P.has && inp.sprint ? .9 : 1);
  const k = P.grounded ? (mag > .05 ? 9 : 11) : 1.6;
  if (P.ch && P.ch.move > 0 && P.grounded) {
    const mv = P.ch.move * 1.15;
    P.vx = damp(P.vx, -Math.sin(P.yaw) * mv, 14, dt);
    P.vz = damp(P.vz, -Math.cos(P.yaw) * mv, 14, dt);
  } else {
    P.vx = damp(P.vx, ix * top, k, dt); P.vz = damp(P.vz, iz * top, k, dt);
  }
  const sp = Math.hypot(P.vx, P.vz), old = P.yaw;
  if (P.face !== null) P.yaw += angDiff(P.yaw, P.face) * (1 - Math.exp(-12 * dt));
  else if (sp > .3 && mag > .05) P.yaw += angDiff(P.yaw, Math.atan2(-P.vx, -P.vz)) * (1 - Math.exp(-(inp.sprint ? 9 : 12) * dt));
  const turn = clamp(angDiff(old, P.yaw) / Math.max(dt, .001), -6, 6);
  if (!busy && P.grounded && !G.noJump && G.take('jump')) { P.vy = 4.6; P.grounded = false; P.ch && P.ch.act('jump'); }
  let nx = P.x + P.vx * dt, nz = P.z + P.vz * dt;
  const b = world.bounds; nx = clamp(nx, b.x0 + P.r, b.x1 - P.r); nz = clamp(nz, b.z0 + P.r, b.z1 - P.r);
  for (let it = 0; it < 3; it++) {
    let any = false;
    for (const set of [world.colliders, dyn, goalSolids]) for (const q of set) {
      if (q.ballOnly || (q.h !== undefined && P.y > topOf(q) - .12)) continue;
      if (pushOut(q, nx, nz, P.r)) { nx += cl.nx * cl.d; nz += cl.nz * cl.d; const vn = P.vx * cl.nx + P.vz * cl.nz; if (vn < 0) { P.vx -= vn * cl.nx; P.vz -= vn * cl.nz; } any = true; }
    }
    if (!any) break;
  }
  if (world.height(nx, nz) - P.y > .55) { // too steep a step: slide along it if one axis is free
    if (world.height(nx, P.z) - P.y <= .55) nz = P.z; else if (world.height(P.x, nz) - P.y <= .55) nx = P.x; else { nx = P.x; nz = P.z; }
  }
  P.dist += Math.hypot(nx - P.x, nz - P.z);
  P.x = nx; P.z = nz;
  const gy = world.height(P.x, P.z);
  if (P.grounded) { if (P.y - gy > .45) P.grounded = false; else P.y = damp(P.y, gy, 22, dt); }
  if (!P.grounded) { P.vy -= 12.5 * dt; P.y += P.vy * dt; if (P.y <= gy && P.vy <= 0) { P.y = gy; P.vy = 0; P.grounded = true; G.sfx('land'); } }
  if (P.grounded && sp > .8) { stepAcc += sp * dt; if (stepAcc > (sp > 5.5 ? 1.75 : sp > 2.4 ? 1.15 : .72)) { stepAcc = 0; G.sfx('step', sp / 8, world.surface); } }
  syncPlayer();
  if (P.ch) P.ch.update(dt, { speed: sp, grounded: P.grounded, vy: P.vy, turn, dribble: P.has });
}

/* ---------- ball ---------- */
const BR = .11;
const B = G.ball = { p: V(0, BR, 0), v: V(), spin: 0, on: false, dribble: true, cool: 0, roll: new THREE.Quaternion(), mesh: null, inGoal: -1, scored: false, last: V() };
{
  const ico = new THREE.IcosahedronGeometry(1, 0).attributes.position, vs = [], cs = [];
  for (let i = 0; i < ico.count; i++) { const v = V().fromBufferAttribute(ico, i).normalize(); if (!vs.some(u => u.distanceTo(v) < 1e-3)) vs.push(v); }
  for (let i = 0; i < ico.count; i += 3) cs.push([V().fromBufferAttribute(ico, i).add(V().fromBufferAttribute(ico, i + 1)).add(V().fromBufferAttribute(ico, i + 2)).normalize(), 0]);
  vs.forEach(v => cs.push([v, 1]));
  const tex = G.canvasTex(512, 256, (g, W, H) => {
    const im = g.createImageData(W, H), d = im.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const th = (y + .5) / H * Math.PI, ph = (x + .5) / W * Math.PI * 2, dx = -Math.cos(ph) * Math.sin(th), dy = Math.cos(th), dz = Math.sin(ph) * Math.sin(th);
      let a = -2, b = -2, pent = 0; for (const [c, p] of cs) { const q = c.x * dx + c.y * dy + c.z * dz; if (q > a) { b = a; a = q; pent = p; } else if (q > b) b = q; }
      const v = a - b < .016 ? 80 : pent ? 24 : 236, k = (y * W + x) * 4; d[k] = d[k + 1] = d[k + 2] = v; d[k + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  });
  const bump = G.canvasTex(512, 256, (g, W, H) => {
    const im = g.createImageData(W, H), d = im.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const th = (y + .5) / H * Math.PI, ph = (x + .5) / W * Math.PI * 2, dx = -Math.cos(ph) * Math.sin(th), dy = Math.cos(th), dz = Math.sin(ph) * Math.sin(th);
      let a = -2, b = -2; for (const [c] of cs) { const q = c.x * dx + c.y * dy + c.z * dz; if (q > a) { b = a; a = q; } else if (q > b) b = q; }
      const seam = a - b < .016 ? 40 : 215 + ((x * 17 + y * 31) & 15), k = (y * W + x) * 4; d[k] = d[k + 1] = d[k + 2] = seam; d[k + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  }, { srgb: false });
  B.mesh = new THREE.Mesh(new THREE.SphereGeometry(BR, 28, 18), new THREE.MeshStandardMaterial({ map: tex, bumpMap: bump, bumpScale: .008, roughness: .38, metalness: .04, envMap: G.env, envMapIntensity: .55 }));
  B.mesh.castShadow = true; scene.add(B.mesh);
}
const blobMat = () => new THREE.MeshBasicMaterial({ map: G.canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(0,0,0,.6)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false });
const blob = new THREE.Mesh(new THREE.PlaneGeometry(.42, .42).rotateX(-Math.PI / 2), blobMat()); scene.add(blob);
const pblob = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1).rotateX(-Math.PI / 2), blob.material); scene.add(pblob);
const dust = (() => {
  const N = 220, r = G.rng(44), a = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { a[i * 3] = (r() - .5) * 28; a[i * 3 + 1] = .4 + r() * 7; a[i * 3 + 2] = (r() - .5) * 28; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ map: G.glowTex, color: '#ffe8c2', size: .09, transparent: true, opacity: .35, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.frustumCulled = false; scene.add(m); return m;
})();
const trail = (() => { // short light streak behind a hard shot
  const n = 14, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const m = new THREE.Line(g, new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0 })); m.frustumCulled = false; scene.add(m); return { m, n };
})();

G.goalFrame = g => ({ fx: -Math.sin(g.yaw), fz: -Math.cos(g.yaw), rx: Math.cos(g.yaw), rz: -Math.sin(g.yaw) });
G.goalPoint = (g, lx, y, out = 0) => { const f = G.goalFrame(g); return V(g.x + f.rx * lx + f.fx * out, world.height(g.x, g.z) + y, g.z + f.rz * lx + f.fz * out); };
const goalSolids = []; // keeps the player out of the nets
function force(p, v, spin, dt) {
  const s = v.length(), k = .0115 * s;
  v.x -= v.x * k * dt; v.z -= v.z * k * dt; v.y -= (9.81 + v.y * k) * dt;
  if (spin) { const x = v.x, z = v.z, a = spin * .3; v.x += z * a * dt; v.z -= x * a * dt; }
}
/* find the launch velocity that takes the ball to a point, including drag and curl */
const sp = V(), sv = V();
G.solveKick = (from, to, speed, curl) => {
  const aim = to.clone(), out = V(), full = Math.hypot(to.x - from.x, to.z - from.z), ux = (to.x - from.x) / full, uz = (to.z - from.z) / full;
  for (let it = 0; it < 7; it++) {
    const dx = aim.x - from.x, dz = aim.z - from.z, d = Math.hypot(dx, dz), T = d / speed;
    out.set(dx / T, (aim.y - from.y) / T + .5 * 9.81 * T, dz / T);
    sp.copy(from); sv.copy(out); let t = 0;
    while ((sp.x - from.x) * ux + (sp.z - from.z) * uz < full && t < 4) { force(sp, sv, curl, 1 / 90); sp.addScaledVector(sv, 1 / 90); t += 1 / 90; }
    aim.x += to.x - sp.x; aim.y += to.y - sp.y; aim.z += to.z - sp.z;
  }
  return out;
};
/* where will the ball cross this goal's line? null when it will not */
G.predict = g => {
  const f = G.goalFrame(g); sp.copy(B.p); sv.copy(B.v); const gy = world.height(g.x, g.z);
  for (let t = 0; t < 2.6; t += 1 / 60) {
    force(sp, sv, B.spin, 1 / 60); sp.addScaledVector(sv, 1 / 60); if (sp.y < gy + BR) { sp.y = gy + BR; sv.y = Math.abs(sv.y) * .55; }
    if ((sp.x - g.x) * f.fx + (sp.z - g.z) * f.fz <= 0) return { t, lx: (sp.x - g.x) * f.rx + (sp.z - g.z) * f.rz, y: sp.y - gy };
  }
  return null;
};
G.putBall = (x, z, y) => { B.p.set(x, y ?? world.height(x, z) + BR, z); B.v.set(0, 0, 0); B.spin = 0; B.on = true; B.inGoal = -1; B.scored = false; B.cool = 0; B.mesh.visible = blob.visible = true; };
G.hideBall = () => { B.on = false; B.mesh.visible = blob.visible = trail.m.visible = false; P.has = false; };
G.on = {}; // events: goal, post, bounce, kick
const fire = (n, ...a) => { if (G.on[n]) G.on[n](...a); };

function bounceOff(nx, ny, nz, e) { const vn = B.v.x * nx + B.v.y * ny + B.v.z * nz; if (vn < 0) { B.v.x -= (1 + e) * vn * nx; B.v.y -= (1 + e) * vn * ny; B.v.z -= (1 + e) * vn * nz; } return -vn; }
function capsule(ax, ay, az, bx, by, bz, r) { // post or bar
  const dx = bx - ax, dy = by - ay, dz = bz - az, t = clamp(((B.p.x - ax) * dx + (B.p.y - ay) * dy + (B.p.z - az) * dz) / (dx * dx + dy * dy + dz * dz), 0, 1);
  const x = B.p.x - ax - dx * t, y = B.p.y - ay - dy * t, z = B.p.z - az - dz * t, d = Math.hypot(x, y, z);
  if (d < r + BR && d > 1e-5) { const h = bounceOff(x / d, y / d, z / d, .62), q = (r + BR - d) / d; B.p.x += x * q; B.p.y += y * q; B.p.z += z * q; if (h > 3) { G.sfx('post', clamp(h / 20, .2, 1)); fire('post'); } }
}
function ballStep(dt) {
  force(B.p, B.v, B.spin, dt); B.spin *= 1 - dt * .25;
  B.last.copy(B.p); B.p.addScaledVector(B.v, dt);
  // goals
  world.goals.forEach((g, i) => {
    const f = G.goalFrame(g), gy = world.height(g.x, g.z), dx = B.p.x - g.x, dz = B.p.z - g.z, lz = dx * f.fx + dz * f.fz, lx = dx * f.rx + dz * f.rz;
    if (Math.abs(lx) > g.w / 2 + 1.2 || lz > 1.2 || lz < -g.d - 1.2) { if (B.inGoal === i) B.inGoal = -1; return; }
    const hx = f.rx * g.w / 2, hz = f.rz * g.w / 2;
    capsule(g.x - hx, gy, g.z - hz, g.x - hx, gy + g.h, g.z - hz, .06); capsule(g.x + hx, gy, g.z + hz, g.x + hx, gy + g.h, g.z + hz, .06); capsule(g.x - hx, gy + g.h, g.z - hz, g.x + hx, gy + g.h, g.z + hz, .06);
    const y = B.p.y - gy, plz = (B.last.x - g.x) * f.fx + (B.last.z - g.z) * f.fz;
    if (B.inGoal !== i && plz >= 0 && lz < 0 && Math.abs(lx) < g.w / 2 && y < g.h) {
      B.inGoal = i; if (!B.scored) { B.scored = true; fire('goal', i, lx, y, B.v.length()); }
    }
    if (B.inGoal === i) {
      const vf = B.v.x * f.fx + B.v.z * f.fz, vr = B.v.x * f.rx + B.v.z * f.rz; let nl = lz, nr = lx, a = vf, b = vr, touched = 0;
      if (lz < -g.d + BR) { nl = -g.d + BR; touched = -vf; a = Math.abs(vf) * .12; b *= .5; B.v.y *= .5; }
      if (Math.abs(lx) > g.w / 2 - BR) { nr = Math.sign(lx) * (g.w / 2 - BR); touched = Math.max(touched, Math.abs(vr)); b = -vr * .12; a *= .6; }
      if (y > g.h - BR && B.v.y > 0) { B.v.y *= -.1; a *= .6; }
      if (nl !== lz || nr !== lx) { B.p.x = g.x + f.fx * nl + f.rx * nr; B.p.z = g.z + f.fz * nl + f.rz * nr; B.v.x = f.fx * a + f.rx * b; B.v.z = f.fz * a + f.rz * b; if (touched > 2.5) { G.sfx('net', clamp(touched / 20, .3, 1)); world.netHit && world.netHit(i, y, B.p.z, lx); } }
      if (lz > .15) B.inGoal = -1;
    } else if (lz < 0 && lz > -g.d && Math.abs(lx) < g.w / 2 && y < g.h) { // hit the net from outside
      const ox = g.w / 2 - Math.abs(lx), oz = lz + g.d; if (ox < oz) { const s = Math.sign(lx); B.p.x += f.rx * s * ox; B.p.z += f.rz * s * ox; bounceOff(f.rx * s, 0, f.rz * s, .1); } else { B.p.x -= f.fx * oz; B.p.z -= f.fz * oz; bounceOff(-f.fx, 0, -f.fz, .1); }
    }
  });
  // solid things
  for (const set of [world.colliders, dyn]) for (const c of set) {
    if (c.noBall) continue;
    const t = topOf(c); if (B.p.y - BR > t) continue;
    if (pushOut(c, B.p.x, B.p.z, BR)) {
      if (B.p.y > t - .06 && B.v.y < 0) { B.p.y = t + BR; bounceOff(0, 1, 0, .5); continue; }
      B.p.x += cl.nx * cl.d; B.p.z += cl.nz * cl.d; const h = bounceOff(cl.nx, 0, cl.nz, c.soft ? .25 : .55); if (h > 2.5) { G.sfx('bounce', clamp(h / 16, .2, 1)); fire('hit', c); }
    }
  }
  const b = world.bounds;
  if (B.p.x < b.x0 + BR) { B.p.x = b.x0 + BR; bounceOff(1, 0, 0, .4); } if (B.p.x > b.x1 - BR) { B.p.x = b.x1 - BR; bounceOff(-1, 0, 0, .4); }
  if (B.p.z < b.z0 + BR) { B.p.z = b.z0 + BR; bounceOff(0, 0, 1, .4); } if (B.p.z > b.z1 - BR) { B.p.z = b.z1 - BR; bounceOff(0, 0, -1, .4); }
  // ground
  const gy = world.height(B.p.x, B.p.z) + BR;
  if (B.p.y < gy) {
    B.p.y = gy;
    if (B.v.y < -1.1) { const h = -B.v.y; B.v.y = h * .58; B.v.x *= .86; B.v.z *= .86; B.spin *= .4; G.sfx('bounce', clamp(h / 14, .1, .8)); fire('bounce'); }
    else B.v.y = 0;
  }
  if (B.p.y - gy < .02 && Math.abs(B.v.y) < .5) {
    const s = Math.hypot(B.v.x, B.v.z), dec = (.9 + s * .22) * dt;
    if (s > .35) { const e = .4, sx = (world.height(B.p.x + e, B.p.z) - world.height(B.p.x - e, B.p.z)) / (2 * e), sz = (world.height(B.p.x, B.p.z + e) - world.height(B.p.x, B.p.z - e)) / (2 * e); B.v.x -= sx * 5 * dt; B.v.z -= sz * 5 * dt; }
    const k = s > dec ? 1 - dec / s : 0; B.v.x *= k; B.v.z *= k; B.spin *= 1 - 2 * dt;
  }
}
const ax = V(), dq = new THREE.Quaternion(), tq = V();
function updateBall(dt) {
  if (!B.on) return;
  B.cool = Math.max(0, B.cool - dt);
  const dx = B.p.x - P.x, dz = B.p.z - P.z, near = Math.hypot(dx, dz), low = B.p.y - world.height(B.p.x, B.p.z) < .5;
  P.has = B.dribble && B.cool === 0 && low && near < (P.has ? 1.75 : .95) && P.grounded && B.inGoal < 0 && !P.frozen;
  const x0 = B.p.x, z0 = B.p.z;
  if (P.has && !(P.ch && P.ch.busy)) { // close control: the ball is nudged ahead in touches
    const s = Math.hypot(P.vx, P.vz), ph = P.dist * (s > 5.5 ? 2.2 : 3.2), ahead = .48 + s * .075 + Math.max(0, Math.sin(ph)) * s * .055;
    tq.set(P.x - Math.sin(P.yaw) * ahead, 0, P.z - Math.cos(P.yaw) * ahead);
    B.v.x = clamp((tq.x - B.p.x) * 11, -13, 13) * .55 + P.vx * .75; B.v.z = clamp((tq.z - B.p.z) * 11, -13, 13) * .55 + P.vz * .75;
    if (s < .3) { B.v.x *= .6; B.v.z *= .6; }
  }
  const n = Math.max(1, Math.ceil(dt * (4 + B.v.length()) / .09)), h = dt / Math.min(n, 24);
  for (let i = 0; i < Math.min(n, 24); i++) ballStep(h);
  // visible roll
  const mx = B.p.x - x0, mz = B.p.z - z0, m = Math.hypot(mx, mz);
  if (m > 1e-4) { ax.set(mz / m, 0, -mx / m); dq.setFromAxisAngle(ax, Math.min(m / BR, 1.4) * (low ? 1 : .35)); B.roll.premultiply(dq).normalize(); }
}
function drawBall() {
  if (!B.on) return;
  B.mesh.position.copy(B.p); B.mesh.quaternion.copy(B.roll);
  const gy = world.height(B.p.x, B.p.z), h = B.p.y - gy - BR; blob.position.set(B.p.x, gy + .02, B.p.z); blob.scale.setScalar(1 + h * .5); blob.visible = h < 6;
  const a = trail.m.geometry.attributes.position, fast = B.v.length() > 13 && h > .02;
  a.array.copyWithin(3, 0, (trail.n - 1) * 3); a.setXYZ(0, B.p.x, B.p.y, B.p.z); a.needsUpdate = true;
  trail.m.material.opacity = damp(trail.m.material.opacity, fast ? .4 : 0, 10, 1 / 60); trail.m.visible = trail.m.material.opacity > .02;
}

/* shooting: hold to load power, release to strike at the point under the cross */
const K = G.kick = { load: 0, on: false, allow: true, pending: null, spot: V(), aimGoal: -1 };
const rd = V(), ro = V();
G.aimPoint = () => { // the point under the cross: on a goal plane when looking at a goal
  camera.getWorldDirection(rd); ro.copy(camera.position); K.aimGoal = -1; let best = null;
  world.goals.forEach((g, i) => {
    const f = G.goalFrame(g), dn = rd.x * f.fx + rd.z * f.fz; if (dn > -.05) return;
    const t = ((g.x - ro.x) * f.fx + (g.z - ro.z) * f.fz) / dn; if (t < 1 || t > 60) return;
    const x = ro.x + rd.x * t, y = ro.y + rd.y * t, z = ro.z + rd.z * t, lx = (x - g.x) * f.rx + (z - g.z) * f.rz, gy = world.height(g.x, g.z);
    if (Math.abs(lx) < g.w / 2 + 4 && y > gy - 3 && y < gy + 7 && (!best || t < best.t)) { best = { t, i, p: V(x, Math.max(gy + .12, y), z) }; }
  });
  if (best) K.aimGoal = best.i; return best && best.p;
};
const canKick = () => B.on && K.allow && !P.frozen && P.grounded && Math.hypot(B.p.x - P.x, B.p.z - P.z) < 1.9 && B.p.y - P.y < 1;
G.strike = (power, curl) => {
  const to = G.aimPoint(), lat = V();
  P.face = to ? Math.atan2(-(to.x - B.p.x), -(to.z - B.p.z)) : cam.yaw;
  const wait = P.ch ? (P.ch.act('kick', { power }), P.ch.contact || .28) : .1;
  K.pending = { t: wait, power, curl, to, yaw: cam.yaw, pitch: cam.pitch }; B.cool = 1.1; P.has = false;
  B.v.multiplyScalar(.15); return lat;
};
function updateKick(dt) {
  if (K.pending) {
    const q = K.pending; q.t -= dt; if (q.t > 0) return; K.pending = null; P.face = null;
    if (Math.hypot(B.p.x - P.x, B.p.z - P.z) > 2.6) return;
    const wild = Math.max(0, q.power - .8) * 5; // over-hit shots lose accuracy
    if (q.to) {
      const d = B.p.distanceTo(q.to), e = d * (.01 + wild * .03); q.to.x += (Math.random() - .5) * 2 * e; q.to.z += (Math.random() - .5) * 2 * e; q.to.y += (Math.random() - .3) * 1.6 * e;
      B.v.copy(G.solveKick(B.p, q.to, 11 + q.power * 20, q.curl));
    } else { const s = 5 + q.power * 21, el = clamp(.06 + q.power * .3 + Math.max(0, q.pitch + .14) * .9, 0, .95); B.v.set(-Math.sin(q.yaw) * Math.cos(el) * s, Math.sin(el) * s, -Math.cos(q.yaw) * Math.cos(el) * s); }
    B.spin = q.curl; B.scored = false; B.cool = .7; K.spot.copy(B.p); G.sfx('kick', .35 + q.power * .65); cam.shake = q.power * .035; fire('kick', q.power);
    return;
  }
  if (inp.shoot && canKick() && !(P.ch && P.ch.busy)) { K.on = true; K.load = Math.min(1, K.load + dt / .95); }
  else if (K.on) { const c = clamp(inp.mx, -1, 1) * .9; K.on = false; const l = K.load; K.load = 0; if (canKick()) G.strike(Math.max(.12, l), Math.abs(c) > .3 ? -c : 0); }
}

/* ---------- camera ---------- */
const ct = V(), cp = V();
function blocked(x, y, z) {
  if (y < world.height(x, z) + .18) return true;
  for (const c of world.colliders) if (!c.noCam && (c.h ?? 3) > 1.2 && y < topOf(c) && pushOut(c, x, z, .16)) return true;
  return false;
}
function updateCam(dt) {
  if (cam.override) { cam.override(dt); }
  else {
    const h = P.ch ? P.ch.height : 1.8, tall = h * .86, s = Math.sin(cam.yaw), c = Math.cos(cam.yaw), cp0 = Math.cos(cam.pitch), aim = K.on ? 1 : 0;
    cam.over = damp(cam.over, K.on || K.pending || P.hold || (B.on && K.aimed) ? 1.35 : cam.side, 5, dt); const so = cam.over * h * .5; // step to the side when aiming, so the player never hides the goal
    ct.set(P.x + c * so, P.y + tall, P.z - s * so);
    const want = cam.dist * (h / 1.85) ** .6 * (aim ? .84 : 1) + clamp(Math.hypot(P.vx, P.vz) - 5, 0, 3) * .16;
    let d = want; for (let i = 1; i <= 12; i++) { const q = want * i / 12; if (blocked(ct.x + s * cp0 * q, ct.y - Math.sin(cam.pitch) * q, ct.z + c * cp0 * q)) { d = Math.max(.7, want * (i - 1) / 12 - .1); break; } }
    cam.cur = d < cam.cur ? damp(cam.cur, d, 26, dt) : damp(cam.cur, d, 4, dt);
    cp.set(ct.x + s * cp0 * cam.cur, ct.y - Math.sin(cam.pitch) * cam.cur, ct.z + c * cp0 * cam.cur);
    cp.y = Math.max(cp.y, world.height(cp.x, cp.z) + .25);
    camera.position.copy(cp); camera.rotation.set(cam.pitch, cam.yaw, 0, 'YXZ');
    if (P.ch) P.ch.group.visible = cam.cur > .95;
    const f = cam.fov + (inp.sprint && Math.hypot(P.vx, P.vz) > 6 && !G.reduced ? 4 : 0) - aim * 7; setFov(damp(camera.fov, f, 6, dt));
  }
  if (cam.shake > .001 && !G.reduced) { camera.position.y += Math.sin(G.time * 70) * cam.shake; cam.shake *= Math.exp(-9 * dt); }
}
function setFov(f) { if (Math.abs(camera.fov - f) > .01) { camera.fov = f; camera.updateProjectionMatrix(); } }
G.setFov = setFov;

/* ---------- world ---------- */
G.setWorld = w => {
  if (world) scene.remove(world.group); // game.js disposes, because some worlds are kept and re-entered
  G.world = world = w; dyn.length = 0; goalSolids.length = 0; G.on = {}; cam.override = null; P.frozen = false; P.hold = false; P.face = null; K.pending = null; K.on = false; K.load = 0; K.allow = true; G.noJump = false; B.dribble = true;
  w.goals = w.goals || []; w.colliders = w.colliders || [];
  w.goals.forEach(g => { const f = G.goalFrame(g); goalSolids.push({ type: 'box', x: g.x - f.fx * g.d / 2, z: g.z - f.fz * g.d / 2, hx: g.w / 2, hz: g.d / 2, rot: g.yaw, h: g.h }); });
  scene.add(w.group); applyLook(w); G.hideBall(); G.placePlayer(w.spawn.x, w.spawn.z, w.spawn.yaw);
};
G.applyLook = applyLook;

/* ---------- finding the way: a walkable grid, and distances from a goal ---------- */
const CELL = .5;
G.makeNav = w => {
  const b = w.bounds, nx = Math.ceil((b.x1 - b.x0) / CELL), nz = Math.ceil((b.z1 - b.z0) / CELL), free = new Uint8Array(nx * nz), hs = new Float32Array(nx * nz), list = w.colliders.filter(c => (c.h ?? 3) > .4 && !c.ballOnly).concat(goalSolids);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = b.x0 + (i + .5) * CELL, z = b.z0 + (j + .5) * CELL; hs[j * nx + i] = w.height(x, z); free[j * nx + i] = 1; }
  list.forEach(c => { const R = (c.type === 'circle' ? c.r : Math.hypot(c.hx, c.hz)) + .5, i0 = Math.max(0, ((c.x - R - b.x0) / CELL) | 0), i1 = Math.min(nx - 1, ((c.x + R - b.x0) / CELL) | 0), j0 = Math.max(0, ((c.z - R - b.z0) / CELL) | 0), j1 = Math.min(nz - 1, ((c.z + R - b.z0) / CELL) | 0); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (pushOut(c, b.x0 + (i + .5) * CELL, b.z0 + (j + .5) * CELL, .38)) free[j * nx + i] = 0; });
  const id = (x, z) => clamp(((z - b.z0) / CELL) | 0, 0, nz - 1) * nx + clamp(((x - b.x0) / CELL) | 0, 0, nx - 1);
  const snap = k => { if (free[k]) return k; const i = k % nx, j = (k / nx) | 0; for (let r = 1; r < 8; r++) for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) { const a = i + u, c = j + v; if (a >= 0 && c >= 0 && a < nx && c < nz && free[c * nx + a]) return c * nx + a; } return k; };
  const xy = k => ({ x: b.x0 + (k % nx + .5) * CELL, z: b.z0 + (((k / nx) | 0) + .5) * CELL }), N = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  return {
    field(x, z) { // breadth-first distances, good enough for a hint
      const d = new Int32Array(nx * nz).fill(-1), q = new Int32Array(nx * nz); let a = 0, e = 0; const s = snap(id(x, z)); d[s] = 0; q[e++] = s;
      while (a < e) { const k = q[a++], i = k % nx, j = (k / nx) | 0; for (const [u, v] of N) { const p = i + u, r = j + v; if (p < 0 || r < 0 || p >= nx || r >= nz) continue; const m = r * nx + p; if (d[m] >= 0 || !free[m] || Math.abs(hs[m] - hs[k]) > .5 || (u && v && (!free[j * nx + p] || !free[r * nx + i]))) continue; d[m] = d[k] + 1; q[e++] = m; } }
      return d;
    },
    path(d, x, z, n = 400) { let k = snap(id(x, z)); const out = []; if (d[k] < 0) return null; while (d[k] > 0 && out.length < n) { const i = k % nx, j = (k / nx) | 0; let best = k; for (const [u, v] of N) { const p = i + u, r = j + v; if (p < 0 || r < 0 || p >= nx || r >= nz) continue; const m = r * nx + p; if (d[m] >= 0 && d[m] < d[best] && !(u && v && (!free[j * nx + p] || !free[r * nx + i]))) best = m; } if (best === k) break; k = best; out.push(xy(k)); } return out; },
    clear(x0, z0, x1, z1) { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(l / .25); for (let i = 1; i < n; i++) if (!free[id(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n)]) return false; return true; }
  };
};

/* ---------- loop ---------- */
G.time = 0; G.paused = true; G.onTick = null;
let slow = 0, fps = 60;
function tune(d) {
  if (d <= 0 || d > .35) return; fps += (1 / d - fps) * .06;
  slow = fps < 30.5 ? slow + 1 : 0; // about two seconds under 30 frames a second
  if (slow > 50) { slow = 0; fps = 45; if (ratio > .62) { ratio = Math.max(.62, ratio * .85); renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); } else if (sun.castShadow) sun.castShadow = false; }
}
G.step = (dt, draw = true) => {
  if (!world) return;
  if (!G.paused) {
    G.time += dt; readInput();
    const n = Math.max(1, Math.ceil(dt / .034)), h = dt / n;
    for (let i = 0; i < n; i++) { movePlayer(h); updateKick(h); updateBall(h); }
    G.onTick && G.onTick(dt);
    world.update && world.update(dt, G.time, P);
    updateCam(dt); drawBall();
  }
  skyG.position.copy(camera.position);
  if (G._uTime) G._uTime.value = G.time;
  if (G._uSunDir) G._uSunDir.value.copy(sunDir);
  // Texel-snap directional shadow camera to prevent shadow shimmer
  const shCam = sun.shadow.camera, span = (shCam.right - shCam.left) / (sun.shadow.mapSize.x || 1024);
  const tx = Math.round(P.x / span) * span, tz = Math.round(P.z / span) * span;
  sun.target.position.set(tx, P.y, tz); sun.position.copy(sun.target.position).addScaledVector(sunDir, 42);
  const gy = world.height(P.x, P.z); pblob.position.set(P.x, gy + .015, P.z); pblob.scale.setScalar(Math.max(.4, 1 - (P.y - gy) * .4) * (sun.castShadow ? .75 : 1)); pblob.visible = !!P.ch && P.ch.group.visible;
  if (dust) { dust.visible = (!G.gfx || G.gfx.level !== 'low') && !G.reduced; if (dust.visible) { dust.position.set(P.x, P.y, P.z); dust.rotation.y = G.time * .02; } }
  if (draw) {
    if (world.waterPlanar && world.waterPlanar.renderReflection) world.waterPlanar.renderReflection(renderer, scene, camera);
    if (G.gfx && G.gfx.cfg.bloom && G.post) G.post.render(renderer, scene, camera);
    else renderer.render(scene, camera);
    if (fpsHud && !fpsHud.hidden) fpsHud.textContent = `${Math.round(fps)} fps | ${G.gfx ? G.gfx.level : G.quality} | ${renderer.info.render.calls} calls`;
  }
};
let last = 0, acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden) { last = now; return; }
  const raw = (now - last) / 1000 || 0;
  const cap = G.gfx && G.gfx.targetFps;
  if (cap > 0 && raw < 1 / cap - 0.002) return;
  const d = Math.min(.1, raw); if (!G.manual) { tune(raw); G.step(d); } last = now;
}
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; cam.fov = camera.aspect < .8 ? 72 : 58; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
G.sfx = (n, ...a) => { const s = window.Snd; if (s && s.on && s[n]) s[n](...a); };
G.doTackle = kind => {
  if (!P.ch || P.ch.busy || !P.grounded) return false;
  const spec = {
    'tackle-slide': { reach: 2.4, drive: 7.8, push: 1.3, shake: .028, label: 'Slide tackle!' },
    'tackle-scissor': { reach: 2.75, drive: 9.6, push: 1.8, shake: .042, label: 'Ramos scissor!' },
    'tackle-stand': { reach: 1.8, drive: 5.4, push: .8, shake: .018, label: 'Standing block!' },
    'tackle-barge': { reach: 1.9, drive: 6.8, push: 1.6, shake: .032, label: 'Shoulder barge!' },
    'tackle-crunch': { reach: 2.85, drive: 10.5, push: 2.2, shake: .05, label: 'Ramos crunch!' }
  }[kind];
  if (!spec) return false;
  P.ch.act(kind);
  G.sfx('kick', .5);
  const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
  if (B.on) {
    const bd = Math.hypot(B.p.x - P.x, B.p.z - P.z);
    if (bd < spec.reach && B.p.y < 1.15) {
      B.v.set(fx * spec.drive, 1.5, fz * spec.drive);
      B.cool = .32;
      P.has = false;
      G.sfx('kick', .75);
      cam.shake = spec.shake;
    }
  }
  for (const d of dyn) {
    if (!d.soft) continue;
    const dd = Math.hypot(d.x - P.x, d.z - P.z);
    if (dd < spec.reach) {
      d.x += fx * spec.push; d.z += fz * spec.push;
      cam.shake = Math.max(cam.shake, spec.shake);
    }
  }
  if (G.ui && G.ui.flash) G.ui.flash(spec.label);
  return true;
};
G.stats = () => ({ fps: Math.round(fps), ratio, calls: renderer.info.render.calls, tris: renderer.info.render.triangles, geos: renderer.info.memory.geometries, texs: renderer.info.memory.textures });
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); G.onLost && G.onLost(); });
requestAnimationFrame(frame);
})();
