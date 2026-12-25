// Small shop sounds: a till, a door bell. Nothing plays until you touch something.
(function (root) {
const KEY = 'superbakkal_muted';
let ctx = null, muted = false;
try { muted = localStorage.getItem(KEY) === '1'; } catch (e) { /* private mode */ }
function tone(n, at, len, vol, type = 'triangle') {
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
  o.type = type; o.frequency.value = 440 * 2 ** ((n - 69) / 12);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len + 0.03);
}
const SOUNDS = {
  tap: () => tone(76, 0, 0.05, 0.02), beep: () => tone(93, 0, 0.07, 0.012, 'square'), buy: () => { tone(84, 0, 0.09, 0.035); tone(91, 0.07, 0.22, 0.035); },
  day: () => { tone(79, 0, 0.5, 0.03, 'sine'); tone(83, 0.14, 0.7, 0.03, 'sine'); }, ask: () => { tone(67, 0, 0.25, 0.04); tone(72, 0.15, 0.4, 0.04); },
  goal: () => [60, 64, 67, 72, 76].forEach((n, i) => tone(n, i * 0.09, 0.5, 0.045)), win: () => [60, 64, 67, 72, 71, 67, 72, 76, 79, 84].forEach((n, i) => tone(n, i * 0.14, 0.6, 0.045))
};
function play(k) {
  if (muted || !SOUNDS[k]) return;
  try { ctx = ctx || new (root.AudioContext || root.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); SOUNDS[k](); } catch (e) { /* no sound here */ }
}
root.Sound = { play, get muted() { return muted; }, toggle() { muted = !muted; try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch (e) { /* private mode */ } if (!muted) play('day'); } };
})(this);
