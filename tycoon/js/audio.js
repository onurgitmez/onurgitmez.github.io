// Tiny synthesized sound effects (no files to load)
let ctx = null;
let enabled = true;

export function setSoundEnabled(on) { enabled = on; }

const NOTES = {
    click:     [[660, 0.05]],
    buy:       [[520, 0.04], [700, 0.05]],
    upgrade:   [[600, 0.06], [800, 0.06], [1000, 0.08]],
    milestone: [[700, 0.08], [880, 0.08], [1180, 0.14]],
    quest:     [[660, 0.08], [880, 0.12]],
    recruit:   [[440, 0.08], [660, 0.08], [880, 0.08], [1320, 0.16]],
    good:      [[880, 0.08], [1100, 0.12]],
    event:     [[520, 0.1], [390, 0.12]],
    ipo:       [[440, 0.1], [550, 0.1], [660, 0.1], [880, 0.1], [1320, 0.25]]
};

export function playSound(name) {
    if (!enabled || !NOTES[name]) return;
    try {
        ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
        if (ctx.state === 'suspended') ctx.resume();
        let t = ctx.currentTime;
        for (const [freq, dur] of NOTES[name]) {
            const osc = ctx.createOscillator(), gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.value = freq;
            gain.gain.setValueAtTime(0.0001, t);
            gain.gain.exponentialRampToValueAtTime(0.08, t + 0.01);
            gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
            osc.connect(gain).connect(ctx.destination);
            osc.start(t);
            osc.stop(t + dur + 0.02);
            t += dur * 0.8;
        }
    } catch (e) { /* audio is optional */ }
}
