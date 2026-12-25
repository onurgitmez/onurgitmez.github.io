(function () {
const E = window.Engine, D = window.Data, A = window.Art, Scene = window.Scene, Snd = window.Sound;
const { GROUPS, NATURES, FLAWS, ERAS, POWERS, VERDICTS } = window.Story;
const { MAKE, OPENING, CATS, CAT, ROLES, REGIONS, STORE, PRICES, VOLUMES, CHANNELS, CRAFTS, MARKETING, UNSOLD, STYLES, WATCHES, MOVEMENTS, BAGS, LEATHERS, FAMILIES, NOTES, SHOWS, STEPS } = D;
const KEY = 'grandmaison_v1', $ = q => document.querySelector(q);
let S = null, tab = 'group', hid = null, mcat = 'bags', openWhy = false, lcat = 'bags', make = null, queue = [], lastRep = null;
const setup = { role: 'heir', cat: 'bags', name: D.HOUSES[Math.floor(Math.random() * D.HOUSES.length)], color: D.COLORS[Math.floor(Math.random() * 3)], style: 'classic' };
try { S = E.load(JSON.parse(localStorage.getItem(KEY))); } catch (e) { S = null; }
if (S) hid = S.houses[0].id;
const save = () => { try { if (S) localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* private mode */ } };

function money(n) {
  const sign = n < 0 ? '−' : ''; n = Math.abs(n);
  for (const [v, u] of [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']]) if (n >= v * 0.9995) return sign + '$' + (n / v).toFixed(n / v >= 100 ? 0 : 1).replace(/\.0$/, '') + u;
  return sign + '$' + Math.round(n);
}
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const btn = (act, label, on = true, cls = '') => `<button class="${cls}" data-act="${act}" ${on ? '' : 'disabled'}>${label}</button>`;
const SEASON = ['Spring', 'Summer', 'Autumn', 'Winter'];
const when = q => `${SEASON[q % 4]} ${1990 + Math.floor(q / 4)}`;
const signed = n => `<span class="${n >= 0 ? 'good' : 'bad'}">${n >= 0 ? '+' : ''}${money(n)}</span>`;
const tint = c => `--h:${c};--on:${A.on(c)}`;
const cur = () => E.houseOf(S, hid) || S.houses[0];
const pic = (p, c) => A.draw(p.cat, p.kind, c, p.leather || p.alt);
const kindName = p => ({ watches: () => WATCHES.find(w => w.id === p.kind).name, bags: () => BAGS.find(b => b.id === p.kind).name, fragrance: () => STYLE_F[p.kind], rtw: () => STYLES[p.kind] })[p.cat]?.() || E.opt(p.cat, 'kind', p.kind).name;
const STYLE_F = { fresh: 'Fresh', floral: 'Floral', warm: 'Warm', smoky: 'Smoky' };
const left = q => { const n = Math.max(1, q - S.q); return n === 1 ? 'ready next quarter' : `ready in ${n} quarters`; };
const shine = p => p.rest ? 'Resting' : p.glow >= 75 ? 'Shining icon' : p.glow >= 45 ? 'Icon' : p.glow >= 25 ? 'Tired icon' : 'Fading icon';
const quality = v => v >= 88 ? 'Extraordinary' : v >= 75 ? 'Excellent' : v >= 62 ? 'Good' : v >= 48 ? 'Fair' : 'Forgettable';

const sample = (c, col) => { const m = MAKE[c]; return m ? A.draw(c, m.kind[c === 'home' ? 2 : 0].id, col, m.alt[c === 'jewelry' ? 3 : 0].id) : A.draw(c, { watches: 'dress', bags: 'top', fragrance: 'warm', rtw: 'classic' }[c], col); };

/* ---------- start ---------- */
function viewStart() {
  const cols = [D.COLORS[2], D.COLORS[4], D.COLORS[0], D.COLORS[1], D.COLORS[3]], s = setup;
  return `<div class="start"><a class="sub" href="../games/">← All games</a>
    <div class="boxes">${['Aurelle', 'Kaya', 'Grand Maison', 'Orsini', 'Valcourt'].map((n, i) => `<span>${A.box(n, cols[i])}</span>`).join('')}</div>
    <h1>Grand <i>Maison</i></h1><p class="lead" style="margin:10px 0 8px">It is 1990. You have one small house, one workshop and a long list of famous rivals. Make things people long for, and build the biggest luxury group in the world.</p>
    <h2>Who are you?</h2><div class="roles">${Object.entries(ROLES).map(([k, r]) => `<button class="pick ${s.role === k ? 'on' : ''}" data-act="srole:${k}" aria-pressed="${s.role === k}"><b>${r.name}</b><small>${r.line}</small><span class="up">${r.perk}</span><span class="dn">${r.catch}</span></button>`).join('')}</div>
    <h2>What do you make first?</h2><div class="next">${OPENING.map(c => `<button class="pick ${s.cat === c ? 'on' : ''}" data-act="scat:${c}" aria-pressed="${s.cat === c}"><span class="art">${sample(c, s.color)}</span><b>${CATS[c].name}</b></button>`).join('')}</div><p style="margin-top:14px"><b>${CATS[s.cat].name}.</b> ${CATS[s.cat].icon}</p><p class="sub" style="margin-top:6px">You can add the others later. Champagne, hotels and yachts have to wait until people truly want your name.</p>
    <h2>Your house</h2>${houseForm(s)}
    <div class="acts" style="margin-top:26px">${btn('begin', 'Open the doors')}</div>
    <p class="sub" style="margin-top:30px">A game for fun. The brand names belong to their owners, who have nothing to do with it. All figures and events are made up.</p></div>`;
}
const houseForm = s => `<div class="cols" style="align-items:center"><div><label class="label" for="nm">Name</label><input type="text" id="nm" maxlength="24" value="${esc(s.name)}" autocomplete="off">
    <p class="label">Colour</p><div class="dots">${D.COLORS.map((c, i) => `<button style="background:${c}" class="${s.color === c ? 'on' : ''}" data-act="scol:${i}" aria-label="Colour ${i + 1}"></button>`).join('')}</div>
    <p class="label">Style</p><div class="chips">${Object.entries(STYLES).map(([k, v]) => btn('sstyle:' + k, v, true, s.style === k ? 'on' : '')).join('')}</div></div><div id="boxview" style="max-width:220px;margin:0 auto;width:100%">${A.box(s.name, s.color)}</div></div>`;

/* ---------- group ---------- */
function advice() {
  const t = [], add = (a, x) => t.length < 5 && t.push([a, x]);
  for (const h of S.houses) {
    const n = esc(h.name);
    if (E.desire(S, h).aim < h.D - 3) add(`why:${h.id}`, `${n} is losing its shine. See why`);
    if (h.auto) continue;
    for (const l of Object.values(h.lines)) {
      const best = E.live(l)[0], c = CATS[l.cat];
      if (!l.project && l.cat === 'rtw' && (!best || best.score < 56)) add(`make:${h.id}:rtw`, `${n} needs a new collection`);
      else if (!l.project && (!best || best.score < 52)) add(`make:${h.id}:${l.cat}`, `${n} could use a new ${c.one}`);
      if (l.last && l.last.full && !l.build) add(`full:${h.id}:${l.cat}`, `The ${n} ${c.name.toLowerCase()} workshop can’t keep up`);
    }
    for (const l of Object.values(h.lines)) for (const p of l.products) if (p.icon && !p.rest && p.glow < 45 && !l.project) add('tab:museum', `${esc(p.name)} is ${p.glow < 25 ? 'almost forgotten' : 'losing its shine'}`);
    if (h.broken) add(`house:${h.id}`, `${n} has broken its promise`);
    if (!h.designer) add(`people:${h.id}`, `${n} has no creative director`);
    else if (E.stale(S, h.designer) > 6) add(`people:${h.id}`, `${esc(h.designer.name)} is running out of ideas at ${n}`);
  }
  if (S.loan > 0 && S.cash > S.loan * 1.5) add('repay', 'You can pay back the bank');
  return t;
}
const wish = c => { const n = E.opt(c, MAKE[c].hot, S.hot[c]).name; return MAKE[c].hotText(c === 'hotels' ? n : n.toLowerCase()); };
// this year's wishes, only for what you actually make
function wishes() {
  const mine = CAT.filter(c => S.houses.some(h => h.lines[c] && !h.auto)), t = mine.filter(c => MAKE[c] && MAKE[c].hot).map(c => wish(c));
  if (mine.includes('jewelry')) t.push(`Stones are <b>${S.stones < 0.85 ? 'cheap' : S.stones > 1.2 ? 'expensive' : 'at a normal price'}</b>.`);
  if (mine.includes('champagne')) t.push(`This year’s harvest is <b>${harvest(S.harvest)}</b>.`);
  return t.length > 3 ? `</p><details style="margin-top:8px"><summary><b>What people want this year</b></summary><p style="margin-top:6px">${t.join('<br>')}` : t.map(x => '<br>' + x).join('');
}
const harvest = v => v > 5 ? 'magnificent' : v > 1 ? 'good' : v > -4 ? 'ordinary' : 'poor';
function street() {
  const q = E.quarter(S), best = h => Object.values(h.lines).flatMap(l => E.live(l)).sort((a, b) => (b.icon - a.icon) || b.score - a.score);
  return `<div class="street" style="--sky:${Scene.sky(q)}">${S.houses.map((h, i) => { const b = best(h); return `<button class="shop" data-act="house:${h.id}">${Scene.shop(h, { season: q, art: b[0] && pic(b[0], h.color), art2: b[1] && pic(b[1], h.color), wait: Math.max(...Object.values(h.lines).map(l => l.wait)), works: Object.keys(h.works).length })}<span><b>${esc(h.name)}</b><small>Desirability ${Math.round(h.D)}${h.last ? ' · ' + (h.last.profit >= 0 ? 'earned ' : 'lost ') + money(Math.abs(h.last.profit)) : ''}</small></span></button>${i % 2 === 0 ? `<i class="tree">${Scene.tree(q)}</i>` : ''}`; }).join('')}
    ${S.houses.length < 12 ? `<button class="shop" data-act="found">${Scene.empty()}<span><b>Found a house</b><small>${money(E.foundCost(S))}</small></span></button>` : ''}</div>`;
}
function viewGroup() {
  const r = E.ranking(S), me = r.findIndex(x => x.you), st = STEPS.find((_, i) => !S.done.includes(i)), ad = advice(), ahead = r[me - 1];
  const hist = S.hist, max = Math.max(...hist, 1);
  const pts = hist.map((v, i) => `${(i / Math.max(1, hist.length - 1) * 300).toFixed(1)},${(70 - v / max * 66).toFixed(1)}`).join(' ');
  const goals = POWERS[S.role].goals;
  return `${street()}<div class="cols"><div>
    ${ad.length ? `<h2>On your desk</h2><ul class="todo">${ad.map(([a, x]) => `<li>${btn(a, x)}</li>`).join('')}</ul>` : ''}
    ${S.news.length ? `<h2>In the papers</h2>${S.news.slice(0, 5).map(n => `<p style="margin:6px 0"><small>${when(n.q)}</small><br>${esc(n.t)}</p>`).join('')}` : ''}
  </div><div>
    <div class="panel"><small>Your group is worth</small><div class="big">${money(S.value)}</div><p class="sub" style="margin-top:6px">Number ${me + 1} in the world${ahead ? `, behind ${esc(ahead.name)} at ${money(ahead.value)}` : ''}</p>
      ${hist.length > 3 ? `<div class="spark"><svg viewBox="0 0 300 72" preserveAspectRatio="none" role="img" aria-label="Value of your group over time"><polyline points="${pts}" fill="none" stroke="#161b18" stroke-width="1.8" vector-effect="non-scaling-stroke"/></svg></div>` : ''}</div>
    ${st ? `<div class="panel"><small>Next step</small><h3>${st.name}</h3><p>${st.text}</p></div>` : ''}
    <div class="panel"><small>What you secretly want</small>${goals.map((g, i) => `<p class="goal ${S.goals.includes(i) ? 'done' : ''}"><b>${g[0]}</b><br><small>${g[1]}</small></p>`).join('')}</div>
    <div class="panel"><small>The times</small><h3>${E.era(S).name}</h3><p style="margin-top:6px">${E.era(S).text}</p><p style="margin-top:8px">${{ normal: 'Business as usual.', boom: 'A boom. Everybody is spending.', slump: 'A slump. Luxury waits, watches most of all.' }[S.econ.phase]}<br>Fashion wants <b>${STYLES[S.mood].toLowerCase()}</b>.<br>Noses want <b>${FAMILIES[S.family]}</b>.<br>The bag of the year is a <b>${BAGS.find(b => b.id === S.bagMood).name.toLowerCase()}</b>.${wishes()}</p>${wishes().startsWith('</p>') ? '</details>' : ''}</div>
    <div class="panel"><h3>Money</h3><table><tr><td>Cash</td><td>${money(S.cash)}</td></tr><tr><td>Bank loan<br><small>${(E.rate(S) * 100).toFixed(1)}% a quarter</small></td><td>${money(S.loan)}</td></tr><tr><td>You own</td><td>${S.stake}%</td></tr></table>
      <div class="acts">${btn('borrow', 'Borrow ' + money(E.credit(S) / 2), E.credit(S) > 1e5, 'ghost')}${S.loan > 0 ? btn('repay', 'Repay ' + money(Math.min(S.loan, S.cash)), S.cash > 0, 'ghost') : ''}${btn('shares', `Sell 10% for ${money(E.sharePrice(S) * 0.92)}`, S.stake > 20, 'ghost')}${S.stake < 100 ? btn('buyback', `Buy back 10% for ${money(E.sharePrice(S) * 1.15)}`, S.cash >= E.sharePrice(S) * 1.15, 'ghost') : ''}</div>
      <p class="sub" style="margin-top:9px">Below 50%, rivals can try to take your group from you.</p></div>
  </div></div>`;
}

/* ---------- house ---------- */
const meter = (n, v, aim) => `<div class="meter"><b>${Math.round(v)}</b><span>${n}</span><div class="track"><i style="width:${v}%"></i>${aim != null ? `<u style="left:${aim}%"></u>` : ''}</div></div>`;
const seg = (act, list, on) => `<div class="seg">${list.map((x, i) => `<button class="${on === i ? 'on' : ''}" aria-pressed="${on === i}" data-act="${act}:${i}">${x.name}</button>`).join('')}</div>`;
function promise(h) {
  const P = E.promiseOf(h); if (!P) return '';
  const ok = E.keeps(h);
  return `<div class="panel vow ${ok ? '' : 'off'}"><small>What ${esc(h.name)} asks of its owner</small><p><i>${P.text}</i></p><p class="sub">${ok ? h.broken ? 'You are keeping it again. People need a little time to believe it.' : 'You keep the promise, and its legend stays with you.' : `<span class="bad">You are breaking it. Every season, a part of the legend is lost for good.</span>`}</p></div>`;
}
function viewHouse() {
  const h = cur(); hid = h.id;
  const d = E.desire(S, h), go = d.aim - h.D;
  return `<div style="${tint(h.color)}">${S.houses.length > 1 ? `<div class="shelf mini">${S.houses.map(x => `<button class="gift ${x === h ? 'on' : ''}" data-act="house:${x.id}" aria-label="${esc(x.name)}"><span class="art">${A.box(x.name, x.color)}</span></button>`).join('')}</div>` : ''}
    <section class="head"><div class="box">${A.box(h.name, h.color)}</div><div><h1>${esc(h.name)}</h1><p class="sub">${STYLES[h.style]} · worth ${money(E.houseValue(S, h))}${h.last ? ` · last quarter ${money(h.last.rev)} sales, ${h.last.profit >= 0 ? money(h.last.profit) + ' profit' : money(-h.last.profit) + ' loss'}` : ''}</p></div>
      <div class="meters" style="grid-column:1/-1">${meter('Desirability', h.D, d.aim)}${meter('Fame', h.A)}${meter('Heritage', h.H)}</div></section>
    ${promise(h)}
    <div class="duo"><div class="panel run"><span>${h.auto ? `<b>${h.mgr ? esc(h.mgr.name) : 'A manager'} runs this house.</b> ${h.mgr ? `Skill ${h.mgr.skill}. ${FLAWS[h.mgr.flaw].name}: ${FLAWS[h.mgr.flaw].note}. ` : ''}Costs ${(E.managerFee(h.mgr) * 100).toFixed(1)}% of sales.` : '<b>You run this house yourself.</b><br><small>A manager can do it for a share of the sales.</small>'}</span>${btn('auto', h.auto ? 'Run it myself' : 'Find a manager', true, 'ghost')}</div>
    <div class="panel run"><span><b>${POWERS[S.role].name}</b><br><small>${POWERS[S.role].note}${h.bench ? ' <b>You are at the bench now.</b>' : ''}${h.pop > 0 ? ' <b>The pop-ups are open.</b>' : ''}</small></span>${btn('power', E.powerReady(S) ? 'Do it' : `In ${S.power - S.q} seasons`, E.powerReady(S), 'ghost')}</div></div>
    <details class="panel" id="why" ${openWhy ? 'open' : ''}><summary><b>Desirability is ${go > 1.5 ? `<span class="good">rising towards ${Math.round(d.aim)}</span>` : go < -1.5 ? `<span class="bad">falling towards ${Math.round(d.aim)}</span>` : 'steady'}</b>. See why</summary>
      <div class="why">${d.parts.map(([n, v]) => `<div><span>${n}</span><span class="b"><i class="${v < 0 ? 'neg' : ''}" style="left:${v < 0 ? 40 + v * 2 : 40}%;width:${Math.abs(v) * 2}%"></i></span><em>${v > 0 ? '+' : ''}${Math.round(v)}</em></div>`).join('')}</div></details>
    <h2>What the house makes</h2>${lineTabs(h)}${lineCard(h, h.lines[lcat] ? lcat : Object.keys(h.lines)[0])}
    ${CAT.some(c => !h.lines[c]) ? `<div class="acts">${btn('new', 'Start a new category', true, 'ghost')}</div>` : ''}
    <div class="cols" style="margin-top:32px"><div id="people"><h2>Creative director</h2>${people(h)}</div>
      <div><h2>Advertising</h2><div class="panel">${seg('mk', MARKETING, h.mk)}<p class="sub">${MARKETING[h.mk].share ? `${Math.round(MARKETING[h.mk].share * 100)}% of sales plus ${money(MARKETING[h.mk].min * E.infl(S))} a quarter. Builds fame.` : 'Fame slowly fades.'}</p>
      ${h.lines.rtw ? `<div class="ctl"><label>Clothes left at the end of the season</label>${seg('unsold', [{ name: 'Archive' }, { name: 'Private sale' }, { name: 'Outlet' }], h.unsold)}<p class="sub">${['You lose the money, not the image.', 'Friends of the house get 30% back into your till.', 'Half the money back, and everyone sees it.'][h.unsold]}</p></div>` : ''}
      ${h.licence ? `<p style="margin-top:12px">Licence: ${money(h.licence.cash)} a quarter for ${h.licence.left} more.</p>` : ''}</div></div></div>
    <h2>Boutiques</h2><p class="sub" style="margin:-6px 0 12px">Running costs ${money(E.storeUpkeep(S, h))} a quarter.</p><div class="regions">${Object.entries(REGIONS).map(([r, R]) => {
      const l = h.stores[r], c = E.storeCost(S, h, r), w = h.works[r];
      return `<div class="panel"><b>${R.name}</b><div class="pips">${[0, 1, 2, 3, 4].map(i => `<i class="${i < l ? 'on' : i === l && w ? 'wip' : ''}"></i>`).join('')}</div><small>${STORE.names[l]}${l >= 5 ? '. Any more would be too much.' : ''}</small>${w ? `<small>${STORE.names[l + 1]}: ${left(w)}</small>` : c ? btn('store:' + r, `${STORE.names[l + 1]}<br>${money(c)}`, S.cash >= c, 'ghost') : ''}</div>`;
    }).join('')}</div>
    ${S.houses.length > 1 ? `<p style="margin-top:30px">${btn('sellhouse', `Sell this house for ${money(E.houseValue(S, h))}`, true, 'link')}</p>` : ''}</div>`;
}
const needs = l => { const b = E.live(l)[0]; if (!l.project && l.products.some(p => p.icon && !p.rest && p.glow < 35)) return true; return !l.project && (!b || b.score < 54) || (l.last && l.last.full && !l.build); };
function inSeason(l) {
  const q = E.quarter(S), n = (q + 1) % 4, good = i => l.products.some(p => p.score >= 45 && E.opt('footwear', 'kind', p.kind).season[i] >= 1.05);
  return good(q) ? good(n) ? 'You have the right shoes for this season and the next.' : `Right for now, but nothing special for ${SEASON[n].toLowerCase()} yet.` : `<span class="bad">Nothing special for ${SEASON[q].toLowerCase()}.</span> Sandals sell in spring and summer, boots in autumn and winter.`;
}
function lineTabs(h) {
  const k = CAT.filter(c => h.lines[c]), on = h.lines[lcat] ? lcat : Object.keys(h.lines)[0];
  return k.length < 2 ? '' : `<div class="chips slide" style="margin-bottom:12px">${k.map(c => btn('line:' + c, CATS[c].name + (needs(h.lines[c]) ? '<i class="dot" title="Needs you"></i>' : ''), true, c === on ? 'on' : '')).join('')}</div>`;
}
function lineCard(h, c) {
  const l = h.lines[c], p = E.plan(S, h, c), best = E.live(l)[0], next = E.live(l).find(x => !x.icon), frag = !!CATS[c].chan, C = CATS[c], list = frag ? CHANNELS : VOLUMES;
  const known = Math.min(1, l.word ? l.word / E.fameOf(S, h, c) : 1), cap = E.capCost(S, l), warn = PRICES[l.price].need > h.D + 6 ? `At desirability ${Math.round(h.D)}, few people accept this price.` : '';
  return `<section class="line"><div class="top"><div class="pic">${best ? pic(best, h.color) + `<b>${esc(best.name)}</b><small>${best.icon ? 'Icon' : quality(best.score)}</small>` : ''}</div>
    <div class="body"><div class="row"><h3>${C.name}</h3>${l.wait >= 1 ? `<small>${Math.round(l.wait)}-month waiting list</small>` : ''}</div><p class="sub">${C.how}</p>
      ${known < 0.9 ? `<p class="sub">Word of mouth: <b>${Math.max(1, Math.round(known * 100))}%</b> of the people who could love it have heard of it. That grows ${Math.round(E.spread(h) * 100)}% a season. Fame and buzz make it faster.</p>` : ''}${l.hurt > 0 ? '<p class="sub bad">A rival’s campaign is hurting sales here.</p>' : ''}
      <div class="ctl"><label>${frag ? 'Where it is sold' : c === 'hotels' ? 'How many rooms you open' : c === 'yachts' ? 'How many clients you say yes to' : 'How many you make'}</label>${seg(`set:${c}:vol`, list, l.vol)}<p class="sub">${frag ? CHANNELS[l.vol].note + (CHANNELS[l.vol].cut ? `, who keep ${Math.round(CHANNELS[l.vol].cut * 100)}%` : '') : VOLUMES[l.vol].note}</p></div>
      <div class="ctl"><label>Price</label>${seg(`set:${c}:price`, PRICES, l.price)}${warn ? `<p class="sub bad">${warn}</p>` : ''}</div>
      ${c === 'beauty' ? `<p class="sub" style="margin-top:10px">Loyal customers: <b>${Math.round(l.loyal * 100)}%</b>. They stay as long as your best product is good.</p>` : ''}${c === 'footwear' ? `<p class="sub" style="margin-top:10px">${inSeason(l)}</p>` : ''}
      <div class="ctl"><label>Craft</label>${seg(`set:${c}:aim`, CRAFTS, l.aim)}<p class="sub">Now ${Math.round(l.craft)} of 100${c === 'watches' ? ` · ${MOVEMENTS[l.move].name.toLowerCase()}` : ''}</p></div>
      <div class="fore"><div><small>People want</small><b>${money(p.want)}</b></div><div><small>You make</small><b>${money(p.make)}</b></div><div><small>Sales</small><b>${money(p.rev)}</b></div><div><small>After making it</small><b>${money(p.rev - p.cost)}</b></div></div>
      ${p.full ? `<p class="sub bad" style="margin-top:8px">The workshop is full. It can make ${money(l.cap)} a quarter.</p>` : ''}
      <div class="acts">${l.project ? `<span class="sub" style="align-self:center">${l.project.type === 'move' ? MOVEMENTS[l.move + 1].name : esc(l.project.o.name) + (l.project.type === 'care' ? ', ' + E.CARE[l.project.o.how].name.toLowerCase() : '')}: ${left(l.project.done)}</span>` : btn(`make:${h.id}:${c}`, c === 'rtw' ? 'Prepare a show' : c === 'hotels' ? 'Open a hotel' : c === 'yachts' ? 'Design a yacht' : `Create a${/^[aeiou]/.test(C.one) ? 'n' : ''} ${C.one}`)}${l.build ? `<span class="sub" style="align-self:center">Bigger workshop: ${left(l.build.done)}</span>` : btn(`expand:${c}`, `Bigger workshop (${money(cap)})`, S.cash >= cap, 'ghost')}</div>
    </div></div>
    ${c !== 'rtw' && l.products.length ? `<div class="goods">${[...l.products].sort((a, b) => b.icon - a.icon || b.score - a.score).map(x => `<div class="good1">${pic(x, h.color)}<b>${esc(x.name)}</b><br><small>${x.icon ? '★ ' + shine(x) : x.score < 48 && S.q - x.born > 8 ? 'Out of fashion' : quality(x.score) + ' ' + Math.round(x.score)}</small>${!x.icon && x.pts > 0.5 && x.score >= 58 && x === next ? `<div class="track" title="On the way to becoming an icon"><i style="width:${Math.min(100, x.pts / E.ICON_AT * 100)}%"></i></div><small>becoming an icon</small>` : ''}</div>`).join('')}</div>` : ''}</section>`;
}
function people(h) {
  const d = h.designer, t = E.stale(S, d || { self: true, since: 0 });
  return `<div class="panel">${d ? `<div class="row"><h3>${esc(d.name)}</h3><small>${STYLES[d.style]}</small></div><p>Talent ${d.talent}${t > 1 ? `, <span class="bad">${Math.round(t)} lost to routine</span>` : ''}${d.self ? '' : ` · ${money(E.designerFee(S, h, d))} a quarter`}</p>${d.self ? '' : `<div class="acts">${btn('fire', 'Part ways', true, 'ghost')}</div>`}` : '<p>The studio team is designing by itself, and it shows. A creative director makes every new creation better.</p>'}</div>
    <p class="label" style="margin-bottom:4px">Looking for a house</p><table>${S.designers.map(x => `<tr><td><b>${esc(x.name)}</b><br><small>Talent ${x.talent} · ${STYLES[x.style]}${x.style === h.style ? ', like the house' : ''}${x.style === S.mood ? ', in fashion' : ''}</small></td><td>${btn('hire:' + x.id, `Hire<br><small style="color:inherit">${money(E.designerFee(S, h, x) * 2)}</small>`, S.cash >= E.designerFee(S, h, x) * 2, 'ghost')}</td></tr>`).join('')}</table>
    <p class="sub">You pay two quarters to sign them. Then about ${S.designers.length ? money(Math.min(...S.designers.map(x => E.designerFee(S, h, x)))) + ' to ' + money(Math.max(...S.designers.map(x => E.designerFee(S, h, x)))) : ''} a quarter.</p>`;
}

/* ---------- creating ---------- */
function openMake(id, cat) {
  hid = id; lcat = cat; const h = cur(), l = h.lines[cat]; if (!l || l.project) return;
  make = { cat, kind: cat === 'watches' ? 'dress' : S.bagMood, leather: 'calf', notes: ['Bergamot', 'Rose', 'Sandalwood'], theme: S.themes[0][0], scale: 0, name: '' };
  if (MAKE[cat]) { const o = E.suggest(S, h, cat) || { kind: MAKE[cat].kind[0].id, alt: MAKE[cat].alt[0].id }; make.kind = o.kind; make.alt = cat === 'accessories' || cat === 'beauty' || cat === 'writing' ? o.alt : MAKE[cat].alt[0].id; }
  drawMake();
}
function drawMake() {
  if (!S.themes.some(x => x[0] === make.theme)) make.theme = S.themes[0][0];
  const h = cur(), l = h.lines[make.cat], c = make.cat, cost = E.launchCost(S, h, c, make), ok = E.canLaunch(S, h, c, make);
  const kind = c === 'fragrance' ? E.family(make.notes[2]) : c === 'rtw' ? S.themes.find(t => t[0] === make.theme)[1] : make.kind;
  let body = '', time = 2;
  if (c === 'watches') { time = WATCHES.find(w => w.id === make.kind).time; body = `<p class="label">The watch</p><div class="chips">${WATCHES.map(w => btn('mk1:kind:' + w.id, w.name, l.move >= w.need, make.kind === w.id ? 'on' : '')).join('')}</div>${WATCHES.some(w => w.need > l.move) ? `<p class="sub">Your ${MOVEMENTS[l.move].name.toLowerCase()} can’t do everything yet.</p>` : ''}${l.move < 3 ? `<div class="acts">${btn('move', `Develop instead: ${MOVEMENTS[l.move + 1].name.toLowerCase()} (${money(E.moveCost(S, h))}, ${MOVEMENTS[l.move + 1].time} quarters)`, S.cash >= E.moveCost(S, h), 'ghost')}</div>` : ''}`; }
  if (c === 'bags') body = `<p class="label">The shape</p><div class="chips">${BAGS.map(b => btn('mk1:kind:' + b.id, b.name, true, make.kind === b.id ? 'on' : '')).join('')}</div><p class="sub">${make.kind === S.bagMood ? 'The shape of the year.' : BAGS.find(b => b.id === make.kind).icon > 1.2 ? 'Classic shapes like this one become icons fastest.' : 'Not the shape of the year.'}</p><p class="label">The leather</p><div class="chips">${LEATHERS.map(x => btn('mk1:leather:' + x.id, x.name, h.D >= x.need, make.leather === x.id ? 'on' : '')).join('')}</div>${h.D < 50 ? '<p class="sub">The best exotic tanneries only work with houses above 50 desirability.</p>' : ''}`;
  if (c === 'fragrance') { const v = E.scent(S, make.notes); body = `<p>People want <b>${FAMILIES[S.family]}</b> this year.</p>${['top', 'heart', 'base'].map((k, i) => `<p class="label">${['First impression', 'The heart', 'What stays on the skin'][i]}</p><div class="chips">${NOTES[k].map(n => btn(`mk2:${i}:${n[0]}`, n[0], true, make.notes[i] === n[0] ? 'on' : '')).join('')}</div>`).join('')}<p style="margin-top:12px">On the paper strip: <b class="${v >= 7 ? 'good' : v < 0 ? 'bad' : ''}">${v >= 14 ? 'they sing together' : v >= 7 ? 'pleasant and balanced' : v >= 0 ? 'a little flat' : 'they fight each other'}</b></p>`; }
  if (c === 'rtw') { time = E.quarter(S) % 2 === 0 ? 1 : 2; body = `<p>Fashion wants <b>${STYLES[S.mood].toLowerCase()}</b> right now. ${esc(h.name)} is ${STYLES[h.style].toLowerCase()} at heart.</p><p class="label">The theme</p><div class="chips">${S.themes.map(t => btn('mk1:theme:' + t[0], `${t[0]} <small style="color:inherit;opacity:.75">${STYLES[t[1]].toLowerCase()}</small>`, true, make.theme === t[0] ? 'on' : '')).join('')}</div><p class="label">The show</p>${seg('mk3', SHOWS, make.scale)}<p class="sub">${SHOWS[make.scale].note}</p>`; }
  if (MAKE[c]) {
    const m = MAKE[c], had = k => m.place && l.products.some(p => p.kind === k), hint = x => [x.cost >= 1.35 ? (x.cost >= 2.4 ? 'very expensive' : 'expensive') : x.cost <= 0.8 ? 'cheap' : '', x.up >= 5 ? 'much better' : x.up >= 2 ? 'better' : x.up <= -2 ? 'simpler' : '', x.icon >= 1.4 ? 'could become an icon' : '', x.wait ? `takes ${(m.time + x.wait) / 4} years` : '', x.sell ? 'sells more, looks cheaper' : '', x.fade ? 'goes out of fashion fast' : '', x.fame ? 'brings fame' : '', x.season ? (x.season[1] > 1.2 ? 'for spring and summer' : x.season[3] > 1.2 ? 'for autumn and winter' : 'all year') : ''].filter(Boolean).join(', ');
    const K = E.opt(c, 'kind', make.kind), X = E.opt(c, 'alt', make.alt), wants = m.hot ? wish(c) : c === 'footwear' ? `Fashion wants <b>${STYLES[S.mood].toLowerCase()}</b>.` : `This year’s harvest is <b>${harvest(S.harvest)}</b>.`;
    time = E.makeTime(S, c, make);
    body = `<p>${wants}${c === 'jewelry' ? ` Stones are <b>${S.stones < 0.85 ? 'cheap' : S.stones > 1.2 ? 'expensive' : 'at a normal price'}</b>.` : ''}</p>
      <p class="label">${m.asks[0]}</p><div class="chips">${m.kind.map(k => btn('mk1:kind:' + k.id, k.name, h.D >= k.need && !had(k.id), make.kind === k.id ? 'on' : '')).join('')}</div><p class="sub">${K.id === 'high' ? 'Sold to a private client straight away. The better it is, the more they pay.' : hint(K) ? hint(K).replace(/^./, x => x.toUpperCase()) + '.' : ''}${m.kind.some(k => k.need > h.D) ? ` ${m.kind.filter(k => k.need > h.D).map(k => `${k.name} needs ${k.need} desirability`).join(', ')}.` : ''}</p>
      <p class="label">${m.asks[1]}</p><div class="chips">${m.alt.map(k => btn('mk1:alt:' + k.id, k.name, true, make.alt === k.id ? 'on' : '')).join('')}</div><p class="sub">${hint(X) ? hint(X).replace(/^./, x => x.toUpperCase()) + '.' : ''}</p>`;
  }
  show(`<div style="${tint(h.color)}"><div class="wash"><div class="art">${A.draw(c, kind, h.color, MAKE[c] ? make.alt : make.leather)}</div></div><h2>${c === 'rtw' ? 'A new show' : `A new ${CATS[c].one}`}</h2>${body}
    ${c === 'rtw' ? '' : `<label class="label" for="pn" style="display:block">Its name</label><input type="text" id="pn" maxlength="24" placeholder="Or leave it to us" value="${esc(make.name)}" autocomplete="off">`}
    <div class="acts" style="margin-top:20px">${btn('domake', `${c === 'rtw' ? 'Send out the invitations' : 'Create it'} (${money(cost)}, ${time} ${time === 1 ? 'quarter' : 'quarters'})`, ok && S.cash >= cost)}${btn('close', 'Not now', true, 'ghost')}</div></div>`);
}

/* ---------- the museum ---------- */
function viewMuseum() {
  const all = S.houses.flatMap(h => Object.values(h.lines).flatMap(l => l.products.filter(p => p.icon).map(p => ({ h, l, p })))).sort((a, b) => a.h.auto - b.h.auto || a.p.glow - b.p.glow);
  return `<h2>Your icons</h2><p class="lead">An icon is never finished. Left alone, it slowly becomes a memory. Make too much of it, and it goes faster.</p>
    ${all.length ? `<div class="cases">${all.map(({ h, l, p }) => { const b = E.round(S, p), age = S.q - p.born, act = how => { const c = E.careCost(S, h, p.cat, how), ok = E.careReady(S, p, how); return btn(`care:${h.id}:${p.cat}:${p.id}:${how}`, `${E.CARE[how].name}<br><small>${l.project ? 'the workshop is busy' : !ok ? 'too soon' : money(c)}</small>`, ok && !l.project && !p.rest && S.cash >= c, 'ghost'); };
      return `<div class="case ${p.rest ? 'rest' : ''}" style="${tint(h.color)}"><div class="glass">${pic(p, h.color)}</div><b>${esc(p.name)}</b><small>${esc(h.name)}, ${1990 + Math.floor(p.born / 4)}${h.auto ? ' · cared for by the manager' : ''}</small><div class="track"><i style="width:${p.glow}%"></i></div><small>${shine(p)}${b ? '. <b>A round birthday: the perfect moment for an anniversary</b>' : ''}</small><div class="acts">${p.rest ? '' : act('reissue') + act('redesign')}${btn(`care:${h.id}:${p.cat}:${p.id}:rest`, p.rest ? 'Bring it back<br><small>on sale again</small>' : 'Let it rest<br><small>not for sale, slowly recovers</small>', true, 'ghost')}</div></div>`; }).join('')}</div>
    <p class="sub" style="margin-top:14px">An anniversary edition is safe, and works twice as well around a tenth, twentieth or thirtieth birthday. Modernising can make an icon young again or upset everyone. A better creative director helps.</p>`
    : '<div class="panel"><p>The glass cases are empty. Make something good, keep it a little hard to get, and give it time.</p></div>'}
    ${S.hall.length ? `<h2>Things we loved</h2><div class="goods" style="border:0;padding:0">${[...S.hall].reverse().map(p => `<div class="good1 old">${pic(p, p.color)}<b>${esc(p.name)}</b><br><small>${esc(p.house)}<br>${1990 + Math.floor(p.born / 4)} to ${1990 + Math.floor(p.end / 4)}</small></div>`).join('')}</div>` : ''}
    <h2>On the cover</h2>${S.covers.length ? `<div class="covers">${[...S.covers].reverse().map(c => Scene.cover(c, pic(c.p, c.color))).join('')}</div>` : '<p class="sub">Every winter, Avenue magazine chooses its cover. The first one comes after your first winter.</p>'}`;
}

/* ---------- rivals ---------- */
const mood = v => v >= 60 ? 'Almost a friend' : v >= 25 ? 'On good terms' : v > -20 ? 'Polite' : v > -50 ? 'Offended' : 'At war with you';
function bosses(rk) {
  return `<h2>The people across the avenue</h2><div class="bosses">${Object.entries(GROUPS).map(([g, G]) => { const R = S.rivals[g], v = rk.find(x => x.name === g), can = E.canTalk(S, g) && !!v; return `<div class="panel ${R.mood <= -50 ? 'foe' : ''}"><small>${esc(g)}${v ? ' · ' + money(v.value) : ''}</small><h3>${G.boss}</h3><p class="sub">${G.line}</p><p style="margin-top:8px"><b>${mood(R.mood)}</b><br><small>${NATURES[G.nature]}</small></p><div class="moodbar"><i style="left:${(R.mood + 100) / 2}%"></i></div><div class="acts">${btn('peace:' + g, `Dinner<br><small>${money(E.peaceCost(S))}</small>`, can && S.cash >= E.peaceCost(S), 'ghost')}${btn('take:' + g, `Steal a designer<br><small>${money(E.stealCost(S))}</small>`, can && S.cash >= E.stealCost(S), 'ghost')}</div>${!can && v ? '<small>Give it a year before you call again.</small>' : ''}</div>`; }).join('')}</div>
    <p class="sub" style="margin-top:10px">On good terms, a group leaves you alone and sells its houses for less. At war, it attacks far more often and sells you nothing. The people are invented.</p>`;
}

function viewRivals() {
  const m = E.allMass(S), total = E.market(S, mcat);
  const rows = [...S.brands.filter(b => b.owner !== 'you' && E.B[b.i][5][mcat]).map(b => ({ name: E.nameOf(b), v: total * E.brandPull(b, mcat) / m[mcat] })), ...S.houses.filter(h => h.lines[mcat]).map(h => ({ name: h.name, v: h.lines[mcat].last ? h.lines[mcat].last.rev : 0, you: true, c: h.color }))].sort((a, b) => b.v - a.v);
  const top = rows.slice(0, 8), mine = rows.filter(r => r.you && !top.includes(r)), max = Math.max(top[0].v, 1);
  const rk = E.ranking(S), me = rk.findIndex(x => x.you);
  const buys = S.brands.filter(b => b.owner !== 'you' && E.B[b.i][5][mcat] >= 0.3).map(b => ({ b, a: E.askPrice(S, b, m) })).sort((x, y) => (y.a.open - x.a.open) || (x.a.price - y.a.price));
  const row = (r, i) => `<tr class="${r.you ? 'you' : ''}" ${r.c ? `style="${tint(r.c)}"` : ''}><td style="width:34px">${i + 1}</td><td>${esc(r.name)}<div class="share" style="width:${Math.max(0.5, r.v / max * 100)}%"></div></td><td>${money(r.v)}</td></tr>`;
  return `${bosses(rk)}<div class="cols" style="margin-top:30px"><div><h2>Who sells the most</h2><div class="chips slide">${CAT.map(c => btn('mcat:' + c, CATS[c].name, true, c === mcat ? 'on' : '')).join('')}</div><table>${top.map(row).join('')}${mine.map(r => row(r, rows.indexOf(r))).join('')}</table>
    <h2>Houses you could buy in ${CATS[mcat].name.toLowerCase()}</h2><p class="sub" style="margin:-6px 0 8px">Independents sell for a fair premium. Groups ask double. The proudest families wait until you are somebody.${S.houses.length >= 12 ? ' <b>You own twelve houses. Sell one before you buy another.</b>' : ''}</p>
    <table>${buys.slice(0, 14).map(({ b, a }) => `<tr><td><b>${E.nameOf(b)}</b><br><small>${b.owner ? 'Owned by ' + b.owner : a.proud ? 'A proud family' : 'Independent'} · desirability ${Math.round(b.D)} · ${CAT.filter(c => E.B[b.i][5][c] >= 0.3).map(c => CATS[c].name.toLowerCase()).join(', ')}${a.ask ? '<br>' + a.ask : ''}</small></td><td>${a.open ? btn('buy:' + b.i, money(a.price), S.cash >= a.price && S.houses.length < 12, 'ghost') : `<small>${money(a.price)}<br>${a.feud ? 'not to you, not after that' : a.ask ? 'has a condition' : 'won’t talk to you yet'}</small>`}</td></tr>`).join('')}</table></div>
  <div><h2>The biggest groups</h2><table>${rk.slice(0, 12).map((r, i) => `<tr class="${r.you ? 'you' : ''}"><td style="width:34px">${i + 1}</td><td>${esc(r.name)}</td><td>${money(r.value)}</td></tr>`).join('')}${me >= 12 ? `<tr class="you"><td>${me + 1}</td><td>${esc(rk[me].name)}</td><td>${money(rk[me].value)}</td></tr>` : ''}</table><p class="sub" style="margin-top:10px">Real names, invented numbers.</p></div></div>`;
}
/* ---------- records ---------- */
function viewRecords() {
  return `<div class="cols"><div><h2>The road to the top</h2><ol class="steps">${STEPS.map((t, i) => `<li class="${S.done.includes(i) ? 'done' : ''}"><span><b>${t.name}</b><br><small>${t.text}</small></span></li>`).join('')}</ol></div>
    <div><h2>You</h2><div class="panel"><h3>${ROLES[S.role].name}</h3><p class="sub">${ROLES[S.role].perk}. ${ROLES[S.role].catch}. ${POWERS[S.role].always}</p><table style="margin-top:8px"><tr><td>Quarters played</td><td>${S.q}</td></tr><tr><td>Highest value</td><td>${money(Math.max(S.best, S.value))}</td></tr><tr><td>Icons created</td><td>${S.icons}</td></tr><tr><td>Shows</td><td>${S.shows}</td></tr>${S.first != null ? `<tr><td>Became number one</td><td>${when(S.first)}</td></tr>` : ''}</table></div>
    ${S.verdict ? `<div class="panel"><small>Your legacy, ${1990 + Math.floor(S.verdict.q / 4)}</small><h3>${VERDICTS[S.verdict.k][0]}, ${S.verdict.score} of 100</h3>${btn('legacy', 'Read it again', true, 'link')}</div>` : '<p class="sub" style="margin-top:12px">In 2040, the world will decide what you leave behind.</p>'}
    <div class="acts">${btn('help', 'How to play', true, 'ghost')}${btn('reset', 'New game', true, 'ghost')}</div></div></div>
    <h2>Achievements, ${S.achieved.length} of ${E.ACHIEVEMENTS.length}</h2><div class="medals">${E.ACHIEVEMENTS.map(a => `<div class="${S.achieved.includes(a[0]) ? '' : 'off'}"><b>${a[1]}</b><br><small>${a[2]}</small></div>`).join('')}</div>`;
}

/* ---------- drawing: patch in place, so scroll and focus survive ---------- */
function morph(a, b) {
  if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName) return a.replaceWith(b);
  if (a.nodeType === 3) { if (a.data !== b.data) a.data = b.data; return; }
  if (a.nodeName === 'svg') { if (a.outerHTML !== b.outerHTML) a.replaceWith(b); return; }
  for (const n of [...a.attributes]) if (!b.hasAttribute(n.name) && !(n.name === 'open' && a.id !== 'why')) a.removeAttribute(n.name);
  for (const n of [...b.attributes]) if (a.getAttribute(n.name) !== n.value) a.setAttribute(n.name, n.value);
  const x = [...a.childNodes], y = [...b.childNodes];
  y.forEach((c, i) => x[i] ? morph(x[i], c) : a.appendChild(c));
  x.slice(y.length).forEach(c => c.remove());
}
function draw() {
  const next = $('#app').cloneNode(false);
  if (!S) next.innerHTML = viewStart();
  else next.innerHTML = `<header><div class="wrap"><a class="back" href="../games/" aria-label="Back to all games">←</a><div class="when"><b>${when(S.q)}</b><small>${S.houses.length > 1 ? `${S.houses.length} houses` : esc(S.houses[0].name)}</small></div>
      <div class="fig"><b>${money(S.cash)}</b><small>cash${lastRep ? ' ' + signed(lastRep.profit) : ''}</small></div><div class="fig"><b>${money(S.value)}</b><small>worth</small></div><button class="mute" data-act="mute" aria-label="${Snd.muted ? 'Turn sound on' : 'Turn sound off'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9z" fill="currentColor"/>${Snd.muted ? '<path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" stroke-width="2"/>' : '<path d="M16 8.500q3 3.500 0 7M18.500 6q5 6 0 12" stroke="currentColor" stroke-width="2" fill="none"/>'}</svg></button></div>
      <div id="bar"><div class="wrap"><nav>${[['group', 'Group'], ['house', S.houses.length > 1 ? 'Houses' : 'House'], ['museum', 'Museum'], ['rivals', 'Rivals'], ['records', 'Records']].map(([k, n]) => `<button class="${tab === k ? 'on' : ''}" data-act="tab:${k}">${n}</button>`).join('')}</nav><button id="end" data-act="end">End ${SEASON[E.quarter(S)].toLowerCase()} ${E.year(S)}</button></div></div></header><main>${{ group: viewGroup, house: viewHouse, museum: viewMuseum, rivals: viewRivals, records: viewRecords }[tab]()}</main>`;
  morph($('#app'), next);
}

/* ---------- dialogs ---------- */
const dlg = $('#dlg');
function show(html) { const y = dlg.scrollTop, was = dlg.open; dlg.innerHTML = html; if (!was) { dlg.showModal(); dlg.scrollTop = 0; } else dlg.scrollTop = y; }
const toasts = []; let toastT = 0;
function toast(t) { if (toasts.length < 6) toasts.push(t); if (!toastT) nextToast(); }
function nextToast() { const t = toasts.shift(), el = $('#toast'); el.classList.toggle('show', !!t); if (!t) { toastT = 0; return; } el.textContent = t; toastT = setTimeout(nextToast, toasts.length ? 1800 : 2800); }
const onward = (label = 'Go on') => `<div class="acts" style="margin-top:20px">${btn('close', label)}</div>`;
function note(n) {
  const h = E.houseOf(S, n.hid), t = h ? tint(h.color) : '';
  if (n.type === 'launch') return `<div style="${t}"><div class="wash"><div class="art">${pic(n.p, h ? h.color : '#161b18')}</div></div><small>${esc(n.house)} presents</small><h2>${esc(n.p.name)}</h2><p><span class="big">${n.p.score}</span> <b>${quality(n.p.score)}</b></p><p>${n.why}</p>${n.sale ? `<p>They paid <b class="good">${money(n.sale)}</b>.</p>` : ''}${n.cat === 'rtw' ? '' : `<p class="sub">${n.p.score >= 58 ? 'Good enough to become an icon one day, if you keep it hard to get.' : ''}</p>`}${onward()}</div>`;
  if (n.type === 'many') return `<h2>A busy season</h2><p>${n.list.length} new creations left the workshops.</p><table>${n.list.map(x => { const k = E.houseOf(S, x.hid); return `<tr><td style="width:58px"><div style="height:46px">${pic(x.p, k ? k.color : '#161b18')}</div></td><td><b>${esc(x.p.name)}</b><br><small>${esc(x.house)} · ${CATS[x.cat].name.toLowerCase()}${x.sale ? ' · sold for ' + money(x.sale) : ''}</small></td><td><b>${x.p.score}</b><br><small>${quality(x.p.score)}</small></td></tr>`; }).join('')}</table>${onward()}`;
  if (n.type === 'icon') return `<div style="${t}"><div class="wash"><div class="art">${pic(n.p, h ? h.color : '#161b18')}</div></div><h2>${esc(n.p.name)} is an icon</h2><p>Nobody calls it a ${kindName(n.p).toLowerCase()} any more. They just say its name. ${esc(n.house)} is more desirable for as long as it shines. Look after it in the museum.</p>${onward('Wonderful')}</div>`;
  if (n.type === 'care') return `<div style="${t}"><div class="wash"><div class="art">${pic(n.p, h ? h.color : '#161b18')}</div></div><small>${esc(n.house)}</small><h2>${esc(n.p.name)}, again</h2><p>${n.text}</p><p><b class="${n.good ? 'good' : 'bad'}">${shine(n.p)}</b></p>${onward()}</div>`;
  if (n.type === 'fade') return `<div style="${t}"><div class="wash old"><div class="art">${pic(n.p, h ? h.color : '#161b18')}</div></div><h2>${esc(n.p.name)} is a memory now</h2><p>Nobody decided it. One season people simply stopped asking. You keep the first one in the museum, behind glass.</p>${onward()}</div>`;
  if (n.type === 'era') { const e = ERAS[n.i]; return `<small>${when(S.q)}. The times are changing</small><h2>${e.name}</h2><p>${e.text}</p>${eraNotes(e)}${onward()}`; }
  if (n.type === 'goal') { const g = POWERS[S.role].goals[n.i]; return `<small>What you secretly wanted</small><h2>${g[0]}</h2><p>${g[1]}. You did it, and everyone who works for you can see it in your face. All your houses gain buzz and heritage.</p>${S.goals.length === 3 ? '<p><b>That was the last one.</b> Whatever happens now, you got what you came for.</p>' : ''}${onward('A quiet moment')}`; }
  if (n.type === 'cover') return `<div class="onecover">${Scene.cover(n.c, pic(n.c.p, n.c.color))}</div>${onward('Put it on the wall')}`;
  if (n.type === 'verdict') return verdict();
  if (n.type === 'step') { const s = STEPS[n.i], x = STEPS.find((_, i) => !S.done.includes(i)); return `<h2>${s.name}</h2>${STEPS[n.i].rank === 1 ? `<p>It is ${when(S.q)}. Nobody in the world of luxury is bigger than you. From one small workshop to the top, in ${S.q} quarters.</p><p>${S.verdict ? 'You can keep playing for as long as you like, or start again as someone else.' : 'Staying there is harder. In 2040, the world will decide what you leave behind.'}</p>` : `<p>You did it: ${s.text.charAt(0).toLowerCase() + s.text.slice(1)}.</p>${x ? `<p><b>Next: ${x.name}.</b> ${x.text}.</p>` : ''}`}${onward()}`; }
  if (n.type === 'rescue') return `<h2>Out of money</h2><p>You couldn’t pay your people, and the bank said no. An investor stepped in and took 10% of your group. You now own ${S.stake}%.</p><p class="sub">Cheaper advertising, fewer shops or a cheaper designer would help. If you fall to 10%, it is over.</p>${onward('I understand')}`;
  return '';
}
const eraNotes = e => {
  const up = [], down = []; for (const c in e.cats || {}) (e.cats[c] > 1 ? up : down).push(CATS[c].name.toLowerCase());
  const t = []; if (e.all) t.push(e.all < 1 ? 'People buy less of everything' : 'People buy more of everything'); if (up.length) t.push('Up: ' + up.join(', ')); if (down.length) t.push('Down: ' + down.join(', '));
  if (e.price) { const m = Math.max(...e.price); t.push(`The best price now: ${PRICES[e.price.lastIndexOf(m)].name.toLowerCase()}`); }
  if (e.asia) t.push('Boutiques in Asia count for much more'); if (e.fame) t.push('Fame sells more than before'); if (e.craft) t.push('Craft makes a house more desirable'); if (e.icons) t.push('Shining icons sell more, and fade more slowly'); if (e.logo) t.push(e.logo > 0 ? 'A loud monogram is forgiven' : 'A loud monogram is embarrassing'); if (e.flood) t.push('Making too much hurts more');
  return t.length ? `<ul class="plain">${t.map(x => `<li>${x}</li>`).join('')}</ul>` : '';
};
function verdict() {
  const v = S.verdict, V = VERDICTS[v.k], names = { size: 'Size', love: 'Desire', craft: 'Craft and heritage', icons: 'Icons', free: 'Independence' }, g = v.score;
  return `<small>${when(v.q)}. Fifty years</small><h2>${V[0]}</h2><p><span class="big">${g}</span> of 100. <b>${g >= 90 ? 'A legend' : g >= 78 ? 'One of the greats' : g >= 62 ? 'A name that will last' : g >= 45 ? 'A respectable life’s work' : 'A footnote, but a stylish one'}</b></p><p>${V[1]}</p>
    <p>Your group was worth ${money(v.value)}, number ${v.rank} in the world.</p><div class="why" style="margin:14px 0">${Object.entries(v.part).map(([k, x]) => `<div><span>${names[k]}</span><span class="b"><i style="left:0;width:${x}%"></i></span><em>${x}</em></div>`).join('')}</div>
    <p class="sub">${S.goals.length} of your 3 secret wishes came true. The shops open again tomorrow: you can keep playing for as long as you like.</p>${onward('Open the shops')}`;
}
function questionBox() {
  const q = E.question(S, S.pending[0]); if (!q) { S.pending.shift(); return next(); }
  const h = E.houseOf(S, S.pending[0].hid), opt = (k, o) => `<button data-act="answer:${k}" class="${k === 'b' ? 'ghost' : ''}" ${k === 'a' && (o[1] > S.cash || S.pending[0].k === 'duel' && S.houses.length >= 12) ? 'disabled' : ''}><span>${o[0]}<small>${o[2] || ''}</small></span><span>${o[1] ? money(o[1]) : o[3] ? '+' + money(o[3]) : ''}</span></button>`;
  show(`${h ? `<div style="width:74px;margin-bottom:12px">${A.box(h.name, h.color)}</div>` : ''}<h2>${q.title}</h2><p>${esc(q.text).replace('{price}', money(q.price || 0))}</p><div class="choices">${opt('a', q.a)}${opt('b', q.b)}</div>`);
}
function next() {
  if (dlg.open || !S) return;
  if (S.over) return show(`<h2>The group is no longer yours</h2><p>Other people own the rest of the shares, and they have asked you to leave. It was worth ${money(S.over.value)} in ${when(S.over.q)}.</p><p>The names on the doors stay. You could start again, perhaps as someone else.</p><div class="acts">${btn('fresh', 'Start again')}</div>`);
  while (queue.length) { const n = queue.shift(), html = note(n); if (html) { Snd.play({ launch: 'launch', many: 'launch', care: 'launch', icon: 'icon', fade: 'sad', rescue: 'sad', era: 'era', goal: 'win', step: n.i === 8 ? 'win' : 'icon', cover: 'page', verdict: 'win' }[n.type]); return show(html); } }
  if (S.pending.length) { Snd.play('ask'); questionBox(); }
}
const HELP = `<h2>How to play</h2><p><b>Each turn is one season.</b> Look at your house, change what you want, then end the season.</p><p><b>Desirability is everything.</b> It decides how many people want you and what they will pay. Craft, good creations, heritage and scarcity raise it. Selling everywhere, discounts and licences bring money now and lower it for years.</p><p><b>Make a little less than people want.</b> A waiting list makes them want it more, and good pieces that are hard to get become icons.</p><p><b>Then grow.</b> Create new pieces, find a good creative director, open boutiques, start new categories, found more houses, and one day buy the famous ones. Each category sells best in its own way, and a house that does everything is loved for nothing.</p><p><b>You are not alone.</b> Rivals launch, copy, steal and attack. Times change, icons get tired, and debt is dangerous in a crash. If you ever own only 10% of your group, it is over. In 2040, the world decides what you leave behind.</p>${onward('Let’s begin')}`;

function endTurn() {
  const r = E.endQuarter(S); if (!r) return next();
  lastRep = r;
  const order = { rescue: 0, era: 0.5, launch: 1, care: 1.5, icon: 2, fade: 2.5, goal: 3, step: 3.5, cover: 4, verdict: 5 }, calm = n => { const h = E.houseOf(S, n.hid); return h && h.auto; };
  let big = r.notes.filter(n => n.type in order && !n.quiet && !((n.type === 'icon' || n.type === 'fade') && calm(n)));
  const made = big.filter(n => n.type === 'launch');
  if (made.length > 2) big = [...big.filter(n => n.type !== 'launch'), { type: 'many', list: made }];   // many at once: one page instead of many
  order.many = 1;
  queue.push(...big.sort((a, b) => order[a.type] - order[b.type]));
  r.notes.forEach(n => {
    if (n.type === 'text' && !n.low) toast(n.text);
    if (n.type === 'icon' && calm(n)) toast(`${n.p.name} by ${n.house} has become an icon`);
    if (n.type === 'fade' && calm(n)) toast(`${n.p.name} by ${n.house} is only a memory now`);
    if (n.type === 'move') toast(`${n.house} has a new movement: ${MOVEMENTS[n.level].name.toLowerCase()}`);
    if (n.type === 'built') toast(`${n.house}: the bigger ${CATS[n.cat].name.toLowerCase()} workshop is open`);
    if (n.type === 'shop') toast(`${n.house} in ${REGIONS[n.region].name}: ${STORE.names[n.level].toLowerCase()}`);
  });
}
function act(str) {
  const [a, x, ...rest] = str.split(':'), y = rest.join(':'), id = +x;
  if (a.startsWith('s') && a !== 'set' && a !== 'store' && a !== 'shares' && a !== 'sellhouse' && a !== 'sellyes') {
    const f = $('#nm'); if (f) setup.name = f.value;
    if (a === 'srole') setup.role = x; else if (a === 'scat') setup.cat = x; else if (a === 'scol') setup.color = D.COLORS[id]; else if (a === 'sstyle') setup.style = x;
    if (dlg.open) return foundBox(); return draw();
  }
  if (a === 'begin') { S = E.newGame({ ...setup, name: ($('#nm').value.trim() || 'Maison').slice(0, 24) }); hid = S.houses[0].id; mcat = setup.cat; tab = 'house'; lastRep = null; queue = []; scrollTo(0, 0); show(HELP); }
  else if (a === 'fresh') { S = null; queue = []; lastRep = null; try { localStorage.removeItem(KEY); } catch (e) { /* private mode */ } dlg.close(); scrollTo(0, 0); return draw(); }
  if (!S) return draw();
  if (a === 'mute') { Snd.toggle(); return draw(); }
  Snd.play(a === 'end' ? 'season' : ['domake', 'expand', 'store', 'hire', 'buyyes', 'foundyes', 'extend', 'sellyes', 'sharesyes', 'mgrhire', 'care', 'peace', 'take'].includes(a) ? 'coin' : 'tap');
  const h = cur();
  if (a === 'tab') { tab = x; scrollTo(0, 0); }
  else if (a === 'house' || a === 'why' || a === 'people') { hid = id; tab = 'house'; openWhy = a === 'why'; draw(); scrollTo(0, a === 'people' ? $('#people').getBoundingClientRect().top + scrollY - 130 : 0); }
  else if (a === 'full') { hid = id; lcat = y; tab = 'house'; scrollTo(0, 0); }
  else if (a === 'end') endTurn();
  else if (a === 'set') { const [k, v] = y.split(':'); E.setLine(S, h.id, x, k, +v); }
  else if (a === 'mk' || a === 'unsold') E.set(S, h.id, a, id);
  else if (a === 'make') return openMake(id, y);
  else if (a === 'mk1' || a === 'mk2' || a === 'mk3') { const f = $('#pn'); if (f) make.name = f.value; if (a === 'mk1') make[x] = y; else if (a === 'mk2') make.notes[id] = y; else make.scale = id; return drawMake(); }
  else if (a === 'domake') { const f = $('#pn'); make.name = f ? f.value : ''; if (E.launch(S, h.id, make.cat, make)) { dlg.close(); toast(make.cat === 'rtw' ? 'The invitations are out' : 'The workshop has started'); } }
  else if (a === 'move') { if (E.develop(S, h.id)) dlg.close(); }
  else if (a === 'expand') E.expand(S, h.id, x);
  else if (a === 'new') return newBox();
  else if (a === 'auto') { if (!h.auto) return managers(h); E.dropManager(S, h.id); toast(`You run ${h.name} yourself again`); }
  else if (a === 'mgrhire') { const m = S.managers.find(q => q.id === id); if (E.hireManager(S, h.id, id)) dlg.close(), toast(`${m.name} now runs ${h.name}`); }
  else if (a === 'power') { if (E.usePower(S, h.id)) toast({ heir: 'The archive is open', artisan: 'You are back at the bench', financier: 'Someone remembers that they owe you', designer: `Fashion wants ${STYLES[S.mood].toLowerCase()} now`, celebrity: 'Your friends are wearing it', merchant: 'The pop-ups are open' }[S.role]); }
  else if (a === 'care') { const [c, pid, how] = y.split(':'); if (E.care(S, id, c, +pid, how) && how !== 'rest') toast('The workshop has started'); }
  else if (a === 'peace') { if (E.peace(S, x)) toast(`A long dinner with ${GROUPS[x].boss}. Things are better now`); }
  else if (a === 'take') { const o = E.steal(S, x); if (o) toast(`${o.d.name}, talent ${o.d.talent}, has left ${E.nameOf(o.b)} and is waiting for your call`); }
  else if (a === 'legacy') show(verdict());
  else if (a === 'extend') { if (E.extend(S, h.id, x)) lcat = x, dlg.close(), toast(`${h.name} is now in ${CATS[x].name.toLowerCase()}`); }
  else if (a === 'store') E.openStore(S, h.id, x);
  else if (a === 'hire') { const d = S.designers.find(q => q.id === id); if (E.hire(S, h.id, id)) toast(`${d.name} joins ${h.name}`); }
  else if (a === 'fire') E.fire(S, h.id);
  else if (a === 'borrow') E.borrow(S, E.credit(S) / 2);
  else if (a === 'repay') E.repay(S, S.loan);
  else if (a === 'shares') show(`<h2>Sell 10% of your group?</h2><p>You get ${money(E.sharePrice(S) * 0.92)} now and keep ${S.stake - 10}%. Buying it back later costs more, the more you grow.</p><div class="acts">${btn('sharesyes', 'Sell 10%')}${btn('close', 'Keep it', true, 'ghost')}</div>`);
  else if (a === 'sharesyes') { E.sellShares(S); dlg.close(); }
  else if (a === 'buyback') E.buyShares(S);
  else if (a === 'found') { setup.name = D.HOUSES.find(n => !S.houses.some(q => q.name === n)) || 'Maison'; setup.color = D.COLORS.find(c => !S.houses.some(q => q.color === c)) || D.COLORS[0]; foundBox(); }
  else if (a === 'foundyes') { const n = E.found(S, { ...setup, name: ($('#nm').value.trim() || 'Maison').slice(0, 24) }); if (n) { hid = n.id; tab = 'house'; dlg.close(); scrollTo(0, 0); } }
  else if (a === 'mcat') mcat = x;
  else if (a === 'line') lcat = x;
  else if (a === 'buy') { const b = S.brands[id], p = E.askPrice(S, b), P = E.PROMISES[E.nameOf(b)]; show(`<h2>Buy ${E.nameOf(b)}?</h2><p>It costs ${money(p.price)}. The house, its workshops, boutiques and people become yours, and you decide what happens next.</p>${P ? `<div class="panel vow"><small>What it asks of its owner</small><p><i>${P.text}</i></p></div>` : ''}<div class="acts">${btn('buyyes:' + id, `Buy for ${money(p.price)}`, S.cash >= p.price)}${btn('close', 'Not now', true, 'ghost')}</div>`); }
  else if (a === 'buyyes') { const n = E.acquire(S, id); if (n) { hid = n.id; tab = 'house'; dlg.close(); scrollTo(0, 0); toast(`${n.name} is yours. ${n.mgr.name} runs it until you take over`); } }
  else if (a === 'sellhouse') show(`<h2>Sell ${esc(h.name)}?</h2><p>You get ${money(E.houseValue(S, h))}, and the house is gone from your group.</p><div class="acts">${btn('sellyes', 'Sell it')}${btn('close', 'Keep it', true, 'ghost')}</div>`);
  else if (a === 'sellyes') { E.sellHouse(S, h.id); hid = S.houses[0].id; dlg.close(); }
  else if (a === 'answer') { if (E.answer(S, x)) dlg.close(); }
  else if (a === 'close') dlg.close();
  else if (a === 'help') show(HELP);
  else if (a === 'reset') show(`<h2>Start a new game?</h2><p>This closes your group for good. You can pick another role.</p><div class="acts">${btn('fresh', 'New game')}${btn('close', 'Keep playing', true, 'ghost')}</div>`);
  if (!E.houseOf(S, hid)) hid = S.houses[0].id;
  S.value = E.groupValue(S);
  E.checkAchievements(S).forEach(g => toast(`${g[1]}: ${g[2]}`));
  save(); draw(); next();
}
function managers(h) {
  show(`<h2>Who should run ${esc(h.name)}?</h2><p class="sub">They create, enlarge workshops, open shops, look after icons and find designers. The better the manager, the better their decisions. Everybody has one weakness.</p><table>${S.managers.map(m => `<tr><td><b>${esc(m.name)}</b><br><small>Skill ${m.skill}. ${FLAWS[m.flaw].name}: ${FLAWS[m.flaw].note}</small></td><td>${btn('mgrhire:' + m.id, `Hire<br><small style="color:inherit">${(E.managerFee(m) * 100).toFixed(1)}% of sales</small>`, true, 'ghost')}</td></tr>`).join('')}</table>${onward('Not now')}`);
}
function newBox() {
  const h = cur();
  show(`<h2>What should ${esc(h.name)} try next?</h2><p class="sub">You have ${money(S.cash)}.</p><div class="next">${CAT.filter(c => !h.lines[c]).map(c => { const k = E.lineCost(S, h, c), low = h.D < (CATS[c].need || 0); return `<button class="pick" data-act="extend:${c}" ${low || S.cash < k ? 'disabled' : ''}><span class="art">${sample(c, h.color)}</span><b>${CATS[c].name}</b><small>${low ? `Needs ${CATS[c].need} desirability` : money(k)}</small></button>`; }).join('')}</div>${onward('Not now')}`);
}
function foundBox() { show(`<h2>Found a new house</h2><p class="label">What does it make?</p><div class="chips">${OPENING.map(c => btn('scat:' + c, CATS[c].name, true, setup.cat === c ? 'on' : '')).join('')}</div>${houseForm(setup)}<div class="acts" style="margin-top:20px">${btn('foundyes', `Found it (${money(E.foundCost(S))})`, S.cash >= E.foundCost(S))}${btn('close', 'Not now', true, 'ghost')}</div>`); }

document.addEventListener('click', e => { const t = e.target.closest('[data-act]'); if (t && !t.disabled) act(t.dataset.act); });
document.addEventListener('input', e => { if (e.target.id === 'nm') { setup.name = e.target.value; const b = $(dlg.open ? '#dlg #boxview' : '#boxview'); if (b) b.innerHTML = A.box(setup.name || 'M', setup.color); } });
document.addEventListener('toggle', e => { if (e.target.id === 'why') openWhy = e.target.open; }, true);
dlg.addEventListener('close', () => setTimeout(() => { draw(); next(); }, 0));
draw(); next();
window.maison = { get state() { return S; }, act, draw };
})();
