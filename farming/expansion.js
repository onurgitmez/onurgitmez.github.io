/* Levels 2-100: many more crops, trees, animals and recipes, added onto GAME_DATA. */
(function (D) {
'use strict';
const MIN = 60000, HOUR = 3600000;
const slug = name => name.toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]/g, '').trim().replace(/ +/g, '_');
const nice = n => { const unit = Math.pow(10, Math.max(0, Math.floor(Math.log10(n)) - 2)); return Math.round(n / unit) * unit; };
const rows = text => text.trim().split('\n').map(line => line.trim().split('|'));
const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];

/* ---------- crops: name | emoji | level ---------- */
const baseCrops = Object.values(D.crops);
const nearest = level => baseCrops.reduce((a, b) => Math.abs(b.reqLevel - level) < Math.abs(a.reqLevel - level) ? b : a);
const cropStats = (level, i) => {
    const pace = [0.6, 1, 1.7][i % 3];     // quick, normal and slow crops
    if (level <= 30) {
        const ref = nearest(level);
        const cost = nice(ref.seedCost * (0.6 + pace * 0.4));
        const profit = (ref.sell - ref.seedCost) * Math.pow(pace, 0.85);
        return { seedCost: cost, sell: nice(cost + profit), time: Math.round(ref.time * pace), xp: Math.max(5, Math.round(ref.xp * Math.pow(pace, 0.85))) };
    }
    const hours = [1 / 6, 1 / 2, 1, 2, 4][i % 5];
    const perHour = 62500 * Math.pow(1.1, level - 30) * (1.25 - hours / 16);
    const cost = nice(perHour * hours * 3);
    return { seedCost: cost, sell: nice(cost + perHour * hours), time: Math.round(hours * HOUR), xp: Math.round(hours * level * 160) + level * 20 };
};
rows(`
Lettuce|🥬|2
Spinach|🌿|3
Green Pea|🫛|3
Cucumber|🥒|4
Bell Pepper|🫑|5
Chili|🌶️|6
Broccoli|🥦|7
Eggplant|🍆|8
Ginger|🫚|9
Sweet Potato|🍠|10
Mushroom|🍄|11
Honeydew Melon|🍈|12
Lavender|🪻|13
Tulip|🌷|14
Pineapple|🍍|15
Peanut|🥜|16
Peppermint|🌿|17
Rose|🌹|18
Kiwi|🥝|19
Flax|🌾|21
Oat|🌾|22
Raspberry|🍓|24
Sesame|🌱|25
Asparagus|🎍|27
Saffron|🌺|29
Artichoke|🥬|31
Black Rice|🍙|32
Dragon Fruit|🐉|33
Quinoa|🌾|34
Wasabi|🌱|35
Lotus Root|🪷|37
Passion Fruit|🍈|38
Ginseng|🫚|39
Indigo|🪻|41
Black Garlic|🧄|43
Blue Agave|🌵|44
Goji Berry|🍒|46
Aloe|🪴|47
Sakura Radish|🌸|49
Heirloom Tomato|🍅|50
Blue Corn|🌽|52
Golden Beet|🍠|54
Moonflower|🌼|55
Sea Grape|🍇|57
Snow Lotus|🪷|58
Ghost Pepper|🌶️|60
Emerald Rice|🍚|62
Amber Wheat|🌾|63
Star Anise|✴️|65
Cardamom|🌰|66
Sun Melon|🍉|68
Crystal Berry|🫐|70
Starfruit|⭐|72
Silver Sage|🌿|73
Frost Mint|🍃|75
Ember Chili|🌶️|77
Cloud Cotton|☁️|79
Rainbow Chard|🌈|80
Royal Jasmine|💮|82
Phoenix Pepper|🔥|84
Moon Melon|🌙|86
Titan Pumpkin|🎃|87
Sunstone Wheat|🌾|89
Diamond Strawberry|💎|91
Aurora Tulip|🌷|93
Celestial Rice|✨|94
Dream Lotus|🪷|96
Comet Carrot|☄️|97
Nebula Berry|🌌|99
Galaxy Grape|🍇|100
`).forEach(([name, emoji, level], i) => {
    const id = slug(name);
    D.crops[id] = { id, name, type: 'crop', emoji, reqLevel: +level, season: SEASONS[i % 4], ...cropStats(+level, i) };
});

/* ---------- trees: fruit | tree name | emoji | level ---------- */
rows(`
Plum|Plum Tree|🍑|5
Banana|Banana Palm|🍌|7
Mango|Mango Tree|🥭|9
Coconut|Coconut Palm|🥥|11
Fig|Fig Tree|🫐|13
Apricot|Apricot Tree|🍑|14
Avocado|Avocado Tree|🥑|16
Pomegranate|Pomegranate Tree|🍎|18
Almond|Almond Tree|🌰|19
Cashew|Cashew Tree|🥜|21
Date|Date Palm|🌴|22
Cinnamon|Cinnamon Tree|🪵|24
Persimmon|Persimmon Tree|🍊|26
Lychee|Lychee Tree|🍒|29
Pine Nut|Stone Pine|🌲|31
Frankincense|Frankincense Tree|🌳|34
Macadamia|Macadamia Tree|🌰|38
Sandalwood|Sandalwood Grove|🪵|42
Durian|Durian Tree|🍈|46
Ebony|Ebony Tree|🌳|50
Golden Apple|Golden Apple Tree|🍏|55
Silver Pear|Silver Pear Tree|🍐|60
Crystal Cherry|Crystal Cherry Tree|🍒|66
Moon Peach|Moon Peach Tree|🍑|72
Sun Mango|Sun Mango Tree|🥭|78
Starlight Olive|Starlight Olive Tree|🫒|84
Phoenix Plum|Phoenix Plum Tree|🔥|90
World Fruit|World Tree|🌳|98
`).forEach(([fruit, name, emoji, level], i) => {
    const id = slug(fruit);
    const L = +level;
    const time = L <= 30 ? 15000 + L * L * 450 : Math.min(2 * HOUR, 8 * MIN * Math.pow(1.045, L - 30));
    const perHour = L <= 30 ? 2500 * Math.pow(1.22, L - 4) : 700000 * Math.pow(1.1, L - 30);
    const sell = nice(perHour * time / HOUR);
    D.trees[id] = {
        id, name, fruit, type: 'tree', emoji, reqLevel: L, season: SEASONS[(i + 1) % 4],
        time: Math.round(time), sell, seedCost: nice(sell * 40),
        xp: Math.round(L <= 30 ? L * L * 1.6 + 10 : time / HOUR * L * 160 + L * 30)
    };
});

/* ---------- animals: home | emoji | level | product | product emoji ---------- */
rows(`
Goose Yard|🪿|4|Goose Egg|🥚
Turkey Run|🦃|6|Turkey Feather|🪶
Donkey Stable|🫏|8|Donkey Milk|🥛
Trout Pond|🐟|10|Trout|🐟
Deer Park|🦌|12|Antler|🦴
Ostrich Field|🐦|14|Ostrich Egg|🥚
Crab Pots|🦀|15|Crab|🦀
Shrimp Tank|🦐|18|Shrimp|🦐
Yak Meadow|🐂|22|Yak Butter|🧈
Buffalo Wallow|🐃|25|Buffalo Milk|🥛
Oyster Beds|🦪|27|Pearl|⚪
Peacock Garden|🦚|30|Peacock Plume|🪶
Lobster Traps|🦞|34|Lobster|🦞
Camel Camp|🐫|38|Camel Milk|🥛
Reindeer Lodge|🦌|41|Reindeer Wool|🧶
Octopus Reef|🐙|44|Ink|⚫
Swan Lake|🦢|48|Swan Down|🪶
Koi Temple|🎏|52|Koi Scale|🔶
Sturgeon Pool|🐠|56|Caviar|🫙
Golden Goose Roost|🪿|62|Golden Egg|🥇
Moon Rabbit Burrow|🐇|68|Moon Fur|🌙
Unicorn Glade|🦄|76|Unicorn Hair|🌈
Phoenix Aerie|🐦‍🔥|84|Phoenix Feather|🔥
Griffin Cliff|🦅|91|Griffin Quill|🪶
Dragon Lair|🐉|100|Dragon Scale|🐲
`).forEach(([name, emoji, level, product, icon]) => {
    const id = slug(name), output = slug(product);
    const L = +level;
    const time = L <= 30 ? 6000 + L * L * 350 : Math.min(3 * HOUR, 6 * MIN * Math.pow(1.05, L - 30));
    const perHour = L <= 30 ? 9000 * Math.pow(1.22, L - 2) : 2000000 * Math.pow(1.1, L - 30);
    const sell = nice(perHour * time / HOUR);
    D.products[output] = { name: product, emoji: icon, sell };
    D.animals[id] = {
        id, name, emoji, output, reqLevel: L, time: Math.round(time), seedCost: nice(sell * 80),
        xp: Math.round(L <= 30 ? L * L * 2 + 10 : time / HOUR * L * 200 + L * 40)
    };
});

/* ---------- recipes: machine | emoji | product | product emoji | ingredients ---------- */
const unlockOf = {}, valueOf = {};
for (const group of [D.crops, D.trees]) for (const [k, c] of Object.entries(group)) { unlockOf[k] = c.reqLevel; valueOf[k] = c.sell; }
for (const a of Object.values(D.animals)) { unlockOf[a.output] = a.reqLevel; valueOf[a.output] = D.products[a.output].sell; }
for (const m of Object.values(D.machines)) { unlockOf[m.output] = Math.max(m.reqLevel, unlockOf[m.input] || 0); valueOf[m.output] = D.products[m.output].sell; }

rows(`
Salad Bar|🥗|Garden Salad|🥗|lettuce:2 cucumber:1
Bread Oven|🍞|Bread|🍞|flour:2
Juice Stand|🧃|Carrot Juice|🧃|carrot:3
Pickle Barrel|🥒|Pickles|🥒|cucumber:3
Butter Churn|🧈|Goat Butter|🧈|goat_milk:2
Soup Pot|🍲|Vegetable Soup|🍲|carrot:1 onion:1 potato:1
Noodle Bench|🍜|Egg Noodles|🍜|flour:1 egg:2
Sauce Kettle|🥫|Tomato Sauce|🥫|tomato:3 garlic:1
Popcorn Cart|🍿|Popcorn|🍿|corn:3
Pie Oven|🥧|Apple Pie|🥧|apple:3 flour:1 egg:1
Fry Stall|🍟|French Fries|🍟|potato:4 sunflower:1
Tofu Vat|⬜|Tofu|⬜|soybean:3
Smoothie Blender|🥤|Berry Smoothie|🥤|blueberry:2 banana:2
Bakery|🥐|Croissant|🥐|flour:2 goat_butter:1
Candle Bench|🕯️|Candle|🕯️|honeycomb:1 lavender:2
Ramen Counter|🍜|Ramen|🍜|egg_noodles:1 mushroom:2 ginger:1
Soap Works|🧼|Lavender Soap|🧼|lavender:3 olive_oil:1
Pizza Oven|🍕|Pizza|🍕|flour:2 tomato_sauce:1 cheese:1
Taco Truck|🌮|Tacos|🌮|corn:3 chili:2 pork_trimmings:1
Sushi Bar|🍣|Sushi|🍣|rice:2 trout:1
Ice Cream Maker|🍨|Ice Cream|🍨|milk:1 sugar:1 strawberry:2
Cake Studio|🎂|Celebration Cake|🎂|flour:2 egg:3 sugar:1
Florist Table|💐|Bouquet|💐|rose:2 tulip:2
Tailor|🧥|Winter Coat|🧥|cloth:2 rabbit_wool:3
Chocolate Kitchen|🍫|Chocolate Bar|🍫|cocoa:2 sugar:1
Tea House|🫖|Chai|🫖|tea_leaf:2 cinnamon:1 goat_milk:1
Cannery|🥫|Lobster Bisque|🥣|lobster:1 milk:1
Jeweller|💍|Pearl Necklace|📿|pearl:5
Curry House|🍛|Curry|🍛|black_rice:2 wasabi:1 coconut:2
Dessert Cart|🍮|Vanilla Custard|🍮|vanilla:1 milk:1 golden_egg:1
Cocktail Bar|🍹|Tropical Punch|🍹|dragon_fruit:2 passion_fruit:2 pineapple:3
Apothecary|⚗️|Ginseng Tonic|🧪|ginseng:3 honey:1
Dye House|🎨|Royal Dye|🎨|indigo:3 ink:2
Agave Distillery|🥂|Agave Spirit|🥃|blue_agave:4
Incense Workshop|🪔|Incense|🪔|frankincense:2 sandalwood:2
Spa Kitchen|🧴|Aloe Balm|🧴|aloe:3 camel_milk:1
Weaver|🧣|Cashmere Scarf|🧣|reindeer_wool:2 swan_down:1
Caviar House|🥄|Caviar Blini|🥞|caviar:1 flour:2 buffalo_milk:1
Silk Atelier|👘|Silk Scarf|🧣|raw_silk:2 royal_dye:1
Luthier|🎻|Violin|🎻|ebony:3 silk_scarf:1
Fusion Kitchen|🍱|Imperial Banquet|🍱|sushi:1 black_garlic:2 caviar:1
Cider Mill|🍎|Golden Cider|🍺|golden_apple:4
Moon Bakery|🥮|Mooncake|🥮|moon_peach:3 golden_egg:1 moonflower:2
Gem Cutter|💠|Crystal Ornament|💠|crystal_cherry:2 crystal_berry:2
Perfume Atelier|🌸|Royal Perfume|🌸|royal_jasmine:3 sandalwood:2
Spice Bazaar|🏺|Star Spice|🏺|star_anise:2 cardamom:2 saffron:2
Dream Weaver|🕸️|Dream Silk|🎐|cloud_cotton:3 unicorn_hair:1
Alchemist|🔮|Elixir of Youth|🔮|phoenix_feather:1 snow_lotus:3
Armoury|🛡️|Dragon Shield|🛡️|dragon_scale:2 ebony:4
Star Kitchen|🌠|Galaxy Feast|🌠|galaxy_grape:2 celestial_rice:2 world_fruit:1
Royal Workshop|👑|Crown of Harvest|👑|dragon_scale:3 diamond_strawberry:3 phoenix_feather:2
`).forEach(([name, emoji, product, icon, list]) => {
    const id = slug(name), output = slug(product);
    const inputs = Object.fromEntries(list.split(' ').map(x => { const [k, n] = x.split(':'); return [k, +n]; }));
    for (const k of Object.keys(inputs)) if (!(k in valueOf)) throw new Error(`${name}: unknown ingredient ${k}`);
    const L = Math.min(100, Math.max(...Object.keys(inputs).map(k => unlockOf[k])) + 1);
    const count = Object.keys(inputs).length;
    const sell = nice(Object.entries(inputs).reduce((sum, [k, n]) => sum + valueOf[k] * n, 0) * (1.6 + count * 0.25));
    unlockOf[output] = L;
    valueOf[output] = sell;
    D.products[output] = { name: product, emoji: icon, sell };
    D.machines[id] = {
        id, name, emoji, inputs, output, reqLevel: L,
        time: Math.round(Math.min(4 * HOUR, 5000 * Math.pow(1.095, L))), seedCost: nice(sell * 12), xp: L * L * 4 + 30
    };
});
for (const m of Object.values(D.machines)) m.inputs = m.inputs || { [m.input]: 1 };

/* ---------- late-game upgrades ---------- */
Object.assign(D.upgrades, {
    greenhouse: { name: 'Greenhouse', desc: 'Crops grow 45% faster', cost: 40000000, reqLevel: 40, speed: 0.55 },
    weather_tower: { name: 'Weather Tower', desc: 'Crops grow 55% faster', cost: 800000000, reqLevel: 60, speed: 0.45 },
    time_orchard: { name: 'Chrono Soil', desc: 'Crops grow 65% faster', cost: 20000000000, reqLevel: 85, speed: 0.35 },
    export_license: { name: 'Export Licence', desc: 'Everything sells for +50%', cost: 300000000, reqLevel: 45, all: 1.5 },
    royal_warrant: { name: 'Royal Warrant', desc: 'Everything sells for +100%', cost: 5000000000, reqLevel: 70, all: 2 },
    cosmic_brand: { name: 'Cosmic Brand', desc: 'Everything sells for +150%', cost: 80000000000, reqLevel: 90, all: 2.5 }
});
})(typeof GAME_DATA !== 'undefined' ? GAME_DATA : require('./data.js'));
