// The people and the times: rival bosses, brand promises, managers, eras, role powers and the bigger events.
// Every person in this file is invented.
(function (root) {
const GROUPS = {
  'LVMH': { boss: 'Étienne Vauclair', nature: 'collector', line: 'Collects houses the way others collect stamps. Never forgets a lost auction.' },
  'Kering': { boss: 'Solène Marchetti', nature: 'raider', line: 'If your designer is good, she already has their number.' },
  'Richemont': { boss: 'Hendrik van Roemer', nature: 'craftsman', line: 'Patient, polite and a little bored by fashion. Dangerous in watches and jewels.' },
  'Prada Group': { boss: 'Donata Belcredi', nature: 'craftsman', line: 'Reads philosophy, launches shoes, and is usually right one year too early.' },
  'Puig': { boss: 'Iñaki Casals', nature: 'showman', line: 'Charming, loud and everywhere. Believes there is no such thing as too much advertising.' },
  'Estée Lauder': { boss: 'Marjorie Thorne', nature: 'showman', line: 'Has never lost a department store counter, and doesn’t plan to.' },
  'L’Oréal': { boss: 'Bertrand Oriol', nature: 'copycat', line: 'His laboratories can make anything you make. By Thursday.' },
  'Swatch Group': { boss: 'Reto Zumsteg', nature: 'copycat', line: 'Owns the factories that half of your rivals buy from.' }
};
const NATURES = { collector: 'Buys houses', raider: 'Steals talent', craftsman: 'Launches great products', showman: 'Fights with advertising', copycat: 'Copies icons' };

// What a famous house asks of its owner. Keep the promise and its legend stays; break it and people notice.
const PROMISES = {
  'Rolex': { text: 'Never easy to get, never cheap, and nothing but watches.', rule: { maxVol: 1, minPrice: 2, only: 1 } },
  'Hermès': { text: 'Nothing leaves the workshop before it is perfect, and nobody hurries the workshop.', rule: { minAim: 2, maxVol: 1 }, ask: { H: 70, text: 'The family only talks to someone who owns a house with 70 heritage.' } },
  'Chanel': { text: 'A great creative director, always. Never in every shop.', rule: { minTalent: 68, maxChan: 1 }, ask: { D: 80, text: 'They only talk to someone who owns a house with 80 desirability.' } },
  'Patek Philippe': { text: 'Exceptional craft, for the next generation.', rule: { minAim: 3, only: 1 }, ask: { H: 60, text: 'The family only talks to someone who owns a house with 60 heritage.' } },
  'Audemars Piguet': { text: 'Always rare. The village would never forgive you.', rule: { maxVol: 1, minPrice: 2 } },
  'Louis Vuitton': { text: 'Never on sale. Not once, not ever.', rule: { noSale: 1, maxVol: 2 } },
  'Gucci': { text: 'Always something new. Nothing old may lead the shop window.', rule: { fresh: 58 } },
  'Dior': { text: 'A show worth crying at, every year.', rule: { show: 56 } },
  'Cartier': { text: 'The red box means a promise: fine craft at a proud price.', rule: { minAim: 2, minPrice: 2 } },
  'Tiffany & Co.': { text: 'The box is blue, and it is never discounted.', rule: { noSale: 1, minPrice: 2 } },
  'Van Cleef & Arpels': { text: 'Fairy tales need patience: exceptional craft.', rule: { minAim: 3 } },
  'Prada': { text: 'A mind behind every season: a talented creative director.', rule: { minTalent: 66 } },
  'Saint Laurent': { text: 'Dress the night, and be seen: keep the campaigns running.', rule: { minMk: 2 } },
  'Bottega Veneta': { text: 'No logo, no noise. Quiet advertising at most.', rule: { maxMk: 1 } },
  'Loro Piana': { text: 'People who know, know. No loud advertising.', rule: { maxMk: 1, minAim: 2 } },
  'Burberry': { text: 'The coat must never be everywhere again.', rule: { maxVol: 1 } },
  'Goyard': { text: 'No advertising, no website, no explanation.', rule: { maxMk: 0, maxVol: 1 } },
  'The Row': { text: 'Say less. Make it better.', rule: { maxMk: 1, minAim: 2 } },
  'Omega': { text: 'It has been to the Moon. Keep it famous.', rule: { minMk: 1, minAim: 2 } },
  'Dom Pérignon': { text: 'Only the good years. Never in quantity.', rule: { maxVol: 1, minPrice: 2 } },
  'Krug': { text: 'Never in quantity, and never in a hurry.', rule: { maxVol: 1, minAim: 2 } },
  'Aman': { text: 'Silence. Few rooms and no loud advertising.', rule: { maxVol: 1, maxMk: 1 } },
  'Ray-Ban': { text: 'On every face in the world: never too expensive.', rule: { maxPrice: 1 } },
  'Christian Louboutin': { text: 'The sole is a signature. Never a discount.', rule: { noSale: 1, minPrice: 2 } },
  'Montblanc': { text: 'A pen for life: fine craft.', rule: { minAim: 2 } },
  'La Mer': { text: 'The jar must stay a little unreasonable.', rule: { minPrice: 2 } },
  'Baccarat': { text: 'One flaw and it is broken again. Fine craft.', rule: { minAim: 2 } },
  'Riva': { text: 'Mahogany and patience: few boats, beautifully made.', rule: { maxVol: 1, minAim: 2 } },
  'Coach': { text: 'A good bag for a normal salary.', rule: { maxPrice: 1 } },
  'Versace': { text: 'If they don’t look up, it isn’t loud enough.', rule: { minMk: 2 } }
};

const FLAWS = {
  none: { name: 'No bad habits', note: 'and knows it, so costs more' }, greedy: { name: 'Greedy', note: 'makes a little more than is good for the name' }, timid: { name: 'Timid', note: 'puts off new creations' },
  vain: { name: 'Vain', note: 'loves expensive campaigns' }, stubborn: { name: 'Stubborn', note: 'never changes a price' }
};

// The times you live through. all / cats: how much people buy; price: how each price level sells; asia: weight of Asia;
// craft, icons, fame: what suddenly matters more; logo: how a loud logo is received
const ERAS = [
  { at: 1990, name: 'The old world', text: 'Luxury is a handful of streets in a handful of cities.' },
  { at: 1995, name: 'The logo craze', text: 'Everyone wants to be seen wearing a name. Loud sells, and cheaper prices are forgiven.', cats: { slg: 1.25, bags: 1.12, accessories: 1.1, eyewear: 1.15 }, price: [1.25, 1.15, 0.95, 0.85], logo: 3 },
  { at: 2001.75, name: 'Quiet airports', text: 'Nobody wants to fly. Perfume counters and hotels stand empty.', cats: { fragrance: 0.75, hotels: 0.6, champagne: 0.85 }, warn: 'Travellers are nervous. Airport shops report strange, empty mornings.' },
  { at: 2003, name: 'New money', text: 'Fortunes appear overnight, and they want the biggest one you have.', cats: { yachts: 1.4, watches: 1.2, champagne: 1.25, jewelry: 1.15 }, price: [0.9, 0.95, 1.05, 1.18] },
  { at: 2008.5, name: 'The crash', text: 'The banks are falling. People who still buy are ashamed of the bag. Debt is dangerous now.', all: 0.72, cats: { yachts: 0.5, watches: 0.8, home: 1.15 }, price: [0.8, 1, 1.05, 0.85], logo: -3, warn: 'Bankers are selling their boats. Nobody will say why.' },
  { at: 2010.5, name: 'The rise of Asia', text: 'The queue outside the shop in Paris now speaks Mandarin, and the best shop is no longer in Paris.', asia: 1.5, cats: { watches: 1.15, slg: 1.15, beauty: 1.1 } },
  { at: 2014, name: 'Screens and sneakers', text: 'A teenager with a telephone can make a shoe famous by dinner. Fame matters more than ever.', cats: { footwear: 1.35, eyewear: 1.15, beauty: 1.2, writing: 0.8 }, price: [1.05, 1.12, 1, 0.9], fame: 1, logo: 2 },
  { at: 2020, name: 'The empty streets', text: 'Every shop in the world is closed. People stay home, light a candle and wait.', all: 0.68, cats: { home: 1.7, beauty: 1.2, hotels: 0.35, rtw: 0.7, yachts: 1.2, champagne: 0.75 }, warn: 'A strange illness is in the news. Your shops are asking if they should worry.' },
  { at: 2021.5, name: 'Everything, now', text: 'The doors are open again, and everyone wants to make up for lost time.', all: 1.22, cats: { hotels: 1.3, jewelry: 1.15, watches: 1.15 }, price: [1, 1, 1.05, 1.12] },
  { at: 2024, name: 'Quiet luxury', text: 'Logos go to the back of the wardrobe. People turn the garment inside out and look at the seams.', craft: 1, price: [0.8, 0.95, 1.1, 1.08], logo: -5 },
  { at: 2028, name: 'Second life', text: 'Everything is resold. What keeps its price is loved, and what doesn’t is forgotten. Icons matter most.', icons: 1, cats: { watches: 1.12, bags: 1.12, beauty: 1.1 } },
  { at: 2033, name: 'The long view', text: 'People buy less, and keep it for life. Making too much of anything looks foolish.', craft: 1, all: 0.95, price: [0.75, 0.95, 1.1, 1.1], flood: 1, cats: { home: 1.15, hotels: 1.1 } },
  { at: 2040, name: 'After you', text: 'A new century of luxury, and your name is part of it.' }
];

// Something only you can do, once every two years, and three things you secretly want
const POWERS = {
  heir: { name: 'Open the archive', note: 'Every icon of this house shines again, and heritage grows.', always: 'Anniversary editions cost you half.', goals: [['Grandmother would smile', 'Reach 90 heritage'], ['Older than fashion', 'Keep an icon glowing for 25 years'], ['The name is ours again', 'Be worth $100 million, own it all and owe nothing']] },
  artisan: { name: 'Sit down at the bench', note: 'You make the next creation of this house yourself. It will be much better.', always: 'Better craft costs you less than half of what others pay.', goals: [['The hand is the signature', 'Create something rated 92 or more'], ['A school of hands', 'Reach 88 craft in three categories'], ['Nothing badly made', 'Be worth $1 billion with at least 75 craft everywhere']] },
  financier: { name: 'Call in a favour', note: 'For a year, purchases cost 25% less and closed doors open.', always: 'Takeovers are 20% cheaper, and loans too.', goals: [['The collector', 'Buy three famous brands'], ['From under their nose', 'Buy a brand from a rival group'], ['Buy low, sell high', 'Sell a house for more than $1 billion']] },
  designer: { name: 'Write a manifesto', note: 'Fashion changes its mind: the style of this house is what everyone wants.', always: 'You never run out of ideas.', goals: [['Standing ovation', 'Put on a show rated 85 or more'], ['The author', 'Create three icons in houses you design'], ['Thirty seasons', 'Put on 30 shows']] },
  celebrity: { name: 'Call your friends', note: 'By tonight, everyone is wearing this house.', always: 'Advertising builds fame 50% faster, and big stars work for half price.', goals: [['More famous than you', 'Bring a house to 92 fame'], ['Taken seriously', 'Reach 60 heritage'], ['The face of a generation', 'Make an icon in eyewear, beauty or fragrance']] },
  merchant: { name: 'Pop-up season', note: 'Small shops appear everywhere for two seasons. Sales jump by a quarter.', always: 'Boutiques cost 40% less.', goals: [['The best corners', 'Reach “The great cities” in all four regions'], ['Word of mouth', 'Be worth $300 million with no advertising anywhere'], ['The whole avenue', 'Own five houses with shops in all regions']] }
};

const VERDICTS = {
  size: ['The Empire', 'You built the biggest thing in the room. Some will call it conquest. They will do so while wearing it.'],
  love: ['The Beloved', 'People saved for years to own one small thing you made. No balance sheet knows how to write that down.'],
  craft: ['The Guardian', 'Hands that would have been idle learned a craft because of you, and will teach it to others.'],
  icons: ['The Author of Icons', 'Your name may fade one day. The things you made will not. Children will find them in attics and know at once.'],
  free: ['The Free House', 'Everyone sold in the end. You did not. The keys are still in your own pocket.']
};

// Events. later: only happens as a consequence of something you did before
const makeEvents = ({ size, revOf, has, icons, designerFee }) => {
  const own = k => (s, h) => ({ cost: k * size(s, h) }), more = (k, x) => (s, h) => ({ cost: k * size(s, h), ...x }), get = (k, x) => (s, h) => ({ [k < 0 ? 'cost' : 'cash']: Math.abs(k) * Math.max(4e5, revOf(h)), ...x }), fx = x => () => x, flip = (p, x, y) => () => Math.random() < p ? x : y;
  const none = [() => ({}), 'nothing changes'];
  return {
    apprentice: { title: 'The girl who swept the floor', if: () => true, text: h => `A seventeen-year-old who sweeps the ${h.name} workshop has been repairing pieces at night. Better than the masters.`, a: ['Pay for her training', more(4e4, { later: ['apprentice2', 14] }), 'it will take years'], b: ['Give her a better broom', fx({ craftAll: -1 }), 'the masters notice'] },
    apprentice2: { later: 1, title: 'She has finished', if: () => true, text: h => `The girl who swept the floor is a master now, and the best anyone has seen. She could run the ${h.name} workshops, or design.`, a: ['Give her the workshops', fx({ craftAll: 12, H: 3 }), 'much better craft'], b: ['Give her a pencil', fx({ talent: 90 }), 'a brilliant creative director, free to hire'] },
    whistle: { title: 'A letter without a name', if: h => h.D > 35, text: h => `Someone writes that a supplier of ${h.name} locks its workers in at night.`, a: ['Go there tomorrow', more(1.4e5, { H: 2, craftAll: 1 }), 'you end the contract and find a better one'], b: ['Put it in a drawer', fx({ later: ['scandal', 7] }), 'nothing happens. For now'] },
    scandal: { later: 1, title: 'It is on television', if: () => true, text: h => `The locked doors, the letter, and the drawer you put it in. ${h.name} is on every channel.`, a: ['Tell the truth and pay', more(5e5, { D: -5, H: -2 }), 'expensive, and it hurts'], b: ['Deny everything', fx({ D: -13, A: 5, H: -7 }), 'nobody believes you'] },
    heirloom: { title: 'The daughter’s letter', if: h => h.H > 30, text: h => `A woman writes that her mother was buried wearing ${h.name}. She asks if you could make the same piece once more, for her.`, a: ['Make it, and send no bill', more(3e4, { H: 3, later: ['heirloom2', 9] }), 'heritage'], b: ['Send the catalogue', fx({ D: -1 }), 'she doesn’t reply'] },
    heirloom2: { later: 1, title: 'She was a writer', if: () => true, text: h => `The woman you made the piece for has published a novel. Chapter one is about ${h.name}. It has sold two million copies.`, a: ['Invite her to the workshop', fx({ H: 5, D: 4, A: 5 }), 'heritage, desirability and fame'], b: ['Put a quote in the window', fx({ A: 8, D: 1 }), 'fame'] },
    young: { title: 'An unknown name', if: () => true, text: () => 'A student has sent forty drawings, all of them impossible, and one of them wonderful. He needs money to start his own label.', a: ['Give it to him', more(9e4, { later: ['young2', 12] }), 'and ask for nothing'], b: ['Wish him luck', ...none] },
    young2: { later: 1, title: 'He remembers', if: () => true, text: h => `The student with the impossible drawings is now the most wanted designer alive. He would come to ${h.name}, he says, “because you answered”.`, a: ['Welcome him', fx({ talent: 94, buzz: 4 }), 'a genius, waiting to be hired'], b: ['Ask for a donation instead', get(0.5, { buzz: -3 }), 'money, and a disappointed face'] },
    stylist: { title: 'The wedding of the year', if: h => h.A > 25, text: h => `Two film stars are getting married. They want ${h.name} for everything, and they want it free.`, a: ['Give them everything', more(1.8e5, { A: 7, buzz: 4 }), 'fame and buzz'], b: ['Send flowers', fx({ H: 1 }), 'a card comes back'] },
    divorce: { title: 'A public breakup', if: h => h.A > 45, text: h => `The face of ${h.name} threw a glass at a waiter, and there is a video.`, a: ['End the contract', more(9e4, { A: -2, H: 1 }), 'costs a penalty'], b: ['Stand by them', flip(0.45, { A: 6, buzz: 4 }, { D: -6 }), 'people forgive, or they don’t'] },
    tax: { title: 'Men in grey suits', if: (h, s) => s.q > 20, text: h => `The tax office would like to look at the books of ${h.name}. All of them. Your accountant has gone pale.`, a: ['Settle quietly', get(-0.22, {}), 'it goes away'], b: ['Fight it', flip(0.55, { H: 1 }, { D: -4, fine: 0.5 }), 'you may win. You may pay double'] },
    counterfeit2: { title: 'A very good copy', if: h => icons(h) > 0, text: h => `The new fakes of ${h.name} are so good that your own experts argue about them.`, a: ['A secret mark in every piece', more(2e5, { H: 2 }), 'the experts can sleep again'], b: ['Say nothing', fx({ glow: -14 }), 'your icons lose some shine'] },
    fire: { title: 'Smoke at four in the morning', if: () => true, text: h => `There is a fire in the ${h.name} workshop. Nobody is hurt. The night watchman asks what to save first.`, a: ['The people’s tools', more(2.2e5, { craftAll: 3 }), 'the workshop will never forget it'], b: ['The archive', more(1.2e5, { H: 4, craftAll: -5 }), 'the drawings are safe'] },
    pigments: { title: 'The last dyer', if: h => has(h, 'accessories') || has(h, 'rtw'), text: () => 'Only one man still knows how to make this red. He is eighty-one, and he has no pupils.', a: ['Send him three', more(8e4, { craftAll: 4, H: 2 }), 'the red survives'], b: ['Use a chemical red', fx({ craftAll: -3 }), 'almost the same'] },
    river: { title: 'The river is orange', if: h => has(h, 'bags') || has(h, 'slg') || has(h, 'footwear'), text: h => `Children near the tannery of ${h.name} have noticed that the river changes colour with your seasons.`, a: ['Rebuild the tannery', more(3.5e5, { D: 2, craftAll: 2 }), 'clean, and better leather'], b: ['Move it further away', fx({ later: ['river2', 8] }), 'cheap'] },
    river2: { later: 1, title: 'Bottles on the table', if: () => true, text: h => `A little girl puts a bottle of orange water in front of the ministers. The label on the bottle says ${h.name}.`, a: ['Clean the whole river', more(9e5, { D: -2, H: 3 }), 'expensive, and right'], b: ['Send a lawyer', fx({ D: -14 }), 'to a little girl'] },
    minister: { title: 'A friend in the ministry', if: (h, s) => s.q > 16, text: h => `A minister could get ${h.name} the most beautiful building in the city. He mentions his nephew, who needs a job.`, a: ['Hire the nephew', fx({ store: 'eu', later: ['nephew', 9] }), 'a step up in Europe, free'], b: ['Decline', fx({ H: 1 }), 'you sleep well'] },
    nephew: { later: 1, title: 'About the nephew', if: () => true, text: h => `He has spent the advertising money of ${h.name} on a racing team. It came last.`, a: ['Fire him and pay', more(3e5, {}), 'the minister is no longer your friend'], b: ['Keep him', fx({ D: -5, buzz: -4 }), 'he has another idea'] },
    princess: { title: 'The princess is pregnant', if: h => has(h, 'bags') || has(h, 'jewelry') || has(h, 'rtw'), text: h => `She hides it behind her ${h.name} in every photograph. The whole world is looking at that exact spot.`, a: ['Name it after her', fx({ A: 6, glow: 12, H: -1 }), 'fame, and your icons shine'], b: ['Protect her secret', fx({ H: 3, D: 2 }), 'the palace remembers'] },
    robbery: { title: 'Ninety seconds', if: h => has(h, 'jewelry') || has(h, 'watches'), text: h => `Four men on scooters emptied the ${h.name} window in ninety seconds. They left the cheapest piece behind.`, a: ['Guards at every door', more(1.5e5, { D: -1 }), 'safe, and a little sad'], b: ['Show the empty window', get(-0.12, { A: 6, buzz: 5 }), 'you lose the stock and win the front page'] },
    critic: { title: 'The review', if: h => has(h, 'rtw'), text: h => `The most feared critic in fashion has called the last ${h.name} collection “clothes for people who have given up”.`, a: ['Ban her from the shows', fx({ A: 3, D: -3, buzz: 2 }), 'people take sides'], b: ['Give her the front row', fx({ H: 2, buzz: 2 }), 'she writes about that too'] },
    influencer: { title: 'Nine million followers', if: (h, s) => s.q > 88, text: h => `She films everything, including the food of other people. She would like to be the new face of ${h.name}.`, a: ['Sign her', more(1.2e5, { A: 9, D: -3 }), 'a lot of fame, less desirable'], b: ['Let her queue', fx({ D: 2 }), 'she films the queue'] },
    online: { title: 'A shop without a door', if: (h, s) => s.q > 44 && s.q < 120, text: h => `Young people in your office want to sell ${h.name} on the internet. The older ones have left the room.`, a: ['Build it beautifully', more(2.5e5, { A: 5, grow: 1.12 }), 'every category can sell more, for good'], b: ['Not in my lifetime', fx({ H: 2 }), 'heritage'] },
    resale: { title: 'Second-hand, first choice', if: (h, s) => s.q > 116 && icons(h) > 0, text: h => `Old ${h.name} now costs more than new ${h.name}. You could run your own resale salon.`, a: ['Open the salon', more(2e5, { glow: 18, H: 2 }), 'your icons shine'], b: ['Ignore it', fx({ glow: -6 }), 'others will set the price'] },
    robot: { title: 'The machine can sew', if: (h, s) => s.q > 136, text: h => `A machine can now make a ${h.name} seam that no expert can tell from a hand-made one. It costs a tenth.`, a: ['Buy the machines', get(0.7, { H: -7, craftAll: -4 }), 'a lot of cash, less heritage'], b: ['Hire forty more hands', more(3e5, { craftAll: 7, D: 3 }), 'better craft, and people hear of it'] },
    union: { title: 'Forty years at the bench', if: h => h.H > 40, text: h => `The oldest artisan of ${h.name} retires on Friday. She has trained half of the workshop.`, a: ['Name a piece after her', fx({ H: 3, craftAll: 2 }), 'she cries, then corrects the stitching'], b: ['A watch and a handshake', ...none] },
    embassy: { title: 'A gift between nations', if: h => h.H > 35, text: h => `The president needs a present for a very difficult visitor. It should be ${h.name}, and ready by Tuesday.`, a: ['Work through the weekend', more(6e4, { H: 4, A: 2 }), 'heritage and fame'], b: ['Tuesday is impossible', fx({ craftAll: 1 }), 'the workshop is grateful'] },
    film: { title: 'A part in the film', if: h => h.A > 20, text: h => `A director wants the villain to wear ${h.name}. He is a very stylish villain.`, a: ['Dress the villain', flip(0.7, { A: 9, buzz: 5 }, { A: 4, D: -4 }), 'villains are popular. Usually'], b: ['Only the hero', more(1.6e5, { A: 5, D: 1 }), 'the hero costs more'] },
    twin: { title: 'Two of the same', if: h => h.A > 40, text: h => `Two presidents’ wives arrived at the same dinner in the same ${h.name}. Neither has smiled since.`, a: ['Apologise to both', more(7e4, { D: 2 }), 'and make each a piece that exists once'], b: ['Send the photo to the papers', fx({ A: 7, H: -3 }), 'fame, less heritage'] },
    monopoly: { title: 'The landlord’s son', if: h => h.stores.am < 4 && !h.works.am, text: h => `The best address in New York has a new owner, twenty-three years old, who loves ${h.name}.`, a: ['Take the building', (s, h) => ({ cost: 3e5 * size(s, h), store: 'am' }), 'your next step in the Americas'], b: ['Buy him lunch', ...none] },
    tokyo: { title: 'A door in Ginza', if: h => h.stores.as < 4 && !h.works.as, text: h => `A very old department store in Tokyo offers ${h.name} its ground floor. They expect you to stay for fifty years.`, a: ['Promise fifty years', (s, h) => ({ cost: 2.5e5 * size(s, h), store: 'as', H: 1 }), 'your next step in Asia'], b: ['Ask for five', ...none] },
    desert: { title: 'The mall in the desert', if: h => h.stores.me < 3 && !h.works.me, text: h => `They are building the largest mall in the world, with snow inside. ${h.name} can have the corner by the ski slope.`, a: ['Take the corner', (s, h) => ({ cost: 2e5 * size(s, h), store: 'me' }), 'your next step in the Middle East'], b: ['No snow, thank you', fx({ H: 1 }), 'heritage'] },
    oldletter: { title: 'What grandfather did', if: h => h.H > 55, text: h => `A historian has found something ugly in the wartime papers of ${h.name}. She has not published it yet.`, a: ['Open the archive to her', fx({ H: -4, D: 3 }), 'honest, and people respect it'], b: ['Ask her to wait', fx({ later: ['oldletter2', 8] }), 'she looks at you for a long time'] },
    oldletter2: { later: 1, title: 'She did not wait', if: () => true, text: h => `The book is out. There is a whole chapter on how ${h.name} asked her to keep quiet.`, a: ['A foundation, in public', more(4e5, { H: -4 }), 'it is a beginning'], b: ['No comment', fx({ H: -14, D: -6 }), 'the silence is loud'] },
    partner: { title: 'The other half', if: h => has(h, 'watches') || has(h, 'eyewear'), text: h => `A car maker wants ${h.name} on its dashboard, for ever, in every car.`, a: ['Only in twelve cars', fx({ H: 2, buzz: 4 }), 'twelve people are very happy'], b: ['In every car', get(0.6, { A: 6, D: -5 }), 'cash and fame, less desirable'] },
    vineyard: { title: 'The neighbour’s hill', if: h => has(h, 'champagne'), text: () => 'The hill next to yours gets one hour more sun. The neighbours have not spoken to your family since 1911.', a: ['Bring a good bottle', more(2.4e5, { craft: ['champagne', 10] }), 'better wine for good'], b: ['1911 was their fault', fx({ H: 1 }), 'tradition'] },
    storm: { title: 'A name in the storm', if: h => has(h, 'yachts'), text: h => `A ${h.name} yacht has saved eleven fishermen in a storm. The owner lost his champagne, and doesn’t mind.`, a: ['Tell the story', fx({ A: 5, D: 3 }), 'fame and desirability'], b: ['Repair it for free', more(1e5, { H: 4 }), 'sailors talk'] },
    ghost: { title: 'Room 14', if: h => has(h, 'hotels'), text: h => `Guests say that Room 14 of the ${h.name} hotel is haunted by an opera singer. The bookings for Room 14 have tripled.`, a: ['Leave a piano there', more(4e4, { buzz: 5, H: 1 }), 'she seems to like it'], b: ['Call a priest', fx({ H: 1 }), 'quiet nights'] },
    formula: { title: 'It works on the left hand', if: h => has(h, 'beauty'), text: h => `The scientists of ${h.name} have a cream that really works. They need two more years to be sure.`, a: ['Give them the time', more(1.5e5, { later: ['formula2', 8] }), 'patience'], b: ['Launch it on Monday', get(0.45, { D: -3 }), 'cash, and some rashes'] },
    formula2: { later: 1, title: 'It works on both hands', if: h => has(h, 'beauty'), text: () => 'The results are published. Chemists are queueing. One of them is in tears.', a: ['Keep the price fair', fx({ best: ['beauty', 16], A: 5 }), 'a much better product, and fame'], b: ['One hundred jars a month', fx({ best: ['beauty', 16], D: 5 }), 'a much better product, and desire'] },
    pen2: { title: 'The last letter', if: h => has(h, 'writing'), text: h => `A famous novelist has died at her desk, holding a ${h.name}. The last sentence stops in the middle.`, a: ['Lend the pen to a museum', fx({ H: 5 }), 'heritage'], b: ['A numbered edition', get(0.4, { H: -2, buzz: 3 }), 'cash, less heritage'] },
    shoes2: { title: 'The marathon', if: h => has(h, 'footwear'), text: h => `Someone has run a whole marathon in ${h.name}, for a bet. She came fourth.`, a: ['Offer her a job', more(5e4, { craft: ['footwear', 8] }), 'the shoes get better'], b: ['Print a poster', fx({ A: 5 }), 'fame'] },
    chairman: { title: 'A seat at the table', if: (h, s) => s.stake < 80, text: () => 'Your shareholders would like higher prices, more shops and faster everything. They have made a slide about it.', a: ['Pay them a dividend', get(-0.35, { calm: 1 }), 'nobody attacks you for two years'], b: ['Close the slide', fx({ buzz: 1 }), 'they are writing it down'] },
    birthday: { title: 'A hundred candles', if: h => h.H > 70, text: h => `Depending on how you count, ${h.name} is a hundred years old this year.`, a: ['A party for the city', more(3.5e5, { H: 5, A: 6, glow: 10 }), 'heritage, fame, and shining icons'], b: ['A party for the workshop', more(5e4, { craftAll: 4 }), 'better craft'] }
  };
};
const data = { GROUPS, NATURES, PROMISES, FLAWS, ERAS, POWERS, VERDICTS, makeEvents };
if (typeof module !== 'undefined') module.exports = data; else root.Story = data;
})(this);
