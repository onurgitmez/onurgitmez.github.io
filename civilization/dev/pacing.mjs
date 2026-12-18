// Pacing simulator: a bot plays the real game engine (no browser) and reports
// how long each era takes. Use it after changing costs or production rates.
//
//   node dev/pacing.mjs            # one run
//   node dev/pacing.mjs --legacy   # run with a typical set of Legacy upgrades
//   node dev/pacing.mjs --casual   # a player who only checks in every 2 minutes
//   node dev/pacing.mjs --timeline # print each tech and goal as it happens
//
// The bot is a decent, not perfect, player: it balances workers toward what it
// needs next, buys storage when a cost won't fit, and builds homes when full.
// Real players who also click and react to events will be a bit faster.
import { G } from '../js/state.js';
import * as E from '../js/engine.js';
import { C, WONDERS, ERA_NAMES } from '../js/config.js';

const DT = 2;                    // simulated seconds per step
const DECIDE_EVERY = process.argv.includes("--casual") ? 120 : 10; // seconds between bot decisions
const MAX_HOURS = 200;
const POP_BUILDINGS = ['hut', 'house', 'colosseum', 'castle', 'skyscraper', 'cryochamber'];

const withLegacy = process.argv.includes('--legacy');

E.resetGameState();
if (withLegacy) {
    G.legacy.upgrades = { settlers: 1, knowledge: 1, efficiency: 3, storage: 2, builders: 1 };
    G.prestigeLevel = 2;
    E.invalidate();
    G.pop.total = G.pop.idle = 5;
    ['stoneTools', 'mining', 'construction'].forEach(t => { G.tech[t].researched = true; });
    E.invalidate();
    E.recalcCaps();
}

// Which buildings raise which storage limits (measured, so it can't drift from the engine)
const STORAGE_FOR = {};
for (const b in G.bld) {
    if (b in WONDERS) continue;
    const before = Object.fromEntries(Object.keys(G.res).map(r => [r, G.res[r].max]));
    G.bld[b].count++; E.recalcCaps();
    for (const r in G.res) if (G.res[r].max > before[r]) (STORAGE_FOR[r] ||= []).push(b);
    G.bld[b].count--; E.recalcCaps();
}

const unlockedJobs = () => Object.keys(C.PROD).filter(j => E.isUnlocked('job-' + j));
const perWorker = (job, r) => {
    const v = C.PROD[job][r] || 0;
    return v > 0 ? v * E.getOutputMult(job, r) : v;
};

// Best job for making resource r (most output per worker)
function producerOf(r) {
    let best = null, bestRate = 0;
    for (const j of unlockedJobs()) {
        if (j === 'geneticist') continue;
        const rate = perWorker(j, r);
        if (rate > bestRate) { best = j; bestRate = rate; }
    }
    return best;
}

// Cheapest building (by worst cost/storage ratio) in a list. Buildings whose cost
// doesn't fit storage yet are allowed: the bot will plan storage for them too.
function pickBuilding(list) {
    let best = null, bestScore = Infinity;
    for (const b of list) {
        if (!E.isUnlocked('build-' + b)) continue;
        const c = E.getCost(b);
        let score = 0;
        for (const r in c) score = Math.max(score, c[r] / Math.max(1, G.res[r].max));
        if (score < bestScore) { best = b; bestScore = score; }
    }
    return best;
}

// Targets for storage needed by `target`, recursively (storage for the storage...)
function storageTargets(target, depth = 0, seen = new Set()) {
    const out = [];
    if (depth > 4) return out;
    for (const r in target.cost) {
        if (target.cost[r] <= G.res[r].max || seen.has(r)) continue;
        seen.add(r);
        const store = pickBuilding(STORAGE_FOR[r] || []);
        if (!store) continue;
        const t = { name: `${store} (for ${r})`, cost: E.getCost(store), build: store, storage: true };
        out.push(...storageTargets(t, depth + 1, seen), t);
    }
    return out;
}

let currentGoal = '';

// What the bot is saving for right now: a list of cost objects
function chooseTargets() {
    const targets = [];
    const wonder = Object.keys(WONDERS).find(w => WONDERS[w].era === G.era && G.bld[w].count === 0);
    const wtech = wonder && WONDERS[wonder].tech;

    // 1. Next tech: the wonder's tech if unlocked, else the cheapest open tech
    const open = Object.keys(G.tech).filter(t => !G.tech[t].researched && E.isUnlocked('tech-' + t))
        .sort((a, b) => G.tech[a].cost - G.tech[b].cost);
    const nextTech = open[0];
    if (nextTech) targets.push({ name: 'tech ' + nextTech, cost: { science: G.tech[nextTech].cost } });

    // 2. The wonder, once its tech is done
    if (wonder && G.tech[wtech].researched) targets.push({ name: wonder, cost: E.getCost(wonder), build: wonder });

    // 3. Homes when nearly full
    if (G.pop.total >= E.getMaxPop() - 1) {
        const home = pickBuilding(POP_BUILDINGS);
        if (home) targets.push({ name: home, cost: E.getCost(home), build: home });
    }

    // 4. Storage for anything that won't fit (and for that storage's own cost)
    const extra = [];
    const seen = new Set();
    for (const t of targets) extra.push(...storageTargets(t, 0, seen));
    const all = [...extra, ...targets];
    currentGoal = all.map(t => t.name).join(' | ');
    return all;
}

function rebalanceJobs(targets) {
    const jobs = unlockedJobs();
    // Everyone back to idle, then hand out jobs again
    for (const j of jobs) { G.pop.idle += G.pop[j]; G.pop[j] = 0; }
    for (const j in C.PROD) if (!jobs.includes(j) && G.pop[j]) { G.pop.idle += G.pop[j]; G.pop[j] = 0; }

    // Deficits for what we're saving toward (only what fits in storage)
    const need = {};
    for (const t of targets) for (const r in t.cost) {
        const d = Math.min(t.cost[r], G.res[r].max) - G.res[r].cur;
        if (d > 0) need[r] = (need[r] || 0) + d;
    }
    // Spare workers research, unless science storage is already full
    if (!need.science && G.res.science.cur < G.res.science.max) need.science = Math.max(1, G.res.science.max * 0.2);

    // Push demand down production chains (lumber needs wood, etc.)
    for (let pass = 0; pass < 3; pass++) {
        for (const r of Object.keys(need)) {
            const j = producerOf(r);
            if (!j) continue;
            const out = perWorker(j, r);
            for (const input in C.PROD[j]) {
                if (C.PROD[j][input] < 0) {
                    const ratio = -C.PROD[j][input] / out;
                    need[input] = Math.max(need[input] || 0, need[r] * ratio);
                }
            }
        }
    }

    // Workers per resource ∝ deficit / output-per-worker (so they finish together)
    const shares = {};
    let total = 0;
    for (const r in need) {
        const j = producerOf(r);
        if (!j || r === 'food') continue;
        const s = need[r] / perWorker(j, r);
        shares[j] = (shares[j] || 0) + s;
        total += s;
    }

    // Food first: cover eating + food-consuming jobs, with a margin
    const farmer = producerOf('food') || 'farmer';
    const foodPer = perWorker(farmer, 'food');
    const pop = G.pop.total;
    // Enough farmers that food grows ~15% faster than everyone eats it (+1 if saving food)
    const farmers = Math.min(pop, Math.ceil((pop * C.POP_EAT * 1.15) / foodPer) + (need.food ? 1 : 0));
    G.pop[farmer] += farmers;
    G.pop.idle -= farmers;

    const rest = G.pop.idle;
    const entries = Object.entries(shares);
    let given = 0;
    entries.forEach(([j, s]) => {
        // Every needed job gets at least one worker
        const n = Math.min(rest - given, Math.max(1, Math.floor(rest * s / total)));
        G.pop[j] += n; given += n;
    });
    G.pop.idle -= given;
    // Leftovers to the biggest share
    if (entries.length && G.pop.idle > 0) {
        const top = entries.sort((a, b) => b[1] - a[1])[0][0];
        G.pop[top] += G.pop.idle; G.pop.idle = 0;
    }
    if (G.pop.idle > 0) { G.pop[farmer] += G.pop.idle; G.pop.idle = 0; }
}

function decide() {
    // Recruit while food allows
    while (G.res.food.cur >= C.COST_VILLAGER + 5 && G.pop.total < E.getMaxPop()) E.recruitVillager(true);

    // Research everything affordable, cheapest first
    const open = Object.keys(G.tech).filter(t => !G.tech[t].researched && E.isUnlocked('tech-' + t))
        .sort((a, b) => G.tech[a].cost - G.tech[b].cost);
    for (const t of open) E.purchaseTech(t);

    const targets = chooseTargets();
    for (const t of targets) if (t.build) E.buildN(t.build, 1);

    // Cheap upgrades: buy storage/homes that cost under 15% of what we hold
    for (const b in G.bld) {
        if (b in WONDERS || !E.isUnlocked('build-' + b)) continue;
        const c = E.getCost(b);
        if (Object.keys(c).every(r => c[r] <= G.res[r].cur * 0.15)) E.buildN(b, 1);
    }

    rebalanceJobs(chooseTargets());
}

// ===== RUN =====
const eraTimes = [];
let eraStart = 0;
let lastEra = 0;
let t = 0;
let nextDecision = 0;
let lastReport = 0;
const start = Date.now();
const timeline = process.argv.includes('--timeline');
const seenTech = new Set();
let lastGoal = '';

while (t < MAX_HOURS * 3600) {
    if (t >= nextDecision) { decide(); nextDecision = t + DECIDE_EVERY; }
    // A real player clicks Gather at the start: 3 clicks a second until 5 villagers
    if (G.pop.total < 5) for (let i = 0; i < 3 * DT; i++) E.manualGather();
    E.advance(DT);
    t += DT;
    if (G.era !== lastEra) {
        eraTimes.push({ era: lastEra, seconds: t - eraStart, pop: G.pop.total });
        eraStart = t;
        lastEra = G.era;
    }
    if (timeline) {
        for (const k in G.tech) if (G.tech[k].researched && !seenTech.has(k)) { seenTech.add(k); console.log(`  ${(t / 3600).toFixed(2)}h  era ${G.era}  researched ${k}`); }
        const goal = currentGoal.split(' | ')[0];
        if (goal !== lastGoal) { lastGoal = goal; console.log(`  ${(t / 3600).toFixed(2)}h  era ${G.era}  now saving for: ${currentGoal}`); }
    }
    if (G.bld.spaceelevator.count > 0) {
        eraTimes.push({ era: 5, seconds: t - eraStart, pop: G.pop.total });
        break;
    }
    if (t - lastReport >= 3600 * 5) {
        lastReport = t;
        console.log(`  … ${(t / 3600).toFixed(0)}h  era ${G.era}  pop ${G.pop.total}/${E.getMaxPop()}  sci ${Math.round(G.res.science.cur)}/${G.res.science.max}  goal: ${currentGoal}`);
    }
}

const fmt = (s) => s >= 3600 ? `${(s / 3600).toFixed(1)}h` : `${Math.round(s / 60)}m`;
console.log(`\nPacing ${withLegacy ? '(with Legacy upgrades)' : '(fresh start)'}  [simulated in ${((Date.now() - start) / 1000).toFixed(1)}s]`);
for (const e of eraTimes) console.log(`  Era ${e.era} ${ERA_NAMES[e.era].padEnd(12)} ${fmt(e.seconds).padStart(7)}   pop at end ${e.pop}`);
const finished = G.bld.spaceelevator.count > 0;
console.log(`  ${finished ? 'Victory' : 'Did not finish'} after ${fmt(t)}${finished ? '' : ` (stuck in era ${G.era}, goal: ${currentGoal})`}`);
console.log(`  Quests done: ${G.questIndex}/24, techs: ${Object.values(G.tech).filter(x => x.researched).length}/44, buildings: ${Object.values(G.bld).reduce((s, b) => s + b.count, 0)}`);
if (process.argv.includes('--debug')) {
    console.log('res', Object.fromEntries(Object.entries(G.res).filter(([, v]) => v.unlocked).map(([k, v]) => [k, `${Math.round(v.cur)}/${v.max} (${(E.rates[k] || 0).toFixed(2)}/s)`])));
    console.log('jobs', Object.fromEntries(Object.entries(G.pop).filter(([, v]) => v > 0)));
    console.log('library cost', E.getCost('library'), 'bld', Object.fromEntries(Object.entries(G.bld).filter(([, v]) => v.count > 0).map(([k, v]) => [k, v.count])));
}
