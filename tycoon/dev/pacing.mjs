// Pacing simulator: a bot plays the real engine (no browser) and reports how long each stage takes.
// Use it after changing costs, incomes, manager numbers or the IPO formula.
//
//   node dev/pacing.mjs               # an attentive player, 4 IPO cycles
//   node dev/pacing.mjs --casual      # checks in every 3 minutes, never clicks bubbles
//   node dev/pacing.mjs --runs 6      # more IPO cycles
//   node dev/pacing.mjs --timeline    # print notable moments of the first run
import { G, resetAll } from '../js/state.js';
import * as E from '../js/engine.js';
import { BUSINESSES, SECTORS, MANAGERS, BOARDROOM } from '../js/config.js';

const args = process.argv.slice(2);
const casual = args.includes('--casual');
const timeline = args.includes('--timeline');
const curve = args.includes('--curve');
const RUNS = +(args[args.indexOf('--runs') + 1]) || 4;
const DECIDE = casual ? 180 : 5;      // seconds between bot decisions
const DT = 1;
const MAX_RUN_HOURS = 30;
const CAP_MIN = +(args[args.indexOf('--minutes') + 1]) || 0;   // stop run 1 after N minutes (for curves)

resetAll();
E.dirty();
Math.random = (() => { let s = 12345; return () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296; })();

const log = [];
E.hooks.notify = () => {};
const stamp = () => `${(G.runTime / 60).toFixed(1).padStart(6)}m`;
const note = (msg) => { if (timeline) console.log(`  ${stamp()}  ${msg}`); };

// --- the bot's decisions ---
function manageManagers() {
    // Level up whoever is working, cheapest first
    const working = SECTORS.flatMap(s => G.slots[s.id].slice(0, E.slotCount())).filter(Boolean);
    for (let guard = 0; guard < 20; guard++) {
        const pick = working.filter(m => G.clout >= E.levelCost(m)).sort((a, b) => E.levelCost(a) - E.levelCost(b))[0];
        if (!pick) break;
        E.levelUp(pick);
    }
    // Best manager for each slot (greedy by income effect)
    const mids = Object.keys(G.roster);
    const taken = new Set();
    for (const [s, sec] of SECTORS.entries()) {
        for (let k = 0; k < E.slotCount(); k++) {
            const best = mids.filter(m => !taken.has(m))
                .map(m => ({ m, v: E.managerPower(m, s).income + E.managerPower(m, s).trait * 0.05 }))
                .sort((a, b) => b.v - a.v)[0];
            if (best) { taken.add(best.m); if (G.slots[sec.id][k] !== best.m) E.assign(sec.id, k, best.m); }
        }
    }
}

function decide() {
    const pc = E.getPendingChoice();
    if (pc) E.resolveChoice(E.canChoose(0) ? 0 : pc.defaultIndex);
    if (!casual && E.bubbleVisible()) E.claimBubble();
    for (const c of [...G.contracts.offers]) E.acceptContract(c.id);

    if (G.cash >= E.recruitCost() * 1.2) { const r = E.recruit(); if (r && r.isNew) note(`hired ${r.def.name} (${r.def.rarity})`); }
    manageManagers();

    E.buyAllUpgrades();
    // Buy the best-payback business, repeatedly
    for (let guard = 0; guard < 60; guard++) {
        let best = -1, score = Infinity;
        for (const b of BUSINESSES) {
            if (!E.isUnlocked(b.id)) continue;
            const c = E.unitCost(b.id);
            if (c > G.cash) continue;
            const sc = c / E.unitIncome(b.id);
            if (sc < score) { score = sc; best = b.id; }
        }
        if (best < 0) break;
        E.buy(best, 1);
        E.buyAllUpgrades();
    }
}

function spendShares() {
    while (G.boardroom.suite && E.nextHQ() && G.shares >= E.nextHQ().cost) { E.buildHQ(); console.log(`   HQ phase ${G.hq} after ${(G.time / 3600).toFixed(1)}h`); }
    const order = ['fund', 'efficiency', 'seed', 'frugal', 'suite', 'headhunter', 'bureau', 'autopilot', 'offline'];
    for (let guard = 0; guard < 50; guard++) {
        const pick = order.filter(id => E.lvl(id) < BOARDROOM[id].max && G.shares >= E.boardroomCost(id)
            && !(id === 'fund' && E.nextHQ() && E.boardroomCost(id) > E.nextHQ().cost * 0.05))   // save up for the HQ
            .sort((a, b) => E.boardroomCost(a) - E.boardroomCost(b))[0];
        if (!pick) break;
        E.buyBoardroom(pick);
    }
}

// --- the run ---
const sectorSeen = {};
const rows = [];
for (let run = 1; run <= RUNS; run++) {
    const startShares = G.sharesTotal;
    const hit = {};      // milestones for this run: name -> minutes
    let t = 0, ipoAt = null;
    while (t < (CAP_MIN && run === 1 ? CAP_MIN * 60 : MAX_RUN_HOURS * 3600)) {
        E.advance(DT);
        t += DT;
        if (t % DECIDE === 0) decide();
        for (const k of [4, 8, 12, 16, 19]) if (!hit['t' + k] && G.biz[k] > 0) hit['t' + k] = G.runTime / 60;
        for (const b of BUSINESSES) {
            if (b.id % 4 === 0 && !hit['tier' + b.id] && G.biz[b.id] > 0) hit['tier' + b.id] = G.runTime / 60;
        }
        SECTORS.forEach((s, i) => { if (!hit['bonus' + i] && E.sectorTier(i) > 0) hit['bonus' + i] = G.runTime / 60; });
        if (curve && run === 1 && t % (CAP_MIN > 180 ? 1800 : CAP_MIN <= 12 ? 60 : 600) === 0) {
            const top = BUSINESSES.filter(b => G.biz[b.id] > 0).pop();
            console.log(`  ${String(t / 60).padStart(5)}m  income ${E.income(false).toExponential(2)}/s  earned ${G.earnedRun.toExponential(2)}  top: ${top ? top.name : '-'}  gain ${E.ipoGain()}`);
        }
        // After the first run: go public once Shares per minute stop rising (what a good player does)
        const perMin = E.ipoGain() / (t + 120);
        if (perMin > (hit.best || 0)) { hit.best = perMin; hit.bestAt = t; }
        const stalled = run > 1 && E.ipoGain() >= 10 && t > 600 && perMin < hit.best * 0.93;
        if (!CAP_MIN && ((run === 1 && E.ipoGain() >= 25) || stalled)) { ipoAt = t; break; }
    }
    const gain = E.ipoGain();
    rows.push({
        run, minutes: (t / 60).toFixed(0), gain, sharesBefore: startShares,
        income: E.income(false), managers: Object.keys(G.roster).length,
        contracts: G.stats.contractsDone, hit
    });
    if (CAP_MIN) {
        console.log('first reached (min): ' + [4, 8, 12, 16, 19].map(k => `T${k}=${hit['t' + k] === undefined ? '-' : hit['t' + k].toFixed(0)}`).join('  ') + `   income ${E.income(false).toExponential(1)}  earned ${G.earnedRun.toExponential(1)}`);
        break;
    }
    if (ipoAt === null) { console.log(`Run ${run}: no IPO target reached in ${MAX_RUN_HOURS}h`); break; }
    E.doIPO();
    spendShares();
}

const f = (n) => (n === undefined ? '  -  ' : n.toFixed(0).padStart(5));
console.log(`\n${casual ? 'CASUAL (check-in every 3 min, no bubbles)' : 'ATTENTIVE (decisions every 5s, catches bubbles)'}`);
console.log('run  mins  +shares  (had)   income/s   mgrs ctr | minutes to first: Street  Comm  Leis  Indus Tech | first sector bonus');
for (const r of rows) {
    const h = r.hit;
    console.log(
        `${String(r.run).padStart(3)} ${r.minutes.padStart(5)} ${String(r.gain).padStart(8)} ${String(r.sharesBefore).padStart(6)}   ${E.income ? r.income.toExponential(2).padStart(9) : ''}   ${String(r.managers).padStart(3)} ${String(r.contracts).padStart(3)} |` +
        `   ${f(h.tier0)} ${f(h.tier4)} ${f(h.tier8)} ${f(h.tier12)} ${f(h.tier16)}   | ${[0, 1, 2, 3, 4].map(i => f(h['bonus' + i])).join('')}`
    );
}
