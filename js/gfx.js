/* Graphics engine: presets (low/medium/high), selective bloom post-chain,
   procedural 6-layer terrain, ridged/fBm displacement, vertical cliffs,
   25-layer alpha-cut spruce trees, GPU instancing, foliage SSS,
   planar water reflections with 3-layer animated normals, and height-mist. */
(() => {
'use strict';
const G = window.G = window.G || {};
const PI = Math.PI;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* =====================================================================
   1. PRESETS & AUTO-DETECTION (G.gfx)
   ===================================================================== */
const PRESETS = {
  low: {
    scale: 0.78, shadowSize: 512, shadowRange: 14, softShadow: false,
    bloom: false, reflSize: 0, terrainSub: 96, grassDensity: 0.18,
    treeLayers: 12, maxTex: 1024, mist: false, sss: false, maxPixelRatio: 1
  },
  medium: {
    scale: 1.0, shadowSize: 2048, shadowRange: 22, softShadow: true,
    bloom: false, reflSize: 512, terrainSub: 180, grassDensity: 0.55,
    treeLayers: 20, maxTex: 2048, mist: true, sss: true, maxPixelRatio: 1.35
  },
  high: {
    scale: 1.0, shadowSize: 4096, shadowRange: 30, softShadow: true,
    bloom: true, reflSize: 1024, terrainSub: 500, grassDensity: 1.0,
    treeLayers: 25, maxTex: 2048, mist: true, sss: true, maxPixelRatio: 2
  }
};

function detectPreset() {
  const coarse = typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches;
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 4;
  let gpu = '';
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (gl) {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      if (dbg) gpu = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
    }
  } catch (e) {}
  if (/HD Graphics [234]000|UHD Graphics 6|Mali-4|Adreno [345]/i.test(gpu) || (coarse && mem <= 4) || cores <= 2) return 'low';
  if (/NVIDIA|RTX|GTX|Radeon RX|Apple M[1-9]|Arc /i.test(gpu) && cores >= 6 && mem >= 8) return 'high';
  return coarse ? 'low' : 'medium';
}

const gfx = G.gfx = {
  level: detectPreset(),
  auto: true,
  want: 'auto',
  targetFps: 0,
  showFpsFlag: false,
  cfg: null,
  _hud: null,
  _cbs: [],
  onChange(fn) { this._cbs.push(fn); },
  set(lvl) {
    if (lvl === 'auto') {
      this.auto = true;
      this.want = 'auto';
      this.level = detectPreset();
    } else if (PRESETS[lvl]) {
      this.auto = false;
      this.want = lvl;
      this.level = lvl;
    }
    this.cfg = PRESETS[this.level];
    G.quality = this.level === 'low' ? 'low' : 'high';
    if (G._applyGfx) G._applyGfx(this.level, this.cfg);
    if (G.on && G.on.gfx) G.on.gfx(this.level);
    if (G.world && G.world.setDetail) G.world.setDetail(this.level);
    this._cbs.forEach(fn => { try { fn(this.level, this.cfg); } catch (e) {} });
  },
  fps(n) { this.targetFps = +n || 0; },
  showFps(on) {
    this.showFpsFlag = !!on;
    if (this._hud) this._hud.hidden = !this.showFpsFlag;
  },
  info() {
    const s = G.stats ? G.stats() : { fps: 0, ratio: 1, tris: 0, calls: 0 };
    return { level: this.level, scale: s.ratio, fps: s.fps, triangles: s.tris, calls: s.calls };
  }
};
gfx.cfg = PRESETS[gfx.level];
G.quality = gfx.level === 'low' ? 'low' : 'high';

/* =====================================================================
   2. DETERMINISTIC NOISE (for terrain, rocks, and CPU height queries)
   ===================================================================== */
function hash2(ix, iz, seed) {
  let n = (ix * 374761393 + iz * 668265263 + seed * 1442695041) | 0;
  n = (n ^ (n >>> 13)) * 1274126177 | 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
function valNoise(x, z, seed = 1) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz, seed), b = hash2(ix + 1, iz, seed);
  const c = hash2(ix, iz + 1, seed), d = hash2(ix + 1, iz + 1, seed);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}
function fbm2(x, z, oct = 4, seed = 1) {
  let s = 0, a = 0.5, f = 1, w = 0;
  for (let i = 0; i < oct; i++) { s += valNoise(x * f, z * f, seed + i * 17) * a; w += a; a *= 0.5; f *= 2.03; }
  return s / w;
}
function ridged2(x, z, oct = 4, seed = 11) {
  let s = 0, a = 0.5, f = 1, w = 0, prev = 1;
  for (let i = 0; i < oct; i++) {
    let n = 1 - Math.abs(valNoise(x * f, z * f, seed + i * 31) * 2 - 1);
    n = n * n;
    s += n * a * prev;
    prev = clamp(n * 1.4, 0.2, 1);
    w += a; a *= 0.5; f *= 2.07;
  }
  return s / w;
}
G.noise2 = { val: valNoise, fbm: fbm2, ridged: ridged2 };

/* =====================================================================
   3. PROCEDURAL SHADER PATCHES (Terrain 6-layer, Foliage SSS, Mist)
   ===================================================================== */
const GLSL_NOISE = `
float g_hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123); }
float g_noise(vec2 p){
  vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(g_hash(i),g_hash(i+vec2(1.0,0.0)),f.x),mix(g_hash(i+vec2(0.0,1.0)),g_hash(i+vec2(1.0,1.0)),f.x),f.y);
}
float g_fbm(vec2 p){
  float s=0.0, a=0.5;
  for(int i=0;i<3;i++){ s+=g_noise(p)*a; p=p*2.03+vec2(17.1,31.7); a*=0.5; }
  return s;
}`;

const shaders = G.shaders = {
  /* 6-layer procedural terrain material: rock, moss, grass, soil, snow, wet stones */
  terrainMaterial(opts = {}) {
    const waterY = opts.waterY ?? -46;
    const snowY = opts.snowY ?? 85;
    const grassTint = new THREE.Color(opts.grassColor || '#3c6131');
    const rockTint = new THREE.Color(opts.rockColor || '#524e48');
    const soilTint = new THREE.Color(opts.soilColor || '#594533');
    const mossTint = new THREE.Color(opts.mossColor || '#2f4c28');
    const snowTint = new THREE.Color(opts.snowColor || '#e7eef4');
    const wetTint = new THREE.Color(opts.wetColor || '#232629');

    const mat = new THREE.MeshStandardMaterial({
      color: '#ffffff', vertexColors: true, roughness: 0.92, metalness: 0.02
    });
    mat.onBeforeCompile = shader => {
      shader.uniforms.uWaterY = { value: waterY };
      shader.uniforms.uSnowY = { value: snowY };
      shader.uniforms.uGrass = { value: grassTint };
      shader.uniforms.uRock = { value: rockTint };
      shader.uniforms.uSoil = { value: soilTint };
      shader.uniforms.uMoss = { value: mossTint };
      shader.uniforms.uSnow = { value: snowTint };
      shader.uniforms.uWet = { value: wetTint };

      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\nvarying vec3 vWorldPos;\nvarying vec3 vWorldNorm;`)
        .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>\nvWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvWorldNorm = normalize(mat3(modelMatrix) * objectNormal);`);

      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
uniform float uWaterY, uSnowY;
uniform vec3 uGrass, uRock, uSoil, uMoss, uSnow, uWet;
varying vec3 vWorldPos;
varying vec3 vWorldNorm;
${GLSL_NOISE}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
vec2 wp = vWorldPos.xz;
float nMacro = g_fbm(wp * 0.018);
float nMeso = g_fbm(wp * 0.095 + vec2(4.2, 8.7));
float nMicro = g_noise(wp * 0.85);
float slope = 1.0 - clamp(vWorldNorm.y, 0.0, 1.0);
float elev = vWorldPos.y;

// Base grass + soil blend
vec3 veg = mix(uGrass * (0.82 + 0.36 * nMeso), uSoil * (0.85 + 0.3 * nMicro), smoothstep(0.48, 0.78, nMacro + slope * 0.45));
// Moss on damp north/shaded mid-slopes
float northness = clamp(-vWorldNorm.z * 0.5 + 0.5, 0.0, 1.0);
float mossMask = smoothstep(0.35, 0.75, nMeso * 0.7 + northness * 0.4) * smoothstep(0.08, 0.32, slope) * (1.0 - smoothstep(0.42, 0.65, slope));
veg = mix(veg, uMoss * (0.85 + 0.3 * nMicro), mossMask * 0.82);

// Rock on steep cliffs and ridges
float rockMask = smoothstep(0.24, 0.46, slope + (nMeso - 0.5) * 0.14);
vec3 rockCol = uRock * (0.76 + 0.44 * nMicro) * (0.88 + 0.24 * nMeso);
vec3 surf = mix(veg, rockCol, rockMask);

// Snow on high, flatter surfaces
float snowMask = smoothstep(uSnowY - 12.0, uSnowY + 14.0, elev + (nMacro - 0.5) * 16.0) * (1.0 - smoothstep(0.22, 0.44, slope));
surf = mix(surf, uSnow * (0.94 + 0.08 * nMicro), snowMask);

// Wet dark stones near water level
float wetMask = 1.0 - smoothstep(uWaterY - 0.5, uWaterY + 3.6 + nMeso * 1.4, elev);
surf = mix(surf, uWet * (0.8 + 0.35 * nMicro), wetMask * 0.9);

diffuseColor.rgb *= surf;`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
float wetR = 1.0 - smoothstep(uWaterY - 0.5, uWaterY + 3.2, vWorldPos.y);
roughnessFactor = mix(roughnessFactor, 0.24, wetR * 0.85);`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
float b1 = g_noise(vWorldPos.xz * 0.9);
float b2 = g_noise(vWorldPos.xz * 0.9 + vec2(0.15, 0.0));
float b3 = g_noise(vWorldPos.xz * 0.9 + vec2(0.0, 0.15));
normal = normalize(normal + vec3((b1 - b2) * 0.22, 0.0, (b1 - b3) * 0.22));`);
    };
    mat.customProgramCacheKey = () => 'terrain6_' + waterY + '_' + snowY;
    return mat;
  },

  /* Volumetric golden-hour height mist + cool-blue distant aerial perspective */
  installVolumetricFog() {
    if (THREE.ShaderChunk._volFogPatched) return;
    THREE.ShaderChunk._volFogPatched = true;
    THREE.ShaderChunk.fog_vertex = `
#ifdef USE_FOG
  vFogDepth = - mvPosition.z;
  vFogWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
#endif`;
    THREE.ShaderChunk.fog_pars_vertex = `
#ifdef USE_FOG
  varying float vFogDepth;
  varying vec3 vFogWorldPos;
#endif`;
    THREE.ShaderChunk.fog_pars_fragment = `
#ifdef USE_FOG
  uniform vec3 fogColor;
  varying float vFogDepth;
  varying vec3 vFogWorldPos;
  #ifdef FOG_EXP2
    uniform float fogDensity;
  #else
    uniform float fogNear;
    uniform float fogFar;
  #endif
#endif`;
    THREE.ShaderChunk.fog_fragment = `
#ifdef USE_FOG
  float dist = max(0.0, vFogDepth - 14.0);
  #ifdef FOG_EXP2
    float fogFactor = 1.0 - exp(-fogDensity * fogDensity * dist * dist);
  #else
    float fogFactor = smoothstep(fogNear, fogFar, vFogDepth);
  #endif
  // Thin patchy mist on low lake/valley areas, clear foreground
  float patchN = fract(sin(dot(floor(vFogWorldPos.xz * 0.04), vec2(12.9898, 78.233))) * 43758.5453);
  float lowMist = exp(-max(0.0, vFogWorldPos.y + 42.0) * 0.045) * (0.45 + 0.55 * patchN) * smoothstep(10.0, 75.0, vFogDepth);
  vec3 farBlue = mix(fogColor, vec3(0.54, 0.68, 0.84), smoothstep(80.0, 420.0, vFogDepth));
  float finalFog = clamp(fogFactor * 0.85 + lowMist * 0.35, 0.0, 0.94);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, farBlue, finalFog);
#endif`;
  },
  patchFoliage(mat, opts = {}) {
    const windAmp = opts.windAmp ?? 0.08;
    const sssColor = new THREE.Color(opts.sssColor || '#b8d968');
    const sssStrength = opts.sssStrength ?? 0.42;
    mat.onBeforeCompile = shader => {
      shader.uniforms.uTime = G._uTime || (G._uTime = { value: 0 });
      shader.uniforms.uSunDir = G._uSunDir || (G._uSunDir = { value: new THREE.Vector3(0.4, 1, 0.3).normalize() });
      shader.uniforms.uSssCol = { value: sssColor };
      shader.uniforms.uSssAmp = { value: sssStrength };
      shader.uniforms.uWindAmp = { value: windAmp };

      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>
uniform float uTime, uWindAmp;
varying vec3 vFolWorld;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
vec4 wp0 = modelMatrix * vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  wp0 = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
#endif
float swayH = clamp(position.y * 0.85, 0.0, 2.0);
float ph = wp0.x * 0.43 + wp0.z * 0.37;
transformed.x += sin(uTime * 1.9 + ph) * uWindAmp * swayH;
transformed.z += cos(uTime * 1.5 + ph * 1.2) * uWindAmp * 0.6 * swayH;`)
        .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
vFolWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
#ifdef USE_INSTANCING
  vFolWorld = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
#endif`);

      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
uniform vec3 uSunDir, uSssCol;
uniform float uSssAmp;
varying vec3 vFolWorld;`)
        .replace('#include <dithering_fragment>', `
vec3 viewD = normalize(cameraPosition - vFolWorld);
float backLight = pow(clamp(dot(viewD, -normalize(uSunDir)), 0.0, 1.0), 3.0);
float rim = pow(1.0 - abs(dot(normal, viewD)), 1.6);
gl_FragColor.rgb += diffuseColor.rgb * uSssCol * (backLight * 0.85 + rim * 0.2) * uSssAmp;
#include <dithering_fragment>`);
    };
    mat.customProgramCacheKey = () => 'foliage_sss_' + windAmp + '_' + sssStrength;
    return mat;
  }
};

/* =====================================================================
   4. TERRAIN BUILDER WITH LOD + SEPARATE VERTICAL CLIFFS (G.terrain)
   ===================================================================== */
G.terrain = {
  build(opts = {}) {
    const seed = opts.seed || 101;
    const x0 = opts.x0 ?? -360, x1 = opts.x1 ?? 360;
    const z0 = opts.z0 ?? -360, z1 = opts.z1 ?? 360;
    const heightFn = opts.height || ((x, z) => {
      const f = fbm2(x * 0.008, z * 0.008, 4, seed) * 26;
      const r = ridged2(x * 0.0055, z * 0.0055, 4, seed + 50) * 68;
      return f + r - 10;
    });

    // Near-camera dense grid + outer coarse skirt so near detail is crisp within tri budget
    const sub = clamp(opts.sub || gfx.cfg.terrainSub, 64, 500);
    const nx = sub, nz = sub;
    const pos = new Float32Array((nx + 1) * (nz + 1) * 3);
    const col = new Float32Array((nx + 1) * (nz + 1) * 3);
    const uv = new Float32Array((nx + 1) * (nz + 1) * 2);
    const idx = [];

    const cx = opts.focusX ?? 0, cz = opts.focusZ ?? 0;
    // Non-linear warp concentrates vertex density near focus (gameplay area)
    const warp = (t, c, a, b) => {
      const u = t * 2 - 1;
      const w = Math.sign(u) * Math.pow(Math.abs(u), 1.38);
      return lerp(a, b, (w + 1) * 0.5);
    };

    for (let j = 0; j <= nz; j++) {
      const vz = warp(j / nz, cz, z0, z1);
      for (let i = 0; i <= nx; i++) {
        const vx = warp(i / nx, cx, x0, x1);
        const y = heightFn(vx, vz);
        const k = j * (nx + 1) + i;
        pos[k * 3] = vx; pos[k * 3 + 1] = y; pos[k * 3 + 2] = vz;
        uv[k * 2] = (vx - x0) / 16; uv[k * 2 + 1] = (vz - z0) / 16;
        col[k * 3] = 1; col[k * 3 + 1] = 1; col[k * 3 + 2] = 1;
        if (i < nx && j < nz) {
          const a = k, b = k + 1, c = k + nx + 1, d = k + nx + 2;
          idx.push(a, c, b, b, c, d);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();

    const mat = shaders.terrainMaterial(opts);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = opts.name || 'procedural-terrain';
    mesh.receiveShadow = true;

    const grp = new THREE.Group();
    grp.add(mesh);

    // Separate vertical cliff crags along steep gradients
    if (opts.cliffs !== false) {
      const cliffPos = [], cliffNorm = [], cliffCol = [];
      const rnd = G.rng(seed + 77);
      const cRock = new THREE.Color(opts.rockColor || '#4b4742');
      const addSlab = (x, y, z, w, h, d, ry) => {
        const g = new THREE.DodecahedronGeometry(0.5, 0);
        g.scale(w, h, d);
        g.rotateY(ry);
        g.translate(x, y, z);
        const ni = g.index ? g.toNonIndexed() : g;
        ni.computeVertexNormals();
        const p = ni.attributes.position.array, n = ni.attributes.normal.array;
        for (let i = 0; i < p.length; i += 3) {
          cliffPos.push(p[i], p[i + 1], p[i + 2]);
          cliffNorm.push(n[i], n[i + 1], n[i + 2]);
          const shade = 0.72 + rnd() * 0.35;
          cliffCol.push(cRock.r * shade, cRock.g * shade, cRock.b * shade);
        }
        g.dispose(); ni.dispose();
      };
      const step = Math.max(8, Math.floor(nx / 24));
      for (let j = step; j < nz - step; j += step) {
        for (let i = step; i < nx - step; i += step) {
          const k = j * (nx + 1) + i;
          const x = pos[k * 3], y = pos[k * 3 + 1], z = pos[k * 3 + 2];
          if (opts.exclude && opts.exclude(x, z)) continue;
          const dy = Math.abs(heightFn(x + 4, z) - heightFn(x - 4, z)) + Math.abs(heightFn(x, z + 4) - heightFn(x, z - 4));
          if (dy > 5.5 && cliffPos.length < 36000) {
            addSlab(x, y - 1.5, z, 5 + rnd() * 7, 6 + rnd() * 10, 4 + rnd() * 6, rnd() * PI * 2);
          }
        }
      }
      if (cliffPos.length) {
        const cg = new THREE.BufferGeometry();
        cg.setAttribute('position', new THREE.Float32BufferAttribute(cliffPos, 3));
        cg.setAttribute('normal', new THREE.Float32BufferAttribute(cliffNorm, 3));
        cg.setAttribute('color', new THREE.Float32BufferAttribute(cliffCol, 3));
        const cm = new THREE.Mesh(cg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, metalness: 0.03 }));
        cm.name = 'vertical-cliffs';
        cm.castShadow = true;
        cm.receiveShadow = true;
        grp.add(cm);
      }
    }

    return { group: grp, mesh, height: heightFn };
  }
};

/* =====================================================================
   5. ALPHA-CUT SPRUCE TREES & GPU INSTANCING (G.foliage)
   ===================================================================== */
let spruceTexCache = null;
function getSpruceBranchTex() {
  if (spruceTexCache) return spruceTexCache;
  spruceTexCache = G.canvasTex(512, 512, (g, W, H) => {
    g.clearRect(0, 0, W, H);
    const rnd = G.rng(404);
    // Central woody twig
    g.strokeStyle = '#3b2b1d';
    g.lineWidth = 10;
    g.lineCap = 'round';
    g.beginPath(); g.moveTo(W * 0.5, H * 0.98); g.lineTo(W * 0.5, H * 0.08); g.stroke();
    // Side sub-twigs + hundreds of individual needles
    for (let s = 0; s < 14; s++) {
      const t = s / 13;
      const y = lerp(H * 0.9, H * 0.14, t);
      const span = lerp(W * 0.44, W * 0.12, t);
      for (const side of [-1, 1]) {
        const ex = W * 0.5 + side * span, ey = y - span * 0.35;
        g.strokeStyle = '#473423';
        g.lineWidth = lerp(5, 2, t);
        g.beginPath(); g.moveTo(W * 0.5, y); g.lineTo(ex, ey); g.stroke();
        // Needles along sub-twig
        const count = Math.floor(lerp(36, 14, t));
        for (let n = 0; n < count; n++) {
          const u = n / count;
          const nx = lerp(W * 0.5, ex, u), ny = lerp(y, ey, u);
          for (const d of [-1, 1]) {
            const ang = (side > 0 ? -0.45 : -2.69) + d * (0.45 + rnd() * 0.35);
            const nl = lerp(24, 13, t) * (0.7 + rnd() * 0.5);
            const gCol = Math.floor(72 + rnd() * 48);
            g.strokeStyle = `rgb(${Math.floor(gCol * 0.52)},${gCol},${Math.floor(gCol * 0.42)})`;
            g.lineWidth = 2.1;
            g.beginPath(); g.moveTo(nx, ny); g.lineTo(nx + Math.cos(ang) * nl, ny + Math.sin(ang) * nl); g.stroke();
          }
        }
      }
    }
  });
  return spruceTexCache;
}

let grassTexCache = null;
function getGrassBladeTex() {
  if (grassTexCache) return grassTexCache;
  grassTexCache = G.canvasTex(128, 256, (g, W, H) => {
    g.clearRect(0, 0, W, H);
    const rnd = G.rng(707);
    for (let i = 0; i < 9; i++) {
      const x = W * (0.15 + 0.7 * (i / 8)) + (rnd() - 0.5) * 8;
      const h = H * (0.55 + rnd() * 0.4);
      const lean = (rnd() - 0.5) * 28;
      const grad = g.createLinearGradient(x, H, x + lean, H - h);
      grad.addColorStop(0, '#2a451c');
      grad.addColorStop(0.55, '#4e7a34');
      grad.addColorStop(1, '#8ab356');
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(x - 5, H);
      g.quadraticCurveTo(x + lean * 0.4, H - h * 0.5, x + lean, H - h);
      g.quadraticCurveTo(x + lean * 0.4 + 3, H - h * 0.5, x + 5, H);
      g.closePath();
      g.fill();
    }
  });
  return grassTexCache;
}

G.foliage = {
  spruceGeometry(layers) {
    const L = layers || gfx.cfg.treeLayers || 25;
    const pos = [], norm = [], uv = [], idx = [];
    const rnd = G.rng(991);
    const addQuad = (a, b, c, d, n) => {
      const base = pos.length / 3;
      for (const p of [a, b, c, d]) { pos.push(...p); norm.push(...n); }
      uv.push(0, 0, 1, 0, 1, 1, 0, 1);
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    };
    for (let i = 0; i < L; i++) {
      const t = i / Math.max(1, L - 1);
      const y = lerp(1.1, 7.6, t);
      const len = lerp(2.5, 0.42, Math.pow(t, 0.85));
      const w = len * 0.65;
      const arms = t > 0.78 ? 3 : 4;
      const baseAng = i * 2.39996 + rnd() * 0.3; // golden angle
      for (let a = 0; a < arms; a++) {
        const ang = baseAng + (a / arms) * PI * 2 + (rnd() - 0.5) * 0.25;
        const ca = Math.cos(ang), sa = Math.sin(ang);
        const droop = lerp(-0.38, -0.05, t) + (rnd() - 0.5) * 0.1;
        const p0 = [ca * 0.08, y, sa * 0.08];
        const p1 = [ca * len, y + droop, sa * len];
        const sx = -sa * w * 0.5, sz = ca * w * 0.5;
        addQuad(
          [p0[0] - sx, p0[1], p0[2] - sz],
          [p0[0] + sx, p0[1], p0[2] + sz],
          [p1[0] + sx, p1[1], p1[2] + sz],
          [p1[0] - sx, p1[1], p1[2] - sz],
          [0, 1, 0]
        );
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    return g;
  },

  spruceInstanced(spots, opts = {}) {
    const grp = new THREE.Group();
    grp.name = opts.name || 'spruce-forest';
    if (!spots.length) return grp;

    // Trunks (instanced)
    const trunkGeo = new THREE.CylinderGeometry(0.06, 0.22, 7.2, 6);
    trunkGeo.translate(0, 3.6, 0);
    const trunkMat = new THREE.MeshLambertMaterial({ color: '#423123' });
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, spots.length);
    trunks.castShadow = true; trunks.receiveShadow = true; trunks.frustumCulled = false;

    // 25-layer alpha-cut foliage cards (instanced)
    const folGeo = this.spruceGeometry(opts.layers || gfx.cfg.treeLayers);
    const folMat = new THREE.MeshStandardMaterial({
      map: getSpruceBranchTex(), alphaTest: 0.42, side: THREE.DoubleSide,
      roughness: 0.85, metalness: 0.0
    });
    if (gfx.cfg.sss) shaders.patchFoliage(folMat, { windAmp: 0.045, sssStrength: 0.38 });
    const crowns = new THREE.InstancedMesh(folGeo, folMat, spots.length);
    crowns.castShadow = true; crowns.receiveShadow = true; crowns.frustumCulled = false;

    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), e = new THREE.Euler(), col = new THREE.Color();
    spots.forEach((sp, i) => {
      e.set(0, sp.rot || 0, 0);
      q.setFromEuler(e);
      p.set(sp.x, sp.y, sp.z);
      s.setScalar(sp.scale || 1);
      m.compose(p, q, s);
      trunks.setMatrixAt(i, m);
      crowns.setMatrixAt(i, m);
      col.set(sp.color || '#ffffff');
      crowns.setColorAt(i, col);
    });
    trunks.instanceMatrix.needsUpdate = true;
    crowns.instanceMatrix.needsUpdate = true;
    if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
    grp.add(trunks, crowns);
    return grp;
  },

  /* 4-variant GPU-instanced grass field (up to 12,000+ instances on HIGH) */
  grassField(bounds, heightFn, opts = {}) {
    const density = gfx.cfg.grassDensity;
    const baseCount = opts.count || 11000;
    const count = Math.max(200, Math.round(baseCount * density));
    const rnd = G.rng(opts.seed || 515);
    const exclude = opts.exclude || (() => false);
    const waterY = opts.waterY ?? -999;

    // Crossed blade-card geometry
    const pos = [], norm = [], uv = [], idx = [];
    for (let k = 0; k < 2; k++) {
      const a = k * PI * 0.5, ca = Math.cos(a) * 0.24, sa = Math.sin(a) * 0.24, b = k * 4;
      pos.push(-ca, 0, -sa, ca, 0, sa, ca, 0.48, sa, -ca, 0.48, -sa);
      for (let q = 0; q < 4; q++) norm.push(0, 1, 0);
      uv.push(0, 0, 1, 0, 1, 1, 0, 1);
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);

    const mat = new THREE.MeshLambertMaterial({
      map: getGrassBladeTex(), alphaTest: 0.35, side: THREE.DoubleSide
    });
    if (gfx.cfg.sss) shaders.patchFoliage(mat, { windAmp: 0.09, sssStrength: 0.48 });

    const im = new THREE.InstancedMesh(geo, mat, count);
    im.name = opts.name || 'instanced-grass';
    im.frustumCulled = false;

    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), e = new THREE.Euler(), col = new THREE.Color();
    const palette = [new THREE.Color('#6f8f46'), new THREE.Color('#5a7c38'), new THREE.Color('#809a4e'), new THREE.Color('#979d52')];
    let placed = 0, tries = 0;
    while (placed < count && tries < count * 5) {
      tries++;
      const x = lerp(bounds.x0, bounds.x1, rnd());
      const z = lerp(bounds.z0, bounds.z1, rnd());
      if (exclude(x, z)) continue;
      const y = heightFn(x, z);
      if (y < waterY + 0.6) continue;
      // Check steepness so grass doesn't float on vertical cliffs
      const slope = Math.abs(heightFn(x + 0.8, z) - heightFn(x - 0.8, z)) + Math.abs(heightFn(x, z + 0.8) - heightFn(x, z - 0.8));
      if (slope > 1.35) continue;
      e.set((rnd() - 0.5) * 0.14, rnd() * PI * 2, (rnd() - 0.5) * 0.14);
      q.setFromEuler(e);
      const sc = 0.7 + rnd() * 0.75;
      s.set(sc, sc * (0.85 + rnd() * 0.45), sc);
      p.set(x, y - 0.02, z);
      m.compose(p, q, s);
      im.setMatrixAt(placed, m);
      col.copy(palette[placed & 3]).multiplyScalar(0.85 + rnd() * 0.3);
      im.setColorAt(placed, col);
      placed++;
    }
    im.count = placed;
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    return im;
  },

  flowersInstanced(bounds, heightFn, opts = {}) {
    const count = Math.max(40, Math.round((opts.count || 900) * gfx.cfg.grassDensity));
    const rnd = G.rng(opts.seed || 733);
    const exclude = opts.exclude || (() => false);
    const waterY = opts.waterY ?? -999;
    const fTex = G.canvasTex(128, 128, (g, W, H) => {
      g.clearRect(0, 0, W, H);
      g.strokeStyle = '#3b6429'; g.lineWidth = 4;
      g.beginPath(); g.moveTo(W * .5, H); g.lineTo(W * .5, H * .38); g.stroke();
      g.fillStyle = '#fff5d6';
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * PI * 2;
        g.beginPath(); g.ellipse(W * .5 + Math.cos(a) * 18, H * .34 + Math.sin(a) * 18, 11, 7, a, 0, PI * 2); g.fill();
      }
      g.fillStyle = '#e5a93b'; g.beginPath(); g.arc(W * .5, H * .34, 8, 0, PI * 2); g.fill();
    });
    const pos = [], norm = [], uv = [], idx = [];
    for (let k = 0; k < 2; k++) {
      const a = k * PI * .5, ca = Math.cos(a) * .16, sa = Math.sin(a) * .16, b = k * 4;
      pos.push(-ca, 0, -sa, ca, 0, sa, ca, .32, sa, -ca, .32, -sa);
      for (let q = 0; q < 4; q++) norm.push(0, 1, 0);
      uv.push(0, 0, 1, 0, 1, 1, 0, 1);
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    const mat = new THREE.MeshLambertMaterial({ map: fTex, alphaTest: .35, side: THREE.DoubleSide });
    if (gfx.cfg.sss) shaders.patchFoliage(mat, { windAmp: .07, sssColor: '#ffe79e', sssStrength: .55 });
    const im = new THREE.InstancedMesh(geo, mat, count);
    im.name = opts.name || 'instanced-flowers'; im.frustumCulled = false;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), e = new THREE.Euler(), col = new THREE.Color();
    const cols = [new THREE.Color('#fff1c4'), new THREE.Color('#ffd3e2'), new THREE.Color('#d7e6ff'), new THREE.Color('#ffe08c')];
    let placed = 0, tries = 0;
    while (placed < count && tries < count * 5) {
      tries++;
      const x = lerp(bounds.x0, bounds.x1, rnd()), z = lerp(bounds.z0, bounds.z1, rnd());
      if (exclude(x, z)) continue;
      const y = heightFn(x, z);
      if (y < waterY + 1.0) continue;
      const slope = Math.abs(heightFn(x + .8, z) - heightFn(x - .8, z)) + Math.abs(heightFn(x, z + .8) - heightFn(x, z - .8));
      if (slope > 1.1) continue;
      e.set(0, rnd() * PI * 2, 0); q.setFromEuler(e);
      s.setScalar(.7 + rnd() * .6); p.set(x, y - .01, z);
      im.setMatrixAt(placed, m.compose(p, q, s));
      im.setColorAt(placed, col.copy(cols[placed & 3]));
      placed++;
    }
    im.count = placed; im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    return im;
  },

  stonesInstanced(bounds, heightFn, opts = {}) {
    const count = Math.max(30, Math.round((opts.count || 320) * (gfx.cfg.grassDensity * .6 + .4)));
    const rnd = G.rng(opts.seed || 811);
    const exclude = opts.exclude || (() => false);
    const geo = new THREE.DodecahedronGeometry(0.45, 0);
    const mat = new THREE.MeshStandardMaterial({ roughness: .9, metalness: .04 });
    const im = new THREE.InstancedMesh(geo, mat, count);
    im.name = opts.name || 'instanced-stones'; im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), e = new THREE.Euler(), col = new THREE.Color();
    let placed = 0, tries = 0;
    while (placed < count && tries < count * 5) {
      tries++;
      const x = lerp(bounds.x0, bounds.x1, rnd()), z = lerp(bounds.z0, bounds.z1, rnd());
      if (exclude(x, z)) continue;
      const y = heightFn(x, z);
      e.set(rnd() * .5, rnd() * PI * 2, rnd() * .5); q.setFromEuler(e);
      const sc = .5 + rnd() * 1.4;
      s.set(sc * (1 + rnd() * .4), sc * (.55 + rnd() * .4), sc);
      p.set(x, y - sc * .12, z);
      im.setMatrixAt(placed, m.compose(p, q, s));
      const shade = .28 + rnd() * .18;
      im.setColorAt(placed, col.setRGB(shade, shade * .98, shade * .94));
      placed++;
    }
    im.count = placed; im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    return im;
  }
};
if (gfx.cfg.mist && typeof THREE !== 'undefined' && THREE.ShaderChunk) shaders.installVolumetricFog();

/* =====================================================================
   6. PLANAR WATER REFLECTIONS + 3-LAYER ANIMATED NORMALS (G.water)
   ===================================================================== */
G.water = {
  create(opts = {}) {
    const w = opts.width || 4000, d = opts.depth || 2400;
    const y = opts.y ?? 0;
    const reflSize = gfx.cfg.reflSize;
    const usePlanar = reflSize > 0 && G.renderer;

    let rt = null, reflCam = null;
    if (usePlanar) {
      rt = new THREE.WebGLRenderTarget(reflSize, reflSize, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
      reflCam = new THREE.PerspectiveCamera();
    }

    const geo = new THREE.PlaneGeometry(w, d, 1, 1);
    geo.rotateX(-PI / 2);

    const uniforms = {
      uTime: G._uTime || (G._uTime = { value: 0 }),
      uRefl: { value: rt ? rt.texture : null },
      uHasRefl: { value: usePlanar ? 1.0 : 0.0 },
      uDeep: { value: new THREE.Color(opts.deep || '#0b1e28') },
      uShallow: { value: new THREE.Color(opts.shallow || '#1d4652') },
      uSkyTop: { value: new THREE.Color(opts.skyTop || '#1b3158') },
      uSkyHor: { value: new THREE.Color(opts.skyHor || '#e69b5a') },
      uSunDir: G._uSunDir || (G._uSunDir = { value: new THREE.Vector3(0.4, 1, 0.3).normalize() }),
      uSunCol: { value: new THREE.Color(opts.sunColor || '#ffd099') },
      uWaterY: { value: y },
      uShoreDist: { value: opts.shoreDist || 6.0 },
      uReflMatrix: { value: new THREE.Matrix4() }
    };

    const mat = new THREE.ShaderMaterial({
      uniforms, transparent: true,
      vertexShader: `
uniform mat4 uReflMatrix;
varying vec3 vWorld;
varying vec4 vReflUv;
void main(){
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  vReflUv = uReflMatrix * wp;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`,
      fragmentShader: `
uniform float uTime, uHasRefl, uWaterY, uShoreDist;
uniform sampler2D uRefl;
uniform vec3 uDeep, uShallow, uSkyTop, uSkyHor, uSunDir, uSunCol;
varying vec3 vWorld;
varying vec4 vReflUv;
${GLSL_NOISE}

vec3 waveNormal(vec2 p, float t){
  // Three moving wave layers in different directions
  vec2 d1 = p * 0.16 + vec2(t * 0.18, t * 0.11);
  vec2 d2 = p * 0.37 + vec2(-t * 0.24, t * 0.15);
  vec2 d3 = p * 0.92 + vec2(t * 0.12, -t * 0.31);
  float h0 = g_noise(d1) * 0.5 + g_noise(d2) * 0.32 + g_noise(d3) * 0.18;
  float hx = g_noise(d1 + vec2(0.08, 0.0)) * 0.5 + g_noise(d2 + vec2(0.08, 0.0)) * 0.32 + g_noise(d3 + vec2(0.08, 0.0)) * 0.18;
  float hz = g_noise(d1 + vec2(0.0, 0.08)) * 0.5 + g_noise(d2 + vec2(0.0, 0.08)) * 0.32 + g_noise(d3 + vec2(0.0, 0.08)) * 0.18;
  return normalize(vec3((h0 - hx) * 1.45, 1.0, (h0 - hz) * 1.45));
}

void main(){
  vec3 N = waveNormal(vWorld.xz, uTime);
  vec3 V = normalize(cameraPosition - vWorld);
  float NdotV = clamp(dot(N, V), 0.0, 1.0);
  // Schlick Fresnel: more reflective at shallow grazing angles, shows darker bottom straight down
  float fresnel = 0.03 + 0.97 * pow(1.0 - NdotV, 4.2);

  vec3 envRefl = mix(uSkyHor, uSkyTop, clamp(reflect(-V, N).y * 1.5, 0.0, 1.0));
  if (uHasRefl > 0.5 && vReflUv.w > 0.001) {
    vec2 ruv = vReflUv.xy / vReflUv.w * 0.5 + 0.5;
    ruv += N.xz * 0.035;
    ruv = clamp(ruv, 0.002, 0.998);
    vec3 planar = texture2D(uRefl, ruv).rgb;
    envRefl = mix(envRefl, planar, 0.86);
  }

  vec3 baseCol = mix(uDeep, uShallow, 0.25 * (1.0 - NdotV));
  vec3 H = normalize(normalize(uSunDir) + V);
  float spec = pow(max(dot(N, H), 0.0), 180.0) * 1.65;
  vec3 col = mix(baseCol, envRefl, fresnel) + uSunCol * spec;

  // Distance fog fade
  float dist = length(cameraPosition - vWorld);
  float fogF = 1.0 - exp(-pow(dist * 0.0012, 2.0));
  col = mix(col, uSkyHor, clamp(fogF, 0.0, 0.92));

  gl_FragColor = vec4(col, 0.94);
}`
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(opts.x || 0, y, opts.z || 0);
    mesh.name = opts.name || 'planar-water';

    const biasMat = new THREE.Matrix4().set(
      1, 0, 0, 0,
      0, 1, 0, 0,
      0, 0, 1, 0,
      0, 0, 0, 1
    );

    return {
      mesh,
      renderReflection(renderer, scene, mainCam) {
        if (!usePlanar || !rt || !mesh.visible) return;
        if (mainCam.position.y < y + 0.05) return;
        // Mirror camera across plane y = waterY
        const prevVis = mesh.visible;
        mesh.visible = false;

        reflCam.fov = mainCam.fov;
        reflCam.aspect = mainCam.aspect;
        reflCam.near = mainCam.near;
        reflCam.far = mainCam.far;
        reflCam.updateProjectionMatrix();

        reflCam.position.copy(mainCam.position);
        reflCam.position.y = 2 * y - mainCam.position.y;
        const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(mainCam.quaternion);
        fwd.y = -fwd.y;
        const look = reflCam.position.clone().add(fwd);
        reflCam.up.set(0, 1, 0);
        reflCam.lookAt(look);
        reflCam.updateMatrixWorld();

        uniforms.uReflMatrix.value.multiplyMatrices(reflCam.projectionMatrix, reflCam.matrixWorldInverse).multiply(biasMat);

        const prevRT = renderer.getRenderTarget();
        renderer.setRenderTarget(rt);
        renderer.clear();
        renderer.render(scene, reflCam);
        renderer.setRenderTarget(prevRT);
        mesh.visible = prevVis;
      },
      dispose() {
        geo.dispose(); mat.dispose();
        if (rt) rt.dispose();
      }
    };
  }
};

/* =====================================================================
   7. HAND-WRITTEN SELECTIVE BLOOM & POST CHAIN (G.post)
   ===================================================================== */
G.post = (() => {
  let rtScene = null, rtBright = null, rtBlurA = null, rtBlurB = null;
  let fsScene = null, fsCam = null, fsQuad = null;
  let matBright = null, matBlur = null, matComp = null;

  function ensure(renderer, w, h) {
    if (!rtScene) {
      const opt = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, type: THREE.HalfFloatType };
      rtScene = new THREE.WebGLRenderTarget(w, h, opt);
      const bw = Math.max(2, w >> 1), bh = Math.max(2, h >> 1);
      rtBright = new THREE.WebGLRenderTarget(bw, bh, opt);
      rtBlurA = new THREE.WebGLRenderTarget(bw, bh, opt);
      rtBlurB = new THREE.WebGLRenderTarget(bw, bh, opt);

      fsScene = new THREE.Scene();
      fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

      matBright = new THREE.ShaderMaterial({
        uniforms: { tIn: { value: null }, uThresh: { value: 0.92 } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }',
        fragmentShader: 'uniform sampler2D tIn; uniform float uThresh; varying vec2 vUv; void main(){ vec3 c=texture2D(tIn,vUv).rgb; float l=dot(c,vec3(0.2126,0.7152,0.0722)); float k=smoothstep(uThresh,uThresh+0.35,l); gl_FragColor=vec4(c*k,1.0); }'
      });

      matBlur = new THREE.ShaderMaterial({
        uniforms: { tIn: { value: null }, uDir: { value: new THREE.Vector2(1 / bw, 0) } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }',
        fragmentShader: 'uniform sampler2D tIn; uniform vec2 uDir; varying vec2 vUv; void main(){ vec3 s=texture2D(tIn,vUv).rgb*0.227; s+=texture2D(tIn,vUv+uDir*1.38).rgb*0.316; s+=texture2D(tIn,vUv-uDir*1.38).rgb*0.316; s+=texture2D(tIn,vUv+uDir*3.23).rgb*0.0705; s+=texture2D(tIn,vUv-uDir*3.23).rgb*0.0705; gl_FragColor=vec4(s,1.0); }'
      });

      matComp = new THREE.ShaderMaterial({
        uniforms: { tScene: { value: null }, tBloom: { value: null }, uBloomAmt: { value: 0.32 } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }',
        fragmentShader: `uniform sampler2D tScene, tBloom; uniform float uBloomAmt; varying vec2 vUv;
void main(){
  vec3 c = texture2D(tScene, vUv).rgb + texture2D(tBloom, vUv).rgb * uBloomAmt;
  // Subtle cinematic vignette (restrained)
  float d = length(vUv - 0.5);
  c *= 1.0 - smoothstep(0.45, 0.9, d) * 0.14;
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <encodings_fragment>
}`
      });

      fsQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), matBright);
      fsScene.add(fsQuad);
    } else if (rtScene.width !== w || rtScene.height !== h) {
      rtScene.setSize(w, h);
      const bw = Math.max(2, w >> 1), bh = Math.max(2, h >> 1);
      rtBright.setSize(bw, bh); rtBlurA.setSize(bw, bh); rtBlurB.setSize(bw, bh);
    }
  }

  return {
    render(renderer, scene, camera) {
      const sz = renderer.getDrawingBufferSize(new THREE.Vector2());
      ensure(renderer, Math.max(2, sz.x | 0), Math.max(2, sz.y | 0));

      renderer.setRenderTarget(rtScene);
      renderer.clear();
      renderer.render(scene, camera);

      // Selective bright pass
      fsQuad.material = matBright;
      matBright.uniforms.tIn.value = rtScene.texture;
      renderer.setRenderTarget(rtBright);
      renderer.render(fsScene, fsCam);

      // Separable blur
      const bw = rtBright.width, bh = rtBright.height;
      fsQuad.material = matBlur;
      matBlur.uniforms.tIn.value = rtBright.texture;
      matBlur.uniforms.uDir.value.set(1.5 / bw, 0);
      renderer.setRenderTarget(rtBlurA);
      renderer.render(fsScene, fsCam);

      matBlur.uniforms.tIn.value = rtBlurA.texture;
      matBlur.uniforms.uDir.value.set(0, 1.5 / bh);
      renderer.setRenderTarget(rtBlurB);
      renderer.render(fsScene, fsCam);

      // Composite to screen
      fsQuad.material = matComp;
      matComp.uniforms.tScene.value = rtScene.texture;
      matComp.uniforms.tBloom.value = rtBlurB.texture;
      renderer.setRenderTarget(null);
      renderer.render(fsScene, fsCam);
    },
    dispose() {
      [rtScene, rtBright, rtBlurA, rtBlurB].forEach(r => r && r.dispose());
      rtScene = rtBright = rtBlurA = rtBlurB = null;
    }
  };
})();
})();
