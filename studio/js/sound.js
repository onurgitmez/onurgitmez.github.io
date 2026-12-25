// Little tunes, made up on the spot: every genre has its own feel, and every film its own theme
// (worked out from its title, so sequels share the theme of the first part).
(function (root) {
const MAJOR = [0, 2, 4, 5, 7, 9, 11], MINOR = [0, 2, 3, 5, 7, 8, 10], BLUES = [0, 3, 5, 6, 7, 10], PENTA = [0, 2, 4, 7, 9], SPANISH = [0, 1, 4, 5, 7, 8, 10];
// [waveform, beats per minute, scale, swing, drum pattern (k = kick, s = snare, h = hat, 8 steps), root note, bass]
const FEEL = {
  comedy: ['square', 144, MAJOR, .3, 'k.h.k.hh', 62, 1], drama: ['sine', 66, MINOR, 0, '........', 55, 1], western: ['triangle', 112, PENTA, .1, 'k.hhk.hh', 52, 1],
  romance: ['sine', 78, MAJOR, .1, '........', 60, 1], musical: ['square', 152, MAJOR, .33, 'k.hhs.hh', 60, 1], mystery: ['triangle', 88, SPANISH, .2, 'h...h...', 54, 1],
  adventure: ['sawtooth', 132, MAJOR, 0, 'k..kk.s.', 57, 1], horror: ['sine', 58, SPANISH, 0, 'k.......', 45, 1], epic: ['sawtooth', 84, MINOR, 0, 'k...k.kk', 48, 1],
  thriller: ['square', 126, SPANISH, 0, 'k.k.k.k.', 47, 1], scifi: ['sawtooth', 108, MINOR, 0, 'k..hk..h', 55, 1], action: ['sawtooth', 160, MINOR, 0, 'k.skk.sk', 50, 1],
  animation: ['triangle', 138, PENTA, .1, 'k.h.s.h.', 67, 1], superhero: ['sawtooth', 120, MAJOR, 0, 'k.kks.k.', 53, 1], docu: ['triangle', 82, PENTA, 0, '........', 57, 1],
  interactive: ['square', 150, MINOR, 0, 'k.hsk.hs', 60, 1], noir: ['sine', 72, BLUES, .33, 'h.h.h.hh', 50, 1], war: ['square', 100, MINOR, 0, 's.sss.ss', 50, 1],
  crime: ['triangle', 96, BLUES, .2, 'k.h.s.hh', 48, 1], fantasy: ['triangle', 92, MAJOR, 0, '........', 62, 1], disaster: ['sawtooth', 140, SPANISH, 0, 'k.k.k.kk', 45, 1],
  romcom: ['triangle', 124, MAJOR, .15, 'k.h.s.h.', 64, 1], biopic: ['sine', 84, MAJOR, 0, '........', 55, 1], heist: ['square', 116, BLUES, .25, 'k.hhs.hk', 50, 1]
};
const KEY = 'silverscreen_muted';
let ctx = null, out = null, muted = false;
try { muted = localStorage.getItem(KEY) === '1'; } catch (e) { /* private mode */ }

function start() {
  ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  stop();
  out = ctx.createGain(); out.gain.value = 0.5; out.connect(ctx.destination);
  return ctx.currentTime + 0.05;
}
function stop() { if (out) { out.gain.setTargetAtTime(0, ctx.currentTime, 0.03); const old = out; setTimeout(() => old.disconnect(), 300); out = null; } }
const hz = n => 440 * 2 ** ((n - 69) / 12);
function note(wave, freq, at, len, vol) {
  const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
  o.type = wave; o.frequency.value = freq; f.type = 'lowpass'; f.frequency.value = 2400;
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  o.connect(f).connect(g).connect(out); o.start(at); o.stop(at + len + 0.02);
}
let noise = null;
function drum(kind, at) {
  if (kind === 'k') {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(130, at); o.frequency.exponentialRampToValueAtTime(42, at + 0.12);
    g.gain.setValueAtTime(0.32, at); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.16);
    o.connect(g).connect(out); o.start(at); o.stop(at + 0.18); return;
  }
  if (!noise) { noise = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), hat = kind === 'h', len = hat ? 0.04 : 0.13;
  s.buffer = noise; f.type = 'highpass'; f.frequency.value = hat ? 7000 : 1400;
  g.gain.setValueAtTime(hat ? 0.05 : 0.14, at); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  s.connect(f).connect(g).connect(out); s.start(at); s.stop(at + len + 0.02);
}

// The notes of a theme: two bars that repeat with a different ending
function melody(title, genre) {
  let seed = 7;
  for (const c of title + genre) seed = (seed * 31 + c.charCodeAt(0)) % 2147483647;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const scale = FEEL[genre][2];
  let pos = Math.floor(rnd() * scale.length);
  const step = i => {
    if (i % 2 && rnd() < 0.42) return null;
    pos = Math.max(0, Math.min(scale.length * 2 - 1, pos + Math.round((rnd() - 0.5) * 4)));
    return pos;
  };
  const a = Array.from({ length: 8 }, (_, i) => step(i)), b = Array.from({ length: 8 }, (_, i) => step(i)), end = Array.from({ length: 8 }, (_, i) => step(i));
  end[6] = 0; end[7] = null;
  return [...a, ...b, ...a, ...end];
}
function play(title, genre) {
  if (muted || !FEEL[genre]) return;
  try {
    const [wave, bpm, scale, swing, drums, base, bass] = FEEL[genre], eighth = 30 / bpm, t0 = start();
    const pitch = p => base + scale[p % scale.length] + 12 * Math.floor(p / scale.length);
    const chords = [0, 3, 4, 0];
    melody(title, genre).forEach((p, i) => {
      const at = t0 + (i + (i % 2 ? swing : 0)) * eighth;
      if (p != null) note(wave, hz(pitch(p) + 12), at, eighth * (i % 8 === 6 ? 2.4 : 1.5), wave === 'sine' || wave === 'triangle' ? 0.2 : 0.09);
      if (bass && i % 2 === 0) note('triangle', hz(pitch(chords[Math.floor(i / 8)] % scale.length) - 12), at, eighth * 1.7, 0.2);
      const d = drums[i % 8].toLowerCase();
      if (d !== '.') drum(d, at);
    });
  } catch (e) { /* no audio here */ }
}
function chime(up = true) {   // awards, new eras
  if (muted) return;
  try { const t = start(); (up ? [60, 64, 67, 72] : [60, 55]).forEach((n, i) => note('triangle', hz(n), t + i * 0.11, 0.35, 0.18)); } catch (e) { /* no audio here */ }
}
const api = { play, stop, chime, melody, FEEL, get muted() { return muted; }, toggle() { muted = !muted; if (muted && ctx) stop(); try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch (e) { /* private mode */ } return muted; } };
if (typeof module !== 'undefined') module.exports = api; else root.Sound = api;
})(this);
