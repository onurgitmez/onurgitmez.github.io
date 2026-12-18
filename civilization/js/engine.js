import { G } from './state.js';
import { C, ACHIEVEMENTS, RANDOM_EVENTS, WONDERS } from './config.js';
import { getGeom, log, formatTime, formatNumber } from './utils.js';
import { updateUI, showAchievement, showEventNotification, showNotification, resetUIState } from './ui.js';

const SAVE_KEY = 'civIdleSave';

// Net change per second of each resource, measured during the latest production tick
export const rates = {};
// How well each job ran last tick (0 = idle/no inputs, 1 = full speed)
export const jobEff = {};

let nextEventTime = Date.now() + randomEventDelay();
let lastTickTime = Date.now();
let savingDisabled = false;

function randomEventDelay() {
    return 120000 + Math.random() * 180000; // 2 to 5 minutes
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

export function getPrestigeMult() {
    return 1 + G.prestigeLevel * 0.05;
}

// Output multiplier for a job: prestige bonus x any technology bonuses
function getJobMult(job) {
    let mult = getPrestigeMult();
    for (let tech in C.TECH_BONUS) {
        if (G.tech[tech] && G.tech[tech].researched && C.TECH_BONUS[tech][job]) {
            mult *= C.TECH_BONUS[tech][job];
        }
    }
    return mult;
}

export function getMaxPop() {
    let base = C.BASE_CAP.pop;
    base += G.bld.hut.count * 5;
    base += G.bld.house.count * 10;
    base += G.bld.colosseum.count * 30;
    base += G.bld.castle.count * 50;
    base += G.bld.skyscraper.count * 100;
    base += G.bld.cryochamber.count * 200;
    // Geneticists only help while they are supplied with science & power
    const genEff = jobEff.geneticist === undefined ? 1 : jobEff.geneticist;
    base += Math.floor(G.pop.geneticist * C.GENETICIST_POP * genEff);
    return base;
}

export function recalcCaps() {
    const b = (name) => G.bld[name].count;
    const monuments = b('pyramid') * 500 + b('parthenon') * 1000 + b('grandcathedral') * 1500
        + b('globetheatre') * 2000 + b('eiffeltower') * 3000 + b('spaceelevator') * 5000;

    for(let r in G.res) {
        let base = C.BASE_CAP[r] || 0;

        // ERA 0
        if(r === 'wood') base += getGeom(20, b('stockpile'));
        if(r === 'food') base += getGeom(50, b('granary'));
        if(r === 'science') base += getGeom(100, b('library')) + getGeom(2500, b('academy'))
            + getGeom(13000, b('observatory')) + getGeom(150000, b('nuclearreactor'));
        if(r === 'faith') base += getGeom(50, b('temple')) + getGeom(100, b('cathedral'));
        if(r === 'gold') base += getGeom(20, b('vault')) + getGeom(50, b('bank'));
        if(!C.WAREHOUSE_EXCLUDE.includes(r)) base += getGeom(100, b('warehouse'));

        // ERA 1
        if(r === 'lumber') base += getGeom(50, b('sawmill'));
        if(r === 'glass') base += getGeom(50, b('glassworks'));
        if(r === 'mana') base += getGeom(50, b('magetower'));

        // ERA 2
        if(r === 'parchment') base += getGeom(30, b('scriptorium')) + getGeom(50, b('printingpress'));
        if(r === 'weapons' || r === 'armor') base += getGeom(50, b('barracks'));

        // ERA 3
        if(r === 'art') base += getGeom(50, b('museum'));
        if(r === 'spices') base += getGeom(50, b('shipyard'));

        // ERA 4
        if(r === 'oil') base += getGeom(100, b('oilrig'));
        if(r === 'power') base += getGeom(200, b('powerplant')) + getGeom(500, b('nuclearreactor'));
        if(r === 'concrete') base += getGeom(100, b('factory'));

        // ERA 5
        if(r === 'rocketfuel') base += getGeom(100, b('launchpad'));
        if(r === 'superalloy' || r === 'nanobots') base += getGeom(500, b('launchpad'));
        if(r === 'antimatter') base += getGeom(10, b('hadroncollider'));

        // Railroads: +500 storage for every resource
        base += b('railroad') * 500;
        // Monuments raise every storage limit
        base += monuments;

        G.res[r].max = Math.floor(base);
    }
}

export function getNetRate(type) {
    return rates[type] || 0;
}

export function getCost(buildingType) {
    const bld = G.bld[buildingType];
    if(!bld) return {};

    let costs = {};
    for(let res in bld.base) {
        costs[res] = Math.floor(bld.base[res] * Math.pow(bld.mult, bld.count));
    }
    return costs;
}

export function canAfford(buildingType) {
    if (isWonder(buildingType) && G.bld[buildingType].count >= 1) return false;
    const costs = getCost(buildingType);
    for (let res in costs) {
        if (!G.res[res] || G.res[res].cur < costs[res]) return false;
    }
    return true;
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
    } else {
        processProductionTick(elapsed);
    }

    G.stats.timePlayed += elapsed;
    checkAchievements();
    triggerRandomEvent();
    updateUI();
}

// Runs one production step of `dt` seconds. Returns true if the population ran out of food.
// When `offline` is true nobody dies; the caller stops simulating instead.
export function processProductionTick(dt, offline = false) {
    const deltas = {};
    const produced = {};

    for (let job in C.PROD) {
        const count = G.pop[job];
        if (!count || count <= 0) { jobEff[job] = 0; continue; }

        const recipe = C.PROD[job];
        const outputs = Object.keys(recipe).filter(r => recipe[r] > 0);

        // Don't burn inputs when everything this job makes is already full
        if (outputs.length > 0 && outputs.every(r => G.res[r].cur >= G.res[r].max)) {
            jobEff[job] = 0;
            continue;
        }

        let efficiency = 1.0;
        for (let res in recipe) {
            if (recipe[res] < 0) {
                const amountNeeded = -recipe[res] * count * dt;
                if (G.res[res].cur < amountNeeded) {
                    efficiency = Math.min(efficiency, G.res[res].cur / amountNeeded);
                }
            }
        }
        jobEff[job] = efficiency;
        if (efficiency <= 0) continue;

        const mult = getJobMult(job);
        for (let res in recipe) {
            let amount = recipe[res] * count * dt * efficiency;
            if (amount < 0) {
                G.res[res].cur = Math.max(0, G.res[res].cur + amount);
            } else {
                amount *= mult;
                produced[res] = (produced[res] || 0) + amount;
            }
            deltas[res] = (deltas[res] || 0) + amount;
        }
    }

    for (let res in produced) addRes(res, produced[res]);

    // Feed the population after this tick's harvest is in
    const foodNeeded = G.pop.total * C.POP_EAT * dt;
    deltas.food = (deltas.food || 0) - foodNeeded;
    let starving = false;

    if (G.res.food.cur >= foodNeeded) {
        G.res.food.cur -= foodNeeded;
        G.starvationAccumulator = 0;
    } else {
        G.res.food.cur = 0;
        starving = G.pop.total > 0;
        if (starving && !offline) {
            G.starvationAccumulator += dt;
            while (G.starvationAccumulator >= 1.0 && G.pop.total > 0) {
                killVillager();
                G.starvationAccumulator -= 1.0;
                log("A villager has died from starvation!", "bad");
            }
        }
    }

    for (let res in G.res) rates[res] = (deltas[res] || 0) / dt;
    return starving;
}

// Fast-forward `seconds` of production (offline progress / sleeping tab).
// Stops early if food runs out, so nobody starves while you're away.
export function simulate(seconds) {
    const before = {};
    for (let r in G.res) before[r] = G.res[r].cur;

    const step = Math.max(1, seconds / 20000);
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
    showNotification(`While you were away (${formatTime(result.simulated)})`, desc, 'positive');
}

export function triggerRandomEvent() {
    const now = Date.now();
    if (now < nextEventTime) return;
    nextEventTime = now + randomEventDelay();

    const eligible = RANDOM_EVENTS.filter(e => !e.canFire || e.canFire(G));
    if (eligible.length === 0) return;
    const event = eligible[Math.floor(Math.random() * eligible.length)];
    event.effect(G, addRes, killMultiple);
    showEventNotification(event);
}

function killVillager() {
    if (G.pop.total <= 0) return;
    G.pop.total--;
    if (G.pop.idle > 0) {
        G.pop.idle--;
        return;
    }
    // Pick a victim weighted by how many people work each job
    const jobs = Object.keys(G.pop).filter(k => k !== 'total' && k !== 'idle' && G.pop[k] > 0);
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

// ===== PLAYER ACTIONS =====
export function manualGather() {
    addRes('food', 1);
    G.stats.manualClicks++;
    unlockAchievement('firstClick');
    updateUI();
}

export function recruitVillager() {
    if(G.res.food.cur >= C.COST_VILLAGER && G.pop.total < getMaxPop()) {
        G.res.food.cur -= C.COST_VILLAGER;
        G.pop.total++;
        G.pop.idle++;
        G.stats.villagersRecruited++;
        log("Villager recruited.", "good");
        updateUI();
    }
}

export function adjustJob(job, delta) {
    if(delta > 0) {
        const actualDelta = Math.min(delta, G.pop.idle);
        G.pop.idle -= actualDelta;
        G.pop[job] += actualDelta;
    } else {
        const actualDelta = Math.min(Math.abs(delta), G.pop[job]);
        G.pop[job] -= actualDelta;
        G.pop.idle += actualDelta;
    }
    updateUI();
}

// Pays for and adds one building. Returns false if it can't be afforded.
function buildOne(type) {
    if (!canAfford(type)) return false;
    const costs = getCost(type);
    for (let res in costs) G.res[res].cur -= costs[res];
    G.bld[type].count++;
    G.stats.buildingsConstructed++;
    return true;
}

function afterBuilding(type, built) {
    recalcCaps();
    log(built > 1 ? `Built ${built}x ${type}!` : `${type} built!`, "good");

    if (isWonder(type)) {
        if (type === 'spaceelevator') {
            unlockAchievement('victory');
            showNotification("🎉 You have reached the stars!", "You've completed Civilization Clicker. Prestige to play again with a bonus.", 'positive', 10000);
        } else if (WONDERS[type].era === G.era) {
            advanceEra();
        }
    }
    updateUI();
}

export function buildStructure(type) {
    if (buildOne(type)) afterBuilding(type, 1);
}

export function buildMax(event, type) {
    if (event) event.stopPropagation();
    if (isWonder(type)) return buildStructure(type);

    let built = 0;
    while (built < 100 && buildOne(type)) built++;
    if (built > 0) afterBuilding(type, built);
}

export function purchaseTech(tech) {
    const cost = G.tech[tech].cost;
    if(G.res.science.cur >= cost && !G.tech[tech].researched) {
        G.res.science.cur -= cost;
        G.tech[tech].researched = true;
        G.stats.techResearched++;
        log(`Researched ${tech}!`, "good");
        updateUI();
    }
}

export function advanceEra() {
    G.era++;
    G.stats.eraReached = Math.max(G.stats.eraReached, G.era);
    log(`Welcome to Era ${G.era}!`, "good");
    updateUI();
}

// ===== PRESTIGE & RESET =====
export function confirmPrestige() {
    if(G.era < 3) {
        alert("You must reach Era 3 to prestige!");
        return;
    }

    const bonus = (G.prestigeLevel + 1) * 5;

    if(confirm(`Prestige and start over?\n\nYou will gain 1 Prestige Level.\nCurrent bonus: +${G.prestigeLevel * 5}% production\nNew bonus: +${bonus}% production\n\nAll progress will reset!`)) {
        doPrestige();
    }
}

export function doPrestige() {
    if (G.era < 3) return;
    G.prestigeLevel++;
    unlockAchievement('prestige1');

    const savedPrestige = G.prestigeLevel;
    const savedAchievements = {...G.achievements};
    const savedStats = {...G.stats};

    resetGameState();

    G.prestigeLevel = savedPrestige;
    G.achievements = savedAchievements;
    G.stats = savedStats;

    resetUIState();
    log(`Prestiged! Now at Level ${G.prestigeLevel}`, "good");
    updateUI();
    saveGame();
}

export function resetGameState() {
    G.era = 0;
    G.starvationAccumulator = 0;

    for(let r in G.res) {
        G.res[r].cur = 0;
        G.res[r].unlocked = ['food', 'wood', 'science'].includes(r);
    }

    for(let job in G.pop) G.pop[job] = 0;
    for(let b in G.bld) G.bld[b].count = 0;
    for(let t in G.tech) G.tech[t].researched = false;
    for(let k in rates) rates[k] = 0;
    for(let k in jobEff) delete jobEff[k];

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
    showAchievement(key);
}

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
    clicks100: () => G.stats.manualClicks >= 100
};

export function checkAchievements() {
    for (let key in ACHIEVEMENT_CHECKS) {
        if (!G.achievements[key] && ACHIEVEMENT_CHECKS[key]()) unlockAchievement(key);
    }
}

// ===== SAVE / LOAD =====
export function saveGame() {
    if (savingDisabled) return;
    try {
        const saveData = {
            version: '2.6', era: G.era, prestigeLevel: G.prestigeLevel,
            res: {}, pop: G.pop, bld: {}, tech: {}, stats: G.stats,
            achievements: G.achievements, lastSaveTime: Date.now()
        };
        for(let k in G.res) saveData.res[k] = { cur: G.res[k].cur, unlocked: G.res[k].unlocked };
        for(let k in G.bld) saveData.bld[k] = { count: G.bld[k].count };
        for(let k in G.tech) saveData.tech[k] = { researched: G.tech[k].researched };
        localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));
    } catch(e) { console.error("Save failed:", e); }
}

export function loadGame() {
    const save = localStorage.getItem(SAVE_KEY);
    if(!save) return;
    try {
        const data = JSON.parse(save);
        if(!data || typeof data !== 'object') throw new Error("Invalid save data");

        G.era = data.era || 0;
        G.prestigeLevel = data.prestigeLevel || 0;

        if(data.res) {
            for(let key in G.res) {
                if(data.res[key]) {
                    G.res[key].cur = data.res[key].cur || 0;
                    G.res[key].unlocked = data.res[key].unlocked || false;
                }
            }
        }
        G.res.food.unlocked = true;
        G.res.wood.unlocked = true;
        G.res.science.unlocked = true;

        if(data.pop) {
            let safeTotal = 0;
            for(let job in G.pop) {
                if(job !== 'total' && job !== 'idle') {
                    let val = data.pop[job];
                    G.pop[job] = (typeof val === 'number' && !isNaN(val)) ? val : 0;
                    safeTotal += G.pop[job];
                }
            }
            G.pop.idle = (typeof data.pop.idle === 'number' && !isNaN(data.pop.idle)) ? data.pop.idle : 0;
            safeTotal += G.pop.idle;
            G.pop.total = safeTotal;
        }

        if(data.bld) { for(let key in G.bld) if(data.bld[key]) G.bld[key].count = data.bld[key].count || 0; }
        if(data.tech) { for(let key in G.tech) if(data.tech[key]) G.tech[key].researched = data.tech[key].researched || false; }
        if(data.stats) G.stats = {...G.stats, ...data.stats};
        if(data.achievements) G.achievements = {...G.achievements, ...data.achievements};
        // Older saves could count the prestige achievement more than once
        G.stats.achievementsUnlocked = Object.keys(ACHIEVEMENTS).filter(k => G.achievements[k]).length;

        // Storage limits must be right before offline progress is added
        recalcCaps();

        if(data.lastSaveTime) {
            const away = (Date.now() - data.lastSaveTime) / 1000;
            if (away > 60) {
                const result = simulate(Math.min(away, C.OFFLINE_MAX));
                showAwaySummary(result);
            }
        }
        lastTickTime = Date.now();
        updateUI();
    } catch(e) {
        console.error("Load failed:", e);
        // Keep a copy instead of throwing the player's progress away
        localStorage.setItem(SAVE_KEY + '_backup', save);
        log("Your save couldn't be loaded. A backup copy was kept.", "bad");
    }
}
