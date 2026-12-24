(function () {
'use strict';
const ACC = { // label, colour, text colour
  citrus:['Citrus','#FFCF33'], aquatic:['Aquatic','#2D6BFF','#fff'], green:['Green','#5BE3A8'], aromatic:['Aromatic','#A9C7A0'],
  fruity:['Fruity','#FF8A3D'], floral:['Floral','#FF9BC2'], spicy:['Spicy','#FF4A3D','#fff'], sweet:['Sweet','#C9833B'],
  woody:['Woody','#8A5A36','#fff'], amber:['Amber & musk','#F2B66D'], smoky:['Smoke & tobacco','#6E6A75','#fff'],
  leather:['Leather','#5A2E2A','#fff'], oud:['Oud','#3B2355','#fff'] };
const SEASONS = { spring:'Spring', summer:'Summer', autumn:'Autumn', winter:'Winter' };
const OCC = { daily:'Everyday', office:'Office', date:'Date', night:'Night out', sport:'Sport' };
const MOODS = { fresh:['Fresh',['citrus','aquatic','green','aromatic']], sweet:['Sweet',['sweet','fruity','amber']],
  floral:['Floral',['floral']], woody:['Woods & spice',['woody','spicy','aromatic']], dark:['Dark',['oud','smoky','leather','amber']] };
const POWER = { quiet:['Close to skin',[1,2]], medium:['Noticeable',[3]], loud:['Fills the room',[4,5]] };
const SEASON_W = {
  spring:{floral:1,green:1,citrus:.8,fruity:.8,aromatic:.8,aquatic:.5,woody:.3},
  summer:{citrus:1,aquatic:1,green:.9,fruity:.6,aromatic:.6,floral:.4},
  autumn:{woody:1,spicy:.9,leather:.8,smoky:.8,amber:.6,sweet:.4,aromatic:.5},
  winter:{sweet:1,amber:.8,oud:1,leather:.9,smoky:1,spicy:.9,woody:.5} };
const OCC_W = { // accords that suit it, ideal projection
  daily:[{citrus:1,aromatic:1,woody:.8,fruity:.8,aquatic:.9,floral:.6,green:.8,amber:.4},3],
  office:[{citrus:1,aromatic:1,woody:.8,floral:.8,aquatic:.8,green:.7,amber:.3,fruity:.4},2],
  date:[{sweet:1,amber:.9,spicy:.8,leather:.6,floral:.6,woody:.5,oud:.5,fruity:.3},3.5],
  night:[{sweet:1,oud:.8,smoky:.8,leather:.7,spicy:.7,amber:.8,fruity:.5},4.5],
  sport:[{citrus:1,aquatic:1,green:1,aromatic:.6},2] };

const $ = (s, el) => (el || document).querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fold = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const slug = s => fold(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
const clamp = x => Math.max(0, Math.min(1, x));

/* ---------- model ---------- */
const df = {};
window.PERFUMES.forEach(r => r[2].split(',').forEach(n => df[n] = (df[n] || 0) + 1));

const DB = window.PERFUMES.map(([name, brand, ns, power, tags, blurb]) => {
  const notes = ns.split(','), t = tags.split(','), mix = {}, vec = {};
  notes.forEach((n, i) => {
    const w = 1 / (1 + i * .3), a = window.NOTE_ACCORD[n];
    mix[a] = (mix[a] || 0) + w;
    vec[n] = w * Math.log(1 + window.PERFUMES.length / df[n]);
  });
  const total = Object.values(mix).reduce((a, b) => a + b, 0);
  for (const k in mix) mix[k] /= total;
  const p = { name, brand, notes, power, blurb, mix, vec, id: slug(name), season: {}, occ: {},
    hay: fold([name, brand, ns, blurb, Object.keys(mix).join(' ')].join(' ')) };
  const dot = w => Object.keys(mix).reduce((s, k) => s + mix[k] * (w[k] || 0), 0);
  for (const s in SEASONS) p.season[s] = clamp(.55 * (t.includes(s) ? 1 : 0) + .6 * dot(SEASON_W[s]));
  for (const o in OCC) {
    const [w, ideal] = OCC_W[o];
    const tag = o === 'night' ? t.includes('club') || t.includes('party') : o === 'sport' ? t.includes('sport') || t.includes('gym') : t.includes(o);
    p.occ[o] = clamp(.4 * (tag ? 1 : 0) + .65 * dot(w) + .15 - .1 * Math.abs(power - ideal));
  }
  return p;
});
const BY = new Map(DB.map(p => [p.name, p])), BYID = new Map(DB.map(p => [p.id, p]));
const BRANDS = [...new Set(DB.map(p => p.brand))].sort((a, b) => a.localeCompare(b));

function cosine(a, b) {
  let d = 0, x = 0, y = 0;
  for (const k in a) { x += a[k] * a[k]; if (b[k]) d += a[k] * b[k]; }
  for (const k in b) y += b[k] * b[k];
  return d / Math.sqrt(x * y);
}
const similar = (a, b) => .55 * cosine(a.mix, b.mix) + .45 * cosine(a.vec, b.vec);
const shared = (a, b) => a.notes.filter(n => b.notes.includes(n));
const top = p => Object.entries(p.mix).sort((a, b) => b[1] - a[1]);

/* ---------- storage ---------- */
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { toast('Could not save in this browser'); } }
};
let shelf = store.get('scentAlgoShelf');
if (!shelf) { // carry over favourites from the previous version
  const old = store.get('scentAlgoFavorites') || [];
  shelf = { own: [], want: old.map(f => f.name).filter(n => BY.has(n)) };
}
shelf.own = shelf.own.filter(n => BY.has(n)); shelf.want = shelf.want.filter(n => BY.has(n));

/* ---------- state ---------- */
const find = { season: currentSeason(), occ: 'daily', mood: '', power: '', avoid: [] };
let likes = [], likeOtherHouse = false, shown = 12, tab = 'find', picked = '';
const browse = { q: '', accord: '', brand: '', season: '', sort: 'brand' };
function currentSeason() { const m = new Date().getMonth(); return m < 2 || m === 11 ? 'winter' : m < 5 ? 'spring' : m < 8 ? 'summer' : 'autumn'; }

/* ---------- pieces ---------- */
const style = a => `--c:${ACC[a][1]};--on:${ACC[a][2] || '#141414'}`;
const mixBar = p => `<div class="mix" role="img" aria-label="${top(p).map(([a, v]) => ACC[a][0] + ' ' + Math.round(v * 100) + '%').join(', ')}">${top(p).map(([a, v]) => `<i style="${style(a)};width:${v * 100}%" title="${ACC[a][0]} ${Math.round(v * 100)}%"></i>`).join('')}</div>`;
const shelfBtns = p => ['own', 'want'].map(k => {
  const on = shelf[k].includes(p.name);
  return `<button class="btn ${k} ${on ? 'on' : ''}" data-shelf="${k}" data-id="${p.id}" aria-pressed="${on}">${k === 'own' ? (on ? 'Owned' : 'I own it') : (on ? 'Wanted' : 'Want')}</button>`;
}).join('');

function card(p, badge, why) {
  const a = top(p)[0][0];
  return `<article class="card" style="${style(a)}">
    <div class="top"><span>${ACC[a][0]}</span><span>${badge || ''}</span></div>
    <div class="body">
      <div><div class="brand">${esc(p.brand)}</div><h3><button data-open="${p.id}">${esc(p.name)}</button></h3></div>
      ${mixBar(p)}
      <div class="small">${p.notes.slice(0, 4).map(esc).join(' · ')}</div>
      ${why ? `<div class="why">${esc(why)}</div>` : ''}
      <div class="acts">${shelfBtns(p)}</div>
    </div></article>`;
}
const grid = items => items.length ? `<div class="grid">${items.join('')}</div>` : '';
const moreBtn = n => n > shown ? `<button class="btn more" data-more>Show more (${n - shown} left)</button>` : '';
const chips = (group, opts, value) => `<div class="chips">${Object.entries(opts).map(([k, v]) => `<button class="chip ${value === k ? 'on' : ''}" data-set="${group}" data-v="${k}" aria-pressed="${value === k}">${Array.isArray(v) ? v[0] : v}</button>`).join('')}</div>`;

/* ---------- find ---------- */
function score(p) {
  const parts = [];
  if (find.season) parts.push([.35, p.season[find.season]]);
  if (find.occ) parts.push([.35, p.occ[find.occ]]);
  if (find.mood) parts.push([.45, clamp(MOODS[find.mood][1].reduce((s, a) => s + (p.mix[a] || 0), 0) / .65)]);
  if (find.power) parts.push([.2, clamp(1 - .5 * Math.min(...POWER[find.power][1].map(v => Math.abs(v - p.power))))]);
  if (!parts.length) return 0;
  return parts.reduce((s, [w, v]) => s + w * v, 0) / parts.reduce((s, [w]) => s + w, 0);
}
function reason(p) {
  const r = [];
  if (find.season && p.season[find.season] > .75) r.push('made for ' + find.season);
  if (find.occ && p.occ[find.occ] > .7) r.push('suits ' + OCC[find.occ].toLowerCase());
  if (find.mood) { const hit = p.notes.filter(n => MOODS[find.mood][1].includes(window.NOTE_ACCORD[n])).slice(0, 2); if (hit.length) r.push(MOODS[find.mood][0].toLowerCase() + ' from ' + hit.join(' and ')); }
  if (find.power && POWER[find.power][1].includes(p.power)) r.push(POWER[find.power][0].toLowerCase());
  const s = r.join(', ');
  return s ? s[0].toUpperCase() + s.slice(1) + '.' : p.blurb;
}
function viewFind() {
  const list = DB.filter(p => !find.avoid.some(a => (p.mix[a] || 0) > .15))
    .map(p => [score(p), p]).sort((a, b) => b[0] - a[0]);
  const any = find.season || find.occ || find.mood || find.power;
  return `<div class="panel">
    <div class="q"><span>SEASON</span>${chips('season', SEASONS, find.season)}</div>
    <div class="q"><span>OCCASION</span>${chips('occ', OCC, find.occ)}</div>
    <div class="q"><span>MOOD</span>${chips('mood', MOODS, find.mood)}</div>
    <div class="q"><span>STRENGTH</span>${chips('power', POWER, find.power)}</div>
    <div class="q"><span>NEVER</span><div class="chips">${['sweet','oud','smoky','leather','floral','aquatic','spicy','fruity'].map(a => `<button class="chip no ${find.avoid.includes(a) ? 'on' : ''}" data-avoid="${a}" aria-pressed="${find.avoid.includes(a)}">${ACC[a][0]}</button>`).join('')}</div></div>
  </div>
  <h2>${any ? 'Wear these' : 'Pick something above'}</h2>
  <div class="row" style="margin-bottom:20px"><button class="btn" data-copy="find">Copy link to this search</button></div>
  ${any ? grid(list.slice(0, shown).map(([s, p], i) => card(p, Math.round(s * 100) + '% fit', i < 6 || s > .7 ? reason(p) : p.blurb))) + moreBtn(list.length) : ''}
  ${any && !list.length ? '<div class="empty">Everything is excluded. Remove one of the NEVER filters.</div>' : ''}`;
}

/* ---------- pickers ---------- */
function picker(id, placeholder) {
  return `<input class="field" id="${id}" data-picker type="search" placeholder="${placeholder}" autocomplete="off" aria-label="${placeholder}"><div class="hits" id="${id}-hits"></div>`;
}
function hits(q, exclude) {
  const words = fold(q).split(/\s+/).filter(Boolean);
  if (!words.length) return '';
  const found = DB.filter(p => !exclude.includes(p.name) && words.every(w => fold(p.name + ' ' + p.brand).includes(w))).slice(0, 8);
  return found.map(p => `<button data-pick="${p.id}">${esc(p.name)} <span class="small">· ${esc(p.brand)}</span></button>`).join('') || '<button disabled>Not in the collection yet</button>';
}

/* ---------- more like this ---------- */
function viewLike() {
  const base = likes.map(n => BY.get(n));
  const houses = base.map(p => p.brand);
  const list = base.length ? DB.filter(p => !likes.includes(p.name) && !shelf.own.includes(p.name) && !(likeOtherHouse && houses.includes(p.brand)))
    .map(p => { const s = base.map(b => similar(b, p)); const best = Math.max(...s); return [.5 * avg(s) + .5 * best, p, base[s.indexOf(best)]]; })
    .sort((a, b) => b[0] - a[0]) : [];
  return `<div class="panel">
    ${picker('like-q', 'Type a bottle you love (up to 5)')}
    <div class="picked">${base.map(p => `<button class="chip on" data-unlike="${p.id}" aria-label="Remove ${esc(p.name)}">${esc(p.name)} ✕</button>`).join('')}</div>
    <div class="row" style="margin-top:14px">
      ${shelf.own.length ? '<button class="btn" data-fromshelf>Use my shelf</button>' : ''}
      <label class="small"><input type="checkbox" id="other" ${likeOtherHouse ? 'checked' : ''}> Only other brands</label>
    </div>
  </div>
  ${base.length ? '<h2>Try next</h2>' + grid(list.slice(0, shown).map(([s, p, from]) => {
      const n = shared(from, p).slice(0, 3);
      return card(p, Math.round(s * 100) + '% close', n.length ? `Shares ${n.join(', ')} with ${from.name}.` : `Same character as ${from.name}, built from different notes.`);
    })) + moreBtn(list.length) : '<h2>Or start from one of these</h2><div class="chips">' + ['Creed Aventus','Sauvage EDT','Bleu de Chanel EDP','Baccarat Rouge 540 EDP','Tobacco Vanille','Terre d\'Hermès EDT','Layton','Oud Wood'].filter(n => BY.has(n)).map(n => `<button class="chip" data-pick="${BY.get(n).id}">${esc(n)}</button>`).join('') + '</div>'}`;
}

/* ---------- shelf ---------- */
const fit = (p, s, o) => (p.season[s] + p.occ[o]) / 2;
function viewShelf() {
  const own = shelf.own.map(n => BY.get(n)), want = shelf.want.map(n => BY.get(n));
  let html = `<div class="panel">${picker('shelf-q', 'Add a bottle you own')}</div>`;
  if (!own.length) html += '<h2>Your shelf is empty</h2><div class="empty">Add the bottles you own. You will see which season and occasion you are covered for, and which one bottle would fill the biggest gap.</div>';
  else {
    const best = {};
    for (const s in SEASONS) for (const o in OCC) best[s + o] = own.map(p => [fit(p, s, o), p]).sort((a, b) => b[0] - a[0])[0];
    const colour = v => v >= .68 ? '#5BE3A8' : v >= .52 ? '#FFCF33' : '#FF9A90';
    html += `<h2>Coverage</h2><div class="scroll"><table><tr><th></th>${Object.values(OCC).map(v => `<th>${v}</th>`).join('')}</tr>
      ${Object.entries(SEASONS).map(([s, sn]) => `<tr><th>${sn}</th>${Object.keys(OCC).map(o => { const [v, p] = best[s + o]; return `<td><button style="--c:${colour(v)}" data-open="${p.id}">${v >= .52 ? esc(p.name) : 'Gap'}</button></td>`; }).join('')}</tr>`).join('')}</table></div>
      <div class="key"><span><i style="--c:#5BE3A8"></i>Covered</span><span><i style="--c:#FFCF33"></i>Passable</span><span><i style="--c:#FF9A90"></i>Gap</span></div>`;
    const next = DB.filter(p => !shelf.own.includes(p.name)).map(p => {
      let gain = 0; const fills = [];
      for (const s in SEASONS) for (const o in OCC) { const d = fit(p, s, o) - best[s + o][0]; if (d > 0) { gain += d; fills.push([d, SEASONS[s].toLowerCase() + ' ' + OCC[o].toLowerCase()]); } }
      const close = Math.max(...own.map(b => similar(b, p)));
      const wanted = shelf.want.includes(p.name);
      return { p, gain: gain * (1.3 - close) * (wanted ? 1.15 : 1), fills: fills.sort((a, b) => b[0] - a[0]).slice(0, 3).map(f => f[1]) };
    }).filter(x => x.fills.length).sort((a, b) => b.gain - a.gain).slice(0, 3);
    if (next.length) html += '<h2>Buy next</h2>' + grid(next.map((x, i) => card(x.p, '#' + (i + 1), 'Improves ' + x.fills.join(', ') + '.')));
    let twin = null;
    own.forEach((a, i) => own.slice(i + 1).forEach(b => { const s = similar(a, b); if (s > .7 && (!twin || s > twin[0])) twin = [s, a, b]; }));
    if (twin) html += `<p class="why" style="margin-top:24px">${esc(twin[1].name)} and ${esc(twin[2].name)} are ${Math.round(twin[0] * 100)}% alike, so they cover much the same ground.</p>`;
    html += `<h2>Owned (${own.length})</h2>` + grid(own.map(p => card(p)));
  }
  if (want.length) html += `<h2>Wanted (${want.length})</h2>` + grid(want.map(p => card(p)));
  return html;
}

/* ---------- browse ---------- */
function browseList() {
  const words = fold(browse.q).split(/\s+/).filter(Boolean);
  const list = DB.filter(p => words.every(w => p.hay.includes(w)) && (!browse.brand || p.brand === browse.brand) &&
    (!browse.accord || (p.mix[browse.accord] || 0) > .15) && (!browse.season || p.season[browse.season] >= .65));
  const by = { brand: (a, b) => a.brand.localeCompare(b.brand) || a.name.localeCompare(b.name), name: (a, b) => a.name.localeCompare(b.name),
    loud: (a, b) => b.power - a.power, quiet: (a, b) => a.power - b.power };
  return list.sort(by[browse.sort]);
}
function browseResults() {
  const list = browseList();
  return `<p class="small" style="margin:18px 0">${list.length} fragrances</p>` + (grid(list.slice(0, shown).map(p => card(p))) || '<div class="empty">Nothing matches. Try one note, like “vetiver”.</div>') + moreBtn(list.length);
}
function viewBrowse() {
  const sel = (k, label, opts) => `<select class="field" data-browse="${k}" aria-label="${label}">${opts.map(([v, t]) => `<option value="${esc(v)}" ${browse[k] === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
  return `<div class="row">
    <input class="field" id="q" type="search" placeholder="Name, brand or note" aria-label="Search" value="${esc(browse.q)}">
    ${sel('accord', 'Accord', [['', 'Any accord'], ...Object.entries(ACC).map(([k, v]) => [k, v[0]])])}
    ${sel('season', 'Season', [['', 'Any season'], ...Object.entries(SEASONS)])}
    ${sel('brand', 'Brand', [['', 'Any brand'], ...BRANDS.map(b => [b, b])])}
    ${sel('sort', 'Sort', [['brand', 'By brand'], ['name', 'By name'], ['loud', 'Strongest first'], ['quiet', 'Lightest first']])}
  </div><div id="results">${browseResults()}</div>`;
}

/* ---------- detail and compare ---------- */
const dlg = $('#dlg');
const meters = (labels, vals) => Object.entries(labels).map(([k, v]) => `<div class="meter"><span>${v}</span><b style="--v:${Math.round(vals[k] * 100)}%" role="img" aria-label="${Math.round(vals[k] * 100)}%"></b></div>`).join('');
const dTop = t => `<div class="d-top"><span>${t}</span><button class="btn" data-close>Close</button></div>`;
const legend = p => `<div class="legend">${top(p).map(([a, v]) => `<span><i style="${style(a)}"></i>${ACC[a][0]} ${Math.round(v * 100)}%</span>`).join('')}</div>`;

function openDetail(id) {
  const p = BYID.get(id); if (!p) return;
  picked = id;
  const sim = DB.filter(x => x !== p).map(x => [similar(p, x), x]).sort((a, b) => b[0] - a[0]).slice(0, 5);
  dlg.innerHTML = dTop('BOTTLE') + `<div class="d-body">
    <div><div class="brand">${esc(p.brand)}</div><h2>${esc(p.name)}</h2><p>${esc(p.blurb)}</p></div>
    <div>${mixBar(p)}${legend(p)}</div>
    <div><h4>NOTES, STRONGEST FIRST</h4><div class="chips">${p.notes.map(n => `<button class="chip" data-note="${esc(n)}">${esc(n)}</button>`).join('')}</div></div>
    <div class="two"><div><h4>SEASON</h4>${meters(SEASONS, p.season)}</div><div><h4>OCCASION</h4>${meters(OCC, p.occ)}</div></div>
    <div class="small"><b>Projection:</b> ${'■'.repeat(p.power)}${'□'.repeat(5 - p.power)}</div>
    <div class="acts">${shelfBtns(p)}<button class="btn primary" data-likethis="${p.id}">More like this</button><button class="btn" data-copy="p">Copy link</button></div>
    <div><h4>CLOSEST IN THE COLLECTION</h4>${sim.map(([s, x]) => `<div class="sim"><button data-open="${x.id}"><b>${esc(x.name)}</b><br><span class="small">${esc(x.brand)} · ${Math.round(s * 100)}% close</span></button><button class="btn" data-compare="${x.id}">Compare</button></div>`).join('')}</div>
  </div>`;
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
}
function openCompare(a, b) {
  const col = (p, other) => `<div><div class="brand">${esc(p.brand)}</div><h3><button class="btn" data-open="${p.id}">${esc(p.name)}</button></h3>
    <div style="margin:12px 0">${mixBar(p)}${legend(p)}</div>
    <div class="chips" style="margin-bottom:14px">${p.notes.map(n => `<span class="chip ${other.notes.includes(n) ? 'shared' : ''}">${esc(n)}</span>`).join('')}</div>
    <h4>SEASON</h4>${meters(SEASONS, p.season)}<h4 style="margin-top:12px">OCCASION</h4>${meters(OCC, p.occ)}
    <p class="small" style="margin:10px 0"><b>Projection:</b> ${'■'.repeat(p.power)}${'□'.repeat(5 - p.power)}</p>
    <div class="acts">${shelfBtns(p)}</div></div>`;
  picked = a.id;
  dlg.innerHTML = dTop('COMPARE') + `<div class="d-body"><p><b>${Math.round(similar(a, b) * 100)}% close.</b> Notes in green are in both.</p><div class="two">${col(a, b)}${col(b, a)}</div></div>`;
  dlg.scrollTop = 0;
}

/* ---------- render and events ---------- */
const VIEWS = { find: viewFind, like: viewLike, shelf: viewShelf, browse: viewBrowse };
function render() {
  $('#view').innerHTML = VIEWS[tab]();
  $('#shelfN').textContent = shelf.own.length || '';
  document.querySelectorAll('#tabs a').forEach(a => a.dataset.tab === tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
}
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.className = 'show'; clearTimeout(toastT); toastT = setTimeout(() => t.className = '', 1800); }

function route() {
  const [name, arg] = location.hash.slice(1).split('/');
  if (name === 'p' && BYID.has(arg)) { render(); openDetail(arg); return; }
  tab = VIEWS[name] ? name : 'find';
  if (tab === 'find' && arg) {
    const [s, o, m, pw, av] = arg.split('.');
    Object.assign(find, { season: SEASONS[s] ? s : '', occ: OCC[o] ? o : '', mood: MOODS[m] ? m : '', power: POWER[pw] ? pw : '', avoid: (av || '').split('-').filter(a => ACC[a]) });
  }
  shown = 12;
  if (dlg.open) dlg.close();
  render();
}
function pick(p) {
  if (tab === 'shelf') { if (!shelf.own.includes(p.name)) toggle('own', p); $('#shelf-q').focus(); return; }
  if (likes.includes(p.name)) return;
  if (likes.length >= 5) return toast('Five is the limit. Remove one first.');
  likes.push(p.name); shown = 12; render();
}
function toggle(kind, p) {
  const list = shelf[kind], i = list.indexOf(p.name);
  if (i >= 0) list.splice(i, 1);
  else { list.push(p.name); if (kind === 'own') shelf.want = shelf.want.filter(n => n !== p.name); }
  store.set('scentAlgoShelf', shelf);
  toast(i >= 0 ? 'Removed' : kind === 'own' ? 'Added to your shelf' : 'Added to wanted');
  // redraw without losing the place in an open dialog
  const y = dlg.scrollTop;
  dlg.querySelectorAll(`[data-shelf][data-id="${p.id}"]`).forEach(b => { const box = document.createElement('div'); box.innerHTML = shelfBtns(p); b.replaceWith(box.querySelector(`[data-shelf="${b.dataset.shelf}"]`)); });
  dlg.scrollTop = y;
  render();
}
function copy(text) {
  (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => toast('Link copied'), () => prompt('Copy this link', text));
}

document.addEventListener('click', e => {
  if (e.target === dlg) return dlg.close();
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.close !== undefined) dlg.close();
  else if (d.open) openDetail(d.open);
  else if (d.shelf) toggle(d.shelf, BYID.get(d.id));
  else if (d.set) { find[d.set] = find[d.set] === d.v ? '' : d.v; shown = 12; render(); }
  else if (d.avoid) { find.avoid = find.avoid.includes(d.avoid) ? find.avoid.filter(a => a !== d.avoid) : [...find.avoid, d.avoid]; shown = 12; render(); }
  else if (d.more !== undefined) { shown += 12; if (tab === 'browse') $('#results').innerHTML = browseResults(); else render(); }
  else if (d.pick) pick(BYID.get(d.pick));
  else if (d.unlike) { likes = likes.filter(n => n !== BYID.get(d.unlike).name); render(); }
  else if (d.fromshelf !== undefined) { likes = shelf.own.slice(-5); render(); }
  else if (d.likethis) { likes = [BYID.get(d.likethis).name]; shown = 12; dlg.close(); tab = 'like'; history.replaceState(null, '', '#like'); render(); scrollTo(0, 0); }
  else if (d.note) { Object.assign(browse, { q: d.note, accord: '', brand: '', season: '' }); shown = 12; dlg.close(); tab = 'browse'; history.replaceState(null, '', '#browse'); render(); scrollTo(0, 0); }
  else if (d.compare) openCompare(BYID.get(picked), BYID.get(d.compare));
  else if (d.copy) copy(location.href.split('#')[0] + (d.copy === 'p' ? '#p/' + picked : `#find/${find.season}.${find.occ}.${find.mood}.${find.power}.${find.avoid.join('-')}`));
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.picker !== undefined) $('#' + t.id + '-hits').innerHTML = hits(t.value, tab === 'like' ? likes : shelf.own);
  else if (t.id === 'q') { browse.q = t.value; shown = 12; $('#results').innerHTML = browseResults(); }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.browse) { browse[t.dataset.browse] = t.value; shown = 12; $('#results').innerHTML = browseResults(); }
  else if (t.id === 'other') { likeOtherHouse = t.checked; render(); }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.dataset.picker !== undefined) { const f = $('#' + e.target.id + '-hits button[data-pick]'); if (f) f.click(); }
});
addEventListener('hashchange', route);
$('#count').textContent = `${DB.length} bottles · ${BRANDS.length} brands`;
route();
})();
