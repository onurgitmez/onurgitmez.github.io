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

function newState(now) {
    return {
        v: 2, gold: 100, level: 1, xp: 0, inv: {},
        plots: Array(START.plots).fill(null), pens: Array(START.pens).fill(null), machines: Array(START.machines).fill(null),
        traps: Array(START.traps).fill(null), forage: [], forageWait: 0, found: {}, rewards: {},
        upgrades: {}, managers: {}, orders: [null, null, null], orderWait: [0, 0, 0],
        stats: { planted: 0, harvested: 0, crafted: 0, orders: 0, earned: 0 }, goal: 0, seed: 'turnip', t: now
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

/* ---------- values ---------- */
function price(s, key) {
    let p = (D.crops[key] || D.trees[key] || D.products[key] || {}).sell || 0;
    const u = s.upgrades;
    if (ANIMAL_OUT.has(key)) p *= u.selective_breeding ? 1.5 : u.premium_feed ? 1.25 : 1;
    for (const [id, x] of Object.entries(D.upgrades)) if (x.all && u[id]) p *= x.all;
    if (MACHINE_OUT.has(key)) {
        p *= u.luxury_branding ? 2 : u.artisan_crafting ? 1.4 : 1;
        if ((key === 'premium_whisky' || key === 'wine') && u.master_distiller) p *= 1.5;
    }
    return Math.floor(p);
}

function duration(s, key) {
    const c = config(key);
    let t = c.time;
    if (c.type === 'crop') {
        let factor = s.upgrades.tractor ? 0.65 : s.upgrades.irrigation ? 0.8 : s.upgrades.steel_tools ? 0.9 : 1;
        for (const [id, x] of Object.entries(D.upgrades)) if (x.speed && s.upgrades[id]) factor = Math.min(factor, x.speed);
        t *= factor;
    }
    return t;
}
const inSeason = (key, t) => seasonAt(t).boost.includes(key) || (config(key) || {}).season === seasonAt(t).name;
const speedAt = (key, t) => inSeason(key, t) ? SEASON_BOOST : 1;

/* ---------- basics ---------- */
function addXp(s, amount, events) {
    s.xp += amount;
    while (s.xp >= xpNeeded(s.level)) {
        s.xp -= xpNeeded(s.level);
        s.level++;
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
    spawnForage(s, now, dt);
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
            if (hands) plantInto(s, i, slot.type);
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
        const extra = Math.min(Math.floor(spare), Math.floor(s.gold / c.seedCost));
        s.gold -= extra * c.seedCost;
        n += extra;
        spare -= extra;
        give(s, slot.type, n);
        s.stats.harvested += n;
        s.stats.planted += extra;
        addXp(s, c.xp * n, events);
        events.push({ type: 'produce', kind: 'plots', index: i, item: slot.type });
        if (plantInto(s, i, slot.type)) s.plots[i].p = Math.min(spare, 0.999);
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

    s.traps.forEach(slot => {
        if (slot) slot.p = Math.min(1, slot.p + dt / D.wild.traps[slot.type].time);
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
function haul(s, i, events, rng = Math.random) {
    const slot = s.traps[i];
    if (!slot || slot.p < 1) return null;
    const c = D.wild.traps[slot.type];
    const season = seasonAt(s.t).name;
    const pool = c.fish.filter(f => !f.season || f.season === season);
    const caught = {};
    const n = 1 + Math.floor(rng() * 3) + (rainingAt(s.t) ? 1 : 0);
    for (let k = 0; k < n; k++) {
        const f = weighted(pool, rng);
        caught[f.key] = (caught[f.key] || 0) + 1;
    }
    for (const [key, qty] of Object.entries(caught)) record(s, key, qty);
    slot.p = 0;
    addXp(s, c.xp, events);
    return caught;
}

/* ---------- foraging ---------- */
const forageable = (s, t) => Object.values(D.wild.forage)
    .filter(f => f.reqLevel <= s.level && (!f.season || f.season === seasonAt(t).name));
function sprout(s, now, rng) {
    const all = forageable(s, now).sort((a, b) => b.reqLevel - a.reqLevel);
    // The newest finds, the seasonal ones and the lucky clover; old ones fade out.
    const pool = all.filter((f, i) => i < 9 || f.season || f.id === 'four_leaf_clover').map(f => ({
        key: f.id, weight: f.weight * (rainingAt(now) && D.wild.mushrooms.includes(f.id) ? 3 : 1) }));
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
    addXp(s, D.wild.forage[item.key].xp, events);
    return item.key;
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

/* Sells the surplus, keeping what machines and open orders need. */
function autoSell(s) {
    const keep = {};
    for (const m of s.machines) if (m) for (const [k] of needs(config(m.type))) keep[k] = Infinity;
    for (const o of s.orders) if (o) for (const [k, n] of o.items) keep[k] = (keep[k] || 0) + n;
    for (const key of Object.keys(s.inv)) {
        const spare = s.inv[key] - (keep[key] || 0);
        if (spare > 0) sell(s, key, spare);
    }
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
function makeOrder(s, rng) {
    const pool = producible(s);
    const items = [];
    const count = s.level > 1 && rng() < 0.5 ? 2 : 1;
    while (items.length < count && pool.length) {
        const [pick] = pool.splice(Math.floor(rng() * pool.length), 1);
        // Slow goods are asked for in small numbers.
        const max = pick.time > 600000 ? 2 : pick.max;
        items.push([pick.key, 1 + Math.floor(rng() * max)]);
    }
    const value = items.reduce((sum, [k, n]) => sum + price(s, k) * n, 0);
    return {
        who: CUSTOMERS[Math.floor(rng() * CUSTOMERS.length)],
        items,
        gold: Math.ceil(value * (1.5 + rng() * 0.4)),
        xp: Math.ceil(10 * s.level + items.reduce((sum, [, n]) => sum + n, 0) * 4)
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

const Engine = {
    D, SEASONS, MAX, GOALS, config, itemName, xpNeeded, seasonAt, seasonLeft, rainingAt, speedAt,
    newState, migrate, setTrap, haul, pick, collections, claimCollection, forageable, spawnForage, price, duration, tick, plant, harvest, boost, load, build, clear,
    expandCost, expand, sell, buy, canFill, fill, skip, claimGoal, refreshOrders
};
if (typeof module !== 'undefined') module.exports = Engine;
else root.Engine = Engine;
})(typeof window !== 'undefined' ? window : globalThis);
