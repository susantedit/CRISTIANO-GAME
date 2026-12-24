/* Play-test bot. Load the page, paste or import this file in the console, then: await bot.chapter(0)
   It presses the real keys and steps the real game loop. It never sets a result by itself. */
window.bot = (() => {
  const G = window.G, D = G.dev, P = G.player, B = G.ball, log = [], S = 1 / 30;
  const key = (code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }));
  const real = ms => new Promise(r => setTimeout(r, ms));
  const step = n => { for (let i = 0; i < n; i++) G.step(S, false); };
  const tap = c => { key(c, 1); step(1); key(c, 0); };
  const say = s => { log.push(s); };
  const aimYaw = (x, z) => { G.cam.yaw = Math.atan2(-(x - P.x), -(z - P.z)); };
  function walk(x, z, r = 1.2, max = 60, run = true) { // straight line first, then sidestep whatever blocks the way
    const nav = G.makeNav(G.world), D0 = nav.field(x, z), path = nav.path(D0, P.x, P.z); if (!path) { say(`no route to ${x.toFixed(1)},${z.toFixed(1)}`); return false; }
    const gx = x, gz = z; let t = 0, stuck = 0, side = 1, det = 0, lx = P.x, lz = P.z; if (run) key('ShiftLeft', 1); key('KeyW', 1);
    while (Math.hypot(gx - P.x, gz - P.z) > r && t < max && D.mode === 'play') { const pp = nav.path(D0, P.x, P.z, 7) || [], q = nav.clear(P.x, P.z, gx, gz) || !pp.length ? { x: gx, z: gz } : pp[Math.min(3, pp.length - 1)]; aimYaw(q.x, q.z); if (det > 0) { G.cam.yaw += side * 1.25; det -= S; } step(1); t += S; stuck += S; if (stuck > .5) { if (Math.hypot(P.x - lx, P.z - lz) < .35) { det = .9 + Math.random() * 1.4; side = Math.random() < .5 ? -1 : 1; } lx = P.x; lz = P.z; stuck = 0; } }
    key('KeyW', 0); key('ShiftLeft', 0); step(6); return Math.hypot(x - P.x, z - P.z) <= r + .6 || D.mode !== 'play';
  }
  function aim(x, y, z) { // turn the camera until the cross sits on a point
    for (let i = 0; i < 40; i++) { const c = G.camera.position, dx = x - c.x, dy = y - c.y, dz = z - c.z; G.cam.yaw = Math.atan2(-dx, -dz); G.cam.pitch = Math.max(-.75, Math.min(.55, Math.atan2(dy, Math.hypot(dx, dz)))); step(1); }
  }
  function shoot(power, bend) { key('KeyF', 1); if (bend) key(bend, 1); step(Math.round(power * .95 / S)); key('KeyF', 0); step(1); if (bend) key(bend, 0); step(2); }
  const page = t => { const b = [...document.querySelectorAll('#page button')].find(b => b.textContent.startsWith(t)); if (b) b.click(); return !!b; };
  async function until(f, ms = 9000) { const t = performance.now(); while (!f() && performance.now() - t < ms) await real(30); return f(); }
  const goalOf = c => G.world.goals[c.gi];
  async function challenge(id) {
    const s = D.spots.find(s => s.kind === 'task' && s.t.id === id); if (!walk(s.x, s.z, 1.5)) return say('CANNOT REACH ' + id);
    tap('KeyE'); step(2); const c = G.challenge; if (!c) return say('DID NOT START ' + id); const seen = [], f0 = G.ui.flash; G.ui.flash = m => { seen.push(m); f0(m); }; const kind = c.def.kind; let t = 0, n = 0;
    while (!c.over && t < 200) {
      if (kind === 'slalom') { const k = G.world.cones, a = k[0], b = k[k.length - 1], L = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / L, uz = (b.z - a.z) / L; const al = (B.p.x - a.x) * ux + (B.p.z - a.z) * uz; let i = k.findIndex(q => (q.x - a.x) * ux + (q.z - a.z) * uz > al - .1); let tx, tz; if (i < 0) { tx = b.x + ux * 4; tz = b.z + uz * 4; } else { const sd = i % 2 ? -1 : 1; tx = k[i].x - uz * sd * .95 + ux * .2; tz = k[i].z + ux * sd * .95 + uz * .2; } aimYaw(tx, tz); key('KeyW', 1); step(1); t += S; continue; }
      if (kind === 'cross') { step(1); t += S; const r = c.group.children[0], q = c.group.children[1]; if (!r.visible) continue; const g = goalOf(c); if (Math.hypot(r.position.x - P.x, r.position.z - P.z) < .5) { const p = G.goalPoint(g, (n % 2 ? 1 : -1) * 2.9, 1); const c0 = G.camera.position; G.cam.yaw = Math.atan2(-(p.x - c0.x), -(p.z - c0.z)); G.cam.pitch = Math.atan2(p.y - c0.y, Math.hypot(p.x - c0.x, p.z - c0.z)); } else { G.cam.yaw = Math.atan2(-(g.x - P.x), -(g.z - P.z)); G.cam.pitch = .06; } const dx = r.position.x - P.x, dz = r.position.z - P.z; if (Math.hypot(dx, dz) > .35 && !P.hold) { const y = G.cam.yaw, f = -dx * Math.sin(y) - dz * Math.cos(y), s2 = dx * Math.cos(y) - dz * Math.sin(y); key('KeyW', f > .15); key('KeyS', f < -.15); key('KeyD', s2 > .15); key('KeyA', s2 < -.15); } else ['KeyW', 'KeyS', 'KeyA', 'KeyD'].forEach(k => key(k, 0)); if (q.scale.x < 1.75 && B.v.length() > 5 && !P.hold && !P.ch.busy) { n++; tap('Space'); } continue; }
      const g = goalOf(c), f = G.goalFrame(g), d = (B.p.x - g.x) * f.fx + (B.p.z - g.z) * f.fz, near = Math.hypot(B.p.x - P.x, B.p.z - P.z);
      const range = kind === 'dribble' ? 15 : kind === 'rush' ? 24 : 99;
      if (B.v.length() < (kind === 'dribble' || kind === 'rush' ? 99 : 1.5) && near < 1.6 && d < range && d > 0 && !P.ch.busy && !G.kick.pending && !(c.keeper && c.keeper.plan) && B.cool === 0) {
        key('KeyW', 0); let p; if (kind === 'targets') { const q = c.group.children.find(m => m.visible && m.material.map && !m.userData.hit && Math.abs(m.rotation.x) < .01); if (!q) { step(1); t += S; continue; } p = q.position; } else p = G.goalPoint(g, (n % 2 ? 1 : -1) * g.w * (kind === 'dribble' ? .36 : .43), kind === 'freekick' ? 2 : [1.9, .4][n % 2]);
        aim(p.x, p.y, p.z); shoot(kind === 'penalties' ? .62 : kind === 'targets' ? .5 : .68, null); n++; step(20); t += 1.5;
      } else if (kind === 'dribble' && near < 2.5) { let vx = -f.fx * 1.1, vz = -f.fz * 1.1; const lat = (P.x - g.x) * f.rx + (P.z - g.z) * f.rz; vx -= f.rx * lat * .03; vz -= f.rz * lat * .03; G.dyn.forEach((o, k) => { if (!k) return; const ax = P.x - o.x, az = P.z - o.z, q = Math.hypot(ax, az); if (q < 9) { const w = 7 / (q * q + .5), s = Math.sign(ax * f.rx + az * f.rz) || 1; vx += (ax / q * .4 + f.rx * s) * w; vz += (az / q * .4 + f.rz * s) * w; } }); aimYaw(P.x + vx, P.z + vz); key('KeyW', 1); key('ShiftLeft', 1); step(1); t += S; }
      else if (near > 1.3 && !P.hold && B.v.length() < 6) { aimYaw(B.p.x, B.p.z); key('KeyW', 1); key('ShiftLeft', 1); step(1); t += S; } else { key('KeyW', 0); step(1); t += S; }
    }
    ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ShiftLeft'].forEach(k => key(k, 0)); const res = document.querySelector('#sc').textContent; await until(() => D.mode === 'page', 4000); const txt = [...document.querySelectorAll('#page h2,#page p')].map(e => e.textContent).join(' | '); say(`${id}: ${res} -> ${txt} (${n} shots, ${t.toFixed(0)}s) [${seen.join(' ')}]`); G.ui.flash = f0; return txt.startsWith('Done');
  }
  async function only(i, id) { G.manual = true; D.play(i, true); await until(() => D.mode === 'play', 20000); log.length = 0; await challenge(id); page('Carry on') || page('Leave it'); return [...log]; }
  async function chapter(i, o = {}) {
    log.length = 0; G.manual = true; const t0 = performance.now(); if (!o.stay) { D.play(i); await until(() => D.mode === 'cine' || D.mode === 'play', 25000); const load = Math.round(performance.now() - t0); await until(() => { D.skip(); return D.mode === 'play'; }, 15000); say(`${D.CH[i].id}: ready in ${load} ms, mode ${D.mode}`); }
    if (D.mode !== 'play') return log;
    for (const s of D.spots.filter(s => s.kind === 'mem' || s.kind === 'photo' || s.kind === 'exhibit')) { const nm = s.m ? s.m.id : s.d ? s.d.id : s.id, ok = walk(s.x, s.z, .9); if (!ok) { say('UNREACHABLE ' + nm); continue; } tap('KeyE'); step(1); if (D.mode !== 'card') { say(`NO CARD ${nm}, near ${D.near && D.near.label}`); continue; } D.closeCard(); step(2); }
    say('boards read: ' + (D.save.mem[D.CH[i].id] || []).length);
    for (const t of D.CH[i].tasks) { if ((D.save.won[D.CH[i].id] || []).includes(t.id)) continue; const a = G.world.anchors[t.at];
      if (t.type === 'reach') { walk(a.x, a.z, 1); say(t.id + ': ' + (D.save.won[D.CH[i].id] || []).includes(t.id)); }
      else if (t.type === 'ball') { walk(B.p.x, B.p.z, .5); step(5); say('ball: ' + (D.save.won[D.CH[i].id] || []).includes(t.id)); }
      else if (t.type === 'carry') { const ok = walk(a.x, a.z, 3); step(3); say(`carry: reached ${ok}, done ${(D.save.won[D.CH[i].id] || []).includes(t.id)}, ball ${Math.hypot(B.p.x - P.x, B.p.z - P.z).toFixed(1)} m away`); }
      else if (t.type === 'visit') { for (const k of t.at) { const s = D.spots.find(s => s.kind === 'visit' && s.t === t && s.k === k), id = t.id + ':' + k, done = () => (D.save.won[D.CH[i].id] || []).includes(id); if (!s) { say('CANNOT REACH missing ' + id); continue; } if (done()) continue; walk(s.x, s.z, t.act ? .9 : 1.3); step(2); if (t.act && !done()) { tap('KeyE'); step(1); } await until(() => { step(3); return done() && D.mode === 'play'; }, 9000); say(`${id}: ${done()}`); } }
      else if (t.type === 'do') { const s = D.spots.find(s => s.kind === 'task' && s.t === t); walk(s.x, s.z, 1.2); tap('KeyE'); await until(() => { step(3); return D.mode === 'card'; }, ((t.hold || 1.2) + 6) * 1000); D.closeCard(); step(3); say(t.id + ': ' + (D.save.won[D.CH[i].id] || []).includes(t.id)); }
      else if (t.type === 'boards') say('boards: ' + (D.save.won[D.CH[i].id] || []).includes(t.id));
      else if (t.type === 'play') { let ok = false; for (let k = 0; k < 3 && !ok; k++) { ok = await challenge(t.id); if (ok) page('Carry on'); else if (k < 2) { page('Carry on') || page('Leave it'); step(3); } else page('Carry on'); } step(4); }
      else if (t.type === 'lift' || t.type === 'table') { const s = D.spots.find(s => s.t === t); walk(s.x, s.z, 1.2); tap('KeyE'); if (t.type === 'lift') { for (let k = 0; k < 30; k++) step(3); await real(300); D.skip(); } else { step(1); page('Back to'); } await until(() => D.mode === 'play', 9000); step(3); say(t.id + ': ' + (D.save.won[D.CH[i].id] || []).includes(t.id)); }
    }
    if (o.exit !== false) { const e = D.spots.find(s => s.kind === 'exit'); if (e) { say('exit reached: ' + walk(e.x, e.z, 1.4)); tap('KeyE'); step(1); say('after exit: ' + D.mode + ' ' + (document.querySelector('#page h2') || {}).textContent); } }
    return log;
  }
  return { only, chapter, walk, challenge, step, tap, key, aim, shoot, page, until, log };
})();
