(function (root) {
const D = typeof module !== 'undefined' ? require('./data.js') : root.Data;
const { AISLES, AISLE, GOODS, GOOD, WEEK, YLEN, MLEN, CALENDAR, RANDOM, TIERS, BAY, SLOTS, PRICES, COVER, SHOPPERS, STAFF, UPGRADES, HELPERS, FORMATS, PLACES, RIVALS, EVENTS, STEPS } = D;
const TICKS = 84;                 // ten-minute steps from 08:00 to 22:00
const rand = (a, b) => a + Math.random() * (b - a);
const int = (a, b) => Math.floor(rand(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const gauss = () => Math.random() + Math.random() + Math.random() - 1.5;
// how busy each ten minutes is: a bump at noon, a bigger one after work
const HOURS = Array.from({ length: TICKS }, (_, i) => { const h = 8 + i / 6; return 0.35 + 0.75 * Math.exp(-((h - 12.3) ** 2) / 3.5) + 1.25 * Math.exp(-((h - 18.2) ** 2) / 4.2); });
const HSUM = HOURS.reduce((a, b) => a + b, 0), HPEAK = Math.max(...HOURS) / HSUM;

const up = (s, k) => s.up[k] || 0;
const tier = s => TIERS[s.tier];
const doy = d => d % YLEN;
const date = d => ({ year: 1 + Math.floor(d / YLEN), month: Math.floor(doy(d) / MLEN), day: doy(d) % MLEN + 1, wd: d % 7 });
const bays = (s, a) => (s.a[a] ? s.a[a].bays : 0);
const usedBays = s => AISLES.reduce((t, a) => t + bays(s, a.id), 0);
const open = s => AISLES.filter(a => a.tier <= s.tier);
const has = (s, k) => !!s.help[k];
const takings = s => s.hist.length ? s.hist.slice(-7).reduce((t, h) => t + h[0], 0) / Math.min(7, s.hist.length) : tier(s).foot * tier(s).items * 40;

/* ---------- what people want today ---------- */
const CENTER = { w: 5, p: 35, s: 65, a: 95 };
const WAVE = {}; for (const c in CENTER) WAVE[c] = Array.from({ length: YLEN }, (_, i) => Math.cos(2 * Math.PI * (i - CENTER[c]) / YLEN));
const seasonPull = (g, d) => { let t = 0; const i = doy(d); for (const c of g.tags) { const w = WAVE[c]; if (w) t += w[i]; } return t; };
const count = (g, tag) => { let n = 0; for (const c of g.tags) if (c === tag) n++; return n; };
function occasions(s, d) {
  const o = CALENDAR.filter(e => doy(d) >= e.from && doy(d) <= e.to);
  for (const w of s.wx) if (d >= w.from && d <= w.to) o.push({ ...RANDOM[w.tag], tag: w.tag });
  return o;
}
function mult(s, g, d, occ = occasions(s, d)) {
  let m = Math.exp(seasonPull(g, d) * 0.42);
  for (const e of occ) { const n = count(g, e.tag); if (n) m *= 1 + n * e.k; }
  if (s.viral && s.viral.id === g.id && d >= s.viral.from && d <= s.viral.to) m *= 4;
  if (s.flyer && d <= s.flyer.to && s.flyer.items.includes(g.id)) m *= 2.1;
  return m;
}
const cal = (s, d, n) => {   // what is coming up in the next n days
  const out = [];
  for (const e of CALENDAR) { let k = e.from - doy(d); if (k < 0) k += YLEN; if (k > 0 && k <= n) out.push({ ...e, in: k, len: e.to - e.from + 1 }); }
  for (const w of s.wx) if (w.from > d) out.push({ ...RANDOM[w.tag], tag: w.tag, in: w.from - d, len: w.to - w.from + 1 });
  return out.sort((a, b) => a.in - b.in);
};

/* ---------- prices ---------- */
const scale = s => 1 - Math.min(0.06, s.branches.length * 0.0025);
const shock = (s, a) => s.shock[a] ? s.shock[a].f : 1;
const freshCost = (g, d) => AISLE[g.aisle].fresh ? Math.exp(-seasonPull(g, d) * 0.2) : 1;
// what the wholesaler asks today
function wholesale(s, g) {
  const a = s.a[g.aisle];
  return g.cost * freshCost(g, s.day) * s.p[g.id].m * shock(s, g.aisle) * scale(s) * (a && a.own ? 0.94 : 1) * (g.aisle === 'bakery' && up(s, 'oven') ? 0.75 : 1);
}
// what a normal shop charges: follows wholesale prices a few days late
const usual = (s, g) => g.cost * freshCost(g, s.day) * s.p[g.id].ms * AISLE[g.aisle].markup;
const tidy = v => v < 20 ? Math.round(v * 2) / 2 : v < 200 ? Math.round(v) : v < 2000 ? Math.round(v / 5) * 5 : Math.round(v / 50) * 50;
const onFlyer = (s, id) => !!s.flyer && s.day <= s.flyer.to && s.flyer.items.includes(id);
function price(s, g) {
  const a = s.a[g.aisle];
  return Math.max(0.5, tidy(usual(s, g) * PRICES[a ? a.price : 1].f * (s.match >= s.day ? 0.92 : 1) * (onFlyer(s, g.id) ? 0.8 : 1)));
}
// how expensive people think you are: they only remember some aisles well
function image(s) {
  let t = 0, w = 0;
  for (const a of AISLES) if (bays(s, a.id)) { const k = a.w * a.kvi * a.kvi; t += k * PRICES[s.a[a.id].price].feel; w += k; }
  return (w ? t / w : 1) * (s.match >= s.day ? 0.94 : 1);
}

/* ---------- shelves ---------- */
const slotsOf = (s, a) => Math.min(AISLE[a].items.length, bays(s, a) * SLOTS);
const onSale = new WeakMap();     // what each aisle sells, worked out once until something is added or taken off
function listed(s, a) {
  let c = onSale.get(s); if (!c) onSale.set(s, c = {});
  return (c[a] || (c[a] = AISLE[a].items.filter(g => s.p[g.id].on))).slice();
}
function shelfCap(s, g) {
  const a = s.a[g.aisle]; if (!a || !a.bays) return 0;
  return Math.max(4, Math.round(BAY * a.bays * (1 + 0.3 * a.fix) / Math.max(1, listed(s, g.aisle).length) / g.size ** 0.7));
}
const lifeOf = (s, g) => g.life ? Math.round(g.life * (up(s, 'coldroom') && (AISLE[g.aisle].cold || AISLE[g.aisle].fresh) ? 1.4 : 1)) : 0;
const storeCap = s => tier(s).store * (1 + 0.35 * up(s, 'racks')) + usedBays(s) * BAY;
const volume = s => GOODS.reduce((t, g) => t + s.p[g.id].n * g.size, 0);
function addStock(s, g, q, cost, day = s.day) {
  const p = s.p[g.id]; q = Math.round(q); if (q <= 0) return;
  p.c = (p.c * p.n + cost * q) / (p.n + q); p.n += q;
  const exp = g.life ? day + lifeOf(s, g) - 1 : 1e9, last = p.b[p.b.length - 1];
  if (last && last[1] === exp) last[0] += q; else p.b.push([q, exp]);
  p.b.sort((a, b) => a[1] - b[1]);
}
function drop(p, q) {
  q = Math.min(q, p.n); p.n -= q;
  while (q > 0 && p.b.length) { const k = Math.min(q, p.b[0][0]); p.b[0][0] -= k; q -= k; if (!p.b[0][0]) p.b.shift(); }
  p.sh = Math.min(p.sh, p.n);
}
function sell(p) {   // people reach for the freshest one at the back
  const l = p.b.length; if (l > 1 && Math.random() < 0.5) { p.n--; if (!--p.b[l - 1][0]) p.b.pop(); p.sh = Math.min(p.sh, p.n); } else drop(p, 1);
}
const fill = s => { for (const g of GOODS) { const p = s.p[g.id]; p.sh = p.on ? Math.min(p.n, shelfCap(s, g)) : 0; } };

function setOn(s, g, on) {
  const p = s.p[g.id]; if (p.on === on) return;
  p.on = on; onSale.delete(s);
  if (on) { p.e = guess(s, g, s.day); p.mu = mult(s, g, s.day); }
  else if (p.n) { const back = p.n * p.c * 0.7; s.cash += back; s.today.other += back - p.n * p.c; s.today.back += p.n * p.c; drop(p, p.n); }
}
// choose the best sellers for the coming days
function autoRange(s, id, lead = 0) {
  const a = s.a[id]; if (!a || a.pick) return;
  const occ = [1, 3].map(k => [s.day + k + lead, occasions(s, s.day + k + lead)]);
  const score = g => g.pop * occ.reduce((t, [d, o]) => t + mult(s, g, d, o), 0) * (s.p[g.id].on ? 1.2 : 1);
  const best = AISLE[id].items.slice().sort((x, y) => score(y) - score(x)).slice(0, slotsOf(s, id));
  for (const g of AISLE[id].items) if (!best.includes(g)) setOn(s, g, false);
  for (const g of best) setOn(s, g, true);
}
// what a product would need to get going, and putting it on the shelf with that first order
const free = (s, a) => slotsOf(s, a) - listed(s, a).length;
function firstOrder(s, g) {
  const life = lifeOf(s, g), day = guess(s, g, s.day + 1) * 0.9, q = Math.max(2, Math.round(day * Math.min(2, life ? Math.max(1, life * 0.6) : 2))), c = wholesale(s, g);
  return { q, day, c, cost: Math.round(q * c) };
}
function addGood(s, id) {
  const g = GOOD[id], p = s.p[id]; if (p.on || !s.a[g.aisle] || free(s, g.aisle) < 1) return false;
  const o = firstOrder(s, g); setOn(s, g, true);
  if (o.cost <= s.cash && o.q * g.size <= storeCap(s) - volume(s)) { s.cash -= o.cost; addStock(s, g, o.q, o.c); }   // otherwise it comes with tonight's order
  fill(s); wipe(s); return true;
}
function dropGood(s, id) { if (!s.p[id].on) return false; setOn(s, GOOD[id], false); fill(s); wipe(s); return true; }
const earns = (s, g) => firstOrder(s, g).day * (price(s, g) - wholesale(s, g));
const ideas = (s, a) => AISLE[a].items.filter(g => !s.p[g.id].on).sort((x, y) => earns(s, y) - earns(s, x));
function fillEmpty(s, only) {
  let n = 0;
  for (const a of open(s)) if (bays(s, a.id) && (!only || a.id === only)) for (const g of ideas(s, a.id).sort((x, y) => y.pop * mult(s, y, s.day + 2) - x.pop * mult(s, x, s.day + 2)).slice(0, free(s, a.id))) if (addGood(s, g.id)) n++;
  return n;
}
function toggle(s, id) {
  const g = GOOD[id], a = s.a[g.aisle]; if (!a) return false;
  if (!s.p[id].on && listed(s, g.aisle).length >= slotsOf(s, g.aisle)) return false;
  a.pick = 1; setOn(s, g, !s.p[id].on); fill(s); return true;
}
function setPick(s, id, manual) { s.a[id].pick = manual ? 1 : 0; if (!manual) { autoRange(s, id); fill(s); } }

const bayCost = (s, id) => Math.round(AISLE[id].fit * (1 + s.tier * 0.5));
function setBays(s, id, n) {
  const a = AISLE[id]; if (a.tier > s.tier || n < 0) return false;
  const now = bays(s, id), d = n - now;
  if (d > 0) {
    if (usedBays(s) + d > tier(s).bays) return false;
    const fresh = Math.max(0, n - (s.a[id] ? s.a[id].paid : 0)), c = fresh * bayCost(s, id);
    if (c > s.cash) return false;
    s.cash -= c; s.today.invest += c;
  }
  if (!s.a[id]) s.a[id] = { bays: 0, price: 1, cover: 1, fix: 0, own: 0, pick: 1, paid: 0 };
  s.a[id].bays = n; s.a[id].paid = Math.max(s.a[id].paid, n);
  if (s.a[id].pick) { const l = listed(s, id).sort((x, y) => x.pop - y.pop); while (l.length > slotsOf(s, id)) setOn(s, l.shift(), false); }
  else autoRange(s, id);
  fill(s); wipe(s); return true;
}
// Split the floor between aisles the way seats are split between parties: by demand, one bay at a time
function plan(s) {
  const want = open(s).map(a => {
    const m = a.items.reduce((t, g) => t + g.pop * mult(s, g, s.day + 3) * g.size ** 0.4, 0) / a.pop;
    return { id: a.id, v: a.w * m * (a.counter ? 0.9 : 1), n: 0, max: Math.ceil(a.items.length / SLOTS) * 3 };
  });
  for (let i = 0; i < tier(s).bays; i++) {
    const best = want.filter(w => w.n < w.max).sort((x, y) => y.v / (y.n + 0.35) - x.v / (x.n + 0.35))[0];
    if (best) best.n++;
  }
  return want;
}
const planCost = (s, w = plan(s)) => w.reduce((t, x) => t + Math.max(0, x.n - (s.a[x.id] ? s.a[x.id].paid : 0)) * bayCost(s, x.id), 0);
function applyPlan(s) {
  const w = plan(s); if (planCost(s, w) > s.cash) return false;
  for (const x of w) if (x.n < bays(s, x.id)) setBays(s, x.id, x.n);
  for (const x of w) if (x.n > bays(s, x.id)) setBays(s, x.id, x.n);
  return true;
}

/* ---------- customers ---------- */
const variety = s => { let t = 0, w = 0; for (const a of open(s)) { w += a.w; t += a.w * Math.min(1, listed(s, a.id).length / Math.min(a.items.length, 12)); } return t / w; };
function footfall(s, d = s.day) {
  let f = tier(s).foot * (0.45 + s.rep / 100) * WEEK[d % 7] * image(s) ** -2 * (0.72 + 0.28 * variety(s));
  for (const e of occasions(s, d)) f *= e.tag === 'H' && up(s, 'aircon') ? 1.1 : e.foot;
  f *= 1 + 0.05 * up(s, 'scooter') + 0.06 * up(s, 'loyalty') + 0.08 * up(s, 'parking') + 0.12 * up(s, 'online');
  if (s.flyer && d <= s.flyer.to) f *= 1 + s.flyer.pull;
  if (s.rivalWar >= d) f *= 0.82;
  if (s.fame >= d) f *= 1.2;
  const lim = tier(s).foot * 2;   // a shop can only get so crowded
  f = lim * (1 - Math.exp(-f / lim)) * 1.15;
  return f * Math.min(1, 0.6 + (s.day - s.born) * 0.05);   // the first week, people are still finding you
}
const cacheOf = new WeakMap();
const wipe = s => cacheOf.delete(s);
function today(s) {
  let c = cacheOf.get(s);
  if (c && c.day === s.day) return c;
  const occ = occasions(s, s.day), A = {};
  let all = 0, mine = 0;
  for (const a of open(s)) {
    let t = 0; const cum = a.items.map(g => t += g.pop * mult(s, g, s.day, occ)), b = bays(s, a.id);
    const crew = a.counter ? Math.min(1, 0.35 + 0.65 * s.staff.counter / Math.max(1, counters(s))) : 1;
    A[a.id] = { a, cum, t, w: a.w * (t / a.pop) ** 0.8 * (b ? (1 + 0.05 * s.a[a.id].fix) * crew : 0.2) * (a.id === 'bakery' && up(s, 'oven') ? 1.2 : 1) };
    all += a.w; if (b) mine += a.w;
  }
  const list = Object.values(A);
  const types = SHOPPERS.map(k => { let t = 0; return { k, cum: list.map(x => t += x.w * (k.fav[x.a.id] || 1)), t }; });
  // holidays make baskets bigger as well as different
  const buzz = list.reduce((t, x) => t + x.w, 0) / Math.max(1, list.reduce((t, x) => t + (bays(s, x.a.id) ? x.a.w : x.a.w * 0.2), 0));
  c = { day: s.day, A, list, types, foot: footfall(s), items: tier(s).items * (0.4 + 0.6 * mine / all) * (1 + 0.04 * up(s, 'loyalty')) * clamp(buzz, 0.8, 1.7),
    sh: SHOPPERS.reduce((t, k) => t + k.share, 0) };
  cacheOf.set(s, c); return c;
}
const at = (cum, t) => { const r = Math.random() * t; for (let i = 0; i < cum.length; i++) if (r < cum[i]) return i; return cum.length - 1; };
// units a product should sell on a day, before we have seen it sell
function guess(s, g, d) {
  const all = open(s).reduce((t, a) => t + a.w * (bays(s, a.id) ? 1 : 0.2), 0), a = AISLE[g.aisle];
  const on = listed(s, g.aisle).reduce((t, x) => t + x.pop, 0) || a.pop;
  return footfall(s, d) * tier(s).items * 0.85 * a.w / all * g.pop / Math.max(on, a.core * 0.6) * mult(s, g, d);
}

const counters = s => AISLES.reduce((t, a) => t + (a.counter ? Math.ceil(bays(s, a.id) / 3) : 0), 0);
const speed = s => 58 * (up(s, 'scanner') ? 1.35 : 1) * (s.mood >= s.day ? 1.12 : 1) * (s.grump >= s.day ? 0.88 : 1);
const tills = s => Math.min(tier(s).reg, s.staff.cashier + 1) + 2 * up(s, 'selfpay');   // you always run one yourself
function needStaff(s) {
  const f = footfall(s, s.day + 1), items = today(s).items;
  return { cashier: clamp(Math.ceil(f * HPEAK * items * 1.05 / speed(s)) - 1 - 2 * up(s, 'selfpay'), 0, tier(s).reg - 1),
    stocker: Math.max(0, Math.ceil((f * items * 0.55 / TICKS - 4) / 14 - 0.35)), cleaner: Math.max(0, Math.ceil((f - 190) / 330 - 0.3)), counter: counters(s) };
}
function hire(s, k, d) {
  const max = k === 'cashier' ? tier(s).reg - 1 : 99;
  if (s.staff[k] + d < 0 || s.staff[k] + d > max) return false;
  s.staff[k] += d; wipe(s); return true;
}

// ten minutes in the shop. Returns the customers who came in, so the screen can show some of them
function tick(s) {
  const c = today(s), T = s.today, out = [];
  const exact = c.foot * HOURS[s.tick] / HSUM * rand(0.8, 1.2) + s.frac, n = Math.floor(exact); s.frac = exact - n;
  const cap = speed(s) * tills(s);
  for (let i = 0; i < n; i++) {
    const ty = c.types[at(cumShare, cumShare[cumShare.length - 1])], k = ty.k, wait = s.queue / cap;
    const v = { k: k.id, aisles: [], miss: null, spent: 0 };
    if (wait > rand(1.6, 3.6)) { T.left++; T.sat += 15; T.seen++; v.left = 1; out.push(v); continue; }
    const want = Math.max(1, Math.round(c.items * k.items * rand(0.5, 1.5)));
    let got = 0, missed = 0, dear = 0;
    for (let j = 0; j < want; j++) {
      const x = c.list[at(ty.cum, ty.t)], id = x.a.id;
      if (!bays(s, id)) { missed += 0.3; T.noaisle[id] = (T.noaisle[id] || 0) + 1; continue; }
      let g = x.a.items[at(x.cum, x.t)], p = s.p[g.id];
      if (!p.on) { if (Math.random() < 0.28 * Math.min(1, 15 / x.a.items.length)) { missed += 0.4; continue; } g = swap(s, x, false, g); if (!g) { missed++; continue; } p = s.p[g.id]; }
      p.w++;
      if (p.sh < 1) { p.l++; T.lost++; missed++; if (!v.miss) v.miss = g.icon; if (Math.random() < 0.5) continue; g = swap(s, x, true, g); if (!g) continue; p = s.p[g.id]; missed -= 0.6; }
      const pr = price(s, g), rel = pr / Math.max(0.5, usual(s, g)) - 1;
      if (rel > 0) dear += rel * k.sens * AISLE[id].kvi / 2;
      if (Math.random() < Math.max(0, rel) * 1.7 * k.sens) continue;
      p.sh--; sell(p); p.s++; got++;
      s.cash += pr; T.sales += pr; T.cogs += p.c; v.spent += pr;
      const r = T.by[id] || (T.by[id] = [0, 0]); r[0] += pr; r[1] += pr - p.c;
      if (v.aisles.length < 4 && !v.aisles.includes(id)) v.aisles.push(id);
    }
    s.queue += got; T.items += got; T.seen++; s.served++;
    if (up(s, 'cafe') && Math.random() < 0.12) { s.cash += 60; T.sales += 60; T.cogs += 18; }
    let sat = 72 - 62 * missed / want - 34 * Math.max(0, wait - 0.4) - 130 * dear / want + (s.clean - 80) * 0.25 + (1 - image(s)) * 60;
    sat += 3 * up(s, 'light') + 4 * up(s, 'aircon') + 4 * up(s, 'cafe') + 2 * up(s, 'loyalty') + 6 * variety(s);
    T.sat += clamp(sat, 0, 100);
    out.push(v);
  }
  s.queue = Math.max(0, s.queue - cap); T.queue = Math.max(T.queue, s.queue / cap);
  s.clean = clamp(s.clean - n * 45 / (190 + 330 * s.staff.cleaner), 15, 100);
  // stockers refill the emptiest shelves first
  let hands = 4 + 14 * s.staff.stocker;
  if (s.tick % 2 === 0) {
    hands *= 2;
    const low = []; for (const g of GOODS) { const p = s.p[g.id]; if (p.on && p.n > p.sh) { const cp = shelfCap(s, g); if (p.sh < cp * 0.7) low.push([p.sh / cp, p, cp]); } }
    low.sort((a, b) => a[0] - b[0]);
    for (const [, p, cp] of low) { const q = Math.min(hands, cp - p.sh, p.n - p.sh); p.sh += q; hands -= q; if (hands <= 0) break; }
  }
  if (up(s, 'sticker') && s.tick === 66) stickers(s);
  s.tick++;
  if (s.ev && s.tick === s.ev.at && !s.event) { s.event = s.ev; s.ev = null; }
  if (s.tick >= TICKS) closeDay(s);
  return out;
}
const cumShare = (() => { let t = 0; return SHOPPERS.map(k => t += k.share); })();
function swap(s, x, stocked, want) {   // take something similar from the same aisle
  const o = stocked ? listed(s, x.a.id).filter(g => s.p[g.id].sh > 0) : listed(s, x.a.id); if (!o.length) return null;
  let t = 0; const cum = o.map(g => t += g.pop), g = o[at(cum, t)];
  return Math.random() < 2 * want.cost / g.cost ? g : null;   // nobody buys a lobster because the sardines are gone
}
function stickers(s) {
  for (const g of GOODS) if (g.life) { const p = s.p[g.id]; let q = 0; for (const b of p.b) if (b[1] <= s.day) q += b[0];
    q = Math.floor(q * 0.75 - p.e * 0.12); if (q > 0) { const pr = q * price(s, g) * 0.5; s.cash += pr; s.today.sales += pr; s.today.cogs += q * p.c; s.today.sticker += pr; drop(p, q); } }
}

/* ---------- the end of the day ---------- */
const blank = () => ({ sales: 0, cogs: 0, waste: 0, wages: 0, rent: 0, promo: 0, other: 0, back: 0, invest: 0, branch: 0, interest: 0, seen: 0, left: 0, items: 0, lost: 0, sat: 0, queue: 0, sticker: 0, by: {}, noaisle: {}, bin: {} });
const wages = s => Object.keys(STAFF).reduce((t, k) => t + s.staff[k] * STAFF[k].wage, 0) + Object.keys(HELPERS).reduce((t, k) => t + (has(s, k) ? helperWage(s, k) : 0), 0);
const helperWage = (s, k) => HELPERS[k].wage * [1, 2, 4, 8, 14][s.tier];
const rent = s => Math.round((tier(s).rent + AISLES.reduce((t, a) => t + (a.cold ? bays(s, a.id) * 45 : 0), 0)) * (up(s, 'solar') ? 0.75 : 1));
const profitOf = t => t.sales - t.cogs - t.waste - t.wages - t.rent - t.promo + t.other + t.branch - t.interest;
const say = (s, icon, text) => { s.news.unshift([s.day, icon, text]); s.news.length = Math.min(s.news.length, 24); };

function forecast(s, g, d) {
  const p = s.p[g.id], base = p.e / WEEK[(s.day) % 7 === 0 ? 0 : 3] * WEEK[d % 7];
  return Math.max(0.3, has(s, 'buyer') ? base * mult(s, g, d) / Math.max(0.05, p.mu) : base);
}
function wanted(s, g) {   // how much to order tonight for tomorrow
  const p = s.p[g.id], a = s.a[g.aisle], life = lifeOf(s, g), tom = s.day + 1;
  let days = COVER[a.cover].days; if (life) days = Math.min(days, Math.max(1.1, life * 0.62));
  let need = 0; for (let i = 0; i < Math.ceil(days); i++) need += forecast(s, g, tom + i) * Math.min(1, days - i);
  let ok = 0; for (const b of p.b) if (b[1] > s.day) ok += b[0];
  return Math.max(0, Math.ceil(need * 1.06 + 0.5) - ok);
}
function orders(s) {
  const list = []; let bill = 0, vol = 0;
  for (const g of GOODS) if (s.p[g.id].on) { const q = wanted(s, g); if (q) { const c = wholesale(s, g); list.push([g, q, c]); bill += q * c; vol += q * g.size; } }
  return { list, bill, vol };
}
function deliver(s) {
  if (s.late === s.day) { say(s, '🚚', 'No delivery this morning: the lorry is still being repaired.'); return; }
  const o = orders(s), room = Math.max(0, storeCap(s) - volume(s));
  let k = Math.min(1, o.vol ? room / o.vol : 1, o.bill ? Math.max(0, s.cash) / o.bill : 1);
  if (k < 0.97 && o.bill) say(s, k * o.bill > s.cash * 0.98 ? '💸' : '📦', k * o.bill > s.cash * 0.98 ? 'Not enough cash for the whole order. Some shelves will run low.' : 'The stockroom is full, so part of the order was refused.');
  for (const [g, q, c] of o.list) { const n = k < 1 ? Math.floor(q * k + Math.random()) : q, pay = n * c; if (pay > s.cash) continue; s.cash -= pay; addStock(s, g, n, c, s.day + 1); }
}

function closeDay(s) {
  const T = s.today;
  // bin what is past its date
  for (const g of GOODS) if (g.life) { const p = s.p[g.id]; let q = 0; for (const b of p.b) if (b[1] <= s.day) q += b[0]; if (q) { T.waste += q * p.c; T.bin[g.id] = q; drop(p, q); } }
  if (s.neardate) { T.waste *= 0.6; s.neardate = 0; }
  for (const g of GOODS) { const p = s.p[g.id]; if (p.on) { const seen = p.w / WEEK[s.day % 7], a = s.day - s.born < 6 ? 0.5 : 0.3; p.e += (seen - p.e) * a; p.mu += (mult(s, g, s.day) - p.mu) * a; p.y = [p.w, p.s, p.l]; } p.w = p.s = p.l = 0; }
  T.wages = wages(s); T.rent = rent(s); T.interest = Math.round(s.loan * 0.0015);
  const br = branchDay(s); T.branch = br.profit; T.chain = br.rev;
  s.cash += T.branch - T.wages - T.rent - T.interest;
  const sat = T.seen ? T.sat / T.seen : 60;
  T.score = sat; s.rep = clamp(s.rep + (sat - 3 - s.tier * 1.5 - s.rep) * 0.06, 1, 100);
  if (T.left > T.seen * 0.04) say(s, '😤', `${T.left} customers saw the queue and walked out.`);
  s.hist.push([Math.round(T.sales), Math.round(profitOf(T)), T.seen, Math.round(s.rep * 10) / 10, Math.round(T.sales + T.chain)]); if (s.hist.length > YLEN) s.hist.shift();
  s.best = Math.max(s.best, T.sales); s.bestProfit = Math.max(s.bestProfit, profitOf(T)); s.total += T.sales;
  s.queue = 0; s.clean = Math.min(100, s.clean + 45);
  s.last = { ...T, day: s.day };
  if (s.cash < 0) { const need = Math.ceil(-s.cash / 1e3) * 1e3 + Math.round(takings(s) * 0.4); s.loan += need; s.cash += need; say(s, '🏦', 'The bank covered your bills with a loan.'); }

  market(s); wx(s);
  if (has(s, 'planner') && doy(s.day + 1) % MLEN === 0 && applyPlan(s)) fillEmpty(s);
  if ((s.day + 1) % 3 === 0) for (const a of open(s)) if (bays(s, a.id)) autoRange(s, a.id);
  if (has(s, 'foreman')) Object.assign(s.staff, needStaff(s));
  if (s.flyer && s.day + 1 > s.flyer.to) { const f = s.flyer; s.flyer = null; if (has(s, 'adman')) printFlyer(s, flyerIdeas(s), true); else say(s, '📰', 'Your flyer has ended.'); s.oldFlyer = f.items; }
  else if (!s.flyer && has(s, 'adman')) printFlyer(s, flyerIdeas(s), true);
  deliver(s);
  s.day++; s.tick = 0; s.today = blank(); wipe(s); fill(s);
  dealsOf(s); if (has(s, 'scout')) for (const d of s.deals.slice()) if (d.off >= 0.22) buyDeal(s, d, 1);
  if (!s.ev && !s.event && s.day - s.born > 4 && Math.random() < 0.17) { const e = rollEvent(s); if (e) s.ev = e; }
  for (const e of occasions(s, s.day)) if (!occasions(s, s.day - 1).some(x => x.tag === e.tag)) say(s, e.icon, `${e.name} starts today. People want ${e.hint}.`);
  steps(s);
}
function market(s) {
  for (const g of GOODS) {
    const p = s.p[g.id], v = AISLE[g.aisle].fresh ? 0.07 : 0.022;
    p.m = clamp(p.m * Math.exp(gauss() * v) + (1 - p.m) * 0.06, 0.7, 1.45);
    p.ms += (p.m * (s.hold >= s.day && g.aisle === 'produce' ? 1 : shock(s, g.aisle)) - p.ms) * 0.22;
  }
  for (const k in s.shock) if (s.shock[k].to <= s.day) { delete s.shock[k]; say(s, '⚖️', `${AISLE[k].name}: wholesale prices are back to normal.`); }
  if (Math.random() < 0.045) { const a = pick(open(s)); if (!s.shock[a.id]) { const f = Math.random() < 0.55 ? rand(1.1, 1.24) : rand(0.8, 0.91); s.shock[a.id] = { f, to: s.day + int(8, 18) }; say(s, f > 1 ? '📈' : '📉', `${a.name}: wholesale prices ${f > 1 ? 'up' : 'down'} ${Math.round(Math.abs(f - 1) * 100)}%.`); } }
}
function wx(s) {
  const d = s.day + 1, o = doy(d + 2); s.wx = s.wx.filter(w => w.to >= d);
  if (s.wx.length) return;
  const add = (tag, len) => { s.wx.push({ tag, from: d + 1, to: d + len }); say(s, RANDOM[tag].icon, `${RANDOM[tag].name} expected the day after tomorrow. People will want ${RANDOM[tag].hint}.`); };
  if (o > 52 && o < 82 && Math.random() < 0.1) add('H', RANDOM.H.len);
  else if ((o > 112 || o < 18) && Math.random() < 0.1) add('C', RANDOM.C.len);
  else if (Math.random() < 0.05) add('M', 1);
}

/* ---------- wholesale deals, holiday stock, flyers ---------- */
function dealsOf(s) {
  s.deals = [];
  const pool = GOODS.filter(g => s.p[g.id].on && (!g.life || g.life >= 12)); if (!pool.length) return;
  for (let i = 0, n = int(1, 3); i < n; i++) { const g = pick(pool); if (!s.deals.some(d => d.id === g.id)) s.deals.push({ id: g.id, off: Math.round(rand(0.16, 0.42) * 100) / 100 }); }
}
const DEAL_DAYS = [5, 12, 25];
function dealLot(s, d, i) {
  const g = GOOD[d.id], life = lifeOf(s, g), q = Math.max(6, Math.round(s.p[g.id].e * Math.min(DEAL_DAYS[i], life ? life * 0.6 : 99))), c = wholesale(s, g) * (1 - d.off);
  return { q, cost: Math.round(q * c), c, vol: q * g.size };
}
function buyDeal(s, d, i) {
  const l = dealLot(s, d, i); if (l.cost > s.cash || l.vol > storeCap(s) - volume(s)) return false;
  s.cash -= l.cost; addStock(s, GOOD[d.id], l.q, l.c); fill(s); s.deals = s.deals.filter(x => x !== d && x.id !== d.id); return true;
}
// goods worth stocking up on before an occasion. size 0.5, 1 or 1.5 of what we expect to sell
function prep(s, e, size) {
  const list = []; let cost = 0, vol = 0;
  for (const a of open(s)) if (bays(s, a.id)) for (const g of a.items) {
    const n = count(g, e.tag); if (!n || (g.life && lifeOf(s, g) < e.in + 2)) continue;
    if (!s.p[g.id].on && s.a[a.id].pick) continue;   // you choose what is on the shelves
    const p = s.p[g.id], days = Math.min(e.len, g.life ? lifeOf(s, g) - e.in : 99);
    const base = p.on ? p.e / Math.max(0.05, p.mu) * mult(s, g, s.day + e.in) : guess(s, g, s.day + e.in) * 0.9;
    const q = Math.round(base * days * size + (p.on ? p.e * e.in * 0.5 : 0)) - p.n;
    if (q > 3) { const c = wholesale(s, g); list.push([g, q, c]); cost += q * c; vol += q * g.size; }
  }
  return { list, cost: Math.round(cost), vol, fits: vol <= storeCap(s) - volume(s) };
}
function doPrep(s, e, size) {
  const r = prep(s, e, size); if (r.cost > s.cash || !r.fits || !r.list.length) return false;
  for (const [g, q, c] of r.list) {
    if (!s.p[g.id].on) { // make room by dropping the slowest seller nobody needs now
      const l = listed(s, g.aisle); if (l.length >= slotsOf(s, g.aisle)) { const out = l.filter(x => !count(x, e.tag)).sort((x, y) => s.p[x.id].e - s.p[y.id].e)[0]; if (!out) continue; setOn(s, out, false); }
      setOn(s, g, true);
    }
    s.cash -= q * c; addStock(s, g, q, c);
  }
  s.ready = { tag: e.tag, day: s.day + e.in }; fill(s); wipe(s); return true;
}
const flyerCost = s => Math.round(tier(s).foot * 9);
const flyerSlots = s => s.tier < 1 ? 3 : s.tier < 3 ? 4 : 6;
// products that are on sale, popular and remembered bring people in. The same ones twice bore them
const flyerPull = (s, items) => Math.min(0.2, items.reduce((t, id) => { const g = GOOD[id], a = AISLE[g.aisle]; return t + 0.012 * a.kvi * Math.min(1.6, g.pop / 5) * Math.min(2, mult({ ...s, flyer: null }, g, s.day + 2)) * ((s.oldFlyer || []).includes(id) ? 0.4 : 1); }, 0) * 4 / Math.max(4, flyerSlots(s)) * 0.8);
function flyerIdeas(s) {
  const seen = {};
  return GOODS.filter(g => s.p[g.id].on && !AISLE[g.aisle].noad).map(g => [g.id, flyerPull(s, [g.id]) / (1 + g.cost / 260), g.aisle]).sort((a, b) => b[1] - a[1]).filter(x => (seen[x[2]] = (seen[x[2]] || 0) + 1) <= 2).slice(0, flyerSlots(s)).map(x => x[0]);
}
function printFlyer(s, items, tonight) {
  items = items.filter(id => !AISLE[GOOD[id].aisle].noad);
  const c = flyerCost(s); if (s.flyer || !items.length || s.cash < c) return false;
  const pull = flyerPull(s, items); s.cash -= c; s.today.promo += c; s.flyer = { items, to: s.day + 5, pull }; s.flyers++;
  wipe(s); return true;
}

/* ---------- growing ---------- */
const upCost = (s, k) => Math.round(UPGRADES[k].base * (1 + 1.4 * up(s, k)) * (k === 'racks' ? [1, 3, 9, 26, 70][s.tier] : k === 'scooter' ? [1, 1, 2, 4, 7][s.tier] : 1));
function buyUp(s, k) {
  const u = UPGRADES[k], c = upCost(s, k); if (up(s, k) >= u.max || u.tier > s.tier || s.cash < c) return false;
  s.cash -= c; s.today.invest += c; s.up[k] = up(s, k) + 1; wipe(s); return true;
}
function helper(s, k) { if (HELPERS[k].tier > s.tier) return false; if (s.help[k]) delete s.help[k]; else { s.help[k] = 1; if (k === 'foreman') { Object.assign(s.staff, needStaff(s)); wipe(s); } } return true; }
const fixCost = (s, id) => Math.round(bayCost(s, id) * Math.max(1, bays(s, id)) * (s.a[id].fix ? 6 : 2.5));
function buyFix(s, id) { const a = s.a[id]; if (!a || !a.bays || a.fix >= 2 || s.cash < fixCost(s, id)) return false; const c = fixCost(s, id); s.cash -= c; s.today.invest += c; a.fix++; fill(s); wipe(s); return true; }
const ownCost = (s, id) => Math.round(AISLE[id].w * 210e3);
function buyOwn(s, id) { const a = s.a[id]; if (s.tier < 3 || !a || !a.bays || a.own || s.cash < ownCost(s, id)) return false; s.cash -= ownCost(s, id); s.today.invest += ownCost(s, id); a.own = 1; return true; }
function canMove(s) { const n = TIERS[s.tier + 1]; return n ? { n, cash: s.cash >= n.cost, rep: s.rep >= n.rep, ok: s.cash >= n.cost && s.rep >= n.rep } : null; }
function move(s) {
  const m = canMove(s); if (!m || !m.ok) return false;
  s.cash -= m.n.cost; s.today.invest += m.n.cost; s.tier++; wipe(s); steps(s);
  say(s, m.n.icon, `You moved into a ${m.n.name.toLowerCase()}.`); return true;
}
const loanMax = s => Math.round(Math.max(50e3, takings(s) * 4) / 1e3) * 1e3;
function borrow(s, v) { v = Math.min(v, loanMax(s) - s.loan); if (v <= 0) return false; s.loan += v; s.cash += v; return true; }
function repay(s, v) { v = Math.min(v, s.loan, s.cash); if (v <= 0) return false; s.loan -= v; s.cash -= v; return true; }

const MARGIN = 0.07;
const depots = s => s.depots || 0;
const depotRoom = s => 3 + depots(s) * 6;
const depotCost = s => Math.round(9e6 * 1.7 ** depots(s));
const fits = (pl, f) => pl.best === f ? 1.2 : pl.ok === f ? 0.92 : 0.6;
const branchCost = (s, pl, f) => Math.round(pl.rev * MARGIN * 48 * FORMATS[f].cost * (1 + s.branches.length * 0.03) / 1e4) * 1e4;
function branchOf(s, b, i) {
  const pl = PLACES[b.id], ramp = clamp(0.35 + (s.day - b.day) * 0.035, 0.35, 1);
  const rev = pl.rev * fits(pl, b.f) * ramp * (1 + 0.25 * b.lvl) * (0.6 + s.rep / 160) * (i < depotRoom(s) ? 1 : 0.6);
  return { rev, profit: rev * (MARGIN + 0.033 / AISLES.length * AISLES.filter(a => s.a[a.id] && s.a[a.id].own).length) * (i < depotRoom(s) ? 1 : 0.4) };
}
function branchDay(s) { let rev = 0, profit = 0; s.branches.forEach((b, i) => { const r = branchOf(s, b, i), k = rand(0.9, 1.1) * WEEK[s.day % 7]; rev += r.rev * k; profit += r.profit * k; }); return { rev, profit: Math.round(profit) }; }
function openBranch(s, id, f) { const pl = PLACES[id], c = branchCost(s, pl, f); if (s.tier < 2 || s.branches.some(b => b.id === id) || s.cash < c) return false; s.cash -= c; s.today.invest += c; s.branches.push({ id, f, day: s.day, lvl: 0 }); say(s, FORMATS[f].icon, `${pl.name} is open.`); steps(s); return true; }
const lvlCost = (s, b) => Math.round(PLACES[b.id].rev * MARGIN * 22 * (1 + b.lvl) / 1e4) * 1e4;
function levelBranch(s, b) { const c = lvlCost(s, b); if (b.lvl >= 3 || s.cash < c) return false; s.cash -= c; s.today.invest += c; b.lvl++; return true; }
function refit(s, b, f) { const c = Math.round(branchCost(s, PLACES[b.id], f) * 0.35); if (b.f === f || s.cash < c) return false; s.cash -= c; s.today.invest += c; b.f = f; b.day = s.day; return true; }
function buyDepot(s) { const c = depotCost(s); if (s.cash < c || s.tier < 2) return false; s.cash -= c; s.today.invest += c; s.depots = depots(s) + 1; return true; }
const revenue = s => s.hist.length ? s.hist.slice(-7).reduce((t, h) => t + h[4], 0) / Math.min(7, s.hist.length) : 0;
function table(s) {
  const r = RIVALS.map(([name, v]) => ({ name, v: v * (1 + s.day * 0.0002) })); r.push({ name: s.name, v: revenue(s), you: 1 });
  return r.sort((a, b) => b.v - a.v);
}
const rank = s => table(s).findIndex(r => r.you) + 1;
const progress = (s, k) => k === 'served' ? s.served : k === 'flyers' ? s.flyers : k === 'tier' ? s.tier : k === 'rep' ? s.rep : k === 'aisles' ? AISLES.filter(a => bays(s, a.id)).length : k === 'best' ? Math.max(s.best, s.today.sales)
  : k === 'branches' ? s.branches.length : k === 'own' ? AISLES.filter(a => s.a[a.id] && s.a[a.id].own).length : rank(s);
const met = (s, x) => x.k === 'rank' ? progress(s, 'rank') <= x.at : progress(s, x.k) >= x.at;
function steps(s) {
  while (s.step < STEPS.length && met(s, STEPS[s.step])) {
    const prize = Math.round(takings(s) * 0.25 / 100) * 100; s.cash += prize; s.rep = Math.min(100, s.rep + 1); s.done = { t: STEPS[s.step].t, prize, last: s.step === STEPS.length - 1 }; s.step++;
    say(s, '⭐', `Goal reached: ${s.done.t}.`);
  }
}

/* ---------- surprises ---------- */
const cold = s => AISLES.some(a => a.cold && bays(s, a.id));
function rollEvent(s) {
  const o = EVENTS.filter(e => e.tier <= s.tier && !s.seen.includes(e.id) && !(e.need === 'cold' && !cold(s)) && !(e.unless && up(s, e.unless)) && !((e.id === 'frost' || e.id === 'glut') && s.shock.produce) && !(e.id === 'frost' && doy(s.day) > 40 && doy(s.day) < 105));
  if (!o.length) { s.seen = []; return null; }
  const e = pick(o); s.seen.push(e.id); if (s.seen.length > 8) s.seen.shift();
  const pool = GOODS.filter(g => s.p[g.id].on && g.cost < 400 && g.life !== 1 && g.life !== 2);
  return { id: e.id, at: int(12, 60), p: e.pick ? pick(pool).id : null };
}
const eventCost = (s, o) => o.cost ? Math.round(takings(s) * o.cost / 10) * 10 : 0;
function choose(s, i) {
  const ev = s.event, e = EVENTS.find(x => x.id === ev.id), o = e.opts[i], c = eventCost(s, o); if (c && c > s.cash) return null;
  s.cash -= c; s.today.other -= c; if (o.rep) s.rep = clamp(s.rep + o.rep, 1, 100);
  let msg = o.say || ''; s.event = null;
  const spoil = (test, k) => { let v = 0; for (const g of GOODS) if (test(AISLE[g.aisle])) { const p = s.p[g.id], q = Math.floor(p.n * k); if (q) { v += q * p.c; drop(p, q); } } s.today.waste += v; return Math.round(v); };
  const stockUp = (gs, days) => { let sum = 0; for (const g of gs) { const c2 = wholesale(s, g), q = Math.min(Math.round(s.p[g.id].e * days), Math.floor(Math.max(0, s.cash) * 0.5 / gs.length / c2), Math.floor(Math.max(0, storeCap(s) - volume(s)) / gs.length / g.size)); if (q > 0) { s.cash -= q * c2; sum += q * c2; addStock(s, g, q, c2); } } fill(s); return Math.round(sum); };
  const tl = n => '₺' + Math.round(n).toLocaleString('en-US');
  switch (o.do) {
    case 'inspect': if (s.clean > 62) { s.rep += 2; msg = 'Clean floors, cold fridges. You passed.'; } else { const f = Math.round(takings(s) * 0.15); s.cash -= f; s.today.other -= f; s.rep -= 3; msg = `The floor was sticky. A ${tl(f)} fine.`; } break;
    case 'power': if (Math.random() < 0.45) msg = 'It came back after twenty minutes. Lucky.'; else msg = `Three hours without power. ${tl(spoil(a => a.cold, 0.5))} of food went in the bin.`; break;
    case 'viral': case 'viralbuy': s.viral = { id: ev.p, from: s.day + 1, to: s.day + 4 }; if (o.do === 'viralbuy') msg = `${GOOD[ev.p].name}: extra stock for ${tl(stockUp([GOOD[ev.p]], 9))}.`; else msg = 'You will see how long it lasts.'; break;
    case 'match': s.match = s.day + 4; break;
    case 'rival': s.rivalWar = s.day + 4; msg = 'It will be quieter for a few days.'; break;
    case 'frost': s.shock.produce = { f: 1.4, to: s.day + 12 }; msg = 'Your prices will follow the market.'; break;
    case 'frosthold': s.shock.produce = { f: 1.4, to: s.day + 12 }; s.hold = s.day + 12; break;
    case 'glut': s.shock.produce = { f: 0.68, to: s.day + 12 }; msg = 'Enjoy the wider margins.'; break;
    case 'happy': s.mood = s.day + 20; break;
    case 'grumpy': s.grump = s.day + 10; msg = 'The checkouts will be slower for a while.'; break;
    case 'neardate': s.neardate = 1; break;
    case 'late': s.late = s.day; msg = 'Whatever is in the stockroom will have to last.'; break;
    case 'tv': if (s.clean > 60) { s.fame = s.day + 5; s.rep += 2; msg = 'You look great on screen. More people will come this week.'; } else { s.rep -= 3; msg = 'They zoomed in on the dirty floor.'; } break;
    case 'drip': if (Math.random() < 0.5) msg = 'The bucket is holding. So far.'; else msg = `It gave up overnight. ${tl(spoil(a => a.cold, 0.35))} of food is ruined.`; break;
    case 'coffeebuy': msg = `Extra stock for ${tl(stockUp(GOODS.filter(g => s.p[g.id].on && (g.aisle === 'hot' || g.aisle === 'snacks')), 12))}. `; // then the price goes up either way
    case 'coffee': s.shock.hot = { f: 1.3, to: s.day + 18 }; s.shock.snacks = { f: 1.16, to: s.day + 18 }; msg += 'Prices rise tomorrow.'; break;
  }
  s.rep = clamp(s.rep, 1, 100); wipe(s); return msg || 'Back to work.';
}

/* ---------- start and load ---------- */
function newState(name) {
  const s = { v: 1, name: name || 'Super Bakkal', day: 23 + 17, tick: 0, frac: 0, cash: 95e3, loan: 0, rep: 42, tier: 0, clean: 90, queue: 0, a: {}, p: {}, shock: {}, wx: [], staff: { cashier: 0, stocker: 0, cleaner: 0, counter: 0 }, help: {}, up: {}, branches: [], depots: 0,
    deals: [], flyer: null, hist: [], news: [], seen: [], today: blank(), last: null, served: 0, flyers: 0, best: 0, bestProfit: 0, total: 0, step: 0, ev: null, event: null };
  s.born = s.day;
  for (const g of GOODS) s.p[g.id] = { on: false, n: 0, sh: 0, b: [], e: 0, mu: 1, w: 0, s: 0, l: 0, m: rand(0.94, 1.06), ms: 1, c: g.cost };
  const lay = { bakery: 1, dairy: 1, produce: 2, pantry: 1, snacks: 1, drinks: 1 };
  for (const id in lay) { s.a[id] = { bays: lay[id], price: 1, cover: 1, fix: 0, own: 0, pick: 0, paid: lay[id] }; autoRange(s, id); }
  // the last owner left some places empty: those are yours to fill
  for (const id in lay) { listed(s, id).sort((x, y) => y.pop - x.pop).slice(3 * lay[id]).forEach(g => s.p[g.id].on = false); s.a[id].pick = 1; onSale.delete(s); }
  s.cards = 1;
  for (const g of GOODS) if (s.p[g.id].on) { s.p[g.id].e = guess(s, g, s.day + 5) * 0.8; const c = wholesale(s, g); addStock(s, g, Math.max(2, Math.round(s.p[g.id].e * Math.min(2, g.life ? g.life * 0.6 : 2))), c); }
  fill(s); dealsOf(s); return s;
}
// products you don't sell only need their market price in the save
function pack(s) {
  const p = {};
  for (const k in s.p) { const x = s.p[k]; p[k] = x.on || x.n ? x : { m: +x.m.toFixed(3), ms: +x.ms.toFixed(3) }; }
  return { ...s, p };
}
function restore(o) {
  if (!o || o.v !== 1 || !o.p) return null;
  const f = newState(o.name), s = { ...f, ...o };
  for (const g of GOODS) if (!s.p[g.id]) s.p[g.id] = f.p[g.id].on ? { ...f.p[g.id], on: false, n: 0, sh: 0, b: [] } : f.p[g.id];
  s.p = { ...s.p }; for (const k in s.p) if (!s.p[k].b && f.p[k]) s.p[k] = { ...f.p[k], on: false, n: 0, sh: 0, b: [], ...s.p[k] };
  for (const k in s.p) if (!GOOD[k]) delete s.p[k];
  if (!o.cards) for (const k in s.a) s.a[k].pick = 1;   // saves from before you could fill the places yourself
  s.today = { ...blank(), ...o.today }; s.staff = { ...f.staff, ...o.staff };
  return s;
}
const api = { TICKS, HOURS, newState, restore, pack, tick, today, tier, up, date, bays, usedBays, open, has, takings, occasions, mult, cal, wholesale, usual, price, onFlyer, tidy, image, slotsOf, listed, shelfCap, free, firstOrder, addGood, dropGood, earns, ideas, fillEmpty, storeCap, volume, lifeOf, toggle, setPick, bayCost, setBays, plan, planCost, applyPlan, footfall, variety, counters, tills, needStaff, hire, wages, helperWage, rent, profitOf, orders, wanted, dealLot, buyDeal, DEAL_DAYS, prep, doPrep, flyerCost, flyerSlots, flyerPull, flyerIdeas, printFlyer, upCost, buyUp, helper, fixCost, buyFix, ownCost, buyOwn, canMove, move, loanMax, borrow, repay, depots, depotRoom, depotCost, fits, branchCost, branchOf, openBranch, lvlCost, levelBranch, refit, buyDepot, revenue, table, rank, progress, eventCost, choose, wipe, fill };
if (typeof module !== 'undefined') module.exports = api; else root.Engine = api;
})(this);
