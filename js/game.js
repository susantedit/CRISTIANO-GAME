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
const KEY = 'ronaldo-journey-1';
const save = { done: [], mem: {}, won: {}, last: null, set: { vol: .8, music: .5, sens: 1, invert: false, gfx: 'auto', voice: false, calm: G.reduced, sound: true } };
try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) { Object.assign(save.set, s.set); ['done', 'mem', 'won', 'last'].forEach(k => { if (s[k]) save[k] = s[k]; }); } } catch (e) {}
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
function applySet() { const s = save.set; Snd.vol = s.vol; Snd.music = s.music; Snd.volumes(); G.cam.sens = s.sens; G.cam.invert = s.invert; G.reduced = s.calm; if (s.gfx !== 'auto') G.quality = s.gfx; }
applySet();

/* ---------- small interface pieces ---------- */
const ui = G.ui = {
  score(a, b) { $('#board').hidden = a === null; if (a !== null) { $('#sc').textContent = a; $('#sl').textContent = b || ''; } },
  clock(t, limit) { const c = $('#clock'); c.hidden = t === null; if (t !== null) { c.textContent = limit ? t.toFixed(1) : Math.max(0, Math.ceil(t)); c.classList.toggle('low', limit ? t > limit : t < 10); } },
  flash(m) { const f = $('#flash'); f.textContent = m; f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); clearTimeout(ui.ft); ui.ft = setTimeout(() => { f.classList.remove('on'); f.textContent = ''; }, 1500); },
  how(t) { const h = $('#how'); h.hidden = !t; h.innerHTML = t || ''; }
};
const speak = t => { try { speechSynthesis.cancel(); if (save.set.voice && t) { const u = new SpeechSynthesisUtterance(t); u.lang = 'en-GB'; u.rate = .96; u.volume = save.set.vol; speechSynthesis.speak(u); } } catch (e) {} };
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
  { id: 'museum', kit: 'portugal', surface: 'stone', mood: 'calm', bed: 'hall', title: 'Count for yourself', place: 'The museum', years: 'To ' + story.cutoff, build: () => museum(), start: 'Look around. Every number here can be checked.',
    intro: ['Everything he has won is in this room.', 'At the end of the hall, three other players stand next to him. You can decide what it adds up to.'], tasks: [{ id: 'table', type: 'table', at: 'exit', label: 'Find the comparison at the end of the hall', sign: 'Four players compared' }] },
  { id: 'final', kit: 'portugal', surface: 'grass', mood: null, bed: 'dark', title: 'The GOAT', place: 'One last stadium', years: '', build: stad('final', ['#26282b', '#2f3134', '#3a3c3f', '#c9a55c'], 'CRISTIANO RONALDO'), start: 'Walk to the centre of the pitch.', intro: [], tasks: [{ id: 'centre', type: 'reach', at: 'centre', r: 3.2, label: 'Walk to the centre of the pitch', then: 'finale' }] }
];
CH.forEach(c => { const s = story.chapters.find(x => x.id === c.id); if (s) Object.assign(c, { title: s.title, place: s.place, years: s.years, intro: s.intro, memories: s.memories, outro: s.outro, stats: s.stats }); c.memories = c.memories || []; });
const KIND = { 'champions-league': 'bigears', 'premier-league': 'league', 'la-liga': 'league', 'serie-a': 'league', 'saudi-league': 'league', 'club-world-cup': 'cup', 'euro-2016': 'euro', 'nations-league': 'nations', 'ballon-dor': 'ballon', 'golden-shoe': 'boot', 'cl-goals': 'cup', 'international-goals': 'shirt', 'international-caps': 'shirt', 'six-world-cups': 'cup', 'madrid-goals': 'shirt' };
const museum = () => G.worlds.gallery({ theme: 'goat', exhibits: [...story.museum.achievements.map(a => ({ id: a.id, kind: KIND[a.id] || 'cup', label: a.title, sub: a.years, kit: a.id === 'madrid-goals' ? KIT.madrid : KIT.portugal })), ...photosOf('museum').slice(0, 4).map((p, i) => ({ id: 'mp' + i, kind: 'photo', label: p.caption, url: p.file }))] });
const unlocked = i => i === 0 || save.done.includes(CH[i - 1].id) || save.done.includes(CH[i].id) || CH[i].id === 'museum';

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
const postGeo = G.mergeGeos([new THREE.BoxGeometry(.05, .95, .05).translate(-.5, .475, 0), new THREE.BoxGeometry(.05, .95, .05).translate(.5, .475, 0), new THREE.BoxGeometry(.06, .05, .55).translate(-.5, .025, 0), new THREE.BoxGeometry(.06, .05, .55).translate(.5, .025, 0), new THREE.BoxGeometry(1.26, .86, .05).translate(0, 1.36, -.01)]);
const postMat = new THREE.MeshLambertMaterial({ color: '#222426' });
function makeBoard(p, o) {
  const g = new THREE.Group(), w = G.world; g.position.set(p.x, w.height(p.x, p.z), p.z); g.rotation.y = p.yaw || 0; const s = new THREE.Mesh(postGeo, postMat); s.castShadow = true;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.2, .8), new THREE.MeshBasicMaterial({ map: boardFace(o), toneMapped: false, color: '#e2e0da' })); face.position.set(0, 1.36, .02); g.add(s, face);
  if (o.photo) G.loadTex(o.photo.file).then(t => { const tx = t.clone(); tx.needsUpdate = true; const a = t.image.width / t.image.height; if (a > 1.5) { tx.repeat.set(1.5 / a, 1); tx.offset.set((1 - 1.5 / a) / 2, 0); } else { tx.repeat.set(1, a / 1.5); tx.offset.set(0, (1 - a / 1.5) * .7); } face.material.map = tx; face.material.needsUpdate = true; }).catch(() => {});
  const ring = G.makeRing(.95); ring.position.set(0, .03, .9); g.add(ring); w.group.add(g);
  const col = { type: 'box', x: p.x, z: p.z, hx: .62, hz: .1, rot: p.yaw || 0, h: 1.8, noCam: true }; w.colliders.push(col);
  return { g, ring, face, x: p.x + Math.sin(p.yaw || 0) * .95, z: p.z + Math.cos(p.yaw || 0) * .95, remove() { w.group.remove(g); const i = w.colliders.indexOf(col); if (i >= 0) w.colliders.splice(i, 1); } };
}

/* ---------- running a chapter ---------- */
let ch = null, idx = 0, spots = [], main = null, room = null, inRoom = false, back = null, fails = {}, ended = false, near = null, hintT = 0, conf = null;
const bar = (t, v) => { $('p', load).textContent = t; $('b', load).style.transform = `scaleX(${v})`; };
const words = t => t.replace(/\{(\w+)\}/g, (m, k) => ({ shoot: G.touch ? '<b>Shoot</b>' : '<kbd>F</kbd> or the left mouse button', sprint: G.touch ? 'Pushing the stick all the way' : '<kbd>Shift</kbd>', jump: G.touch ? '<b>Jump</b>' : '<kbd>Space</kbd>', look: G.touch ? 'a swipe on the right' : 'the mouse', bend: G.touch ? 'the stick left or right' : '<kbd>A</kbd> or <kbd>D</kbd>' }[k] || m));
const memDone = id => (save.mem[ch.id] || []).includes(id), won = id => (save.won[ch.id] || []).includes(id);
const mark = (k, id) => { const o = save[k]; o[ch.id] = o[ch.id] || []; if (!o[ch.id].includes(id)) o[ch.id].push(id); store(); };
const freeAll = w => { if (!w) return; w.dispose && w.dispose(); };

let playId = 0;
async function play(i, quick) {
  const my = ++playId; idx = i; closePage(); $('#card').hidden = true; $('#menu').hidden = true; G.stopChallenge && G.stopChallenge(); setMode('load'); G.paused = true; G.unlock(); speak('');
  const c = CH[i]; $('h2', load).textContent = c.title; load.classList.remove('off'); bar(`${c.place}`, .08); await paint();
  if (G.world) { G.scene.remove(G.world.group); } freeAll(main); freeAll(room); main = room = null; inRoom = false; ch = c; fails = {}; ended = false; save.last = c.id; store();
  await Promise.all(photosOf(c.id).slice(0, 8).map(p => G.loadTex(p.file).catch(() => {}))); if (my !== playId) return; bar('Building ' + c.place, .3); await paint();
  try { main = c.build(); } catch (e) { console.error(e); bar('This chapter could not be built. Reload the page to try again.', .3); return; }
  bar('Getting the player ready', .75); await paint();
  G.setCharacter(KIT[c.kit]); enter(main); bar('Drawing the first picture', .9); await paint();
  G.renderer.compile(G.scene, G.camera); G.paused = false; setMode('cine'); G.step(.016); bar('Ready', 1); await wait(120); if (my !== playId) return;
  Snd.scene(c.bed); Snd.score(c.mood); load.classList.add('off');
  if (!quick && c.intro.length) await cutscene(c); if (my !== playId) return;
  begin();
}
function enter(w, pos) {
  G.setWorld(w); w.surface = ch.surface; if (inRoom) w.surface = 'stone'; if (pos) G.placePlayer(pos.x, pos.z, pos.yaw); spots = []; near = null; conf = null; G.onTick = tick;
  if (inRoom) return fillRoom(w, ch.gallery.items.map(([id, kind, t, text]) => ({ id, title: t, text })));
  if (ch.id === 'museum') fillRoom(w, story.museum.achievements.map(a => ({ id: a.id, title: a.title, text: a.text, date: a.years })));
  if (ch.id === 'final') { w.setLights && w.setLights(0); }
  // story boards
  const where = ch.where ? ch.where(w) : null, slots = where ? null : (ch.memories.length ? sideSlots(w, ch.memories.length + 6) : []); let n = 0;
  ch.memories.forEach(m => { const p = where ? where[m.id] : slots[n++], ph = photoFor(m.id), b = makeBoard(p, { title: m.title, sub: m.date, photo: ph }); b.ring.visible = !memDone(m.id); spots.push({ kind: 'mem', m, ph, b, x: b.x, z: b.z, r: 2, label: 'Read: ' + m.title }); });
  // extra photographs to find
  const used = new Set(ch.memories.map(m => (photoFor(m.id) || {}).file)), extra = photosOf(ch.id).filter(p => !used.has(p.file));
  const free = slots ? () => slots[n++] : ch.extra ? () => ch.extra(w)[n++] : () => null;
  extra.slice(0, 4).forEach((p, k) => { const place = free(); if (!place) return; const id = 'ph' + k, b = makeBoard(place, { title: 'Photograph', photo: p }); b.ring.visible = !memDone(id); spots.push({ kind: 'photo', id, ph: p, b, x: b.x, z: b.z, r: 2, label: 'Look at the photograph' }); });
  // gallery door
  if (ch.gallery) { const p = at(w, 'tunnelMid'), b = { x: p.x, z: p.z }; spots.push({ kind: 'room', x: b.x, z: b.z, r: 2.4, label: 'Enter the ' + ch.gallery.name.toLowerCase() }); }
  // task signs
  ch.tasks.forEach(t => { const p = w.anchors[t.at] || w.spawn; if (t.type === 'play' || t.type === 'lift') { const r = G.makeRing(1.25); r.position.set(p.x, w.height(p.x, p.z) + .035, p.z); w.group.add(r); spots.push({ kind: 'task', t, ring: r, x: p.x, z: p.z, r: 2.3, label: t.sign }); } else if (t.type === 'table') { const q = at(w, t.at, -2.6, 0), b = makeBoard({ x: q.x, z: q.z, yaw: q.yaw }, { title: 'Four players compared', sub: 'Open the table' }); spots.push({ kind: 'task', t, ring: b.ring, x: b.x, z: b.z, r: 2.4, label: 'Open the comparison' }); } });
  const e = w.anchors.exit; if (e && ch.id !== 'final') { const r = G.makeRing(1.1, '#f3f1ec'); r.position.set(e.x, w.height(e.x, e.z) + .03, e.z); w.group.add(r); spots.push({ kind: 'exit', ring: r, x: e.x, z: e.z, r: 2.3, label: ch.id === 'museum' ? 'Go to the last stadium' : 'Finish this chapter' }); }
  resetBall();
}
function resetBall() { // a ball to play with, whenever the chapter allows it
  const w = G.world, first = ch.tasks.find(t => t.type === 'ball'); if (inRoom || ch.id === 'museum' || ch.id === 'final') return G.hideBall();
  const a = first && !won(first.id) ? w.anchors[first.at] : first ? w.anchors.court : w.anchors.tunnelExit ? { x: w.anchors.tunnelExit.x, z: w.anchors.tunnelExit.z - 6 } : w.anchors.pitch; if (a) G.putBall(a.x, a.z);
}
const pending = () => ch.tasks.find(t => !won(t.id)), ready = () => !pending();
function refresh() {
  if (!ch) return; $('#chn').textContent = inRoom ? ch.gallery.name : ch.title; const t = pending(); $('#goal').textContent = inRoom ? 'Look around. The way out is at the door.' : t ? t.label : ended ? 'Play for as long as you like' : ch.id === 'final' ? '' : 'Go to the exit when you are ready';
  const tot = ch.memories.length, got = ch.memories.filter(m => memDone(m.id)).length; $('#count').textContent = tot && !inRoom ? `${got} of ${tot} story boards read` : '';
}
let keysT = 45; // the key list leaves after the first minute; the pause screen keeps it
const DESK = [['WASD', 'Move'], ['Mouse', 'Look'], ['Shift', 'Sprint'], ['Space', 'Jump'], ['F', 'Hold to shoot'], ['E', 'Interact'], ['R', 'Get the ball'], ['C', 'Celebrate']];
$('#keys').innerHTML = DESK.map(([k, t]) => `<span><kbd>${k}</kbd></span><span>${t}</span>`).join('');
function begin() {
  G.cam.override = null; P.frozen = false; G.placePlayer(G.world.spawn.x, G.world.spawn.z, G.world.spawn.yaw); setMode('play'); refresh(); hint(ch.start, 7); G.canvasFocus && G.canvasFocus(); $('#gl').focus({ preventScroll: true });
}
const hint = (t, s = 6) => { ui.how(words(t)); hintT = s; };

/* ---------- interaction ---------- */
const card = $('#card'); let cardDone = null, inspect = null;
function openCard(o, done) {
  setMode('card'); P.frozen = true; const im = $('img', card), cap = $('.cap', card); im.hidden = !o.photo; cap.hidden = !o.photo; if (o.photo) { im.src = o.photo.file; im.alt = o.photo.caption; cap.textContent = `${o.photo.caption} Photo: ${o.photo.author}, ${o.photo.license}.`; }
  $('.d', card).textContent = o.date || ''; $('h2', card).textContent = o.title || ''; $('.t', card).textContent = o.text || ''; card.hidden = false; card.scrollTop = 0; cardDone = done || null; ui.how(''); $('#act').hidden = true; $('.btn', card).focus({ preventScroll: true }); speak(o.text); $('.btn', card).innerHTML = G.touch ? 'Close' : 'Close <kbd>E</kbd>';
}
function closeCard() { if (card.hidden) return; card.hidden = true; P.frozen = false; speak(''); if (inspect) { inspect.o.rotation.set(0, inspect.y0, 0); inspect = null; G.cam.override = null; } const d = cardDone; cardDone = null; setMode('play'); $('#gl').focus({ preventScroll: true }); d && d(); refresh(); }
$('.btn', card).addEventListener('click', closeCard);

function interact(s) {
  if (P.ch && !P.ch.busy && s.kind !== 'exit' && s.kind !== 'room') P.ch.act('interact');
  if (s.kind === 'mem') { const fresh = !memDone(s.m.id); Snd.on && Snd.found(); openCard({ title: s.m.title, date: s.m.date, text: s.m.text, photo: s.ph }, () => { mark('mem', s.m.id); s.b.ring.visible = false; if (fresh && ch.memories.every(m => memDone(m.id))) { Snd.on && Snd.unlock(); hint('You have read every story board in this chapter.'); } }); }
  else if (s.kind === 'photo') { Snd.on && Snd.found(); openCard({ title: 'Photograph found', photo: s.ph, text: '' }, () => { mark('mem', s.id); s.b.ring.visible = false; }); }
  else if (s.kind === 'exhibit') { Snd.on && Snd.found(); const o = s.o; inspect = { o, y0: o.rotation.y, p: V(s.ax, 0, s.az) }; o.getWorldPosition(inspect.p); const box = new THREE.Box3().setFromObject(o), c = box.getCenter(V()), r = Math.max(.35, box.getSize(V()).length() * 1.15), d = V(P.x - c.x, 0, P.z - c.z).normalize(), side = V(-d.z, 0, d.x); openCard({ title: s.d.title, date: s.d.date, text: s.d.text + (G.touch ? '' : ' Move the mouse to turn it.') });
    const from = G.camera.position.clone(), to = c.clone().addScaledVector(d, r * 1.35).add(V(0, r * .12, 0)), look = c.clone().addScaledVector(side, innerWidth > 800 ? -r * .42 : 0).add(V(0, innerWidth > 800 ? 0 : -r * .35, 0)); let t = 0; P.ch.group.visible = false; G.cam.override = dt => { t += dt; G.camera.position.lerpVectors(from, to, ease(t / .7)); G.camera.lookAt(look); G.setFov(44); o.rotation.y += dt * .35; P.ch.group.visible = false; }; }
  else if (s.kind === 'room') goRoom();
  else if (s.kind === 'door') leaveRoom();
  else if (s.kind === 'exit') { if (ready()) finish(); else hint('Not yet. First: ' + pending().label.toLowerCase() + '.'); }
  else if (s.kind === 'task') { const t = s.t; if (t.type === 'table') return compare(() => { complete(t); }); if (t.type === 'lift') return liftTrophy(t); startTask(t); }
}
function startTask(t) {
  const w = G.world; spots.forEach(s => { if (s.ring) s.ring.visible = false; if (s.b && Math.abs(s.b.g.position.z) < 33) s.b.g.visible = false; }); hint(t.how, 14);
  G.sfx('whistle'); G.startChallenge(t.def(w), (ok, text) => { P.frozen = true; setTimeout(() => result(t, ok, text), ok ? 1500 : 700); });
}
function endTask(goBack) { G.stopChallenge(); P.frozen = false; spots.forEach(s => { if (s.ring) s.ring.visible = s.kind === 'mem' ? !memDone(s.m.id) : s.kind === 'photo' ? !memDone(s.id) : true; if (s.b) s.b.g.visible = true; }); if (goBack) { resetBall(); } }
function result(t, ok, text) {
  if (!G.challenge || mode === 'menu') return; if (!ok) fails[t.id] = (fails[t.id] || 0) + 1; const may = ok || won(t.id) || fails[t.id] >= 2; if (ok) Snd.on && Snd.unlock();
  actions.again = () => { closePage(); endTask(); setMode('play'); G.lock(); startTask(t); }; actions.on = () => { closePage(); endTask(true); setMode('play'); G.lock(); if (may) complete(t); refresh(); };
  openPage(`<h2>${ok ? 'Done' : 'Not this time'}</h2><p>${esc(text)}${!ok && may ? ' You can try again, or carry on with the story.' : ''}</p><div class="row"><button class="btn" data-do="${ok ? 'on' : 'again'}" data-first>${ok ? 'Carry on' : 'Try again'}</button><button class="btn alt" data-do="${ok ? 'again' : 'on'}">${ok ? 'Play it again' : may ? 'Carry on' : 'Leave it for now'}</button></div>`, actions.on);
}
function complete(t) { if (won(t.id)) return; mark('won', t.id); refresh(); const n = pending(); if (t.next) hint(t.next, 8); else if (n) hint('Next: ' + n.label + '.'); else if (ch.id !== 'final') hint('Chapter complete. Read what you missed, or go to the exit.', 9); }

/* trophy rooms */
function fillRoom(w, items) {
  items.forEach(d => { const a = w.anchors[d.id], o = w.exhibits && w.exhibits[d.id]; if (!a || !o) return; spots.push({ kind: 'exhibit', d, o, x: a.x, z: a.z, ax: a.x, az: a.z, r: 1.9, label: 'Look at: ' + d.title }); });
  if (inRoom) { const e = w.anchors.entrance || w.spawn; spots.push({ kind: 'door', x: e.x, z: e.z, r: 1.8, label: 'Back to the tunnel' }); G.hideBall(); }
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
  return [hero];
}
async function cutscene(c) {
  const my = playId, S = shots(c); skipAll = false; P.frozen = true; cine.classList.remove('off'); $('.head p', cine).textContent = [c.place, c.years].filter(Boolean).join(', '); $('.head h2', cine).textContent = c.title; $('.line', cine).textContent = ''; $('#dream').innerHTML = '';
  G.cam.override = S[0]; await hold(1.8);
  for (let i = 0; i < c.intro.length && !skipAll; i++) { if (i) { G.cam.override = S[Math.min(i, S.length - 1)]; $('.head h2', cine).textContent = ''; $('.head p', cine).textContent = ''; } $('.line', cine).textContent = c.intro[i]; speak(c.intro[i]); await hold(2.4 + c.intro[i].length * .05); if (my !== playId) return; }
  cine.classList.add('off'); $('.line', cine).textContent = ''; speak('');
}

/* ---------- end of a chapter ---------- */
function finish() {
  if (!save.done.includes(ch.id)) { save.done.push(ch.id); store(); } const n = CH[idx + 1]; if (ch.id === 'museum') return play(idx + 1); Snd.on && Snd.unlock(); const got = ch.memories.filter(m => memDone(m.id)).length;
  actions.next = () => play(idx + 1); actions.stay = () => { closePage(); setMode('play'); G.lock(); }; actions.menu = toMenu;
  openPage(`<h2>${esc(ch.title)}</h2><ul class="stats">${ch.stats.map(s => `<li><span class="big">${esc(s.n)}</span>${esc(s.label)}</li>`).join('')}</ul><p>${esc(ch.outro)}</p><p>You read ${got} of ${ch.memories.length} story boards here.</p><div class="row"><button class="btn" data-do="next" data-first>Next: ${esc(n.title)}</button><button class="btn alt" data-do="stay">Stay here</button><button class="btn alt" data-do="menu">Main menu</button></div>`, actions.stay);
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
  await say('He started with a dream.', .22, flight(pt(-6, 0, .35), pt(-5, 0, .5), pt(0, 0, 1.6), pt(0, 0, 2), 40)); if (!alive()) return;
  await say('He built a legacy.', .45, flight(pt(-16, 9, 3), pt(-14, 6, 4), pt(6, 0, 4), pt(10, 0, 6), 54)); if (!alive()) return;
  await say('He changed the game.', .7, flight(pt(5, 0, .6), pt(4, 0, 1.2), pt(0, 0, 1.6), pt(0, 0, 1.6), 44)); if (!alive()) return;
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
const scr = V(), mk = $('#mark'), act = $('#act'), aim = $('#aim'), pw = $('#power'), pb = $('b', pw); let ringT = 0;
function tick(dt) {
  if (G.challenge) G.tickChallenge(dt); tickConfetti(dt); ringT += dt; const pulse = .62 + Math.sin(ringT * 2.6) * .28; spots.forEach(s => { const r = s.ring || (s.b && s.b.ring); if (r) r.material.opacity = pulse; });
  if (mode !== 'play') { near = null; act.hidden = true; mk.hidden = true; aim.classList.remove('on'); pw.classList.remove('on'); return; }
  if (hintT > 0) { hintT -= dt; if (hintT <= 0) ui.how(''); }
  // shooting display
  const close = B.on && Math.hypot(B.p.x - P.x, B.p.z - P.z) < 2.4 && !inRoom; G.kick.aimed = close && !!G.challenge && G.challenge.def.kind !== 'dribble'; if (keysT > 0) { keysT -= dt; if (keysT <= 0) $('#keys').hidden = true; } aim.classList.toggle('on', close || !!(G.challenge && G.challenge.def.kind === 'cross')); pw.classList.toggle('on', G.kick.on); if (G.kick.on) { pb.style.transform = `scaleX(${G.kick.load})`; pw.classList.toggle('hot', G.kick.load > .8); }
  if (G.take('celebrate') && !P.ch.busy && P.grounded) { P.ch.act('celebrate', { kind: ['leap', 'arms', 'slide', 'calm'][(Math.random() * 4) | 0] }); G.world.cheer && G.world.cheer(.6); }
  if (G.challenge) { act.hidden = true; mk.hidden = true; G.take('interact'); return; }
  if (G.take('reset') && B.on) { const f = 1.2; G.putBall(P.x - Math.sin(P.yaw) * f, P.z - Math.cos(P.yaw) * f); }
  // nearest thing to use
  near = null; let q = 1e9; spots.forEach(s => { const d = Math.hypot(s.x - P.x, s.z - P.z); if (d < s.r && d < q) { q = d; near = s; } }); act.hidden = !near; if (near) $('span', act).textContent = near.label; if (G.take('interact') && near) return interact(near);
  if (inRoom) { mk.hidden = true; return; }
  // objectives that need no button
  const t = pending(); let goal = null;
  if (t) {
    const a = G.world.anchors[t.at] || G.world.spawn; goal = a;
    if (t.type === 'ball') { goal = B.p; if (P.has) { Snd.on && Snd.found(); complete(t); } }
    else if (t.type === 'carry') { if (!P.has && Math.hypot(B.p.x - P.x, B.p.z - P.z) > 7) goal = B.p; if (Math.hypot(P.x - a.x, P.z - a.z) < t.r && Math.hypot(B.p.x - P.x, B.p.z - P.z) < 5) { Snd.on && Snd.found(); complete(t); } }
    else if (t.type === 'reach') { if (Math.hypot(P.x - a.x, P.z - a.z) < t.r) { if (t.then === 'finale') { if (!won(t.id) || !ended) return void finale(); } else { complete(t); G.world.cheer && G.world.cheer(.8); Snd.on && Snd.goal(.5); } } }
  } else if (!ended && ch.id === 'final') { const a = G.world.anchors.centre; goal = a; if (Math.hypot(P.x - a.x, P.z - a.z) < 3.2) return void finale(); }
  else if (ch.id !== 'final') goal = G.world.anchors.exit;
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
  G.paused = true; actions.resume = () => { closePage(); G.paused = false; setMode('play'); G.lock(); }; actions.restart = () => play(idx, true); actions.leave = () => { closePage(); G.paused = false; endTask(true); setMode('play'); refresh(); G.lock(); }; actions.menu = toMenu; actions.set = () => settings(G.onPauseAgain); actions.chapters = () => chapters(G.onPauseAgain);
  const t = pending(); openPage(`<h2>Paused</h2><p>${esc(ch.title)}. ${t ? 'Next: ' + esc(t.label) + '.' : ''}</p><div class="row"><button class="btn" data-do="resume" data-first>Resume</button>${G.challenge ? '<button class="btn alt" data-do="leave">Leave this challenge</button>' : ''}<button class="btn alt" data-do="restart">Restart chapter</button><button class="btn alt" data-do="chapters">Chapters</button><button class="btn alt" data-do="set">Settings</button><button class="btn alt" data-do="menu">Main menu</button></div>${G.touch ? '' : `<div class="row" style="gap:12px 26px;margin-top:40px">${DESK.map(([k, l]) => `<span><kbd>${k}</kbd> ${l}</span>`).join('')}<span><kbd>A</kbd> <kbd>D</kbd> Bend a shot</span><span><kbd>Esc</kbd> Pause</span></div>`}`, actions.resume);
};
G.onPauseAgain = () => { setMode('play'); G.onPause(); };
$('#pauseb').addEventListener('click', () => G.onPause());
G.onLost = () => { openPage('<h2>The picture stopped</h2><p>The graphics card dropped the game. Your progress is saved. Reload the page to carry on.</p>'); };
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play' && !G.manual) G.onPause(); });

function chapters(from) {
  actions.go = v => { startSound(); play(+v); }; actions.back = from; const thumb = c => (photosOf(c.id)[0] || photosOf('goat')[0] || credits[0] || { file: '' }).file;
  openPage(`<h2>Chapters</h2><ul class="chap">${CH.map((c, i) => `<li><button data-do="go" data-v="${i}" ${unlocked(i) ? '' : 'disabled'}><img src="${thumb(c)}" alt=""><span><b>${esc(c.title)}</b><small>${unlocked(i) ? esc(c.place) + (save.done.includes(c.id) ? '. Finished.' : '') : 'Finish the chapter before it first'}</small></span></button></li>`).join('')}</ul><div class="row"><button class="btn alt" data-do="back">Back</button></div>`, from);
}
function settings(from) {
  const s = save.set; actions.back = from; actions.wipe = () => { save.done = []; save.mem = {}; save.won = {}; save.last = null; store(); settings(from); };
  openPage(`<h2>Settings</h2><div class="set"><label for="s1">Volume</label><input id="s1" type="range" min="0" max="1" step=".05" value="${s.vol}" data-k="vol"><label for="s2">Music</label><input id="s2" type="range" min="0" max="1" step=".05" value="${s.music}" data-k="music"><label for="s3">Camera speed</label><input id="s3" type="range" min=".3" max="2.4" step=".1" value="${s.sens}" data-k="sens"><label for="s4">Flip up and down</label><input id="s4" type="checkbox" ${s.invert ? 'checked' : ''} data-k="invert"><label for="s5">Read the story aloud</label><input id="s5" type="checkbox" ${s.voice ? 'checked' : ''} data-k="voice"><label for="s6">Less camera movement</label><input id="s6" type="checkbox" ${s.calm ? 'checked' : ''} data-k="calm"><label for="s7">Graphics (from the next chapter)</label><select id="s7" data-k="gfx">${['auto', 'low', 'high'].map(v => `<option value="${v}" ${s.gfx === v ? 'selected' : ''}>${v[0].toUpperCase() + v.slice(1)}</option>`).join('')}</select></div><div class="row"><button class="btn" data-do="back" data-first>Back</button><button class="btn alt" data-do="wipe">Erase my progress</button></div>`, from);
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
  if (G.world) G.scene.remove(G.world.group); freeAll(main); freeAll(room); room = null; inRoom = false; ch = CH[0]; idx = 0; main = ch.build(); G.setCharacter(KIT.child); G.setWorld(main); G.onTick = null; P.frozen = true; setMode('menu'); const s = main.spawn, f = V(-Math.sin(s.yaw), 0, -Math.cos(s.yaw)), r = V(Math.cos(s.yaw), 0, -Math.sin(s.yaw)); G.putBall(s.x + f.x * .5 + r.x * .25, s.z + f.z * .5 + r.z * .25); B.dribble = false; menuT = 0;
  G.cam.override = dt => { menuT += G.reduced ? 0 : dt; const wide = innerWidth > innerHeight, k = Math.sin(menuT * .1) * .3, y = P.y; G.camera.position.set(s.x - f.x * 3.2 + r.x * (wide ? -1.5 + k : k), y + 1.05, s.z - f.z * 3.2 + r.z * (wide ? -1.5 + k : k)); G.camera.lookAt(s.x + f.x * 6 + r.x * (wide ? -1.1 : 0), y + (wide ? 1.7 : .4), s.z + f.z * 6 + r.z * (wide ? -1.1 : 0)); G.setFov(wide ? 50 : 66); };
  G.renderer.compile(G.scene, G.camera); G.paused = false; G.step(.016);
}
function drawMenu() {
  const i = CH.findIndex(c => c.id === save.last), can = i >= 0 && (save.done.length || save.last !== 'madeira' || (save.won.madeira || []).length), nav = $('#menu nav'), next = can && save.done.includes(CH[i].id) && CH[i + 1] ? i + 1 : i;
  const items = [can && ['Continue: ' + CH[next].title, () => play(next, next === i && save.done.includes(CH[i].id))], [can ? 'Start again from Madeira' : 'Start journey', () => play(0)], ['Chapters', () => chapters(toMenuNow)], ['Trophy room', () => play(CH.findIndex(c => c.id === 'museum'), true)], ['Settings', () => settings(toMenuNow)], ['Credits', creditsPage]].filter(Boolean);
  nav.innerHTML = ''; items.forEach(([t, f], k) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; if (!k) b.className = 'first'; b.addEventListener('click', () => { startSound(); Snd.on && Snd.ui(); f(); }); nav.append(b); }); nav.firstChild.focus({ preventScroll: true });
}
$$('#pads button').forEach(b => G.bindTouch(b, b.dataset.t)); act.addEventListener('click', () => { if (near && mode === 'play') interact(near); });

/* ---------- start ---------- */
(async () => {
  try {
    bar('Reading the story', .15); const all = await fetch('assets/credits.json').then(r => r.ok ? r.json() : Promise.reject(new Error('credits'))).catch(() => []); credits = all.filter(c => /\.(jpe?g|png|webp)$/i.test(c.file)); G.audioCredits = all.filter(c => /\.mp3$/i.test(c.file)); G.audioFiles = G.audioCredits.map(c => c.file.split('/').pop().replace('.mp3', ''));
    bar('Loading the type', .3); if (document.fonts) await Promise.race([Promise.all([document.fonts.load('700 40px "Barlow Condensed"'), document.fonts.load('600 20px Barlow')]).catch(() => {}), wait(2500)]);
    bar('Building the street in Funchal', .45); await paint(); await menuScene(); bar('Ready', 1); toMenuNow(); await wait(150); load.classList.add('off');
  } catch (e) { console.error(e); bar('The game could not start: ' + e.message, .3); }
})();
G.dev = { play, CH, get spots() { return spots; }, interact, get mode() { return mode; }, save, complete, get near() { return near; }, skip() { skipAll = true; }, closeCard, actions, tick }; // used by the automated play-tests
})();
