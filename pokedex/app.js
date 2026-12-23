'use strict';

const ART = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/';
const CRY = 'https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/';
const TYPE_COLORS = {
    normal: '#8f9062', fire: '#e8701a', water: '#4a7de0', electric: '#d9ac00', grass: '#57a632',
    ice: '#43b0ad', fighting: '#c22e28', poison: '#93339a', ground: '#b98f2f', flying: '#8a6fe0',
    psychic: '#e8447a', bug: '#8a9a10', rock: '#9c8a24', ghost: '#634a86', dragon: '#5c24e8',
    steel: '#7d7da0', fairy: '#c96b97', dark: '#5d473b'
};
const STAT_NAMES = ['HP', 'Attack', 'Defense', 'Sp. Atk', 'Sp. Def', 'Speed'];
const GEN_NAMES = ['Kanto', 'Johto', 'Hoenn', 'Sinnoh', 'Unova', 'Kalos', 'Alola', 'Galar', 'Paldea'];
const TEAM_SIZE = 6;

const $ = sel => document.querySelector(sel);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const pad = n => '#' + String(n).padStart(4, '0');
const cap = s => s[0].toUpperCase() + s.slice(1);
const fold = s => s.normalize('NFD').replace(/[^a-z0-9]/gi, '').toLowerCase();

let TYPES = [];
let CHART = [];
let DEX = [];                 // one entry per species
const BY_ID = new Map();      // species id -> entry
const BY_FORM = new Map();    // pokemon id -> {mon, form}

/* ---------- saved state ---------- */
function load(key, fallback) {
    try { return JSON.parse(localStorage.getItem('dex.' + key)) ?? fallback; } catch { return fallback; }
}
function save(key, value) {
    try { localStorage.setItem('dex.' + key, JSON.stringify(value)); } catch { /* private mode */ }
}
const favs = new Set(load('fav', []));
const caught = new Set(load('caught', []));
let team = load('team', []);   // pokemon (form) ids
let compare = load('compare', []);

/* ---------- data ---------- */
const cache = new Map();
function getJSON(url) {
    if (!cache.has(url)) {
        const request = fetch(url).then(r => {
            if (!r.ok) throw new Error(`${url}: ${r.status}`);
            return r.json();
        });
        request.catch(() => cache.delete(url));
        cache.set(url, request);
    }
    return cache.get(url);
}
const chunkOf = id => Math.floor((id - 1) / 100);

/* ---------- small pieces of markup ---------- */
const typeTag = i => `<span class="type" style="--c:${TYPE_COLORS[TYPES[i]]}">${TYPES[i]}</span>`;
const art = (id, fallback, alt, extra = '') =>
    `<img src="${ART}${id}.png" data-fallback="${ART}${fallback}.png" alt="${esc(alt)}" ${extra}>`;
const total = stats => stats.reduce((a, b) => a + b, 0);
const link = (mon, form) => `#/p/${mon.id}` + (form && form !== mon.forms[0] ? `/${form.id}` : '');

// Some forms have no artwork; show the species picture instead.
document.addEventListener('error', e => {
    const img = e.target;
    if (img.tagName === 'IMG' && img.dataset.fallback && img.src !== img.dataset.fallback) {
        img.src = img.dataset.fallback;
    }
}, true);

let toastTimer;
function toast(message) {
    const el = $('#toast');
    el.textContent = message;
    el.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('on'), 2200);
}

/* ---------- type maths ---------- */
const effect = (attack, defTypes) => defTypes.reduce((m, d) => m * CHART[attack][d], 1);
const multLabel = m => m === 0.25 ? '¼' : m === 0.5 ? '½' : String(m);

/* ---------- list ---------- */
const filters = { q: '', type: -1, gen: 0, sort: 'id', desc: false, show: '' };

function setupList() {
    $('#gen').innerHTML = '<option value="0">All generations</option>' +
        GEN_NAMES.map((n, i) => `<option value="${i + 1}">Gen ${i + 1} · ${n}</option>`).join('');
    $('#sort').innerHTML = '<option value="id">Number</option><option value="name">Name</option>' +
        '<option value="total">Stat total</option>' +
        STAT_NAMES.map((n, i) => `<option value="${i}">${n}</option>`).join('');
    $('#typeBar').innerHTML = '<button class="type all" data-type="-1">all</button>' +
        TYPES.map((t, i) => `<button class="type" data-type="${i}" style="--c:${TYPE_COLORS[t]}">${t}</button>`).join('');

    $('#grid').innerHTML = DEX.map(m => {
        const f = m.forms[0];
        return `<a class="card" href="#/p/${m.id}" data-id="${m.id}" style="--c:${TYPE_COLORS[TYPES[f.types[0]]]}">
            <span class="num">${pad(m.id)}</span><span class="marks"></span>
            ${art(f.id, f.id, m.name, 'loading="lazy" width="120" height="120"')}
            <h3>${esc(m.name)}</h3>
            <div>${f.types.map(typeTag).join('')}</div>
            <span class="stat"></span>
        </a>`;
    }).join('');
    for (const card of $('#grid').children) BY_ID.get(+card.dataset.id).card = card;

    $('#q').addEventListener('input', e => { filters.q = e.target.value; applyFilters(); });
    $('#gen').addEventListener('change', e => { filters.gen = +e.target.value; applyFilters(); });
    $('#sort').addEventListener('change', e => {
        filters.sort = e.target.value;
        filters.desc = !['id', 'name'].includes(filters.sort);   // strongest first
        applyFilters();
    });
    $('#dir').addEventListener('click', () => { filters.desc = !filters.desc; applyFilters(); });
    $('#show').addEventListener('change', e => { filters.show = e.target.value; applyFilters(); });
    $('#typeBar').addEventListener('click', e => {
        const b = e.target.closest('[data-type]');
        if (b) { filters.type = +b.dataset.type; applyFilters(); }
    });
}

function applyFilters() {
    const q = fold(filters.q);
    const number = /^#?\d+$/.test(filters.q.trim()) ? +filters.q.replace('#', '') : 0;
    const key = filters.sort;
    const value = m => key === 'total' ? total(m.forms[0].stats) : m.forms[0].stats[+key];

    const shown = DEX.filter(m =>
        (!filters.gen || m.gen === filters.gen) &&
        (filters.type < 0 || m.forms[0].types.includes(filters.type)) &&
        (!q || (number ? m.id === number : m.search.includes(q))) &&
        (!filters.show ||
            (filters.show === 'fav' && favs.has(m.id)) ||
            (filters.show === 'caught' && caught.has(m.id)) ||
            (filters.show === 'missing' && !caught.has(m.id)) ||
            (filters.show === 'legend' && m.flags & 1) ||
            (filters.show === 'myth' && m.flags & 2)));

    shown.sort((a, b) => {
        const d = key === 'id' ? a.id - b.id : key === 'name' ? a.name.localeCompare(b.name) : value(a) - value(b);
        return (filters.desc ? -d : d) || a.id - b.id;
    });

    const visible = new Set(shown);
    for (const m of DEX) m.card.hidden = !visible.has(m);
    const label = key === 'total' ? 'Total' : STAT_NAMES[+key];
    shown.forEach((m, i) => {
        m.card.style.order = i;
        m.card.querySelector('.stat').textContent = label ? `${label} ${value(m)}` : '';
    });

    $('#dir').textContent = filters.desc ? '↓ High' : '↑ Low';
    for (const b of $('#typeBar').children) b.classList.toggle('on', +b.dataset.type === filters.type);
    $('#count').textContent = shown.length
        ? `${shown.length} Pokémon · ${caught.size}/${DEX.length} caught`
        : 'No Pokémon match these filters.';
}

function markCard(m) {
    m.card.querySelector('.marks').textContent = (favs.has(m.id) ? '★' : '') + (caught.has(m.id) ? '◓' : '');
}

/* ---------- detail ---------- */
async function showDetail(id, formId, stillCurrent) {
    const mon = BY_ID.get(id);
    if (!mon) return showMissing();
    const form = mon.forms.find(f => f.id === formId) || mon.forms[0];
    const chunk = chunkOf(mon.id);
    const [species, abilities] = await Promise.all([getJSON(`data/species/${chunk}.json`), getJSON('data/abilities.json')]);
    if (!stillCurrent()) return;

    const info = species[mon.id];
    const body = info.forms[mon.forms.indexOf(form)];
    const color = TYPE_COLORS[TYPES[form.types[0]]];
    const prev = BY_ID.get(mon.id - 1), next = BY_ID.get(mon.id + 1);
    const female = info.female < 0 ? 'No gender' : `${100 - info.female * 12.5}% ♂ · ${info.female * 12.5}% ♀`;
    document.title = `${form.name} | Pokédex`;

    const matchups = [4, 2, 0.5, 0.25, 0].map(m => {
        const list = TYPES.map((_, a) => a).filter(a => effect(a, form.types) === m);
        if (!list.length) return '';
        const word = m > 1 ? 'Weak' : m ? 'Resists' : 'Immune';
        return `<div class="matchup"><b>${word} ×${multLabel(m)}</b><div>${list.map(typeTag).join('')}</div></div>`;
    }).join('');

    $('#page').innerHTML = `
    <div class="detail" style="--c:${color}">
        <div class="pager">
            ${prev ? `<a href="#/p/${prev.id}">‹ ${esc(prev.name)}</a>` : '<span></span>'}
            ${next ? `<a href="#/p/${next.id}">${esc(next.name)} ›</a>` : '<span></span>'}
        </div>
        <div class="hero">
            <span class="num">${pad(mon.id)}${mon.flags & 1 ? ' · Legendary' : ''}${mon.flags & 2 ? ' · Mythical' : ''}</span>
            <h1>${esc(form.name)}</h1>
            <p>${esc(info.genus)}</p>
            <div>${form.types.map(typeTag).join('')}</div>
            ${art(form.id, mon.forms[0].id, form.name, 'id="heroImg" width="280" height="280"')}
            <div class="actions">
                <button data-act="shiny" aria-pressed="false">✦ Shiny</button>
                <button data-act="cry">♪ Cry</button>
                <button data-act="fav" aria-pressed="${favs.has(mon.id)}">★ Favorite</button>
                <button data-act="caught" aria-pressed="${caught.has(mon.id)}">◓ Caught</button>
                <button data-act="team">+ Team</button>
                <button data-act="compare">⇄ Compare</button>
            </div>
            ${mon.forms.length > 1 ? `<div class="forms">${mon.forms.map(f =>
                `<a href="${link(mon, f)}" data-form class="${f === form ? 'on' : ''}">${esc(f.name)}</a>`).join('')}</div>` : ''}
        </div>

        <div class="panel about">
            <p>${esc(info.text || 'No description yet.')}</p>
            <dl>
                <div><dt>Height</dt><dd>${body.h ? body.h / 10 + ' m' : '—'}</dd></div>
                <div><dt>Weight</dt><dd>${body.w ? body.w / 10 + ' kg' : '—'}</dd></div>
                <div><dt>Gender</dt><dd>${female}</dd></div>
                <div><dt>Catch rate</dt><dd>${info.catch}</dd></div>
            </dl>
        </div>

        <div class="panel">
            <h2>Base stats</h2>
            ${form.stats.map((v, i) => `<div class="bar"><span>${STAT_NAMES[i]}</span><b>${v}</b>
                <i><i style="width:${v / 2.55}%;background:hsl(${Math.min(v, 160) * 1.1} 70% 45%)"></i></i></div>`).join('')}
            <div class="bar"><span>Total</span><b>${total(form.stats)}</b></div>
        </div>

        <div class="panel">
            <h2>Type matchups</h2>
            ${matchups}
            <small>Based on types only; abilities can change these.</small>
        </div>

        <div class="panel">
            <h2>Abilities</h2>
            ${body.a.map(([a, hidden]) => `<div class="ability"><b>${esc(abilities[a][0])}</b>
                ${hidden ? '<em>hidden</em>' : ''}<p>${esc(abilities[a][1])}</p></div>`).join('') || '<p>Not known yet.</p>'}
        </div>

        <div class="panel wide">
            <h2>Evolution</h2>
            ${evolutionTree(info.family)}
        </div>

        <div class="panel wide">
            <h2>Moves</h2>
            <div id="moves">Loading moves…</div>
        </div>
    </div>`;

    $('#page .actions').addEventListener('click', e => {
        const b = e.target.closest('[data-act]');
        if (b) detailAction(b, mon, form);
    });
    // Switching form should not add history entries.
    for (const a of document.querySelectorAll('[data-form]')) {
        a.addEventListener('click', e => { e.preventDefault(); location.replace(a.getAttribute('href')); });
    }
    showMoves(mon, form, stillCurrent);
}

function evolutionTree(family) {
    const node = ([id, , how]) => {
        const mon = BY_ID.get(id);
        if (!mon) return '';
        const f = mon.forms[0];
        const children = family.filter(row => row[1] === id);
        return `<li>
            <a href="#/p/${id}">${how ? `<small>${esc(how)}</small>` : ''}
                ${art(f.id, f.id, mon.name, 'width="80" height="80" loading="lazy"')}<span>${esc(mon.name)}</span></a>
            ${children.length ? `<ul class="${children.length > 3 ? 'many' : ''}">${children.map(node).join('')}</ul>` : ''}
        </li>`;
    };
    if (family.length < 2) return '<p>This Pokémon does not evolve.</p>';
    return `<ul class="evo">${family.filter(row => !row[1]).map(node).join('')}</ul>`;
}

async function showMoves(mon, form, stillCurrent) {
    let moves, learn;
    try {
        [moves, learn] = await Promise.all([getJSON('data/moves.json'), getJSON(`data/moves/${chunkOf(mon.id)}.json`)]);
    } catch {
        if (stillCurrent()) $('#moves').textContent = 'Moves could not be loaded. Check your connection.';
        return;
    }
    if (!stillCurrent()) return;
    const set = learn[form.id] || learn[mon.forms[0].id];
    if (!set) { $('#moves').textContent = 'No move list available yet.'; return; }

    const tabs = [['l', 'Level up'], ['m', 'TM'], ['e', 'Egg'], ['t', 'Tutor']].filter(([k]) => set[k]);
    const table = key => {
        const rows = set[key].map(x => key === 'l' ? x : ['', x]);
        return `<div class="scroll"><table><thead><tr>${key === 'l' ? '<th>Lv</th>' : ''}
            <th>Move</th><th>Type</th><th>Kind</th><th>Power</th><th>Acc.</th><th>PP</th></tr></thead><tbody>
            ${rows.map(([level, id]) => {
                const [name, type, kind, power, acc, pp] = moves[id];
                return `<tr>${key === 'l' ? `<td>${level || 'Evo'}</td>` : ''}<td>${esc(name)}</td><td>${typeTag(type)}</td>
                    <td>${['', 'Status', 'Physical', 'Special'][kind] || '—'}</td><td>${power ?? '—'}</td>
                    <td>${acc ?? '—'}</td><td>${pp ?? '—'}</td></tr>`;
            }).join('')}</tbody></table></div>`;
    };
    const box = $('#moves');
    const open = key => {
        box.innerHTML = `<div class="tabs">${tabs.map(([k, label]) =>
            `<button data-tab="${k}" class="${k === key ? 'on' : ''}">${label} (${set[k].length})</button>`).join('')}</div>${table(key)}`;
    };
    box.onclick = e => { const b = e.target.closest('[data-tab]'); if (b) open(b.dataset.tab); };
    open(tabs[0][0]);
}

function detailAction(button, mon, form) {
    const act = button.dataset.act;
    if (act === 'fav' || act === 'caught') {
        const set = act === 'fav' ? favs : caught;
        set.has(mon.id) ? set.delete(mon.id) : set.add(mon.id);
        save(act, [...set]);
        button.setAttribute('aria-pressed', set.has(mon.id));
        markCard(mon);
    } else if (act === 'shiny') {
        const on = button.getAttribute('aria-pressed') !== 'true';
        button.setAttribute('aria-pressed', on);
        const img = $('#heroImg');
        const path = on ? 'shiny/' : '';
        img.dataset.fallback = `${ART}${path}${mon.forms[0].id}.png`;
        img.src = `${ART}${path}${form.id}.png`;
    } else if (act === 'cry') {
        const play = id => { const a = new Audio(`${CRY}${id}.ogg`); a.volume = 0.4; return a.play(); };
        play(form.id).catch(() => play(mon.forms[0].id)).catch(() => toast('This browser could not play the cry.'));
    } else if (act === 'team') {
        if (team.length >= TEAM_SIZE) return toast('Your team is full.');
        setTeam([...team, form.id]);
        toast(`${form.name} joined your team.`);
    } else if (act === 'compare') {
        compare = [...compare.filter(id => id !== form.id), form.id].slice(-2);
        save('compare', compare);
        if (compare.length === 2) location.hash = `#/compare/${compare.join(',')}`;
        else toast('Now press Compare on a second Pokémon.');
    }
}

/* ---------- picker shared by team and compare ---------- */
function picker(label) {
    return `<input class="picker" list="allForms" placeholder="${label}" aria-label="${label}">
        <datalist id="allForms">${[...BY_FORM.values()].map(({ form }) => `<option value="${esc(form.name)}">`).join('')}</datalist>`;
}
function onPick(handler) {
    const input = $('#page .picker');
    if (!input) return;
    input.addEventListener('change', () => {
        const wanted = fold(input.value);
        const hit = wanted && [...BY_FORM.values()].find(x => fold(x.form.name) === wanted);
        if (hit) handler(hit.form.id);
    });
}

/* ---------- team ---------- */
function setTeam(ids) {
    team = ids;
    save('team', team);
    $('#teamCount').textContent = team.length || '';
}

function showTeam(fromUrl) {
    document.title = 'Team builder | Pokédex';
    const shared = fromUrl ? fromUrl.split(',').map(Number).filter(id => BY_FORM.has(id)).slice(0, TEAM_SIZE) : [];
    // A shared link only replaces your saved team if you ask it to.
    const viewing = shared.length && shared.join() !== team.join();
    const ids = viewing ? shared : team;
    const members = ids.map(id => BY_FORM.get(id));

    const defence = TYPES.map((type, a) => {
        const results = members.map(({ form }) => effect(a, form.types));
        return { a, weak: results.filter(m => m > 1).length, resist: results.filter(m => m < 1).length };
    });
    const threats = defence.filter(d => d.weak >= 2 && d.weak > d.resist);
    const uncovered = TYPES.map((_, d) => d).filter(d =>
        !members.some(({ form }) => form.types.some(a => CHART[a][d] > 1)));

    $('#page').innerHTML = `
        <h1>Team builder</h1>
        ${viewing ? '<p class="notice">You are viewing a shared team. <button id="keep">Save as my team</button> <a href="#/team">Show mine</a></p>' : ''}
        <div class="slots">
            ${members.map(({ mon, form }, i) => `<div class="slot" style="--c:${TYPE_COLORS[TYPES[form.types[0]]]}">
                ${viewing ? '' : `<button class="x" data-remove="${i}" aria-label="Remove ${esc(form.name)}">×</button>`}
                <a href="${link(mon, form)}">${art(form.id, mon.forms[0].id, form.name, 'width="100" height="100"')}
                <b>${esc(form.name)}</b></a><div>${form.types.map(typeTag).join('')}</div></div>`).join('')}
            ${'<div class="slot empty">?</div>'.repeat(TEAM_SIZE - members.length)}
        </div>
        <div class="row">
            ${!viewing && members.length < TEAM_SIZE ? picker('Add a Pokémon…') : ''}
            ${members.length ? '<button class="chip" id="share">Copy team link</button>' : ''}
        </div>
        ${members.length ? `
        <div class="panel">
            <h2>Watch out</h2>
            <p>${threats.length ? `Several members are weak to ${threats.map(d => typeTag(d.a)).join('')}` : 'No type is a shared weakness.'}</p>
            <p>${uncovered.length ? `None of your own types hits these super effectively: ${uncovered.map(typeTag).join('')}` : 'Your types can hit every type super effectively.'}</p>
        </div>
        <div class="panel">
            <h2>Defence by attacking type</h2>
            <div class="matrix">
                ${defence.map(d => `<div class="${d.weak > d.resist ? 'bad' : d.resist > d.weak ? 'good' : ''}">
                    ${typeTag(d.a)}<span>${d.weak} weak</span><span>${d.resist} resist</span></div>`).join('')}
            </div>
        </div>` : '<p>Add up to six Pokémon to see your team’s weak spots.</p>'}`;

    onPick(id => { setTeam([...team, id]); route(); });
    for (const b of document.querySelectorAll('[data-remove]')) {
        b.onclick = () => {
            setTeam(team.filter((_, i) => i !== +b.dataset.remove));
            history.replaceState(null, '', '#/team');
            route();
        };
    }
    $('#keep')?.addEventListener('click', () => { setTeam(shared); route(); });
    $('#share')?.addEventListener('click', () => {
        const url = `${location.origin}${location.pathname}#/team/${ids.join(',')}`;
        navigator.clipboard.writeText(url).then(() => toast('Link copied.'), () => prompt('Copy this link:', url));
    });
}

/* ---------- compare ---------- */
function showCompare(fromUrl) {
    document.title = 'Compare | Pokédex';
    if (fromUrl !== undefined) {
        compare = fromUrl.split(',').map(Number).filter(id => BY_FORM.has(id)).slice(0, 2);
        save('compare', compare);
    }
    const two = compare.map(id => BY_FORM.get(id)).filter(Boolean);
    const [a, b] = two;
    const best = form => Math.max(...form.types.map(t => effect(t, (form === a.form ? b : a).form.types)));
    const statRow = (name, x, y) => `<tr><td class="${x > y ? 'win' : ''}">${x}</td><th>${name}</th><td class="${y > x ? 'win' : ''}">${y}</td></tr>`;

    $('#page').innerHTML = `
        <h1>Compare</h1>
        <div class="versus">
            ${two.map(({ mon, form }, i) => `<div class="slot" style="--c:${TYPE_COLORS[TYPES[form.types[0]]]}">
                <button class="x" data-remove="${i}" aria-label="Remove ${esc(form.name)}">×</button>
                <a href="${link(mon, form)}">${art(form.id, mon.forms[0].id, form.name, 'width="160" height="160"')}
                <b>${esc(form.name)}</b></a><div>${form.types.map(typeTag).join('')}</div></div>`).join('')}
            ${'<div class="slot empty">?</div>'.repeat(2 - two.length)}
        </div>
        ${two.length < 2 ? `<div class="row">${picker('Pick a Pokémon…')}</div>` : `
        <div class="panel"><table class="compare"><tbody>
            ${STAT_NAMES.map((n, i) => statRow(n, a.form.stats[i], b.form.stats[i])).join('')}
            ${statRow('Total', total(a.form.stats), total(b.form.stats))}
            ${statRow('Best own-type hit ×', best(a.form), best(b.form))}
        </tbody></table></div>`}`;

    const go = () => { history.replaceState(null, '', `#/compare${compare.length ? '/' + compare.join(',') : ''}`); route(); };
    onPick(id => { compare = [...compare, id].slice(-2); save('compare', compare); go(); });
    for (const x of document.querySelectorAll('[data-remove]')) {
        x.onclick = () => { compare = compare.filter((_, i) => i !== +x.dataset.remove); save('compare', compare); go(); };
    }
}

/* ---------- routing ---------- */
function showMissing() {
    $('#page').innerHTML = '<p>That page does not exist. <a href="#/">Back to the Dex</a></p>';
}

let listScroll = 0;
let routeId = 0;
async function route() {
    const [, view = '', arg, extra] = location.hash.split('/');
    const current = ++routeId;
    const isList = view === '';
    if (!$('#listView').hidden) listScroll = scrollY;
    const samePokemon = view === 'p' && $('#page').dataset.key === `p/${arg}`;
    const scrollWas = scrollY;

    $('#listView').hidden = !isList;
    $('#page').hidden = isList;
    $('#page').dataset.key = `${view}/${arg}`;
    for (const a of document.querySelectorAll('[data-nav]')) a.classList.toggle('on', a.dataset.nav === (view === 'p' || isList ? 'list' : view));

    if (isList) {
        document.title = 'Pokédex | Gen 1-9';
        $('#page').innerHTML = '';
        if (filters.show) applyFilters();
        scrollTo(0, listScroll);
        return;
    }
    try {
        if (view === 'p') await showDetail(+arg, +extra, () => current === routeId);
        else if (view === 'team') showTeam(arg);
        else if (view === 'compare') showCompare(arg);
        else showMissing();
    } catch (error) {
        console.error(error);
        if (current === routeId) $('#page').innerHTML = '<p>Could not load this page. Check your connection and reload.</p>';
    }
    if (current === routeId) scrollTo(0, samePokemon ? scrollWas : 0);
}

document.addEventListener('keydown', e => {
    if (e.target.matches('input, select, textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
    const [, view, arg] = location.hash.split('/');
    if (e.key === '/' && !view) { e.preventDefault(); $('#q').focus(); }
    if (view === 'p') {
        const id = +arg + (e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0);
        if (id !== +arg && BY_ID.has(id)) location.hash = `#/p/${id}`;
        if (e.key === 'Escape') location.hash = '#/';
    }
});

$('#themeBtn').addEventListener('click', () => {
    const root = document.documentElement;
    const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    root.dataset.theme = dark ? 'light' : 'dark';
    try { localStorage.setItem('dex.theme', root.dataset.theme); } catch { /* private mode */ }
});

async function start() {
    $('#page').textContent = 'Loading Pokédex…';
    let core;
    try {
        core = await getJSON('data/core.json');
    } catch (error) {
        console.error(error);
        $('#page').innerHTML = '<p>Could not load the Pokédex. Check your connection and reload.</p>';
        return;
    }
    TYPES = core.types.map(t => t.toLowerCase());
    CHART = core.chart;
    DEX = core.pokemon.map(([id, name, gen, flags, forms]) => ({
        id, name, gen, flags,
        search: fold(name.replace('♀', 'f').replace('♂', 'm')),
        forms: forms.map(([fid, fname, types, stats]) => ({ id: fid, name: fname, types, stats }))
    }));
    for (const mon of DEX) {
        BY_ID.set(mon.id, mon);
        for (const form of mon.forms) BY_FORM.set(form.id, { mon, form });
    }
    team = team.filter(id => BY_FORM.has(id));
    setTeam(team);
    setupList();
    DEX.forEach(markCard);
    applyFilters();
    $('#page').textContent = '';
    addEventListener('hashchange', route);
    route();
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
}

start();
