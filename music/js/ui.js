(function () {
const E = window.Engine, D = window.Data;
const { ERAS, GENRES, BUDGETS, MARKETING, SEASONS, FACILITIES, EVENTS } = D;
const KEY = 'goldengroove_v1';
const $ = q => document.querySelector(q);
let S, tab = 'lot', speed = 0, queue = [], draft = { script: null, director: null, cast: [], budget: 1 };

try { const raw = localStorage.getItem(KEY); S = raw ? JSON.parse(raw) : null; } catch (e) { S = null; }
const fresh = !S;
if (!S) S = E.newState();
E.migrate(S);
const save = () => localStorage.setItem(KEY, JSON.stringify(S));

function money(n) {
  const sign = n < 0 ? '-' : ''; n = Math.abs(n);
  for (const [v, u] of [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']]) if (n >= v) return sign + '$' + (n / v).toFixed(n / v >= 100 ? 0 : 1).replace(/\.0$/, '') + u;
  return sign + '$' + Math.round(n);
}
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const person = id => S.talent.find(t => t.id === id);
const nameOf = id => person(id)?.name || 'a former star';
const poster = f => `<div class="poster" style="--h:${GENRES[f.genre].hue}"><span>${GENRES[f.genre].icon}</span><em>${esc(f.title)}</em></div>`;
const bar = p => `<div class="bar"><i style="width:${Math.min(100, p * 100)}%"></i></div>`;
const stars = v => '★'.repeat(Math.round(v / 20)) + '☆'.repeat(5 - Math.round(v / 20));
const btn = (act, label, on, cls = '') => `<button class="${cls}" data-act="${act}" ${on ? '' : 'disabled'}>${label}</button>`;

/* ---------- views ---------- */
function filmCard(f) {
  if (f.stage === 'job') return `<div class="card"><h3>📻 Recording a jingle</h3><div class="sub">Week ${f.done} of ${f.weeks} · pays ${money(f.pay)}</div>${bar(f.done / f.weeks)}</div>`;
  let body;
  if (f.stage === 'shoot') {
    body = `<div class="sub">${f.event != null ? '⚠️ Problem in the studio' : `Recording, week ${f.done} of ${f.weeks}`}</div>${bar(f.done / f.weeks)}
      ${f.event != null ? `<div class="foot">${btn('event:' + f.id, 'Deal with it', true)}</div>` : ''}`;
  } else if (f.stage === 'ready') {
    body = `<div class="sub">Mastered and ready. Best season: ${SEASONS[GENRES[f.genre].season]} · now ${SEASONS[E.season(S)]}</div>
      <div class="foot">${btn('premiere:' + f.id, 'Release…', true)}</div>`;
  } else {
    body = `<div class="sub">On the charts, week ${f.ran} of ${f.legs} · critics ${f.q}/100</div>${bar(f.ran / f.legs)}
      <div class="row"><span>${money(f.gross)} sales</span><span class="${f.earned >= f.spent ? 'good' : 'bad'}">${money(f.earned - f.spent)}</span></div>`;
  }
  return `<div class="card film">${poster(f)}<div><h3>${esc(f.title)}</h3><div class="sub">${GENRES[f.genre].name} · ${BUDGETS[f.budget].name}</div>${body}</div></div>`;
}
function viewLot() {
  const era = ERAS[S.era], n = E.nextEra(S);
  let h = '';
  if (E.broke(S)) h += `<div class="card"><h3>📻 A soap company needs a jingle</h3><small>Money is tight. Four weeks of work pays ${money(E.market(S) * 1.5)}.</small><div class="foot">${btn('job', 'Take the job', true)}</div></div>`;
  if (n) {
    const chip = (ok, t) => `<span class="chip ${ok ? 'good' : ''}">${ok ? '✓ ' : ''}${t}</span>`;
    h += `<div class="card"><div class="row"><h3>${era.icon} ${era.name} era → ${n.era.icon} ${n.era.name}</h3></div>
      <div class="chips">${chip(S.released >= n.films, `${S.released}/${n.films} records`)}${chip(S.fame >= n.fame, `${S.fame}/${n.fame} fame`)}${chip(S.cash >= n.cost, 'have ' + money(n.cost))}</div>
      <div class="foot">${btn('advance', 'Enter the new era', n.ok)}<small>Free: you keep your money. Bigger audiences and new genres, and budgets grow about 4×.</small></div></div>`;
  } else h += `<div class="card"><h3>${era.icon} ${era.name} era</h3><small>You have reached the final era.</small></div>`;
  h += `<h2>In the studio and on the charts · rooms ${E.shooting(S)}/${E.slots(S)}</h2>`;
  h += S.films.length ? `<div class="grid">${S.films.map(filmCard).join('')}</div>` : `<p class="note">The studio is quiet.</p>`;
  if (E.shooting(S) < E.slots(S)) h += `<p style="margin-top:12px">${btn('tab:make', '🎵 Plan a new record', true)}</p>`;
  return h;
}

function draftParts() {
  const sc = S.scripts.find(x => x.id === draft.script);
  const dir = person(draft.director);
  const cast = draft.cast.map(person).filter(t => t && !t.busy);
  draft.cast = cast.map(t => t.id);
  return { sc, dir: dir && !dir.busy ? dir : null, cast };
}
function talentPick(t, act, on) {
  const { sc } = draftParts();
  const fit = sc && t.likes === sc.genre;
  return `<button class="card ${on ? 'on' : ''}" data-act="${act}:${t.id}" ${t.busy ? 'disabled' : ''}>
    <div class="row"><h3>${esc(t.name)}</h3><span class="gold">${t.busy ? 'Recording' : t.contract ? 'Signed' : money(E.salary(S, t))}</span></div>
    <small>Skill ${t.skill} · <span class="gold">${stars(t.star)}</span> · <span class="${fit ? 'good' : ''}">loves ${GENRES[t.likes].name}</span></small></button>`;
}
function viewMake() {
  const { sc, dir, cast } = draftParts();
  let h = `<h2>1. Pick a song</h2><div class="grid">` + S.scripts.map(x => `<button class="card film ${x.id === draft.script ? 'on' : ''}" data-act="script:${x.id}">${poster(x)}<div>
    <h3>${esc(x.title)}</h3><small>${GENRES[x.genre].name}${x.part > 1 ? ' · follow-up' : ''}${S.trend.hot === x.genre ? ' · 🔥 hot' : S.trend.cold === x.genre ? ' · 🧊 cold' : ''}</small>
    <small>Song ${x.quality}/100</small>${bar(x.quality / 100)}<span class="gold">${money(x.price)}</span></div></button>`).join('') + `</div>
    <p style="margin-top:8px">${btn('refresh', `New songs (${money(E.rewriteCost(S))})`, S.cash >= E.rewriteCost(S), 'ghost')}</p>`;
  const byWorth = (a, b) => b.skill + b.star - a.skill - a.star;
  h += `<h2>2. Producer</h2><div class="grid">${S.talent.filter(t => t.role === 'director').sort(byWorth).map(t => talentPick(t, 'dir', t.id === draft.director)).join('')}</div>`;
  h += `<h2>3. Artists (up to 3)</h2><p class="note">More stars sell more records. Skill is averaged.</p><div class="grid">${S.talent.filter(t => t.role === 'actor').sort(byWorth).map(t => talentPick(t, 'cast', draft.cast.includes(t.id))).join('')}</div>`;
  h += `<h2>4. Budget</h2><div class="opts">${BUDGETS.map((b, i) => `<button class="${draft.budget === i ? 'on' : ''}" data-act="budget:${i}">${b.name}<small>${money(E.market(S) * b.cost)} · ${b.weeks} wks</small></button>`).join('')}</div>`;
  let info = 'Pick a song, a producer and at least one artist.', ok = false, label = 'Start recording';
  if (sc && dir && cast.length) {
    const cost = E.cost(S, sc, dir, cast, draft.budget);
    const q = Math.round(E.quality(S, sc.genre, sc.quality, dir, cast, draft.budget));
    const sales = E.appeal(S, Math.min(100, q), cast, draft.budget, sc.hype) * E.demand(S, sc.genre, GENRES[sc.genre].season) * E.keep(S);
    const mk = E.marketingCost(S, 1);
    info = `Cost <b>${money(cost)}</b> · expected rating ~${Math.min(99, Math.max(5, q))}<br><span class="sub">With posters, in season: about ${money(sales)} back on ${money(cost + mk)} spent</span>`;
    ok = S.cash >= cost && E.shooting(S) < E.slots(S);
    if (E.shooting(S) >= E.slots(S)) label = 'Rooms full';
    else if (S.cash < cost) label = 'Not enough cash';
  }
  return h + `<div id="greenbar"><div>${info}</div>${btn('greenlight', label, ok)}</div>`;
}

function viewTalent() {
  const list = role => S.talent.filter(t => t.role === role).sort((a, b) => b.skill + b.star - a.skill - a.star).map(t => `<div class="card">
    <div class="row"><h3>${esc(t.name)}</h3><span class="gold">${stars(t.star)}</span></div>
    <small>Age ${t.age} · skill ${t.skill} · loves ${GENRES[t.likes].name} · ${t.films} records for you</small>${bar(t.skill / 100)}
    <div class="foot">${t.contract ? `<span class="chip good">Signed: ${t.contract} free records</span>` : btn('sign:' + t.id, `Sign 5 records (${money(E.salary(S, t) * 3)})`, S.cash >= E.salary(S, t) * 3, 'ghost')}${t.busy ? '<span class="chip">Recording</span>' : ''}</div></div>`).join('');
  return `<p class="note">A five-record contract costs three fees. Unsigned talent can drift away at New Year.</p>` +
    ['actor', 'director'].map(r => `<h2>${r === 'actor' ? 'Artists' : 'Producers'}</h2><p style="margin-bottom:8px">${btn('scout:' + r, `Scout a new ${r === 'actor' ? 'artist' : 'producer'} (${money(E.scoutCost(S))})`, S.cash >= E.scoutCost(S), 'ghost')}</p><div class="grid">${list(r)}</div>`).join('');
}

function viewBuild() {
  let h = `<div class="grid">` + Object.entries(FACILITIES).map(([k, f]) => {
    const l = E.level(S, k), max = l >= f.max, locked = E.facLocked(S, k);
    return `<div class="card"><div class="row"><h3>${f.icon} ${f.name}</h3><small>Level ${l}</small></div><small>${f.text(l)}</small>
      ${!max ? `<small>Next: ${f.text(l + 1)}</small>` : ''}
      <div class="foot">${max ? '<span class="chip good">Maxed</span>' : locked ? '<span class="chip">Needs a later era</span>' : btn('build:' + k, `Upgrade · ${money(E.facCost(S, k))}`, S.cash >= E.facCost(S, k))}</div></div>`;
  }).join('') + `</div>`;
  if (E.level(S, 'vault')) h += `<p class="note" style="margin-top:10px">The back catalogue is earning ${money(E.royalties(S))} a week.</p>`;
  return h;
}

function viewCharts() {
  const now = [...S.rivals.filter(r => r.film?.sales).map(r => ({ t: r.film.title, by: r.name, g: r.film.sales, genre: r.film.genre })),
    ...S.films.filter(f => f.stage === 'cinema' && f.ran).map(f => ({ t: f.title, by: 'You', g: f.next / f.decay, genre: f.genre, you: true }))].sort((a, b) => b.g - a.g);
  let h = `<h2>This week's chart</h2>` + (now.length ? `<table>${now.map((x, i) => `<tr class="${x.you ? 'you' : ''}"><td>${i + 1}</td><td>${GENRES[x.genre].icon} ${esc(x.t)}<br><span class="sub">${esc(x.by)}</span></td><td>${money(x.g)}</td></tr>`).join('')}</table>` : `<p class="note">No records out yet. Press play.</p>`);
  const table = [{ name: 'Your studio', g: S.yearGross, you: true }, ...S.rivals.map(r => ({ name: r.name, g: r.year }))].sort((a, b) => b.g - a.g);
  h += `<h2>Studios in ${E.year(S)}</h2><table>${table.map((x, i) => `<tr class="${x.you ? 'you' : ''}"><td>${i + 1}</td><td>${esc(x.name)}</td><td>${money(x.g)}</td></tr>`).join('')}</table>`;
  h += `<h2>Audience taste</h2><p class="note">🔥 ${GENRES[S.trend.hot].name} is hot (+35%). 🧊 ${GENRES[S.trend.cold].name} is cold (-25%). Releasing in a genre's best season adds 20%.</p>
    <div class="chips">${E.genresOpen(S).map(g => `<span class="chip">${GENRES[g].icon} ${GENRES[g].name}: ${SEASONS[GENRES[g].season]}</span>`).join('')}</div>`;
  return h;
}

function viewArchive() {
  const lib = [...S.library].reverse();
  const best = [...S.library].sort((a, b) => b.gross - a.gross)[0];
  let h = `<div class="chips"><span class="chip">${S.released} records</span><span class="chip">${S.hits} made money</span><span class="chip">${money(S.totalGross)} in sales</span><span class="chip">${S.awards.length} awards</span>${best ? `<span class="chip">Biggest: ${esc(best.title)}</span>` : ''}</div>`;
  h += `<h2>Discography</h2>` + (lib.length ? `<div class="grid">${lib.slice(0, 40).map(f => `<div class="card film">${poster(f)}<div><h3>${esc(f.title)}</h3><small>${f.year} · ${GENRES[f.genre].name}</small>
    <span class="gold">${stars(f.q)} ${f.q}</span><small>${money(f.gross)} sales</small><span class="${f.profit >= 0 ? 'good' : 'bad'}">${f.profit >= 0 ? '+' : ''}${money(f.profit)}</span></div></div>`).join('')}</div>` : `<p class="note">Nothing yet.</p>`);
  if (S.awards.length) h += `<h2>Awards</h2><table>${[...S.awards].reverse().map(a => `<tr><td>🏆 ${a.cat}</td><td>${esc(a.title)}</td><td>${a.year}</td></tr>`).join('')}</table>`;
  h += `<h2>Achievements ${S.achieved.length}/${E.ACHIEVEMENTS.length}</h2><div class="grid">${E.ACHIEVEMENTS.map(a => `<div class="card" style="${S.achieved.includes(a[0]) ? '' : 'opacity:.45'}"><h3>${S.achieved.includes(a[0]) ? '🏅' : '🔒'} ${a[1]}</h3><small>${a[2]}</small></div>`).join('')}</div>`;
  const gain = E.legacyGain(S);
  h += `<h2>Legacy</h2><div class="card"><small>${S.legacy ? `Legacy ${S.legacy}: +${S.legacy * 10}% sales. ` : ''}From the CD era you can sell the studio and start again. Each legacy point gives +10% sales and more starting cash.</small>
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
const VIEWS = { lot: viewLot, make: viewMake, talent: viewTalent, build: viewBuild, charts: viewCharts, archive: viewArchive };
function draw() {
  $('#cash').textContent = money(S.cash);
  $('#fame').textContent = `⭐ ${S.fame} fame`;
  $('#date').textContent = `${SEASONS[E.season(S)]} ${E.year(S)} · week ${S.week % 52 + 1}`;
  $('#trend').textContent = `🔥 ${GENRES[S.trend.hot].name} · 🧊 ${GENRES[S.trend.cold].name}`;
  document.querySelectorAll('#clock button').forEach(b => b.classList.toggle('on', +b.dataset.speed === speed));
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  $('#tabs [data-tab=lot] i').classList.toggle('show', S.films.some(f => f.stage === 'ready' || f.event != null));
  const next = $('#main').cloneNode(false);
  next.innerHTML = VIEWS[tab]();
  morph($('#main'), next);
}

/* ---------- dialogs ---------- */
const dlg = $('#dlg');
function show(html) { dlg.innerHTML = html; if (!dlg.open) dlg.showModal(); }
let toastTimer;
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2600); }
const actions = list => `<div class="actions">${list.map(([act, label, side, on = true, cls = '']) => btn(act, `<span>${label}</span><span>${side || ''}</span>`, on, cls)).join('')}</div>`;

function eventDialog(f) {
  const e = EVENTS[f.event];
  const opt = key => {
    const c = e[key], price = Math.round(E.market(S) * (c.cost || 0));
    const side = [price && money(price), c.q && `${c.q > 0 ? '+' : ''}${c.q} rating`, c.weeks && `+${c.weeks} wk`, c.hype && 'more buzz'].filter(Boolean).join(' · ');
    return [`choose:${f.id}:${key}`, c.label, side || 'no change', S.cash >= price, key === 'b' ? 'ghost' : ''];
  };
  show(`<h2>In the studio with ${esc(f.title)}</h2><p>${e.text}</p>${actions([opt('a'), opt('b')])}`);
}
function premiereDialog(f) {
  const now = E.season(S), g = GENRES[f.genre];
  show(`<h2>Release ${esc(f.title)}</h2><p class="sub">It is ${SEASONS[now]}. ${g.name} does best in ${SEASONS[g.season]}${now === g.season ? ' — perfect timing.' : '.'}</p>
    ${actions([...MARKETING.map((m, i) => [`release:${f.id}:${i}`, m.name, m.cost ? money(E.marketingCost(S, i)) : 'free', S.cash >= E.marketingCost(S, i)]), ['close', 'Hold it for now', '', true, 'ghost']])}`);
}
const HELP = `<h2>Golden Groove Studio</h2><p>You run a tiny recording studio in 1920.</p>
  <p><b>1.</b> Under <b>New record</b>, pick a song, a producer, some artists and a budget.<br><b>2.</b> Press ▶ and record it.<br><b>3.</b> Release it with some marketing, in the right season.<br><b>4.</b> Spend the takings on your studio and on better talent, and move through eight eras of music.</p>
  <div class="actions"><button data-act="close">Let's record!</button></div>`;

function nextDialog() {
  if (dlg.open || !queue.length) return;
  const n = queue.shift();
  if (n.type === 'event') { const f = S.films.find(x => x.id === n.id); f && f.event != null ? eventDialog(f) : nextDialog(); }
  else if (n.type === 'ready') { const f = S.films.find(x => x.id === n.id); f && f.stage === 'ready' ? premiereDialog(f) : nextDialog(); }
  else if (n.type === 'closed') {
    const f = n.film;
    show(`<h2>${esc(f.title)} has left the charts</h2><p><span class="gold">${stars(f.q)}</span> critics gave it ${f.q}/100.</p><p>Sales ${money(f.gross)}<br><b class="${f.profit >= 0 ? 'good' : 'bad'}">${f.profit >= 0 ? 'Profit ' : 'Loss '}${money(f.profit)}</b> · fame ${n.fame >= 0 ? '+' : ''}${n.fame}</p>${f.profit > 0 && f.q >= 60 ? '<p class="sub">A follow-up song has landed on your desk.</p>' : ''}${actions([['close', 'Onwards']])}`);
  } else if (n.type === 'awards') {
    show(`<h2>🏆 Golden Groove Awards ${n.year}</h2><p>Your entry: <b>${esc(n.film.title)}</b> (${n.film.q}/100)</p>${n.won.length ? `<p class="good">You won ${n.won.join(', ')}!</p><p>Prize money ${money(n.prize)} · fame +${n.won.length * 9}</p>` : '<p class="sub">Not this year. The statues went elsewhere.</p>'}${actions([['close', 'Onwards']])}`);
  }
}

function handle(notes) {
  for (const n of notes) {
    if (n.type === 'trend') toast(`Audiences now want ${GENRES[S.trend.hot].name}`);
    else queue.push(n);
  }
  E.checkAchievements(S).forEach(a => toast(`🏅 ${a[1]}`));
}

// run the weeks up to the next season at once; anything that happens is shown afterwards
function skipSeason() {
  const from = E.season(S);
  speed = 0;
  while (E.season(S) === from) handle(E.tick(S));
  const now = E.season(S), waiting = S.films.filter(f => f.stage === 'ready' && GENRES[f.genre].season === now);
  toast(waiting.length ? `${SEASONS[now]} is here: a good time for ${waiting.map(f => f.title).join(', ')}` : `${SEASONS[now]} is here`);
  save(); draw(); nextDialog();
}

function act(str) {
  const [a, x, y] = str.split(':');
  const id = +x;
  if (a === 'tab') { tab = x; scrollTo(0, 0); }
  else if (a === 'script') draft.script = id;
  else if (a === 'dir') draft.director = id;
  else if (a === 'cast') draft.cast = draft.cast.includes(id) ? draft.cast.filter(c => c !== id) : [...draft.cast, id].slice(-3);
  else if (a === 'budget') draft.budget = id;
  else if (a === 'greenlight') {
    if (E.greenlight(S, draft.script, draft.director, draft.cast, draft.budget)) {
      draft = { script: null, director: null, cast: [], budget: draft.budget }; tab = 'lot'; speed = speed || 1; scrollTo(0, 0); toast('Tape is rolling!');
    }
  }
  else if (a === 'refresh') E.refreshScripts(S);
  else if (a === 'event') { const f = S.films.find(v => v.id === id); if (f) eventDialog(f); }
  else if (a === 'choose') { if (E.choose(S, id, y)) dlg.close(); }
  else if (a === 'premiere') { const f = S.films.find(v => v.id === id); if (f) premiereDialog(f); }
  else if (a === 'release') { if (E.release(S, id, +y)) { dlg.close(); speed = speed || 1; } }
  else if (a === 'close') dlg.close();
  else if (a === 'sign') E.sign(S, id);
  else if (a === 'scout') E.scout(S, x);
  else if (a === 'build') E.build(S, x);
  else if (a === 'job') { if (E.takeJob(S)) speed = speed || 1; }
  else if (a === 'advance') { if (E.advance(S)) show(`<h2>${ERAS[S.era].icon} The ${ERAS[S.era].name} era</h2><p>Audiences are bigger, budgets are bigger, and new genres have arrived: ${Object.values(GENRES).filter(g => g.era === S.era).map(g => g.icon + ' ' + g.name).join(', ')}.</p>${actions([['close', 'Onwards']])}`); }
  else if (a === 'sell') show(`<h2>Sell the studio?</h2><p>You start again in 1920 with +${E.legacyGain(S)} legacy. Records, cash and facilities are gone; achievements stay.</p>${actions([['sellyes', 'Sell it'], ['close', 'Keep it', '', true, 'ghost']])}`);
  else if (a === 'sellyes') { S = E.sell(S); queue = []; speed = 0; tab = 'lot'; dlg.close(); }
  else if (a === 'reset') show(`<h2>Start over?</h2><p>This deletes your studio for good.</p>${actions([['resetyes', 'Delete and restart'], ['close', 'Cancel', '', true, 'ghost']])}`);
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
