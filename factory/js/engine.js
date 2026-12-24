// Game rules. No DOM access, so it can be tested in Node.
(function (root) {
  const D = typeof module !== 'undefined' ? require('./data.js') : root.DATA;
  const { RES, B, ADVANCE, PROJECT, UP } = D;
  const BASE_POWER = 10;          // the outpost's backup cell, so the grid can never deadlock
  const MILESTONES = [10, 25, 50, 100, 150, 200]; // owning this many doubles that machine's speed
  const KEEP = 0.95;              // auto-sell keeps storage this full
  const RESERVE = 0.2;            // share of storage that lines leave for building
  // Building prices climb 15% a copy. Mines and generators ease to 7% after the 25th.
  const EASE_AT = 25;
  const late = id => (B[id].cat === 'mine' || B[id].cat === 'power' ? 1.07 : 1.15);

  function newState(cores = 0) {
    const s = {
      v: 5, credits: 150, era: 0, res: {}, b: {}, up: {}, autosell: {}, project: 0,
      cores, contracts: [], waits: [], contractsDone: 0, earned: 0, launched: false
    };
    for (const id in RES) s.res[id] = 0;
    for (const id in B) s.b[id] = { n: 0, on: true };
    for (const id in UP) s.up[id] = 0;
    s.b.drillIron.n = 1;
    s.b.drillStone.n = 1;
    return s;
  }

  const cap = (s, id) => (RES[id].value >= 1000 ? 200 : 500) * 2 ** (s.up.depot + Math.max(0, s.up.depot - 6)); // x4 per level from the 7th
  const milestoneMult = n => 2 ** MILESTONES.filter(m => n >= m).length;
  const nextMilestone = n => MILESTONES.find(m => n < m) || null;
  const upMult = (s, id) => 1 + s.up[id] * UP[id].step;
  const coreMult = s => 1 + s.cores * 0.5;
  const speed = (s, id) => {
    const d = B[id];
    return milestoneMult(s.b[id].n) * (d.cat === 'power' ? upMult(s, 'power') : upMult(s, d.cat) * coreMult(s));
  };
  const price = (s, id) => RES[id].value * upMult(s, 'price');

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
      const limit = cap(s, id) * KEEP;
      if (s.autosell[id] && s.res[id] > limit) {
        sold += (s.res[id] - limit) * price(s, id);
        s.res[id] = limit;
      }
    }
    s.credits += sold;
    s.earned += sold;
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
  function toCover(s, res, short) {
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

  // count: number, or Infinity for "as many as possible"
  function build(s, id, count = 1) {
    if (!B[id] || B[id].era > s.era) return 0;
    let done = 0;
    while (done < count && done < 500) {
      const c = cost(s, id);
      if (!canPay(s, c)) break;
      pay(s, c);
      s.b[id].n++;
      done++;
    }
    return done;
  }

  function sell(s, id, amount) {
    const q = Math.min(s.res[id], amount);
    if (q <= 0) return 0;
    s.res[id] -= q;
    const gain = q * price(s, id);
    s.credits += gain;
    s.earned += gain;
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
    if (s.project >= PROJECT.length) s.launched = true;
    return true;
  }
  // Start over on a new world with a permanent bonus.
  const relaunch = s => (s.launched ? newState(s.cores + 1) : null);

  // Contracts: deliver goods you already make for a premium.
  // An order is 2 to 15 minutes of your output, and longer orders pay better (2x to 3x).
  const ORDER_MIN = 2, ORDER_MAX = 15, SKIP_WAIT = 120000;
  function makeContract(s, rng = Math.random) {
    const rates = flows(s);
    const taken = new Set(s.contracts.map(c => c.res));
    const pool = Object.keys(RES).filter(k => rates[k].make > 0 && !taken.has(k) && k !== 'water' && k !== 'nuclearWaste');
    if (!pool.length) return null;
    const id = pool[Math.floor(rng() * pool.length)];
    const perMin = rates[id].make * 60;
    const want = perMin * (ORDER_MIN + rng() * (ORDER_MAX - ORDER_MIN));
    const qty = Math.min(Math.max(10, Math.round(want / 10) * 10), Math.floor(cap(s, id) * 0.6));
    const minutes = Math.min(ORDER_MAX, Math.max(ORDER_MIN, qty / perMin));
    const bonus = 2 + (minutes - ORDER_MIN) / (ORDER_MAX - ORDER_MIN);
    return { res: id, qty, reward: Math.round(qty * price(s, id) * bonus) };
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
    s.credits += c.reward;
    s.earned += c.reward;
    s.contracts.splice(i, 1);
    s.contractsDone++;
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

  function load(saved) {
    const s = newState(saved.cores || 0);
    for (const k of ['credits', 'era', 'project', 'contractsDone', 'earned', 'launched', 'contracts', 'waits']) {
      if (saved[k] !== undefined) s[k] = saved[k];
    }
    for (const k of ['res', 'up', 'autosell']) Object.assign(s[k], saved[k]);
    for (const id in saved.b) if (s.b[id]) Object.assign(s.b[id], saved.b[id]);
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
    cost, flows, toCover, canPay, tooBig, have, build, sell, gatherable, gather, upCost, buyUpgrade, skip, advanceCost, advance,
    projectCost, deliverProject, relaunch, fillContracts, deliver, coreMult
  };
  if (typeof module !== 'undefined') module.exports = Engine;
  else root.Engine = Engine;
})(this);
