(function (root) {
const CATS = {
  watches: { name: 'Watches', one: 'watch', market: 1.2e9, cap: 0.9e6, capCost: 0.8, capTime: 3, start: 1.6e6, swing: 1.3, decay: 0.6, cogs: 1, icon: 'Slow craft. Few pieces, and the best gain value for decades.' },
  bags: { name: 'Bags', one: 'bag', market: 1.5e9, cap: 1e6, capCost: 0.5, capTime: 2, start: 0.9e6, swing: 1, decay: 1.2, cogs: 1, icon: 'Keep a good bag hard to get and it can become an icon.' },
  fragrance: { name: 'Fragrance', one: 'fragrance', market: 1.6e9, cap: 2e6, capCost: 0.12, capTime: 1, start: 0.6e6, swing: 0.5, decay: 1.6, cogs: 0.75, icon: 'Easy money and big reach. Sell it everywhere and the whole house looks cheaper.' },
  rtw: { name: 'Ready-to-wear', one: 'collection', market: 2.2e9, cap: 1.2e6, capCost: 0.35, capTime: 1, start: 0.8e6, swing: 1, decay: 5, cogs: 1.3, icon: 'Two shows a year. Thin profits, but a great show lifts everything else.' }
};
const CAT = Object.keys(CATS);
const ROLES = {
  heir: { name: 'The Heir', line: 'Your grandmother’s house was once the talk of Europe.', perk: 'Deep heritage, and it grows twice as fast', catch: 'A tired brand, old debts, and a family that wants its share', cash: 1.6e6, D: 34, A: 24, H: 68, craft: 48 },
  artisan: { name: 'The Artisan', line: 'Thirty years at the bench. Now your own name is on the door.', perk: 'Superb craft from day one, for far less money', catch: 'Little cash, and workshops grow slowly', cash: 1.1e6, D: 40, A: 10, H: 12, craft: 78 },
  financier: { name: 'The Financier', line: 'You have bought and sold everything except beauty.', perk: 'Lots of cash, cheap loans, takeovers 20% cheaper', catch: 'Creative people don’t trust you: designers cost more and give you less', cash: 6e6, D: 28, A: 14, H: 8, craft: 40 },
  designer: { name: 'The Designer', line: 'The critics call you a genius. You agree.', perk: 'You design your first house yourself, for free, and brilliantly', catch: 'Expensive tastes: everything costs 12% more to make', cash: 1.4e6, D: 36, A: 20, H: 6, craft: 52 },
  celebrity: { name: 'The Celebrity', line: 'Forty million people already know your face.', perk: 'Everyone knows you, and advertising works 50% better', catch: 'No heritage, and critics who don’t take you seriously', cash: 2.2e6, D: 32, A: 58, H: 0, craft: 36 },
  merchant: { name: 'The Merchant', line: 'You can feel a good street corner from the taxi.', perk: 'Boutiques cost 40% less, and you start with one more', catch: 'Workshops learn slowly', cash: 2e6, D: 32, A: 20, H: 14, craft: 38 }
};
const REGIONS = {
  eu: { name: 'Europe', w: y => 1.1, taste: { watches: 1, bags: 1, fragrance: 1.1, rtw: 1.2 } },
  am: { name: 'Americas', w: y => 1.1, taste: { watches: 0.8, bags: 1.1, fragrance: 1.1, rtw: 1.1 } },
  as: { name: 'Asia', w: y => 0.6 + Math.min(1.4, Math.max(0, y - 1995) * 0.055), taste: { watches: 1.3, bags: 1.3, fragrance: 0.7, rtw: 0.9 } },
  me: { name: 'Middle East', w: y => 0.25 + Math.min(0.6, Math.max(0, y - 1998) * 0.025), taste: { watches: 1.2, bags: 0.9, fragrance: 1.6, rtw: 0.8 } }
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
  { name: 'Own boutiques', reach: 0.05, cut: 0, image: 6, note: 'only in your shops' }, { name: 'Fine stores', reach: 0.3, cut: 0.3, image: 2, note: 'the best department stores' },
  { name: 'Perfumeries', reach: 0.65, cut: 0.38, image: -5, note: 'every perfume shop' }, { name: 'Everywhere', reach: 1, cut: 0.42, image: -15, note: 'airports, chemists, online' }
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
const data = { CATS, CAT, ROLES, REGIONS, STORE, PRICES, VOLUMES, CHANNELS, CRAFTS, MARKETING, UNSOLD, STYLES, WATCHES, MOVEMENTS, BAGS, LEATHERS, FAMILIES, NOTES, HARMONY, THEMES, SHOWS, PNAMES, HOUSES, COLORS, FIRST, LAST, STEPS };
if (typeof module !== 'undefined') module.exports = data; else root.Data = data;
})(this);
