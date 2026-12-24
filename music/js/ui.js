(function () {
const E = window.Engine, D = window.Data;
const { ERAS, GENRES, FORMATS, BUDGETS, SOUNDS, MARKETING, TOURS, CERTS, SEASONS, FACILITIES, EVENTS } = D;
const KEY = 'goldengroove_v2';
const $ = q => document.querySelector(q);
let S, tab = 'lot', speed = 0, queue = [];
let draft = { artist: null, guest: null, producer: null, format: 1, genre: null, sound: 1, budget: 1 };

try { const raw = localStorage.getItem(KEY); S = raw ? JSON.parse(raw) : null; } catch (e) { S = null; }
if (!S || !S.artists) S = null;
const fresh = !S;
if (!S) S = E.newState();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* private mode */ } };

function money(n) {
  const sign = n < 0 ? '-' : ''; n = Math.abs(n);
  for (const [v, u] of [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']]) if (n >= v) return sign + '$' + (n / v).toFixed(n / v >= 100 ? 0 : 1).replace(/\.0$/, '') + u;
  return sign + '$' + Math.round(n);
}
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const art = id => E.artistOf(S, id);
const prod = id => E.producerOf(S, id);
const sleeve = f => `<div class="poster" style="--h:${GENRES[f.genre].hue}"><span>${GENRES[f.genre].icon}</span><em>${esc(f.title)}</em></div>`;
const bar = p => `<div class="bar"><i style="width:${Math.max(0, Math.min(100, p * 100))}%"></i></div>`;
const stars = v => '★'.repeat(Math.round(v / 20)) + '☆'.repeat(5 - Math.round(v / 20));
const btn = (act, label, on, cls = '') => `<button class="${cls}" data-act="${act}" ${on ? '' : 'disabled'}>${label}</button>`;
const cert = c => c ? `${CERTS[c - 1].icon} ${CERTS[c - 1].name}` : '';
const moodText = a => a.mood >= 75 ? '<span class="good">happy</span>' : a.mood >= 50 ? 'fine' : a.mood >= 30 ? '<span class="bad">restless</span>' : '<span class="bad">unhappy</span>';
const tireText = a => a.fatigue > 60 ? '<span class="bad">exhausted</span>' : a.fatigue > 30 ? 'tired' : '<span class="good">fresh</span>';
const busyText = a => a.busy === 'tour' ? 'On tour' : 'In the studio';
const hasAR = () => E.level(S, 'ar') > 0;
const trendTag = g => S.trend.hot === g ? ' · 🔥 hot' : S.trend.cold === g ? ' · 🧊 cold' : '';

/* ---------- label tab ---------- */
function albumCard(f) {
  const a = art(f.artistId), by = a ? a.name : 'a former act', fmt = FORMATS[f.format];
  let body;
  if (f.stage === 'record') {
    body = `<div class="sub">${f.event != null ? '⚠️ Problem in the studio' : `Recording, week ${f.done} of ${f.weeks}`}</div>${bar(f.done / f.weeks)}
      <div class="foot">${f.event != null ? btn('event:' + f.id, 'Deal with it', true) : ''}${E.singleReady(f) ? btn('single:' + f.id, `Lead single (${money(E.singleCost(S))})`, S.cash >= E.singleCost(S), 'ghost') : ''}${f.singles ? `<span class="chip good">${f.singles} single${f.singles > 1 ? 's' : ''} out</span>` : ''}</div>`;
  } else if (f.stage === 'ready') {
    body = `<div class="sub">Mastered. Best season: ${SEASONS[GENRES[f.genre].season]} · now ${SEASONS[E.season(S)]}</div>
      <div class="foot">${btn('premiere:' + f.id, 'Release…', true)}</div>`;
  } else {
    const c = E.certOf(f);
    body = `<div class="sub">On the charts, week ${f.ran} of ${f.legs} · rating ${f.q}/100</div>${bar(f.ran / f.legs)}
      <div class="row"><span>${money(f.gross)} sales ${c ? `· ${cert(c)}` : ''}</span><span class="${f.earned >= f.spent ? 'good' : 'bad'}">${money(f.earned - f.spent)}</span></div>`;
  }
  return `<div class="card film">${sleeve(f)}<div><h3>${esc(f.title)}</h3><div class="sub">${esc(by)} · ${fmt.name} · ${GENRES[f.genre].name}</div>${body}</div></div>`;
}
function workCard(w) {
  if (w.kind === 'job') return `<div class="card"><h3>📻 Writing jingles</h3><div class="sub">Week ${w.done} of ${w.weeks} · pays ${money(w.pay)}</div>${bar(w.done / w.weeks)}</div>`;
  const a = art(w.artistId);
  return `<div class="card"><h3>🚌 ${TOURS[w.k].name}: ${esc(a ? a.name : 'the band')}</h3><div class="sub">Week ${w.done} of ${w.weeks}</div>${bar(w.done / w.weeks)}
    <div class="row"><span class="sub">Ticket money so far</span><span class="${w.earned >= w.cost ? 'good' : ''}">${money(w.earned)} / ${money(w.cost)} cost</span></div></div>`;
}
function viewLot() {
  const era = ERAS[S.era], n = E.nextEra(S);
  let h = '';
  for (const o of S.offers) {
    const a = art(o.id);
    if (a) h += `<div class="card"><h3>⚠️ ${esc(o.by)} wants ${esc(a.name)}</h3><small>Their contract is up and a rival label has made an offer. Match it to keep them, or they walk in ${Math.max(0, o.until - S.week)} weeks.</small>
      <div class="foot">${btn('resign:' + o.id, `Re-sign for ${money(o.price)}`, S.cash >= o.price)}${btn('letgo:' + o.id, 'Let them go', true, 'ghost')}</div></div>`;
  }
  if (E.broke(S)) h += `<div class="card"><h3>📻 A soap company needs a jingle</h3><small>Money is tight. Four weeks of work pays ${money(E.market(S) * 1.5)}.</small><div class="foot">${btn('job', 'Take the job', true)}</div></div>`;
  if (n) {
    const chip = (ok, t) => `<span class="chip ${ok ? 'good' : ''}">${ok ? '✓ ' : ''}${t}</span>`;
    h += `<div class="card"><div class="row"><h3>${era.icon} ${era.name} era → ${n.era.icon} ${n.era.name}</h3></div>
      <div class="chips">${chip((S.full || 0) >= n.albums, `${S.full || 0}/${n.albums} albums`)}${chip(S.gold >= n.gold, `${S.gold}/${n.gold} certified`)}${chip(S.fame >= n.fame, `${S.fame}/${n.fame} fame`)}${chip(S.cash >= n.cost, 'have ' + money(n.cost))}</div>
      <div class="foot">${btn('advance', 'Enter the new era', n.ok)}<small>Free: you keep your money. EPs and greatest hits do not count as albums. Gold, Platinum and Diamond records count as certified.</small></div></div>`;
  } else h += `<div class="card"><h3>${era.icon} ${era.name} era</h3><small>You have reached the final era.</small></div>`;
  h += `<h2>In the studio and on the road · rooms ${E.recording(S)}/${E.slots(S)}</h2>`;
  const items = S.albums.map(albumCard).concat(S.work.map(workCard));
  h += items.length ? `<div class="grid">${items.join('')}</div>` : `<p class="note">The studio is quiet.</p>`;
  if (E.recording(S) < E.slots(S)) h += `<p style="margin-top:12px">${btn('tab:make', '💿 Plan a new album', true)}</p>`;
  return h;
}

/* ---------- new album ---------- */
function draftParts() {
  let artist = art(draft.artist); if (!artist || artist.busy) { artist = null; draft.artist = null; }
  let producer = prod(draft.producer); if (!producer || producer.busy) { producer = null; draft.producer = null; }
  let guest = art(draft.guest); if (!guest || guest === artist) { guest = null; draft.guest = null; }
  const open = E.genresOpen(S);
  const genre = artist ? (draft.genre && open.includes(draft.genre) ? draft.genre : artist.genre) : null;
  return { artist, producer, guest, genre, open };
}
function artistPick(t, on) {
  return `<button class="card ${on ? 'on' : ''}" data-act="artist:${t.id}" ${t.busy ? 'disabled' : ''}>
    <div class="row"><h3>${esc(t.name)}</h3><span class="gold">${t.busy ? busyText(t) : t.contract ? `Signed · ${t.contract} left` : money(E.salary(S, t))}</span></div>
    <small>${GENRES[t.genre].icon} ${GENRES[t.genre].name} · skill ${t.skill} · writing ${t.writing} · <span class="gold">${stars(t.star)}</span></small>
    <small>Mood ${moodText(t)} · ${tireText(t)}</small></button>`;
}
function producerPick(t, on, g) {
  return `<button class="card ${on ? 'on' : ''}" data-act="producer:${t.id}" ${t.busy ? 'disabled' : ''}>
    <div class="row"><h3>${esc(t.name)}</h3><span class="gold">${t.busy ? 'Recording' : money(E.salary(S, t))}</span></div>
    <small>Skill ${t.skill} · <span class="gold">${stars(t.star)}</span> · <span class="${g && t.spec === g ? 'good' : ''}">${GENRES[t.spec].icon} knows ${GENRES[t.spec].name}</span></small></button>`;
}
function viewMake() {
  const { artist, producer, guest, genre, open } = draftParts();
  const worth = (a, b) => b.skill + b.star - a.skill - a.star;
  let h = `<h2>1. Artist</h2><p class="note">Signed artists cost nothing per album. Check their mood and energy: tired or unhappy artists make worse records.</p>
    <div class="grid">${S.artists.slice().sort(worth).map(t => artistPick(t, t.id === draft.artist)).join('')}</div>`;
  if (artist) {
    h += `<h2>Genre</h2><p class="note">${esc(artist.name)} play ${GENRES[artist.genre].name}. Another genre costs rating, but can ride a trend.</p>
      <div class="chips">${open.map(g => `<button class="gchip ${g === genre ? 'on' : ''}" data-act="genre:${g}">${GENRES[g].icon} ${GENRES[g].name}${S.trend.hot === g ? ' 🔥' : S.trend.cold === g ? ' 🧊' : ''}</button>`).join('')}</div>`;
    const others = S.artists.filter(t => t !== artist).sort((a, b) => b.star - a.star).slice(0, 6);
    h += `<h2>Guest feature (optional)</h2><p class="note">A famous guest brings their fans. You pay half their fee.</p>
      <div class="opts">${others.map(t => `<button class="${t.id === draft.guest ? 'on' : ''}" data-act="guest:${t.id}">${esc(t.name)}<small>${stars(t.star)} · ${money(E.salary(S, t) * 0.5)}</small></button>`).join('')}</div>`;
  }
  h += `<h2>2. Producer</h2><div class="grid">${S.producers.slice().sort(worth).map(t => producerPick(t, t.id === draft.producer, genre)).join('')}</div>`;
  h += `<h2>3. Format</h2><p class="note">Bigger records sell more, but a double album needs a strong writer or it fills up with filler.</p>
    <div class="opts" style="grid-template-columns:repeat(3,1fr)">${FORMATS.map((f, i) => f.hidden ? '' : `<button class="${draft.format === i ? 'on' : ''}" data-act="format:${i}">${f.name}<small>${f.tracks} tracks · ${E.weeksFor(i, draft.budget)} wks</small></button>`).join('')}</div>`;
  h += `<h2>4. Sound</h2><div class="opts" style="grid-template-columns:repeat(3,1fr)">${SOUNDS.map((x, i) => `<button class="${draft.sound === i ? 'on' : ''}" data-act="sound:${i}">${x.name}<small>${x.note}</small></button>`).join('')}</div>`;
  h += `<h2>5. Recording budget</h2><div class="opts">${BUDGETS.map((b, i) => `<button class="${draft.budget === i ? 'on' : ''}" data-act="budget:${i}">${b.name}<small>${money(E.market(S) * b.cost * FORMATS[draft.format].cost)}</small></button>`).join('')}</div>`;
  let info = 'Pick an artist and a producer.', ok = false, label = 'Start recording';
  if (artist && producer) {
    const p = { artist, producer, guest, genre, format: draft.format, budget: draft.budget, sound: draft.sound };
    const c = E.cost(S, p), q = Math.round(E.quality(S, p));
    const sales = E.appeal(S, p, Math.min(100, q)) * E.demand(S, genre, GENRES[genre].season) * E.keep(S);
    info = `Cost <b>${money(c)}</b> · expected rating ~${Math.min(99, Math.max(5, q))}<br><span class="sub">With posters, in season: about ${money(sales)} back on ${money(c + E.marketingCost(S, 1))} spent</span>`;
    ok = S.cash >= c && E.recording(S) < E.slots(S);
    if (E.recording(S) >= E.slots(S)) label = 'Studios full'; else if (S.cash < c) label = 'Not enough cash';
  }
  return h + `<div id="greenbar"><div>${info}</div>${btn('greenlight', label, ok)}</div>`;
}

/* ---------- artists ---------- */
function artistCard(a) {
  const left = !a.busy && !a.contract;
  const tourBtn = k => {
    const T = TOURS[k], can = E.canTour(S, a, k);
    const why = a.albums < T.minAlbums ? `needs ${T.minAlbums} album${T.minAlbums > 1 ? 's' : ''}` : a.star < T.minStar ? 'not famous enough' : '';
    return btn(`tour:${a.id}:${k}`, `${T.name} (${money(E.tourCost(S, k))}, ${T.weeks} wks)${why ? ' · ' + why : ''}`, can && S.cash >= E.tourCost(S, k), 'ghost');
  };
  return `<div class="card">
    <div class="row"><h3>${a.kind === 'band' ? '🎸' : '🎤'} ${esc(a.name)}</h3><span class="gold">${stars(a.star)}</span></div>
    <small>${GENRES[a.genre].icon} ${GENRES[a.genre].name} · age ${a.age} · ${a.albums} album${a.albums === 1 ? '' : 's'} for you</small>
    <small>Skill ${a.skill} · writing ${a.writing} · potential ${hasAR() ? stars(a.potential) : '?'}</small>${bar(a.skill / 100)}
    <small>Mood ${moodText(a)} · ${tireText(a)}${a.busy ? ' · ' + busyText(a) : ''}</small>
    <div class="foot">${a.contract ? `<span class="chip good">Signed: ${a.contract} album${a.contract > 1 ? 's' : ''} left</span>` : btn('sign:' + a.id, `Sign 3 albums (${money(E.signCost(S, a))})`, S.cash >= E.signCost(S, a), 'ghost')}</div>
    ${!a.busy ? `<div class="foot">${tourBtn(0)}${tourBtn(1)}${a.albums >= 3 ? btn('compile:' + a.id, `Greatest hits (${money(E.compileCost(S))})`, E.canCompile(S, a) && S.cash >= E.compileCost(S), 'ghost') : ''}</div>` : ''}
  </div>`;
}
function viewArtists() {
  const list = S.artists.slice().sort((a, b) => b.star + b.skill - a.star - a.skill).map(artistCard).join('');
  const pl = S.producers.slice().sort((a, b) => b.skill + b.star - a.skill - a.star).map(t => `<div class="card">
    <div class="row"><h3>${esc(t.name)}</h3><span class="gold">${stars(t.star)}</span></div>
    <small>Age ${t.age} · skill ${t.skill} · knows ${GENRES[t.spec].name} · ${t.albums} albums for you</small>${bar(t.skill / 100)}
    <div class="foot"><span class="chip">${t.busy ? 'In the studio' : 'Hired per album: ' + money(E.salary(S, t))}</span></div></div>`).join('');
  return `<p class="note">Build artists over several albums. A signed artist records for free, improves with every record and grows a fanbase. Out-of-contract stars get poached by rivals at New Year. Touring pays a little and boosts the album that is selling, but tires them out.</p>
    <h2>Artists</h2><p style="margin-bottom:8px">${btn('scout:artist', `Scout a new artist (${money(E.scoutCost(S))})`, S.cash >= E.scoutCost(S), 'ghost')}</p><div class="grid">${list}</div>
    <h2>Producers</h2><p style="margin-bottom:8px">${btn('scout:producer', `Scout a new producer (${money(E.scoutCost(S))})`, S.cash >= E.scoutCost(S), 'ghost')}</p><div class="grid">${pl}</div>`;
}

function viewBuild() {
  let h = `<div class="grid">` + Object.entries(FACILITIES).map(([k, f]) => {
    const l = E.level(S, k), max = l >= f.max, locked = E.facLocked(S, k);
    return `<div class="card"><div class="row"><h3>${f.icon} ${f.name}</h3><small>Level ${l}</small></div><small>${f.text(l)}</small>
      ${!max ? `<small>Next: ${f.text(l + 1)}</small>` : ''}
      <div class="foot">${max ? '<span class="chip good">Maxed</span>' : locked ? '<span class="chip">Needs a later era</span>' : btn('build:' + k, `Upgrade · ${money(E.facCost(S, k))}`, S.cash >= E.facCost(S, k))}</div></div>`;
  }).join('') + `</div>`;
  if (E.level(S, 'catalog')) h += `<p class="note" style="margin-top:10px">The back catalogue is earning ${money(E.royalties(S))} a week.</p>`;
  return h;
}

function viewCharts() {
  const now = [...S.rivals.filter(r => r.rec && r.rec.sales).map(r => ({ t: r.rec.title, by: r.name, g: r.rec.sales, genre: r.rec.genre })),
    ...S.albums.filter(f => f.stage === 'charts' && f.ran).map(f => ({ t: f.title, by: (art(f.artistId) || { name: 'You' }).name + ' · your label', g: f.next / f.decay, genre: f.genre, you: true }))].sort((a, b) => b.g - a.g);
  let h = `<h2>This week's chart</h2>` + (now.length ? `<table>${now.map((x, i) => `<tr class="${x.you ? 'you' : ''}"><td>${i + 1}</td><td>${GENRES[x.genre].icon} ${esc(x.t)}<br><span class="sub">${esc(x.by)}</span></td><td>${money(x.g)}</td></tr>`).join('')}</table>` : `<p class="note">No records out yet. Press play.</p>`);
  const table = [{ name: 'Your label', g: S.yearGross, you: true }, ...S.rivals.map(r => ({ name: r.name, g: r.year }))].sort((a, b) => b.g - a.g);
  h += `<h2>Labels in ${E.year(S)}</h2><table>${table.map((x, i) => `<tr class="${x.you ? 'you' : ''}"><td>${i + 1}</td><td>${esc(x.name)}</td><td>${money(x.g)}</td></tr>`).join('')}</table>`;
  h += `<h2>Listener taste</h2><p class="note">🔥 ${GENRES[S.trend.hot].name} is hot (+35%). 🧊 ${GENRES[S.trend.cold].name} is cold (-25%). Releasing in a genre's best season adds 20%.</p>
    <div class="chips">${E.genresOpen(S).map(g => `<span class="chip">${GENRES[g].icon} ${GENRES[g].name}: ${SEASONS[GENRES[g].season]}</span>`).join('')}</div>`;
  return h;
}

function viewArchive() {
  const lib = [...S.library].reverse();
  const best = [...S.library].sort((a, b) => b.gross - a.gross)[0];
  let h = `<div class="chips"><span class="chip">${S.released} records</span><span class="chip">${S.gold} certified</span><span class="chip">${money(S.totalGross)} in sales</span><span class="chip">${S.awards.length} awards</span><span class="chip">${S.tours} tours</span>${best ? `<span class="chip">Biggest: ${esc(best.title)}</span>` : ''}</div>`;
  h += `<h2>Discography</h2>` + (lib.length ? `<div class="grid">${lib.slice(0, 40).map(f => `<div class="card film">${sleeve(f)}<div><h3>${esc(f.title)}</h3><small>${esc(f.artist)} · ${f.year} · ${FORMATS[f.format].name}</small>
    <span class="gold">${stars(f.q)} ${f.q}</span><small>${money(f.gross)} sales ${f.cert ? '· ' + cert(f.cert) : ''}</small><span class="${f.profit >= 0 ? 'good' : 'bad'}">${f.profit >= 0 ? '+' : ''}${money(f.profit)}</span></div></div>`).join('')}</div>` : `<p class="note">Nothing yet.</p>`);
  if (S.awards.length) h += `<h2>Awards</h2><table>${[...S.awards].reverse().map(a => `<tr><td>🏆 ${a.cat}</td><td>${esc(a.title)}<br><span class="sub">${esc(a.artist || '')}</span></td><td>${a.year}</td></tr>`).join('')}</table>`;
  h += `<h2>Achievements ${S.achieved.length}/${E.ACHIEVEMENTS.length}</h2><div class="grid">${E.ACHIEVEMENTS.map(a => `<div class="card" style="${S.achieved.includes(a[0]) ? '' : 'opacity:.45'}"><h3>${S.achieved.includes(a[0]) ? '🏅' : '🔒'} ${a[1]}</h3><small>${a[2]}</small></div>`).join('')}</div>`;
  const gain = E.legacyGain(S);
  h += `<h2>Legacy</h2><div class="card"><small>${S.legacy ? `Legacy ${S.legacy}: +${S.legacy * 10}% sales. ` : ''}From the CD era you can sell the label and start again. Each legacy point gives +10% sales and more starting cash.</small>
    <div class="foot">${btn('sell', gain ? `Sell for +${gain} legacy` : 'Not yet', gain > 0)}</div></div>`;
  h += `<p style="margin-top:14px">${btn('help', 'How to play', true, 'ghost')} ${btn('reset', 'Start over', true, 'ghost')}</p>`;
  return h;
}

/* ---------- rendering: patch the DOM in place so a tick never swallows a click ---------- */
function morph(a, b) {
  if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName) return a.replaceWith(b);
  if (a.nodeType === 3) { if (a.data !== b.data) a.data = b.data; return; }
  for (const n of [...a.attributes]) if (!b.hasAttribute(n.name)) a.removeAttribute(n.name);
  for (const n of [...b.attributes]) if (a.getAttribute(n.name) !== n.value) a.setAttribute(n.name, n.value);
  const x = [...a.childNodes], y = [...b.childNodes];
  y.forEach((c, i) => x[i] ? morph(x[i], c) : a.appendChild(c));
  x.slice(y.length).forEach(c => c.remove());
}
const VIEWS = { lot: viewLot, make: viewMake, artists: viewArtists, build: viewBuild, charts: viewCharts, archive: viewArchive };
function draw() {
  $('#cash').textContent = money(S.cash);
  $('#fame').textContent = `⭐ ${S.fame} fame`;
  $('#date').textContent = `${SEASONS[E.season(S)]} ${E.year(S)} · week ${S.week % 52 + 1}`;
  $('#trend').textContent = `🔥 ${GENRES[S.trend.hot].name} · 🧊 ${GENRES[S.trend.cold].name}`;
  document.querySelectorAll('#clock button').forEach(b => b.classList.toggle('on', +b.dataset.speed === speed));
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  $('#tabs [data-tab=lot] i').classList.toggle('show', S.albums.some(f => f.stage === 'ready' || f.event != null) || S.offers.length > 0);
  const next = $('#main').cloneNode(false);
  next.innerHTML = VIEWS[tab]();
  morph($('#main'), next);
}

/* ---------- dialogs ---------- */
const dlg = $('#dlg');
function show(html) { dlg.innerHTML = html; if (!dlg.open) dlg.showModal(); }
let toastTimer;
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2800); }
const actions = list => `<div class="actions">${list.map(([act, label, side, on = true, cls = '']) => btn(act, `<span>${label}</span><span>${side || ''}</span>`, on, cls)).join('')}</div>`;

function eventDialog(f) {
  const e = EVENTS[f.event], a = art(f.artistId);
  const opt = key => {
    const c = e[key], price = Math.round(E.market(S) * (c.cost || 0));
    const side = [price && money(price), c.q && `${c.q > 0 ? '+' : ''}${c.q} rating`, c.weeks && `+${c.weeks} wk`, c.hype && 'more buzz', c.mood && `${c.mood > 0 ? '+' : ''}${c.mood} mood`].filter(Boolean).join(' · ');
    return [`choose:${f.id}:${key}`, c.label, side || 'no change', S.cash >= price, key === 'b' ? 'ghost' : ''];
  };
  show(`<h2>In the studio with ${esc(a ? a.name : 'the band')}</h2><p class="sub">${esc(f.title)}</p><p>${e.text}</p>${actions([opt('a'), opt('b')])}`);
}
function premiereDialog(f) {
  const now = E.season(S), g = GENRES[f.genre], a = art(f.artistId);
  show(`<h2>Release ${esc(f.title)}</h2><p class="sub">${esc(a ? a.name : '')} · It is ${SEASONS[now]}. ${g.name} does best in ${SEASONS[g.season]}${now === g.season ? ' — perfect timing.' : '.'}</p>
    ${actions([...MARKETING.map((m, i) => [`release:${f.id}:${i}`, m.name, m.cost ? money(E.marketingCost(S, i)) : 'free', S.cash >= E.marketingCost(S, i)]), ['close', 'Hold it for now', '', true, 'ghost']])}`);
}
function offerDialog(o) {
  const a = art(o.id);
  if (!a) return nextDialog();
  show(`<h2>${esc(o.by)} is calling</h2><p>${esc(a.name)}'s contract has run out, and ${esc(o.by)} has made an offer. Match it to keep them, or they leave in ${Math.max(0, o.until - S.week)} weeks.</p>
    ${actions([[`resign:${o.id}`, 'Re-sign for 3 albums', money(o.price), S.cash >= o.price], [`letgo:${o.id}`, 'Let them go', '', true, 'ghost']])}`);
}
const HELP = `<h2>Golden Groove Studio</h2><p>You run a tiny record label in 1920.</p>
  <p><b>1.</b> Sign artists and build them up over several albums.<br><b>2.</b> Under <b>New album</b>, pick an artist, a producer, a format (EP, album or double album) and a budget.<br><b>3.</b> Press ▶. Release a lead single, then the album, with marketing and in the right season.<br><b>4.</b> Send artists on tour, look after their mood, and re-sign them before rivals poach them.<br><b>5.</b> Earn Gold and Platinum records, win awards, and spend the money on studios, scouts and promo to move through eight eras of music.</p>
  <div class="actions"><button data-act="close">Let's record!</button></div>`;

function nextDialog() {
  if (dlg.open || !queue.length) return;
  const n = queue.shift();
  if (n.type === 'event') { const f = S.albums.find(x => x.id === n.id); f && f.event != null ? eventDialog(f) : nextDialog(); }
  else if (n.type === 'ready') { const f = S.albums.find(x => x.id === n.id); f && f.stage === 'ready' ? premiereDialog(f) : nextDialog(); }
  else if (n.type === 'offer') { const o = S.offers.find(x => x.id === n.id); o ? offerDialog(o) : nextDialog(); }
  else if (n.type === 'closed') {
    const f = n.album;
    show(`<h2>${esc(f.title)} has left the charts</h2><p class="sub">${esc(f.artist)} · ${FORMATS[f.format].name}</p><p><span class="gold">${stars(f.q)}</span> critics gave it ${f.q}/100.</p>
      ${f.cert ? `<p><b>${cert(f.cert)} record!</b></p>` : ''}<p>Sales ${money(f.gross)}<br><b class="${f.profit >= 0 ? 'good' : 'bad'}">${f.profit >= 0 ? 'Profit ' : 'Loss '}${money(f.profit)}</b> · fame ${n.fame >= 0 ? '+' : ''}${n.fame}</p>${actions([['close', 'Onwards']])}`);
  } else if (n.type === 'awards') {
    show(`<h2>🏆 Golden Groove Awards ${n.year}</h2><p>Your best record: <b>${esc(n.album.title)}</b> by ${esc(n.album.artist)} (${n.album.q}/100)</p>${n.won.length ? `<p class="good">You won ${n.won.join(', ')}!</p><p>Prize money ${money(n.prize)} · fame +${n.won.length * 8}</p>` : '<p class="sub">Not this year. The trophies went elsewhere.</p>'}${actions([['close', 'Onwards']])}`);
  } else nextDialog();
}

function handle(notes) {
  for (const n of notes) {
    if (n.type === 'trend') toast(`Listeners now want ${GENRES[S.trend.hot].name}`);
    else if (n.type === 'tourdone') toast(`${n.name} is back from tour: ${money(n.earned)} in ticket money`);
    else if (n.type === 'lost') toast(`${n.name} has signed with ${n.by}`);
    else queue.push(n);
  }
  E.checkAchievements(S).forEach(a => toast(`🏅 ${a[1]}`));
}

// run the weeks up to the next season at once; anything that happens is shown afterwards
function skipSeason() {
  const from = E.season(S);
  speed = 0;
  while (E.season(S) === from) handle(E.tick(S));
  const now = E.season(S), waiting = S.albums.filter(f => f.stage === 'ready' && GENRES[f.genre].season === now);
  toast(waiting.length ? `${SEASONS[now]} is here: a good time for ${waiting.map(f => f.title).join(', ')}` : `${SEASONS[now]} is here`);
  save(); draw(); nextDialog();
}

function act(str) {
  const [a, x, y] = str.split(':');
  const id = +x;
  if (a === 'tab') { tab = x; scrollTo(0, 0); }
  else if (a === 'artist') { draft.artist = id; draft.genre = null; }
  else if (a === 'guest') draft.guest = draft.guest === id ? null : id;
  else if (a === 'producer') draft.producer = id;
  else if (a === 'format') draft.format = id;
  else if (a === 'genre') draft.genre = x;
  else if (a === 'sound') draft.sound = id;
  else if (a === 'budget') draft.budget = id;
  else if (a === 'greenlight') {
    const { artist, genre } = draftParts();
    if (artist && E.greenlight(S, { artistId: draft.artist, producerId: draft.producer, guestId: draft.guest, format: draft.format, genre, sound: draft.sound, budget: draft.budget })) {
      draft = { artist: null, guest: null, producer: null, format: draft.format, genre: null, sound: draft.sound, budget: draft.budget }; tab = 'lot'; speed = speed || 1; scrollTo(0, 0); toast('Tape is rolling!');
    }
  }
  else if (a === 'event') { const f = S.albums.find(v => v.id === id); if (f) eventDialog(f); }
  else if (a === 'choose') { if (E.choose(S, id, y)) dlg.close(); }
  else if (a === 'single') { if (E.single(S, id)) toast('Lead single is out'); }
  else if (a === 'premiere') { const f = S.albums.find(v => v.id === id); if (f) premiereDialog(f); }
  else if (a === 'release') { if (E.release(S, id, +y)) { dlg.close(); speed = speed || 1; } }
  else if (a === 'close') dlg.close();
  else if (a === 'sign') E.sign(S, id);
  else if (a === 'resign') { if (E.resign(S, id)) dlg.close(); }
  else if (a === 'letgo') { E.letGo(S, id); dlg.close(); }
  else if (a === 'scout') E.scout(S, x);
  else if (a === 'tour') { if (E.tour(S, id, +y)) { speed = speed || 1; toast('On the road!'); } }
  else if (a === 'compile') { if (E.compile(S, id)) toast('Greatest hits mastered. Release it from the Label tab'); }
  else if (a === 'build') E.build(S, x);
  else if (a === 'job') { if (E.takeJob(S)) speed = speed || 1; }
  else if (a === 'advance') { if (E.advance(S)) show(`<h2>${ERAS[S.era].icon} The ${ERAS[S.era].name} era</h2><p>Audiences are bigger, budgets are bigger, and new genres have arrived: ${Object.values(GENRES).filter(g => g.era === S.era).map(g => g.icon + ' ' + g.name).join(', ') || 'none this time'}.</p>${actions([['close', 'Onwards']])}`); }
  else if (a === 'sell') show(`<h2>Sell the label?</h2><p>You start again in 1920 with +${E.legacyGain(S)} legacy. Records, artists, cash and facilities are gone; achievements stay.</p>${actions([['sellyes', 'Sell it'], ['close', 'Keep it', '', true, 'ghost']])}`);
  else if (a === 'sellyes') { S = E.sell(S); queue = []; speed = 0; tab = 'lot'; dlg.close(); }
  else if (a === 'reset') show(`<h2>Start over?</h2><p>This deletes your label for good.</p>${actions([['resetyes', 'Delete and restart'], ['close', 'Cancel', '', true, 'ghost']])}`);
  else if (a === 'resetyes') { S = E.newState(); queue = []; speed = 0; tab = 'lot'; dlg.close(); }
  else if (a === 'help') show(HELP);
  E.checkAchievements(S).forEach(v => toast(`🏅 ${v[1]}`));
  save(); draw(); nextDialog();
}

document.addEventListener('click', e => {
  const t = e.target.closest('button');
  if (!t || t.disabled) return;
  if (t.id === 'skip') skipSeason();
  else if (t.dataset.tab) { tab = t.dataset.tab; draw(); }
  else if (t.dataset.speed != null) { speed = +t.dataset.speed; draw(); }
  else if (t.dataset.act) act(t.dataset.act);
});
dlg.addEventListener('close', () => setTimeout(() => { draw(); nextDialog(); }, 0));

let acc = 0;
setInterval(() => {
  if (!speed || dlg.open || document.hidden) return;
  acc += speed;
  if (acc < 6) return;
  acc = 0;
  handle(E.tick(S)); save(); draw(); nextDialog();
}, 220);

draw();
if (fresh) show(HELP);
window.music = { get state() { return S; }, draw, act, step: n => { for (let i = 0; i < n; i++) handle(E.tick(S)); save(); draw(); nextDialog(); } };
})();
