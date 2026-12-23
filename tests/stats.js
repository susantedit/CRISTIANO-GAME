/* Difficulty check: takes many real shots and counts what happened. */
window.shotStats = async (id, shots, plan) => {
  const G = window.G, D = G.dev, B = G.ball, P = G.player, s = D.CH.flatMap(c => c.tasks.map(t => [c, t])).find(([c, t]) => t.id === id && c.id === D.save.last)[1];
  const def = Object.assign({}, s.def(G.world), { need: 999, kicks: 1e6 }), out = {}, f0 = G.ui.flash; let last = ''; G.ui.flash = m => { last = last && /Off the frame/.test(m) ? last : m; };
  const c = G.startChallenge(def, () => {}); bot.step(3);
  for (let n = 0; n < shots; n++) {
    let k = 0; while (!(c.live() && P.hold && !P.ch.busy && B.v.length() < .05) && k++ < 300) bot.step(1); bot.step(6);
    const g = G.world.goals[c.gi], [side, y, pow, bend] = plan(n), p = G.goalPoint(g, side * g.w / 2, y); last = ''; bot.aim(p.x, p.y, p.z); bot.shoot(pow, bend); k = 0; const s0 = c.tries; while (c.tries === s0 && k++ < 200) bot.step(1); out[last] = (out[last] || 0) + 1; if (n % 6 === 5) await new Promise(r => setTimeout(r, 0));
  }
  G.ui.flash = f0; G.stopChallenge(); return out;
};
