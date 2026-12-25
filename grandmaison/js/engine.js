(function (root) {
const node = typeof module !== 'undefined';
const D = node ? require('./data.js') : root.Data, B = (node ? require('./brands.js') : root.Brands).BRANDS, Y = node ? require('./story.js') : root.Story, T = node ? require('./atelier.js') : root.Atelier;
T.setup(D.NOTES);
const { GROUPS, PROMISES, FLAWS, ERAS, POWERS, VERDICTS } = Y;
const { MAKE, OPENING, CATS, CAT, ROLES, REGIONS, STORE, PRICES, VOLUMES, CHANNELS, CRAFTS, MARKETING, UNSOLD, STYLES, WATCHES, MOVEMENTS, BAGS, LEATHERS, FAMILIES, NOTES, HARMONY, THEMES, SHOWS, STEPS } = D;
const rand = (a, b) => a + Math.random() * (b - a), int = (a, b) => Math.floor(rand(a, b + 1)), pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sum = (a, f) => a.reduce((t, x) => t + f(x), 0);
const START = 1990, ICON_AT = 27, TUNE = { threat: 1.5, word: 0.016, seed: 0.022, office: 0.09, shops: 0.045, design: -7 };
const year = s => START + Math.floor(s.q / 4), quarter = s => s.q % 4;
const infl = s => 1.02 ** (s.q / 4);
const role = s => s.role;
const houseOf = (s, id) => s.houses.find(h => h.id === id);
const econ = s => ({ boom: 1.12, normal: 1, slump: 0.76 })[s.econ.phase];
// pens slowly go out of daily life after 2000
const growth = (s, c) => c === 'writing' && s.q > 40 ? 1.06 ** 10 * 1.02 ** ((s.q - 40) / 4) : 1.06 ** (s.q / 4);
const eraIndex = q => { const y = START + q / 4; let i = 0; while (ERAS[i + 1] && y >= ERAS[i + 1].at) i++; return i; };
const era = s => ERAS[eraIndex(s.q)];
const market = (s, c) => { const e = era(s); return CATS[c].market * growth(s, c) * (1 + (econ(s) - 1) * CATS[c].swing) * (e.all || 1) * (e.cats && e.cats[c] || 1); };

/* ---------- people ---------- */
function newDesigner(s) {
  const talent = clamp(Math.round(rand(38, 72) + (Math.random() < 0.2 ? rand(10, 24) : 0) + Math.min(8, s.q / 12)), 35, 97);
  return { id: s.nextId++, name: pick(D.FIRST) + ' ' + pick(D.LAST), talent, style: pick(Object.keys(STYLES)), since: 0 };
}
// a designer's pay per quarter: a floor for the talent, plus a share of what the house sells
const designerFee = (s, h, d) => d.self ? 0 : Math.round(((d.talent / 60) ** 4 * 45e3 * infl(s) + revOf(h) * 0.008 * (d.talent / 60) ** 2) * (role(s) === 'financier' ? 1.35 : 1));
// long stays go stale
const stale = (s, d) => d.self ? 0 : clamp((s.q - d.since - 20) * 0.6, 0, 16);

function newManager(s) { const flaw = pick(Object.keys(FLAWS)); return { id: s.nextId++, name: pick(D.FIRST) + ' ' + pick(D.LAST), skill: int(flaw === 'none' ? 45 : 50, flaw === 'none' ? 82 : 92), flaw }; }
const managerFee = m => m ? 0.008 + Math.max(0, m.skill - 40) / 50 * 0.018 + (m.flaw === 'none' ? 0.008 : 0) : 0.02;   // share of sales

/* ---------- houses ---------- */
const revOf = h => h.last ? h.last.rev : 0;
// the last four quarters; a young house has to prove itself first
const yearRev = h => sum(h.hist.slice(-4), x => x.r);
const yearProfit = h => sum(h.hist.slice(-4), x => x.p);
function newLine(cat, craft) {
  return { cat, craft, aim: 1, cap: CATS[cat].cap, build: null, vol: 1, price: 1, products: [], wait: 0, loyal: 0, stock: 0, project: null, ...(cat === 'watches' ? { move: 0 } : {}), know: 0, last: null };
}
function product(s, cat, name, kind, score) { return { sold: 0, last: 0, id: s.nextId++, cat, name, kind, score: Math.round(score), born: s.q, pts: 0, icon: false }; }
function newHouse(s, o) {
  const h = { id: s.nextId++, name: o.name, color: o.color, D: o.D, A: o.A, H: o.H, lines: {}, stores: { eu: 1, am: 0, as: 0, me: 0 }, works: {}, mk: 1, unsold: 0, designer: null, style: o.style || pick(Object.keys(STYLES)), buzz: 0, licence: null, last: null, hist: [], real: false, auto: false, mgr: null, soul: 0, broken: 0, wide: 5, pop: 0, bench: false, online: 1 };
  addLine(s, h, o.cat, o.craft);
  s.houses.push(h);
  return h;
}
const firstKind = cat => ({ watches: 'dress', bags: 'top', fragrance: 'fresh', rtw: 'classic' })[cat] || MAKE[cat].kind[0].id;
// give a piece without a design one that matches its first choices
function lockOf(cat, o) { const lock = {}; T.KIT[cat].parts.forEach(p => { if (p.key === 'kind' || p.key === 'alt' || p.key === 'leather') { const i = p.opts.findIndex(x => x.id === o[p.key]); if (i >= 0) lock[p.key] = i; } }); if (o.notes) ['top', 'heart', 'base'].forEach((k, i) => { const n = T.KIT.fragrance.parts[i].opts.findIndex(x => x.id === o.notes[i]); if (n >= 0) lock[k] = n; }); return lock; }
function dress(p) { p.aud = pick(Object.keys(T.AUD)); p.d = T.studio(p.cat, 40, p.aud, () => true, { ...lockOf(p.cat, p), col: 0 }); const x = spec(p.cat, p.d); if (x.leather) p.leather = x.leather; if (x.alt) p.alt = x.alt; if (p.cat === 'fragrance') p.kind = family(x.notes[2]); }
// the engine's own words for a design
function spec(cat, d) { const x = T.chosen(cat, d); return cat === 'fragrance' ? { notes: [x.top, x.heart, x.base] } : cat === 'rtw' ? {} : { kind: x.kind, ...(x.alt ? { alt: x.alt } : {}), ...(x.leather ? { leather: x.leather } : {}) }; }
function addLine(s, h, cat, craft) {
  const l = newLine(cat, craft);
  const kind = firstKind(cat);
  l.word = Math.max(TUNE.seed, 0.22 * Math.max(0, ...Object.values(h.lines).map(x => x.word || 0)));
  l.products.push(product(s, cat, cat === 'rtw' ? 'The first collection' : freshName(s, cat), kind, 40 + craft * 0.2));
  dress(l.products[0]);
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
    designers: [], brands: [], pending: [], news: [], achieved: [], done: [], goals: [], rivals: {}, managers: [], later: [], hall: [], covers: [], star: null, power: 0, favour: 0, calm: 0, verdict: null, flags: {}, tray: [], cellar: [], client: null, book: {}, value: 0, hist: [], best: 0, first: null, over: null, raid: 0, icons: 0, shows: 0, seen: {} };
  s.brands = B.map((b, i) => ({ i, D: b[2], A: b[3], k: 1, owner: b[1], b0: b[2], hot: null }));
  for (const g in GROUPS) s.rivals[g] = { mood: 0, talked: -99 };
  while (s.managers.length < 3) s.managers.push(newManager(s));
  const h = newHouse(s, { name: o.name || pick(D.HOUSES), color: o.color || D.COLORS[0], D: R.D, A: R.A, H: R.H, craft: R.craft, cat, style: o.style });
  if (r === 'merchant') h.stores.am = 1;
  if (r === 'designer') h.designer = { id: s.nextId++, name: 'You', talent: 82, style: h.style, since: 0, self: true };
  if (r === 'artisan') h.lines[cat].aim = 2;
  for (let i = 0; i < 4; i++) s.designers.push(newDesigner(s));
  s.cellar = [3, 2, 1].map(i => ({ y: START - i, v: Math.round(rand(-9, 9)) })); while (s.tray.length < 5) s.tray.push(newStone());
  s.themes = themesFor(s); yearly(s);
  s.value = groupValue(s);
  s.hist.push(Math.round(s.value));
  return s;
}

/* ---------- what customers want ---------- */
function reach(s, h, cat) {
  let a = 0, b = 0;
  for (const r in REGIONS) { const w = REGIONS[r].w(year(s)) * REGIONS[r].taste[cat] * (r === 'as' && era(s).asia || 1); a += w * STORE.reach[h.stores[r]]; b += w * 15; }
  const own = (a / b) ** 0.62;
  if (!CATS[cat].chan) return own;
  const ch = CHANNELS[h.lines[cat].vol];
  return own * 0.3 + ch.reach * 0.7;
}
const live = l => l.products.filter(p => !p.rest).sort((a, b) => b.score - a.score);   // icons resting in the archive are not for sale
const opt = (cat, key, id) => MAKE[cat][key].find(x => x.id === id) || MAKE[cat][key][0];
// what a piece is worth to people right now: its reputation, the talk about it, and its family
const now = (p, l) => clamp(p.score + (p.heat || 0) + (p.kin || 0) + (p.run === 2 && p.score >= 65 ? 2 : 0), 5, 118);
function appeal(l, qt = 0) {
  let p = live(l).map(x => ({ kind: x.kind, score: now(x) })).sort((a, b) => b.score - a.score);
  if (!p.length) return 0.5;
  if (l.cat === 'footwear') p = p.map(x => ({ score: x.score * opt('footwear', 'kind', x.kind).season[qt] })).sort((a, b) => b.score - a.score);   // the right shoe for the season
  if (l.cat === 'hotels') return (p[0].score / 55) ** 1.3 * (0.75 + 0.3 * sum(p, x => x.score / 80));                                               // every hotel counts
  const wide = 1 + 0.025 * Math.min(4, sum(l.products, x => x.n ? x.n[1] : 0));
  return wide * (p[0].score / 55) ** 1.3 * (1 + 0.14 * Math.min(3, sum(p.slice(1), x => x.score / 100)));
}
function priceFit(s, h, l, price) {
  const P = PRICES[price];
  return P.sell * CATS[l.cat].tier[price] * ((era(s).price || [])[price] || 1) * (h.D < P.need ? Math.max(0.12, 1 - (P.need - h.D) / 28) : 1 + Math.min(0.15, (h.D - P.need) / 200));
}
// what a name could be worth in a category, and how fast people hear about it: word of mouth takes years
const fameOf = (s, h, cat) => (h.D / 60) ** 2.4 * (h.A / 60) ** 0.8 * reach(s, h, cat);
const spread = h => clamp(TUNE.word + h.A / 100 * 0.05 + clamp(h.buzz, -6, 10) * 0.0035, 0.015, 0.16);
// how strongly a house pulls customers in a category; real brands are measured on the same scale
function pull(s, h, cat, o = {}) {
  const l = h.lines[cat];
  const could = fameOf(s, h, cat);
  let v = (1 - tagOf(l) * 0.04) * could * (l.word ? Math.min(1, l.word / could) : 1) * appeal(l, quarter(s)) * priceFit(s, h, l, o.price ?? l.price) * (h.k && h.k[cat] || 1);
  if (cat === 'rtw' && h.lines.bags) v *= 1 + Math.min(0.35, h.lines.bags.wait / 50);   // clients buy a coat while they wait for the bag
  const winter = quarter(s) === 3;
  if (cat === 'accessories' || cat === 'champagne') v *= winter ? 1.6 : 0.8;                     // presents and parties
  if (cat === 'jewelry') v *= winter ? 1.24 : 0.92;
  if (cat === 'eyewear') v *= 0.75 + h.A / 200;
  if (cat === 'slg') { const b = h.lines.bags; v *= (b ? 1.1 + Math.min(0.6, 0.15 * b.products.filter(p => p.icon).length) : 0.9) * (live(l)[0] && live(l)[0].alt === 'mono' ? 1.3 : 1); }
  if (cat === 'beauty') v *= 0.75 + l.loyal * 0.9;
  if (cat === 'home') v *= 0.8 + h.H / 250;
  const e = era(s);
  if (CATS[cat].shelf && l.vol < 2) v *= 0.74;   // nobody waits for these: they go next door
  if (e.fame) v *= 0.8 + h.A / 250;
  if (e.icons) v *= 0.9 + Math.min(0.35, 0.12 * l.products.filter(p => p.icon && !p.rest).length);
  if (l.hurt > 0) v *= 0.82;                       // a rival is fighting you here
  if (h.pop > 0) v *= 1.25;
  return v * (h.online || 1) * (1 + Math.min(0.3, l.wait / 80) * CATS[cat].scar);
}
const brandPull = (b, c) => (b.D / 60) ** 2.4 * (b.A / 60) ** 0.8 * B[b.i][4] ** 0.75 * 1.05 * (B[b.i][5][c] || 0) * b.k * (b.hot && b.hot.c === c ? b.hot.k : 1);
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
const tagOf = l => { const p = live(l); let a = 0, b = 0; for (const x of p) { const w = now(x) ** 2; a += w * ((x.tag ?? 1) - 1); b += w; } return b ? a / b : 0; };
const cogsOf = (s, h, l, price) => (1 - tagOf(l) * 0.13) * PRICES[price].cogs * CATS[l.cat].cogs * (1 + CRAFTS[l.aim].cost * (role(s) === 'artisan' ? 0.4 : 1)) * (role(s) === 'designer' ? 1.12 : 1);
const scarceIn = (s, c, f) => { const v = scarcity(f); return v > 0 ? v * CATS[c].scar : v * CATS[c].flood * (era(s).flood ? 1.5 : 1); };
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
  const best = l => { const p = live(l)[0]; return p ? p.score : 30; }, e = era(s), shine = sum(ls, l => sum(l.products, p => p.icon && !p.rest ? 0.35 + p.glow / 150 : 0));
  const parts = [
    ['Craft', sum(ls, l => w(l) * l.craft) * 0.26], ['Creations', sum(ls, l => w(l) * best(l)) * 0.27], ['Heritage', h.H * 0.17],
    ['Scarcity', sum(ls, l => w(l) * (l.last ? (CATS[l.cat].chan ? CHANNELS[l.last.vol].image * (CHANNELS[l.last.vol].image > 0 ? CATS[l.cat].scar : CATS[l.cat].flood) : scarceIn(s, l.cat, l.last.f)) : 0))],
    ['Price image', sum(ls, l => w(l) * (h.D < PRICES[l.price].need - 14 ? Math.min(0, PRICES[l.price].image) : PRICES[l.price].image))],
    ['Icons', 13 * (1 - Math.exp(-shine * 0.32)) * (e.icons ? 1.25 : 1)], ['Buzz', clamp(h.buzz, -10, 12)]
  ];
  const loud = h.lines.slg && live(h.lines.slg)[0] && live(h.lines.slg)[0].alt === 'mono';
  if (loud) parts.push(['Monogram everywhere', -3 + (e.logo || 0)]);
  if (e.craft) parts.push(['The times love craft', (sum(ls, l => w(l) * l.craft) - 62) * 0.13]);
  const wide = ls.length - (h.wide || 5);
  if (wide > 0) parts.push(['Doing too many things', -1.5 * wide]);
  if (h.soul) parts.push(['Its own legend', h.soul]);
  if (promiseOf(h)) parts.push(h.broken ? ['A broken promise', -Math.min(12, 4 + h.broken)] : ['A promise kept', 2]);
  if (h.licence) parts.push(['Licensed goods', -h.licence.image]);
  const dump = sum(ls, l => l.last && l.last.dumped ? w(l) : 0) * UNSOLD[h.unsold].image;
  if (dump) parts.push(['Discounted stock', dump]);
  const tired = -2 * Object.values(h.stores).filter(l => l >= 5).length;
  if (tired) parts.push(['Too many shops', tired]);
  const list = parts.map(([n, v]) => [n, Math.round(v * 10) / 10]).filter(([, v]) => v);
  const raw = 7 + sum(parts, p => p[1]);
  return { parts: list, raw, aim: clamp(raw > 78 ? 78 + (raw - 78) * 0.55 : raw, 3, 99) };   // the last steps to the top are the hardest
}

/* ---------- the promise of a famous house ---------- */
const promiseOf = h => h.b != null ? PROMISES[B[h.b][0]] || null : null;
function keeps(h) {
  const P = promiseOf(h); if (!P) return true;
  const r = P.rule, ls = Object.values(h.lines), goods = ls.filter(l => !CATS[l.cat].chan), scents = ls.filter(l => CATS[l.cat].chan), top = l => live(l)[0] ? live(l)[0].score : 0;
  return !(r.maxVol != null && goods.some(l => l.vol > r.maxVol) || r.maxChan != null && scents.some(l => l.vol > r.maxChan) || r.minPrice != null && ls.some(l => l.price < r.minPrice) || r.maxPrice != null && ls.some(l => l.price > r.maxPrice) || r.minAim != null && ls.some(l => l.aim < r.minAim)
    || r.minTalent != null && (!h.designer || crewTalent(null, h) < r.minTalent) || r.noSale && (h.unsold > 0 || goods.some(l => l.vol === 3)) || r.minMk != null && h.mk < r.minMk || r.maxMk != null && h.mk > r.maxMk
    || r.fresh != null && ls.some(l => top(l) < r.fresh) || r.show != null && h.lines.rtw && top(h.lines.rtw) < r.show || r.only && ls.length > 1);
}
function obey(h) {   // set a newly bought house up the way it wants
  const P = promiseOf(h); if (!P) return; const r = P.rule;
  for (const l of Object.values(h.lines)) { const ch = CATS[l.cat].chan; if (r.maxVol != null && !ch) l.vol = Math.min(l.vol, r.maxVol); if (r.maxChan != null && ch) l.vol = Math.min(l.vol, r.maxChan); if (r.noSale && !ch) l.vol = Math.min(l.vol, 2); if (r.minPrice != null) l.price = Math.max(l.price, r.minPrice); if (r.maxPrice != null) l.price = Math.min(l.price, r.maxPrice); if (r.minAim != null) l.aim = Math.max(l.aim, r.minAim); }
  if (r.minMk != null) h.mk = Math.max(h.mk, r.minMk); if (r.maxMk != null) h.mk = Math.min(h.mk, r.maxMk); if (r.noSale) h.unsold = 0;
}

/* ---------- value ---------- */
const houseValue = (s, h) => Math.max(yearProfit(h) * (8 + h.D / 8), yearRev(h) * 0.8 * (h.D / 60), 1.2e6 * infl(s));
const groupValue = s => Math.max(0, sum(s.houses, h => houseValue(s, h)) + s.cash - s.loan);
const credit = s => Math.max(0, sum(s.houses, h => houseValue(s, h)) * (role(s) === 'financier' ? 0.5 : 0.4) * (eraIndex(s.q) === CRASH ? 0.6 : 1) - s.loan);
const CRASH = ERAS.findIndex(e => e.name === 'The crash');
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
const storeUpkeep = (s, h) => sum(Object.values(h.stores), l => sum(STORE.cost.slice(0, l), x => x) * TUNE.shops) * infl(s) * (role(s) === 'merchant' ? 0.6 : 1);
function openStore(s, hid, r) { const h = houseOf(s, hid), c = h && storeCost(s, h, r); if (!c || h.works[r] || !pay(s, c)) return false; h.works[r] = s.q + STORE.time[h.stores[r]]; return true; }
const capCost = (s, l) => Math.round(l.cap * CATS[l.cat].capCost * infl(s) ** 0.3 * (role(s) === 'artisan' ? 1.35 : 1));
function expand(s, hid, cat) {
  const l = houseOf(s, hid)?.lines[cat]; if (!l || l.build || !pay(s, capCost(s, l))) return false;
  l.build = { done: s.q + CATS[cat].capTime + (role(s) === 'artisan' ? 1 : 0), to: l.cap * 2.2 }; return true;
}
const lineCost = (s, h, cat) => Math.round(CATS[cat].start * size(s, h) ** 0.8);
function extend(s, hid, cat) {
  const h = houseOf(s, hid); if (!h || !CATS[cat] || h.lines[cat] || h.D < (CATS[cat].need || 0) || !pay(s, lineCost(s, h, cat))) return false;
  if (promiseOf(h) && promiseOf(h).rule.only) h.broken = Math.max(1, h.broken);
  const l = addLine(s, h, cat, role(s) === 'artisan' ? 60 : 38); l.cap *= Math.max(1, revOf(h) / 4e6); return true;
}
const foundCost = s => Math.round(4e6 * infl(s) * s.houses.length);
function found(s, o) {
  s.flags.founded = 1;
  if (s.houses.length >= 12 || !OPENING.includes(o.cat) || !pay(s, foundCost(s))) return null;
  return newHouse(s, { ...o, D: 38, A: 16, H: 2, craft: role(s) === 'artisan' ? 74 : 50 });
}
const crewTalent = (s, h) => h.designer ? h.designer.talent - (s ? stale(s, h.designer) : 0) : 34;
function hire(s, hid, did) {
  const h = houseOf(s, hid), d = s.designers.find(x => x.id === did); if (!h || !d) return false;
  if (!pay(s, designerFee(s, h, d) * 2)) return false;    // signing fee
  s.designers = s.designers.filter(x => x !== d); d.since = s.q; h.designer = d; h.buzz += (d.talent - 55) / 8; return true;
}
function fire(s, hid) { const h = houseOf(s, hid); if (!h || !h.designer) return false; h.designer = null; return true; }

/* ---------- new creations ---------- */
const base = (s, h, l) => { const d = h.designer; return 14 + crewTalent(s, h) * 0.46 * (role(s) === 'financier' ? 0.93 : 1) + l.craft * 0.17 + (d && d.style === h.style ? 4 : 0) + (d && d.style === s.mood ? 6 : 0) + (l.know || 0) * 0.05 + (h.bench ? 12 : 0) + (h.auto && h.mgr ? (h.mgr.skill - 65) / 8 : 0); };
function launchCost(s, h, cat, o) {
  const k = size(s, h) * 1.25 * (o.d ? T.costOf(cat, o.d) ** 0.8 : 1) * (cat === 'jewelry' && o.d && o.alt !== 'gold' && s.tray[o.x] ? s.tray[o.x].price : 1) * (cat === 'champagne' && s.cellar[o.x] ? 1 + 0.06 * (s.cellar.length - 1 - o.x) : 1);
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
  if (o.d && (!T.digits(cat, o.d) || !T.AUD[o.aud])) return false;
  if (cat === 'watches') { const w = WATCHES.find(x => x.id === o.kind); return !!w && l.move >= w.need; }
  if (cat === 'bags') { const x = LEATHERS.find(y => y.id === o.leather); return !!x && BAGS.some(y => y.id === o.kind) && h.D >= x.need; }
  if (cat === 'fragrance') return Array.isArray(o.notes) && o.notes.length === 3 && ['top', 'heart', 'base'].every((k, i) => NOTES[k].some(n => n[0] === o.notes[i]));
  if (cat === 'rtw') return s.themes.some(t => t[0] === o.theme) && !!SHOWS[o.scale];
  const K = MAKE[cat].kind.find(x => x.id === o.kind), A = MAKE[cat].alt.find(x => x.id === o.alt);
  return !!K && !!A && h.D >= K.need && !(MAKE[cat].place && l.products.some(p => p.kind === o.kind));
}
const makeTime = (s, cat, o) => cat === 'watches' ? WATCHES.find(x => x.id === o.kind).time : cat === 'rtw' ? (quarter(s) % 2 === 0 ? 1 : 2) : MAKE[cat] ? MAKE[cat].time + (opt(cat, 'alt', o.alt).wait || 0) : 2;
const firstOf = (s, cat, o) => cat === 'rtw' ? (THEMES.find(t => t[0] === o.theme) || THEMES[0])[1] : cat === 'fragrance' ? family((o.notes || spec(cat, o.d).notes)[2]) : o.kind || spec(cat, o.d).kind;
const seedOf = (s, h) => h.id * 7 + Math.floor(s.q / 4);   // what the bench wants shifts a little every year
// stones: a flaw matters only if the setting shows it
const FLAWED = [['Clean as water', 5, '', 1.7], ['A colour people remember', 6, '', 1.9], ['A tiny feather near the edge', -3, 'bezel', 0.75], ['Not quite symmetrical', -2, 'claw', 0.8], ['A small cloud in the middle', -3, 'pave', 0.7], ['Cut a little too flat', -4, 'hidden', 0.65], ['An old cut, from before the war', 1, 'bezel', 1.05], ['Bright, but pale', 0, 'pave', 0.9], ['Two stones that belong together', 2, 'hidden', 1.25]];
const newStone = () => { const f = int(0, FLAWED.length - 1); return { f, ct: Math.round(rand(0.8, 7) * 10) / 10, price: Math.round(FLAWED[f][3] * rand(0.75, 1.3) * 100) / 100 }; };
const stoneWorth = (x, d) => { const f = FLAWED[x.f], set = T.chosen('jewelry', d).setting; return (f[2] && f[2] === set ? 5 : f[1]) + (x.ct > 5 ? 1.5 : x.ct < 1.5 ? -1 : 0); };
const clientWorth = (s, d, aud) => { const c = s.client, x = T.chosen('yachts', d); return (T.CLIENTS[c.i][2] === aud ? 3 : -3) + c.likes.reduce((t, [k, v]) => t + (x[k] === v ? 3.5 : -1.5), 0); };
const newClient = () => { const ps = T.KIT.yachts.parts.slice(1, 5).sort(() => Math.random() - 0.5).slice(0, 2); return { i: int(0, T.CLIENTS.length - 1), likes: ps.map(p => [p.key, pick(p.opts).id]) }; };
function launch(s, hid, cat, o) {
  const h = houseOf(s, hid); if (!canLaunch(s, h, cat, o)) return false;
  const c = launchCost(s, h, cat, o); if (!pay(s, c)) return false;
  const l = h.lines[cat], time = makeTime(s, cat, o);
  if (!o.d) { o = { ...o, aud: pick(Object.keys(T.AUD)) }; o.d = T.studio(cat, crewTalent(s, h), o.aud, () => true, lockOf(cat, o)); }
  let harvest = s.harvest, x = 0;   // the thing only this category has: a stone, a year, a client
  if (cat === 'champagne') { const y = s.cellar[o.x] || s.cellar[s.cellar.length - 1]; if (y) { harvest = y.v; if (o.x != null) s.cellar = s.cellar.filter(z => z !== y); } }
  if (cat === 'jewelry' && o.alt !== 'gold' && s.tray[o.x]) { x = stoneWorth(s.tray[o.x], o.d); s.tray.splice(o.x, 1); }
  if (cat === 'yachts' && o.x) x = clientWorth(s, o.d, o.aud);
  const parent = o.fam && Object.values(h.lines).flatMap(z => z.products).find(p => p.id === o.fam);
  l.project = { type: 'launch', done: s.q + time, from: s.q, o: { kind: o.kind, alt: o.alt, leather: o.leather, notes: o.notes && [...o.notes], theme: o.theme, scale: o.scale, harvest, paid: c, d: o.d, aud: o.aud, bp: o.bench ? T.bench(o.bench, T.ideal(cat, firstOf(s, cat, o), o.aud, seedOf(s, h))) : clamp(rand(-3, 3) + crewTalent(s, h) / 28, -5, 6), x, care: 0, ...(parent ? { fam: parent.fam || parent.id } : {}), name: parent ? parent.name : (o.name || '').trim().slice(0, 28) || (cat === 'rtw' ? o.theme : freshName(s, cat)) } };
  return true;
}
// icons need looking after
const CARE = { reissue: { name: 'Anniversary edition', k: 1.6, time: 2, every: 16 }, redesign: { name: 'Modernise it', k: 1, time: 2, every: 8 } };
const careBase = c => c === 'watches' ? 2.2e5 : c === 'rtw' ? 2.5e5 : c === 'bags' ? 1.5e5 : c === 'fragrance' ? 1.6e5 : MAKE[c].cost * 1.2;
const careCost = (s, h, c, how) => Math.round(careBase(c) * CARE[how].k * size(s, h) * (how === 'reissue' && role(s) === 'heir' ? 0.5 : 1));
const careReady = (s, p, how) => s.q - Math.max(p.cared ?? -99, p.since ?? p.born) >= CARE[how].every;
const round = (s, p) => { const a = (s.q + 2 - p.born) % 40; return s.q - p.born > 30 && (a <= 3 || a >= 37); };   // ten, twenty, thirty years old
function care(s, hid, cat, pid, how) {
  const h = houseOf(s, hid), l = h && h.lines[cat], p = l && l.products.find(x => x.id === pid); if (!p || !p.icon) return false;
  if (how === 'rest') { p.rest = !p.rest; return true; }
  if (!CARE[how] || l.project || p.rest || !careReady(s, p, how) || !pay(s, careCost(s, h, cat, how))) return false;
  l.project = { type: 'care', done: s.q + CARE[how].time, from: s.q, o: { how, pid, name: p.name } }; return true;
}
const iconScore = p => Math.round((60 + p.glow * 0.3) * 10) / 10;
const moveCost = (s, h) => { const n = h.lines.watches && MOVEMENTS[h.lines.watches.move + 1]; return n ? Math.round(n.cost * infl(s) * (role(s) === 'artisan' ? 0.7 : 1)) : null; };
function develop(s, hid) {
  const h = houseOf(s, hid), l = h && h.lines.watches; if (!l || l.project || l.move >= 3 || !pay(s, moveCost(s, h))) return false;
  l.project = { type: 'move', done: s.q + MOVEMENTS[l.move + 1].time, from: s.q, o: {} }; return true;
}
// the best thing that happened this year goes on the cover
function star(s, h, p, why, v) { if (!s.star || v > s.star.v) s.star = { v, why, house: h.name, color: h.color, p: snap(p) }; }
const snap = p => ({ cat: p.cat, kind: p.kind, name: p.name, ...(p.d ? { d: p.d } : {}), ...(p.leather ? { leather: p.leather } : {}), ...(p.alt ? { alt: p.alt } : {}) });
function finishProject(s, h, l, notes, go) {
  const { type, o } = l.project; l.project = null;
  if (type === 'move') { l.move++; l.craft = clamp(l.craft + 5, 0, 100); h.buzz += 2; notes.push({ type: 'move', house: h.name, level: l.move }); return; }
  if (type === 'care') {
    const p = l.products.find(x => x.id === o.pid); if (!p || !p.icon) return;
    let text, was = p.glow;
    if (o.how === 'reissue') { const b = round(s, p); p.glow = clamp(p.glow + (b ? 60 : 38), 0, 100); h.buzz += b ? 5 : 2; h.H = clamp(h.H + 1, 0, 100); text = b ? 'A round birthday, and the whole city came. People are telling their daughters about the first one they saw.' : 'The people who grew up with it are buying it again.'; }
    else if (Math.random() < 0.62 + (crewTalent(s, h) - 60) / 120) { p.glow = Math.max(p.glow, 88); h.buzz += 4; text = 'Two millimetres here, a new line there. It looks exactly as you remember it, and completely new.'; }
    else { p.glow = Math.max(1, p.glow - 20); h.H = clamp(h.H - 3, 0, 100); text = 'You touched something people loved. The letters are long, and written by hand.'; }
    p.cared = s.q; p.score = iconScore(p); notes.push({ type: 'care', hid: h.id, house: h.name, p, good: p.glow > was, text, quiet: h.auto }); return;
  }
  let up = 0, kind = o.kind, icon = 1, why = [];
  if (l.cat === 'watches') { const w = WATCHES.find(x => x.id === o.kind); up = w.up + l.move * 2.5; icon = w.icon; }
  else if (l.cat === 'bags') { const x = LEATHERS.find(y => y.id === o.leather); up = x.up; icon = BAGS.find(y => y.id === o.kind).icon; if (s.bagMood === o.kind) { up += 6; why.push('Exactly the shape everyone wants this year.'); } }
  else if (l.cat === 'fragrance') { up = scent(s, o.notes); kind = family(o.notes[2]); why.push(up >= 14 ? 'The notes sing together.' : up >= 7 ? 'A pleasant, balanced blend.' : up >= 0 ? 'Nice, but the notes don’t say much to each other.' : 'The notes fight each other.'); }
  else if (MAKE[l.cat]) {
    const K = opt(l.cat, 'kind', o.kind), X = opt(l.cat, 'alt', o.alt), m = MAKE[l.cat]; up = K.up + X.up; icon = K.icon;
    if (m.hot && (m.hot === 'kind' ? o.kind : o.alt) === s.hot[l.cat]) { up += 6; why.push('Exactly what everyone wants this year.'); }
    if (K.style && K.style === s.mood) { up += 6; why.push('It suits the fashion of the moment.'); }
    if (l.cat === 'home') up += h.H * 0.06;
    if (l.cat === 'writing') { up += h.H * 0.06; h.H = clamp(h.H + 1.5, 0, 100); }
    if (l.cat === 'champagne') { const v = (o.harvest || 0) * (K.harvest || 0.5); up += v; why.push(v > 5 ? 'A great harvest, and you can taste it.' : v < -5 ? 'The harvest was poor, and you can taste it.' : 'An honest wine from an honest year.'); }
    if (l.cat === 'hotels') { h.A = clamp(h.A + 2, 0, 100); h.H = clamp(h.H + 1, 0, 100); }
    if (X.fame) h.A = clamp(h.A + X.fame, 0, 100);
  }
  else { const t = THEMES.find(x => x[0] === o.theme); kind = t[1]; up = (t[1] === s.mood ? 10 : 0) + (t[1] === h.style ? 5 : 0) + (h.designer && h.designer.style === t[1] ? 4 : 0) - 3; why.push(t[1] === s.mood ? 'It caught the mood of the moment.' : 'It went against the mood of the moment.'); s.shows++; }
  const handmade = h.bench;
  // the design: does it suit the people it is for, do the choices work together, is the bench right, and was it finished with care
  if (!o.d) { o.aud = pick(Object.keys(T.AUD)); o.d = T.studio(l.cat, 55, o.aud, () => true, lockOf(l.cat, o)); o.bp = 0; }
  const fits = T.fit(l.cat, o.d, o.aud), talent = crewTalent(s, h), together = T.pairs(l.cat, o.d).map(q => q.pts < 0 && talent > 76 && Math.random() < (talent - 66) / 60 ? { ...q, pts: 5, genius: true } : q), sum2 = clamp(sum(together, q => q.pts), -11, 12);
  const design = (fits + sum2 + (o.bp || 0) + (o.x || 0) + (o.care || 0) + (o.fam ? 3 : 0)) * 0.76 + TUNE.design;
  const luck = rand(-4, 4) * (l.cat === 'rtw' && role(s) === 'celebrity' ? 1.5 : 1) - (role(s) === 'celebrity' && l.cat === 'rtw' ? 4 : 0), first = clamp(base(s, h, l) + up * 0.72 + design + luck, 12, 98);
  // how it is launched, and who says what
  const G = go || { tag: 1, run: 1, face: 0, stage: int(0, 4) }, F = T.FACES[G.face], St = T.STAGES[G.stage], v = T.dirs(l.cat, o.d), tier = l.price + G.tag - 1, A = T.AUD[o.aud], off = tier < A.tier[0] ? A.tier[0] - tier : tier > A.tier[1] ? tier - A.tier[1] : 0;
  const shown = v[St.dir] >= 4 ? 8 : v[St.dir] >= 2 ? 3 : G.stage ? -4 : 0, liked = F.id === 'none' ? 0 : F.id === 'expert' ? (first >= 64 ? 11 : -9) : F.likes.includes(o.aud) ? 9 : -5;
  const critic = clamp(first + (v.b + v.m + v.l - 8) * 1.3 + shown + (G.tag === 2 ? (first >= 70 ? 4 : -7) : 0) + rand(-6, 6), 3, 99), client = clamp(50 + fits * 2.6 + sum2 * 0.9 + (first - 55) * 0.35 + liked + (off ? -9 * off : 5) + rand(-6, 6), 3, 99), shop = clamp(26 + first * 0.5 + v.u * 2.4 + (G.tag === 0 ? 8 : G.tag === 2 ? -5 : 0) + (G.run === 2 ? (first >= 65 ? 8 : -14) : G.run === 0 ? 2 : 0) + rand(-6, 6), 3, 99);
  const score = clamp(first + (client - 55) * 0.07 + (critic - 55) * 0.04, 12, 99);
  const word = (who, g) => { const ks = Object.keys(v).sort((a, b) => v[b] - v[a]), k = g >= 56 ? pick(ks.slice(0, 2)) : ks[4]; return T.SAY[who][k][g >= 56 ? 0 : 1]; };
  const say = [['The critics', critic, word('critic', critic)], ['The clients', client, word('client', client)], ['The shops', shop, word('shop', shop)]];
  together.forEach(q => why.push(q.genius ? `“${q.text}” Everybody said so. ${h.designer ? h.designer.name : 'The studio'} did it anyway, and it is wonderful.` : q.text));
  if (o.bp >= 5) why.push(`${T.KIT[l.cat].place}: exactly right.`); else if (o.bp <= -2) why.push(`${T.KIT[l.cat].place}: something is not right, and you can feel it.`);
  if (off) why.push(`${A.name} find the price ${tier < A.tier[0] ? 'strangely low' : 'too high'}.`);
  h.bench = false; if (handmade) why.push('You made it with your own hands.');
  const p = product(s, l.cat, o.name, kind, score); p.top = icon * (1 + clamp(v.l + v.r - 4, -4, 8) * 0.03) * (G.run === 0 ? 1.3 : G.run === 2 ? 0.8 : 1);
  Object.assign(p, { d: o.d, aud: o.aud, tag: G.tag, run: G.run, n: [0, 0, 0], heat: clamp((shop - 50) / 5 + (F.id === 'actor' ? 5 : F.id === 'music' ? 3 : 0) + (shown > 5 ? 3 : 0) + (o.fam ? 4 : 0) + (G.run === 2 ? (first >= 65 ? 4 : -6) : 0), -10, 18), trend: Math.round(clamp((client - 55) / 40, -1, 1) * 100) / 100, say: say.map(z => Math.round(z[1])) });
  if (o.fam) { p.fam = o.fam; const root2 = everyLine(s).flatMap(z => z.products).find(z => z.id === o.fam); if (root2) { root2.fam = root2.id; if (score < 52) { root2.score = Math.max(20, root2.score - 4); why.push(`People are disappointed, and look at the first ${o.name} with different eyes.`); } else if (root2.icon) root2.glow = clamp(root2.glow + 5, 0, 100); } }
  if (o.risk && Math.random() < 0.6) p.flawAt = s.q + int(1, 3), p.flaw = o.trouble;
  l.know = clamp((l.know || 0) + (l.cat === 'rtw' ? 4 : 7), 0, 100);
  if (!h.auto) { const known = s.book[l.cat] = s.book[l.cat] || []; together.forEach(q => { if (!known.includes(q.i)) known.push(q.i); }); p.log = [[s.q, score >= 75 ? 'Launched, to applause.' : score >= 55 ? 'Launched.' : 'Launched, quietly.']]; p.hist = []; }
  if (F.id === 'actor') h.A = clamp(h.A + 3, 0, 100); if (F.id === 'music') h.A = clamp(h.A + 1.5, 0, 100);
  if (o.leather) p.leather = o.leather;
  if (MAKE[l.cat]) p.alt = o.alt; const sp = spec(l.cat, o.d); if (!p.leather && sp.leather) p.leather = sp.leather; if (!p.alt && sp.alt) p.alt = sp.alt;
  let sale = 0;
  if (l.cat === 'jewelry' && o.kind === 'high') { sale = Math.round((o.paid || 0) * (score / 58) ** 2 * rand(0.9, 1.5)); s.cash += sale; why.push('A private client bought it before the show was over.'); }
  if (l.cat === 'rtw') { l.products = [p]; h.buzz += (critic * 0.7 + score * 0.3 - 54) / 4 * SHOWS[o.scale].buzz; h.A = clamp(h.A + SHOWS[o.scale].buzz * 1.2, 0, 100); }
  else { l.products.push(p); h.buzz += (critic - 55) / 8; const loose = live(l).filter(x => !x.icon); if (l.products.length > (l.cat === 'hotels' ? 8 : 5) && loose.length) l.products = l.products.filter(x => x !== loose[loose.length - 1]); }
  if (l.cat === 'rtw') s.flags.show = Math.max(s.flags.show || 0, score);
  s.flags.piece = Math.max(s.flags.piece || 0, score);
  star(s, h, p, 'launch', score);
  notes.push({ type: 'launch', hid: h.id, house: h.name, cat: l.cat, p, sale, say, quiet: h.auto, why: why.filter(Boolean).join(' ') });
}
/* ---------- the prototype is on the table ---------- */
const quickCost = (s, l) => Math.round((l.project.o.paid || 0) * 0.14), goCost = (l, g) => Math.round((l.project.o.paid || 0) * (T.FACES[g.face].cost + T.STAGES[g.stage].cost));
function proto(s, hid, cat, how) {
  const l = houseOf(s, hid)?.lines[cat], j = l && l.project; if (!j || j.type !== 'launch' || !j.ready) return false; const o = j.o;
  if (how === 'wait') { if (o.trouble != null || (o.waits || 0) >= (cat === 'champagne' ? 4 : 2)) return false; o.waits = (o.waits || 0) + 1; o.care += cat === 'champagne' ? 2.6 : 1.8; j.ready = false; j.done = s.q + 1; return true; }
  if (o.trouble == null) return false;
  if (how === 'fix') { o.care += 4; j.ready = false; j.done = s.q + 1; }
  else if (how === 'quick') { if (!pay(s, quickCost(s, l))) return false; o.care += 0.5; }
  else if (how === 'risk') { o.risk = o.trouble + 1; o.care -= 1; return (o.solved = true, true); } else return false;
  o.solved = true; o.trouble = null; return true;
}
function release(s, hid, cat, g) {
  const h = houseOf(s, hid), l = h && h.lines[cat], j = l && l.project; if (!j || !j.ready || j.o.trouble != null && !j.o.risk) return null;
  if (!T.TAGS[g.tag] || !T.RUNS[g.run] || !T.FACES[g.face] || !T.STAGES[g.stage] || !pay(s, goCost(l, g))) return null;
  const notes = []; finishProject(s, h, l, notes, g); version++; return notes[0];
}
function scrap(s, hid, cat) { const l = houseOf(s, hid)?.lines[cat]; if (!l || !l.project || l.project.type !== 'launch') return false; s.cash += (l.project.o.paid || 0) * 0.25; l.project = null; return true; }

/* ---------- the life of a product ---------- */
const ACTS = { colour: { i: 0, k: 0.35 }, size: { i: 1, k: 0.6 }, limited: { i: 2, k: 0.5 }, repair: { k: 0.45 }, up: { k: 0 }, down: { k: 0 }, retire: { k: 0 } };
const tendCost = (s, h, c, a) => Math.round(careBase(c) * 1.25 * ACTS[a].k * size(s, h));
function tendable(s, p, a) {
  if (a === 'retire') return true; if (a === 'repair') return p.flaw != null && !p.flawAt; if ((p.next || 0) > s.q) return false;
  if (a === 'up') return (p.tag ?? 1) < 2; if (a === 'down') return (p.tag ?? 1) > 0; return a === 'size' ? !p.n || p.n[1] < 2 : true;
}
function tend(s, hid, cat, pid, a) {
  const h = houseOf(s, hid), l = h && h.lines[cat], p = l && l.products.find(x => x.id === pid); if (!p || !ACTS[a] || !tendable(s, p, a) || !pay(s, tendCost(s, h, cat, a))) return null;
  p.n = p.n || [0, 0, 0]; let text; const bump = (n, g) => { p.score = clamp(p.score + (p.icon ? 0 : n), 12, 99); if (p.icon) { p.glow = clamp(p.glow + g, 1, 100); p.score = iconScore(p); } };
  if (a === 'retire') { if (l.products.length < 2) { s.cash += 0; return null; } l.products = l.products.filter(x => x !== p); if (p.icon || p.score >= 70) { s.hall.push({ ...snap(p), house: h.name, color: h.color, born: p.born, end: s.q }); if (s.hall.length > 40) s.hall.shift(); h.H = clamp(h.H + 1, 0, 100); } return 'It leaves the shops with its head held high.'; }
  if (a === 'colour') { const k = p.n[0]++; bump(k < 3 ? 2 : -1, k < 3 ? 6 : -2); p.heat = clamp((p.heat || 0) + (k < 3 ? 6 : 2), -10, 18); text = p.score < 50 ? 'Now people can walk past it in several colours.' : k < 3 ? 'People who already own one want the second.' : 'Another colour. People are losing count.'; }
  if (a === 'size') { p.n[1]++; bump(p.score >= 60 ? 1 : -1, -1); p.heat = clamp((p.heat || 0) + 4, -10, 18); text = 'It reaches people who loved the idea, but not the size of it.'; }
  if (a === 'limited') { const k = p.n[2]++; bump(k < 3 ? 2.5 : -3, k < 3 ? 8 : -5); if (!p.icon && k < 3) p.pts += 2.5; p.heat = clamp((p.heat || 0) + (k < 3 ? 9 : 1), -10, 18); h.buzz += k < 3 ? 1.5 : -1; text = k < 3 ? 'Gone in a morning. People are still ringing the bell.' : 'Everybody has a limited edition by now.'; }
  if (a === 'repair') { p.flaw = null; bump(7, 6); text = 'Every one of them is repaired, free of charge. People respect that more than perfection.'; }
  if (a === 'up') { p.tag = (p.tag ?? 1) + 1; const ok = p.icon || p.score >= 66; bump(ok ? 1 : -6, ok ? 3 : -4); text = ok ? 'The price goes up. Strangely, so does the queue.' : 'The price goes up. The shop goes quiet.'; }
  if (a === 'down') { p.tag = (p.tag ?? 1) - 1; bump(-2, -8); p.heat = clamp((p.heat || 0) + 5, -10, 18); h.buzz -= 1; text = 'More people buy it. The first ones feel a little foolish.'; }
  if (a !== 'repair') p.next = s.q + 3; note2(s, p, text); version++; return text;
}
const note2 = (s, p, text) => { if (p.log) { p.log.push([s.q, text]); if (p.log.length > 9) p.log.splice(1, 1); } };
const unitPrice = (s, h, l, p) => T.KIT[p.cat].unit * [0.45, 1, 2.4, 7][clamp(l.price + (p.tag ?? 1) - 1, 0, 3)] * infl(s);

// a house manager keeps things running, as well as their skill and their one bad habit allow
function manage(s, h) {
  if (!h.mgr) h.mgr = { id: s.nextId++, name: pick(D.FIRST) + ' ' + pick(D.LAST), skill: 58, flaw: 'timid' };
  const m = h.mgr, k = m.skill / 100, P = promiseOf(h), spend = s.cash * (0.06 + 0.16 * k) / Math.max(1, s.houses.filter(x => x.auto).length) ** 0.7, can = c => c <= Math.min(spend, Math.max(2e5 * infl(s), revOf(h) * (0.2 + 0.4 * k)));
  if (!h.designer || !h.designer.self && stale(s, h.designer) > 9) { const d = s.designers.filter(x => can(designerFee(s, h, x) * 2) && x.talent > crewTalent(s, h) + 6).sort((a, b) => b.talent - a.talent)[0]; if (d) hire(s, h.id, d.id); }
  if (quarter(s) === 0 && h.last) {
    for (const [c, l] of Object.entries(h.lines)) {
      if (m.flaw !== 'stubborn') { let best = l.price, v = -Infinity; for (let p = 0; p < 4; p++) { const x = plan(s, h, c, { price: p }), y = (x.rev - x.cost) * (1 + PRICES[p].image / 60); if (y > v * 1.03 || v === -Infinity) { v = y; best = p; } } l.price = clamp(best, l.price - 1, l.price + 1); }
      l.vol = clamp((CATS[c].chan ? (c === 'fragrance' ? 1 : 2) : CATS[c].shelf ? 2 : 1) + (m.flaw === 'greedy' ? 1 : 0), 0, 3);
      l.aim = clamp(h.D > 72 || m.skill > 80 ? 2 : 1, 0, 3);
    }
    h.mk = m.flaw === 'vain' ? (revOf(h) > 3e7 * infl(s) ? 3 : 2) : revOf(h) > 3e6 ? 2 : 1; h.unsold = 0; obey(h);
  }
  for (const [c, l] of Object.entries(h.lines)) {
    if (l.last && l.last.full && !l.build && can(capCost(s, l))) expand(s, h.id, c);
    const tired = l.products.find(p => p.icon && !p.rest && p.glow < 52 && careReady(s, p, 'reissue'));
    if (tired && m.skill >= 55 && !l.project && can(careCost(s, h, c, 'reissue'))) care(s, h.id, c, tired.id, 'reissue');
    const fresh = l.products.filter(p => !p.icon).sort((a, b) => b.score - a.score)[0], bar = 50 + k * 14 + (P && P.rule.fresh ? 6 : 0);
    if (l.project || fresh && fresh.score >= bar && !(c === 'hotels' && l.products.length < 4) || m.flaw === 'timid' && Math.random() < 0.7) continue;
    const o = suggest(s, h, c); if (o && can(launchCost(s, h, c, o))) launch(s, h.id, c, o);
  }
  if (m.skill >= 60 && !Object.keys(h.works).length) { const g = Object.keys(REGIONS).filter(x => h.stores[x] < 4 && can(storeCost(s, h, x))).sort((x, y) => h.stores[x] - h.stores[y])[0]; if (g) openStore(s, h.id, g); }
}
function hireManager(s, hid, mid) { const h = houseOf(s, hid), m = s.managers.find(x => x.id === mid); if (!h || !m) return false; s.managers = s.managers.filter(x => x !== m); h.mgr = m; h.auto = true; return true; }
function dropManager(s, hid) { const h = houseOf(s, hid); if (!h) return false; h.auto = false; h.mgr = null; return true; }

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
  s.harvest = Math.round(rand(-9, 9)); s.cellar.push({ y: year(s), v: s.harvest }); if (s.cellar.length > 5) s.cellar.shift();
  s.client = newClient();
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
  const v = brandStats(s, b, m).value, proud = !b.owner && b.D >= 85, fav = s.favour > s.q, P = PROMISES[nameOf(b)], q = P && P.ask, ask = !fav && q && !s.houses.some(h => (!q.H || h.H >= q.H) && (!q.D || h.D >= q.D)) ? q.text : null, feud = !fav && b.owner && s.rivals[b.owner] && s.rivals[b.owner].mood <= -50;
  return { price: v * (b.owner ? 2 - clamp(s.rivals[b.owner] ? s.rivals[b.owner].mood : 0, 0, 100) / 170 : proud ? 1.9 : 1.5) * (role(s) === 'financier' ? 0.8 : 1) * (fav ? 0.75 : 1), proud, ask, feud, open: !feud && !ask && (fav || groupValue(s) >= v * (b.owner ? 1 : proud ? 1.2 : 0.35)) };
}
function acquire(s, i, o = {}) {
  const b = s.brands[i]; if (!b || b.owner === 'you' || s.houses.length >= 12) return null;
  const a = askPrice(s, b), st = brandStats(s, b); if (o.price == null && !a.open || !pay(s, o.price ?? a.price)) return null;
  if (b.owner) s.flags.stolen = 1; s.flags.bought = (s.flags.bought || 0) + 1; b.hot = null;
  const R = B[b.i], h = { id: s.nextId++, name: R[0], color: pick(D.COLORS.filter(c => !s.houses.some(x => x.color === c)).concat(s.houses.length > 9 ? D.COLORS : [])), D: b.D, A: b.A, H: clamp(b.D - 15, 10, 95), lines: {}, stores: {}, works: {}, mk: 2, unsold: 0, designer: null, style: pick(Object.keys(STYLES)), buzz: 0, licence: null, last: null, hist: [], real: true, k: {} };
  const lvl = R[4] > 0.8 ? 4 : R[4] > 0.55 ? 3 : R[4] > 0.32 ? 2 : 1;
  h.stores = { eu: lvl, am: Math.max(1, lvl - (lvl > 2 ? 0 : 1)), as: Math.max(0, lvl - 1), me: Math.max(0, lvl - 2) };
  h.designer = { ...newDesigner(s), talent: int(58, 76), since: s.q };
  h.auto = true; h.mgr = { id: s.nextId++, name: pick(D.FIRST) + ' ' + pick(D.LAST), skill: int(52, 76), flaw: pick(Object.keys(FLAWS)) };
  Object.assign(h, { soul: 0, broken: 0, pop: 0, bench: false, online: 1, wide: Math.max(5, Object.keys(R[5]).length), b: b.i });
  const price = b.D >= 80 ? 2 : b.D >= 50 ? 1 : 0;
  Object.keys(R[5]).forEach(c => {
    const l = newLine(c, clamp(b.D - 6, 30, 92)); h.lines[c] = l; l.price = price; l.aim = b.D > 78 ? 2 : 1; l.vol = CATS[c].chan ? 2 : 1; l.loyal = 0.6;
    if (c === 'watches') l.move = b.D > 85 ? 3 : b.D > 65 ? 2 : 1;
    l.products = [product(s, c, c === 'rtw' ? 'The house collection' : 'The classic ' + CATS[c].one, c === 'watches' ? 'sport' : firstKind(c), 66)];
    dress(l.products[0]);
    l.cap = market(s, c) * brandPull(b, c) / mass(s, c) * 1.15;
    l.last = { rev: market(s, c) * brandPull(b, c) / mass(s, c), cost: 0, want: 0, sold: 0, f: l.vol === 1 ? 0.8 : 1, vol: l.vol, dumped: false, full: false };
  });
  obey(h); if (promiseOf(h) && promiseOf(h).rule.minTalent) h.designer.talent = Math.max(h.designer.talent, promiseOf(h).rule.minTalent + 6);
  Object.keys(R[5]).forEach(c => { h.k[c] = clamp(brandPull(b, c) / pull(s, h, c), 0.2, 12); });
  h.soul = clamp((b.D > 78 ? 78 + (b.D - 78) / 0.55 : b.D) - desire(s, h).raw, 0, 60);   // the part of its fame that no spreadsheet explains
  h.hist = Array.from({ length: 4 }, () => ({ r: st.rev, p: st.rev * 0.2 })); h.last = { rev: st.rev, profit: st.rev * 0.2 };
  b.owner = 'you'; h.b = b.i; version++; s.houses.push(h); return h;
}
function sellHouse(s, hid) {
  const h = houseOf(s, hid); if (!h || s.houses.length < 2) return false;
  s.flags.sold = Math.max(s.flags.sold || 0, houseValue(s, h));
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
Object.assign(EVENTS, Y.makeEvents({ size, revOf, has, designerFee, icons: h => sum(Object.values(h.lines), l => l.products.filter(p => p.icon).length) }));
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
  if (fx.talent) s.designers.push({ ...newDesigner(s), talent: fx.talent, style: h.style, keep: s.q + 4 });
  if (fx.glow) Object.values(h.lines).forEach(l => l.products.forEach(p => { if (p.icon) { p.glow = clamp(p.glow + fx.glow, 0, 100); p.score = iconScore(p); } }));
  if (fx.grow) h.online = Math.min(1.12, (h.online || 1) * fx.grow);
  if (fx.fine) s.cash -= fx.fine * Math.max(4e5, revOf(h));
  if (fx.calm) s.calm = s.q + 8;
  if (fx.later) s.later.push({ k: fx.later[0], hid: h.id, at: s.q + fx.later[1] });
}
// what an open question looks like on screen
function question(s, e) {
  const h = houseOf(s, e.hid);
  if (e.k === 'bid') return h && { title: RIVAL.title, text: `${e.by} offers ${'{price}'} for ${h.name}. That is ${Math.round((e.price / houseValue(s, h) - 1) * 100)}% more than it is worth today.`, price: e.price, a: ['Sell the house', 0, 'the money is yours'], b: ['It is not for sale', 0, 'nothing changes'] };
  if (e.k === 'raid') return { title: 'Someone is buying your shares', text: `You own only ${s.stake}% of your group, and ${e.by} is quietly buying the rest. Fight back, or lose another 10%.`, a: ['Fight for control', e.price, 'they back off for now'], b: ['Let them', 0, 'you lose 10%'] };
  if (e.k === 'duel') { const b = s.brands[e.i]; return b && b.owner !== 'you' && { title: 'Someone else is at the door', text: `${GROUPS[e.by].boss} of ${e.by} is about to buy ${nameOf(b)}. The family would rather sell to you, if you match the offer today.`, a: ['Outbid them', e.price, `${nameOf(b)} is yours, and ${e.by} won’t forget it`], b: ['Let them have it', 0, `${e.by} grows stronger`] }; }
  if (e.k === 'war' && h && h.lines[e.cat]) return { title: 'A war of posters', text: `${GROUPS[e.by].boss} has bought every wall in the city. Next to each ${h.name} shop there is now a very large picture of a ${CATS[e.cat].one} from ${e.by}.`, a: ['Buy the next wall', e.price, 'you hold your ground, and people talk'], b: ['Look the other way', 0, `${CATS[e.cat].name.toLowerCase()} sell less for a year`] };
  if (e.k === 'copy' && h) return { title: 'It looks familiar', text: `${e.by} has launched something that looks very much like your ${e.name}. ${GROUPS[e.by].boss} calls it a homage.`, a: ['See them in court', e.price, `your icon keeps its shine, ${e.by} is furious`], b: ['Take it as a compliment', 0, 'your icon loses some shine'] };
  if (e.k === 'bank') return { title: 'The bank is nervous', text: 'Your loan looks large next to what your houses are worth. The bank wants half of it back now, or 10% of your group as security.', a: ['Pay back half', e.price, 'the bank relaxes'], b: ['Give them 10%', 0, 'you own less, and owe a third less'] };
  if (e.k === 'poach' && e.by && h && h.designer) { const f = EVENTS.poach.a[1](s, h); return { title: 'Someone wants your designer', text: `${GROUPS[e.by].boss} of ${e.by} had dinner with ${h.designer.name} last night. There was an offer inside the menu.`, a: ['Match the offer', f.cost, 'they stay'], b: ['Let them go', 0, `they will make ${e.by} better`] }; }
  const x = EVENTS[e.k]; if (!x || !h) return null;
  const fx = x.a[1](s, h), fb = x.b[1](s, h);
  return { title: x.title, text: x.text(h), a: [x.a[0], fx.cost || 0, x.a[2], fx.cash || 0], b: [x.b[0], fb.cost || 0, x.b[2], fb.cash || 0] };
}
function answer(s, key) {
  const e = s.pending[0]; if (!e) return false;
  const h = houseOf(s, e.hid);
  if (e.k === 'bid') { if (key === 'a' && h && s.houses.length > 1) { s.cash += e.price; const v = houseValue(s, h); s.cash -= v; sellHouse(s, h.id); } }
  else if (e.k === 'raid') { if (key === 'a') { if (!pay(s, e.price)) return false; } else s.stake -= 10; checkOver(s); }
  else if (e.k === 'duel') { const b = s.brands[e.i]; if (b && b.owner !== 'you') { if (key === 'a') { if (s.cash < e.price || s.houses.length >= 12) return false; const n = acquire(s, e.i, { price: e.price }); if (!n) return false; feel(s, e.by, -22); s.news.unshift({ q: s.q, t: `You bought ${n.name} from under the nose of ${e.by}.` }); } else { b.owner = e.by; b.k = Math.min(2.4, b.k * 1.1); version++; s.news.unshift({ q: s.q, t: `${e.by} has bought ${nameOf(b)}.` }); } } }
  else if (e.k === 'war') { if (key === 'a') { if (!pay(s, e.price)) return false; if (h) h.buzz += 3; } else if (h && h.lines[e.cat]) h.lines[e.cat].hurt = 4; }
  else if (e.k === 'copy') { const p = h && Object.values(h.lines).flatMap(l => l.products).find(x => x.id === e.pid); if (key === 'a') { if (!pay(s, e.price)) return false; feel(s, e.by, -12); } else if (p && p.icon) { p.glow = Math.max(1, p.glow - 16); p.score = iconScore(p); } }
  else if (e.k === 'bank') { if (key === 'a') { if (!pay(s, e.price)) return false; s.loan = Math.max(0, s.loan - e.price); } else { s.stake -= 10; s.loan *= 0.67; checkOver(s); } }
  else if (EVENTS[e.k] && h) { const fx = EVENTS[e.k][key][1](s, h); if (key === 'a' && fx.cost && s.cash < fx.cost) return false; if (fx.quit && e.by) { const mine = s.brands.filter(b => b.owner === e.by); if (mine.length) { const b = pick(mine); b.D = clamp(b.D + 5, 30, 99); b.k = Math.min(2.4, b.k * 1.12); version++; } } apply(s, h, fx); }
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
      // who sold what
      const W = sum(live(l), x => now(x) ** 2.2) || 1; for (const x of l.products) { x.last = x.rest ? 0 : Math.round(r * now(x) ** 2.2 / W); x.sold = (x.sold || 0) + x.last; if (x.hist) { x.hist.push(x.last); if (x.hist.length > 16) x.hist.shift(); } }
      // products age; the wanted ones become icons
      const next = l.products.filter(x => !x.icon).sort((x, y) => y.score - x.score)[0], quick = promiseOf(h) && promiseOf(h).rule.fresh ? 1.4 : 1;
      for (const x of [...l.products]) {
        const age = s.q - x.born;
        if (x.heat) x.heat = Math.abs(x.heat) < 0.4 ? 0 : Math.round(x.heat * 72) / 100;
        if (x.flawAt && x.flawAt <= s.q + 1) { delete x.flawAt; x.score = Math.max(12, x.score - 9); if (x.icon) x.glow = Math.max(1, x.glow - 15); h.buzz -= 3; const tx = T.of(c, x.d).trouble[x.flaw][2]; note2(s, x, tx); notes.push({ type: 'flaw', hid: h.id, house: h.name, p: x, text: tx, quiet: h.auto }); if (h.auto) x.flaw = null; }
        if (x.log && c !== 'rtw' && age > 2 && Math.random() < 0.09) { const ok = now(x) >= 60, tx = T.of(c, x.d).talk[(ok ? 0 : 2) + int(0, 1)]; if (!x.log.some(z => z[1] === tx)) { note2(s, x, tx); if (!x.icon) x.score = clamp(x.score + (ok ? 1.5 : -1.5), 12, 99); notes.push({ type: 'text', low: 1, text: `${x.name} by ${h.name}: ${tx}` }); } }
        if (x.icon) {
          if (x.rest) { x.glow = Math.min(100, x.glow + 1.6); x.score = iconScore(x); continue; }
          x.glow -= (c === 'champagne' ? 0.7 : 1.05) * (era(s).icons ? 0.75 : 1) * (h.D < 40 ? 1.4 : 1) + (!frag && l.vol === 3 || frag && l.vol === 3 ? 3 : !frag && l.vol === 2 && CATS[c].scar >= 0.5 ? 0.8 : l.vol === 0 ? -0.4 : 0);
          if (x.glow < 25 && !x.warned) { x.warned = true; notes.push({ type: 'text', mine: 1, text: `${x.name} by ${h.name} is losing its magic. It may soon be only a memory.` }); }
          if (x.glow > 45) x.warned = false;
          if (x.glow <= 0) { l.products = l.products.filter(y => y !== x); s.hall.push({ ...snap(x), house: h.name, color: h.color, born: x.born, end: s.q }); if (s.hall.length > 40) s.hall.shift(); notes.push({ type: 'fade', hid: h.id, house: h.name, p: snap(x) }); }
          else x.score = iconScore(x);
          continue;
        }
        if (c === 'champagne') x.score = age < 24 ? Math.min(98, x.score + 0.35) : Math.max(20, x.score - 0.8);   // good wine gets better, for a while
        else x.score = Math.max(20, x.score + (x.trend && age <= 6 ? x.trend * 0.8 : 0) - CATS[c].decay * 0.43 * quick * (x.alt === 'colour' && c === 'slg' ? 1.8 : 1));
        if (c !== 'rtw' && x.score >= 58 && h.D >= 40 && x === next) {
          const hard = frag ? (l.vol <= (c === 'fragrance' ? 1 : 2) && h.A >= 45 ? 0.6 : 0) : f <= 0.9 ? 1 : CATS[c].shelf && f <= 1.05 ? 0.5 : 0;
          x.pts += hard * (x.score - 50) / 13 * (x.top || 1) * (1 / (1 + 0.35 * l.products.filter(y => y.icon).length));
          if (x.pts >= ICON_AT) { x.icon = true; x.since = s.q; x.glow = clamp(80 + (x.score - 58) / 2, 80, 100); x.score = iconScore(x); h.H = clamp(h.H + 5 * (1 - h.H / 130), 0, 100); h.buzz += 6; s.icons++; if (h.designer && h.designer.self) s.flags.authored = (s.flags.authored || 0) + 1; if (['eyewear', 'beauty', 'fragrance'].includes(c)) s.flags.face = 1; star(s, h, x, 'icon', 120); notes.push({ type: 'icon', hid: h.id, house: h.name, p: x }); }
        }
      }
      const could = fameOf(s, h, c); l.word = l.word == null ? could : l.word < could ? Math.min(could, l.word * (1 + spread(h))) : Math.max(could, l.word * 0.95);
      if (l.hurt > 0) l.hurt--;
      if (c === 'beauty') l.loyal = clamp(l.loyal + (live(l)[0] && live(l)[0].score >= 55 ? 0.025 : -0.05), 0, 1);
      if (c === 'writing') h.H = clamp(h.H + 0.12, 0, 100);
      if (l.build && l.build.done <= s.q + 1) { l.cap = l.build.to; l.build = null; notes.push({ type: 'built', house: h.name, cat: c }); }
    }
    const M = MARKETING[h.mk], mk = (M.share * rev + M.min * infl(s) * (h.mk ? 1 : 0)) * (h.mk === 3 && role(s) === 'celebrity' ? 0.5 : 1), shops = storeUpkeep(s, h), des = h.designer ? designerFee(s, h, h.designer) : 0, office = 5e4 * infl(s) + rev * (TUNE.office + 0.006 * (s.houses.length - 1) + 0.004 * Math.max(0, Object.keys(h.lines).length - 4) + (h.auto ? managerFee(h.mgr) : 0));
    let lic = 0; if (h.licence) { lic = h.licence.cash; if (--h.licence.left <= 0) { h.licence = null; notes.push({ type: 'text', text: `The licence on ${h.name} has ended.` }); } }
    const profit = rev + lic - cost - mk - shops - des - office;
    s.cash += profit; h.last = { rev: rev + lic, profit, goods: cost, mk, shops, des, office, lic };
    h.hist.push({ r: Math.round(rev + lic), p: Math.round(profit) }); if (h.hist.length > 12) h.hist.shift();
    rep.houses.push({ id: h.id, name: h.name, rev: rev + lic, profit, rows, D0: h.D }); rep.rev += rev + lic; rep.profit += profit;
    // fame and heritage
    h.A = clamp(h.A + M.gain * (role(s) === 'celebrity' ? 1.5 : 1) * (1 - h.A / 105) + sum(Object.values(h.stores), x => x) * 0.05 - 0.9 * h.A / 50 * (role(s) === 'celebrity' && !h.mk ? 1.4 : 1), 1, 100);
    h.H = clamp(h.H + 0.1 * (role(s) === 'heir' ? 2 : 1), 0, 100);
    if (h.pop > 0) h.pop--;
    if (promiseOf(h)) { const ok = keeps(h); if (!ok) { h.broken++; h.soul = Math.max(0, h.soul - 0.8); if (h.broken === 2) notes.push({ type: 'text', mine: 1, text: `People at ${h.name} say its promise has been broken: “${promiseOf(h).text}”` }); } else h.broken = Math.max(0, h.broken - 2); }
    else if (h.soul) h.soul = Math.max(h.soul * 0.995, 0);
    const d = desire(s, h); h.D = clamp(h.D + (d.aim - h.D) * (d.aim > h.D ? 0.08 : 0.11), 2, 100); h.buzz *= 0.8;
    rep.houses[rep.houses.length - 1].D1 = h.D;
  });
  // the bank and the family
  const interest = s.loan * rate(s); s.cash -= interest; rep.interest = interest;
  if (role(s) === 'heir' && rep.profit > 0) { rep.family = rep.profit * 0.08; s.cash -= rep.family; }
  s.q++;
  for (const h of s.houses) for (const l of Object.values(h.lines)) if (l.project && l.project.done <= s.q) {
    const j = l.project, c = l.cat;
    if (j.type !== 'launch' || h.auto) { if (j.type === 'launch') { j.o.care = (j.o.care || 0) + rand(-1, 2.5); if (j.o.trouble != null && !j.o.risk) j.o.trouble = null; } finishProject(s, h, l, notes, j.type === 'launch' ? { tag: 1, run: 1, face: h.mgr && h.mgr.skill > 70 ? 1 : 0, stage: bestStage(c, j.o.d) } : null); continue; }
    if (j.ready) continue;
    j.ready = true; if (!j.o.solved && j.o.trouble == null && Math.random() < 0.72) j.o.trouble = int(0, 2);
    notes.push({ type: 'proto', hid: h.id, cat: c, text: j.o.name });
  }
  for (const h of s.houses) for (const g in h.works) if (h.works[g] <= s.q) { delete h.works[g]; h.stores[g] = Math.min(5, h.stores[g] + 1); notes.push({ type: 'shop', house: h.name, region: g, level: h.stores[g] }); }
  world(s, notes);
  rivalsAct(s, notes);
  s.news = [...notes.filter(n => n.type === 'text').map(n => ({ q: s.q, t: n.text })), ...s.news].slice(0, 12);
  if (quarter(s) === 0) cover(s, notes);
  if (s.cash < 0) {
    const need = -s.cash * 1.1; if (credit(s) >= need) { borrow(s, need); notes.push({ type: 'text', text: 'You ran out of cash. The bank covered it with a loan.' }); }
    else { s.cash = Math.max(3e5 * infl(s), sum(s.houses, h => houseValue(s, h)) * 0.12); s.stake -= 10; notes.push({ type: 'rescue' }); checkOver(s); }
  }
  s.value = groupValue(s); s.best = Math.max(s.best, s.value); s.hist.push(Math.round(s.value)); if (s.hist.length > 400) s.hist.shift();
  const rank = ranking(s).findIndex(x => x.you) + 1; rep.rank = rank;
  STEPS.forEach((x, i) => { if (!s.done.includes(i) && stepDone(s, x, rank)) { s.done.push(i); if (x.rank === 1) s.first = s.q; notes.push({ type: 'step', i }); } });   // in any order
  const was = s.rank || rank; s.rank = rank;
  if (rank < was) for (const x of ranking(s).slice(rank, was)) if (s.rivals[x.name]) feel(s, x.name, -12);
  GOALS[role(s)].forEach((g, i) => { if (!s.goals.includes(i) && g(s)) { s.goals.push(i); s.houses.forEach(h => { h.buzz += 5; h.H = clamp(h.H + 3, 0, 100); }); notes.push({ type: 'goal', i }); } });
  if (s.q >= VERDICT_AT && !s.verdict && !s.over) { s.verdict = judge(s); notes.push({ type: 'verdict' }); }
  happen(s, notes);
  rep.notes = notes; return rep;
}
const stepDone = (s, t, rank) => t.at ? s.value >= t.at : t.d ? s.houses.some(h => h.D >= t.d) : t.houses ? s.houses.length >= t.houses : t.icons ? s.icons >= t.icons : rank <= t.rank;

function world(s, notes) {
  const now = eraIndex(s.q), soon = ERAS[eraIndex(s.q + 3)];
  if (now !== eraIndex(s.q - 1)) { notes.push({ type: 'era', i: now }); s.news.unshift({ q: s.q, t: `${ERAS[now].name}. ${ERAS[now].text}` }); if (now === CRASH) s.econ = { phase: 'slump', left: 6 }; version++; }
  else if (soon.warn && ERAS[eraIndex(s.q + 2)] !== soon) notes.push({ type: 'text', text: soon.warn });
  if (--s.econ.left <= 0) {
    const was = s.econ.phase; s.econ = was === 'normal' ? { phase: Math.random() < 0.5 ? 'boom' : 'slump', left: int(4, 7) } : { phase: 'normal', left: int(9, 18) };
    notes.push({ type: 'text', text: { boom: 'The world feels rich. Everybody is spending.', slump: 'A slump. People are putting off luxuries, watches first.', normal: was === 'slump' ? 'The slump is over.' : 'The boom has cooled down.' }[s.econ.phase] });
  }
  if (--s.moodLeft <= 0) { s.mood = pick(Object.keys(STYLES).filter(x => x !== s.mood)); s.moodLeft = int(6, 11); notes.push({ type: 'text', text: `Fashion has changed its mind: ${STYLES[s.mood].toLowerCase()} is in.` }); }
  if (quarter(s) === 0) { s.family = pick(Object.keys(FAMILIES)); s.bagMood = pick(BAGS).id; yearly(s); }
  { const kin = {}; for (const l of everyLine(s)) for (const p of l.products) if (p.fam) kin[p.fam] = (kin[p.fam] || 0) + 1; for (const l of everyLine(s)) for (const p of l.products) if (p.fam) p.kin = Math.min(5, (kin[p.fam] - 1) * 1.6); }
  s.tray.splice(0, 2); while (s.tray.length < 5) s.tray.push(newStone());
  s.stones = clamp(s.stones * rand(0.88, 1.13) + (1 - s.stones) * 0.08, 0.55, 1.8);
  version++;
  if (quarter(s) % 2 === 0) s.themes = themesFor(s);
  if (s.q % 3 === 0) { const i = s.designers.findIndex(d => !(d.keep > s.q)); if (i >= 0) s.designers.splice(i, 1); }
  if (s.q % 4 === 0) s.managers.shift(); while (s.managers.length < 3) s.managers.push(newManager(s));
  while (s.designers.length < 4) s.designers.push(newDesigner(s));
  // the closer you get to the top, the harder the great names fight back
  const top = ranking(s).find(x => !x.you).value, threat = Math.min(1.2, groupValue(s) / top);
  for (const b of s.brands) {
    if (b.owner === 'you') continue;
    b.D = clamp(b.D + rand(-1.1, 1.1) + (b.b0 - b.D) * 0.03, 30, 99); b.A = clamp(b.A + rand(-0.6, 0.6), 20, 100); b.k = clamp(b.k * rand(0.97, 1.03) + (1 + (b.D > 65 ? threat * TUNE.threat : 0) - b.k) * 0.03, 0.6, 2.4);
    if (b.hot && --b.hot.left <= 0) b.hot = null;
  }
}
/* ---------- the rivals ---------- */
function feel(s, g, n) { const r = s.rivals[g]; if (r) r.mood = clamp(r.mood + n, -100, 100); }
const WEIGHTS = { collector: { buy: 5, launch: 2, war: 1 }, raider: { poach: 4, launch: 2, war: 1, buy: 1 }, craftsman: { launch: 6, poach: 1, buy: 1 }, showman: { war: 4, launch: 2, buy: 1 }, copycat: { copy: 4, launch: 2, war: 1 } };
function choose(w) { let x = Math.random() * sum(Object.values(w), v => v); for (const k in w) if ((x -= w[k]) <= 0) return k; return Object.keys(w)[0]; }
const bestStage = (c, d) => { if (!d) return 0; const v = T.dirs(c, d); let b = 0; T.STAGES.forEach((x, i) => { if (v[x.dir] > v[T.STAGES[b].dir]) b = i; }); return b; };
function rivalsAct(s, notes) {
  if (s.over) return;
  const val = groupValue(s), r = ranking(s), top = r.find(x => !x.you).value, heat = clamp(val / top, 0, 1), say = (text, mine) => notes.push({ type: 'text', text, ...(mine ? {} : { low: 1 }) });
  for (const g in GROUPS) {
    const R = s.rivals[g], own = s.brands.filter(b => b.owner === g); if (!own.length) continue;
    R.mood += R.mood > 0 ? -0.6 : 0.5; if (Math.abs(R.mood) < 0.6) R.mood = 0;
    const angry = R.mood <= -50, friend = R.mood >= 35;
    if (Math.random() > 0.045 + heat * 0.05 + (angry ? 0.12 : 0)) continue;
    const act = choose(WEIGHTS[GROUPS[g].nature]), busy = s.pending.length > 0 || friend || s.q < 10, mine = pick(s.houses);
    if (act === 'buy') {
      const prey = s.brands.filter(b => !b.owner && b.D < 88 && !PROMISES[nameOf(b)]?.ask); if (prey.length < 8) continue; const b = pick(prey), price = askPrice(s, b).price * 1.12;
      if (!busy && s.houses.length < 12 && price < s.cash) s.pending.push({ k: 'duel', i: b.i, by: g, price: Math.round(price), hid: s.houses[0].id });
      else if (Math.random() < 0.45) { b.owner = g; version++; say(`${g} has bought ${nameOf(b)}.`); }
    } else if (act === 'poach' && !busy && mine.designer && !mine.designer.self && mine.designer.talent > 62) s.pending.push({ k: 'poach', hid: mine.id, by: g });
    else if (act === 'copy' && !busy) {
      const x = s.houses.flatMap(h => Object.values(h.lines).flatMap(l => l.products.filter(p => p.icon && !p.rest && p.glow > 35).map(p => ({ h, p })))); if (!x.length) continue; const c = pick(x);
      s.pending.push({ k: 'copy', hid: c.h.id, pid: c.p.id, name: c.p.name, by: g, price: Math.round(1.6e5 * size(s, c.h)) });
    } else if (act === 'war' && !busy && revOf(mine) > 2e6) {
      const c = Object.keys(mine.lines).filter(k => own.some(b => B[b.i][5][k])).sort((a, b) => (mine.lines[b].last ? mine.lines[b].last.rev : 0) - (mine.lines[a].last ? mine.lines[a].last.rev : 0))[0];
      if (c) s.pending.push({ k: 'war', hid: mine.id, cat: c, by: g, price: Math.round(0.14 * revOf(mine) + 1e5 * infl(s)) });
    } else {
      // a launch: more often where it hurts you when they are angry
      const b = pick(own), cs = Object.keys(B[b.i][5]).filter(c => B[b.i][5][c] >= 0.3); if (!cs.length) continue;
      const hit = cs.filter(c => s.houses.some(h => h.lines[c])), c = hit.length && (angry || Math.random() < 0.5) ? pick(hit) : pick(cs);
      b.hot = { c, k: rand(1.25, angry ? 1.8 : 1.55), left: int(4, 8) }; b.D = clamp(b.D + 1.5, 30, 99); version++;
      if (hit.includes(c)) say(`${nameOf(b)} has launched a new ${CATS[c].one}, and people are talking about nothing else.`, 1);
    }
  }
  if (s.loan > 0 && !s.pending.length && (s.econ.phase === 'slump' || eraIndex(s.q) === CRASH) && s.loan > sum(s.houses, h => houseValue(s, h)) * 0.28 && Math.random() < 0.3) s.pending.push({ k: 'bank', price: Math.round(s.loan / 2) });
}
const peaceCost = s => Math.round(Math.max(1.5e5 * infl(s), groupValue(s) * 0.004)), stealCost = s => Math.round(Math.max(4e5 * infl(s), groupValue(s) * 0.006)), canTalk = (s, g) => s.rivals[g] && s.q - s.rivals[g].talked >= 4;
function peace(s, g) { if (!canTalk(s, g) || !pay(s, peaceCost(s))) return false; feel(s, g, 32); s.rivals[g].talked = s.q; return true; }
function steal(s, g) {
  if (!canTalk(s, g) || !s.brands.some(b => b.owner === g) || !pay(s, stealCost(s))) return null;
  const d = { ...newDesigner(s), talent: int(82, 95), keep: s.q + 5 }, b = pick(s.brands.filter(x => x.owner === g)); s.designers.push(d); b.D = clamp(b.D - 5, 30, 99); b.k *= 0.9; version++; feel(s, g, -38); s.rivals[g].talked = s.q; return { d, b };
}

/* ---------- what only you can do ---------- */
const powerReady = s => s.q >= s.power;
function usePower(s, hid) {
  const h = houseOf(s, hid); if (!h || !powerReady(s)) return false;
  const r = role(s);
  if (r === 'heir') { h.H = clamp(h.H + 4, 0, 100); Object.values(h.lines).forEach(l => l.products.forEach(p => { if (p.icon) { p.glow = clamp(p.glow + 25, 0, 100); p.score = iconScore(p); } })); }
  if (r === 'artisan') h.bench = true;
  if (r === 'financier') s.favour = s.q + 4;
  if (r === 'designer') { s.mood = h.style; s.moodLeft = 6; h.buzz += 4; s.themes = themesFor(s); }
  if (r === 'celebrity') { h.A = clamp(h.A + 9, 0, 100); h.buzz += 6; }
  if (r === 'merchant') h.pop = 2;
  s.power = s.q + 8; version++; return true;
}
const everyLine = s => s.houses.flatMap(h => Object.values(h.lines));
const GOALS = {
  heir: [s => s.houses.some(h => !h.real && h.H >= 90), s => everyLine(s).some(l => l.products.some(p => p.icon && s.q - (p.since ?? p.born) >= 100)), s => s.value >= 1e8 && s.stake >= 100 && s.loan < 1],
  artisan: [s => (s.flags.piece || 0) >= 92, s => everyLine(s).filter(l => l.craft >= 88).length >= 3, s => s.value >= 1e9 && everyLine(s).every(l => l.craft >= 75)],
  financier: [s => (s.flags.bought || 0) >= 3, s => !!s.flags.stolen, s => (s.flags.sold || 0) >= 1e9],
  designer: [s => (s.flags.show || 0) >= 85, s => (s.flags.authored || 0) >= 3, s => s.shows >= 30],
  celebrity: [s => s.houses.some(h => !h.real && h.A >= 92), s => s.houses.some(h => !h.real && h.H >= 60), s => !!s.flags.face],
  merchant: [s => s.houses.some(h => Object.values(h.stores).every(x => x >= 3)), s => s.value >= 3e8 && s.houses.every(h => !h.mk), s => s.houses.filter(h => Object.values(h.stores).every(x => x >= 1)).length >= 5]
};

/* ---------- the magazine, and the verdict of 2040 ---------- */
function cover(s, notes) {
  let x = s.star; s.star = null;
  if (!x) { const h = [...s.houses].sort((a, b) => b.D - a.D)[0], p = Object.values(h.lines).flatMap(live).sort((a, b) => b.score - a.score)[0]; if (!p) return; x = { why: 'quiet', house: h.name, color: h.color, p: snap(p) }; }
  const now = groupValue(s), was = s.hist[Math.max(0, s.hist.length - 4)] || now;
  const c = { y: year(s) - 1, why: x.why, v: Math.round(x.v || 0), house: x.house, color: x.color, p: x.p, up: was > 0 ? Math.round((now / was - 1) * 100) : 0 };
  s.covers.push(c); if (s.covers.length > 80) s.covers.shift(); notes.push({ type: 'cover', c });
}
const VERDICT_AT = 200;
function judge(s) {
  const v = [...s.houses].sort((a, b) => revOf(b) - revOf(a)), tot = Math.max(1, sum(v, revOf)), avg = f => sum(v, h => f(h) * revOf(h)) / tot, ls = everyLine(s), rank = ranking(s).findIndex(x => x.you) + 1;
  const glowing = sum(ls, l => l.products.filter(p => p.icon).length);
  const part = {
    size: rank === 1 ? 100 : rank <= 3 ? 80 : rank <= 10 ? 60 : s.value >= 1e9 ? 38 : 15, love: clamp((avg(h => h.D) - 40) * 1.7, 0, 100), craft: clamp(sum(ls, l => l.craft) / ls.length * 0.75 + avg(h => h.H) * 0.45 - 20, 0, 100),
    icons: clamp(glowing * 3 + s.hall.length * 1.5, 0, 100), free: clamp(s.stake - (s.loan > 1 ? 15 : 0), 0, 100)
  };
  const score = Math.round(clamp(part.size * 0.28 + part.love * 0.22 + part.craft * 0.16 + part.icons * 0.16 + part.free * 0.1 + s.goals.length * 2.7, 0, 100));
  const lean = { size: 0, love: 4, craft: 2, icons: 0, free: -25 }, k = Object.keys(part).sort((a, b) => part[b] + lean[b] - part[a] - lean[a])[0];
  return { q: s.q, score, k, part: Object.fromEntries(Object.entries(part).map(([a, b]) => [a, Math.round(b)])), value: Math.round(s.value), rank };
}

function happen(s) {
  if (s.over) return;
  const due = s.later.find(e => e.at <= s.q); s.later = s.later.filter(e => e.at > s.q || (e !== due && houseOf(s, e.hid)));
  if (due && houseOf(s, due.hid) && EVENTS[due.k].if(houseOf(s, due.hid), s)) { s.pending.push({ k: due.k, hid: due.hid }); return; }
  if (s.pending.length) return;
  if (s.stake < 50 && s.calm <= s.q && Math.random() < 0.05 + (50 - s.stake) / 250) { s.pending.push({ k: 'raid', by: pick(['LVMH', 'Kering', 'Richemont']), price: Math.round(s.value * 0.06) }); return; }
  if (s.houses.length > 1 && Math.random() < 0.02) { const h = pick(s.houses); s.pending.push({ k: 'bid', hid: h.id, by: pick(['LVMH', 'Kering', 'Richemont', 'Puig']), price: Math.round(houseValue(s, h) * rand(1.2, 1.8)) }); return; }
  if (s.q < 2 || Math.random() > 0.4) return;
  const h = pick(s.houses), ks = Object.keys(EVENTS).filter(k => !EVENTS[k].later && k !== 'poach' && EVENTS[k].if(h, s) && s.q - (s.seen[k] ?? -99) > 40);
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
  ['patron', 'Good as new', 'Bring a tired icon back to full shine', s => prods(s).some(p => p.icon && p.cared != null && p.glow >= 85)], ['hall5', 'Things we loved', 'Have five icons in the museum of memories', s => s.hall.length >= 5], ['peace', 'Dinner in Geneva', 'Be on very good terms with a rival', s => Object.values(s.rivals).some(r => r.mood >= 60)], ['feud', 'Pistols at dawn', 'Have three rivals who hate you', s => Object.values(s.rivals).filter(r => r.mood <= -50).length >= 3],
  ['keeper', 'A promise is a promise', 'Keep the promises of three famous houses at once', s => s.houses.filter(h => promiseOf(h) && !h.broken).length >= 3], ['kin', 'A family resemblance', 'Have a family of four products', s => { const k = {}; return prods(s).some(p => p.fam && (k[p.fam] = (k[p.fam] || 0) + 1) >= 4); }], ['book', 'The notebook', 'Discover 60 combinations', s => sum(Object.values(s.book), b => b.length) >= 60], ['million', 'Everyone has one', 'Sell $10 billion of one single product', s => prods(s).some(p => p.sold >= 1e10)],
  ['self', 'What you came for', 'Reach all three of your own goals', s => s.goals.length >= 3], ['crash', 'Still standing', 'Get through the crash of 2008', s => s.q >= 84 && s.houses.length > 0], ['legacy', 'After you', 'Reach 2040 with a legacy of 85 or more', s => !!s.verdict && s.verdict.score >= 85],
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
  s.q = whole(x.q, 0, 4000); s.cash = num(x.cash, -1e15); s.loan = num(x.loan); s.stake = whole(x.stake, 0, 100, 100);  s.icons = whole(x.icons); s.shows = whole(x.shows); s.best = num(x.best);
  s.done = Array.isArray(x.done) ? STEPS.map((_, i) => i).filter(i => x.done.includes(i)) : STEPS.map((_, i) => i).slice(0, whole(x.steps, 0, STEPS.length));   // older saves only counted them
  s.goals = [0, 1, 2].filter(i => Array.isArray(x.goals) && x.goals.includes(i)); s.power = whole(x.power); s.favour = whole(x.favour); s.calm = whole(x.calm); s.rank = whole(x.rank);
  for (const g in GROUPS) { const o = x.rivals && x.rivals[g]; s.rivals[g] = { mood: num(o && o.mood, -100, 100, 0), talked: Number.isInteger(o && o.talked) ? o.talked : -99 }; }
  for (const k of ['founded', 'stolen', 'bought', 'sold', 'show', 'piece', 'authored', 'face']) if (x.flags && typeof x.flags[k] === 'number' && isFinite(x.flags[k])) s.flags[k] = x.flags[k];
  const stone = z => ({ f: whole(z.f, 0, FLAWED.length - 1), ct: num(z.ct, 0.5, 9, 1), price: num(z.price, 0.3, 3, 1) });
  if (arr(x.tray).length) s.tray = arr(x.tray).slice(0, 5).map(stone); if (arr(x.cellar).length) s.cellar = arr(x.cellar).slice(-5).map(z => ({ y: whole(z.y, 1980, 3000), v: num(z.v, -9, 9, 0) }));
  if (x.client && T.CLIENTS[x.client.i] && Array.isArray(x.client.likes)) { const lk = x.client.likes.filter(z => Array.isArray(z) && T.KIT.yachts.parts.some(p => p.key === z[0] && p.opts.some(q => q.id === z[1]))).slice(0, 2).map(z => [z[0], z[1]]); if (lk.length) s.client = { i: x.client.i, likes: lk }; }
  s.book = {}; for (const c of CAT) if (x.book && Array.isArray(x.book[c])) s.book[c] = [...new Set(x.book[c])].filter(i => Number.isInteger(i) && T.KIT[c].pairs[i]);
  s.first = Number.isInteger(x.first) ? whole(x.first) : null;
  s.econ = { phase: from(x.econ && x.econ.phase, ['boom', 'normal', 'slump'], 'normal'), left: whole(x.econ && x.econ.left, 1, 40, 8) };
  s.mood = from(x.mood, styles, 'classic'); s.moodLeft = whole(x.moodLeft, 1, 40, 6); s.family = from(x.family, fams, 'floral'); s.bagMood = from(x.bagMood, BAGS.map(b => b.id), 'top');
  const person = d => ({ id: whole(d.id), name: text(d.name, 'Unknown'), talent: whole(d.talent, 20, 99), style: from(d.style, styles, 'classic'), since: whole(d.since), ...(d.self ? { self: true } : {}), ...(Number.isInteger(d.keep) ? { keep: d.keep } : {}) });
  const boss = m => ({ id: whole(m.id), name: text(m.name, 'Unknown'), skill: whole(m.skill, 30, 99, 60), flaw: from(m.flaw, Object.keys(FLAWS), 'none') });
  if (arr(x.managers).length) s.managers = arr(x.managers).slice(0, 4).map(boss);
  s.designers = arr(x.designers).slice(0, 8).map(person);
  s.brands.forEach((b, i) => { const o = arr(x.brands).find(y => y.i === i); if (o) { b.D = num(o.D, 5, 100, b.D); b.A = num(o.A, 5, 100, b.A); b.k = num(o.k, 0.3, 3, 1); b.owner = from(o.owner, owners, b.owner); if (o.hot && CAT.includes(o.hot.c)) b.hot = { c: o.hot.c, k: num(o.hot.k, 1, 2, 1), left: whole(o.hot.left, 1, 12) }; } });
  const kinds = { ...Object.fromEntries(Object.keys(MAKE).map(c => [c, MAKE[c].kind.map(y => y.id)])), watches: WATCHES.map(w => w.id), bags: BAGS.map(b => b.id), fragrance: fams, rtw: styles };
  for (const c in MAKE) if (MAKE[c].hot && x.hot && MAKE[c][MAKE[c].hot].some(y => y.id === x.hot[c])) s.hot[c] = x.hot[c];
  s.stones = num(x.stones, 0.5, 2, 1); s.harvest = whole(x.harvest, -9, 9, 0);
  const life = (p, c) => ({ sold: num(p.sold), last: num(p.last), ...(T.digits(c, p.d) ? { d: T.mend(c, p.d) } : {}), ...(T.AUD[p.aud] ? { aud: p.aud } : {}), ...(p.heat ? { heat: num(p.heat, -10, 18, 0) } : {}), ...(p.trend ? { trend: num(p.trend, -1, 1, 0) } : {}), ...(p.kin ? { kin: num(p.kin, 0, 5) } : {}), ...(Number.isInteger(p.tag) ? { tag: whole(p.tag, 0, 2, 1), run: whole(p.run, 0, 2, 1) } : {}), ...(Array.isArray(p.n) ? { n: [0, 1, 2].map(i => whole(p.n[i], 0, 99)) } : {}), ...(p.next ? { next: whole(p.next) } : {}), ...(p.fam ? { fam: whole(p.fam) } : {}),
    ...(Number.isInteger(p.flaw) && T.KIT[c].trouble[p.flaw] ? { flaw: p.flaw, ...(p.flawAt ? { flawAt: whole(p.flawAt) } : {}) } : {}), ...(Array.isArray(p.say) ? { say: [0, 1, 2].map(i => whole(p.say[i], 0, 100)) } : {}), ...(Array.isArray(p.log) ? { log: p.log.filter(z => Array.isArray(z) && typeof z[1] === 'string').slice(-9).map(z => [whole(z[0]), z[1].slice(0, 200)]) } : {}), ...(Array.isArray(p.hist) ? { hist: p.hist.slice(-16).map(v => num(v)) } : {}) });
  s.houses = arr(x.houses).slice(0, 12).map(h => {
    const o = { id: whole(h.id), name: text(h.name, 'Maison'), color: /^#[0-9a-f]{6}$/i.test(h.color) ? h.color : D.COLORS[0], D: num(h.D, 1, 100, 30), A: num(h.A, 1, 100, 10), H: num(h.H, 0, 100), lines: {}, stores: {}, works: {}, mk: whole(h.mk, 0, 3, 1), unsold: whole(h.unsold, 0, 2),
      designer: h.designer && typeof h.designer === 'object' ? person(h.designer) : null, style: from(h.style, styles, 'classic'), buzz: num(h.buzz, -60, 60, 0), licence: h.licence && typeof h.licence === 'object' ? { cash: num(h.licence.cash), left: whole(h.licence.left, 1, 20), image: 8 } : null,
      last: h.last && typeof h.last === 'object' ? Object.fromEntries(['rev', 'profit', 'goods', 'mk', 'shops', 'des', 'office', 'lic'].map(k => [k, num(h.last[k], -1e15, 1e15, 0)])) : null, hist: arr(h.hist).slice(-12).map(i => ({ r: num(i.r), p: num(i.p, -1e15, 1e15, 0) })), real: !!h.real, auto: !!h.auto, mgr: h.mgr && typeof h.mgr === 'object' ? boss(h.mgr) : null, soul: num(h.soul, 0, 60), broken: whole(h.broken, 0, 400), wide: whole(h.wide, 1, 15, 5), pop: whole(h.pop, 0, 4), bench: !!h.bench, online: num(h.online, 1, 1.2, 1) };
    if (!('wide' in h)) o.wide = Math.max(5, Object.keys(h.lines || {}).length);   // houses from before this rule keep what they have
    for (const r in REGIONS) { o.stores[r] = whole(h.stores && h.stores[r], 0, 5); if (h.works && Number.isInteger(h.works[r])) o.works[r] = whole(h.works[r], s.q + 1, s.q + 12); }
    if (h.real) { o.b = whole(h.b, 0, B.length - 1); o.k = {}; }
    for (const c of CAT) {
      const l = h.lines && h.lines[c]; if (!l || typeof l !== 'object') continue;
      const j = l.project, n = { cat: c, craft: num(l.craft, 5, 100, 40), aim: whole(l.aim, 0, 3, 1), cap: num(l.cap, 1e5, 1e13, CATS[c].cap), build: l.build && typeof l.build === 'object' ? { done: whole(l.build.done, 0, s.q + 12), to: num(l.build.to, 1e5, 1e13) } : null, vol: whole(l.vol, 0, 3, 1), price: whole(l.price, 0, 3, 1),
        products: arr(l.products).slice(0, 80).map(p => ({ id: whole(p.id), cat: c, name: text(p.name, 'Untitled'), kind: from(p.kind, kinds[c], kinds[c][0]), score: num(p.score, 5, 99, 40), born: whole(p.born), pts: num(p.pts, 0, 99), ...life(p, c), icon: !!p.icon, top: num(p.top, 0.5, 2, 1), ...(p.icon ? { glow: num(p.glow, 0.1, 100, 75), since: whole(p.since, 0, 1e9, whole(p.born)), rest: !!p.rest, ...(Number.isInteger(p.cared) ? { cared: p.cared } : {}) } : {}), ...(LEATHERS.some(y => y.id === p.leather) ? { leather: p.leather } : {}), ...(MAKE[c] ? { alt: opt(c, 'alt', p.alt).id } : {}) })),
        know: num(l.know, 0, 100), hurt: whole(l.hurt, 0, 8), ...(typeof l.word === 'number' && isFinite(l.word) ? { word: num(l.word, 1e-4, 1e4) } : {}), wait: num(l.wait, 0, 36), loyal: num(l.loyal, 0, 1), stock: num(l.stock), project: null, last: l.last && typeof l.last === 'object' ? { rev: num(l.last.rev), cost: num(l.last.cost), want: num(l.last.want), sold: num(l.last.sold), f: num(l.last.f, 0, 3, 1), vol: whole(l.last.vol, 0, 3), dumped: !!l.last.dumped, full: !!l.last.full } : null };
      if (c === 'watches') n.move = whole(l.move, 0, 3);
      if (j && typeof j === 'object' && (j.type === 'care' && j.o && CARE[j.o.how] || j.type === 'move' && c === 'watches' && n.move < 3 || j.type === 'launch' && j.o && typeof j.o === 'object')) {
        const q = { type: j.type, done: whole(j.done, 0, s.q + 30), from: whole(j.from), o: {} }, i = j.o || {}; let ok = true;
        if (j.type === 'care') { q.o = { how: i.how, pid: whole(i.pid), name: text(i.name, 'Icon') }; ok = n.products.some(p => p.id === q.o.pid && p.icon); }
        if (j.type === 'launch') {
          q.o.name = text(i.name, 'Untitled');
          if (c === 'watches' || c === 'bags') { q.o.kind = i.kind; ok = kinds[c].includes(i.kind); }
          if (c === 'bags') { q.o.leather = i.leather; ok = ok && LEATHERS.some(y => y.id === i.leather); }
          if (c === 'fragrance') { q.o.notes = i.notes; ok = Array.isArray(i.notes) && i.notes.length === 3 && ['top', 'heart', 'base'].every((k, m) => NOTES[k].some(y => y[0] === i.notes[m])); }
          if (MAKE[c]) { q.o.kind = i.kind; q.o.alt = i.alt; q.o.harvest = whole(i.harvest, -9, 9, 0); q.o.paid = num(i.paid); ok = kinds[c].includes(i.kind) && MAKE[c].alt.some(y => y.id === i.alt); }
          if (c === 'rtw') { q.o.theme = i.theme; q.o.scale = whole(i.scale, 0, 2); ok = THEMES.some(t => t[0] === i.theme); }
        }
        if (j.type === 'launch' && ok) { if (T.digits(c, i.d) && T.AUD[i.aud]) Object.assign(q.o, { d: T.mend(c, i.d), aud: i.aud, bp: num(i.bp, -7, 7, 0), x: num(i.x, -12, 12, 0), care: num(i.care, -5, 20, 0), ...(i.fam ? { fam: whole(i.fam) } : {}), ...(i.waits ? { waits: whole(i.waits, 0, 9) } : {}), ...(i.solved ? { solved: true } : {}), ...(T.KIT[c].trouble[i.trouble] ? { trouble: i.trouble } : {}), ...(i.risk ? { risk: whole(i.risk, 1, 3) } : {}) }); else { q.o.aud = pick(Object.keys(T.AUD)); q.o.d = T.studio(c, 60, q.o.aud, () => true, lockOf(c, q.o)); q.o.bp = 1; q.o.x = 0; q.o.care = 0; }   // begun before designs existed
          q.o.paid = num(i.paid); if (j.ready) q.ready = true; }
        if (ok) n.project = q;
      }
      if (h.real) o.k[c] = num(h.k && h.k[c], 0.1, 12, 1);
      o.lines[c] = n;
    }
    return o;
  }).filter(h => Object.keys(h.lines).length);
  if (!s.houses.length) return null;
  s.brands.forEach(b => { if (b.owner === 'you' && !s.houses.some(h => h.b === b.i)) b.owner = ''; });
  const SPECIAL = ['raid', 'bid', 'duel', 'war', 'copy', 'bank'], groups = Object.keys(GROUPS);
  s.pending = arr(x.pending).filter(e => { const h = houseOf(s, e.hid); return Object.hasOwn(EVENTS, e.k) ? h && (e.k !== 'poach' || h.designer) : SPECIAL.includes(e.k) && (['raid', 'bank'].includes(e.k) || h && (e.k === 'bid' || groups.includes(e.by)) && (e.k !== 'duel' || s.brands[e.i]) && (e.k !== 'war' || h.lines[e.cat])); })
    .slice(0, 5).map(e => ({ k: e.k, hid: whole(e.hid), ...(e.by ? { by: from(e.by, owners.slice(2), 'LVMH') } : {}), price: num(e.price), ...(e.k === 'duel' ? { i: e.i } : {}), ...(e.k === 'war' ? { cat: e.cat } : {}), ...(e.k === 'copy' ? { pid: whole(e.pid), name: text(e.name, 'icon') } : {}) }));
  s.later = arr(x.later).filter(e => Object.hasOwn(EVENTS, e.k) && houseOf(s, e.hid)).slice(0, 20).map(e => ({ k: e.k, hid: whole(e.hid), at: whole(e.at, 0, s.q + 60) }));
  const hue = c => /^#[0-9a-f]{6}$/i.test(c) ? c : D.COLORS[0], thing = p => p && typeof p === 'object' && CAT.includes(p.cat) && kinds[p.cat].includes(p.kind) ? { cat: p.cat, kind: p.kind, name: text(p.name, 'Untitled'), ...(T.digits(p.cat, p.d) ? { d: T.mend(p.cat, p.d) } : {}), ...(LEATHERS.some(y => y.id === p.leather) ? { leather: p.leather } : {}), ...(MAKE[p.cat] ? { alt: opt(p.cat, 'alt', p.alt).id } : {}) } : null;
  s.hall = arr(x.hall).filter(thing).slice(-40).map(p => ({ ...thing(p), house: text(p.house, 'Maison'), color: hue(p.color), born: whole(p.born), end: whole(p.end) }));
  const why = v => from(v, ['launch', 'icon', 'quiet'], 'quiet');
  s.covers = arr(x.covers).filter(c => thing(c.p)).slice(-80).map(c => ({ y: whole(c.y, 1990, 3000), why: why(c.why), v: whole(c.v), house: text(c.house, 'Maison'), color: hue(c.color), p: thing(c.p), up: whole(c.up, -100, 1e6, 0) }));
  s.star = x.star && thing(x.star.p) ? { v: num(x.star.v), why: why(x.star.why), house: text(x.star.house, 'Maison'), color: hue(x.star.color), p: thing(x.star.p) } : null;
  const vd = x.verdict; s.verdict = vd && typeof vd === 'object' && VERDICTS[vd.k] ? { q: whole(vd.q), score: whole(vd.score, 0, 100), k: vd.k, part: Object.fromEntries(Object.keys(VERDICTS).map(k => [k, whole(vd.part && vd.part[k], 0, 100)])), value: num(vd.value), rank: whole(vd.rank, 1, 999) } : null;
  s.themes = arr(x.themes).map(t => THEMES.find(y => y[0] === t[0])).filter(Boolean).slice(0, 4); if (s.themes.length < 4) s.themes = themesFor(s);
  s.news = arr(x.news).slice(0, 12).map(n => ({ q: whole(n.q), t: typeof n.t === 'string' ? n.t.slice(0, 200) : '' }));
  s.seen = {}; for (const k in EVENTS) if (x.seen && Number.isInteger(x.seen[k])) s.seen[k] = x.seen[k];
  s.achieved = ACHIEVEMENTS.map(a => a[0]).filter(k => Array.isArray(x.achieved) && x.achieved.includes(k));
  s.hist = Array.isArray(x.hist) ? x.hist.slice(-400).map(v => num(v)) : [];
  s.over = x.over && typeof x.over === 'object' ? { q: whole(x.over.q), value: num(x.over.value) } : null;
  s.nextId = 1 + Math.max(whole(x.nextId) - 1, ...s.designers.map(d => d.id), ...s.managers.map(m => m.id), ...s.houses.flatMap(h => [h.id, ...Object.values(h.lines).flatMap(l => l.products.map(p => p.id))]));
  version++;
  s.value = groupValue(s);
  return s;
}

const api = { T, TUNE, fameOf, spread, spec, firstOf, seedOf, FLAWED, proto, release, scrap, quickCost, goCost, ACTS, tend, tendCost, tendable, unitPrice, now, B, GROUPS, PROMISES, FLAWS, ERAS, POWERS, VERDICTS, era, eraIndex, promiseOf, keeps, hireManager, dropManager, managerFee, CARE, care, careCost, careReady, round, peace, steal, peaceCost, stealCost, canTalk, powerReady, usePower, GOALS, judge,
   opt, makeTime, suggest, load, ICON_AT, newGame, year, quarter, infl, econ, market, houseOf, houseValue, groupValue, credit, rate, revOf, yearRev, yearProfit, designerFee, stale, crewTalent, demand, mass, allMass, plan, desire, live, appeal, ranking, brandStats, brandPull, askPrice, nameOf,
  set, setLine, storeCost, storeUpkeep, openStore, capCost, expand, lineCost, extend, foundCost, found, hire, fire, launchCost, canLaunch, launch, moveCost, develop, scent, family, size, borrow, repay, sharePrice, sellShares, buyShares, acquire, sellHouse,
  question, answer, endQuarter, stepDone, EVENTS, ACHIEVEMENTS, checkAchievements };
if (node) module.exports = api; else root.Engine = api;
})(this);
