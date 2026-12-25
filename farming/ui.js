/* Drawing and input. All game rules live in engine.js. */
(function () {
'use strict';
const E = window.Engine;
const D = E.D;
const SAVE = 'farm_v9';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

let S;
let digging = false;
let resetting = false;
const view = {};   // last HTML written per element, so unchanged parts are left alone

function fmt(n) {
    n = Math.floor(n);
    if (n < 10000) return n.toLocaleString('en-US');
    for (const [size, unit] of [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']]) {
        if (n >= size) return (Math.floor(n / size * 10) / 10) + unit;
    }
}
const clock = ms => {
    const s = Math.max(0, Math.ceil(ms / 1000));
    if (s < 60) return s + 's';
    if (s < 3600) return `${Math.floor(s / 60)}m ${s % 60}s`;
    return `${Math.floor(s / 3600)}h ${Math.floor(s % 3600 / 60)}m`;
};
function html(el, markup) {
    if (view[el.id] !== markup) {
        view[el.id] = markup;
        el.innerHTML = markup;
    }
}
const emojiFor = key => (D.crops[key] || D.trees[key] || D.products[key] && D.products[key].emoji && D.products[key] ||
    Object.values(D.animals).find(a => a.output === key) && { emoji: ({ quail_egg: '🥚', egg: '🥚', feather: '🪶', rabbit_wool: '🧶', pork_trimmings: '🥓', wool: '🧶', goat_milk: '🥛', milk: '🥛', honeycomb: '🍯', raw_silk: '🎗️', civet_coffee_beans: '🫘', alpaca_fleece: '🧶', truffle: '🍄' })[key] } ||
    Object.values(D.machines).find(m => m.output === key) && { emoji: ({ mayo: '🥫', flour: '🌾', sugar: '🧂', thread: '🧵', cloth: '👕', jam: '🫙', cheese: '🧀', roasted_coffee: '☕', honey: '🍯', pistachio_praline: '🍬', premium_whisky: '🥃', fresh_cologne: '🧴', beer: '🍺', olive_oil: '🫒', wine: '🍷' })[key] } ||
    { emoji: '📦' }).emoji;

/* ---------- sound ---------- */
let audio;
let muted = false;
try { muted = localStorage.getItem('farm_muted') === '1'; } catch { /* private mode */ }
function beep(...notes) {
    if (muted) return;
    try {
        audio = audio || new AudioContext();
        audio.resume();
        notes.forEach((freq, i) => {
            const o = audio.createOscillator(), g = audio.createGain();
            const at = audio.currentTime + i * 0.07;
            o.type = 'triangle';
            o.frequency.value = freq;
            g.gain.setValueAtTime(0.08, at);
            g.gain.exponentialRampToValueAtTime(0.001, at + 0.14);
            o.connect(g).connect(audio.destination);
            o.start(at);
            o.stop(at + 0.15);
        });
    } catch { /* no sound available */ }
}

/* ---------- feedback ---------- */
function floatText(el, text) {
    if (!el || !el.offsetParent) return;
    const r = el.getBoundingClientRect();
    const f = document.createElement('div');
    f.className = 'float';
    f.textContent = text;
    f.style.left = r.left + r.width / 2 + 'px';
    f.style.top = r.top + 'px';
    document.body.append(f);
    setTimeout(() => f.remove(), 900);
}
const toasts = [];
let toastTimer = 0;
function toast(message, keep) {   // keep: waits its turn instead of being replaced
    if (keep && toastTimer) { if (toasts.length < 4) toasts.push(message); return; }
    clearTimeout(toastTimer);
    const t = $('#toast');
    t.textContent = message;
    t.classList.add('on');
    toastTimer = setTimeout(() => {
        toastTimer = 0;
        if (toasts.length) toast(toasts.shift());
        else t.classList.remove('on');
    }, 2400);
}
function awards(quiet) {
    const got = E.checkAchievements(S);
    if (!got.length) return;
    if (quiet || got.length > 2) toast(`🏆 ${got.length} achievement${got.length > 1 ? 's' : ''} unlocked`, true);
    else for (const a of got) toast(`🏆 ${a.name}: ${a.desc}`, true);
    if (!quiet) beep(523, 659, 1047);
}
function unlockedAt(level) {
    const names = [];
    for (const group of ['crops', 'trees', 'animals', 'machines', 'upgrades', 'managers']) {
        for (const x of Object.values(D[group])) if (x.reqLevel === level) names.push(x.name);
    }
    return names;
}
function handle(events) {
    const levels = events.filter(e => e.type === 'level');
    if (levels.length) {
        const level = levels[levels.length - 1].level;
        const fresh = levels.flatMap(e => unlockedAt(e.level));
        toast(`🎉 Level ${level}!${fresh.length ? ' New: ' + fresh.slice(0, 4).join(', ') : ''}`);
        beep(523, 659, 784, 1047);
    }
    const seen = new Set();
    for (const e of events) {
        if (e.type !== 'produce' || seen.has(e.kind + e.index)) continue;
        seen.add(e.kind + e.index);
        floatText($(`#${e.kind}`).children[e.index], '+' + emojiFor(e.item));
    }
}

const perHour = key => `${fmt(E.earnings(S, key))}/h`;
const recipe = c => Object.entries(c.inputs).map(([k, n]) => `${n}× ${E.itemName(k)}`).join(' + ');

/* ---------- tiles ---------- */
function tile(kind, i) {
    const slot = S[kind][i];
    if (!slot) {
        const label = kind === 'plots' ? '' : kind === 'pens' ? '+ Add animal' : '+ Add machine';
        return { cls: 'empty', icon: '', note: label, p: 0, title: kind === 'plots' ? 'Empty field' : label };
    }
    const c = E.config(slot.type);
    const left = (1 - slot.p) * E.duration(S, slot.type) / (kind === 'plots' ? E.speedAt(slot.type, S.t) : 1);
    const boosted = kind === 'plots' && E.speedAt(slot.type, S.t) > 1;
    const cared = slot.care ? ' cared' : '';
    if (kind === 'plots' && c.type === 'crop') {
        if (!slot.on) return { cls: 'waiting', icon: c.emoji, note: `Need ${fmt(c.seedCost)}`, p: 0, title: `${c.name}: waiting for gold` };
        if (slot.p >= 1) return { cls: 'ready', icon: c.emoji, note: 'Ready!', p: 1, title: `${c.name}: ready to harvest` };
        const stage = slot.p < 0.34 ? '🌱' : slot.p < 0.7 ? '🌿' : c.emoji;
        return { badge: slot.p < 0.7 ? c.emoji : '', cls: `growing${cared}${boosted ? ' boosted' : ''}${slot.p < 0.7 ? '' : ' young'}`, icon: stage, note: clock(left), p: slot.p, title: `${c.name}: tap to water` };
    }
    if (kind === 'machines') {
        if (slot.on) return { cls: 'working', icon: c.emoji, note: clock(left), p: slot.p, title: `${c.name}: making ${E.itemName(c.output)}` };
        const missing = Object.entries(c.inputs).find(([k, n]) => (S.inv[k] || 0) < n);
        const note = missing ? `Needs ${missing[1] > 1 ? missing[1] + ' ' : ''}${E.itemName(missing[0])}` : `Make ${E.itemName(c.output)}`;
        return { cls: missing ? 'waiting' : 'ready', icon: c.emoji, note, p: 0, title: `${c.name}: ${recipe(c)}` };
    }
    const product = emojiFor(c.output || slot.type);
    return { cls: `${kind === 'plots' ? 'tree' : 'working'}${cared}${boosted ? ' boosted' : ''}`, icon: c.emoji, note: `${product} ${clock(left)}`, p: slot.p, title: `${c.name}: tap to ${kind === 'plots' ? 'water' : 'feed'}` };
}

function drawTiles(kind) {
    const grid = $('#' + kind);
    while (grid.children.length < S[kind].length) {
        const b = document.createElement('button');
        b.className = 'tile';
        b.dataset.i = grid.children.length;
        b.innerHTML = '<span class="icon"></span><span class="note"></span><span class="bar"><i></i></span>';
        if (kind === 'plots') b.insertAdjacentHTML('beforeend', '<span class="kind"></span>');
        else b.insertAdjacentHTML('beforeend', '<span class="remove" title="Remove">✕</span>');
        grid.append(b);
    }
    while (grid.children.length > S[kind].length) grid.lastChild.remove();
    S[kind].forEach((slot, i) => {
        const el = grid.children[i];
        const t = tile(kind, i);
        const cls = `tile ${t.cls}`;
        if (el.className !== cls) el.className = cls;
        const [icon, note, bar, remove] = el.children;
        if (icon.textContent !== t.icon) icon.textContent = t.icon;
        if (note.textContent !== t.note) note.textContent = t.note;
        bar.firstChild.style.width = `${Math.round(t.p * 100)}%`;
        if (kind === 'plots') { if (remove.textContent !== (t.badge || '')) remove.textContent = t.badge || ''; }
        else remove.hidden = !slot;
        if (el.title !== t.title) { el.title = t.title; el.setAttribute('aria-label', t.title); }
    });
}

/* ---------- pond and meadow ---------- */
function drawWild() {
    const pond = $('#traps');
    while (pond.children.length < S.traps.length) {
        const b = document.createElement('button');
        b.className = 'tile';
        b.dataset.i = pond.children.length;
        b.innerHTML = '<span class="icon"></span><span class="note"></span><span class="bar"><i></i></span><span class="remove" title="Remove">✕</span>';
        pond.append(b);
    }
    S.traps.forEach((slot, i) => {
        const el = pond.children[i];
        const c = slot && D.wild.traps[slot.type];
        const full = slot && slot.p >= 1;
        const cls = `tile ${!slot ? 'empty' : full ? 'ready' : 'working'}`;
        const icon = slot ? c.emoji : '';
        const note = !slot ? '+ Set a trap' : full ? 'Collect!' : clock((1 - slot.p) * c.time);
        const title = slot ? c.name : 'Set a trap';
        if (el.className !== cls) el.className = cls;
        if (el.children[0].textContent !== icon) el.children[0].textContent = icon;
        if (el.children[1].textContent !== note) el.children[1].textContent = note;
        el.children[2].firstChild.style.width = `${slot ? Math.round(slot.p * 100) : 0}%`;
        el.children[3].hidden = !slot;
        if (el.title !== title) { el.title = title; el.setAttribute('aria-label', title); }
    });
    html($('#meadow'), S.forage.map(x => {
        const f = D.wild.forage[x.key];
        const col = x.spot % 4, row = Math.floor(x.spot / 4);
        return `<button class="find${x.until - S.t < 20000 ? ' fading' : ''}" data-spot="${x.spot}" aria-label="Pick ${esc(f.name)}" title="${esc(f.name)}"
            style="left:${col * 25 + 4 + (x.spot * 7) % 9}%;top:${row * 33 + 4 + (x.spot * 5) % 8}%">${f.emoji}</button>`;
    }).join('') || '<p class="hint">Nothing here yet. Things pop up as you play.</p>');
    $('#wildDot').textContent = (S.forage.length + S.traps.filter(t => t && t.p >= 1).length) || '';
}
const caughtText = caught => Object.entries(caught).map(([k, n]) => `${emojiFor(k)} ${n > 1 ? n + '× ' : ''}${E.itemName(k)}`).join(', ');

function openTraps(i) {
    const dialog = $('#dialog');
    dialog.innerHTML = `<h2>Set a trap</h2>
        ${Object.values(D.wild.traps).map(c => {
            const shut = c.reqLevel > S.level;
            return `<button class="choice${shut ? ' shut' : ''}" data-trap="${c.id}" ${shut || S.gold < c.seedCost ? 'disabled' : ''}>
                <span>${c.emoji}</span><span><b>${esc(c.name)}</b><small>Every ${clock(c.time)}: ${esc(c.fish.map(f => E.itemName(f.key)).join(', '))}</small></span>
                <em>${shut ? `🔒 Lv ${c.reqLevel}` : '🪙 ' + fmt(c.seedCost)}</em></button>`;
        }).join('')}
        <button class="btn" data-close>Close</button>`;
    dialog.onclick = e => {
        const b = e.target.closest('[data-trap]');
        if (b && !E.setTrap(S, i, b.dataset.trap)) { beep(330, 440); dialog.close(); save(); draw(); }
        else if (e.target.closest('[data-close]') || e.target === dialog) dialog.close();
    };
    dialog.showModal();
}
$('#traps').addEventListener('click', e => {
    const el = e.target.closest('.tile');
    if (!el) return;
    const i = +el.dataset.i;
    const slot = S.traps[i];
    if (!slot) return openTraps(i);
    if (e.target.closest('.remove')) {
        if (confirm(`Remove ${D.wild.traps[slot.type].name}? You will not get its cost back.`)) { S.traps[i] = null; draw(); }
        return;
    }
    const events = [];
    const caught = E.haul(S, i, events);
    if (caught) { toast(caughtText(caught)); beep(587, 784); save(); }
    handle(events);
    draw();
});
$('#meadow').addEventListener('click', e => {
    const b = e.target.closest('[data-spot]');
    if (!b) return;
    const events = [];
    const key = E.pick(S, +b.dataset.spot, events);
    if (key) { floatText(b, '+' + emojiFor(key)); beep(698, 932); }
    handle(events);
    draw();
});

/* ---------- panels ---------- */
function drawSeeds() {
    const all = [...Object.values(D.crops), ...Object.values(D.trees)].sort((a, b) => a.reqLevel - b.reqLevel || a.seedCost - b.seedCost);
    const unlocked = all.filter(c => c.reqLevel <= S.level);
    const open = unlocked.slice(-10).reverse();
    const chosen = unlocked.find(c => c.id === S.seed);
    // The seed that earns most per field right now, season included
    const rate = c => E.earnings(S, c.id) * E.speedAt(c.id, S.t);
    const best = unlocked.filter(c => c.type === 'crop' && c.seedCost <= S.gold).reduce((a, b) => (!a || rate(b) > rate(a) ? b : a), null);
    for (const c of [best, chosen]) if (c && !open.includes(c)) open.unshift(c);
    const next = all.filter(c => c.reqLevel > S.level).slice(0, 2);
    html($('#seeds'), `<button class="seed all" data-almanac="seeds"><span>📖</span><b>All seeds</b><small>${unlocked.length} of ${all.length}</small></button>` + [...open, ...next].map(c => {
        const locked = c.reqLevel > S.level;
        const info = c.type === 'tree' ? `🌳 ${fmt(c.seedCost)}` : `${fmt(c.seedCost)} → ${fmt(E.price(S, c.id))}`;
        return `<button class="seed${S.seed === c.id ? ' on' : ''}" data-seed="${c.id}" ${locked ? 'disabled' : ''}>
            <span>${c.emoji}${E.speedAt(c.id, S.t) > 1 ? '<em>▲</em>' : ''}</span><b>${esc(c.name)}</b>
            <small>${locked ? `🔒 Level ${c.reqLevel}` : info}</small><small>${clock(E.duration(S, c.id))}${locked ? '' : ` · <i>+${fmt(rate(c))}/h</i>`}</small>${c === best ? '<u>Best now</u>' : ''}</button>`;
    }).join(''));
}

function drawPanels() {
    let ready = 0;
    html($('#orders'), S.orders.map((o, i) => {
        if (!o) return `<div class="card empty-card">Next customer in ${clock(S.orderWait[i] - S.t)}</div>`;
        const ok = E.canFill(S, o);
        ready += ok;
        return `<div class="card${ok ? ' can' : ''}">
            <b>${o.who}</b>
            <div class="wants">${o.items.map(([k, n]) => `<span class="${(S.inv[k] || 0) >= n ? 'have' : ''}">${emojiFor(k)} ${esc(E.itemName(k))} ${fmt(Math.min(S.inv[k] || 0, n))}/${fmt(n)}</span>`).join('')}</div>
            <div class="row"><span>🪙 ${fmt(o.gold)} · ${fmt(o.xp)} XP</span>
                <button class="btn" data-skip="${i}">Skip</button>
                <button class="btn buy" data-fill="${i}" ${ok ? '' : 'disabled'}>Deliver</button></div></div>`;
    }).join(''));
    $('#ordersDot').textContent = ready || '';

    const items = Object.entries(S.inv).sort((a, b) => E.price(S, b[0]) - E.price(S, a[0]));
    html($('#inventory'), items.length ? items.map(([k, n]) => `<div class="row item">
        <button class="lock" data-lock="${k}" aria-pressed="${E.isLocked(S, k)}" title="${E.isLocked(S, k) ? 'Locked: never sold in bulk' : 'Lock: keep out of bulk selling'}">${E.isLocked(S, k) ? '🔒' : '🔓'}</button>
        <span>${emojiFor(k)} ${esc(E.itemName(k))} <b>×${fmt(n)}</b></span>
        <button class="btn" data-sell="${k}" data-qty="1">Sell 1 · ${fmt(E.price(S, k))}</button>
        <button class="btn" data-sell="${k}" data-qty="all">All</button></div>`).join('')
        : '<p class="hint">Harvest something and it lands here.</p>');

    $('#retire').hidden = !E.canRetire(S);
    const shop = Object.entries({ ...D.managers, ...D.upgrades }).sort((a, b) => a[1].reqLevel - b[1].reqLevel);
    html($('#upgrades'), shop.map(([key, u]) => {
        const owned = S.managers[key] || S.upgrades[key];
        const locked = S.level < u.reqLevel;
        return `<div class="row item${owned ? ' owned' : ''}">
            <span><b>${esc(u.name)}</b><small>${esc(u.desc)}</small></span>
            <button class="btn buy" data-buy="${key}" ${owned || locked || S.gold < u.cost ? 'disabled' : ''}>
                ${owned ? '✓ Owned' : locked ? `Level ${u.reqLevel}` : '🪙 ' + fmt(u.cost)}</button></div>`;
    }).join(''));
}

function draw() {
    $('#gold').textContent = fmt(S.gold);
    $('#level').textContent = S.level;
    $('#xpBar').style.width = `${Math.min(100, S.xp / E.xpNeeded(S.level) * 100)}%`;
    $('#xpText').textContent = `${fmt(S.xp)} / ${fmt(E.xpNeeded(S.level))} XP`;
    const season = E.seasonAt(S.t);
    const rain = E.rainingAt(S.t);
    html($('#season'), `${rain ? '🌧️' : season.icon} <b>${season.name}</b><small>${clock(E.seasonLeft(S.t))}</small>`);
    document.body.dataset.season = season.name;
    $('#field').classList.toggle('raining', rain);

    const g = E.GOALS[S.goal];
    const goal = $('#goal');
    goal.hidden = !g;
    if (g) {
        const done = g.at(S) >= g.need;
        goal.classList.toggle('done', done);
        html(goal, done ? `🎁 <b>${g.text}</b> — tap to collect 🪙 ${fmt(g.gold)}`
            : `🎯 <b>${g.text}</b> <span>${fmt(Math.min(g.at(S), g.need))}/${fmt(g.need)} · reward 🪙 ${fmt(g.gold)}</span>`);
    }

    for (const kind of ['plots', 'pens', 'machines']) {
        drawTiles(kind);
        const button = $('#expand' + kind[0].toUpperCase() + kind.slice(1));
        const max = S[kind].length >= E.MAX[kind];
        button.disabled = max || S.gold < E.expandCost(S, kind);
        button.textContent = max ? 'Full' : `+ ${kind === 'plots' ? 'Field' : 'Space'} 🪙 ${fmt(E.expandCost(S, kind))}`;
    }
    const trapButton = $('#expandTraps');
    const trapMax = S.traps.length >= E.MAX.traps;
    trapButton.disabled = trapMax || S.gold < E.expandCost(S, 'traps');
    trapButton.textContent = trapMax ? 'Full' : `+ Space 🪙 ${fmt(E.expandCost(S, 'traps'))}`;
    drawSeeds();
    drawWild();
    drawPanels();
}

/* ---------- field input: tap, or drag across tiles ---------- */
let stroke = null;   // the action a drag keeps repeating

function actionFor(i) {
    const slot = S.plots[i];
    if (digging) return 'dig';
    if (!slot || !slot.on) return 'plant';
    if (D.crops[slot.type] && slot.p >= 1) return 'harvest';
    return 'water';
}
function act(action, i) {
    const el = $('#plots').children[i];
    const events = [];
    if (action === 'harvest') {
        const item = E.harvest(S, i, events);
        if (item) { floatText(el, '+' + emojiFor(item)); beep(660, 880); }
    } else if (action === 'plant') {
        const slot = S.plots[i];
        if (slot && slot.on) return;
        const why = E.plant(S, i, S.seed);
        if (why === 'gold') toast('Not enough gold for that seed.');
        else if (!why) beep(330);
    } else if (action === 'water') {
        if (E.boost(S, 'plots', i)) { floatText(el, '💧'); beep(500, 620); }
    } else if (action === 'dig' && S.plots[i]) {
        if (D.trees[S.plots[i].type] && !confirm('Remove this tree? You will not get its cost back.')) return;
        E.clear(S, 'plots', i);
        beep(200);
    }
    handle(events);
    draw();
}
function tileUnder(e) {
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('#plots .tile');
    return el ? +el.dataset.i : null;
}
$('#plots').addEventListener('pointerdown', e => {
    const i = tileUnder(e);
    if (i === null || e.button !== 0) return;
    stroke = { action: actionFor(i), done: new Set([i]), id: e.pointerId };
    act(stroke.action, i);
});
addEventListener('pointermove', e => {
    if (!stroke || e.pointerId !== stroke.id) return;
    const i = tileUnder(e);
    // A drag never removes things; that takes a tap on each.
    if (i === null || stroke.done.has(i) || stroke.action === 'dig' || actionFor(i) !== stroke.action) return;
    stroke.done.add(i);
    act(stroke.action, i);
});
for (const type of ['pointerup', 'pointercancel']) addEventListener(type, () => { stroke = null; });
// Keyboard users get a click event with no pointer.
$('#plots').addEventListener('click', e => {
    const el = e.target.closest('.tile');
    if (el && e.detail === 0) act(actionFor(+el.dataset.i), +el.dataset.i);
});

/* ---------- pens and machines ---------- */
let buildFilter = '';
function openBuild(kind, i, filter) {
    const pens = kind === 'pens';
    const dialog = $('#dialog');
    const made = E.rates(S);
    const all = Object.entries(pens ? D.animals : D.machines).sort((a, b) => a[1].reqLevel - b[1].reqLevel);
    const open = all.filter(([, c]) => c.reqLevel <= S.level).map(([key, c]) => {
        const parts = pens ? [] : Object.entries(c.inputs).map(([k, n]) => ({ k, n, from: E.source(S, k, made) || ((S.inv[k] || 0) >= n * 5 ? 'stock' : null) }));
        return { key, c, parts, rate: E.earnings(S, key), can: S.gold >= c.seedCost, fed: parts.every(p => p.from) };
    }).sort((a, b) => b.rate - a.rate);
    const lists = { can: open.filter(x => x.can && x.fed), money: open.filter(x => x.can), all: open };
    const names = pens ? { money: 'Can afford', all: 'All' } : { can: 'Ready to run', money: 'Can afford', all: 'All' };
    filter = filter || (names[buildFilter] && lists[buildFilter].length ? buildFilter : Object.keys(names).find(k => lists[k].length) || 'all');
    const row = ({ key, c, parts, rate, can }) => {
        const wait = c.seedCost / rate * 3600000;
        const what = pens ? `${emojiFor(c.output)} ${esc(E.itemName(c.output))} every ${clock(E.duration(S, key))}`
            : `${parts.map(p => `<span class="${p.from ? 'have' : 'miss'}">${p.from ? '✓' : '✗'} ${p.n}× ${esc(E.itemName(p.k))}</span>`).join(' ')} → ${emojiFor(c.output)} ${esc(E.itemName(c.output))}`;
        return `<button class="choice" data-build="${key}" ${can ? '' : 'disabled'}>
            <span>${c.emoji}</span><span><b>${esc(c.name)}</b><small>${what}</small>
            <small><i>+${fmt(rate)}/h</i>${pens ? '' : ' while supplied'} · pays back in ${wait < 60000 ? 'under 1m' : clock(wait)}</small></span>
            <em>🪙 ${fmt(c.seedCost)}</em></button>`;
    };
    const next = all.filter(([, c]) => c.reqLevel > S.level).slice(0, 3);
    dialog.innerHTML = `<h2>${pens ? 'Add an animal' : 'Add a machine'} <button class="btn" data-close>Close</button></h2>
        <div class="tabs">${Object.entries(names).map(([k, label]) => `<button class="btn${k === filter ? ' buy' : ''}" data-filter="${k}">${label} (${lists[k].length})</button>`).join('')}</div>
        <p class="hint">${pens ? 'Best earners first.' : 'Best earners first. ✓ = your farm already makes it, finds it or has it in store.'}</p>
        <div class="entries">${lists[filter].map(row).join('') || `<p class="hint">${open.length ? 'Nothing here yet.' : 'Level up to unlock your first one.'}</p>`}
        ${next.map(([, c]) => `<button class="choice shut" disabled><span>${c.emoji}</span><span><b>${esc(c.name)}</b></span><em>🔒 Lv ${c.reqLevel}</em></button>`).join('')}</div>`;
    dialog.onclick = e => {
        const b = e.target.closest('[data-build]');
        const f = e.target.closest('[data-filter]');
        if (f) { buildFilter = f.dataset.filter; return openBuild(kind, i, buildFilter); }
        if (b && !E.build(S, kind, i, b.dataset.build)) { beep(392, 523); dialog.close(); save(); draw(); }
        else if (e.target.closest('[data-close]') || e.target === dialog) dialog.close();
    };
    if (!dialog.open) dialog.showModal();
}
for (const kind of ['pens', 'machines']) {
    $('#' + kind).addEventListener('click', e => {
        const el = e.target.closest('.tile');
        if (!el) return;
        const i = +el.dataset.i;
        const slot = S[kind][i];
        if (!slot) return openBuild(kind, i);
        if (e.target.closest('.remove')) {
            if (confirm(`Remove ${E.config(slot.type).name}? You will not get its cost back.`)) { E.clear(S, kind, i); draw(); }
            return;
        }
        if (kind === 'pens') { if (E.boost(S, kind, i)) { floatText(el, '🥣'); beep(500, 620); } }
        else if (E.load(S, i)) beep(440, 550);
        draw();
    });
}

/* ---------- buttons ---------- */
$('#harvestAll').addEventListener('click', () => {
    const events = [];
    let n = 0;
    S.plots.forEach((_, i) => { if (E.harvest(S, i, events)) n++; });
    handle(events);
    if (n) { toast(`Harvested ${n}.`); beep(660, 880, 990); }
    else toast('Nothing is ready yet.');
    draw();
});
$('#plantAll').addEventListener('click', () => {
    if (!D.crops[S.seed]) return toast('Trees are planted one at a time.');
    // With Field Hands the fields never empty, so this is also how to switch crops.
    const swap = slot => S.managers.auto_replant && slot && D.crops[slot.type] && slot.type !== S.seed;
    let n = 0;
    S.plots.forEach((slot, i) => {
        if (swap(slot) && S.gold >= D.crops[S.seed].seedCost) E.clear(S, 'plots', i);
        const now = S.plots[i];
        if ((!now || !now.on) && !E.plant(S, i, S.seed)) n++;
    });
    if (n) beep(330, 392);
    toast(n ? `Planted ${n}.` : 'No empty field, or not enough gold.');
    draw();
});
$('#digBtn').addEventListener('click', e => {
    digging = !digging;
    e.currentTarget.setAttribute('aria-pressed', digging);
    $('#field').classList.toggle('digging', digging);
});
for (const kind of ['plots', 'pens', 'machines', 'traps']) {
    $('#expand' + kind[0].toUpperCase() + kind.slice(1)).addEventListener('click', () => {
        if (!E.expand(S, kind)) { beep(523, 659); save(); draw(); }
    });
}
/* ---------- almanac: everything in the game, by level ---------- */
const BOOK = { seeds: 'Seeds and trees', animals: 'Animals', recipes: 'Recipes', upgrades: 'Upgrades', collection: 'Collection', records: 'Records' };
const tabButtons = tab => `<div class="tabs">${Object.entries(BOOK).map(([k, label]) => `<button class="btn${k === tab ? ' buy' : ''}" data-book="${k}">${label}</button>`).join('')}</div>`;
function openCollection() {
    const dialog = $('#dialog');
    const found = key => S.found[key];
    dialog.innerHTML = `<h2>📖 Almanac <button class="btn" data-close>Close</button></h2>${tabButtons('collection')}
        <div class="entries">${E.collections().map(g => {
            const done = g.keys.filter(found).length;
            return `<div class="card"><div class="row"><span><b>${esc(g.name)}</b> ${done}/${g.keys.length}</span>
                <button class="btn buy" data-claim="${g.id}" ${S.rewards[g.id] || done < g.keys.length ? 'disabled' : ''}>${S.rewards[g.id] ? '✓ Claimed' : '🪙 ' + fmt(g.gold)}</button></div>
                <div class="wants">${g.keys.map(k => found(k) ? `<span class="have">${emojiFor(k)} ${esc(E.itemName(k))}</span>` : '<span>❔ ???</span>').join('')}</div></div>`;
        }).join('')}</div>`;
    dialog.onclick = e => {
        const book = e.target.closest('[data-book]');
        const claim = e.target.closest('[data-claim]');
        if (book) return openAlmanac(book.dataset.book);
        if (claim) {
            const g = E.claimCollection(S, claim.dataset.claim);
            if (g) { toast(`+${fmt(g.gold)} gold`); beep(523, 784, 1047); save(); draw(); openCollection(); }
        } else if (e.target.closest('[data-close]') || e.target === dialog) dialog.close();
    };
    if (!dialog.open) dialog.showModal();
}
function openRecords() {
    const dialog = $('#dialog');
    const t = k => E.total(S, k);
    const stats = [['Time played', clock(t('played'))], ['Earned in total', '🪙 ' + fmt(t('earned'))], ['Crops harvested', fmt(t('harvested'))], ['Workshop goods', fmt(t('crafted'))],
        ['Orders delivered', fmt(t('orders'))], ['Fish caught', fmt(t('fish'))], ['Meadow finds', fmt(t('picked'))], ['Farms sold', fmt(S.farms)], ['Fastest to level 100', S.best ? clock(S.best) : '–']];
    const got = E.ACHIEVEMENTS.filter(a => S.ach[a.id]).length;
    const gifts = Object.entries(S.heirlooms).map(([k, n]) => `<span class="have">${D.heirlooms[k].emoji} ${D.heirlooms[k].name}${n > 1 ? ' ×' + n : ''}</span>`).join('');
    dialog.innerHTML = `<h2>📖 Almanac <button class="btn" data-close>Close</button></h2>${tabButtons('records')}
        <div class="entries"><div class="stats">${stats.map(([a, b]) => `<div><small>${a}</small><b>${b}</b></div>`).join('')}</div>
        ${gifts ? `<div class="wants">${gifts}</div>` : ''}
        <p><b>Achievements ${got}/${E.ACHIEVEMENTS.length}</b></p>
        ${E.ACHIEVEMENTS.map(a => `<div class="choice${S.ach[a.id] ? '' : ' shut'}"><span>${a.icon}</span><span><b>${a.name}</b><small>${a.desc}</small></span><em>${S.ach[a.id] ? '✓' : ''}</em></div>`).join('')}
        <button class="btn danger" data-reset>↺ Erase everything and start over</button></div>`;
    dialog.onclick = e => {
        const book = e.target.closest('[data-book]');
        if (book) return openAlmanac(book.dataset.book);
        if (e.target.closest('[data-reset]')) return eraseFarm();
        if (e.target.closest('[data-close]') || e.target === dialog) dialog.close();
    };
    if (!dialog.open) dialog.showModal();
}
function openRetire() {
    const dialog = $('#dialog');
    dialog.innerHTML = `<h2>🏡 Sell the farm <button class="btn" data-close>Not yet</button></h2>
        <p>Your farm is a legend. Sell it and start again on new land with everything selling for <b>25% more</b> and <b>20% more XP</b>, for good.
        You keep your collection, achievements and heirlooms.</p><p><b>Choose an heirloom to take with you:</b></p>
        <div class="entries">${Object.entries(D.heirlooms).map(([k, x]) => `<button class="choice" data-gift="${k}"><span>${x.emoji}</span><span><b>${x.name}${S.heirlooms[k] ? ` (have ${S.heirlooms[k]})` : ''}</b><small>${x.desc}</small></span></button>`).join('')}</div>`;
    dialog.onclick = e => {
        const g = e.target.closest('[data-gift]');
        if (g) {
            if (!confirm(`Sell your farm and start again with the ${D.heirlooms[g.dataset.gift].name}?`)) return;
            const next = E.retire(S, g.dataset.gift, Date.now());
            if (next) { S = next; digging = false; dialog.close(); save(); draw(); beep(523, 659, 784, 1047); awards(); }
        } else if (e.target.closest('[data-close]') || e.target === dialog) dialog.close();
    };
    dialog.showModal();
}
$('#retire').addEventListener('click', openRetire);

function openAlmanac(tab) {
    if (tab === 'collection') return openCollection();
    if (tab === 'records') return openRecords();
    const dialog = $('#dialog');
    const list = {
        seeds: () => [...Object.values(D.crops), ...Object.values(D.trees)],
        animals: () => Object.values(D.animals),
        recipes: () => Object.values(D.machines),
        upgrades: () => [...Object.values(D.upgrades), ...Object.values(D.managers)]
    }[tab]().sort((a, b) => a.reqLevel - b.reqLevel);
    const describe = x => tab === 'seeds' ? `${x.type === 'tree' ? 'Tree' : 'Crop'} · ${clock(E.duration(S, x.id))} · costs ${fmt(x.seedCost)}, sells ${fmt(E.price(S, x.id))} · +${perHour(x.id)}`
        : tab === 'animals' ? `${E.itemName(x.output)} every ${clock(E.duration(S, x.id))} · sells ${fmt(E.price(S, x.output))} · +${perHour(x.id)}`
        : tab === 'recipes' ? `${recipe(x)} → ${E.itemName(x.output)} · sells ${fmt(E.price(S, x.output))} · +${perHour(x.id)}`
        : x.desc;
    dialog.innerHTML = `<h2>📖 Almanac <button class="btn" data-close>Close</button></h2>
        ${tabButtons(tab)}
        <input class="search" type="search" placeholder="Search ${list.length} entries…" aria-label="Search the almanac">
        <div class="entries">${list.map(x => {
            const shut = x.reqLevel > S.level;
            const pick = tab === 'seeds' && !shut;
            const text = describe(x);
            return `<button class="choice${shut ? ' shut' : ''}" ${pick ? `data-pick="${x.id}"` : 'aria-disabled="true"'} data-find="${esc(`${x.name} ${text}`.toLowerCase())}">
                <span>${x.emoji || '⬆️'}</span><span><b>${esc(x.name)}</b><small>${esc(text)}</small></span>
                <em>${shut ? '🔒 ' : ''}Lv ${x.reqLevel}</em></button>`;
        }).join('')}</div>`;
    dialog.querySelector('.search').addEventListener('input', e => {
        const q = e.target.value.trim().toLowerCase();
        for (const row of dialog.querySelectorAll('[data-find]')) row.hidden = !row.dataset.find.includes(q);
    });
    dialog.onclick = e => {
        const book = e.target.closest('[data-book]');
        const pick = e.target.closest('[data-pick]');
        if (book) return openAlmanac(book.dataset.book);
        if (pick) { S.seed = pick.dataset.pick; dialog.close(); draw(); }
        else if (e.target.closest('[data-close]') || e.target === dialog) dialog.close();
    };
    if (!dialog.open) dialog.showModal();
}
$('#bookBtn').addEventListener('click', () => openAlmanac('seeds'));

$('#seeds').addEventListener('click', e => {
    if (e.target.closest('[data-almanac]')) return openAlmanac('seeds');
    const b = e.target.closest('[data-seed]');
    if (!b || b.disabled) return;
    S.seed = b.dataset.seed;
    if (digging) $('#digBtn').click();
    draw();
});
$('#orders').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.skip) E.skip(S, +b.dataset.skip);
    if (b.dataset.fill) {
        const events = [];
        const o = E.fill(S, +b.dataset.fill, events);
        if (o) { toast(`Delivered! +${fmt(o.gold)} gold`); beep(784, 988, 1175); }
        handle(events);
    }
    draw();
});
$('#inventory').addEventListener('click', e => {
    const lock = e.target.closest('[data-lock]');
    if (lock) { E.toggleLock(S, lock.dataset.lock); draw(); return; }
    const b = e.target.closest('[data-sell]');
    if (!b) return;
    const key = b.dataset.sell;
    const gold = E.sell(S, key, b.dataset.qty === 'all' ? S.inv[key] : 1);
    if (gold) { floatText(b, `+${fmt(gold)}`); beep(880, 1047); }
    draw();
});
$('#sellAll').addEventListener('click', () => {
    const gold = E.sellSpare(S);
    const kept = Object.keys(S.inv).length;
    if (gold) { toast(`Sold spare goods for ${fmt(gold)} gold.${kept ? ' Kept what machines, orders and locks need.' : ''}`); beep(880, 1047, 1319); }
    else toast(kept ? 'Nothing to spare: the rest is locked or needed.' : 'The storehouse is empty.');
    draw();
});
$('#upgrades').addEventListener('click', e => {
    const b = e.target.closest('[data-buy]');
    if (b && !E.buy(S, b.dataset.buy)) { beep(523, 659, 784); save(); draw(); }
});
$('#goal').addEventListener('click', () => {
    const g = E.claimGoal(S);
    if (g) { toast(`+${fmt(g.gold)} gold`); beep(523, 784, 1047); save(); draw(); }
});
$('#tabs').addEventListener('click', e => {
    const b = e.target.closest('[data-view]');
    if (!b) return;
    $('#layout').dataset.view = b.dataset.view;
    for (const x of $('#tabs').children) x.classList.toggle('on', x === b);
    scrollTo(0, 0);
});
$('#soundBtn').textContent = muted ? '🔇' : '🔊';
$('#soundBtn').addEventListener('click', () => {
    muted = !muted;
    $('#soundBtn').textContent = muted ? '🔇' : '🔊';
    try { localStorage.setItem('farm_muted', muted ? '1' : '0'); } catch { /* private mode */ }
});
function eraseFarm() {
    if (!confirm('Erase your farm, achievements and heirlooms? This cannot be undone.')) return;
    resetting = true;
    try { localStorage.removeItem(SAVE); localStorage.removeItem('farm_v8'); } catch { /* private mode */ }
    location.reload();
}

/* ---------- saving and the clock ---------- */
function save() {
    if (resetting) return;
    try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch { /* private mode */ }
}
function loadGame() {
    const now = Date.now();
    try {
        const current = localStorage.getItem(SAVE);
        if (current) return E.restore(JSON.parse(current), now);
        const old = localStorage.getItem('farm_v8');
        if (old) return E.restore(E.migrate(JSON.parse(old), now), now);
    } catch (error) {
        console.error('Could not read the save', error);
    }
    return E.newState(now);
}

function welcomeBack(before, away) {
    const rows = Object.entries(S.inv).filter(([k, n]) => n > (before.inv[k] || 0))
        .map(([k, n]) => `<div>${emojiFor(k)} +${fmt(n - (before.inv[k] || 0))} ${esc(E.itemName(k))}</div>`);
    const gold = S.gold - before.gold;
    const ready = S.plots.filter((p, i) => tile('plots', i).cls === 'ready').length;
    if (!rows.length && !gold && !ready) return;
    const dialog = $('#dialog');
    dialog.innerHTML = `<h2>🌙 Welcome back</h2><p>You were away for ${clock(away)}.</p>
        ${rows.join('')}${gold > 0 ? `<div>🪙 +${fmt(gold)} from sales</div>` : ''}
        ${ready ? `<div>🧺 ${ready} crops are ready to harvest</div>` : ''}
        <button class="btn buy" data-close>Back to work</button>`;
    dialog.onclick = e => { if (e.target.closest('[data-close]')) dialog.close(); };
    dialog.showModal();
}

function step() {
    const now = Date.now();
    const away = now - S.t;
    if (away > 60000) {
        const before = { inv: { ...S.inv }, gold: S.gold };
        const events = E.tick(S, now);
        handle(events.filter(e => e.type === 'level'));
        draw();
        welcomeBack(before, away);
    } else {
        handle(E.tick(S, now));
        draw();
    }
    if (now - checked > 1000) { checked = now; awards(); }
}
let checked = 0;

S = loadGame();
awards(true);
step();
save();
setInterval(step, 200);
setInterval(save, 5000);
addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
window.farm = { get state() { return S; }, draw };
})();
