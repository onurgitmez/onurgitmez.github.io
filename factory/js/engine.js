// Game rules. No DOM access, so it can be tested in Node.
(function (root) {
  const D = typeof module !== 'undefined' ? require('./data.js') : root.DATA;
  const { RES, B, ADVANCE, PROJECT, UP, BOOSTS, PERKS, WORLDS, ACHIEVEMENTS } = D;
  const BASE_POWER = 10;          // the outpost's backup cell, so the grid can never deadlock
  const MILESTONES = [10, 25, 50, 100, 150, 200]; // owning this many doubles that machine's speed
  const RESERVE = 0.2;            // share of storage that lines leave for building
  // Building prices climb 15% a copy. Mines and generators ease to 7% after the 25th.
  const EASE_AT = 25;
  const late = id => (B[id].cat === 'mine' || B[id].cat === 'power' ? 1.07 : 1.15);

  function newState(cores = 0) {
    const s = {
      v: 5, credits: 150, era: 0, res: {}, b: {}, up: {}, autosell: {}, project: 0,
      cores, contracts: [], waits: [], contractsDone: 0, earned: 0, launched: false,
      played: 0, boosts: {}, world: 'home', perks: {}, ach: {},          // boosts: { id: ends at this many seconds played }
      life: { played: 0, earned: 0, built: 0, contracts: 0, rare: 0, launches: 0, best: 0 } // kept across worlds
    };
    for (const id in RES) s.res[id] = 0;
    for (const id in B) s.b[id] = { n: 0, on: true };
    for (const id in UP) s.up[id] = 0;
    s.b.drillIron.n = 1;
    s.b.drillStone.n = 1;
    return s;
  }

  // Combined effect of this world and every founder's gift on one thing (see data.js)
  function mod(s, key) {
    let m = (WORLDS[s.world] || WORLDS.home).mods[key] || 1;
    for (const p in s.perks) if (PERKS[p].mods[key]) m *= PERKS[p].mods[key] ** s.perks[p];
    return m;
  }
  const boostLeft = (s, id) => Math.max(0, (s.boosts[id] || 0) - s.played);
  const boost = (s, id) => (boostLeft(s, id) > 0 ? BOOSTS[id].mult : 1);
  function earn(s, credits) { s.credits += credits; s.earned += credits; s.life.earned += credits; }

  const cap = (s, id) => mod(s, 'cap') * (RES[id].value >= 1000 ? 200 : 500) * 2 ** (s.up.depot + Math.max(0, s.up.depot - 6)); // x4 per level from the 7th
  const milestoneMult = n => 2 ** MILESTONES.filter(m => n >= m).length;
  const nextMilestone = n => MILESTONES.find(m => n < m) || null;
  const upMult = (s, id) => 1 + s.up[id] * UP[id].step;
  const coreMult = s => 1 + s.cores * 0.5;
  const gridPerk = s => PERKS.grid.mods.power ** (s.perks.grid || 0); // a storm lifts wind instead of weakening it
  const speed = (s, id) => {
    const d = B[id];
    return milestoneMult(s.b[id].n) * (d.cat === 'power' ? upMult(s, 'power') * (id === 'windTurbine' && mod(s, 'wind') > 1 ? mod(s, 'wind') * gridPerk(s) : mod(s, 'power'))
      : upMult(s, d.cat) * coreMult(s) * mod(s, d.cat) * boost(s, 'speed'));
  };
  const basePrice = (s, id) => RES[id].value * upMult(s, 'price') * mod(s, 'price');
  const price = (s, id) => basePrice(s, id) * boost(s, 'market');

  // Lines leave a building reserve in storage (and save up what the next goal asks for),
  // but always get most of the fresh production, so nothing starves and nothing gets eaten.
  // Only things that are actually spent on building keep a reserve; by-products like waste flow straight through.
  const buildable = new Set(Object.values(B).flatMap(d => Object.keys(d.cost)));
  function usable(s, id, stock, fresh, goal) {
    const want = goal[id] || 0;
    const floor = Math.max(want, buildable.has(id) ? cap(s, id) * RESERVE : 0);
    return Math.max(stock - floor, Math.min(stock, fresh * (stock < want ? 0.5 : 0.75)));
  }

  // Advance the factory by dt seconds. Returns rates, power and per-machine status.
  function tick(s, dt) {
    const rate = {}, status = {};
    const move = (id, q) => { s.res[id] += q; rate[id] = (rate[id] || 0) + q / dt; };
    const running = Object.keys(B).filter(id => s.b[id].n > 0 && s.b[id].on);

    // What every line with somewhere to put its output would like to take, so shortages are shared fairly.
    const wanted = {};
    for (const id of running) {
      const d = B[id];
      if (d.cat === 'power') continue;
      if (!Object.keys(d.outputs).some(k => s.autosell[k] || s.res[k] < cap(s, k) - 1e-6)) continue;
      const m = s.b[id].n * speed(s, id) * dt;
      for (const [k, q] of Object.entries(d.inputs)) wanted[k] = (wanted[k] || 0) + q * m;
    }
    const shareOf = (k, amount) => (wanted[k] ? Math.max(0, amount) / wanted[k] : 1);

    // How hard could each consumer run, ignoring power?
    let demand = 0;
    const made = {};
    const goal = advanceCost(s) || projectCost(s) || {};
    for (const id of running) {
      const d = B[id];
      if (d.cat === 'power') continue;
      const m = s.b[id].n * speed(s, id) * dt;
      let r = 1;
      for (const [k, q] of Object.entries(d.inputs)) {
        r = Math.min(r, shareOf(k, usable(s, k, s.res[k] + (made[k] || 0), made[k] || 0, goal)));
      }
      let room = 0;
      for (const [k, q] of Object.entries(d.outputs)) {
        const free = s.autosell[k] ? Infinity : cap(s, k) - s.res[k];
        room = Math.max(room, free / (q * m));
      }
      r = Math.max(0, Math.min(r, room));
      for (const [k, q] of Object.entries(d.outputs)) made[k] = (made[k] || 0) + q * m * r;
      demand += -d.power * s.b[id].n * milestoneMult(s.b[id].n) * r;
    }

    // Power: free sources first, then fuelled generators only as far as they are needed.
    let supply = BASE_POWER, capacity = BASE_POWER;
    const gens = running.filter(id => B[id].cat === 'power')
      .sort((a, b) => (Object.keys(B[a].inputs).length ? 1 : 0) - (Object.keys(B[b].inputs).length ? 1 : 0) || B[b].power - B[a].power);
    for (const id of gens) {
      const d = B[id], n = s.b[id].n;
      const full = d.power * n * speed(s, id);
      const burn = n * milestoneMult(n) * dt;
      let fuel = 1;
      for (const [k, q] of Object.entries(d.inputs)) fuel = Math.min(fuel, s.res[k] / (q * burn));
      capacity += full * fuel;
      let load = 1;
      if (Object.keys(d.inputs).length) load = d.always ? fuel : Math.max(0, Math.min(fuel, (demand - supply) / full));
      for (const [k, q] of Object.entries(d.inputs)) move(k, -q * burn * load);
      for (const [k, q] of Object.entries(d.outputs)) move(k, Math.min(q * burn * load, Math.max(0, cap(s, k) - s.res[k])));
      supply += full * load;
      status[id] = fuel < 0.999
        ? { r: fuel, why: 'Needs ' + RES[Object.keys(d.inputs).find(k => s.res[k] < d.inputs[k] * burn) || Object.keys(d.inputs)[0]].name }
        : { r: load, why: load < 0.01 ? 'Standing by' : '' };
    }

    const eff = demand <= supply + 1e-9 ? 1 : supply / demand;

    const fresh = {}, allow = {};
    for (const id of running) {
      const d = B[id];
      if (d.cat === 'power') continue;
      const m = s.b[id].n * speed(s, id) * dt;
      let r = eff, why = eff < 0.999 ? 'Low power' : '';
      for (const [k, q] of Object.entries(d.inputs)) {
        if (!(k in allow)) allow[k] = shareOf(k, usable(s, k, s.res[k], fresh[k] || 0, goal));
        const have = Math.min(allow[k], s.res[k] / (q * m));
        if (have < r) { r = have; why = (s.res[k] > q * m ? 'Rationing ' : 'Needs ') + RES[k].name; }
      }
      let room = 0, full = '';
      for (const [k, q] of Object.entries(d.outputs)) {
        const free = s.autosell[k] ? Infinity : (cap(s, k) - s.res[k]) / (q * m);
        if (free > room) room = free;
        full = RES[k].name;
      }
      if (room < r) { r = room; why = full + ' storage full'; }
      r = Math.max(0, r);
      for (const [k, q] of Object.entries(d.inputs)) move(k, -q * m * r);
      for (const [k, q] of Object.entries(d.outputs)) {
        const add = s.autosell[k] ? q * m * r : Math.min(q * m * r, Math.max(0, cap(s, k) - s.res[k]));
        fresh[k] = (fresh[k] || 0) + add;
        move(k, add);
      }
      status[id] = { r, why };
    }

    let sold = 0;
    for (const id in RES) {
      if (s.res[id] < 1e-9) s.res[id] = 0;
      const limit = cap(s, id);   // storage stays full, so nothing that fits is ever out of reach
      if (s.autosell[id] && s.res[id] > limit) {
        sold += (s.res[id] - limit) * price(s, id);
        s.res[id] = limit;
      }
    }
    earn(s, sold);
    s.played += dt;
    s.life.played += dt;
    return { rate, status, supply, capacity, demand, eff, income: sold / dt };
  }

  function cost(s, id, extra = 0) {
    const out = {};
    const n = s.b[id].n + extra;
    const mult = 1.15 ** Math.min(n, EASE_AT) * late(id) ** Math.max(0, n - EASE_AT);
    for (const [k, q] of Object.entries(B[id].cost)) out[k] = Math.ceil(q * mult);
    return out;
  }
  const have = (s, k) => (k === 'credits' ? s.credits : s.res[k]);
  const canPay = (s, c) => Object.entries(c).every(([k, q]) => have(s, k) >= q - 1e-6);
  const tooBig = (s, c) => Object.entries(c).some(([k, q]) => k !== 'credits' && q > cap(s, k));
  function pay(s, c) {
    for (const [k, q] of Object.entries(c)) {
      if (k === 'credits') s.credits -= q; else s.res[k] = Math.max(0, s.res[k] - q);
    }
  }

  // Per second, with every machine that is switched on running flat out: what the factory makes and needs.
  function flows(s, status = {}) {
    const out = {};
    for (const id in RES) out[id] = { make: 0, use: 0 };
    for (const id in B) {
      const d = B[id], b = s.b[id];
      if (!b.n || !b.on) continue;
      // Generators only burn what the grid asks of them, unless they are starved.
      let load = 1;
      const st = status[id];
      if (d.cat === 'power' && !d.always && st && !st.why.startsWith('Needs')) load = st.r;
      const rate = b.n * (d.cat === 'power' ? milestoneMult(b.n) * load : speed(s, id));
      for (const [k, q] of Object.entries(d.inputs)) out[k].use += q * rate;
      for (const [k, q] of Object.entries(d.outputs)) out[k].make += q * rate;
    }
    return out;
  }
  // How many more of the producing machine would cover a shortfall of one resource.
  // If a machine that makes it is paused, switching that on comes first.
  function toCover(s, res, short) {
    const paused = Object.keys(B).find(k => B[k].outputs[res] && s.b[k].n > 0 && !s.b[k].on);
    if (paused) return { id: paused, resume: true };
    const id = Object.keys(B).find(k => B[k].outputs[res] && B[k].era <= s.era);
    if (!id) return null;
    const n = s.b[id].n, q = B[id].outputs[res];
    const unit = q * (B[id].cat === 'power' ? 1 : speed(s, id) / milestoneMult(n));
    const have = s.b[id].on ? unit * n * milestoneMult(n) : 0;
    for (let k = 1; k <= 500; k++) {
      if (unit * (n + k) * milestoneMult(n + k) - have >= short - 1e-9) return { id, n: k };
    }
    return { id, n: null };
  }

  // How many copies (up to limit) can be paid for right now, and what they cost together.
  function affordable(s, id, limit = 500) {
    const sum = {};
    let n = 0;
    while (n < Math.min(limit, 500)) {
      const next = { ...sum };
      for (const [k, q] of Object.entries(cost(s, id, n))) next[k] = (next[k] || 0) + q;
      if (!canPay(s, next)) break;
      Object.assign(sum, next);
      n++;
    }
    return { n, cost: sum };
  }

  // count: number, or Infinity for "as many as possible"
  function build(s, id, count = 1) {
    if (!B[id] || B[id].era > s.era) return 0;
    let done = 0;
    while (done < count && done < 500) {
      const c = cost(s, id);
      if (!canPay(s, c)) break;
      pay(s, c);
      s.b[id].n++;
      s.life.built++;
      done++;
    }
    return done;
  }

  function sell(s, id, amount) {
    const q = Math.min(s.res[id], amount);
    if (q <= 0) return 0;
    s.res[id] -= q;
    const gain = q * price(s, id);
    earn(s, gain);
    return gain;
  }

  const gatherable = s => ['biomass', 'stone', 'ironOre', 'copperOre'].concat(s.era >= 1 ? ['coal'] : []);
  function gather(s, id) {
    if (!gatherable(s).includes(id)) return 0;
    const q = Math.min(2 ** s.up.hand, Math.max(0, cap(s, id) - s.res[id]));
    s.res[id] += q;
    return q;
  }

  const upCost = (s, id) => Math.round(UP[id].base * UP[id].mult ** s.up[id]);
  function buyUpgrade(s, id) {
    if (s.up[id] >= UP[id].max || s.credits < upCost(s, id)) return false;
    s.credits -= upCost(s, id);
    s.up[id]++;
    return true;
  }

  const advanceCost = s => ADVANCE[s.era] || null;
  function advance(s) {
    const c = advanceCost(s);
    if (!c || !canPay(s, c)) return false;
    pay(s, c);
    s.era++;
    return true;
  }

  const projectCost = s => (s.era >= 7 && PROJECT[s.project]) ? PROJECT[s.project].cost : null;
  function deliverProject(s) {
    const c = projectCost(s);
    if (!c || !canPay(s, c)) return false;
    pay(s, c);
    s.project++;
    if (s.project >= PROJECT.length) {
      s.launched = true;
      s.life.launches++;
      s.life.best = s.life.best ? Math.min(s.life.best, s.played) : s.played;
    }
    return true;
  }
  // Start over on a chosen world with +50% production and one more founder's gift.
  function relaunch(s, perk, world) {
    if (!s.launched) return null;
    const n = newState(s.cores + 1);
    n.perks = { ...s.perks };
    if (PERKS[perk]) n.perks[perk] = (n.perks[perk] || 0) + 1;
    n.world = WORLDS[world] ? world : 'home';
    n.life = s.life;
    n.ach = s.ach;
    return n;
  }

  // Marks newly earned achievements and returns them.
  function checkAchievements(s) {
    const x = { life: s.life, machines: 0, kinds: 0 };
    for (const id in s.b) { x.machines += s.b[id].n; if (s.b[id].n) x.kinds++; }
    const fresh = ACHIEVEMENTS.filter(a => !s.ach[a.id] && a.test(s, x));
    for (const a of fresh) s.ach[a.id] = 1;
    return fresh;
  }

  // Contracts: deliver goods you already make for a premium.
  // An order is 2 to 15 minutes of your output, and longer orders pay better (2x to 3x).
  const ORDER_MIN = 2, ORDER_MAX = 15, SKIP_WAIT = 120000, RARE = 0.25;
  function makeContract(s, rng = Math.random) {
    const rates = flows(s);
    const taken = new Set(s.contracts.map(c => c.res));
    const pool = Object.keys(RES).filter(k => rates[k].make > 0 && !taken.has(k) && k !== 'water' && k !== 'nuclearWaste');
    if (!pool.length) return null;
    const id = pool[Math.floor(rng() * pool.length)];
    const perMin = rates[id].make * 60 / boost(s, 'speed');   // sized and priced without temporary boosts
    const want = perMin * (ORDER_MIN + rng() * (ORDER_MAX - ORDER_MIN));
    const qty = Math.min(Math.max(10, Math.round(want / 10) * 10), Math.floor(cap(s, id) * 0.6));
    const minutes = Math.min(ORDER_MAX, Math.max(ORDER_MIN, qty / perMin));
    const bonus = 2 + (minutes - ORDER_MIN) / (ORDER_MAX - ORDER_MIN);
    const offer = { res: id, qty, reward: Math.round(qty * basePrice(s, id) * bonus * mod(s, 'contract')) };
    // Now and then a buyer offers something special on top (one such order at a time).
    if (s.era >= 1 && !s.contracts.some(c => c.boost) && rng() < RARE) {
      const kinds = Object.keys(BOOSTS).filter(k => k !== 'crate' || advanceCost(s) || projectCost(s));
      offer.boost = kinds[Math.floor(rng() * kinds.length)];
    }
    return offer;
  }
  // A skipped slot stays empty for a while.
  function fillContracts(s, rng, now = Date.now()) {
    s.waits = s.waits.filter(t => t > now);
    while (s.contracts.length + s.waits.length < 3) {
      const c = makeContract(s, rng);
      if (!c) break;
      s.contracts.push(c);
    }
  }
  function skip(s, i, now = Date.now()) {
    if (!s.contracts[i]) return;
    s.contracts.splice(i, 1);
    s.waits.push(now + SKIP_WAIT);
  }
  function deliver(s, i) {
    const c = s.contracts[i];
    if (!c || s.res[c.res] < c.qty) return false;
    s.res[c.res] -= c.qty;
    earn(s, c.reward);
    s.contracts.splice(i, 1);
    s.contractsDone++;
    s.life.contracts++;
    if (c.boost) {
      s.life.rare++;
      const b = BOOSTS[c.boost];
      if (b.seconds) s.boosts[c.boost] = s.played + boostLeft(s, c.boost) + b.seconds;
      else {
        const goal = advanceCost(s) || projectCost(s) || {};
        for (const [k, q] of Object.entries(goal)) s.res[k] = Math.max(s.res[k], Math.min(cap(s, k), s.res[k] + q * b.share));
      }
    }
    return true;
  }

  // Time away is simulated in coarse steps, capped at 8 hours.
  function offline(s, seconds) {
    const total = Math.min(seconds, 8 * 3600);
    const before = { credits: s.credits, res: { ...s.res } };
    const steps = Math.min(4000, Math.ceil(total));
    for (let i = 0; i < steps; i++) tick(s, total / steps);
    const gains = Object.keys(RES)
      .map(k => [k, s.res[k] - before.res[k]])
      .filter(([, q]) => Math.abs(q) >= 1)
      .sort((a, b) => Math.abs(b[1]) * RES[b[0]].value - Math.abs(a[1]) * RES[a[0]].value);
    return { seconds: total, credits: s.credits - before.credits, gains };
  }

  // Saves can come from a code or file someone else made, so every value is checked.
  const num = (v, max = Number.MAX_VALUE) => (typeof v === 'number' && isFinite(v) ? Math.min(max, Math.max(0, v)) : 0);
  const int = (v, max) => Math.floor(num(v, max));
  function load(saved) {
    const s = newState(int(saved.cores, 1000));
    s.credits = num(saved.credits);
    s.era = int(saved.era, ADVANCE.length);
    s.project = int(saved.project, PROJECT.length);
    s.launched = s.project >= PROJECT.length;
    s.contractsDone = int(saved.contractsDone);
    s.earned = num(saved.earned);
    s.played = num(saved.played);
    const of = k => (saved[k] && typeof saved[k] === 'object' ? saved[k] : {});
    for (const k in RES) { s.res[k] = num(of('res')[k]); if (of('autosell')[k] === true) s.autosell[k] = true; }
    for (const k in UP) s.up[k] = int(of('up')[k], UP[k].max);
    for (const k in B) { const b = of('b')[k]; s.b[k] = b ? { n: int(b.n, 5000), on: b.on !== false } : { n: 0, on: true }; }
    for (const k in PERKS) { const n = int(of('perks')[k], 1000); if (n) s.perks[k] = n; }
    for (const k in BOOSTS) { const t = num(of('boosts')[k], s.played + 7200); if (t > s.played) s.boosts[k] = t; }
    for (const a of ACHIEVEMENTS) if (of('ach')[a.id]) s.ach[a.id] = 1;
    if (Object.hasOwn(WORLDS, saved.world)) s.world = saved.world;
    s.contracts = (Array.isArray(saved.contracts) ? saved.contracts : [])
      .filter(c => c && Object.hasOwn(RES, c.res) && num(c.qty) > 0).slice(0, 3)
      .map(c => ({ res: c.res, qty: num(c.qty), reward: num(c.reward), ...(Object.hasOwn(BOOSTS, c.boost) ? { boost: c.boost } : {}) }));
    s.waits = (Array.isArray(saved.waits) ? saved.waits : []).filter(t => num(t) > 0).slice(0, 3);
    if (saved.life) for (const k in s.life) s.life[k] = num(of('life')[k]);
    else {   // from before there were statistics
      s.life.earned = s.earned;
      s.life.contracts = s.contractsDone;
      s.life.launches = s.cores + (s.launched ? 1 : 0);
      s.life.built = Object.values(s.b).reduce((a, b) => a + b.n, 0);
    }
    return s;
  }

  // Saves from the old version ('factoryOS_save') keep their machines and stock.
  function migrate(old) {
    const s = newState();
    const eraMap = [0, 1, 2, 4, 5];
    s.era = eraMap[old.stage || 0] || 0;
    for (const [k, q] of Object.entries(old.resources || {})) {
      if (k === 'credits') s.credits = q;
      else if (k in s.res) s.res[k] = q;
    }
    for (const [id, b] of Object.entries(old.buildings || {})) {
      if (s.b[id]) {
        s.b[id].n = b.count || 0;
        s.b[id].on = b.active !== false;
        if (b.count) s.era = Math.max(s.era, B[id].era);
      }
    }
    while (Object.keys(s.res).some(k => s.res[k] > cap(s, k)) && s.up.depot < UP.depot.max) s.up.depot++;
    return s;
  }

  const Engine = {
    MILESTONES, BASE_POWER, newState, load, migrate, tick, offline, cap, price, speed, milestoneMult, nextMilestone,
    cost, affordable, flows, toCover, canPay, tooBig, have, build, sell, gatherable, gather, upCost, buyUpgrade, skip, advanceCost, advance,
    projectCost, deliverProject, relaunch, fillContracts, deliver, coreMult, boostLeft, checkAchievements
  };
  if (typeof module !== 'undefined') module.exports = Engine;
  else root.Engine = Engine;
})(this);
