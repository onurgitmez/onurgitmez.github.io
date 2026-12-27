(function (root) {
const D = typeof module !== 'undefined' ? require('./data.js') : root.Data;
const { START, WEEKS, PARTS, TYPES, FEATURES, MATERIALS, COLORS, PRICES, CAMPAIGNS, DEPTS, REGIONS, SOFTWARE, RIVALS, ERAS, LINES, STEPS, EVENTS } = D;
const rand = (a, b) => a + Math.random() * (b - a), int = (a, b) => Math.floor(rand(a, b + 1)), pick = a => a[Math.floor(Math.random() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const FEAT = Object.fromEntries(FEATURES.map(f => [f.id, f])), PKEYS = Object.keys(PARTS), TKEYS = Object.keys(TYPES);
const year = s => START + s.week / WEEKS;
function curve(pts, y) {   // straight lines between the points
  if (y <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (y <= pts[i][0]) { const [a, b] = [pts[i - 1], pts[i]]; return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]); }
  return pts[pts.length - 1][1];
}
const eraOf = y => { let e = 0; ERAS.forEach((x, i) => { if (y >= x[0]) e = i; }); return e; };

/* ---------- parts ---------- */
const genYear = (p, g) => { const G = PARTS[p].gens; return g < G.length ? G[g][0] : G[G.length - 1][0] + (g - G.length + 1) * 5; };
const genName = (p, g) => { const G = PARTS[p].gens; return g < G.length ? G[g][1] : `Generation ${g + 1}`; };
function idx(p, y) { let g = 0; while (genYear(p, g + 1) <= y) g++; const a = genYear(p, g), b = genYear(p, g + 1); return clamp(g + (y - a) / (b - a), 0, 999); }
const norm = (p, y) => idx(p, y - 2.6);          // what a normal device of this year has inside
const newest = (p, y) => Math.floor(idx(p, y));  // the best that suppliers sell
const div = (s, p) => s.div[p];
const best = (s, p) => Math.max(newest(p, year(s)), div(s, p) ? div(s, p).g : 0);
const makes = (s, p, g) => !!div(s, p) && g <= div(s, p).g;
const choices = (s, p) => { const b = best(s, p), lo = Math.max(0, Math.min(b, Math.floor(norm(p, year(s))) - 1)); return Array.from({ length: b - lo + 1 }, (_, i) => lo + i).filter(g => makes(s, p, g) || g <= newest(p, year(s))).slice(-6); };
// chips you sell are always your own design
const options = (s, k, p) => TYPES[k].own === p ? (div(s, p) ? [2, 1, 0].map(i => div(s, p).g - i).filter(g => g >= 0) : [newest(p, year(s))]) : choices(s, p);
function partCost(s, p, g) {   // 1 = the usual price of this part this year
  const y = year(s), d = g - norm(p, y); let c = Math.exp((makes(s, p, g) ? 0.32 : 0.42) * d) * (genYear(p, g) > y - 0.8 ? 1.15 : 1);
  if (makes(s, p, g)) c *= [0.72, 0.55, 0.4][div(s, p).fac];
  else if (s.short && s.short.p === p && s.week < s.short.to) c *= 1.8;
  return c;
}
const divCost = s => Math.round(26e3 * 1.22 ** (year(s) - START) / 1e3) * 1e3;
const facCost = (s, p) => divCost(s) * [3.5, 12][div(s, p).fac];
function openDiv(s, p) { const c = divCost(s); if (div(s, p) || s.cash < c) return false; spend(s, c); s.div[p] = { g: Math.max(0, Math.floor(norm(p, year(s)))), fac: 0, sell: 0 }; steps(s); return true; }
function upFac(s, p) { const d = div(s, p); if (!d || d.fac > 1 || s.cash < facCost(s, p)) return false; spend(s, facCost(s, p)); d.fac++; return true; }
const world = (k, y) => { const t = TYPES[k]; return y < t.year || (t.end && y > t.end + 1) ? 0 : curve(t.units, y) * 1e6 * curve(t.price, y); };
const worldAll = y => TKEYS.reduce((t, k) => t + (TYPES[k].own ? 0 : world(k, y)), 0);
const PSUM = {}; for (const k of TKEYS) PSUM[k] = Object.values(TYPES[k].parts).reduce((a, b) => a + b, 0);
const partMarket = (p, y) => TKEYS.reduce((t, k) => t + (TYPES[k].own || !TYPES[k].parts[p] ? 0 : world(k, y) * TYPES[k].parts[p] / PSUM[k] * 0.42), 0);
function supply(s, p) { const d = div(s, p); if (!d) return 0; const y = year(s), lead = d.g - norm(p, y); return partMarket(p, y) * 0.012 * clamp(1 + lead * 0.6, 0.1, 3) * (0.5 + 0.35 * d.fac) * (0.1 + s.aware / 110); }

/* ---------- the design ---------- */
const slots = y => clamp(2 + Math.floor((y - START) / 9), 2, 6);
const common = (f, y) => y >= f.year + 3;
const canUse = (s, f) => s.know.includes(f.id) || common(f, year(s));
const featsFor = (s, k) => FEATURES.filter(f => f.on.includes(k) && canUse(s, f) && year(s) < f.year + 16);
const matOk = (m, y) => y >= m.year && (!m.till || y <= m.till);
const typical = (k, y) => curve(TYPES[k].price, y);
const openTypes = s => TKEYS.filter(k => { const t = TYPES[k], y = year(s); return y >= t.year && !(t.end && y > t.end); });
const lvl = (s, k) => s.dept[k] || 0, sw = (s, k) => s.soft[k] || 0;
const like = (dial, y) => curve(dial.likes, y);

function rate(s, d, y = year(s)) {
  const t = TYPES[d.type], P = {}; let sum = 0, low = null, high = null;
  for (const p in t.parts) {
    const dl = d.parts[p] - norm(p, y), v = 50 + 50 * Math.tanh(dl * 0.44); P[p] = v; sum += v * t.parts[p];
    if (t.parts[p] / PSUM[d.type] >= 0.12) { if (!low || v < P[low]) low = p; if (!high || v > P[high]) high = p; }
  }
  const avg = sum / PSUM[d.type]; let parts = low ? avg - 0.24 * Math.max(0, avg - P[low]) : avg; const notes = [];
  if (low && avg - P[low] > 14) notes.push([`${PARTS[low].name} holds everything else back`, -1]);
  if (t.parts.battery) { // hungry parts need a good battery
    const need = Math.max(...['cpu', 'gpu', 'screen', 'radio', 'camera', 'sensor'].filter(p => t.parts[p]).map(p => d.parts[p] - norm(p, y)), -9) - 0.9 - (d.parts.battery - norm('battery', y));
    if (need > 0) { parts -= need * 8; notes.push(['The battery empties too fast', -1]); }
  }
  const m = MATERIALS[d.mat], fashion = s.fashion === d.col;
  const looks = clamp(44 + m.looks * 1.4 + lvl(s, 'studio') * 3 + (s.role === 'designer' ? 14 : 0) + (fashion ? 7 : 0), 0, 100);
  let fit = 0; t.dials.forEach((x, i) => { const off = Math.abs(d.dials[i] - like(x, y)); fit += 4.5 - 7 * off; if (off > 0.8) notes.push([`People want something else than "${x.opts[d.dials[i]].toLowerCase()}"`, -1]); });
  let extra = 0, miss = 0;
  for (const id of d.feats) { const f = FEAT[id]; extra += f.wow * (y < f.year - 1 ? 1 : y < f.year + 3 ? 0.6 : 0.25); if (y < f.year - 1) notes.push([`${f.name} amazes people`, 1]); }
  for (const f of FEATURES) if (f.on.includes(d.type) && y > f.year + 2.5 && y < f.year + 14 && !d.feats.includes(f.id)) { miss += 1.6; if (miss < 4) notes.push([`No ${f.name.toLowerCase()}`, -1]); }
  let soft = 0; if (t.os) soft += 1.3 * sw(s, 'os'); if (t.games) soft += 1.7 * sw(s, 'games'); if (y > 2023) soft += 1.1 * sw(s, 'assistant');
  const xp = skill(s, d.type); if (xp < 0.2) notes.push(['You can tell it is a beginner\'s work', -1]);
  const wl = Math.min(0.3, 0.17 * t.style), q = (1 - wl) * parts + wl * looks + fit + Math.min(extra, 26) - Math.min(miss, 7) + soft + m.solid * 0.4 + (s.role === 'engineer' ? 5 : 0) - 9 + 13 * xp;
  if (high && P[high] > 68) notes.unshift([`Excellent ${PARTS[high].name.toLowerCase()}`, 1]);
  if (looks > 66) notes.push(['Beautiful', 1]);
  return { q: clamp(q, 1, 100), P, looks, fit, extra, notes };
}
// making a kind of device again and again teaches you how. Similar devices help a little
const skill = (s, k) => 1 - Math.exp(-((s.xp[k] || 0) + 0.3 * TKEYS.reduce((t, x) => t + (x !== k && TYPES[x].group === TYPES[k].group ? s.xp[x] || 0 : 0), 0)) / 2.2);
function unitCost(s, d) {
  const t = TYPES[d.type], y = year(s), base = typical(d.type, y); let c = 0;
  for (const p in t.parts) c += t.parts[p] / PSUM[d.type] * partCost(s, p, d.parts[p]) * (t.own && makes(s, p, d.parts[p]) ? 1.15 : 1);
  c = c * 0.42 + 0.11 * (1 - 0.03 * lvl(s, 'factory')) + MATERIALS[d.mat].cost + d.feats.reduce((a, id) => a + FEAT[id].cost * (common(FEAT[id], y) ? 0.4 : 1), 0) * 0.8;
  return base * c;
}
const keep = s => s.role === 'seller' ? 0.79 : 0.74;
function devCost(s, d) {
  const y = year(s), v = curve(TYPES[d.type].units, y) * 1e6 * typical(d.type, y), t = TYPES[d.type];
  const ahead = Object.keys(t.parts).reduce((a, p) => a + Math.max(-1, d.parts[p] - norm(p, y)) * t.parts[p], 0) / PSUM[d.type];
  return Math.round((9e3 * Math.max(0.35, v / 14e7) ** DEV + 0.006 * yearRev(s) * (t.wk / 20)) * (1 + 0.25 * ahead + 0.07 * d.feats.length) * (d.from ? 0.72 : 1) / 100) * 100;
}
const DEV = 0.55;
const devWeeks = (s, d) => Math.max(3, Math.round(TYPES[d.type].wk * (1 + 0.05 * d.feats.length) * (d.from ? 0.7 : 1) * (s.role === 'designer' ? 1.18 : 1) / (1 + 0.12 * lvl(s, 'eng'))));
const projects = s => 1 + Math.floor((lvl(s, 'eng') + 1) / 3), busy = s => s.items.filter(x => x.stage === 'dev').length;
function draft(s, k, from) {   // a sensible starting point: normal parts, or last time's design with new ones
  const t = TYPES[k], y = year(s), d = { type: k, parts: {}, dials: from ? from.dials.slice() : t.dials.map(x => Math.round(like(x, y))), mat: from && matOk(MATERIALS[from.mat], y) ? from.mat : 0, col: from ? from.col : 0, feats: [], from: from ? from.id : null, line: from ? from.line : null };
  if (from) t.dials.forEach((x, i) => { if (Math.abs(d.dials[i] - like(x, y)) > 0.7) d.dials[i] = Math.round(like(x, y)); });
  for (const p in t.parts) { const c = options(s, k, p); let g = Math.round(norm(p, y)); if (div(s, p)) g = Math.max(g, Math.min(div(s, p).g, g + 1)); d.parts[p] = c.includes(g) ? g : c[c.length - 1]; }
  d.feats = featsFor(s, k).sort((a, b) => worth(b, y) - worth(a, y)).slice(0, slots(y)).map(f => f.id);
  return d;
}
const worth = (f, y) => f.wow * (y < f.year - 1 ? 1 : y < f.year + 3 ? 0.6 : 0.25) + (y > f.year + 2.5 && y < f.year + 14 ? 1.6 : 0);
const canMake = (s, k) => !TYPES[k].own || !!div(s, TYPES[k].own);
const lineName = s => { const used = new Set(s.items.map(x => x.line)); const free = LINES.filter(l => !used.has(l)); return free.length ? pick(free) : pick(LINES) + ' ' + pick(['Neo', 'Air', 'Max', 'One', 'Go']); };
function begin(s, d, line) {
  const c = devCost(s, d); if (busy(s) >= projects(s) || s.cash < c || !canMake(s, d.type)) return null;
  spend(s, c); const y = year(s), t = TYPES[d.type], ln = (line || d.line || lineName(s)).slice(0, 18), n = 1 + (s.lines[ln] || 0);
  const ahead = Object.keys(t.parts).reduce((a, p) => a + Math.max(0, d.parts[p] - norm(p, y) - 0.4), 0) + d.feats.filter(id => y < FEAT[id].year - 1).length * 1.4;
  s.lines[ln] = n;
  const it = { id: s.next++, type: d.type, line: ln, name: n > 1 ? `${ln} ${n}` : ln, parts: { ...d.parts }, dials: d.dials.slice(), mat: d.mat, col: d.col, feats: d.feats.slice(), stage: 'dev', done: 0, weeks: devWeeks(s, d), spent: c, bugs: Math.round((9 + ahead * 5 + rand(0, 6)) * (s.role === 'hacker' ? 1.45 : 1)), sold: 0, rev: 0, gain: 0 };
  s.items.push(it); return it;
}
const campCost = (s, it, i) => Math.round(devCost(s, it) * CAMPAIGNS[i].cost / 100) * 100;
function launch(s, id, pf, camp) {
  const it = s.items.find(x => x.id === id && x.stage === 'ready'), c = it && campCost(s, it, camp); if (!it || s.cash < c) return null;
  spend(s, c); it.spent += c; const y = year(s), r = rate(s, it);
  it.stage = 'sale'; it.pf = pf; it.price = niceP(typical(it.type, y) * PRICES[pf].f); it.born = s.week; it.cost = unitCost(s, it);
  it.score = Math.round(clamp(r.q - it.bugs * 0.55 + rand(-4, 4), 4, 99)); it.dent = it.bugs * 0.3 + rand(-2, 2);
  const prev = s.items.filter(x => x.line === it.line && x !== it && x.score); it.hype = CAMPAIGNS[camp].hype * (it.score / 58) ** 1.1 * (prev.length ? 1 + (prev[prev.length - 1].score - 45) / 120 : 1);
  s.xp[it.type] = (s.xp[it.type] || 0) + 1;
  s.aware = clamp(s.aware + it.hype * FAME * (1 - s.aware / 104) * Math.min(1, (s.week - s.lastL) / 16) * (s.role === 'seller' ? 1.35 : 1), 0, 100); s.rep = clamp(s.rep + (it.score - s.rep) * 0.16, 1, 100);
  s.lastL = s.week; s.launched++; s.bestq = Math.max(s.bestq, it.score); it.notes = r.notes.slice(0, 5); if (it.bugs > 12) it.notes.push(['Full of bugs', -1]);
  say(s, TYPES[it.type].icon, `${it.name} is out. Reviews give it ${it.score} of 100.`); steps(s); return it;
}
const niceP = v => v < 30 ? Math.round(v) : v < 200 ? Math.round(v / 5) * 5 - 1 : v < 3000 ? Math.round(v / 50) * 50 - 1 : Math.round(v / 500) * 500;
function reprice(s, id, f) { const it = s.items.find(x => x.id === id && x.stage === 'sale'); if (!it) return; it.price = Math.max(1, niceP(it.price * f)); }
function stop(s, id) { const it = s.items.find(x => x.id === id); if (it) { it.stage = 'end'; it.end = s.week; } }

/* ---------- selling ---------- */
const FAME = 0.58, MAIL = 2000;
const SEG = [{ size: 0.38, q: 0.55, p: 3.4, at: 0.78 }, { size: 0.45, q: 0.95, p: 2.3, at: 1 }, { size: 0.17, q: 1.5, p: 0.9, at: 1.35 }];
const cover = s => REGIONS.reduce((t, r) => t + (s.reg.includes(r.id) ? r.part : 0), 0);
const reach = s => cover(s) * 0.95 * 10 ** ((s.aware / 100 - 1) * 4);   // every 25 points of fame means ten times more people
const season = w => { const k = w % WEEKS; return k >= 41 ? 2.1 : 0.82; };
const family = s => new Set(s.items.filter(x => x.stage === 'sale').map(x => TYPES[x.type].group)).size;
function pullOf(s, it, y) {   // how attractive a product is to each kind of buyer
  const q = rate(s, it, y).q - (it.dent || 0), f = it.price / typical(it.type, y);
  const edge = 2.4 * Math.tanh((q - 58) / 26);   // beyond "clearly better", more quality wins fewer extra buyers
  return SEG.map(g => Math.exp(g.q * edge - g.p * Math.max(-0.35, f - g.at) + (s.rep - 50) / 45 + 0.1 * (family(s) - 1) + (s.role === 'designer' ? 0.12 : 0)));
}
function rivalsIn(s, k) { let r = 9 * (1 + 3 * reach(s)) * (s.heat[k] || 1) * (1 - 0.07 * s.bought.length); for (const p in TYPES[k].parts) if (div(s, p) && div(s, p).sell) r *= 1.05; if (s.war && s.war.k === k && s.week < s.war.to) r *= 1.5; return r; }
function sellWeek(s, list, y) {
  const out = new Map(), byType = {};
  for (const it of list) (byType[it.type] = byType[it.type] || []).push(it);
  for (const k in byType) {
    const L = byType[k], pulls = L.map(it => pullOf(s, it, y)), R = rivalsIn(s, k), units = (y > (TYPES[k].end || 9999) ? 0 : curve(TYPES[k].units, y)) * 1e6 / WEEKS * season(s.week), rc = Math.min(0.92, reach(s)), found = [];
    L.forEach((it, i) => {
      const w = s.week - it.born, age = (1 + 1.1 * it.hype * Math.exp(-w / 9)) * Math.exp(-Math.max(0, w - 50) / 75); let n = 0;
      SEG.forEach((g, j) => { const all = pulls.reduce((a, p) => a + p[j], 0); n += g.size * pulls[i][j] / (R + all); });
      found.push(n * units * rc * age);
    });
    const sum = found.reduce((a, b) => a + b, 0), full = Math.min(1, 0.7 * units * rc / Math.max(1e-9, sum));   // some people always buy from somebody else
    L.forEach((it, i) => {
      const w = s.week - it.born; let n = found[i] * full;
      n += clamp((it.score - 20) / 35, 0, 1.8) * MAIL * (s.aware / 20) / Math.max(6, it.price ** 0.72) * Math.exp(-w / 45) / (L.length + list.length * 0.25);   // mail orders from fans
      out.set(it, n);
    });
  }
  return out;
}
function forecast(s, d, pf) {   // roughly the first year
  const y = year(s), it = { ...d, price: niceP(typical(d.type, y) * PRICES[pf].f), score: rate(s, d).q, hype: 0.8, born: s.week, dent: 2 };
  const others = s.items.filter(x => x.stage === 'sale' && x.type === d.type), save = s.week; let n = 0;
  for (const w of [3, 14, 26, 38]) { s.week = save + w; n += sellWeek(s, [it, ...others], y + w / WEEKS).get(it) / season(s.week); } s.week = save;
  return { units: n * 12, price: it.price, each: it.price * keep(s) - unitCost(s, d) };
}

/* ---------- research ---------- */
const studies = s => lvl(s, 'lab') ? 1 + Math.floor(lvl(s, 'lab') / 3) : 0;
const labSpeed = s => (1 + 0.18 * (lvl(s, 'lab') - 1)) * (s.role === 'hacker' ? 1.5 : s.role === 'seller' ? 0.78 : 1);
function topic(s, key) {   // 'cpu' = the next generation of that part, otherwise a feature
  const y = year(s), part = PARTS[key], g = part ? div(s, key).g + 1 : null, ty = part ? genYear(key, g) : FEAT[key].year - 2, ahead = ty - y;
  return { key, g, weeks: Math.max(4, Math.round((part ? 26 : 22) * (ahead > 0 ? 1 + ahead * 0.42 : Math.max(0.45, 1 + ahead * 0.09)) / labSpeed(s))), cost: Math.round((part ? 2800 : 2300) * 1.235 ** (Math.min(ty, y + 6) - START) / 100) * 100, ahead };
}
const topics = s => { const y = year(s); return FEATURES.filter(f => !s.know.includes(f.id) && !common(f, y) && y >= f.year - 7 && f.on.some(k => TYPES[k].year <= y + 1)).map(f => f.id); };
const studying = (s, key) => s.study.some(x => x.key === key);
// nobody can be more than two generations ahead of the world
const tooSoon = (s, p) => div(s, p).g + 1 > newest(p, year(s)) + 2;
function learn(s, key) { if (!studies(s) || s.study.length >= studies(s) || studying(s, key) || (PARTS[key] && (!div(s, key) || tooSoon(s, key)))) return false; const t = topic(s, key); if (s.cash < t.cost) return false; spend(s, t.cost); s.study.push({ key, left: t.weeks, all: t.weeks }); return true; }
function learnt(s, key) {
  if (PARTS[key]) { div(s, key).g++; const g = div(s, key).g; say(s, PARTS[key].icon, `Your lab made it: ${PARTS[key].name.toLowerCase()}, ${genName(key, g)}${genYear(key, g) > year(s) ? '. Nobody else has this yet' : ''}.`); if (s.auto[key]) s.wait.push(key); }
  else { s.know.push(key); say(s, FEAT[key].icon, `Ready to use: ${FEAT[key].name}.`); }
}

/* ---------- company ---------- */
const spend = (s, c) => { s.cash -= c; s.wk.out += c; };
const deptCost = (s, k) => Math.round(DEPTS[k].base * 4.3 ** lvl(s, k) / 1e3) * 1e3;
const upkeep = s => Object.keys(DEPTS).reduce((t, k) => { for (let i = 0; i < lvl(s, k); i++) t += DEPTS[k].base * 4.3 ** i * 0.0045; return t; }, 0) + Object.keys(s.div).length * divCost(s) * 0.002;
function upDept(s, k) { const c = deptCost(s, k); if (lvl(s, k) >= 9 || s.cash < c) return false; spend(s, c); s.dept[k] = lvl(s, k) + 1; steps(s); return true; }
function openReg(s, id) { const r = REGIONS.find(x => x.id === id); if (s.reg.includes(id) || s.cash < r.cost) return false; spend(s, r.cost); s.reg.push(id); steps(s); return true; }
const softCost = (s, k) => Math.round(SOFTWARE[k].base * 4.5 ** sw(s, k) / 1e3) * 1e3;
function upSoft(s, k) { const c = softCost(s, k); if (sw(s, k) >= 6 || year(s) < SOFTWARE[k].year || s.cash < c) return false; spend(s, c); s.soft[k] = sw(s, k) + 1; return true; }
const users = s => Object.values(s.users).reduce((a, b) => a + b, 0);
const softIncome = s => Object.keys(SOFTWARE).reduce((t, k) => t + users(s) * SOFTWARE[k].money * sw(s, k) / WEEKS, 0);
const yearRev = s => s.hist.slice(-WEEKS).reduce((t, h) => t + h[0], 0), yearGain = s => s.hist.slice(-WEEKS).reduce((t, h) => t + h[1], 0);
const rivalRev = (s, r) => { const y = year(s), i = RIVALS.indexOf(r); return r.share * worldAll(y) * (1 + 0.18 * Math.sin(y * 0.7 + i * 2)) + (y > 2008 ? r.share * 4e11 * clamp((y - 2008) / 25, 0, 1.4) : 0); };
function table(s) { const l = RIVALS.filter(r => !s.bought.includes(r.name)).map(r => ({ name: r.name, icon: r.icon, v: rivalRev(s, r), r })); l.push({ name: s.name, icon: '🚀', v: yearRev(s), you: 1 }); return l.sort((a, b) => b.v - a.v); }
const rank = s => table(s).findIndex(x => x.you) + 1;
const buyCost = (s, r) => rivalRev(s, r) * 1.6;
function acquire(s, name) { const r = RIVALS.find(x => x.name === name), c = buyCost(s, r); if (s.bought.includes(name) || s.cash < c || rivalRev(s, r) > yearRev(s)) return false; spend(s, c); s.bought.push(name); s.aware = Math.min(100, s.aware + 4); s.users.home = (s.users.home || 0) + rivalRev(s, r) / 400; say(s, r.icon, `${name} now belongs to you.`); steps(s); return true; }
const loanMax = s => Math.round(Math.max(15e3, yearRev(s) * 0.35) / 1e3) * 1e3;
function borrow(s) { const v = loanMax(s) - s.loan; if (v <= 0) return false; s.loan += v; s.cash += v; return true; }
function repay(s) { const v = Math.min(s.loan, s.cash); if (v <= 0) return false; s.loan -= v; s.cash -= v; return true; }
const poor = s => s.cash < 9e3 && !s.job && !s.items.some(x => x.stage !== 'end');
function repairs(s) { if (!poor(s)) return false; s.job = 6; return true; }

/* ---------- a week ---------- */
const say = (s, icon, t) => { s.news.unshift([s.week, icon, t]); s.news.length = Math.min(s.news.length, 30); };
function tick(s) {
  const e0 = eraOf(year(s)), o0 = openTypes(s).length; s.week++; const y = year(s); let inc = 0;
  for (const it of s.items) {
    if (it.stage === 'dev' && ++it.done >= it.weeks) { it.stage = 'ready'; it.fresh = 1; say(s, '🔧', `The prototype of ${it.name} is ready.`); }
    else if (it.stage === 'ready') it.bugs = Math.max(0, it.bugs * (0.87 - 0.022 * lvl(s, 'test')) - 0.12);
  }
  const live = s.items.filter(x => x.stage === 'sale'), sales = sellWeek(s, live, y);
  for (const [it, n0] of sales) {
    if (s.week % 4 === 0) it.cost = Math.min(it.cost, unitCost(s, it));   // parts get cheaper
    const n = Math.floor(n0 + Math.random()), r = n * it.price * keep(s), g = r - n * it.cost; it.sold += n; it.last = n; it.rev += r; it.gain += g; inc += r; s.cash += g; s.wk.out += n * it.cost; s.sold += n; const G = TYPES[it.type].group; s.users[G] = (s.users[G] || 0) + n;
    (it.h = it.h || []).push(n); if (it.h.length > 60) it.h.shift();
    if (!s.event && it.bugs > 3 && s.week - it.born < 40 && it.sold > 60 && Math.random() < it.bugs * 0.0011 * (1 - 0.09 * lvl(s, 'care'))) s.event = { id: 'fault', it: it.id };
    if (s.week - it.born > 60 && (n < 1 || y > (TYPES[it.type].end || 9999)) || s.week - it.born > 60 && n < it.sold / (s.week - it.born) * 0.08) { stop(s, it.id); say(s, '📦', `${it.name} is no longer made. You sold ${Math.round(it.sold).toLocaleString('en-US')}.`); }
  }
  for (const p in s.div) if (s.div[p].sell) inc += pay(s, supply(s, p) / WEEKS);
  inc += pay(s, softIncome(s)); if (s.job) { s.cash += 1500; if (--s.job === 0) { s.job = null; say(s, '📻', 'The neighbours have working radios again.'); } }
  const up = upkeep(s) + s.loan * 0.0022; s.cash -= up; s.wk.out += up;
  for (const g in s.users) s.users[g] *= 1 - 0.0052 * (1 - 0.05 * lvl(s, 'care'));
  s.aware = Math.max(15, s.aware - 0.018 * (1 - 0.08 * lvl(s, 'mkt'))); s.rep += (50 - s.rep) * 0.0015;
  for (const x of s.study.slice()) if (--x.left <= 0) { s.study = s.study.filter(z => z !== x); learnt(s, x.key); }
  for (const k of s.wait.slice()) if (learn(s, k)) s.wait = s.wait.filter(z => z !== k);
  if (s.cash < 0) { const v = Math.ceil(-s.cash / 1e3) * 1e3 + 2e3; s.loan += v; s.cash += v; if (!s.warned || s.week - s.warned > 20) { s.warned = s.week; say(s, '🏦', 'The bank is covering your bills. Loans cost about 11% a year.'); } }
  if (s.week % 12 === 0) { const old = s.items.filter(x => x.stage === 'end'); for (const x of old) { delete x.h; delete x.notes; } if (old.length > 60) { const cut = new Set(old.sort((a, b) => a.score * Math.log(a.rev + 9) - b.score * Math.log(b.rev + 9)).slice(0, old.length - 60)); s.items = s.items.filter(x => !cut.has(x)); } }
  s.hist.push([Math.round(inc), Math.round(inc - s.wk.out)]); if (s.hist.length > WEEKS * 6) s.hist.shift(); s.total += inc; s.wk = { out: 0 };
  if (s.week % WEEKS === 0) { s.fashion = int(0, COLORS.length - 1); s.years.push([Math.round(y) - 1, yearRev(s), yearGain(s)]); say(s, '🎨', `Everybody wants ${COLORS[s.fashion][0].toLowerCase()} this year.`); for (const k of TKEYS) s.heat[k] = clamp((s.heat[k] || 1) * rand(0.9, 1.11), 0.75, 1.35); }
  const e1 = eraOf(y); if (e1 !== e0) { s.era = e1; s.newEra = e1; }
  if (openTypes(s).length !== o0) for (const k of TKEYS) { const t = TYPES[k]; if (y >= t.year && y - 1 / WEEKS < t.year && t.year > START) { say(s, t.icon, `The first ${t.name.toLowerCase()}${/s$/.test(t.name) ? ' are' : ' is'} in the shops. You can make ${/s$/.test(t.name) ? 'them' : 'one'} too.`); s.newType = k; } }
  if (!s.event && s.week > 60 && s.week - s.lastEv > 26 && Math.random() < 0.035) roll(s);
  steps(s);
}
const pay = (s, v) => { s.cash += v; return v; };
const progress = (s, k) => ({ launched: s.launched, sold: s.sold, bestq: s.bestq, lab: lvl(s, 'lab'), year: yearRev(s), divs: Object.keys(s.div).length, regions: s.reg.length, chips: s.items.some(x => TYPES[x.type].own && x.stage !== 'dev' && x.stage !== 'ready') ? 1 : 0, rank: rank(s), users: users(s) }[k]);
function steps(s) { while (s.step < STEPS.length) { const x = STEPS[s.step], v = progress(s, x.k); if (x.k === 'rank' ? v > x.at : v < x.at) break; const prize = Math.round(Math.max(2e3, yearRev(s) * 0.03) / 100) * 100; s.cash += prize; s.goal = { t: x.t, prize, last: s.step === STEPS.length - 1 }; s.step++; say(s, '⭐', `Goal reached: ${x.t}.`); } }

/* ---------- surprises ---------- */
const evCost = (s, c) => c ? Math.round(Math.max(1200, yearRev(s) * c) / 100) * 100 : 0;
function roll(s) {
  const y = year(s), live = s.items.filter(x => x.stage === 'sale'), buying = [...new Set(live.flatMap(x => Object.keys(x.parts)))].filter(p => !div(s, p));
  const ok = EVENTS.filter(e => !s.seen.includes(e.id) && (!e.from || y >= e.from) && (e.need !== 'active' || live.length) && (e.need !== 'hit' || live.some(x => x.score > 68)) && (e.need !== 'buying' || buying.length) && (e.need !== 'dev' || busy(s)));
  if (!ok.length) { s.seen = []; return; } const e = pick(ok); s.seen.push(e.id); if (s.seen.length > 7) s.seen.shift(); s.lastEv = s.week;
  const it = e.need === 'hit' ? live.filter(x => x.score > 68)[0] : e.need === 'dev' ? s.items.find(x => x.stage === 'dev') : live.length ? pick(live) : null;
  s.event = { id: e.id, it: it ? it.id : null, p: e.need === 'buying' ? pick(buying) : null, r: pick(RIVALS.filter(r => !s.bought.includes(r.name)).concat(RIVALS[0])).name };
}
function choose(s, i) {
  const ev = s.event, it = s.items.find(x => x.id === ev.it), hurt = 1 - 0.09 * lvl(s, 'care'); let msg = '';
  if (ev.id === 'fault') {
    const c = faultCost(it); s.event = null;
    if (i === 0) { spend(s, c[0]); it.bugs = 0; it.dent = 0; s.rep = clamp(s.rep + 2, 1, 100); msg = 'You took them all back and fixed them. People will remember that you did.'; }
    else if (i === 1) { spend(s, c[1]); it.bugs *= 0.3; it.dent = it.dent * 0.5 + 1; s.rep -= 2 * hurt; msg = 'Most people had it repaired and moved on.'; }
    else { it.dent += 9 * hurt; s.rep -= 7 * hurt; it.bugs *= 0.6; msg = '"You are holding it wrong" is now a joke on late-night television.'; }
    s.rep = clamp(s.rep, 1, 100); return msg;
  }
  const o = EVENTS.find(e => e.id === ev.id).opts[i], c = evCost(s, o.c); if (c && c > s.cash) return null; s.event = null; spend(s, c); if (o.fame) s.aware = Math.min(100, s.aware + o.fame); if (o.rep) s.rep = clamp(s.rep + o.rep, 1, 100); msg = o.say || '';
  const lose = k => { const v = Math.round(Math.max(1500, yearRev(s) * k)); spend(s, v); return '$' + v.toLocaleString('en-US'); };
  switch (o.do) {
    case 'short': s.short = { p: ev.p, to: s.week + 24 }; msg = 'Expect thinner margins for a while.'; break;
    case 'court': if (Math.random() < 0.55) { msg = 'You won. The judge owned one of your devices.'; s.rep = Math.min(100, s.rep + 2); } else msg = `You lost, and it cost ${lose(0.045)}.`; break;
    case 'sue': if (Math.random() < 0.6) { const v = Math.round(Math.max(3e3, yearRev(s) * 0.035)); s.cash += v; msg = `They paid $${v.toLocaleString('en-US')} and stopped.`; } else msg = 'The court said rectangles belong to everyone.'; break;
    case 'order': { const n = Math.max(20, Math.round((it.last || 5) * 14)), g = n * (it.price * keep(s) * 0.8 - it.cost); s.cash += g; it.sold += n; s.sold += n; it.gain += g; msg = `${n.toLocaleString('en-US')} devices sold in one go, ${g > 0 ? 'with a small profit' : 'at a loss'}. A generation will grow up with your name.`; s.aware = Math.min(100, s.aware + 2); break; }
    case 'happy': s.items.filter(x => x.stage === 'dev').forEach(x => x.done += 2); break;
    case 'slow': s.items.filter(x => x.stage === 'dev').forEach(x => x.weeks += 5); msg = 'She left with the good coffee machine. Projects take longer.'; break;
    case 'askfilm': msg = Math.random() < 0.4 ? (s.cash += Math.round(Math.max(2e3, yearRev(s) * 0.01)), 'They paid. You are on the poster too.') : 'They used a wooden box painted grey instead.'; break;
    case 'idea': { const t = topics(s).filter(k => !studying(s, k)); if (t.length && Math.random() < 0.7) { const k = pick(t); s.know.push(k); msg = `It works! You can now use: ${FEAT[k].name}.`; } else msg = 'It was a toaster that tells jokes. The jokes were good.'; break; }
    case 'visit': if (Math.random() < 0.7) { s.rep = Math.min(100, s.rep + 4); s.aware = Math.min(100, s.aware + 3); msg = 'A lovely article. Your mother framed it.'; } else { s.rep -= 3; msg = 'The article was mostly about the smell.'; } break;
    case 'quiet': if (Math.random() < 0.5) msg = 'Nobody noticed. Lucky.'; else { s.rep -= 8 * hurt; msg = 'It came out a month later. People are furious.'; } break;
    case 'leak': it.lead = 1; s.aware = Math.min(100, s.aware + 4); msg = `Everybody is waiting for ${it.name}.`; break;
  }
  s.rep = clamp(s.rep, 1, 100); return msg || 'Back to work.';
}
const faultCost = it => [Math.round(it.rev * 0.16 / 100) * 100, Math.round(it.rev * 0.045 / 100) * 100];

function newState(name, role) {
  const s = { v: 1, name: name || 'Silicon Works', role: role || 'engineer', week: 0, cash: 24e3, loan: 0, aware: role === 'seller' ? 30 : role === 'engineer' ? 20 : 24, rep: 50, items: [], next: 1, div: {}, dept: {}, soft: {}, reg: ['home'], know: [], study: [], auto: {}, wait: [], xp: {}, users: {}, lines: {}, bought: [], heat: {}, fashion: 2, news: [], hist: [], years: [], seen: [], wk: { out: 0 }, era: 0, launched: 0, sold: 0, bestq: 0, total: 0, step: 0, lastEv: 0, lastL: -20, event: null };
  return s;
}
function restore(o) { if (!o || o.v !== 1 || !o.items) return null; const s = { ...newState(o.name, o.role), ...o }; s.items = s.items.filter(x => TYPES[x.type]); return s; }
const api = { year, curve, eraOf, genYear, genName, idx, norm, newest, div, best, makes, choices, options, partCost, divCost, facCost, openDiv, upFac, world, worldAll, partMarket, supply, slots, common, canUse, featsFor, matOk, typical, openTypes, lvl, sw, like, rate, skill, unitCost, keep, devCost, devWeeks, projects, busy, draft, canMake, lineName, begin, campCost, launch, reprice, stop, reach, cover, season, forecast, studies, topic, topics, studying, learn, tooSoon, deptCost, upkeep, upDept, openReg, softCost, upSoft, users, softIncome, yearRev, yearGain, table, rank, rivalRev, buyCost, acquire, loanMax, borrow, repay, poor, repairs, tick, progress, evCost, faultCost, choose, newState, restore, FEAT };
if (typeof module !== 'undefined') module.exports = api; else root.Engine = api;
})(this);
