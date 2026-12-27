// Jet Age: the simulation. No screen code here, so it can also run in node for tests.
(function (root) {
const D = typeof module !== 'undefined' ? require('./data.js') : root.Data;
const { START, TICKS, REGIONS, PORTS, PLANES, PRICES, CABINS, SERVICE, IDEAS, DEPTS, RIVALS, ERAS, HISTORY, STEPS, EVENTS } = D;
const rand = (a, b) => a + Math.random() * (b - a), int = (a, b) => Math.floor(rand(a, b + 1)), pick = a => a[Math.floor(Math.random() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sum = (a, f) => a.reduce((x, y) => x + f(y), 0);
const IDS = Object.keys(PORTS), IDEA = Object.fromEntries(IDEAS.map(x => [x.id, x]));
const year = s => START + s.t / TICKS;
function curve(p, y) { if (y <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (y <= p[i][0]) { const a = p[i - 1], b = p[i]; return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]); } return p[p.length - 1][1]; }
const index = y => curve(D.INDEX, y), nice = v => { const p = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, v))) - 1); return Math.round(v / p) * p; };
const eraOf = y => { let e = 0; ERAS.forEach((x, i) => { if (y >= x[0]) e = i; }); return e; };
const past = y => HISTORY.filter(h => y >= h.from && y < h.to);

/* ---------- the world ---------- */
const DIST = {};
function dist(a, b) { const k = a < b ? a + b : b + a; if (DIST[k]) return DIST[k]; const p = PORTS[a], q = PORTS[b], r = Math.PI / 180, h = Math.sin((q.lat - p.lat) * r / 2) ** 2 + Math.cos(p.lat * r) * Math.cos(q.lat * r) * Math.sin((q.lon - p.lon) * r / 2) ** 2; return DIST[k] = Math.round(12742 * Math.asin(Math.sqrt(h))); }
const mass = (id, y) => { const p = PORTS[id], g = curve(REGIONS[p.reg].grow, y) * (id === 'DXB' || id === 'DOH' ? curve([[1950, 0.15], [1985, 0.5], [2010, 1.4], [2030, 1.7]], y) : p.c === 'CN' ? curve([[1950, 0.12], [1980, 0.22], [2000, 0.8], [2020, 1.35]], y) : 1); return p.size ** 1.15 * g; };
function pull(a, b, y) {   // how much two cities want to meet
  const p = PORTS[a], q = PORTS[b], d = dist(a, b); if (d < 120) return 0;
  const near = p.c === q.c ? 2.6 : p.reg === q.reg ? 1.25 : 1, fun = 1 + (p.fun + q.fun) * 0.05 * curve([[1950, 0.5], [1975, 1.3], [2020, 1.7]], y) + (p.fun > 3 || q.fun > 3 ? 0.35 : 0);
  return (mass(a, y) * mass(b, y)) ** 0.82 * near * fun * (1 - Math.exp(-((d / 330) ** 1.7))) / (d + 900) ** (y < 1960 ? 1 : 0.85);
}
let SCALE = {};
function scale(y) { const k = Math.floor(y); if (SCALE[k]) return SCALE[k]; let t = 0; for (let i = 0; i < IDS.length; i++) for (let j = i + 1; j < IDS.length; j++) t += pull(IDS[i], IDS[j], k); return SCALE[k] = curve(D.TRAFFIC, k) * 1e6 * curve([[1950, 1.5], [1975, 0.95], [2050, 0.8]], k) / t; }
const pair = (a, b, y) => pull(a, b, y) * scale(y);   // travellers a year, both ways, all airlines
const shape = d => (d + 430) * (Math.max(d, 400) / 1500) ** -0.1;
const fuel = y => curve(D.FUEL, y), pass = y => 1 + 0.22 * (curve(D.FUEL, y - 0.5) - 1);   // fares follow fuel, slowly
const fare = (a, b, y) => fareAt(dist(a, b), y);   // the usual ticket
const season = (t, a, b) => { const m = (t % TICKS) / TICKS * 2 * Math.PI, f = (PORTS[a].fun + PORTS[b].fun) / 2; return 1 - Math.cos(m) * (0.07 + f * 0.022) * (PORTS[a].lat < 0 && PORTS[b].lat < 0 ? -1 : 1); };
const shock = (y, a, b) => past(y).reduce((m, h) => m * (h.reg && PORTS[a].reg !== h.reg && PORTS[b].reg !== h.reg ? 1 : h.demand), 1);

const open = (y, a, b) => { const p = PORTS[a].reg, q = PORTS[b].reg; return p === 'na' && q === 'na' ? curve([[1950, 0.75], [1978, 0.85], [1984, 1.5], [2050, 1.6]], y) : p === 'eu' && q === 'eu' ? curve([[1950, 0.6], [1990, 0.7], [2002, 1.55], [2050, 1.6]], y) : curve([[1950, 0.55], [1990, 0.8], [2010, 1.35], [2050, 1.5]], y); };
const hash = t => { let h = 7; for (const c of t) h = (h * 31 + c.charCodeAt(0)) % 9973; return h; };
function rivalsOn(s, a, b, y = year(s)) { const rs = [PORTS[a].reg, PORTS[b].reg], n = clamp(Math.round(Math.log10(pair(a, b, y) / 25e3 + 1) * 2.6), 0, 4); return RIVALS.filter(r => !s.bought.includes(r.name) && curve(r.s, y) > 0.004).map(r => [r, curve(r.s, y) * 10 + (rs.includes(r.reg) ? 1.5 : 0) + hash(r.name + a + b) / 9973]).filter(x => x[1] > 1.2).sort((x, z) => z[1] - x[1]).slice(0, n).map(x => x[0]); }
const rivalry = (s, a, b, y) => (0.16 + 0.5 * Math.log10(1 + pair(a, b, y) / 60e3)) * open(y, a, b) * (1 - 0.05 * s.bought.length) * (0.7 + 0.12 * rivalsOn(s, a, b, y).length);

/* ---------- planes ---------- */
const KCOST = 0.71, HABIT = [[1955, 1], [1970, 1.03], [1985, 1.08], [2000, 1.16], [2015, 1.24], [2040, 1.33]];   // what everybody has learned by then
const now = (k, y) => unit(k) * (curve(D.YIELD, y) / curve(D.YIELD, Math.max(START, PLANES[k].y0 + 1))) ** (y > PLANES[k].y0 + 1 ? 0.55 : 0) * curve(HABIT, y);
const hours = k => { const p = PLANES[k]; return curve([[1936, 2200], [1952, 2650], [1960, 3200], [1990, 3700], [2015, 4200]], p.y0) * (p.speed < 600 && p.y0 > 1956 ? 0.8 : 1) * (p.speed > 1200 ? 0.55 : 1); };
const unit = k => 0.056 * curve(D.YIELD, Math.max(START, PLANES[k].y0 + 1)) * KCOST * PLANES[k].eff;   // flying cost of a seat-kilometre, 1950 dollars
const listPrice = (k, y) => { const p = PLANES[k], y0 = Math.max(START, p.y0), km = hours(k) * p.speed * 0.72; return p.seats * km * 0.056 * curve(D.YIELD, y0) * (p.speed > 1200 ? 0.55 : 0.12) * curve([[1950, 2.3], [1965, 3.2], [1990, 4.6], [2020, 6.2]], y0) * (1.12 - p.eff * 0.12) * index(y); };
const dealer = s => (s.role === 'trader' ? 0.88 : 1);
const onSale = (k, y) => y >= PLANES[k].y0 && y <= PLANES[k].y1 + 1, usedOk = (k, y) => y >= Math.max(PLANES[k].y0 + 5, 1950) && y <= PLANES[k].y1 + 16 && PLANES[k].speed < 1200;
const newPrice = (s, k) => nice(listPrice(k, year(s)) * dealer(s)), usedAge = (k, y) => Math.round(clamp(y - PLANES[k].y0 - 1, 4, 11) + Math.max(0, y - PLANES[k].y1 - 3) * 0.7);
const worth = (k, age, y) => listPrice(k, y) * 0.88 * Math.exp(-0.105 * age) * (y > PLANES[k].y1 + 10 ? 0.6 : 1);
const usedPrice = (s, k) => nice(worth(k, usedAge(k, year(s)), year(s)) * 1.12 * dealer(s));
const leaseCost = (k, y) => listPrice(k, y) * 0.17 / TICKS, delivery = (s, k) => { const a = year(s) - PLANES[k].y0; return Math.round(a < 1 ? 20 : a < 3 ? 13 : 8); };
const ageOf = (s, p) => (s.t - p.born) / TICKS;
const market = s => { const y = year(s); return Object.keys(PLANES).filter(k => onSale(k, y) || usedOk(k, y)); };
const soon = s => { const y = year(s); return Object.keys(PLANES).filter(k => PLANES[k].y0 > y && PLANES[k].y0 <= y + 3); };
const fit = (k, a, b) => PLANES[k].range >= dist(a, b);
const lvl = (s, k) => s.dep[k] || 0;
const fx = (s, k) => s.ideas.reduce((t, id) => t + (IDEA[id].fx[k] || 0), 0);
function addPlane(s, k, how, n = 1) {
  const y = year(s), P = PLANES[k]; let made = 0;
  for (let i = 0; i < n; i++) {
    if (how === 'used' ? !usedOk(k, y) : !onSale(k, y)) break;
    const c = how === 'lease' ? leaseCost(k, y) * 3 : how === 'used' ? usedPrice(s, k) : newPrice(s, k); if (s.cash < c) break; spend(s, c);
    s.planes.push({ id: s.uid++, k, born: how === 'used' ? s.t - usedAge(k, y) * TICKS : s.t + (how === 'lease' ? 2 : delivery(s, k)), due: s.t + (how === 'new' ? delivery(s, k) : 2), r: 0, ...(how === 'lease' ? { lease: leaseCost(k, y) } : {}) }); made++;
  }
  if (made && P.y0 > y - 2 && !s.flown.includes(k)) say(s, '✈️', `Ordered: ${P.name}. Among the first in the world.`); return made;
}
const sellPrice = (s, p) => (p.lease ? 0 : nice(worth(p.k, Math.max(0, ageOf(s, p)), year(s)) * (p.due > s.t ? 0.95 : 0.9)));
function sell(s, ids) { let n = 0; for (const id of ids) { const i = s.planes.findIndex(p => p.id === id); if (i < 0) continue; s.cash += sellPrice(s, s.planes[i]); s.planes.splice(i, 1); n++; } return n; }
const ready = (s, p) => p.due <= s.t, free = (s, k) => s.planes.filter(p => !p.r && (!k || p.k === k));

/* ---------- airports ---------- */
const portCost = (s, id) => nice((2.4e3 + PORTS[id].size ** 1.7 * 420) * index(year(s)) * (1 + Object.keys(s.air).length * 0.07) * (PORTS[id].reg === PORTS[s.home].reg ? 1 : 1.5));
const gateCost = (s, id) => nice((3.5e3 + PORTS[id].size ** 1.8 * 520) * index(year(s)) * 1.16 ** (s.air[id] - 1) * curve([[1950, 1], [1980, 2.4], [2020, 4]], year(s)));
const GATE = 56;   // flights a week for one gate
const rightsCost = (s, r) => nice(3.2e4 * index(year(s)) * 2.5 ** (s.rights.length - 1) * curve([[1950, 1], [1980, 1.2], [2000, 0.6]], year(s)));
const hubCost = (s, id) => nice(9e4 * index(year(s)) * PORTS[id].size ** 0.6 * 2.4 ** Object.keys(s.hubs).length);
const flown = s => { const o = {}; for (const r of s.routes) { o[r.a] = (o[r.a] || 0) + 1; o[r.b] = (o[r.b] || 0) + 1; } return o; };
function openPort(s, id) { const c = portCost(s, id); if (s.air[id] || !s.rights.includes(PORTS[id].reg) || s.cash < c) return false; spend(s, c); s.air[id] = 1; return true; }
function addGate(s, id, n = 1) { let m = 0; while (n-- > 0 && s.air[id] && s.cash >= gateCost(s, id)) { spend(s, gateCost(s, id)); s.air[id]++; m++; } return m; }
function getRights(s, r) { const c = rightsCost(s, r); if (s.rights.includes(r) || s.cash < c) return false; spend(s, c); s.rights.push(r); say(s, REGIONS[r].icon, `You may now fly to ${REGIONS[r].name}.`); return true; }
function makeHub(s, id) { const c = hubCost(s, id); if (s.hubs[id] || !s.air[id] || s.cash < c) return false; spend(s, c); s.hubs[id] = 1; s.air[id] += 2; say(s, '🌟', `${PORTS[id].name} is now your hub.`); return true; }

/* ---------- quality ---------- */
const punctual = s => clamp(66 + lvl(s, 'mech') * 3 + fx(s, 'rel') * 0.7 + (s.role === 'pilot' ? 3 : 0) - (s.late || 0), 30, 99);
const service = s => sum(Object.keys(SERVICE), k => SERVICE[k].q[s.serv[k]]), staff = s => lvl(s, 'school') * 1.6 + (s.role === 'host' ? 5 : s.role === 'trader' ? -3 : 0);
const expect = y => curve([[1950, 0], [1970, 5], [1990, 12], [2010, 19], [2030, 25], [2060, 31]], y);   // people get used to nice things
function quality(s, feel = 60, age = 5, cabin = 1) { return clamp(47 + curve([[1950, 6], [1956, 0]], year(s)) + service(s) * 0.8 + staff(s) + fx(s, 'q') * 0.62 - expect(year(s)) + (feel - curve([[1950, 46], [1970, 62], [2000, 72], [2050, 90]], year(s))) * 0.35 - Math.max(0, age - 10) * 0.7 + CABINS[cabin].q + (punctual(s) - 76) * 0.35, 4, 99); }
const perHead = (s, d) => sum(Object.keys(SERVICE), k => SERVICE[k].cost[s.serv[k]]) * (0.55 + d / 2600) * curve([[1950, 1], [1980, 0.62], [2020, 0.36]], year(s)) * index(year(s)) * (s.role === 'host' ? 1.2 : 1);

/* ---------- routes ---------- */
const tripTime = (k, d) => d / PLANES[k].speed + (PLANES[k].seats > 220 ? 1.7 : PLANES[k].seats > 90 ? 1.1 : 0.8) + 0.3;
const perTick = (s, k, d) => hours(k) * (1 + lvl(s, 'ops') * 0.017 + (s.role === 'pilot' ? 0.05 : 0)) / TICKS / tripTime(k, d);
const wear = (s, age) => 1 + Math.max(0, age - 6) * 0.028 * (1 - lvl(s, 'mech') * 0.06);
function flightCost(s, k, d, age, y = year(s)) { const p = PLANES[k], f = p.fuel; return p.seats * now(k, y) * shape(d) * index(y) * (1 - f + f * fuel(y) * (1 + fx(s, 'fuel'))) * wear(s, age) * (1 + fx(s, 'cost')) * (s.role === 'planner' ? 0.95 : 1); }
const maxRoutes = s => 12 + lvl(s, 'ops') * 14 + (s.role === 'planner' ? 6 : 0);
const speedPull = (v, d, y) => clamp((v / curve([[1950, 360], [1960, 640], [1972, 860], [2050, 890]], y)) ** (0.25 + Math.min(d, 7000) / 9000), 0.55, 1.9);
// what a set of planes would do on a route in one half-month
function calc(s, r, ps, cnt, quick) {
  const y = year(s), d = dist(r.a, r.b), C = CABINS[r.cabin], P = PRICES[r.price].p, tick = 1 / TICKS;
  let fl = 0, seats = 0, cost = 0, feel = 0, age = 0, v = 0; const by = {};
  for (const p of ps) { if (!ready(s, p) && !quick) continue; const a = Math.max(0, ageOf(s, p)), n = perTick(s, p.k, d) * (r.thin || 1), S = PLANES[p.k].seats * C.seats; fl += n; seats += n * S; cost += n * flightCost(s, p.k, d, a, y); feel += n * S * PLANES[p.k].feel; v += n * S * PLANES[p.k].speed; age += n * S * a; by[p.k] = 1; }
  if (!fl) return { pax: 0, want: 0, all: market2(s, r.a, r.b, y) * tick, flights: 0, seats: 0, load: 0, rev: 0, cost: 0, gain: 0, q: 0, share: 0, use: 0, week: 0 };
  let cut = 1; if (!quick) for (const id of [r.a, r.b]) { const w = s.weekly[id] || 0, g = (s.air[id] || 0) * GATE; if (w > g) cut = Math.min(cut, g / w); }
  fl *= cut; seats *= cut; cost *= cut; feel /= seats / cut; age /= seats / cut; v /= seats / cut;
  const q = quality(s, feel, age, r.cabin), biz = clamp((PORTS[r.a].size + PORTS[r.b].size) / 14 * (d > 3000 ? 1.15 : 0.8), 0.35, 1.25), week = fl / 2.17 / 2, often = clamp((week / 9) ** 0.42, 0.35, 1.25);
  const hub = [r.a, r.b].reduce((m, id) => m + (s.hubs[id] ? 0.35 : 0) + Math.min(12, (cnt[id] || 1) - 1) * (s.hubs[id] ? 0.055 : 0.015), 1);
  const rich = [1.1, 1, 0.8 + 0.2 * biz, 0.42 + 0.5 * biz][r.cabin], fame = 0.35 + s.fame / 90, A = 1.05 * (q / 50) ** 1.5 * (P * (C.fare > 1 ? 1 + (C.fare - 1) * 0.35 : C.fare)) ** -2.3 * often * fame * speedPull(v, d, y) * (1 + lvl(s, 'sales') * 0.04 + fx(s, 'sell')) * rich * (r.war ? 0.6 : 1);
  const R = rivalry(s, r.a, r.b, y), share = A / (A + R) * Math.min(1, 0.9 * A ** 0.3), all = market2(s, r.a, r.b, y) * tick * season(s.t, r.a, r.b) * shock(y, r.a, r.b) * P ** -0.45, want = all * share * hub * (quick ? 1 : 0.35 + 0.65 * r.known);
  const use = clamp(want / (seats * (0.79 + hash(r.a + r.b) % 10 / 100)), 0.12, 1), sold = Math.min(want, seats * use * 0.95), pay = fare(r.a, r.b, y) * P * C.fare * (1 + fx(s, 'pay')) * (0.94 + 0.06 * Math.min(1.5, q / 50)) * curve([[0.6, 0.93], [1, 1.03], [1.9, 1.75]], speedPull(v, d, y));
  const rev = sold * pay, c = cost * use + sold * perHead(s, d);
  return { pax: sold, want, all, flights: fl * use, seats: seats * use, load: sold / (seats * use), rev, cost: c, gain: rev - c, q, share: sold / all, use, week: fl * use / 2.17 / 2, cut, pay, kinds: Object.keys(by).length };
}
// people of a small home town stick with their own airline
const loyal = (s, a, b, y) => (a === s.home || b === s.home ? 1 + ((s.boost || 1) - 1) * curve([[1950, 1], [1980, 0.4], [2005, 0.12]], y) : 1), market2 = (s, a, b, y = year(s)) => pair(a, b, y) * loyal(s, a, b, y);
const routeOf = (s, a, b) => s.routes.find(r => (r.a === a && r.b === b) || (r.a === b && r.b === a));
const missing = (s, a, b) => [a, b].filter(id => !s.air[id]), routeCost = (s, a, b) => sum(missing(s, a, b), id => portCost(s, id)) + nice(900 * index(year(s)) * (1 + s.routes.length * 0.06));
function newRoute(s, a, b) {
  if (a === b || dist(a, b) < 120 || routeOf(s, a, b) || s.routes.length >= maxRoutes(s) || [a, b].some(id => !s.rights.includes(PORTS[id].reg))) return null; const c = routeCost(s, a, b); if (s.cash < c) return null; spend(s, c);
  for (const id of missing(s, a, b)) s.air[id] = 1; const r = { id: s.uid++, a, b, price: 2, cabin: 1, known: 0.3, born: s.t, h: [], sum: 0 }; s.routes.push(r); say(s, '🧭', `New route: ${PORTS[a].name} to ${PORTS[b].name}.`); return r;
}
function dropRoute(s, id) { const i = s.routes.findIndex(r => r.id === id); if (i < 0) return; s.planes.forEach(p => { if (p.r === id) p.r = 0; }); s.routes.splice(i, 1); }
const onRoute = (s, id) => s.planes.filter(p => p.r === id);
function assign(s, rid, k, n = 1) { const r = s.routes.find(x => x.id === rid); let m = 0; if (!r || !fit(k, r.a, r.b)) return 0; for (const p of free(s, k).sort((a, b) => a.due - b.due)) { if (m >= n) break; p.r = rid; m++; } return m; }
function unassign(s, rid, k, n = 1) { let m = 0; for (const p of onRoute(s, rid).filter(p => p.k === k)) { if (m >= n) break; p.r = 0; m++; } return m; }
function forecast(s, a, b, k, n = 1, set = {}) { const r = { a, b, price: 2, cabin: 1, known: 1, ...set }, ps = Array.from({ length: n }, () => ({ k, born: s.t - 4 * TICKS, due: 0 })), c = flown(s); if (!routeOf(s, a, b)) { c[a] = (c[a] || 0) + 1; c[b] = (c[b] || 0) + 1; } const x = calc(s, r, ps, c, true); return { ...x, year: x.gain * TICKS, paxYear: x.pax * TICKS }; }
function ideasFor(s, from, k) {   // the best new routes for a plane you have
  const kinds = k ? [k] : [...new Set(s.planes.map(p => p.k))]; if (!kinds.length) kinds.push(bestBuy(s, 800) || 'dc3'); const y = year(s), starts = from ? [from] : [...new Set([s.home, ...Object.keys(s.hubs)])], out = [];
  for (const a of starts) for (const b of IDS) { if (a === b || routeOf(s, a, b) || !s.rights.includes(PORTS[b].reg) || !s.rights.includes(PORTS[a].reg) || dist(a, b) < 120 || out.some(o => o.b === a && o.a === b)) continue; if (market2(s, a, b) < 300) continue; let best = null; for (const q of kinds) if (fit(q, a, b)) { const f = forecast(s, a, b, q); if (!best || f.year > best.year) best = { ...f, k: q }; } if (best) out.push({ a, b, k: best.k, year: best.year, load: best.load, use: best.use, cost: routeCost(s, a, b), all: market2(s, a, b) }); }
  return out.sort((p, q) => q.year - p.year).slice(0, 14);
}
function bestBuy(s, d, want = 0) { const y = year(s); let b = null, v = -1e9; for (const k of Object.keys(PLANES)) { if (!onSale(k, y) || PLANES[k].range < d || PLANES[k].speed > 1200) continue; const S = PLANES[k].seats, n = perTick(s, k, d) * TICKS, m = (fareAt(d, y) * 0.74 * S - flightCost(s, k, d, 6, y)) * n / (listPrice(k, y) ** 0.75) * (want && S * n > want * 1.6 ? 0.4 : 1); if (m > v) { v = m; b = k; } } return b; }
const fareAt = (d, y) => 0.056 * curve(D.YIELD, y) * shape(d) * index(y) * pass(y);

/* ---------- company ---------- */
const spend = (s, c) => { s.cash -= c; s.out = (s.out || 0) + c; }, say = (s, i, t) => { s.news.unshift([s.t, i, t]); s.news.length = Math.min(s.news.length, 40); };
const yearRev = s => sum(s.hist.slice(-TICKS), h => h[1]) * (s.hist.length ? TICKS / Math.min(TICKS, s.hist.length) : 0), yearGain = s => sum(s.hist.slice(-TICKS), h => h[2]) * (s.hist.length ? TICKS / Math.min(TICKS, s.hist.length) : 0), yearPax = s => sum(s.hist.slice(-TICKS), h => h[0]) * (s.hist.length ? TICKS / Math.min(TICKS, s.hist.length) : 0);
const deptCost = (s, k) => nice(Math.max(DEPTS[k].base * 800 * 2.3 ** lvl(s, k) * index(year(s)), yearRev(s) * 0.004 * (1 + lvl(s, k) * 0.35)));
const upkeep = s => { const y = year(s), l = sum(Object.keys(DEPTS), k => lvl(s, k)); return (sum(Object.keys(DEPTS), k => (lvl(s, k) ? DEPTS[k].base * 5.5 * 1.62 ** lvl(s, k) : 0)) + 130 + sum(Object.keys(s.air), id => 11 + s.air[id] * (6 + PORTS[id].size * 2.4))) * index(y) + (s.last || 0) * l * 0.0031 + sum(s.planes, p => p.lease || listPrice(p.k, y) * (p.r ? 0.0004 : 0.0007)); };
function upDept(s, k) { const c = deptCost(s, k); if (lvl(s, k) >= 9 || s.cash < c) return false; spend(s, c); s.dep[k] = lvl(s, k) + 1; return true; }
const slots = s => 1 + Math.floor(lvl(s, 'lab') / 3), ideaList = s => IDEAS.filter(x => !s.ideas.includes(x.id) && !s.study.some(z => z.id === x.id) && x.year <= year(s) + (lvl(s, 'lab') >= 3 ? 3 : 1));
const ideaCost = (s, x) => nice(Math.max(5500 * index(year(s)) * 1.045 ** (x.year - 1950), yearRev(s) * 0.006) * (x.year > year(s) ? 1.6 : 1)), ideaTime = (s, x) => Math.max(3, Math.round(x.months * 2 * (x.year > year(s) ? 1.5 : 1) * clamp(1 - (year(s) - x.year) * 0.05, 0.5, 1) / (1 + lvl(s, 'lab') * 0.09)));
function study(s, id) { const x = IDEA[id], c = ideaCost(s, x); if (s.study.length >= slots(s) || s.cash < c || !ideaList(s).includes(x)) return false; spend(s, c); const w = ideaTime(s, x); s.study.push({ id, left: w, all: w }); return true; }
const campaign = s => nice(Math.max(4e3 * index(year(s)), yearRev(s) * 0.006)); function promote(s) { const c = campaign(s); if (s.cash < c || s.ad > s.t) return false; spend(s, c); s.fame = Math.min(100, s.fame + 6 * (1 - s.fame / 115)); s.ad = s.t + 12; return true; }
const industry = y => curve(D.TRAFFIC, y) * 1e6 * fareAt(1300, y) * 1.1;
const table = s => { const y = year(s), W = industry(y); return [...RIVALS.filter(r => !s.bought.includes(r.name) && curve(r.s, y) > 0).map(r => ({ name: r.name, icon: r.icon, v: W * curve(r.s, y) * past(y).reduce((m, h) => m * (h.reg ? 1 : h.demand), 1), r })), { name: s.name, icon: '✈️', v: yearRev(s), you: 1 }].sort((a, b) => b.v - a.v); };
const rank = s => table(s).findIndex(x => x.you) + 1, buyCost = (s, r) => nice(industry(year(s)) * curve(r.s, year(s)) * 1.15);
function acquire(s, name) {
  const r = RIVALS.find(x => x.name === name); if (!r || s.bought.includes(name) || s.bought.length >= 5) return false; const c = buyCost(s, r); if (s.cash < c) return false; spend(s, c); s.bought.push(name); if (!s.rights.includes(r.reg)) s.rights.push(r.reg);
  const y = year(s), k = bestBuy(s, 2200), n = clamp(Math.round(c * 0.4 / listPrice(k, y)), 2, 60); for (let i = 0; i < n; i++) s.planes.push({ id: s.uid++, k, born: s.t - int(2, 9) * TICKS, due: s.t, r: 0 }); s.fame = Math.min(100, s.fame + 6); say(s, r.icon, `${name} is yours, with ${n} planes.`); return n;
}
const loanMax = s => nice(Math.max(3e4 * index(year(s)), yearRev(s) * 0.45 + sum(s.planes, p => sellPrice(s, p)) * 0.35)); const borrow = (s, a) => { const v = Math.min(a || 1e18, Math.max(0, loanMax(s) - s.loan)); s.loan += v; s.cash += v; return v; }, repay = s => { const v = Math.min(s.loan, Math.max(0, s.cash)); s.loan -= v; s.cash -= v; return v; };
const poor = s => s.cash < 4e3 * index(year(s)) && yearGain(s) <= 0 && !s.job; function crop(s) { if (!s.job) s.job = 6; }

// too deep in debt: start again with the same name
const broke = s => s.cash < 0 && s.loan >= loanMax(s) * 0.9 && yearGain(s) <= 0;
function rescue(s) {
  if (!broke(s)) return false; const y = year(s); let k = null, v = 1e18; for (const q of Object.keys(PLANES)) if ((onSale(q, y) || usedOk(q, y)) && PLANES[q].seats < 190 && PLANES[q].speed < 1200 && PLANES[q].range > 1400) { const c = flightCost(s, q, 900, 8, y) / PLANES[q].seats * (1 + PLANES[q].seats / 150); if (c < v) { v = c; k = q; } }
  s.cash = 26e3 * index(y) * (y > 1965 ? 6 : 1); s.loan = 0; s.routes = []; s.planes = []; s.study = []; s.hist = []; for (let i = 0; i < 2; i++) s.planes.push({ id: s.uid++, k, born: s.t - 7 * TICKS, due: s.t, r: 0 }); for (const d in s.dep) s.dep[d] = Math.floor(s.dep[d] / 2); s.air = { [s.home]: 2 }; s.hubs = {}; s.fame = Math.max(18, s.fame - 15); s.job = 0; s.event = null; say(s, '🏦', 'The bank let you start again, with two planes and no debts.'); return k;
}

/* ---------- autopilot, from the planning department ---------- */
const canAuto = (s, k) => lvl(s, 'ops') >= { price: 1, assign: 2, gates: 3, renew: 4 }[k];
function autoPrice(s, cnt) { for (const r of s.routes) if ((r.id + s.t) % 6 === 0) { const ps = onRoute(s, r.id); if (!ps.length) continue; let b = r.price, v = -1e18; for (let i = 0; i < 5; i++) { const g = calc(s, { ...r, price: i }, ps, cnt).gain; if (g > v * (v > 0 ? 1.01 : 0.99)) { v = g; b = i; } } r.price = b; } }
function autoAssign(s, cnt) {
  let idle = free(s).filter(p => ready(s, p)); for (const r of s.routes) if (r.last && s.t - r.born > 20 && r.last.gain < 0 && (r.id + s.t) % 12 === 0) { const ps = onRoute(s, r.id); if (ps.length > 1) { ps[0].r = 0; } }
  for (const p of idle.slice(0, 6)) { let b = null, v = 0; for (const r of s.routes) { if (!fit(p.k, r.a, r.b)) continue; const ps = onRoute(s, r.id); if (ps.length && r.last && r.last.use < 0.93) continue; const g = calc(s, { ...r, known: 1 }, [...ps, p], cnt).gain - (ps.length ? calc(s, { ...r, known: 1 }, ps, cnt).gain : 0); if (g > v) { v = g; b = r; } } if (b) p.r = b.id; }
}
function autoGates(s) { for (const id in s.air) { const w = s.weekly[id] || 0; if (w > s.air[id] * GATE * 0.97 && s.cash > gateCost(s, id) * 5) addGate(s, id, 1 + Math.floor((w / GATE - s.air[id]) / 2)); } }
function renewal(s) { const y = year(s); return s.planes.filter(p => p.r && !p.lease && !p.leaving && ready(s, p) && (ageOf(s, p) > 19 || now(p.k, y) * (1 - PLANES[p.k].fuel + PLANES[p.k].fuel * fuel(y)) / (0.056 * curve(D.YIELD, y) * pass(y)) > 0.98)); }
const swapFor = (s, p) => { const r = s.routes.find(x => x.id === p.r), y = year(s), d = r ? dist(r.a, r.b) : PLANES[p.k].range * 0.6, S = PLANES[p.k].seats; let b = null, v = 1e9; for (const k of Object.keys(PLANES)) { if (!onSale(k, y) || PLANES[k].range < d || PLANES[k].speed > 1200) continue; const m = now(k, y) * (1 + Math.abs(Math.log(PLANES[k].seats / S)) * 0.9); if (m < v) { v = m; b = k; } } return b; };
function renew(s, list, keep = 0) { let n = 0; for (const p of list) { const k = swapFor(s, p); if (!k || k === p.k && ageOf(s, p) < 15) continue; const c = newPrice(s, k); if (s.cash - c < keep) break; const r = p.r; if (!addPlane(s, k, 'new')) break; const q = s.planes[s.planes.length - 1]; q.r = r; q.for = p.id; n++; p.leaving = 1; } return n; }

/* ---------- time ---------- */
function tick(s) {
  s.t++; const y = year(s), ix = index(y); s.late = Math.max(0, (s.late || 0) - 0.5);
  for (const p of s.planes) if (p.due === s.t && p.for) { const i = s.planes.findIndex(x => x.id === p.for); if (i >= 0) { s.cash += sellPrice(s, s.planes[i]); s.planes.splice(i, 1); } delete p.for; }
  const cnt = flown(s), on = {}; for (const p of s.planes) if (p.r) (on[p.r] = on[p.r] || []).push(p);
  s.weekly = {}; for (const r of s.routes) { const d = dist(r.a, r.b), w = sum(on[r.id] || [], p => (ready(s, p) ? perTick(s, p.k, d) : 0)) / 2.17 / 2 * (r.last ? Math.min(1, r.last.use * 1.12) : 1); r.thin = 1; s.weekly[r.a] = (s.weekly[r.a] || 0) + w; s.weekly[r.b] = (s.weekly[r.b] || 0) + w; }
  let pax = 0, rev = 0, cost = 0, qs = 0;
  for (const r of s.routes) {
    if (r.war && r.war < s.t) delete r.war; const x = calc(s, r, on[r.id] || [], cnt); r.last = { pax: x.pax, want: x.want, all: x.all, load: x.load, rev: x.rev, cost: x.cost, gain: x.gain, q: x.q, share: x.share, use: x.use, week: x.week, cut: x.cut, pay: x.pay }; r.sum += x.gain; r.known = Math.min(1, r.known + (x.pax ? 0.035 : -0.01)); if (r.known < 0.2) r.known = 0.2;
    pax += x.pax; rev += x.rev; cost += x.cost; qs += x.q * x.pax; if (s.t % 6 === 0) { r.h.push(Math.round(x.gain)); if (r.h.length > 24) r.h.shift(); }
  }
  if (s.mail) { rev += s.mail.pay; if (--s.mail.left <= 0) s.mail = null; }
  if (s.job) { rev += 1500 * ix; s.job--; if (!s.job) say(s, '🌾', 'The fields are dusted. You are a little richer and smell of tomatoes.'); }
  s.last = rev; const up = upkeep(s), bank = s.loan * 0.09 / TICKS; cost += up + bank; if (past(y).some(h => h.aid) && s.aid) rev += s.aid;
  s.cash += rev - cost; s.pax += pax; if (pax) s.q = s.q ? s.q * 0.93 + qs / pax * 0.07 : qs / pax; s.hist.push([Math.round(pax), Math.round(rev), Math.round(rev - cost)]); if (s.hist.length > TICKS) s.hist.shift(); s.bills = { up, bank };
  const top = 20 + lvl(s, 'ads') * 9 + Math.min(12, s.routes.length * 0.4) + (s.q > 60 ? (s.q - 60) * 0.3 : 0); s.fame = clamp(s.fame + (s.fame < top && (lvl(s, 'ads') || pax) ? 0.085 * (1 + lvl(s, 'ads') * 0.22) * (s.role === 'host' ? 1.4 : s.role === 'pilot' ? 0.7 : 1) : -0.05), 5, 100);
  for (const z of s.study) z.left--; for (const z of s.study.filter(z => z.left <= 0)) { s.ideas.push(z.id); say(s, IDEA[z.id].icon, `Now on your planes: ${IDEA[z.id].name.toLowerCase()}.`); s.done = z.id; } s.study = s.study.filter(z => z.left > 0);
  if (s.auto.price && canAuto(s, 'price')) autoPrice(s, cnt); if (s.auto.assign && canAuto(s, 'assign') && s.t % 2 === 0) autoAssign(s, cnt); if (s.auto.gates && canAuto(s, 'gates')) autoGates(s); if (s.auto.renew && canAuto(s, 'renew') && s.t % 4 === 0) renew(s, renewal(s).filter(p => !p.leaving).slice(0, 8), yearRev(s) * 0.05); if (s.auto.renew && canAuto(s, 'renew')) for (const p of free(s).filter(p => ready(s, p) && !p.lease && ageOf(s, p) > 14).slice(0, 2)) sell(s, [p.id]);
  for (const p of s.planes) if (p.due <= s.t && !s.flown.includes(p.k) && p.r) { s.flown.push(p.k); say(s, '✈️', `First flight of your first ${PLANES[p.k].name}.`); }
  if (s.t % TICKS === 0) { const h = s.hist; s.years.push([Math.floor(y) - 1, sum(h, a => a[0]), sum(h, a => a[1]), sum(h, a => a[2])]); if (s.years.length > 40) s.years.shift(); }
  const e = eraOf(y); if (e > s.era) { s.era = e; s.newEra = e; }
  HISTORY.forEach((h, i) => { if (y >= h.from && y - 1 / TICKS < h.from) { s.big = i; say(s, h.icon, h.name + '.'); if (h.aid) s.aid = 0; } else if (y >= h.to && y - 1 / TICKS < h.to) say(s, '☀️', `Over: ${h.name.toLowerCase()}.`); });
  for (const k in PLANES) if (PLANES[k].y0 > START && y >= PLANES[k].y0 && y - 1 / TICKS < PLANES[k].y0) { s.newPlane = k; say(s, '🆕', `${PLANES[k].maker} shows the ${PLANES[k].name}.`); }
  if (s.cash < 0 && s.loan < loanMax(s)) { const v = borrow(s, -s.cash + 2e3 * ix); if (v > 0) say(s, '🏦', 'The bank paid your bills. You owe them more now.'); }
  if (!s.event && s.routes.length && s.t > 16 && s.t - s.lastEvent > 15 && Math.random() < 0.055) makeEvent(s); steps(s);
}
function progress(s, k) { switch (k) { case 'routes': return s.routes.filter(r => r.last && r.last.pax > 0).length; case 'pax': return s.pax; case 'planes': return s.planes.length; case 'cities': return Object.keys(flown(s)).length; case 'regions': return new Set(s.routes.filter(r => r.last && r.last.pax > 0).flatMap(r => [PORTS[r.a].reg, PORTS[r.b].reg])).size; case 'ideas': return s.ideas.length; case 'jet': return s.flown.some(k => isJet(k)) ? 1 : 0; case 'hubs': return Object.keys(s.hubs).length; case 'rank': return rank(s); case 'quality': return s.q; case 'ssj': return s.flown.some(k => PLANES[k].speed > 1200) ? 1 : 0; } return 0; }
const isJet = k => !['2p', '4p', '4c', '4t', '2h'].includes(PLANES[k].look);
function steps(s) { while (s.step < STEPS.length) { const x = STEPS[s.step], v = progress(s, x.k); if (x.k === 'rank' ? v > x.at : v < x.at) break; const prize = nice(Math.max(3500 * index(year(s)), sum(s.hist, h => h[1]) * 0.03)); s.cash += prize; s.goal = { t: x.t, prize, win: x.k === 'rank' && x.at === 1 }; s.step++; say(s, '⭐', `Goal reached: ${x.t}.`); } }

/* ---------- events ---------- */
const evCost = (s, c) => (c ? nice(Math.max(2e3 * index(year(s)) * (c / 0.005), yearRev(s) * c)) : 0);
function makeEvent(s) { const y = year(s), ok = EVENTS.filter(e => e.id !== s.prevEvent && (!e.from || y >= e.from) && (!e.to || y <= e.to) && (!e.need || s.routes.length >= { three: 3, six: 6 }[e.need])), e = pick(ok); if (!e) return; const best = s.routes.slice().sort((a, b) => (b.last ? b.last.gain : 0) - (a.last ? a.last.gain : 0))[0], cs = Object.keys(flown(s)), rv = rivalsOn(s, best.a, best.b); if (e.id === 'war' && !rv.length) return; s.event = { id: e.id, city: pick(cs), r: best.id, rival: rv.length ? rv[0].name : 'A rival', k: pick(Object.keys(PLANES).filter(k => usedOk(k, y) && PLANES[k].y0 > y - 25)) }; s.lastEvent = s.t; s.prevEvent = e.id; }
function choose(s, i) {
  const v = s.event, e = EVENTS.find(x => x.id === v.id), o = e.opts[i], c = evCost(s, o.c), ix = index(year(s)); if (c && s.cash < c) return null; if (c) spend(s, c); s.event = null; if (o.fame) s.fame = clamp(s.fame + o.fame, 5, 100); const r = s.routes.find(x => x.id === v.r);
  switch (o.do) {
    case 'strike': if (Math.random() < 0.4) return 'They drink it, smile and fly. Lucky.'; s.late = 22; return 'They fly very, very slowly for a while. Your planes are late everywhere.';
    case 'delay': s.late = 10; return 'The geese stay for two weeks. So do your travellers.';
    case 'medal': if (Math.random() < 0.6) { s.fame = Math.min(100, s.fame + 4); return 'The photo is on every front page.'; } s.fame = Math.max(5, s.fame - 7); s.late = 8; return 'Another wheel gets stuck a week later. People start to count the wheels.';
    case 'fight': if (Math.random() < 0.7) return `After a month ${v.rival} gives up. The route is yours.`; if (r) r.war = s.t + 14; return `${v.rival} has deeper pockets than you thought. It goes on.`;
    case 'war': if (r) r.war = s.t + 24; return 'They take many of your travellers for a year. Then their money runs out.';
    case 'mail': s.mail = { pay: Math.max(700 * ix, yearRev(s) * 0.0011), left: 24 }; return 'A sack of letters under every seat, and money every month for a year.';
    case 'games': if (r) for (const x of s.routes) if (x.a === v.city || x.b === v.city) x.known = 1; s.fame = Math.min(100, s.fame + 9); return 'Your planes carry the flame, the athletes and one very nervous horse.';
    case 'cheap': { const p = nice(usedPrice(s, v.k) * 1.5); if (s.cash < p) return 'The bank shakes its head. Another airline takes them.'; spend(s, p); for (let j = 0; j < 3; j++) s.planes.push({ id: s.uid++, k: v.k, born: s.t - usedAge(v.k, year(s)) * TICKS, due: s.t + 1, r: 0 }); return `Three ${PLANES[v.k].name} for ${'$' + Math.round(p).toLocaleString('en-US')}. There was a scorpion in one of them.`; }
    case 'captain': s.late = 0; return 'She is never late. The others try to keep up.';
    case 'pretzel': s.cash += Math.max(3e3 * ix, yearRev(s) * 0.006); s.fame = Math.max(5, s.fame - 3); return 'It works. A man in row 14 counts his pretzels and writes to the newspaper.';
  }
  return o.say || 'Done.';
}

/* ---------- start ---------- */
const homes = () => IDS.filter(a => IDS.filter(b => b !== a && dist(a, b) >= 120 && fit('dc3', a, b) && PORTS[b].reg === PORTS[a].reg).length >= 4);
const chance = id => { const v = IDS.filter(b => b !== id && dist(id, b) >= 120 && dist(id, b) < 2300).map(b => pair(id, b, 1951)).sort((a, b) => b - a).slice(0, 5); return sum(v, x => x) / 5; }, ease = id => { const c = chance(id); return c > 55e3 ? 0 : c > 15e3 ? 1 : 2; };
function newState(name = 'Blue Heron Air', role = 'pilot', home = 'IST', look = {}) {
  const s = { v: 1, name, role, home, look: { body: 0, tail: 3, stripe: 1, sign: 1, trim: 9, ...look }, t: 0, cash: 24e3, loan: 0, air: { [home]: 2 }, hubs: {}, rights: [PORTS[home].reg], routes: [], planes: [], ideas: [], study: [], dep: {}, serv: { meal: 1, crew: 1, bags: 1, clean: 1 }, auto: {}, fame: role === 'planner' ? 14 : 22, q: 0, pax: 0, late: 0, hist: [], years: [], news: [], bought: [], flown: ['dc3'], weekly: {}, step: 0, era: 0, lastEvent: 0, uid: 1, job: 0, ad: 0 };
  s.boost = clamp((52e3 / Math.max(300, chance(home))) ** 0.85, 1, 22); for (let i = 0; i < 2; i++) s.planes.push({ id: s.uid++, k: 'dc3', born: -6 * TICKS, due: 0, r: 0 }); return s;
}
const restore = o => { const s = { ...newState(o.name, o.role, o.home), ...o }; return s; };
const api = { year, curve, index, nice, eraOf, past, dist, pair, fare, fareAt, fuel, rivalsOn, hours, unit, now, listPrice, newPrice, usedPrice, usedAge, usedOk, onSale, leaseCost, delivery, ageOf, market, soon, fit, lvl, fx, addPlane, sellPrice, sell, ready, free, portCost, gateCost, GATE, rightsCost, hubCost, flown, openPort, addGate, getRights, makeHub, punctual, quality, perHead, perTick, flightCost, maxRoutes, calc, routeOf, missing, routeCost, newRoute, dropRoute, onRoute, assign, unassign, forecast, ideasFor, bestBuy, yearRev, yearGain, yearPax, deptCost, upkeep, upDept, slots, ideaList, ideaCost, ideaTime, study, campaign, promote, table, rank, buyCost, acquire, loanMax, borrow, repay, poor, crop, broke, rescue, renewList: renewal, canAuto, renewal, swapFor, renew, tick, progress, isJet, evCost, choose, chance, ease, homes, market2, newState, restore, IDS, IDEA };
if (typeof module !== 'undefined') module.exports = api; else root.Engine = api;
})(this);
