import { G } from './state.js';
import * as E from './engine.js';
import * as UI from './ui.js';
import { fmt, fmtTime } from './utils.js';
import { playSound, setSoundEnabled } from './audio.js';

// 1. Connect the engine to the page
Object.assign(E.hooks, {
    update: UI.render,
    notify: UI.toast,
    choice: () => UI.render(),
    choiceClosed: () => UI.render(),
    bubble: () => UI.render(),
    sound: playSound
});

// 2. Start: load the save (this also adds offline earnings), then draw
E.load();
setSoundEnabled(G.settings.sound);
UI.initUI();

// 3. Main loop. It measures real elapsed time so a slow or sleeping tab catches up.
let last = performance.now();
function frame() {
    const now = performance.now();
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0) {
        if (dt > 5) {
            // The browser paused us (hidden tab, sleep): treat it like time away
            const res = E.offline(Math.min(dt, E.offlineCapSeconds()));
            if (dt >= 60) UI.toast('🌙 While you were away', `${fmtTime(res.seconds)}: +$${fmt(res.gained)}`, 'positive', 6000);
        } else {
            while (dt > 0) { const step = Math.min(dt, 0.25); E.advance(step); dt -= step; }
        }
    }
    UI.render();
}
setInterval(frame, 100);

// 4. Saving
setInterval(E.save, 20000);
document.addEventListener('visibilitychange', () => { if (document.hidden) E.save(); });
window.addEventListener('pagehide', E.save);
