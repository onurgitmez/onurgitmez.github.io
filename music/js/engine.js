(function (root) {
const D = typeof module !== 'undefined' ? require('./data.js') : root.Data;
const { ERAS, GENRES, FORMATS, BUDGETS, SOUNDS, MARKETING, CROWD, TOURS, CERTS, FACILITIES, EVENTS } = D;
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
const artistOf = (s, id) => s.artists.find(a => a.id === id);
const producerOf = (s, id) => s.producers.find(p => p.id === id);

function newState() {
  const s = { v: 2, cash: 150e3, fame: 0, era: 0, week: 0, nextId: 1, fac: {}, artists: [], producers: [], albums: [], work: [], offers: [],
    library: [], awards: [], trend: { hot: 'folk', cold: 'blues' }, rivals: D.RIVALS.map(name => ({ name, year: 0, rec: null })),
    totalGross: 0, released: 0, hits: 0, gold: 0, tours: 0, legacy: 0, achieved: [], yearGross: 0, lastTable: null };
  for (let i = 0; i < 6; i++) s.artists.push(newArtist(s));
  for (let i = 0; i < 3; i++) s.producers.push(newProducer(s));
  return s;
}

function uniqueName(s, band) {
  const used = new Set([...s.artists, ...s.producers].map(t => t.name));
  let n;
  do { n = band ? `The ${pick(D.BAND_A)} ${pick(D.BAND_B)}` : `${pick(D.FIRST)} ${pick(D.LAST)}`; } while (used.has(n));
  return n;
}
const topSkill = s => clamp(58 + s.era * 4 + s.fame / 60, 58, 95);
function newArtist(s) {
  const ar = level(s, 'ar'), band = Math.random() < 0.4;
  const skill = int(20, clamp(topSkill(s) - 8 + ar * 2, 30, 95));
  return { id: s.nextId++, role: 'artist', kind: band ? 'band' : 'solo', name: uniqueName(s, band), skill,
    writing: clamp(skill + int(-16, 16), 8, 95), potential: clamp(skill + int(6, 32) + ar * 2, skill + 3, 98),
    star: clamp(int(0, skill) - 14 + (Math.random() < 0.1 ? 28 : 0), 1, 85), genre: pick(genresOpen(s)), age: int(17, 38),
    mood: 70, fatigue: 0, albums: 0, contract: 0, busy: null, comp: -999 };
}
function newProducer(s) {
  const skill = int(25, topSkill(s));
  return { id: s.nextId++, role: 'producer', name: uniqueName(s, false), skill, star: clamp(int(0, skill) - 10, 1, 90), spec: pick(genresOpen(s)), age: int(28, 58), albums: 0, busy: null };
}

// what an artist or producer costs for one album
function salary(s, t) {
  const share = t.role === 'producer' ? 0.012 + (t.star / 100) ** 2 * 0.35 + (t.skill / 100) ** 2 * 0.12
    : 0.015 + (t.star / 100) ** 2 * 0.5 + (t.skill / 100) ** 2 * 0.14;
  return Math.round(market(s) * share * (1 - level(s, 'academy') * 0.04));
}
const fee = (s, t) => t.role === 'artist' && t.contract > 0 ? 0 : salary(s, t);
const signCost = (s, a) => Math.round(salary(s, a) * 2.4);

const slots = s => 1 + level(s, 'studios');
const recording = s => s.albums.filter(a => a.stage === 'record').length;
const weeksFor = (fmt, budget) => Math.max(2, Math.round(FORMATS[fmt].weeks * BUDGETS[budget].wk));

// p = { artist, producer, guest, genre, format, budget, sound }
function quality(s, p, muse = 50) {
  const { artist, producer, guest } = p, genre = p.genre || artist.genre;
  let q = artist.skill * 0.3 + artist.writing * 0.3 + producer.skill * 0.3 + muse * 0.1;
  q += BUDGETS[p.budget].q + SOUNDS[p.sound].q + FORMATS[p.format].q + level(s, 'writers') * 1.5 - s.era * 2.5;   // listeners expect more each era
  q += genre === artist.genre ? 3 : -6;
  if (producer.spec === genre) q += 2;
  if (guest && guest.skill > 60) q += 2;
  q -= Math.max(0, artist.fatigue - 30) / 5;
  q += (artist.mood - 60) / 12;
  if (FORMATS[p.format].id === 'dbl') q -= clamp((78 - artist.writing) / 3.5, 0, 12);   // filler
  return q;
}
function cost(s, p) {
  const studio = market(s) * BUDGETS[p.budget].cost * FORMATS[p.format].cost * (1 - level(s, 'pressing') * 0.04);
  return Math.round(studio + fee(s, p.producer) + fee(s, p.artist) + (p.guest ? salary(s, p.guest) * 0.5 : 0));
}
const fame01 = p => Math.min(1, (p.artist.star + (p.guest ? p.guest.star * 0.6 : 0)) / 100);
const budgetGross = p => BUDGETS[p.budget].gross + BUDGETS[p.budget].fans * fame01(p);
const soundGross = p => { const x = SOUNDS[p.sound]; return x.gross + x.star * fame01(p) + x.writing * (p.artist.writing == null ? 50 : p.artist.writing) / 100; };
const marketingGross = (p, m, q) => MARKETING[m].gross + MARKETING[m].quality * clamp((q - 40) / 50, 0, 1) + MARKETING[m].fans * fame01(p);
// your records compete with each other for listeners
const crowd = (s, except) => 1 / (1 + CROWD * s.albums.filter(f => f.stage === 'charts' && f !== except).length);
// expected sales before marketing, trend, season and luck
function appeal(s, p, q, hype = 1) {
  const stars = p.artist.star + (p.guest ? p.guest.star * 0.6 : 0);
  return market(s) * 1.3 * (Math.max(q, 8) / 55) ** 1.8 * budgetGross(p) * FORMATS[p.format].gross * soundGross(p)
    * (1 + stars / 300) * (1 + Math.min(s.fame, 1000) / 4000) * (1 + level(s, 'promo') * 0.03) * (1 + s.legacy * 0.1)
    * (1 + Math.max(0, 3 - s.era) * 0.12) * hype;   // early audiences are easy to please
}
const keep = s => 0.55 + level(s, 'shops') * 0.03;
function demand(s, genre, when) {
  let m = 1;
  if (s.trend.hot === genre) m *= 1.35;
  if (s.trend.cold === genre) m *= 0.75;
  if (GENRES[genre].season === when) m *= 1.2;
  return m;
}
const albumTitle = genre => pick(D.TITLE_A) + ' ' + pick(D.TITLE_B[genre]);

function parts(s, o) {
  const artist = artistOf(s, o.artistId), producer = producerOf(s, o.producerId);
  const guest = o.guestId ? artistOf(s, o.guestId) : null;
  if (!artist || !producer) return null;
  return { artist, producer, guest: guest && guest !== artist ? guest : null, genre: o.genre || artist.genre, format: o.format, budget: o.budget, sound: o.sound };
}

function greenlight(s, o) {
  const p = parts(s, o);
  if (!p || p.artist.busy || p.producer.busy || recording(s) >= slots(s) || !(o.format in FORMATS) || FORMATS[o.format].hidden) return false;
  if (!genresOpen(s).includes(p.genre)) return false;
  const total = cost(s, p);
  if (s.cash < total) return false;
  s.cash -= total;
  p.artist.busy = p.producer.busy = 'record';
  if (p.artist.contract > 0) p.artist.contract--;
  s.last = { artistId: p.artist.id, producerId: p.producer.id, guestId: p.guest ? p.guest.id : null, format: o.format, sound: o.sound, budget: o.budget, genre: p.genre };
  s.albums.push({ id: s.nextId++, title: albumTitle(p.genre), artistId: p.artist.id, producerId: p.producer.id, guestId: p.guest ? p.guest.id : null,
    genre: p.genre, format: o.format, budget: o.budget, sound: o.sound, hype: 1, spent: total, singles: 0,
    q: quality(s, p, rand(15, 85)) + rand(-10, 10), stage: 'record', done: 0, weeks: weeksFor(o.format, o.budget), event: null, hadEvent: false, earned: 0, gross: 0 });
  return true;
}

function choose(s, albumId, key) {
  const f = s.albums.find(x => x.id === albumId);
  if (!f || f.event == null) return false;
  const c = EVENTS[f.event][key];
  const price = Math.round(market(s) * (c.cost || 0));
  if (price > s.cash) return false;
  s.cash -= price; f.spent += price;
  f.q += c.q || 0; f.weeks += c.weeks || 0; f.hype *= c.hype || 1; f.event = null;
  const a = artistOf(s, f.artistId);
  if (a) a.mood = clamp(a.mood + (c.mood || 0), 0, 100);
  return true;
}

// a lead single while the album is still in the studio: a little money now, more buzz later
const singleCost = s => Math.round(market(s) * 0.04);
const singleReady = f => f.stage === 'record' && f.event == null && f.done >= Math.ceil(f.weeks / 2) && f.singles < 2;
function single(s, albumId) {
  const f = s.albums.find(x => x.id === albumId);
  if (!f || !singleReady(f) || s.cash < singleCost(s)) return false;
  s.cash -= singleCost(s); f.spent += singleCost(s); f.singles++;
  const back = Math.round(market(s) * 0.03 * clamp(f.q / 60, 0.3, 1.5));
  s.cash += back; f.earned += back;
  f.hype *= 1.05 + clamp((f.q - 45) / 300, 0, 0.12);
  const a = artistOf(s, f.artistId);
  if (a) a.star = clamp(a.star + 1, 1, 100);
  return true;
}

const marketingCost = (s, m) => Math.round(market(s) * MARKETING[m].cost);
function release(s, albumId, m) {
  const f = s.albums.find(x => x.id === albumId && x.stage === 'ready');
  if (!f || s.cash < marketingCost(s, m)) return false;
  s.cash -= marketingCost(s, m); f.spent += marketingCost(s, m);
  const artist = artistOf(s, f.artistId), guest = f.guestId ? artistOf(s, f.guestId) : null;
  f.q = Math.round(clamp(f.q, 5, 100));
  const p = { artist: artist || { star: 20, writing: 50 }, guest, format: f.format, budget: f.budget, sound: f.sound };
  const total = appeal(s, p, f.q, f.hype) * marketingGross(p, m, f.q) * demand(s, f.genre, season(s)) * crowd(s, f) * rand(0.6, 1.4);
  const legs = Math.max(4, 6 + Math.floor(f.q / 10) + SOUNDS[f.sound].legs);           // good albums stay on the chart longer
  const decay = 0.55 + f.q / 300;
  const first = total * (1 - decay) / (1 - decay ** legs);
  Object.assign(f, { stage: 'charts', legs, decay, next: first, total: Math.round(total), ran: 0, mk: market(s), me: s.era });
  return true;
}

// certification bars grow with the era, since bigger labels sell bigger
const certOf = f => { let c = 0; CERTS.forEach((x, i) => { if (f.gross >= f.mk * x.at * (1 + 0.7 * (f.me || 0))) c = i + 1; }); return c; };

function finish(s, f, notes) {
  const profit = f.earned - f.spent;
  const artist = artistOf(s, f.artistId), producer = producerOf(s, f.producerId);
  const ratio = f.earned / Math.max(f.spent, 1);
  const cert = certOf(f);
  const comp = FORMATS[f.format].id === 'hits';
  const fame = Math.round(clamp((f.q - 46) / 5 + (ratio > 1.8 ? 3 : ratio > 1.15 ? 1 : ratio < 0.7 ? -1 : 0) + cert * 2, -3, 14) * (comp ? 0.4 : 1));
  s.fame = Math.max(0, s.fame + fame);
  s.released++;
  if (['lp', 'dbl'].includes(FORMATS[f.format].id)) s.full = (s.full || 0) + 1;
  if (profit > 0) s.hits++;
  if (cert) s.gold++;
  const debut = !!artist && artist.albums === 0 && !comp;
  if (artist) {
    if (!comp) {
      artist.albums++;
      const grow = int(0, 2 + Math.floor(level(s, 'academy') / 2));
      if (artist.skill < artist.potential) artist.skill = Math.min(artist.potential, artist.skill + grow + 1);
      artist.writing = clamp(artist.writing + int(0, 2), 1, Math.max(artist.potential, artist.writing));
    }
    artist.star = clamp(artist.star + Math.round(clamp((ratio - 1) * 5, -6, 6) + (f.q - 55) / 10 + cert * 2), 1, 100);
    artist.mood = clamp(artist.mood + (profit > 0 ? 6 : -9) + (f.q >= 75 ? 3 : 0) + (comp ? 0 : SOUNDS[f.sound].mood), 0, 100);
  }
  if (producer && !comp) {
    producer.albums++;
    producer.star = clamp(producer.star + Math.round(clamp((ratio - 1) * 3, -3, 4) + (f.q - 55) / 14), 1, 100);
    producer.skill = clamp(producer.skill + int(0, 1), 1, 95);
  }
  s.albums = s.albums.filter(x => x !== f);
  const entry = { id: f.id, title: f.title, artistId: f.artistId, artist: artist ? artist.name : 'a former act', producerId: f.producerId, genre: f.genre, format: f.format,
    q: f.q, gross: Math.round(f.gross), profit: Math.round(profit), year: year(s), week: s.week, cert, debut, sound: f.sound, x: Math.round(f.gross / f.mk * 100) / 100 };
  s.library.push(entry);
  notes.push({ type: 'closed', album: entry, fame });
}

function awards(s, notes) {
  const y = year(s) - 1;
  const mine = s.library.filter(f => (f.week == null ? f.year === y : f.week > s.week - 52 && f.week <= s.week) && FORMATS[f.format].id !== 'hits');
  if (mine.length) {
    const best = mine.reduce((a, b) => (b.q > a.q ? b : a));
    const won = [];
    for (const [cat, bar] of [['Album of the Year', 83], ['Best Producer', 79], ['Best Artist', 75]]) {
      if (best.q + rand(-4, 4) >= bar + rand(0, 9)) won.push(cat);
    }
    const debuts = mine.filter(f => f.debut);
    if (debuts.length) {
      const nb = debuts.reduce((a, b) => (b.q > a.q ? b : a));
      if (nb.q + rand(-4, 4) >= 66 + rand(0, 8)) { won.push('Best New Artist'); const a = artistOf(s, nb.artistId); if (a) a.star = clamp(a.star + 10, 1, 100); }
    }
    won.forEach(cat => s.awards.push({ year: y, cat, title: best.title, artist: best.artist }));
    const prize = Math.round(market(s) * 0.4 * won.length);
    s.cash += prize; s.fame += won.length * 8;
    const a = artistOf(s, best.artistId), p = producerOf(s, best.producerId);
    if (won.includes('Best Artist') && a) a.star = clamp(a.star + 10, 1, 100);
    if (won.includes('Best Producer') && p) p.star = clamp(p.star + 10, 1, 100);
    notes.push({ type: 'awards', year: y, won, album: best, prize });
  }
  const table = [{ name: 'Your label', gross: s.yearGross, you: true }, ...s.rivals.map(r => ({ name: r.name, gross: r.year }))].sort((a, b) => b.gross - a.gross);
  s.lastTable = { year: y, table };
  s.yearGross = 0; s.rivals.forEach(r => r.year = 0);
}

function yearTurn(s, notes) {
  s.artists.forEach(t => { t.age++; if (t.age > 48) t.skill = Math.max(20, t.skill - int(0, 2)); });
  s.producers.forEach(p => p.age++);
  // rivals try to sign your out-of-contract stars
  for (const a of s.artists) {
    if (!a.busy && !a.contract && a.star >= 45 && a.albums > 0 && Math.random() < 0.35 && !s.offers.some(o => o.id === a.id)) {
      s.offers.push({ id: a.id, price: Math.round(salary(s, a) * 3), until: s.week + 4, by: pick(s.rivals).name });
      notes.push({ type: 'offer', id: a.id });
    }
  }
  // unsigned artists drift away (the unhappy first); newcomers arrive
  const free = s.artists.filter(a => !a.busy && !a.contract && !s.offers.some(o => o.id === a.id))
    .sort((a, b) => (a.mood - b.mood) + (Math.random() - .5) * 40);
  const leave = free.slice(0, s.era >= 4 ? 3 : 2);
  s.artists = s.artists.filter(a => !leave.includes(a));
  const want = 6 + Math.min(s.era, 5);
  while (s.artists.length < want) s.artists.push(newArtist(s));
  const freeP = s.producers.filter(p => !p.busy).sort(() => Math.random() - .5).slice(0, 1);
  s.producers = s.producers.filter(p => !freeP.includes(p) && !(p.age > 70 && !p.busy));
  while (s.producers.length < 3 + Math.min(Math.floor(s.era / 2), 3)) s.producers.push(newProducer(s));
}

function tick(s) {
  const notes = [];
  s.week++;
  for (const f of [...s.albums]) {
    if (f.stage === 'record') {
      if (f.event != null) continue;
      f.done++;
      if (f.done >= f.weeks) {
        f.stage = 'ready';
        const a = artistOf(s, f.artistId), p = producerOf(s, f.producerId);
        if (a) a.busy = null; if (p) p.busy = null;
        notes.push({ type: 'ready', id: f.id });
      } else if (!f.hadEvent && Math.random() < 0.1) {
        f.hadEvent = true; f.event = int(0, EVENTS.length - 1);
        notes.push({ type: 'event', id: f.id });
      }
    } else if (f.stage === 'charts') {
      const sales = f.next; f.next *= f.decay; f.ran++;
      f.gross += sales; s.totalGross += sales; s.yearGross += sales;
      f.earned += sales * keep(s); s.cash += sales * keep(s);
      if (f.ran >= f.legs) finish(s, f, notes);
    }
  }
  for (const w of [...s.work]) {
    w.done++;
    if (w.kind === 'job') {
      if (w.done >= w.weeks) { s.cash += w.pay; s.work = s.work.filter(x => x !== w); }
    } else {
      const a = artistOf(s, w.artistId), T = TOURS[w.k];
      const inc = a ? market(s) * (0.008 + (a.star / 100) ** 2 * 0.09 + a.skill / 10000) * T.income * (1 + level(s, 'booking') * 0.15) * rand(0.8, 1.25) : 0;
      s.cash += inc; w.earned += inc;
      if (w.done >= w.weeks) {
        s.work = s.work.filter(x => x !== w); s.tours++;
        if (a) {
          a.busy = null; a.star = clamp(a.star + T.star, 1, 100);
          a.mood = clamp(a.mood + (a.fatigue > 75 ? -8 : 3), 0, 100);
        }
        notes.push({ type: 'tourdone', name: a ? a.name : 'The band', earned: Math.round(w.earned), cost: w.cost, k: w.k });
      }
    }
  }
  for (const a of s.artists) {
    if (a.busy !== 'tour') a.fatigue = Math.max(0, a.fatigue - (a.busy ? 1.5 : 3));
    a.mood = clamp(a.mood + (a.mood < 65 ? 0.2 : -0.1), 0, 100);
  }
  s.offers = s.offers.filter(o => {
    const a = artistOf(s, o.id);
    if (!a) return false;
    if (s.week < o.until) return true;
    if (a.busy) { o.until = s.week + 1; return true; }
    s.artists = s.artists.filter(x => x !== a);
    notes.push({ type: 'lost', name: a.name, by: o.by });
    return false;
  });
  if (level(s, 'catalog')) s.cash += royalties(s);
  for (const r of s.rivals) {
    if (!r.rec || r.rec.left <= 0) {
      const g = pick(genresOpen(s));
      r.rec = { title: albumTitle(g), genre: g, next: market(s) * rand(0.1, 0.8), left: int(5, 11) };
    }
    r.rec.sales = r.rec.next; r.rec.next *= 0.75; r.rec.left--; r.year += r.rec.sales;
  }
  if (s.week % 26 === 0) {
    const g = genresOpen(s).sort(() => Math.random() - .5);
    s.trend = { hot: g[0], cold: g[1] };
    notes.push({ type: 'trend' });
  }
  if (s.week % 52 === 0) { awards(s, notes); yearTurn(s, notes); }
  return notes;
}
// the back catalogue only pays for the best 30 albums
function royalties(s) {
  const sum = s.library.map(f => f.gross).sort((a, b) => b - a).slice(0, 30).reduce((a, b) => a + b, 0);
  return Math.min(sum * level(s, 'catalog') * 0.0012, market(s) * level(s, 'catalog') * 0.015);
}

const facCost = (s, k) => Math.round(FACILITIES[k].base * 4.5 ** level(s, k));
const facLocked = (s, k) => level(s, k) > s.era;
function build(s, k) {
  if (!FACILITIES[k] || level(s, k) >= FACILITIES[k].max || facLocked(s, k) || s.cash < facCost(s, k)) return false;
  s.cash -= facCost(s, k); s.fac[k] = level(s, k) + 1; return true;
}

function sign(s, id) {
  const a = artistOf(s, id);
  if (!a || a.contract > 0 || s.cash < signCost(s, a)) return false;
  s.cash -= signCost(s, a); a.contract = 3; a.mood = clamp(a.mood + 8, 0, 100); return true;
}
function resign(s, id) {
  const o = s.offers.find(x => x.id === id), a = artistOf(s, id);
  if (!o || !a || s.cash < o.price) return false;
  s.cash -= o.price; a.contract = 3; a.mood = clamp(a.mood + 10, 0, 100);
  s.offers = s.offers.filter(x => x !== o); return true;
}
function letGo(s, id) {
  if (!s.offers.some(o => o.id === id)) return false;
  s.offers = s.offers.filter(o => o.id !== id);
  s.artists = s.artists.filter(a => a.id !== id || a.busy); return true;
}
const scoutCost = s => Math.round(market(s) * 0.05 * (1 - level(s, 'ar') * 0.05));
function scout(s, role) {
  if (s.cash < scoutCost(s)) return false;
  s.cash -= scoutCost(s);
  if (role === 'artist') {
    const free = s.artists.filter(a => !a.busy && !a.contract && !s.offers.some(o => o.id === a.id)).sort((a, b) => a.skill + a.star - b.skill - b.star);
    if (free.length) s.artists = s.artists.filter(a => a !== free[0]);
    s.artists.push(newArtist(s));
  } else {
    const free = s.producers.filter(p => !p.busy).sort((a, b) => a.skill + a.star - b.skill - b.star);
    if (free.length) s.producers = s.producers.filter(p => p !== free[0]);
    s.producers.push(newProducer(s));
  }
  return true;
}

const tourCost = (s, k) => Math.round(market(s) * TOURS[k].cost);
const canTour = (s, a, k) => !!a && !a.busy && a.albums >= TOURS[k].minAlbums && a.star >= TOURS[k].minStar;
function tour(s, id, k) {
  const a = artistOf(s, id);
  if (!canTour(s, a, k) || s.cash < tourCost(s, k)) return false;
  const T = TOURS[k];
  s.cash -= tourCost(s, k);
  a.busy = 'tour'; a.fatigue = clamp(a.fatigue + T.fatigue * (1 - level(s, 'booking') * 0.06), 0, 100);
  s.work.push({ id: s.nextId++, kind: 'tour', k, artistId: id, done: 0, weeks: T.weeks, earned: 0, cost: tourCost(s, k) });
  s.albums.forEach(f => { if (f.stage === 'charts' && f.artistId === id) f.next *= 1 + T.boost; });   // the tour sells the album
  return true;
}

// a greatest-hits record: no studio time, cheap, and it sells on the artist's name
const compileCost = s => Math.round(market(s) * 0.12);
const canCompile = (s, a) => !!a && !a.busy && a.albums >= 3 && s.week - a.comp >= 78;
function compile(s, id) {
  const a = artistOf(s, id);
  if (!canCompile(s, a) || s.cash < compileCost(s)) return false;
  const mine = s.library.filter(f => f.artistId === id && FORMATS[f.format].id !== 'hits');
  if (!mine.length) return false;
  s.cash -= compileCost(s); a.comp = s.week;
  const q = Math.round(clamp(mine.reduce((x, f) => x + f.q, 0) / mine.length + 3, 20, 92));
  s.albums.push({ id: s.nextId++, title: `${a.name}: Greatest Hits`, artistId: id, producerId: null, guestId: null, genre: a.genre, format: FORMATS.findIndex(f => f.id === 'hits'),
    budget: 1, sound: 1, hype: 1.1, spent: compileCost(s), singles: 0, q, stage: 'ready', done: 0, weeks: 0, event: null, hadEvent: true, earned: 0, gross: 0 });
  return true;
}

function nextEra(s) {
  const e = ERAS[s.era + 1];
  if (!e) return null;
  return { era: e, cost: e.market * 2.5, albums: e.albums, fame: e.fame, gold: e.gold,
    ok: (s.full || 0) >= e.albums && s.fame >= e.fame && s.gold >= e.gold && s.cash >= e.market * 2.5 };
}
function advance(s) {
  const n = nextEra(s);
  if (!n || !n.ok) return false;
  s.era++;
  s.shift = (s.shift || 0) + Math.max(0, ERAS[s.era].year - year(s));
  s.artists.push(newArtist(s), newArtist(s)); s.producers.push(newProducer(s));
  return true;
}

// a label that runs out of money can always write jingles for an ad agency
const broke = s => !s.albums.length && !s.work.length && s.cash < market(s) * 1.2;
function takeJob(s) {
  if (!broke(s)) return false;
  s.work.push({ id: s.nextId++, kind: 'job', done: 0, weeks: 4, pay: Math.round(market(s) * 1.5) });
  return true;
}

// one point per era from CD on, plus one for every tenfold billion in sales: about 2 to 8
const legacyGain = s => s.era < 4 ? 0 : s.era - 3 + Math.max(0, Math.floor(Math.log10(Math.max(1, s.totalGross) / 1e9)));
function sell(s) {
  const gain = legacyGain(s);
  if (!gain) return s;
  const n = newState();
  n.legacy = s.legacy + gain; n.achieved = s.achieved; n.cash *= 1 + Math.min(n.legacy, 40) * 0.2;
  return n;
}

const ACHIEVEMENTS = [
  ['first', 'First pressing', 'Release your first record', s => s.released >= 1],
  ['ten', 'Working label', 'Release 10 records', s => s.released >= 10],
  ['fifty', 'Hit factory', 'Release 50 records', s => s.released >= 50],
  ['hundred', 'Century', 'Release 100 records', s => s.released >= 100],
  ['gold', 'Gold record', 'Earn a Gold certification', s => s.gold >= 1],
  ['plat', 'Platinum', 'Earn a Platinum certification', s => s.library.some(f => f.cert >= 2)],
  ['diamond', 'Diamond', 'Earn a Diamond certification', s => s.library.some(f => f.cert >= 3)],
  ['wall', 'Wall of gold', 'Earn 10 certifications', s => s.gold >= 10],
  ['master', 'Masterpiece', 'Release an album rated 90 or more', s => s.library.some(f => f.q >= 90)],
  ['clunker', 'Clunker', 'Release an album rated under 25', s => s.library.some(f => f.q < 25)],
  ['award', 'Acceptance speech', 'Win an award', s => s.awards.length >= 1],
  ['sweep', 'Clean sweep', 'Win three awards in one year', s => s.awards.some(a => s.awards.filter(b => b.year === a.year).length >= 3)],
  ['newbie', 'Eye for talent', 'Win Best New Artist', s => s.awards.some(a => a.cat === 'Best New Artist')],
  ['shelf', 'Trophy cabinet', 'Win 12 awards', s => s.awards.some(a => true) && s.awards.length >= 12],
  ['star', 'Superstar', 'Have an artist reach 90 stardom', s => s.artists.some(a => a.star >= 90)],
  ['loyal', 'Lifer', 'Have an artist make 6 albums for you', s => s.artists.some(a => a.albums >= 6)],
  ['road', 'Road warriors', 'Finish 10 tours', s => s.tours >= 10],
  ['range', 'Range', 'Release albums in 12 genres', s => new Set(s.library.map(f => f.genre)).size >= 12],
  ['best', 'Greatest hits', 'Release a greatest-hits record', s => s.library.some(f => FORMATS[f.format].id === 'hits')],
  ['top', 'Number one label', 'Top the yearly label chart', s => s.lastTable && s.lastTable.table[0].you],
  ['billion', 'Billion club', 'Sell a billion in records', s => s.totalGross >= 1e9],
  ['complex', 'Studio complex', 'Have 25 facility levels', s => Object.values(s.fac).reduce((a, b) => a + b, 0) >= 25],
  ['future', 'The future', 'Reach the Virtual era', s => s.era >= 7],
  ['legacy', 'Second act', 'Sell the label and start again', s => s.legacy > 0]
];
function checkAchievements(s) {
  const got = ACHIEVEMENTS.filter(a => !s.achieved.includes(a[0]) && a[3](s));
  got.forEach(a => s.achieved.push(a[0]));
  return got;
}

// Saves can come from a code or file someone else made, so every value is checked and anything
// unknown is dropped. Returns null when there is nothing usable.
const LEGACY_CAP = 20;
function restore(x) {
  if (!x || typeof x !== 'object' || !Array.isArray(x.artists)) return null;
  const num = (v, a = 0, b = Number.MAX_VALUE) => typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : a;
  const whole = (v, a = 0, b = 1e9) => Math.floor(num(v, a, b));
  const arr = v => Array.isArray(v) ? v.filter(i => i && typeof i === 'object') : [];
  const text = (v, d) => typeof v === 'string' && v ? v.slice(0, 80) : d;
  const gen = g => typeof g === 'string' && Object.hasOwn(GENRES, g) ? g : 'folk';
  const s = newState();
  s.artists = []; s.producers = [];
  for (const k of ['cash', 'totalGross', 'yearGross']) s[k] = num(x[k]);
  for (const k of ['fame', 'week', 'released', 'hits', 'gold', 'tours', 'full', 'shift']) s[k] = whole(x[k]);
  s.era = whole(x.era, 0, ERAS.length - 1);
  if (x.shift === undefined) s.shift = Math.max(0, ERAS[s.era].year - year(s));   // from before the calendar followed the eras
  s.legacy = whole(x.legacy, 0, LEGACY_CAP);
  for (const k in FACILITIES) { const l = whole(x.fac && x.fac[k], 0, FACILITIES[k].max); if (l) s.fac[k] = l; }
  const person = t => ({ id: whole(t.id), role: t.role, name: text(t.name, 'Unknown'), skill: whole(t.skill, 1, 100), star: whole(t.star, 1, 100), age: whole(t.age, 16, 120), albums: whole(t.albums), busy: null });
  s.artists = arr(x.artists).map(t => ({ ...person(t), role: 'artist', kind: t.kind === 'band' ? 'band' : 'solo', writing: whole(t.writing, 1, 100), potential: whole(t.potential, 1, 100),
    genre: gen(t.genre), mood: num(t.mood, 0, 100), fatigue: num(t.fatigue, 0, 100), contract: whole(t.contract, 0, 3), comp: typeof t.comp === 'number' && isFinite(t.comp) ? t.comp : -999 }));
  s.producers = arr(x.producers).map(t => ({ ...person(t), role: 'producer', spec: gen(t.spec) }));
  s.albums = arr(x.albums).filter(f => ['record', 'ready', 'charts'].includes(f.stage)).map(f => {
    const o = { id: whole(f.id), title: text(f.title, 'Untitled'), artistId: whole(f.artistId), producerId: f.producerId ? whole(f.producerId) : null, guestId: f.guestId ? whole(f.guestId) : null,
      genre: gen(f.genre), format: whole(f.format, 0, FORMATS.length - 1), budget: whole(f.budget, 0, 3), sound: whole(f.sound, 0, 2), hype: num(f.hype, 0.1, 5), spent: num(f.spent), singles: whole(f.singles, 0, 2),
      q: num(f.q, -50, 150), stage: f.stage, done: whole(f.done), weeks: whole(f.weeks, 0, 200), event: Number.isInteger(f.event) && EVENTS[f.event] ? f.event : null, hadEvent: !!f.hadEvent, earned: num(f.earned), gross: num(f.gross) };
    if (o.stage === 'charts') Object.assign(o, { legs: whole(f.legs, 1, 40), decay: num(f.decay, 0.1, 0.99), next: num(f.next), total: num(f.total), ran: whole(f.ran), mk: num(f.mk, 1), me: whole(f.me, 0, 7) });
    if (o.stage === 'record') for (const t of [artistOf(s, o.artistId), producerOf(s, o.producerId)]) if (t) t.busy = 'record';
    return o;
  });
  s.work = arr(x.work).map(w => w.kind === 'job' ? { id: whole(w.id), kind: 'job', done: whole(w.done), weeks: 4, pay: num(w.pay) }
    : { id: whole(w.id), kind: 'tour', k: whole(w.k, 0, TOURS.length - 1), artistId: whole(w.artistId), done: whole(w.done), weeks: whole(w.weeks, 1, 20), earned: num(w.earned), cost: num(w.cost) });
  for (const w of s.work) if (w.kind === 'tour') { const a = artistOf(s, w.artistId); if (a) a.busy = 'tour'; }
  s.offers = arr(x.offers).filter(o => artistOf(s, o.id)).map(o => ({ id: o.id, price: num(o.price), until: whole(o.until), by: D.RIVALS.includes(o.by) ? o.by : D.RIVALS[0] }));
  s.library = arr(x.library).map(f => ({ id: whole(f.id), title: text(f.title, 'Untitled'), artistId: whole(f.artistId), artist: text(f.artist, 'a former act'), producerId: f.producerId ? whole(f.producerId) : null, genre: gen(f.genre),
    format: whole(f.format, 0, FORMATS.length - 1), q: whole(f.q, 0, 100), gross: num(f.gross), profit: typeof f.profit === 'number' && isFinite(f.profit) ? f.profit : 0, year: whole(f.year), ...(typeof f.week === 'number' ? { week: whole(f.week) } : {}),
    cert: whole(f.cert, 0, CERTS.length), debut: !!f.debut, sound: whole(f.sound, 0, 2), x: num(f.x) }));
  s.awards = arr(x.awards).map(a => ({ year: whole(a.year), cat: ['Album of the Year', 'Best Producer', 'Best Artist', 'Best New Artist'].includes(a.cat) ? a.cat : 'Award', title: text(a.title, ''), artist: text(a.artist, '') }));
  const open = genresOpen(s);
  s.trend = { hot: open.includes(x.trend && x.trend.hot) ? x.trend.hot : open[0], cold: open.includes(x.trend && x.trend.cold) ? x.trend.cold : open[1] };
  s.rivals = D.RIVALS.map((name, i) => { const q = arr(x.rivals)[i] || {}, c = q.rec;
    return { name, year: num(q.year), rec: c && typeof c === 'object' ? { title: text(c.title, 'Untitled'), genre: gen(c.genre), next: num(c.next), left: whole(c.left, 0, 20), sales: num(c.sales) } : null }; });
  s.achieved = ACHIEVEMENTS.map(a => a[0]).filter(k => Array.isArray(x.achieved) && x.achieved.includes(k));
  const t = x.lastTable;
  s.lastTable = t && Array.isArray(t.table) && t.table.length ? { year: whole(t.year), table: arr(t.table).map(q => ({ name: q.you ? 'Your label' : text(q.name, ''), gross: num(q.gross), ...(q.you ? { you: true } : {}) })) } : null;
  if (x.last && typeof x.last === 'object') s.last = { artistId: whole(x.last.artistId), producerId: whole(x.last.producerId), guestId: x.last.guestId ? whole(x.last.guestId) : null, format: whole(x.last.format, 0, 2), sound: whole(x.last.sound, 0, 2), budget: whole(x.last.budget, 0, 3), genre: gen(x.last.genre) };
  s.nextId = Math.max(whole(x.nextId, 1), 1, ...[...s.artists, ...s.producers, ...s.albums, ...s.work, ...s.library].map(i => i.id + 1));
  while (s.artists.length < 4) s.artists.push(newArtist(s));
  while (s.producers.length < 2) s.producers.push(newProducer(s));
  return s;
}

const api = { restore, newState, tick, greenlight, choose, single, release, build, sign, resign, letGo, scout, tour, compile, advance, takeJob, sell,
  market, year, season, genresOpen, level, artistOf, producerOf, salary, fee, signCost, quality, marketingGross, crowd, cost, appeal, keep, demand, slots, recording, weeksFor,
  marketingCost, singleCost, singleReady, tourCost, canTour, compileCost, canCompile, facCost, facLocked, scoutCost, nextEra, broke, legacyGain, royalties, certOf,
  ACHIEVEMENTS, checkAchievements };
if (typeof module !== 'undefined') module.exports = api; else root.Engine = api;
})(this);
