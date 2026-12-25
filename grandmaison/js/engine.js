(function (root) {
const node = typeof module !== 'undefined';
const D = node ? require('./data.js') : root.Data, B = (node ? require('./brands.js') : root.Brands).BRANDS;
const { MAKE, OPENING, CATS, CAT, ROLES, REGIONS, STORE, PRICES, VOLUMES, CHANNELS, CRAFTS, MARKETING, UNSOLD, STYLES, WATCHES, MOVEMENTS, BAGS, LEATHERS, FAMILIES, NOTES, HARMONY, THEMES, SHOWS, STEPS } = D;
const rand = (a, b) => a + Math.random() * (b - a), int = (a, b) => Math.floor(rand(a, b + 1)), pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sum = (a, f) => a.reduce((t, x) => t + f(x), 0);
const START = 1990, ICON_AT = 16;
const year = s => START + Math.floor(s.q / 4), quarter = s => s.q % 4;
const infl = s => 1.02 ** (s.q / 4);
const role = s => s.role;
const houseOf = (s, id) => s.houses.find(h => h.id === id);
const econ = s => ({ boom: 1.12, normal: 1, slump: 0.76 })[s.econ.phase];
// pens slowly go out of daily life after 2000
const growth = (s, c) => c === 'writing' && s.q > 40 ? 1.06 ** 10 * 1.02 ** ((s.q - 40) / 4) : 1.06 ** (s.q / 4);
const market = (s, c) => CATS[c].market * growth(s, c) * (1 + (econ(s) - 1) * CATS[c].swing);

/* ---------- people ---------- */
function newDesigner(s) {
  const talent = clamp(Math.round(rand(38, 72) + (Math.random() < 0.2 ? rand(10, 24) : 0) + Math.min(8, s.q / 12)), 35, 97);
  return { id: s.nextId++, name: pick(D.FIRST) + ' ' + pick(D.LAST), talent, style: pick(Object.keys(STYLES)), since: 0 };
}
// a designer's pay per quarter: a floor for the talent, plus a share of what the house sells
const designerFee = (s, h, d) => d.self ? 0 : Math.round(((d.talent / 60) ** 4 * 45e3 * infl(s) + revOf(h) * 0.008 * (d.talent / 60) ** 2) * (role(s) === 'financier' ? 1.35 : 1));
// long stays go stale
const stale = (s, d) => d.self ? 0 : clamp((s.q - d.since - 20) * 0.6, 0, 16);

/* ---------- houses ---------- */
const revOf = h => h.last ? h.last.rev : 0;
// the last four quarters; a young house has to prove itself first
const yearRev = h => sum(h.hist.slice(-4), x => x.r);
const yearProfit = h => sum(h.hist.slice(-4), x => x.p);
function newLine(cat, craft) {
  return { cat, craft, aim: 1, cap: CATS[cat].cap, build: null, vol: 1, price: 1, products: [], wait: 0, loyal: 0, stock: 0, project: null, ...(cat === 'watches' ? { move: 0 } : {}), last: null };
}
function product(s, cat, name, kind, score) { return { id: s.nextId++, cat, name, kind, score: Math.round(score), born: s.q, pts: 0, icon: false }; }
function newHouse(s, o) {
  const h = { id: s.nextId++, name: o.name, color: o.color, D: o.D, A: o.A, H: o.H, lines: {}, stores: { eu: 1, am: 0, as: 0, me: 0 }, works: {}, mk: 1, unsold: 0, designer: null, style: o.style || pick(Object.keys(STYLES)), buzz: 0, licence: null, last: null, hist: [], real: false, auto: false };
  addLine(s, h, o.cat, o.craft);
  s.houses.push(h);
  return h;
}
const firstKind = cat => ({ watches: 'dress', bags: 'top', fragrance: 'fresh', rtw: 'classic' })[cat] || MAKE[cat].kind[0].id;
function addLine(s, h, cat, craft) {
  const l = newLine(cat, craft);
  const kind = firstKind(cat);
  l.products.push(product(s, cat, cat === 'rtw' ? 'The first collection' : freshName(s, cat), kind, 40 + craft * 0.2));
  if (MAKE[cat]) l.products[0].alt = MAKE[cat].alt[0].id;
  h.lines[cat] = l;
  return l;
}
function freshName(s, cat) {
  const used = new Set(s.houses.flatMap(h => Object.values(h.lines).flatMap(l => l.products.map(p => p.name))));
  const free = D.PNAMES[cat].filter(n => !used.has(n));
  return free.length ? pick(free) : pick(D.PNAMES[cat]) + ' ' + ['II', 'III', 'IV', 'V'][int(0, 3)];
}

function newGame(o = {}) {
  const r = ROLES[o.role] ? o.role : 'heir', R = ROLES[r], cat = OPENING.includes(o.cat) ? o.cat : 'bags';
  const s = { v: 1, q: 0, role: r, cash: R.cash, loan: r === 'heir' ? 1.4e6 : 0, stake: 100, houses: [], nextId: 1, econ: { phase: 'normal', left: int(8, 16) }, mood: 'classic', moodLeft: int(4, 8), family: 'floral', bagMood: 'top', hot: {}, stones: 1, harvest: 0,
    designers: [], brands: [], pending: [], news: [], achieved: [], steps: 0, value: 0, hist: [], best: 0, first: null, over: null, raid: 0, icons: 0, shows: 0, seen: {} };
  s.brands = B.map((b, i) => ({ i, D: b[2], A: b[3], k: 1, owner: b[1], b0: b[2] }));
  const h = newHouse(s, { name: o.name || pick(D.HOUSES), color: o.color || D.COLORS[0], D: R.D, A: R.A, H: R.H, craft: R.craft, cat, style: o.style });
  if (r === 'merchant') h.stores.am = 1;
  if (r === 'designer') h.designer = { id: s.nextId++, name: 'You', talent: 82, style: h.style, since: 0, self: true };
  if (r === 'artisan') h.lines[cat].aim = 2;
  for (let i = 0; i < 4; i++) s.designers.push(newDesigner(s));
  s.themes = themesFor(s); yearly(s);
  s.value = groupValue(s);
  s.hist.push(Math.round(s.value));
  return s;
}

/* ---------- what customers want ---------- */
function reach(s, h, cat) {
  let a = 0, b = 0;
  for (const r in REGIONS) { const w = REGIONS[r].w(year(s)) * REGIONS[r].taste[cat]; a += w * STORE.reach[h.stores[r]]; b += w * 15; }
  const own = (a / b) ** 0.62;
  if (!CATS[cat].chan) return own;
  const ch = CHANNELS[h.lines[cat].vol];
  return own * 0.3 + ch.reach * 0.7;
}
const live = l => [...l.products].sort((a, b) => b.score - a.score);
const opt = (cat, key, id) => MAKE[cat][key].find(x => x.id === id) || MAKE[cat][key][0];
function appeal(l, qt = 0) {
  let p = live(l);
  if (!p.length) return 0.5;
  if (l.cat === 'footwear') p = p.map(x => ({ score: x.score * opt('footwear', 'kind', x.kind).season[qt] })).sort((a, b) => b.score - a.score);   // the right shoe for the season
  if (l.cat === 'hotels') return (p[0].score / 55) ** 1.3 * (0.75 + 0.3 * sum(p, x => x.score / 80));                                               // every hotel counts
  return (p[0].score / 55) ** 1.3 * (1 + 0.14 * Math.min(3, sum(p.slice(1), x => x.score / 100)));
}
function priceFit(h, l, price) {
  const P = PRICES[price];
  return P.sell * (h.D < P.need ? Math.max(0.12, 1 - (P.need - h.D) / 28) : 1 + Math.min(0.15, (h.D - P.need) / 200));
}
// how strongly a house pulls customers in a category; real brands are measured on the same scale
function pull(s, h, cat, o = {}) {
  const l = h.lines[cat];
  let v = (h.D / 60) ** 2.4 * (h.A / 60) ** 0.8 * reach(s, h, cat) * appeal(l, quarter(s)) * priceFit(h, l, o.price ?? l.price) * (h.k && h.k[cat] || 1);
  if (cat === 'rtw' && h.lines.bags) v *= 1 + Math.min(0.35, h.lines.bags.wait / 50);   // clients buy a coat while they wait for the bag
  const winter = quarter(s) === 3;
  if (cat === 'accessories' || cat === 'champagne') v *= winter ? 1.6 : 0.8;                     // presents and parties
  if (cat === 'jewelry') v *= winter ? 1.24 : 0.92;
  if (cat === 'eyewear') v *= 0.75 + h.A / 200;
  if (cat === 'slg') { const b = h.lines.bags; v *= (b ? 1.1 + Math.min(0.6, 0.15 * b.products.filter(p => p.icon).length) : 0.9) * (live(l)[0] && live(l)[0].alt === 'mono' ? 1.3 : 1); }
  if (cat === 'beauty') v *= 0.75 + l.loyal * 0.9;
  if (cat === 'home') v *= 0.8 + h.H / 250;
  return v * (1 + Math.min(0.3, l.wait / 80));
}
const brandPull = (b, c) => (b.D / 60) ** 2.4 * (b.A / 60) ** 0.8 * B[b.i][4] ** 0.75 * 1.05 * (B[b.i][5][c] || 0) * b.k;
const OUTSIDE = 9;   // everyone else in the shopping street
// the brands only change between quarters or when one is bought, so their total is worked out once
let cache = { s: null }, version = 0;
function brandMass(s) {
  if (cache.s !== s || cache.q !== s.q || cache.v !== version) cache = { s, q: s.q, v: version, m: Object.fromEntries(CAT.map(c => [c, sum(s.brands, b => b.owner === 'you' ? 0 : brandPull(b, c))])) };
  return cache.m;
}
function mass(s, cat) {
  return OUTSIDE + brandMass(s)[cat] + sum(s.houses.filter(h => h.lines[cat]), h => pull(s, h, cat));
}
const demand = (s, h, cat, o) => { const p = pull(s, h, cat, o); return market(s, cat) * p / (mass(s, cat) - pull(s, h, cat) + p); };

/* ---------- one line, one quarter ---------- */
const cogsOf = (s, h, l, price) => PRICES[price].cogs * CATS[l.cat].cogs * (1 + CRAFTS[l.aim].cost * (role(s) === 'artisan' ? 0.4 : 1)) * (role(s) === 'designer' ? 1.12 : 1);
const scarcity = f => f < 0.35 ? 11 : f <= 1 ? clamp((1 - f) * 34 - 3, -3, 13) : -3 - Math.min(16, (f - 1) * 38);
function plan(s, h, cat, o = {}) {
  const l = h.lines[cat], price = o.price ?? l.price, vol = o.vol ?? l.vol, frag = !!CATS[cat].chan, was = l.vol;
  l.vol = vol; const want = demand(s, h, cat, { price }); l.vol = was;
  const aim = want * (frag ? 1 : VOLUMES[vol].make), make = Math.min(l.cap, Math.max(0, aim - l.stock));
  const have = make + l.stock, sold = Math.min(have, want), rest = have - sold, extra = !frag && vol === 3 ? Math.min(rest, want * 0.4) : 0;
  const rev = sold * (1 - (frag ? CHANNELS[vol].cut : 0)) + extra * 0.55, cost = make * cogsOf(s, h, l, price);
  return { want, make, sold: sold + extra, rev, cost, f: have / Math.max(1, want), full: aim - l.stock > l.cap * 1.001, vol, price };
}

/* ---------- desirability: where it is heading, and why ---------- */
function desire(s, h) {
  const ls = Object.values(h.lines), rev = Math.max(1, sum(ls, l => l.last ? l.last.rev : 1));
  const w = l => 0.5 / ls.length + 0.5 * (l.last ? l.last.rev : 1) / rev;
  const best = l => { const p = live(l)[0]; return p ? p.score : 30; };
  const parts = [
    ['Craft', sum(ls, l => w(l) * l.craft) * 0.26], ['Creations', sum(ls, l => w(l) * best(l)) * 0.27], ['Heritage', h.H * 0.17],
    ['Scarcity', sum(ls, l => w(l) * (l.last ? (CATS[l.cat].chan ? CHANNELS[l.last.vol].image : scarcity(l.last.f)) : 0))],
    ['Price image', sum(ls, l => w(l) * (h.D < PRICES[l.price].need - 14 ? Math.min(0, PRICES[l.price].image) : PRICES[l.price].image))],
    ['Icons', Math.min(12, 3 * sum(ls, l => l.products.filter(p => p.icon).length))], ['Buzz', clamp(h.buzz, -10, 12)]
  ];
  const loud = h.lines.slg && live(h.lines.slg)[0] && live(h.lines.slg)[0].alt === 'mono';
  if (loud) parts.push(['Monogram everywhere', -3]);
  if (h.licence) parts.push(['Licensed goods', -h.licence.image]);
  const dump = sum(ls, l => l.last && l.last.dumped ? w(l) : 0) * UNSOLD[h.unsold].image;
  if (dump) parts.push(['Discounted stock', dump]);
  const tired = -2 * Object.values(h.stores).filter(l => l >= 5).length;
  if (tired) parts.push(['Too many shops', tired]);
  const list = parts.map(([n, v]) => [n, Math.round(v * 10) / 10]).filter(([, v]) => v);
  return { parts: list, aim: clamp(7 + sum(parts, p => p[1]), 3, 100) };
}

/* ---------- value ---------- */
const houseValue = (s, h) => Math.max(yearProfit(h) * (8 + h.D / 8), yearRev(h) * 0.8 * (h.D / 60), 1.2e6 * infl(s));
const groupValue = s => Math.max(0, sum(s.houses, h => houseValue(s, h)) + s.cash - s.loan);
const credit = s => Math.max(0, sum(s.houses, h => houseValue(s, h)) * 0.45 - s.loan);
const rate = s => role(s) === 'financier' ? 0.011 : 0.018;
function brandStats(s, b, m) {
  const rev = sum(Object.keys(B[b.i][5]), c => market(s, c) * brandPull(b, c) / (m ? m[c] : mass(s, c)));
  return { rev, value: rev * 4 * 0.22 * (8 + b.D / 8) };
}
const allMass = s => Object.fromEntries(CAT.map(c => [c, mass(s, c)]));
function ranking(s) {
  const m = allMass(s), g = {};
  for (const b of s.brands) if (b.owner !== 'you') { const k = b.owner || B[b.i][0]; g[k] = (g[k] || 0) + brandStats(s, b, m).value; }
  return [{ name: s.houses.length > 1 ? 'Your group' : s.houses[0].name, value: groupValue(s), you: true }, ...Object.entries(g).map(([name, value]) => ({ name, value }))].sort((a, b) => b.value - a.value);
}

/* ---------- decisions ---------- */
const pay = (s, n) => { if (s.cash < n) return false; s.cash -= n; return true; };
const size = (s, h) => infl(s) * (1 + (revOf(h) / 1.5e6) ** 0.7);   // bigger houses do everything on a bigger scale
function set(s, hid, key, v) {
  const h = houseOf(s, hid); if (!h) return;
  if (key === 'mk' && MARKETING[v]) h.mk = v;
  if (key === 'unsold' && UNSOLD[v]) h.unsold = v;
}
function setLine(s, hid, cat, key, v) {
  const l = houseOf(s, hid)?.lines[cat]; if (!l) return;
  if (['vol', 'price', 'aim'].includes(key) && Number.isInteger(v) && v >= 0 && v < 4) l[key] = v;
}
const storeCost = (s, h, r) => h.stores[r] >= 5 ? null : Math.round(STORE.cost[h.stores[r]] * infl(s) * (role(s) === 'merchant' ? 0.6 : 1));
const storeUpkeep = (s, h) => sum(Object.values(h.stores), l => sum(STORE.cost.slice(0, l), x => x) * 0.035) * infl(s) * (role(s) === 'merchant' ? 0.6 : 1);
function openStore(s, hid, r) { const h = houseOf(s, hid), c = h && storeCost(s, h, r); if (!c || h.works[r] || !pay(s, c)) return false; h.works[r] = s.q + STORE.time[h.stores[r]]; return true; }
const capCost = (s, l) => Math.round(l.cap * CATS[l.cat].capCost * infl(s) ** 0.3 * (role(s) === 'artisan' ? 1.35 : 1));
function expand(s, hid, cat) {
  const l = houseOf(s, hid)?.lines[cat]; if (!l || l.build || !pay(s, capCost(s, l))) return false;
  l.build = { done: s.q + CATS[cat].capTime + (role(s) === 'artisan' ? 1 : 0), to: l.cap * 2.2 }; return true;
}
const lineCost = (s, h, cat) => Math.round(CATS[cat].start * size(s, h) ** 0.8);
function extend(s, hid, cat) {
  const h = houseOf(s, hid); if (!h || !CATS[cat] || h.lines[cat] || h.D < (CATS[cat].need || 0) || !pay(s, lineCost(s, h, cat))) return false;
  const l = addLine(s, h, cat, role(s) === 'artisan' ? 60 : 38); l.cap *= Math.max(1, revOf(h) / 4e6); return true;
}
const foundCost = s => Math.round(4e6 * infl(s) * s.houses.length);
function found(s, o) {
  if (s.houses.length >= 12 || !OPENING.includes(o.cat) || !pay(s, foundCost(s))) return null;
  return newHouse(s, { ...o, D: 38, A: 16, H: 2, craft: role(s) === 'artisan' ? 74 : 50 });
}
const crewTalent = (s, h) => h.designer ? h.designer.talent - stale(s, h.designer) : 34;
function hire(s, hid, did) {
  const h = houseOf(s, hid), d = s.designers.find(x => x.id === did); if (!h || !d) return false;
  if (!pay(s, designerFee(s, h, d) * 2)) return false;    // signing fee
  s.designers = s.designers.filter(x => x !== d); d.since = s.q; h.designer = d; h.buzz += (d.talent - 55) / 8; return true;
}
function fire(s, hid) { const h = houseOf(s, hid); if (!h || !h.designer) return false; h.designer = null; return true; }

/* ---------- new creations ---------- */
const base = (s, h, l) => { const d = h.designer; return 14 + crewTalent(s, h) * 0.46 * (role(s) === 'financier' ? 0.93 : 1) + l.craft * 0.17 + (d && d.style === h.style ? 4 : 0) + (d && d.style === s.mood ? 6 : 0); };
function launchCost(s, h, cat, o) {
  const k = size(s, h);
  if (cat === 'watches') return Math.round((WATCHES.find(x => x.id === o.kind) || WATCHES[0]).cost * k);
  if (cat === 'bags') return Math.round(1e5 * (LEATHERS.find(x => x.id === o.leather) || LEATHERS[0]).cost * k);
  if (cat === 'fragrance') return Math.round(1.8e5 * k);
  if (cat === 'rtw') return Math.round((SHOWS[o.scale] || SHOWS[0]).cost * k);
  return Math.round(MAKE[cat].cost * opt(cat, 'kind', o.kind).cost * opt(cat, 'alt', o.alt).cost * k * (cat === 'jewelry' && o.alt !== 'gold' ? s.stones : 1));
}
const family = n => Object.values(NOTES).flat().find(x => x[0] === n)?.[1];
function scent(s, notes) {
  const [t, h, b] = notes.map(family);
  return HARMONY[t][h] + HARMONY[h][b] + [t, h, b].filter(f => f === s.family).length * 3;
}
function canLaunch(s, h, cat, o) {
  const l = h && h.lines[cat]; if (!l || l.project) return false;
  if (cat === 'watches') { const w = WATCHES.find(x => x.id === o.kind); return !!w && l.move >= w.need; }
  if (cat === 'bags') { const x = LEATHERS.find(y => y.id === o.leather); return !!x && BAGS.some(y => y.id === o.kind) && h.D >= x.need; }
  if (cat === 'fragrance') return Array.isArray(o.notes) && o.notes.length === 3 && ['top', 'heart', 'base'].every((k, i) => NOTES[k].some(n => n[0] === o.notes[i]));
  if (cat === 'rtw') return s.themes.some(t => t[0] === o.theme) && !!SHOWS[o.scale];
  const K = MAKE[cat].kind.find(x => x.id === o.kind), A = MAKE[cat].alt.find(x => x.id === o.alt);
  return !!K && !!A && h.D >= K.need && !(MAKE[cat].place && l.products.some(p => p.kind === o.kind));
}
const makeTime = (s, cat, o) => cat === 'watches' ? WATCHES.find(x => x.id === o.kind).time : cat === 'rtw' ? (quarter(s) % 2 === 0 ? 1 : 2) : MAKE[cat] ? MAKE[cat].time + (opt(cat, 'alt', o.alt).wait || 0) : 2;
function launch(s, hid, cat, o) {
  const h = houseOf(s, hid); if (!canLaunch(s, h, cat, o)) return false;
  const c = launchCost(s, h, cat, o); if (!pay(s, c)) return false;
  const l = h.lines[cat], time = makeTime(s, cat, o);
  l.project = { type: 'launch', done: s.q + time, from: s.q, o: { kind: o.kind, alt: o.alt, leather: o.leather, notes: o.notes && [...o.notes], theme: o.theme, scale: o.scale, harvest: s.harvest, paid: c, name: (o.name || '').trim().slice(0, 28) || (cat === 'rtw' ? o.theme : freshName(s, cat)) } };
  return true;
}
const moveCost = (s, h) => { const n = h.lines.watches && MOVEMENTS[h.lines.watches.move + 1]; return n ? Math.round(n.cost * infl(s) * (role(s) === 'artisan' ? 0.7 : 1)) : null; };
function develop(s, hid) {
  const h = houseOf(s, hid), l = h && h.lines.watches; if (!l || l.project || l.move >= 3 || !pay(s, moveCost(s, h))) return false;
  l.project = { type: 'move', done: s.q + MOVEMENTS[l.move + 1].time, from: s.q, o: {} }; return true;
}
function finishProject(s, h, l, notes) {
  const { type, o } = l.project; l.project = null;
  if (type === 'move') { l.move++; l.craft = clamp(l.craft + 5, 0, 100); h.buzz += 2; notes.push({ type: 'move', house: h.name, level: l.move }); return; }
  let up = 0, kind = o.kind, icon = 1, why = [];
  if (l.cat === 'watches') { const w = WATCHES.find(x => x.id === o.kind); up = w.up + l.move * 2.5; icon = w.icon; }
  else if (l.cat === 'bags') { const x = LEATHERS.find(y => y.id === o.leather); up = x.up; icon = BAGS.find(y => y.id === o.kind).icon; if (s.bagMood === o.kind) { up += 7; why.push('Exactly the shape everyone wants this year.'); } }
  else if (l.cat === 'fragrance') { up = scent(s, o.notes); kind = family(o.notes[2]); why.push(up >= 14 ? 'The notes sing together.' : up >= 7 ? 'A pleasant, balanced blend.' : up >= 0 ? 'Nice, but the notes don’t say much to each other.' : 'The notes fight each other.'); }
  else if (MAKE[l.cat]) {
    const K = opt(l.cat, 'kind', o.kind), X = opt(l.cat, 'alt', o.alt), m = MAKE[l.cat]; up = K.up + X.up; icon = K.icon;
    if (m.hot && (m.hot === 'kind' ? o.kind : o.alt) === s.hot[l.cat]) { up += 7; why.push('Exactly what everyone wants this year.'); }
    if (K.style && K.style === s.mood) { up += 7; why.push('It suits the fashion of the moment.'); }
    if (l.cat === 'home') up += h.H * 0.06;
    if (l.cat === 'writing') { up += h.H * 0.06; h.H = clamp(h.H + 1.5, 0, 100); }
    if (l.cat === 'champagne') { const v = (o.harvest || 0) * (K.harvest || 0.5); up += v; why.push(v > 5 ? 'A great harvest, and you can taste it.' : v < -5 ? 'The harvest was poor, and you can taste it.' : 'An honest wine from an honest year.'); }
    if (l.cat === 'hotels') { h.A = clamp(h.A + 2, 0, 100); h.H = clamp(h.H + 1, 0, 100); }
    if (X.fame) h.A = clamp(h.A + X.fame, 0, 100);
  }
  else { const t = THEMES.find(x => x[0] === o.theme); kind = t[1]; up = (t[1] === s.mood ? 10 : 0) + (t[1] === h.style ? 5 : 0) + (h.designer && h.designer.style === t[1] ? 4 : 0) - 3; why.push(t[1] === s.mood ? 'It caught the mood of the moment.' : 'It went against the mood of the moment.'); s.shows++; }
  const luck = rand(-9, 9) * (l.cat === 'rtw' && role(s) === 'celebrity' ? 1.3 : 1) - (role(s) === 'celebrity' && l.cat === 'rtw' ? 4 : 0);
  const score = clamp(base(s, h, l) + up + luck, 12, 99);
  const p = product(s, l.cat, o.name, kind, score); p.top = icon;
  if (o.leather) p.leather = o.leather;
  if (MAKE[l.cat]) p.alt = o.alt;
  let sale = 0;
  if (l.cat === 'jewelry' && o.kind === 'high') { sale = Math.round((o.paid || 0) * (score / 58) ** 2 * rand(0.9, 1.5)); s.cash += sale; why.push('A private client bought it before the show was over.'); }
  if (l.cat === 'rtw') { l.products = [p]; h.buzz += (score - 52) / 4 * SHOWS[o.scale].buzz; h.A = clamp(h.A + SHOWS[o.scale].buzz * 1.2, 0, 100); }
  else { l.products.push(p); h.buzz += (score - 55) / 9; const loose = live(l).filter(x => !x.icon); if (l.products.length > (l.cat === 'hotels' ? 8 : 5) && loose.length) l.products = l.products.filter(x => x !== loose[loose.length - 1]); }
  why.push(luck > 5 ? 'It came out better than anyone hoped.' : luck < -5 ? 'Something got lost on the way.' : '');
  notes.push({ type: 'launch', hid: h.id, house: h.name, cat: l.cat, p, sale, quiet: h.auto, why: why.filter(Boolean).join(' ') });
}
// a house manager keeps things running: new pieces when needed, bigger workshops, a decent designer. Solid, never brilliant.
function manage(s, h) {
  const spend = s.cash * 0.12 / Math.max(1, s.houses.filter(x => x.auto).length), can = c => c <= Math.min(spend, Math.max(2e5 * infl(s), revOf(h) * 0.4));
  if (!h.designer) { const d = s.designers.filter(x => can(designerFee(s, h, x) * 2)).sort((a, b) => b.talent - a.talent)[0]; if (d) hire(s, h.id, d.id); }
  for (const [c, l] of Object.entries(h.lines)) {
    if (l.last && l.last.full && !l.build && can(capCost(s, l))) expand(s, h.id, c);
    const best = live(l)[0];
    if (l.project || best && best.score >= (c === 'rtw' ? 58 : 60) && !(c === 'hotels' && l.products.length < 4)) continue;
    const o = suggest(s, h, c); if (o && can(launchCost(s, h, c, o))) launch(s, h.id, c, o);
  }
}
// a sensible idea for a new piece: what people want this year, with what the house can do
function suggest(s, h, c) {
  const l = h.lines[c], ok = o => canLaunch(s, h, c, o);
  if (c === 'watches') return { kind: ['diver', 'chrono', 'sport'][Math.min(2, l.move)] };
  if (c === 'bags') return { kind: s.bagMood, leather: 'grain' };
  if (c === 'fragrance') { const at = k => (NOTES[k].find(n => n[1] === s.family) || NOTES[k][0])[0]; const a = [at('top'), 'Rose', at('base')]; return { notes: scent(s, a) >= 7 ? a : ['Bergamot', 'Rose', 'Vanilla'] }; }
  if (c === 'rtw') return { theme: s.themes.find(t => t[1] === s.mood)?.[0] || s.themes[0][0], scale: revOf(h) > 2e7 ? 1 : 0 };
  const m = MAKE[c], kinds = m.kind.filter(x => h.D >= x.need && x.id !== 'high' && x.id !== 'super'), hot = m.hot && s.hot[c], alt = m.hot === 'alt' ? hot : c === 'slg' ? 'plain' : m.alt[1].id;
  const have = l.products.map(p => p.kind), order = [...kinds].sort((a, b) => (b.id === hot) - (a.id === hot) || (b.style === s.mood) - (a.style === s.mood) || have.includes(a.id) - have.includes(b.id));
  const k = order.find(x => ok({ kind: x.id, alt })); return k ? { kind: k.id, alt } : null;
}
// what everyone wants this year
function yearly(s) {
  for (const c in MAKE) if (MAKE[c].hot) s.hot[c] = pick(MAKE[c][MAKE[c].hot].filter(x => !x.need)).id;
  s.harvest = Math.round(rand(-9, 9));
}
function themesFor(s) {
  const a = [...THEMES].sort(() => Math.random() - 0.5), mood = a.find(t => t[1] === s.mood);
  return [mood, ...a.filter(t => t !== mood && t[1] !== s.mood).slice(0, 3)].sort(() => Math.random() - 0.5);
}

/* ---------- money and power ---------- */
function borrow(s, n) { n = Math.min(n, credit(s)); if (n <= 0) return false; s.loan += n; s.cash += n; return true; }
function repay(s, n) { n = Math.min(n, s.loan, s.cash); if (n <= 0) return false; s.loan -= n; s.cash -= n; return true; }
const sharePrice = s => groupValue(s) * 0.1;
function sellShares(s) { if (s.stake <= 20) return false; s.cash += sharePrice(s) * 0.92; s.stake -= 10; return true; }
function buyShares(s) { if (s.stake >= 100 || !pay(s, sharePrice(s) * 1.15)) return false; s.stake += 10; return true; }
const nameOf = b => B[b.i][0];
// independents want a good price; a group only lets go for far more; the proudest families wait until you are somebody
function askPrice(s, b, m) {
  const v = brandStats(s, b, m).value, proud = !b.owner && b.D >= 85;
  return { price: v * (b.owner ? 2 : proud ? 1.8 : 1.35) * (role(s) === 'financier' ? 0.8 : 1), proud, open: groupValue(s) >= v * (b.owner ? 1 : proud ? 1.2 : 0.35) };
}
function acquire(s, i) {
  const b = s.brands[i]; if (!b || b.owner === 'you' || s.houses.length >= 12) return null;
  const a = askPrice(s, b), st = brandStats(s, b); if (!a.open || !pay(s, a.price)) return null;
  const R = B[b.i], h = { id: s.nextId++, name: R[0], color: pick(D.COLORS.filter(c => !s.houses.some(x => x.color === c)).concat(s.houses.length > 9 ? D.COLORS : [])), D: b.D, A: b.A, H: clamp(b.D - 15, 10, 95), lines: {}, stores: {}, works: {}, mk: 2, unsold: 0, designer: null, style: pick(Object.keys(STYLES)), buzz: 0, licence: null, last: null, hist: [], real: true, k: {} };
  const lvl = R[4] > 0.8 ? 4 : R[4] > 0.55 ? 3 : R[4] > 0.32 ? 2 : 1;
  h.stores = { eu: lvl, am: Math.max(1, lvl - (lvl > 2 ? 0 : 1)), as: Math.max(0, lvl - 1), me: Math.max(0, lvl - 2) };
  h.designer = { ...newDesigner(s), talent: int(58, 76), since: s.q };
  h.auto = true;
  const price = b.D >= 80 ? 2 : b.D >= 50 ? 1 : 0;
  Object.keys(R[5]).forEach(c => {
    const l = newLine(c, clamp(b.D - 6, 30, 92)); h.lines[c] = l; l.price = price; l.aim = b.D > 78 ? 2 : 1; l.vol = CATS[c].chan ? 2 : 1; l.loyal = 0.6;
    if (c === 'watches') l.move = b.D > 85 ? 3 : b.D > 65 ? 2 : 1;
    l.products = [product(s, c, c === 'rtw' ? 'The house collection' : 'The classic ' + CATS[c].one, c === 'watches' ? 'sport' : firstKind(c), 66)];
    if (MAKE[c]) l.products[0].alt = MAKE[c].alt[0].id;
    h.k[c] = clamp(brandPull(b, c) / pull(s, h, c), 0.3, 6);
    l.cap = market(s, c) * brandPull(b, c) / mass(s, c) * 1.15;
  });
  h.hist = Array.from({ length: 4 }, () => ({ r: st.rev, p: st.rev * 0.2 })); h.last = { rev: st.rev, profit: st.rev * 0.2 };
  b.owner = 'you'; h.b = b.i; version++; s.houses.push(h); return h;
}
function sellHouse(s, hid) {
  const h = houseOf(s, hid); if (!h || s.houses.length < 2) return false;
  s.cash += houseValue(s, h); s.houses = s.houses.filter(x => x !== h);
  if (h.b != null) { const b = s.brands.find(x => x.i === h.b); b.owner = ''; b.D = h.D; b.A = h.A; version++; }
  return true;
}

/* ---------- things that happen ---------- */
const has = (h, c) => !!h.lines[c];
const EVENTS = {
  carpet: { title: 'The red carpet', if: () => true, text: h => `A film star wants to wear ${h.name} to the biggest night of the year. The stylist wants a fee.`, a: ['Pay the stylist', (s, h) => ({ cost: 6e4 * size(s, h), A: 5, buzz: 4 }), 'more fame, some buzz'], b: ['Lend it, no fee', () => ({ A: 1 }), 'maybe they wear it'] },
  fake: { title: 'Copies in the market', if: h => h.D > 45, text: h => `Fake ${h.name} is turning up on every street corner.`, a: ['Send the lawyers', (s, h) => ({ cost: 1.2e5 * size(s, h) }), 'protects your image'], b: ['Take it as a compliment', () => ({ A: 3, D: -4 }), 'more fame, less desirable'] },
  collab: { title: 'A strange invitation', if: h => h.D > 35, text: h => `A skateboard label wants to make a collection with ${h.name}. The young will queue around the block. Your oldest clients will not.`, a: ['Do it', (s, h) => ({ cash: 0.35 * Math.max(4e5, revOf(h)), A: 7, H: -4, D: -2, buzz: 3 }), 'cash and fame, less heritage'], b: ['Politely decline', () => ({ H: 1 }), 'heritage'] },
  licence: { title: 'A licence offer', if: h => !h.licence, text: h => `A manufacturer wants to put the ${h.name} name on eyewear, towels and umbrellas. They send you a cheque every quarter for three years.`, a: ['Sign', (s, h) => ({ licence: { cash: Math.max(1.5e5, revOf(h) * 0.12), left: 12, image: 8 } }), 'steady cash, cheaper image for 3 years'], b: ['Never', () => ({ buzz: 1 }), 'your name stays yours'] },
  museum: { title: 'The museum calls', if: h => h.H > 25, text: h => `A great museum is planning a retrospective of ${h.name}. They hope you will help to pay for it.`, a: ['Sponsor it', (s, h) => ({ cost: 1.5e5 * size(s, h), H: 7, buzz: 3 }), 'heritage'], b: ['Lend a few pieces', () => ({ H: 2 }), 'a little heritage'] },
  archive: { title: 'A box in the attic', if: h => h.H > 15, text: h => `Someone has found a box of original drawings from the first years of ${h.name}.`, a: ['Restore and show them', (s, h) => ({ cost: 5e4 * size(s, h), H: 5 }), 'heritage'], b: ['Sell them to a collector', (s, h) => ({ cash: 1.4e5 * size(s, h), H: -2 }), 'cash'] },
  leather: { title: 'The best tannery is for sale', if: h => has(h, 'bags'), text: () => 'The family that has tanned your leather for forty years wants to retire. A rival is already at the door.', a: ['Buy the tannery', (s, h) => ({ cost: 3e5 * size(s, h), craft: ['bags', 9] }), 'better bags for good'], b: ['Find another supplier', () => ({ craft: ['bags', -6] }), 'craft suffers'] },
  auction: { title: 'A record at auction', if: h => has(h, 'watches') && h.D > 40 && h.lines.watches.wait > 5, text: h => `An early ${h.name} watch comes up for auction. The room is full. You could make sure it sells well.`, a: ['Bid through a friend', (s, h) => ({ cost: 2e5 * size(s, h), H: 4, buzz: 6 }), 'a record price, and headlines'], b: ['Let the market decide', () => (Math.random() < 0.5 ? { buzz: 4, H: 2 } : { buzz: -4 }), 'it can go either way'] },
  strike: { title: 'Quiet in the workshop', if: () => true, text: h => `The artisans of ${h.name} have put down their tools. They want better pay.`, a: ['They are right', (s, h) => ({ cost: 9e4 * size(s, h), craftAll: 4 }), 'better craft'], b: ['Hold firm', () => ({ craftAll: -6 }), 'the best ones leave'] },
  shop: { title: 'The corner', if: h => h.stores.eu < 4 && !h.works.eu, text: h => `The best corner in Paris is suddenly free. The landlord gives ${h.name} one week.`, a: ['Take it', (s, h) => ({ cost: 0.6 * storeCost(s, h, 'eu'), store: 'eu' }), 'your next step in Europe at 40% off'], b: ['Too expensive', () => ({}), 'nothing changes'] },
  outlet: { title: 'A tempting pallet', if: () => true, text: h => `A discount chain will take as much ${h.name} as you can give them, no questions asked.`, a: ['Clear the shelves', (s, h) => ({ cash: 0.5 * Math.max(3e5, revOf(h)), D: -7 }), 'quick cash, cheaper image'], b: ['Hang up', () => ({}), 'nothing changes'] },
  poach: { title: 'Someone wants your designer', if: h => h.designer && !h.designer.self && h.designer.talent > 60, text: h => `A bigger group has made ${h.designer.name} an offer. ${h.name} can match it, or say goodbye.`, a: ['Match the offer', (s, h) => ({ cost: 5 * designerFee(s, h, h.designer) }), 'they stay'], b: ['Let them go', () => ({ quit: true }), 'you need a new designer'] },
  perfumer: { title: 'A nose without a house', if: h => has(h, 'fragrance'), text: () => 'A celebrated perfumer has left her employer. She will rework your best scent, if you pay for the finest materials.', a: ['Give her everything', (s, h) => ({ cost: 1.6e5 * size(s, h), best: ['fragrance', 9] }), 'your best fragrance improves'], b: ['Not now', () => ({}), 'nothing changes'] },
  stone: { title: 'A stone with a name', if: h => has(h, 'jewelry'), text: h => `A famous diamond comes up for sale. Whoever sets it will be in every newspaper. ${h.name} is invited to bid.`, a: ['Buy it', (s, h) => ({ cost: 2.5e5 * size(s, h), H: 4, buzz: 5, best: ['jewelry', 7] }), 'heritage, buzz and a better jewel'], b: ['Let it go', () => ({}), 'nothing changes'] },
  frost: { title: 'Frost in the vineyard', if: h => has(h, 'champagne'), text: () => 'It is April, and tonight it will freeze. Thousands of candles between the vines could save the harvest.', a: ['Light the candles', (s, h) => ({ cost: 1e5 * size(s, h), craft: ['champagne', 6] }), 'better wine'], b: ['Hope for the best', () => ({ craft: ['champagne', -6] }), 'the wine suffers'] },
  guest: { title: 'A guest without a name', if: h => has(h, 'hotels'), text: h => `A king wants a whole floor of the ${h.name} hotel for a month, and complete silence about it.`, a: ['Of course', (s, h) => ({ cost: 8e4 * size(s, h), D: 3 }), 'more desirable'], b: ['Tell one journalist', () => ({ A: 5, D: -4 }), 'fame, less desirable'] },
  tycoon: { title: 'The boat must be bigger', if: h => has(h, 'yachts'), text: () => 'Your best client has seen his neighbour’s yacht. His must be two metres longer, by summer.', a: ['Build day and night', (s, h) => ({ cost: 1e5 * size(s, h), buzz: 5 }), 'everyone will talk about it'], b: ['Good things take time', () => ({ craft: ['yachts', 4] }), 'better craft'] },
  shade: { title: 'Sold out by noon', if: h => has(h, 'beauty'), text: h => `A singer wore a ${h.name} shade on stage, and it was gone by noon. The factory could make a million more by Friday.`, a: ['Make a million', (s, h) => ({ cash: 0.3 * Math.max(4e5, revOf(h)), D: -4 }), 'quick cash, cheaper image'], b: ['Let them wait', () => ({ buzz: 5 }), 'buzz'] },
  scarf: { title: 'Around a famous neck', if: h => has(h, 'accessories'), text: h => `A queen has been photographed in a ${h.name} scarf, feeding her horses. Nobody paid her.`, a: ['Print the photo everywhere', () => ({ A: 6, H: -1 }), 'fame'], b: ['Say nothing', () => ({ H: 3, D: 1 }), 'heritage'] },
  architect: { title: 'The apartment', if: h => has(h, 'home'), text: h => `A magazine wants to photograph an apartment furnished only with ${h.name}. You would have to furnish it first.`, a: ['Furnish it', (s, h) => ({ cost: 7e4 * size(s, h), best: ['home', 7], A: 2 }), 'a better home collection'], b: ['No time', () => ({}), 'nothing changes'] },
  treaty: { title: 'The signature', if: h => has(h, 'writing'), text: h => `Two presidents will sign a peace treaty next week. Someone suggests a ${h.name} pen.`, a: ['Make two, by hand', (s, h) => ({ cost: 5e4 * size(s, h), H: 6 }), 'heritage'], b: ['Send two from the shop', () => ({ H: 2 }), 'a little heritage'] },
  vip: { title: 'A very important client', if: h => h.D > 50 && (has(h, 'bags') || has(h, 'watches')), text: h => `A billionaire offers a fortune to skip the ${h.name} waiting list. Others will hear about it.`, a: ['Everyone waits', () => ({ D: 3 }), 'more desirable'], b: ['Open the back door', (s, h) => ({ cash: 0.25 * revOf(h), D: -3 }), 'cash, less desirable'] }
};
const RIVAL = { title: 'An offer you can refuse', text: (h, x) => `${x.by} wants to buy ${h.name}.` };
function apply(s, h, fx) {
  if (fx.cost) s.cash -= fx.cost;
  if (fx.cash) s.cash += fx.cash;
  for (const k of ['D', 'A', 'H']) if (fx[k]) h[k] = clamp(h[k] + fx[k] * (k === 'H' && fx[k] > 0 && role(s) === 'heir' ? 1.5 : 1), 0, 100);
  if (fx.buzz) h.buzz += fx.buzz;
  if (fx.licence) h.licence = fx.licence;
  if (fx.craft && h.lines[fx.craft[0]]) h.lines[fx.craft[0]].craft = clamp(h.lines[fx.craft[0]].craft + fx.craft[1], 5, 100);
  if (fx.craftAll) Object.values(h.lines).forEach(l => l.craft = clamp(l.craft + fx.craftAll, 5, 100));
  if (fx.best && h.lines[fx.best[0]]) { const p = live(h.lines[fx.best[0]])[0]; if (p) p.score = clamp(p.score + fx.best[1], 0, 99); }
  if (fx.store && h.stores[fx.store] < 5) h.stores[fx.store]++;
  if (fx.quit) h.designer = null;
}
// what an open question looks like on screen
function question(s, e) {
  const h = houseOf(s, e.hid);
  if (e.k === 'bid') return h && { title: RIVAL.title, text: `${e.by} offers ${'{price}'} for ${h.name}. That is ${Math.round((e.price / houseValue(s, h) - 1) * 100)}% more than it is worth today.`, price: e.price, a: ['Sell the house', 0, 'the money is yours'], b: ['It is not for sale', 0, 'nothing changes'] };
  if (e.k === 'raid') return { title: 'Someone is buying your shares', text: `You own only ${s.stake}% of your group, and ${e.by} is quietly buying the rest. Fight back, or lose another 10%.`, a: ['Fight for control', e.price, 'they back off for now'], b: ['Let them', 0, 'you lose 10%'] };
  const x = EVENTS[e.k]; if (!x || !h) return null;
  const fx = x.a[1](s, h), fb = x.b[1](s, h);
  return { title: x.title, text: x.text(h), a: [x.a[0], fx.cost || 0, x.a[2], fx.cash || 0], b: [x.b[0], fb.cost || 0, x.b[2], fb.cash || 0] };
}
function answer(s, key) {
  const e = s.pending[0]; if (!e) return false;
  const h = houseOf(s, e.hid);
  if (e.k === 'bid') { if (key === 'a' && h && s.houses.length > 1) { s.cash += e.price; const v = houseValue(s, h); s.cash -= v; sellHouse(s, h.id); } }
  else if (e.k === 'raid') { if (key === 'a') { if (!pay(s, e.price)) return false; } else s.stake -= 10; checkOver(s); }
  else if (EVENTS[e.k] && h) { const fx = EVENTS[e.k][key][1](s, h); if (fx.cost && s.cash < fx.cost) return false; apply(s, h, fx); }
  s.pending.shift(); return true;
}
function checkOver(s) { if (s.stake <= 10 && !s.over) s.over = { q: s.q, value: Math.round(groupValue(s)) }; }

/* ---------- the quarter ---------- */
function endQuarter(s) {
  if (s.pending.length || s.over) return null;
  const notes = [], rep = { q: s.q, houses: [], rev: 0, profit: 0 };
  s.houses.filter(h => h.auto).forEach(h => manage(s, h));
  const plans = s.houses.map(h => Object.fromEntries(Object.keys(h.lines).map(c => [c, plan(s, h, c)])));
  s.houses.forEach((h, i) => {
    let rev = 0, cost = 0; const rows = [];
    for (const [c, l] of Object.entries(h.lines)) {
      const p = plans[i][c], real = p.want * (c === 'rtw' ? rand(0.75, 1.25) : rand(0.93, 1.07)), have = p.make + l.stock, frag = !!CATS[c].chan;
      const sold = Math.min(have, real); let left = have - sold, extra = 0, back = 0, dumped = false;
      if (!frag && l.vol === 3) { extra = Math.min(left, real * 0.4); left -= extra; }
      if (c === 'rtw') { if (left > have * 0.04) { back = left * UNSOLD[h.unsold].back; dumped = h.unsold > 0; } left = 0; }
      const r = sold * (1 - (frag ? CHANNELS[l.vol].cut : 0)) + extra * 0.55 + back, k = p.make * cogsOf(s, h, l, l.price);
      const f = l.vol === 3 && !frag ? (sold + extra) / Math.max(1, real) : Math.min(have / Math.max(1, real), 1.05);
      l.stock = left; l.last = { rev: r, cost: k, want: real, sold: sold + extra, f, vol: l.vol, dumped, full: p.full };
      if (!frag) l.wait = f < 0.97 ? Math.min(36, l.wait + (1 - f) * 3.2) : Math.max(0, l.wait - 2.5);
      rev += r; cost += k; rows.push({ cat: c, rev: r, gross: r - k, wait: l.wait, full: p.full });
      // craft moves towards what you pay for
      const aim = Math.max(CRAFTS[l.aim].aim, role(s) === 'artisan' ? 80 : 0);
      l.craft += clamp(aim - l.craft, -2, (role(s) === 'merchant' ? 0.9 : 1.5));
      // products age; the wanted ones become icons
      for (const x of l.products) {
        const age = s.q - x.born;
        if (c === 'champagne') x.score = age < 24 ? Math.min(98, x.score + 0.35) : x.icon ? x.score : Math.max(20, x.score - 0.8);   // good wine gets better, for a while
        else if (!x.icon) x.score = Math.max(20, x.score - CATS[c].decay * 0.6 * (x.alt === 'colour' && c === 'slg' ? 1.8 : 1));
        if (!x.icon && c !== 'rtw' && x.score >= 58 && h.D >= 40 && x === live(l)[0]) {
          const hard = frag ? (l.vol <= 1 && h.A >= 45 ? 0.6 : 0) : f <= 0.9 ? 1 : 0;
          x.pts += hard * (x.score - 50) / 13 * (x.top || 1);
          if (x.pts >= ICON_AT) { x.icon = true; x.score = Math.max(x.score, 80); h.H = clamp(h.H + 5 * (1 - h.H / 130), 0, 100); h.buzz += 6; s.icons++; notes.push({ type: 'icon', hid: h.id, house: h.name, p: x }); }
        }
      }
      if (c === 'beauty') l.loyal = clamp(l.loyal + (live(l)[0] && live(l)[0].score >= 55 ? 0.025 : -0.05), 0, 1);
      if (c === 'writing') h.H = clamp(h.H + 0.12, 0, 100);
      if (l.build && l.build.done <= s.q + 1) { l.cap = l.build.to; l.build = null; notes.push({ type: 'built', house: h.name, cat: c }); }
    }
    const M = MARKETING[h.mk], mk = M.share * rev + M.min * infl(s) * (h.mk ? 1 : 0), shops = storeUpkeep(s, h), des = h.designer ? designerFee(s, h, h.designer) : 0, office = 5e4 * infl(s) + rev * (0.05 + 0.006 * (s.houses.length - 1) + (h.auto ? 0.02 : 0));
    let lic = 0; if (h.licence) { lic = h.licence.cash; if (--h.licence.left <= 0) { h.licence = null; notes.push({ type: 'text', text: `The licence on ${h.name} has ended.` }); } }
    const profit = rev + lic - cost - mk - shops - des - office;
    s.cash += profit; h.last = { rev: rev + lic, profit, goods: cost, mk, shops, des, office, lic };
    h.hist.push({ r: Math.round(rev + lic), p: Math.round(profit) }); if (h.hist.length > 12) h.hist.shift();
    rep.houses.push({ id: h.id, name: h.name, rev: rev + lic, profit, rows, D0: h.D }); rep.rev += rev + lic; rep.profit += profit;
    // fame and heritage
    h.A = clamp(h.A + M.gain * (role(s) === 'celebrity' ? 1.5 : 1) * (1 - h.A / 105) + sum(Object.values(h.stores), x => x) * 0.05 - 0.9 * h.A / 50 * (role(s) === 'celebrity' && !h.mk ? 1.4 : 1), 1, 100);
    h.H = clamp(h.H + 0.1 * (role(s) === 'heir' ? 2 : 1), 0, 100);
    const d = desire(s, h); h.D = clamp(h.D + (d.aim - h.D) * (d.aim > h.D ? 0.08 : 0.11), 2, 100); h.buzz *= 0.8;
    rep.houses[rep.houses.length - 1].D1 = h.D;
  });
  // the bank and the family
  const interest = s.loan * rate(s); s.cash -= interest; rep.interest = interest;
  if (role(s) === 'heir' && rep.profit > 0) { rep.family = rep.profit * 0.08; s.cash -= rep.family; }
  s.q++;
  for (const h of s.houses) for (const l of Object.values(h.lines)) if (l.project && l.project.done <= s.q) finishProject(s, h, l, notes);
  for (const h of s.houses) for (const g in h.works) if (h.works[g] <= s.q) { delete h.works[g]; h.stores[g] = Math.min(5, h.stores[g] + 1); notes.push({ type: 'shop', house: h.name, region: g, level: h.stores[g] }); }
  world(s, notes);
  if (s.cash < 0) {
    const need = -s.cash * 1.1; if (credit(s) >= need) { borrow(s, need); notes.push({ type: 'text', text: 'You ran out of cash. The bank covered it with a loan.' }); }
    else { s.cash = Math.max(3e5 * infl(s), sum(s.houses, h => houseValue(s, h)) * 0.12); s.stake -= 10; notes.push({ type: 'rescue' }); checkOver(s); }
  }
  s.value = groupValue(s); s.best = Math.max(s.best, s.value); s.hist.push(Math.round(s.value)); if (s.hist.length > 400) s.hist.shift();
  const rank = ranking(s).findIndex(x => x.you) + 1; rep.rank = rank;
  while (STEPS[s.steps] && stepDone(s, STEPS[s.steps], rank)) { notes.push({ type: 'step', i: s.steps }); if (STEPS[s.steps].rank === 1) s.first = s.q; s.steps++; }
  happen(s, notes);
  rep.notes = notes; return rep;
}
const stepDone = (s, t, rank) => t.at ? s.value >= t.at : t.d ? s.houses.some(h => h.D >= t.d) : t.houses ? s.houses.length >= t.houses : t.icons ? s.icons >= t.icons : rank <= t.rank;

function world(s, notes) {
  if (--s.econ.left <= 0) {
    const was = s.econ.phase; s.econ = was === 'normal' ? { phase: Math.random() < 0.5 ? 'boom' : 'slump', left: int(4, 7) } : { phase: 'normal', left: int(9, 18) };
    notes.push({ type: 'text', text: { boom: 'The world feels rich. Everybody is spending.', slump: 'A slump. People are putting off luxuries, watches first.', normal: was === 'slump' ? 'The slump is over.' : 'The boom has cooled down.' }[s.econ.phase] });
  }
  if (--s.moodLeft <= 0) { s.mood = pick(Object.keys(STYLES).filter(x => x !== s.mood)); s.moodLeft = int(6, 11); notes.push({ type: 'text', text: `Fashion has changed its mind: ${STYLES[s.mood].toLowerCase()} is in.` }); }
  if (quarter(s) === 0) { s.family = pick(Object.keys(FAMILIES)); s.bagMood = pick(BAGS).id; yearly(s); }
  s.stones = clamp(s.stones * rand(0.88, 1.13) + (1 - s.stones) * 0.08, 0.55, 1.8);
  version++;
  if (quarter(s) % 2 === 0) s.themes = themesFor(s);
  if (s.q % 3 === 0) s.designers.shift();
  while (s.designers.length < 4) s.designers.push(newDesigner(s));
  // the closer you get to the top, the harder the great names fight back
  const top = ranking(s).find(x => !x.you).value, threat = Math.min(1.2, groupValue(s) / top);
  for (const b of s.brands) {
    if (b.owner === 'you') continue;
    b.D = clamp(b.D + rand(-1.1, 1.1) + (b.b0 - b.D) * 0.03, 30, 99); b.A = clamp(b.A + rand(-0.6, 0.6), 20, 100); b.k = clamp(b.k * rand(0.97, 1.03) + (1 + (b.D > 65 ? threat * 0.6 : 0) - b.k) * 0.03, 0.6, 2);
  }
  // now and then a group swallows an independent
  if (s.q > 24 && Math.random() < 0.02) {
    const prey = s.brands.filter(b => !b.owner && b.D < 85), by = pick(['LVMH', 'Kering', 'Richemont', 'Puig', 'Prada Group']);
    if (prey.length > 6) { const b = pick(prey); b.owner = by; notes.push({ type: 'text', text: `${by} has bought ${nameOf(b)}.` }); }
  }
  s.news = [...notes.filter(n => n.type === 'text').map(n => ({ q: s.q, t: n.text })), ...s.news].slice(0, 12);
}
function happen(s) {
  if (s.over) return;
  if (s.stake < 50 && Math.random() < 0.05 + (50 - s.stake) / 250) { s.pending.push({ k: 'raid', by: pick(['LVMH', 'Kering', 'Richemont']), price: Math.round(s.value * 0.05) }); return; }
  if (s.houses.length > 1 && Math.random() < 0.02) { const h = pick(s.houses); s.pending.push({ k: 'bid', hid: h.id, by: pick(['LVMH', 'Kering', 'Richemont', 'Puig']), price: Math.round(houseValue(s, h) * rand(1.2, 1.8)) }); return; }
  if (s.q < 2 || Math.random() > 0.42) return;
  const h = pick(s.houses), ks = Object.keys(EVENTS).filter(k => EVENTS[k].if(h) && s.q - (s.seen[k] ?? -99) > 14);
  if (!ks.length) return;
  const k = pick(ks); s.seen[k] = s.q; s.pending.push({ k, hid: h.id });
}

/* ---------- achievements ---------- */
const lines = s => s.houses.flatMap(h => Object.values(h.lines)), prods = s => lines(s).flatMap(l => l.products);
const ACHIEVEMENTS = [
  ['first', 'First creation', 'Launch something new', s => prods(s).some(p => p.born > 0)], ['ninety', 'Masterpiece', 'Create something rated 90 or more', s => prods(s).some(p => p.score >= 90 && !p.icon)],
  ['icon', 'Icon', 'Turn a creation into an icon', s => s.icons >= 1], ['icons', 'Hall of icons', 'Create 5 icons', s => s.icons >= 5], ['list', 'See you in three years', 'Have a 36-month waiting list', s => lines(s).some(l => l.wait >= 36)],
  ['all', 'Head to toe', 'Have eight categories in one house', s => s.houses.some(h => Object.keys(h.lines).length >= 8)], ['every', 'The whole wide world', 'Sell something in all 15 categories', s => CAT.every(c => s.houses.some(h => h.lines[c]))],
  ['sail', 'Anchors aweigh', 'Launch a yacht', s => prods(s).some(p => p.cat === 'yachts' && p.born > 0)], ['cellar', 'Patience', 'Have a champagne rated 90 or more', s => prods(s).some(p => p.cat === 'champagne' && p.score >= 90)], ['rooms', 'Do not disturb', 'Have five hotels in one house', s => s.houses.some(h => h.lines.hotels && h.lines.hotels.products.length >= 5)], ['move', 'Tick of our own', 'Build your own in-house movement', s => s.houses.some(h => !h.real && h.lines.watches && h.lines.watches.move >= 2)],
  ['show', 'Front row', 'Put on 10 shows', s => s.shows >= 10], ['buy', 'Shopping', 'Buy a famous house', s => s.houses.some(h => h.real)], ['five', 'A family of five', 'Own five houses', s => s.houses.length >= 5],
  ['ninetyD', 'Untouchable', 'Reach 90 desirability', s => s.houses.some(h => !h.real && h.D >= 90)], ['known', 'Household name', 'Reach 90 fame', s => s.houses.some(h => !h.real && h.A >= 90)], ['old', 'Living history', 'Reach 95 heritage', s => s.houses.some(h => !h.real && h.H >= 95)],
  ['world', 'On every avenue', 'Reach the top shop level in a region', s => s.houses.some(h => Object.values(h.stores).some(x => x >= 5))], ['hundred', 'Ten zeros', 'Be worth $10 billion', s => s.value >= 1e10], ['clean', 'My own boss', 'Be worth $1 billion and own 100%, without debt', s => s.value >= 1e9 && s.stake >= 100 && s.loan < 1],
  ['one', 'Number one', 'Become the biggest group in the world', s => s.first != null], ['alone', 'One name is enough', 'Be worth $20 billion with a single house', s => s.houses.length === 1 && s.value >= 2e10]
];
function checkAchievements(s) { const got = ACHIEVEMENTS.filter(a => !s.achieved.includes(a[0]) && a[3](s)); got.forEach(a => s.achieved.push(a[0])); return got; }

/* ---------- saves: every value is checked, anything unknown is dropped ---------- */
function load(x) {
  if (!x || typeof x !== 'object' || !Array.isArray(x.houses) || !x.houses.length) return null;
  const num = (v, a = 0, b = 1e15, d = a) => typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : d;
  const whole = (v, a = 0, b = 1e9, d = a) => Math.floor(num(v, a, b, d));
  const arr = v => Array.isArray(v) ? v.filter(i => i && typeof i === 'object') : [];
  const text = (v, d) => typeof v === 'string' && v.trim() ? v.slice(0, 40) : d;
  const from = (v, list, d) => list.includes(v) ? v : d;
  const styles = Object.keys(STYLES), fams = Object.keys(FAMILIES), owners = ['', 'you', ...new Set(B.map(b => b[1]))];
  const s = newGame({ role: from(x.role, Object.keys(ROLES), 'heir') });
  s.q = whole(x.q, 0, 4000); s.cash = num(x.cash, -1e15); s.loan = num(x.loan); s.stake = whole(x.stake, 0, 100, 100); s.steps = whole(x.steps, 0, STEPS.length); s.icons = whole(x.icons); s.shows = whole(x.shows); s.best = num(x.best);
  s.first = Number.isInteger(x.first) ? whole(x.first) : null;
  s.econ = { phase: from(x.econ && x.econ.phase, ['boom', 'normal', 'slump'], 'normal'), left: whole(x.econ && x.econ.left, 1, 40, 8) };
  s.mood = from(x.mood, styles, 'classic'); s.moodLeft = whole(x.moodLeft, 1, 40, 6); s.family = from(x.family, fams, 'floral'); s.bagMood = from(x.bagMood, BAGS.map(b => b.id), 'top');
  const person = d => ({ id: whole(d.id), name: text(d.name, 'Unknown'), talent: whole(d.talent, 20, 99), style: from(d.style, styles, 'classic'), since: whole(d.since), ...(d.self ? { self: true } : {}) });
  s.designers = arr(x.designers).slice(0, 8).map(person);
  s.brands.forEach((b, i) => { const o = arr(x.brands).find(y => y.i === i); if (o) { b.D = num(o.D, 5, 100, b.D); b.A = num(o.A, 5, 100, b.A); b.k = num(o.k, 0.3, 3, 1); b.owner = from(o.owner, owners, b.owner); } });
  const kinds = { ...Object.fromEntries(Object.keys(MAKE).map(c => [c, MAKE[c].kind.map(y => y.id)])), watches: WATCHES.map(w => w.id), bags: BAGS.map(b => b.id), fragrance: fams, rtw: styles };
  for (const c in MAKE) if (MAKE[c].hot && x.hot && MAKE[c][MAKE[c].hot].some(y => y.id === x.hot[c])) s.hot[c] = x.hot[c];
  s.stones = num(x.stones, 0.5, 2, 1); s.harvest = whole(x.harvest, -9, 9, 0);
  s.houses = arr(x.houses).slice(0, 12).map(h => {
    const o = { id: whole(h.id), name: text(h.name, 'Maison'), color: /^#[0-9a-f]{6}$/i.test(h.color) ? h.color : D.COLORS[0], D: num(h.D, 1, 100, 30), A: num(h.A, 1, 100, 10), H: num(h.H, 0, 100), lines: {}, stores: {}, works: {}, mk: whole(h.mk, 0, 3, 1), unsold: whole(h.unsold, 0, 2),
      designer: h.designer && typeof h.designer === 'object' ? person(h.designer) : null, style: from(h.style, styles, 'classic'), buzz: num(h.buzz, -60, 60, 0), licence: h.licence && typeof h.licence === 'object' ? { cash: num(h.licence.cash), left: whole(h.licence.left, 1, 20), image: 8 } : null,
      last: h.last && typeof h.last === 'object' ? Object.fromEntries(['rev', 'profit', 'goods', 'mk', 'shops', 'des', 'office', 'lic'].map(k => [k, num(h.last[k], -1e15, 1e15, 0)])) : null, hist: arr(h.hist).slice(-12).map(i => ({ r: num(i.r), p: num(i.p, -1e15, 1e15, 0) })), real: !!h.real, auto: !!h.auto };
    for (const r in REGIONS) { o.stores[r] = whole(h.stores && h.stores[r], 0, 5); if (h.works && Number.isInteger(h.works[r])) o.works[r] = whole(h.works[r], s.q + 1, s.q + 12); }
    if (h.real) { o.b = whole(h.b, 0, B.length - 1); o.k = {}; }
    for (const c of CAT) {
      const l = h.lines && h.lines[c]; if (!l || typeof l !== 'object') continue;
      const j = l.project, n = { cat: c, craft: num(l.craft, 5, 100, 40), aim: whole(l.aim, 0, 3, 1), cap: num(l.cap, 1e5, 1e13, CATS[c].cap), build: l.build && typeof l.build === 'object' ? { done: whole(l.build.done, 0, s.q + 12), to: num(l.build.to, 1e5, 1e13) } : null, vol: whole(l.vol, 0, 3, 1), price: whole(l.price, 0, 3, 1),
        products: arr(l.products).slice(0, 16).map(p => ({ id: whole(p.id), cat: c, name: text(p.name, 'Untitled'), kind: from(p.kind, kinds[c], kinds[c][0]), score: num(p.score, 5, 99, 40), born: whole(p.born), pts: num(p.pts, 0, 99), icon: !!p.icon, top: num(p.top, 0.5, 2, 1), ...(LEATHERS.some(y => y.id === p.leather) ? { leather: p.leather } : {}), ...(MAKE[c] ? { alt: opt(c, 'alt', p.alt).id } : {}) })),
        wait: num(l.wait, 0, 36), loyal: num(l.loyal, 0, 1), stock: num(l.stock), project: null, last: l.last && typeof l.last === 'object' ? { rev: num(l.last.rev), cost: num(l.last.cost), want: num(l.last.want), sold: num(l.last.sold), f: num(l.last.f, 0, 3, 1), vol: whole(l.last.vol, 0, 3), dumped: !!l.last.dumped, full: !!l.last.full } : null };
      if (c === 'watches') n.move = whole(l.move, 0, 3);
      if (j && typeof j === 'object' && (j.type === 'move' && c === 'watches' && n.move < 3 || j.type === 'launch' && j.o && typeof j.o === 'object')) {
        const q = { type: j.type, done: whole(j.done, 0, s.q + 30), from: whole(j.from), o: {} }, i = j.o || {}; let ok = true;
        if (j.type === 'launch') {
          q.o.name = text(i.name, 'Untitled');
          if (c === 'watches' || c === 'bags') { q.o.kind = i.kind; ok = kinds[c].includes(i.kind); }
          if (c === 'bags') { q.o.leather = i.leather; ok = ok && LEATHERS.some(y => y.id === i.leather); }
          if (c === 'fragrance') { q.o.notes = i.notes; ok = Array.isArray(i.notes) && i.notes.length === 3 && ['top', 'heart', 'base'].every((k, m) => NOTES[k].some(y => y[0] === i.notes[m])); }
          if (MAKE[c]) { q.o.kind = i.kind; q.o.alt = i.alt; q.o.harvest = whole(i.harvest, -9, 9, 0); q.o.paid = num(i.paid); ok = kinds[c].includes(i.kind) && MAKE[c].alt.some(y => y.id === i.alt); }
          if (c === 'rtw') { q.o.theme = i.theme; q.o.scale = whole(i.scale, 0, 2); ok = THEMES.some(t => t[0] === i.theme); }
        }
        if (ok) n.project = q;
      }
      if (h.real) o.k[c] = num(h.k && h.k[c], 0.1, 10, 1);
      o.lines[c] = n;
    }
    return o;
  }).filter(h => Object.keys(h.lines).length);
  if (!s.houses.length) return null;
  s.brands.forEach(b => { if (b.owner === 'you' && !s.houses.some(h => h.b === b.i)) b.owner = ''; });
  s.pending = arr(x.pending).filter(e => (Object.hasOwn(EVENTS, e.k) || e.k === 'bid') ? houseOf(s, e.hid) && (e.k !== 'poach' || houseOf(s, e.hid).designer) : e.k === 'raid').slice(0, 5).map(e => ({ k: e.k, hid: whole(e.hid), by: from(e.by, owners.slice(2), 'LVMH'), price: num(e.price) }));
  s.themes = arr(x.themes).map(t => THEMES.find(y => y[0] === t[0])).filter(Boolean).slice(0, 4); if (s.themes.length < 4) s.themes = themesFor(s);
  s.news = arr(x.news).slice(0, 12).map(n => ({ q: whole(n.q), t: typeof n.t === 'string' ? n.t.slice(0, 200) : '' }));
  s.seen = {}; for (const k in EVENTS) if (x.seen && Number.isInteger(x.seen[k])) s.seen[k] = x.seen[k];
  s.achieved = ACHIEVEMENTS.map(a => a[0]).filter(k => Array.isArray(x.achieved) && x.achieved.includes(k));
  s.hist = Array.isArray(x.hist) ? x.hist.slice(-400).map(v => num(v)) : [];
  s.over = x.over && typeof x.over === 'object' ? { q: whole(x.over.q), value: num(x.over.value) } : null;
  s.nextId = 1 + Math.max(whole(x.nextId) - 1, ...s.designers.map(d => d.id), ...s.houses.flatMap(h => [h.id, ...Object.values(h.lines).flatMap(l => l.products.map(p => p.id))]));
  version++;
  s.value = groupValue(s);
  return s;
}

const api = { opt, makeTime, suggest, load, ICON_AT, newGame, year, quarter, infl, econ, market, houseOf, houseValue, groupValue, credit, rate, revOf, yearRev, yearProfit, designerFee, stale, crewTalent, demand, mass, allMass, plan, desire, live, appeal, ranking, brandStats, brandPull, askPrice, nameOf,
  set, setLine, storeCost, storeUpkeep, openStore, capCost, expand, lineCost, extend, foundCost, found, hire, fire, launchCost, canLaunch, launch, moveCost, develop, scent, family, size, borrow, repay, sharePrice, sellShares, buyShares, acquire, sellHouse,
  question, answer, endQuarter, stepDone, EVENTS, ACHIEVEMENTS, checkAchievements, B };
if (node) module.exports = api; else root.Engine = api;
})(this);
