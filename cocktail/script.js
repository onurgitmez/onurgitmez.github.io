(function () {
'use strict';
const ING = window.ING, RECIPES = window.RECIPES;
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fold = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const slug = s => fold(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
RECIPES.forEach(r => r.id = slug(r.name));
const BY = new Map(RECIPES.map(r => [r.id, r]));

const GLASS = { // label, capacity ml, outline path, top y, bottom y, stem
  highball:['Highball',330,'M52 30 L60 250 L140 250 L148 30',30,250,false],
  rocks:['Rocks',260,'M36 110 L48 250 L152 250 L164 110',110,250,false],
  coupe:['Coupe',180,'M26 80 C30 170 170 170 174 80',80,147,true],
  martini:['Martini',200,'M20 50 L100 160 L180 50',50,160,true],
  flute:['Flute',190,'M70 30 C62 150 80 185 100 190 C120 185 138 150 130 30',30,190,true],
  wine:['Wine',420,'M54 40 C20 130 60 180 100 180 C140 180 180 130 146 40',40,180,true],
  hurricane:['Hurricane',440,'M54 30 C40 90 80 110 74 160 C68 200 60 220 74 235 L126 235 C140 220 132 200 126 160 C120 110 160 90 146 30',30,235,true],
  shot:['Shot',75,'M66 150 L76 250 L124 250 L134 150',150,250,false] };
const METHOD = { shake:['Shaken',.25], stir:['Stirred',.2], build:['Built',.12], blend:['Blended',.5], muddle:['Muddled',.15], layer:['Layered',0] };
const ICED = r => ['build','muddle'].includes(r.method) && !['flute','wine'].includes(r.glass) || r.glass === 'rocks' || r.glass === 'highball';

const unit = (id, n) => id === 'angostura' ? n + (n === 1 ? ' dash' : ' dashes') : id === 'mint' ? n + ' leaves' : n + ' ml';
const ml = (id, n) => id === 'angostura' ? n * .9 : id === 'mint' ? 0 : n;

function stats(spec, method) {
  let v = 0, alc = 0, cal = 0, sugar = 0, acid = 0;
  spec.forEach(([id, n]) => { const x = ml(id, n), i = ING[id]; v += x; alc += x * i[2] / 100; cal += x * i[3] / 100; sugar += x * i[5] / 100; acid += x * i[6] / 100; });
  const total = v * (1 + METHOD[method][1]);
  return { pour: v, total, abv: total ? alc / total * 100 : 0, cal, units: alc / 10, sugar: total ? sugar / total * 100 : 0, acid: total ? acid / total * 100 : 0 };
}
function taste(s) {
  const t = [];
  t.push(s.abv < 1 ? 'alcohol-free' : s.abv < 10 ? 'light' : s.abv < 20 ? 'medium' : 'strong');
  if (s.sugar > 10) t.push('sweet'); else if (s.sugar < 4) t.push('dry');
  if (s.acid > .8) t.push('sour');
  return t.join(', ');
}

/* ---------- glass drawing ---------- */
let clipN = 0;
function glassSVG(spec, method, glass, ice, layered) {
  const [label, cap, path, top, bottom, stem] = GLASS[glass], s = stats(spec, method), id = 'c' + (++clipN);
  const liquid = spec.map(([k, n]) => [k, ml(k, n)]).filter(x => x[1] > 0);
  const vol = s.total * (ice ? 1.35 : 1), h = bottom - top, fill = Math.min(1, vol / cap) * h * .94;
  let body = '';
  if (s.pour) {
    if (layered) { let y = bottom; liquid.forEach(([k, x]) => { const lh = fill * x / s.pour; y -= lh; body += `<rect x="0" y="${y}" width="200" height="${lh + .5}" fill="${ING[k][4]}"/>`; }); }
    else {
      const rgb = [0, 0, 0]; let w = 0;
      liquid.forEach(([k, x]) => { // dark and coloured things tint more than clear ones
        const c = parseInt(ING[k][4].slice(1), 16), ch = [c >> 16, c >> 8 & 255, c & 255];
        const wt = x * (.25 + (Math.max(...ch) - Math.min(...ch)) / 255 + (765 - ch[0] - ch[1] - ch[2]) / 765);
        ch.forEach((v, i) => rgb[i] += v * wt); w += wt; });
      body = `<rect x="0" y="${bottom - fill}" width="200" height="${fill}" fill="rgb(${rgb.map(v => Math.round(v / w)).join(',')})"/>`;
      if (spec.some(x => x[0] === 'egg_white')) body += `<rect x="0" y="${bottom - fill}" width="200" height="12" fill="#FFFBEA"/>`;
    }
    if (spec.some(x => ['soda','tonic','ginger_beer','cola','prosecco','champagne','grapefruit_soda'].includes(x[0]))) for (let i = 0; i < 9; i++) body += `<circle cx="${80 + (i * 37) % 44}" cy="${bottom - 10 - (i * 53) % Math.max(10, fill - 16)}" r="${2 + i % 3}" fill="#fff" opacity=".8"/>`;
    if (spec.some(x => x[0] === 'mint')) for (let i = 0; i < 5; i++) body += `<ellipse cx="${78 + (i * 29) % 46}" cy="${bottom - 14 - (i * 41) % Math.max(10, fill - 20)}" rx="9" ry="4.5" fill="#3FA34D" stroke="#141414" stroke-width="1.5" transform="rotate(${i * 47} ${78 + (i * 29) % 46} ${bottom - 14 - (i * 41) % Math.max(10, fill - 20)})"/>`;
  }
  if (ice) for (let i = 0; i < 4; i++) { const x = i % 2 ? 98 : 72, y = bottom - 36 - i * 27; if (y > top - 4) body += `<rect x="${x}" y="${y}" width="30" height="30" rx="4" fill="#fff" fill-opacity=".4" stroke="#141414" stroke-width="2" transform="rotate(${i % 2 ? 11 : -9} ${x + 15} ${y + 15})"/>`; }
  const foot = stem ? `<path d="M100 ${bottom} V258 M64 260 H136" fill="none" stroke="#141414" stroke-width="7"/>` : '';
  return `<svg viewBox="0 0 200 270" role="img" aria-label="${label} glass"><defs><clipPath id="${id}"><path d="${path} Z"/></clipPath></defs><path d="${path} Z" fill="#fff"/><g clip-path="url(#${id})">${body}</g>${foot}<path d="${path}" fill="none" stroke="#141414" stroke-width="6" stroke-linejoin="round"/></svg>`;
}

/* ---------- storage ---------- */
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { toast('Could not save in this browser'); } }
};
let bar = new Set(store.get('cocktailBar', []).filter(k => ING[k]));
let saved = store.get('cocktailSaved', []);
const STAND_IN = { bourbon:['rye'], rye:['bourbon'], champagne:['prosecco'], prosecco:['champagne'], tequila:[], simple:['honey','agave'] };
const have = id => bar.has(id) || (STAND_IN[id] || []).some(x => bar.has(x));
const missing = r => r.spec.map(x => x[0]).filter(id => !have(id));

/* ---------- state ---------- */
let tab = 'bar', shown = 12, servings = 1, openId = '';
const filter = { q: '', base: '', kind: '' };
let mix = { spec: [], method: 'shake', glass: 'rocks', ice: true, layered: false, name: '' };

/* ---------- cards ---------- */
function card(r) {
  const s = stats(r.spec, r.method), m = missing(r);
  const note = !bar.size ? '' : !m.length ? '<div class="why">You can make this now.</div>' : m.length <= 2 ? `<div class="why need">Need ${m.map(k => ING[k][0].toLowerCase()).join(' and ')}.</div>` : '';
  return `<article class="card" style="--c:${!m.length && bar.size ? '#5BE3A8' : '#FFCF33'};--on:#141414">
    <div class="top"><span>${METHOD[r.method][0]}</span><span>${s.abv < 1 ? '0%' : Math.round(s.abv) + '%'}</span></div>
    <div class="body"><h3><button data-open="${r.id}">${esc(r.name)}</button></h3>
    <div class="drink">${glassSVG(r.spec, r.method, r.glass, ICED(r), r.method === 'layer')}<div class="small">${r.spec.map(([k]) => ING[k][0]).join(' · ')}<br><br><b>${taste(s)}</b></div></div>
    ${note}</div></article>`;
}
const grid = list => `<div class="grid">${list.map(card).join('')}</div>`;

/* ---------- my bar ---------- */
function viewBar() {
  const groups = {};
  Object.entries(ING).forEach(([k, v]) => (groups[v[1]] = groups[v[1]] || []).push([k, v[0]]));
  let html = `<div class="panel">${Object.entries(groups).map(([g, list]) => `<div class="stock"><span>${g.toUpperCase()}</span><div class="chips">${list.map(([k, n]) => `<button class="chip ${bar.has(k) ? 'on' : ''}" data-have="${k}" aria-pressed="${bar.has(k)}">${n}</button>`).join('')}</div></div>`).join('')}
    ${bar.size ? '<button class="btn" data-clearbar>Empty the bar</button>' : ''}</div>`;
  if (!bar.size) return html + '<h2>Nothing in your bar yet</h2><div class="empty">Tap what you have above. Ice and water are assumed.</div>';
  const can = RECIPES.filter(r => !missing(r).length);
  const unlock = {};
  RECIPES.forEach(r => { const m = missing(r); if (m.length === 1) (unlock[m[0]] = unlock[m[0]] || []).push(r); });
  const next = Object.entries(unlock).sort((a, b) => b[1].length - a[1].length).slice(0, 5);
  if (next.length) html += `<h2>Buy next</h2><div class="panel">${next.map(([k, rs]) => `<div class="sim"><span><b>${ING[k][0]}</b> unlocks ${rs.length}: <span class="small">${rs.map(r => r.name).join(', ')}</span></span><button class="btn" data-have="${k}">I have it</button></div>`).join('')}</div>`;
  html += `<h2>You can make ${can.length}</h2>` + (can.length ? grid(can) + '<button class="btn primary more" data-surprise>Surprise me</button>' : '<div class="empty">Not quite yet. Check “Buy next”.</div>');
  return html;
}

/* ---------- recipes ---------- */
function recipeList() {
  const words = fold(filter.q).split(/\s+/).filter(Boolean);
  return RECIPES.filter(r => {
    const hay = fold(r.name + ' ' + r.spec.map(([k]) => ING[k][0]).join(' '));
    if (!words.every(w => hay.includes(w))) return false;
    if (filter.base && !r.spec.some(x => x[0] === filter.base)) return false;
    const s = stats(r.spec, r.method);
    return !filter.kind || (filter.kind === 'zero' ? s.abv < 1 : filter.kind === 'light' ? s.abv >= 1 && s.abv < 15 : filter.kind === 'strong' ? s.abv >= 20 : filter.kind === 'sour' ? s.acid > .8 : !missing(r).length);
  }).sort((a, b) => a.name.localeCompare(b.name));
}
function recipeResults() {
  const l = recipeList();
  return `<p class="small" style="margin:18px 0">${l.length} drinks</p>` + (l.length ? grid(l.slice(0, shown)) : '<div class="empty">Nothing matches. Try one ingredient, like “lime”.</div>') + (l.length > shown ? `<button class="btn more" data-more>Show more (${l.length - shown} left)</button>` : '');
}
function viewRecipes() {
  const sel = (k, label, opts) => `<select class="field" data-filter="${k}" aria-label="${label}">${opts.map(([v, t]) => `<option value="${v}" ${filter[k] === v ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
  let html = `<div class="row"><input class="field" id="q" type="search" placeholder="Drink or ingredient" aria-label="Search" value="${esc(filter.q)}">
    ${sel('base', 'Base spirit', [['', 'Any base'], ...Object.entries(ING).filter(e => e[1][1] === 'Spirits').map(([k, v]) => [k, v[0]])])}
    ${sel('kind', 'Style', [['', 'Any style'], ['mine', 'I can make it'], ['light', 'Light'], ['strong', 'Strong'], ['sour', 'Sour'], ['zero', 'Alcohol-free']])}</div><div id="results">${recipeResults()}</div>`;
  if (saved.length) html += `<h2>Your creations</h2><div class="panel">${saved.map((d, i) => `<div class="sim"><button data-load="${i}"><b>${esc(d.name)}</b><br><span class="small">${d.spec.map(([k]) => ING[k] ? ING[k][0] : '').join(', ')}</span></button><button class="btn" data-del="${i}">Delete</button></div>`).join('')}</div>`;
  return html;
}

/* ---------- recipe dialog ---------- */
function steps(r) {
  const sparkling = r.spec.map(x => x[0]).filter(k => ['soda','tonic','ginger_beer','cola','prosecco','champagne','grapefruit_soda'].includes(k)).map(k => ING[k][0].toLowerCase());
  const g = GLASS[r.glass][0].toLowerCase(), s = [];
  if (!ICED(r) && r.method !== 'layer') s.push(`Chill a ${g} glass.`);
  if (r.method === 'shake') { s.push(`Add everything${sparkling.length ? ' except the ' + sparkling.join(' and ') : ''} to a shaker${r.spec.some(x => x[0] === 'egg_white') ? ' and shake hard without ice first' : ''}.`, 'Fill with ice and shake hard for about 12 seconds.', `Strain into the ${g} glass${ICED(r) ? ' over fresh ice' : ''}.`); if (sparkling.length) s.push(`Top with ${sparkling.join(' and ')}.`); }
  else if (r.method === 'stir') s.push('Add everything to a mixing glass with ice.', 'Stir for about 30 seconds until very cold.', `Strain into the ${g} glass${r.glass === 'rocks' || r.glass === 'highball' ? ' over fresh ice' : ''}.`);
  else if (r.method === 'blend') s.push('Blend everything with a cup of crushed ice until smooth.', `Pour into the ${g} glass.`);
  else if (r.method === 'layer') s.push('Pour the first ingredient into the glass.', 'Float each next one by pouring it slowly over the back of a spoon.');
  else { if (r.method === 'muddle') s.push(`In the ${g} glass, gently press the ${r.spec.some(x => x[0] === 'mint') ? 'mint' : 'lime'} with the syrup.`); s.push(ICED(r) ? 'Fill the glass with ice.' : 'Pour in the chilled ingredients.'); if (ICED(r)) s.push(`Add the ${r.method === 'muddle' ? 'rest' : 'ingredients'}${sparkling.length ? ', fizz last' : ''}.`); s.push('Stir briefly.'); }
  if (r.garnish !== 'None') s.push('Garnish: ' + r.garnish.toLowerCase() + '.');
  return s;
}
const dlg = $('#dlg');
function openRecipe(id) {
  const r = BY.get(id); if (!r) return;
  openId = id;
  const s = stats(r.spec, r.method);
  dlg.innerHTML = `<div class="d-top"><span>RECIPE</span><button class="btn" data-close>Close</button></div><div class="d-body">
    <div><h2>${esc(r.name)}</h2><p class="small">${METHOD[r.method][0]} · ${GLASS[r.glass][0]} glass · ${taste(s)}</p></div>
    <div class="two"><div style="max-width:200px">${glassSVG(r.spec, r.method, r.glass, ICED(r), r.method === 'layer')}</div>
      <div class="stats"><div class="stat"><small>Strength</small>${Math.round(s.abv)}%</div><div class="stat"><small>Calories</small>${Math.round(s.cal)}</div><div class="stat"><small>UK units</small>${(s.units).toFixed(1)}</div><div class="stat"><small>In glass</small>${Math.round(s.total)} ml</div></div></div>
    <div><div class="row"><h4 style="margin:0">DRINKS</h4><button class="mini" data-serv="-1" aria-label="Fewer drinks">−</button><b>${servings}</b><button class="mini" data-serv="1" aria-label="More drinks">+</button></div>
      <table class="spec">${r.spec.map(([k, n]) => `<tr class="${bar.size && !have(k) ? 'missing' : ''}"><td>${unit(k, n * servings)}</td><td>${ING[k][0]}</td></tr>`).join('')}</table></div>
    <div><h4>METHOD</h4><ol>${steps(r).map(x => `<li>${esc(x)}</li>`).join('')}</ol></div>
    <div class="acts"><button class="btn primary" data-tweak="${r.id}">Tweak it</button><button class="btn" data-copy="r">Copy link</button></div></div>`;
  if (!dlg.open) dlg.showModal();
}

/* ---------- mixer ---------- */
function closest() {
  const share = spec => { const t = spec.reduce((a, [k, n]) => a + Math.max(ml(k, n), 4), 0); return Object.fromEntries(spec.map(([k, n]) => [k, Math.max(ml(k, n), 4) / t])); };
  const mine = share(mix.spec);
  return RECIPES.map(r => { const o = share(r.spec); return [Object.keys(mine).reduce((a, k) => a + Math.min(mine[k], o[k] || 0), 0), r]; }).sort((a, b) => b[0] - a[0])[0];
}
function viewMix() {
  const s = stats(mix.spec, mix.method), cap = GLASS[mix.glass][1];
  const over = s.total * (mix.ice ? 1.35 : 1) > cap;
  const opt = (obj, v) => Object.entries(obj).map(([k, x]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${x[0]}</option>`).join('');
  const groups = [...new Set(Object.values(ING).map(v => v[1]))];
  const near = mix.spec.length ? closest() : null;
  return `<div class="lab"><div class="panel">
    <select class="field" data-add aria-label="Add an ingredient" style="width:100%"><option value="">+ Pour something in…</option>${groups.map(g => `<optgroup label="${g}">${Object.entries(ING).filter(e => e[1][1] === g).map(([k, v]) => `<option value="${k}">${v[0]}${bar.has(k) ? ' ✓' : ''}</option>`).join('')}</optgroup>`).join('')}</select>
    ${mix.spec.map(([k, n], i) => `<div class="pour"><i style="--c:${ING[k][4]}"></i><span>${ING[k][0]}</span><button class="mini" data-step="${i}" data-d="-1" aria-label="Less ${ING[k][0]}">−</button><b>${unit(k, n)}</b><button class="mini" data-step="${i}" data-d="1" aria-label="More ${ING[k][0]}">+</button><button class="mini" data-drop="${i}" aria-label="Remove ${ING[k][0]}">✕</button></div>`).join('')}
    ${mix.spec.length ? `<div class="stats"><div class="stat"><small>Strength</small>${Math.round(s.abv)}%</div><div class="stat"><small>Calories</small>${Math.round(s.cal)}</div><div class="stat"><small>In glass</small>${Math.round(s.total)} ml</div><div class="stat"><small>Tastes</small>${taste(s)}</div></div>
      ${near[0] > .55 ? `<p class="why">${near[0] > .93 ? 'That is a' : 'Close to a'} <button class="btn" data-open="${near[1].id}">${esc(near[1].name)}</button></p>` : '<p class="why">Nothing classic is close. This one is yours.</p>'}
      ${s.sugar > 14 && s.acid < .5 ? '<p class="why need">Very sweet. A squeeze of lemon or lime would balance it.</p>' : ''}${s.acid > 1.5 && s.sugar < 5 ? '<p class="why need">Very sharp. Try a little syrup.</p>' : ''}
      <div class="row" style="margin-top:14px"><input class="field" id="name" placeholder="Name your drink" aria-label="Name your drink" maxlength="40" value="${esc(mix.name)}"><button class="btn primary" data-save>Save</button><button class="btn" data-copy="m">Copy link</button><button class="btn" data-reset>Clear</button></div>` : '<div class="empty" style="margin-top:16px">Pour something in to start.</div>'}
  </div><div>
    ${glassSVG(mix.spec, mix.method, mix.glass, mix.ice, mix.layered)}
    ${over ? '<p class="why need">That will not fit. Use a bigger glass or pour less.</p>' : ''}
    <div class="row" style="margin-top:14px"><select class="field" data-mix="glass" aria-label="Glass">${opt(GLASS, mix.glass)}</select><select class="field" data-mix="method" aria-label="Method">${opt(METHOD, mix.method)}</select></div>
    <div class="chips" style="margin-top:10px"><button class="chip ${mix.ice ? 'on' : ''}" data-flag="ice" aria-pressed="${mix.ice}">Ice</button><button class="chip ${mix.layered ? 'on' : ''}" data-flag="layered" aria-pressed="${mix.layered}">Show layers</button></div>
  </div></div>`;
}

/* ---------- render, routing, events ---------- */
const VIEWS = { bar: viewBar, recipes: viewRecipes, mix: viewMix };
function render() {
  $('#view').innerHTML = VIEWS[tab]();
  $('#barN').textContent = bar.size || '';
  document.querySelectorAll('#tabs a').forEach(a => a.dataset.tab === tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
}
let toastT;
function toast(m) { const t = $('#toast'); t.textContent = m; t.className = 'show'; clearTimeout(toastT); toastT = setTimeout(() => t.className = '', 1800); }
function go(t) { tab = t; shown = 12; history.replaceState(null, '', '#' + t); if (dlg.open) dlg.close(); render(); }
function clean(d) { // saved or shared drinks: keep only known values
  return { spec: d.spec.filter(x => ING[x[0]] && x[1] > 0 && x[1] <= 1000).slice(0, 12).map(x => [x[0], +x[1]]), method: METHOD[d.method] ? d.method : 'shake', glass: GLASS[d.glass] ? d.glass : 'rocks', ice: !!d.ice, layered: !!d.layered, name: String(d.name || '').slice(0, 40) };
}
function route() {
  const [name, ...rest] = location.hash.slice(1).split('/'), arg = rest.join('/');
  if (name === 'r' && BY.has(arg)) { tab = 'recipes'; render(); openRecipe(arg); return; }
  tab = VIEWS[name] ? name : 'bar';
  if (name === 'mix' && arg) {
    try { const [spec, method, glass, ice, title] = arg.split('~'); mix = clean({ spec: spec.split(',').map(x => x.split(':')), method, glass, ice: ice === '1', name: decodeURIComponent(title || '') }); } catch (e) {}
  }
  if (dlg.open) dlg.close();
  render();
}
function copy(text) { (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => toast('Link copied'), () => prompt('Copy this link', text)); }
const keep = () => store.set('cocktailBar', [...bar]);

document.addEventListener('click', e => {
  if (e.target === dlg) return dlg.close();
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.close !== undefined) dlg.close();
  else if (d.open) { servings = 1; openRecipe(d.open); }
  else if (d.have) { bar.has(d.have) ? bar.delete(d.have) : bar.add(d.have); keep(); render(); }
  else if (d.clearbar !== undefined) { if (confirm('Remove everything from your bar?')) { bar.clear(); keep(); render(); } }
  else if (d.surprise !== undefined) { const can = RECIPES.filter(r => !missing(r).length); servings = 1; openRecipe(can[Math.floor(Math.random() * can.length)].id); }
  else if (d.more !== undefined) { shown += 12; $('#results').innerHTML = recipeResults(); }
  else if (d.serv) { servings = Math.max(1, Math.min(20, servings + +d.serv)); openRecipe(openId); }
  else if (d.tweak) { const r = BY.get(d.tweak); mix = clean({ spec: r.spec, method: r.method, glass: r.glass, ice: ICED(r), layered: r.method === 'layer', name: '' }); go('mix'); scrollTo(0, 0); }
  else if (d.step) { const x = mix.spec[+d.step], by = x[0] === 'angostura' || x[0] === 'mint' ? 1 : 5; x[1] = Math.max(by === 1 ? 1 : 5, Math.min(300, (by === 5 ? Math.round(x[1] / 5) * 5 : x[1]) + by * +d.d)); render(); }
  else if (d.drop) { mix.spec.splice(+d.drop, 1); render(); }
  else if (d.flag) { mix[d.flag] = !mix[d.flag]; render(); }
  else if (d.reset !== undefined) { mix = { ...mix, spec: [], name: '' }; history.replaceState(null, '', '#mix'); render(); }
  else if (d.save !== undefined) {
    const name = mix.name.trim(); if (!name) { toast('Give it a name first'); return $('#name').focus(); }
    saved = [clean(mix), ...saved.filter(x => x.name !== name)].slice(0, 50); store.set('cocktailSaved', saved); toast('Saved. Find it under Recipes');
  }
  else if (d.load) { mix = clean(saved[+d.load]); go('mix'); scrollTo(0, 0); }
  else if (d.del) { if (confirm('Delete this drink?')) { saved.splice(+d.del, 1); store.set('cocktailSaved', saved); render(); } }
  else if (d.copy) copy(location.href.split('#')[0] + (d.copy === 'r' ? '#r/' + openId : `#mix/${mix.spec.map(x => x.join(':')).join(',')}~${mix.method}~${mix.glass}~${mix.ice ? 1 : 0}~${encodeURIComponent(mix.name)}`));
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.add !== undefined && t.value) {
    const k = t.value, have_ = mix.spec.find(x => x[0] === k);
    const std = k === 'angostura' ? 2 : k === 'mint' ? 8 : ING[k][1] === 'Spirits' ? 45 : ['Mixers', 'Wine & fizz', 'Juices'].includes(ING[k][1]) && !['lime', 'lemon', 'dry_vermouth', 'sweet_vermouth', 'egg_white', 'coffee'].includes(k) ? 60 : 20;
    if (have_) toast('Already in. Use + to add more'); else mix.spec.push([k, std]);
    render();
  }
  else if (t.dataset.mix) { mix[t.dataset.mix] = t.value; render(); }
  else if (t.dataset.filter) { filter[t.dataset.filter] = t.value; shown = 12; $('#results').innerHTML = recipeResults(); }
});
document.addEventListener('input', e => {
  if (e.target.id === 'q') { filter.q = e.target.value; shown = 12; $('#results').innerHTML = recipeResults(); }
  else if (e.target.id === 'name') mix.name = e.target.value;
});
addEventListener('hashchange', route);
$('#count').textContent = `${RECIPES.length} drinks · ${Object.keys(ING).length} ingredients`;
route();
})();
