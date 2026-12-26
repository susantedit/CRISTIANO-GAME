/* The museum hall: charcoal walls, polished floor, lit plinths, framed photos.
   Light is baked into vertex colours, so the room costs almost nothing to draw.
   Also exports G.makeTrophy(kind, opts): lathe and tube trophies, impressions only. */
(() => {
'use strict';
const G = window.G = window.G || {};
G.worlds = G.worlds || {};
const PI = Math.PI, C = h => new THREE.Color(h), V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;

/* =====================================================================
   TROPHIES
   ===================================================================== */
const SILVER = '#dfe4e9', SHADE = '#aeb6be', GOLD = '#e9bd58', DEEP = '#7d5a1c';
let metalMat, stoneMat, glassMat;
const metal = () => metalMat || (metalMat = new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, metalness: 1, roughness: .17, envMap: G.env, envMapIntensity: 1.55, side: THREE.DoubleSide }));
const stoneM = () => stoneMat || (stoneMat = new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, metalness: 0, roughness: .32, envMap: G.env, envMapIntensity: .55 }));
const glass = () => glassMat || (glassMat = new THREE.MeshStandardMaterial({ color: '#dfeaf2', metalness: 0, roughness: .04, envMap: G.env, envMapIntensity: 1.1, transparent: true, opacity: .1, depthWrite: false }));

class Forge { // collects coloured geometry, then merges it to one mesh
  constructor() { this.list = []; }
  add(geo, col, m) {
    geo = geo.index ? geo.toNonIndexed() : geo; if (m) geo.applyMatrix4(m);
    const n = geo.attributes.position.count, a = new Float32Array(n * 3), c = C(col); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); this.list.push(geo); return this;
  }
  lathe(pts, col, seg = 40, y = 0) { return this.add(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(Math.max(0, p[0]), p[1] + y)), seg), col); }
  curve(pts, n, col, seg = 40, y = 0) { return this.lathe(new THREE.SplineCurve(pts.map(p => new THREE.Vector2(p[0], p[1]))).getPoints(n).map(p => [p.x, p.y]), col, seg, y); }
  tube(pts, r, col, n = 24, s = 8, flat = 1) { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), n, r, s); if (flat !== 1) g.scale(1, 1, flat); return this.add(g, col); }
  ring(r, y, t, col, seg = 40) { const g = new THREE.TorusGeometry(r, t, 6, seg); g.rotateX(PI / 2); g.translate(0, y, 0); return this.add(g, col); }
  box(w, h, d, x, y, z, col, rot = 0) { const g = new THREE.BoxGeometry(w, h, d); g.rotateY(rot); g.translate(x, y + h / 2, z); return this.add(g, col); }
  ball(r, x, y, z, col, a = 10, b = 7, sy = 1) { const g = new THREE.SphereGeometry(r, a, b); g.scale(1, sy, 1); g.translate(x, y, z); return this.add(g, col); }
  mesh(mat, name) { const m = new THREE.Mesh(G.mergeGeos(this.list), mat); m.name = name; m.castShadow = true; return m; }
}
const group = (...m) => { const g = new THREE.Group(); g.add(...m); return g; };

const TROPHY = {
  bigears() { // tall silver cup, two very big handles
    const f = new Forge();
    f.lathe([[0, 0], [.15, 0], [.155, .006], [.155, .02], [.148, .026]], SILVER, 48);
    f.curve([[.148, .026], [.112, .045], [.066, .085], [.047, .14], [.05, .185], [.078, .222]], 16, SILVER, 48);
    f.ring(.05, .172, .008, SHADE); f.ring(.079, .225, .006, SHADE);
    f.curve([[.078, .222], [.118, .262], [.16, .34], [.184, .44], [.189, .52], [.18, .6], [.168, .66], [.17, .705], [.183, .735]], 26, SILVER, 48);
    f.lathe([[.183, .735], [.187, .739], [.183, .742], [.177, .738]], SILVER, 48);
    f.curve([[.177, .738], [.162, .69], [.172, .6], [.176, .5], [.14, .36], [0, .29]], 14, SHADE, 48);
    f.ring(.1685, .665, .0035, SHADE, 48); f.ring(.187, .5, .0025, SHADE, 48);
    [-1, 1].forEach(s => { f.tube([[s * .163, .672, 0], [s * .215, .705, 0], [s * .29, .7, 0], [s * .335, .63, 0], [s * .325, .53, 0], [s * .272, .42, 0], [s * .195, .325, 0], [s * .1, .247, 0]], .0125, SILVER, 34, 8, 1.7); f.ball(.02, s * .166, .672, 0, SILVER, 10, 6); f.ball(.018, s * .108, .252, 0, SILVER, 10, 6); });
    return group(f.mesh(metal(), 'bigears'));
  },
  ballon() { // a golden ball with panel seams, on a gold collar and a rough stone
    const f = new Forge(), st = new Forge(), R = .115, cy = .272, r = G.rng(12);
    f.ball(R, 0, cy, 0, GOLD, 36, 24);
    const ico = new THREE.IcosahedronGeometry(1, 0).attributes.position, vs = []; for (let i = 0; i < ico.count; i++) { const v = V(ico.getX(i), ico.getY(i), ico.getZ(i)); if (!vs.some(u => u.distanceTo(v) < .01)) vs.push(v); }
    const near = (a, b) => a !== b && a.distanceTo(b) < 1.1, cut = (a, b) => a.clone().lerp(b, 1 / 3).normalize(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 1, 0);
    const seam = (a, b) => { const n = 3; for (let i = 0; i < n; i++) { const p = a.clone().lerp(b, i / n).normalize().multiplyScalar(R), e = a.clone().lerp(b, (i + 1) / n).normalize().multiplyScalar(R), d = e.clone().sub(p), l = d.length(); const g = new THREE.CylinderGeometry(.0012, .0012, l * 1.05, 4, 1, true); q.setFromUnitVectors(up, d.normalize()); M.compose(p.add(e).multiplyScalar(.5).add(V(0, cy, 0)), q, V(1, 1, 1)); f.add(g, DEEP, M); } };
    vs.forEach((v, i) => vs.forEach((u, j) => { if (!near(v, u)) return; if (i < j) seam(cut(v, u), cut(u, v)); vs.forEach((w, k) => { if (k > j && near(v, w) && near(u, w)) seam(cut(v, u), cut(v, w)); }); }));
    f.curve([[.08, .112], [.066, .124], [.05, .14], [.045, .155], [.054, .172]], 8, GOLD, 32); f.lathe([[.0, .118], [.088, .118], [.09, .112], [.088, .1]], GOLD, 32);
    f.box(.236, .012, .236, 0, 0, 0, GOLD);
    const g = new THREE.CylinderGeometry(.092, .112, .096, 13, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + .07 * Math.sin(a * 5 + y * 40) + .05 * Math.sin(a * 9 - y * 70); p.setXYZ(i, x * k, y, z * k); }
    g.translate(0, .06, 0); const ni = g.toNonIndexed(); ni.computeVertexNormals(); st.add(ni, '#5d5243'); // faceted
    for (let i = 0; i < 14; i++) { const a = r() * 6.28, y = .03 + r() * .07; f.ball(.006 + r() * .006, Math.cos(a) * .104, y, Math.sin(a) * .104, GOLD, 4, 3); }
    return group(f.mesh(metal(), 'ballon'), st.mesh(stoneM(), 'ballon-stone'));
  },
  euro() { // slender silver urn
    const f = new Forge();
    f.lathe([[0, 0], [.098, 0], [.1, .004], [.1, .03], [.094, .036]], SILVER, 44); f.curve([[.094, .036], [.074, .05], [.044, .078], [.034, .105], [.041, .13]], 12, SILVER, 44); f.ring(.036, .1, .006, SHADE);
    f.curve([[.041, .13], [.06, .165], [.092, .25], [.108, .345], [.103, .43], [.076, .5], [.061, .535], [.064, .565], [.085, .605]], 28, SILVER, 44);
    f.lathe([[.085, .605], [.088, .608], [.085, .611], [.08, .607]], SILVER, 44); f.curve([[.08, .607], [.057, .56], [.05, .52], [0, .49]], 8, SHADE, 44);
    f.ring(.0625, .53, .0045, SHADE, 44); f.ring(.1075, .36, .0022, SHADE, 44); f.ring(.1, .44, .0018, SHADE, 44);
    for (let i = 0; i < 20; i++) { const a = i / 20 * PI * 2; f.tube([[.047, .14], [.073, .2], [.0945, .26]].map(p => [Math.cos(a) * p[0], p[1], Math.sin(a) * p[0]]), .0028, SILVER, 4, 4); } // gadroons
    return group(f.mesh(metal(), 'euro'));
  },
  nations() { // tall silver column, twisting as it opens
    const f = new Forge(), H = .71, nu = 60, nv = 34, pos = [], idx = [], prof = new THREE.SplineCurve([[.082, 0], [.066, .12], [.054, .3], [.058, .46], [.078, .6], [.106, .71]].map(p => new THREE.Vector2(...p)));
    for (let j = 0; j <= nv; j++) { const p = prof.getPoint(j / nv), tw = p.y / H * 2.1; for (let i = 0; i <= nu; i++) { const a = i / nu * PI * 2, k = Math.pow(Math.abs(Math.cos((a - tw) * 2)), .7), r = p.x * (.8 + .24 * k); pos.push(Math.cos(a) * r, p.y + .028, Math.sin(a) * r); if (i < nu && j < nv) { const o = j * (nu + 1) + i; idx.push(o, o + nu + 1, o + 1, o + 1, o + nu + 1, o + nu + 2); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); f.add(g, SILVER);
    f.lathe([[0, 0], [.1, 0], [.104, .005], [.104, .024], [.098, .03], [0, .03]], SILVER, 40); f.curve([[.094, .735], [.07, .66], [0, .6]], 8, SHADE, 32); f.ring(.103, .014, .002, SHADE);
    return group(f.mesh(metal(), 'nations'));
  },
  league() { // silver cup, gold crown on the lid, green stone foot
    const f = new Forge(), s = new Forge();
    s.lathe([[0, 0], [.17, 0], [.172, .01], [.172, .1], [.165, .112], [0, .112]], '#1d4a37', 44); f.ring(.1725, .02, .005, GOLD, 44); f.lathe([[.1735, .045], [.1735, .08]], SILVER, 44);
    f.curve([[.135, .112], [.12, .135], [.072, .17], [.05, .22], [.056, .265], [.09, .3]], 14, SILVER, 44); f.ring(.052, .235, .009, GOLD);
    f.curve([[.09, .3], [.135, .345], [.165, .43], [.172, .52], [.16, .61], [.158, .66], [.172, .69]], 20, SILVER, 44); f.ring(.1725, .69, .005, GOLD, 44); f.ring(.171, .5, .003, GOLD, 44);
    f.curve([[.168, .692], [.15, .722], [.1, .752], [.05, .768], [.045, .79]], 12, SILVER, 44);
    f.lathe([[.052, .79], [.058, .8], [.056, .818], [.06, .835]], GOLD, 32); // the crown
    for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2, x = Math.cos(a) * .061, z = Math.sin(a) * .061, g = new THREE.ConeGeometry(.013, .042, 4); g.translate(x, .855, z); f.add(g, GOLD); f.ball(.0068, x, .88, z, GOLD, 8, 5); }
    f.curve([[.056, .83], [.04, .86], [0, .868]], 6, '#8c1626', 24); f.ball(.012, 0, .878, 0, GOLD);
    [-1, 1].forEach(k => { f.tube([[k * .16, .64, 0], [k * .225, .672, 0], [k * .268, .62, 0], [k * .25, .52, 0], [k * .205, .43, 0], [k * .145, .375, 0]], .013, SILVER, 24, 8); f.ball(.021, k * .262, .652, 0, GOLD, 10, 7); f.ball(.017, k * .15, .378, 0, GOLD, 10, 6); });
    return group(f.mesh(metal(), 'league'), s.mesh(stoneM(), 'league-foot'));
  },
  cup() { // classic two-handled cup with a lid on a black foot
    const f = new Forge(), s = new Forge();
    s.lathe([[0, 0], [.125, 0], [.127, .008], [.122, .085], [.112, .095], [0, .095]], '#17130f', 40); f.lathe([[.1262, .03], [.1246, .065]], SILVER, 40);
    f.curve([[.095, .095], [.085, .108], [.045, .135], [.032, .175], [.04, .205], [.07, .225]], 14, SILVER, 44); f.ring(.034, .172, .008, SHADE);
    f.curve([[.07, .225], [.112, .262], [.135, .33], [.136, .4], [.124, .445], [.132, .475]], 18, SILVER, 44); f.ring(.133, .476, .0045, SILVER, 44); f.ring(.137, .37, .0028, SHADE, 44);
    f.curve([[.129, .478], [.112, .505], [.07, .53], [.03, .543], [.018, .56], [.024, .578], [.012, .6], [0, .615]], 18, SILVER, 40);
    for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2; f.tube([[.078, .232], [.112, .265], [.131, .315]].map(p => [Math.cos(a) * p[0], p[1], Math.sin(a) * p[0]]), .0045, SILVER, 4, 4); }
    [-1, 1].forEach(k => f.tube([[k * .126, .45, 0], [k * .165, .485, 0], [k * .205, .46, 0], [k * .2, .385, 0], [k * .165, .32, 0], [k * .16, .27, 0], [k * .115, .275, 0]], .0095, SILVER, 28, 8));
    return group(f.mesh(metal(), 'cup'), s.mesh(stoneM(), 'cup-foot'));
  },
  boot() { // a golden football boot on a stone block
    const f = new Forge(), s = new Forge(), top = .11;
    s.box(.36, .1, .16, 0, 0, 0, '#1a1c20'); f.box(.366, .008, .166, 0, .1, 0, GOLD); f.box(.12, .034, .002, 0, .034, .0815, GOLD);
    // rings along a bent spine, toe to collar: [x, y, half width, half height, tilt]
    const S = [[-.136, .036, .004, .005, 0], [-.132, .037, .02, .016, 0], [-.12, .039, .031, .022, 0], [-.1, .042, .038, .026, 0], [-.07, .047, .042, .031, .05], [-.035, .054, .04, .037, .12], [.0, .064, .035, .045, .22], [.035, .074, .032, .054, .42], [.064, .082, .032, .058, .75], [.078, .1, .032, .052, 1.15], [.08, .122, .032, .046, 1.45], [.08, .14, .034, .046, 1.57]], N = 18, pos = [], uv = [], idx = [];
    S.forEach((r, j) => { for (let i = 0; i <= N; i++) { const a = i / N * PI * 2, w = Math.cos(a) * r[2], h = Math.sin(a) * r[3]; const x = r[0] - Math.sin(r[4]) * h, y = Math.max(.017, r[1] + Math.cos(r[4]) * h); pos.push(x, y + top, w * (Math.sin(a) < 0 ? .9 : 1)); uv.push(i / N, j / S.length); if (i < N && j < S.length - 1) { const o = j * (N + 1) + i; idx.push(o, o + 1, o + N + 1, o + 1, o + N + 2, o + N + 1); } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); f.add(g, GOLD);
    const col = new THREE.TorusGeometry(.04, .005, 6, 28); col.rotateX(PI / 2); col.scale(1.14, 1, .84); col.translate(.08, .14 + top, 0); f.add(col, '#c8963a');
    const inn = new THREE.CircleGeometry(.04, 24); inn.rotateX(-PI / 2); inn.scale(1.1, 1, .8); inn.translate(.08, .128 + top, 0); f.add(inn, '#4a3410');
    const sole = new THREE.CapsuleGeometry(.036, .19, 4, 14); sole.rotateZ(PI / 2); sole.scale(1, .16, 1); sole.translate(-.012, .017 + top, 0); f.add(sole, '#b98a34');
    for (let i = 0; i < 6; i++) { const x = -.052 + i * .015, y = .0835 + i * .0052 + (i > 3 ? (i - 3) * .003 : 0); f.tube([[x, y - .008 + top, -.024], [x + .003, y + .0035 + top, 0], [x, y - .008 + top, .024]], .0022, '#fff0c0', 6, 5); }
    [[-.1, -.022], [-.1, .022], [-.062, -.027], [-.062, .027], [.05, -.02], [.05, .02], [.09, -.018], [.09, .018]].forEach(([x, z]) => { const c = new THREE.CylinderGeometry(.007, .005, .016, 8); c.translate(x, top + .006, z); f.add(c, '#b98a34'); });
    [-1, 1].forEach(q => f.tube([[-.02, .036 + top, q * .0405], [.02, .062 + top, q * .0375], [.05, .1 + top, q * .0335]], .0028, '#fff0c0', 8, 5)); // plain side stripe
    return group(f.mesh(metal(), 'boot'), s.mesh(stoneM(), 'boot-block'));
  },
  shirt(o) { // a number 7 shirt in a glass case; the number side faces +Z
    const kit = Object.assign({ shirt: '#c8102e', shirt2: '#ffffff', trim: '#ffffff', pattern: 'plain', number: '7' }, o && o.kit), pos = [], uv = [], idx = [];
    const tex = G.canvasTex(1024, 512, (g, W, H) => { // left half: the back, right half: the front
      const half = front => {
        const ox = front ? 512 : 0; g.save(); g.translate(ox, 0); g.fillStyle = kit.shirt; g.fillRect(0, 0, 512, 512); g.fillStyle = kit.shirt2;
        if (kit.pattern === 'stripes') for (let i = 0; i < 6; i++) g.fillRect(22 + i * 85, 0, 43, 512); else if (kit.pattern === 'hoops') for (let i = 0; i < 5; i++) g.fillRect(0, 40 + i * 104, 512, 52); else if (kit.pattern === 'halves') g.fillRect(256, 0, 256, 512);
        const r = G.rng(front ? 6 : 7); for (let i = 0; i < 26; i++) { const x = r() * 512, w = 12 + r() * 46, c = g.createLinearGradient(x - w, 0, x + w, 0), k = r() < .55 ? '0,0,0' : '255,255,255', a = .05 + r() * .1; c.addColorStop(0, `rgba(${k},0)`); c.addColorStop(.5, `rgba(${k},${a})`); c.addColorStop(1, `rgba(${k},0)`); g.fillStyle = c; g.fillRect(x - w, r() * 200, w * 2, 160 + r() * 300); }
        const num = kit.number || '7', big = !front, x = big ? 256 : 256, y = big ? 262 : 190, s = big ? 270 : 92; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${s}px "Barlow Condensed", Impact, sans-serif`;
        const lum = C(kit.shirt), dark = lum.r * .3 + lum.g * .6 + lum.b * .1 > .35; g.lineJoin = 'round'; g.lineWidth = big ? 14 : 7;
        if (kit.pattern === 'stripes' || kit.pattern === 'hoops' || kit.pattern === 'halves') { g.fillStyle = dark ? '#111114' : kit.shirt; g.fillRect(x - s * .3, y - s * .46, s * .6, s * .92); g.fillStyle = kit.numberColor || (dark ? '#ffffff' : kit.shirt2); }
        else { g.strokeStyle = 'rgba(0,0,0,.25)'; g.strokeText(num, x, y); g.fillStyle = kit.numberColor || (kit.trim && kit.trim !== kit.shirt ? kit.trim : dark ? '#15161a' : '#ffffff'); }
        g.fillText(num, x, y + s * .04);
        g.fillStyle = kit.trim; g.fillRect(0, 494, 512, 10); g.restore();
      }; half(false); half(true);
    });
    const NX = 16, NY = 18, W = y => .255 + .02 * Math.cos(y * 7) - .012 * (y > .5 ? 1 : 0), H = .72; // body panels
    const sheet = side => { const b = pos.length / 3; for (let j = 0; j <= NY; j++) { const v = j / NY, y = v * H, sh = clamp((v - .86) / .14, 0, 1), w = lerp(W(y), .215, sh); for (let i = 0; i <= NX; i++) { const u = i / NX * 2 - 1, slope = sh * (Math.abs(u) > .34 ? (Math.abs(u) - .34) * .1 : side > 0 ? 0 : -.075 * (1 - (u / .34) ** 2)), bulge = .075 * Math.sqrt(Math.max(0, 1 - u * u)) * (1 - .65 * sh) + .008 * Math.sin(u * 9 + y * 6) * (1 - Math.abs(u)); const x = u * w * side; pos.push(x, y - slope, bulge * side); uv.push((side > 0 ? 0 : .5) + (u * .5 + .5) * .5, .03 + v * .95); if (i < NX && j < NY) { const o = b + j * (NX + 1) + i; idx.push(o, o + 1, o + NX + 1, o + 1, o + NX + 2, o + NX + 1); } } } };
    sheet(1); sheet(-1);
    [-1, 1].forEach(s => { const b = pos.length / 3, N = 12, K = 5; for (let j = 0; j <= K; j++) { const t = j / K, cx = s * lerp(.2, .385, t), cy = lerp(.615, .47, t), r = lerp(.092, .078, t), dx = .62, dy = .785; for (let i = 0; i <= N; i++) { const a = i / N * PI * 2, h = Math.cos(a) * r; pos.push(cx + s * dx * h * .9, cy + dy * h, Math.sin(a) * .048 * (1 + .08 * Math.sin(a * 3 + j))); uv.push(s > 0 ? .5 - .06 * (1 - t) - .01 : .01 + .06 * (1 - t), t > .85 ? .035 : .3 + .3 * i / N); if (i < N && j < K) { const o = b + j * (N + 1) + i, q = [o, o + N + 1, o + 1, o + 1, o + N + 1, o + N + 2]; idx.push(...(s > 0 ? q : q.reverse())); } } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); g.translate(0, .2, 0);
    const cloth = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: .3 })); cloth.name = 'shirt'; cloth.castShadow = true;
    const f = new Forge(), w = .5, h = 1.06, d = .19; // case frame, hanger
    f.tube([[-.2, .895, 0], [0, .935, 0], [.2, .895, 0]], .008, SHADE, 10, 6); f.tube([[0, .935, 0], [0, 1.04, 0]], .004, SHADE, 2, 6);
    f.box(w * 2 + .03, .03, d * 2 + .03, 0, 0, 0, '#2a2723'); f.box(w * 2 + .02, .014, d * 2 + .02, 0, h, 0, GOLD); f.box(w * 2 + .034, .006, d * 2 + .034, 0, .03, 0, GOLD);
    [-1, 1].forEach(a => [-1, 1].forEach(b => f.box(.01, h - .03, .01, a * w, .03, b * d, GOLD)));
    const gg = new THREE.BoxGeometry(w * 2, h - .04, d * 2); gg.translate(0, h / 2 + .01, 0); const gl = new THREE.Mesh(gg, glass()); gl.name = 'glass'; gl.renderOrder = 3;
    const out = group(cloth, f.mesh(metal(), 'case'), gl); return out;
  },
  medal(o) { // a championship medal on a ribbon stand
    const f = new Forge(), s = new Forge(), col = (o && o.silver) ? SILVER : GOLD, rib = (o && o.ribbon) || '#a81420';
    s.box(.24, .06, .16, 0, 0, 0, '#1a1c20');
    f.box(.246, .007, .166, 0, .06, 0, GOLD);
    f.tube([[-.045, .067, -.01], [-.022, .38, 0], [.022, .38, 0], [.045, .067, -.01]], .012, rib, 16, 6, .35);
    const disc = new THREE.CylinderGeometry(.11, .11, .016, 36); disc.rotateX(PI / 2); disc.translate(0, .24, .015); f.add(disc, col);
    const rim = new THREE.TorusGeometry(.11, .009, 8, 36); rim.translate(0, .24, .015); f.add(rim, col);
    const star = new THREE.CylinderGeometry(.045, .045, .02, 5); star.rotateX(PI / 2); star.translate(0, .24, .016); f.add(star, SHADE);
    return group(f.mesh(metal(), 'medal'), s.mesh(stoneM(), 'medal-base'));
  },
  goldball() { // golden football sculpture on a dark marble pedestal
    const f = new Forge(), s = new Forge();
    s.box(.28, .08, .28, 0, 0, 0, '#16171a');
    f.box(.286, .008, .286, 0, .08, 0, GOLD);
    f.lathe([[0, .088], [.08, .088], [.05, .13], [.065, .16]], GOLD, 24);
    f.ball(.12, 0, .28, 0, GOLD, 24, 16);
    return group(f.mesh(metal(), 'goldball'), s.mesh(stoneM(), 'goldball-base'));
  },
  statue() { // golden Ronaldo celebration statue
    const f = new Forge(), s = new Forge();
    s.box(.64, .16, .64, 0, 0, 0, '#151619');
    f.box(.65, .014, .65, 0, .16, 0, GOLD);
    // legs in wide stance
    f.tube([[-.14, .18, .02], [-.1, .56, 0], [-.06, .92, 0]], .065, GOLD, 8, 8);
    f.tube([[.14, .18, -.02], [.1, .56, 0], [.06, .92, 0]], .065, GOLD, 8, 8);
    // torso + shoulders
    f.lathe([[0, .9], [.13, .92], [.17, 1.25], [.19, 1.42], [.08, 1.48], [0, 1.48]], GOLD, 16);
    // head
    f.ball(.105, 0, 1.62, .01, GOLD, 16, 12);
    // arms swept back in signature pose
    [-1, 1].forEach(q => f.tube([[q * .18, 1.38, 0], [q * .32, 1.22, -.12], [q * .44, 1.02, -.24]], .042, GOLD, 8, 6));
    return group(f.mesh(metal(), 'statue'), s.mesh(stoneM(), 'statue-base'));
  }
};
G.makeTrophy = (kind, opts) => { const g = (TROPHY[kind] || TROPHY.cup)(opts); g.name = 'trophy-' + kind; g.userData.kind = kind; return g; };

/* =====================================================================
   THE HALL
   ===================================================================== */
const THEMES = {
  united: { accent: '#d0142c', soft: '#ff5a4a', wall: '#2b2c30', floor: '#24252a', layout: 'pairs' },
  madrid: { accent: '#e8c66a', soft: '#fff1cf', wall: '#2c2e36', floor: '#25272e', layout: 'stagger' },
  goat: { accent: '#c9963c', soft: '#ffc46a', wall: '#262421', floor: '#201e1c', layout: 'wave' }
};
const SCALE = { bigears: 1.3, ballon: 1.75, euro: 1.45, nations: 1.3, league: 1.12, cup: 1.35, boot: 1.9, shirt: 1.12, medal: 1.55, goldball: 1.6, statue: 1.18 };

G.worlds.gallery = (opts = {}) => {
  const T = THEMES[opts.theme] || THEMES.goat, theme = THEMES[opts.theme] ? opts.theme : 'goat', list = (opts.exhibits || []).slice(), low = G.quality === 'low';
  const things = list.filter(e => e.kind !== 'photo' && e.kind !== 'screen'), walls = list.filter(e => e.kind === 'photo' || e.kind === 'screen');
  const root = new THREE.Group(); root.name = 'gallery-' + theme;
  const W = theme === 'goat' ? 9.0 : 7, H = theme === 'goat' ? 5.6 : 5.2, FIRST = 10.2; // half width, height, first exhibit from entrance
  const mirrors = [], colliders = [], exhibits = {}, anchors = {}, tex = [], own = [], vids = [], add = m => { root.add(m); return m; };

  /* ---------- layout ---------- */
  const star = T.layout === 'wave' && things.length > 2 ? things[things.length - 1] : null, line = star ? things.slice(0, -1) : things, n = line.length;
  const step = T.layout === 'stagger' ? 2.9 : 4.2, rows = T.layout === 'stagger' ? n : Math.ceil(n / 2);
  const rightFixed = walls.filter(e => e.wall === 'right');
  const leftFixed = walls.filter(e => e.wall === 'left');
  const flexWalls = walls.filter(e => e.wall !== 'right' && e.wall !== 'left');
  const leftList = [...leftFixed], rightList = [...rightFixed];
  flexWalls.forEach(e => { (leftList.length <= rightList.length ? leftList : rightList).push(e); });
  const maxSide = Math.max(leftList.length, rightList.length, 1);
  const L = Math.max(32, FIRST + Math.max(rows, 1) * step + (star ? 8.5 : 4.5), FIRST + maxSide * 3.8 + 4), Z0 = L / 2; // entrance wall at +Z0, exit wall at -Z0
  const spare = L - FIRST - (star ? 8.5 : 4.5), dz = rows > 1 ? Math.min(step * 1.35, spare / rows) : step;
  const spots = []; // {x, z, fx, fz} exhibits with their front direction
  line.forEach((e, i) => {
    let x, z;
    if (T.layout === 'stagger') { x = i % 2 ? 3.1 : -3.1; z = Z0 - FIRST - i * dz; }
    else { const r = i >> 1, s = i % 2 ? 1 : -1; x = s * (T.layout === 'wave' ? (r % 2 ? 3.2 : 4.2) : 3.4); z = Z0 - FIRST - r * dz; if (i === n - 1 && n % 2) x = T.layout === 'wave' || n === 1 ? s * 3.4 : x; }
    const l = Math.hypot(.78, .62); spots.push({ e, x, z, fx: -Math.sign(x) * .78 / l, fz: .62 / l });
  });
  if (star) spots.push({ e: star, x: 0, z: -Z0 + 5.4, fx: 0, fz: 1, star: true });
  // Entrance statues + golden footballs on the GOAT Hall of Fame
  if (theme === 'goat') {
    spots.push({ e: { id: 'statue-l', kind: 'statue', label: 'Cristiano Ronaldo' }, x: -4.8, z: Z0 - 5.2, fx: .6, fz: .8 });
    spots.push({ e: { id: 'statue-r', kind: 'statue', label: 'The Legacy' }, x: 4.8, z: Z0 - 5.2, fx: -.6, fz: .8 });
  }
  const gap = Math.min(5.2, (L - FIRST - 3.5) / maxSide);
  const pics = [
    ...leftList.map((e, r) => ({ e, s: -1, z: Z0 - FIRST + 1.4 - r * gap - (theme === 'madrid' ? gap * .15 : 0) })),
    ...rightList.map((e, r) => ({ e, s: 1, z: Z0 - FIRST + 1.4 - r * gap - (theme === 'madrid' ? gap * .15 : 0) }))
  ];

  /* ---------- baked light ---------- */
  const amb = .46, soft = C(T.soft), warm = C('#ffe9c8');
  const L0 = new THREE.Color(), accC = new THREE.Color(), accent = C(T.accent);
  const lightAt = (x, y, z, nx, ny, nz) => { // rough pools and wall washes, linear
    let k = amb + (ny > .5 ? .02 : 0), a = 0;
    if (ny > .5 && y < .1) for (const s of spots) { const q = (x - s.x - s.fx * .25) ** 2 + (z - s.z - s.fz * .25) ** 2; k += (s.star ? 1.5 : 1.05) * Math.exp(-q / (s.star ? 3.4 : 1.7)); }
    if (Math.abs(nx) > .5) {
      for (const p of pics) if (p.s * nx < 0) { const d = Math.abs(z - p.z), cone = .55 + (H - y) * .42; k += 1.35 * Math.exp(-((d / cone) ** 2) * 1.6) * Math.exp(-((y - 2.5) ** 2) / 5); }
      if (y > H - 1.1) a = (y - H + 1.1) * .5; if (y < .5) a = (.5 - y) * .9;
      k += .1 * Math.exp(-((y - 3.4) ** 2) / 3);
    }
    if (Math.abs(nz) > .5) { k += .5 * Math.exp(-(x * x) / 9) * Math.exp(-((y - 2.4) ** 2) / 5); if (y < .5) a = (.5 - y) * .9; }
    if (ny < -.5) k = .1;
    return L0.copy(warm).multiplyScalar(k * 3.4).add(accC.setScalar(0).add(accent).multiplyScalar(a * 6));
  };
  const P = { p: [], n: [], u: [], c: [] }, F = { p: [], n: [], u: [], c: [] };
  const vtx = (B, p, m, uv, c) => { B.p.push(p[0], p[1], p[2]); B.n.push(m[0], m[1], m[2]); B.u.push(uv[0], uv[1]); B.c.push(c.r, c.g, c.b); };
  const quad = (B, a, b, c, d, cols, uv = [0, 0, 1, 1]) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; let m = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; const l = Math.hypot(...m) || 1; m = m.map(v => v / l); const k = Array.isArray(cols) ? cols : [cols, cols, cols, cols], q = [[a, [uv[0], uv[1]]], [b, [uv[2], uv[1]]], [c, [uv[2], uv[3]]], [d, [uv[0], uv[3]]]]; for (const i of [0, 1, 2, 0, 2, 3]) vtx(B, q[i][0], m, q[i][1], k[i]); };
  // a baked plane: origin + u * nu cells + v * nv cells
  const sheet = (B, o, u, v, nu, nv, base, us, vs) => { const col = C(base), at = (i, j) => [o[0] + u[0] * i / nu + v[0] * j / nv, o[1] + u[1] * i / nu + v[1] * j / nv, o[2] + u[2] * i / nu + v[2] * j / nv]; const m = V(...u).cross(V(...v)).normalize(), sh = p => lightAt(p[0], p[1], p[2], m.x, m.y, m.z).clone().multiply(col); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1); quad(B, a, b, c, d, [sh(a), sh(b), sh(c), sh(d)], [i / nu * us, j / nv * vs, (i + 1) / nu * us, (j + 1) / nv * vs]); } };
  const box = (x, y, z, sx, sy, sz, base, rot, lit) => { // lit(ny, y) -> brightness
    const co = Math.cos(rot), si = Math.sin(rot), Q = (a, b, c) => [x + a * co * sx / 2 + c * si * sz / 2, y + b * sy, z - a * si * sx / 2 + c * co * sz / 2], c = C(base);
    const f = (a, b, e, d, k0, k1) => quad(P, Q(...a), Q(...b), Q(...e), Q(...d), [c.clone().multiplyScalar(k0), c.clone().multiplyScalar(k0), c.clone().multiplyScalar(k1), c.clone().multiplyScalar(k1)]);
    const g = lit || (() => .6);
    f([-1, 0, 1], [1, 0, 1], [1, 1, 1], [-1, 1, 1], g('f', 0), g('f', 1)); f([1, 0, -1], [-1, 0, -1], [-1, 1, -1], [1, 1, -1], g('b', 0), g('b', 1));
    f([1, 0, 1], [1, 0, -1], [1, 1, -1], [1, 1, 1], g('s', 0), g('s', 1)); f([-1, 0, -1], [-1, 0, 1], [-1, 1, 1], [-1, 1, -1], g('s', 0), g('s', 1));
    f([-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1], g('t', 1), g('t', 1)); f([-1, 0, -1], [1, 0, -1], [1, 0, 1], [-1, 0, 1], g('u', 0), g('u', 0));
  };
  const nz = Math.round(L / .6), nh = 9;
  sheet(P, [-W, 0, Z0], [0, 0, -L], [0, H, 0], nz, nh, T.wall, L / 3, 1); sheet(P, [W, 0, -Z0], [0, 0, L], [0, H, 0], nz, nh, T.wall, L / 3, 1);
  sheet(P, [-W, 0, -Z0], [2 * W, 0, 0], [0, H, 0], 18, nh, T.wall, W / 1.5, 1); sheet(P, [W, 0, Z0], [-2 * W, 0, 0], [0, H, 0], 18, nh, T.wall, W / 1.5, 1);
  sheet(P, [-W, H, -Z0], [2 * W, 0, 0], [0, 0, L], 2, 6, '#1b1c1f', 1, 1);
  sheet(F, [-W, 0, Z0], [2 * W, 0, 0], [0, 0, -L], 28, Math.round(L / .5), T.floor, W * 2 / 2.4, L / 2.4);
  const acc = C(T.accent), gold = C('#e6b95c');
  // accent light lines: skirting and ceiling cove
  [-1, 1].forEach(s => { const x = s * (W - .02), q = (y0, y1, c) => { const a = [x, y0, s < 0 ? Z0 : -Z0], b = [x, y0, s < 0 ? -Z0 : Z0]; quad(P, a, b, [b[0], y1, b[2]], [a[0], y1, a[2]], c); }; q(.05, .085, acc.clone().multiplyScalar(1.2)); q(H - .1, H - .05, soft.clone().multiplyScalar(.9)); });
  for (let z = Z0 - 3; z > -Z0 + 2; z -= 3.75) box(0, H - .28, z, 2 * W, .28, .22, '#2c2d32', 0, f => f === 'u' ? .7 : 1.1); // ceiling fins
  [-2.2, 2.2].forEach(x => box(x, H - .36, 0, .07, .05, L - .4, '#4a4c52', 0));

  /* ---------- plinths, spots, cones ---------- */
  const cones = { p: [], n: [], u: [] }, streak = [];
  const cone = (ax, ay, az, bx, by, bz, r0, r1, power) => { const d = V(bx - ax, by - ay, bz - az).normalize(), u = V(0, 0, 1).cross(d).normalize(), v = d.clone().cross(u), N = 20; for (let i = 0; i < N; i++) { const pt = (q, e) => { const a = q / N * PI * 2, x = Math.cos(a), y = Math.sin(a), r = e ? r1 : r0, o = e ? [bx, by, bz] : [ax, ay, az]; return { p: [o[0] + (u.x * x + v.x * y) * r, o[1] + (u.y * x + v.y * y) * r, o[2] + (u.z * x + v.z * y) * r], n: [u.x * x + v.x * y, u.y * x + v.y * y, u.z * x + v.z * y], u: [power, e] }; }; const A = pt(i, 0), B = pt(i + 1, 0), D = pt(i + 1, 1), E = pt(i, 1); for (const q of [A, B, D, A, D, E]) { cones.p.push(...q.p); cones.n.push(...q.n); cones.u.push(...q.u); } } };
  const lamp = (x, y, z, tx, ty, tz) => { const d = V(tx - x, ty - y, tz - z).normalize(), a = Math.atan2(d.x, d.z), c = d.clone().multiplyScalar(.2); box(x, y, z, .13, .2, .13, '#3a3c41', a, () => .7); box(x + c.x * .3, y - .03, z + c.z * .3, .1, .03, .1, '#fff2d8', a, () => 2.4); };
  const labels = []; // {text, m: Matrix4, w}
  const glassGeos = [];
  spots.forEach(s => {
    const shirt = s.e.kind === 'shirt', yaw = Math.atan2(s.fx, s.fz), ph = shirt ? .62 : s.star ? 1.2 : 1.05, pw = shirt ? 1.24 : s.star ? 1.0 : .82, pd = shirt ? .62 : pw;
    const lit = (f, t) => f === 't' ? 4 : f === 'f' ? .8 + 1.3 * t : f === 's' ? .5 + .7 * t : .35;
    box(s.x, .06, s.z, pw, ph - .06, pd, '#3b3c42', yaw, lit); box(s.x, 0, s.z, pw - .12, .06, pd - .12, '#0c0c0e', yaw, () => .5);
    const e = .012, g = t => () => t; // thin gold lines round the top and the foot
    const rim = (y, hh, b) => { const co = Math.cos(yaw), si = Math.sin(yaw), at = (lx, lz) => [s.x + lx * co + lz * si, s.z - lx * si + lz * co]; [[0, pd / 2, pw + .012, e], [0, -pd / 2, pw + .012, e], [pw / 2, 0, e, pd + .012], [-pw / 2, 0, e, pd + .012]].forEach(q => { const p = at(q[0], q[1]); box(p[0], y, p[1], q[2], hh, q[3], '#e6b95c', yaw, g(b)); }); };
    rim(ph - .016, .018, 1.5); rim(.06, .01, .9);
    if (s.star) for (let i = 0; i < 48; i++) { const a = i / 48 * PI * 2, b = (i + 1) / 48 * PI * 2, q = (t, r) => [s.x + Math.cos(t) * r, .006, s.z + Math.sin(t) * r]; quad(F, q(b, 1.5), q(a, 1.5), q(a, 1.54), q(b, 1.54), gold.clone().multiplyScalar(1.1)); }
    const o = G.makeTrophy(s.e.kind, s.e), k = SCALE[s.e.kind] || 1.2, holder = new THREE.Group(); // holder keeps the pose; the exhibit itself is free to turn
    o.children.forEach(m => { if (m.material.map) tex.push(m.material.map); }); holder.position.set(s.x, ph + .002, s.z); holder.rotation.y = yaw; o.scale.setScalar(k); holder.add(o); add(holder); exhibits[s.e.id] = o; o.userData.id = s.e.id;
    // Glass display enclosure on major trophies in Hall of Fame (batched into 1 draw call)
    if (theme === 'goat' && !shirt && s.e.kind !== 'statue' && !low) {
      const gh = 1.05, gg = new THREE.BoxGeometry(pw * .86, gh, pd * .86);
      gg.rotateY(yaw); gg.translate(s.x, ph + gh / 2, s.z);
      glassGeos.push(gg);
    }
    colliders.push({ type: 'box', x: s.x, z: s.z, hx: pw / 2, hz: pd / 2, rot: yaw, h: ph + .35, noCam: true });
    const rch = (shirt ? pd : pw) / 2 + 1.15, ax = s.x + s.fx * rch, az = s.z + s.fz * rch; anchors[s.e.id] = { x: ax, y: 0, z: az, yaw };
    const lx = s.x + s.fx * 1.5, lz = s.z + s.fz * 1.5; lamp(lx, H - .56, lz, s.x, ph + .3, s.z); cone(lx, H - .56, lz, s.x, ph + .02, s.z, .07, shirt ? .72 : .52, s.star ? 1.4 : 1); if (s.star) { lamp(-1.8, H - .56, s.z, 0, ph, s.z); lamp(1.8, H - .56, s.z, 0, ph, s.z); cone(-1.8, H - .56, s.z, 0, ph, s.z, .06, .5, .8); cone(1.8, H - .56, s.z, 0, ph, s.z, .06, .5, .8); }
    const m = new THREE.Matrix4().makeRotationY(yaw); m.setPosition(s.x + s.fx * (pd / 2 + .008), shirt ? .36 : ph - .3, s.z + s.fz * (pd / 2 + .008)); labels.push({ text: s.e.label || '', m, w: shirt ? .84 : pw * .82 });
    streak.push([ax - s.fx * .35, az - s.fz * .35]);
  });
  if (glassGeos.length) {
    const gm = new THREE.Mesh(G.mergeGeos(glassGeos), glass());
    gm.name = 'case-glass'; gm.renderOrder = 3; add(gm);
  }

  /* ---------- framed photos & interactive match/rivalry screens ---------- */
  const PW = 2.6, PH = 1.68, py = 1.8, blank = G.canvasTex(64, 44, (g, w, h) => { g.fillStyle = '#26282d'; g.fillRect(0, 0, w, h); }); tex.push(blank);
  let alive = true;
  pics.forEach(p => {
    const isScr = p.e.kind === 'screen', pw2 = isScr ? 2.8 : PW, ph2 = isScr ? 1.65 : PH;
    const yaw = p.s > 0 ? -PI / 2 : PI / 2, fr = (y, dz2, sy, sz, sx, c, b) => box(p.s * (W - sx / 2), y, p.z + dz2, sx, sy, sz, c, 0, () => b);
    if (!isScr) fr(py - ph2 / 2 - .13, 0, ph2 + .26, pw2 + .26, .035, '#e9e5da', .8); // mount
    fr(py - ph2 / 2 - .17, 0, .045, pw2 + .34, .075, isScr ? '#c9a24e' : '#141416', 1.6);
    fr(py + ph2 / 2 + .125, 0, .045, pw2 + .34, .075, isScr ? '#c9a24e' : '#141416', 1.6);
    [-1, 1].forEach(q => fr(py - ph2 / 2 - .17, q * (pw2 / 2 + .15), ph2 + .34, .045, .075, isScr ? '#c9a24e' : '#141416', 1.6));
    fr(py + ph2 / 2 + .17, 0, .006, pw2 + .34, .08, '#e6b95c', 1.3);
    { const X = p.s * (W - .04), a = p.z + p.s * pw2 / 2, b = p.z - p.s * pw2 / 2, y0 = py - ph2 / 2, y1 = py + ph2 / 2; quad(P, [X, y0, b], [X, y0, a], [X, y1, a], [X, y1, b], C('#3a3b40')); }
    let initMap = blank;
    if (isScr) {
      initMap = G.canvasTex(512, 300, (g, w, h) => {
        g.fillStyle = '#0e1014'; g.fillRect(0, 0, w, h);
        g.strokeStyle = '#c9a24e'; g.lineWidth = 4; g.strokeRect(10, 10, w - 20, h - 20);
        g.fillStyle = '#c9a24e'; g.font = '700 22px Barlow,Arial,sans-serif'; g.textAlign = 'center';
        g.fillText(String(p.e.tag || 'MATCH SCREEN').toUpperCase(), w / 2, 54);
        g.fillStyle = '#f4f1ea'; g.font = '700 44px "Barlow Condensed",Arial,sans-serif';
        g.fillText(String(p.e.label || ''), w / 2, 140);
        g.fillStyle = '#e6b95c'; g.font = '700 32px "Barlow Condensed",Arial,sans-serif';
        g.fillText(String(p.e.score || ''), w / 2, 200);
        g.fillStyle = '#aaa69c'; g.font = '600 20px Barlow,Arial,sans-serif';
        g.fillText('Press E to inspect', w / 2, 256);
      });
      tex.push(initMap);
    }
    const mat = new THREE.MeshBasicMaterial({ map: initMap, color: C('#ffffff').multiplyScalar(isScr ? 1.0 : .92) }), pic = new THREE.Mesh(new THREE.PlaneGeometry(pw2, ph2), mat); pic.name = isScr ? 'screen' : 'photo'; pic.position.set(p.s * (W - .046), py, p.z); pic.rotation.y = yaw; pic.userData.id = p.e.id; add(pic); exhibits[p.e.id] = pic;
    if (isScr && p.e.video && typeof document !== 'undefined' && THREE.VideoTexture) {
      try {
        const vid = document.createElement('video');
        vid.src = p.e.video; vid.loop = true; vid.muted = true; vid.playsInline = true; vid.autoplay = true; vid.preload = 'auto';
        vid.setAttribute('muted', ''); vid.setAttribute('playsinline', '');
        const vt = new THREE.VideoTexture(vid);
        vt.minFilter = THREE.LinearFilter; vt.magFilter = THREE.LinearFilter; vt.generateMipmaps = false; vt.encoding = THREE.sRGBEncoding;
        const startVid = () => { if (!alive) return; mat.map = vt; mat.needsUpdate = true; vid.play().catch(() => {}); };
        vid.addEventListener('loadeddata', startVid, { once: true });
        vid.play().catch(() => {
          const kick = () => { if (alive) vid.play().catch(() => {}); };
          window.addEventListener('pointerdown', kick, { once: true });
          window.addEventListener('keydown', kick, { once: true });
        });
        vids.push({ vid, vt });
      } catch (e) {}
    }
    if (p.e.url && !isScr) G.loadTex(p.e.url).then(src => { if (!alive) return; const t = src.clone(), a = src.image.width / src.image.height, s = pw2 / ph2; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; if (a > s) { t.repeat.set(s / a, 1); t.offset.set((1 - s / a) / 2, 0); } else { t.repeat.set(1, a / s); t.offset.set(0, (1 - a / s) * .78); } own.push(t); mat.map = t; mat.needsUpdate = true; }).catch(() => {});
    anchors[p.e.id] = { x: p.s * (W - 1.85), y: 0, z: p.z, yaw: p.s > 0 ? -PI / 2 : PI / 2 };
    const lx = p.s * (W - 1.7); lamp(lx, H - .56, p.z, p.s * W, py, p.z); cone(lx, H - .56, p.z, p.s * (W - .1), py + .2, p.z, .05, .95, .45);
    const m = new THREE.Matrix4().makeRotationY(yaw); m.setPosition(p.s * (W - .012), py - ph2 / 2 - .42, p.z); labels.push({ text: p.e.label || '', m, w: .95 });
  });
  // keep plinths and photo anchors apart
  Object.keys(anchors).forEach(id => { const a = anchors[id]; for (const c of colliders) { const d = Math.hypot(a.x - c.x, a.z - c.z); if (d < c.hx + .95) { const k = Math.sign(a.z - c.z) || 1; a.z = c.z + k * (c.hx + .95); } } });

  /* ---------- benches, doors ---------- */
  const nb = Math.max(1, Math.floor((L - FIRST - 6) / 8));
  for (let i = 0; i < nb; i++) { // between the rows, never on an anchor
    let z = Z0 - FIRST - dz * (T.layout === 'stagger' ? .5 : .55) - i * (T.layout === 'stagger' ? dz * 2 : dz * Math.max(1, Math.round(8 / dz))); if (z < -Z0 + (star ? 9.5 : 3.5)) break;
    const clear = (x, zz) => Object.values(anchors).every(a => Math.hypot(Math.max(0, Math.abs(a.x - x) - .3), Math.max(0, Math.abs(a.z - zz) - .85)) > .55); let ok = clear(0, z); for (let q = 1; q < 7 && !ok; q++) for (const s of [-1, 1]) if (!ok && clear(0, z + s * q * .3)) { z += s * q * .3; ok = true; } if (!ok) continue;
    box(0, .36, z, .56, .1, 1.6, '#5a4634', 0, f => f === 't' ? 1.1 : .6); box(0, .3, z, .5, .06, 1.5, '#17181a', 0, () => .8); [-.6, .6].forEach(q => box(0, 0, z + q, .42, .3, .05, '#8b7443', 0, () => .8));
    colliders.push({ type: 'box', x: 0, z, hx: .28, hz: .8, rot: 0, h: .46, noCam: true });
  }
  const door = (z, s, c) => { // lit doorway; s = direction into the room
    const y = 2.7, w = 1.1; box(0, 0, z + s * .04, w * 2 + .3, y + .15, .08, '#121316', 0, () => 1); quad(P, s > 0 ? [-w, .02, z + .09] : [w, .02, z - .09], s > 0 ? [w, .02, z + .09] : [-w, .02, z - .09], s > 0 ? [w, y, z + .09] : [-w, y, z - .09], s > 0 ? [-w, y, z + .09] : [w, y, z - .09], [C(c).multiplyScalar(.75), C(c).multiplyScalar(.75), C(c).multiplyScalar(.22), C(c).multiplyScalar(.22)]);
    box(0, 0, z + s * .11, .03, y, .03, '#121316', 0, () => 1); [-1, 1].forEach(q => { box(q * (w + .1), 0, z + s * .1, .04, y + .08, .04, T.accent, 0, () => 1.5); box(q * .14, 1.0, z + s * .13, .03, .4, .04, '#e6b95c', 0, () => 1.2); }); box(0, y + .06, z + s * .1, w * 2 + .24, .04, .04, T.accent, 0, () => 1.5);
  };
  door(Z0, -1, '#8fa0b8'); door(-Z0, 1, T.soft);

  /* ---------- textures and meshes ---------- */
  const plaster = G.canvasTex(512, 512, (g, w, h) => { const r = G.rng(5); g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { const x = r() * w, y = r() * h, q = 30 + r() * 90, c = g.createRadialGradient(x, y, 0, x, y, q), k = r() < .5 ? 0 : 255; c.addColorStop(0, `rgba(${k},${k},${k},.05)`); c.addColorStop(1, `rgba(${k},${k},${k},0)`); g.fillStyle = c; g.fillRect(x - q, y - q, q * 2, q * 2); } g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, 0, 3, h); g.fillRect(0, h * .42, w, 2); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(3, 0, 2, h); }, { repeat: true }); tex.push(plaster);
  const tiles = G.canvasTex(512, 512, (g, w, h) => { const r = G.rng(9); g.fillStyle = '#d2d2d4'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const v = 200 + r() * 34 | 0; g.fillStyle = `rgb(${v},${v},${v + 2})`; g.fillRect(i * 256 + 1.5, j * 256 + 1.5, 253, 253); } g.lineWidth = 1; for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(255,255,255,${.05 + r() * .14})`; let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - .4) * 90; y += (r() - .5) * 90; g.lineTo(x, y); } g.stroke(); } }, { repeat: true }); tex.push(tiles);
  const geoOf = B => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(B.u, 2)); if (B.c) g.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3)); return g; };
  const hallGeo = geoOf(P), hallMat = new THREE.MeshBasicMaterial({ map: plaster, vertexColors: true }), hall = add(new THREE.Mesh(hallGeo, hallMat)); hall.name = 'hall';
  const mirror = add(new THREE.Mesh(hallGeo, hallMat)); mirror.scale.y = -1; mirror.position.y = -.004; mirror.name = 'reflection'; // the same room upside down, seen through the floor
  const floor = add(new THREE.Mesh(geoOf(F), new THREE.MeshBasicMaterial({ map: tiles, vertexColors: true, transparent: true, opacity: .76 }))); floor.name = 'floor'; floor.renderOrder = 1;
  // trophies mirrored too: same geometry, a second pose (skip stone bases and shirts to stay within draw-call budget)
  if (!low) spots.forEach(s => { if (s.e.kind === 'shirt' || s.e.kind === 'statue') return; const o = exhibits[s.e.id], h = o.parent, c = new THREE.Group(); o.children.forEach(m => { if (m.name === 'glass' || /-base|-foot|-block|-stone$/.test(m.name)) return; const q = new THREE.Mesh(m.geometry, m.material); q.name = 'mirror'; c.add(q); }); c.scale.set(o.scale.x, -o.scale.y, o.scale.z); const w = new THREE.Group(); w.position.set(h.position.x, -h.position.y, h.position.z); w.rotation.y = h.rotation.y; w.add(c); add(w); mirrors.push([o, c]); });

  /* soft light cones */
  const cm = new THREE.ShaderMaterial({ uniforms: { uC: { value: C(theme === 'goat' ? '#ffdca6' : '#fff0dc') } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 vN,vV; varying vec2 vU; void main(){ vU=uv; vec4 m=modelViewMatrix*vec4(position,1.); vN=normalMatrix*normal; vV=-m.xyz; gl_Position=projectionMatrix*m; }',
    fragmentShader: 'uniform vec3 uC; varying vec3 vN,vV; varying vec2 vU; void main(){ float f=abs(dot(normalize(vN),normalize(vV))); float d=1.-vU.y; gl_FragColor=vec4(uC,vU.x*.2*f*f*(d*d*.85+.15*d)*smoothstep(.4,2.2,length(vV))); }' });
  const cg = geoOf(cones), coneM = add(new THREE.Mesh(cg, cm)); coneM.name = 'cones'; coneM.renderOrder = 4; coneM.userData.preview = (u, v, r) => u * .06 * (1 - v);
  /* glossy highlights on the floor in front of each plinth */
  { const B = { p: [], n: [], u: [], c: [] }; streak.forEach(([x, z]) => quad(B, [x - .5, .008, z + .9], [x + .5, .008, z + .9], [x + .5, .008, z - .9], [x - .5, .008, z - .9], warm.clone().multiplyScalar(.13))); if (streak.length) { const m = add(new THREE.Mesh(geoOf(B), new THREE.MeshBasicMaterial({ map: G.glowTex, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }))); m.name = 'sheen'; m.renderOrder = 2; } }

  /* label plates share one atlas */
  if (labels.length) {
    const N = labels.length, slots = Math.max(16, N), th = 128, at = G.canvasTex(1024, th * slots, (g, w) => {
      g.fillStyle = '#121316'; g.fillRect(0, 0, w, th * slots);
      labels.forEach((l, i) => { const y = i * th; g.fillStyle = '#17181c'; g.fillRect(0, y, w, th); g.fillStyle = '#c9a24e'; g.fillRect(0, y, w, 4); g.fillRect(0, y + th - 4, w, 4); g.fillRect(0, y, 4, th); g.fillRect(w - 4, y, 4, th); g.fillStyle = '#f4ecd9'; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = 62; const t = String(l.text); do { g.font = `600 ${s}px "Barlow Condensed", "Arial Narrow", Arial, sans-serif`; s -= 3; } while (s > 22 && g.measureText(t).width > w - 60); g.fillText(t, w / 2, y + th / 2 + 3); });
    }); tex.push(at);
    const B = { p: [], n: [], u: [], c: [] }, one = C('#ffffff'), v = V();
    labels.forEach((l, i) => { const h = l.w / 8, q = (x, y) => { v.set(x, y, 0).applyMatrix4(l.m); return [v.x, v.y, v.z]; }; quad(B, q(-l.w / 2, -h / 2), q(l.w / 2, -h / 2), q(l.w / 2, h / 2), q(-l.w / 2, h / 2), one, [0, 1 - (i + 1) / slots, 1, 1 - i / slots]); });
    const m = add(new THREE.Mesh(geoOf(B), new THREE.MeshBasicMaterial({ map: at }))); m.name = 'labels';
  }
  /* wall graphics: a large quiet 7 beside each door */
  {
    const t = G.canvasTex(512, 512, (g, w, h) => { g.clearRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = T.accent; g.font = '800 520px "Barlow Condensed", Impact, sans-serif'; g.fillText('7', w / 2, h / 2 + 24); }); tex.push(t);
    const B = { p: [], n: [], u: [], c: [] }, c = C('#ffffff').multiplyScalar(.8); [-4.1, 4.1].forEach(x => { quad(B, [x - 1.7, .7, -Z0 + .02], [x + 1.7, .7, -Z0 + .02], [x + 1.7, 4.1, -Z0 + .02], [x - 1.7, 4.1, -Z0 + .02], c); quad(B, [x + 1.7, .7, Z0 - .02], [x - 1.7, .7, Z0 - .02], [x - 1.7, 4.1, Z0 - .02], [x + 1.7, 4.1, Z0 - .02], c); });
    const m = add(new THREE.Mesh(geoOf(B), new THREE.MeshBasicMaterial({ map: t, vertexColors: true, transparent: true, depthWrite: false }))); m.name = 'seven';
  }

  anchors.entrance = { x: 0, y: 0, z: Z0 - 1.9, yaw: PI }; anchors.exit = { x: 0, y: 0, z: -Z0 + 1.3, yaw: 0 };
  const world = {
    group: root, spawn: { x: 0, z: Z0 - 5.2, yaw: 0 }, height: () => 0, bounds: { x0: -W + .15, x1: W - .15, z0: -Z0 + .15, z1: Z0 - .15 }, colliders, goals: [], anchors, exhibits, surface: 'stone', length: L,
    sky: { top: '#060607', horizon: '#08080a', bottom: '#050506', glow: '#000000', glowDir: [0, .1, 1], stars: 0, clouds: 0, moon: false },
    light: { sun: .85, sunColor: '#ffeed6', sunDir: [.25, 1, .45], hemi: .78, hemiSky: '#e4e2de', hemiGround: '#4a4540', exposure: 1.18, fog: '#141418', fogDensity: .0045 },
    update() { for (let i = 0; i < mirrors.length; i++) { const o = mirrors[i][0], m = mirrors[i][1]; m.visible = o.visible; m.rotation.set(-o.rotation.x, o.rotation.y, -o.rotation.z); m.scale.set(o.scale.x, -o.scale.y, o.scale.z); } },
    dispose() { alive = false; vids.forEach(({ vid, vt }) => { try { vid.pause(); vid.removeAttribute('src'); vid.load(); } catch (e) {} vt.dispose(); }); root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material !== metalMat && o.material !== stoneMat && o.material !== glassMat) o.material.dispose(); }); tex.forEach(t => t.dispose()); own.forEach(t => t.dispose()); }
  };
  return world;
};
})();
