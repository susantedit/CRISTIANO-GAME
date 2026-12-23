/* All sound is synthesised here with Web Audio: no audio files.
   Interface used by world.js: Snd.on, toggle(), scene(), kick(), whistle(), roar() */
(() => {
'use strict';
let ctx, master, noise, beds, scene = 'stadium', timer = 0;
const Snd = { on: false };
const rnd = (a, b) => a + Math.random() * (b - a);

function pinkBuffer(sec) {
  const n = ctx.sampleRate * sec, buf = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch); let a = 0, b = 0, c = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1;
      a = .99765 * a + w * .099046; b = .963 * b + w * .2965164; c = .57 * c + w * 1.0526913;
      d[i] = (a + b + c + w * .1848) * .16;
    }
    for (let i = 0; i < 4000; i++) { const f = i / 4000; d[i] = d[i] * f + d[n - 4000 + i] * (1 - f); } // softer loop seam
  }
  return buf;
}
const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
function filt(type, f, q, to) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; }
function src(to, rate = 1) { const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; s.playbackRate.value = rate; s.connect(to); s.start(0, rnd(0, 5)); return s; }
function done(node, ...rest) { node.onended = () => { [node, ...rest].forEach(n => n.disconnect()); }; }

function build() {
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.connect(ctx.destination);
  master = gain(0, comp);
  noise = pinkBuffer(7);
  beds = { crowd: gain(0, master), sea: gain(0, master), pad: gain(0, master), voices: [] };
  // crowd: vowel-like bands, each drifting on its own
  const soft = filt('highshelf', 3200, .7, beds.crowd); soft.gain.value = -9;
  [[350, 1.1, .9, .82], [700, 1.4, .8, .93], [1100, 1.6, .5, 1.04], [2400, .9, .16, 1.13]].forEach(([f, q, v, r]) => {
    const g = gain(v, soft); src(filt('bandpass', f, q, g), r); beds.voices.push({ g, v });
  });
  // sea: slow swell over a dark rumble
  const swell = gain(.55, beds.sea); src(filt('lowpass', 480, .4, swell), .7);
  const wind = gain(.06, beds.sea); src(filt('bandpass', 900, .5, wind), .9);
  const lfo = ctx.createOscillator(); lfo.frequency.value = .11; lfo.connect(gain(.38, swell.gain)); lfo.start();
  // warm pad for the finale
  const lp = filt('lowpass', 620, .3, beds.pad);
  [110, 164.81, 220, 277.18, 329.63].forEach((f, i) => [-4, 4].forEach(det => {
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.detune.value = det; o.connect(gain(.05 / (1 + i * .25), lp)); o.start();
  }));
}
const ramp = (p, v, t) => { p.cancelScheduledValues(ctx.currentTime); p.setTargetAtTime(v, ctx.currentTime, t); };
function levels() {
  const L = { street: [0, .5, 0], stadium: [.5, 0, 0], goat: [.6, 0, .55] }[scene] || [.5, 0, 0];
  ramp(beds.crowd.gain, L[0], .5); ramp(beds.sea.gain, L[1], .5); ramp(beds.pad.gain, L[2], .9);
}
function burst(type, f, q, v, at, dec, rate = 1) {
  const g = gain(0, master), b = filt(type, f, q, g), s = src(b, rate);
  g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(.0001, at + dec);
  s.stop(at + dec + .02); done(s, b, g);
}
function bell() {
  const t = ctx.currentTime;
  [[392, 1], [784, .4], [940, .28], [1176, .18]].forEach(([f, v]) => {
    const o = ctx.createOscillator(), g = gain(0, master); o.frequency.value = f; o.connect(g);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.025 * v, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + 3.5);
    o.start(t); o.stop(t + 3.6); done(o, g);
  });
}
function tick() { // keeps the ambience alive
  if (!Snd.on) return;
  if (scene === 'street') { if (Math.random() < .07) bell(); }
  else {
    beds.voices.forEach(o => o.g.gain.setTargetAtTime(o.v * rnd(.65, 1.35), ctx.currentTime, .9));
    if (Math.random() < .3) for (let i = 0, t = ctx.currentTime + .05; i < 10; i++) burst('bandpass', rnd(1000, 2100), 1.2, rnd(.02, .06), t + rnd(0, 1.4), .05);
  }
  timer = setTimeout(tick, rnd(900, 1900));
}

Snd.toggle = () => {
  if (!ctx) build();
  Snd.on = !Snd.on;
  if (Snd.on) { ctx.resume(); ramp(master.gain, .9, .14); levels(); clearTimeout(timer); tick(); }
  else { clearTimeout(timer); ramp(master.gain, 0, .12); setTimeout(() => { if (!Snd.on) ctx.suspend(); }, 700); }
  window.dispatchEvent(new CustomEvent(Snd.on ? 'snd:on' : 'snd:off'));
  return Snd.on;
};
Snd.scene = n => { scene = n; if (Snd.on) levels(); };
Snd.kick = (s = 1) => {
  if (!Snd.on) return;
  const t = ctx.currentTime, o = ctx.createOscillator(), g = gain(0, master);
  o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(48, t + .1); o.connect(g);
  g.gain.setValueAtTime(.9 * s, t); g.gain.exponentialRampToValueAtTime(.0001, t + .2);
  o.start(t); o.stop(t + .22); done(o, g);
  burst('bandpass', 1500, .8, .9 * s, t, .045);
};
Snd.whistle = () => {
  if (!Snd.on) return;
  const t = ctx.currentTime, g = gain(0, master);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.045, t + .03); g.gain.setValueAtTime(.045, t + .38); g.gain.linearRampToValueAtTime(0, t + .5);
  const tr = ctx.createOscillator(), td = ctx.createGain(); tr.frequency.value = 34; td.gain.value = 130; tr.connect(td); tr.start(t); tr.stop(t + .55);
  [2850, 3080].forEach(f => { const o = ctx.createOscillator(); o.frequency.value = f; td.connect(o.frequency); o.connect(g); o.start(t); o.stop(t + .55); });
  done(tr, td, g);
  burst('highpass', 3000, .5, .03, t, .45);
};
Snd.roar = (l = 1) => {
  if (!Snd.on) return;
  const t = ctx.currentTime;
  [[480, 1, 1.5, .85], [950, 1.1, 1.2, 1], [1700, 1, .45, 1.1]].forEach(([f, q, v, r]) => {
    const g = gain(0, master), b = filt('bandpass', f * .75, q, g), s = src(b, r);
    b.frequency.setTargetAtTime(f * 1.2, t, .25); b.frequency.setTargetAtTime(f * .85, t + 1.6, 1.2);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v * l, t + .28); g.gain.setTargetAtTime(0, t + 1.1, 1.1);
    s.stop(t + 6); done(s, b, g);
  });
};
document.addEventListener('visibilitychange', () => { if (ctx && Snd.on) document.hidden ? ctx.suspend() : ctx.resume(); });
window.Snd = Snd;
})();
