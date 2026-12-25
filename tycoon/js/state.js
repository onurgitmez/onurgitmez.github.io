import { BUSINESSES, SECTORS } from './config.js';

// ===== GAME STATE =====
// One plain object. engine.js changes it; ui.js only reads it.
export const G = {};

// Everything that resets when you IPO
function freshRun() {
    return {
        cash: 15,
        earnedRun: 0,                                  // money earned since the last IPO
        biz: BUSINESSES.map(() => 0),                  // how many of each business you own
        upg: BUSINESSES.map(() => 0),                  // upgrades bought per business (0-3)
        contracts: { offers: [], active: [] },
        nextContractAt: 20,
        buffs: [],                                     // { name, mult, until, sector }
        runTime: 0,
        stake: 1                                       // share of the next IPO you still own (investors)
    };
}

// Everything that is kept forever
function fresh() {
    return {
        ...freshRun(),
        version: 2,
        time: 0,                                       // seconds played in total (the game clock)
        earnedAll: 0,
        shares: 0,                                     // unspent
        sharesTotal: 0,                                // earned ever (this is what boosts income)
        ipoCount: 0,
        clout: 0,
        hq: 0,                                         // World HQ phases built
        wonAt: 0,                                      // seconds played when the HQ was finished
        boardroom: {},                                 // perk id -> level
        roster: {},                                    // manager id -> { stars, level }
        slots: Object.fromEntries(SECTORS.map(s => [s.id, [null, null]])),
        sectorAwards: SECTORS.map(() => 0),            // sector bonus tiers whose Clout was already paid
        recruits: 0,
        pity: 0,
        contractSeq: 1,
        nextEventAt: 300,
        nextBubbleAt: 180,
        bubbleUntil: 0,
        eventData: null,
        achievements: {},
        stats: { contractsDone: 0, bubbles: 0, upgradesBought: 0, events: 0, purchases: 0 },
        settings: { buy: 1, autopilot: false, sound: true, folded: [] },
        lastSave: Date.now()
    };
}

export function resetAll() {
    for (const k of Object.keys(G)) delete G[k];
    Object.assign(G, fresh());
}

export function resetRun() {
    Object.assign(G, freshRun());
}

resetAll();
