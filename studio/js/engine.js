(function (root) {
const D = typeof module !== 'undefined' ? require('./data.js') : root.Data;
const { ERAS, GENRES, FORMATS, DIRECTIONS, CERTS, BUDGETS, MARKETING, FACILITIES, EVENTS } = D;
const rand = (a, b) => a + Math.random() * (b - a);
const int = (a, b) => Math.floor(rand(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const market = s => ERAS[s.era].market;
const year = s => 1920 + Math.floor(s.week / 52);
const season = s => Math.floor((s.week % 52) / 13);
const genresOpen = s => Object.keys(GENRES).filter(g => GENRES[g].era <= s.era);
const level = (s, k) => s.fac[k] || 0;
const personOf = (s, id) => s.talent.find(t => t.id === id);

function newState() {
  const s = { v: 3, cash: 150e3, fame: 0, era: 0, week: 0, nextId: 1, fac: {}, talent: [], scripts: [], films: [], work: [], offers: [], library: [], awards: [], log: [],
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
  return Math.round(market(s) * share * (1 - level(s, 'school') * 0.04));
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
  const sequels = s.scripts.filter(x => x.part > 1);
  s.scripts = sequels.slice(-3);
  for (let i = 0; i < 4; i++) s.scripts.push(script(s));
}
const rewriteCost = s => Math.round(market(s) * 0.03);
function refreshScripts(s) {
  if (s.cash < rewriteCost(s)) return false;
  s.cash -= rewriteCost(s); newScripts(s); return true;
}

const slots = s => 1 + level(s, 'stages');
const shooting = s => s.films.filter(f => f.stage === 'shoot').length;
const weeksFor = (format, budget) => Math.max(2, Math.round(BUDGETS[budget].weeks * FORMATS[format].wk));

// o = { format, dir, cameo }: all optional, and the defaults play exactly like the old game
function quality(s, genre, scriptQ, director, cast, budget, o = {}) {
  const format = o.format ?? 1, dir = o.dir ?? 1;
  const acting = cast.reduce((a, t) => a + t.skill, 0) / cast.length;
  let q = scriptQ * 0.4 + director.skill * 0.3 + acting * 0.3 + BUDGETS[budget].q + level(s, 'backlot') - s.era * 2.5;   // audiences expect more each era
  if (['action', 'scifi', 'adventure', 'epic', 'horror', 'superhero', 'fantasy', 'disaster'].includes(genre)) q += level(s, 'effects') * 1.5;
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
// expected ticket sales before marketing, trend, season and luck
function appeal(s, q, cast, budget, hype, o = {}) {
  const stars = cast.reduce((a, t) => a + t.star, 0) + (o.cameo ? o.cameo.star * 0.6 : 0);
  return market(s) * 1.22 * (Math.max(q, 8) / 55) ** 1.8 * BUDGETS[budget].gross * (1 + stars / 500) * (1 + Math.min(s.fame, 1000) / 4000)
    * FORMATS[o.format ?? 1].gross * DIRECTIONS[o.dir ?? 1].gross
    * (1 + level(s, 'publicity') * 0.03) * (1 + s.legacy * 0.1) * (1 + Math.max(0, 3 - s.era) * 0.12) * hype;   // early audiences are easy to please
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
  const crew = [director, ...cast];
  const debut = crew.some(t => t.films === 0 && t.role === 'actor');
  crew.forEach(t => { t.busy = true; t.fatigue = clamp((t.fatigue || 0) + FORMATS[format].fat, 0, 100); if (t.contract > 0) t.contract--; });
  s.scripts = s.scripts.filter(x => x !== sc);
  s.films.push({ id: s.nextId++, title: sc.title, base: sc.base, part: sc.part, genre: sc.genre, budget, format, dir, hype: sc.hype, spent: total, teasers: 0,
    directorId, castIds: cast.map(t => t.id), cameoId: cameo ? cameo.id : null, debut, q: quality(s, sc.genre, sc.quality, director, cast, budget, opts) + rand(-12, 12),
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
const teaserCost = s => Math.round(market(s) * 0.04);
const teaserReady = f => f.stage === 'shoot' && f.event == null && !f.teasers && f.done >= Math.ceil(f.weeks / 2);
function teaser(s, filmId) {
  const f = s.films.find(x => x.id === filmId);
  if (!f || !teaserReady(f) || s.cash < teaserCost(s)) return false;
  s.cash -= teaserCost(s); f.spent += teaserCost(s); f.teasers = 1;
  f.hype *= 1.06 + clamp((f.q - 45) / 250, 0, 0.14);
  return true;
}

// a press tour: the cast sell the film that is already in cinemas, and get tired doing it
const pressCost = s => Math.round(market(s) * 0.1);
const canPress = (s, f) => f.stage === 'cinema' && !f.pressed && f.ran < f.legs - 1 && f.castIds.some(id => { const t = personOf(s, id); return t && !t.busy; });
function pressTour(s, filmId) {
  const f = s.films.find(x => x.id === filmId);
  if (!f || !canPress(s, f) || s.cash < pressCost(s)) return false;
  s.cash -= pressCost(s); f.spent += pressCost(s); f.pressed = true; f.next *= 1.18;
  const crew = f.castIds.map(id => personOf(s, id)).filter(t => t && !t.busy);
  crew.forEach(t => { t.busy = true; t.fatigue = clamp((t.fatigue || 0) + 12, 0, 100); });
  s.work.push({ id: s.nextId++, kind: 'press', filmId, title: f.title, castIds: crew.map(t => t.id), done: 0, weeks: 2 });
  return true;
}

const marketingCost = (s, m) => Math.round(market(s) * MARKETING[m].cost);
function release(s, filmId, m) {
  const f = s.films.find(x => x.id === filmId && x.stage === 'ready');
  if (!f || s.cash < marketingCost(s, m)) return false;
  s.cash -= marketingCost(s, m); f.spent += marketingCost(s, m);
  const cast = f.castIds.map(id => personOf(s, id)).filter(Boolean);
  const cameo = f.cameoId ? personOf(s, f.cameoId) : null;
  f.q = Math.round(clamp(f.q, 5, 100));
  const total = appeal(s, f.q, cast.length ? cast : [{ star: 20 }], f.budget, f.hype, { format: f.format, dir: f.dir, cameo }) * MARKETING[m].gross * demand(s, f.genre, season(s))
    * rand(0.55, 1.45) * (f.re ? 0.6 : 1);
  const legs = 4 + Math.floor(f.q / 14);           // good films stay longer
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
  const entry = { id: f.id, title: f.title, base: f.base, part: f.part, genre: f.genre, q: f.q, gross: Math.round(f.gross), profit: Math.round(profit), year: year(s),
    directorId: f.directorId, castIds: f.castIds, budget: f.budget, cert, debut: !!f.debut, re: !!f.re, format: f.format ?? 1,
    x: f.mk ? Math.round(f.gross / f.mk * 100) / 100 : 0 };
  s.library.push(entry);
  if (!f.re && profit > 0 && f.q >= 60) s.scripts.push(script(s, entry));
  notes.push({ type: 'closed', film: entry, fame });
}

function awards(s, notes) {
  const y = year(s) - 1;
  const mine = s.library.filter(f => f.year === y && !f.re);
  if (mine.length) {
    const best = mine.reduce((a, b) => (b.q > a.q ? b : a));
    const won = [];
    for (const [cat, bar] of [['Best Picture', 83], ['Best Director', 79], ['Best Performance', 75]]) {
      if (best.q + rand(-4, 4) >= bar + rand(0, 9)) won.push(cat);
    }
    const debuts = mine.filter(f => f.debut);
    if (debuts.length) {
      const nb = debuts.reduce((a, b) => (b.q > a.q ? b : a));
      if (nb.q + rand(-4, 4) >= 66 + rand(0, 8)) {
        won.push('Best New Talent');
        const t = nb.castIds.map(id => personOf(s, id)).find(Boolean);
        if (t) t.star = clamp(t.star + 10, 1, 100);
      }
    }
    won.forEach(cat => s.awards.push({ year: y, cat, title: best.title }));
    const prize = Math.round(market(s) * 0.4 * won.length);
    s.cash += prize; s.fame += won.length * 8;
    if (won.length) s.talent.forEach(t => { if (t.id === best.directorId || best.castIds.includes(t.id)) t.star = clamp(t.star + 10, 1, 100); });
    notes.push({ type: 'awards', year: y, won, film: best, prize });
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
  if (s.week % 8 === 0) newScripts(s);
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

const facCost = (s, k) => Math.round(FACILITIES[k].base * 4.5 ** level(s, k));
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
const restoreCost = s => Math.round(market(s) * 0.1);
const canRestore = (s, e) => !!e && e.q >= 60 && !e.re && !e.reDone && year(s) - e.year >= 2;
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
  s.era++; newScripts(s);
  s.talent.push(person(s, 'actor'), person(s, 'director'));
  return true;
}

// old saves paid to enter each era: give that money back once. v3 adds careers: mood, energy, potential, offers
function migrate(s) {
  if (s.v < 2) { for (let i = 1; i <= s.era; i++) s.cash += ERAS[i].market * 2.5; s.v = 2; }
  if (s.v < 3) {
    s.talent.forEach(t => {
      if (t.potential == null) t.potential = clamp(t.skill + int(8, 35), t.skill + 5, 98);
      if (t.mood == null) t.mood = 70;
      if (t.fatigue == null) t.fatigue = 0;
    });
    s.work = s.work || []; s.offers = s.offers || [];
    s.certs = s.certs || 0; s.press = s.press || 0;
    s.v = 3;
  }
  s.work = s.work || []; s.offers = s.offers || [];
  return s;
}
// a studio that runs out of money can always shoot a commercial and earn its way back
const broke = s => !s.films.length && !s.work.length && s.cash < market(s) * 1.2;
function takeJob(s) {
  if (!broke(s)) return false;
  s.films.push({ id: s.nextId++, stage: 'job', done: 0, weeks: 4, pay: Math.round(market(s) * 1.5), castIds: [] });
  return true;
}

const legacyGain = s => s.era < 4 ? 0 : Math.max(0, Math.floor(Math.sqrt(s.totalGross / 4e7)));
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

const api = { newState, tick, greenlight, choose, teaser, pressTour, release, build, sign, resign, letGo, scout, restore, advance, takeJob, migrate, sell, refreshScripts,
  market, year, season, genresOpen, level, personOf, salary, fee, quality, cost, appeal, keep, demand, slots, shooting, weeksFor, marketingCost, teaserCost, teaserReady,
  pressCost, canPress, restoreCost, canRestore, certOf, rewriteCost, facCost, facLocked, scoutCost, nextEra, broke, legacyGain, royalties, ACHIEVEMENTS, checkAchievements };
if (typeof module !== 'undefined') module.exports = api; else root.Engine = api;
})(this);
