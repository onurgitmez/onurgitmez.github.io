// Game engine: all rules and state changes. It never touches the page directly;
// it calls `hooks`, which the UI fills in (main.js). That keeps it runnable
// headless by the pacing simulator (dev/pacing.mjs).
import { G } from './state.js';
import {
    C, ACHIEVEMENTS, RANDOM_EVENTS, CHOICE_EVENTS, WONDERS, WONDER_BONUS,
    UNLOCKS, LEGACY_UPGRADES, QUESTS, ERA_NAMES
} from './config.js';
import { BUILDING_INFO, TECH_INFO } from './info.js';
import { getGeom, log, formatTime, formatNumber } from './utils.js';

const SAVE_KEY = 'civIdleSave';
const HISTORY_INTERVAL = 10;   // seconds between chart samples
const HISTORY_MAX = 360;       // samples kept (older ones get thinned out)
const CHOICE_TIMEOUT = 45000;  // ms before an unanswered choice picks its default

export const hooks = {
    update() {},                       // redraw
    notify(title, desc, kind, ms) {},  // toast
    achievement(key) {},
    choice(pending) {},                // show a choice event
    choiceClosed() {},
    celebrate(info) {},                // big era / wonder moment
    sound(name) {},
    resetUI() {}
};

// Net change per second of each resource, measured during the latest production tick
export const rates = {};
// Net food rate WITHOUT temporary buffs (Golden Age, Festival...). Auto-recruit and the
// UI use this so a buff that is about to end can't trick the town into over-growing.
export const baseline = { food: 0 };
// 0..1: how much of the Scholars' Arcane Study (Mana boost) ran last tick
export const status = { arcane: 0, feast: 0 };
// How well each job ran last tick (0 = idle/no inputs, 1 = full speed)
export const jobEff = {};
// Why a job is slowed down: 'inputs' (short on materials) or 'full' (no room for its output)
export const jobLimit = {};
// Per-resource breakdown of the last tick: { res: { job: perSecond } } (for tooltips)
export const breakdown = {};

let nextEventTime = Date.now() + randomEventDelay();
let lastTickTime = Date.now();
let savingDisabled = false;
let pendingChoice = null;

function randomEventDelay() {
    return 120000 + Math.random() * 180000; // 2 to 5 minutes
}

// ===== UNLOCKS =====
let unlockedCache = null;
export function getUnlocked() {
    if (unlockedCache) return unlockedCache;
    const set = new Set(UNLOCKS.start);
    for (let e = 1; e <= G.era; e++) (UNLOCKS['era:' + e] || []).forEach(id => set.add(id));
    for (const t in G.tech) {
        if (G.tech[t].researched) (UNLOCKS['tech:' + t] || []).forEach(id => set.add(id));
    }
    // Anything an unlocked job produces is shown too (so e.g. Musketeers' Influence isn't hidden)
    for (const job in C.PROD) {
        if (!set.has('job-' + job)) continue;
        for (const r in C.PROD[job]) if (C.PROD[job][r] > 0 && G.res[r]) set.add('box-' + r);
    }
    for (const r in G.res) if (set.has('box-' + r)) G.res[r].unlocked = true;
    unlockedCache = set;
    return set;
}
export const isUnlocked = (id) => getUnlocked().has(id);

// ===== MODIFIERS =====
let modsCache = null;

// Call whenever techs, wonders, prestige or legacy upgrades change
export function invalidate() {
    modsCache = null;
    unlockedCache = null;
}

export const legacyLevel = (id) => G.legacy.upgrades[id] || 0;

function buildModifiers() {
    const m = { job: {}, res: {}, bld: {}, all: 1 + G.prestigeLevel * 0.05, cost: 1, storage: 1, popMult: 1, popAdd: 0 };
    m.all *= 1 + 0.1 * legacyLevel('efficiency');
    m.storage *= 1 + 0.2 * legacyLevel('storage');
    m.cost *= 1 - 0.05 * legacyLevel('builders');
    m.popAdd += 5 * legacyLevel('settlers');

    for (const t in C.TECH_BONUS) {
        if (!G.tech[t] || !G.tech[t].researched) continue;
        for (const job in C.TECH_BONUS[t]) m.job[job] = (m.job[job] || 1) * C.TECH_BONUS[t][job];
    }
    for (const w in WONDER_BONUS) {
        if (G.bld[w].count < 1) continue;
        const b = WONDER_BONUS[w];
        for (const r in (b.res || {})) m.res[r] = (m.res[r] || 1) * b.res[r];
        if (b.all) m.all *= b.all;
        if (b.cost) m.cost *= b.cost;
        if (b.popMult) m.popMult *= b.popMult;
    }
    // Libraries, Academies and Observatories also speed up Science itself
    let sciBonus = 0;
    for (const bn in C.SCIENCE_BLDG) sciBonus += C.SCIENCE_BLDG[bn] * (G.bld[bn] ? G.bld[bn].count : 0);
    if (sciBonus > 0) m.res.science = (m.res.science || 1) * (1 + sciBonus);
    // Specialist buildings speed up what they store
    for (const bn in C.PROD_BLDG) {
        const n = G.bld[bn].count;
        if (n > 0) for (const r in C.PROD_BLDG[bn]) m.bld[r] = (m.bld[r] || 0) + C.PROD_BLDG[bn][r] * n;
    }
    for (const r in m.bld) m.res[r] = (m.res[r] || 1) * (1 + m.bld[r]);
    return m;
}

// Chivalry in stock boosts every job (+1% per 40, max +25%)
export function getChivalryBonus() {
    const have = G.res.chivalry ? G.res.chivalry.cur : 0;
    return Math.min(C.CHIVALRY_BONUS_MAX, Math.floor(have / C.CHIVALRY_STEP) * C.CHIVALRY_BONUS);
}

// Spices in stock boost Food (+1% per 10, max +25%)
export function getSpiceBonus() {
    const have = G.res.spices ? G.res.spices.cur : 0;
    return Math.min(C.SPICE_BONUS_MAX, Math.floor(have / C.SPICE_STEP) * C.SPICE_BONUS);
}

// Influence in stock boosts Gold and Art (+1% per 25, max +25%)
export function getInfluenceBonus() {
    const have = G.res.influence ? G.res.influence.cur : 0;
    return Math.min(C.INFLUENCE_BONUS_MAX, Math.floor(have / C.INFLUENCE_STEP) * C.INFLUENCE_BONUS);
}

// What the current bonuses use up per second: { spices, influence, chivalry }
export function getUpkeep() {
    const out = {};
    const add = (r, bonus, max) => { if (bonus > 0 && G.pop.total > 0) out[r] = G.pop.total * C.UPKEEP * bonus / max; };
    add('spices', getSpiceBonus(), C.SPICE_BONUS_MAX);
    add('influence', getInfluenceBonus(), C.INFLUENCE_BONUS_MAX);
    add('chivalry', getChivalryBonus(), C.CHIVALRY_BONUS_MAX);
    return out;
}

export function getBuffMult() {
    return G.buffs.reduce((mult, b) => mult * b.mult, 1);
}

// Some penalties never touch Food, so a bad event can't starve the village
const foodSafeBuff = (b) => b.name === 'Strike' || b.name === 'Blackout';
// Buff multiplier as Food sees it (food-safe penalties left out)
export function getFoodBuffMult() {
    return G.buffs.reduce((mult, b) => foodSafeBuff(b) ? mult : mult * b.mult, 1);
}

export function getModifiers(includeBuffs = true) {
    if (!modsCache) modsCache = buildModifiers();
    // Timed buffs (Golden Age, Strike) are left out of catch-up, but the bonuses earned by
    // stocked Chivalry, Influence and Spices are real and always count. Leaving them out used
    // to make Food collapse whenever the tab had been in the background.
    const buff = (includeBuffs ? getBuffMult() : 1) * (1 + getChivalryBonus());
    const infl = getInfluenceBonus();
    const spice = getSpiceBonus();
    // Food gives back whatever a food-safe penalty (Workers' Strike) took off everything else
    const foodFix = includeBuffs ? getFoodBuffMult() / getBuffMult() : 1;
    if (buff === 1 && infl === 0 && spice === 0 && foodFix === 1) return modsCache;
    const out = { ...modsCache, all: modsCache.all * buff };
    if (infl > 0 || spice > 0 || foodFix !== 1) {
        out.res = { ...modsCache.res };
        if (infl > 0) { out.res.gold = (out.res.gold || 1) * (1 + infl); out.res.art = (out.res.art || 1) * (1 + infl); }
        if (spice > 0) out.res.food = (out.res.food || 1) * (1 + spice);
        if (foodFix !== 1) out.res.food = (out.res.food || 1) * foodFix;
    }
    return out;
}

// Multiplier on `res` made by `job`
export function getOutputMult(job, res, mods = getModifiers()) {
    return mods.all * (mods.job[job] || 1) * (mods.res[res] || 1);
}

// ===== CORE FUNCTIONS =====
export function addRes(type, amount) {
    if(!G.res[type]) return;
    G.res[type].cur = Math.min(G.res[type].max, Math.max(0, G.res[type].cur + amount));
    if(amount > 0) G.stats.totalResourcesGathered += amount;
}

export function isWonder(type) {
    return WONDERS[type] !== undefined;
}

export function getMaxPop() {
    const mods = getModifiers(false);
    let base = C.BASE_CAP.pop + mods.popAdd;
    base += G.bld.hut.count * 5;
    base += G.bld.house.count * 10;
    base += G.bld.colosseum.count * 30;
    base += G.bld.castle.count * 50;
    base += G.bld.skyscraper.count * 100;
    base += G.bld.cryochamber.count * 200;
    // Geneticists only help while they are supplied with science & power
    const genEff = jobEff.geneticist === undefined ? 1 : jobEff.geneticist;
    base += Math.floor(G.pop.geneticist * C.GENETICIST_POP * genEff);
    return Math.floor(base * mods.popMult);
}

// Does storage group `key` of a building ('*', 'materials' or a resource) cover resource r?
const covers = (key, r) => key === r || key === '*' || (key === 'materials' && !C.WAREHOUSE_EXCLUDE.includes(r));

export function recalcCaps() {
    const storageMult = getModifiers(false).storage;
    for (let r in G.res) {
        let base = C.BASE_CAP[r] || 0;
        for (const b in C.STORAGE) {
            for (const key in C.STORAGE[b]) if (covers(key, r)) base += getGeom(C.STORAGE[b][key], G.bld[b].count);
        }
        // Railroads and monuments raise every storage limit
        for (const b in C.STORAGE_FLAT) base += C.STORAGE_FLAT[b] * G.bld[b].count;
        G.res[r].max = Math.floor(base * storageMult);
    }
}

// Storage the NEXT copy of a building adds: { resource | '*' | 'materials': amount }
export function getStorageGain(type) {
    const mult = getModifiers(false).storage;
    const out = {};
    if (C.STORAGE_FLAT[type]) out['*'] = C.STORAGE_FLAT[type] * mult;
    for (const key in C.STORAGE[type] || {}) out[key] = C.STORAGE[type][key] * Math.pow(1.15, G.bld[type].count) * mult;
    return out;
}

export function getNetRate(type) {
    return rates[type] || 0;
}

// Cost of one building when `count` already exist
export function getCost(buildingType, count = G.bld[buildingType]?.count) {
    const bld = G.bld[buildingType];
    if(!bld) return {};
    const costMult = getModifiers(false).cost;
    let costs = {};
    for(let res in bld.base) {
        costs[res] = Math.floor(bld.base[res] * Math.pow(bld.mult, count) * costMult);
    }
    return costs;
}

// Total cost of the next `n` copies
export function getBulkCost(type, n) {
    const total = {};
    const start = G.bld[type].count;
    for (let i = 0; i < n; i++) {
        const c = getCost(type, start + i);
        for (const r in c) total[r] = (total[r] || 0) + c[r];
    }
    return total;
}

function hasResources(costs) {
    for (let res in costs) {
        if (!G.res[res] || G.res[res].cur < costs[res]) return false;
    }
    return true;
}

export function canAfford(buildingType, n = 1) {
    if (isWonder(buildingType) && (G.bld[buildingType].count >= 1 || n > 1)) return false;
    return hasResources(n === 1 ? getCost(buildingType) : getBulkCost(buildingType, n));
}

// How many copies can be bought right now (up to `limit`)
export function maxAffordable(type, limit = 100) {
    if (isWonder(type)) return canAfford(type) ? 1 : 0;
    const total = {};
    const start = G.bld[type].count;
    let n = 0;
    while (n < limit) {
        const c = getCost(type, start + n);
        for (const r in c) total[r] = (total[r] || 0) + c[r];
        if (!hasResources(total)) break;
        n++;
    }
    return n;
}

// When will `costs` be affordable at current rates?
// Returns { seconds } or { blocked: "reason" } or { ready: true }
export function timeUntil(costs) {
    let worst = 0;
    for (const r in costs) {
        const res = G.res[r];
        if (!res) continue;
        const need = costs[r] - res.cur;
        if (need <= 0) continue;
        if (costs[r] > res.max) return { blocked: `needs more ${r} storage` };
        const rate = rates[r] || 0;
        if (rate <= 0) return { blocked: `no ${r} income` };
        worst = Math.max(worst, need / rate);
    }
    return worst === 0 ? { ready: true } : { seconds: worst };
}

// ===== GAME LOOP & PRODUCTION =====
export function tick() {
    const now = Date.now();
    const elapsed = (now - lastTickTime) / 1000;
    lastTickTime = now;
    if (elapsed <= 0) return;

    if (elapsed > 5) {
        // The browser paused us (background tab, sleep): catch up in one go
        const result = simulate(Math.min(elapsed, C.OFFLINE_MAX));
        if (result.simulated >= 60) showAwaySummary(result);
        housekeeping(elapsed);
    } else {
        advance(elapsed);
    }

    triggerRandomEvent();
    if (pendingChoice && now > pendingChoice.deadline) resolveChoice(pendingChoice.defaultIndex);
    hooks.update();
}

// One live step of `dt` seconds: production plus everything that reacts to it.
// The pacing simulator calls this directly.
export function advance(dt) {
    // Big steps (background tab runs about once a second) are split into small
    // ones, so a tick never needs more food or room than storage can hold.
    const steps = Math.max(1, Math.ceil(dt / 0.25));
    for (let i = 0; i < steps; i++) processProductionTick(dt / steps);
    housekeeping(dt);
}

function housekeeping(dt) {
    G.stats.timePlayed += dt;
    G.buffs = G.buffs.filter(b => b.until > G.stats.timePlayed);
    if (G.auto.recruit) autoRecruit();
    checkQuest();
    checkAchievements();
    recordHistory();
}

function autoRecruit() {
    // Only grow while food is comfortable, so auto-recruit never starves the town
    const food = G.res.food;
    if (food.cur >= C.COST_VILLAGER && food.cur >= food.max * 0.5 && baseline.food >= C.POP_EAT + 0.5
        && G.pop.total < getMaxPop()) {
        recruitVillager(true);
    }
}

// Runs one production step of `dt` seconds. Returns true if the population ran out of food.
// When `offline` is true nobody dies and temporary buffs don't apply.
const hasInputs = (job) => Object.values(C.PROD[job]).some(v => v < 0);
const potential = {};

export function processProductionTick(dt, offline = false) {
    const produced = {};
    const baseMods = getModifiers(!offline);
    for (const r in breakdown) delete breakdown[r];

    // Upkeep of the Spices, Influence and Chivalry bonuses. Taken before anyone works, so the
    // people making them refill the stock in the same tick. Free while the player is away.
    const upkeep = offline ? {} : getUpkeep();
    for (const r in upkeep) {
        G.res[r].cur = Math.max(0, G.res[r].cur - upkeep[r] * dt);
        breakdown[r] = { upkeep: -upkeep[r] };
    }

    // Arcane Study: stocked Mana makes Scholars work faster (scaled down smoothly when Mana is short)
    const arcaneNeed = G.pop.scholar * C.ARCANE_MANA * dt;
    const arcaneFrac = (arcaneNeed > 0 && G.res.mana.unlocked) ? Math.min(1, G.res.mana.cur / arcaneNeed) : 0;
    status.arcane = arcaneFrac;
    // Feasting: stocked Ale makes Knights produce more Chivalry (and uses Ale up)
    const feastNeed = G.pop.knight * C.FEAST_ALE * dt;
    const feastFrac = (feastNeed > 0 && G.res.ale.unlocked) ? Math.min(1, G.res.ale.cur / feastNeed) : 0;
    status.feast = feastFrac;
    let mods = baseMods;
    if (arcaneFrac > 0 || feastFrac > 0) {
        const jobMods = { ...baseMods.job };
        if (arcaneFrac > 0) jobMods.scholar = (jobMods.scholar || 1) * (1 + (C.ARCANE_BOOST - 1) * arcaneFrac);
        if (feastFrac > 0) jobMods.knight = (jobMods.knight || 1) * (1 + (C.FEAST_BOOST - 1) * feastFrac);
        mods = { ...baseMods, job: jobMods };
    }

    // Jobs that use up resources go first, then pure producers fill whatever
    // space is left. That way a full resource stays steady at the top instead of
    // flickering (producers pausing one tick, consumers draining it the next).
    // Villagers eat first when there's enough food, so the harvest can then top
    // food up to full (eating last would leave it stuck just below the max).
    const foodNeeded = G.pop.total * C.POP_EAT * dt;
    const ateFirst = G.res.food.cur >= foodNeeded;
    if (ateFirst) G.res.food.cur -= foodNeeded;

    // Consumers go first (Scholars and Knights first of all, because they also drain Mana
    // and Ale), then pure producers fill whatever room is left, so a full stock stays steady.
    const rank = (j) => (j === 'scholar' && arcaneFrac > 0) || (j === 'knight' && feastFrac > 0) ? 2 : (hasInputs(j) ? 1 : 0);
    const order = Object.keys(C.PROD).sort((a, b) => rank(b) - rank(a));
    for (const r in potential) delete potential[r];
    for (const r in upkeep) potential[r] = -upkeep[r];
    let foodGross = 0, foodUse = 0;
    let arcaneDemand = 0, feastDemand = 0;
    const roomEffOf = {}, inputEffOf = {}, bindRes = {};

    for (const job of order) {
        const count = G.pop[job];
        delete jobLimit[job];
        if (!count || count <= 0) { jobEff[job] = 0; continue; }

        const recipe = C.PROD[job];
        const outputs = Object.keys(recipe).filter(r => recipe[r] > 0);

        // Limited by inputs on hand
        let inputEff = 1.0;
        delete bindRes[job];
        for (const res in recipe) {
            if (recipe[res] < 0) {
                const needed = -recipe[res] * count * dt;
                if (G.res[res].cur < needed && G.res[res].cur / needed < inputEff) { inputEff = G.res[res].cur / needed; bindRes[job] = res; }
            }
        }
        // Limited by free storage for its outputs (the most useful output counts)
        let roomEff = outputs.length ? 0 : 1;
        for (const res of outputs) {
            const make = recipe[res] * count * dt * getOutputMult(job, res, mods);
            const reserved = (res === 'food' && !ateFirst) ? foodNeeded : 0;   // eaten straight from the harvest
            const room = Math.max(0, G.res[res].max - G.res[res].cur + reserved - (produced[res] || 0));
            roomEff = Math.max(roomEff, make > 0 ? Math.min(1, room / make) : 1);
        }

        const efficiency = Math.max(0, Math.min(inputEff, roomEff));
        jobEff[job] = efficiency;
        roomEffOf[job] = roomEff; inputEffOf[job] = inputEff;
        if (efficiency < 0.99) jobLimit[job] = inputEff <= roomEff ? 'inputs' : 'full';

        // What this job contributes to the displayed rate. Producers without
        // inputs count at full speed (their surplus is real, just not storable).
        const shownEff = hasInputs(job) ? efficiency : inputEff;
        for (const res in recipe) {
            const mult = recipe[res] > 0 ? getOutputMult(job, res, mods) : 1;
            if (res === 'food') {
                const v = recipe[res] * count * shownEff * mult;
                if (v > 0) foodGross += v; else foodUse += v;
            }
            potential[res] = (potential[res] || 0) + recipe[res] * count * shownEff * mult;
            (breakdown[res] ||= {})[job] = recipe[res] * count * shownEff * mult;
        }
        if (efficiency <= 0) continue;

        for (const res in recipe) {
            let amount = recipe[res] * count * dt * efficiency;
            if (amount < 0) {
                G.res[res].cur = Math.max(0, G.res[res].cur + amount);
            } else {
                amount *= getOutputMult(job, res, mods);
                produced[res] = (produced[res] || 0) + amount;
            }
        }

        // Scholars use up Mana while they study; Knights drink Ale while they feast.
        // Done right here (before Wizards and Brewers run) so the stock refills in the
        // same tick and a full Mana or Ale bar stays steady instead of flickering.
        if (job === 'scholar' && arcaneFrac > 0) {
            G.res.mana.cur = Math.max(0, G.res.mana.cur - arcaneNeed * arcaneFrac * efficiency);
            arcaneDemand = arcaneNeed * efficiency / dt;
        }
        if (job === 'knight' && feastFrac > 0) {
            G.res.ale.cur = Math.max(0, G.res.ale.cur - feastNeed * feastFrac * efficiency);
            feastDemand = feastNeed * efficiency / dt;
        }
    }

    for (let res in produced) {
        // Food the villagers still have to eat this tick isn't capped by storage yet
        if (res === 'food' && !ateFirst) G.res.food.cur += produced.food;
        else addRes(res, produced[res]);
    }

    // What Arcane Study and Feasting cost per second, for the display. When the stock is
    // nearly empty it is the bottleneck, so the true steady rate is "whatever is being made";
    // show that instead of the tick-to-tick wobble that timing jitter causes, which made the
    // number flicker between red, grey and green.
    const steadyUse = (demand, made, left) => (made >= demand || left >= demand) ? demand : Math.max(0, made);
    if (arcaneFrac > 0) {
        const use = steadyUse(arcaneDemand, potential.mana || 0, G.res.mana.cur);
        potential.mana = (potential.mana || 0) - use;
        (breakdown.mana ||= {}).arcane = -use;
        status.arcane = use > 0 && arcaneDemand > 0 ? Math.min(1, use / arcaneDemand) : arcaneFrac;
    }
    if (feastFrac > 0) {
        const use = steadyUse(feastDemand, potential.ale || 0, G.res.ale.cur);
        potential.ale = (potential.ale || 0) - use;
        (breakdown.ale ||= {}).feast = -use;
        status.feast = use > 0 && feastDemand > 0 ? Math.min(1, use / feastDemand) : feastFrac;
    }

    // A producer held back by a full store really only makes what the other jobs use up.
    // Show that steady figure instead of this tick's leftover room, which changes with every
    // tiny difference in tick length and made full bars flicker between red, grey and green.
    const heldBack = {};
    for (const job of order) {
        if (!hasInputs(job) || !(G.pop[job] > 0) || roomEffOf[job] === undefined) continue;
        if (roomEffOf[job] > inputEffOf[job] + 1e-9) continue;          // inputs, not room, are the limit
        for (const r in C.PROD[job]) {
            if (!(C.PROD[job][r] > 0) || r === 'food') continue;
            const perTick = C.PROD[job][r] * G.pop[job] * dt * getOutputMult(job, r, mods);
            // Held back by a full store, or so close to full that it flips in and out of it
            if (roomEffOf[job] < 0.999 || G.res[r].max - G.res[r].cur <= 3 * perTick) (heldBack[r] ||= []).push(job);
        }
    }
    for (const r in heldBack) {
        const parts = breakdown[r] || (breakdown[r] = {});
        let uses = 0, others = 0;
        for (const k in parts) {
            if (parts[k] < 0) uses -= parts[k];
            else if (!heldBack[r].includes(k)) others += parts[k];
        }
        const makes = heldBack[r].map(j => C.PROD[j][r] * G.pop[j] * getOutputMult(j, r, mods));
        const canMake = makes.reduce((x, y) => x + y, 0);
        const want = Math.min(canMake, Math.max(0, uses - others));
        let shown = 0;
        heldBack[r].forEach((j, i) => { const v = canMake > 0 ? want * makes[i] / canMake : 0; parts[j] = v; shown += v; });
        potential[r] = others + shown - uses;
    }

    // A resource that is running dry holds back the jobs that burn it, and which of them gets
    // how much shifts with every tiny difference in tick length. The steady figure is simply
    // "what is being made, shared out", so show that and the numbers stop flickering.
    for (let pass = 0; pass < 2; pass++) {
        const dry = {};
        for (const job of order) {
            const res = bindRes[job];
            if (!res || res === 'food' || !(G.pop[job] > 0) || inputEffOf[job] >= 0.999 || roomEffOf[job] < inputEffOf[job]) continue;
            (dry[res] ||= []).push(job);
        }
        for (const r in dry) {
            const parts = breakdown[r] || {};
            const limited = dry[r];
            let supply = 0, others = 0;
            for (const k in parts) {
                if (parts[k] > 0) supply += parts[k];
                else if (!limited.includes(k)) others -= parts[k];
            }
            const demand = limited.reduce((d, j) => d - C.PROD[j][r] * G.pop[j], 0);
            const frac = demand > 0 ? Math.max(0, Math.min(1, (supply - others) / demand)) : 1;
            for (const j of limited) {
                for (const out of Object.keys(C.PROD[j])) {
                    const v = C.PROD[j][out] * G.pop[j] * frac * (C.PROD[j][out] > 0 ? getOutputMult(j, out, mods) : 1);
                    const bd = (breakdown[out] ||= {});
                    potential[out] = (potential[out] || 0) + v - (bd[j] || 0);
                    bd[j] = v;
                }
            }
        }
    }

    // Otherwise feed the population after this tick's harvest is in
    potential.food = (potential.food || 0) - G.pop.total * C.POP_EAT;
    // Same food rate with temporary buffs taken out (buffs scale all production)
    baseline.food = foodGross / (offline ? 1 : getFoodBuffMult()) + foodUse - G.pop.total * C.POP_EAT;
    if (G.pop.total > 0) (breakdown.food ||= {}).eating = -G.pop.total * C.POP_EAT;
    let starving = false;

    if (ateFirst) {
        G.starvationAccumulator = 0;
    } else if (G.res.food.cur >= foodNeeded) {
        G.res.food.cur = Math.min(G.res.food.cur - foodNeeded, G.res.food.max);
        G.starvationAccumulator = 0;
    } else {
        G.res.food.cur = 0;
        starving = G.pop.total > 0;
        if (starving && !offline) {
            G.starvationAccumulator += dt;
            // One death per 2 seconds without food
            while (G.starvationAccumulator >= 2.0 && G.pop.total > 0) {
                killVillager();
                G.starvationAccumulator -= 2.0;
                log("A villager has died from starvation!", "bad");
            }
        }
    }

    for (let res in G.res) rates[res] = potential[res] || 0;
    return starving;
}

// Fast-forward `seconds` of production (offline progress / sleeping tab).
// Stops early if food runs out, so nobody starves while you're away.
export function simulate(seconds) {
    const before = {};
    for (let r in G.res) before[r] = G.res[r].cur;

    // Short absences (a background tab) run at the same small step as live play; only very long ones use bigger steps
    const step = Math.max(0.25, seconds / 20000);
    let t = 0;
    while (t < seconds) {
        const dt = Math.min(step, seconds - t);
        const starved = processProductionTick(dt, true);
        t += dt;
        if (starved) break;
    }

    const gains = {};
    for (let r in G.res) {
        const diff = G.res[r].cur - before[r];
        if (Math.abs(diff) >= 1) gains[r] = diff;
    }
    return { simulated: t, requested: seconds, gains };
}

function showAwaySummary(result) {
    const lines = Object.entries(result.gains)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([r, v]) => `${v > 0 ? '+' : ''}${formatNumber(v)} ${r}`);
    let desc = lines.length ? lines.join(', ') : 'Nothing changed.';
    if (result.simulated < result.requested - 1) desc += ' (production stopped when food ran out)';
    hooks.notify(`While you were away (${formatTime(result.simulated)})`, desc, 'positive', 8000);
}

// ===== HISTORY (Statistics chart) =====
let lastSample = -Infinity;
function recordHistory() {
    if (G.stats.timePlayed - lastSample < HISTORY_INTERVAL) return;
    lastSample = G.stats.timePlayed;
    G.history.push({ t: Math.round(G.stats.timePlayed), pop: G.pop.total, science: Math.max(0, rates.science || 0) });
    // Keep the whole run visible: when full, drop every other sample
    if (G.history.length > HISTORY_MAX) G.history = G.history.filter((_, i) => i % 2 === 0);
}

// ===== EVENTS =====
const eventApi = {
    addRes,
    killMultiple: (n) => killMultiple(n),
    getMaxPop: () => getMaxPop(),
    addVillagers: (n) => addVillagers(n),
    addBuff: (name, mult, seconds) => addBuff(name, mult, seconds)
};

export function addBuff(name, mult, seconds) {
    G.buffs = G.buffs.filter(b => b.name !== name);
    G.buffs.push({ name, mult, until: G.stats.timePlayed + seconds });
}

function eraOk(e) {
    return (e.minEra === undefined || G.era >= e.minEra) && (e.maxEra === undefined || G.era <= e.maxEra);
}

function pickWeighted(list) {
    const lucky = legacyLevel('luck') > 0;
    const weight = (e) => (lucky && e.type === 'good' ? 2 : 1);
    let roll = Math.random() * list.reduce((s, e) => s + weight(e), 0);
    for (const e of list) { roll -= weight(e); if (roll < 0) return e; }
    return list[list.length - 1];
}

export function triggerRandomEvent() {
    const now = Date.now();
    if (now < nextEventTime || pendingChoice) return;
    nextEventTime = now + randomEventDelay();

    const simple = RANDOM_EVENTS.filter(e => eraOk(e) && (!e.canFire || e.canFire(G, eventApi)));
    const choices = CHOICE_EVENTS.filter(e => eraOk(e) && (!e.canFire || e.canFire(G, eventApi)));
    const useChoice = choices.length > 0 && (simple.length === 0 || Math.random() < 0.5);

    if (useChoice) {
        const ev = pickWeighted(choices);
        pendingChoice = {
            event: ev,
            desc: ev.desc(G, eventApi),
            deadline: now + CHOICE_TIMEOUT,
            defaultIndex: Math.max(0, ev.choices.findIndex(c => c.def))
        };
        hooks.sound('event');
        hooks.choice(pendingChoice);
    } else if (simple.length > 0) {
        const ev = pickWeighted(simple);
        ev.effect(G, eventApi);
        hooks.sound(ev.type === 'good' ? 'good' : 'bad');
        hooks.notify(ev.name, ev.desc, ev.type === 'good' ? 'positive' : 'negative');
    }
}

export function getPendingChoice() {
    return pendingChoice;
}

export function canChoose(index) {
    const c = pendingChoice?.event.choices[index];
    return !!c && (!c.can || c.can(G, eventApi));
}

export function resolveChoice(index) {
    if (!pendingChoice) return;
    const ev = pendingChoice.event;
    // If the chosen option can't be paid for, fall back to the default
    if (!canChoose(index)) index = pendingChoice.defaultIndex;
    ev.choices[index].effect(G, eventApi);
    log(`${ev.name}: ${ev.choices[index].label}`, ev.type === 'good' ? 'good' : 'bad');
    pendingChoice = null;
    hooks.choiceClosed();
    hooks.update();
}

function killVillager() {
    if (G.pop.total <= 0) return;
    G.pop.total--;
    if (G.pop.idle > 0) {
        G.pop.idle--;
        return;
    }
    // Pick a victim weighted by how many people work each job, sparing the
    // people who make food (losing them would only make the famine worse)
    const makesFood = (j) => (C.PROD[j]?.food || 0) > 0;
    let jobs = Object.keys(G.pop).filter(k => k !== 'total' && k !== 'idle' && G.pop[k] > 0);
    if (jobs.some(j => !makesFood(j))) jobs = jobs.filter(j => !makesFood(j));
    const employed = jobs.reduce((sum, j) => sum + G.pop[j], 0);
    let pick = Math.random() * employed;
    for (const job of jobs) {
        pick -= G.pop[job];
        if (pick < 0) { G.pop[job]--; return; }
    }
}

export function killMultiple(amount) {
    for(let i = 0; i < amount; i++) killVillager();
}

// ===== QUESTS =====
export function getQuest() {
    const q = QUESTS[G.questIndex];
    if (!q) return null;
    const [cur, target] = q.check(G);
    return { ...q, index: G.questIndex, total: QUESTS.length, cur: Math.min(cur, target), target };
}

function checkQuest() {
    const q = getQuest();
    if (!q || q.cur < q.target) return;
    const parts = [];
    for (const r in q.reward) {
        if (r === 'legacy') {
            G.legacy.points += q.reward[r];
            G.legacy.earned += q.reward[r];
            parts.push(`+${q.reward[r]} Legacy points`);
        } else {
            addRes(r, q.reward[r]);
            parts.push(`+${formatNumber(q.reward[r])} ${r}`);
        }
    }
    G.questIndex++;
    hooks.sound('quest');
    hooks.notify(`📜 Quest complete: ${q.text}`, `Reward: ${parts.join(', ')}`, 'positive');
}

// ===== PLAYER ACTIONS =====
// What one click gives: 1 food plus a small slice of everything your people make
export function getClickGain() {
    const gain = { food: 1 };
    for (const r in breakdown) {
        for (const job in breakdown[r]) {
            if (breakdown[r][job] > 0) gain[r] = (gain[r] || 0) + breakdown[r][job] * C.CLICK_SECONDS;
        }
    }
    return gain;
}

let lastClickBonus = 0;
// Returns what the click gave
export function manualGather() {
    const now = Date.now();
    const full = now - lastClickBonus >= C.CLICK_MIN_GAP;
    const gain = full ? getClickGain() : { food: 1 };
    if (full) lastClickBonus = now;
    for (const r in gain) addRes(r, gain[r]);
    G.stats.manualClicks++;
    unlockAchievement('firstClick');
    hooks.sound('click');
    hooks.update();
    return gain;
}

// New people join: they start in the job picked by the player, or wait as idle
function addVillagers(n) {
    if (!(n > 0)) return;
    const job = G.auto.assign;
    G.pop.total += n;
    G.pop[job && isUnlocked('job-' + job) ? job : 'idle'] += n;
}

export function setAutoAssign(job) {
    G.auto.assign = C.PROD[job] ? job : '';
    hooks.update();
}

export function recruitVillager(quiet = false) {
    if(G.res.food.cur >= C.COST_VILLAGER && G.pop.total < getMaxPop()) {
        G.res.food.cur -= C.COST_VILLAGER;
        addVillagers(1);
        G.stats.villagersRecruited++;
        if (!quiet) {
            log("Villager recruited.", "good");
            hooks.update();
        }
        return true;
    }
    return false;
}

export function setAutoRecruit(on) {
    G.auto.recruit = !!on;
    hooks.update();
}

export function adjustJob(job, delta) {
    if (!isUnlocked('job-' + job)) return;
    if (delta === 'all') delta = G.pop.idle;
    if (delta === 'none') delta = -G.pop[job];
    if(delta > 0) {
        const actualDelta = Math.min(delta, G.pop.idle);
        G.pop.idle -= actualDelta;
        G.pop[job] += actualDelta;
    } else {
        const actualDelta = Math.min(Math.abs(delta), G.pop[job]);
        G.pop[job] -= actualDelta;
        G.pop.idle += actualDelta;
    }
    hooks.update();
}

// Pays for and adds one building. Returns false if it can't be afforded.
function buildOne(type) {
    if (!isUnlocked('build-' + type) || !canAfford(type)) return false;
    const costs = getCost(type);
    for (let res in costs) G.res[res].cur -= costs[res];
    G.bld[type].count++;
    G.stats.buildingsConstructed++;
    return true;
}

function afterBuilding(type, built) {
    const name = BUILDING_INFO[type]?.title || type;
    invalidate();   // Libraries/Academies/Observatories change Science output
    recalcCaps();
    log(built > 1 ? `Built ${built}x ${name}` : `${name} built!`, "good");
    hooks.sound('build');

    if (isWonder(type)) {
        if (type === 'spaceelevator') {
            unlockAchievement('victory');
            hooks.celebrate({
                icon: '🛰️', title: 'You have reached the stars!',
                text: `You've completed Civilization Clicker. Prestige to earn ${getLegacyGain()} Legacy points and play again stronger.`
            });
        } else if (WONDERS[type].era === G.era) {
            advanceEra(type);
        }
    }
    hooks.update();
}

// Builds up to `n` copies (stops when you run out). Returns how many were built.
export function buildN(type, n = 1) {
    if (isWonder(type)) n = 1;
    let built = 0;
    while (built < n && buildOne(type)) built++;
    if (built > 0) afterBuilding(type, built);
    return built;
}

export function buildStructure(type) {
    return buildN(type, 1);
}

export function purchaseTech(tech) {
    const cost = G.tech[tech].cost;
    if(isUnlocked('tech-' + tech) && G.res.science.cur >= cost && !G.tech[tech].researched) {
        G.res.science.cur -= cost;
        G.tech[tech].researched = true;
        G.stats.techResearched++;
        invalidate();
        log(`Researched ${TECH_INFO[tech]?.title || tech}!`, "good");
        hooks.sound('research');
        hooks.update();
        return true;
    }
    return false;
}

export function advanceEra(wonder) {
    G.era++;
    G.stats.eraReached = Math.max(G.stats.eraReached, G.era);
    invalidate();
    log(`Welcome to Era ${G.era}!`, "good");
    const bonus = wonder && WONDER_BONUS[wonder] ? `${BUILDING_INFO[wonder].title}: ${WONDER_BONUS[wonder].text}. ` : '';
    hooks.sound('era');
    hooks.celebrate({
        icon: ['🏛️', '🏰', '🎨', '🏭', '🚀'][G.era - 1] || '🎉',
        title: `Era ${G.era}: ${ERA_NAMES[G.era]}`,
        text: `${bonus}New technologies are waiting in the Technology tab.`
    });
    hooks.update();
}

// ===== PRESTIGE & LEGACY =====
export function getLegacyGain() {
    const techs = Object.values(G.tech).filter(t => t.researched).length;
    const buildings = Object.values(G.bld).reduce((s, b) => s + b.count, 0);
    const wonders = Object.keys(WONDERS).filter(w => G.bld[w].count > 0).length;
    return Math.floor(5 * G.era * G.era + techs / 2 + buildings / 20 + wonders * 5);
}

export function canPrestige() {
    return G.era >= 3;
}

export function doPrestige() {
    if (!canPrestige()) return;
    const gain = getLegacyGain();
    G.prestigeLevel++;
    G.legacy.points += gain;
    G.legacy.earned += gain;
    unlockAchievement('prestige1');

    const keep = {
        prestigeLevel: G.prestigeLevel, achievements: { ...G.achievements }, stats: { ...G.stats },
        legacy: G.legacy, auto: G.auto
    };
    resetGameState();
    Object.assign(G, keep);
    applyLegacyStart();

    hooks.resetUI();
    log(`Prestiged! +${gain} Legacy points`, "good");
    hooks.notify('⭐ A new beginning', `You earned ${gain} Legacy points. Spend them in the Legacy tab.`, 'positive', 6000);
    hooks.update();
    saveGame();
}

// Starting bonuses from legacy upgrades, applied at the start of every run
function applyLegacyStart() {
    invalidate();
    const settlers = 5 * legacyLevel('settlers');
    G.pop.total += settlers;
    G.pop.idle += settlers;
    if (legacyLevel('knowledge') > 0) {
        ['stoneTools', 'mining', 'construction'].forEach(t => { G.tech[t].researched = true; });
    }
    invalidate();
    recalcCaps();
    if (settlers) G.res.food.cur = G.res.food.max;
}

export function legacyCost(id) {
    return LEGACY_UPGRADES[id].cost(legacyLevel(id));
}

export function buyLegacy(id) {
    const u = LEGACY_UPGRADES[id];
    if (!u || legacyLevel(id) >= u.max) return false;
    const cost = legacyCost(id);
    if (G.legacy.points < cost) return false;
    G.legacy.points -= cost;
    G.legacy.upgrades[id] = legacyLevel(id) + 1;
    invalidate();
    recalcCaps();
    hooks.sound('research');
    hooks.update();
    return true;
}

export function resetGameState() {
    G.era = 0;
    G.starvationAccumulator = 0;
    G.questIndex = 0;
    G.buffs = [];
    G.history = [];
    lastSample = -Infinity;
    // An unanswered event belongs to the old run
    if (pendingChoice) { pendingChoice = null; hooks.choiceClosed(); }

    for(let r in G.res) {
        G.res[r].cur = 0;
        G.res[r].unlocked = false;
    }

    for(let job in G.pop) G.pop[job] = 0;
    for(let b in G.bld) G.bld[b].count = 0;
    for(let t in G.tech) G.tech[t].researched = false;
    for(let k in rates) rates[k] = 0;
    for(let k in jobEff) delete jobEff[k];
    for(let k in jobLimit) delete jobLimit[k];

    invalidate();
    getUnlocked();
    recalcCaps();
}

// Deletes the save and stops autosaving (used by the Reset button)
export function wipeSave() {
    savingDisabled = true;
    localStorage.removeItem(SAVE_KEY);
}

// ===== ACHIEVEMENTS =====
export function unlockAchievement(key) {
    if (!ACHIEVEMENTS[key] || G.achievements[key]) return;
    G.achievements[key] = true;
    G.stats.achievementsUnlocked = Object.keys(ACHIEVEMENTS).filter(k => G.achievements[k]).length;
    hooks.achievement(key);
}

const techCount = () => Object.values(G.tech).filter(t => t.researched).length;
const buildingCount = () => Object.values(G.bld).reduce((s, b) => s + b.count, 0);
const ACHIEVEMENT_CHECKS = {
    pop10: () => G.pop.total >= 10,
    pop50: () => G.pop.total >= 50,
    pop100: () => G.pop.total >= 100,
    era1: () => G.era >= 1,
    era2: () => G.era >= 2,
    era3: () => G.era >= 3,
    era4: () => G.era >= 4,
    era5: () => G.era >= 5,
    pyramid: () => G.bld.pyramid.count > 0,
    parthenon: () => G.bld.parthenon.count > 0,
    grandcathedral: () => G.bld.grandcathedral.count > 0,
    globetheatre: () => G.bld.globetheatre.count > 0,
    eiffeltower: () => G.bld.eiffeltower.count > 0,
    spaceelevator: () => G.bld.spaceelevator.count > 0,
    tech10: () => G.stats.techResearched >= 10,
    tech20: () => G.stats.techResearched >= 20,
    buildings50: () => G.stats.buildingsConstructed >= 50,
    buildings100: () => G.stats.buildingsConstructed >= 100,
    gold100: () => G.res.gold.cur >= 100,
    science1M: () => G.res.science.cur >= 1000000,
    clicks100: () => G.stats.manualClicks >= 100,
    pop500: () => G.pop.total >= 500,
    pop1500: () => G.pop.total >= 1500,
    pop3000: () => G.pop.total >= 3000,
    tech30: () => techCount() >= 30,
    techAll: () => techCount() >= Object.keys(G.tech).length,
    buildings250: () => buildingCount() >= 250,
    buildings400: () => buildingCount() >= 400,
    gold10k: () => G.res.gold.cur >= 10000,
    science5M: () => G.res.science.cur >= 5000000,
    goodLife: () => getSpiceBonus() >= C.SPICE_BONUS_MAX && getInfluenceBonus() >= C.INFLUENCE_BONUS_MAX && getChivalryBonus() >= C.CHIVALRY_BONUS_MAX,
    power10k: () => G.res.power.cur >= 10000,
    antimatter1: () => G.res.antimatter.cur >= 1,
    clicks1000: () => G.stats.manualClicks >= 1000,
    prestige3: () => G.prestigeLevel >= 3,
    legacy500: () => G.legacy.earned >= 500
};

export function checkAchievements() {
    for (let key in ACHIEVEMENT_CHECKS) {
        if (!G.achievements[key] && ACHIEVEMENT_CHECKS[key]()) unlockAchievement(key);
    }
}

// ===== SAVE / LOAD =====
function buildSaveData() {
    const saveData = {
        version: '3.0', era: G.era, prestigeLevel: G.prestigeLevel,
        res: {}, pop: G.pop, bld: {}, tech: {}, stats: G.stats,
        achievements: G.achievements, legacy: G.legacy, questIndex: G.questIndex,
        buffs: G.buffs, auto: G.auto, history: G.history, lastSaveTime: Date.now()
    };
    for(let k in G.res) saveData.res[k] = { cur: G.res[k].cur, unlocked: G.res[k].unlocked };
    for(let k in G.bld) saveData.bld[k] = { count: G.bld[k].count };
    for(let k in G.tech) saveData.tech[k] = { researched: G.tech[k].researched };
    return saveData;
}

export function saveGame() {
    if (savingDisabled) return;
    try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(buildSaveData()));
    } catch(e) { console.error("Save failed:", e); }
}

// Save as a text code the player can copy to another device
export function exportSave() {
    const json = JSON.stringify(buildSaveData());
    return btoa(unescape(encodeURIComponent(json)));
}

// Returns true if the code was valid; the page should reload afterwards
export function importSave(code) {
    try {
        const json = decodeURIComponent(escape(atob(code.trim())));
        const data = JSON.parse(json);
        if (!data || typeof data !== 'object' || !data.res || !data.pop) return false;
        savingDisabled = true; // don't let the autosave overwrite it before reload
        localStorage.setItem(SAVE_KEY, json);
        return true;
    } catch (e) {
        return false;
    }
}

// Saves can come from a code someone else made, so every value is checked: numbers must be
// numbers, names must be ones the game knows. Nothing from a save ever reaches the page as HTML.
const num = (v, min = 0, max = Number.MAX_VALUE) => (typeof v === 'number' && isFinite(v)) ? Math.min(max, Math.max(min, v)) : min;
const int = (v, min, max) => Math.floor(num(v, min, max));
const BUFF_NAMES = ['Golden Age', 'Festival', 'Strike', 'Blackout'];

export function loadGame() {
    const save = localStorage.getItem(SAVE_KEY);
    if(!save) return;
    try {
        const data = JSON.parse(save);
        if(!data || typeof data !== 'object') throw new Error("Invalid save data");

        G.era = int(data.era, 0, ERA_NAMES.length - 1);
        G.prestigeLevel = int(data.prestigeLevel);

        if(data.res) {
            for(let key in G.res) {
                if(data.res[key]) {
                    G.res[key].cur = num(data.res[key].cur);
                    G.res[key].unlocked = data.res[key].unlocked === true;
                }
            }
        }

        if(data.pop) {
            let safeTotal = 0;
            for(let job in G.pop) {
                if(job !== 'total' && job !== 'idle') {
                    G.pop[job] = int(data.pop[job]);
                    safeTotal += G.pop[job];
                }
            }
            G.pop.idle = int(data.pop.idle);
            safeTotal += G.pop.idle;
            G.pop.total = safeTotal;
        }

        if(data.bld) { for(let key in G.bld) if(data.bld[key]) G.bld[key].count = int(data.bld[key].count, 0, isWonder(key) ? 1 : 2000); }
        if(data.tech) { for(let key in G.tech) if(data.tech[key]) G.tech[key].researched = data.tech[key].researched === true; }
        if(data.stats) for (const k in G.stats) G.stats[k] = num(data.stats[k]);
        if(data.achievements) for (const k in ACHIEVEMENTS) G.achievements[k] = data.achievements[k] === true;
        G.stats.achievementsUnlocked = Object.keys(ACHIEVEMENTS).filter(k => G.achievements[k]).length;

        G.legacy = { points: num(data.legacy?.points), earned: num(data.legacy?.earned), upgrades: {} };
        for (const id in LEGACY_UPGRADES) {
            const lvl = int(data.legacy?.upgrades?.[id], 0, LEGACY_UPGRADES[id].max);
            if (lvl > 0) G.legacy.upgrades[id] = lvl;
        }
        G.questIndex = int(data.questIndex, 0, QUESTS.length);
        G.buffs = (Array.isArray(data.buffs) ? data.buffs : [])
            .filter(b => b && BUFF_NAMES.includes(b.name))
            .map(b => ({ name: b.name, mult: num(b.mult, 0.1, 2), until: num(b.until, 0, G.stats.timePlayed + 300) }));
        G.auto = { recruit: data.auto?.recruit === true, assign: Object.hasOwn(C.PROD, data.auto?.assign || '') ? data.auto.assign : '' };
        G.history = (Array.isArray(data.history) ? data.history : []).filter(p => p && typeof p === 'object')
            .slice(-HISTORY_MAX).map(p => ({ t: num(p.t), pop: num(p.pop), science: num(p.science) }));
        if (G.history.length) lastSample = G.history[G.history.length - 1].t;

        // Unlocks, bonuses and storage limits must be right before offline progress
        invalidate();
        getUnlocked();
        recalcCaps();
        // Saves from older versions can hold more than today's storage allows
        for (const r in G.res) G.res[r].cur = Math.min(G.res[r].cur, G.res[r].max);

        if(typeof data.lastSaveTime === 'number') {
            const away = (Date.now() - data.lastSaveTime) / 1000;
            if (away > 60) {
                const result = simulate(Math.min(away, C.OFFLINE_MAX));
                showAwaySummary(result);
            }
        }
        lastTickTime = Date.now();
        hooks.update();
    } catch(e) {
        console.error("Load failed:", e);
        // Keep a copy instead of throwing the player's progress away
        localStorage.setItem(SAVE_KEY + '_backup', save);
        log("Your save couldn't be loaded. A backup copy was kept.", "bad");
    }
}
