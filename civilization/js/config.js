// ===== CONFIGURATION =====
export const C = {
    TICK: 200, // ms
    OFFLINE_MAX: 86400, // seconds of offline progress (24h)
    COST_VILLAGER: 10,
    POP_EAT: 1, // Food consumed per person per second
    
    // PRODUCTION DEFINITIONS
    PROD: {
        // ERA 0
        farmer: { food: 3 }, 
        woodcutter: { wood: 1 }, 
        mason: { stone: 0.5 }, 
        digger: { clay: 0.5 },
        hunter: { food: 1, skins: 0.2 }, 
        scholar: { science: 0.2 },
        miner: { copper: 0.4, coal: 0.5, iron: 0.25, gold: 0.1 },
        blacksmith: { wood: -0.5, copper: -0.2, tools: 0.1 },
        smelter: { iron: -0.2, coal: -0.5, steel: 0.1 },
        priest: { faith: 0.5 },
        // ERA 1
        carpenter: { wood: -2, lumber: 1 },
        brickmaker: { clay: -2, brick: 1 },
        glassblower: { stone: -1, coal: -1, glass: 1 },
        wizard: { gold: -0.2, mana: 0.5 },
        alchemist: { iron: -0.5, mana: -0.5, gold: 1 },
        metalworker: { copper: -1, coal: -0.5, brass: 0.3 }, 
        // ERA 2
        scribe: { wood: -1, parchment: 0.5 },
        brewer: { food: -1, ale: 1 },
        armorsmith: { steel: -1, skins: -2, armor: 0.5 },
        knight: { weapons: -0.5, armor: -0.3, chivalry: 1 },
        inquisitor: { faith: -2, chivalry: 0.3 },
        weaponsmith: { steel: -1, tools: -0.5, weapons: 0.8 },
        // ERA 3
        chemist: { coal: -1, gold: -0.1, gunpowder: 0.5 },
        musketeer: { gunpowder: -0.5, influence: 1 },
        painter: { canvas: -1, clay: -0.5, art: 0.3 },
        navigator: { wood: -2, spices: 0.2 },
        banker: { gold: -1, influence: 0.5 },
        weaver: { skins: -1, canvas: 1 },
        // ERA 4
        driller: { oil: 0.3 },
        factoryworker: { power: -2, iron: -1, concrete: 1 },
        engineer: { steel: -2, rubber: -1, engines: 0.5 },
        operator: { coal: -3, oil: -1, power: 5 },
        capitalist: { gold: -2, power: 2 },
        labtech: { power: -2, science: 4 },   // Electricity: turns Power into research
        tapper: { rubber: 0.4 },
        // ERA 5
        nucleartech: { uranium: -0.5, power: 10 },
        synthesizer: { steel: -2, gold: -1, superalloy: 0.3 },
        geneticist: { science: -10, power: -2 }, // +5 max population each (see getMaxPop)
        aiarchitect: { power: -5, science: 8 },
        miner_uranium: { uranium: 0.1 },
        refiner: { oil: -5, power: -2, rocketfuel: 1 },
        nanobuilder: { superalloy: -1, power: -5, nanobots: 0.2 },
        physicist: { power: -20, uranium: -2, antimatter: 0.1 }
    },

    // --- Balance: Science, Mana and Chivalry now do more ---
    // Buildings add a % bonus to Science output (per building), on top of their storage
    SCIENCE_BLDG: { library: 0.01, academy: 0.03, observatory: 0.05, scriptorium: 0.02, printingpress: 0.04 },
    // Arcane Study: while Mana is in stock, Scholars work ARCANE_BOOST times faster
    // and use up ARCANE_MANA Mana per Scholar per second
    ARCANE_MANA: 0.05,
    ARCANE_BOOST: 1.5,
    // Feasting: while Ale is in stock, Knights produce FEAST_BOOST times more Chivalry
    // and drink FEAST_ALE Ale per Knight per second
    FEAST_ALE: 0.2,
    FEAST_BOOST: 1.5,
    // Spices: every SPICE_STEP stored gives +SPICE_BONUS to Food production (up to the max)
    SPICE_STEP: 10,
    SPICE_BONUS: 0.01,
    SPICE_BONUS_MAX: 0.25,
    // Influence: every INFLUENCE_STEP stored gives +INFLUENCE_BONUS to Gold and Art production (up to the max)
    INFLUENCE_STEP: 25,
    INFLUENCE_BONUS: 0.01,
    INFLUENCE_BONUS_MAX: 0.25,
    // Chivalry: every CHIVALRY_STEP stored gives +CHIVALRY_BONUS to ALL production (up to the max)
    CHIVALRY_STEP: 40,
    CHIVALRY_BONUS: 0.01,
    CHIVALRY_BONUS_MAX: 0.25,
    // Upkeep: people use up what gives them the bonus. At the full bonus each person uses this
    // much Spices, Influence and Chivalry per second (less when the bonus is smaller).
    // Nothing is used up while you are away.
    UPKEEP: 0.002,

    // Clicking: each click also gives this many seconds of everything your people make
    CLICK_SECONDS: 0.05,
    CLICK_MIN_GAP: 80,   // ms; faster clicks (auto-clickers) only give the +1 food

    // STORAGE per building: first copy's amount; every next copy adds 15% more, like its cost.
    // '*' = every resource, 'materials' = every resource except food & science
    STORAGE: {
        stockpile: { wood: 20 },
        granary: { food: 50 },
        warehouse: { materials: 100 },
        vault: { gold: 60 },
        library: { science: 100 },
        temple: { faith: 150 },
        sawmill: { lumber: 150 },
        glassworks: { glass: 150 },
        academy: { science: 2500 },
        magetower: { mana: 200 },
        castle: { chivalry: 100 },
        cathedral: { faith: 1000 },
        barracks: { weapons: 300, armor: 300, chivalry: 100 },
        scriptorium: { parchment: 150 },
        bank: { gold: 300, influence: 300, spices: 300 },
        museum: { art: 400, influence: 200 },
        shipyard: { spices: 400 },
        observatory: { science: 13000 },
        printingpress: { parchment: 300 },
        oilrig: { oil: 1000 },
        powerplant: { power: 2000 },
        factory: { concrete: 1500 },
        nuclearreactor: { power: 2000, science: 150000 },
        launchpad: { rocketfuel: 1500, superalloy: 1500, nanobots: 1500 },
        hadroncollider: { antimatter: 150 }
    },
    // Fixed storage (every copy adds the same) for every resource
    STORAGE_FLAT: { railroad: 500, pyramid: 500, parthenon: 1000, grandcathedral: 1500, globetheatre: 2000, eiffeltower: 3000, spaceelevator: 5000 },

    // Specialist buildings also speed up what they store (per building)
    PROD_BLDG: {
        vault: { gold: 0.02 },
        temple: { faith: 0.02 },
        sawmill: { lumber: 0.03 },
        glassworks: { glass: 0.03 },
        magetower: { mana: 0.03 },
        cathedral: { faith: 0.05 },
        barracks: { weapons: 0.03, armor: 0.03 },
        scriptorium: { parchment: 0.03 },
        bank: { gold: 0.03 },
        museum: { art: 0.04 },
        shipyard: { spices: 0.04 },
        printingpress: { parchment: 0.04 },
        oilrig: { oil: 0.05 },
        powerplant: { power: 0.03 },
        factory: { concrete: 0.05 },
        launchpad: { rocketfuel: 0.05, superalloy: 0.05, nanobots: 0.05 },
        hadroncollider: { antimatter: 0.05 }
    },

    // BASE CAPS
    BASE_CAP: {
        pop: 5, food: 100, wood: 50, science: 200,
        stone: 20, skins: 20, clay: 20, copper: 10, coal: 20, iron: 10,
        tools: 10, steel: 10, faith: 50, gold: 5,
        lumber: 50, brick: 50, glass: 50, mana: 50, brass: 30,
        parchment: 30, ale: 40, armor: 20, weapons: 20, chivalry: 10,
        gunpowder: 30, canvas: 40, art: 20, spices: 30, influence: 10,
        oil: 50, rubber: 40, concrete: 50, power: 100, engines: 20,
        uranium: 10, rocketfuel: 30, superalloy: 20, nanobots: 10, antimatter: 5
    },

    // Production multipliers granted by technologies (job: multiplier)
    TECH_BONUS: {
        stoneTools: { farmer: 1.25, woodcutter: 1.25 },
        construction: { woodcutter: 1.25 },
        mining: { mason: 1.5 },
        smelting: { miner: 1.25 },
        steelwork: { smelter: 1.5, blacksmith: 1.5 },
        mysticism: { scholar: 1.25 },
        monumentalism: { mason: 1.25 },
        mathematics: { scholar: 1.5 },
        engineering: { digger: 1.5, mason: 1.25 },
        currency: { miner: 1.5 },
        drama: { farmer: 1.25 },
        metalworking: { blacksmith: 1.5, miner: 1.25 },
        divineright: { priest: 1.5 },
        feudalism: { farmer: 1.5, hunter: 1.5 },
        manuscript: { scholar: 1.5 },
        inquisition: { priest: 1.5 },
        gothicarch: { mason: 1.5, glassblower: 1.5 },
        gunpowdertech: { miner: 1.5 },
        artistry: { weaver: 1.25 },
        navigation: { navigator: 2 },
        printing: { scholar: 2, scribe: 1.5 },
        humanism: { scholar: 1.25, painter: 1.5 },
        steelframe: { smelter: 1.5 },
        electricity: { farmer: 1.5, woodcutter: 1.5, mason: 1.5, digger: 1.5 },
        assembly: { blacksmith: 2, weaponsmith: 1.5, brickmaker: 1.5, carpenter: 1.5 },
        combustion: { miner: 1.5 },
        capitalism: { banker: 1.5 },
        genetics: { farmer: 2 },
        ai: { scholar: 2 }
    },

    // Warehouses store every resource except these (they have their own buildings)
    WAREHOUSE_EXCLUDE: ['food', 'science'],

    // Geneticists each add this much max population while they have science & power
    GENETICIST_POP: 5
};

// Each era ends by building its wonder. Value = the era the wonder completes.
export const WONDERS = {
    pyramid: { era: 0, tech: 'monumentalism' },
    parthenon: { era: 1, tech: 'divineright' },
    grandcathedral: { era: 2, tech: 'gothicarch' },
    globetheatre: { era: 3, tech: 'humanism' },
    eiffeltower: { era: 4, tech: 'modernarch' },
    spaceelevator: { era: 5, tech: 'spacecolonization' }
};

export const ERA_NAMES = ['Ancient', 'Classical', 'Medieval', 'Renaissance', 'Industrial', 'Space Age'];

// Lasting bonuses from each wonder. res = output multiplier per resource,
// all = every job, cost = building cost multiplier, popMult = max population multiplier.
export const WONDER_BONUS = {
    pyramid: { res: { food: 1.15, wood: 1.15, stone: 1.25 }, text: "Food & wood +15%, stone +25%" },
    parthenon: { res: { science: 1.25 }, text: "Science +25%" },
    grandcathedral: { res: { faith: 1.5, chivalry: 1.5 }, popMult: 1.1, text: "Faith & chivalry +50%, max population +10%" },
    globetheatre: { res: { art: 1.5, influence: 1.5, gold: 1.25 }, text: "Art & influence +50%, gold +25%" },
    eiffeltower: { cost: 0.8, text: "All buildings 20% cheaper" },
    spaceelevator: { all: 1.25, text: "All production +25%" }
};

// What each tech / era reveals. "start" is visible from the beginning.
export const UNLOCKS = {
    start: ['job-farmer', 'job-woodcutter', 'job-scholar', 'build-hut', 'build-stockpile', 'tech-stoneTools', 'box-food', 'box-wood', 'box-science'],
    // ERA 0
    'tech:stoneTools': ['tech-mining', 'tech-construction', 'tech-mysticism', 'job-mason', 'job-digger', 'job-hunter', 'build-library', 'cat-materials', 'box-stone', 'box-clay', 'box-skins'],
    'tech:mining': ['tech-smelting', 'job-miner', 'box-copper', 'box-coal', 'cat-industry', 'box-iron', 'box-gold', 'build-vault'],
    'tech:construction': ['build-granary', 'build-warehouse', 'build-house'],
    'tech:mysticism': ['tech-monumentalism', 'job-priest', 'build-temple', 'box-faith'],
    'tech:smelting': ['tech-steelwork', 'job-blacksmith', 'job-smelter', 'box-tools', 'box-steel'],
    'tech:monumentalism': ['build-pyramid'],
    // ERA 1
    'era:1': ['tech-mathematics', 'tech-divineright', 'tech-drama', 'cat-refined', 'box-lumber', 'box-brick'],
    'tech:mathematics': ['tech-engineering', 'job-carpenter', 'build-sawmill'],
    'tech:engineering': ['tech-glassblowing', 'job-brickmaker', 'build-glassworks'],
    'tech:glassblowing': ['job-glassblower', 'box-glass'],
    'tech:divineright': ['build-parthenon', 'tech-currency'],
    'tech:magic': ['job-wizard', 'build-magetower', 'box-mana', 'tech-alchemy'],
    'tech:currency': ['build-academy'],
    'tech:alchemy': ['job-alchemist', 'tech-metalworking'],
    'tech:metalworking': ['job-metalworker', 'box-brass'],
    'tech:drama': ['build-colosseum', 'tech-magic'],
    // ERA 2
    'era:2': ['tech-feudalism', 'tech-manuscript', 'tech-gothicarch'],
    'tech:feudalism': ['build-castle', 'tech-chivalrycode'],
    'tech:chivalrycode': ['job-knight', 'box-chivalry', 'tech-inquisition', 'tech-platearmor'],
    'tech:manuscript': ['job-scribe', 'box-parchment', 'build-scriptorium', 'tech-brewing'],
    'tech:brewing': ['job-brewer', 'box-ale'],
    'tech:platearmor': ['job-armorsmith', 'job-weaponsmith', 'build-barracks', 'box-armor', 'box-weapons'],
    'tech:inquisition': ['job-inquisitor'],
    'tech:gothicarch': ['build-cathedral', 'build-grandcathedral'],
    // ERA 3
    'era:3': ['tech-exploration', 'tech-humanism', 'tech-artistry'],
    'tech:exploration': ['tech-navigation', 'tech-gunpowdertech', 'job-navigator', 'build-shipyard', 'box-spices'],
    'tech:gunpowdertech': ['job-chemist', 'job-musketeer', 'box-gunpowder'],
    'tech:artistry': ['job-painter', 'job-weaver', 'box-art', 'box-canvas', 'build-museum'],
    'tech:humanism': ['build-globetheatre', 'tech-printing', 'tech-banking'],
    'tech:printing': ['build-printingpress', 'build-observatory'],
    'tech:banking': ['job-banker', 'build-bank', 'box-influence'],
    // ERA 4
    'era:4': ['tech-steelframe', 'tech-combustion', 'cat-modern'],
    'tech:steelframe': ['tech-modernarch', 'build-skyscraper', 'build-railroad'],
    'tech:combustion': ['job-engineer', 'box-engines', 'tech-petroleum'],
    'tech:petroleum': ['job-driller', 'job-tapper', 'box-oil', 'box-rubber', 'build-oilrig', 'tech-assembly'],
    'tech:assembly': ['job-factoryworker', 'build-factory', 'box-concrete', 'tech-electricity'],
    'tech:electricity': ['job-operator', 'job-labtech', 'build-powerplant', 'box-power', 'tech-capitalism'],
    'tech:capitalism': ['job-capitalist'],
    'tech:modernarch': ['build-eiffeltower'],
    // ERA 5
    'era:5': ['tech-nuclear', 'tech-ai', 'cat-space'],
    'tech:nuclear': ['job-nucleartech', 'job-miner_uranium', 'build-nuclearreactor', 'box-uranium', 'tech-rocketry'],
    'tech:rocketry': ['job-refiner', 'build-launchpad', 'box-rocketfuel', 'tech-genetics'],
    'tech:genetics': ['job-geneticist', 'build-cryochamber', 'tech-nanotechnology'],
    'tech:nanotechnology': ['job-nanobuilder', 'job-synthesizer', 'box-nanobots', 'box-superalloy', 'tech-antimatterphysics'],
    'tech:antimatterphysics': ['job-physicist', 'build-hadroncollider', 'box-antimatter', 'tech-spacecolonization'],
    'tech:ai': ['job-aiarchitect'],
    'tech:spacecolonization': ['build-spaceelevator']
};

// ===== LEGACY (prestige shop) =====
// Bought with Legacy points earned when you prestige. They last forever.
export const LEGACY_UPGRADES = {
    settlers: { name: "👥 Settlers", desc: "Start each run with +5 villagers and +5 max population", max: 3, cost: (lvl) => 15 * (lvl + 1) },
    knowledge: { name: "📜 Ancient Knowledge", desc: "Start each run with Stone Tools, Mining & Construction researched", max: 1, cost: () => 30 },
    efficiency: { name: "⚒️ Skilled Workers", desc: "+10% production from every job", max: 10, cost: (lvl) => 10 * (lvl + 1) },
    storage: { name: "📦 Deep Cellars", desc: "+20% storage for every resource", max: 5, cost: (lvl) => 15 * (lvl + 1) },
    builders: { name: "🏗️ Master Builders", desc: "Buildings cost 5% less", max: 4, cost: (lvl) => 20 * (lvl + 1) },
    luck: { name: "🍀 Lucky Stars", desc: "Good random events happen twice as often", max: 1, cost: () => 25 }
};

// ===== QUESTS =====
// Played in order each run. check() returns [current, target].
export const QUESTS = [
    { text: "Collect 10 food", check: (G) => [G.res.food.cur, 10], reward: { food: 20 } },
    { text: "Grow to 3 villagers", check: (G) => [G.pop.total, 3], reward: { food: 30 } },
    { text: "Employ 2 Farmers", check: (G) => [G.pop.farmer, 2], reward: { wood: 30 } },
    { text: "Build a Hut", check: (G) => [G.bld.hut.count, 1], reward: { food: 50 } },
    { text: "Research Stone Tools", check: (G) => [+G.tech.stoneTools.researched, 1], reward: { wood: 50 } },
    { text: "Grow to 10 villagers", check: (G) => [G.pop.total, 10], reward: { science: 100 } },
    { text: "Build a Library", check: (G) => [G.bld.library.count, 1], reward: { stone: 20 } },
    { text: "Build 3 Stockpiles", check: (G) => [G.bld.stockpile.count, 3], reward: { wood: 100 } },
    { text: "Research Mysticism", check: (G) => [+G.tech.mysticism.researched, 1], reward: { faith: 50 } },
    { text: "Grow to 25 villagers", check: (G) => [G.pop.total, 25], reward: { food: 300 } },
    { text: "Build the Great Pyramid", check: (G) => [G.bld.pyramid.count, 1], reward: { science: 2000 } },
    { text: "Research Mathematics", check: (G) => [+G.tech.mathematics.researched, 1], reward: { lumber: 100 } },
    { text: "Build an Academy", check: (G) => [G.bld.academy.count, 1], reward: { science: 5000 } },
    { text: "Build the Parthenon", check: (G) => [G.bld.parthenon.count, 1], reward: { gold: 300 } },
    { text: "Grow to 100 villagers", check: (G) => [G.pop.total, 100], reward: { food: 2000 } },
    { text: "Research Feudalism", check: (G) => [+G.tech.feudalism.researched, 1], reward: { lumber: 1000 } },
    { text: "Build the Grand Cathedral", check: (G) => [G.bld.grandcathedral.count, 1], reward: { faith: 3000 } },
    { text: "Research Exploration", check: (G) => [+G.tech.exploration.researched, 1], reward: { spices: 200 } },
    { text: "Build the Globe Theatre", check: (G) => [G.bld.globetheatre.count, 1], reward: { art: 1000 } },
    { text: "Research Combustion", check: (G) => [+G.tech.combustion.researched, 1], reward: { engines: 100 } },
    { text: "Build the Eiffel Tower", check: (G) => [G.bld.eiffeltower.count, 1], reward: { steel: 5000 } },
    { text: "Research Nuclear Energy", check: (G) => [+G.tech.nuclear.researched, 1], reward: { uranium: 100 } },
    { text: "Research Space Colonization", check: (G) => [+G.tech.spacecolonization.researched, 1], reward: { superalloy: 3000 } },
    { text: "Build the Space Elevator", check: (G) => [G.bld.spaceelevator.count, 1], reward: { legacy: 50 } }
];

export const ACHIEVEMENTS = {
    firstClick: { name: "First Steps", desc: "Manually gather resources", icon: "👋", unlocked: false },
    pop10: { name: "Small Village", desc: "Reach 10 population", icon: "🏘️", unlocked: false },
    pop50: { name: "Growing Town", desc: "Reach 50 population", icon: "🏙️", unlocked: false },
    pop100: { name: "Bustling City", desc: "Reach 100 population", icon: "🌆", unlocked: false },
    era1: { name: "Classical Age", desc: "Advance to Era 1", icon: "🏛️", unlocked: false },
    era2: { name: "Medieval Times", desc: "Advance to Era 2", icon: "🏰", unlocked: false },
    era3: { name: "Renaissance", desc: "Advance to Era 3", icon: "🎨", unlocked: false },
    era4: { name: "Industrial Revolution", desc: "Advance to Era 4", icon: "🏭", unlocked: false },
    era5: { name: "Space Age", desc: "Advance to Era 5", icon: "🚀", unlocked: false },
    pyramid: { name: "Wonder of the World", desc: "Build the Great Pyramid", icon: "🔺", unlocked: false },
    parthenon: { name: "Classical Wonder", desc: "Build the Parthenon", icon: "🏛️", unlocked: false },
    grandcathedral: { name: "Divine Architecture", desc: "Build Grand Cathedral", icon: "⛪", unlocked: false },
    globetheatre: { name: "Cultural Icon", desc: "Build Globe Theatre", icon: "🎭", unlocked: false },
    eiffeltower: { name: "Iron Lady", desc: "Build Eiffel Tower", icon: "🗼", unlocked: false },
    spaceelevator: { name: "To The Stars!", desc: "Build Space Elevator", icon: "🛰️", unlocked: false },
    tech10: { name: "Scientist", desc: "Research 10 technologies", icon: "🔬", unlocked: false },
    tech20: { name: "Innovator", desc: "Research 20 technologies", icon: "💡", unlocked: false },
    buildings50: { name: "Master Builder", desc: "Construct 50 buildings", icon: "🏗️", unlocked: false },
    buildings100: { name: "Architect", desc: "Construct 100 buildings", icon: "📐", unlocked: false },
    gold100: { name: "Wealthy", desc: "Accumulate 100 gold", icon: "💰", unlocked: false },
    science1M: { name: "Knowledge is Power", desc: "Accumulate 1M science", icon: "📚", unlocked: false },
    clicks100: { name: "Clicker", desc: "Manually gather 100 times", icon: "🖱️", unlocked: false },
    prestige1: { name: "New Beginnings", desc: "Prestige for the first time", icon: "⭐", unlocked: false },
    pop500: { name: "Metropolis", desc: "Reach 500 population", icon: "🌇", unlocked: false },
    pop1500: { name: "Great Nation", desc: "Reach 1,500 population", icon: "🗺️", unlocked: false },
    pop3000: { name: "Superpower", desc: "Reach 3,000 population", icon: "🌍", unlocked: false },
    tech30: { name: "Polymath", desc: "Research 30 technologies in one run", icon: "🧠", unlocked: false },
    techAll: { name: "Nothing Left to Learn", desc: "Research every technology in one run", icon: "🎓", unlocked: false },
    buildings250: { name: "City Planner", desc: "Own 250 buildings at once", icon: "🏙️", unlocked: false },
    buildings400: { name: "Megastructure", desc: "Own 400 buildings at once", icon: "🌃", unlocked: false },
    gold10k: { name: "Treasury", desc: "Hold 10,000 gold", icon: "🏦", unlocked: false },
    science5M: { name: "Think Tank", desc: "Hold 5M science", icon: "💫", unlocked: false },
    goodLife: { name: "The Good Life", desc: "Have the full Spices, Influence and Chivalry bonuses at once", icon: "⚜️", unlocked: false },
    power10k: { name: "Lights On", desc: "Hold 10,000 power", icon: "⚡", unlocked: false },
    antimatter1: { name: "Handle With Care", desc: "Make your first antimatter", icon: "⚛️", unlocked: false },
    clicks1000: { name: "Busy Hands", desc: "Manually gather 1,000 times", icon: "👆", unlocked: false },
    prestige3: { name: "History Repeats", desc: "Prestige 3 times", icon: "🌟", unlocked: false },
    legacy500: { name: "Dynasty", desc: "Earn 500 Legacy points in total", icon: "👑", unlocked: false },
    victory: { name: "Civilization Complete", desc: "Build Space Elevator", icon: "🎉", unlocked: false }
};

// ===== RANDOM EVENTS =====
// Simple events happen on their own. canFire(G) decides if they make sense right now.
export const RANDOM_EVENTS = [
    { name: "Bountiful Harvest", desc: "+25% food storage worth of food", type: "good", effect: (G, api) => api.addRes('food', G.res.food.max * 0.25) },
    { name: "Gold Discovery", desc: "Miners strike a rich vein of gold", type: "good", canFire: (G) => G.res.gold.unlocked, effect: (G, api) => api.addRes('gold', Math.max(50, G.res.gold.max * 0.2)) },
    { name: "Scientific Breakthrough", desc: "+20% science storage worth of science", type: "good", effect: (G, api) => api.addRes('science', G.res.science.max * 0.2) },
    { name: "Generous Donation", desc: "A patron fills some of your stores", type: "good", effect: (G, api) => {
        const resources = Object.keys(G.res).filter(r => G.res[r].unlocked);
        const random = resources[Math.floor(Math.random() * resources.length)];
        api.addRes(random, G.res[random].max * 0.3);
    }},
    { name: "Plague", desc: "-20% Population", type: "bad", maxEra: 1, canFire: (G) => G.pop.total >= 5, effect: (G, api) => api.killMultiple(Math.floor(G.pop.total * 0.2)) },
    { name: "Famine", desc: "-50% Food", type: "bad", effect: (G) => { G.res.food.cur = Math.floor(G.res.food.cur * 0.5); } },
    { name: "Fire", desc: "-30% Wood", type: "bad", maxEra: 2, effect: (G) => { G.res.wood.cur = Math.floor(G.res.wood.cur * 0.7); } },
    { name: "Earthquake", desc: "-50% Stone", type: "bad", canFire: (G) => G.res.stone.unlocked, effect: (G) => { G.res.stone.cur = Math.floor(G.res.stone.cur * 0.5); } }
];

// Choice events wait for the player to decide. If nobody answers in time, the
// option marked `def` is chosen. Amounts scale with storage so they stay relevant.
const pct = (G, r, p) => Math.floor(G.res[r].max * p);
const refugeeRoom = (G, api) => Math.max(0, Math.min(10, api.getMaxPop() - G.pop.total));
export const CHOICE_EVENTS = [
    {
        id: 'merchant', name: "🐪 Traveling Merchant", type: 'good',
        canFire: (G) => G.res.gold.unlocked && G.res.gold.max >= 50,
        desc: (G) => `A merchant offers ${pct(G, 'gold', 0.25)} gold for ${pct(G, 'food', 0.4)} food.`,
        choices: [
            { label: "Trade", can: (G) => G.res.food.cur >= pct(G, 'food', 0.4), effect: (G, api) => { G.res.food.cur -= pct(G, 'food', 0.4); api.addRes('gold', pct(G, 'gold', 0.25)); } },
            { label: "No thanks", def: true, effect: () => {} }
        ]
    },
    {
        id: 'scholars', name: "📚 Wandering Scholars", type: 'good',
        desc: (G) => `Scholars will share their notes (+${pct(G, 'science', 0.3)} science) if you feed them ${pct(G, 'food', 0.3)} food.`,
        choices: [
            { label: "Feed them", can: (G) => G.res.food.cur >= pct(G, 'food', 0.3), effect: (G, api) => { G.res.food.cur -= pct(G, 'food', 0.3); api.addRes('science', pct(G, 'science', 0.3)); } },
            { label: "Send them away", def: true, effect: () => {} }
        ]
    },
    {
        id: 'refugees', name: "🧳 Refugees", type: 'good',
        canFire: (G, api) => refugeeRoom(G, api) >= 3,
        desc: (G, api) => `${refugeeRoom(G, api)} hungry refugees ask to join your people. Each one you have room for eats 3% of your food.`,
        choices: [
            // The town may have filled up since they asked: only those who fit come in (and eat)
            { label: "Welcome them", can: (G, api) => refugeeRoom(G, api) >= 1, effect: (G, api) => { const n = refugeeRoom(G, api); api.addVillagers(n); G.res.food.cur *= 1 - 0.03 * n; } },
            { label: "Turn them away", def: true, effect: () => {} }
        ]
    },
    {
        id: 'oracle', name: "🔮 The Oracle", type: 'good',
        canFire: (G) => G.res.faith.unlocked && G.res.faith.max >= 50,
        desc: (G) => `Offer ${pct(G, 'faith', 0.5)} faith for a Golden Age: +50% production for 2 minutes.`,
        choices: [
            { label: "Make the offering", can: (G) => G.res.faith.cur >= pct(G, 'faith', 0.5), effect: (G, api) => { G.res.faith.cur -= pct(G, 'faith', 0.5); api.addBuff('Golden Age', 1.5, 120); } },
            { label: "Ignore", def: true, effect: () => {} }
        ]
    },
    {
        id: 'games', name: "🏟️ The Great Games", type: 'good', minEra: 1, maxEra: 2,
        canFire: (G) => G.res.gold.unlocked && G.res.gold.max >= 50,
        desc: (G) => `Host games for ${pct(G, 'gold', 0.3)} gold. Happy citizens work 30% harder for 3 minutes.`,
        choices: [
            { label: "Host the games", can: (G) => G.res.gold.cur >= pct(G, 'gold', 0.3), effect: (G, api) => { G.res.gold.cur -= pct(G, 'gold', 0.3); api.addBuff('Festival', 1.3, 180); } },
            { label: "Not this year", def: true, effect: () => {} }
        ]
    },
    {
        id: 'blackdeath', name: "☠️ The Black Death", type: 'bad', minEra: 2, maxEra: 3,
        canFire: (G) => G.pop.total >= 10,
        desc: (G) => `Plague spreads. Pay ${pct(G, 'faith', 0.4)} faith for healers (lose 5% of people) or pray (lose 25%).`,
        choices: [
            { label: "Pay the healers", can: (G) => G.res.faith.cur >= pct(G, 'faith', 0.4), effect: (G, api) => { G.res.faith.cur -= pct(G, 'faith', 0.4); api.killMultiple(Math.floor(G.pop.total * 0.05)); } },
            { label: "Pray", def: true, effect: (G, api) => api.killMultiple(Math.floor(G.pop.total * 0.25)) }
        ]
    },
    {
        id: 'patron', name: "🎨 A Wealthy Patron", type: 'good', minEra: 3, maxEra: 4,
        canFire: (G) => G.res.art.unlocked,
        desc: (G) => `A patron offers ${pct(G, 'gold', 0.4)} gold for ${pct(G, 'art', 0.3)} art.`,
        choices: [
            { label: "Sell the art", can: (G) => G.res.art.cur >= pct(G, 'art', 0.3), effect: (G, api) => { G.res.art.cur -= pct(G, 'art', 0.3); api.addRes('gold', pct(G, 'gold', 0.4)); } },
            { label: "Keep it", def: true, effect: () => {} }
        ]
    },
    {
        id: 'strike', name: "✊ Workers' Strike", type: 'bad', minEra: 4,
        desc: (G) => `Workers demand ${pct(G, 'gold', 0.3)} gold. Refuse and production (except Food) drops 50% for 2 minutes.`,
        choices: [
            { label: "Raise wages", can: (G) => G.res.gold.cur >= pct(G, 'gold', 0.3), effect: (G) => { G.res.gold.cur -= pct(G, 'gold', 0.3); } },
            { label: "Refuse", def: true, effect: (G, api) => api.addBuff('Strike', 0.5, 120) }
        ]
    },
    {
        id: 'solarflare', name: "☀️ Solar Flare", type: 'bad', minEra: 5,
        canFire: (G) => G.res.power.unlocked && G.pop.operator + G.pop.nucleartech + G.pop.capitalist > 0,
        desc: (G) => `A solar flare threatens the grid. Spend ${pct(G, 'power', 0.3).toLocaleString('en-US')} power to shield it, or switch it off: you keep your power, but production (except Food) drops 30% for 90 seconds.`,
        choices: [
            { label: "Shield the grid", can: (G) => G.res.power.cur >= pct(G, 'power', 0.3), effect: (G) => { G.res.power.cur -= pct(G, 'power', 0.3); } },
            { label: "Switch it off", def: true, effect: (G, api) => api.addBuff('Blackout', 0.7, 90) }
        ]
    }
];
