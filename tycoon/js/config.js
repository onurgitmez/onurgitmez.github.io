// ===== CONFIGURATION: all balance numbers and content live here =====

export const SECTORS = [
    { id: 'street',   name: 'Street',        icon: '🛒', color: '#f5a524' },
    { id: 'commerce', name: 'Commerce',      icon: '🏬', color: '#38bdf8' },
    { id: 'leisure',  name: 'Leisure',       icon: '🎡', color: '#f472b6' },
    { id: 'industry', name: 'Industry',      icon: '🏭', color: '#a3e635' },
    { id: 'tech',     name: 'Tech & Space',  icon: '🛰️', color: '#a78bfa' }
];

const NAMES = [
    ['Lemonade Stand', '🍋'], ['Newsstand', '📰'], ['Food Truck', '🌮'], ['Flower Shop', '🌸'],
    ['Coffee Roastery', '☕'], ['Boutique', '👗'], ['Supermarket', '🛒'], ['Shopping Mall', '🏬'],
    ['Cinema', '🎬'], ['Bowling Club', '🎳'], ['Theme Park', '🎡'], ['Casino Resort', '🎰'],
    ['Steel Mill', '🏭'], ['Shipyard', '🚢'], ['Oil Refinery', '🛢️'], ['Power Grid', '⚡'],
    ['Software Studio', '💻'], ['AI Lab', '🤖'], ['Space Station', '🛰️'], ['Dyson Swarm', '☀️']
];

export const BIZ_PER_SECTOR = 4;
export const COST_STEP = 10;      // each business costs this much more than the one before it
export const PAYBACK_BASE = 50;    // seconds for the first unit of the first business to pay for itself
export const PAYBACK_STEP = 1.35;   // each later business pays back this much slower per unit

export const BUSINESSES = NAMES.map(([name, icon], k) => {
    const baseCost = Math.round(15 * Math.pow(COST_STEP, k));
    return {
        id: k, name, icon,
        sector: Math.floor(k / BIZ_PER_SECTOR),                 // index into SECTORS
        baseCost,
        baseIncome: baseCost / (PAYBACK_BASE * Math.pow(PAYBACK_STEP, k)),  // $/s per unit
        growth: 1.07 + 0.0035 * k                                // cost multiplier per unit owned
    };
});

// Owning this many of ONE business multiplies its income
export const MILESTONES = [25, 50, 100, 200, 300, 400, 500];
export const MILESTONE_MULT = 2;

// Three one-time upgrades per business. cost = (cost of the unit at `at`) * costMult
export const UPGRADES = [
    { at: 10,  mult: 2, costMult: 5 },
    { at: 50,  mult: 3, costMult: 20 },
    { at: 150, mult: 5, costMult: 80 }
];

// Own at least `at` of EVERY business in a sector: that sector earns more (and you gain Clout)
export const SECTOR_BONUS = [
    { at: 10,  mult: 1.5, clout: 1 },
    { at: 25,  mult: 2,   clout: 2 },
    { at: 50,  mult: 3,   clout: 4 },
    { at: 100, mult: 5,   clout: 8 }
];

export const SHARE_BONUS = 0.02;      // +2% income per Share earned, up to SHARE_FULL Shares...
export const SHARE_FULL = 500;
export const SHARE_POWER = 0.5;        // ...after that each further Share adds less (4x the Shares = 2x the bonus)
export const GAIN_FULL = 400;          // an IPO pays in full up to this many Shares
export const GAIN_STEP = 400;          // beyond it, every 10x of the result adds this many more
export const HUSTLE_SECONDS = 0.1;     // one click is worth this many seconds of income (at least $1)
export const HUSTLE_MIN_GAP = 0.07;    // faster clicks (auto-clickers) are only worth $1
export const ACH_BONUS = 0.01;        // +1% income per achievement
export const IPO_BASE = 1e13;          // shares gained = floor(sqrt(earnedThisRun / IPO_BASE))
export const OFFLINE_BASE_HOURS = 8;

// ===== MANAGERS =====
export const RARITY = {
    common:    { label: 'Common',    power: 1.0, color: '#9aa4b2', weight: 60 },
    rare:      { label: 'Rare',      power: 1.6, color: '#38bdf8', weight: 28 },
    epic:      { label: 'Epic',      power: 2.5, color: '#c084fc', weight: 10 },
    legendary: { label: 'Legendary', power: 4.0, color: '#fbbf24', weight: 2 }
};
export const MANAGER_MAX_LEVEL = 30;
export const MANAGER_MAX_STARS = 5;
export const OFF_SECTOR_EFFECT = 0.4;   // a manager working outside their home sector is this effective
export const MANAGER_INCOME_PER_LEVEL = 0.12;
export const RECRUIT_MIN_COST = 2500;
export const RECRUIT_MINUTES_OF_INCOME = 5;
export const PITY_EVERY = 10;           // every Nth recruit is at least Rare

export const TRAITS = {
    frugal:     { label: 'Frugal',     icon: '🏷️', text: (v) => `Sector costs −${(v * 5).toFixed(1)}%` },
    networker:  { label: 'Networker',  icon: '🤝', text: (v) => `Contract rewards +${(v * 10).toFixed(0)}%` },
    hustler:    { label: 'Hustler',    icon: '⚡', text: (v) => `Opportunities appear ${(v * 12).toFixed(0)}% faster` },
    banker:     { label: 'Banker',     icon: '🏦', text: (v) => `All income +${(v * 4).toFixed(1)}%` }
};

export const MANAGERS = [
    // Street
    { id: 'penny',    name: 'Penny Pockets',    icon: '🧢', sector: 0, rarity: 'common',    trait: 'frugal' },
    { id: 'carl',     name: 'Corner Carl',      icon: '🧔', sector: 0, rarity: 'rare',      trait: 'hustler' },
    { id: 'marigold', name: 'Madame Marigold',  icon: '👵', sector: 0, rarity: 'epic',      trait: 'networker' },
    { id: 'sterling', name: 'Old Man Sterling', icon: '🎩', sector: 0, rarity: 'legendary', trait: 'banker' },
    // Commerce
    { id: 'dex',      name: 'Deal-Maker Dex',   icon: '🕶️', sector: 1, rarity: 'common',    trait: 'networker' },
    { id: 'bianca',   name: 'Bianca Bargain',   icon: '💁', sector: 1, rarity: 'rare',      trait: 'frugal' },
    { id: 'sharp',    name: 'Sarah Sharp',      icon: '🦈', sector: 1, rarity: 'epic',      trait: 'banker' },
    { id: 'mogul',    name: 'The Mall Mogul',   icon: '👑', sector: 1, rarity: 'legendary', trait: 'hustler' },
    // Leisure
    { id: 'tilly',    name: 'Tilly Ticket',     icon: '🎟️', sector: 2, rarity: 'common',    trait: 'hustler' },
    { id: 'rocco',    name: 'Rocco Rollem',     icon: '🎳', sector: 2, rarity: 'rare',      trait: 'banker' },
    { id: 'vega',     name: 'Vera Vegas',       icon: '💃', sector: 2, rarity: 'epic',      trait: 'frugal' },
    { id: 'maestro',  name: 'Maestro Mirth',    icon: '🎭', sector: 2, rarity: 'legendary', trait: 'networker' },
    // Industry
    { id: 'rusty',    name: 'Rusty Rivets',     icon: '🔧', sector: 3, rarity: 'common',    trait: 'banker' },
    { id: 'gus',      name: 'Foreman Gus',      icon: '👷', sector: 3, rarity: 'rare',      trait: 'networker' },
    { id: 'ingrid',   name: 'Ingrid Ironclad',  icon: '⚙️', sector: 3, rarity: 'epic',      trait: 'hustler' },
    { id: 'titan',    name: 'Baron Titan',      icon: '🏗️', sector: 3, rarity: 'legendary', trait: 'frugal' },
    // Tech & Space
    { id: 'pixel',    name: 'Pixel Pete',       icon: '🧑‍💻', sector: 4, rarity: 'common',    trait: 'frugal' },
    { id: 'nova',     name: 'Dr. Nova',         icon: '🔬', sector: 4, rarity: 'rare',      trait: 'hustler' },
    { id: 'orbit',    name: 'Captain Orbit',    icon: '👨‍🚀', sector: 4, rarity: 'epic',      trait: 'networker' },
    { id: 'aria',     name: 'ARIA-9',           icon: '🤖', sector: 4, rarity: 'legendary', trait: 'banker' }
];

// ===== BOARDROOM (spend Shares, kept forever) =====
export const BOARDROOM = {
    seed:       { name: '💼 Seed Capital',     max: 5,  cost: (l) => 4 + 4 * l,
                  desc: (l) => `Start each run with $${SEED_CASH[Math.min(l + 1, 5)].toLocaleString('en-US')}` },
    efficiency: { name: '📈 Efficiency Drive', max: 10, cost: (l) => 6 * (l + 1),
                  desc: () => '+10% income from everything' },
    frugal:     { name: '🏷️ Bulk Contracts',   max: 8,  cost: (l) => 8 * (l + 1),
                  desc: () => 'All businesses cost 3% less' },
    headhunter: { name: '🎯 Headhunter Network', max: 4, cost: (l) => 12 * (l + 1),
                  desc: () => 'Recruiting costs 15% less' },
    bureau:     { name: '📋 Contract Bureau',  max: 2,  cost: (l) => 25 * (l + 1),
                  desc: () => '+1 contract offer slot, and offers arrive faster' },
    suite:      { name: '🛋️ Executive Suite',  max: 1,  cost: () => 60,
                  desc: () => 'A second manager slot in every sector' },
    autopilot:  { name: '🤖 Autopilot',        max: 2,  cost: (l) => 40 + 80 * l,
                  desc: (l) => l === 0 ? 'Unlocks auto-buy for businesses (best payback first)' : 'Autopilot also buys upgrades' },
    offline:    { name: '🌙 Night Shift',      max: 4,  cost: (l) => 15 * (l + 1),
                  desc: () => '+4 hours of offline earnings' },
    fund:       { name: '🧪 Research Fund',    max: 100, cost: (l) => Math.ceil(40 * Math.pow(1.22, l)),
                  desc: () => '+10% income from everything. There is always another level' }
};
// The final goal: five phases, paid in Shares, kept forever.
export const HQ = [
    { name: 'The Plot',        icon: '🗺️', cost: 500,   desc: 'A third active contract', contracts: 1 },
    { name: 'The Foundations', icon: '🏗️', cost: 1500,  desc: '+25% income', income: 1.25 },
    { name: 'The Tower',       icon: '🏢', cost: 4000,  desc: 'Managers are 25% stronger', managers: 1.25 },
    { name: 'The Skybridge',   icon: '🌉', cost: 10000, desc: '+50% income', income: 1.5 },
    { name: 'The Crown',       icon: '👑', cost: 25000, desc: 'You win the game, and all income doubles', income: 2 }
];
export const SEED_CASH = [0, 2e3, 2e4, 2e5, 2e6, 2e7];

// ===== CONTRACTS =====
export const CONTRACT_BASE_SLOTS = 3;
export const CONTRACT_MAX_ACTIVE = 2;
export const CONTRACT_SPAWN_SECONDS = 75;
export const CONTRACT_OFFER_LIFETIME = 1200;   // an unaccepted offer disappears after 20 minutes
export const RUSH_WINDOW = 180;                // seconds
export const RUSH_TARGET_SECONDS_OF_INCOME = 210;

// ===== OPPORTUNITIES (the clickable bubble) =====
export const BUBBLE_MIN = 150;
export const BUBBLE_SPREAD = 150;
export const BUBBLE_LIFETIME = 20;

// ===== EVENTS: choices that wait for you; unanswered ones pick the `def` option =====
const min = (G, api, m) => api.income() * 60 * m;
export const EVENT_INTERVAL_MIN = 240;
export const EVENT_INTERVAL_SPREAD = 180;
export const EVENT_TIMEOUT = 90;

// Every choice should be a real one: amounts below are minutes of income.
export const EVENTS = [
    {
        id: 'loan', name: '🏦 Bank Loan Offer', type: 'good',
        desc: (G, api) => `A bank offers $${api.fmt(min(G, api, 6))} right now. Repayments cost you 40% of income for 15 minutes: about the same in the end, but you can invest it today.`,
        choices: [
            { label: 'Take the loan', effect: (G, api) => { api.addCash(min(G, api, 6)); api.addBuff('Loan repayments', 0.6, 900); } },
            { label: 'Decline', def: true, effect: () => {} }
        ]
    },
    {
        id: 'inspector', name: '🧾 Surprise Inspection', type: 'bad',
        desc: (G, api) => `An inspector finds paperwork problems. Settle for $${api.fmt(min(G, api, 1))}, or fight it: half the time you win, otherwise you lose 50% of income for 5 minutes.`,
        choices: [
            { label: 'Settle', can: (G, api) => G.cash >= min(G, api, 1), effect: (G, api) => api.addCash(-min(G, api, 1)) },
            { label: 'Fight it', def: true, effect: (G, api) => {
                if (Math.random() < 0.5) return 'You won the case!';
                api.addBuff('Inspection', 0.5, 300);
                return 'You lost the case: −50% income for 5 minutes';
            } }
        ]
    },
    {
        id: 'viral', name: '📱 Viral Trend', type: 'good',
        // Only sectors that already earn can trend
        canFire: (G, api) => api.sectorShares().some(x => x > 0),
        onShow: (G, api) => { G.eventData = { sector: api.pickSector() }; },
        desc: (G, api) => `${api.randomSectorName()} is trending. It makes ${Math.round(api.sectorShares()[G.eventData.sector] * 100)}% of your income. Fund a campaign for $${api.fmt(min(G, api, 2))} and it earns ×3 for 3 minutes.`,
        choices: [
            { label: 'Fund the campaign', can: (G, api) => G.cash >= min(G, api, 2), effect: (G, api) => { api.addCash(-min(G, api, 2)); api.addBuff('Viral campaign', 3, 180, G.eventData.sector); } },
            { label: 'Ignore it', def: true, effect: () => {} }
        ]
    },
    {
        id: 'investor', name: '💸 Angel Investor', type: 'good',
        desc: (G, api) => `An investor offers $${api.fmt(min(G, api, 15))} now for a stake: your next IPO pays 8% fewer Shares.`,
        choices: [
            { label: 'Sell a stake', effect: (G, api) => { api.addCash(min(G, api, 15)); G.stake *= 0.92; } },
            { label: 'Decline', def: true, effect: () => {} }
        ]
    },
    {
        id: 'pricewar', name: '⚔️ Price War', type: 'bad',
        desc: (G, api) => `A rival undercuts you. Match their prices for $${api.fmt(min(G, api, 2))}, crush them for $${api.fmt(min(G, api, 5))} and earn +60% for 10 minutes, or lose 35% of income for 6 minutes.`,
        choices: [
            { label: 'Match prices', can: (G, api) => G.cash >= min(G, api, 2), effect: (G, api) => api.addCash(-min(G, api, 2)) },
            { label: 'Crush them', can: (G, api) => G.cash >= min(G, api, 5), effect: (G, api) => { api.addCash(-min(G, api, 5)); api.addBuff('Market leader', 1.6, 600); } },
            { label: 'Let it slide', def: true, effect: (G, api) => api.addBuff('Price war', 0.65, 360) }
        ]
    },
    {
        id: 'gala', name: '🎗️ Charity Gala', type: 'good',
        desc: (G, api) => `Host a gala for $${api.fmt(min(G, api, 5))} and earn ${api.galaClout()} Clout.`,
        choices: [
            { label: 'Host it', can: (G, api) => G.cash >= min(G, api, 5), effect: (G, api) => { api.addCash(-min(G, api, 5)); api.addClout(api.galaClout()); } },
            { label: 'Skip', def: true, effect: () => {} }
        ]
    }
];

// ===== ACHIEVEMENTS (each gives +1% income, forever). Checks live in engine.js =====
export const ACHIEVEMENTS = {
    first:      { name: 'First Steps',        desc: 'Buy your first business', icon: '🎯' },
    cash1m:     { name: 'Millionaire',        desc: 'Earn $1 million in total', icon: '💰' },
    cash1b:     { name: 'Billionaire',        desc: 'Earn $1 billion in total', icon: '💎' },
    cash1t:     { name: 'Trillionaire',       desc: 'Earn $1 trillion in total', icon: '👑' },
    cash1qa:    { name: 'Quadrillionaire',    desc: 'Earn $1 quadrillion in total', icon: '🌌' },
    cash1sx:    { name: 'Beyond Money',       desc: 'Earn $1 sextillion in total', icon: '♾️' },
    own100:     { name: 'Chain Store',        desc: 'Own 100 of one business', icon: '🏪' },
    allOwned:   { name: 'Diversified',        desc: 'Own at least one of every business', icon: '🌟' },
    sector1:    { name: 'Sector Leader',      desc: 'Earn your first sector bonus', icon: '🥇' },
    sector4:    { name: 'Market Dominance',   desc: 'Earn sector bonuses in 4 different sectors', icon: '🏆' },
    upgrades30: { name: 'Investor',           desc: 'Buy 30 upgrades', icon: '🛠️' },
    manager1:   { name: 'First Hire',         desc: 'Recruit a manager', icon: '🤝' },
    roster10:   { name: 'Talent Scout',       desc: 'Recruit 10 different managers', icon: '📇' },
    star5:      { name: 'Superstar',          desc: 'Get a manager to 5 stars', icon: '⭐' },
    level10:    { name: 'Seasoned Pro',       desc: 'Raise a manager to level 10', icon: '🎓' },
    contracts10:{ name: 'Dealmaker',          desc: 'Complete 10 contracts', icon: '📜' },
    contracts50:{ name: 'Fixer',              desc: 'Complete 50 contracts', icon: '🗂️' },
    bubbles10:  { name: 'Opportunist',        desc: 'Catch 10 opportunities', icon: '🎁' },
    ipo1:       { name: 'Going Public',       desc: 'Complete your first IPO', icon: '📣' },
    ipo5:       { name: 'Serial Founder',     desc: 'Complete 5 IPOs', icon: '🔁' },
    ipo15:      { name: 'Wall Street Regular', desc: 'Complete 15 IPOs', icon: '🏦' },
    own300:     { name: 'On Every Corner',    desc: 'Own 300 of one business', icon: '🗺️' },
    bonusAll:   { name: 'Total Monopoly',     desc: 'Earn the ×5 bonus in every sector', icon: '🎩' },
    roster20:   { name: 'Dream Team',         desc: 'Recruit all 20 managers', icon: '👥' },
    level20:    { name: 'Living Legend',      desc: 'Raise a manager to level 20', icon: '🧙' },
    contracts200:{ name: 'Signed, Sealed',    desc: 'Complete 200 contracts', icon: '🖋️' },
    bubbles50:  { name: 'Eagle Eye',          desc: 'Catch 50 opportunities', icon: '🦅' },
    shares1k:   { name: 'Major Shareholder',  desc: 'Earn 1,000 Shares in total', icon: '📈' },
    shares10k:  { name: 'Market Maker',       desc: 'Earn 10,000 Shares in total', icon: '🏛️' },
    cash1no:    { name: 'More Than Everything', desc: 'Earn $1 nonillion in total', icon: '🪐' },
    hq1:        { name: 'Breaking Ground',    desc: 'Buy the plot for your World HQ', icon: '🚧' },
    hq5:        { name: 'Top of the World',   desc: 'Finish the World HQ', icon: '🏆' }
};
