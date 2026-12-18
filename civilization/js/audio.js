// Small synthesized sound effects (no audio files). Muted state is remembered.
const MUTE_KEY = 'civIdleMuted';
let ctx = null;
let muted = typeof localStorage !== 'undefined' && localStorage.getItem(MUTE_KEY) === '1';

// Each sound is a list of notes: [frequency Hz, length s, waveform?]
const SOUNDS = {
    click: { vol: 0.025, notes: [[700, 0.04]] },
    build: { vol: 0.06, notes: [[392, 0.07], [523, 0.1]] },
    research: { vol: 0.06, notes: [[523, 0.07], [659, 0.07], [784, 0.12]] },
    quest: { vol: 0.06, notes: [[659, 0.08], [880, 0.16]] },
    event: { vol: 0.06, notes: [[440, 0.1], [554, 0.16]] },
    good: { vol: 0.06, notes: [[523, 0.09], [784, 0.16]] },
    bad: { vol: 0.05, notes: [[220, 0.14, 'triangle'], [175, 0.22, 'triangle']] },
    era: { vol: 0.07, notes: [[392, 0.14], [523, 0.14], [659, 0.14], [784, 0.35]] }
};

export const isMuted = () => muted;

export function setMuted(value) {
    muted = !!value;
    localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
}

export function playSound(name) {
    const sound = SOUNDS[name];
    if (muted || !sound) return;
    try {
        ctx ||= new (window.AudioContext || window.webkitAudioContext)();
        if (ctx.state === 'suspended') ctx.resume();
        let t = ctx.currentTime;
        for (const [freq, len, wave = 'sine'] of sound.notes) {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = wave;
            osc.frequency.value = freq;
            gain.gain.setValueAtTime(0.0001, t);
            gain.gain.exponentialRampToValueAtTime(sound.vol, t + 0.01);
            gain.gain.exponentialRampToValueAtTime(0.0001, t + len);
            osc.connect(gain).connect(ctx.destination);
            osc.start(t);
            osc.stop(t + len + 0.02);
            t += len * 0.85;
        }
    } catch (e) {
        // Audio not available (old browser, blocked): play silently
    }
}
