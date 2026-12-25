// Small sounds: a shop bell, a till, a string or two. Nothing plays until you touch something.
(function (root) {
const KEY = 'grandmaison_muted';
let ctx = null, muted = false;
try { muted = localStorage.getItem(KEY) === '1'; } catch (e) { /* private mode */ }
const hz = n => 440 * 2 ** ((n - 69) / 12);
function tone(n, at, len, vol, type = 'sine') {
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
  o.type = type; o.frequency.value = hz(n);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len + 0.03);
}
const bell = (n, at, vol = 0.05) => { tone(n, at, 1.1, vol); tone(n + 12, at, 0.7, vol * 0.45); tone(n + 19, at, 0.4, vol * 0.25); };
const SOUNDS = {
  tap: () => tone(79, 0, 0.05, 0.018, 'triangle'), season: () => { bell(76, 0, 0.045); bell(81, 0.13, 0.04); }, coin: () => { tone(88, 0, 0.09, 0.035, 'triangle'); tone(93, 0.07, 0.25, 0.035, 'triangle'); },
  launch: () => [60, 64, 67, 72].forEach((n, i) => tone(n, i * 0.09, 0.7, 0.04, 'triangle')), icon: () => { [60, 67, 72, 76, 79, 84].forEach((n, i) => bell(n, i * 0.12, 0.04)); }, ask: () => { tone(64, 0, 0.3, 0.04, 'triangle'); tone(69, 0.16, 0.45, 0.04, 'triangle'); },
  sad: () => [67, 63, 60].forEach((n, i) => tone(n, i * 0.22, 0.7, 0.04, 'triangle')), page: () => { tone(72, 0, 0.12, 0.025, 'triangle'); tone(79, 0.08, 0.5, 0.03); }, era: () => [48, 55, 60, 63].forEach((n, i) => tone(n, i * 0.05, 1.6, 0.035)), win: () => [60, 64, 67, 72, 71, 67, 72, 76, 79, 84].forEach((n, i) => bell(n, i * 0.15, 0.04))
};
function play(k) {
  if (muted || !SOUNDS[k]) return;
  try { ctx = ctx || new (root.AudioContext || root.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); SOUNDS[k](); } catch (e) { /* no sound here */ }
}
root.Sound = { play, get muted() { return muted; }, toggle() { muted = !muted; try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch (e) { /* private mode */ } if (!muted) play('season'); } };
})(this);
