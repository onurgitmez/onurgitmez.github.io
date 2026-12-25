(function (root) {
const D = typeof module !== 'undefined' ? require('./data.js') : root.Data;
const { ERAS, GENRES, FORMATS, DIRECTIONS, CERTS, BUDGETS, MARKETING, CROWD, EFFECTS, FACILITIES, EVENTS } = D;
const rand = (a, b) => a + Math.random() * (b - a);
const int = (a, b) => Math.floor(rand(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const market = s => ERAS[s.era].market;
// entering an era jumps the calendar to its time; shift holds the skipped years
const year = s => 1920 + Math.floor(s.week / 52) + (s.shift || 0);
const season = s => Math.floor((s.week % 52) / 13);
const genresOpen = s => Object.keys(GENRES).filter(g => GENRES[g].era <= s.era);
const level = (s, k) => s.fac[k] || 0;
const personOf = (s, id) => s.talent.find(t => t.id === id);

function newState() {
  const s = { v: 4, shift: 0, rerolls: 0, held: null, cash: 150e3, fame: 0, era: 0, week: 0, nextId: 1, fac: {}, talent: [], scripts: [], films: [], work: [], offers: [], library: [], awards: [], log: [],
    trend: { hot: 'comedy', cold: 'western' }, rivals: D.RIVALS.map(name => ({ name, year: 0, film: null })), totalGross: 0, released: 0, hits: 0, certs: 0, press: 0,
    legacy: 0, achieved: [], yearGross: 0 };
  for (let i = 0; i < 7; i++) s.talent.push(person(s, 'actor'));
  for (let i = 0; i < 4; i++) s.talent.push(person(s, 'director'));
  newScripts(s);
  return s;
}

function person(s, role) {
  const sc = level(s, 'scouts');
  const top = clamp(58 + s.era * 4 + s.fame / 60, 58, 95);
  const skill = int(22, clamp(top + sc * 1.5, 30, 95));
  const used = new Set(s.talent.map(t => t.name));
  let name; do { name = pick(D.FIRST) + ' ' + pick(D.LAST); } while (used.has(name));
  return { id: s.nextId++, role, name, skill, star: clamp(int(0, skill) - 10 + (Math.random() < .12 ? 30 : 0), 1, 90),
    likes: pick(genresOpen(s)), age: int(19, 50), films: 0, contract: 0, busy: false,
    potential: clamp(skill + int(6, 32) + sc * 2, skill + 3, 98), mood: 70, fatigue: 0 };
}

function salary(s, t) {
  const share = (0.015 + (t.star / 100) ** 2 * 0.5 + (t.skill / 100) ** 2 * 0.14) * (t.role === 'director' ? 0.8 : 1);
  // stars ask a famous studio for more
  return Math.round(market(s) * share * (1 + Math.min(s.fame, 1000) / 600) * (1 - level(s, 'school') * 0.04));
}
const fee = (s, t) => t.contract > 0 ? 0 : salary(s, t);

function script(s, sequelOf) {
  const genre = sequelOf ? sequelOf.genre : pick(genresOpen(s));
  const quality = clamp(int(20, 72) + level(s, 'writers') * 2 + (sequelOf ? -4 : 0), 10, 99);
  const part = (sequelOf ? sequelOf.part : 0) + 1;
  const base = sequelOf ? sequelOf.base : pick(D.TITLE_A) + ' ' + pick(D.TITLE_B[genre]);
  return { id: s.nextId++, genre, quality, part, base, title: part > 1 ? `${base} ${part}` : base,
    price: Math.round(market(s) * (0.01 + (quality / 100) ** 3 * 0.18) * (sequelOf ? 1.6 : 1)),
    hype: sequelOf ? clamp(1 + (sequelOf.q - 55) / 80, 0.8, 1.55) * 0.93 ** (part - 2) : 1 };
}
function newScripts(s) {
  const held = s.scripts.find(x => x.id === s.held);   // the one on your desk stays
  s.scripts = s.scripts.filter(x => x.part > 1 && x !== held).slice(-3);
  if (held) s.scripts.unshift(held);
  for (let i = 0; i < 4; i++) s.scripts.push(script(s));
}
// asking again and again gets expensive; the regular scripts every 8 weeks reset the price
const rewriteCost = s => Math.round(market(s) * 0.03 * 2 ** (s.rerolls || 0));
function refreshScripts(s) {
  if (s.cash < rewriteCost(s)) return false;
  s.cash -= rewriteCost(s); s.rerolls = (s.rerolls || 0) + 1; newScripts(s); return true;
}

const slots = s => 1 + level(s, 'stages');
const shooting = s => s.films.filter(f => f.stage === 'shoot').length;
const weeksFor = (format, budget) => Math.max(2, Math.round(BUDGETS[budget].weeks * FORMATS[format].wk));

// o = { format, dir, cameo }: all optional, and the defaults play exactly like the old game
function quality(s, genre, scriptQ, director, cast, budget, o = {}) {
  const format = o.format ?? 1, dir = o.dir ?? 1;
  const acting = cast.reduce((a, t) => a + t.skill, 0) / cast.length;
  let q = scriptQ * 0.4 + director.skill * 0.3 + acting * 0.3 + BUDGETS[budget].q + level(s, 'backlot') - s.era * 2.5;   // audiences expect more each era
  if (EFFECTS.includes(genre)) q += level(s, 'effects') * 1.5;
  q += [director, ...cast].filter(t => t.likes === genre).length * 2;
  q += FORMATS[format].q + DIRECTIONS[dir].q;
  if (format === 2) q -= clamp((78 - director.skill) / 4, 0, 12);                  // an epic drags in weak hands
  if (o.cameo && o.cameo.skill > 60) q += 2;
  const crew = [director, ...cast];
  q -= Math.max(0, crew.reduce((a, t) => a + (t.fatigue || 0), 0) / crew.length - 30) / 5;   // tired people do worse work
  q += (crew.reduce((a, t) => a + (t.mood ?? 70), 0) / crew.length - 60) / 12;
  return q;
}
function cost(s, sc, director, cast, budget, o = {}) {
  const format = o.format ?? 1;
  return Math.round(sc.price + fee(s, director) + cast.reduce((a, t) => a + fee(s, t), 0) + (o.cameo ? salary(s, o.cameo) * 0.5 : 0)
    + market(s) * BUDGETS[budget].cost * FORMATS[format].cost);
}
// how famous the cast is, 0 to 1: the lead counts most, a cameo helps a little
const fame01 = (cast, cameo) => Math.min(1, cast.map(t => t.star).sort((a, b) => b - a).reduce((a, v, i) => a + v * [0.6, 0.25, 0.15][i], 0) / 100 + (cameo ? cameo.star * 0.0015 : 0));
const budgetGross = (budget, genre, f) => BUDGETS[budget].gross + BUDGETS[budget].stars * f + (EFFECTS.includes(genre) ? BUDGETS[budget].fx : 0);
const cutGross = (dir, f, director) => DIRECTIONS[dir].gross + DIRECTIONS[dir].stars * f + DIRECTIONS[dir].skill * (director ? director.skill : 50) / 100;
const marketingGross = (m, q, cast, cameo) => MARKETING[m].gross + MARKETING[m].quality * clamp((q - 40) / 50, 0, 1) + MARKETING[m].stars * fame01(cast, cameo);
// films that run at the same time share their audience
const crowd = (s, except) => 1 / (1 + CROWD * s.films.filter(f => f.stage === 'cinema' && f !== except).length);
// expected ticket sales before marketing, trend, season and luck; o = { format, dir, cameo, genre, director }
function appeal(s, q, cast, budget, hype, o = {}) {
  const f = fame01(cast, o.cameo);
  return market(s) * 1.2 * (Math.max(q, 8) / 55) ** 1.8 * budgetGross(budget, o.genre, f) * cutGross(o.dir ?? 1, f, o.director) * (1 + f * 0.35)
    * (1 + Math.min(s.fame, 1000) / 4000) * FORMATS[o.format ?? 1].gross
    * (1 + level(s, 'publicity') * 0.03) * (1 + s.legacy * 0.1) * (1 + Math.max(0, 3 - s.era) * 0.2) * hype;   // early audiences are easy to please
}
const keep = s => 0.55 + level(s, 'cinemas') * 0.03;
function demand(s, genre, when) {
  let m = 1;
  if (s.trend.hot === genre) m *= 1.35;
  if (s.trend.cold === genre) m *= 0.75;
  if (GENRES[genre].season === when) m *= 1.2;
  return m;
}

function greenlight(s, scriptId, directorId, castIds, budget, o = {}) {
  const sc = s.scripts.find(x => x.id === scriptId);
  const director = s.talent.find(t => t.id === directorId && t.role === 'director' && !t.busy);
  const cast = castIds.map(id => s.talent.find(t => t.id === id && t.role === 'actor' && !t.busy)).filter(Boolean);
  if (!sc || !director || !cast.length || cast.length > 3 || shooting(s) >= slots(s)) return false;
  const format = o.format ?? 1, dir = o.dir ?? 1;
  if (!FORMATS[format] || !DIRECTIONS[dir]) return false;
  const cameo = o.cameoId ? s.talent.find(t => t.id === o.cameoId && t.role === 'actor' && !cast.includes(t)) : null;
  const opts = { format, dir, cameo };
  const total = cost(s, sc, director, cast, budget, opts);
  if (s.cash < total) return false;
  s.cash -= total;
  s.last = { directorId, castIds: cast.map(t => t.id), format, dir, budget };
  if (s.held === scriptId) s.held = null;
  const crew = [director, ...cast];
  const debut = crew.some(t => t.films === 0 && t.role === 'actor');
  crew.forEach(t => { t.busy = true; t.fatigue = clamp((t.fatigue || 0) + FORMATS[format].fat, 0, 100); if (t.contract > 0) t.contract--; });
  s.scripts = s.scripts.filter(x => x !== sc);
  s.films.push({ id: s.nextId++, title: sc.title, base: sc.base, part: sc.part, genre: sc.genre, budget, format, dir, hype: sc.hype, spent: total, teasers: 0,
    directorId, castIds: cast.map(t => t.id), cameoId: cameo ? cameo.id : null, debut,
    crew: { cast: cast.map(t => ({ star: t.star })), cameo: cameo ? { star: cameo.star } : null, director: { skill: director.skill } }, q: quality(s, sc.genre, sc.quality, director, cast, budget, opts) + rand(-12, 12),
    stage: 'shoot', done: 0, weeks: weeksFor(format, budget), event: null, hadEvent: false, earned: 0, gross: 0 });
  return true;
}

function choose(s, filmId, key) {
  const f = s.films.find(x => x.id === filmId);
  if (!f || f.event == null) return false;
  const c = EVENTS[f.event][key];
  const price = Math.round(market(s) * (c.cost || 0));
  if (price > s.cash) return false;
  s.cash -= price; f.spent += price;
  f.q += c.q || 0; f.weeks += c.weeks || 0; f.hype *= c.hype || 1; f.event = null;
  if (c.mood) [f.directorId, ...f.castIds].forEach(id => { const t = personOf(s, id); if (t) t.mood = clamp((t.mood ?? 70) + c.mood, 0, 100); });
  return true;
}

// a teaser trailer while the film is still shooting: buzz that lifts the opening
// It shows what is there: great footage builds buzz, weak footage scares people off.
const teaserCost = s => Math.round(market(s) * 0.12);
const footage = f => f.q >= 72 ? 'great' : f.q >= 60 ? 'good' : f.q >= 50 ? 'so-so' : 'weak';
const teaserReady = f => f.stage === 'shoot' && f.event == null && !f.teasers && f.done >= Math.ceil(f.weeks / 2);
function teaser(s, filmId) {
  const f = s.films.find(x => x.id === filmId);
  if (!f || !teaserReady(f) || s.cash < teaserCost(s)) return false;
  s.cash -= teaserCost(s); f.spent += teaserCost(s); f.teasers = 1;
  f.hype *= 1 + clamp((f.q - 52) / 200, -0.08, 0.14);
  return true;
}

// a press tour: the cast sell the film that is already in cinemas, and get tired doing it
const pressCost = s => Math.round(market(s) * 0.15);
const canPress = (s, f) => f.stage === 'cinema' && !f.pressed && f.ran < f.legs - 1 && f.castIds.some(id => { const t = personOf(s, id); return t && !t.busy; });
function pressTour(s, filmId) {
  const f = s.films.find(x => x.id === filmId);
  if (!f || !canPress(s, f) || s.cash < pressCost(s)) return false;
  s.cash -= pressCost(s); f.spent += pressCost(s); f.pressed = true; f.next *= 1.04 + 0.16 * fame01(f.castIds.map(id => personOf(s, id)).filter(Boolean));
  const crew = f.castIds.map(id => personOf(s, id)).filter(t => t && !t.busy);
  crew.forEach(t => { t.busy = true; t.fatigue = clamp((t.fatigue || 0) + 12, 0, 100); });
  s.work.push({ id: s.nextId++, kind: 'press', filmId, title: f.title, castIds: crew.map(t => t.id), done: 0, weeks: 2 });
  return true;
}

// The people a film was made with. Whoever has left the studio since still counts as they were while filming.
function starsOf(s, f) {
  const crew = f.crew || {}, cast = f.castIds.map((id, i) => personOf(s, id) || (crew.cast && crew.cast[i])).filter(Boolean);
  return { cast: cast.length ? cast : [{ star: 20 }], cameo: f.cameoId ? personOf(s, f.cameoId) || crew.cameo || null : null, director: personOf(s, f.directorId) || crew.director || null };
}
const marketingCost = (s, m) => Math.round(market(s) * MARKETING[m].cost);
function release(s, filmId, m) {
  const f = s.films.find(x => x.id === filmId && x.stage === 'ready');
  if (!f || s.cash < marketingCost(s, m)) return false;
  s.cash -= marketingCost(s, m); f.spent += marketingCost(s, m);
  const { cast, cameo, director } = starsOf(s, f);
  f.q = Math.round(clamp(f.q, 5, 100));
  const total = appeal(s, f.q, cast, f.budget, f.hype, { format: f.format, dir: f.dir, cameo, director, genre: f.genre }) * marketingGross(m, f.q, cast, cameo)
    * demand(s, f.genre, season(s)) * crowd(s, f) * rand(0.6, 1.4) * (f.re ? 0.3 : 1);
  const legs = Math.max(4, 4 + Math.floor(f.q / 14) + DIRECTIONS[f.dir ?? 1].legs);           // good films stay longer
  const decay = 0.45 + f.q / 250;
  const first = total * (1 - decay) / (1 - decay ** legs);
  Object.assign(f, { stage: 'cinema', legs, decay, next: first, total: Math.round(total), ran: 0, mk: market(s), me: s.era });
  return true;
}

// certification bars grow with the era, since bigger studios sell bigger
const certOf = f => { let c = 0; if (f.mk) CERTS.forEach((x, i) => { if (f.gross >= f.mk * x.at * (1 + 0.7 * (f.me || 0))) c = i + 1; }); return c; };

function finish(s, f, notes) {
  const profit = f.earned - f.spent;
  const people = [f.directorId, ...f.castIds].map(id => personOf(s, id)).filter(Boolean);
  const ratio = f.earned / Math.max(f.spent, 1);
  const cert = certOf(f);
  const fame = Math.round(clamp((f.q - 46) / 5 + (ratio > 1.8 ? 3 : ratio > 1.15 ? 1 : ratio < 0.7 ? -1 : 0) + cert * 2, -3, 14) * (f.re ? 0.4 : 1));
  s.fame = Math.max(0, s.fame + fame);
  if (!f.re) {
    s.released++;
    if (profit > 0) s.hits++;
    if (cert) s.certs++;
    people.forEach(t => {
      t.films++;
      t.star = clamp(t.star + Math.round(clamp((ratio - 1) * 5, -6, 6) + (f.q - 55) / 10 + cert * 2), 1, 100);
      const cap = Math.max(t.potential || 95, t.skill);
      t.skill = clamp(t.skill + int(0, 1 + Math.floor(level(s, 'school') / 3)) + (t.skill < cap && Math.random() < 0.5 ? 1 : 0), 1, Math.min(cap, 98));
      t.mood = clamp((t.mood ?? 70) + (profit > 0 ? 6 : -9) + (f.q >= 75 ? 3 : 0) + DIRECTIONS[f.dir ?? 1].mood, 0, 100);
    });
  }
  s.films = s.films.filter(x => x !== f);
  const entry = { id: f.id, title: f.title, base: f.base, part: f.part, genre: f.genre, q: f.q, gross: Math.round(f.gross), profit: Math.round(profit), year: year(s), week: s.week,
    directorId: f.directorId, castIds: f.castIds, budget: f.budget, cert, debut: !!f.debut, re: !!f.re, format: f.format ?? 1,
    x: f.mk ? Math.round(f.gross / f.mk * 100) / 100 : 0 };
  s.library.push(entry);
  if (!f.re && profit > 0 && f.q >= 60) s.scripts.push(script(s, entry));
  notes.push({ type: 'closed', film: entry, fame });
}

function awards(s, notes) {
  const y = year(s) - 1;
  const mine = s.library.filter(f => (f.week != null ? f.week > s.week - 52 : f.year === y) && !f.re);
  if (mine.length) {
    const best = mine.reduce((a, b) => (b.q > a.q ? b : a));
    const won = [];
    let newcomer = null;
    for (const [cat, bar] of [['Best Picture', 83], ['Best Director', 79], ['Best Performance', 75]]) {
      if (best.q + rand(-4, 4) >= bar + rand(0, 9)) won.push(cat);
    }
    const debuts = mine.filter(f => f.debut);
    if (debuts.length) {
      const nb = debuts.reduce((a, b) => (b.q > a.q ? b : a));
      if (nb.q + rand(-4, 4) >= 66 + rand(0, 8)) {
        won.push('Best New Talent'); newcomer = nb;
        const t = nb.castIds.map(id => personOf(s, id)).find(Boolean);
        if (t) t.star = clamp(t.star + 10, 1, 100);
      }
    }
    won.forEach(cat => s.awards.push({ year: y, cat, title: (cat === 'Best New Talent' ? newcomer : best).title }));
    const prize = Math.round(market(s) * 0.4 * won.length);
    s.cash += prize; s.fame += won.length * 8;
    if (won.length) s.talent.forEach(t => { if (t.id === best.directorId || best.castIds.includes(t.id)) t.star = clamp(t.star + 10, 1, 100); });
    notes.push({ type: 'awards', year: y, won, film: best, prize, newcomer: newcomer && newcomer !== best ? newcomer.title : null });
  }
  const table = [{ name: 'Your studio', gross: s.yearGross, you: true }, ...s.rivals.map(r => ({ name: r.name, gross: r.year }))].sort((a, b) => b.gross - a.gross);
  s.lastTable = { year: y, table };
  s.yearGross = 0; s.rivals.forEach(r => r.year = 0);
}

function yearTurn(s, notes) {
  s.talent.forEach(t => { t.age++; if (t.age > 55) t.skill = Math.max(20, t.skill - int(0, 2)); });
  // rival studios try to sign your out-of-contract stars
  for (const t of s.talent) {
    if (!t.busy && !t.contract && t.star >= 45 && t.films > 0 && Math.random() < 0.35 && !s.offers.some(o => o.id === t.id)) {
      s.offers.push({ id: t.id, price: Math.round(salary(s, t) * 3), until: s.week + 4, by: pick(s.rivals).name });
      notes.push({ type: 'offer', id: t.id });
    }
  }
  // some free agents move on (the unhappy first) and newcomers arrive
  for (const role of ['actor', 'director']) {
    const free = s.talent.filter(t => t.role === role && !t.busy && !t.contract && !s.offers.some(o => o.id === t.id))
      .sort((a, b) => ((a.mood ?? 70) - (b.mood ?? 70)) + (Math.random() - .5) * 40);
    const leave = free.slice(0, role === 'actor' ? 3 : 2);
    s.talent = s.talent.filter(t => !leave.includes(t) && !(t.age > 72 && !t.busy));
    const want = role === 'actor' ? 7 + Math.min(s.era, 4) : 4 + Math.min(Math.floor(s.era / 2), 3);
    while (s.talent.filter(t => t.role === role).length < want) s.talent.push(person(s, role));
  }
}

function tick(s) {
  const notes = [];
  s.week++;
  for (const f of [...s.films]) {
    if (f.stage === 'job') {
      if (++f.done >= f.weeks) { s.cash += f.pay; s.films = s.films.filter(x => x !== f); }
    } else if (f.stage === 'shoot') {
      if (f.event != null) continue;
      f.done++;
      if (f.done >= f.weeks) {
        f.stage = 'ready';
        s.talent.forEach(t => { if (t.id === f.directorId || f.castIds.includes(t.id)) t.busy = false; });
        notes.push({ type: 'ready', id: f.id });
      } else if (!f.hadEvent && Math.random() < 0.1) {
        f.hadEvent = true; f.event = int(0, EVENTS.length - 1);
        notes.push({ type: 'event', id: f.id });
      }
    } else if (f.stage === 'cinema') {
      const sales = f.next; f.next *= f.decay; f.ran++;
      f.gross += sales; s.totalGross += sales; s.yearGross += sales;
      f.earned += sales * keep(s); s.cash += sales * keep(s);
      if (f.ran >= f.legs) finish(s, f, notes);
    }
  }
  for (const w of [...s.work]) {
    if (++w.done >= w.weeks) {
      s.work = s.work.filter(x => x !== w); s.press++;
      w.castIds.forEach(id => { const t = personOf(s, id); if (t) { t.busy = false; t.star = clamp(t.star + 1, 1, 100); } });
    }
  }
  for (const t of s.talent) {
    t.fatigue = Math.max(0, (t.fatigue || 0) - (t.busy ? 1.5 : 3));
    t.mood = clamp((t.mood ?? 70) + ((t.mood ?? 70) < 65 ? 0.2 : -0.1), 0, 100);
  }
  s.offers = s.offers.filter(o => {
    const t = personOf(s, o.id);
    if (!t) return false;
    if (s.week < o.until) return true;
    if (t.busy) { o.until = s.week + 1; return true; }
    s.talent = s.talent.filter(x => x !== t);
    notes.push({ type: 'lost', name: t.name, by: o.by });
    return false;
  });
  if (level(s, 'vault')) s.cash += royalties(s);
  for (const r of s.rivals) {
    if (!r.film || r.film.left <= 0) {
      const g = pick(genresOpen(s));
      r.film = { title: pick(D.TITLE_A) + ' ' + pick(D.TITLE_B[g]), genre: g, next: market(s) * rand(0.1, 0.8), left: int(4, 9) };
    }
    r.film.sales = r.film.next; r.film.next *= 0.7; r.film.left--; r.year += r.film.sales;
  }
  if (s.week % 8 === 0) { s.rerolls = 0; newScripts(s); }
  if (s.week % 26 === 0) {
    const g = genresOpen(s).sort(() => Math.random() - .5);
    s.trend = { hot: g[0], cold: g[1] };
    notes.push({ type: 'trend' });
  }
  if (s.week % 52 === 0) { awards(s, notes); yearTurn(s, notes); }
  return notes;
}
// the vault only pays for the best 30 films of the current and previous era's money
function royalties(s) {
  const sum = s.library.map(f => f.gross).sort((a, b) => b - a).slice(0, 30).reduce((a, b) => a + b, 0);
  return Math.min(sum * level(s, 'vault') * 0.0012, market(s) * level(s, 'vault') * 0.015);
}

const facCost = (s, k) => Math.round(FACILITIES[k].base * 5 ** level(s, k));
const facLocked = (s, k) => level(s, k) > s.era;
function build(s, k) {
  if (!FACILITIES[k] || level(s, k) >= FACILITIES[k].max || facLocked(s, k) || s.cash < facCost(s, k)) return false;
  s.cash -= facCost(s, k); s.fac[k] = level(s, k) + 1; return true;
}

function sign(s, id) {
  const t = personOf(s, id);
  if (!t || t.contract > 0 || s.cash < salary(s, t) * 3) return false;
  s.cash -= salary(s, t) * 3; t.contract = 5; t.mood = clamp((t.mood ?? 70) + 8, 0, 100); return true;
}
function resign(s, id) {
  const o = s.offers.find(x => x.id === id), t = personOf(s, id);
  if (!o || !t || s.cash < o.price) return false;
  s.cash -= o.price; t.contract = 5; t.mood = clamp((t.mood ?? 70) + 10, 0, 100);
  s.offers = s.offers.filter(x => x !== o); return true;
}
function letGo(s, id) {
  if (!s.offers.some(o => o.id === id)) return false;
  s.offers = s.offers.filter(o => o.id !== id);
  s.talent = s.talent.filter(t => t.id !== id || t.busy); return true;
}
const scoutCost = s => Math.round(market(s) * 0.05 * (1 - level(s, 'scouts') * 0.05));
function scout(s, role) {
  if (s.cash < scoutCost(s)) return false;
  s.cash -= scoutCost(s);
  const free = s.talent.filter(t => t.role === role && !t.busy && !t.contract && !s.offers.some(o => o.id === t.id)).sort((a, b) => a.skill + a.star - b.skill - b.star);
  if (free.length) s.talent = s.talent.filter(t => t !== free[0]);
  s.talent.push(person(s, role));
  return true;
}

// a restored classic: an old hit goes back to cinemas. No shooting, cheap, and it sells on its name
const restoreCost = s => Math.round(market(s) * 0.25);
const canRestore = (s, e) => !!e && e.q >= 60 && !e.re && !e.reDone && (e.week != null ? s.week - e.week >= 104 : year(s) - e.year >= 2);
function restore(s, entryId) {
  const e = s.library.find(x => x.id === entryId);
  if (!canRestore(s, e) || s.cash < restoreCost(s)) return false;
  s.cash -= restoreCost(s); e.reDone = true;
  s.films.push({ id: s.nextId++, title: `${e.title} (Restored)`, base: e.base, part: e.part, genre: e.genre, budget: 1, format: 1, dir: 1, hype: 1, spent: restoreCost(s), teasers: 0,
    directorId: e.directorId, castIds: e.castIds.filter(id => personOf(s, id)), cameoId: null, debut: false, re: true, q: Math.min(100, e.q + 2),
    stage: 'ready', done: 0, weeks: 0, event: null, hadEvent: true, earned: 0, gross: 0 });
  return true;
}

function nextEra(s) {
  const e = ERAS[s.era + 1];
  if (!e) return null;
  return { era: e, cost: e.market * 2.5, films: e.films, fame: e.fame, ok: s.released >= e.films && s.fame >= e.fame && s.cash >= e.market * 2.5 };
}
function advance(s) {
  const n = nextEra(s);
  if (!n || !n.ok) return false;
  s.era++; s.shift = (s.shift || 0) + Math.max(0, ERAS[s.era].year - year(s)); newScripts(s);
  s.talent.push(person(s, 'actor'), person(s, 'director'));
  return true;
}

// a studio that runs out of money can always shoot a commercial and earn its way back
const broke = s => !s.films.length && !s.work.length && s.cash < market(s) * 1.2;
function takeJob(s) {
  if (!broke(s)) return false;
  s.films.push({ id: s.nextId++, stage: 'job', done: 0, weeks: 4, pay: Math.round(market(s) * 1.5), castIds: [] });
  return true;
}

// one point per era from the Blockbuster era on, plus one for every tenfold above a billion in tickets
const legacyGain = s => s.era < 4 ? 0 : s.era - 3 + Math.max(0, Math.floor(Math.log10(Math.max(1, s.totalGross) / 1e9)));
function sell(s) {
  const gain = legacyGain(s);
  if (!gain) return s;
  const n = newState();
  n.legacy = s.legacy + gain; n.achieved = s.achieved; n.cash *= 1 + Math.min(n.legacy, 40) * 0.2;
  return n;
}

const ACHIEVEMENTS = [
  ['first', 'Opening night', 'Release your first film', s => s.released >= 1],
  ['ten', 'Working studio', 'Release 10 films', s => s.released >= 10],
  ['fifty', 'Dream factory', 'Release 50 films', s => s.released >= 50],
  ['hundred', 'Century', 'Release 100 films', s => s.released >= 100],
  ['hit', 'In the black', 'Make a profit on 5 films', s => s.hits >= 5],
  ['master', 'Masterpiece', 'Release a film rated 90 or more', s => s.library.some(f => f.q >= 90)],
  ['turkey', 'Turkey', 'Release a film rated under 25', s => s.library.some(f => f.q < 25)],
  ['award', 'Acceptance speech', 'Win an award', s => s.awards.length >= 1],
  ['sweep', 'Clean sweep', 'Win all three awards in one year', s => s.awards.some(a => s.awards.filter(b => b.year === a.year).length >= 3)],
  ['shelf', 'Trophy cabinet', 'Win 12 awards', s => s.awards.length >= 12],
  ['trilogy', 'Trilogy', 'Finish a third part', s => s.library.some(f => f.part >= 3)],
  ['saga', 'Endless saga', 'Finish a sixth part', s => s.library.some(f => f.part >= 6)],
  ['range', 'Range', 'Release films in 10 genres', s => new Set(s.library.map(f => f.genre)).size >= 10],
  ['top', 'Number one', 'Top the yearly studio chart', s => s.lastTable && s.lastTable.table[0].you],
  ['billion', 'Billion club', 'Sell a billion in tickets', s => s.totalGross >= 1e9],
  ['lot', 'Company town', 'Have 20 facility levels', s => Object.values(s.fac).reduce((a, b) => a + b, 0) >= 20],
  ['future', 'The future', 'Reach the Immersive era', s => s.era >= 7],
  ['legacy', 'Second act', 'Sell a studio and start again', s => s.legacy > 0],
  ['blockbuster', 'Blockbuster', 'Release a Blockbuster', s => s.library.some(f => f.cert >= 2)],
  ['phenom', 'Phenomenon', 'Release a Phenomenon', s => s.library.some(f => f.cert >= 3)],
  ['wall', 'Wall of posters', 'Release 10 Hits, Blockbusters or Phenomena', s => (s.certs || 0) >= 10],
  ['newtalent', 'Eye for talent', 'Win Best New Talent', s => s.awards.some(a => a.cat === 'Best New Talent')],
  ['star', 'Superstar', 'Have a star reach 90 stardom', s => s.talent.some(t => t.star >= 90)],
  ['lifer', 'Studio family', 'Have someone make 6 films for you', s => s.talent.some(t => t.films >= 6)],
  ['classic', 'Restored classic', 'Re-release an old hit', s => s.library.some(f => f.re)],
  ['junket', 'Press junket', 'Send casts on 10 press tours', s => (s.press || 0) >= 10]
];
function checkAchievements(s) {
  const got = ACHIEVEMENTS.filter(a => !s.achieved.includes(a[0]) && a[3](s));
  got.forEach(a => s.achieved.push(a[0]));
  return got;
}

// Saves can come from a code or file someone else made, so every value is checked and anything
// unknown is dropped. Returns null when there is nothing usable.
const LEGACY_CAP = 20;
function load(x) {
  if (!x || typeof x !== 'object' || !Array.isArray(x.talent)) return null;
  const num = (v, a = 0, b = Number.MAX_VALUE) => typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : a;
  const or = (v, d, a, b) => typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : d;
  const whole = (v, a = 0, b = 1e9) => Math.floor(num(v, a, b));
  const arr = v => Array.isArray(v) ? v.filter(i => i && typeof i === 'object') : [];
  const ids = v => Array.isArray(v) ? v.filter(i => Number.isInteger(i) && i > 0).slice(0, 3) : [];
  const text = (v, d) => typeof v === 'string' && v ? v.slice(0, 80) : d;
  const gen = g => typeof g === 'string' && Object.hasOwn(GENRES, g) ? g : 'drama';
  const s = newState();
  s.talent = []; s.scripts = []; s.films = [];
  for (const k of ['cash', 'totalGross', 'yearGross']) s[k] = num(x[k]);
  for (const k of ['fame', 'week', 'released', 'hits', 'certs', 'press', 'shift']) s[k] = whole(x[k]);
  s.era = whole(x.era, 0, ERAS.length - 1);
  s.rerolls = whole(x.rerolls, 0, 20);
  if (x.shift === undefined) s.shift = Math.max(0, ERAS[s.era].year - year(s));   // from before the calendar followed the eras
  if (x.v === undefined || x.v < 2) for (let i = 1; i <= s.era; i++) s.cash += ERAS[i].market * 2.5;   // the oldest saves paid to enter each era
  s.legacy = whole(x.legacy, 0, LEGACY_CAP);
  for (const k in FACILITIES) { const l = whole(x.fac && x.fac[k], 0, FACILITIES[k].max); if (l) s.fac[k] = l; }
  s.talent = arr(x.talent).map(t => { const skill = whole(t.skill, 1, 100); return { id: whole(t.id), role: t.role === 'director' ? 'director' : 'actor', name: text(t.name, 'Unknown'), skill, star: whole(t.star, 1, 100), likes: gen(t.likes),
    age: whole(t.age, 16, 120), films: whole(t.films), contract: whole(t.contract, 0, 5), busy: false, potential: or(t.potential, clamp(skill + int(8, 35), skill, 98), 1, 100), mood: or(t.mood, 70, 0, 100), fatigue: num(t.fatigue, 0, 100) }; });
  const idea = f => ({ id: whole(f.id), genre: gen(f.genre), title: text(f.title, 'Untitled'), base: text(f.base, text(f.title, 'Untitled')), part: whole(f.part, 1, 999) });
  s.scripts = arr(x.scripts).map(f => ({ ...idea(f), quality: whole(f.quality, 10, 99), price: num(f.price), hype: or(f.hype, 1, 0.1, 3) }));
  s.held = s.scripts.some(f => f.id === x.held) ? x.held : null;
  const face = t => t && typeof t === 'object' ? { star: whole(t.star, 1, 100) } : null;
  s.films = arr(x.films).filter(f => ['job', 'shoot', 'ready', 'cinema'].includes(f.stage)).map(f => {
    if (f.stage === 'job') return { id: whole(f.id), stage: 'job', done: whole(f.done), weeks: 4, pay: num(f.pay), castIds: [] };
    const o = { ...idea(f), budget: whole(f.budget, 0, BUDGETS.length - 1), format: whole(or(f.format, 1, 0, 2)), dir: whole(or(f.dir, 1, 0, 2)), hype: or(f.hype, 1, 0.1, 5), spent: num(f.spent), teasers: whole(f.teasers, 0, 1),
      directorId: whole(f.directorId), castIds: ids(f.castIds), cameoId: f.cameoId ? whole(f.cameoId) : null, debut: !!f.debut, q: num(f.q, -50, 150), stage: f.stage, done: whole(f.done), weeks: whole(f.weeks, 0, 100),
      event: Number.isInteger(f.event) && EVENTS[f.event] ? f.event : null, hadEvent: !!f.hadEvent, earned: num(f.earned), gross: num(f.gross), ...(f.re ? { re: true } : {}) };
    if (f.crew && typeof f.crew === 'object') o.crew = { cast: arr(f.crew.cast).slice(0, 3).map(face), cameo: face(f.crew.cameo), director: f.crew.director && typeof f.crew.director === 'object' ? { skill: whole(f.crew.director.skill, 1, 100) } : null };
    if (o.stage === 'cinema') Object.assign(o, { legs: whole(f.legs, 1, 40), decay: num(f.decay, 0.1, 0.99), next: num(f.next), total: num(f.total), ran: whole(f.ran), mk: num(f.mk, 1), me: whole(f.me, 0, 7), ...(f.pressed ? { pressed: true } : {}) });
    if (o.stage === 'shoot') s.talent.forEach(t => { if (t.id === o.directorId || o.castIds.includes(t.id)) t.busy = true; });
    return o;
  });
  s.work = arr(x.work).map(w => ({ id: whole(w.id), kind: 'press', filmId: whole(w.filmId), title: text(w.title, 'a film'), castIds: ids(w.castIds), done: whole(w.done), weeks: whole(w.weeks, 1, 10) }));
  s.work.forEach(w => s.talent.forEach(t => { if (w.castIds.includes(t.id)) t.busy = true; }));
  s.offers = arr(x.offers).filter(o => personOf(s, o.id)).map(o => ({ id: o.id, price: num(o.price), until: whole(o.until), by: D.RIVALS.includes(o.by) ? o.by : D.RIVALS[0] }));
  s.library = arr(x.library).map(f => ({ ...idea(f), q: whole(f.q, 0, 100), gross: num(f.gross), profit: typeof f.profit === 'number' && isFinite(f.profit) ? f.profit : 0, year: whole(f.year), ...(typeof f.week === 'number' ? { week: whole(f.week) } : {}),
    directorId: whole(f.directorId), castIds: ids(f.castIds), budget: whole(f.budget, 0, 3), cert: whole(f.cert, 0, CERTS.length), debut: !!f.debut, re: !!f.re, format: whole(or(f.format, 1, 0, 2)), x: num(f.x), ...(f.reDone ? { reDone: true } : {}) }));
  s.awards = arr(x.awards).map(a => ({ year: whole(a.year), cat: ['Best Picture', 'Best Director', 'Best Performance', 'Best New Talent'].includes(a.cat) ? a.cat : 'Award', title: text(a.title, '') }));
  const open = genresOpen(s);
  s.trend = { hot: open.includes(x.trend && x.trend.hot) ? x.trend.hot : open[0], cold: open.includes(x.trend && x.trend.cold) ? x.trend.cold : open[1] };
  s.rivals = D.RIVALS.map((name, i) => { const q = arr(x.rivals)[i] || {}, f = q.film;
    return { name, year: num(q.year), film: f && typeof f === 'object' ? { title: text(f.title, 'Untitled'), genre: gen(f.genre), next: num(f.next), left: whole(f.left, 0, 20), sales: num(f.sales) } : null }; });
  s.achieved = ACHIEVEMENTS.map(a => a[0]).filter(k => Array.isArray(x.achieved) && x.achieved.includes(k));
  const t = x.lastTable;
  s.lastTable = t && Array.isArray(t.table) && t.table.length ? { year: whole(t.year), table: arr(t.table).map(q => ({ name: q.you ? 'Your studio' : text(q.name, ''), gross: num(q.gross), ...(q.you ? { you: true } : {}) })) } : null;
  if (s.lastTable && !s.lastTable.table.length) s.lastTable = null;
  if (x.last && typeof x.last === 'object') s.last = { directorId: whole(x.last.directorId), castIds: ids(x.last.castIds), format: whole(x.last.format, 0, 2), dir: whole(x.last.dir, 0, 2), budget: whole(x.last.budget, 0, 3) };
  s.nextId = Math.max(whole(x.nextId, 1), 1, ...[...s.talent, ...s.scripts, ...s.films, ...s.work, ...s.library].map(i => i.id + 1));
  while (s.talent.filter(t => t.role === 'actor').length < 5) s.talent.push(person(s, 'actor'));
  while (s.talent.filter(t => t.role === 'director').length < 3) s.talent.push(person(s, 'director'));
  if (!s.scripts.length) newScripts(s);
  return s;
}

const api = { load, newState, tick, greenlight, choose, teaser, pressTour, release, build, sign, resign, letGo, scout, restore, advance, takeJob, sell, refreshScripts,
  market, year, season, genresOpen, level, personOf, salary, fee, quality, cost, appeal, marketingGross, fame01, crowd, starsOf, footage, keep, demand, slots, shooting, weeksFor, marketingCost, teaserCost, teaserReady,
  pressCost, canPress, restoreCost, canRestore, certOf, rewriteCost, facCost, facLocked, scoutCost, nextEra, broke, legacyGain, royalties, ACHIEVEMENTS, checkAchievements };
if (typeof module !== 'undefined') module.exports = api; else root.Engine = api;
})(this);
