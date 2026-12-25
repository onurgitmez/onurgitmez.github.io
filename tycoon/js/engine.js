// Game engine: every rule lives here. It never touches the page; it calls `hooks`,
// which ui.js / main.js fill in. That keeps it runnable headless (dev/pacing.mjs).
import { G, resetAll, resetRun } from './state.js';
import * as C from './config.js';
import { fmt, fmtTime } from './utils.js';

const {
    BUSINESSES, SECTORS, MANAGERS, RARITY, TRAITS, BOARDROOM, EVENTS, ACHIEVEMENTS,
    MILESTONES, MILESTONE_MULT, UPGRADES, SECTOR_BONUS, HQ
} = C;

const SAVE_KEY = 'empireV1';
export const MANAGER_BY_ID = Object.fromEntries(MANAGERS.map(m => [m.id, m]));

export const hooks = {
    update() {},
    notify(title, desc, kind, ms) {},   // toast
    choice(pending) {},                 // an event is waiting for an answer
    choiceClosed() {},
    bubble(on) {},                      // opportunity bubble appeared / went away
    sound(name) {}
};

let pendingChoice = null;
let secAcc = 0;

export const lvl = (id) => G.boardroom[id] || 0;

// ===== MODIFIER CACHE =====
// Everything that depends on buildings, managers, shares... is computed once and reused
// until something changes (call dirty()). Buffs are applied afterwards because they expire.
let cache = null;
export function dirty() { cache = null; }

// Product of one effect (income, managers) over the World HQ phases built so far
const hqMult = (key) => HQ.slice(0, G.hq).reduce((m, x) => m * (x[key] || 1), 1);
export const activeContractMax = () => C.CONTRACT_MAX_ACTIVE + HQ.slice(0, G.hq).reduce((n, x) => n + (x.contracts || 0), 0);

const milestoneMult = (n) => MILESTONES.reduce((m, t) => (n >= t ? m * MILESTONE_MULT : m), 1);
const upgradeMult = (i) => { let m = 1; for (let j = 0; j < G.upg[i]; j++) m *= UPGRADES[j].mult; return m; };

export const slotCount = () => 1 + lvl('suite');

// How strongly manager `mid` works in sector index `s`
export function managerPower(mid, s) {
    const def = MANAGER_BY_ID[mid], r = G.roster[mid];
    if (!def || !r) return null;
    const match = def.sector === s ? 1 : C.OFF_SECTOR_EFFECT;
    const power = RARITY[def.rarity].power * (1 + 0.15 * (r.stars - 1)) * hqMult('managers');
    return {
        def, r, match, power,
        income: C.MANAGER_INCOME_PER_LEVEL * r.level * power * match,   // added to the sector multiplier
        trait: power * match * (0.6 + 0.04 * r.level)                  // strength of the trait
    };
}

export function sectorMin(s) {
    let m = Infinity;
    BUSINESSES.forEach(b => { if (b.sector === s) m = Math.min(m, G.biz[b.id]); });
    return m;
}
export function sectorTier(s) {
    const m = sectorMin(s);
    return SECTOR_BONUS.filter(t => m >= t.at).length;
}

// Income multiplier from Shares: +2% each up to SHARE_FULL, then slower
export function shareMult(total = G.sharesTotal) {
    const x = total <= C.SHARE_FULL ? total : C.SHARE_FULL * Math.pow(total / C.SHARE_FULL, C.SHARE_POWER);
    return 1 + C.SHARE_BONUS * x;
}

function build() {
    const c = { sectorMult: [], frugal: [], sectorInc: [], bizInc: [], unitInc: [], networker: 0, hustler: 0, banker: 0 };
    SECTORS.forEach((sec, s) => {
        let bonus = 1;
        for (let t = 0; t < sectorTier(s); t++) bonus *= SECTOR_BONUS[t].mult;
        let mgr = 0, frugal = 0;
        for (let k = 0; k < slotCount(); k++) {
            const mp = managerPower(G.slots[sec.id][k], s);
            if (!mp) continue;
            mgr += mp.income;
            const trait = mp.def.trait;
            if (trait === 'frugal') frugal += 0.05 * mp.trait;
            else if (trait === 'networker') c.networker += 0.10 * mp.trait;
            else if (trait === 'hustler') c.hustler += 0.12 * mp.trait;
            else if (trait === 'banker') c.banker += 0.04 * mp.trait;
        }
        c.sectorMult[s] = bonus * (1 + mgr);
        c.frugal[s] = Math.min(0.5, frugal);
        c.sectorInc[s] = 0;
    });
    BUSINESSES.forEach(b => {
        const own = milestoneMult(G.biz[b.id]) * upgradeMult(b.id);
        c.unitInc[b.id] = b.baseIncome * own * c.sectorMult[b.sector];
        c.bizInc[b.id] = c.unitInc[b.id] * G.biz[b.id];
        c.sectorInc[b.sector] += c.bizInc[b.id];
    });
    const ach = Object.values(G.achievements).filter(Boolean).length;
    c.global = shareMult() * (1 + 0.1 * lvl('efficiency')) * (1 + 0.1 * lvl('fund')) * hqMult('income')
        * (1 + C.ACH_BONUS * ach) * (1 + c.banker);
    c.costMult = Math.max(0.4, 1 - 0.03 * lvl('frugal'));
    return c;
}
const mods = () => cache || (cache = build());

const buffMult = (sector) => G.buffs.reduce((m, b) => (b.sector === sector ? m * b.mult : m), 1);

// $ per second. withBuffs=false gives the steady rate (used for rewards and costs)
export function income(withBuffs = true) {
    const m = mods();
    let total = 0;
    SECTORS.forEach((_, s) => { total += m.sectorInc[s] * (withBuffs ? buffMult(s) : 1); });
    return total * m.global * (withBuffs ? buffMult(null) : 1);
}
export const sectorIncome = (s) => mods().sectorInc[s] * mods().global * buffMult(s) * buffMult(null);
export const bizIncome = (i) => mods().bizInc[i] * mods().global * buffMult(BUSINESSES[i].sector) * buffMult(null);
// What one more unit of business i would add per second (steady rate)
export function unitIncome(i) {
    const own = milestoneMult(G.biz[i] + 1) * upgradeMult(i);
    return BUSINESSES[i].baseIncome * own * mods().sectorMult[BUSINESSES[i].sector] * mods().global;
}
export const globalMult = () => mods().global;
export const traitTotals = () => ({ networker: mods().networker, hustler: mods().hustler, banker: mods().banker });
export const sectorFrugal = (s) => mods().frugal[s];
export const sectorMultiplier = (s) => mods().sectorMult[s];

// ===== BUYING =====
export const isUnlocked = (i) => i === 0 || G.biz[i - 1] > 0 || G.biz[i] > 0;

export function unitCost(i, n = G.biz[i]) {
    const b = BUSINESSES[i];
    return b.baseCost * Math.pow(b.growth, n) * mods().costMult * (1 - mods().frugal[b.sector]);
}
export function bulkCost(i, k) {
    const g = BUSINESSES[i].growth;
    return unitCost(i) * (Math.pow(g, k) - 1) / (g - 1);
}
export function maxAffordable(i, cash = G.cash) {
    const u = unitCost(i), g = BUSINESSES[i].growth;
    if (!(cash >= u)) return 0;
    let k = Math.floor(Math.log(1 + cash * (g - 1) / u) / Math.log(g));
    while (k > 0 && bulkCost(i, k) > cash) k--;
    return Math.max(0, k);
}
export function toNextMilestone(i) {
    const t = MILESTONES.find(x => x > G.biz[i]);
    return t ? t - G.biz[i] : 0;
}
// How many a buy button for `mode` (1, 10, 100, 'max', 'next') would buy right now (wanted amount, affordable or not)
export function wantedAmount(i, mode) {
    if (mode === 'max') return Math.max(1, maxAffordable(i));
    if (mode === 'next') return toNextMilestone(i) || 1;
    return mode;
}

export function buy(i, mode = G.settings.buy) {
    if (!isUnlocked(i)) return 0;
    let n = wantedAmount(i, mode);
    if (mode === 'max' || mode === 'next') n = Math.min(n, maxAffordable(i));
    if (n < 1) return 0;
    const cost = bulkCost(i, n);
    if (G.cash < cost) return 0;
    G.cash -= cost;
    G.biz[i] += n;
    G.stats.purchases++;
    dirty();
    afterChange();
    hooks.sound('buy');
    return n;
}

// Next upgrade for business i: { j, at, mult, cost, ready } or null when all bought
export function nextUpgrade(i) {
    const j = G.upg[i];
    if (j >= UPGRADES.length) return null;
    const u = UPGRADES[j], b = BUSINESSES[i];
    return { j, at: u.at, mult: u.mult, cost: b.baseCost * Math.pow(b.growth, u.at) * u.costMult, ready: G.biz[i] >= u.at };
}
export function buyUpgrade(i) {
    const u = nextUpgrade(i);
    if (!u || !u.ready || G.cash < u.cost) return false;
    G.cash -= u.cost;
    G.upg[i]++;
    G.stats.upgradesBought++;
    dirty();
    afterChange();
    hooks.sound('upgrade');
    return true;
}
export function buyAllUpgrades() {
    let n = 0;
    for (let guard = 0; guard < 200; guard++) {
        const cand = BUSINESSES.map(b => ({ i: b.id, u: nextUpgrade(b.id) }))
            .filter(x => x.u && x.u.ready && G.cash >= x.u.cost)
            .sort((a, b) => a.u.cost - b.u.cost)[0];
        if (!cand) break;
        buyUpgrade(cand.i);
        n++;
    }
    return n;
}
export function affordableUpgrades() {
    return BUSINESSES.filter(b => { const u = nextUpgrade(b.id); return u && u.ready && G.cash >= u.cost; }).length;
}

function afterChange() {
    checkSectorBonuses();
    hooks.update();
}

function checkSectorBonuses() {
    SECTORS.forEach((sec, s) => {
        const t = sectorTier(s);
        while (G.sectorAwards[s] < t) {
            const bonus = SECTOR_BONUS[G.sectorAwards[s]];
            G.sectorAwards[s]++;
            addClout(bonus.clout);
            hooks.sound('milestone');
            hooks.notify(`${sec.icon} ${sec.name} bonus ×${bonus.mult}`, `You own ${bonus.at}+ of every ${sec.name} business. +${bonus.clout} Clout.`, 'positive', 5000);
        }
    });
}

// The click: a small slice of your income (at least $1), so it matters most at the start
export const hustleValue = () => Math.max(1, income(false) * C.HUSTLE_SECONDS);
let lastHustle = -1;
export function hustle() {
    const now = Date.now() / 1000;
    const x = now - lastHustle >= C.HUSTLE_MIN_GAP ? hustleValue() : 1;
    if (x > 1) lastHustle = now;
    addCash(x);
    G.stats.hustles = (G.stats.hustles || 0) + 1;
    hooks.sound('click');
    return x;
}

export function addCash(x) {
    G.cash = Math.max(0, G.cash + x);
    if (x > 0) { G.earnedRun += x; G.earnedAll += x; }
}
export function addClout(x) { G.clout += x; }

// ===== MANAGERS =====
export const recruitCost = () => Math.floor(
    Math.max(C.RECRUIT_MIN_COST, income(false) * 60 * C.RECRUIT_MINUTES_OF_INCOME) * (1 - 0.15 * lvl('headhunter'))
);

function rollRarity() {
    G.pity++;
    const keys = Object.keys(RARITY);
    const forced = G.pity >= C.PITY_EVERY;
    const pool = forced ? keys.filter(k => k !== 'common') : keys;
    let roll = Math.random() * pool.reduce((s, k) => s + RARITY[k].weight, 0);
    let pick = pool[pool.length - 1];
    for (const k of pool) { roll -= RARITY[k].weight; if (roll < 0) { pick = k; break; } }
    if (pick !== 'common') G.pity = 0;
    return pick;
}

// Hire a random manager. Duplicates add a star (max 5), then pay out Clout instead.
export function recruit(free = false) {
    const cost = recruitCost();
    if (!free) {
        if (G.cash < cost) return null;
        G.cash -= cost;
    }
    G.recruits++;
    const rarity = rollRarity();
    const pool = MANAGERS.filter(m => m.rarity === rarity);
    const def = pool[Math.floor(Math.random() * pool.length)];
    let result = { def, isNew: false, star: false, clout: 0 };
    const have = G.roster[def.id];
    if (!have) {
        G.roster[def.id] = { stars: 1, level: 1 };
        result.isNew = true;
        const row = G.slots[SECTORS[def.sector].id];
        const empty = row.slice(0, slotCount()).indexOf(null);
        if (empty >= 0) row[empty] = def.id;       // put new hires straight to work in their own sector
    } else if (have.stars < C.MANAGER_MAX_STARS) {
        have.stars++;
        result.star = true;
    } else {
        addClout(5);
        result.clout = 5;
    }
    dirty();
    hooks.sound('recruit');
    hooks.update();
    return result;
}

export const levelCost = (mid) => Math.ceil(3 * Math.pow(1.35, G.roster[mid].level - 1));
export function levelUp(mid) {
    const r = G.roster[mid];
    if (!r || r.level >= C.MANAGER_MAX_LEVEL || G.clout < levelCost(mid)) return false;
    G.clout -= levelCost(mid);
    r.level++;
    dirty();
    hooks.sound('upgrade');
    hooks.update();
    return true;
}

// Put manager `mid` in slot k of sector `sid` (mid = null empties it). A manager can only hold one slot.
export function assign(sid, k, mid) {
    if (mid) for (const s of SECTORS) G.slots[s.id] = G.slots[s.id].map(x => (x === mid ? null : x));
    G.slots[sid][k] = mid || null;
    dirty();
    hooks.update();
}

// ===== CONTRACTS =====
const contractSlots = () => C.CONTRACT_BASE_SLOTS + lvl('bureau');
export const contractSlotCount = contractSlots;
const spawnInterval = () => C.CONTRACT_SPAWN_SECONDS * (1 - 0.15 * lvl('bureau'));
const rewardMult = () => 1 + mods().networker;
export const contractRewardMult = rewardMult;

function highestUnlocked() {
    let h = 0;
    BUSINESSES.forEach(b => { if (isUnlocked(b.id)) h = b.id; });
    return h;
}

function makeContract() {
    const inc = income(false);
    if (inc <= 0) return null;
    const id = G.contractSeq++;
    const base = { id, accepted: false, expires: G.time + C.CONTRACT_OFFER_LIFETIME };
    const fullSectors = SECTORS.map((_, s) => s).filter(s => sectorMin(s) >= 1);
    const r = Math.random();
    if (r < 0.3) {
        return { ...base, type: 'rush', minutes: 2, clout: 2 };
    }
    if (r < 0.55 && fullSectors.length) {
        const s = fullSectors[Math.floor(Math.random() * fullSectors.length)];
        const min = sectorMin(s);
        return { ...base, type: 'diversify', sector: s, target: Math.max(10, Math.ceil((min + 6) / 5) * 5), minutes: 3, clout: 3 + s };
    }
    const h = highestUnlocked();
    const i = Math.max(0, h - Math.floor(Math.random() * 3));
    const n = G.biz[i];
    return { ...base, type: 'build', biz: i, target: Math.max(n + 5, Math.ceil(n * 1.25 / 5) * 5), minutes: 0.6, clout: 1 + Math.floor(i / 4) };
}

export function contractProgress(c) {
    if (c.type === 'build') return [G.biz[c.biz], c.target];
    if (c.type === 'diversify') return [sectorMin(c.sector), c.target];
    if (!c.accepted) return [0, income(false) * C.RUSH_TARGET_SECONDS_OF_INCOME];
    return [G.earnedAll - c.start, c.need];
}
export function describeContract(c) {
    if (c.type === 'build') return `Own ${c.target} ${BUSINESSES[c.biz].name}${c.target === 1 ? '' : 's'}`;
    if (c.type === 'diversify') return `Own ${c.target}+ of every ${SECTORS[c.sector].name} business`;
    const need = c.accepted ? c.need : income(false) * C.RUSH_TARGET_SECONDS_OF_INCOME;
    return `Rush: earn $${fmt(need)} in ${C.RUSH_WINDOW / 60} minutes`;
}
export const contractReward = (c) => ({
    cash: income(false) * 60 * c.minutes * rewardMult(),
    clout: Math.max(1, Math.round(c.clout * rewardMult()))
});

export function acceptContract(id) {
    const k = G.contracts.offers.findIndex(c => c.id === id);
    if (k < 0 || G.contracts.active.length >= activeContractMax()) return false;
    const c = G.contracts.offers.splice(k, 1)[0];
    c.accepted = true;
    if (c.type === 'rush') {
        c.start = G.earnedAll;
        c.need = income(false) * C.RUSH_TARGET_SECONDS_OF_INCOME;
        c.endsAt = G.time + C.RUSH_WINDOW;
    }
    G.contracts.active.push(c);
    hooks.sound('click');
    hooks.update();
    return true;
}
export function dropContract(id) {
    G.contracts.offers = G.contracts.offers.filter(c => c.id !== id);
    G.contracts.active = G.contracts.active.filter(c => c.id !== id);
    hooks.update();
}

function tickContracts() {
    const K = G.contracts;
    K.offers = K.offers.filter(c => c.expires > G.time);
    for (const c of [...K.active]) {
        const [cur, target] = contractProgress(c);
        if (cur >= target) {
            const r = contractReward(c);
            addCash(r.cash);
            addClout(r.clout);
            G.stats.contractsDone++;
            K.active = K.active.filter(x => x.id !== c.id);
            hooks.sound('quest');
            hooks.notify('📜 Contract complete', `${describeContract(c)}: +$${fmt(r.cash)}, +${r.clout} Clout`, 'positive', 5000);
        } else if (c.type === 'rush' && G.time > c.endsAt) {
            K.active = K.active.filter(x => x.id !== c.id);
            hooks.notify('⏱️ Rush contract failed', 'You ran out of time.', 'negative');
        }
    }
    if (K.offers.length < contractSlots() && G.time >= G.nextContractAt) {
        const c = makeContract();
        if (c) K.offers.push(c);
        G.nextContractAt = G.time + spawnInterval();
    }
}

// ===== EVENTS =====
export function addBuff(name, mult, seconds, sector = null) {
    G.buffs = G.buffs.filter(b => b.name !== name);
    G.buffs.push({ name, mult, until: G.time + seconds, sector });
}

const eventApi = {
    income: () => income(false),
    fmt,
    addCash: (x) => addCash(x),
    addClout: (x) => addClout(x),
    addBuff,
    galaClout: () => 3 + G.ipoCount,
    sectorShares: () => { const inc = mods().sectorInc, sum = inc.reduce((a, b) => a + b, 0) || 1; return inc.map(x => x / sum); },
    pickSector: () => {
        const earning = SECTORS.map((_, s) => s).filter(s => eventApi.sectorShares()[s] >= 0.05);   // worth talking about
        return earning[Math.floor(Math.random() * earning.length)] || 0;
    },
    randomSectorName: () => SECTORS[G.eventData ? G.eventData.sector : 0].name
};

function tickEvents() {
    if (pendingChoice) {
        if (G.time > pendingChoice.deadline) resolveChoice(pendingChoice.defaultIndex);
        return;
    }
    if (G.time < G.nextEventAt || income(false) <= 0) return;
    G.nextEventAt = G.time + C.EVENT_INTERVAL_MIN + Math.random() * C.EVENT_INTERVAL_SPREAD;
    const pool = EVENTS.filter(x => !x.canFire || x.canFire(G, eventApi));
    const ev = pool[Math.floor(Math.random() * pool.length)];
    if (ev.onShow) ev.onShow(G, eventApi);
    pendingChoice = {
        event: ev,
        desc: ev.desc(G, eventApi),
        deadline: G.time + C.EVENT_TIMEOUT,
        defaultIndex: Math.max(0, ev.choices.findIndex(c => c.def))
    };
    G.stats.events++;
    hooks.sound('event');
    hooks.choice(pendingChoice);
}
export const getPendingChoice = () => pendingChoice;
export function canChoose(index) {
    const c = pendingChoice && pendingChoice.event.choices[index];
    return !!c && (!c.can || c.can(G, eventApi));
}
export function resolveChoice(index) {
    if (!pendingChoice) return;
    if (!canChoose(index)) index = pendingChoice.defaultIndex;
    const ev = pendingChoice.event;
    const outcome = ev.choices[index].effect(G, eventApi);
    hooks.notify(ev.name, outcome || ev.choices[index].label, ev.type === 'good' ? 'positive' : 'negative', 3000);
    pendingChoice = null;
    hooks.choiceClosed();
    hooks.update();
}

// ===== OPPORTUNITY BUBBLE (the active part of the game) =====
export const bubbleVisible = () => G.bubbleUntil > G.time;
export const bubbleSecondsLeft = () => Math.max(0, G.bubbleUntil - G.time);

function scheduleBubble() {
    G.bubbleUntil = 0;
    G.nextBubbleAt = G.time + (C.BUBBLE_MIN + Math.random() * C.BUBBLE_SPREAD) / (1 + mods().hustler);
}
function tickBubble() {
    if (G.bubbleUntil > 0) {
        if (G.time > G.bubbleUntil) { scheduleBubble(); hooks.bubble(false); }
    } else if (G.time >= G.nextBubbleAt && income(false) > 0) {
        G.bubbleUntil = G.time + C.BUBBLE_LIFETIME;
        hooks.bubble(true);
    }
}
export function claimBubble() {
    if (!bubbleVisible()) return null;
    const r = Math.random();
    let text;
    if (r < 0.4) { addBuff('Frenzy', 3, 20); text = 'Frenzy! Income ×3 for 20 seconds'; }
    else if (r < 0.7) { const x = income(false) * 90; addCash(x); text = `Windfall! +$${fmt(x)}`; }
    else if (r < 0.9) { const x = Math.max(1, Math.round(2 * rewardMult())); addClout(x); text = `Connections! +${x} Clout`; }
    else { const res = recruit(true); text = res ? `A free recruit: ${res.def.name}!` : 'A free recruit!'; }
    G.stats.bubbles++;
    scheduleBubble();
    hooks.bubble(false);
    hooks.sound('good');
    hooks.notify('🎁 Opportunity', text, 'positive', 4500);
    hooks.update();
    return text;
}

// ===== IPO (prestige) & BOARDROOM =====
// Shares for a result: in full up to GAIN_FULL, then slower, so the late game stays a game
export const softShares = (raw) => (raw <= C.GAIN_FULL ? raw : C.GAIN_FULL + C.GAIN_STEP * Math.log10(raw / C.GAIN_FULL));
export const ipoGain = () => Math.floor(softShares(Math.sqrt(G.earnedRun / C.IPO_BASE)) * G.stake + 1e-9);
export const canIPO = () => ipoGain() >= 1;
export function nextIpoShareAt() {   // earnings needed for one more Share than now
    const want = (ipoGain() + 1) / G.stake;
    const raw = want <= C.GAIN_FULL ? want : C.GAIN_FULL * Math.pow(10, (want - C.GAIN_FULL) / C.GAIN_STEP);
    return raw * raw * C.IPO_BASE;
}

export function doIPO() {
    const gain = ipoGain();
    if (gain < 1) return false;
    G.shares += gain;
    G.sharesTotal += gain;
    G.ipoCount++;
    addClout(3 + G.ipoCount);
    resetRun();
    G.cash = Math.max(15, C.SEED_CASH[lvl('seed')]);
    G.nextContractAt = G.time + 20;
    pendingChoice = null;
    scheduleBubble();
    dirty();
    checkAchievements();
    hooks.choiceClosed();
    hooks.bubble(false);
    hooks.sound('ipo');
    hooks.notify('📣 IPO complete', `+${gain} Shares, +${3 + G.ipoCount} Clout`, 'positive', 6000);
    save();
    hooks.update();
    return true;
}

export const boardroomCost = (id) => BOARDROOM[id].cost(lvl(id));
export function buyBoardroom(id) {
    const b = BOARDROOM[id];
    if (!b || lvl(id) >= b.max || G.shares < b.cost(lvl(id))) return false;
    G.shares -= b.cost(lvl(id));
    G.boardroom[id] = lvl(id) + 1;
    dirty();
    hooks.sound('upgrade');
    hooks.update();
    return true;
}

// ===== WORLD HQ (the final goal) =====
export const nextHQ = () => HQ[G.hq] || null;
export function buildHQ() {
    const x = nextHQ();
    if (!x || G.shares < x.cost) return false;
    G.shares -= x.cost;
    G.hq++;
    if (G.hq === HQ.length) G.wonAt = G.time;
    dirty();
    checkAchievements();
    hooks.sound('ipo');
    if (G.hq < HQ.length) hooks.notify(`${x.icon} ${x.name} is built`, x.desc, 'positive', 6000);
    save();
    hooks.update();
    return true;
}

// ===== AUTOPILOT =====
function autopilot() {
    if (lvl('autopilot') < 1 || !G.settings.autopilot) return;
    for (let guard = 0; guard < 30; guard++) {
        let best = -1, bestScore = Infinity;
        for (const b of BUSINESSES) {
            if (!isUnlocked(b.id)) continue;
            const c = unitCost(b.id);
            if (c > G.cash) continue;
            const score = c / Math.max(1e-9, unitIncome(b.id));
            if (score < bestScore) { bestScore = score; best = b.id; }
        }
        if (best < 0) break;
        const bought = buy(best, 1);
        if (!bought) break;
    }
    if (lvl('autopilot') >= 2) buyAllUpgrades();
}

// ===== ACHIEVEMENTS =====
const CHECKS = {
    first: () => G.stats.purchases > 0,
    cash1m: () => G.earnedAll >= 1e6,
    cash1b: () => G.earnedAll >= 1e9,
    cash1t: () => G.earnedAll >= 1e12,
    cash1qa: () => G.earnedAll >= 1e15,
    cash1sx: () => G.earnedAll >= 1e21,
    own100: () => G.biz.some(n => n >= 100),
    allOwned: () => G.biz.every(n => n > 0),
    sector1: () => G.sectorAwards.some(n => n > 0),
    sector4: () => G.sectorAwards.filter(n => n > 0).length >= 4,
    upgrades30: () => G.stats.upgradesBought >= 30,
    manager1: () => Object.keys(G.roster).length >= 1,
    roster10: () => Object.keys(G.roster).length >= 10,
    star5: () => Object.values(G.roster).some(r => r.stars >= C.MANAGER_MAX_STARS),
    level10: () => Object.values(G.roster).some(r => r.level >= 10),
    contracts10: () => G.stats.contractsDone >= 10,
    contracts50: () => G.stats.contractsDone >= 50,
    bubbles10: () => G.stats.bubbles >= 10,
    ipo1: () => G.ipoCount >= 1,
    ipo5: () => G.ipoCount >= 5,
    ipo15: () => G.ipoCount >= 15,
    own300: () => G.biz.some(n => n >= 300),
    bonusAll: () => SECTORS.every((_, s) => sectorTier(s) >= SECTOR_BONUS.length),
    roster20: () => Object.keys(G.roster).length >= MANAGERS.length,
    level20: () => Object.values(G.roster).some(r => r.level >= 20),
    contracts200: () => G.stats.contractsDone >= 200,
    bubbles50: () => G.stats.bubbles >= 50,
    shares1k: () => G.sharesTotal >= 1000,
    shares10k: () => G.sharesTotal >= 10000,
    cash1no: () => G.earnedAll >= 1e30,
    hq1: () => G.hq >= 1,
    hq5: () => G.hq >= HQ.length
};
export const achievementCount = () => Object.values(G.achievements).filter(Boolean).length;
export function checkAchievements() {
    const fresh = Object.keys(CHECKS).filter(k => !G.achievements[k] && CHECKS[k]());
    if (!fresh.length) return;
    for (const k of fresh) G.achievements[k] = true;
    dirty();
    hooks.sound('milestone');
    if (fresh.length > 2) hooks.notify(`🏆 ${fresh.length} trophies unlocked`, `+${Math.round(fresh.length * C.ACH_BONUS * 100)}% income`, 'positive', 5000);
    else for (const k of fresh) hooks.notify(`${ACHIEVEMENTS[k].icon} ${ACHIEVEMENTS[k].name}`, `${ACHIEVEMENTS[k].desc} (+${C.ACH_BONUS * 100}% income)`, 'positive', 5000);
}

// ===== TIME =====
// One live step of `dt` seconds. Long gaps should be split by the caller (or use offline()).
export function advance(dt) {
    G.time += dt;
    G.runTime += dt;
    G.buffs = G.buffs.filter(b => b.until > G.time);
    const earn = income() * dt;
    G.cash += earn;
    G.earnedRun += earn;
    G.earnedAll += earn;
    tickContracts();
    tickEvents();
    tickBubble();
    secAcc += dt;
    if (secAcc >= 1) {
        secAcc = 0;
        autopilot();
        checkAchievements();
    }
}

// Fast-forward while the game was closed. Steady income only: no buffs, events or bubbles.
export function offline(seconds) {
    const before = G.cash;
    G.buffs = [];
    const earn = income(false) * seconds;
    G.time += seconds;
    G.runTime += seconds;
    G.cash += earn;
    G.earnedRun += earn;
    G.earnedAll += earn;
    G.contracts.offers = G.contracts.offers.filter(c => c.expires > G.time);
    for (const c of G.contracts.active) if (c.type === 'rush') c.endsAt = G.time + C.RUSH_WINDOW;   // rush timers pause
    G.nextContractAt = Math.min(G.nextContractAt, G.time);
    G.nextEventAt = G.time + 120 + Math.random() * 120;
    G.nextBubbleAt = G.time + 60 + Math.random() * 90;
    G.bubbleUntil = 0;
    checkAchievements();
    return { seconds, gained: G.cash - before };
}
export const offlineCapSeconds = () => (C.OFFLINE_BASE_HOURS + 4 * lvl('offline')) * 3600;

// ===== SAVE / LOAD =====
function snapshot() {
    const { eventData, ...rest } = G;
    return { ...rest, lastSave: Date.now() };
}
const hasStorage = () => typeof localStorage !== 'undefined';

export function save() {
    if (!hasStorage() || save.disabled) return;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(snapshot())); } catch (e) { console.error('Save failed', e); }
}
save.disabled = false;

// Saves can come from a code someone else made, so every value is checked: numbers must be
// numbers and names must be ones the game knows. Nothing from a save reaches the page as HTML.
const num = (v, max = Number.MAX_VALUE) => (typeof v === 'number' && isFinite(v) ? Math.min(max, Math.max(0, v)) : 0);
const int = (v, max) => Math.floor(num(v, max));
const obj = (v) => (v && typeof v === 'object' ? v : {});
const arr = (v) => (Array.isArray(v) ? v : []);
const BUFFS = ['Frenzy', 'Loan repayments', 'Inspection', 'Viral campaign', 'Investor stake', 'Price war', 'Market leader'];

function cleanContract(c) {
    if (!c || typeof c !== 'object' || !['rush', 'diversify', 'build'].includes(c.type)) return null;
    const out = { id: int(c.id), accepted: c.accepted === true, expires: num(c.expires), type: c.type, minutes: num(c.minutes, 60), clout: int(c.clout, 100) };
    if (c.type === 'build') { out.biz = int(c.biz, BUSINESSES.length - 1); out.target = int(c.target, 1e6); }
    if (c.type === 'diversify') { out.sector = int(c.sector, SECTORS.length - 1); out.target = int(c.target, 1e6); }
    if (c.type === 'rush' && out.accepted) { out.start = num(c.start); out.need = num(c.need); out.endsAt = num(c.endsAt); }
    return out;
}

function applySave(data) {
    resetAll();
    for (const k of ['cash', 'earnedRun', 'earnedAll', 'time', 'runTime', 'clout', 'shares', 'sharesTotal', 'nextContractAt', 'nextEventAt', 'nextBubbleAt', 'bubbleUntil', 'wonAt', 'lastSave'])
        if (data[k] !== undefined) G[k] = num(data[k]);
    for (const k of ['ipoCount', 'recruits', 'pity', 'contractSeq']) if (data[k] !== undefined) G[k] = int(data[k]);
    G.hq = int(data.hq, HQ.length);
    G.stake = data.stake === undefined ? 1 : Math.max(0.05, num(data.stake, 1));
    G.biz = BUSINESSES.map((_, i) => int(arr(data.biz)[i], 1e5));
    G.upg = BUSINESSES.map((_, i) => int(arr(data.upg)[i], UPGRADES.length));
    G.sectorAwards = SECTORS.map((_, i) => int(arr(data.sectorAwards)[i], SECTOR_BONUS.length));
    for (const id in BOARDROOM) { const l = int(obj(data.boardroom)[id], BOARDROOM[id].max); if (l) G.boardroom[id] = l; }
    for (const def of MANAGERS) {
        const r = obj(data.roster)[def.id];
        if (r) G.roster[def.id] = { stars: Math.max(1, int(r.stars, C.MANAGER_MAX_STARS)), level: Math.max(1, int(r.level, C.MANAGER_MAX_LEVEL)) };
    }
    const used = new Set();
    for (const s of SECTORS) G.slots[s.id] = [0, 1].map(k => {
        const mid = arr(obj(data.slots)[s.id])[k];
        if (typeof mid !== 'string' || !Object.hasOwn(G.roster, mid) || used.has(mid)) return null;
        used.add(mid);
        return mid;
    });
    G.buffs = arr(data.buffs).filter(b => b && BUFFS.includes(b.name))
        .map(b => ({ name: b.name, mult: num(b.mult, 10), until: num(b.until, G.time + 900), sector: Number.isInteger(b.sector) && SECTORS[b.sector] ? b.sector : null }));
    const K = obj(data.contracts);
    G.contracts = { offers: arr(K.offers).map(cleanContract).filter(Boolean).slice(0, 10), active: arr(K.active).map(cleanContract).filter(Boolean).slice(0, 3) };
    for (const k in ACHIEVEMENTS) if (obj(data.achievements)[k]) G.achievements[k] = true;
    for (const k of [...Object.keys(G.stats), 'hustles']) G.stats[k] = int(obj(data.stats)[k]);
    const S = obj(data.settings);
    G.settings = {
        buy: [1, 10, 100, 'next', 'max'].includes(S.buy) ? S.buy : 1, autopilot: S.autopilot === true, sound: S.sound !== false,
        folded: arr(S.folded).filter(x => Number.isInteger(x) && SECTORS[x])
    };
    // Version 1 paid out Shares without limit; put very large amounts on today's scale
    if (num(data.version) < 2 && G.sharesTotal > C.GAIN_FULL) {
        const f = softShares(G.sharesTotal) / G.sharesTotal;
        G.sharesTotal = Math.floor(G.sharesTotal * f);
        G.shares = Math.floor(G.shares * f);
    }
    dirty();
}

export function load() {
    if (!hasStorage()) return null;
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    try {
        applySave(JSON.parse(raw));
    } catch (e) {
        console.error('Load failed', e);
        localStorage.setItem(SAVE_KEY + '_backup', raw);
        resetAll();
        dirty();
        return null;
    }
    const away = (Date.now() - G.lastSave) / 1000;
    if (away > 60) {
        const res = offline(Math.min(away, offlineCapSeconds()));
        hooks.notify('🌙 While you were away', `${fmtTime(res.seconds)}: +$${fmt(res.gained)}`, 'positive', 7000);
        return res;
    }
    return null;
}

export function exportSave() {
    return btoa(unescape(encodeURIComponent(JSON.stringify(snapshot()))));
}
export function importSave(code) {
    try {
        const data = JSON.parse(decodeURIComponent(escape(atob(code.trim()))));
        if (!data || !Array.isArray(data.biz)) return false;
        save.disabled = true;           // stop the autosave from overwriting it before the reload
        localStorage.setItem(SAVE_KEY, JSON.stringify(data));
        return true;
    } catch (e) { return false; }
}
export function wipeSave() {
    save.disabled = true;
    if (hasStorage()) localStorage.removeItem(SAVE_KEY);
}

export function newGame() {
    resetAll();
    pendingChoice = null;
    dirty();
}
