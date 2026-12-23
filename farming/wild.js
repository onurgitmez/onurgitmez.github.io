/* Fish traps and foraging: what can be caught or found, and recipes that use it. */
(function (D) {
'use strict';
const nice = n => { const unit = Math.pow(10, Math.max(0, Math.floor(Math.log10(n)) - 2)); return Math.round(n / unit) * unit; };
const add = (id, name, emoji, sell) => { D.products[id] = { name, emoji, sell }; };

/* ---------- traps: each kind catches its own fish ----------
   fish: [id, name, emoji, value, weight, season or null] */
const traps = [
    ['minnow_trap', 'Minnow Trap', '🪤', 2, 40, 150, [
        ['minnow', 'Minnow', '🐟', 12, 50], ['roach', 'Roach', '🐟', 18, 35], ['sunfish', 'Sunfish', '🐠', 32, 20, 'Summer'],
        ['smelt', 'Smelt', '🐟', 32, 20, 'Winter'], ['golden_minnow', 'Golden Minnow', '🌟', 250, 2]]],
    ['reed_basket', 'Reed Basket', '🧺', 6, 90, 1500, [
        ['perch', 'Perch', '🐠', 90, 50], ['bream', 'Bream', '🐟', 130, 35], ['crayfish', 'Crayfish', '🦐', 200, 18, 'Spring'],
        ['pike', 'Pike', '🐊', 300, 15, 'Autumn'], ['pond_turtle', 'Pond Turtle', '🐢', 1500, 2]]],
    ['river_net', 'River Net', '🥅', 12, 180, 20000, [
        ['carp', 'Carp', '🐟', 900, 50], ['catfish', 'Catfish', '🐡', 1400, 35], ['salmon', 'Salmon', '🐠', 2400, 22, 'Autumn'],
        ['arctic_char', 'Arctic Char', '🐟', 2400, 22, 'Winter'], ['golden_carp', 'Golden Carp', '🌟', 20000, 2]]],
    ['eel_pot', 'Eel Pot', '🏺', 22, 480, 250000, [
        ['eel', 'Eel', '🐍', 9000, 50], ['monkfish', 'Monkfish', '🐡', 14000, 30], ['electric_eel', 'Electric Eel', '⚡', 30000, 18, 'Summer'],
        ['lamprey', 'Lamprey', '🪱', 30000, 18, 'Spring'], ['ancient_coin', 'Ancient Coin', '🪙', 250000, 2]]],
    ['deep_cage', 'Deep Cage', '⚓', 40, 1200, 4000000, [
        ['tuna', 'Tuna', '🐟', 180000, 45], ['squid', 'Squid', '🦑', 230000, 30], ['swordfish', 'Swordfish', '🗡️', 420000, 18, 'Summer'],
        ['king_crab', 'King Crab', '🦀', 420000, 18, 'Winter'], ['sunken_treasure', 'Sunken Treasure', '💰', 4000000, 2]]],
    ['moon_trap', 'Moon Trap', '🌙', 65, 2700, 120000000, [
        ['moonfish', 'Moonfish', '🌕', 5000000, 45], ['starfish', 'Starfish', '⭐', 7000000, 30], ['anglerfish', 'Anglerfish', '🔦', 11000000, 18, 'Autumn'],
        ['jellyfish', 'Moon Jelly', '🪼', 11000000, 18, 'Spring'], ['leviathan_pearl', 'Leviathan Pearl', '🔮', 120000000, 2]]]
];

/* ---------- forage: id, name, emoji, value, level, season or null, weight ---------- */
const forage = [
    ['wild_berries', 'Wild Berries', '🍒', 10, 1], ['daisy', 'Daisy', '🌼', 8, 1], ['nettle', 'Nettle', '🌿', 18, 2],
    ['acorn', 'Acorn', '🌰', 28, 3], ['field_mushroom', 'Field Mushroom', '🍄', 55, 4], ['wild_thyme', 'Wild Thyme', '🌱', 120, 6],
    ['chanterelle', 'Chanterelle', '🍄‍🟫', 700, 10], ['morel', 'Morel', '🟤', 2200, 14], ['amber', 'Amber', '🔶', 9000, 20],
    ['crystal_shard', 'Crystal Shard', '💎', 70000, 30], ['fairy_cap', 'Fairy Cap', '🧚', 900000, 50], ['star_moss', 'Star Moss', '✨', 16000000, 75],
    ['four_leaf_clover', 'Four-Leaf Clover', '🍀', 600, 5, null, 2],
    ['wild_garlic', 'Wild Garlic', '🧄', 45, 3, 'Spring'], ['cherry_blossom', 'Cherry Blossom', '🌸', 320, 8, 'Spring'],
    ['elderflower', 'Elderflower', '💮', 45, 3, 'Summer'], ['firefly', 'Firefly', '🪲', 320, 8, 'Summer'],
    ['chestnut', 'Chestnut', '🌰', 45, 3, 'Autumn'], ['porcini', 'Porcini', '🍄', 320, 8, 'Autumn'],
    ['holly', 'Holly', '🎄', 45, 3, 'Winter'], ['snowdrop', 'Snowdrop', '❄️', 320, 8, 'Winter']
];
const MUSHROOMS = ['field_mushroom', 'chanterelle', 'morel', 'porcini', 'fairy_cap'];

D.wild = { traps: {}, forage: {}, mushrooms: MUSHROOMS };
for (const [id, name, emoji, level, seconds, cost, fish] of traps) {
    D.wild.traps[id] = { id, name, emoji, reqLevel: level, time: seconds * 1000, seedCost: cost, xp: Math.round(level * level * 1.5 + 8),
        fish: fish.map(([key, label, icon, value, weight, season]) => {
            add(key, label, icon, value);
            return { key, weight, season: season || null };
        }) };
}
for (const [id, name, emoji, value, level, season, weight] of forage) {
    add(id, name, emoji, value);
    D.wild.forage[id] = { id, name, emoji, reqLevel: level, season: season || null, weight: weight || 20, xp: Math.round(level * level * 0.6 + 3) };
}

/* ---------- recipes that use the catch and the finds ---------- */
const unlockOf = {}, valueOf = {};
for (const group of [D.crops, D.trees]) for (const [k, c] of Object.entries(group)) { unlockOf[k] = c.reqLevel; valueOf[k] = c.sell; }
for (const m of Object.values(D.machines)) { unlockOf[m.output] = m.reqLevel; valueOf[m.output] = D.products[m.output].sell; }
for (const t of Object.values(D.wild.traps)) for (const f of t.fish) { unlockOf[f.key] = t.reqLevel; valueOf[f.key] = D.products[f.key].sell; }
for (const f of Object.values(D.wild.forage)) { unlockOf[f.id] = f.reqLevel; valueOf[f.id] = D.products[f.id].sell; }

`
Smokehouse|🛖|Smoked Minnows|🍢|minnow:4
Daisy Loom|🪡|Daisy Crown|💐|daisy:5
Jam Kettle|🍯|Forest Jam|🫙|wild_berries:4 apple:2
Nettle Pot|🍵|Nettle Soup|🥣|nettle:3 carrot:2
Stew Cauldron|🍲|Fisher's Stew|🍲|perch:2 potato:2 onion:1
Risotto Pan|🥘|Mushroom Risotto|🥘|field_mushroom:3 rice:2
Pie Hearth|🥧|Fish Pie|🥧|carp:2 flour:2
Herbalist Hut|⚗️|Forager Tonic|🧪|morel:2 wild_thyme:3
Eel Grill|🍱|Grilled Eel Box|🍱|eel:2 rice:3
Sashimi Board|🔪|Sashimi Platter|🍣|tuna:1 salmon:2
Moon Kitchen|🌌|Moonlit Chowder|🥣|moonfish:1 star_moss:2
`.trim().split('\n').forEach(line => {
    const [name, emoji, product, icon, list] = line.split('|');
    const id = name.toLowerCase().replace(/ /g, '_');
    const output = product.toLowerCase().replace(/[^a-z ]/g, '').replace(/ /g, '_');
    const inputs = Object.fromEntries(list.split(' ').map(x => { const [k, n] = x.split(':'); return [k, +n]; }));
    const level = Math.min(100, Math.max(...Object.keys(inputs).map(k => unlockOf[k])) + 1);
    const sell = nice(Object.entries(inputs).reduce((sum, [k, n]) => sum + valueOf[k] * n, 0) * (1.6 + Object.keys(inputs).length * 0.25));
    add(output, product, icon, sell);
    D.machines[id] = { id, name, emoji, inputs, output, reqLevel: level,
        time: Math.round(Math.min(4 * 3600000, 5000 * Math.pow(1.095, level))), seedCost: nice(sell * 12), xp: level * level * 4 + 30 };
});
})(typeof GAME_DATA !== 'undefined' ? GAME_DATA : require('./data.js'));
