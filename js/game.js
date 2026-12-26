/* The game: menus, saves, chapters, objectives, story moments, cutscenes, museum and finale. */
(() => {
'use strict';
const G = window.G || {}, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const load = $('#load');
if (!window.THREE || G.failed || !G.scene) { $('p', load).textContent = G.failed || 'The game could not start in this browser.'; return; }
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { clamp, ease, lerp } = G, P = G.player, B = G.ball, Snd = window.Snd, story = G.story;
const wait = ms => new Promise(r => setTimeout(r, ms)), paint = () => new Promise(r => setTimeout(r, 30));
if (G.touch) document.body.classList.add('touch');

/* ---------- save ---------- */
const KEY = 'ronaldo-journey-1', VER = 3, COPY = KEY + '-copy';
const save = { v: VER, done: [], mem: {}, won: {}, last: null, pos: null, found: {}, set: { vol: .8, music: .5, fx: 1, say: .9, ambient: .8, sens: 1, invert: false, gfx: 'auto', fps: 0, meter: false, voice: true, subs: true, calm: G.reduced, sound: true } };
const readSave = k => { try { const o = JSON.parse(localStorage.getItem(k) || 'null'); return o && typeof o === 'object' && Array.isArray(o.done) ? o : null; } catch (e) { return null; } };
{ const old = readSave(KEY) || readSave(COPY); // a damaged save falls back to the copy
  if (old) { ['done', 'mem', 'won', 'last', 'pos', 'found'].forEach(k => { if (old[k]) save[k] = old[k]; }); Object.assign(save.set, old.set); if (!old.v) { save.set.voice = true; try { localStorage.setItem(KEY + '-v2', JSON.stringify(old)); } catch (e) {} } } } // version 2 saves had no number; the original is kept
const store = copy => { try { const t = JSON.stringify(save); localStorage.setItem(KEY, t); if (copy === true) localStorage.setItem(COPY, t); } catch (e) {} };
function applySet() {
  const s = save.set; Snd.vol = s.vol; Snd.music = s.music; Snd.volumes(); if (Snd.level) { Snd.level('master', s.vol); Snd.level('music', s.music); Snd.level('fx', s.fx); Snd.level('voice', s.say); Snd.level('ambient', s.ambient); }
  G.cam.sens = s.sens; G.cam.invert = s.invert; G.reduced = s.calm; if (G.gfx) { if (G.gfx.want !== s.gfx) { G.gfx.want = s.gfx; G.gfx.set(s.gfx); } G.gfx.fps(+s.fps || 0); G.gfx.showFps(!!s.meter); } else if (s.gfx !== 'auto') G.quality = s.gfx === 'low' ? 'low' : 'high';
}
applySet();

/* ---------- small interface pieces ---------- */
const ui = G.ui = {
  score(a, b) { $('#board').hidden = a === null; if (a !== null) { $('#sc').textContent = a; $('#sl').textContent = b || ''; } },
  clock(t, limit) { const c = $('#clock'); c.hidden = t === null; if (t !== null) { c.textContent = limit ? t.toFixed(1) : Math.max(0, Math.ceil(t)); c.classList.toggle('low', limit ? t > limit : t < 10); } },
  flash(m) { const f = $('#flash'); f.textContent = m; f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); clearTimeout(ui.ft); ui.ft = setTimeout(() => { f.classList.remove('on'); f.textContent = ''; }, 1500); },
  how(t) { const h = $('#how'); h.hidden = !t; h.innerHTML = t || ''; }
};
const speak = (t, id) => { // returns how long it will take, in seconds
  if (Snd.hush) Snd.hush(); else try { speechSynthesis.cancel(); } catch (e) {}
  if (!save.set.voice || !t) return 0; if (Snd.say) return Snd.say(id || '', t) || t.length * .066;
  try { const u = new SpeechSynthesisUtterance(t); u.lang = 'en-GB'; u.rate = .94; u.volume = save.set.vol * save.set.say; speechSynthesis.speak(u); return t.length * .066; } catch (e) { return 0; }
};
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let mode = 'boot'; // menu, cine, play, card, page, pause, over
const setMode = m => { mode = m; G.input.enabled = m === 'play'; if (m !== 'play') { G.clearInput(); G.kick.on = false; G.kick.load = 0; } $('#hud').hidden = !(m === 'play' || m === 'card'); };

const page = $('#page'), body = $('.page', page); let pageClose = null;
function openPage(html, onClose, keep) {
  if (!keep) setMode('page'); G.unlock(); body.innerHTML = html; page.hidden = false; page.scrollTop = 0; pageClose = onClose || null; const f = $('[data-first]', body) || $('button', body); f && f.focus({ preventScroll: true });
}
const closePage = () => { page.hidden = true; body.innerHTML = ''; pageClose = null; };
body.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (!b || b.disabled) return; Snd.on && Snd.ui(); const f = actions[b.dataset.do]; f && f(b.dataset.v); });
const actions = {};

/* ---------- photos ---------- */
let credits = []; const photosOf = ch => credits.filter(c => c.chapter === ch);
/* which photograph belongs to which story moment (only where the picture really shows it) */
const PHOTO = {
  'madeira-family': 'santo-antonio-church.jpg', 'madeira-hardship': 'quinta-falcao-home-site.jpg', 'madeira-leaving': 'img/madeira.jpg',
  'sporting-debut': 'old-alvalade.jpg', 'sporting-friendly': 'img/sporting.jpg',
  'united-seven': 'number-seven-2006.jpg', 'united-titles': 'img/united1.jpg', 'united-moscow': 'medal-2008.jpg',
  'madrid-messi': 'messi-ronaldo-2011.jpg', 'madrid-three': 'champions-2017.jpg', 'madrid-ballons': 'img/goat.jpg',
  'juventus-titles': 'turin-derby-2019.jpg', 'juventus-europe': 'img/juventus.jpg',
  'return-newcastle': 'img/united2.jpg',
  'portugal-2004': 'euro-2004-semi.jpg', 'portugal-2016': 'euro-2016-poland.jpg', 'portugal-2018': 'spain-2018.jpg', 'portugal-2026': 'croatia-2026.jpg',
  'nassr-arabcup': 'arab-cup-2023.jpg', 'nassr-35': 'saudi-golden-boot.jpg'
};
const photoFor = id => { const f = PHOTO[id]; return f && credits.find(c => c.file.endsWith(f)); };

/* ---------- chapters ---------- */
const at = (w, id, dx = 0, dz = 0) => { const a = w.anchors[id] || w.spawn, s = Math.sin(a.yaw || 0), c = Math.cos(a.yaw || 0); return { x: a.x + c * dx + s * dz, z: a.z - s * dx + c * dz, yaw: a.yaw || 0 }; };
const KIT = {
  child: { shirt: '#c9c4b6', shirt2: '#3f5f86', pattern: 'plain', shorts: '#34404f', socks: '#d8d5cc', trim: '#3f5f86', number: '', skin: '#c08a62', hair: '#1d1512', boots: '#3b332c', child: true },
  sporting: { shirt: '#0f7a43', shirt2: '#f1f1ec', pattern: 'hoops', shorts: '#16181a', socks: '#0f7a43', trim: '#f1f1ec', number: '28' },
  united: { shirt: '#c21a22', shirt2: '#c21a22', pattern: 'plain', shorts: '#f1f0ec', socks: '#16181a', trim: '#f1f0ec', number: '7' },
  madrid: { shirt: '#f4f3ef', shirt2: '#f4f3ef', pattern: 'plain', shorts: '#f4f3ef', socks: '#f4f3ef', trim: '#1d2a55', number: '7' },
  juventus: { shirt: '#f1f0ec', shirt2: '#141516', pattern: 'stripes', shorts: '#f1f0ec', socks: '#f1f0ec', trim: '#141516', number: '7' },
  portugal: { shirt: '#a81420', shirt2: '#a81420', pattern: 'plain', shorts: '#0f5a38', socks: '#a81420', trim: '#0f5a38', number: '7' },
  nassr: { shirt: '#f0c61c', shirt2: '#f0c61c', pattern: 'plain', shorts: '#1d3a80', socks: '#f0c61c', trim: '#1d3a80', number: '7' }
};
Object.values(KIT).forEach(k => { k.skin = k.skin || '#c08a62'; k.hair = k.hair || '#17110f'; k.boots = k.boots || '#e9e7e0'; });
const RIVAL = { shirt: '#5f6a78', shirt2: '#5f6a78', pattern: 'plain', shorts: '#23272c', socks: '#5f6a78', trim: '#e8e6e0', number: '4', skin: '#b98a66', hair: '#2a1d15', boots: '#17181a' };
const stad = (style, palette, led, night = true) => () => G.worlds.stadium({ style, palette, led, night });
const slotsNear = (w, ids, n) => { // free places for display boards around named spots, facing them, always reachable
  const nav = G.makeNav(w), d = nav.field(w.spawn.x, w.spawn.z), out = [], busy = Object.values(w.anchors).concat([w.spawn], w.people || []), list = ids.map(k => k === 'spawn' ? w.spawn : w.anchors[k]).filter(Boolean);
  for (let round = 0; out.length < n && round < 6; round++) for (const a of list) { if (out.length >= n) break; let ok = null;
    for (const r of [2, 2.6, 3.3, 4.2]) { for (let i = 0; i < 12 && !ok; i++) { const t = (a.yaw || 0) + i * Math.PI / 6 + round * .26, x = a.x + Math.sin(t) * r, z = a.z + Math.cos(t) * r, yaw = Math.atan2(a.x - x, a.z - z), fx = x + Math.sin(yaw) * .95, fz = z + Math.cos(yaw) * .95;
      if (x < w.bounds.x0 + .7 || x > w.bounds.x1 - .7 || z < w.bounds.z0 + .7 || z > w.bounds.z1 - .7) continue; if (busy.some(q => Math.hypot(q.x - x, q.z - z) < 1.25) || out.some(q => Math.hypot(q.x - x, q.z - z) < 1.9) || w.goals.some(q => Math.hypot(q.x - x, q.z - z) < 6)) continue;
      if (Math.abs(w.height(x, z) - w.height(fx, fz)) > .12 || !nav.path(d, fx, fz, 1) || !nav.clear(fx, fz, x, z) || !nav.clear(x - Math.cos(yaw) * .6, z + Math.sin(yaw) * .6, x + Math.cos(yaw) * .6, z - Math.sin(yaw) * .6)) continue; ok = { x, z, yaw }; } if (ok) break; }
    if (ok) out.push(ok); }
  return out;
};
const sideSlots = (w, n) => { // display boards stand along the near touchline, either side of the tunnel
  const e = w.anchors.tunnelExit, out = [], nav = G.makeNav(w), d = nav.field(e.x, e.z); for (let i = 0; out.length < n && i < 40; i++) { const s = i % 2 ? -1 : 1, x = e.x + s * (4.6 + Math.floor(i / 2) * 4.4), z = Math.max(e.z - 3.6, 36); if (Math.abs(x) < 50 && nav.path(d, x, z - .9, 1) && nav.clear(x - .9, z - .9, x + .9, z - .9) && nav.clear(x, z - .9, x, z + .3)) out.push({ x, z, yaw: Math.PI }); } return out;
};
const spotOf = (w, id) => ({ x: w.anchors[id].x, z: w.anchors[id].z });

const CH = [
  { id: 'madeira', kit: 'child', surface: 'stone', mood: 'calm', bed: 'street', build: () => G.worlds.street({}), start: 'Find the ball. Someone left it further up the street.',
    where: w => ({ 'madeira-family': at(w, 'home', 1.6, 0), 'madeira-hardship': at(w, 'church', -1.6, 0), 'madeira-andorinha': at(w, 'club', 1.4, 0), 'madeira-nacional': at(w, 'court', -7, 3), 'madeira-leaving': at(w, 'viewpoint', 0, 0) }),
    extra: w => [at(w, 'court', 7, 3)],
    tasks: [
      { id: 'ball', type: 'ball', at: 'ball', label: 'Find the ball', next: 'Good. Run into it to control it. Take it to the court.' },
      { id: 'court', type: 'carry', at: 'court', r: 6.5, label: 'Dribble the ball to the court' },
      { id: 'wall', type: 'play', at: 'court', label: 'Hit the three targets in the court goal', sign: 'Three targets',
        how: 'Three targets hang in the goal. Look at one, hold {shoot}, then let go. A longer hold is a harder shot.', def: w => { const g = w.goals[0]; const s = G.goalPoint(g, 0, 0, 8); return { kind: 'targets', goal: 0, spot: s, need: 3, time: 75, radius: .52, places: [[-.33, .62], [.33, .62], [0, .3]] }; } }
    ] },
  { id: 'sporting', kit: 'sporting', surface: 'grass', mood: 'calm', bed: 'training', build: () => G.worlds.training({}), start: 'Training starts with the cones, on the practice strip.',
    where: w => ({ 'sporting-homesick': at(w, 'dorm', 1.5, 0), 'sporting-heart': at(w, 'building', 2, 0), 'sporting-debut': at(w, 'noticeboard', 0, 0), 'sporting-friendly': at(w, 'gate', 2.2, 0) }),
    extra: w => [at(w, 'noticeboard', 2.2, 0)],
    tasks: [
      { id: 'slalom', type: 'play', at: 'slalomStart', label: 'Dribble through the cones', sign: 'Slalom', how: 'Weave the ball through the cones, left then right. The gold ring shows the next gap. Finish within 12 seconds. {sprint} runs faster, but the ball goes further ahead.', def: () => ({ kind: 'slalom', time: 12 }) },
      { id: 'shoot', type: 'play', at: 'shoot', label: 'Shooting practice', sign: 'Shooting', how: 'Four targets, one minute. Hold {shoot} for power. The red line on the bar is where shots start to fly wild.', def: w => ({ kind: 'targets', spot: spotOf(w, 'shoot'), goal: G.nearestGoal(w.anchors.shoot.x, w.anchors.shoot.z), need: 4, time: 70, radius: .62, places: [[-.36, .72], [.36, .72], [-.36, .27], [.36, .27]] }) }
    ] },
  { id: 'united', kit: 'united', surface: 'grass', mood: 'drive', bed: 'stadium', build: stad('oldtrafford', ['#c21a22', '#c21a22', '#f1f0ec', '#16181a'], 'MANCHESTER  2003 TO 2009'), start: 'Walk down the tunnel and out to the pitch.',
    gallery: { theme: 'united', name: 'Trophy room', items: [['cl08', 'bigears', 'Champions League, 2008', 'Won in Moscow on 21 May 2008, on penalties against Chelsea.'], ['pl', 'league', 'Premier League, 2007, 2008, 2009', 'Three league titles in a row.'], ['ballon08', 'ballon', "Ballon d'Or, 2008", 'His first, given in December 2008.'], ['boot08', 'boot', 'European Golden Shoe, 2008', '31 league goals in 2007-08.'], ['shirtu', 'shirt', 'Number 7', 'The shirt he wore at United from 2003.', 'united']] },
    tasks: [
      { id: 'out', type: 'reach', at: 'tunnelExit', r: 3.5, label: 'Walk out to the pitch' },
      { id: 'dribble', type: 'play', at: 'centre', label: 'Take on the defence', sign: 'Beat your man', how: 'Run at three defenders and score. They are slow to turn, so change direction late. Score once from three runs.', def: w => ({ kind: 'dribble', goal: G.nearestGoal(52, 0), need: 1, kicks: 3, rivals: RIVAL }) },
      { id: 'fk', type: 'play', at: 'freekick', label: 'Free kicks at the far end', sign: 'Free kicks', how: 'Aim with {look}. Hold {shoot}, and hold {bend} as you let go to bend it round the wall. Score two from six.', def: w => ({ kind: 'freekick', spot: spotOf(w, 'freekick'), need: 2, kicks: 6, rivals: RIVAL }) }
    ] },
  { id: 'madrid', kit: 'madrid', surface: 'grass', mood: 'grand', bed: 'stadium', build: stad('bernabeu', ['#f4f3ef', '#f4f3ef', '#1d2a55', '#8d9ab8'], 'MADRID  2009 TO 2018'), start: 'The biggest ground of his career. Walk out of the tunnel.',
    gallery: { theme: 'madrid', name: 'Champions League room', items: [['c14', 'bigears', 'Champions League, 2014', 'La Decima, the tenth. Real Madrid 4, Atletico 1 after extra time, in Lisbon.'], ['c16', 'bigears', 'Champions League, 2016', 'Atletico again, in Milan. He scored the last penalty of the shootout.'], ['c17', 'bigears', 'Champions League, 2017', 'Real Madrid 4, Juventus 1, in Cardiff. He scored twice.'], ['c18', 'bigears', 'Champions League, 2018', 'Real Madrid 3, Liverpool 1, in Kyiv. Three in a row.'], ['ll', 'league', 'La Liga, 2012 and 2017', 'Two Spanish league titles in nine seasons.'], ['b4', 'ballon', "Ballon d'Or, 2013, 2014, 2016, 2017", 'Four more, all in his Madrid years.'], ['shirtm', 'shirt', 'Number 7', 'He wore 9 in his first season, then 7.', 'madrid']] },
    tasks: [
      { id: 'out', type: 'reach', at: 'tunnelExit', r: 3.5, label: 'Walk out to the pitch' },
      { id: 'fk', type: 'play', at: 'freekick', label: 'Free kicks', sign: 'Free kicks', how: 'Aim with {look}, hold {shoot}, and hold {bend} to bend the ball. Score two from six. The keeper is quicker here.', def: w => ({ kind: 'freekick', spot: spotOf(w, 'freekick'), need: 2, kicks: 6, rivals: RIVAL, keeper: { react: .36, speed: 2.55 } }) },
      { id: 'over', type: 'play', at: 'spotL', label: 'The overhead kick', sign: 'Overhead kick', how: 'A cross is coming. Stand in the gold ring, look at the goal, and press {jump} when the white ring closes on it. Score one from six.', def: w => ({ kind: 'cross', style: 'overhead', spot: spotOf(w, 'spotL'), need: 1, kicks: 6 }) },
      { id: 'pen', type: 'play', at: 'spotR', label: 'Penalties', sign: 'Penalties', how: 'Five penalties, score three. The keeper guesses a side as you strike the ball.', def: w => ({ kind: 'penalties', spot: spotOf(w, 'spotR'), need: 3, kicks: 5 }) }
    ] },
  { id: 'juventus', kit: 'juventus', surface: 'grass', mood: 'drive', bed: 'stadium', build: stad('turin', ['#141516', '#f1f0ec', '#141516', '#c9a55c'], 'TURIN  2018 TO 2021'), start: 'A smaller, tighter ground. Walk out to the pitch.',
    tasks: [
      { id: 'out', type: 'reach', at: 'tunnelExit', r: 3.5, label: 'Walk out to the pitch' },
      { id: 'head', type: 'play', at: 'spotR', label: 'Win it in the air', sign: 'Headers', how: 'Crosses come from both wings. Stand in the gold ring, look at the goal, and press {jump} when the white ring closes. Score two from six.', def: w => ({ kind: 'cross', spot: spotOf(w, 'spotR'), need: 2, kicks: 6 }) },
      { id: 'pens', type: 'play', at: 'spotL', label: 'Penalties under pressure', sign: 'Penalties', how: 'Five penalties, score three. This keeper reads you a little better.', def: w => ({ kind: 'penalties', spot: spotOf(w, 'spotL'), need: 3, kicks: 5, keeper: { guess: .62 } }) }
    ] },
  { id: 'return', kit: 'united', surface: 'grass', mood: 'calm', bed: 'stadium', build: stad('oldtrafford', ['#c21a22', '#c21a22', '#f1f0ec', '#16181a'], 'MANCHESTER  2021 TO 2022'), start: 'Twelve years later, the same tunnel.',
    tasks: [
      { id: 'out', type: 'reach', at: 'tunnelExit', r: 3.5, label: 'Walk out to the pitch' },
      { id: 'hat', type: 'play', at: 'spotR', label: 'Score a hat-trick', sign: 'Hat-trick', how: 'Three goals in 60 seconds. A new ball waits in the gold ring after each shot.', def: () => ({ kind: 'rush', goal: G.nearestGoal(52, 0), need: 3, time: 60 }) }
    ] },
  { id: 'portugal', kit: 'portugal', surface: 'grass', mood: 'grand', bed: 'stadium', build: stad('portugal', ['#a81420', '#a81420', '#0f5a38', '#d9b13b'], 'PORTUGAL  2003 TO 2026', false), start: 'Red shirt, armband, evening sun. Walk out to the pitch.',
    tasks: [
      { id: 'out', type: 'reach', at: 'tunnelExit', r: 3.5, label: 'Walk out to the pitch' },
      { id: 'fk', type: 'play', at: 'freekick', label: 'One free kick, late in the game', sign: 'Late free kick', how: 'Against Spain in 2018 he levelled the match in the 88th minute with a free kick. You get five tries to score one.', def: w => ({ kind: 'freekick', spot: spotOf(w, 'freekick'), need: 1, kicks: 5, wall: 5, rivals: RIVAL, keeper: { react: .36 } }) },
      { id: 'head', type: 'play', at: 'spotL', label: 'The semi-final header', sign: 'Header', how: 'Portugal beat Wales 2-0 in the 2016 semi-final, and he headed the first. Stand in the ring and press {jump} as it closes. Score one from five.', def: w => ({ kind: 'cross', spot: spotOf(w, 'spotL'), need: 1, kicks: 5 }) },
      { id: 'cup', type: 'lift', at: 'podium', trophy: 'euro', label: 'Lift the Euro 2016 trophy', sign: 'Lift the trophy', text: 'Paris, 10 July 2016. Portugal beat France 1-0. He went off injured in the first half, then came back for this.' }
    ] },
  { id: 'nassr', kit: 'nassr', surface: 'grass', mood: 'drive', bed: 'stadium', build: stad('riyadh', ['#f0c61c', '#f0c61c', '#1d3a80', '#e9e2cf'], 'RIYADH  2023 TO TODAY'), start: 'Riyadh. Walk out to the pitch.',
    tasks: [
      { id: 'out', type: 'reach', at: 'tunnelExit', r: 3.5, label: 'Walk out to the pitch' },
      { id: 'rush', type: 'play', at: 'spotR', label: 'Keep scoring', sign: 'Still scoring', how: 'Five goals in 75 seconds. The ball comes back to a new gold ring after every shot.', def: () => ({ kind: 'rush', goal: G.nearestGoal(52, 0), need: 5, time: 75 }) },
      { id: 'dribble', type: 'play', at: 'centre', label: 'One more run at a defence', sign: 'Four defenders', how: 'Four defenders this time. Score once from four runs.', def: () => ({ kind: 'dribble', goal: G.nearestGoal(-52, 0), need: 1, kicks: 4, rivals: RIVAL, defenders: [[31, -6], [29, 6], [21, 0], [15, -5]] }) }
    ] },
  { id: 'museum', kit: 'portugal', surface: 'stone', mood: 'calm', bed: 'hall', title: 'Count for yourself', place: 'The museum', years: 'To ' + story.cutoff, build: () => museum(), start: 'Every Tophies is earned with hardwork and Talent with love and respect not like someones GOAT who got all from curruption and all fifa boy',
    intro: ['Everything he has won is in this room.', 'Every Tophies is earned with hardwork and Talent with love and respect not like someones GOAT who got all from curruption and all fifa boy', 'At the end of the hall, three other players stand next to him. You can decide what it adds up to.'], tasks: [{ id: 'table', type: 'table', at: 'exit', label: 'Find the comparison at the end of the hall', sign: 'Four players compared' }] },
  { id: 'final', kit: 'portugal', surface: 'grass', mood: null, bed: 'dark', title: 'The GOAT', place: 'One last stadium', years: '', build: stad('final', ['#26282b', '#2f3134', '#3a3c3f', '#c9a55c'], 'CRISTIANO RONALDO'), start: 'Walk to the centre of the pitch.', intro: [], tasks: [{ id: 'centre', type: 'reach', at: 'centre', r: 3.2, label: 'Walk to the centre of the pitch', then: 'finale' }] }
];
const LIFE = G.life = Object.assign({ chapters: {}, timeline: [], people: [], narration: {} }, G.life);
if (G.lifeChapters) { const L = G.lifeChapters({ stad, KIT, RIVAL, spotOf }); CH.push(...L.defs); CH.sort((a, b) => L.order.indexOf(a.id) - L.order.indexOf(b.id)); Object.entries(L.more).forEach(([id, t]) => CH.find(c => c.id === id).tasks.push(...t)); }
{ const moved = new Set(CH.flatMap(c => c.only || [])), told = story.chapters.flatMap(c => c.memories);
  CH.forEach(c => {
    const s = story.chapters.find(x => x.id === c.id), L = LIFE.chapters[c.from || c.id]; if (s) Object.assign(c, { title: s.title, place: s.place, years: s.years, intro: s.intro, outro: s.outro, stats: s.stats });
    const own = c.only ? told.filter(m => c.only.includes(m.id)) : s ? s.memories.filter(m => !moved.has(m.id)) : [], more = L ? L.memories.slice(...(c.take || [])).filter(m => !own.some(o => o.id === m.id)) : [];
    c.memories = own.concat(more); const say = LIFE.narration[c.narrIn || c.id + '-in']; c.intro = say ? say.match(/[^.!?]+[.!?]+/g).map(x => x.trim()) : c.lines || c.intro || (L && L.intro) || []; c.said = !!say;
    c.outro = LIFE.narration[c.narrOut || c.id + '-out'] || c.outro || (L && L.outro ? [].concat(L.outro).join(' ') : ''); c.stats = c.stats || [];
  }); }
const KIND = { 'champions-league': 'bigears', 'premier-league': 'league', 'fa-cup': 'cup', 'la-liga': 'league', 'copa-del-rey': 'cup', 'serie-a': 'league', 'coppa-italia': 'cup', 'saudi-league': 'league', 'arab-cup': 'cup', 'club-world-cup': 'cup', 'uefa-super-cup': 'cup', 'supertaca': 'medal', 'euro-2016': 'euro', 'nations-league': 'nations', 'euro-medals': 'medal', 'ballon-dor': 'ballon', 'golden-shoe': 'boot', 'fifa-best': 'medal', 'puskas': 'medal', 'cl-goals': 'cup', 'international-goals': 'shirt', 'international-caps': 'shirt', 'six-world-cups': 'cup', 'madrid-goals': 'shirt', 'united-shirt': 'shirt', 'sporting-shirt': 'shirt' };
const museumKit = id => id === 'madrid-goals' ? KIT.madrid : id === 'united-shirt' ? KIT.united : id === 'sporting-shirt' ? KIT.sporting : KIT.portugal;
const museum = () => G.worlds.gallery({
  theme: 'goat',
  exhibits: [
    ...story.museum.achievements.map(a => ({ id: a.id, kind: KIND[a.id] || 'cup', label: a.title, sub: a.years, kit: museumKit(a.id) })),
    { id: 'rivalry-screen', kind: 'screen', wall: 'right', tag: 'THE RIVALRY', label: 'RONALDO VS MESSI', score: '36 Matches · 11 CR7 Wins · 23 Goals' },
    ...(story.museum.goatVideos || []).map(v => ({ id: v.id, kind: 'screen', wall: 'left', tag: 'THIS IS REASON HE IS GOAT', label: v.title, score: 'Watch Video' })),
    ...(story.museum.matches || []).map(m => ({ id: m.id, kind: 'screen', tag: m.comp, label: m.title, score: `${m.score} · ${m.date}` })),
    ...(story.museum.moments || []).map(m => ({ id: m.id, kind: 'photo', wall: /mom-media-bias|mom-rivalry-frame|mom-messi-/.test(m.id) ? 'right' : undefined, label: `${m.title} (${m.date})`, url: m.url })),
    ...photosOf('museum').slice(0, 4).map((p, i) => ({ id: 'mp' + i, kind: 'photo', label: p.caption, url: p.file }))
  ]
});
const unlocked = i => i === 0 || save.done.includes(CH[i - 1].id) || CH[i].id === 'museum' || CH.slice(i).some(c => c.id !== 'museum' && save.done.includes(c.id));

/* ---------- standing display boards ---------- */
const boardTex = {};
function boardFace(o) {
  return G.canvasTex(600, 400, (g, w, h) => {
    g.fillStyle = '#17181a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9a55c'; g.lineWidth = 6; g.strokeRect(20, 20, w - 40, h - 40); g.fillStyle = '#f3f1ec'; g.textAlign = 'center'; g.textBaseline = 'middle';
    let s = 92; const words = o.title.split(' '), lines = []; const fit = () => { lines.length = 0; let l = ''; g.font = `700 ${s}px "Barlow Condensed","Arial Narrow",sans-serif`; words.forEach(q => { const n = l ? l + ' ' + q : q; if (g.measureText(n).width > w - 90 && l) { lines.push(l); l = q; } else l = n; }); lines.push(l); return lines.length * s * .95 < h - (o.sub ? 150 : 90) && lines.every(q => g.measureText(q).width < w - 80); };
    while (!fit() && s > 34) s -= 6; const y0 = h / 2 - (lines.length - 1) * s * .48 - (o.sub ? 24 : 0); lines.forEach((l, i) => g.fillText(l, w / 2, y0 + i * s * .95));
    if (o.sub) { g.fillStyle = '#c9a55c'; g.font = '600 34px Barlow,Arial,sans-serif'; g.fillText(o.sub, w / 2, h - 66); }
  });
}
const TILT = -.86, TOP = .84; // a low reading stand, like the ones on a museum trail: it never hides the place or blocks the camera
const postGeo = G.mergeGeos([new THREE.CylinderGeometry(.028, .034, TOP, 10).translate(0, TOP / 2, -.03), new THREE.CylinderGeometry(.19, .21, .025, 20).translate(0, .0125, -.03), new THREE.BoxGeometry(.8, .545, .028).translate(0, 0, -.018).rotateX(TILT).translate(0, TOP, 0)]);
const postMat = new THREE.MeshLambertMaterial({ color: '#222426' });
function makeBoard(p, o) {
  const g = new THREE.Group(), w = G.world; g.position.set(p.x, w.height(p.x, p.z), p.z); g.rotation.y = p.yaw || 0; const s = new THREE.Mesh(postGeo, postMat); s.castShadow = true;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(.75, .5), new THREE.MeshBasicMaterial({ map: boardFace(o), toneMapped: false, color: '#e2e0da' })); face.position.set(0, TOP, 0); face.rotation.x = TILT; g.add(s, face);
  if (o.photo) G.loadTex(o.photo.file).then(t => { const tx = t.clone(); tx.needsUpdate = true; const a = t.image.width / t.image.height; if (a > 1.5) { tx.repeat.set(1.5 / a, 1); tx.offset.set((1 - 1.5 / a) / 2, 0); } else { tx.repeat.set(1, a / 1.5); tx.offset.set(0, (1 - a / 1.5) * .7); } face.material.map = tx; face.material.needsUpdate = true; }).catch(() => {});
  const ring = G.makeRing(.5); ring.position.set(0, .03, .8); g.add(ring); w.group.add(g);
  const col = { type: 'box', x: p.x, z: p.z, hx: .36, hz: .16, rot: p.yaw || 0, h: .95, noCam: true }; w.colliders.push(col);
  return { g, ring, face, x: p.x + Math.sin(p.yaw || 0) * .95, z: p.z + Math.cos(p.yaw || 0) * .95, remove() { w.group.remove(g); const i = w.colliders.indexOf(col); if (i >= 0) w.colliders.splice(i, 1); } };
}

/* ---------- people in the scene ---------- */
const LOOK = {
  mother: { clothes: 'dress', build: 'broad', hairStyle: 'bun', shirt: '#7d4a4f', shirt2: '#7d4a4f', shorts: '#4a3a3a', hair: '#241914', age: 'adult' },
  father: { clothes: 'casual', build: 'slim', hairStyle: 'short', shirt: '#6d7784', shirt2: '#6d7784', shorts: '#3c3a36', hair: '#1f1713', age: 'adult' },
  brother: { clothes: 'casual', build: 'slim', hairStyle: 'short', shirt: '#4f6b57', shirt2: '#4f6b57', shorts: '#39414d', hair: '#1f1713', age: 'teen' },
  sister: { clothes: 'dress', build: 'slim', hairStyle: 'long', shirt: '#a9784e', shirt2: '#a9784e', shorts: '#5b4636', hair: '#2a1c15', age: 'teen' },
  friend: { clothes: 'casual', build: 'slim', hairStyle: 'curly', shirt: '#8b8f96', shirt2: '#8b8f96', shorts: '#4a5564', hair: '#2a1d16', age: 'child' },
  coach: { clothes: 'casual', build: 'broad', hairStyle: 'short', shirt: '#2f3a48', shirt2: '#2f3a48', shorts: '#23272c', hair: '#5a5148', age: 'adult' },
  teammate: { build: 'slim', hairStyle: 'short', hair: '#241914' }, fan: { clothes: 'casual', shirt: '#8a2f34', shirt2: '#8a2f34', shorts: '#2b2f36', hair: '#2a1d16', age: 'adult' },
  traveller: { clothes: 'coat', shirt: '#5c5a55', shirt2: '#5c5a55', shorts: '#2b2b2c', hair: '#3a2b20', age: 'adult' }
};
const SKINS = ['#c08a62', '#b98a66', '#a8744f', '#cf9d78'], IDLE = { speed: 0, grounded: true, vy: 0, turn: 0, dribble: false };
let folk = []; const removePeople = () => { folk.forEach(f => f.c.dispose()); folk = []; };
const about = role => LIFE.people.find(p => new RegExp(role, 'i').test(p.id + ' ' + (p.role || '')));
function addPeople(w) {
  removePeople(); let fam = 0; (w.people || []).slice(0, G.quality === 'low' ? 9 : 16).forEach((p, i) => {
    const base = LOOK[p.role] || LOOK.traveller, mate = p.role === 'teammate', me = KIT[ch.kit], look = { skin: SKINS[i % 4], boots: '#2a2624', socks: '#3a3a3a', trim: '#2a2624', pattern: 'plain', number: '', ...(mate ? { ...me, number: String(2 + i), child: !!me.child, age: me.age } : {}), ...base, ...(p.kit || {}), detail: G.gfx ? G.gfx.level : 'medium' };
    if (look.age === 'child' || look.age === 'small') look.child = true; const c = G.makeCharacter(look); c.group.position.set(p.x, w.height(p.x, p.z), p.z); c.group.rotation.y = p.yaw || 0; w.group.add(c.group); const f = { c, x: p.x, z: p.z, yaw: p.yaw || 0, y0: p.yaw || 0, role: p.role, t: i * .37, next: 6 + i * 1.7 % 9 }; folk.push(f);
    c.update(i * .21, IDLE); w.colliders.push({ type: 'circle', x: p.x, z: p.z, r: .3, h: 1.7, noCam: true });
    const who = !free && ch.id === 'goodbye' ? null : { mother: about('mother'), father: about('father'), brother: about('brother|hugo'), sister: LIFE.people.filter(q => /sister/i.test(q.role || ''))[fam], coach: about('coach'), friend: about('friend') }[p.role]; if (p.role === 'sister') fam++;
    if (who) spots.push({ kind: 'person', f, d: who, x: p.x - Math.sin(f.yaw) * .9, z: p.z - Math.cos(f.yaw) * .9, r: 1.7, label: 'Meet ' + who.name.split(' ').slice(0, 2).join(' ') });
  });
}
function tickPeople(dt) {
  for (let i = 0; i < folk.length; i++) { const f = folk[i], d = Math.hypot(f.x - P.x, f.z - P.z); f.t += dt; if (d > 16 && f.t < .12) continue; const e = Math.min(f.t, .12); f.t = 0;
    const want = d < 4.5 ? Math.atan2(-(P.x - f.x), -(P.z - f.z)) : f.y0, turn = G.angDiff(f.yaw, want), v = clamp(turn * 3, -2, 2); f.yaw += v * e; f.c.group.rotation.y = f.yaw; IDLE.turn = v; f.c.update(e, IDLE); IDLE.turn = 0; }
}

/* ---------- running a chapter ---------- */
let ch = null, idx = 0, spots = [], main = null, room = null, inRoom = false, back = null, fails = {}, ended = false, near = null, hintT = 0, conf = null;
const bar = (t, v) => { $('p', load).textContent = t; $('b', load).style.transform = `scaleX(${v})`; };
const words = t => t.replace(/\{(\w+)\}/g, (m, k) => ({ shoot: G.touch ? '<b>Shoot</b>' : '<kbd>F</kbd> or the left mouse button', sprint: G.touch ? 'Pushing the stick all the way' : '<kbd>Shift</kbd>', jump: G.touch ? '<b>Jump</b>' : '<kbd>Space</kbd>', look: G.touch ? 'a swipe on the right' : 'the mouse', act: G.touch ? 'the button' : '<kbd>E</kbd>', bend: G.touch ? 'the stick left or right' : '<kbd>A</kbd> or <kbd>D</kbd>' }[k] || m));
const memDone = id => (save.mem[ch.id] || []).includes(id), won = id => (save.won[ch.id] || []).includes(id);
const mark = (k, id) => { const o = save[k]; o[ch.id] = o[ch.id] || []; if (!o[ch.id].includes(id)) o[ch.id].push(id); store(); };
const freeAll = w => { if (!w) return; w.dispose && w.dispose(); };

let playId = 0;
let free = false, light = 'day';
async function play(i, quick, opt = {}) {
  const my = ++playId; idx = i; closePage(); $('#card').hidden = true; $('#menu').hidden = true; G.stopChallenge && G.stopChallenge(); setMode('load'); G.paused = true; G.unlock(); speak('');
  const c = CH[i]; $('h2', load).textContent = c.title; load.classList.remove('off'); bar(`${c.place}`, .08); await paint();
  if (G.world) { G.scene.remove(G.world.group); } freeAll(main); freeAll(room); main = room = null; inRoom = false; ch = c; fails = {}; ended = false; free = !!opt.free; light = opt.light || 'day'; removePeople(); if (!free) { save.last = c.id; store(true); }
  await Promise.all(photosOf(c.id).slice(0, 8).map(p => G.loadTex(p.file).catch(() => {}))); if (my !== playId) return; bar('Building ' + c.place, .3); await paint();
  try { main = c.build(); } catch (e) { console.error(e); bar('This chapter could not be built. Reload the page to try again.', .3); return; }
  bar('Getting the player ready', .75); await paint();
  G.setCharacter(KIT[c.kit]); enter(main); bar('Drawing the first picture', .9); await paint();
  G.renderer.compile(G.scene, G.camera); G.paused = false; setMode('cine'); G.step(.016); bar('Ready', 1); await wait(120); if (my !== playId) return;
  Snd.scene(c.bed); Snd.score(c.mood); load.classList.add('off');
  if (!quick && c.intro.length) await cutscene(c); if (my !== playId) return;
  begin(opt.pos);
}
function enter(w, pos) {
  G.setWorld(w); w.surface = ch.surface; if (inRoom) w.surface = 'stone'; if (pos) G.placePlayer(pos.x, pos.z, pos.yaw); spots = []; near = null; conf = null; G.onTick = tick;
  if (inRoom) return fillRoom(w, ch.gallery.items.map(([id, kind, t, text]) => ({ id, title: t, text })));
  if (ch.id === 'museum') {
    const cr = p => p && credits.find(c => c.file === p);
    const items = [
      ...story.museum.achievements.map(a => ({ id: a.id, title: a.title, text: a.text, date: a.years, photo: cr(a.photo) || (a.photo ? { file: a.photo, caption: a.title, author: 'Archive', license: 'CC' } : null) })),
      { id: 'rivalry-screen', kind: 'screen', title: 'RONALDO VS MESSI — THE RIVALRY', rivalry: story.museum.rivalry },
      ...(story.museum.goatVideos || []).map(v => ({ id: v.id, kind: 'screen', title: v.title, video: v })),
      ...(story.museum.matches || []).map(m => ({ id: m.id, kind: 'screen', title: m.title, match: m })),
      ...(story.museum.moments || []).map(m => ({ id: m.id, title: m.title, date: m.date, text: m.text, photo: cr(m.url) || { file: m.url, caption: m.title, author: 'Archive', license: 'CC' } })),
      { id: 'statue-l', title: 'Cristiano Ronaldo Statue', date: '1985 to 2026', text: story.museum.quote },
      { id: 'statue-r', title: 'The Legacy', date: 'Cutoff: ' + story.cutoff, text: 'Five Ballons d\'Or, five Champions Leagues, four European Golden Shoes, and over 990 official career goals.' }
    ];
    fillRoom(w, items);
  }
  if (ch.id === 'final') { w.setLights && w.setLights(0); }
  // story boards
  const where = ch.where ? ch.where(w, ch) : null, loose = ch.memories.filter(m => !(where && where[m.id])).length; addPeople(w); const slots = where ? slotsNear(w, ch.spread || Object.keys(w.anchors), loose) : ch.spread ? slotsNear(w, ch.spread, loose + 3) : ch.memories.length ? sideSlots(w, loose + 6) : []; let n = 0;
  ch.memories.forEach(m => { const p = (where && where[m.id]) || slots[n++]; if (!p) return; const ph = photoFor(m.id), b = makeBoard(p, { title: m.title, sub: m.date, photo: ph }); b.ring.visible = !memDone(m.id); spots.push({ kind: 'mem', m, ph, b, x: b.x, z: b.z, r: 2, label: 'Read: ' + m.title }); });
  // extra photographs to find
  const used = new Set(ch.memories.map(m => (photoFor(m.id) || {}).file)), extra = photosOf(ch.id).filter(p => !used.has(p.file));
  let xn = 0; const spare = !where ? () => slots[n++] : ch.extra ? () => ch.extra(w)[xn++] : () => null;
  extra.slice(0, 4).forEach((p, k) => { const place = spare(); if (!place) return; const id = 'ph' + k, b = makeBoard(place, { title: 'Photograph', photo: p }); b.ring.visible = !memDone(id); spots.push({ kind: 'photo', id, ph: p, b, x: b.x, z: b.z, r: 2, label: 'Look at the photograph' }); });
  // gallery door
  if (ch.gallery) { const p = at(w, 'tunnelMid'), b = { x: p.x, z: p.z }; spots.push({ kind: 'room', x: b.x, z: b.z, r: 2.4, label: 'Enter the ' + ch.gallery.name.toLowerCase() }); }
  // task signs
  ch.tasks.forEach(t => { const p = w.anchors[t.at] || w.spawn; if (t.type === 'visit') { t.at.forEach((k, i) => { const a = w.anchors[k]; if (!a) return; const r = G.makeRing(.8), x = a.x - (t.act ? Math.sin(a.yaw || 0) * .62 : 0), z = a.z - (t.act ? Math.cos(a.yaw || 0) * .62 : 0); r.position.set(x, w.height(x, z) + .03, z); r.visible = !won(t.id + ':' + k); w.group.add(r); spots.push({ kind: 'visit', t, k, i, ring: r, x, z, r: t.act ? 1.5 : 2.1, label: t.act ? 'Say goodbye' : 'Look here' }); }); } else if (t.type === 'play' || t.type === 'lift' || t.type === 'do') { const r = G.makeRing(1.25); r.position.set(p.x, w.height(p.x, p.z) + .035, p.z); w.group.add(r); spots.push({ kind: 'task', t, ring: r, x: p.x, z: p.z, r: 2.3, label: t.sign }); } else if (t.type === 'table') { const q = at(w, t.at, -2.6, 0), b = makeBoard({ x: q.x, z: q.z, yaw: q.yaw }, { title: 'Four players compared', sub: 'Open the table' }); spots.push({ kind: 'task', t, ring: b.ring, x: b.x, z: b.z, r: 2.4, label: 'Open the comparison' }); } });
  const e = w.anchors.exit; if (e && ch.id !== 'final') { const r = G.makeRing(1.1, '#f3f1ec'); r.position.set(e.x, w.height(e.x, e.z) + .03, e.z); w.group.add(r); spots.push({ kind: 'exit', ring: r, x: e.x, z: e.z, r: 2.3, label: ch.id === 'museum' ? 'Go to the last stadium' : 'Finish this chapter' }); }
  if (free) hideFinds(w); applyLight(w); resetBall();
}
function resetBall() { // a ball to play with, whenever the chapter allows it
  const w = G.world, first = ch.tasks.find(t => t.type === 'ball'); if (inRoom || ch.noBall || ch.id === 'museum' || ch.id === 'final') return G.hideBall();
  const a = first && !won(first.id) ? w.anchors[first.at] : first ? w.anchors.court : w.anchors.tunnelExit ? { x: w.anchors.tunnelExit.x, z: w.anchors.tunnelExit.z - 6 } : w.anchors.pitch || w.anchors.wall || w.anchors.ball; if (a) G.putBall(a.x, a.z); else G.hideBall();
}
const FIND = { g: new THREE.IcosahedronGeometry(.16, 2), m: new THREE.MeshStandardMaterial({ color: '#d9ad55', metalness: .85, roughness: .3, envMap: G.env, emissive: '#4a3410' }) };
function hideFinds(w) { // three gold balls in quiet corners, always the same ones for a place
  const nav = G.makeNav(w), d = nav.field(w.spawn.x, w.spawn.z), b = w.bounds, r = G.rng(ch.id.length * 977 + ch.id.charCodeAt(0)), got = save.found[ch.id] || [], put = [];
  for (let k = 0; k < 900 && put.length < 3; k++) { const x = b.x0 + 1 + r() * (b.x1 - b.x0 - 2), z = b.z0 + 1 + r() * (b.z1 - b.z0 - 2); if (Math.hypot(x - w.spawn.x, z - w.spawn.z) < Math.min(9, (b.x1 - b.x0) * .3) || put.some(p => Math.hypot(p.x - x, p.z - z) < 7 - k / 200) || spots.some(s => Math.hypot(s.x - x, s.z - z) < 2) || !nav.path(d, x, z, 1)) continue; put.push({ x, z }); }
  put.forEach((p, i) => { if (got.includes(i)) return; const m = new THREE.Mesh(FIND.g, FIND.m), y = w.height(p.x, p.z) + .42; m.position.set(p.x, y, p.z); w.group.add(m); spots.push({ kind: 'find', i, m, y, x: p.x, z: p.z, r: 1.1, label: 'Pick up the gold ball' }); });
}
function applyLight(w) { // free roam lets you choose the hour
  if (!w.day) w.day = { sky: w.sky, light: w.light }; const { sky, light: l } = w.day; if (light === 'day' || !free) { w.sky = sky; w.light = l; if (free) G.applyLook(w); return; }
  const eve = light === 'evening'; w.sky = eve ? { ...sky, top: '#2c3f63', horizon: '#e39a62', bottom: '#5a4238', glow: '#ff9a4d', glowDir: [-.8, .12, -.5], stars: .1, moon: false } : { ...sky, top: '#070d1c', horizon: '#1b2a42', bottom: '#080b12', glow: '#000000', stars: 1, moon: true, clouds: .08 };
  w.light = eve ? { ...l, sun: Math.max(.7, (l.sun || .8) * .8), sunColor: '#ffb27a', sunDir: [-.7, .4, -.4], hemi: (l.hemi || .5) * .8, hemiSky: '#c99a86', fog: '#a87a60' } : { ...l, sun: .34, sunColor: '#a9bde8', sunDir: [-.3, .8, .5], hemi: Math.max(.3, (l.hemi || .5) * .55), hemiSky: '#4a5f8a', hemiGround: '#12161c', fog: '#0f1726', exposure: Math.max(1.25, l.exposure || 1) }; G.applyLook(w);
}
const pending = () => free ? null : ch.tasks.find(t => !won(t.id)), ready = () => !pending();
function refresh() {
  if (!ch) return; $('#chn').textContent = inRoom ? ch.gallery.name : ch.title; const t = pending(); if (free && !inRoom) { const f = (save.found[ch.id] || []).length; $('#goal').textContent = `Free roam. ${f} of 3 gold balls found.`; $('#count').textContent = `${ch.memories.filter(m => memDone(m.id)).length} of ${ch.memories.length} story boards read`; return; } $('#goal').textContent = inRoom ? 'Look around. The way out is at the door.' : t ? t.label : ended ? 'Play for as long as you like' : ch.id === 'final' ? '' : 'Go to the exit when you are ready';
  const tot = ch.memories.length, got = ch.memories.filter(m => memDone(m.id)).length; $('#count').textContent = tot && !inRoom ? `${got} of ${tot} story boards read` : '';
}
let keysT = 45; // the key list leaves after the first minute; the pause screen keeps it
const DESK = [['WASD', 'Move'], ['Mouse', 'Look'], ['Shift', 'Sprint'], ['Space', 'Jump'], ['F', 'Hold to shoot'], ['1-5', 'Tackles'], ['E', 'Interact'], ['R', 'Get the ball'], ['C', 'Celebrate']];
$('#keys').innerHTML = DESK.map(([k, t]) => `<span><kbd>${k}</kbd></span><span>${t}</span>`).join('');
function begin(pos) {
  G.cam.override = null; P.frozen = false; const at0 = pos || G.world.spawn; G.placePlayer(at0.x, at0.z, at0.yaw); setMode('play'); refresh(); hint(free ? 'Free roam. Go where you like. Three gold balls are hidden here.' : pos ? 'Welcome back. Carry on where you left off.' : ch.start, 7); G.canvasFocus && G.canvasFocus(); $('#gl').focus({ preventScroll: true });
}
const hint = (t, s = 6) => { ui.how(words(t)); hintT = s; };

/* ---------- interaction ---------- */
const card = $('#card'); let cardDone = null, inspect = null;
function openCard(o, done) {
  setMode('card'); P.frozen = true; const im = $('img', card), cap = $('.cap', card); im.hidden = !o.photo; cap.hidden = !o.photo; if (o.photo) { im.src = o.photo.file; im.alt = o.photo.caption; cap.textContent = `${o.photo.caption} Photo: ${o.photo.author}, ${o.photo.license}.`; }
  $('.d', card).textContent = o.date || ''; $('h2', card).textContent = o.title || ''; $('.t', card).textContent = o.text || ''; card.hidden = false; card.scrollTop = 0; cardDone = done || null; ui.how(''); $('#act').hidden = true; $('.btn', card).focus({ preventScroll: true }); speak(o.text, o.id); $('.btn', card).innerHTML = G.touch ? 'Close' : 'Close <kbd>E</kbd>';
}
function closeCard() { if (card.hidden) return; card.hidden = true; P.frozen = false; speak(''); if (inspect) { inspect.o.rotation.set(0, inspect.y0, 0); inspect = null; G.cam.override = null; } const d = cardDone; cardDone = null; setMode('play'); $('#gl').focus({ preventScroll: true }); d && d(); refresh(); }
$('.btn', card).addEventListener('click', closeCard);

function interact(s) {
  if (P.ch && !P.ch.busy && s.kind !== 'exit' && s.kind !== 'room') P.ch.act('interact');
  if (s.kind === 'mem') { const fresh = !memDone(s.m.id); Snd.on && Snd.found(); openCard({ title: s.m.title, date: s.m.date + (s.m.label ? '. ' + s.m.label : ''), text: s.m.text, photo: s.ph }, () => { mark('mem', s.m.id); s.b.ring.visible = false; const rd = ch.tasks.find(t => t.type === 'boards' && !won(t.id)); if (rd && !free && ch.memories.filter(m => memDone(m.id)).length >= Math.min(rd.need, ch.memories.length)) complete(rd); if (fresh && ch.memories.every(m => memDone(m.id))) { Snd.on && Snd.unlock(); hint('You have read every story board in this chapter.'); } }); }
  else if (s.kind === 'photo') { Snd.on && Snd.found(); openCard({ title: 'Photograph found', photo: s.ph, text: '' }, () => { mark('mem', s.id); s.b.ring.visible = false; }); }
  else if (s.kind === 'exhibit') {
    Snd.on && Snd.found();
    if (/ballon|champions|euro/.test(s.d.id || '')) Snd.on && Snd.unlock();
    const o = s.o; inspect = { o, y0: o.rotation.y, p: V(s.ax, 0, s.az) }; o.getWorldPosition(inspect.p);
    const box = new THREE.Box3().setFromObject(o), c = box.getCenter(V()), r = Math.max(.35, box.getSize(V()).length() * 1.15), d = V(P.x - c.x, 0, P.z - c.z).normalize(), side = V(-d.z, 0, d.x);
    openCard({ title: s.d.title, date: s.d.date, photo: s.d.photo, text: s.d.text + (G.touch ? '' : ' Move the mouse to turn it.') });
    const from = G.camera.position.clone(), to = c.clone().addScaledVector(d, r * 1.35).add(V(0, r * .12, 0)), look = c.clone().addScaledVector(side, innerWidth > 800 ? -r * .42 : 0).add(V(0, innerWidth > 800 ? 0 : -r * .35, 0)); let t = 0; P.ch.group.visible = false; G.cam.override = dt => { t += dt; G.camera.position.lerpVectors(from, to, ease(t / .7)); G.camera.lookAt(look); G.setFov(44); o.rotation.y += dt * .35; P.ch.group.visible = false; };
  }
  else if (s.kind === 'screen') {
    Snd.on && Snd.found();
    if (s.d.rivalry) showRivalry(s.d.rivalry);
    else if (s.d.video) showVideo(s.d.video);
    else if (s.d.match) showMatch(s.d.match);
  }
  else if (s.kind === 'person') { const c = s.f.c; if (!c.busy) c.act((G.ACTIONS || []).includes('wave') ? 'wave' : 'interact'); openCard({ title: s.d.name, date: s.d.role, text: s.d.text }); }
  else if (s.kind === 'find') { Snd.on && Snd.unlock(); G.world.group.remove(s.m); spots.splice(spots.indexOf(s), 1); near = null; (save.found[ch.id] = save.found[ch.id] || []).push(s.i); store(); refresh(); const f = save.found[ch.id].length; hint(f === 3 ? 'All three found. This place is complete.' : `Gold ball ${f} of 3.`); }
  else if (s.kind === 'visit') visit(s);
  else if (s.kind === 'room') goRoom();
  else if (s.kind === 'door') leaveRoom();
  else if (s.kind === 'exit') { if (free) roam(() => { closePage(); setMode('play'); G.lock(); }); else if (ready()) finish(); else hint('Not yet. First: ' + pending().label.toLowerCase() + '.'); }
  else if (s.kind === 'task') { const t = s.t; if (t.type === 'table') return compare(() => { complete(t); }); if (t.type === 'lift') return liftTrophy(t); if (t.type === 'do') return doTask(t); startTask(t); }
}
const can = a => (G.ACTIONS || ['interact']).includes(a) ? a : 'interact', tagged = (t, x) => t.tag ? `${t.tag}. ${x}` : x;
async function visit(s) { // one stop of several: a room to look at, or somebody to say goodbye to
  const t = s.t, id = t.id + ':' + s.k, my = playId; if (won(id)) return;
  if (t.act) { const a = G.world.anchors[s.k], f = folk.slice().sort((p, q) => Math.hypot(p.x - a.x, p.z - a.z) - Math.hypot(q.x - a.x, q.z - a.z))[0]; setMode('cine'); P.frozen = true; const px = a.x, pz = a.z, dx = P.x - px, dz = P.z - pz, l = Math.hypot(dx, dz) || 1; G.placePlayer(px + dx / l * .56, pz + dz / l * .56, Math.atan2(dx / l, dz / l));
    if (f) { f.yaw = f.y0 = Math.atan2(-dx / l, -dz / l); f.c.group.rotation.y = f.yaw; f.c.act(can(t.act), { hold: 1.4 }); } P.ch.act(can(t.act), { hold: 1.4 }); Snd.on && Snd.hug && Snd.hug(); const m = V(px + dx / l * .3, G.world.height(px, pz) + 1.15, pz + dz / l * .3), side = V(-dz / l, 0, dx / l); G.cam.override = flight(m.clone().addScaledVector(side, 2.6).setY(m.y + .35), m.clone().addScaledVector(side, 1.9).setY(m.y + .15), m, m, 40, 4);
    await wait(3000); if (my !== playId) return; G.cam.override = null; P.frozen = false; setMode('play'); }
  mark('won', id); if (s.ring) s.ring.visible = false; Snd.on && Snd.found(); const left = t.at.filter(k => G.world.anchors[k] && !won(t.id + ':' + k)).length; if (!left) complete(t); else hint(t.act ? `${left} more to say goodbye to.` : `${left} more to look at.`); refresh();
}
async function doTask(t) { // a small scene: the player does something, then the text explains it
  const my = playId, a = G.world.anchors[t.at]; setMode('cine'); P.frozen = true; G.placePlayer(a.x, a.z, a.yaw || 0); P.ch.act(can(t.act), { hold: t.hold || 0 }); if (t.sound && Snd.on && Snd[t.sound]) Snd[t.sound]();
  const f = V(-Math.sin(a.yaw || 0), 0, -Math.cos(a.yaw || 0)), r = V(-f.z, 0, f.x), y = G.world.height(a.x, a.z), c = V(a.x, y + P.ch.height * .72, a.z); let k = 0;
  if (t.view && G.world.setView) { const w = G.world.anchors.window || a, eye = V(a.x + r.x * .25, y + P.ch.height * .78, a.z + r.z * .25), out = V(w.x, y + 1.25, w.z); if (eye.distanceTo(out) < .4) out.addScaledVector(r, 1.5); G.cam.override = dt => { k = Math.min(1, k + dt / (t.hold || 8)); G.world.setView(k); G.camera.position.copy(eye).addScaledVector(f, -.9 + k * .35); G.camera.lookAt(out); G.setFov(52); }; }
  else G.cam.override = flight(c.clone().addScaledVector(f, 2).addScaledVector(r, .9), c.clone().addScaledVector(f, 1.5).addScaledVector(r, .3), c, c, 42, 6);
  await wait((t.hold || 1.2) * 1000); if (my !== playId) return; if (t.then) { P.ch.act(can(t.then), { hold: 2.4 }); await wait(2600); if (my !== playId) return; }
  G.cam.override = null; P.frozen = false; openCard({ title: t.sign, date: t.tag || '', text: t.text }, () => complete(t));
}
function startTask(t) {
  const w = G.world; spots.forEach(s => { if (s.ring) s.ring.visible = false; if (s.b && Math.abs(s.b.g.position.z) < 33) s.b.g.visible = false; }); hint(tagged(t, t.how), 14);
  G.sfx('whistle'); G.startChallenge(t.def(w), (ok, text) => { P.frozen = true; setTimeout(() => result(t, ok, text), ok ? 1500 : 700); });
}
function endTask(goBack) { G.stopChallenge(); P.frozen = false; spots.forEach(s => { if (s.ring) s.ring.visible = s.kind === 'mem' ? !memDone(s.m.id) : s.kind === 'photo' ? !memDone(s.id) : true; if (s.b) s.b.g.visible = true; }); if (goBack) { resetBall(); } }
function result(t, ok, text) {
  if (!G.challenge || mode === 'menu') return; if (!ok) fails[t.id] = (fails[t.id] || 0) + 1; const may = ok || won(t.id) || fails[t.id] >= 2; if (ok) Snd.on && Snd.unlock();
  actions.again = () => { closePage(); endTask(); setMode('play'); G.lock(); startTask(t); }; actions.on = () => { closePage(); endTask(true); setMode('play'); G.lock(); if (may) complete(t); refresh(); };
  openPage(`<h2>${ok ? 'Done' : 'Not this time'}</h2><p>${esc(text)}${!ok && may ? ' You can try again, or carry on with the story.' : ''}</p><div class="row"><button class="btn" data-do="${ok ? 'on' : 'again'}" data-first>${ok ? 'Carry on' : 'Try again'}</button><button class="btn alt" data-do="${ok ? 'again' : 'on'}">${ok ? 'Play it again' : may ? 'Carry on' : 'Leave it for now'}</button></div>`, actions.on);
}
function complete(t) { if (won(t.id) || free) return refresh(); mark('won', t.id); refresh(); const n = pending(); if (t.next) hint(t.next, 8); else if (n) hint('Next: ' + n.label + '.'); else if (ch.id !== 'final') hint('Chapter complete. Read what you missed, or go to the exit.', 9); }

/* trophy rooms */
function fillRoom(w, items) {
  items.forEach(d => { const a = w.anchors[d.id], o = w.exhibits && w.exhibits[d.id]; if (!a || !o) return; spots.push({ kind: d.kind === 'screen' ? 'screen' : 'exhibit', d, o, x: a.x, z: a.z, ax: a.x, az: a.z, r: d.kind === 'screen' ? 2.4 : 1.9, label: (d.kind === 'screen' ? 'Open: ' : 'Look at: ') + d.title }); });
  if (inRoom) { const e = w.anchors.entrance || w.spawn; spots.push({ kind: 'door', x: e.x, z: e.z, r: 1.8, label: 'Back to the tunnel' }); G.hideBall(); }
}
function showVideo(v) {
  G.paused = true;
  actions.ok = () => { closePage(); G.paused = false; setMode('play'); G.lock(); };
  openPage(`<h2>${esc(v.title)}</h2><p style="color:var(--gold);font-weight:600">${esc(v.text)}</p><video src="${esc(v.video)}" controls autoplay playsinline style="width:100%;max-height:62vh;margin:14px 0;background:#000;border:1px solid var(--line)"></video><div class="row"><button class="btn" data-do="ok" data-first>Back to Hall</button></div>`, actions.ok);
}
function showMatch(m) {
  G.paused = true;
  actions.ok = () => { closePage(); G.paused = false; setMode('play'); G.lock(); };
  openPage(`<h2>${esc(m.title)}</h2><p style="color:var(--gold);font-weight:600">${esc(m.date)} · ${esc(m.comp)}</p>${m.photo ? `<img src="${esc(m.photo)}" alt="${esc(m.title)}" style="width:100%;max-height:320px;object-fit:cover;margin:12px 0;border:1px solid var(--line)">` : ''}<ul class="stats"><li><span class="big">${esc(m.score)}</span>Final Score</li><li><span class="big" style="font-size:38px">${esc(m.goals)}</span>Ronaldo</li></ul><p><b>Stats:</b> ${esc(m.stats)}</p><p>${esc(m.moments)}</p><div class="row"><button class="btn" data-do="ok" data-first>Back to Hall</button>${m.url ? `<a class="btn alt" href="${esc(m.url)}" target="_blank" rel="noopener">Official Match Page ↗</a>` : ''}</div>`, actions.ok);
}
let rivFilter = 'all';
function showRivalry(r) {
  G.paused = true;
  actions.ok = () => { closePage(); G.paused = false; setMode('play'); G.lock(); };
  actions.rf = v => { rivFilter = v; showRivalry(r); };
  const list = r.matches.filter(m => rivFilter === 'all' || (rivFilter === 'cr' && m.res === 'CR7 Win') || (rivFilter === 'lm' && m.res === 'Messi Win') || (rivFilter === 'draw' && m.res === 'Draw'));
  const s = r.summary;
  openPage(`<h2>${esc(r.title)}</h2><p>${esc(s.note)}</p><ul class="stats"><li><span class="big">${s.total}</span>Matches</li><li><span class="big" style="color:var(--gold)">${s.ronaldoWins}</span>Ronaldo Team Wins</li><li><span class="big">${s.draws}</span>Draws</li><li><span class="big">${s.messiWins}</span>Messi Team Wins</li><li><span class="big" style="color:var(--gold)">${s.ronaldoGoals}</span>Ronaldo Goals</li><li><span class="big">${s.messiGoals}</span>Messi Goals</li></ul><div class="row" style="margin:14px 0"><button class="btn ${rivFilter === 'all' ? '' : 'alt'}" data-do="rf" data-v="all">All (${s.total})</button><button class="btn ${rivFilter === 'cr' ? '' : 'alt'}" data-do="rf" data-v="cr">Ronaldo Wins (${s.ronaldoWins})</button><button class="btn ${rivFilter === 'draw' ? '' : 'alt'}" data-do="rf" data-v="draw">Draws (${s.draws})</button><button class="btn ${rivFilter === 'lm' ? '' : 'alt'}" data-do="rf" data-v="lm">Messi Wins (${s.messiWins})</button></div><div class="tw"><table><thead><tr><th>Date</th><th>Competition</th><th>Match</th><th>Score</th><th>Ronaldo</th><th>Messi</th><th>Result</th></tr></thead><tbody>${list.map(m => `<tr style="${m.famous ? 'background:rgba(201,165,92,.14)' : ''}"><td>${esc(m.date)}</td><td>${esc(m.comp)}</td><td>${esc(m.teams)}${m.famous ? `<br><small style="color:var(--gold)">${esc(m.famous)}</small>` : ''}</td><td>${esc(m.score)}</td><td>${m.cr}</td><td>${m.lm}</td><td><b>${esc(m.res)}</b></td></tr>`).join('')}</tbody></table></div><div class="row"><button class="btn" data-do="ok" data-first>Back to Hall</button></div>`, actions.ok);
}
async function goRoom() {
  setMode('load'); back = { x: P.x, z: P.z, yaw: P.yaw }; $('h2', load).textContent = ch.gallery.name; bar('Opening the door', .3); load.classList.remove('off'); G.paused = true; await wait(520);
  inRoom = true; if (!room) room = G.worlds.gallery({ theme: ch.gallery.theme, exhibits: [...ch.gallery.items.map(([id, kind, label, text, kit]) => ({ id, kind, label, kit: kit && KIT[kit] })), ...photosOf(ch.id).slice(0, 3).map((p, i) => ({ id: 'p' + i, kind: 'photo', label: p.caption, url: p.file }))] });
  enter(room); G.renderer.compile(G.scene, G.camera); G.paused = false; bar('Ready', 1); Snd.scene('hall'); load.classList.add('off'); setMode('play'); refresh(); hint('Walk up to a trophy and press {e} to look closer.'.replace('{e}', G.touch ? 'the button' : '<kbd>E</kbd>'));
}
async function leaveRoom() { setMode('load'); load.classList.remove('off'); await wait(450); inRoom = false; enter(main, back); Snd.scene(ch.bed); load.classList.add('off'); setMode('play'); refresh(); }

/* the trophy lift */
function confetti(p, colors) {
  const n = G.quality === 'low' ? 260 : 520, g = new THREE.PlaneGeometry(.07, .045), m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), n), d = [], o = new THREE.Object3D(), c = new THREE.Color(); m.frustumCulled = false;
  for (let i = 0; i < n; i++) { d.push({ x: p.x + (Math.random() - .5) * 16, y: p.y + 3 + Math.random() * 11, z: p.z + (Math.random() - .5) * 16, s: .7 + Math.random() * .8, a: Math.random() * 6, w: 2 + Math.random() * 5 }); m.setColorAt(i, c.set(colors[i % colors.length])); }
  G.world.group.add(m); conf = { m, d, o, y: p.y, t: 0 };
}
function tickConfetti(dt) { if (!conf) return; conf.t += dt; conf.d.forEach((q, i) => { if (q.y > conf.y + .02) { q.y -= q.s * dt; q.a += q.w * dt; q.x += Math.sin(q.a) * dt * .5; } conf.o.position.set(q.x, q.y, q.z); conf.o.rotation.set(q.a, q.a * .7, 0); conf.o.updateMatrix(); conf.m.setMatrixAt(i, conf.o.matrix); }); conf.m.instanceMatrix.needsUpdate = true; }
async function liftTrophy(t) {
  const p = G.world.anchors[t.at], my = playId; setMode('cine'); P.frozen = true; ui.how(''); G.placePlayer(p.x, p.z, p.yaw); const cup = G.makeTrophy(t.trophy); P.ch.hand.add(cup); const c = $('#cine'); c.classList.remove('off'); $('.head h2', c).textContent = ''; $('.head p', c).textContent = ''; $('.line', c).textContent = t.text; speak(t.text); let a = p.yaw + 2.5, k = 0; G.world.cheer && G.world.cheer(1); Snd.on && Snd.goal();
  P.ch.act('lift'); confetti({ x: P.x, y: P.y, z: P.z }, ['#a81420', '#0f5a38', '#d9b13b', '#f3f1ec']);
  G.cam.override = dt => { k += dt; const r = lerp(2.7, 5.4, ease(k / 8)), q = a + k * .16; G.camera.position.set(P.x - Math.sin(q) * r, P.y + lerp(1, 2, ease(k / 8)), P.z - Math.cos(q) * r); G.camera.lookAt(P.x, P.y + 1.75, P.z); G.setFov(50); if (!P.ch.busy && k < 6) P.ch.act('lift'); };
  skipAll = false; await hold(8.5); if (my !== playId) return; P.ch.hand.remove(cup); G.cam.override = null; c.classList.add('off'); $('.line', c).textContent = ''; P.frozen = false; setMode('play'); complete(t); refresh();
}

/* ---------- cutscenes ---------- */
let skipOne = false, skipAll = false; const cine = $('#cine');
async function hold(sec) { skipOne = false; let left = sec, last = performance.now(); while (left > 0 && !skipOne && !skipAll) { await wait(40); const n = performance.now(); if (mode !== 'pause' && !document.hidden) left -= Math.min(.2, (n - last) / 1000); last = n; } }
$('#skip').addEventListener('click', () => { skipAll = true; });
addEventListener('keydown', e => { if (mode === 'cine' && !e.repeat) { if (e.code === 'Escape') skipAll = true; else if (/Space|Enter|KeyE/.test(e.code) && document.activeElement !== $('#skip')) skipOne = true; } else if (mode === 'card' && !e.repeat && /Space|KeyE/.test(e.code)) { e.preventDefault(); closeCard(); } });
$('#gl').addEventListener('mousedown', () => { if (mode === 'cine') skipOne = true; });
const flight = (p0, p1, l0, l1, fov = 50, dur = 8) => { let t = 0; const l = V(); return dt => { t += G.reduced ? 0 : dt; const k = ease(Math.min(1, t / dur) * .9 + .05); G.camera.position.lerpVectors(p0, p1, k); G.camera.lookAt(l.lerpVectors(l0, l1, k)); G.setFov(fov); }; };
function shots(c) {
  const w = G.world, h = (x, z, y) => V(x, w.height(x, z) + y, z), a = w.anchors, s = w.spawn, f = V(-Math.sin(s.yaw), 0, -Math.cos(s.yaw)), r = V(Math.cos(s.yaw), 0, -Math.sin(s.yaw));
  const hero = flight(h(s.x + f.x * 2.6 + r.x * 1.2, s.z + f.z * 2.6 + r.z * 1.2, P.ch.height * .72), h(s.x + f.x * 2.1 - r.x * .5, s.z + f.z * 2.1 - r.z * .5, P.ch.height * .84), h(s.x, s.z, P.ch.height * .84), h(s.x, s.z, P.ch.height * .86), 44, 7);
  if (c.id === 'madeira') { const v = a.viewpoint, q = a.church, vf = V(-Math.sin(v.yaw), 0, -Math.cos(v.yaw)); return [flight(h(v.x - vf.x * 3, v.z - vf.z * 3, 3.6), h(v.x + vf.x * .5, v.z + vf.z * .5, 2.4), h(v.x + vf.x * 30, v.z + vf.z * 30, 0).setY(w.height(v.x, v.z) + 1), h(v.x + vf.x * 30, v.z + vf.z * 30, 0).setY(w.height(v.x, v.z) - 1)), flight(h(s.x, s.z, 7.5), h(s.x + (q.x - s.x) * .3, s.z + (q.z - s.z) * .3, 3.2), h(q.x, q.z, 5), h(q.x, q.z, 4)), hero]; }
  if (c.bed === 'training') return [flight(V(34, 15, 36), V(16, 7, 30), V(0, 0, 0), V(-4, 1, 0)), flight(h(a.pitch.x + 9, a.pitch.z + 6, 1.1), h(a.pitch.x + 2, a.pitch.z + 9, 1.4), h(a.pitch.x, a.pitch.z, 1.6), h(a.building.x, a.building.z, 3)), hero];
  if (c.bed === 'stadium') return [flight(V(-46, 21, 27), V(-22, 13, 24), V(14, 5, -14), V(22, 6, -18), 56), flight(V(30, .5, 6), V(36, 1.3, -3), V(52, 1.6, 0), V(52, 3, 0), 50), hero];
  if (c.bed === 'hall') return [flight(h(s.x + f.x * 1.5, s.z + f.z * 1.5, 2.6), h(s.x + f.x * 7, s.z + f.z * 7, 1.8), h(s.x + f.x * 16, s.z + f.z * 16, 1.3), h(s.x + f.x * 22, s.z + f.z * 22, 1.3), 56), hero];
  if (c.spread) { // drift between two of the chapter's own spots, always from inside the walkable area
    const nav = G.makeNav(w), pts = c.spread.map(k => a[k]).filter(Boolean), out = []; for (const p of pts) { if (out.length === 2) break; const dx = p.x - s.x, dz = p.z - s.z, l = Math.hypot(dx, dz); if (l < 2.5 || !nav.clear(s.x, s.z, p.x, p.z)) continue; const u = Math.min(.45, 5 / l); out.push(flight(h(s.x, s.z, 1.9), h(s.x + dx * u, s.z + dz * u, 1.6), h(p.x, p.z, 1.3), h(p.x, p.z, 1.2), 52)); }
    return [...out, hero]; }
  return [hero];
}
async function cutscene(c) {
  const my = playId, S = shots(c); skipAll = false; P.frozen = true; cine.classList.remove('off'); $('.head p', cine).textContent = [c.place, c.years].filter(Boolean).join(', '); $('.head h2', cine).textContent = c.title; $('.line', cine).textContent = ''; $('#dream').innerHTML = '';
  G.cam.override = S[0]; await hold(1.8);
  for (let i = 0; i < c.intro.length && !skipAll; i++) { if (i) { G.cam.override = S[Math.min(i, S.length - 1)]; $('.head h2', cine).textContent = ''; $('.head p', cine).textContent = ''; } const sec = speak(c.intro[i], c.id + '-in-' + i); $('.line', cine).textContent = save.set.subs || !sec ? c.intro[i] : ''; await hold(Math.max(1.6 + c.intro[i].length * .045, sec + .5)); if (my !== playId) return; }
  cine.classList.add('off'); $('.line', cine).textContent = ''; speak('');
}

/* ---------- end of a chapter ---------- */
function finish() {
  if (!save.done.includes(ch.id)) { save.done.push(ch.id); store(); } store(true); const n = CH[idx + 1]; if (ch.id === 'museum') return play(idx + 1); Snd.on && Snd.unlock(); const got = ch.memories.filter(m => memDone(m.id)).length;
  actions.next = () => play(idx + 1); actions.stay = () => { closePage(); setMode('play'); G.lock(); }; actions.menu = toMenu;
  openPage(`<h2>${esc(ch.title)}</h2>${ch.stats.length ? `<ul class="stats">${ch.stats.map(s => `<li><span class="big">${esc(s.n)}</span>${esc(s.label)}</li>`).join('')}</ul>` : ''}<p>${esc(ch.outro)}</p><p>You read ${got} of ${ch.memories.length} story boards here.</p><div class="row"><button class="btn" data-do="next" data-first>Next: ${esc(n.title)}</button><button class="btn alt" data-do="stay">Stay here</button><button class="btn alt" data-do="menu">Main menu</button></div>`, actions.stay); speak(ch.outro, ch.id + '-out');
}
function compare(done) {
  const m = story.museum.comparison; actions.ok = () => { closePage(); setMode('play'); G.lock(); done && done(); };
  openPage(`<h2>Four players compared</h2><p>${esc(m.note)}</p><div class="tw"><table><thead><tr><th scope="col"></th>${m.players.map(p => `<th scope="col">${esc(p)}</th>`).join('')}<th scope="col">What to know</th></tr></thead><tbody>${m.rows.map(r => `<tr><th scope="row">${esc(r.label)}</th>${r.values.map(v => `<td>${esc(v)}</td>`).join('')}<td class="n">${esc(r.note || '')}</td></tr>`).join('')}</tbody></table></div><p style="margin-top:20px">${esc(m.cutoffNote)}</p><div class="row"><button class="btn" data-do="ok" data-first>Back to the hall</button></div>`, actions.ok);
}

/* ---------- the finale ---------- */
let lit = 0;
function finaleLights() { const c = G.world.anchors.centre, d = Math.hypot(P.x - c.x, P.z - c.z), e = G.world.anchors.tunnelExit, all = Math.hypot(e.x - c.x, e.z - c.z), k = Math.floor(clamp(1 - d / all, 0, 1) * 6); if (k > lit) { lit = k; G.world.setLights(k * .055); Snd.on && Snd.lamp(); } }
async function finale() {
  if (mode === 'cine') return; const my = playId, w = G.world, c = w.anchors.centre, D = $('#dream'), img = $('#frame'), line = $('.line', cine), alive = () => my === playId; setMode('cine'); skipAll = false; ui.how(''); P.frozen = true; const face = Math.PI / 2; G.placePlayer(c.x, c.z, face); cine.classList.remove('off'); $('.head p', cine).textContent = ''; $('.head h2', cine).textContent = ''; line.textContent = ''; D.className = ''; D.innerHTML = '';
  const base = w.height(c.x, c.z), f = V(-Math.sin(face), 0, -Math.cos(face)), r = V(Math.cos(face), 0, -Math.sin(face)), pt = (a, b, y) => V(c.x + f.x * a + r.x * b, base + y, c.z + f.z * a + r.z * b);
  Snd.score(null); G.cam.override = flight(pt(-7, 1.5, 1.2), pt(-3.4, .4, 1.6), pt(4, 0, 1.7), pt(6, 0, 1.8), 50, 6); await hold(3.2); if (!alive()) return; Snd.score('grand');
  // the journey: his shirts, one after another, cut with the photographs
  const cams = [[pt(3, 1.4, 1.3), pt(2.6, .5, 1.5)], [pt(-3, -1.5, .5), pt(-2.6, -.6, .8)], [pt(2.2, -1.6, 1.7), pt(2.5, -.5, 1.6)], [pt(-3.6, 1.6, 2.2), pt(-3, .8, 1.7)]], pic = { return: 'return' };
  for (let i = 0; i < story.finale.montage.length && !skipAll; i++) {
    const m = story.finale.montage[i], cc = CH.find(x => x.id === m.chapterId), ph = photosOf(cc.id)[0]; line.textContent = m.line; Snd.on && Snd.heart(); if (ph) { img.src = ph.file; img.alt = ph.caption; img.classList.add('on'); w.setScreen && w.setScreen(ph.file); }
    P.ch.setKit(cc.kit === 'child' ? { ...KIT.child, child: false } : KIT[cc.kit]); const q = cams[i % 4]; G.cam.override = flight(q[0], q[1], pt(0, 0, 1.45), pt(0, 0, 1.5), 42, 4); w.setLights(.14 + i * .02); await hold(ph ? 1.9 : .4); img.classList.remove('on'); await hold(1.3); if (!alive()) return;
  }
  img.classList.remove('on'); line.textContent = ''; const first = photosOf('madeira')[0]; first && w.setScreen && w.setScreen(first.file); w.setLights(0); Snd.crowd(.15); await hold(1.2); if (!alive()) return;
  const say = async (t, k, cam) => { if (skipAll) return; D.innerHTML = `<span>${t}</span>`; G.cam.override = cam; w.setLights(k); Snd.on && Snd.lamp(); await wait(60); D.firstChild.classList.add('on'); await hold(3); if (D.firstChild) D.firstChild.classList.remove('on'); await hold(.7); };
  await say('From Madeira to the world.', .3, flight(pt(-6, 0, .35), pt(-5, 0, .5), pt(0, 0, 1.6), pt(0, 0, 2), 40)); if (!alive()) return;
  await say('From a dream to a legacy.', .65, flight(pt(-16, 9, 3), pt(-14, 6, 4), pt(6, 0, 4), pt(10, 0, 6), 54)); if (!alive()) return;
  D.innerHTML = ''; w.setLights(0); const gp = photosOf('goat')[0]; gp && w.setScreen && w.setScreen(gp.file); await hold(1.3); if (!alive()) return;
  skipAll = false; P.ch.act('celebrate', { kind: 'leap' }); await hold(.75); if (!alive()) return; w.setLights(1); w.cheer && w.cheer(1); Snd.crowd(1.3); Snd.on && (Snd.lamp(), Snd.goal(1.1)); confetti({ x: c.x, y: base, z: c.z }, ['#c9a55c', '#f3f1ec', '#8a6d35', '#ffffff']);
  // the word itself stands in the stadium behind him, so he is always in front of it
  const asp = innerWidth / innerHeight, W = Math.min(25, 13.4 * asp), sign = new THREE.Mesh(new THREE.PlaneGeometry(W, W * .27), new THREE.MeshBasicMaterial({ map: G.canvasTex(2048, 552, (g, a, b) => { let z = 640; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; do { z -= 10; g.font = `700 ${z}px "Barlow Condensed","Arial Narrow",sans-serif`; } while (g.measureText('THE GOAT').width > a * .98); const q = g.createLinearGradient(0, 60, 0, b); q.addColorStop(0, '#f1d999'); q.addColorStop(.5, '#c9a55c'); q.addColorStop(1, '#8a6a30'); g.fillStyle = q; g.fillText('THE GOAT', a / 2, b * .93); }), transparent: true, opacity: 0, toneMapped: false, fog: false, depthWrite: false }));
  const sp = pt(-13, -W * .075, W * .135 + (asp < 1 ? 1.6 : .5)); sign.position.copy(sp); sign.lookAt(pt(0, -W * .075, sp.y - base)); w.group.add(sign); let show = 0; const near1 = flight(pt(5.6, 1.1, .5), pt(4.9, 0, .8), pt(0, 0, 1.5), pt(0, 0, asp < 1 ? 1.5 : 1.95), asp < 1 ? 58 : 44, 7);
  const fade = f => dt => { f(dt); show = Math.min(1, show + dt * .9); sign.material.opacity = ease(show); if (!P.ch.busy) P.ch.act('celebrate', { kind: 'arms' }); };
  G.cam.override = near1; await hold(1.9); if (!alive()) return; G.cam.override = fade(near1); Snd.on && (Snd.lamp(), Snd.goal(1)); w.cheer && w.cheer(1); P.ch.act('celebrate', { kind: 'arms' });
  D.innerHTML = '<span class="name">Cristiano Ronaldo</span>'; await wait(60); D.children[0] && D.children[0].classList.add('on'); await hold(6); if (!alive()) return;
  D.innerHTML = ''; w.cheer && w.cheer(1); G.cam.override = fade(flight(pt(4.9, 0, .8), pt(30, 3, 9), pt(0, 0, 1.95), pt(-8, 0, 5), 44, 9));
  await hold(8); if (!alive()) return; if (!save.done.includes('final')) save.done.push('final'); mark('won', 'centre'); ended = true;
  D.innerHTML = ''; cine.classList.add('off'); Snd.crowd(1); actions.stay = () => { closePage(); G.cam.override = null; P.frozen = false; setMode('play'); G.putBall(c.x - 3, c.z); refresh(); hint('The pitch is yours.'); G.lock(); }; actions.menu = toMenu; actions.museum = () => play(CH.findIndex(x => x.id === 'museum'), true);
  const all = CH.reduce((n, x) => n + x.memories.length, 0), got = CH.reduce((n, x) => n + x.memories.filter(m => (save.mem[x.id] || []).includes(m.id)).length, 0);
  openPage(`<h2>The end, for now</h2><p>He is still playing. The numbers in this story are correct to ${esc(story.cutoff)}. You read ${got} of ${all} story boards.</p><div class="row"><button class="btn" data-do="stay" data-first>Stay on the pitch</button><button class="btn alt" data-do="museum">Back to the museum</button><button class="btn alt" data-do="menu">Main menu</button></div>`, actions.stay);
}

/* ---------- every frame while playing ---------- */
let nav = null, navKey = '', navD = null, navT = 0, way = null; // the marker leads round corners instead of pointing through walls
function wayTo(goal, dt) {
  navT -= dt; const key = goal.x.toFixed(0) + ',' + goal.z.toFixed(0); if (nav && nav.w !== G.world) nav = null;
  if (!nav) { nav = G.makeNav(G.world); nav.w = G.world; navKey = ''; } if (key !== navKey) { navKey = key; navD = nav.field(goal.x, goal.z); navT = 0; }
  if (navT <= 0) { navT = .3; way = null; if (!nav.clear(P.x, P.z, goal.x, goal.z)) { const p = nav.path(navD, P.x, P.z); if (p) for (let i = Math.min(p.length - 1, 120); i > 2; i -= 2) if (nav.clear(P.x, P.z, p[i].x, p[i].z)) { way = p[i]; break; } } }
  return way || goal;
}
let posT = 0; const partied = []; const nextParty = () => { const all = (G.CELEBRATIONS || ['leap', 'arms', 'slide', 'calm']).filter(k => !['pile', 'trophy'].includes(k)), left = all.filter(k => !partied.includes(k)), k = left[(Math.random() * left.length) | 0] || all[0]; partied.push(k); if (partied.length > 3) partied.shift(); return k; }; // no celebration comes back within the last three
const scr = V(), mk = $('#mark'), act = $('#act'), aim = $('#aim'), pw = $('#power'), pb = $('b', pw); let ringT = 0;
function tick(dt) {
  if (G.challenge) G.tickChallenge(dt); tickConfetti(dt); tickPeople(dt); spots.forEach(s => { if (s.kind === 'find') { s.m.rotation.y += dt * 1.6; s.m.position.y = s.y + Math.sin(ringT * 2 + s.i) * .05; } }); ringT += dt; const pulse = .62 + Math.sin(ringT * 2.6) * .28; { const now = pending(); spots.forEach(s => { const r = s.ring || (s.b && s.b.ring); if (r) r.material.opacity = (s.kind === 'task' || s.kind === 'visit') && now && s.t !== now || s.kind === 'exit' && now ? .16 : s.kind === 'mem' || s.kind === 'photo' ? pulse * .7 : pulse; }); } // only the next job glows
  if (mode !== 'play') { near = null; act.hidden = true; mk.hidden = true; aim.classList.remove('on'); pw.classList.remove('on'); return; }
  if (hintT > 0) { hintT -= dt; if (hintT <= 0) ui.how(''); }
  // shooting display
  const close = B.on && Math.hypot(B.p.x - P.x, B.p.z - P.z) < 2.4 && !inRoom; G.kick.aimed = close && !!G.challenge && G.challenge.def.kind !== 'dribble'; if (keysT > 0) { keysT -= dt; if (keysT <= 0) $('#keys').hidden = true; } aim.classList.toggle('on', close || !!(G.challenge && G.challenge.def.kind === 'cross')); pw.classList.toggle('on', G.kick.on); if (G.kick.on) { pb.style.transform = `scaleX(${G.kick.load})`; pw.classList.toggle('hot', G.kick.load > .8); }
  if (G.take('celebrate') && !P.ch.busy && P.grounded) { const kind = nextParty(); if (G.celebrate && ch.bed === 'stadium' && !G.challenge) G.celebrate({ world: G.world, scorer: P.ch, mates: [], kind }); else P.ch.act('celebrate', { kind }); G.world.cheer && G.world.cheer(.6); }
  for (const tk of (G.TACKLES || ['tackle-slide', 'tackle-scissor', 'tackle-stand', 'tackle-barge', 'tackle-crunch'])) { if (G.take(tk)) G.doTackle && G.doTackle(tk); }
  if (!free && !inRoom && !G.challenge && (posT += dt) > 5) { posT = 0; if (P.grounded) { save.pos = { id: ch.id, x: +P.x.toFixed(2), z: +P.z.toFixed(2), yaw: +P.yaw.toFixed(2) }; store(); } }
  if (G.challenge) { act.hidden = true; mk.hidden = true; G.take('interact'); return; }
  if (G.take('reset') && B.on) { const f = 1.2; G.putBall(P.x - Math.sin(P.yaw) * f, P.z - Math.cos(P.yaw) * f); }
  // nearest thing to use
  near = null; let q = 1e9; spots.forEach(s => { const d = Math.hypot(s.x - P.x, s.z - P.z); if (d < s.r && d < q) { q = d; near = s; } }); act.hidden = !near; if (near) $('span', act).textContent = near.label; if (G.take('interact') && near) return interact(near);
  if (inRoom) { mk.hidden = true; return; }
  // objectives that need no button
  const t = pending(); let goal = null;
  if (t) {
    const at1 = t.type === 'visit' ? t.at.filter(k => G.world.anchors[k] && !won(t.id + ':' + k))[0] : t.at, bd = t.type === 'boards' ? spots.filter(s => s.kind === 'mem' && !memDone(s.m.id)).sort((p, q) => Math.hypot(p.x - P.x, p.z - P.z) - Math.hypot(q.x - P.x, q.z - P.z))[0] : null, a = bd || G.world.anchors[at1] || G.world.spawn; goal = a; if (t.type === 'visit' && !t.act) { const s = spots.find(q => q.kind === 'visit' && q.k === at1); if (s && Math.hypot(s.x - P.x, s.z - P.z) < s.r) visit(s); }
    if (t.type === 'ball') { goal = B.p; if (P.has) { Snd.on && Snd.found(); complete(t); } }
    else if (t.type === 'carry') { if (!P.has && Math.hypot(B.p.x - P.x, B.p.z - P.z) > 7) goal = B.p; if (Math.hypot(P.x - a.x, P.z - a.z) < t.r && Math.hypot(B.p.x - P.x, B.p.z - P.z) < 5) { Snd.on && Snd.found(); complete(t); } }
    else if (t.type === 'reach') { if (Math.hypot(P.x - a.x, P.z - a.z) < t.r) { if (t.then === 'finale') { if (!won(t.id) || !ended) return void finale(); } else { complete(t); G.world.cheer && G.world.cheer(.8); Snd.on && Snd.goal(.5); } } }
  } else if (!ended && ch.id === 'final') { const a = G.world.anchors.centre; goal = a; if (Math.hypot(P.x - a.x, P.z - a.z) < 3.2) return void finale(); }
  else if (ch.id !== 'final' && !free) goal = G.world.anchors.exit;
  if (ch.id === 'final' && !ended) finaleLights();
  // marker on the screen edge or over the goal
  const d = goal ? Math.hypot(goal.x - P.x, goal.z - P.z) : 0; mk.hidden = !goal || d < 3; if (!mk.hidden) {
    const go = wayTo(goal, dt); scr.set(go.x, G.world.height(go.x, go.z) + 2.3, go.z).project(G.camera); let x = scr.x, y = scr.y; const back = scr.z > 1; if (back) { x = -x; y = -.8; } if (back || Math.abs(x) > .9 || Math.abs(y) > .8) { const m = Math.max(Math.abs(x) / .9, Math.abs(y) / .8, back ? 1 : 0) || 1; x /= m; y /= m; }
    mk.style.transform = `translate(${((x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - y) / 2 * innerHeight).toFixed(1)}px)`; const tx = Math.round(d) + ' m'; if (mk.lastElementChild.textContent !== tx) mk.lastElementChild.textContent = tx;
  }
}
addEventListener('mousemove', e => { if (inspect) { inspect.o.rotation.y += e.movementX * .008; inspect.o.rotation.x = clamp(inspect.o.rotation.x + e.movementY * .003, -.3, .3); } });
addEventListener('pointermove', e => { if (inspect && e.pointerType !== 'mouse') inspect.o.rotation.y += e.movementX * .01; });

/* ---------- pause, menus, pages ---------- */
G.onPause = () => {
  if (mode === 'card') return closeCard(); if (mode === 'page') { pageClose && pageClose(); return; } if (mode !== 'play') return;
  G.paused = true; actions.resume = () => { closePage(); G.paused = false; setMode('play'); G.lock(); }; actions.restart = () => play(idx, true); actions.travel = () => roam(G.onPauseAgain); actions.leave = () => { closePage(); G.paused = false; endTask(true); setMode('play'); refresh(); G.lock(); }; actions.menu = toMenu; actions.set = () => settings(G.onPauseAgain); actions.chapters = () => chapters(G.onPauseAgain);
  const t = pending(); openPage(`<h2>Paused</h2><p>${esc(ch.title)}. ${t ? 'Next: ' + esc(t.label) + '.' : ''}</p><div class="row"><button class="btn" data-do="resume" data-first>Resume</button>${G.challenge ? '<button class="btn alt" data-do="leave">Leave this challenge</button>' : ''}${free ? '<button class="btn alt" data-do="travel">Travel</button>' : '<button class="btn alt" data-do="restart">Restart chapter</button>'}<button class="btn alt" data-do="chapters">Chapters</button><button class="btn alt" data-do="set">Settings</button><button class="btn alt" data-do="menu">Main menu</button></div>${G.touch ? '' : `<div class="row" style="gap:12px 26px;margin-top:40px">${DESK.map(([k, l]) => `<span><kbd>${k}</kbd> ${l}</span>`).join('')}<span><kbd>A</kbd> <kbd>D</kbd> Bend a shot</span><span><kbd>Esc</kbd> Pause</span></div>`}`, actions.resume);
};
G.onPauseAgain = () => { setMode('play'); G.onPause(); };
$('#pauseb').addEventListener('click', () => G.onPause());
G.onLost = () => { openPage('<h2>The picture stopped</h2><p>The graphics card dropped the game. Your progress is saved. Reload the page to carry on.</p>'); };
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play' && !G.manual) G.onPause(); });

function chapters(from) {
  actions.go = v => { startSound(); play(+v); }; actions.back = from; const thumb = c => (photosOf(c.id)[0] || photosOf('goat')[0] || credits[0] || { file: '' }).file;
  openPage(`<h2>Chapters</h2><ul class="chap">${CH.map((c, i) => `<li><button data-do="go" data-v="${i}" ${unlocked(i) ? '' : 'disabled'}><img src="${thumb(c)}" alt=""><span><b>${esc(c.title)}</b><small>${unlocked(i) ? esc(c.place) + (save.done.includes(c.id) ? '. Finished.' : '') : 'Finish the chapter before it first'}</small></span></button></li>`).join('')}</ul><div class="row"><button class="btn alt" data-do="back">Back</button></div>`, from);
}
const placeOf = c => ({ home: 'His first home', madeira: 'A street in Funchal', andorinha: 'Andorinha ground', nacional: 'Nacional ground', goodbye: 'Madeira airport', lisbon: 'The dormitory', sporting: 'The academy', debut: 'Lisbon stadium', united: 'Manchester', madrid: 'Madrid', juventus: 'Turin', portugal: 'Portugal', nassr: 'Riyadh', mindset: 'The training room', museum: 'The museum' }[c.id]);
let hour = 'day';
function roam(from) { // open world: every place you have reached, at the hour you choose, nothing to finish
  actions.back = from; actions.hour = v => { hour = v; roam(from); }; actions.go = v => { startSound(); play(+v, true, { free: true, light: hour }); }; const open = c => placeOf(c) && (['home', 'madeira', 'andorinha'].includes(c.id) || unlocked(CH.indexOf(c))), thumb = c => (photosOf(c.id)[0] || photosOf('madeira')[0] || credits[0] || { file: '' }).file, all = CH.filter(placeOf), got = all.reduce((k, c) => k + (save.found[c.id] || []).length, 0);
  openPage(`<h2>Free roam</h2><p>Walk anywhere, play any challenge, meet people and look for the hidden gold balls. You have found ${got} of ${all.length * 3}.</p><div class="row" role="group" aria-label="Time of day">${['day', 'evening', 'night'].map(k => `<button class="btn ${hour === k ? '' : 'alt'}" data-do="hour" data-v="${k}" aria-pressed="${hour === k}">${k[0].toUpperCase() + k.slice(1)}</button>`).join('')}</div><ul class="chap">${all.map(c => `<li><button data-do="go" data-v="${CH.indexOf(c)}" ${open(c) ? '' : 'disabled'}><img src="${thumb(c)}" alt=""><span><b>${esc(placeOf(c))}</b><small>${open(c) ? `${esc(c.years)}. ${(save.found[c.id] || []).length} of 3 found.` : 'Reach it in the story first'}</small></span></button></li>`).join('')}</ul><div class="row"><button class="btn alt" data-do="back">Back</button></div>`, from);
}
let yearKind = 'all';
function years(from) { // everything that happened, in order, with where it was read
  actions.back = from; actions.kind = v => { yearKind = v; years(from); }; const kinds = { all: 'Everything', life: 'Life', club: 'Clubs', country: 'Portugal', award: 'Awards', setback: 'Hard times' }, list = LIFE.timeline.filter(e => yearKind === 'all' || e.kind === yearKind), by = [...new Set(list.map(e => e.y))].sort((a, b) => a - b);
  openPage(`<h2>His life, year by year</h2><p>From 1985 to today. Facts are correct to ${esc(story.cutoff)}.</p><div class="row" role="group" aria-label="Show">${Object.entries(kinds).map(([k, t]) => `<button class="btn ${yearKind === k ? '' : 'alt'}" data-do="kind" data-v="${k}" aria-pressed="${yearKind === k}">${t}</button>`).join('')}</div><ol class="years">${by.map(y => `<li><h3>${y}</h3><div>${list.filter(e => e.y === y).map(e => `<p><b>${esc(e.title)}</b> <small>${esc(e.date)}</small><br>${esc(e.text)}${(e.src || [])[0] ? ` <a href="${esc(e.src[0])}" target="_blank" rel="noopener">Source</a>` : ''}</p>`).join('')}</div></li>`).join('')}</ol><div class="row"><button class="btn alt" data-do="back">Back</button></div>`, from);
}
function settings(from) {
  const s = save.set; actions.back = from; actions.wipe = () => { store(true); save.done = []; save.mem = {}; save.won = {}; save.found = {}; save.pos = null; save.last = null; store(); settings(from); };
  const range = (id, k, t, lo = 0, hi = 1, st = .05) => `<label for="${id}">${t}</label><input id="${id}" type="range" min="${lo}" max="${hi}" step="${st}" value="${s[k]}" data-k="${k}">`, box = (id, k, t) => `<label for="${id}">${t}</label><input id="${id}" type="checkbox" ${s[k] ? 'checked' : ''} data-k="${k}">`, pick = (id, k, t, o) => `<label for="${id}">${t}</label><select id="${id}" data-k="${k}">${o.map(([v, x]) => `<option value="${v}" ${String(s[k]) === String(v) ? 'selected' : ''}>${x}</option>`).join('')}</select>`;
  openPage(`<h2>Settings</h2><h3>Picture</h3><div class="set">${pick('g1', 'gfx', 'Graphics', [['auto', 'Automatic'], ['low', 'Low, for weaker devices'], ['medium', 'Medium'], ['high', 'High, for strong devices']])}${pick('g2', 'fps', 'Frame rate', [[0, 'As fast as possible'], [30, '30, saves battery'], [60, '60']])}${box('g3', 'meter', 'Show frames per second')}${box('g4', 'calm', 'Less camera movement')}</div><h3>Sound</h3><div class="set">${range('v1', 'vol', 'Everything')}${range('v2', 'music', 'Music')}${range('v3', 'fx', 'Effects')}${range('v4', 'say', 'Narrator')}${range('v5', 'ambient', 'Surroundings and crowd')}${box('v6', 'voice', 'Narrator reads the story')}${box('v7', 'subs', 'Subtitles')}</div><h3>Controls</h3><div class="set">${range('c1', 'sens', 'Camera speed', .3, 2.4, .1)}${box('c2', 'invert', 'Flip up and down')}</div><div class="row"><button class="btn" data-do="back" data-first>Back</button><button class="btn alt" data-do="wipe">Erase my progress</button></div>`, from);
}
body.addEventListener('input', e => { const k = e.target.dataset.k; if (!k) return; save.set[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'range' ? +e.target.value : e.target.value; applySet(); store(); });
function creditsPage() {
  actions.back = toMenuNow; openPage(`<h2>Credits</h2><p>An unofficial fan-made documentary. It is not connected to Cristiano Ronaldo, any club or any federation. The player and the trophies are original models, not official likenesses. Shirts use plain club colours without crests.</p><p>Facts are correct to ${esc(story.cutoff)}. Music is original and made by the game itself. 3D by three.js.</p><h3 style="font-size:30px;margin:26px 0 14px">Photographs${(G.audioCredits || []).length ? ' and sound' : ''}</h3><ul class="cred">${[...credits, ...(G.audioCredits || [])].map(c => `<li>${esc(c.caption)} <a href="${esc(c.source)}" target="_blank" rel="noopener">${esc(c.author)}</a>, <a href="${esc(c.licenseUrl || c.source)}" target="_blank" rel="noopener">${esc(c.license)}</a>${c.change ? ', ' + esc(c.change) : ''}.</li>`).join('')}</ul><div class="row"><button class="btn" data-do="back" data-first>Back</button></div>`, toMenuNow);
}
const startSound = () => { if (save.set.sound) Snd.start(); };
let menuT = 0;
function toMenuNow() { closePage(); mode = 'menu'; G.input.enabled = false; $('#hud').hidden = true; $('#menu').hidden = false; drawMenu(); }
async function toMenu() { G.stopChallenge(); playId++; speak(''); closePage(); cine.classList.add('off'); card.hidden = true; load.classList.remove('off'); $('h2', load).textContent = 'Ronaldo'; bar('Back to the menu', .4); await paint(); await menuScene(); toMenuNow(); load.classList.add('off'); Snd.scene(ch.bed); Snd.score('calm'); }
async function menuScene() { // the menu plays over the street in Funchal
  if (G.world) G.scene.remove(G.world.group); freeAll(main); freeAll(room); room = null; inRoom = false; removePeople(); free = false; idx = CH.findIndex(c => c.id === 'madeira'); ch = CH[idx]; main = ch.build(); G.setCharacter(KIT.child); G.setWorld(main); G.onTick = null; P.frozen = true; setMode('menu'); const s = main.spawn, f = V(-Math.sin(s.yaw), 0, -Math.cos(s.yaw)), r = V(Math.cos(s.yaw), 0, -Math.sin(s.yaw)); G.putBall(s.x + f.x * .5 + r.x * .25, s.z + f.z * .5 + r.z * .25); B.dribble = false; menuT = 0;
  G.cam.override = dt => { menuT += G.reduced ? 0 : dt; const wide = innerWidth > innerHeight, k = Math.sin(menuT * .1) * .3, y = P.y; G.camera.position.set(s.x - f.x * 3.2 + r.x * (wide ? -1.5 + k : k), y + 1.05, s.z - f.z * 3.2 + r.z * (wide ? -1.5 + k : k)); G.camera.lookAt(s.x + f.x * 6 + r.x * (wide ? -1.1 : 0), y + (wide ? 1.7 : .4), s.z + f.z * 6 + r.z * (wide ? -1.1 : 0)); G.setFov(wide ? 50 : 66); };
  G.renderer.compile(G.scene, G.camera); G.paused = false; G.step(.016);
}
function drawMenu() {
  const i = CH.findIndex(c => c.id === save.last), can = i >= 0 && (save.done.length > 0 || Object.keys(save.won).length > 0 || Object.keys(save.mem).length > 0 || !!save.pos), nav = $('#menu nav'), next = can && save.done.includes(CH[i].id) && CH[i + 1] ? i + 1 : i, pos = can && next === i && save.pos && save.pos.id === CH[i].id ? save.pos : null;
  const items = [can && ['Continue: ' + CH[next].title, () => play(next, !!pos || (next === i && save.done.includes(CH[i].id)), { pos })], [can ? 'Story from the beginning' : 'Start the story', () => play(0)], ['Free roam', () => roam(toMenuNow)], ['Chapters', () => chapters(toMenuNow)], LIFE.timeline.length && ['His life, year by year', () => years(toMenuNow)], ['Trophy room', () => play(CH.findIndex(c => c.id === 'museum'), true)], ['Settings', () => settings(toMenuNow)], ['Credits', creditsPage]].filter(Boolean);
  nav.innerHTML = ''; items.forEach(([t, f], k) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; if (!k) b.className = 'first'; b.addEventListener('click', () => { startSound(); Snd.on && Snd.ui(); f(); }); nav.append(b); }); nav.firstChild.focus({ preventScroll: true });
}
$$('#pads button, #tackles button').forEach(b => G.bindTouch(b, b.dataset.t)); act.addEventListener('click', () => { if (near && mode === 'play') interact(near); });

/* ---------- start ---------- */
(async () => {
  try {
    bar('Reading the story', .15); const all = await fetch('assets/credits.json').then(r => r.ok ? r.json() : Promise.reject(new Error('credits'))).catch(() => []); credits = all.filter(c => /\.(jpe?g|png|webp)$/i.test(c.file)); G.audioCredits = all.filter(c => /\.mp3$/i.test(c.file)); G.audioFiles = G.audioCredits.map(c => c.file.split('/').pop().replace('.mp3', ''));
    bar('Loading the type', .3); if (document.fonts) await Promise.race([Promise.all([document.fonts.load('700 40px "Barlow Condensed"'), document.fonts.load('600 20px Barlow')]).catch(() => {}), wait(2500)]);
    bar('Building the street in Funchal', .45); await paint(); await menuScene(); bar('Ready', 1); toMenuNow(); await wait(150); load.classList.add('off');
  } catch (e) { console.error(e); bar('The game could not start: ' + e.message, .3); }
})();
G.dev = { roam, years, settings, unlocked, get folk() { return folk; }, get free() { return free; }, play, CH, get spots() { return spots; }, interact, get mode() { return mode; }, save, complete, get near() { return near; }, skip() { skipAll = true; }, closeCard, actions, tick }; // used by the automated play-tests
})();
