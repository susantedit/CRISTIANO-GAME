/* Football challenges. Each is started by game.js with G.startChallenge(def, done).
   They use the real ball physics in engine.js: nothing here decides a goal except the ball crossing the line. */
(() => {
'use strict';
const G = window.G; if (!G || G.failed) return;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const { clamp, damp } = G, P = G.player, B = G.ball;
const rnd = (a, b) => a + Math.random() * (b - a);
const hud = () => G.ui;

/* ---------- pieces ---------- */
const flat = (geo, color, opacity = 1) => new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide }));
G.makeRing = (r, color = '#c9a24a', op = .9) => { const m = flat(new THREE.RingGeometry(r * .88, r, 48).rotateX(-Math.PI / 2), color, op); m.renderOrder = 2; return m; };
const targetTex = G.canvasTex(256, 256, (g, w) => {
  const c = w / 2; g.clearRect(0, 0, w, w);
  [['#f4f4f2', 124], ['#b3261e', 104], ['#f4f4f2', 72], ['#b3261e', 38]].forEach(([k, r]) => { g.fillStyle = k; g.beginPath(); g.arc(c, c, r, 0, 7); g.fill(); });
});

function person(kit) { const c = G.makeCharacter(kit); G.world.group.add(c.group); return c; }
const face = (c, x, z, k) => { const y = Math.atan2(-(x - c.x), -(z - c.z)); c.yaw += G.angDiff(c.yaw, y) * k; };

/* A goalkeeper who reads the shot, then has to get there. */
function makeKeeper(gi, skill = {}) {
  const g = G.world.goals[gi], f = G.goalFrame(g), k = { lat: 0, dive: 0, dir: 0, t: 0, plan: null, saved: false, off: false };
  const s = Object.assign({ react: .26, speed: 3.3, reach: .85, guess: false, error: .35, out: .55 }, skill);
  const ch = k.ch = person(Object.assign({ shirt: '#d8c21f', shirt2: '#d8c21f', pattern: 'plain', shorts: '#1b1d20', socks: '#d8c21f', trim: '#1b1d20', number: '1', gloves: true, long: true }, skill.kit));
  const body = { type: 'circle', x: g.x, z: g.z, r: .36, h: 1.9, noBall: true }; G.dyn.push(body);
  const place = () => { const p = G.goalPoint(g, k.lat, 0, s.out); ch.group.position.copy(p); body.x = p.x; body.z = p.z; };
  k.reset = () => { k.lat = 0; k.dive = 0; k.plan = null; k.saved = false; ch.group.rotation.y = g.yaw; place(); };
  k.shot = () => { // called when the ball is struck
    const p = G.predict(g); if (!p || p.y > g.h + .7 || Math.abs(p.lx) > g.w / 2 + 1.1) return;
    let lx = p.lx + rnd(-s.error, s.error); if (s.guess && Math.random() > s.guess) lx = -lx * rnd(.2, 1) + rnd(-1, 1);
    k.plan = { at: s.react, lx: clamp(lx, -g.w / 2 + .3, g.w / 2 - .3), high: p.y > 1.15 ? 1 : 0, t: 0 };
  };
  k.update = dt => {
    const rx = B.p.x - g.x, rz = B.p.z - g.z, bl = rx * f.rx + rz * f.rz, bo = rx * f.fx + rz * f.fz; let sp = 0;
    if (k.plan) {
      const q = k.plan; q.t += dt;
      if (q.t > q.at && k.dive === 0) { const d = q.lx - k.lat; k.dir = Math.sign(d); k.dive = .0001; k.d0 = k.lat; if (Math.abs(d) > .75) ch.act('dive', { dir: -k.dir, high: q.high, travel: 0 }); else if (q.high) ch.act('jump'); }
      if (k.dive > 0) { k.dive += dt; if (k.dive < .75) { const d = q.lx - k.lat, m = s.speed * dt; k.lat += clamp(d, -m, m); } if (k.dive > 2.2) { k.plan = null; k.dive = 0; } }
    } else if (B.on && !s.guess && bo < 30 && bo > 0) { // shuffle to narrow the angle
      const want = clamp(bl * (s.out / (bo + s.out)) * 1.4, -1.6, 1.6), m = 1.8 * dt, d = clamp(want - k.lat, -m, m); k.lat += d; sp = Math.abs(d / dt);
    }
    // a save happens only if the ball reaches the body or the stretched arms
    const y = B.p.y - G.world.height(g.x, g.z), v = B.v.x * f.fx + B.v.z * f.fz;
    if (B.on && v < -1 && bo > 0 && bo < s.out + .5 && !k.saved) {
      const dx = bl - k.lat, st = k.dive > .12 ? s.reach * (y > 1.7 ? .55 : y < .35 ? .8 : 1) : .25, hit = (Math.abs(dx) < .42 && y < 2.05) || (k.dive > .12 && dx * k.dir > -.2 && Math.abs(dx) < .42 + st && y < 2.3);
      if (hit) {
        k.saved = true; const n = B.v.length(); B.v.set(f.fx * n * rnd(.22, .4) + f.rx * (dx || .2) * n * .4, rnd(1, 3.4), f.fz * n * rnd(.22, .4) + f.rz * (dx || .2) * n * .4); B.spin = 0; G.sfx('bounce', .7); k.onSave && k.onSave();
      }
    }
    place(); ch.update(dt, { speed: sp, grounded: true, vy: 0, turn: 0 });
  };
  k.reset(); return k;
}

function makeWall(gi, spot, n = 4, kit) {
  const g = G.world.goals[gi], near = G.goalPoint(g, Math.sign((spot.x - g.x) * G.goalFrame(g).rx + (spot.z - g.z) * G.goalFrame(g).rz || 1) * g.w * .24, 0), d = V(near.x - spot.x, 0, near.z - spot.z).normalize();
  const rx = -d.z, rz = d.x, yaw = Math.atan2(d.x, d.z), list = []; let vy = 0, y = 0, jump = -1;
  for (let i = 0; i < n; i++) {
    const c = person(kit), x = spot.x + d.x * 9.15 + rx * (i - (n - 1) / 2) * .56, z = spot.z + d.z * 9.15 + rz * (i - (n - 1) / 2) * .56, s = { type: 'circle', x, z, r: .27, h: 1.84, y0: 0, soft: true };
    c.group.position.set(x, G.world.height(x, z), z); c.group.rotation.y = yaw; G.dyn.push(s); list.push({ c, s });
  }
  return { reset() { y = vy = 0; jump = -1; }, shot() { jump = .12; }, update(dt) {
    if (jump > 0) { jump -= dt; if (jump <= 0) { vy = 3.1; list.forEach(o => o.c.act('jump')); } }
    if (vy || y > 0) { vy -= 9.81 * dt; y = Math.max(0, y + vy * dt); if (y === 0) vy = 0; }
    list.forEach(o => { o.s.y0 = y; o.c.group.position.y = G.world.height(o.s.x, o.s.z) + y; o.c.update(dt, { speed: 0, grounded: y === 0, vy, turn: 0 }); });
  } };
}

function makeDefenders(list, kit, speed) {
  return list.map(h => {
    const c = person(kit), d = { type: 'circle', x: h.x, z: h.z, r: .34, h: 1.85, soft: true, noBall: true }; G.dyn.push(d);
    return { c, d, hx: h.x, hz: h.z, x: h.x, z: h.z, yaw: h.yaw || 0, vx: 0, vz: 0, stun: 0, speed, zone: h.zone || 9 };
  });
}
function runDefenders(ds, dt, onTackle) {
  ds.forEach((d, i) => {
    d.stun = Math.max(0, d.stun - dt);
    const bx = B.p.x - d.x, bz = B.p.z - d.z, q = Math.hypot(bx, bz), home = Math.hypot(B.p.x - d.hx, B.p.z - d.hz) < d.zone; let tx = d.hx, tz = d.hz, s = 2.6;
    if (home) { tx = B.p.x + P.vx * .28; tz = B.p.z + P.vz * .28; s = d.speed * (q < 1.6 ? 1.08 : 1); }
    if (d.stun > 0) s = 0;
    const dx = tx - d.x, dz = tz - d.z, l = Math.hypot(dx, dz) || 1, m = l < .2 ? 0 : s;
    d.vx = damp(d.vx, dx / l * m, 3.4, dt); d.vz = damp(d.vz, dz / l * m, 3.4, dt); // slow to turn: that is how you beat them
    d.x += d.vx * dt; d.z += d.vz * dt;
    ds.forEach((o, j) => { if (j !== i) { const ex = d.x - o.x, ez = d.z - o.z, w = Math.hypot(ex, ez); if (w < .9 && w > .01) { d.x += ex / w * (.9 - w) * .5; d.z += ez / w * (.9 - w) * .5; } } });
    d.d.x = d.x; d.d.z = d.z; face(d, B.p.x, B.p.z, 1 - Math.exp(-6 * dt));
    d.c.group.position.set(d.x, G.world.height(d.x, d.z), d.z); d.c.group.rotation.y = d.yaw;
    d.c.update(dt, { speed: Math.hypot(d.vx, d.vz), grounded: true, vy: 0, turn: 0 });
    if (q < .52 && B.p.y < .7 && d.stun === 0) { d.stun = 1.3; d.c.act('kick', { power: .3 }); const o = Math.hypot(d.vx, d.vz) || 1; B.v.set(d.vx / o * 7, 1.2, d.vz / o * 7); B.cool = 1; P.has = false; G.sfx('kick', .4); onTackle(d); }
  });
}

/* ---------- shared helpers for set pieces ---------- */
const nearestGoal = (x, z) => { let b = 0, q = 1e9; G.world.goals.forEach((g, i) => { const d = Math.hypot(g.x - x, g.z - z); if (d < q) { q = d; b = i; } }); return b; };
G.nearestGoal = nearestGoal;
function behindBall(spot, gi, back = .62) { // stand behind the ball, looking at the goal
  const g = G.world.goals[gi], yaw = Math.atan2(-(g.x - spot.x), -(g.z - spot.z)), s = Math.sin(yaw), c = Math.cos(yaw);
  G.placePlayer(spot.x + s * back - c * .16, spot.z + c * back + s * .16, yaw); G.putBall(spot.x, spot.z); G.cam.pitch = -.05; P.has = false;
}
const goalText = (lx, y, g) => y > g.h * .68 && Math.abs(lx) > g.w * .3 ? 'Top corner!' : 'Goal!';

/* Shared life of one attempt: live -> result -> next */
function attempts(c, def, o) {
  let state = 'wait', t = 0, struck = false; const g = G.world.goals[c.gi];
  c.tries = 0; c.score = 0; const kicks = def.kicks || 5;
  const show = () => hud().score(`${c.score} of ${def.need}`, `${def.unit || 'Kick'} ${Math.min(c.tries + 1, kicks)} of ${kicks}`);
  const settle = (msg, good) => {
    if (state !== 'live') return; state = 'over'; t = 0; c.tries++; if (good) c.score++;
    hud().flash(msg, good); show();
    if (good) { G.sfx('goal'); G.world.cheer && G.world.cheer(1); if (!P.ch.busy) P.ch.act('celebrate', { kind: c.score >= def.need ? 'leap' : 'arms' }); } else { G.sfx('ooh'); G.world.cheer && G.world.cheer(.25); }
  };
  const next = () => { if (c.score >= def.need || c.tries >= kicks) { state = 'end'; c.finish(c.score >= def.need, `You scored ${c.score} from ${c.tries}.`); return; } if (c.score + kicks - c.tries < def.need) { state = 'end'; c.finish(false, `You scored ${c.score} from ${c.tries}. You needed ${def.need}.`); return; } state = 'live'; t = 0; struck = false; o.setup(c.tries); show(); };
  G.on.goal = (i, lx, y) => { if (i !== c.gi) return; if (o.count && !o.count(lx, y)) return; settle(o.text ? o.text(lx, y) : goalText(lx, y, g), true); };
  G.on.post = () => { if (state === 'live') hud().flash('Off the frame!'); };
  c.settle = settle; c.live = () => state === 'live';
  c.struck = () => { struck = true; t = 0; };
  c.start = () => { state = 'over'; t = 9; };
  c.tick = dt => {
    t += dt;
    if (state === 'live' && struck) { const f = G.goalFrame(g), out = (B.p.x - g.x) * f.fx + (B.p.z - g.z) * f.fz; if (c.keeper && c.keeper.saved && t > .15) { if (t > 1.6 || out > 9) settle('Saved.', false); } else if (out < -.6 && B.inGoal < 0) settle(B.p.y - G.world.height(g.x, g.z) > g.h ? 'Over the bar.' : 'Wide.', false); else if (t > 3.2 || (t > .8 && B.v.length() < 1.2)) settle(o.stop || 'Blocked.', false); }
    if (state === 'over' && t > (c.score >= def.need && c.tries ? 2.6 : c.tries ? 1.7 : 0)) next();
  };
}

/* ---------- the challenges ---------- */
const kinds = {
  /* shoot at targets that hang in the goal mouth */
  targets(c, def) {
    const spot = def.spot; c.gi = def.goal ?? nearestGoal(spot.x, spot.z); const g = G.world.goals[c.gi], r = def.radius || .5, list = [];
    (def.places || [[-.36, .74], [.36, .74], [-.38, .22], [.38, .22], [0, .8]]).forEach(([a, b]) => {
      const m = new THREE.Mesh(new THREE.CircleGeometry(r, 36), new THREE.MeshBasicMaterial({ map: targetTex, transparent: true, side: THREE.DoubleSide }));
      m.position.copy(G.goalPoint(g, a * g.w, Math.max(b * g.h, r + .04), -.06)); m.rotation.y = g.yaw + Math.PI; c.group.add(m); list.push({ m, lx: a * g.w, y: Math.max(b * g.h, r + .04), up: true });
    });
    let idle = 0, shots = 0; const need = def.need || list.length, serve = () => { const s = def.spots ? def.spots[shots % def.spots.length] : spot; behindBall(s, c.gi, 1.5); B.dribble = true; idle = 0; };
    c.time = def.time || 60; c.score = 0; G.K = 0;
    const show = () => hud().score(`${c.score} of ${need}`, 'Targets hit'); show();
    G.on.kick = () => { shots++; idle = .01; };
    G.on.goal = (i, lx, y) => {
      if (i !== c.gi) return; let hit = null; list.forEach(q => { if (q.up && Math.hypot(q.lx - lx, q.y - y) < r + .16 && (!hit || Math.hypot(q.lx - lx, q.y - y) < Math.hypot(hit.lx - lx, hit.y - y))) hit = q; });
      if (hit) { hit.up = false; hit.fall = .001; c.score++; show(); hud().flash(c.score >= need ? 'All of them!' : 'Hit!', true); G.sfx('goal', .5); G.world.cheer && G.world.cheer(.7); } else hud().flash('In, but no target.');
    };
    c.start = serve;
    c.tick = dt => {
      if (idle) { idle += dt; if (idle > 1.9) { if (c.score >= need) return c.finish(true, `All ${need} targets, with ${Math.ceil(c.time)} seconds left.`); serve(); } }
      list.forEach(q => { if (q.fall) { q.fall += dt; q.m.rotation.x = Math.min(1.5, q.fall * 5); q.m.material.opacity = clamp(1.6 - q.fall * 2, 0, 1); q.m.visible = q.fall < .9; } });
      if (c.score < need) { c.time -= dt; hud().clock(c.time); if (c.time <= 0) c.finish(false, `Time. You hit ${c.score} of ${need}.`); }
    };
  },

  freekick(c, def) {
    const spots = def.spots || [def.spot]; c.gi = nearestGoal(spots[0].x, spots[0].z);
    c.keeper = makeKeeper(c.gi, Object.assign({ react: .42, speed: 2.05, reach: .72, error: .55 }, def.keeper)); let wall = null, at = -1;
    G.on.kick = () => { c.keeper.shot(); wall && wall.shot(); c.struck(); };
    attempts(c, def, { setup(i) {
      const s = spots[Math.min(spots.length - 1, Math.floor(i / 2))];
      if (s !== at) { at = s; if (wall) { G.dyn.splice(1); wall.group.clear(); } const before = G.world.group.children.length; wall = makeWall(c.gi, s, def.wall || 4, def.rivals); wall.group = new THREE.Group(); G.world.group.children.slice(before).forEach(o => wall.group.add(o)); c.group.add(wall.group); }
      wall.reset(); c.keeper.reset(); behindBall(s, c.gi); B.dribble = false; P.hold = true;
    } });
    const tick = c.tick; c.tick = dt => { c.keeper.update(dt); wall && wall.update(dt); tick(dt); };
  },

  penalties(c, def) {
    c.gi = nearestGoal(def.spot.x, def.spot.z); c.keeper = makeKeeper(c.gi, Object.assign({ react: .02, speed: 3.9, reach: .8, guess: .55, error: .35, out: .25 }, def.keeper));
    G.on.kick = () => { c.keeper.shot(); c.struck(); };
    attempts(c, Object.assign({ unit: 'Penalty' }, def), { setup() { c.keeper.reset(); behindBall(def.spot, c.gi, .8); B.dribble = false; P.hold = true; } });
    const tick = c.tick; c.tick = dt => { c.keeper.update(dt); tick(dt); };
  },

  /* a cross comes in: get under the ring and time the jump (or the overhead kick) */
  cross(c, def) {
    const over = def.style === 'overhead', spot = def.spot; c.gi = nearestGoal(spot.x, spot.z); const g = G.world.goals[c.gi], f = G.goalFrame(g);
    c.keeper = makeKeeper(c.gi, Object.assign({ react: .2, speed: 2.7, reach: .7, error: .5 }, def.keeper));
    const ring = G.makeRing(.75), cue = G.makeRing(.8, '#ffffff', .9); c.group.add(ring, cue); let t = 0, T = 1, wait = 0, press = -1, done = false; const at = V(), hy = over ? 1.75 : 2.35;
    G.noJump = true; B.dribble = false; G.kick.allow = false;
    attempts(c, Object.assign({ unit: 'Cross' }, def), { stop: 'Missed it.', setup(i) {
      const side = i % 2 ? -1 : 1, lx = rnd(-2.4, 2.4), out = rnd(6.5, 9.5); at.copy(G.goalPoint(g, lx, hy, out)); c.keeper.reset(); done = false; press = -1; wait = 1.5; t = 0;
      G.take('jump'); G.take('tap'); G.take('shootTap');
      G.placePlayer(at.x + f.fx * 3.4, at.z + f.fz * 3.4, Math.atan2(f.fx, f.fz)); G.cam.pitch = -.02;
      const from = G.goalPoint(g, side * 27, .11, 3.5); G.putBall(from.x, from.z);
      ring.position.set(at.x, G.world.height(at.x, at.z) + .03, at.z); cue.position.copy(ring.position); cue.scale.setScalar(6); ring.visible = cue.visible = true; T = 0; c.from = from;
    } });
    const tick = c.tick;
    c.tick = dt => {
      if (wait > 0) { G.take('jump'); G.take('tap'); G.take('shootTap'); wait -= dt; if (wait <= 0) { const d = Math.hypot(at.x - c.from.x, at.z - c.from.z); B.v.copy(G.solveKick(B.p, at, 15.5, 0)); T = d / 15.5; let n = 0; const p = V().copy(B.p), v = V().copy(B.v); while (n < 3 && Math.hypot(p.x - c.from.x, p.z - c.from.z) < d) { const q = v.length() * .0115; v.x -= v.x * q / 90; v.z -= v.z * q / 90; v.y -= (9.81 + v.y * q) / 90; p.addScaledVector(v, 1 / 90); n += 1 / 90; } T = n; t = 0; G.sfx('kick', .8); } }
      else if (!done) {
        t += dt; cue.scale.setScalar(clamp(1 + (T - t) * 3.2, .2, 6)); cue.material.opacity = t > T ? 0 : .9;
        if (press < 0 && (G.take('jump') || G.take('tap') || G.take('shootTap'))) { press = 0; P.ch.act(over ? 'overhead' : 'header'); if (over) P.face = P.yaw; P.hold = true; }
        if (press >= 0) { press += dt; const d = Math.hypot(B.p.x - P.x, B.p.z - P.z), h = B.p.y - P.y;
          if (press < .62 && d < 1.05 && h > hy - .75 && h < hy + .7 && Math.abs(t - T) < .3) {
            done = true; const sharp = 1 - Math.abs(t - T) / .3, to = G.aimPoint() || G.goalPoint(g, rnd(-2.6, 2.6), rnd(.4, 1.9)); const e = (1 - sharp) * 1.1; to.x += rnd(-e, e); to.z += rnd(-e, e); to.y = Math.max(.15, to.y + rnd(-e, e) * .6);
            B.v.copy(G.solveKick(B.p, to, over ? 21 : 18, 0)); G.sfx('kick', 1); G.cam.shake = .04; c.keeper.shot(); c.struck(); ring.visible = cue.visible = false; hud().flash(sharp > .7 ? 'Clean contact' : 'Got it');
          } else if (press > .62) press = 9; }
        if (t > T + .7) { done = true; ring.visible = cue.visible = false; c.settle(press < 0 ? 'Too late.' : 'Missed it.', false); }
      } else if (press >= 0 && !P.ch.busy) { P.hold = false; P.face = null; }
      if (!P.ch.busy && done) { P.hold = false; P.face = null; }
      c.keeper.update(dt); tick(dt);
    };
    c.end = () => { P.face = null; };
  },

  /* weave through the cones, alternating sides */
  slalom(c, def) {
    const cones = G.world.cones, n = cones.length, a = cones[0], b = cones[n - 1], L = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / L, uz = (b.z - a.z) / L;
    let last = 0, i = 0, run = false, prev = 0; c.time = 0; const arrow = G.makeRing(.42, '#c9a24a'); c.group.add(arrow);
    const along = (x, z) => (x - a.x) * ux + (z - a.z) * uz, side = (x, z) => (x - a.x) * -uz + (z - a.z) * ux;
    const next = () => { arrow.visible = i < n; if (i < n) { const s = last ? -last : 1; arrow.position.set(cones[i].x - uz * s * .95, G.world.height(cones[i].x, cones[i].z) + .03, cones[i].z + ux * s * .95); } };
    const reset = () => { i = 0; last = 0; run = false; c.time = 0; const x = a.x - ux * 4.5, z = a.z - uz * 4.5; G.placePlayer(x, z, Math.atan2(-ux, -uz)); G.putBall(x + ux * 1.1, z + uz * 1.1); B.dribble = true; prev = -4; hud().score('0 of ' + n, 'Cones'); hud().clock(0, def.time); next(); };
    c.start = reset;
    c.tick = dt => {
      if (G.take('reset')) return reset();
      const s = along(B.p.x, B.p.z), q = side(B.p.x, B.p.z); if (!run && s > -1.2) { run = true; G.sfx('whistle'); }
      if (run) c.time += dt; hud().clock(c.time, def.time);
      while (i < n) { const p = along(cones[i].x, cones[i].z); if (s < p) break; if (prev < p + .001 || s >= p) { const w = Math.sign(q) || 1; if (Math.abs(q) > 4) { c.time += 2; hud().flash('Too wide. Two seconds added.'); } else if (last && w === last) { c.time += 2; hud().flash('Same side. Two seconds added.'); } else G.sfx('tick'); last = w; i++; hud().score(`${i} of ${n}`, 'Cones'); next(); } }
      prev = s;
      if (i >= n && s > L + 1) { const ok = c.time <= def.time; c.finish(ok, ok ? `Through in ${c.time.toFixed(1)} seconds.` : `${c.time.toFixed(1)} seconds. You need ${def.time} or faster.`); }
      if (c.time > def.time * 2.4) c.finish(false, 'Too slow this time.');
      if (Math.hypot(B.p.x - P.x, B.p.z - P.z) > 9 || Math.abs(q) > 12) { hud().flash('Ball lost. Start again.'); reset(); }
    };
  },

  /* take the ball past defenders and score */
  dribble(c, def) {
    c.gi = def.goal ?? 0; const g = G.world.goals[c.gi], f = G.goalFrame(g); c.keeper = makeKeeper(c.gi, Object.assign({ react: .3, speed: 2.5, reach: .75, error: .45, out: 1.1 }, def.keeper));
    const at = (o, l) => G.goalPoint(g, l, 0, o), pos = (def.defenders || [[30, -5], [27, 5], [19, 0]]).map(([o, l]) => { const p = at(o, l); return { x: p.x, z: p.z, yaw: g.yaw, zone: def.zone || 7.5 }; });
    const ds = makeDefenders(pos, def.rivals, def.speed || 4.3); let lost = 0, out = 0;
    attempts(c, Object.assign({ unit: 'Run' }, def), { setup() {
      lost = out = 0; ds.forEach(d => { d.x = d.hx; d.z = d.hz; d.vx = d.vz = d.stun = 0; }); c.keeper.reset(); const s = at(def.from || 44, 0); G.placePlayer(s.x, s.z, Math.atan2(f.fx, f.fz)); G.putBall(s.x - f.fx * 1.1, s.z - f.fz * 1.1); B.dribble = true;
    } });
    G.on.kick = () => { const d = (B.p.x - g.x) * f.fx + (B.p.z - g.z) * f.fz; if (d < 34 && G.predict(g)) { c.keeper.shot(); c.struck(); } };
    const tick = c.tick;
    c.tick = dt => {
      runDefenders(ds, dt, () => { if (c.live() && !lost) { lost = .01; hud().flash('Tackled.'); } });
      if (lost) { lost += dt; if (lost > .9) c.settle('Tackled.', false); }
      const o = (B.p.x - g.x) * f.fx + (B.p.z - g.z) * f.fz; if (c.live() && !P.has && B.v.length() < 1 && Math.hypot(B.p.x - P.x, B.p.z - P.z) > 14) { out += dt; if (out > 2) c.settle('Ball lost.', false); }
      if (o < -.6 && B.inGoal < 0 && c.live()) c.settle('Wide.', false);
      c.keeper.update(dt); tick(dt);
    };
  },

  /* as many goals as you can before the clock runs out */
  rush(c, def) {
    c.gi = def.goal ?? 0; const g = G.world.goals[c.gi], f = G.goalFrame(g); c.keeper = makeKeeper(c.gi, Object.assign({ react: .32, speed: 2.5, reach: .75, error: .5 }, def.keeper)); c.time = def.time || 60; c.score = 0; let idle = 0, k = 0;
    const show = () => hud().score(`${c.score} of ${def.need}`, 'Goals'); show();
    const serve = () => { const p = G.goalPoint(g, [-9, 8, 0, 12, -13, 4][k % 6], 0, [15, 17, 21, 14, 16, 12][k % 6]); k++; G.putBall(p.x, p.z); if (k === 1) behindBall(p, c.gi, 1.6); c.keeper.reset(); idle = 0; mark.position.set(p.x, G.world.height(p.x, p.z) + .03, p.z); B.dribble = true; };
    const mark = G.makeRing(.7); c.group.add(mark); c.start = serve;
    G.on.kick = () => { c.keeper.shot(); idle = .01; };
    G.on.goal = i => { if (i !== c.gi || c.time <= 0) return; c.score++; show(); hud().flash(c.score === def.need ? 'That is enough. Keep going!' : 'Goal!', true); G.sfx('goal', .7); G.world.cheer && G.world.cheer(.9); idle = 1; };
    c.tick = dt => { c.keeper.update(dt); mark.visible = !P.has && !idle; if (idle) { idle += dt; if (idle > 1.7) serve(); } c.time -= dt; hud().clock(c.time); if (c.time <= 0) c.finish(c.score >= def.need, `${c.score} ${c.score === 1 ? 'goal' : 'goals'} in ${def.time || 60} seconds.`); };
  }
};

/* ---------- runner ---------- */
G.challenge = null;
G.startChallenge = (def, done) => {
  if (G.challenge) G.stopChallenge();
  const c = { def, group: new THREE.Group(), tick() {}, start() {}, over: false }; G.world.group.add(c.group);
  const count = G.world.group.children.length; G.dyn.length = 0; G.on = {}; P.hold = false; P.face = null; G.kick.allow = true; G.noJump = false; G.take('jump'); G.take('tap');
  c.finish = (won, text) => { if (c.over) return; c.over = true; hud().clock(null); done(won, text, c); };
  kinds[def.kind](c, def);
  c.people = G.world.group.children.slice(count);
  c.stop = () => { c.end && c.end(); G.world.group.remove(c.group); c.keeper && G.world.group.remove(c.keeper.ch.group); c.people.forEach(o => G.world.group.remove(o)); G.dyn.length = 0; G.on = {}; P.hold = false; P.face = null; G.kick.allow = true; G.noJump = false; B.dribble = true; hud().score(null); hud().clock(null); };
  G.challenge = c; c.start(); return c;
};
G.stopChallenge = () => { if (G.challenge) { G.challenge.stop(); G.challenge = null; } };
G.tickChallenge = dt => { const c = G.challenge; if (c && !c.over) c.tick(dt); else if (c && c.keeper) c.keeper.update(dt); };
})();
