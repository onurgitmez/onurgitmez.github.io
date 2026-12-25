/* Game rules only: no page access, so it can be tested with Node. */
(function (root) {
'use strict';
const D = typeof GAME_DATA !== 'undefined' ? GAME_DATA : require('./data.js');
if (typeof module !== 'undefined') { require('./expansion.js'); require('./wild.js'); }

const SEASONS = [
    { name: 'Spring', icon: '🌸', boost: ['turnip', 'radish', 'garlic', 'carrot', 'onion', 'strawberry', 'tea_leaf', 'cherry', 'apple'] },
    { name: 'Summer', icon: '☀️', boost: ['tomato', 'corn', 'rice', 'blueberry', 'sunflower', 'watermelon', 'sugarcane', 'cotton', 'peach', 'lemon', 'vanilla'] },
    { name: 'Autumn', icon: '🍂', boost: ['potato', 'wheat', 'soybean', 'barley', 'pumpkin', 'hops', 'grape', 'hazelnut', 'walnut', 'pistachio', 'cocoa'] },
    { name: 'Winter', icon: '❄️', boost: ['coffee', 'bergamot', 'orange', 'olive', 'maple', 'rubber'] }
];
const SEASON_MS = 4 * 60000;
const SEASON_BOOST = 1.3;
const CARE_BONUS = 0.25;              // watering or feeding, once per cycle
const MAX = { plots: 64, pens: 40, machines: 50, traps: 9 };
const START = { plots: 6, pens: 2, machines: 2, traps: 3 };
const FORAGE = { every: 12000, lasts: 150000, max: 8, spots: 12 };
const EXPAND = { plots: [250, 1.4], pens: [1500, 1.8], machines: [3000, 1.8], traps: [500, 2.5] };
const ORDER_WAIT = 45000;
const RANGER_MS = 30000;               // the Forest Ranger picks one find this often
const LEGACY = { level: 100, price: 1.25, xp: 1.2 }; // per farm sold
const OFFLINE_LIMIT = 24 * 3600000;
const CUSTOMERS = ['🧑‍🍳 Baker', '👵 Grandma', '🏨 Hotel', '🧑‍🌾 Neighbour', '🛒 Grocer', '🍽️ Bistro', '🎪 Fair', '🚢 Harbour'];

const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
const config = key => D.crops[key] || D.trees[key] || D.animals[key] || D.machines[key];
const outputs = group => new Set(Object.values(group).map(x => x.output));
const ANIMAL_OUT = outputs(D.animals);
const MACHINE_OUT = outputs(D.machines);
const itemName = key => (D.crops[key] ? D.crops[key].name
    : D.trees[key] ? D.trees[key].fruit || D.trees[key].name.replace(/ (Tree|Grove|Tap)$/, '')
    : D.products[key] && D.products[key].name ? D.products[key].name
    : key.split('_').map(w => w[0].toUpperCase() + w.slice(1)).join(' '));

const xpNeeded = level => level * level * 50;
const seasonAt = t => SEASONS[Math.floor(t / SEASON_MS) % 4];
const seasonLeft = t => SEASON_MS - (t % SEASON_MS);
// Spring and autumn get a shower for 30 seconds every few minutes.
const rainingAt = t => Math.floor(t / SEASON_MS) % 2 === 0 && (t % 90000) > 60000;

// This farm's numbers (stats) and those of farms sold before it (past)
const newStats = () => ({ planted: 0, harvested: 0, crafted: 0, orders: 0, earned: 0, fish: 0, picked: 0, played: 0 });

function newState(now) {
    return {
        v: 2, gold: 100, level: 1, xp: 0, inv: {},
        plots: Array(START.plots).fill(null), pens: Array(START.pens).fill(null), machines: Array(START.machines).fill(null),
        traps: Array(START.traps).fill(null), forage: [], forageWait: 0, found: {}, rewards: {},
        upgrades: {}, managers: {}, orders: [null, null, null], orderWait: [0, 0, 0],
        stats: newStats(), past: newStats(), farms: 0, best: 0, heirlooms: {}, ach: {}, lock: {}, ranger: 0, goal: 0, seed: 'turnip', t: now
    };
}

/* Carries a save from the old version (localStorage "farm_v8") into this one. */
function migrate(old, now) {
    const s = newState(now);
    for (const k of ['gold', 'level', 'xp']) if (Number.isFinite(old[k])) s[k] = old[k];
    s.upgrades = { ...old.upgrades };
    s.managers = { ...old.managers };
    for (const [k, v] of Object.entries(old.inventory || {})) if (v > 0) s.inv[k] = v;
    s.t = Number.isFinite(old.lastSave) ? old.lastSave : now;
    const convert = (list, kind) => (list || []).map(slot => {
        const c = slot && config(slot.type);
        if (!c) return null;
        const running = slot.state === 'growing' || slot.state === 'working';
        const p = running ? Math.max(0, Math.min(0.999, (s.t - slot.startTime) / c.time)) : 0;
        if (kind === 'plots' && c.type === 'crop') {
            if (running) return { type: slot.type, p, on: true };
            return s.managers.auto_replant ? { type: slot.type, p: 0, on: false } : null;
        }
        return { type: slot.type, p, on: kind === 'machines' ? running : true };
    });
    for (const [kind, key] of [['plots', 'plots'], ['pens', 'animals'], ['machines', 'machines']]) {
        const list = convert(old[key], kind);
        while (list.length < START[kind]) list.push(null);
        s[kind] = list;
    }
    return s;
}

/* Reads a save. It can come from a code or file someone else made, so every value is checked. */
function restore(x, now) {
    const s = newState(now);
    const num = (v, max = Number.MAX_VALUE) => (typeof v === 'number' && isFinite(v) ? Math.min(max, Math.max(0, v)) : 0);
    const obj = v => (v && typeof v === 'object' ? v : {});
    const arr = v => (Array.isArray(v) ? v : []);
    const known = k => typeof k === 'string' && (has(D.crops, k) || has(D.trees, k) || has(D.products, k));
    if (!x || typeof x !== 'object') return s;
    s.gold = num(x.gold);
    s.level = Math.max(1, Math.floor(num(x.level, 100000)));
    s.xp = num(x.xp);
    for (const [k, n] of Object.entries(obj(x.inv))) if (known(k) && num(n) > 0) s.inv[k] = num(n);
    for (const [k, n] of Object.entries(obj(x.found))) if (known(k) && num(n) > 0) s.found[k] = num(n);
    for (const [k, v] of Object.entries(obj(x.lock))) if (known(k)) s.lock[k] = v === true;
    const groups = { plots: { ...D.crops, ...D.trees }, pens: D.animals, machines: D.machines, traps: D.wild.traps };
    for (const kind in groups) {
        s[kind] = arr(x[kind]).slice(0, MAX[kind]).map(slot => {
            if (!slot || !has(groups[kind], slot.type)) return null;
            const out = { type: slot.type, p: num(slot.p, 1) };
            if (kind !== 'traps') out.on = slot.on !== false;
            if (slot.care) out.care = true;
            return out;
        });
        while (s[kind].length < START[kind]) s[kind].push(null);
    }
    s.t = num(x.t) || now;
    s.forage = arr(x.forage).filter(f => f && has(D.wild.forage, f.key) && Number.isInteger(f.spot) && f.spot >= 0 && f.spot < FORAGE.spots)
        .slice(0, FORAGE.max).map(f => ({ key: f.key, spot: f.spot, until: num(f.until) }));
    s.forageWait = num(x.forageWait);
    s.ranger = num(x.ranger, 1e6);
    for (const g of collections()) if (obj(x.rewards)[g.id]) s.rewards[g.id] = true;
    for (const k in D.upgrades) if (obj(x.upgrades)[k]) s.upgrades[k] = true;
    for (const k in D.managers) if (obj(x.managers)[k]) s.managers[k] = true;
    for (const k in D.heirlooms) if (num(obj(x.heirlooms)[k])) s.heirlooms[k] = Math.floor(num(x.heirlooms[k], 1000));
    for (const a of ACHIEVEMENTS) if (obj(x.ach)[a.id]) s.ach[a.id] = 1;
    s.orders = [0, 1, 2].map(i => {
        const o = arr(x.orders)[i];
        const items = o && arr(o.items).filter(it => Array.isArray(it) && known(it[0]) && num(it[1]) >= 1).map(it => [it[0], Math.floor(num(it[1]))]);
        if (!items || !items.length) return null;
        return { who: CUSTOMERS.includes(o.who) ? o.who : CUSTOMERS[0], items, gold: num(o.gold), xp: num(o.xp) };
    });
    s.orderWait = [0, 1, 2].map(i => num(arr(x.orderWait)[i], now + ORDER_WAIT));
    for (const k in s.stats) { s.stats[k] = num(obj(x.stats)[k]); s.past[k] = num(obj(x.past)[k]); }
    s.farms = Math.floor(num(x.farms, 1000));
    s.best = num(x.best);
    s.goal = Math.floor(num(x.goal, GOALS.length));
    if (typeof x.seed === 'string' && (has(D.crops, x.seed) || has(D.trees, x.seed))) s.seed = x.seed;
    return s;
}

/* ---------- values ---------- */
// Combined effect of heirlooms on one thing; read gives an heirloom's multiplier or undefined.
function heirloom(s, read) {
    let m = 1;
    for (const id in s.heirlooms) m *= (read(D.heirlooms[id]) || 1) ** s.heirlooms[id];
    return m;
}
function price(s, key) {
    let p = (D.crops[key] || D.trees[key] || D.products[key] || {}).sell || 0;
    const u = s.upgrades;
    if (ANIMAL_OUT.has(key)) p *= u.selective_breeding ? 1.5 : u.premium_feed ? 1.25 : 1;
    for (const [id, x] of Object.entries(D.upgrades)) if (x.all && u[id]) p *= x.all;
    if (MACHINE_OUT.has(key)) {
        p *= u.luxury_branding ? 2 : u.artisan_crafting ? 1.4 : 1;
        if ((key === 'premium_whisky' || key === 'wine') && u.master_distiller) p *= 1.5;
    }
    return Math.floor(p * LEGACY.price ** s.farms * heirloom(s, x => x.price));
}

function duration(s, key) {
    const c = config(key);
    let t = c.time;
    if (c.type === 'crop') {
        let factor = s.upgrades.tractor ? 0.65 : s.upgrades.irrigation ? 0.8 : s.upgrades.steel_tools ? 0.9 : 1;
        for (const [id, x] of Object.entries(D.upgrades)) if (x.speed && s.upgrades[id]) factor = Math.min(factor, x.speed);
        t *= factor;
    }
    const kind = c.type || (D.animals[key] ? 'pens' : 'machines');
    return t / heirloom(s, x => x.speed && x.speed[kind]);
}
const inSeason = (key, t) => seasonAt(t).boost.includes(key) || (config(key) || {}).season === seasonAt(t).name;
const speedAt = (key, t) => inSeason(key, t) ? SEASON_BOOST : 1;

/* ---------- basics ---------- */
function addXp(s, amount, events) {
    s.xp += amount * LEGACY.xp ** s.farms * heirloom(s, x => x.xp);
    while (s.xp >= xpNeeded(s.level)) {
        s.xp -= xpNeeded(s.level);
        s.level++;
        if (s.level === LEGACY.level) s.best = s.best ? Math.min(s.best, s.stats.played) : s.stats.played;
        events.push({ type: 'level', level: s.level });
    }
}
function give(s, key, qty) {
    s.inv[key] = (s.inv[key] || 0) + qty;
}
function take(s, key, qty) {
    if ((s.inv[key] || 0) < qty) return false;
    s.inv[key] -= qty;
    if (!s.inv[key]) delete s.inv[key];
    return true;
}
const needs = c => Object.entries(c.inputs);
const hasInputs = (s, c) => needs(c).every(([k, n]) => (s.inv[k] || 0) >= n);
function takeInputs(s, c) {
    if (!hasInputs(s, c)) return false;
    needs(c).forEach(([k, n]) => take(s, k, n));
    return true;
}
function earn(s, gold) {
    s.gold += gold;
    s.stats.earned += gold;
}

/* ---------- time passing ---------- */
function tick(s, now) {
    const events = [];
    const dt = Math.min(Math.max(0, now - s.t), OFFLINE_LIMIT);
    // Long absences run in steps so that factories and auto-selling feed each other.
    const steps = Math.min(600, Math.max(1, Math.ceil(dt / 2000)));
    const step = dt / steps;
    let time = now - dt;
    for (let i = 0; i < steps; i++) {
        time += step;
        advance(s, step, time, events);
    }
    s.t = now;
    if (dt < 60000) s.stats.played += dt;
    spawnForage(s, now, dt);
    if (s.managers.auto_wild) rangerPicks(s, now, dt, events);
    refreshOrders(s, now);
    return events;
}

function advance(s, dt, now, events) {
    const hands = s.managers.auto_replant;
    s.plots.forEach((slot, i) => {
        if (!slot) return;
        const c = config(slot.type);
        const rate = speedAt(slot.type, now) / duration(s, slot.type);
        if (c.type === 'tree') {
            slot.p += dt * rate;
            const n = Math.floor(slot.p);
            if (n) {
                slot.p -= n;
                slot.care = false;
                give(s, slot.type, n);
                addXp(s, c.xp * n, events);
                events.push({ type: 'produce', kind: 'plots', index: i, item: slot.type });
            }
            return;
        }
        if (!slot.on) {
            if (hands && fund(s, slot.type)) plantInto(s, i, slot.type);
            return;
        }
        if (rainingAt(now) && !slot.care && slot.p < 1) care(slot);
        slot.p += dt * rate;
        if (slot.p < 1) return;
        if (!hands) { slot.p = 1; return; }
        let spare = slot.p - 1;
        let n = 1;
        slot.on = false;
        // Replant for as many extra cycles as the elapsed time and gold allow.
        give(s, slot.type, 1);
        let extra = 0;
        while (extra < Math.floor(spare) && fund(s, slot.type)) {
            s.gold -= c.seedCost;
            give(s, slot.type, 1);
            extra++;
        }
        n += extra;
        spare -= extra;
        s.stats.harvested += n;
        s.stats.planted += extra;
        addXp(s, c.xp * n, events);
        events.push({ type: 'produce', kind: 'plots', index: i, item: slot.type });
        if (fund(s, slot.type) && plantInto(s, i, slot.type)) s.plots[i].p = Math.min(spare, 0.999);
    });

    s.pens.forEach((slot, i) => {
        if (!slot) return;
        const c = config(slot.type);
        slot.p += dt / duration(s, slot.type);
        const n = Math.floor(slot.p);
        if (!n) return;
        slot.p -= n;
        slot.care = false;
        give(s, c.output, n);
        addXp(s, c.xp * n, events);
        events.push({ type: 'produce', kind: 'pens', index: i, item: c.output });
    });

    s.machines.forEach((slot, i) => {
        if (!slot) return;
        const c = config(slot.type);
        const auto = s.managers.auto_route;
        if (!slot.on) {
            if (auto && takeInputs(s, c)) { slot.on = true; slot.p = 0; }
            return;
        }
        slot.p += dt / duration(s, slot.type);
        while (slot.on && slot.p >= 1) {
            slot.p -= 1;
            give(s, c.output, 1);
            s.stats.crafted++;
            addXp(s, c.xp, events);
            events.push({ type: 'produce', kind: 'machines', index: i, item: c.output });
            if (!(auto && takeInputs(s, c))) { slot.on = false; slot.p = 0; }
        }
    });

    s.traps.forEach((slot, i) => {
        if (!slot) return;
        slot.p += dt / D.wild.traps[slot.type].time;
        if (s.managers.auto_wild) while (slot.p >= 1) {
            const left = slot.p - 1;
            haul(s, i, events, Math.random, now);
            slot.p = left;
        }
        slot.p = Math.min(1, slot.p);
    });

    if (s.managers.auto_sell) autoSell(s);
}

/* ---------- fish traps ---------- */
function weighted(list, rng) {
    let roll = rng() * list.reduce((sum, x) => sum + x.weight, 0);
    return list.find(x => (roll -= x.weight) < 0) || list[list.length - 1];
}
function record(s, key, n) {
    give(s, key, n);
    s.found[key] = (s.found[key] || 0) + n;
}
function setTrap(s, i, key) {
    const c = D.wild.traps[key];
    if (!c || !has(D.wild.traps, key) || s.level < c.reqLevel) return 'locked';
    if (s.traps[i]) return 'busy';
    if (s.gold < c.seedCost) return 'gold';
    s.gold -= c.seedCost;
    s.traps[i] = { type: key, p: 0 };
    return null;
}
/* Empties a full trap, which goes straight back into the water. */
function haul(s, i, events, rng = Math.random, t = s.t) {
    const slot = s.traps[i];
    if (!slot || slot.p < 1) return null;
    const c = D.wild.traps[slot.type];
    const season = seasonAt(t).name;
    const pool = c.fish.filter(f => !f.season || f.season === season);
    const caught = {};
    const n = 1 + Math.floor(rng() * 3) + (rainingAt(t) ? 1 : 0);
    for (let k = 0; k < n; k++) {
        const f = weighted(pool, rng);
        caught[f.key] = (caught[f.key] || 0) + 1;
    }
    for (const [key, qty] of Object.entries(caught)) record(s, key, qty);
    s.stats.fish += n;
    slot.p = 0;
    addXp(s, c.xp, events);
    return caught;
}

/* ---------- foraging ---------- */
const forageable = (s, t) => Object.values(D.wild.forage)
    .filter(f => f.reqLevel <= s.level && (!f.season || f.season === seasonAt(t).name));
function meadowPool(s, now) {
    const all = forageable(s, now).sort((a, b) => b.reqLevel - a.reqLevel);
    // The newest finds, the seasonal ones and the lucky clover; old ones fade out.
    const pool = all.filter((f, i) => i < 9 || f.season || f.id === 'four_leaf_clover').map(f => ({
        key: f.id, weight: f.weight * (rainingAt(now) && D.wild.mushrooms.includes(f.id) ? 3 : 1) }));
    return pool;
}
function sprout(s, now, rng) {
    const pool = meadowPool(s, now);
    const taken = new Set(s.forage.map(x => x.spot));
    const free = Array.from({ length: FORAGE.spots }, (_, i) => i).filter(i => !taken.has(i));
    s.forage.push({ key: weighted(pool, rng).key, spot: free[Math.floor(rng() * free.length)], until: now + FORAGE.lasts });
}
function spawnForage(s, now, away, rng = Math.random) {
    s.forage = s.forage.filter(x => x.until > now);
    // After a break the meadow has had time to fill up again.
    if (away > 60000) while (s.forage.length < 5) sprout(s, now, rng);
    if (now < s.forageWait) return;
    if (s.forage.length < FORAGE.max) sprout(s, now, rng);
    s.forageWait = now + FORAGE.every;
}
function pick(s, spot, events) {
    const i = s.forage.findIndex(x => x.spot === spot);
    if (i < 0) return null;
    const [item] = s.forage.splice(i, 1);
    record(s, item.key, 1);
    s.stats.picked++;
    addXp(s, D.wild.forage[item.key].xp, events);
    return item.key;
}

/* One find every RANGER_MS: the oldest in the meadow, or a fresh one after time away. */
function rangerPicks(s, now, dt, events, rng = Math.random) {
    s.ranger += dt;
    while (s.ranger >= RANGER_MS) {
        s.ranger -= RANGER_MS;
        if (dt <= 60000) {
            if (s.forage.length) pick(s, s.forage[0].spot, events);
            continue;
        }
        const key = weighted(meadowPool(s, now - s.ranger), rng).key;
        record(s, key, 1);
        s.stats.picked++;
        addXp(s, D.wild.forage[key].xp, events);
    }
}

/* ---------- collection ---------- */
function collections() {
    const list = Object.values(D.wild.forage);
    const groups = [{ id: 'meadow', name: 'Meadow, all year', keys: list.filter(f => !f.season).map(f => f.id) }];
    for (const x of SEASONS) groups.push({ id: x.name, name: `${x.name} finds`, keys: list.filter(f => f.season === x.name).map(f => f.id) });
    for (const t of Object.values(D.wild.traps)) groups.push({ id: t.id, name: `${t.name} catch`, keys: t.fish.map(f => f.key) });
    for (const g of groups) g.gold = g.keys.reduce((sum, k) => sum + D.products[k].sell, 0) * 10;
    return groups;
}
function claimCollection(s, id) {
    const g = collections().find(x => x.id === id);
    if (!g || s.rewards[id] || !g.keys.every(k => s.found[k])) return null;
    s.rewards[id] = true;
    s.gold += g.gold;
    return g;
}

/* ---------- keeping and selling stock ---------- */
const RARE = new Set([...Object.values(D.wild.forage), ...Object.values(D.wild.traps).flatMap(t => t.fish)].filter(f => f.weight <= 2).map(f => f.key || f.id));
// Locked goods are only sold one by one. Rare finds start locked.
const isLocked = (s, key) => (key in s.lock ? s.lock[key] : RARE.has(key));
function toggleLock(s, key) { s.lock[key] = !isLocked(s, key); }
/* How many of each item machines (ten minutes, at least 20 batches) and open orders need. */
function reserved(s) {
    const keep = {};
    for (const m of s.machines) if (m) {
        const c = config(m.type);
        const batches = Math.max(20, Math.ceil(600000 / duration(s, m.type)));
        for (const [k, n] of needs(c)) keep[k] = (keep[k] || 0) + n * batches;
    }
    for (const o of s.orders) if (o) for (const [k, n] of o.items) keep[k] = (keep[k] || 0) + n;
    return keep;
}
/* Sells everything that is neither locked nor needed. Returns the gold. */
function sellSpare(s) {
    const keep = reserved(s);
    let gold = 0;
    for (const key of Object.keys(s.inv)) {
        const spare = isLocked(s, key) ? 0 : Math.floor(s.inv[key] - (keep[key] || 0));
        if (spare > 0) gold += sell(s, key, spare);
    }
    return gold;
}
const autoSell = sellSpare;
/* Field Hands: if gold is short for the next seed, sell just enough of that crop. */
function fund(s, key) {
    const cost = D.crops[key].seedCost;
    if (s.gold < cost && s.inv[key]) sell(s, key, Math.ceil((cost - s.gold) / price(s, key)));
    return s.gold >= cost;
}

/* ---------- player actions ---------- */
function plantInto(s, i, key) {
    const c = config(key);
    if (c.type !== 'crop' || s.gold < c.seedCost) return false;
    s.gold -= c.seedCost;
    s.plots[i] = { type: key, p: 0, on: true };
    s.stats.planted++;
    return true;
}
/* Empty field + seed (or tree sapling). Returns null, or why it failed. */
function plant(s, i, key) {
    const c = config(key);
    if (!c || (c.type !== 'crop' && c.type !== 'tree') || s.level < c.reqLevel) return 'locked';
    const slot = s.plots[i];
    if (slot && slot.on !== false) return 'busy';
    if (s.gold < c.seedCost) return 'gold';
    if (c.type === 'tree') {
        s.gold -= c.seedCost;
        s.plots[i] = { type: key, p: 0, on: true };
        s.stats.planted++;
        return null;
    }
    plantInto(s, i, key);
    return null;
}
function harvest(s, i, events) {
    const slot = s.plots[i];
    if (!slot || !slot.on || slot.p < 1 || config(slot.type).type !== 'crop') return null;
    give(s, slot.type, 1);
    s.stats.harvested++;
    addXp(s, config(slot.type).xp, events);
    s.plots[i] = null;
    return slot.type;
}
function care(slot) {
    if (!slot || !slot.on || slot.care || slot.p >= 1) return false;
    slot.care = true;
    slot.p = Math.min(1, slot.p + CARE_BONUS);
    return true;
}
/* Watering and feeding by hand: trees and animals pay out on the next tick. */
function boost(s, kind, i) {
    const slot = s[kind][i];
    return kind !== 'machines' && care(slot);
}
function load(s, i) {
    const slot = s.machines[i];
    if (!slot || slot.on || !takeInputs(s, config(slot.type))) return false;
    slot.on = true;
    slot.p = 0;
    return true;
}
function build(s, kind, i, key) {
    const group = kind === 'pens' ? D.animals : D.machines;
    const c = group[key];
    if (!c || !has(group, key) || s.level < c.reqLevel) return 'locked';
    if (s[kind][i]) return 'busy';
    if (s.gold < c.seedCost) return 'gold';
    s.gold -= c.seedCost;
    s[kind][i] = { type: key, p: 0, on: kind === 'pens' };
    return null;
}
function clear(s, kind, i) {
    const slot = s[kind][i];
    if (slot && kind === 'machines' && slot.on) needs(config(slot.type)).forEach(([k, n]) => give(s, k, n));
    s[kind][i] = null;
}
function expandCost(s, kind) {
    const [base, growth] = EXPAND[kind];
    const n = s[kind].length - START[kind];
    // Steep at first, gentler for the very large farms.
    return Math.floor(base * Math.pow(growth, Math.min(n, 10)) * Math.pow(1.3, Math.max(0, n - 10)));
}
function expand(s, kind) {
    if (s[kind].length >= MAX[kind]) return 'max';
    const cost = expandCost(s, kind);
    if (s.gold < cost) return 'gold';
    s.gold -= cost;
    s[kind].push(null);
    return null;
}
function sell(s, key, qty) {
    const n = Math.min(qty, s.inv[key] || 0);
    if (!n || !take(s, key, n)) return 0;
    const gold = price(s, key) * n;
    earn(s, gold);
    return gold;
}
function buy(s, key) {
    const type = has(D.upgrades, key) ? 'upgrades' : 'managers';
    const c = D[type][key];
    if (!c || s[type][key] || s.level < c.reqLevel) return 'locked';
    if (s.gold < c.cost) return 'gold';
    s.gold -= c.cost;
    s[type][key] = true;
    return null;
}

/* ---------- orders ---------- */
function producible(s) {
    const list = Object.values(D.crops).filter(c => c.reqLevel <= s.level).sort((a, b) => a.reqLevel - b.reqLevel).slice(-8).map(c => ({ key: c.id, time: c.time, max: 6 }));
    for (const t of s.plots) if (t && D.trees[t.type]) list.push({ key: t.type, time: D.trees[t.type].time, max: 5 });
    for (const a of s.pens) if (a) list.push({ key: config(a.type).output, time: config(a.type).time, max: 5 });
    for (const m of s.machines) if (m) {
        const c = config(m.type);
        if (needs(c).every(([k]) => list.some(x => x.key === k))) list.push({ key: c.output, time: c.time, max: 2 });
    }
    // Only all-year finds and fish, so an order never waits for a season.
    for (const f of Object.values(D.wild.forage)) if (!f.season && f.weight > 2 && f.reqLevel <= s.level && f.reqLevel > s.level - 20) list.push({ key: f.id, time: 30000, max: 3 });
    for (const t of s.traps) if (t) {
        const c = D.wild.traps[t.type];
        for (const f of c.fish) if (!f.season && f.weight > 2) list.push({ key: f.key, time: c.time, max: 3 });
    }
    return list;
}
/* What the farm makes per hour right now: { item: amount }. */
function rates(s) {
    const out = {};
    const add = (k, n) => { out[k] = (out[k] || 0) + n; };
    for (const p of s.plots) if (p) add(p.type, 3600000 / duration(s, p.type));
    for (const a of s.pens) if (a) add(config(a.type).output, 3600000 / duration(s, a.type));
    // Machines are limited by their ingredients; a few passes cover recipes made from recipes.
    const machines = {};
    for (const m of s.machines) if (m) machines[m.type] = (machines[m.type] || 0) + 1;
    const base = { ...out };
    for (let pass = 0; pass < 4; pass++) {
        const made = {};
        for (const [type, n] of Object.entries(machines)) {
            const c = config(type);
            const supply = Math.min(...needs(c).map(([k, q]) => (out[k] || 0) / q));
            made[c.output] = (made[c.output] || 0) + Math.min(n * 3600000 / duration(s, type), supply);
        }
        for (const k in out) delete out[k];
        Object.assign(out, base);
        for (const k in made) add(k, made[k]);
    }
    return out;
}
const tidy = n => (n < 20 ? Math.max(1, Math.round(n)) : n < 200 ? Math.round(n / 5) * 5 : Math.round(n / 50) * 50);
function makeOrder(s, rng) {
    const made = rates(s);
    // With the Logistics Network, machines take their ingredients before an order could.
    const eaten = new Set(s.managers.auto_route ? s.machines.filter(Boolean).flatMap(m => Object.keys(config(m.type).inputs)) : []);
    let pool = producible(s);
    if (pool.some(x => !eaten.has(x.key))) pool = pool.filter(x => !eaten.has(x.key));
    pool = [...new Map(pool.map(x => [x.key, x])).values()];
    const items = [];
    const count = s.level > 1 && rng() < 0.5 ? 2 : 1;
    while (items.length < count && pool.length) {
        // Goods the farm already makes are asked for more often, and in amounts that grow with it.
        const pick = weighted(pool.map(x => ({ x, weight: made[x.key] ? 3 : 1 })), rng).x;
        pool.splice(pool.indexOf(pick), 1);
        const small = 1 + Math.floor(rng() * (pick.time > 600000 ? 2 : pick.max));
        const minutes = s.level / 20 * (0.5 + rng());
        items.push([pick.key, s.level < 5 ? small : Math.max(small, tidy((made[pick.key] || 0) / 60 * minutes))]);
    }
    const value = items.reduce((sum, [k, n]) => sum + price(s, k) * n, 0);
    return {
        who: CUSTOMERS[Math.floor(rng() * CUSTOMERS.length)],
        items,
        gold: Math.ceil(value * (1.7 + rng() * 0.7)),
        xp: Math.ceil(Math.max(10 * s.level, xpNeeded(s.level) * (0.03 + rng() * 0.02)))
    };
}
function refreshOrders(s, now, rng = Math.random) {
    s.orders.forEach((o, i) => {
        if (!o && now >= s.orderWait[i]) s.orders[i] = makeOrder(s, rng);
    });
}
const canFill = (s, o) => o.items.every(([k, n]) => (s.inv[k] || 0) >= n);
function fill(s, i, events) {
    const o = s.orders[i];
    if (!o || !canFill(s, o)) return null;
    o.items.forEach(([k, n]) => take(s, k, n));
    earn(s, o.gold);
    s.stats.orders++;
    s.orders[i] = null;
    s.orderWait[i] = s.t + 8000;
    addXp(s, o.xp, events);
    return o;
}
function skip(s, i) {
    s.orders[i] = null;
    s.orderWait[i] = s.t + ORDER_WAIT;
}

/* ---------- goals ---------- */
const count = list => list.filter(Boolean).length;
const GOALS = [
    { text: 'Plant 3 crops', need: 3, at: s => s.stats.planted, gold: 30 },
    { text: 'Harvest 10 crops', need: 10, at: s => s.stats.harvested, gold: 80 },
    { text: 'Deliver your first order', need: 1, at: s => s.stats.orders, gold: 150 },
    { text: 'Reach level 3', need: 3, at: s => s.level, gold: 250 },
    { text: 'Own 9 fields', need: 9, at: s => s.plots.length, gold: 400 },
    { text: 'Build an animal pen', need: 1, at: s => count(s.pens), gold: 1000 },
    { text: 'Build a workshop machine', need: 1, at: s => count(s.machines), gold: 1500 },
    { text: 'Make 10 workshop goods', need: 10, at: s => s.stats.crafted, gold: 2500 },
    { text: 'Deliver 15 orders', need: 15, at: s => s.stats.orders, gold: 6000 },
    { text: 'Hire Field Hands', need: 1, at: s => s.managers.auto_replant ? 1 : 0, gold: 10000 },
    { text: 'Reach level 10', need: 10, at: s => s.level, gold: 30000 },
    { text: 'Earn 1,000,000 gold', need: 1000000, at: s => s.stats.earned, gold: 100000 },
    { text: 'Set up Wholesale Contracts', need: 1, at: s => s.managers.auto_sell ? 1 : 0, gold: 1000000 },
    { text: 'Reach level 36', need: 36, at: s => s.level, gold: 50000000 },
    { text: 'Own 36 fields', need: 36, at: s => s.plots.length, gold: 80000000 },
    { text: 'Reach level 50', need: 50, at: s => s.level, gold: 500000000 },
    { text: 'Run 25 workshop machines', need: 25, at: s => count(s.machines), gold: 1000000000 },
    { text: 'Deliver 200 orders', need: 200, at: s => s.stats.orders, gold: 3000000000 },
    { text: 'Reach level 70', need: 70, at: s => s.level, gold: 8000000000 },
    { text: 'Keep 25 animal homes', need: 25, at: s => count(s.pens), gold: 15000000000 },
    { text: 'Reach level 85', need: 85, at: s => s.level, gold: 40000000000 },
    { text: 'Reach level 100', need: 100, at: s => s.level, gold: 500000000000 }
];
function claimGoal(s) {
    const g = GOALS[s.goal];
    if (!g || g.at(s) < g.need) return null;
    s.gold += g.gold;
    s.goal++;
    return g;
}

/* ---------- selling the farm for a fresh start ---------- */
const canRetire = s => s.level >= LEGACY.level;
function retire(s, gift, now) {
    if (!canRetire(s) || !has(D.heirlooms, gift)) return null;
    const n = newState(now);
    n.farms = s.farms + 1;
    n.best = s.best;
    n.heirlooms = { ...s.heirlooms, [gift]: (s.heirlooms[gift] || 0) + 1 };
    for (const k in n.past) n.past[k] = s.past[k] + s.stats[k];
    n.found = s.found;
    n.rewards = s.rewards;
    n.ach = s.ach;
    n.lock = s.lock;
    for (const id in n.heirlooms) {
        const x = D.heirlooms[id];
        n.gold += (x.gold || 0) * n.heirlooms[id];
        for (let i = 0; i < (x.fields || 0) * n.heirlooms[id] && n.plots.length < MAX.plots; i++) n.plots.push(null);
    }
    return n;
}

/* ---------- achievements ---------- */
const total = (s, k) => s.past[k] + s.stats[k];
const owned = (s, kind) => new Set(s[kind].filter(Boolean).map(x => x.type)).size;
const ACHIEVEMENTS = [
    { id: 'h100', icon: '🧺', name: 'Good Harvest', desc: 'Harvest 100 crops', test: s => total(s, 'harvested') >= 100 },
    { id: 'h10k', icon: '🚜', name: 'Bread Basket', desc: 'Harvest 10,000 crops', test: s => total(s, 'harvested') >= 10000 },
    { id: 'l10', icon: '🌱', name: 'Green Fingers', desc: 'Reach level 10', test: s => s.level >= 10 },
    { id: 'l25', icon: '🌿', name: 'Seasoned Farmer', desc: 'Reach level 25', test: s => s.level >= 25 },
    { id: 'l50', icon: '🌳', name: 'Estate Owner', desc: 'Reach level 50', test: s => s.level >= 50 },
    { id: 'l75', icon: '🏞️', name: 'Pride of the Valley', desc: 'Reach level 75', test: s => s.level >= 75 },
    { id: 'l100', icon: '👑', name: 'Legend of the Land', desc: 'Reach level 100', test: s => s.level >= 100 },
    { id: 'f36', icon: '🗺️', name: 'Wide Open Fields', desc: 'Own 36 fields', test: s => s.plots.length >= 36 },
    { id: 'f64', icon: '🌍', name: 'To the Horizon', desc: 'Own all 64 fields', test: s => s.plots.length >= 64 },
    { id: 'a8', icon: '🐾', name: 'Noah Would Be Proud', desc: 'Keep 8 kinds of animals', test: s => owned(s, 'pens') >= 8 },
    { id: 'm10', icon: '🏭', name: 'Busy Workshop', desc: 'Run 10 kinds of machines', test: s => owned(s, 'machines') >= 10 },
    { id: 'c100', icon: '🍞', name: 'Homemade', desc: 'Make 100 workshop goods', test: s => total(s, 'crafted') >= 100 },
    { id: 'c5k', icon: '🎩', name: 'Master Craftsman', desc: 'Make 5,000 workshop goods', test: s => total(s, 'crafted') >= 5000 },
    { id: 'o10', icon: '📋', name: 'Happy Customers', desc: 'Deliver 10 orders', test: s => total(s, 'orders') >= 10 },
    { id: 'o100', icon: '🚚', name: 'Talk of the Town', desc: 'Deliver 100 orders', test: s => total(s, 'orders') >= 100 },
    { id: 'o500', icon: '🏅', name: 'Never Out of Stock', desc: 'Deliver 500 orders', test: s => total(s, 'orders') >= 500 },
    { id: 'e1m', icon: '💰', name: 'Millionaire', desc: 'Earn 1M gold in total', test: s => total(s, 'earned') >= 1e6 },
    { id: 'e1b', icon: '🏦', name: 'Billionaire', desc: 'Earn 1B gold in total', test: s => total(s, 'earned') >= 1e9 },
    { id: 'e1t', icon: '💎', name: 'Golden Soil', desc: 'Earn 1T gold in total', test: s => total(s, 'earned') >= 1e12 },
    { id: 'fish', icon: '🎣', name: 'Angler', desc: 'Catch 200 fish', test: s => total(s, 'fish') >= 200 },
    { id: 'pick', icon: '🍄', name: 'Forager', desc: 'Pick 200 finds in the meadow', test: s => total(s, 'picked') >= 200 },
    { id: 'rare', icon: '🍀', name: 'Lucky Day', desc: 'Find something rare', test: s => [...RARE].some(k => s.found[k]) },
    { id: 'book', icon: '📖', name: 'Collector', desc: 'Complete every collection', test: s => collections().every(g => g.keys.every(k => s.found[k])) },
    { id: 'farm2', icon: '🏡', name: 'New Beginnings', desc: 'Sell a farm and start again', test: s => s.farms >= 1 }
];
function checkAchievements(s) {
    const fresh = ACHIEVEMENTS.filter(a => !s.ach[a.id] && a.test(s));
    for (const a of fresh) s.ach[a.id] = 1;
    return fresh;
}

/* ---------- advice ---------- */
/* Gold per hour of one field, animal or machine that never waits; ingredients count at their price. */
function earnings(s, key) {
    const c = config(key);
    const time = duration(s, key);
    const gain = D.crops[key] ? price(s, key) - c.seedCost : D.trees[key] ? price(s, key)
        : price(s, c.output) - (c.inputs ? needs(c).reduce((sum, [k, n]) => sum + price(s, k) * n, 0) : 0);
    return gain / time * 3600000;
}
/* Can this farm get item k now? 'made', 'wild' (traps or meadow), or null. */
function source(s, k, made = rates(s)) {
    if (made[k]) return 'made';
    if (D.wild.forage[k] ? D.wild.forage[k].reqLevel <= s.level : s.traps.some(t => t && D.wild.traps[t.type].fish.some(f => f.key === k))) return 'wild';
    return null;
}

const Engine = {
    LEGACY, ACHIEVEMENTS, restore, checkAchievements, canRetire, retire, total, isLocked, toggleLock, reserved, sellSpare, rates, earnings, source, D, SEASONS, MAX, GOALS, config, itemName, xpNeeded, seasonAt, seasonLeft, rainingAt, speedAt,
    newState, migrate, setTrap, haul, pick, collections, claimCollection, forageable, spawnForage, price, duration, tick, plant, harvest, boost, load, build, clear,
    expandCost, expand, sell, buy, canFill, fill, skip, claimGoal, refreshOrders
};
if (typeof module !== 'undefined') module.exports = Engine;
else root.Engine = Engine;
})(typeof window !== 'undefined' ? window : globalThis);
