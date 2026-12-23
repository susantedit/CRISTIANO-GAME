/* Sound: real recordings from assets/audio when present, otherwise synthesised with Web Audio.
   The music is an original generative piece, so nothing here needs a licence. */
(() => {
'use strict';
const S = window.Snd = { on: false, vol: .8, music: .5 };
let ac, master, fx, bed, mus, noiseBuf, scene = null, timer = 0; const files = {}, beds = {};
const now = () => ac.currentTime;
S.start = () => {
  if (!ac) {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return false;
    ac = new A(); master = ac.createGain(); const lim = ac.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 6; master.connect(lim).connect(ac.destination);
    fx = ac.createGain(); bed = ac.createGain(); mus = ac.createGain(); [fx, bed, mus].forEach(g => g.connect(master));
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate); const d = noiseBuf.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; l = l * .86 + w * .14; d[i] = l * 2.6; }
    ['crowd-loop', 'crowd-goal', 'whistle', 'ball-kick', 'sea-loop'].forEach(n => { if (!(window.G && G.audioFiles && G.audioFiles.includes(n))) return; fetch('assets/audio/' + n + '.mp3').then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => ac.decodeAudioData(b)).then(b => { files[n] = b; if (n.endsWith('loop')) S.scene(scene, true); }).catch(() => {}); });
  }
  ac.resume(); S.on = true; S.volumes(); if (scene) S.scene(scene, true); return true;
};
S.stop = () => { S.on = false; if (ac) ac.suspend(); };
S.volumes = () => { if (!ac) return; master.gain.setTargetAtTime(S.vol, now(), .05); mus.gain.setTargetAtTime(S.music * .55, now(), .1); };
const noise = (dur, type, f0, f1, q, peak, at = 0, out = fx, attack = .004) => {
  const t = now() + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 2); s.stop(t + dur + .05);
};
const tone = (type, f0, f1, dur, peak, at = 0, out = fx, attack = .004) => {
  const t = now() + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g).connect(out); o.start(t); o.stop(t + dur + .05);
};
const play = (n, vol = 1, rate = 1, out = fx) => { if (!files[n]) return false; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = files[n]; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g).connect(out); s.start(); return true; };

S.step = (v = .4, surface = 'grass') => { if (surface === 'stone') { noise(.06, 'bandpass', 1500 + Math.random() * 500, 700, 1.4, .1 + v * .14); tone('sine', 110, 60, .05, .1 * v); } else noise(.1, 'lowpass', 900 + Math.random() * 300, 260, .6, .09 + v * .16); };
S.land = () => { noise(.14, 'lowpass', 700, 120, .7, .3); tone('sine', 95, 45, .1, .25); };
S.kick = (p = .6) => { if (!play('ball-kick', .5 + p * .7, .92 + Math.random() * .12)) { tone('sine', 190, 55, .13, .5 + p * .4); noise(.05, 'bandpass', 2300, 800, .8, .3 * p + .1); } };
S.bounce = (p = .4) => { tone('sine', 170, 80, .09, p * .5); noise(.04, 'lowpass', 1100, 300, .7, p * .22); };
S.post = (p = .8) => { [1, 2.32, 4.25].forEach((m, i) => tone('triangle', 430 * m, 424 * m, .9 / (i + 1), p * .3 / (i + 1))); noise(.05, 'highpass', 2000, 1500, .7, p * .3); };
S.net = (p = .7) => { noise(.34, 'highpass', 2600, 5200, .5, p * .22, 0, fx, .03); noise(.2, 'bandpass', 900, 500, .7, p * .16, .04); };
S.whistle = () => { if (play('whistle', .8)) return; for (const at of [0, .2]) { const t = now() + at, o = ac.createOscillator(), l = ac.createOscillator(), lg = ac.createGain(), g = ac.createGain(); o.type = 'square'; o.frequency.value = 2950; l.frequency.value = 38; lg.gain.value = 170; l.connect(lg).connect(o.frequency); const e = at ? .5 : .12; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.06, t + .01); g.gain.setValueAtTime(.06, t + e - .03); g.gain.linearRampToValueAtTime(0, t + e); o.connect(g).connect(fx); o.start(t); l.start(t); o.stop(t + e); l.stop(t + e); } };
S.goal = (v = 1) => { if (play('crowd-goal', .9 * v)) return; noise(4.2, 'bandpass', 620, 420, .55, .85 * v, 0, fx, .28); noise(3.2, 'bandpass', 1350, 900, .7, .4 * v, .05, fx, .22); };
S.roar = S.goal;
S.ooh = () => { noise(1.3, 'bandpass', 520, 260, 1.1, .4, 0, fx, .16); };
S.tick = () => tone('triangle', 880, 860, .07, .16);
S.ui = () => tone('triangle', 520, 500, .05, .1);
S.found = () => { tone('sine', 523, 523, .5, .16); tone('sine', 784, 784, .8, .14, .11); };
S.unlock = () => { [392, 523, 659, 784].forEach((f, i) => tone('triangle', f, f, 1.1, .13, i * .1)); };
S.lamp = () => { tone('sine', 62, 48, .55, .7); noise(.16, 'lowpass', 900, 140, .7, .5); noise(1.1, 'bandpass', 3400, 3100, 6, .03, .05); };
S.heart = () => { tone('sine', 58, 38, .16, .7); tone('sine', 52, 34, .18, .5, .24); };

/* background: sea and wind, morning air, stadium crowd, museum hush */
const loop = (type, f, q, vol, lfo, depth) => {
  const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(); s.buffer = noiseBuf; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = vol; l.frequency.value = lfo; lg.gain.value = vol * depth; l.connect(lg).connect(g.gain); s.connect(b).connect(g); s.start(0, Math.random() * 2); l.start(); return { out: g, stop() { s.stop(); l.stop(); } };
};
const fileLoop = (n, vol) => { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = files[n]; s.loop = true; g.gain.value = vol; s.connect(g); s.start(); return { out: g, stop() { s.stop(); } }; };
S.scene = (name, force) => {
  if (name === scene && !force) return; scene = name; if (!ac || !S.on) return;
  Object.keys(beds).forEach(k => { const b = beds[k]; delete beds[k]; b.g.gain.setTargetAtTime(0, now(), .5); setTimeout(() => b.l.forEach(x => { try { x.stop(); } catch (e) {} }), 2600); });
  if (!name) return; const g = ac.createGain(), l = []; g.gain.value = 0; g.connect(bed);
  if (name === 'street') l.push(files['sea-loop'] ? fileLoop('sea-loop', .5) : loop('lowpass', 420, .4, .34, .09, .7), loop('bandpass', 900, .5, .04, .21, .8));
  else if (name === 'training') l.push(loop('bandpass', 700, .4, .07, .13, .7), loop('highpass', 5200, .7, .008, 7.5, .9));
  else if (name === 'stadium') l.push(files['crowd-loop'] ? fileLoop('crowd-loop', .6) : loop('bandpass', 520, .5, .3, .17, .3), loop('bandpass', 260, .7, files['crowd-loop'] ? .04 : .22, .07, .4));
  else if (name === 'hall') l.push(loop('lowpass', 160, .6, .16, .05, .3));
  else if (name === 'dark') l.push(loop('lowpass', 110, .8, .2, .06, .5));
  l.forEach(x => x.out.connect(g)); g.gain.setTargetAtTime(1, now(), .9); beds[name] = { g, l };
};
S.crowd = v => { if (ac) bed.gain.setTargetAtTime(v, now(), .4); };

/* music: slow piano-like chords, mood set per chapter */
const moods = { calm: [[0, 7, 12, 16], [-3, 4, 9, 16], [-7, 5, 9, 12], [-5, 2, 11, 14]], drive: [[0, 7, 12, 15], [-4, 3, 8, 15], [-9, 3, 7, 10], [-2, 5, 10, 14]], grand: [[0, 7, 16, 19], [-5, 7, 14, 23], [-3, 4, 12, 19], [-7, 5, 12, 21]] };
let mood = null, bar = 0, nextT = 0;
const hz = n => 196 * 2 ** (n / 12);
const pluck = (f, at, v, len) => { [[1, 1], [2, .32], [3, .1]].forEach(([m, a]) => tone('sine', f * m, f * m, len / m ** .5, v * a, at - now(), mus, .012)); };
S.score = m => { mood = m; bar = 0; if (ac) nextT = now() + .3; clearInterval(timer); timer = setInterval(() => {
  if (!ac || !S.on || !mood || S.music <= 0) return; if (nextT < now() - 1) nextT = now() + .1;
  while (nextT < now() + 1.2) {
    const c = moods[mood][bar % 4], beat = mood === 'calm' ? .82 : mood === 'drive' ? .46 : .7; pluck(hz(c[0] - 12), nextT, .2, beat * 5.5);
    for (let i = 0; i < 6; i++) { const n = c[1 + (i * 2 + bar) % 3] + (i === 5 && bar % 2 ? 12 : 0); if (mood !== 'calm' || i % 2 === 0 || bar % 4 === 3) pluck(hz(n), nextT + i * beat * .667, .085 + (i === 0 ? .04 : 0), beat * 3); }
    c.forEach(n => { const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = hz(n) * (1 + (n % 3) * .0012); f.type = 'lowpass'; f.frequency.value = mood === 'grand' ? 900 : 480; g.gain.setValueAtTime(0, nextT); g.gain.linearRampToValueAtTime(mood === 'grand' ? .05 : .022, nextT + beat * 1.6); g.gain.linearRampToValueAtTime(0, nextT + beat * 4.6); o.connect(f).connect(g).connect(mus); o.start(nextT); o.stop(nextT + beat * 4.7); });
    if (mood !== 'calm') tone('sine', 70, 38, .22, .22, nextT - now(), mus); nextT += beat * 4; bar++;
  }
}, 300); };
document.addEventListener('visibilitychange', () => { if (ac && S.on) document.hidden ? ac.suspend() : ac.resume(); });
})();
