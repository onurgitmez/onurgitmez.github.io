'use strict';

const $ = s => document.querySelector(s);
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const noteName = m => NAMES[m % 12] + (Math.floor(m / 12) - 1);
const toMidi = s => {
    const [, n, o] = s.match(/^([A-G]#?)(\d)$/);
    return NAMES.indexOf(n) + 12 * (+o + 1);
};
const isBlack = m => NAMES[m % 12].length > 1;

/* Public-domain melodies. "note" or "note:beats". */
const SONGS = {
    'Ode to Joy': `E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4:1.5 D4:.5 D4:2
        E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4:1.5 C4:.5 C4:2
        D4 D4 E4 C4 D4 E4:.5 F4:.5 E4 C4 D4 E4:.5 F4:.5 E4 D4 C4 D4 G3:2
        E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4:1.5 C4:.5 C4:2`,
    'Twinkle, Twinkle': `C4 C4 G4 G4 A4 A4 G4:2 F4 F4 E4 E4 D4 D4 C4:2
        G4 G4 F4 F4 E4 E4 D4:2 G4 G4 F4 F4 E4 E4 D4:2
        C4 C4 G4 G4 A4 A4 G4:2 F4 F4 E4 E4 D4 D4 C4:2`,
    'Frère Jacques': `C4 D4 E4 C4 C4 D4 E4 C4 E4 F4 G4:2 E4 F4 G4:2
        G4:.5 A4:.5 G4:.5 F4:.5 E4 C4 G4:.5 A4:.5 G4:.5 F4:.5 E4 C4 C4 G3 C4:2 C4 G3 C4:2`,
    'Jingle Bells': `E4 E4 E4:2 E4 E4 E4:2 E4 G4 C4:1.5 D4:.5 E4:4
        F4 F4 F4:1.5 F4:.5 F4 E4 E4 E4:.5 E4:.5 E4 D4 D4 E4 D4:2 G4:2`,
    'Für Elise (opening)': `E5:.5 D#5:.5 E5:.5 D#5:.5 E5:.5 B4:.5 D5:.5 C5:.5 A4:1.5
        C4:.5 E4:.5 A4:.5 B4:1.5 E4:.5 G#4:.5 B4:.5 C5:1.5 E4:.5
        E5:.5 D#5:.5 E5:.5 D#5:.5 E5:.5 B4:.5 D5:.5 C5:.5 A4:1.5
        C4:.5 E4:.5 A4:.5 B4:1.5 E4:.5 C5:.5 B4:.5 A4:2`
};
const parseSong = text => {
    let t = 0;
    return text.trim().split(/\s+/).map(token => {
        const [n, beats = 1] = token.split(':');
        const note = { midi: toMidi(n), t, len: +beats };
        t += +beats;
        return note;
    });
};

/* Computer keys by physical position, starting at C3. */
const CODES = ['KeyZ', 'KeyS', 'KeyX', 'KeyD', 'KeyC', 'KeyV', 'KeyG', 'KeyB', 'KeyH', 'KeyN', 'KeyJ', 'KeyM',
    'KeyQ', 'Digit2', 'KeyW', 'Digit3', 'KeyE', 'KeyR', 'Digit5', 'KeyT', 'Digit6', 'KeyY', 'Digit7', 'KeyU',
    'KeyI', 'Digit9', 'KeyO', 'Digit0', 'KeyP'];

/* ---------- audio ---------- */
const reverb = new Tone.Reverb({ decay: 2.5, wet: 0.3 }).toDestination();
const volume = new Tone.Volume().connect(reverb);
const samples = {};
for (let octave = 0; octave <= 7; octave++) {
    for (const n of octave === 0 ? ['A'] : ['C', 'D#', 'F#', 'A']) samples[n + octave] = `${n.replace('#', 's')}${octave}.mp3`;
}
samples.C8 = 'C8.mp3';
let ready = false;
const sampler = new Tone.Sampler({
    urls: samples,
    baseUrl: './audio/',
    release: 0.8,
    onload: () => { ready = true; say(song ? songHint() : 'Ready. Play with your keyboard, mouse or fingers.'); },
    onerror: () => say('Some sounds failed to load. Check your connection and reload.')
}).connect(volume);
const click = new Tone.Synth({ oscillator: { type: 'square' }, envelope: { attack: 0.001, decay: 0.03, sustain: 0, release: 0.01 }, volume: -18 }).toDestination();

const say = text => { $('#status').textContent = text; };
const unlock = () => { if (Tone.context.state !== 'running') Tone.start(); };
addEventListener('pointerdown', unlock);
addEventListener('keydown', unlock);

/* ---------- notes ---------- */
const holders = new Map();     // midi -> sources currently holding it down
const sustained = new Set();   // released, but ringing because of the pedal
const trails = [];             // bars that rise from the keys in free play
let pedalKey = false, pedalButton = false;
const pedal = () => pedalKey || pedalButton;

function noteOn(midi, source) {
    if (midi < 21 || midi > 108) return;
    if (!holders.has(midi)) holders.set(midi, new Set());
    const set = holders.get(midi);
    if (set.has(source)) return;
    const already = set.size > 0;
    set.add(source);
    if (already) return;

    if (ready) {
        if (sustained.delete(midi)) sampler.triggerRelease(noteName(midi));
        sampler.triggerAttack(noteName(midi));
    }
    if (source !== 'auto') {
        recordOn(midi);
        judge(midi);
    }
    trails.push({ midi, start: performance.now(), end: 0 });
    paintKey(midi);
    showChord();
}

function noteOff(midi, source) {
    const set = holders.get(midi);
    if (!set || !set.delete(source) || set.size) return;
    holders.delete(midi);
    for (const t of trails) if (t.midi === midi && !t.end) t.end = performance.now();
    if (pedal() && source !== 'auto') sustained.add(midi);
    else silence(midi);
    paintKey(midi);
    showChord();
}

function silence(midi) {
    if (ready) sampler.triggerRelease(noteName(midi));
    recordOff(midi);
}

function setPedal() {
    $('#sustain').setAttribute('aria-pressed', pedal());
    if (pedal()) return;
    for (const midi of sustained) silence(midi);
    sustained.clear();
}

/* ---------- chord names ---------- */
const CHORDS = [['', [0, 4, 7]], ['m', [0, 3, 7]], ['dim', [0, 3, 6]], ['aug', [0, 4, 8]], ['sus2', [0, 2, 7]],
    ['sus4', [0, 5, 7]], ['7', [0, 4, 7, 10]], ['maj7', [0, 4, 7, 11]], ['m7', [0, 3, 7, 10]]];

function chordName(midis) {
    const sorted = [...midis].sort((a, b) => a - b);
    const classes = [...new Set(sorted.map(m => m % 12))];
    if (classes.length < 3) return sorted.map(noteName).join(' ');
    // Prefer the bass note as the root (Csus2 and Gsus4 share the same notes).
    for (const root of [sorted[0] % 12, ...classes]) {
        for (const [suffix, steps] of CHORDS) {
            if (steps.length === classes.length && steps.every(s => classes.includes((root + s) % 12))) {
                const bass = sorted[0] % 12;
                return NAMES[root] + suffix + (bass === root ? '' : '/' + NAMES[bass]);
            }
        }
    }
    return sorted.map(noteName).join(' ');
}
function showChord() { $('#chord').textContent = chordName(holders.keys()); }

/* ---------- on-screen keyboard ---------- */
const keyboard = $('#keyboard');
const keyEls = new Map();
let shift = 0;

function visibleRange() {
    if (song) {
        const notes = song.notes.map(n => n.midi);
        let lo = Math.min(...notes, 60), hi = Math.max(...notes, 72);
        while (isBlack(lo)) lo--;
        while (isBlack(hi)) hi++;
        return [lo, hi];
    }
    const [lo, hi] = innerWidth >= 720 ? [48, 76] : [60, 72];
    return [lo + shift * 12, hi + shift * 12];
}

function buildKeyboard() {
    const [lo, hi] = visibleRange();
    const all = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
    const width = 100 / all.filter(m => !isBlack(m)).length;
    let whites = 0;
    keyboard.innerHTML = '';
    keyEls.clear();
    for (const midi of all) {
        const el = document.createElement('div');
        const black = isBlack(midi);
        el.className = `key ${black ? 'black' : 'white'}`;
        el.dataset.midi = midi;
        el.style.width = `${black ? width * 0.62 : width}%`;
        el.style.left = `${black ? whites * width - width * 0.31 : whites++ * width}%`;
        const code = CODES[midi - 48 - shiftForKeys() * 12];
        el.innerHTML = (black ? '' : `<small>${noteName(midi)}</small>`) +
            (code ? `<kbd>${code.replace(/Key|Digit/, '')}</kbd>` : '');
        keyboard.append(el);
        keyEls.set(midi, el);
    }
    for (const midi of holders.keys()) paintKey(midi);
    $('#range').textContent = `${noteName(lo)}–${noteName(hi)}`;
    $('#octDown').disabled = $('#octUp').disabled = !!song;
    markNext();
}
const shiftForKeys = () => song ? 0 : shift;
const paintKey = midi => keyEls.get(midi)?.classList.toggle('on', holders.has(midi));

function changeOctave(step) {
    if (song) return;
    shift = Math.max(-2, Math.min(2, shift + step));
    buildKeyboard();
}

// Each finger (or the mouse) is tracked separately, so chords and glides work.
const pointers = new Map();
const keyAt = e => {
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('.key');
    return el ? +el.dataset.midi : null;
};
function movePointer(e) {
    const midi = keyAt(e);
    const previous = pointers.get(e.pointerId);
    if (midi === previous) return;
    if (previous != null) noteOff(previous, 'p' + e.pointerId);
    pointers.set(e.pointerId, midi);
    if (midi != null) noteOn(midi, 'p' + e.pointerId);
}
function endPointer(e) {
    const midi = pointers.get(e.pointerId);
    if (midi != null) noteOff(midi, 'p' + e.pointerId);
    pointers.delete(e.pointerId);
}
keyboard.addEventListener('pointerdown', e => { if (e.button === 0) { e.preventDefault(); movePointer(e); } });
addEventListener('pointermove', e => { if (pointers.has(e.pointerId)) movePointer(e); });
addEventListener('pointerup', endPointer);
addEventListener('pointercancel', endPointer);
keyboard.addEventListener('contextmenu', e => e.preventDefault());

/* ---------- computer keyboard ---------- */
const pressed = new Map();   // key code -> midi it started, so octave changes can't leave notes stuck
addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.target.matches?.('input, select')) return;
    if (e.code === 'Space') { e.preventDefault(); pedalKey = true; setPedal(); return; }
    if (e.code === 'ArrowLeft') return changeOctave(-1);
    if (e.code === 'ArrowRight') return changeOctave(1);
    const i = CODES.indexOf(e.code);
    if (i < 0 || e.repeat) return;
    e.preventDefault();
    const midi = 48 + i + shiftForKeys() * 12;
    pressed.set(e.code, midi);
    noteOn(midi, e.code);
});
addEventListener('keyup', e => {
    if (e.code === 'Space') { e.preventDefault(); pedalKey = false; setPedal(); return; }
    if (pressed.has(e.code)) {
        noteOff(pressed.get(e.code), e.code);
        pressed.delete(e.code);
    }
});
addEventListener('blur', () => {
    for (const [midi, set] of [...holders]) for (const source of [...set]) if (source !== 'auto') noteOff(midi, source);
    pointers.clear();
    pressed.clear();
    pedalKey = false;
    setPedal();
});

/* ---------- learn a song ---------- */
let song = null;   // { name, notes, index, cursor, mistakes, listening, done }
let bpm = 90;

const songHint = () => 'Play the note when it reaches the keys. It waits for you.';

function startSong(name, listening = false) {
    stopReplay();
    releaseAuto();
    song = name ? { name, notes: parseSong(SONGS[name]), index: 0, cursor: -3, mistakes: 0, listening, done: false } : null;
    $('#listen').hidden = $('#restart').hidden = !song;
    $('#listen').textContent = listening ? '■ Stop' : '▶ Listen';
    buildKeyboard();
    if (!ready) return;
    if (!song) return say('Free play.');
    const best = readBest()[name];
    say(listening ? `Listening to ${name}…` : songHint() + (best ? ` Best so far: ${best}%.` : ''));
}

function judge(midi) {
    if (!song || song.listening || song.done) return;
    const next = song.notes[song.index];
    const early = next.t - song.cursor;
    if (midi === next.midi) {
        if (early > 1) return;       // far too soon: ignore it
        song.index++;
        markNext();
        if (song.index === song.notes.length) finishSong();
    } else {
        song.mistakes++;
    }
}

function finishSong() {
    song.done = true;
    const score = Math.round(100 * song.notes.length / (song.notes.length + song.mistakes));
    const best = readBest();
    best[song.name] = Math.max(score, best[song.name] || 0);
    try { localStorage.setItem('piano.best', JSON.stringify(best)); } catch { /* private mode */ }
    const stars = score >= 95 ? '★★★' : score >= 80 ? '★★☆' : '★☆☆';
    say(`${stars}  ${song.name} finished: ${score}% accuracy. Press Restart to try again.`);
}
function readBest() {
    try { return JSON.parse(localStorage.getItem('piano.best')) || {}; } catch { return {}; }
}

function markNext() {
    for (const el of keyEls.values()) el.classList.remove('next');
    if (song && !song.listening) keyEls.get(song.notes[song.index]?.midi)?.classList.add('next');
}

const timers = new Set();
const later = (fn, ms) => {
    const id = setTimeout(() => { timers.delete(id); fn(); }, ms);
    timers.add(id);
};
function releaseAuto() {
    timers.forEach(clearTimeout);
    timers.clear();
    for (const [midi, set] of [...holders]) if (set.has('auto')) noteOff(midi, 'auto');
}
function autoPlay(midi, ms) {
    noteOff(midi, 'auto');
    noteOn(midi, 'auto');
    later(() => noteOff(midi, 'auto'), ms);
}

function advanceSong(seconds) {
    if (!song || song.done || !ready) return;
    const step = seconds * bpm / 60;
    const next = song.notes[song.index];
    if (song.listening) {
        song.cursor += step;
        while (song.index < song.notes.length && song.notes[song.index].t <= song.cursor) {
            const n = song.notes[song.index++];
            autoPlay(n.midi, n.len * 60000 / bpm * 0.9);
        }
        if (song.index === song.notes.length) {
            song.done = true;
            $('#listen').textContent = '▶ Listen';
            say('That’s the song. Press Restart to play it yourself.');
        }
    } else {
        song.cursor = Math.min(song.cursor + step, next.t);   // wait at the line
    }
}

/* ---------- record, replay, share ---------- */
const MAX_NOTES = 500;
let recording = false, take = [], openNotes = new Map(), recordStart = 0;

function recordOn(midi) {
    if (!recording || take.length >= MAX_NOTES) return;
    recordOff(midi);
    const now = performance.now();
    if (!take.length) recordStart = now;
    const note = [Math.round(now - recordStart), midi, 0];
    take.push(note);
    openNotes.set(midi, note);
}
function recordOff(midi) {
    const note = openNotes.get(midi);
    if (!note) return;
    note[2] = Math.round(performance.now() - recordStart - note[0]);
    openNotes.delete(midi);
}

function toggleRecord() {
    if (!recording) {
        stopReplay();
        recording = true;
        take = [];
        openNotes.clear();
        say('Recording. Play something, then press Stop.');
    } else {
        for (const midi of [...openNotes.keys()]) recordOff(midi);
        recording = false;
        say(take.length ? `Recorded ${take.length} notes.` : 'Nothing was recorded.');
    }
    $('#record').textContent = recording ? '■ Stop' : '● Record';
    $('#record').setAttribute('aria-pressed', recording);
    $('#replay').hidden = $('#share').hidden = recording || !take.length;
}

let replaying = false;
function stopReplay() {
    if (!replaying) return;
    replaying = false;
    releaseAuto();
    $('#replay').textContent = '▶ Replay';
}
function replay() {
    if (replaying) return stopReplay();
    if (!ready) return;
    if (song) { $('#song').value = ''; startSong(''); }
    replaying = true;
    $('#replay').textContent = '■ Stop';
    for (const [at, midi, length] of take) later(() => autoPlay(midi, length), at);
    later(stopReplay, Math.max(...take.map(n => n[0] + n[2])) + 100);
}

const encodeTake = notes => notes.map(n => n.map(v => v.toString(36)).join('.')).join('_');
function decodeTake(text) {
    return text.split('_').slice(0, MAX_NOTES)
        .map(part => part.split('.').map(v => parseInt(v, 36)))
        .filter(n => n.length === 3 && n.every(Number.isFinite) &&
            n[0] >= 0 && n[0] < 600000 && n[1] >= 21 && n[1] <= 108 && n[2] >= 0 && n[2] < 60000);
}
function share() {
    const url = `${location.origin}${location.pathname}#r=${encodeTake(take)}`;
    navigator.clipboard.writeText(url).then(() => say('Link copied.'), () => prompt('Copy this link:', url));
}
function loadShared() {
    if (!location.hash.startsWith('#r=')) return;
    take = decodeTake(location.hash.slice(3));
    if (!take.length) return;
    $('#replay').hidden = $('#share').hidden = false;
}

/* ---------- falling and rising notes ---------- */
const canvas = $('#roll');
const ctx = canvas.getContext('2d');
let last = performance.now();

function column(midi) {
    const el = keyEls.get(midi);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return [r.left - canvas.getBoundingClientRect().left + 2, r.width - 4];
}
function bar(midi, y, height, color) {
    const col = column(midi);
    if (!col) return;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(col[0], y, col[1], Math.max(height, 4), 5);
    ctx.fill();
}

function frame(now) {
    const seconds = Math.min((now - last) / 1000, 0.1);
    last = now;
    advanceSong(seconds);

    const ratio = devicePixelRatio || 1;
    const { clientWidth: w, clientHeight: h } = canvas;
    if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
        canvas.width = Math.round(w * ratio);
        canvas.height = Math.round(h * ratio);
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, h);

    if (song) {
        const beat = Math.max(h / 5, 45);
        ctx.font = '700 12px "DM Sans", sans-serif';
        ctx.textAlign = 'center';
        song.notes.forEach((n, i) => {
            const bottom = h - (n.t - song.cursor) * beat;
            const height = n.len * beat - 4;
            if ((!song.listening && i < song.index) || bottom < 0 || bottom - height > h) return;
            bar(n.midi, bottom - height, height, i === song.index ? '#55c8ff' : '#e3c25b');
            const col = column(n.midi);
            if (col) { ctx.fillStyle = '#17130a'; ctx.fillText(NAMES[n.midi % 12], col[0] + col[1] / 2, bottom - 6); }
        });
    } else {
        const speed = 0.15;   // pixels per millisecond
        for (let i = trails.length - 1; i >= 0; i--) {
            const t = trails[i];
            const top = h - (now - t.start) * speed;
            const bottom = t.end ? h - (now - t.end) * speed : h;
            if (bottom < 0) trails.splice(i, 1);
            else bar(t.midi, top, bottom - top, 'rgba(227,194,91,.75)');
        }
    }
    if (trails.length > 300) trails.splice(0, trails.length - 300);
    requestAnimationFrame(frame);
}

/* ---------- controls ---------- */
function setVolume() {
    const v = $('#volume').value / 100;
    volume.volume.value = v ? Tone.gainToDb(v * v) : -Infinity;
}
let metronomeId = null;
function toggleMetronome() {
    if (metronomeId === null) {
        metronomeId = Tone.Transport.scheduleRepeat(time => click.triggerAttackRelease('C6', 0.03, time), '4n');
        Tone.Transport.start();
    } else {
        Tone.Transport.clear(metronomeId);
        Tone.Transport.stop();
        metronomeId = null;
    }
    $('#metronome').setAttribute('aria-pressed', metronomeId !== null);
}

async function connectMidi() {
    try {
        const access = await navigator.requestMIDIAccess();
        const listen = () => {
            for (const input of access.inputs.values()) input.onmidimessage = onMidi;
            say(access.inputs.size ? 'MIDI keyboard connected.' : 'No MIDI keyboard found. Plug one in.');
        };
        access.onstatechange = listen;
        listen();
    } catch {
        say('MIDI access was not allowed.');
    }
}
function onMidi({ data: [status, a, b] }) {
    const type = status & 0xf0;
    if (type === 0x90 && b > 0) noteOn(a, 'midi');
    else if (type === 0x80 || type === 0x90) noteOff(a, 'midi');
    else if (type === 0xb0 && a === 64) { pedalKey = b >= 64; setPedal(); }
}

for (const name of Object.keys(SONGS)) $('#song').add(new Option('Learn: ' + name, name));
$('#song').addEventListener('change', e => { startSong(e.target.value); e.target.blur(); });
$('#listen').addEventListener('click', () => startSong(song.name, !(song.listening && !song.done)));
$('#restart').addEventListener('click', () => startSong(song.name));
$('#record').addEventListener('click', toggleRecord);
$('#replay').addEventListener('click', replay);
$('#share').addEventListener('click', share);
$('#octDown').addEventListener('click', () => changeOctave(-1));
$('#octUp').addEventListener('click', () => changeOctave(1));
$('#sustain').addEventListener('click', () => { pedalButton = !pedalButton; setPedal(); });
$('#settingsBtn').addEventListener('click', () => {
    $('#settings').hidden = !$('#settings').hidden;
    $('#settingsBtn').setAttribute('aria-expanded', !$('#settings').hidden);
});
$('#volume').addEventListener('input', setVolume);
$('#reverb').addEventListener('input', e => { reverb.wet.value = e.target.value / 100; });
$('#speed').addEventListener('input', e => {
    bpm = +e.target.value;
    Tone.Transport.bpm.value = bpm;
    $('#bpm').textContent = bpm + ' BPM';
});
$('#metronome').addEventListener('click', toggleMetronome);
$('#labels').addEventListener('click', e => {
    const off = keyboard.classList.toggle('no-letters');
    e.target.setAttribute('aria-pressed', !off);
});
if (navigator.requestMIDIAccess) {
    $('#midi').hidden = false;
    $('#midi').addEventListener('click', connectMidi);
}
// Keep Space for the pedal instead of re-pressing the last button.
addEventListener('click', e => e.target.closest('button')?.blur());
addEventListener('resize', buildKeyboard);
addEventListener('hashchange', () => { stopReplay(); loadShared(); });

setVolume();
Tone.Transport.bpm.value = bpm;
buildKeyboard();
loadShared();
requestAnimationFrame(frame);
