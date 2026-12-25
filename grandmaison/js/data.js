(function (root) {
const CATS = {
  watches: { tier: [0.7, 0.85, 1.05, 1.3], scar: 1.4, flood: 1.3, how: 'Best when rare and very expensive. Waiting lists do wonders.', name: 'Watches', one: 'watch', market: 1.2e9, cap: 0.9e6, capCost: 0.8, capTime: 3, start: 1.6e6, swing: 1.3, decay: 0.6, cogs: 1, icon: 'Slow craft. Few pieces, and the best gain value for decades.' },
  bags: { tier: [0.8, 0.95, 1.15, 1.05], scar: 1.2, flood: 1.2, how: 'Best at a luxury price, a little hard to get.', name: 'Bags', one: 'bag', market: 1.5e9, cap: 1e6, capCost: 0.5, capTime: 2, start: 0.9e6, swing: 1, decay: 1.2, cogs: 1, icon: 'Keep a good bag hard to get and it can become an icon.' },
  fragrance: { tier: [0.95, 1.05, 1.12, 0.55], scar: 0.7, flood: 1.1, how: 'Best in fine stores at a luxury price. A bottle can only cost so much.', name: 'Fragrance', one: 'fragrance', market: 1.6e9, cap: 2e6, chan: true, capCost: 0.12, capTime: 1, start: 0.6e6, swing: 0.5, decay: 1.6, cogs: 0.75, icon: 'Easy money and big reach. Sell it everywhere and the whole house looks cheaper.' },
  rtw: { tier: [0.9, 1.05, 1.12, 0.8], scar: 0.8, flood: 1.1, how: 'Best a little scarce: what doesn’t sell this season is lost.', name: 'Ready-to-wear', one: 'collection', market: 2.2e9, cap: 1.2e6, capCost: 0.35, capTime: 1, start: 0.8e6, swing: 1, decay: 5, cogs: 1.3, icon: 'Two shows a year. Thin profits, but a great show lifts everything else.' },
  jewelry: { tier: [0.6, 0.85, 1.05, 1.3], scar: 1, flood: 1.1, how: 'Best at the highest price. Nobody wants a cheap diamond.', name: 'Jewelry', one: 'jewel', market: 1.7e9, cap: 0.9e6, capCost: 0.6, capTime: 2, start: 1.5e6, swing: 1.2, decay: 0.7, cogs: 1.2, icon: 'Stones go up and down in price. Buy well, and make one-off pieces for private clients.' },
  eyewear: { tier: [1, 1.35, 1, 0.45], scar: 0.3, flood: 0.75, how: 'Best in good shops at a premium or luxury price, on many faces.', name: 'Eyewear', one: 'pair of glasses', market: 0.9e9, cap: 1.4e6, chan: true, capCost: 0.15, capTime: 1, start: 0.5e6, swing: 0.7, decay: 2, cogs: 0.65, icon: 'Lives off fame. Put it on the right face and everyone wants the same pair.' },
  slg: { tier: [1.05, 1.45, 0.95, 0.45], scar: 0.2, flood: 0.25, shelf: true, how: 'Best at a premium price and always available: it is the first thing people buy from you.', name: 'Small leather goods', one: 'small leather piece', market: 0.9e9, cap: 1e6, capCost: 0.35, capTime: 1, start: 0.5e6, swing: 0.8, decay: 1.4, cogs: 0.85, icon: 'Wallets and card holders for people who can’t have the bag yet. Every bag icon sells more of them.' },
  footwear: { tier: [0.9, 1.4, 1, 0.6], scar: 0.2, flood: 0.3, shelf: true, how: 'Best at a luxury price with every size on the shelf. Nobody waits for a shoe.', name: 'Footwear', one: 'shoe', market: 1.2e9, cap: 1e6, capCost: 0.4, capTime: 1, start: 0.8e6, swing: 1, decay: 2.2, cogs: 1.1, icon: 'Sandals sell in summer, boots in winter. You need a shoe for every season.' },
  accessories: { tier: [0.95, 1.1, 1.1, 0.6], scar: 0.2, flood: 0.3, shelf: true, how: 'Best at a luxury price and always available: people need the present today.', name: 'Fashion accessories', one: 'accessory', market: 0.8e9, cap: 0.9e6, capCost: 0.3, capTime: 1, start: 0.5e6, swing: 0.8, decay: 1.6, cogs: 0.9, icon: 'Scarves, ties, hats and gloves. The world’s favourite gift, so winter is everything.' },
  beauty: { tier: [1.1, 1.4, 0.95, 0.35], scar: 0.2, flood: 0.35, how: 'Best at a premium price in good shops. People buy it every month.', name: 'Beauty & grooming', one: 'beauty product', market: 2.2e9, cap: 2e6, chan: true, capCost: 0.12, capTime: 1, start: 0.8e6, swing: 0.3, decay: 1.2, cogs: 0.6, icon: 'People who love a cream buy it for life. Loyal customers grow slowly, and leave fast.' },
  home: { tier: [0.75, 1, 1.18, 0.85], scar: 0.7, flood: 0.8, how: 'Best at a luxury price. Few people buy two sofas.', name: 'Home & living', one: 'home piece', market: 0.9e9, cap: 0.9e6, capCost: 0.4, capTime: 2, start: 0.7e6, swing: -0.4, decay: 0.8, cogs: 1.05, icon: 'When times are hard, people stay in and buy a beautiful lamp. Heritage helps.' },
  writing: { tier: [0.6, 0.85, 1.05, 1.3], scar: 1.3, flood: 1.1, how: 'Best rare and very expensive. Collectors love a low number.', name: 'Writing instruments', one: 'pen', market: 0.6e9, cap: 0.8e6, capCost: 0.5, capTime: 2, start: 0.5e6, swing: 0.6, decay: 0.4, cogs: 0.95, icon: 'A small, quiet world that shrinks a little every year, but nothing builds heritage like it.' },
  champagne: { tier: [0.8, 1.05, 1.2, 0.8], scar: 0.3, flood: 0.35, shelf: true, how: 'Best at a luxury price with full cellars: a party can’t wait.', name: 'Champagne', one: 'champagne', market: 1e9, cap: 1e6, capCost: 0.6, capTime: 3, start: 3e6, swing: 0.9, decay: 0, cogs: 0.85, need: 45, icon: 'Every harvest is different, and bottles get better with age. You need patience.' },
  hotels: { tier: [0.6, 0.85, 1.1, 1.45], scar: 0.2, flood: 0.3, shelf: true, how: 'Best expensive and open: an empty room earns nothing. Truly desirable houses can ask ultra prices.', name: 'Hotels', one: 'hotel', market: 1.5e9, cap: 1.2e6, capCost: 0.9, capTime: 3, start: 8e6, swing: 1.1, decay: 0.5, cogs: 1.35, need: 55, icon: 'Each hotel opens in a new place, and every one of them counts. Very expensive, very beautiful.' },
  yachts: { tier: [0.3, 0.6, 1, 1.45], scar: 1.4, flood: 1.4, how: 'Best very rare and very expensive. Say no often.', name: 'Yachts', one: 'yacht', market: 0.9e9, cap: 1.5e6, capCost: 1, capTime: 4, start: 1.2e7, swing: 1.8, decay: 0.6, cogs: 1.55, need: 65, icon: 'A handful of clients in the whole world. In a boom they all call at once.' }
};
// What you choose when you create something: two questions per category.
// up = rating, need = desirability, cost = multiplier, icon = how easily it becomes an icon, style = the fashion it suits
const o = (id, name, x) => ({ id, name, up: 0, need: 0, cost: 1, icon: 1, ...x });
const MAKE = {
  jewelry: { cost: 1.6e5, time: 3, asks: ['The piece', 'The stone'], hot: 'kind', hotText: n => `The jewel of the year: <b>${n}</b>.`, kind: [o('ring', 'Ring', { icon: 1.1 }), o('necklace', 'Necklace'), o('earrings', 'Earrings', { icon: 0.8 }), o('bracelet', 'Bracelet', { icon: 1.5 }), o('high', 'One-off high jewelry', { up: 8, need: 58, cost: 5, icon: 0.4 }), o('cuff', 'Wide cuff', { icon: 1.4, cost: 1.2 }), o('chain', 'Chain', { icon: 1.2 })],
    alt: [o('gold', 'No stone, only metal', { cost: 0.7 }), o('sapphire', 'Sapphires', { up: 4, cost: 1.4 }), o('emerald', 'Emeralds', { up: 6, cost: 1.8 }), o('diamond', 'Diamonds', { up: 8, cost: 2.4 })] },
  eyewear: { cost: 0.8e5, time: 1, asks: ['The frame', 'The face'], hot: 'kind', hotText: n => `Everyone wants <b>${n}</b> glasses.`, kind: [o('aviator', 'Aviator', { icon: 1.3 }), o('cat', 'Cat-eye'), o('round', 'Round'), o('over', 'Oversized', { icon: 0.8 }), o('square', 'Square', { icon: 1.1 })],
    alt: [o('none', 'No face', { cost: 0.8 }), o('model', 'A model', { up: 3, cost: 1.5 }), o('star', 'A film star', { up: 6, cost: 4, fame: 4 })] },
  slg: { cost: 0.6e5, time: 1, asks: ['The piece', 'The finish'], hot: 'kind', hotText: n => `In every pocket this year: <b>${n}</b>.`, kind: [o('card', 'Card holder'), o('wallet', 'Long wallet', { icon: 1.1 }), o('key', 'Key ring', { icon: 0.7 }), o('pouch', 'Pouch')],
    alt: [o('plain', 'Plain and quiet', { up: 3 }), o('mono', 'Your monogram', { sell: 1.3, image: -4 }), o('colour', 'Colour of the season', { up: 6, fade: 1.8 })] },
  footwear: { cost: 1e5, time: 1, asks: ['The shoe', 'The making'], kind: [o('pump', 'Pump', { style: 'opulent', season: [1, 1, 1, 1.1], icon: 1.3 }), o('loafer', 'Loafer', { style: 'classic', season: [1.1, 0.9, 1.1, 0.95], icon: 1.2 }), o('sneaker', 'Sneaker', { style: 'street', season: [1.05, 1.05, 1, 0.95], icon: 0.9 }), o('sandal', 'Sandal', { style: 'minimal', season: [1.2, 1.45, 0.6, 0.45] }), o('boot', 'Boot', { style: 'avant', season: [0.7, 0.5, 1.4, 1.4] })],
    alt: [o('glued', 'Factory sole', { cost: 0.7, up: -4 }), o('blake', 'Stitched sole', { cost: 1.2, up: 2 }), o('hand', 'Made by hand', { cost: 2.4, up: 8 })] },
  accessories: { cost: 0.7e5, time: 1, asks: ['The piece', 'The pattern'], hot: 'alt', hotText: n => `The pattern of the year is <b>${n}</b>.`, kind: [o('scarf', 'Silk scarf', { icon: 1.6 }), o('tie', 'Tie'), o('hat', 'Hat', { icon: 0.8 }), o('gloves', 'Gloves', { icon: 0.7 }), o('belt', 'Belt', { icon: 1.2 })],
    alt: [o('horses', 'Bridles', {}), o('flowers', 'Flowers', {}), o('geometry', 'Geometry', {}), o('sea', 'Waves', {}), o('dots', 'Dots', {})] },
  beauty: { cost: 1.4e5, time: 2, asks: ['The product', 'The promise'], hot: 'alt', hotText: n => `In beauty, people believe in <b>${n}</b>.`, kind: [o('lipstick', 'Lipstick', { icon: 1.5 }), o('cream', 'Face cream', { icon: 1.2, cost: 1.4, up: 2 }), o('powder', 'Powder'), o('shave', 'Shaving set', { icon: 0.8 })],
    alt: [o('science', 'Science', { cost: 1.4, up: 2 }), o('nature', 'Nature', {}), o('glamour', 'Glamour', {}), o('ritual', 'Ritual', {})] },
  home: { cost: 1e5, time: 2, asks: ['The piece', 'The maker'], hot: 'kind', hotText: n => `For the home, people want: <b>${n}</b>.`, kind: [o('candle', 'Candle', { cost: 0.6 }), o('china', 'Dinner service', { icon: 1.2 }), o('lamp', 'Lamp', { icon: 1.4 }), o('chair', 'Armchair', { cost: 1.6, icon: 1.5, up: 2 }), o('blanket', 'Blanket', { icon: 1.1 })],
    alt: [o('own', 'Your own workshop', {}), o('old', 'An old manufacture', { cost: 1.8, up: 5 }), o('arch', 'A famous architect', { cost: 3, up: 8 })] },
  writing: { cost: 0.7e5, time: 2, asks: ['The pen', 'The material'], hot: 'alt', hotText: n => `Collectors are after pens in <b>${n}</b>.`, kind: [o('fountain', 'Fountain pen', { icon: 1.5, up: 2 }), o('ball', 'Ballpoint', { cost: 0.7, up: -2 }), o('limited', 'Numbered edition', { cost: 2.6, up: 8, need: 40, icon: 0.8 })],
    alt: [o('resin', 'Black resin', {}), o('silver', 'Silver', { cost: 1.5, up: 2 }), o('lacquer', 'Lacquer', { cost: 2, up: 4 })] },
  champagne: { cost: 2.4e5, time: 4, asks: ['The wine', 'Time in the cellar'], kind: [o('blend', 'House blend', { icon: 1.1 }), o('rose', 'Rosé', { up: 2, cost: 1.2 }), o('vintage', 'Vintage', { up: 4, cost: 1.6, harvest: 2, icon: 1.2 }), o('prestige', 'Prestige cuvée', { up: 9, cost: 3.2, need: 65, harvest: 1.5, icon: 1.6 })],
    alt: [o('short', 'One year', { up: -3 }), o('mid', 'Three years', { up: 5, cost: 1.4, wait: 8 }), o('long', 'Six years', { up: 12, cost: 2, wait: 20 })] },
  hotels: { cost: 2.5e6, time: 6, asks: ['The place', 'The building'], hot: 'kind', hotText: n => `Everyone is going to <b>${n}</b>.`, place: true, kind: [o('paris', 'Paris', { cost: 1.5, up: 3 }), o('venice', 'Venice', { cost: 1.3, up: 3 }), o('istanbul', 'Istanbul', { up: 2 }), o('kyoto', 'Kyoto', { up: 2 }), o('marrakech', 'Marrakech', { cost: 0.8 }), o('maldives', 'The Maldives', { cost: 1.4, up: 4 }), o('newyork', 'New York', { cost: 1.6, up: 3 }), o('alps', 'The Alps', { cost: 1.1, up: 2 })],
    alt: [o('small', 'Twenty rooms', { cost: 0.7, up: 3 }), o('palace', 'An old palace', { cost: 1.6, up: 7 }), o('tower', 'A new building', { cost: 1.1 })] },
  yachts: { cost: 3e6, time: 6, asks: ['The yacht', 'The interior'], hot: 'kind', hotText: n => `The talk of the harbour: <b>${n}</b>.`, kind: [o('sail', 'Sailing yacht', { icon: 1.2, up: 2 }), o('run', 'Wooden runabout', { cost: 0.5, icon: 1.6 }), o('motor', 'Motor yacht'), o('super', 'Superyacht', { cost: 3, up: 9, need: 78 })],
    alt: [o('teak', 'Teak and brass', {}), o('white', 'White leather', { cost: 1.2, up: 2 }), o('house', 'By your creative director', { cost: 1.6, up: 5 })] }
};
const CAT = Object.keys(CATS), OPENING = CAT.filter(c => !CATS[c].need);
const ROLES = {
  heir: { name: 'The Heir', line: 'Your grandmother’s house was once the talk of Europe.', perk: 'Deep heritage, and it grows twice as fast', catch: 'A tired brand, old debts, and a family that wants its share', cash: 1.6e6, D: 34, A: 24, H: 68, craft: 48 },
  artisan: { name: 'The Artisan', line: 'Thirty years at the bench. Now your own name is on the door.', perk: 'Superb craft from day one, for far less money', catch: 'Little cash, and workshops grow slowly', cash: 1.1e6, D: 40, A: 10, H: 12, craft: 78 },
  financier: { name: 'The Financier', line: 'You have bought and sold everything except beauty.', perk: 'Lots of cash, cheap loans, takeovers 20% cheaper', catch: 'Creative people don’t trust you: designers cost more and give you less', cash: 6e6, D: 28, A: 14, H: 8, craft: 40 },
  designer: { name: 'The Designer', line: 'The critics call you a genius. You agree.', perk: 'You design your first house yourself, for free, and brilliantly', catch: 'Expensive tastes: everything costs 12% more to make', cash: 1.4e6, D: 36, A: 20, H: 6, craft: 52 },
  celebrity: { name: 'The Celebrity', line: 'Forty million people already know your face.', perk: 'Everyone knows you, and advertising works 50% better', catch: 'No heritage, and critics who don’t take you seriously', cash: 2.2e6, D: 32, A: 58, H: 0, craft: 36 },
  merchant: { name: 'The Merchant', line: 'You can feel a good street corner from the taxi.', perk: 'Boutiques cost 40% less, and you start with one more', catch: 'Workshops learn slowly', cash: 2e6, D: 32, A: 20, H: 14, craft: 38 }
};
const REGIONS = {
  eu: { name: 'Europe', w: y => 1.1, taste: { watches: 1, bags: 1, fragrance: 1.1, rtw: 1.2, jewelry: 1, eyewear: 1.1, slg: 0.9, footwear: 1.1, accessories: 1.3, beauty: 1, home: 1.3, writing: 1.2, champagne: 1.4, hotels: 1.2, yachts: 1.2 } },
  am: { name: 'Americas', w: y => 1.1, taste: { watches: 0.8, bags: 1.1, fragrance: 1.1, rtw: 1.1, jewelry: 1.1, eyewear: 1.2, slg: 1, footwear: 1.2, accessories: 0.8, beauty: 1.1, home: 1.1, writing: 0.9, champagne: 1, hotels: 1.1, yachts: 1.2 } },
  as: { name: 'Asia', w: y => 0.6 + Math.min(1.4, Math.max(0, y - 1995) * 0.055), taste: { watches: 1.3, bags: 1.3, fragrance: 0.7, rtw: 0.9, jewelry: 1.2, eyewear: 0.9, slg: 1.4, footwear: 0.9, accessories: 1, beauty: 1.3, home: 0.7, writing: 1.1, champagne: 0.8, hotels: 1, yachts: 0.6 } },
  me: { name: 'Middle East', w: y => 0.25 + Math.min(0.6, Math.max(0, y - 1998) * 0.025), taste: { watches: 1.2, bags: 0.9, fragrance: 1.6, rtw: 0.8, jewelry: 1.5, eyewear: 0.9, slg: 0.8, footwear: 0.9, accessories: 0.8, beauty: 1, home: 1, writing: 1, champagne: 0.2, hotels: 1.3, yachts: 1.6 } }
};
const STORE = { reach: [0, 1, 2.5, 5, 9, 15], cost: [0.25e6, 1.4e6, 1e7, 8e7, 4.5e8], time: [1, 1, 2, 4, 6], names: ['No boutique', 'One boutique', 'A flagship', 'The great cities', 'Every capital', 'On every avenue'] };
// need = desirability people expect at that price
const PRICES = [
  { name: 'Accessible', need: 0, cogs: 0.5, sell: 1.12, image: -7 }, { name: 'Premium', need: 28, cogs: 0.4, sell: 1, image: 0 },
  { name: 'Luxury', need: 52, cogs: 0.31, sell: 0.92, image: 4 }, { name: 'Ultra', need: 76, cogs: 0.23, sell: 0.8, image: 8 }
];
// how much of the demand you make
const VOLUMES = [
  { name: 'Rare', make: 0.5, note: 'half of what you could sell' }, { name: 'Selective', make: 0.8, note: 'a short waiting list' },
  { name: 'Available', make: 1, note: 'nobody waits' }, { name: 'Everywhere', make: 1.4, note: 'and the rest at a discount' }
];
// for fragrance: where it is sold
const CHANNELS = [
  { name: 'Own boutiques', reach: 0.05, cut: 0, image: 6, note: 'only in your shops' }, { name: 'Fine stores', reach: 0.3, cut: 0.3, image: 2, note: 'only the best department stores' },
  { name: 'Good shops', reach: 0.65, cut: 0.38, image: -5, note: 'specialist shops on every high street' }, { name: 'Everywhere', reach: 1, cut: 0.42, image: -15, note: 'airports, chemists, online' }
];
const CRAFTS = [{ name: 'Basic', aim: 32, cost: 0 }, { name: 'Good', aim: 54, cost: 0.1 }, { name: 'Fine', aim: 75, cost: 0.25 }, { name: 'Exceptional', aim: 95, cost: 0.48 }];
const MARKETING = [{ name: 'None', gain: 0, share: 0, min: 0 }, { name: 'Quiet', gain: 1.4, share: 0.04, min: 5e4 }, { name: 'Campaign', gain: 2.8, share: 0.09, min: 1.6e5 }, { name: 'Global stars', gain: 4.6, share: 0.16, min: 9e5 }];
const UNSOLD = [{ name: 'Keep in the archive', back: 0, image: 0 }, { name: 'Private sale', back: 0.3, image: -3 }, { name: 'Outlet', back: 0.5, image: -9 }];
const STYLES = { minimal: 'Minimal', opulent: 'Opulent', avant: 'Avant-garde', classic: 'Classic', street: 'Street' };

const WATCHES = [
  { id: 'dress', name: 'Dress watch', need: 0, up: 0, time: 3, cost: 1.2e5, icon: 1 }, { id: 'diver', name: 'Diver', need: 0, up: 3, time: 3, cost: 1.8e5, icon: 1.2 },
  { id: 'chrono', name: 'Chronograph', need: 1, up: 9, time: 4, cost: 3.5e5, icon: 1.2 }, { id: 'sport', name: 'Steel sports watch', need: 1, up: 7, time: 4, cost: 3.5e5, icon: 1.6 }, { id: 'grand', name: 'Grand complication', need: 3, up: 20, time: 6, cost: 2e6, icon: 1.4 }
];
const MOVEMENTS = [{ name: 'Bought-in movement', cost: 0, time: 0 }, { name: 'Modified movement', cost: 5e5, time: 4 }, { name: 'In-house movement', cost: 3e6, time: 6 }, { name: 'Grand complications', cost: 1.6e7, time: 8 }];
const BAGS = [{ id: 'top', name: 'Top handle', icon: 1.4 }, { id: 'shoulder', name: 'Shoulder bag', icon: 1.1 }, { id: 'tote', name: 'Tote', icon: 0.8 }, { id: 'clutch', name: 'Clutch', icon: 0.7 }, { id: 'back', name: 'Backpack', icon: 0.9 }];
const LEATHERS = [{ id: 'calf', name: 'Smooth calf', up: 0, need: 0, cost: 1 }, { id: 'grain', name: 'Grained bull', up: 4, need: 0, cost: 1.5 }, { id: 'exotic', name: 'Exotic', up: 9, need: 50, cost: 3 }];
const FAMILIES = { fresh: 'something fresh', floral: 'something floral', warm: 'something warm and sweet', smoky: 'something dark and smoky' };
const NOTES = {
  top: [['Bergamot', 'fresh'], ['Neroli', 'floral'], ['Pink pepper', 'smoky'], ['Fig leaf', 'fresh'], ['Mandarin', 'warm']],
  heart: [['Rose', 'floral'], ['Iris', 'floral'], ['Sea salt', 'fresh'], ['Incense', 'smoky'], ['Tonka', 'warm']],
  base: [['Vetiver', 'fresh'], ['Sandalwood', 'warm'], ['Leather', 'smoky'], ['Vanilla', 'warm'], ['White musk', 'floral']]
};
// how two families get on when they meet in a bottle
const HARMONY = { fresh: { fresh: 1, floral: 6, warm: -3, smoky: 5 }, floral: { fresh: 6, floral: 1, warm: 5, smoky: 2 }, warm: { fresh: -3, floral: 5, warm: 0, smoky: 7 }, smoky: { fresh: 5, floral: 2, warm: 7, smoky: -5 } };
const THEMES = [['Bare essentials', 'minimal'], ['White on white', 'minimal'], ['The empty room', 'minimal'], ['A night at the opera', 'opulent'], ['Gold and velvet', 'opulent'], ['The last tsarina', 'opulent'], ['Broken geometry', 'avant'], ['Clothes for robots', 'avant'], ['Inside out', 'avant'],
  ['Savile Row revisited', 'classic'], ['The country weekend', 'classic'], ['Navy and camel', 'classic'], ['Concrete summer', 'street'], ['Night bus', 'street'], ['Skate park couture', 'street']];
const SHOWS = [{ name: 'Showroom', cost: 5e4, buzz: 0.4, note: 'buyers and a few critics' }, { name: 'Runway', cost: 3.5e5, buzz: 1, note: 'the full fashion week' }, { name: 'Spectacle', cost: 2.5e6, buzz: 1.8, note: 'the whole world watches, good or bad' }];

const PNAMES = {
  watches: ['Meridian', 'Solstice', 'Regatta', 'Équinoxe', 'Nocturne', 'Altitude', 'Pavillon', 'Tangente', 'Orée', 'Minuit', 'Cap Nord', 'Sextant', 'Heure Bleue', 'Perpetua', 'Lunaire'],
  bags: ['Colette', 'Sidonie', 'Margaux', 'Vendôme', 'Rive', 'Odile', 'Petit Palais', 'Clémence', 'Bastille', 'Apolline', 'Le Carré', 'Ondine', 'Faubourg', 'Josette', 'Passerelle'],
  jewelry: ['Étoile', 'Serment', 'Lierre', 'Soleil', 'Rivière', 'Coup de Foudre', 'Plume', 'Éternelle', 'Constellation Neuf', 'Muguet', 'Panache', 'Goutte'], eyewear: ['Matinée', 'Cinéma', 'Riviera', 'Incognito', 'Boulevard', 'Zénith 7', 'Corniche', 'Paparazzi', 'Cabrio', 'Midi'],
  slg: ['Le Petit', 'Poche', 'Billet Doux', 'Carnet', 'Monnaie', 'Le Mince', 'Ticket', 'Clef', 'Écrin', 'Pli'], footwear: ['Trottoir', 'Romy', 'Pas de Deux', 'Marcello', 'Pavé', 'Coralie', 'Bitume', 'Balade', 'Tango', 'Escale'],
  accessories: ['Grand Prix', 'Volute', 'Jardin d’Hiver', 'Brise', 'Parade', 'Le Tour', 'Cavalcade', 'Oiseau', 'Ruban', 'Labyrinthe'], beauty: ['Rouge Premier', 'Teint de Soie', 'Éclat', 'Minuit Dix', 'Peau Neuve', 'Le Rituel', 'Bonne Mine', 'Absolu', 'Nude 01', 'Crème Royale'],
  home: ['Foyer', 'Veranda', 'La Table', 'Lumen', 'Dimanche Matin', 'Bibliothèque', 'Orangerie', 'Chalet', 'Nuit Blanche', 'Salon Vert'], writing: ['Virgule', 'Signature', 'Encre Noire', 'Diplomate', 'Correspondance', 'Majuscule', 'Romancier', 'Paragraphe'],
  champagne: ['Cuvée Première', 'Grande Année 1', 'Perle', 'Blanc Secret', 'La Réserve', 'Cuvée Lumière', 'Minuit Pile', 'Clos du Roi'], hotels: ['The Residence', 'Le Palais', 'The Garden House', 'La Villa', 'The Lodge', 'Le Refuge', 'The Pavilion', 'La Maison Blanche'], yachts: ['Aurora', 'Sirocco', 'Mistral', 'Calypso', 'Belle Époque', 'Zephyr', 'Odyssée', 'Santa Lucia'],
  fragrance: ['Après Minuit', 'Sel de Mer', 'Fumée', 'Jardin Clos', 'Peau d’Ombre', 'Dimanche', 'Rouge Encre', 'Clair', 'La Fugue', 'Bois Perdu', 'Eau Secrète', 'Velours', 'Cendre', 'Amalfi 9', 'Le Premier Jour']
};
const HOUSES = ['Maison Aurelle', 'Valcourt', 'Orsini & Fils', 'Delacourt', 'Casa Moretti', 'Lindqvist', 'Hartwell', 'Sauvigny', 'Maison Kaya', 'Ferrand', 'Bellarmine', 'Aubrey & Stone'];
const COLORS = ['#d9541e', '#1f5b46', '#8c1c2c', '#1e3a6e', '#e2b23a', '#7a4a8c', '#2b8c94', '#c97b8e', '#3b3b3b', '#7d5a3a'];
const FIRST = 'Anouk Bastien Célia Dario Elif Florian Greta Hiro Ilaria Jonas Kerem Linnea Matteo Noor Oskar Paloma Quentin Rosalba Soren Tilda Umberto Viola Wim Ximena Yuna Zeno'.split(' ');
const LAST = 'Abravanel Brandvold Castellane Duvernay Eskildsen Farrugia Grimbert Holloway Iversen Jourdain Karaca Lazzarotto Montclar Nakahara Oberlin Pellisson Quillard Roccaforte Saavedra Tervonen Ulvaeus Verhoest Wexcombe Yildizoglu Zamorani'.split(' ');
// your road to the top
const STEPS = [
  { name: 'A name again', text: 'Make your group worth $25 million', at: 2.5e7 }, { name: 'The talk of the town', text: 'Reach 60 desirability', d: 60 }, { name: 'More than one house', text: 'Own two houses', houses: 2 },
  { name: 'Serious money', text: 'Make your group worth $250 million', at: 2.5e8 }, { name: 'An icon', text: 'Create an icon', icons: 1 }, { name: 'The billion', text: 'Make your group worth $1 billion', at: 1e9 },
  { name: 'At the high table', text: 'Become one of the ten biggest groups', rank: 10 }, { name: 'The big three', text: 'Become one of the three biggest groups', rank: 3 }, { name: 'The Grand Maison', text: 'Become the biggest luxury group in the world', rank: 1 }
];
const data = { MAKE, OPENING, CATS, CAT, ROLES, REGIONS, STORE, PRICES, VOLUMES, CHANNELS, CRAFTS, MARKETING, UNSOLD, STYLES, WATCHES, MOVEMENTS, BAGS, LEATHERS, FAMILIES, NOTES, HARMONY, THEMES, SHOWS, PNAMES, HOUSES, COLORS, FIRST, LAST, STEPS };
if (typeof module !== 'undefined') module.exports = data; else root.Data = data;
})(this);
