(function () {
const E = window.Engine, D = window.Data, M = window.Sound;
const { ERAS, GENRES, FORMATS, DIRECTIONS, CERTS, BUDGETS, MARKETING, SEASONS, FACILITIES, EVENTS } = D;
const KEY = 'silverscreen_v1';
const $ = q => document.querySelector(q);
let S, tab = 'lot', speed = 0, queue = [], skipTo = null;
let picking = null;   // which list is open on the New film page: 'script', 'dir', 'cast' or null
let draft = { script: null, director: null, cast: [], cameo: null, format: 1, dir: 1, budget: 1 };

try { const raw = localStorage.getItem(KEY); S = raw ? E.load(JSON.parse(raw)) : null; } catch (e) { S = null; }
const fresh = !S;
if (!S) S = E.newState();
draft.script = S.held;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* private mode */ } };

function money(n) {
  const sign = n < 0 ? '-' : ''; n = Math.abs(n);
  for (const [v, u] of [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']]) if (n >= v) return sign + '$' + (n / v).toFixed(n / v >= 100 ? 0 : 1).replace(/\.0$/, '') + u;
  return sign + '$' + Math.round(n);
}
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const person = id => E.personOf(S, id);
const poster = f => `<div class="poster" style="--h:${GENRES[f.genre].hue}"><span>${GENRES[f.genre].icon}</span><em>${esc(f.title)}</em></div>`;
const bar = p => `<div class="bar"><i style="width:${Math.max(0, Math.min(100, p * 100))}%"></i></div>`;
const stars = v => '★'.repeat(Math.round(v / 20)) + '☆'.repeat(5 - Math.round(v / 20));
const btn = (act, label, on, cls = '') => `<button class="${cls}" data-act="${act}" ${on ? '' : 'disabled'}>${label}</button>`;
const cert = c => c ? `${CERTS[c - 1].icon} ${CERTS[c - 1].name}` : '';
const moodText = t => (t.mood ?? 70) >= 75 ? '<span class="good">happy</span>' : (t.mood ?? 70) >= 50 ? 'fine' : (t.mood ?? 70) >= 30 ? '<span class="bad">restless</span>' : '<span class="bad">unhappy</span>';
const tireText = t => (t.fatigue || 0) > 60 ? '<span class="bad">exhausted</span>' : (t.fatigue || 0) > 30 ? 'tired' : '<span class="good">fresh</span>';
const tune = f => `<button class="ghost tune" data-act="play:${f.id}" aria-label="Play the theme of ${esc(f.title)}" title="Play its theme">▶︎</button>`;
const hasScouts = () => E.level(S, 'scouts') > 0;

/* ---------- views ---------- */
function filmCard(f) {
  if (f.stage === 'job') return `<div class="card"><h3>📺 Shooting a commercial</h3><div class="sub">Week ${f.done} of ${f.weeks} · pays ${money(f.pay)}</div>${bar(f.done / f.weeks)}</div>`;
  let body;
  if (f.stage === 'shoot') {
    body = `<div class="sub">${f.event != null ? '⚠️ Problem on set' : `Shooting, week ${f.done} of ${f.weeks}`}</div>${bar(f.done / f.weeks)}
      ${E.teaserReady(f) ? `<div class="sub">Early footage looks <b class="${['great', 'good'].includes(E.footage(f)) ? 'good' : 'bad'}">${E.footage(f)}</b>. A teaser helps good films and hurts weak ones.</div>` : ''}
      <div class="foot">${f.event != null ? btn('event:' + f.id, 'Deal with it', true) : ''}${E.teaserReady(f) ? btn('teaser:' + f.id, `Teaser trailer (${money(E.teaserCost(S))})`, S.cash >= E.teaserCost(S), 'ghost') : ''}${f.teasers ? '<span class="chip good">Teaser out</span>' : ''}</div>`;
  } else if (f.stage === 'ready') {
    body = `<div class="sub">In the can. Best season: ${SEASONS[GENRES[f.genre].season]} · now ${SEASONS[E.season(S)]}</div>
      <div class="foot">${btn('premiere:' + f.id, 'Release…', true)}</div>`;
  } else {
    const c = E.certOf(f);
    body = `<div class="sub">In cinemas, week ${f.ran} of ${f.legs} · critics ${f.q}/100</div>${bar(f.ran / f.legs)}
      <div class="row"><span>${money(f.gross)} tickets ${c ? '· ' + cert(c) : ''}</span><span class="${f.earned >= f.spent ? 'good' : 'bad'}">${money(f.earned - f.spent)}</span></div>
      ${E.canPress(S, f) ? `<div class="foot">${btn('press:' + f.id, `Press tour (${money(E.pressCost(S))})`, S.cash >= E.pressCost(S), 'ghost')}</div>` : f.pressed ? '<div class="foot"><span class="chip good">Press tour done</span></div>' : ''}`;
  }
  return `<div class="card film">${poster(f)}<div><div class="row"><h3>${esc(f.title)}</h3>${f.stage === 'shoot' ? '' : tune(f)}</div><div class="sub">${GENRES[f.genre].name} · ${FORMATS[f.format ?? 1].name} · ${BUDGETS[f.budget].name}</div>${body}</div></div>`;
}
function workCard(w) {
  return `<div class="card"><h3>🎤 Press tour: ${esc(w.title)}</h3><div class="sub">Week ${w.done} of ${w.weeks} · the cast are busy</div>${bar(w.done / w.weeks)}</div>`;
}
function viewLot() {
  const era = ERAS[S.era], n = E.nextEra(S);
  let h = '';
  for (const o of S.offers) {
    const t = person(o.id);
    if (t) h += `<div class="card"><h3>⚠️ ${esc(o.by)} wants ${esc(t.name)}</h3><small>Their contract is up and a rival studio has made an offer. Match it to keep them, or they walk in ${Math.max(0, o.until - S.week)} weeks.</small>
      <div class="foot">${btn('resign:' + o.id, `Re-sign for ${money(o.price)}`, S.cash >= o.price)}${btn('letgo:' + o.id, 'Let them go', true, 'ghost')}</div></div>`;
  }
  if (E.broke(S)) h += `<div class="card"><h3>📺 A soap company needs a commercial</h3><small>Money is tight. Four weeks of work pays ${money(E.market(S) * 1.5)}.</small><div class="foot">${btn('job', 'Take the job', true)}</div></div>`;
  if (n) {
    const chip = (ok, t) => `<span class="chip ${ok ? 'good' : ''}">${ok ? '✓ ' : ''}${t}</span>`;
    h += `<div class="card"><div class="row"><h3>${era.icon} ${era.name} era → ${n.era.icon} ${n.era.name}</h3></div>
      <div class="chips">${chip(S.released >= n.films, `${S.released}/${n.films} films`)}${chip(S.fame >= n.fame, `${S.fame}/${n.fame} fame`)}${chip(S.cash >= n.cost, 'have ' + money(n.cost))}</div>
      <div class="foot">${btn('advance', 'Enter the new era', n.ok)}<small>Free: you keep your money, and the calendar jumps to ${Math.max(n.era.year, E.year(S))}. Bigger audiences and new genres, and budgets grow about 4×. Restored classics do not count as new films.</small></div></div>`;
  } else h += `<div class="card"><h3>${era.icon} ${era.name} era</h3><small>You have reached the final era.</small></div>`;
  h += `<h2>Now showing and shooting · stages ${E.shooting(S)}/${E.slots(S)}</h2>`;
  const out = S.films.filter(f => f.stage === 'cinema').length;
  if (out > 1) h += `<p class="note">${out} of your films are in cinemas. They share their audience, so a new release now sells ${Math.round((1 - E.crowd(S)) * 100)}% less.</p>`;
  const items = S.films.map(filmCard).concat(S.work.map(workCard));
  h += items.length ? `<div class="grid">${items.join('')}</div>` : `<p class="note">The lot is quiet.</p>`;
  if (E.shooting(S) < E.slots(S)) h += `<p style="margin-top:12px">${btn('tab:make', '📝 Plan a new film', true)}</p>`;
  return h;
}

function draftParts() {
  const sc = S.scripts.find(x => x.id === draft.script);
  const dir = person(draft.director);
  const cast = draft.cast.map(person).filter(t => t && !t.busy);
  draft.cast = cast.map(t => t.id);
  let cameo = person(draft.cameo);
  if (!cameo || draft.cast.includes(cameo.id)) { cameo = null; draft.cameo = null; }
  return { sc, dir: dir && !dir.busy ? dir : null, cast, cameo };
}
function talentPick(t, act, on) {
  const { sc } = draftParts();
  const fit = sc && t.likes === sc.genre;
  return `<button class="card ${on ? 'on' : ''}" data-act="${act}:${t.id}" ${t.busy ? 'disabled' : ''}>
    <div class="row"><h3>${esc(t.name)}</h3><span class="gold">${t.busy ? 'Filming' : t.contract ? 'Signed' : money(E.salary(S, t))}</span></div>
    <small>Skill ${t.skill} · <span class="gold">${stars(t.star)}</span> · <span class="${fit ? 'good' : ''}">loves ${GENRES[t.likes].name}</span></small>
    <small>Mood ${moodText(t)} · ${tireText(t)}</small></button>`;
}
const byWorth = (a, b) => b.skill + b.star - a.skill - a.star;
const freeOf = role => S.talent.filter(t => t.role === role && !t.busy);
// the free director who should do best with this script, money included
function bestDirector(genre) {
  const rate = t => t.skill * 0.3 + (t.likes === genre ? 2 : 0) + (t.mood - 60) / 24 - Math.max(0, t.fatigue - 30) / 10 - E.fee(S, t) / E.market(S) * 12;
  return freeOf('director').sort((a, b) => rate(b) - rate(a))[0] || null;
}
function sameAgain() {
  const l = S.last;
  if (!l) return;
  const d = person(l.directorId), sc = S.scripts.find(x => x.id === draft.script);
  const cast = l.castIds.map(person).filter(t => t && !t.busy);
  for (const t of freeOf('actor').sort((a, b) => (b.contract > 0) - (a.contract > 0) || byWorth(a, b))) if (cast.length < l.castIds.length && !cast.includes(t)) cast.push(t);
  const who = d && !d.busy ? d : bestDirector(sc && sc.genre);
  Object.assign(draft, { format: l.format, dir: l.dir, budget: l.budget, director: who ? who.id : null, cast: cast.map(t => t.id), cameo: null });
  picking = null;
}
const scriptCard = (x, on) => `<button class="card film ${on ? 'on' : ''}" data-act="script:${x.id}">${poster(x)}<div>
    <h3>${esc(x.title)}</h3><small>${GENRES[x.genre].name}${x.part > 1 ? ' · sequel' : ''}${S.trend.hot === x.genre ? ' · 🔥 hot' : S.trend.cold === x.genre ? ' · 🧊 cold' : ''}</small>
    <small>Script ${x.quality}/100${D.EFFECTS.includes(x.genre) ? ' · ✨ effects film' : ''}</small>${bar(x.quality / 100)}<span class="gold">${money(x.price)}</span></div></button>`;
const busyNote = n => n ? `<p class="note more">${n} more ${n === 1 ? 'is' : 'are'} busy right now.</p>` : '';
function viewMake() {
  const { sc, dir, cast, cameo } = draftParts();
  let h = S.last ? `<p style="margin-bottom:4px">${btn('again', '↻ Same crew as last time', freeOf('director').length && freeOf('actor').length, 'ghost')}</p>` : '';
  h += '<h2>1. Script</h2>';
  if (sc && picking !== 'script') h += `<div class="grid">${scriptCard(sc, true)}</div><p class="more">${btn('pick:script', 'Choose another script', true, 'ghost')}</p>`;
  else h += `<p class="note">New scripts arrive every 8 weeks. The one you pick stays on your desk.</p><div class="grid">${S.scripts.map(x => scriptCard(x, x === sc)).join('')}</div>
    <p class="more">${btn('refresh', `New scripts (${money(E.rewriteCost(S))})`, S.cash >= E.rewriteCost(S), 'ghost')}</p>`;
  h += '<h2>2. Director</h2>';
  const dirs = freeOf('director').sort(byWorth), acts = freeOf('actor').sort(byWorth);
  if (dir && picking !== 'dir') h += `<div class="grid">${talentPick(dir, 'dir', true)}</div><p class="more">${btn('pick:dir', 'Choose another director', true, 'ghost')}</p>`;
  else h += (dirs.length ? `<div class="grid">${dirs.map(t => talentPick(t, 'dir', t === dir)).join('')}</div>` : '<p class="note">Every director is busy.</p>') + busyNote(S.talent.filter(t => t.role === 'director').length - dirs.length);
  h += '<h2>3. Cast (up to 3)</h2>';
  if (cast.length && picking !== 'cast') h += `<div class="grid">${cast.map(t => talentPick(t, 'cast', true)).join('')}</div><p class="more">${btn('pick:cast', cast.length < 3 ? 'Add or change cast' : 'Change cast', true, 'ghost')}</p>`;
  else h += `<p class="note">The lead star sells the most tickets. Skill is averaged. Tired or unhappy people make worse films.</p>${acts.length ? `<div class="grid">${acts.map(t => talentPick(t, 'cast', cast.includes(t))).join('')}</div>` : '<p class="note">Every actor is busy.</p>'}${busyNote(S.talent.filter(t => t.role === 'actor').length - acts.length)}
    ${cast.length ? `<p class="more">${btn('pick:', `Done: ${cast.length} chosen`, true)}</p>` : ''}`;
  const others = S.talent.filter(t => t.role === 'actor' && !draft.cast.includes(t.id)).sort((a, b) => b.star - a.star).slice(0, 6);
  h += `<details class="opt"><summary>Cameo: <b>${cameo ? esc(cameo.name) : 'nobody'}</b></summary><p class="note">A famous face for a day, even if they are busy. You pay half their fee and it adds to the star power.</p>
    <div class="opts">${others.map(t => `<button class="${t.id === draft.cameo ? 'on' : ''}" data-act="cameo:${t.id}">${esc(t.name)}<small>${stars(t.star)} · ${money(E.salary(S, t) * 0.5)}</small></button>`).join('')}</div></details>`;
  h += `<h2>4. Format</h2><p class="note">Bigger films sell more, but an epic drags unless the director is strong.</p><div class="opts three">${FORMATS.map((f, i) => `<button class="${draft.format === i ? 'on' : ''}" data-act="format:${i}">${f.name}<small>${f.note} · ${E.weeksFor(i, draft.budget)} wks</small></button>`).join('')}</div>`;
  h += `<h2>5. Final cut</h2><div class="opts three">${DIRECTIONS.map((x, i) => `<button class="${draft.dir === i ? 'on' : ''}" data-act="cut:${i}">${x.name}<small>${x.note}</small></button>`).join('')}</div>`;
  h += `<h2>6. Budget</h2><div class="opts">${BUDGETS.map((b, i) => `<button class="${draft.budget === i ? 'on' : ''}" data-act="budget:${i}">${b.name}<small>${money(E.market(S) * b.cost * FORMATS[draft.format].cost)} · ${b.note} · ${E.weeksFor(draft.format, i)} wks</small></button>`).join('')}</div>`;
  let info = 'Pick a script, a director and at least one actor.', ok = false, label = 'Greenlight';
  if (sc && dir && cast.length) {
    const o = { format: draft.format, dir: draft.dir, cameo, genre: sc.genre, director: dir };
    const cost = E.cost(S, sc, dir, cast, draft.budget, o);
    const q = Math.min(100, E.quality(S, sc.genre, sc.quality, dir, cast, draft.budget, o));
    const sales = E.appeal(S, q, cast, draft.budget, sc.hype, o) * E.marketingGross(1, q, cast, cameo) * E.demand(S, sc.genre, GENRES[sc.genre].season) * E.keep(S), all = cost + E.marketingCost(S, 1);
    info = `Cost <b>${money(cost)}</b> · rating ~${Math.min(99, Math.max(5, Math.round(q)))}<br><span class="sub">With posters, in season: about <b class="${sales >= all ? 'good' : 'bad'}">${money(sales)}</b> back on ${money(all)}</span>`;
    ok = S.cash >= cost && E.shooting(S) < E.slots(S);
    if (E.shooting(S) >= E.slots(S)) label = 'Stages full';
    else if (S.cash < cost) label = 'Not enough cash';
  }
  return h + `<div id="greenbar"><div>${info}</div>${btn('greenlight', label, ok)}</div>`;
}

function talentCard(t) {
  return `<div class="card">
    <div class="row"><h3>${esc(t.name)}</h3><span class="gold">${stars(t.star)}</span></div>
    <small>Age ${t.age} · skill ${t.skill} · potential ${hasScouts() ? stars(t.potential || t.skill) : '?'} · loves ${GENRES[t.likes].name} · ${t.films} films for you</small>${bar(t.skill / 100)}
    <small>Mood ${moodText(t)} · ${tireText(t)}${t.busy ? ' · busy' : ''}</small>
    <div class="foot">${t.contract ? `<span class="chip good">Signed: ${t.contract} free films</span>` : btn('sign:' + t.id, `Sign 5 films (${money(E.salary(S, t) * 3)})`, S.cash >= E.salary(S, t) * 3, 'ghost')}</div></div>`;
}
function viewTalent() {
  const list = role => S.talent.filter(t => t.role === role).sort((a, b) => b.skill + b.star - a.skill - a.star).map(talentCard).join('');
  return `<p class="note">A five-film contract costs three fees and keeps rival studios away. Stars with no contract get poached at New Year, and unhappy ones drift off. Mood and energy matter: stars who shoot film after film get tired and do worse work.</p>` +
    ['actor', 'director'].map(r => `<h2>${r === 'actor' ? 'Actors' : 'Directors'}</h2><p style="margin-bottom:8px">${btn('scout:' + r, `Scout a new ${r} (${money(E.scoutCost(S))})`, S.cash >= E.scoutCost(S), 'ghost')}</p><div class="grid">${list(r)}</div>`).join('');
}

function viewBuild() {
  let h = `<div class="grid">` + Object.entries(FACILITIES).map(([k, f]) => {
    const l = E.level(S, k), max = l >= f.max, locked = E.facLocked(S, k);
    return `<div class="card"><div class="row"><h3>${f.icon} ${f.name}</h3><small>Level ${l}</small></div><small>${f.text(l)}</small>
      ${!max ? `<small>Next: ${f.text(l + 1)}</small>` : ''}
      <div class="foot">${max ? '<span class="chip good">Maxed</span>' : locked ? '<span class="chip">Needs a later era</span>' : btn('build:' + k, `Upgrade · ${money(E.facCost(S, k))}`, S.cash >= E.facCost(S, k))}</div></div>`;
  }).join('') + `</div>`;
  if (E.level(S, 'vault')) h += `<p class="note" style="margin-top:10px">The vault is earning ${money(E.royalties(S))} a week.</p>`;
  return h;
}

function viewCharts() {
  const now = [...S.rivals.filter(r => r.film?.sales).map(r => ({ t: r.film.title, by: r.name, g: r.film.sales, genre: r.film.genre })),
    ...S.films.filter(f => f.stage === 'cinema' && f.ran).map(f => ({ t: f.title, by: 'You', g: f.next / f.decay, genre: f.genre, you: true }))].sort((a, b) => b.g - a.g);
  let h = `<h2>This week's box office</h2>` + (now.length ? `<table>${now.map((x, i) => `<tr class="${x.you ? 'you' : ''}"><td>${i + 1}</td><td>${GENRES[x.genre].icon} ${esc(x.t)}<br><span class="sub">${esc(x.by)}</span></td><td>${money(x.g)}</td></tr>`).join('')}</table>` : `<p class="note">No films out yet. Press play.</p>`);
  const table = [{ name: 'Your studio', g: S.yearGross, you: true }, ...S.rivals.map(r => ({ name: r.name, g: r.year }))].sort((a, b) => b.g - a.g);
  h += `<h2>Studios in ${E.year(S)}</h2><table>${table.map((x, i) => `<tr class="${x.you ? 'you' : ''}"><td>${i + 1}</td><td>${esc(x.name)}</td><td>${money(x.g)}</td></tr>`).join('')}</table>`;
  h += `<h2>Audience taste</h2><p class="note">🔥 ${GENRES[S.trend.hot].name} is hot (+35%). 🧊 ${GENRES[S.trend.cold].name} is cold (-25%). Releasing in a genre's best season adds 20%.</p>
    <div class="chips">${E.genresOpen(S).map(g => `<span class="chip">${GENRES[g].icon} ${GENRES[g].name}: ${SEASONS[GENRES[g].season]}</span>`).join('')}</div>`;
  return h;
}

function viewArchive() {
  const lib = [...S.library].reverse();
  const best = [...S.library].sort((a, b) => b.gross - a.gross)[0];
  let h = `<div class="chips"><span class="chip">${S.released} films</span><span class="chip">${S.hits} made money</span><span class="chip">${S.certs || 0} certified</span><span class="chip">${money(S.totalGross)} in tickets</span><span class="chip">${S.awards.length} awards</span>${best ? `<span class="chip">Biggest: ${esc(best.title)}</span>` : ''}</div>`;
  h += `<h2>Filmography</h2><p class="note">Old hits rated 60 or more can be restored and re-released two years on, for ${money(E.restoreCost(S))}.</p>` + (lib.length ? `<div class="grid">${lib.slice(0, 40).map(f => `<div class="card film">${poster(f)}<div><div class="row"><h3>${esc(f.title)}</h3>${tune(f)}</div><small>${f.year} · ${GENRES[f.genre].name}${f.format != null ? ' · ' + FORMATS[f.format].name : ''}</small>
    <span class="gold">${stars(f.q)} ${f.q}</span><small>${money(f.gross)} tickets ${f.cert ? '· ' + cert(f.cert) : ''}</small><span class="${f.profit >= 0 ? 'good' : 'bad'}">${f.profit >= 0 ? '+' : ''}${money(f.profit)}</span>
    ${E.canRestore(S, f) ? btn('restore:' + f.id, 'Restore and re-release', S.cash >= E.restoreCost(S), 'ghost') : ''}</div></div>`).join('')}</div>` : `<p class="note">Nothing yet.</p>`);
  if (S.awards.length) h += `<h2>Awards</h2><table>${[...S.awards].reverse().map(a => `<tr><td>🏆 ${a.cat}</td><td>${esc(a.title)}</td><td>${a.year}</td></tr>`).join('')}</table>`;
  h += `<h2>Achievements ${S.achieved.length}/${E.ACHIEVEMENTS.length}</h2><div class="grid">${E.ACHIEVEMENTS.map(a => `<div class="card" style="${S.achieved.includes(a[0]) ? '' : 'opacity:.45'}"><h3>${S.achieved.includes(a[0]) ? '🏅' : '🔒'} ${a[1]}</h3><small>${a[2]}</small></div>`).join('')}</div>`;
  const gain = E.legacyGain(S);
  h += `<h2>Legacy</h2><div class="card"><small>${S.legacy ? `Legacy ${S.legacy}: +${S.legacy * 10}% box office. ` : ''}From the Blockbuster era you can sell the studio and start again. Each legacy point gives +10% box office and more starting cash.</small>
    <div class="foot">${btn('sell', gain ? `Sell for +${gain} legacy` : 'Not yet', gain > 0)}</div></div>`;
  h += `<p style="margin-top:14px">${btn('help', 'How to play', true, 'ghost')} ${btn('reset', 'Start over', true, 'ghost')}</p>`;
  return h;
}

/* ---------- rendering: patch the DOM in place so a tick never swallows a click ---------- */
function morph(a, b) {
  if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName) return a.replaceWith(b);
  if (a.nodeType === 3) { if (a.data !== b.data) a.data = b.data; return; }
  for (const n of [...a.attributes]) if (!b.hasAttribute(n.name) && n.name !== 'open') a.removeAttribute(n.name);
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
  $('#tabs [data-tab=lot] i').classList.toggle('show', S.films.some(f => f.stage === 'ready' || f.event != null) || S.offers.length > 0);
  const next = $('#main').cloneNode(false);
  next.innerHTML = VIEWS[tab]();
  morph($('#main'), next);
}

/* ---------- dialogs ---------- */
const dlg = $('#dlg');
function show(html) { dlg.innerHTML = html; if (!dlg.open) dlg.showModal(); }
const toasts = [];
let toastTimer = 0;
function toast(t) {   // one after the other, so none gets lost
  if (toasts.length < 6 && toasts[toasts.length - 1] !== t) toasts.push(t);
  if (!toastTimer) nextToast();
}
function nextToast() {
  const t = toasts.shift(), el = $('#toast');
  el.classList.toggle('show', !!t);
  if (!t) { toastTimer = 0; return; }
  el.textContent = t;
  toastTimer = setTimeout(nextToast, toasts.length ? 1700 : 2800);
}
function medals() {
  const got = E.checkAchievements(S);
  if (got.length > 2) toast(`🏅 ${got.length} achievements unlocked`);
  else got.forEach(a => toast(`🏅 ${a[1]}: ${a[2]}`));
}
const actions = list => `<div class="actions">${list.map(([act, label, side, on = true, cls = '']) => btn(act, `<span>${label}</span><span>${side || ''}</span>`, on, cls)).join('')}</div>`;

function eventDialog(f) {
  const e = EVENTS[f.event];
  const opt = key => {
    const c = e[key], price = Math.round(E.market(S) * (c.cost || 0));
    const side = [price && money(price), c.q && `${c.q > 0 ? '+' : ''}${c.q} rating`, c.weeks && `+${c.weeks} wk`, c.hype && 'more buzz', c.mood && `${c.mood > 0 ? '+' : ''}${c.mood} mood`].filter(Boolean).join(' · ');
    return [`choose:${f.id}:${key}`, c.label, side || 'no change', S.cash >= price, key === 'b' ? 'ghost' : ''];
  };
  show(`<h2>On the set of ${esc(f.title)}</h2><p>${e.text}</p>${actions([opt('a'), opt('b')])}`);
}
function premiereDialog(f) {
  const now = E.season(S), g = GENRES[f.genre], who = E.starsOf(S, f);
  show(`<h2>Release ${esc(f.title)}</h2><p class="sub">It is ${SEASONS[now]}. ${g.name} does best in ${SEASONS[g.season]}${now === g.season ? ' — perfect timing.' : '.'}</p>
    <p>Rating <b>${Math.round(Math.max(5, Math.min(100, f.q)))}</b> · star power <span class="gold">${stars(E.fame01(who.cast, who.cameo) * 100)}</span> ${tune(f)}${E.crowd(S, f) < 1 ? `<br><span class="sub">Your other films in cinemas take ${Math.round((1 - E.crowd(S, f)) * 100)}% of the audience.</span>` : ''}</p>
    ${actions([...MARKETING.map((m, i) => [`release:${f.id}:${i}`, `${m.name}<small>${m.note}</small>`, m.cost ? money(E.marketingCost(S, i)) : 'free', S.cash >= E.marketingCost(S, i)]), ['close', 'Hold it for now', '', true, 'ghost']])}`);
}
function offerDialog(o) {
  const t = person(o.id);
  if (!t) return nextDialog();
  show(`<h2>${esc(o.by)} is calling</h2><p>${esc(t.name)}'s contract has run out, and ${esc(o.by)} has made an offer. Match it to keep them, or they leave in ${Math.max(0, o.until - S.week)} weeks.</p>
    ${actions([[`resign:${o.id}`, 'Re-sign for 5 films', money(o.price), S.cash >= o.price], [`letgo:${o.id}`, 'Let them go', '', true, 'ghost']])}`);
}
const HELP = `<h2>Silver Screen Studio</h2><p>You run a tiny film studio in 1920.</p>
  <p><b>1.</b> Under <b>New film</b>, pick a script, a director, a cast, a format and a budget.<br><b>2.</b> Press ▶ and shoot it. If the early footage looks good, cut a teaser halfway through.<br><b>3.</b> Release it with some marketing, in the right season, then send a famous cast on a press tour.<br><b>4.</b> Match the plan to the people: big budgets and media blitzes only pay off with big stars, auteur films with great directors.<br><b>5.</b> Look after your talent: sign them, watch their mood and energy, and re-sign stars before rivals poach them.<br><b>6.</b> Earn Hits and Blockbusters, win awards, and spend the takings on your lot to move through eight eras of cinema.</p>
  <div class="actions"><button data-act="close">Action!</button></div>`;

function nextDialog() {
  if (dlg.open || !queue.length) return;
  const n = queue.shift();
  if (n.type === 'event') { const f = S.films.find(x => x.id === n.id); f && f.event != null ? eventDialog(f) : nextDialog(); }
  else if (n.type === 'ready') { const f = S.films.find(x => x.id === n.id); f && f.stage === 'ready' ? premiereDialog(f) : nextDialog(); }
  else if (n.type === 'lost') show(`<h2>👋 ${esc(n.name)} has left</h2><p>They signed with ${esc(n.by)}. Re-sign your stars before a rival's offer runs out.</p>${actions([['close', 'Onwards']])}`);
  else if (n.type === 'offer') { const o = S.offers.find(x => x.id === n.id); o ? offerDialog(o) : nextDialog(); }
  else if (n.type === 'closed') {
    const f = n.film;
    show(`<h2>${esc(f.title)} has closed</h2><p><span class="gold">${stars(f.q)}</span> critics gave it ${f.q}/100.</p>${f.cert ? `<p><b>${cert(f.cert)}!</b></p>` : ''}<p>Ticket sales ${money(f.gross)}<br><b class="${f.profit >= 0 ? 'good' : 'bad'}">${f.profit >= 0 ? 'Profit ' : 'Loss '}${money(f.profit)}</b> · fame ${n.fame >= 0 ? '+' : ''}${n.fame}</p>${!f.re && f.profit > 0 && f.q >= 60 ? '<p class="sub">A sequel script has landed on your desk.</p>' : ''}${actions([['close', 'Onwards']])}`);
  } else if (n.type === 'awards') {
    if (n.won.length) M.chime();
    show(`<h2>🏆 Golden Reel Awards ${n.year}</h2><p>Your entry: <b>${esc(n.film.title)}</b> (${n.film.q}/100)</p>${n.won.length ? `<p class="good">You won ${n.won.join(', ')}!</p>${n.newcomer ? `<p class="sub">Best New Talent was for ${esc(n.newcomer)}.</p>` : ''}<p>Prize money ${money(n.prize)} · fame +${n.won.length * 8}</p>` : '<p class="sub">Not this year. The statues went elsewhere.</p>'}${actions([['close', 'Onwards']])}`);
  } else nextDialog();
}

function handle(notes) {
  for (const n of notes) {
    if (n.type === 'trend') toast(`Audiences now want ${GENRES[S.trend.hot].name}`);
    else queue.push(n);
  }
  medals();
}

// Run the weeks up to the next season at once. Anything that needs an answer stops the clock first;
// once every question is answered, the skip carries on by itself.
const STOPS = ['event', 'ready', 'offer'];
function skipSeason() {
  speed = 0;
  skipTo = S.week - S.week % 13 + 13;
  runSkip();
}
function runSkip() {
  while (skipTo != null && S.week < skipTo) {
    const notes = E.tick(S);
    handle(notes);
    if (notes.some(n => STOPS.includes(n.type))) break;
  }
  if (skipTo != null && S.week >= skipTo) {
    skipTo = null;
    const now = E.season(S), waiting = S.films.filter(f => f.stage === 'ready' && GENRES[f.genre].season === now);
    toast(waiting.length ? `${SEASONS[now]} is here: a good time for ${waiting.map(f => f.title).join(', ')}` : `${SEASONS[now]} is here`);
  }
  save(); draw(); nextDialog();
}
// after a dialog closes: go on skipping, unless a problem on set was left open
function resumeSkip() {
  if (skipTo == null || dlg.open || queue.length) return;
  if (S.films.some(f => f.event != null)) { skipTo = null; toast('Stopped: a problem on set is waiting'); draw(); return; }
  runSkip();
}

function act(str) {
  const [a, x, y] = str.split(':');
  const id = +x;
  if (a === 'tab') { tab = x; scrollTo(0, 0); }
  else if (a === 'script') {
    draft.script = S.held = id; picking = null;
    const x = S.scripts.find(v => v.id === id), d = person(draft.director);
    if (x && (!d || d.busy)) { const b = bestDirector(x.genre); if (b) draft.director = b.id; }
  }
  else if (a === 'dir') { draft.director = id; picking = null; }
  else if (a === 'pick') picking = x || null;
  else if (a === 'again') sameAgain();
  else if (a === 'play') { const f = S.films.find(v => v.id === id) || S.library.find(v => v.id === id); if (f) { if (M.muted) toast('Sound is off. Tap 🔇 to hear it'); else M.play(f.base, f.genre); } return; }
  else if (a === 'cut') draft.dir = id;
  else if (a === 'cast') { draft.cast = draft.cast.includes(id) ? draft.cast.filter(c => c !== id) : [...draft.cast, id].slice(-3); picking = 'cast'; }
  else if (a === 'cameo') draft.cameo = draft.cameo === id ? null : id;
  else if (a === 'format') draft.format = id;
  else if (a === 'budget') draft.budget = id;
  else if (a === 'greenlight') {
    if (E.greenlight(S, draft.script, draft.director, draft.cast, draft.budget, { format: draft.format, dir: draft.dir, cameoId: draft.cameo })) {
      draft = { script: null, director: null, cast: [], cameo: null, format: draft.format, dir: draft.dir, budget: draft.budget }; picking = null; tab = 'lot'; speed = speed || 1; scrollTo(0, 0); toast('Cameras rolling!');
    }
  }
  else if (a === 'refresh') E.refreshScripts(S);
  else if (a === 'event') { const f = S.films.find(v => v.id === id); if (f) eventDialog(f); }
  else if (a === 'choose') { if (E.choose(S, id, y)) dlg.close(); }
  else if (a === 'teaser') { if (E.teaser(S, id)) toast('Teaser trailer is out'); }
  else if (a === 'press') { if (E.pressTour(S, id)) toast('The cast hit the road'); }
  else if (a === 'premiere') { const f = S.films.find(v => v.id === id); if (f) premiereDialog(f); }
  else if (a === 'release') { if (E.release(S, id, +y)) { const f = S.films.find(v => v.id === id); M.play(f.base, f.genre); dlg.close(); if (skipTo == null) speed = speed || 1; } }
  else if (a === 'close') dlg.close();
  else if (a === 'sign') E.sign(S, id);
  else if (a === 'resign') { if (E.resign(S, id)) dlg.close(); }
  else if (a === 'letgo') { E.letGo(S, id); dlg.close(); }
  else if (a === 'restore') { if (E.restore(S, id)) { tab = 'lot'; scrollTo(0, 0); toast('Restored print ready. Release it from the Studio tab'); } }
  else if (a === 'scout') E.scout(S, x);
  else if (a === 'build') E.build(S, x);
  else if (a === 'job') { if (E.takeJob(S)) speed = speed || 1; }
  else if (a === 'advance') { if (E.advance(S)) { M.chime(); show(`<h2>${ERAS[S.era].icon} The ${ERAS[S.era].name} era</h2><p>Audiences are bigger, budgets are bigger, and new genres have arrived: ${Object.values(GENRES).filter(g => g.era === S.era).map(g => g.icon + ' ' + g.name).join(', ') || 'none this time'}.</p><p class="sub">The year is ${E.year(S)}.</p>${actions([['close', 'Onwards']])}`); } }
  else if (a === 'sell') show(`<h2>Sell the studio?</h2><p>You start again in 1920 with +${E.legacyGain(S)} legacy. Films, cash and facilities are gone; achievements stay.</p>${actions([['sellyes', 'Sell it'], ['close', 'Keep it', '', true, 'ghost']])}`);
  else if (a === 'sellyes') { S = E.sell(S); queue = []; skipTo = null; draft = { script: null, director: null, cast: [], cameo: null, format: 1, dir: 1, budget: 1 }; picking = null; speed = 0; tab = 'lot'; dlg.close(); }
  else if (a === 'reset') show(`<h2>Start over?</h2><p>This deletes your studio for good.</p>${actions([['resetyes', 'Delete and restart'], ['close', 'Cancel', '', true, 'ghost']])}`);
  else if (a === 'resetyes') { S = E.newState(); queue = []; skipTo = null; draft = { script: null, director: null, cast: [], cameo: null, format: 1, dir: 1, budget: 1 }; picking = null; speed = 0; tab = 'lot'; dlg.close(); }
  else if (a === 'help') show(HELP);
  medals();
  save(); draw(); nextDialog();
}

document.addEventListener('click', e => {
  const t = e.target.closest('button');
  if (!t || t.disabled) return;
  if (t.id === 'skip') skipSeason();
  else if (t.id === 'mute') { $('#mute').textContent = M.toggle() ? '🔇' : '🔊'; if (!M.muted) M.chime(); }
  else if (t.dataset.tab) { tab = t.dataset.tab; draw(); }
  else if (t.dataset.speed != null) { skipTo = null; speed = +t.dataset.speed; draw(); }
  else if (t.dataset.act) act(t.dataset.act);
});
dlg.addEventListener('close', () => setTimeout(() => { draw(); nextDialog(); resumeSkip(); }, 0));

let acc = 0;
setInterval(() => {
  if (!speed || dlg.open || document.hidden) return;
  acc += speed;
  if (acc < 6) return;
  acc = 0;
  handle(E.tick(S)); save(); draw(); nextDialog();
}, 220);

$('#mute').textContent = M.muted ? '🔇' : '🔊';
draw();
if (fresh) show(HELP);
window.studio = { get state() { return S; }, draw, act, step: n => { for (let i = 0; i < n; i++) handle(E.tick(S)); save(); draw(); nextDialog(); } };
})();
