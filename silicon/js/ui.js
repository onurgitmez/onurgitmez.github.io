(function () {
const E = window.Engine, D = window.Data, M = window.Sound, A = window.Art;
const { PARTS, TYPES, GROUPS, FEATURES, MATERIALS, COLORS, PRICES, CAMPAIGNS, ROLES, DEPTS, REGIONS, SOFTWARE, ERAS, PRESS, STEPS, EVENTS, WEEKS } = D;
const KEY = 'silicon_v1', $ = q => document.querySelector(q);
let S = null, tab = 'home', speed = 0, des = null, lname = '', role = 'engineer', bag = 0, pressing = false, stale = false, gone = false, lp = 2, lc = 0, filt = 'all';
try { const raw = localStorage.getItem(KEY); S = raw ? E.restore(JSON.parse(raw)) : null; } catch (e) { S = null; }
const save = () => { if (S && !gone) try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* private mode */ } };
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const num = n => { n = Math.round(n); for (const [v, u] of [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e4, 'K']]) if (Math.abs(n) >= v) { const x = n / (u === 'K' ? 1e3 : v); return x.toFixed(Math.abs(x) >= 100 ? 0 : 1).replace(/\.0$/, '') + u; } return n.toLocaleString('en-US'); };
const usd = n => (n < 0 ? '-$' : '$') + num(Math.abs(n));
const btn = (act, label, on = true, cls = '') => `<button class="${cls}" data-act="${act}" ${on ? '' : 'disabled'}>${label}</button>`;
const seg = (act, names, cur, cls = '') => `<span class="seg ${cls}">${names.map((n, i) => `<button data-act="${act}:${i}" class="${i === cur ? 'on' : ''}">${n}</button>`).join('')}</span>`;
const bar = (v, low) => `<div class="bar"><i class="${low ? 'low' : ''}" style="width:${Math.max(2, Math.min(100, v))}%"></i></div>`;
const pic = (it, y) => `<div class="pic">${A.draw(it.type, { year: y || E.year(S), dials: it.dials, color: COLORS[it.col][1], mat: it.mat })}</div>`;
const when = w => { const y = D.START + Math.floor(w / WEEKS), m = Math.floor((w % WEEKS) / 4); return `${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m]} ${y}`; };
const weeks = n => n >= 52 ? `${(n / 48).toFixed(1)} years` : `${n} week${n === 1 ? '' : 's'}`;
const score = q => `<span class="score ${q >= 75 ? 'hi' : q < 45 ? 'lo' : ''}">${Math.round(q)}</span>`;
const plural = k => { const n = TYPES[k].name; return /s$/.test(n) ? n : n + (/ch$/.test(n) ? 'es' : 's'); };
const it = id => S.items.find(x => x.id === +id);

/* ---------- start ---------- */
const viewStart = () => `<div class="start"><h2>It is 1977</h2><p>You have $24,000, a soldering iron and a small workshop full of parts. Buy parts, put them together and sell your first device. Later you can make the parts yourself, and one day your name could be on everything from phones to robots.</p>
  <label for="nm"><b>Name of your company</b></label><input type="text" id="nm" maxlength="20" value="Silicon Works"><h2>Who are you?</h2><div class="roles">${Object.entries(ROLES).map(([k, r]) => `<button class="card ${k === role ? 'on' : ''}" data-act="role:${k}"><h3>${r.icon} ${r.name}</h3><span class="sub">${r.text}</span><span class="good">+ ${r.plus}</span><span class="bad">− ${r.minus}</span></button>`).join('')}</div>${btn('begin', 'Start the company')}</div>`;

/* ---------- company ---------- */
function spark(h) { if (!h || h.length < 3) return ''; const m = Math.max(...h, 1); return `<svg class="spark" viewBox="0 0 100 26" preserveAspectRatio="none" aria-hidden="true"><polyline points="${h.map((v, i) => `${(i / (h.length - 1) * 100).toFixed(1)},${(25 - v / m * 23).toFixed(1)}`).join(' ')}" fill="none" stroke="#b8f04a" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`; }
function itemCard(x) {
  const t = TYPES[x.type]; let b;
  if (x.stage === 'dev') b = `<div class="sub">In development, ${weeks(Math.max(0, x.weeks - x.done))} left</div>${bar(x.done / x.weeks * 100)}`;
  else if (x.stage === 'ready') b = `<div class="sub">Prototype ready. ${x.bugs > 12 ? '<span class="bad">Full of bugs</span>' : x.bugs > 5 ? 'Some bugs left' : x.bugs > 1.5 ? 'A few small bugs' : '<span class="good">Works perfectly</span>'}. Testing continues until you launch.</div><div class="foot">${btn('launch:' + x.id, 'Launch…')}${btn('stop:' + x.id, 'Cancel', true, 'ghost')}</div>`;
  else { const old = E.rate(S, x).q; b = `<div class="row"><span>${num(x.last || 0)} <span class="sub">a week at $${x.price.toLocaleString('en-US')}</span></span><span class="${x.gain >= x.spent ? 'good' : 'bad'}">${usd(x.gain - x.spent)}</span></div>${spark(x.h)}<div class="sub">${num(x.sold)} sold.${old < x.score - 14 ? ' <span class="gold">Getting old</span>' : ''}</div><div class="foot">${btn('next:' + x.id, 'Make the next one', E.canMake(S, x.type) && E.openTypes(S).includes(x.type))}${btn('cut:' + x.id, '−15% price', x.price * E.keep(S) * 0.85 > x.cost, 'ghost')}${btn('stop:' + x.id, 'Stop', true, 'ghost')}</div>`; }
  return `<div class="card prod">${pic(x, D.START + (x.born || S.week) / WEEKS)}<div><div class="row"><div><h3>${esc(x.name)}</h3><div class="sub">${t.name}</div></div>${x.score ? score(x.score) : ''}</div>${b}</div></div>`;
}
function goalCard() { const g = STEPS[S.step]; if (!g) return '<div class="card"><h3>🏆 You run the biggest tech company in the world</h3><div class="sub">Keep going. The robots are coming.</div></div>'; const v = E.progress(S, g.k), p = g.k === 'rank' ? (12 - v) / (12 - g.at) : g.at > 1e4 ? Math.log10(1 + v) / Math.log10(g.at) : v / g.at; return `<div class="card"><div class="row"><h3>Next goal: ${g.t}</h3><span class="sub">${S.step + 1} of ${STEPS.length}</span></div>${bar(p * 100)}</div>`; }
function chart() { const d = S.years.slice(-20); if (d.length < 2) return ''; const m = Math.max(...d.map(x => x[1]), 1); return `<h2>Year by year</h2><table><tr><th>Year</th><th>Sales</th><th>Left over</th></tr>${d.slice(-6).reverse().map(x => `<tr><td>${x[0]}</td><td>${usd(x[1])}</td><td class="${x[2] < 0 ? 'bad' : ''}">${usd(x[2])}</td></tr>`).join('')}</table>`; }
function viewHome() {
  const dev = S.items.filter(x => x.stage === 'dev' || x.stage === 'ready'), live = S.items.filter(x => x.stage === 'sale').sort((a, b) => (b.last || 0) * b.price - (a.last || 0) * a.price), era = ERAS[E.eraOf(E.year(S))], free = E.projects(S) - E.busy(S);
  return `<div class="now" id="now">${nowBar()}</div>${goalCard()}
  ${E.poor(S) || S.job ? `<div class="card" style="margin-top:10px"><h3>📻 Repair radios for the neighbours</h3><div class="sub">${S.job ? `${S.job} more weeks, $1,500 a week.` : 'Money is tight. Six weeks of work pays $9,000.'}</div>${S.job ? '' : `<div class="foot">${btn('repairs', 'Take the job')}</div>`}</div>` : ''}
  <h2>In the workshop</h2><div class="grid">${dev.map(itemCard).join('')}${free > 0 ? `<div class="card"><h3>${free === 1 ? 'Your team is free' : `Room for ${free} projects`}</h3><div class="sub">${era[2]} ${era[1]}. ${dev.length || live.length ? 'What comes next?' : 'Start with something simple, like a calculator or a computer kit.'}</div><div class="foot">${btn('tab:create', 'Design a device')}</div></div>` : ''}</div>
  ${live.length ? `<h2>In the shops</h2><div class="grid">${live.map(itemCard).join('')}</div>` : ''}${chart()}
  <h2>News</h2><div class="card"><ul class="news">${S.news.slice(0, 9).map(n => `<li><span>${n[1]}</span><span>${esc(n[2])}</span><time>${when(n[0])}</time></li>`).join('') || '<li>Quiet in the workshop.</li>'}</ul></div>`;
}
const nowBar = () => `<div><b>${usd(E.yearRev(S))}</b>sales a year</div><div><b class="${E.yearGain(S) < 0 ? 'bad' : ''}">${usd(E.yearGain(S))}</b>left over</div><div><b>${num(E.users(S))}</b>in use</div><div><b>#${E.rank(S)}</b>in the world</div>`;

/* ---------- create ---------- */
function trend(k) { const y = E.year(S), a = E.world(k, y), b = E.world(k, y + 3); return b > a * 1.35 ? '<span class="good">growing fast</span>' : b > a * 1.05 ? '<span class="good">growing</span>' : b < a * 0.6 ? '<span class="bad">dying</span>' : b < a * 0.93 ? 'shrinking' : 'steady'; }
const guru = k => { const x = E.skill(S, k); return x < 0.15 ? 'New to you' : x < 0.45 ? 'Beginner' : x < 0.7 ? 'Experienced' : x < 0.88 ? 'Expert' : 'Master'; };
function viewCreate() {
  if (des) return viewDesign();
  const y = E.year(S), open = E.openTypes(S), soon = Object.keys(TYPES).filter(k => TYPES[k].year > y && TYPES[k].year < y + 4); let h = '';
  for (const g in GROUPS) { const l = open.filter(k => TYPES[k].group === g); if (!l.length) continue; h += `<h2>${GROUPS[g]}</h2><div class="types">${l.map(k => { const t = TYPES[k], ok = E.canMake(S, k), d = E.draft(S, k), c = E.devCost(S, d); return `<button class="type" data-act="design:${k}" ${ok ? '' : 'disabled'}>${pic(d)}<h3>${t.name}</h3><span class="sub">${ok ? `World market ${usd(E.world(k, y))}, ${trend(k)}` : `Make your own ${PARTS[t.own].name.toLowerCase()} first`}</span><span class="sub">${ok ? `${guru(k)} · <span class="${c > S.cash ? 'bad' : ''}">from ${usd(c)}</span>` : ''}</span></button>`; }).join('')}</div>`; }
  return `<h2>What will you make?</h2><p class="note">${E.projects(S) - E.busy(S) > 0 ? 'Big markets cost more to enter. The more often you make something, the better you get at it.' : 'Your team is busy. Finish a project first, or grow your engineering department.'}</p>${h}${soon.length ? `<p class="note" style="margin-top:14px">Engineers are talking about: ${soon.map(k => `${TYPES[k].icon} ${plural(k).toLowerCase()}`).join(', ')}.</p>` : ''}`;
}
function viewDesign() {
  const d = des, t = TYPES[d.type], y = E.year(S), r = E.rate(S, d), c = E.devCost(S, d), cost = E.unitCost(S, d), feats = E.featsFor(S, d.type), max = E.slots(y), f = E.forecast(S, d, 2);
  const parts = Object.keys(t.parts).map(p => { const g = d.parts[p], ch = E.options(S, d.type, p), i = ch.indexOf(g), own = E.makes(S, p, g); return `<div class="part"><div><b>${PARTS[p].icon} ${E.genName(p, g)}</b><div class="sub">${PARTS[p].name}, ${own ? '<span class="gold">made by you</span>' : 'bought'}, ${usd(E.typical(d.type, y) * t.parts[p] / Object.values(t.parts).reduce((a, b) => a + b, 0) * 0.42 * E.partCost(S, p, g))} each</div></div><span class="step"><button class="ghost" data-act="part:${p}:-1" ${i > 0 ? '' : 'disabled'} aria-label="Cheaper ${PARTS[p].name}">−</button><button class="ghost" data-act="part:${p}:1" ${i < ch.length - 1 ? '' : 'disabled'} aria-label="Better ${PARTS[p].name}">+</button></span>${bar(r.P[p], r.P[p] < 38)}</div>`; }).join('');
  const mats = MATERIALS.map((m, i) => E.matOk(m, y) ? `<button class="gchip ${i === d.mat ? 'on' : ''}" data-act="mat:${i}">${m.name}</button>` : '').join('');
  return `<div class="row" style="padding-top:8px">${btn('undesign', '← All devices', true, 'ghost')}<span class="chip">${guru(d.type)}</span></div><h2>${t.icon} ${d.from ? `The next ${esc(d.line)}` : `New ${t.name.toLowerCase()}`}</h2>
  <div class="design"><div class="bench stack"><div class="card">${pic(d)}<div class="facts"><div><b class="${r.q >= 70 ? 'good' : r.q < 45 ? 'bad' : ''}">${Math.max(1, Math.round(r.q - 6))}–${Math.min(99, Math.round(r.q + 3))}</b>likely score</div><div><b>${usd(cost)}</b>to make</div><div><b>${usd(E.typical(d.type, y))}</b>usual price</div></div>
    <div class="sub">${r.notes.slice(0, 4).map(n => `<div class="${n[1] > 0 ? 'good' : 'bad'}">${n[1] > 0 ? '+' : '−'} ${n[0]}</div>`).join('') || 'A solid, ordinary device.'}</div><div class="sub">At the usual price you might sell about ${num(f.units)} in the first year${f.each > 0 ? ` and keep ${usd(f.each)} from each` : ', <span class="bad">at a loss</span>'}.</div></div></div>
  <div class="stack"><div class="card"><h3>What is inside</h3><div class="sub">Better parts cost more. A weak part drags the rest down.</div>${parts}</div>
    <div class="card"><h3>What kind</h3>${t.dials.map((x, i) => { const l = Math.round(E.like(x, y)); return `<div class="sub" style="margin-top:4px">${x.name}. Most people want: ${x.opts[l].toLowerCase()}</div>${seg('dial:' + i, x.opts, d.dials[i], 'full')}`; }).join('')}</div>
    <div class="card"><h3>Looks</h3><div class="extras">${mats}</div><div class="swatches">${COLORS.map((x, i) => `<button class="sw ${i === d.col ? 'on' : ''} ${i === S.fashion ? 'hot' : ''}" style="background:${x[1]}" data-act="col:${i}" aria-label="${x[0]}" title="${x[0]}"></button>`).join('')}</div><div class="sub">★ is this year's favourite colour.</div></div>
    ${feats.length ? `<div class="card"><div class="row"><h3>Extras</h3><span class="chip ${d.feats.length < max ? 'hot' : ''}">${d.feats.length}/${max}</span></div><div class="extras">${feats.map(x => `<button class="gchip ${d.feats.includes(x.id) ? 'on' : ''}" data-act="feat:${x.id}" ${!d.feats.includes(x.id) && d.feats.length >= max ? 'disabled' : ''}>${x.icon} ${x.name}${y < x.year - 1 ? ' <b class="gold">new!</b>' : ''}</button>`).join('')}</div></div>` : ''}
    <div class="card"><label for="ln"><b>Name</b></label><input type="text" id="ln" maxlength="18" value="${esc(lname)}">${d.from ? '<div class="sub">Keep the name and people know what to expect.</div>' : ''}</div></div></div>
  <div class="floatbar"><div><b>${usd(c)}</b><div class="sub">${weeks(E.devWeeks(S, d))} of work</div></div>${btn('build', E.busy(S) >= E.projects(S) ? 'Team is busy' : S.cash < c ? 'Too expensive' : 'Start building', E.busy(S) < E.projects(S) && S.cash >= c)}</div>`;
}

/* ---------- research ---------- */
function viewLab() {
  if (!E.lvl(S, 'lab')) return `<h2>Research</h2><div class="card"><h3>🔬 No lab yet</h3><div class="sub">A lab finds new extras for your devices before anyone else has them. Later it also improves the parts you make yourself.</div><div class="foot">${btn('dept:lab', `Open a lab, ${usd(E.deptCost(S, 'lab'))}`, S.cash >= E.deptCost(S, 'lab'))}</div></div>`;
  const y = E.year(S), room = E.studies(S) - S.study.length;
  const card = k => { const t = E.topic(S, k), P = PARTS[k], f = E.FEAT[k], wait = P && E.tooSoon(S, k); return `<div class="card"><div class="row"><h3>${P ? `${P.icon} ${P.name}` : `${f.icon} ${f.name}`}</h3><span class="chip ${t.ahead > 0.5 ? 'hot' : ''}">${t.ahead > 0.5 ? `${Math.round(t.ahead)} year${Math.round(t.ahead) === 1 ? '' : 's'} early` : P ? 'catching up' : 'about time'}</span></div><div class="sub">${P ? `You make: ${E.genName(k, S.div[k].g)}. Next: <b style="color:var(--text)">${E.genName(k, t.g)}</b>` : `For ${f.on.filter(x => TYPES[x].year <= y + 2).map(x => plural(x).toLowerCase()).join(', ')}`}</div>
    <div class="foot">${wait ? '<span class="sub">Nobody knows how to do this yet</span>' : btn('learn:' + k, `${weeks(t.weeks)}, ${usd(t.cost)}`, room > 0 && S.cash >= t.cost)}${P ? `<button class="ghost" data-act="auto:${k}">${S.auto[k] ? '✓ Keeps going' : 'Keep going'}</button>` : ''}</div></div>`; };
  const own = Object.keys(S.div).filter(k => !E.studying(S, k)), ex = E.topics(S).filter(k => !E.studying(S, k)).sort((a, b) => E.topic(S, a).ahead - E.topic(S, b).ahead);
  return `<h2>In the lab</h2><div class="grid">${S.study.map(x => { const P = PARTS[x.key], f = E.FEAT[x.key]; return `<div class="card"><h3>${P ? `${P.icon} ${E.genName(x.key, S.div[x.key].g + 1)}` : `${f.icon} ${f.name}`}</h3><div class="sub">${weeks(x.left)} left</div>${bar((1 - x.left / x.all) * 100)}</div>`; }).join('')}${room > 0 ? `<div class="card"><h3>${room === 1 ? 'Room for a study' : `Room for ${room} studies`}</h3><div class="sub">The earlier you are, the longer it takes, and the more it amazes people.</div></div>` : ''}</div>
  ${own.length ? `<h2>Your parts</h2><div class="grid">${own.map(card).join('')}</div>` : ''}<h2>Extras for devices</h2>${ex.length ? `<div class="grid">${ex.map(card).join('')}</div>` : '<p class="note">Nothing new to discover right now. Ideas come with the years.</p>'}`;
}

/* ---------- parts ---------- */
function viewParts() {
  const y = E.year(S), c = E.divCost(S);
  return `<h2>Make or buy</h2><p class="note">Suppliers sell the same parts to everybody. Make a part yourself and it gets cheaper, you can be years ahead, and rivals may pay you for it. Chips you make can also be sold as products.</p><div class="grid">${Object.entries(PARTS).map(([p, P]) => { const d = S.div[p], used = Object.keys(TYPES).filter(k => TYPES[k].parts[p] && TYPES[k].year <= y && !TYPES[k].own && !(TYPES[k].end < y)).map(k => plural(k).toLowerCase());
    if (!d) return `<div class="card"><div class="row"><h3>${P.icon} ${P.name}</h3><span class="chip">bought</span></div><div class="sub">Best you can buy: ${E.genName(p, E.newest(p, y))}. Used in ${used.slice(0, 4).join(', ')}${used.length > 4 ? ` and ${used.length - 4} more` : ''}.</div><div class="foot">${btn('div:' + p, `Make it yourself, ${usd(c)}`, S.cash >= c)}</div></div>`;
    const lead = d.g - E.newest(p, y), sup = E.supply(S, p); return `<div class="card"><div class="row"><h3>${P.icon} ${P.name}</h3><span class="chip hot">yours</span></div><div>${E.genName(p, d.g)}</div><div class="sub">${lead > 0 ? `<span class="good">${lead} step${lead > 1 ? 's' : ''} ahead of the world</span>` : lead === 0 ? 'As good as anyone' : `<span class="bad">${-lead} step${lead < -1 ? 's' : ''} behind the best supplier</span>`}. Costs you ${[72, 55, 40][d.fac]}% of the shop price.</div>
      <div class="foot">${d.fac < 2 ? btn('fac:' + p, `${d.fac ? 'Bigger factory' : 'Build a factory'}, ${usd(E.facCost(S, p))}`, S.cash >= E.facCost(S, p)) : '<span class="good">Largest factory</span>'}<button class="ghost" data-act="sell:${p}">${d.sell ? `✓ Selling to rivals, ${usd(sup)} a year` : `Sell to rivals, ${usd(sup)} a year`}</button></div>${d.sell ? '<div class="sub">They use it against you a little.</div>' : ''}</div>`; }).join('')}</div>`;
}

/* ---------- grow ---------- */
function viewGrow() {
  const y = E.year(S), room = E.loanMax(S) - S.loan;
  return `<h2>Departments</h2><p class="note">Running costs: ${usd(E.upkeep(S) * WEEKS)} a year.</p><div class="grid">${Object.entries(DEPTS).map(([k, d]) => { const l = E.lvl(S, k), c = E.deptCost(S, k); return `<div class="card"><div class="row"><h3>${d.icon} ${d.name}</h3><span class="chip">${l ? `level ${l}` : 'none'}</span></div><div class="sub">${d.text(l)}</div>${l < 9 ? `<div class="sub gold">Next: ${d.text(l + 1)}</div>` : ''}<div class="foot">${l < 9 ? btn('dept:' + k, `${l ? 'Grow' : 'Start'}, ${usd(c)}`, S.cash >= c) : '<span class="good">As big as it gets</span>'}</div></div>`; }).join('')}</div>
  <h2>Where you sell</h2><p class="note">About ${E.reach(S) < 0.001 ? 'one in ' + num(1 / E.reach(S)) : (E.reach(S) * 100).toFixed(1) + '%'} of the world's buyers see your products.</p><div class="grid">${REGIONS.map(r => { const on = S.reg.includes(r.id); return `<div class="card"><div class="row"><h3>${r.icon} ${r.name}</h3><span class="sub">${Math.round(r.part * 100)}% of buyers</span></div><div class="foot">${on ? '<span class="good">Selling here</span>' : btn('reg:' + r.id, `Open, ${usd(r.cost)}`, S.cash >= r.cost)}</div></div>`; }).join('')}</div>
  <h2>Software and services</h2><div class="grid">${Object.entries(SOFTWARE).filter(([, s]) => s.year <= y + 3).map(([k, s]) => { const l = E.sw(S, k), c = E.softCost(S, k); return `<div class="card"><div class="row"><h3>${s.icon} ${s.name}</h3><span class="chip">${l ? `level ${l}` : 'none'}</span></div><div class="sub">${s.text}. Earns ${usd(E.users(S) * s.money * Math.max(1, l))} a year${l ? '' : ' at level 1'}.</div><div class="foot">${s.year > y ? `<span class="sub">Not possible before ${s.year}</span>` : l < 6 ? btn('soft:' + k, `${l ? 'Improve' : 'Start'}, ${usd(c)}`, S.cash >= c) : '<span class="good">The best there is</span>'}</div></div>`; }).join('')}</div>
  <h2>Money</h2><div class="two"><div class="card"><div class="row"><h3>🏦 Bank</h3><span>${S.loan ? `You owe ${usd(S.loan)}` : 'No loan'}</span></div><div class="sub">Loans cost about 11% a year.</div><div class="foot">${btn('borrow', `Borrow ${usd(Math.max(0, room))}`, room > 0, 'ghost')}${btn('repay', `Pay back ${usd(Math.min(S.loan, Math.max(0, S.cash)))}`, S.loan > 0 && S.cash > 0)}</div></div>
  <div class="card"><h3>This game</h3><div class="sub">It saves by itself in this browser, and to the cloud if you signed in on the games page.</div><div class="foot">${btn('rename', 'Rename the company', true, 'ghost')}${btn('reset', 'Start over', true, 'ghost')}</div></div></div>`;
}

/* ---------- market ---------- */
function viewWorld() {
  const y = E.year(S), t = E.table(S), me = E.yearRev(S), mk = E.openTypes(S).filter(k => !TYPES[k].own || E.canMake(S, k)).sort((a, b) => E.world(b, y) - E.world(a, y)), old = S.items.filter(x => x.score).sort((a, b) => b.score - a.score).slice(0, 12);
  const share = k => { const v = S.items.filter(x => x.stage === 'sale' && x.type === k).reduce((a, x) => a + (x.last || 0) * x.price, 0) * WEEKS / E.season(S.week); const w = E.world(k, y); return w ? Math.min(95, v / w * 100) : 0; };
  return `<h2>Biggest tech companies</h2><table><tr><th>Company</th><th>Sales a year</th><th></th></tr>${t.map((r, i) => `<tr class="${r.you ? 'you' : ''}"><td>${i + 1}. ${r.icon} ${esc(r.name)}</td><td>${usd(r.v)}</td><td>${r.you || r.v > me ? '' : btn('buyco:' + r.name, `Buy, ${usd(E.buyCost(S, r.r))}`, S.cash >= E.buyCost(S, r.r), 'ghost mini')}</td></tr>`).join('')}</table>
  <h2>Markets in ${Math.floor(y)}</h2><table><tr><th>Device</th><th>Size</th><th>Trend</th><th>You</th></tr>${mk.map(k => { const s = share(k); return `<tr><td>${TYPES[k].icon} ${TYPES[k].name}</td><td>${usd(E.world(k, y))}</td><td>${trend(k)}</td><td>${s >= 0.1 ? s.toFixed(s < 10 ? 1 : 0) + '%' : s > 0 ? 'under 0.1%' : ''}</td></tr>`; }).join('')}</table>
  ${old.length ? `<h2>Your best work</h2><div class="types">${old.map(x => `<div class="type">${pic(x, D.START + (x.born || 0) / WEEKS)}<div class="row"><h3>${esc(x.name)}</h3>${score(x.score)}</div><span class="sub">${when(x.born || 0)}, ${num(x.sold)} sold</span></div>`).join('')}</div>` : ''}`;
}

/* ---------- drawing ---------- */
const VIEWS = { home: viewHome, create: viewCreate, lab: viewLab, parts: viewParts, grow: viewGrow, world: viewWorld };
function head() {
  if (!S) return; $('#name').textContent = S.name; $('#date').textContent = `${when(S.week)} · ${ERAS[E.eraOf(E.year(S))][1]}`; $('#cash').textContent = usd(S.cash); $('#fame').textContent = `Fame ${Math.round(S.aware)} · Reputation ${Math.round(S.rep)}`; const n = $('#now'); if (n) n.innerHTML = nowBar();
}
function draw() {
  if (pressing) { stale = true; return; } stale = false; const on = !!S; $('#clock').hidden = !on; $('#tabs').hidden = !on; $('.stat').hidden = !on;
  if (!S) { $('#name').textContent = 'Silicon Giant'; $('#date').textContent = ''; const nm = $('#nm') && $('#nm').value; $('#main').innerHTML = viewStart(); if (nm) $('#nm').value = nm; return; }
  const ln = $('#ln'), foc = ln && document.activeElement === ln; if (foc) return; head(); $('#main').innerHTML = VIEWS[tab]();
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab)); $('[data-tab=home] i').classList.toggle('show', S.items.some(x => x.stage === 'ready')); $('[data-tab=lab] i').classList.toggle('show', E.studies(S) > S.study.length && (E.topics(S).length > 0));
  document.querySelectorAll('#clock [data-speed]').forEach(b => b.classList.toggle('on', +b.dataset.speed === speed)); $('#mute').textContent = M.muted ? '🔇' : '🔊';
}
function go(t) { tab = t; draw(); scrollTo(0, 0); }
let tt; function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('show'), 3400); }
function setSpeed(v) { speed = v; document.querySelectorAll('#clock [data-speed]').forEach(b => b.classList.toggle('on', +b.dataset.speed === v)); }
const dlg = $('#dlg'); let back = 0;
function show(html, sticky) { const y = dlg.open ? dlg.scrollTop : 0; dlg.innerHTML = html; dlg.dataset.sticky = sticky ? 1 : ''; if (!dlg.open) { back = speed; setSpeed(0); dlg.showModal(); } dlg.scrollTop = y; }
function hide() { dlg.close(); setSpeed(back); setTimeout(after, 0); }
dlg.addEventListener('cancel', e => { e.preventDefault(); if (!dlg.dataset.sticky) hide(); });
function launchDialog(id) {
  const x = it(id), y = E.year(S), f = PRICES.map((_, i) => E.forecast(S, x, i));
  show(`<div class="row"><h2>Launch ${esc(x.name)}</h2></div><div class="pic" style="padding:6px 30%">${A.draw(x.type, { year: y, dials: x.dials, color: COLORS[x.col][1], mat: x.mat })}</div>
  <div class="sub" style="margin:8px 0">${x.bugs > 12 ? '<span class="bad">It still has a lot of bugs. A few more weeks of testing would save you trouble.</span>' : x.bugs > 5 ? 'Some bugs left. A little more testing would help.' : 'It works well.'}</div>
  <h3>Price</h3>${seg('lp:' + id, PRICES.map((p, i) => `${p.name}<small>$${f[i].price.toLocaleString('en-US')}</small>`), lp, 'full')}<p class="sub" style="margin-top:6px">It costs you ${usd(E.unitCost(S, x))} to make, and shops keep ${Math.round((1 - E.keep(S)) * 100)}%. At this price: maybe ${num(f[lp].units)} in the first year, ${f[lp].each > 0 ? `<span class="good">about ${usd(f[lp].units * f[lp].each)} for you</span>` : '<span class="bad">you lose money on each one</span>'}.</p>
  <h3>Tell the world</h3><div class="list" style="margin-top:6px">${CAMPAIGNS.map((c, i) => { const v = E.campCost(S, x, i); return `<button data-act="lc:${id}:${i}" ${v > S.cash ? 'disabled' : ''} style="${i === lc ? 'border-color:var(--accent)' : ''}"><span><b>${c.name}</b></span><span class="cost">${v ? usd(v) : 'free'}</span></button>`; }).join('')}</div>
  <div class="actions">${btn(`golaunch:${id}`, 'Launch it')}${btn('close', 'Keep testing', true, 'ghost')}</div>`);
}
const SAY = [['A joke, but not a funny one.', 'We returned ours.', 'Please do not.'], ['It works. Most of the time.', 'There are better ones.', 'Fine for your uncle.'], ['A decent, honest device.', 'Does what it says on the box.', 'We quite like it.'], ['One of the best this year.', 'We did not want to give it back.', 'Rivals should be worried.'], ['A masterpiece.', 'The future arrived early.', 'Everybody will copy this.']];
function review(x) {
  const k = x.score < 35 ? 0 : x.score < 52 ? 1 : x.score < 68 ? 2 : x.score < 85 ? 3 : 4, q = PRESS.map((p, i) => { const n = x.notes[i]; return `<div class="quote">"${n ? n[0] + '.' : SAY[k][i % 3]}" <span class="sub">${p}</span></div>`; });
  M.play(x.score >= 68 ? 'goal' : 'day'); show(`<h2>${esc(x.name)} is out</h2><div class="pic" style="padding:6px 28%">${A.draw(x.type, { year: E.year(S), dials: x.dials, color: COLORS[x.col][1], mat: x.mat })}</div><div class="bigscore">${x.score}</div><p style="text-align:center">${SAY[k][x.id % 3]}</p>${q.join('')}<div class="actions">${btn('close', 'Back to work')}</div>`);
}
function askEvent() {
  const v = S.event; M.play('ask');
  if (v.id === 'fault') { const x = it(v.it); if (!x) { S.event = null; return; } const c = E.faultCost(x); return show(`<h2>⚠️ ${esc(x.name)} has a problem</h2><p>Customers say theirs stops working, gets hot or makes a noise it should not make.</p><div class="actions">${btn('choose:0', `<span>Take them all back</span><span>${usd(c[0])}</span>`)}${btn('choose:1', `<span>Repair the ones that break</span><span>${usd(c[1])}</span>`, true, 'ghost')}${btn('choose:2', 'Say they are using it wrong', true, 'ghost')}</div>`, 1); }
  const e = EVENTS.find(z => z.id === v.id), x = it(v.it), f = t => esc(t.replace('{part}', v.p ? PARTS[v.p].name : '').replace('{rival}', v.r).replace('{product}', x ? x.name : 'device').replace(/^\w/, z => z.toUpperCase()));
  show(`<h2>${e.icon} ${e.title}</h2><p>${f(e.text)}</p><div class="actions">${e.opts.map((o, i) => { const c = E.evCost(S, o.c); return btn('choose:' + i, `<span>${o.t}</span><span>${c ? usd(c) : ''}</span>`, !c || c <= S.cash, i ? 'ghost' : ''); }).join('')}</div>`, 1);
}
function after() {
  if (!S || dlg.open) return;
  if (S.event) return askEvent();
  if (S.goal) { const g = S.goal; S.goal = null; if (g.last) { M.play('win'); return show(`<h2>🏆 The biggest in the world</h2><p>It started with a soldering iron and ${usd(24000)}. Today nobody sells more technology than ${esc(S.name)}.</p><p>It is ${Math.floor(E.year(S))}. You have launched ${S.launched} products and sold ${num(S.sold)} devices.</p><div class="actions">${btn('close', 'Keep going')}</div>`); } M.play('goal'); toast(`⭐ ${g.t}. You get ${usd(g.prize)}.`); }
  if (S.newEra) { const e = ERAS[S.newEra]; S.newEra = null; M.play('goal'); show(`<h2>${e[2]} ${e[1]}</h2><p>${{ 1983: 'Computers move into living rooms. Families want one, even if they do not know what for.', 1991: 'Sound, pictures and discs. Everything suddenly wants to be colourful.', 1999: 'People put phones in their pockets and the internet on their desks.', 2007: 'One slab of glass is about to swallow the camera, the music player and the map.', 2015: 'Watches, speakers and light bulbs want to go online.', 2023: 'Machines start to answer back. Chips are worth more than gold.', 2032: 'They walk, they carry, they fold the laundry. Badly, at first.' }[e[0]]}</p><div class="actions">${btn('close', 'Carry on')}</div>`); return; }
  if (S.newType) { const k = S.newType, t = TYPES[k]; S.newType = null; toast(`${t.icon} New: ${plural(k).toLowerCase()}. You can design your own now.`); }
}

/* ---------- time ---------- */
let prev = performance.now();
const step = () => { const st = S.items.map(x => x.stage).join(); E.tick(S); return st !== S.items.map(x => x.stage).join(); };
setInterval(() => {
  const t = performance.now(), dt = Math.min(400, t - prev); prev = t; if (!S || !speed || dlg.open || document.hidden) return;
  bag += dt * speed; let n = 0, big = false; while (bag >= 1400 && n < 4 && !S.event && !S.newEra) { bag -= 1400; n++; big = step() || big; }
  if (n) { if (tab === 'home' || big || S.week % 4 === 0 && tab !== 'create') draw(); else head(); if (S.week % 4 === 0) save(); after(); }
}, 50);
function skip() { let n = 0; do { step(); } while (++n < 4 && !S.event && !S.newEra); draw(); save(); after(); }

/* ---------- buttons ---------- */
const ok = (r, snd = 'buy') => { if (r) M.play(snd); else toast('Not enough money.'); };
const ACT = {
  role: k => { role = k; }, begin: () => { S = E.newState(($('#nm').value.trim() || 'Silicon Works').slice(0, 20), role); tab = 'home'; M.play('goal'); draw(); scrollTo(0, 0); save(); return 1; }, tab: t => { go(t); return 1; },
  design: k => { des = E.draft(S, k); lname = E.lineName(S); go('create'); return 1; }, next: id => { const x = it(id); des = E.draft(S, x.type, x); lname = x.line; go('create'); return 1; }, undesign: () => { des = null; go('create'); return 1; },
  part: (p, d) => { const c = E.options(S, des.type, p), i = c.indexOf(des.parts[p]) + +d; if (c[i] !== undefined) des.parts[p] = c[i]; }, dial: (i, v) => { des.dials[+i] = +v; }, mat: i => { des.mat = +i; }, col: i => { des.col = +i; }, feat: id => { des.feats = des.feats.includes(id) ? des.feats.filter(x => x !== id) : [...des.feats, id]; },
  build: () => { const n = ($('#ln').value.trim() || lname), x = E.begin(S, des, n); if (!x) return toast('That is not possible right now.'); M.play('buy'); des = null; tab = 'home'; toast(`Work on ${x.name} has started.`); draw(); scrollTo(0, 0); if (!speed) setSpeed(1); return 1; },
  launch: id => { lp = 2; lc = 0; launchDialog(id); return 1; }, lp: (id, i) => { lp = +i; launchDialog(id); return 1; }, lc: (id, i) => { lc = +i; launchDialog(id); return 1; }, golaunch: id => { const x = E.launch(S, +id, lp, lc); if (!x) return toast('Not enough money.'); draw(); review(x); return 1; },
  cut: id => { E.reprice(S, +id, 0.85); }, stop: id => { const x = it(id); show(`<h2>Stop ${esc(x.name)}?</h2><p>${x.stage === 'ready' ? 'The work on it will be lost.' : 'It disappears from the shops.'}</p><div class="actions">${btn('stopyes:' + id, 'Yes, stop')}${btn('close', 'No', true, 'ghost')}</div>`); return 1; }, stopyes: id => { E.stop(S, +id); hide(); },
  repairs: () => { E.repairs(S); if (!speed) setSpeed(1); }, dept: k => ok(E.upDept(S, k)), reg: k => ok(E.openReg(S, k)), soft: k => ok(E.upSoft(S, k)), div: p => { const r = E.openDiv(S, p); ok(r, 'goal'); if (r) toast(`You now make your own ${PARTS[p].name.toLowerCase()}. Improve it in Research.`); }, fac: p => ok(E.upFac(S, p)), sell: p => { S.div[p].sell = S.div[p].sell ? 0 : 1; },
  learn: k => ok(E.learn(S, k)), auto: k => { S.auto[k] = S.auto[k] ? 0 : 1; if (!S.auto[k]) S.wait = S.wait.filter(x => x !== k); else if (!E.studying(S, k)) S.wait.push(k); }, buyco: n => ok(E.acquire(S, n), 'goal'), borrow: () => { E.borrow(S); }, repay: () => { E.repay(S); },
  close: () => { hide(); }, choose: i => { const m = E.choose(S, +i); if (m === null) return toast('Not enough money.'); show(`<p style="font-size:17px">${esc(m)}</p><div class="actions">${btn('close', 'Carry on')}</div>`); draw(); return 1; },
  rename: () => { show(`<h2>Rename the company</h2><input type="text" id="nm" maxlength="20" value="${esc(S.name)}" aria-label="Company name"><div class="actions">${btn('named', 'Save the name')}${btn('close', 'Cancel', true, 'ghost')}</div>`); return 1; }, named: () => { S.name = ($('#nm').value.trim() || S.name).slice(0, 20); hide(); },
  reset: () => { show(`<h2>Start over?</h2><p>${esc(S.name)} will be gone for good, on every device you sync.</p><div class="actions">${btn('resetyes', 'Delete it and start over')}${btn('close', 'Keep playing', true, 'ghost')}</div>`); return 1; }, resetyes: () => { gone = true; try { localStorage.removeItem(KEY); } catch (e) { /* private mode */ } location.reload(); return 1; }
};
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; if (b.dataset.speed !== undefined) { setSpeed(+b.dataset.speed); M.play('tap'); return; }
  if (b.dataset.tab) { M.play('tap'); if (b.dataset.tab === 'create' && tab === 'create') des = null; go(b.dataset.tab); return; } if (b.id === 'skip') { skip(); return; } if (b.id === 'mute') { M.toggle(); $('#mute').textContent = M.muted ? '🔇' : '🔊'; return; }
  if (!b.dataset.act) return; const i = b.dataset.act.indexOf(':'), a = i < 0 ? b.dataset.act : b.dataset.act.slice(0, i), r = i < 0 ? [] : a === 'buyco' ? [b.dataset.act.slice(i + 1)] : b.dataset.act.slice(i + 1).split(':');
  if ($('#ln')) lname = $('#ln').value; if (document.activeElement && document.activeElement.id === 'ln') document.activeElement.blur(); if (!ACT[a](...r)) draw(); save(); after();
});
const lift = () => { setTimeout(() => { pressing = false; if (stale) draw(); }, 0); };
$('#main').addEventListener('pointerdown', () => { pressing = true; }); for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, lift);
document.addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') { if (e.key === 'Enter') { if (dlg.open) { const b = dlg.querySelector('.actions button'); if (b) b.click(); } else e.target.blur(); } return; } if (e.key === ' ' && S && !dlg.open && e.target.tagName !== 'BUTTON') { e.preventDefault(); setSpeed(speed ? 0 : 1); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); }); window.addEventListener('pagehide', save);
draw(); if (S) after();
window.__game = { get S() { return S; }, draw, E };
})();
