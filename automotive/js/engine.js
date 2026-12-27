(function (root) {
const D = typeof module !== 'undefined' ? require('./data.js') : root.Data;
const { START, TICKS, TRAITS, TYPES, PARTS, COMB, ELEC, PROD, LAYOUTS, LITRES, FUELS, AIR, TUNES, MOTORS, PACKS, DIALS, LOOK, COLORS, EXTRAS, VERSIONS, PRICES, ADS, DEPTS, REGIONS, PLANTS, RACES, RIVALS, ERAS, HISTORY, STEPS, EVENTS, NAMES } = D;
const rand = (a, b) => a + Math.random() * (b - a), int = (a, b) => Math.floor(rand(a, b + 1)), pick = a => a[Math.floor(Math.random() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ln = Math.log;
const EX = Object.fromEntries(EXTRAS.map(x => [x.id, x])), TKEYS = Object.keys(TYPES), ALL = { ...PARTS, comb: COMB, elec: ELEC, prod: PROD };
const year = s => START + s.t / TICKS;
function curve(p, y) { if (y <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (y <= p[i][0]) { const a = p[i - 1], b = p[i]; return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]); } return p[p.length - 1][1]; }
const PB = y => curve(D.PB, y), index = y => PB(y) / 1400, grow = (y, r = 1.075) => r ** (y - START);
const eraOf = y => { let e = 0; ERAS.forEach((x, i) => { if (y >= x[0]) e = i; }); return e; };
const past = y => HISTORY.filter(h => y >= h.from && y < h.to);

/* ---------- technology ---------- */
const genYear = (k, g) => { const G = ALL[k].gens; return g < G.length ? G[g][0] : G[G.length - 1][0] + (g - G.length + 1) * 11; };
const genName = (k, g) => { const G = ALL[k].gens; return g < G.length ? G[g][1] : `Generation ${g + 1}`; };
function idx(k, y) { if (y < genYear(k, 0)) return 0; let g = 0; while (genYear(k, g + 1) <= y) g++; const a = genYear(k, g), b = genYear(k, g + 1); return g + (y - a) / (b - a); }
const norm = (k, y) => idx(k, y - 5.5), newest = (k, y) => Math.floor(idx(k, y));   // what a normal car has, and the best you can buy
const own = (s, k) => s.tech[k];
const makes = (s, k, g) => own(s, k) !== undefined && g <= own(s, k);
const best = (s, k) => Math.max(newest(k, year(s)), own(s, k) === undefined ? 0 : own(s, k));
const choices = (s, k) => { const b = best(s, k), lo = Math.max(0, Math.min(b, Math.floor(norm(k, year(s))) - 1)); return Array.from({ length: b - lo + 1 }, (_, i) => lo + i); };
const usable = (p, y) => !PARTS[p].from || y >= PARTS[p].from;
const partMul = (s, p, g) => Math.exp((makes(s, p, g) ? 0.3 : 0.4) * (g - norm(p, year(s)))) * (makes(s, p, g) ? 0.68 : 1);
const deskCost = (s, k) => Math.round((k === 'comb' ? 7e3 : k === 'elec' ? 9e3 : 13e3) * grow(year(s)) / 100) * 100;
function openDesk(s, k) { const c = deskCost(s, k); if (own(s, k) !== undefined || s.cash < c) return false; spend(s, c); s.tech[k] = Math.max(0, Math.floor(norm(k, year(s)))); return true; }
const prodGen = s => Math.max(own(s, 'prod') || 0, Math.floor(norm('prod', year(s))));

/* ---------- engines ---------- */
const layOk = (k, y) => y >= LAYOUTS[k].year, litresFor = (lay, y) => LITRES.filter(l => { const c = l / LAYOUTS[lay].cyl; return LAYOUTS[lay].rotary ? l >= 0.8 && l <= 1.4 : c >= 0.14 && c <= (y < 1932 ? 1.3 : 0.84); });
function power(e) {   // what an engine can do
  if (e.fuel === 'electric') return { hp: e.hp, nm: Math.round(e.hp * 1.9), kg: 30 + e.hp * 0.28, smooth: 1, rel: 86, thirst: 0, cyl: 0, cost: 0.03 + e.hp ** 0.75 * 0.0016 * 2.72 ** (-0.1 * Math.max(0, e.g - 3)) };
  const L = LAYOUTS[e.lay], f = FUELS[e.fuel], a = AIR[e.air], t = TUNES[e.tune], gy = genYear('comb', e.g), per = e.l / L.cyl;
  const hp = e.l * curve(D.SPEC, gy) * f.hp * a.hp * t.hp * (0.45 / per) ** 0.13 * (L.rotary ? 2 : 1), nm = hp * (e.fuel === 'diesel' ? 2.15 : L.rotary ? 1.05 : 1.28) * (e.fuel === 'hybrid' ? 1.15 : 1);
  return { hp, nm, kg: (38 + e.l * curve([[1900, 78], [1950, 58], [1990, 42], [2030, 34]], gy) + L.cyl * 5) * f.kg * (a.year ? 1.06 : 1), smooth: L.smooth - (e.fuel === 'diesel' ? 0.12 : 0) + (e.fuel === 'hybrid' ? 0.1 : 0), cyl: L.cyl, thirst: curve(D.THIRST, gy) * f.thirst * a.thirst * t.thirst * (L.rotary ? 1.35 : 1),
    rel: 72 + f.rel + a.rel + t.rel - (L.cyl - 4) * 0.8 - (L.rotary ? 14 : 0), cost: (0.045 + e.l * 0.016 + L.cyl * 0.0065) * f.cost * a.cost * (1 + e.tune * 0.05) };
}
const engName = e => e.fuel === 'electric' ? `${e.hp} hp electric` : `${e.l.toFixed(1)} ${LAYOUTS[e.lay].name.toLowerCase().replace(/^v|^w/, c => c.toUpperCase())}${e.air !== 'none' ? ' ' + AIR[e.air].name.toLowerCase() : ''}${e.fuel !== 'petrol' ? ' ' + FUELS[e.fuel].name.toLowerCase() : ''}`;
function supply(s) {   // engines other companies will sell you
  const y = year(s), g = Math.floor(norm('comb', y)), out = [], h = curve(D.HP, y);
  for (const k of [0.5, 0.85, 1.25, 1.9, 2.9]) {
    const want = h * k / curve(D.SPEC, genYear('comb', g)), lay = k < 0.6 && y < 1950 ? 'i2' : k < 1.5 ? 'i4' : k < 2.2 ? (y > 1980 ? 'v6' : 'i6') : layOk('v8', y) ? 'v8' : 'i6', ls = litresFor(lay, y);
    out.push({ buy: 1, lay, l: ls.reduce((a, b) => Math.abs(b - want) < Math.abs(a - want) ? b : a), fuel: 'petrol', air: 'none', tune: 1, g });
  }
  if (y >= 1960) out.push({ buy: 1, lay: 'i4', l: 2, fuel: 'diesel', air: y > 1985 ? 'turbo' : 'none', tune: 1, g });
  if (y < 1922 || y >= 2010) { const eg = Math.floor(norm('elec', y)); for (const k of y < 1922 ? [0.7] : [0.8, 1.7]) out.push({ buy: 1, fuel: 'electric', hp: MOTORS.filter(m => m <= ELEC.maxhp[Math.min(eg, 10)]).reduce((a, b) => Math.abs(b - h * k) < Math.abs(a - h * k) ? b : a), g: eg }); }
  const seen = new Set(); return out.filter(e => { const n = engName(e); return seen.has(n) ? false : seen.add(n); });
}
const engines = s => [...s.engines.filter(e => e.stage === 'ok'), ...supply(s)];
const engDevCost = (s, e) => Math.round(Math.max(2.1e3 * grow(year(s), 1.068), yearRev(s) * 0.0012) * (e.fuel === 'electric' ? 1.3 + e.hp / 400 : (0.6 + 0.12 * LAYOUTS[e.lay].cyl) * FUELS[e.fuel].cost * AIR[e.air].cost) / 100) * 100;
const engWeeks = (s, e) => Math.max(5, Math.round((e.fuel === 'electric' ? 16 : 11 + LAYOUTS[e.lay].cyl * 0.9) / (1 + 0.11 * lvl(s, 'dev'))));
function newEngine(s, e, name) {
  const c = engDevCost(s, e), k = e.fuel === 'electric' ? 'elec' : 'comb'; if (own(s, k) === undefined || s.engines.some(x => x.stage === 'dev') || s.cash < c) return null; spend(s, c);
  const x = { ...e, buy: 0, id: s.next++, name: (name || 'Engine ' + (s.engines.length + 1)).slice(0, 18), stage: 'dev', done: 0, weeks: engWeeks(s, e), born: s.t }; s.engines.push(x); return x;
}
const wild = s => 0.03 + 0.03 * Math.max(0, ({ engineer: 1 })[s.role] || 0);

/* ---------- the car ---------- */
const slots = y => clamp(2 + Math.floor((y - START) / 13), 2, 9), common = (x, y) => y >= x.year + 6;
const fitsOn = (x, k) => !x.on || x.on.includes(k);
const canUse = (s, x) => s.know.includes(x.id) || common(x, year(s));
const extrasFor = (s, k, e) => { const y = year(s); return EXTRAS.filter(x => fitsOn(x, k) && canUse(s, x) && y < x.year + 34 && !(x.id === 'fast' && e && e.fuel !== 'electric') && !(x.id === 'cat' && e && e.fuel === 'electric') && !(x.id === 'fins' && y > 1968)); };
const optOk = (d, i, y) => !d.year || y >= d.year[i];
const openTypes = s => { const y = year(s); return TKEYS.filter(k => y >= TYPES[k].year && !(TYPES[k].end && y > TYPES[k].end)); };
const typical = (k, y) => PB(y) * TYPES[k].m;
const lvl = (s, k) => s.dept[k] || 0;
const electricMood = y => curve([[1900, 0], [1912, -4], [1920, -22], [2006, -20], [2014, -9], [2020, -2], [2026, 3], [2034, 8], [2048, 13]], y);
const rangeWish = y => curve([[1900, 40], [1920, 90], [2008, 130], [2015, 230], [2022, 370], [2032, 480], [2050, 600]], y);
function measure(s, d, y = year(s)) {   // the real numbers: weight, power, speed, thirst
  const T = TYPES[d.type], P = power(d.eng), W = curve(D.WEIGHT, y), dl = p => clamp(d.parts[p] - norm(p, y), -3, 3), ev = d.eng.fuel === 'electric';
  const shell = 1000 * T.kg * W * [0.89, 1, 1.12][d.size] * (1 - 0.022 * dl('chassis')) * [0.96, 1, 1.07][d.trim] * (d.drive === 2 ? 1.05 : 1); let kwh = 0, batt = 0;
  if (ev) { batt = 1000 * T.kg * W * 0.24 * PACKS[d.pack].k; kwh = batt / 100 * ELEC.dense[Math.min(d.eng.g, 10)]; }
  const kg = shell + P.kg + batt + d.extras.length * 4, drag = T.area * [0.95, 1, 1.05][d.size] * curve([[1900, 1.05], [1935, 0.82], [1960, 0.66], [1985, 0.5], [2005, 0.4], [2030, 0.33]], y) * (1 - 0.04 * dl('body')) * (d.feel === 3 ? 1.08 : 1);
  const grip = [1.02, 1.04, 0.9, 0.95][d.drive], t100 = 1.55 * (kg / P.hp) ** 0.82 * grip * (d.box && y < 1995 ? 1.1 : 1), v0 = 34 * (P.hp / drag) ** (1 / 3), top = Math.min(ev ? 260 + d.eng.g * 5 : 999, (v0 > 150 ? 150 + (v0 - 150) * 0.78 : v0) * (ev ? 0.88 : 1));
  const cons = ev ? (kg * 0.0072 + P.hp * 0.006) * curve([[1900, 1.7], [2008, 1.2], [2020, 1], [2040, 0.82]], y) * (0.75 + drag * 0.6) : (kg * 0.0042 + P.hp * 0.022 + d.eng.l * 0.95) * P.thirst * (0.86 + drag * 0.3) * (d.drive === 2 ? 1.07 : 1) * (d.box && y < 2000 ? 1.07 : 1);
  return { ...P, kg, top, t100: top > 104 ? t100 : null, t50: 0.42 * t100 * (top > 104 ? 1 : 1.25), cons, ev, kwh, range: ev ? kwh / cons * 100 * 0.92 : null, drag, pw: P.hp / kg };
}
const refCache = {};
function usualCar(k, y) {   // an ordinary car of this kind and year, to compare with
  const key = k + Math.floor(y * 2); if (refCache[key]) return refCache[key];
  const T = TYPES[k], hp = curve(D.HP, y) * T.hp, l = hp / curve(D.SPEC, y - 5), kg = 1000 * T.kg * curve(D.WEIGHT, y) + 60 + l * 50, drag = T.area * curve([[1900, 1.05], [1935, 0.82], [1960, 0.66], [1985, 0.5], [2005, 0.4], [2030, 0.33]], y);
  return refCache[key] = { hp, kg, pw: hp / kg, nm: hp * 1.28, cons: (kg * 0.0042 + hp * 0.022 + l * 0.95) * curve(D.THIRST, y - 5) * (0.86 + drag * 0.3), n: T.n };
}
const skill = (s, k) => 1 - Math.exp(-((s.xp[k] || 0) + 0.12 * TKEYS.reduce((t, x) => t + (x !== k ? s.xp[x] || 0 : 0), 0)) / 1.8);
function weights(k, y) { const w = { ...TYPES[k].w }; for (const h of past(y)) for (const t in h.w || {}) w[t] = (w[t] || 0) + h.w[t]; if (y > 1968) w.sa = (w.sa || 0) + 1; return w; }
function rate(s, d, y = year(s)) {
  const m = measure(s, d, y), R = usualCar(d.type, y), T = TYPES[d.type], dl = p => usable(p, y) ? clamp((d.parts[p] === undefined ? norm(p, y) - 1.5 : d.parts[p]) - norm(p, y), -2.6, 2.6) : 0, x = {}, notes = [];
  for (const id of d.extras) for (const t in EX[id].t) x[t] = (x[t] || 0) + EX[id].t[t] * 0.8;
  const thirst = m.ev ? m.cons * 0.15 : m.cons, sm = d.type === 'limo' || d.type === 'supercar' ? 0.92 : T.n > 4 ? 0.8 : 0.58;
  const v = {
    sp: 50 + 34 * ln(m.pw / R.pw) + (m.ev ? 7 : 0), ha: 50 + 7 * dl('ride') + 6 * dl('chassis') + 3 * dl('gear') + [-8, 1, 10, -9][d.feel] + [2, -2, 5, 10][d.drive] - 16 * ln(m.kg / R.kg) + (d.eng.lay && LAYOUTS[d.eng.lay].low ? 5 : 0) + [3, 0, -4][d.size],
    co: 50 + 8 * dl('cabin') + 6 * dl('ride') + 3 * dl('gear') + [9, 1, -9, -4][d.feel] + [-9, 0, 11][d.trim] + (m.smooth - sm) * 24 + [-5, 0, 5][d.size] + (d.box ? 5 : 0), ec: 50 + 44 * ln(R.cons / thirst), re: 50 + (m.rel - 72) * 1.1 + 4 * dl('gear') + 3 * dl('tech') + 1.5 * lvl(s, 'quality') + 3 * (prodGen(s) - norm('prod', y)) + (d.box && y < 1970 ? -4 : 0) - Math.max(0, d.extras.length - 5) + (s.role === 'engineer' ? 6 : 0),
    sa: 50 + 13 * dl('safety') + 5 * dl('ride') + 4 * dl('chassis') + 14 * ln(m.kg / R.kg), ro: 50 + [-13, 0, 13][d.size] + [0, 5, -2, -14][d.drive], st: 50 + 9 * dl('body') + 1.8 * lvl(s, 'design') * 1.4 + (s.role === 'stylist' ? 12 : s.role === 'engineer' ? -4 : 0) + [-4, 0, 6][d.trim] + (d.color === s.fashion ? 6 : 0) + lookFit(d, y),
    ut: 50 + [0, -3, 14, -20][d.drive] + [0, 0, -5, 11][d.feel] + 13 * ln(m.nm / R.nm) + [-8, 0, 7][d.size], pr: 38 + (s.prestige - 30) * 0.55 + (m.cyl ? (m.cyl - R.n) * 3 : y > 2012 ? 5 : -10) + [-8, 0, 11][d.trim] - (d.eng.buy ? 5 : 0)
  };
  let missing = 0; for (const t in v) { v[t] = clamp(v[t] + (x[t] || 0), 2, 98); }
  for (const e of EXTRAS) if (y > e.year + 5 && y < e.year + 24 && fitsOn(e, d.type) && !['fins', 'fast', 'tape', 'cd', 'clock', 'carbon', 'spoiler', 'rails', 'sevens', 'trunk', 'solar', 'color'].includes(e.id) && !d.extras.includes(e.id)) missing += 0.8;
  const w = weights(d.type, y); let sum = 0, tot = 0, low = null; for (const t in w) { sum += v[t] * w[t]; tot += w[t]; if (w[t] >= 2 && (!low || v[t] < v[low])) low = t; }
  let q = sum / tot; q -= 0.2 * Math.max(0, q - v[low]); let wow = 0; for (const id of d.extras) { const e = EX[id]; wow += e.wow * (y < e.year - 1 ? 0.75 : y < e.year + 5 ? 0.32 : 0.08); }
  const xp = skill(s, d.type); q += Math.min(18, wow) - Math.min(missing, 5) - 7 + 10 * xp;
  if (m.ev) { q += electricMood(y); const need = rangeWish(y); if (m.range < need) q -= Math.min(14, 16 * ln(need / m.range)); }
  else if (y > 2027 && d.eng.fuel !== 'hybrid') q -= Math.min(12, (y - 2027) * 0.8);
  if (v[low] < 40) notes.push([{ sp: 'Too slow', ha: 'Wallows around corners', co: 'Uncomfortable', ec: 'Drinks like a camel', re: 'Likely to break down', sa: 'Feels unsafe', ro: 'Cramped', st: 'Plain to look at', ut: 'Not practical enough', pr: 'Not special enough' }[low], -1]);
  if (m.ev && m.range < rangeWish(y) * 0.85) notes.push([`Only ${Math.round(m.range)} km on a charge`, -1]);
  for (const t in w) if (w[t] >= 2 && v[t] > 68) notes.unshift([{ sp: 'Wonderfully fast', ha: 'A joy in the bends', co: 'As comfortable as an armchair', ec: 'Sips fuel', re: 'Runs forever', sa: 'Safer than the rest', ro: 'Room for everything', st: 'Beautiful', ut: 'Does any job', pr: 'People turn their heads' }[t], 1]);
  if (missing > 2.5) notes.push(['Lacks things others have', -1]); for (const id of d.extras) if (y < EX[id].year - 1) notes.push([`${EX[id].name}: nobody else has it`, 1]); if (xp < 0.2) notes.push(['The first of its kind from this maker', -1]);
  return { q: clamp(q, 1, 100), v, w, m, notes, low };
}
const lookFit = (d, y) => (d.face === (['sports', 'supercar', 'suv', 'coupe', 'offroad'].includes(d.type) ? 2 : ['limo', 'saloon', 'tourer', 'estate', 'cabrio', 'pickup'].includes(d.type) ? 1 : 0) ? 3 : 0) + (d.rims === (['sports', 'supercar', 'coupe'].includes(d.type) ? 2 : ['limo', 'cabrio'].includes(d.type) ? 1 : -1) ? 3 : 0) + (d.deco === 1 ? curve([[1926, 3], [1956, 8], [1970, 2], [1980, -3], [2045, -3]], y) : d.deco === 2 ? curve([[1927, 4], [1957, 7], [1970, -3], [2005, -2], [2022, 4]], y) : d.deco === 3 ? (['sports', 'supercar', 'coupe', 'hatch'].includes(d.type) ? 4 : -7) : 0);
function unitCost(s, d) {
  const y = year(s), B = typical(d.type, y), P = power(d.eng); let c = 0.115;
  for (const p in PARTS) if (usable(p, y)) c += PARTS[p].share * partMul(s, p, d.parts[p] === undefined ? 0 : d.parts[p]) * 0.8;
  c += 0.15 * 0.93 ** (prodGen(s) - norm('prod', y)) * (0.8 + 0.25 / (1 + bigness(s))) * (s.role === 'maker' ? 0.88 : 1) * (s.role === 'stylist' ? 1.12 : 1);
  c *= [0.92, 1, 1.09][d.size] * [0.9, 1, 1.2][d.trim] * (d.drive === 2 ? 1.07 : d.drive === 3 ? 1.1 : 1) * (d.box ? 1.03 : 1); for (const id of d.extras) c += EX[id].cost * (common(EX[id], y) ? 0.45 : 1) * 0.75;
  let e = P.cost * (d.eng.buy ? 1.55 : 1) * PB(y); if (d.eng.fuel === 'electric') { const m = measure(s, d, y); e += m.kwh * ELEC.price[Math.min(d.eng.g, 10)] * (d.eng.buy ? 1.3 : 1) * PB(y); }
  return B * c + e;
}
const keep = s => 0.8 + 0.006 * lvl(s, 'sales');
const loadOf = d => TYPES[d.type].load * [0.93, 1, 1.08][d.size];
const world = (k, y) => { const t = TYPES[k]; return y < t.year || (t.end && y > t.end + 1) ? 0 : curve(t.units, y) * 1e6 * typical(k, y) * past(y).reduce((a, h) => a * h.sell, 1); };
const worldAll = y => TKEYS.reduce((a, k) => a + world(k, y), 0);
const devCost = (s, d) => { const y = year(s), v = curve(TYPES[d.type].units, y) * 1e6 * typical(d.type, y); return Math.round((3.6e3 * grow(y, 1.045) * Math.max(0.25, v / 6e7) ** 0.38 + 0.005 * yearRev(s)) * (0.8 + 0.2 * TYPES[d.type].load) * (1 + 0.05 * d.extras.length) * (d.from ? 0.7 : 1) / 100) * 100; };
const devWeeks = (s, d) => Math.max(4, Math.round((13 + 6 * TYPES[d.type].load ** 0.6 + (year(s) - START) * 0.1) * (d.from ? 0.72 : 1) / (1 + 0.11 * lvl(s, 'dev'))));
const projects = s => 1 + Math.floor((lvl(s, 'dev') + 1) / 3), busy = s => s.cars.filter(x => x.stage === 'dev').length;
const worth = (x, y) => x.wow * (y < x.year - 1 ? 0.75 : y < x.year + 5 ? 0.32 : 0.08) + (y > x.year + 5 && y < x.year + 24 ? 1.2 : 0) + Object.values(x.t).reduce((a, b) => a + b, 0) * 0.08;
function draft(s, k, from) {
  const y = year(s), T = TYPES[k], list = engines(s), want = curve(D.HP, y) * T.hp, sc = e => { const p = power(e); return Math.abs(ln(p.hp / want)) + (e.buy ? 0.12 : 0) + (e.fuel === 'electric' ? -electricMood(y) * 0.05 + 0.1 : e.fuel === 'diesel' && !T.w.ut ? 0.15 : 0) + (y > 2030 && e.fuel === 'petrol' ? 0.3 : 0) - (e.buy ? 0 : 0.03 * (e.g - norm(e.fuel === 'electric' ? 'elec' : 'comb', y))); };
  const d = { type: k, eng: { ...list.reduce((a, b) => sc(b) < sc(a) ? b : a) }, pack: 1, size: 1, drive: T.w.ut >= 6 && y >= 1944 ? 2 : k === 'supercar' ? 3 : y > 1975 && T.hp < 1.2 ? 1 : 0, feel: k === 'sports' || k === 'supercar' ? 2 : k === 'limo' ? 0 : (k === 'offroad' || k === 'suv') ? 3 : 1, box: k === 'limo' && y >= 1945 || y > 2012 ? 1 : 0, trim: k === 'limo' || k === 'supercar' ? 2 : 1, face: 0, rims: 0, deco: 0, color: 0, parts: {}, extras: [], from: null, line: null };
  if (from) { for (const f of ['pack', 'size', 'drive', 'feel', 'box', 'trim', 'face', 'rims', 'deco', 'color']) d[f] = from[f]; d.from = from.id; d.line = from.line; } else { d.face = lookFit({ ...d, face: 2 }, y) > lookFit({ ...d, face: 0 }, y) ? 2 : lookFit({ ...d, face: 1 }, y) > lookFit({ ...d, face: 0 }, y) ? 1 : 0; d.rims = ['sports', 'supercar', 'coupe'].includes(k) ? 2 : ['limo', 'cabrio'].includes(k) ? 1 : 0; d.color = k === 'sports' || k === 'supercar' ? 2 : int(0, COLORS.length - 1); }
  for (const p in PARTS) if (usable(p, y)) { const c = choices(s, p); let g = Math.round(norm(p, y)); if (own(s, p) !== undefined) g = Math.max(g, Math.min(own(s, p), g + 1)); d.parts[p] = clamp(g, c[0], c[c.length - 1]); }
  d.extras = extrasFor(s, k, d.eng).sort((a, b) => worth(b, y) - worth(a, y)).slice(0, slots(y)).map(x => x.id); return d;
}
const lineName = s => { const u = new Set(s.cars.map(x => x.line)), f = NAMES.filter(n => !u.has(n)); return f.length ? pick(f) : pick(NAMES) + ' ' + pick(['GT', 'S', 'Grand', 'Nova', 'II']); };
function fillParts(s, d) { const y = year(s); for (const p in PARTS) if (usable(p, y) && d.parts[p] === undefined) d.parts[p] = choices(s, p).reduce((a, b) => Math.abs(b - norm(p, y)) < Math.abs(a - norm(p, y)) ? b : a); return d; }
function begin(s, d, line) { fillParts(s, d);
  const c = devCost(s, d); if (busy(s) >= projects(s) || s.cash < c) return null; spend(s, c);
  const y = year(s), ln2 = (line || d.line || lineName(s)).slice(0, 18), n = 1 + (s.lines[ln2] || 0); s.lines[ln2] = n;
  const ahead = Object.keys(d.parts).reduce((a, p) => a + Math.max(0, d.parts[p] - norm(p, y) - 0.7), 0) + d.extras.filter(id => y < EX[id].year - 1).length;
  const it = { id: s.next++, line: ln2, name: n > 1 ? `${ln2} ${['', '', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][n] || n}` : ln2, type: d.type, eng: { ...d.eng }, parts: { ...d.parts }, extras: d.extras.slice(), stage: 'dev', done: 0, weeks: devWeeks(s, d), spent: c, bugs: Math.round(8 + ahead * 5 + rand(0, 7)), sold: 0, rev: 0, gain: 0, wait: 0, vers: [], lifts: 0 };
  for (const f of ['pack', 'size', 'drive', 'feel', 'box', 'trim', 'face', 'rims', 'deco', 'color']) it[f] = d[f]; s.cars.push(it); return it;
}
const tidy = v => v < 1000 ? Math.round(v / 5) * 5 : v < 10000 ? Math.round(v / 50) * 50 : Math.round(v / 500) * 500;
const adCost = (s, it, i) => Math.round(devCost(s, { ...it, from: null }) * ADS[i].cost / 100) * 100;
function launch(s, id, pf, ad) {
  const it = s.cars.find(x => x.id === id && x.stage === 'ready'), c = it && adCost(s, it, ad); if (!it || s.cash < c) return null; spend(s, c); it.spent += c; const y = year(s), r = rate(s, it);
  it.stage = 'sale'; it.price = tidy(typical(it.type, y) * PRICES[pf].f); it.born = it.fresh = s.t; it.cost = unitCost(s, it); it.score = Math.round(clamp(r.q - it.bugs * 0.5 + rand(-4, 4), 4, 99)); it.dent = it.bugs * 0.25 + rand(-2, 2); it.notes = r.notes.slice(0, 5); if (it.bugs > 11) it.notes.push(['Things fall off', -1]);
  const prev = s.cars.filter(x => x.line === it.line && x !== it && x.score); it.hype = ADS[ad].hype * (it.score / 56) ** 1.1 * (prev.length ? 1 + (prev[prev.length - 1].score - 45) / 120 : 1); s.xp[it.type] = (s.xp[it.type] || 0) + 1;
  s.aware = clamp(s.aware + it.hype * FAME * (1 - s.aware / 104) * Math.min(1, (s.t - s.lastL) / 18), 0, 100); s.rep = clamp(s.rep + (it.score - s.rep) * 0.16, 1, 100); const m = TYPES[it.type].m; if (m > 1.7) s.prestige = clamp(s.prestige + (it.score - 55) * 0.05 * m ** 0.7, 0, 100);
  s.maxhp = Math.max(s.maxhp, r.m.hp); s.lastL = s.t; s.launched++; s.bestq = Math.max(s.bestq, it.score); say(s, TYPES[it.type].icon, `The ${it.name} is in the showrooms. Testers give it ${it.score} of 100.`); steps(s); return it;
}
const reprice = (s, id, f) => { const it = s.cars.find(x => x.id === id && x.stage === 'sale'); if (it) it.price = Math.max(5, tidy(it.price * f)); };
const stop = (s, id) => { const it = s.cars.find(x => x.id === id); if (it) { it.stage = 'end'; it.end = s.t; } };
const liftCost = (s, it) => Math.round(devCost(s, { ...it, from: null }) * 0.3 / 100) * 100;
function facelift(s, id) { const it = s.cars.find(x => x.id === id && x.stage === 'sale'), c = it && liftCost(s, it); if (!it || it.lift || it.lifts > 1 || s.cash < c) return false; spend(s, c); it.spent += c; it.lift = 7; return true; }
function lifted(s, it) {
  const y = year(s); for (const p in PARTS) if (usable(p, y)) { const c = choices(s, p); it.parts[p] = clamp(Math.max(it.parts[p] === undefined ? 0 : it.parts[p], Math.round(norm(p, y))), 0, c[c.length - 1]); }
  const ex = extrasFor(s, it.type, it.eng).sort((a, b) => worth(b, y) - worth(a, y)).slice(0, slots(y)).map(x => x.id); it.extras = ex; const e = engines(s).filter(x => x.id && x.name === it.eng.name && x.g > it.eng.g)[0]; if (e) it.eng = { ...e };
  it.lifts++; it.fresh = s.t - 24; it.hype = 0.6; it.cost = unitCost(s, it); it.score = Math.round(clamp(rate(s, it).q - it.dent, 4, 99)); say(s, '💄', `The ${it.name} has a new face.`);
}
const versionsFor = it => VERSIONS.filter(v => v.on.split(' ').includes(it.type) && !it.vers.includes(v.id)), verCost = (s, it, v) => Math.round(devCost(s, { ...it, from: null }) * v.cost / 100) * 100;
function addVersion(s, id, vid) { const it = s.cars.find(x => x.id === id), v = VERSIONS.find(x => x.id === vid), c = verCost(s, it, v); if (it.vers.includes(vid) || it.vers.length > 2 || s.cash < c) return false; spend(s, c); it.spent += c; it.vers.push(vid); s.prestige = clamp(s.prestige + v.prestige, 0, 100); return true; }

/* ---------- factories ---------- */
const perPlant = (s, l) => PLANTS[l].cap * (1 + 0.016 * (year(s) - START)) * (1 + 0.1 * (prodGen(s) - norm('prod', year(s)))) * (s.role === 'maker' ? 1.2 : 1);
const capacity = s => s.plants.reduce((a, l) => a + perPlant(s, l), 0), bigness = s => s.plants.length ? s.plants.reduce((a, l) => a + l * PLANTS[l].cap, 0) / s.plants.reduce((a, l) => a + PLANTS[l].cap, 0) : 0;
const plantCost = (s, l) => Math.round((PLANTS[l].cost || 2e3) * index(year(s)) ** 0.85 / 100) * 100;
const topPlant = s => Math.max(...s.plants);
const full = s => s.plants.length >= 10;   // a new factory then replaces the smallest
function build(s, l) { const c = plantCost(s, l); if (l > topPlant(s) + 1 || s.cash < c || (full(s) && l <= s.plants[s.plants.length - 1])) return false; spend(s, c); if (full(s)) s.plants.pop(); s.plants.push(l); s.plants.sort((a, b) => b - a); steps(s); return true; }
function closePlant(s, i) { if (s.plants.length < 2) return false; s.cash += plantCost(s, s.plants[i]) * 0.25; s.plants.splice(i, 1); return true; }

/* ---------- selling ---------- */
const FAME = 0.46, LOCAL = 2.6, SEG = [{ size: 0.4, q: 0.6, p: 3.6, at: 0.86 }, { size: 0.44, q: 0.95, p: 2.5, at: 1 }, { size: 0.16, q: 1.45, p: 1.1, at: 1.22 }];
const cover = s => REGIONS.reduce((t, r) => t + (s.reg.includes(r.id) ? r.part : 0), 0), reach = s => cover(s) * 0.95 * 10 ** ((s.aware / 100 - 1) * 3.5);
const season = t => 1 + 0.18 * Math.sin((t % TICKS) / TICKS * 2 * Math.PI);
function pullOf(s, it, y) { const q = rate(s, it, y).q - (it.dent || 0), f = it.price / typical(it.type, y), edge = 2.4 * Math.tanh((q - 56) / 25), lux = TYPES[it.type].m > 1.7 ? (s.prestige - 35) / 32 : (s.prestige - 35) / 90; return SEG.map(g => Math.exp(g.q * edge - g.p * Math.max(-0.3, f - g.at) + (s.rep - 50) / 45 + lux)); }
const rivalsIn = (s, k) => 9 * (1 + 3 * reach(s)) * (s.heat[k] || 1) * (1 - 0.05 * s.bought.length);
function demand(s, list, y) {
  const out = new Map(), by = {}, sell = past(y).reduce((a, h) => a * h.sell, 1); for (const it of list) (by[it.type] = by[it.type] || []).push(it);
  for (const k in by) {
    const L = by[k], pulls = L.map(it => pullOf(s, it, y)), R = rivalsIn(s, k), units = (y > (TYPES[k].end || 9999) ? 0 : curve(TYPES[k].units, y)) * 1e6 / TICKS * season(s.t) * sell, rc = Math.min(0.92, reach(s));
    const found = L.map((it, i) => { const w = s.t - it.born, a = s.t - it.fresh, age = (1 + 0.8 * it.hype * Math.exp(-w / 8)) * Math.exp(-Math.max(0, a - 72) / 62) * (1 + it.vers.reduce((t, v) => t + VERSIONS.find(z => z.id === v).gain, 0)); let n = 0; SEG.forEach((g, j) => { n += g.size * pulls[i][j] / (R + pulls.reduce((t, p) => t + p[j], 0)); }); return n * units * rc * age; });
    const full = Math.min(1, 0.7 * units * rc / Math.max(1e-9, found.reduce((a, b) => a + b, 0)));
    L.forEach((it, i) => out.set(it, found[i] * full + clamp((it.score - 18) / 35, 0, 1.8) * LOCAL * (s.aware / 20) / TYPES[k].m ** 0.9 * Math.exp(-Math.max(0, s.t - it.fresh - 24) / 60) * (y > (TYPES[k].end || 9999) ? 0.2 : 1) * Math.max(0.35, sell) / (L.length + list.length * 0.25)));
  }
  return out;
}
function forecast(s, d, pf) {
  const y = year(s), it = { vers: [], ...d, price: tidy(typical(d.type, y) * PRICES[pf].f), score: rate(s, d).q, hype: 0.8, born: s.t, fresh: s.t, dent: 2 }, o = s.cars.filter(x => x.stage === 'sale' && x.type === d.type && x.id !== d.from), t0 = s.t; let n = 0;
  for (const w of [2, 8, 14, 20]) { s.t = t0 + w; n += demand(s, [it, ...o], y + w / TICKS).get(it) / season(s.t); } s.t = t0; return { units: n * 6, price: it.price, each: it.price * keep(s) - unitCost(s, d) };
}

/* ---------- research ---------- */
const studies = s => lvl(s, 'lab') ? 1 + Math.floor(lvl(s, 'lab') / 3) : 0, labSpeed = s => (1 + 0.18 * (lvl(s, 'lab') - 1)) * (s.role === 'racer' ? 0.8 : 1) * (1 + 0.08 * Object.values(s.race).filter(Boolean).length);
const tooSoon = (s, k) => own(s, k) + 1 > newest(k, year(s)) + 1;
function topic(s, key) { const y = year(s), T = ALL[key], g = T ? own(s, key) + 1 : null, ty = T ? genYear(key, g) : EX[key].year - 4, ahead = ty - y; return { key, g, ahead, weeks: Math.max(3, Math.round((T ? 22 : 14) * (ahead > 0 ? 1 + ahead * 0.16 : Math.max(0.4, 1 + ahead * 0.035)) / labSpeed(s))), cost: Math.round(Math.max((T ? 2.6e3 : 1.5e3) * grow(Math.min(ty, y + 9), 1.072), yearRev(s) * (T ? 0.0015 : 0.0008)) / 100) * 100 }; }
const topics = s => { const y = year(s); return EXTRAS.filter(x => !s.know.includes(x.id) && !common(x, y) && y >= x.year - 13 && (!x.on || x.on.some(k => TYPES[k].year <= y + 2))).map(x => x.id); };
const studying = (s, k) => s.study.some(x => x.key === k);
function learn(s, key) { if (s.study.length >= studies(s) || studying(s, key) || (ALL[key] && (own(s, key) === undefined || tooSoon(s, key)))) return false; const t = topic(s, key); if (s.cash < t.cost) return false; spend(s, t.cost); s.study.push({ key, left: t.weeks, all: t.weeks }); return true; }
function learnt(s, k) { if (ALL[k]) { s.tech[k]++; say(s, ALL[k].icon, `${ALL[k].name}: you can now make "${genName(k, s.tech[k])}"${genYear(k, s.tech[k]) > year(s) ? ', before anyone else' : ''}.`); if (s.auto[k]) s.queue.push(k); } else { s.know.push(k); say(s, EX[k].icon, `Ready to use: ${EX[k].name}.`); } }

/* ---------- racing ---------- */
const raceCost = (s, k, l) => Math.round(Math.max(RACES[k].cost * grow(year(s), 1.06), yearRev(s) * 0.0005) * [0, 1, 3, 8][l] / 100) * 100;
function strength(s, k) { const y = year(s), w = RACES[k].w, ed = Math.max(-1.5, ...s.engines.filter(e => e.stage === 'ok' && e.fuel !== 'electric').map(e => e.g - norm('comb', y))), d = p => (own(s, p) === undefined ? 0 : own(s, p) - norm(p, y)); return 34 + (w.engine || 0) * 2.4 * ed + (w.chassis || 0) * 1.6 * (d('chassis') + d('ride')) + (w.rel || 0) * (1.1 * lvl(s, 'quality') - 1) + (w.elec || 0) * 3 * (own(s, 'elec') === undefined ? -1 : own(s, 'elec') - norm('elec', y)) + s.race[k] * 8 + (s.role === 'racer' ? 8 : 0); }
function runRaces(s) {
  const y = Math.floor(year(s)) - 1; s.results = [];
  for (const k in RACES) if (s.race[k]) {
    const mine = strength(s, k) + rand(-1, 1) * RACES[k].w.luck * 5, field = RIVALS.filter(r => curve(r.s, y) > 0).map((r, i) => ({ n: r.name, v: 53 + rand(-14, 14) + (i % 3 === (y % 3) ? 15 : 0) + 8 * Math.min(5, (s.streak || {})[k] || 0) })); field.push({ n: s.name, v: mine, you: 1 }); field.sort((a, b) => b.v - a.v); s.streak = s.streak || {}; s.streak[k] = field[0].you ? (s.streak[k] || 0) + 1 : Math.floor((s.streak[k] || 0) / 2);
    const pos = field.findIndex(x => x.you) + 1, g = [0, 1, 0.65, 0.45, 0.25, 0.15][pos] || 0.05; s.aware = Math.min(100, s.aware + RACES[k].fame * 0.22 * g * (1 - s.aware / 104)); s.prestige = clamp(s.prestige + 2.6 * g * (1 - s.prestige / 130), 0, 100); if (pos === 1) { s.wins++; s.trophies.push([y, k]); }
    s.results.push({ k, pos, top: field.slice(0, 3).map(x => x.n) }); say(s, RACES[k].icon, `${RACES[k].name} ${y}: ${pos === 1 ? 'you are champions!' : `you finished ${pos}${['th', 'st', 'nd', 'rd'][pos % 10 > 3 || (pos > 10 && pos < 14) ? 0 : pos % 10]}`}`); s.raced = 1;
    const c = raceCost(s, k, s.race[k]); if (s.cash < c) { s.race[k] = 0; say(s, '💸', `No money for another season in the ${RACES[k].name.toLowerCase()}.`); } else spend(s, c);
  }
  if (s.results.length) s.season = y;
}
function enter(s, k, l) { if (year(s) < RACES[k].year) return false; const c = raceCost(s, k, l) - raceCost(s, k, s.race[k] || 0); if (c > 0) { if (s.cash < c) return false; spend(s, c); } s.race[k] = l; return true; }

/* ---------- company ---------- */
const spend = (s, c) => { s.cash -= c; s.wk += c; };
const deptCost = (s, k) => Math.round(DEPTS[k].base * 5 ** lvl(s, k) / 1e3) * 1e3, upkeep = s => (Object.keys(DEPTS).reduce((t, k) => { for (let i = 0; i < lvl(s, k); i++) t += DEPTS[k].base * 5 ** i * 0.1; return t; }, 0) + s.plants.reduce((t, l) => t + plantCost(s, l) * 0.07, 0)) / TICKS;
function upDept(s, k) { const c = deptCost(s, k); if (lvl(s, k) >= 9 || s.cash < c) return false; spend(s, c); s.dept[k] = lvl(s, k) + 1; return true; }
const regCost = (s, r) => Math.round(r.cost * grow(year(s), 1.035) / 100) * 100;
function openReg(s, id) { const r = REGIONS.find(x => x.id === id), c = regCost(s, r); if (s.reg.includes(id) || s.cash < c) return false; spend(s, c); s.reg.push(id); steps(s); return true; }
const yearRev = s => s.hist.slice(-TICKS).reduce((t, h) => t + h[0], 0), yearGain = s => s.hist.slice(-TICKS).reduce((t, h) => t + h[1], 0), yearCars = s => s.hist.slice(-TICKS).reduce((t, h) => t + h[2], 0);
const rivalRev = (s, r) => { const y = year(s), i = RIVALS.indexOf(r); return curve(r.s, y) * worldAll(y) * (1 + 0.15 * Math.sin(y * 0.6 + i * 2)); };
const table = s => { const l = RIVALS.filter(r => !s.bought.includes(r.name) && rivalRev(s, r) > 0).map(r => ({ name: r.name, icon: r.icon, v: rivalRev(s, r), r })); l.push({ name: s.name, icon: '🚩', v: yearRev(s), you: 1 }); return l.sort((a, b) => b.v - a.v); };
const rank = s => table(s).findIndex(x => x.you) + 1, buyCost = (s, r) => rivalRev(s, r) * 0.8;
function acquire(s, name) { const r = RIVALS.find(x => x.name === name), c = buyCost(s, r); if (s.bought.includes(name) || s.cash < c || rivalRev(s, r) > yearRev(s)) return false; spend(s, c); s.bought.push(name); s.aware = Math.min(100, s.aware + 4); s.plants.push(Math.min(4, topPlant(s))); if (s.plants.length > 10) { s.plants.sort((a, b) => b - a); s.plants.length = 10; } s.plants.sort((a, b) => b - a); say(s, r.icon, `${name} now belongs to you, factory included.`); steps(s); return true; }
const loanMax = s => Math.round(Math.max(12e3, yearRev(s) * 0.3) / 1e3) * 1e3;
const borrow = s => { const v = loanMax(s) - s.loan; if (v <= 0) return false; s.loan += v; s.cash += v; return true; }, repay = s => { const v = Math.min(s.loan, s.cash); if (v <= 0) return false; s.loan -= v; s.cash -= v; return true; };
const poor = s => s.cash < 6e3 * index(year(s)) && !s.job && !s.cars.some(x => x.stage !== 'end'), garage = s => { if (!poor(s)) return false; s.job = 8; return true; };

/* ---------- time ---------- */
const say = (s, icon, t) => { s.news.unshift([s.t, icon, t]); s.news.length = Math.min(s.news.length, 30); };
function tick(s) {
  const y0 = year(s), e0 = eraOf(y0), h0 = past(y0); s.t++; const y = year(s), h1 = past(y); let inc = 0, cars = 0;
  for (const h of h1) if (!h0.includes(h)) { say(s, h.icon, `${h.name}. ${h.text}`); s.big = HISTORY.indexOf(h); } for (const h of h0) if (!h1.includes(h)) { say(s, '🌤️', `${h.name}: it is over.`); if (h.work) s.army = 0; }
  for (const it of s.cars) { if (it.stage === 'dev' && ++it.done >= it.weeks) { it.stage = 'ready'; say(s, '🛠️', `The first ${it.name} is on the test track.`); } else if (it.stage === 'ready') it.bugs = Math.max(0, it.bugs * (0.8 - 0.03 * lvl(s, 'test')) - 0.15); if (it.lift && --it.lift === 0) lifted(s, it); }
  for (const e of s.engines) if (e.stage === 'dev' && ++e.done >= e.weeks) { e.stage = 'ok'; s.maxhp = Math.max(s.maxhp, 0); say(s, '⚙️', `Your engine "${e.name}" runs: ${Math.round(power(e).hp)} horsepower.`); }
  const live = s.cars.filter(x => x.stage === 'sale'), want = demand(s, live, y), cap = capacity(s) / TICKS * (s.army ? 0.4 : 1); let need = 0;
  for (const [it, n] of want) need += (n + it.wait) * loadOf(it); const k = need > cap ? cap / need : 1; s.used = Math.min(1, need / Math.max(1e-9, cap)); s.short = k < 0.97;
  for (const [it, n0] of want) {
    if (s.t % 6 === 0) it.cost = it.cost * 0.6 + unitCost(s, it) * 0.4;
    const n1 = n0 + it.wait, n = Math.floor(n1 * k + Math.random()), r = n * it.price * keep(s), g = r - n * it.cost; it.wait = Math.max(0, n1 - n) * 0.9; it.last = n; it.sold += n; it.rev += r; it.gain += g; inc += r; cars += n; s.cash += g; s.wk += n * it.cost; s.sold += n; if (it.eng.fuel === 'electric' && n) s.ev = 1; (it.h = it.h || []).push(n); if (it.h.length > 60) it.h.shift();
    if (TYPES[it.type].m > 1.7) s.prestige = clamp(s.prestige + (it.score - 50) * 0.0011, 0, 100); if (!s.event && it.bugs > 2.5 && s.t - it.born < 40 && it.sold > 30 && Math.random() < it.bugs * 0.0022 * (1 - 0.09 * lvl(s, 'service'))) s.event = { id: 'fault', it: it.id };
    if (s.t - it.born > 60 && n0 < it.sold / (s.t - it.born) * 0.1) { stop(s, it.id); say(s, '🏁', `The last ${it.name} leaves the factory. You built ${it.sold.toLocaleString('en-US')}.`); }
  }
  if (s.army) { const v = capacity(s) / TICKS * 0.6 * PB(y) * 0.08; s.cash += v; inc += v * 3; s.wk += v * 2; } if (s.job) { s.cash += 1100 * index(y); if (--s.job === 0) { s.job = null; say(s, '🔧', 'You have repaired every car in the village.'); } }
  const up = upkeep(s) + s.loan * 0.0045; s.cash -= up; s.wk += up; s.aware = Math.max(15, s.aware - 0.022 * (1 - 0.08 * lvl(s, 'sales'))); s.rep += (50 - s.rep) * 0.002; s.prestige += (28 - s.prestige) * 0.0011;
  for (const x of s.study.slice()) if (--x.left <= 0) { s.study = s.study.filter(z => z !== x); learnt(s, x.key); } for (const q of s.queue.slice()) if (learn(s, q)) s.queue = s.queue.filter(z => z !== q);
  if (s.cash < 0) { const v = Math.ceil(-s.cash / 1e3) * 1e3 + 1e3; s.loan += v; s.cash += v; if (s.t - (s.warned || -99) > 14) { s.warned = s.t; say(s, '🏦', 'The bank is covering your bills. Loans cost about 11% a year.'); } }
  s.hist.push([Math.round(inc), Math.round(inc - s.wk), cars]); if (s.hist.length > TICKS * 3) s.hist.shift(); s.total += inc; s.wk = 0;
  if (s.t % TICKS === 0) { s.years.push([Math.round(y) - 1, yearCars(s), yearRev(s), yearGain(s)]); if (s.years.length > 150) s.years.shift(); runRaces(s); s.fashion = int(0, COLORS.length - 1); for (const q of TKEYS) s.heat[q] = clamp((s.heat[q] || 1) * rand(0.92, 1.09), 0.75, 1.35); const old = s.cars.filter(x => x.stage === 'end'); for (const x of old) { delete x.h; delete x.notes; } if (old.length > 60) { const cut = new Set(old.sort((a, b) => a.score * ln(a.sold + 9) - b.score * ln(b.sold + 9)).slice(0, old.length - 60)); s.cars = s.cars.filter(x => !cut.has(x)); } if (s.engines.length > 26) s.engines = s.engines.slice(-26); }
  if (eraOf(y) !== e0) s.newEra = eraOf(y); for (const q of TKEYS) if (y >= TYPES[q].year && y0 < TYPES[q].year) { s.newType = q; say(s, TYPES[q].icon, `Something new on the roads: the ${TYPES[q].name.toLowerCase()}. ${TYPES[q].who}.`); }
  if (!s.event && s.t > 40 && s.t - s.lastEv > 20 && Math.random() < 0.05) roll(s); steps(s);
}
const progress = (s, k) => ({ launched: s.launched, sold: s.sold, plant: topPlant(s), engines: s.engines.filter(e => e.stage === 'ok').length, raced: s.raced || 0, bestq: s.bestq, regions: s.reg.length, wins: s.wins, live: s.cars.filter(x => x.stage === 'sale').length, prestige: s.prestige, rank: rank(s), maxhp: s.maxhp, ev: s.ev || 0 }[k]);
function steps(s) { while (s.step < STEPS.length) { const x = STEPS[s.step], v = progress(s, x.k); if (x.k === 'rank' ? v > x.at : v < x.at) break; const prize = Math.round(Math.max(1500 * index(year(s)), yearRev(s) * 0.03) / 100) * 100; s.cash += prize; s.goal = { t: x.t, prize, last: x.k === 'rank' && x.at === 1 }; s.step++; say(s, '⭐', `Goal reached: ${x.t}.`); } }

/* ---------- surprises ---------- */
const evCost = (s, c) => c ? Math.round(Math.max(900 * index(year(s)), yearRev(s) * c) / 100) * 100 : 0, faultCost = it => [Math.round(it.rev * 0.12 / 100) * 100, Math.round(it.rev * 0.035 / 100) * 100];
function roll(s) {
  const y = year(s), live = s.cars.filter(x => x.stage === 'sale'), ok = EVENTS.filter(e => !s.seen.includes(e.id) && (!e.from || y >= e.from) && (e.need !== 'live' || live.length) && (e.need !== 'hit' || live.some(x => x.score > 66))); if (!ok.length) { s.seen = []; return; }
  const e = pick(ok); s.seen.push(e.id); if (s.seen.length > 7) s.seen.shift(); s.lastEv = s.t; const it = e.need === 'hit' ? live.find(x => x.score > 66) : live.length ? pick(live) : null, R = RIVALS.filter(r => !s.bought.includes(r.name) && curve(r.s, y) > 0); s.event = { id: e.id, it: it ? it.id : null, r: (R.length ? pick(R) : RIVALS[0]).name };
}
function choose(s, i) {
  const ev = s.event, it = s.cars.find(x => x.id === ev.it), hurt = 1 - 0.09 * lvl(s, 'service'); let msg = '';
  if (ev.id === 'fault') { const c = faultCost(it); s.event = null; if (i === 0) { spend(s, c[0]); it.bugs = 0; it.dent = 0; s.rep = clamp(s.rep + 2, 1, 100); msg = 'Every car was called back and put right. Owners got a free wash, too.'; } else if (i === 1) { spend(s, c[1]); it.bugs *= 0.3; it.dent = it.dent * 0.5 + 1; s.rep = clamp(s.rep - 2 * hurt, 1, 100); msg = 'Dealers fix the ones that come back.'; } else { it.dent += 9 * hurt; s.rep = clamp(s.rep - 7 * hurt, 1, 100); it.bugs *= 0.6; msg = 'There is a song about it now. It is quite catchy.'; } return msg; }
  const o = EVENTS.find(e => e.id === ev.id).opts[i], c = evCost(s, o.c); if (c && c > s.cash) return null; s.event = null; spend(s, c); if (o.fame) s.aware = Math.min(100, s.aware + o.fame * 0.6); if (o.prestige) s.prestige = clamp(s.prestige + o.prestige, 0, 100); msg = o.say || '';
  const lose = k => { const v = Math.round(Math.max(1000 * index(year(s)), yearRev(s) * k)); spend(s, v); return '$' + v.toLocaleString('en-US'); };
  switch (o.do) {
    case 'strike': msg = `The line stands still for weeks. It costs you ${lose(0.03)}.`; break; case 'thin': s.rep = clamp(s.rep - 4, 1, 100); msg = 'Nobody notices, until the first winter.'; break; case 'king': if (Math.random() < 0.5) { s.aware = Math.min(100, s.aware + 2); msg = 'He likes it. "How modern," he says.'; } else msg = 'It comes back with a polite letter.'; break;
    case 'court': if (Math.random() < 0.6) { const v = Math.round(Math.max(1500, yearRev(s) * 0.02)); s.cash += v; msg = `You win $${v.toLocaleString('en-US')} and an apology.`; } else msg = 'The judge says all cars have four wheels.'; break;
    case 'trip': if (Math.random() < 0.7) { s.aware = Math.min(100, s.aware + 3); s.rep = clamp(s.rep + 4, 1, 100); msg = `They made it! 41,000 kilometres, two punctures and one goat.`; } else { s.rep = clamp(s.rep - 3, 1, 100); msg = 'The gearbox gave up in the desert. A camel pulled it home, in front of cameras.'; } break;
    case 'taxi': { const n = Math.max(12, Math.round((it.last || 4) * 9)), g = n * (it.price * keep(s) * 0.86 - it.cost); s.cash += g; it.sold += n; s.sold += n; it.gain += g; s.aware = Math.min(100, s.aware + 1.5); msg = `${n.toLocaleString('en-US')} taxis, ${g > 0 ? 'at a small profit' : 'at a loss'}. Now everybody has sat in one.`; break; }
    case 'idea': if (own(s, 'comb') !== undefined && !tooSoon(s, 'comb') && Math.random() < 0.7) { s.tech.comb++; msg = `She was right. Your engineers can now make: ${genName('comb', s.tech.comb)}.`; } else { const t = topics(s).filter(k => !studying(s, k)); if (t.length) { const k = pick(t); s.know.push(k); msg = `She also had something in her bag. You can now use: ${EX[k].name}.`; } else msg = 'She is brilliant, and very loud.'; } break;
    case 'lost': msg = `${ev.r} hired her the next day.`; break; case 'cheat': if (Math.random() < 0.35) msg = 'Nobody noticed. You sleep badly.'; else { s.prestige = clamp(s.prestige - 14, 0, 100); s.rep = clamp(s.rep - 14 * hurt, 1, 100); msg = `A student with a hosepipe found out. Fines cost you ${lose(0.09)}, and people no longer trust you.`; } break;
  }
  return msg || 'Back to work.';
}
function newState(name, role) { return { v: 1, name: name || 'Bell & Sons', role: role || 'engineer', t: 0, cash: 22e3, loan: 0, aware: role === 'racer' ? 28 : role === 'maker' ? 20 : 23, rep: 50, prestige: role === 'maker' ? 22 : 30, cars: [], engines: [], next: 1, tech: { prod: 0 }, dept: {}, plants: [0], reg: ['home'], know: [], study: [], auto: {}, queue: [], xp: {}, lines: {}, race: {}, results: [], trophies: [], wins: 0, bought: [], heat: {}, fashion: 3, news: [], hist: [], years: [], seen: [], wk: 0, launched: 0, sold: 0, bestq: 0, maxhp: 0, total: 0, step: 0, lastEv: 0, lastL: -20, event: null }; }
function restore(o) { if (!o || o.v !== 1 || !o.cars) return null; const s = { ...newState(o.name, o.role), ...o }; s.cars = s.cars.filter(x => TYPES[x.type]); return s; }
const api = { fillParts, year, curve, PB, index, eraOf, past, genYear, genName, norm, newest, own, makes, choices, usable, partMul, deskCost, openDesk, prodGen, ALL, EX, layOk, litresFor, power, engName, supply, engines, engDevCost, engWeeks, newEngine, slots, common, extrasFor, optOk, openTypes, typical, lvl, measure, usualCar, skill, weights, rate, unitCost, keep, loadOf, world, worldAll, devCost, devWeeks, projects, busy, draft, lineName, begin, adCost, launch, reprice, stop, liftCost, facelift, versionsFor, verCost, addVersion, perPlant, capacity, plantCost, topPlant, full, build, closePlant, reach, season, forecast, studies, tooSoon, topic, topics, studying, learn, raceCost, strength, enter, deptCost, upkeep, upDept, regCost, openReg, yearRev, yearGain, yearCars, table, rank, buyCost, acquire, loanMax, borrow, repay, poor, garage, tick, progress, evCost, faultCost, choose, rangeWish, newState, restore };
if (typeof module !== 'undefined') module.exports = api; else root.Engine = api;
})(this);
