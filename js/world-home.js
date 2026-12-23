/* The family house in Santo Antonio, Funchal, on a bright day in the 1980s: two rooms, a yard, a lane, and the
   sea far below. Uphill is -Z, the sea is +Z. Needs G.envKit from world-street.js when it is built (not when it loads). */
(() => {
'use strict';
const Math = window.Math, G = window.G = window.G || {};
G.worlds = G.worlds || {};

/* ---------- plan of the place, in metres ---------- */
const FL = .16, WH = 2.95, TOP = FL + WH;                       // floor level, wall height, top of the walls
const H = { x0: -5.2, x1: 6.4, z0: -8.2, z1: -3, px: 1.17 };     // the house, px = wall between the two rooms
const Y = { x0: -7.4, x1: 11, z0: -3, z1: 7.4 };                 // the yard
const LANE = { x0: -11, x1: -7.6 };
const GATE = [.4, 2.4];

G.worlds.home = () => {
  const K = G.envKit, { Batch, C, lerp, clamp, sm, lin } = K, rnd = G.rng(5285), R = (a, b) => a + (b - a) * rnd();
  const group = new THREE.Group(); group.name = 'home';

  const ease = t => t <= -1 ? 0 : t < 1 ? (t + 1) * (t + 1) / 4 : t;
  const laneY = z => .15 * (ease(-.6 - z) - ease(z - 3.4));       // level by the gate, steep above and below
  const height = (x, z) => {
    if (x < LANE.x1) return laneY(z);
    if (x < Y.x0 + .1) return z > GATE[0] - .3 && z < GATE[1] + .3 ? laneY(z) * (1 - lin(LANE.x1, Y.x0, x)) : laneY(z);
    if (x > H.x0 && x < H.x1 && z > H.z0 && z < H.z1) return FL;
    if (x > -2 && x < .25 && z >= H.z1 && z < -2.58) return .08;
    return .1 * sm(5.1, 5.6, x) * sm(-2.6, -2.1, z);
  };

  const colliders = [];
  const solid = (x0, x1, z0, z1, h, o) => colliders.push(Object.assign({ type: 'box', x: (x0 + x1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, rot: 0, h }, o));
  const M = { wall: K.lam({ color: '#e8e0d0' }), ground: K.lam({ color: '#9a948a' }) }, B = {}; for (const k in M) B[k] = new Batch();
  B.ground.field(-11, 11, -14, 18, 44, 64, height, 4);

  /* a wall with openings. ax: the axis it runs along, c: where it stands, cuts: [from, to, sill, head] */
  const wall = (ax, c, a, b, t, cuts) => {
    const p = [a, ...cuts.flatMap(q => [q[0], q[1]]), b].sort((m, n) => m - n);
    for (let i = 0; i < p.length - 1; i++) {
      const u0 = p[i], u1 = p[i + 1], q = cuts.find(k => k[0] <= u0 + 1e-6 && k[1] >= u1 - 1e-6); if (u1 - u0 < 1e-6) continue;
      const put = (y0, y1) => ax === 'x' ? B.wall.box((u0 + u1) / 2, y0, c, u1 - u0, y1 - y0, t) : B.wall.box(c, y0, (u0 + u1) / 2, t, y1 - y0, u1 - u0);
      if (!q) put(0, TOP); else { if (q[2] > 0) put(0, FL + q[2]); put(FL + q[3], TOP); }
      if (!q || q[2] > 0) ax === 'x' ? solid(u0, u1, c - t / 2, c + t / 2, WH) : solid(c - t / 2, c + t / 2, u0, u1, WH);
    }
  };
  wall('x', H.z1 - .1, H.x0, H.x1, .2, [[-1.55, -.2, 0, 2.4], [-4.1, -3, .95, 2.1], [3.2, 4.4, .95, 2.1]]);
  wall('x', H.z0 + .1, H.x0, H.x1, .2, [[-1.7, -.8, 1.35, 2.15]]);
  wall('z', H.x0 + .1, H.z0 + .2, H.z1 - .2, .2, []); wall('z', H.x1 - .1, H.z0 + .2, H.z1 - .2, .2, [[-6.1, -5.1, .95, 2.05]]);
  wall('z', H.px, H.z0 + .2, H.z1 - .2, .15, [[-5.3, -3.95, 0, 2.4]]);
  solid(-7.4, H.x0, H.z0, -3.6, 3);                                                              // the parents' room, closed
  solid(-7.55, -7.3, -3.6, GATE[0], 1.2); solid(-7.55, -7.3, GATE[1], Y.z1, 1.2); solid(-7.3, Y.x1, Y.z1 - .1, Y.z1 + .2, 1.2); // yard walls
  solid(H.x1, Y.x1, -3.2, -2.9, 2.4); solid(Y.x1 - .1, Y.x1 + .1, -3, Y.z1, 2.4);
  solid(-11.3, -11, -14, 18, 6); solid(-7.6, -7.3, Y.z1, 18, 3); solid(-7.6, -7.4, -14, H.z0, 3); solid(-11, -7.6, -14, -13.4, 3); solid(-11, -7.6, 17.6, 18, 1.2);

  for (const k in B) group.add(B[k].mesh(M[k], k, true));
  const at = (x, z, yaw) => ({ x, y: height(x, z), z, yaw });
  const anchors = { door: at(-.9, -1.9, 0), kitchen: at(-.6, -5.9, 0), bedroom: at(3.6, -5, 0), photo: at(-3.3, -6, Math.PI / 2), yard: at(-1, 3, 0), washing: at(-4.6, 3.6, Math.PI), broom: at(3.6, -1.6, 0), ball: at(3.2, 5.4, Math.PI), lane: at(-9.2, 1.4, Math.PI / 2), view: at(0, 6.3, Math.PI), exit: at(-9.3, 15.4, Math.PI) };
  return {
    group, spawn: { x: -1, z: 1.2, yaw: 0 }, height, bounds: { x0: -11, x1: 11, z0: -14, z1: 18 }, colliders, goals: [], anchors,
    sky: { top: '#3a74b4', horizon: '#c4d8e6', bottom: '#8fa6b4', glow: '#fff0cf', glowDir: [.5, .5, .7], stars: 0, moon: false },
    light: { sun: 1.5, sunColor: '#fff1d8', sunDir: [.42, .8, .55], hemi: .85, hemiSky: '#bcd4ee', hemiGround: '#8c7a62', exposure: 1.05, fog: '#b9cedd', fogDensity: .0011 },
    update() {}, dispose() { K.dispose(group); }
  };
};
})();
