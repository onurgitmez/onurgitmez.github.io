(function () {
const E = window.Engine, D = window.Data, M = window.Sound, F = window.Floor;
const { AISLES, AISLE, GOODS, GOOD, MONTHS, DAYS, CALENDAR, RANDOM, TIERS, PRICES, COVER, SHOPPERS, STAFF, UPGRADES, HELPERS, FORMATS, PLACES, EVENTS, STEPS } = D;
const KEY = 'superbakkal_v1', $ = q => document.querySelector(q);
let S, tab = 'shop', speed = 0, aisle = null, draft = null, pressing = false, stale = false, bag = 0, chosen = {};
try { const raw = localStorage.getItem(KEY); S = raw ? E.restore(JSON.parse(raw)) : null; } catch (e) { S = null; }
const fresh = !S; if (!S) S = E.newState();
let gone = false;
const save = () => { if (gone || (fresh && !S.named)) return; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* private mode */ } };

const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const num = n => Math.round(n).toLocaleString('en-US');
function tl(n) {
  const g = n < 0 ? '-' : ''; n = Math.abs(n);
  for (const [v, u] of [[1e9, 'B'], [1e6, 'M'], [1e5, 'K']]) if (n >= v) { const x = n / (u === 'K' ? 1e3 : v); return g + '₺' + x.toFixed(x >= 100 ? 0 : x >= 10 ? 1 : 2).replace(/\.0+$/, '') + u; }
  return g + '₺' + num(n);
}
const pr = n => '₺' + (n < 20 && n % 1 ? n.toFixed(2) : num(n));
const btn = (act, label, on = true, cls = '') => `<button class="${cls}" data-act="${act}" ${on ? '' : 'disabled'}>${label}</button>`;
const seg = (act, names, cur, on = true) => `<span class="seg">${names.map((n, i) => `<button data-act="${act}:${i}" class="${i === cur ? 'on' : ''}" ${on ? '' : 'disabled'}>${n}</button>`).join('')}</span>`;
const step = (act, n, down = true, more = true) => `<span class="step"><button class="ghost" data-act="${act}:-1" ${down ? '' : 'disabled'} aria-label="Less">−</button><b>${n}</b><button class="ghost" data-act="${act}:1" ${more ? '' : 'disabled'} aria-label="More">+</button></span>`;
const pct = v => (v > 0 ? '+' : '') + Math.round(v * 100) + '%';
const clock = () => { const m = 480 + S.tick * 10; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
const dateText = d => { const o = E.date(d); return `${DAYS[o.wd]} ${o.day} ${MONTHS[o.month]}`; };
const days = n => n === 1 ? 'tomorrow' : `in ${n} days`;
const own = id => S.a[id] && S.a[id].bays > 0;

/* ---------- shop ---------- */
function nowBar() {
  const t = S.today, w = S.queue / (58 * E.tills(S));
  return `<div><b>${num(t.seen)}</b>customers</div><div><b>${tl(t.sales)}</b>sales</div><div><b>${tl(t.sales - t.cogs)}</b>margin</div><div><b class="${w > 1.2 ? 'bad' : ''}" ${w > 1.2 ? 'style="color:#FF8A8F"' : ''}>${w < 0.5 ? 'None' : Math.round(w * 10) + ' min'}</b>queue</div>`;
}
function receipt(t) {
  if (!t) return `<div class="receipt"><h3>No receipt yet</h3><p class="sub">Press play. When the shop closes at 22:00 you get the first one.</p></div>`;
  const r = (a, v, c = '') => v ? `<div class="row ${c}"><span>${a}</span><span>${tl(v)}</span></div>` : '', p = E.profitOf(t);
  return `<div class="receipt"><h3>${dateText(t.day)}</h3><div class="sub">${num(t.seen)} customers, ${t.seen ? (t.items / t.seen).toFixed(1) : 0} items each</div>
    ${r('Sales', t.sales)}${r('Cost of goods', -t.cogs)}${r('Thrown away', -t.waste)}${r('Wages', -t.wages)}${r('Rent and energy', -t.rent)}${r('Flyers', -t.promo)}${r('Other', t.other)}${r('Loan interest', -t.interest)}${r('Branches', t.branch)}
    <div class="row sum"><span>Profit</span><span class="${p < 0 ? 'bad' : 'good'}">${tl(p)}</span></div></div>`;
}
function soonCard(e) {
  const goods = GOODS.filter(g => own(g.aisle) && g.tags.includes(e.tag));
  if (!goods.length) return '';
  const ready = S.ready && S.ready.tag === e.tag && S.ready.day >= S.day, c = [0.5, 1, 1.6].map(k => E.prep(S, e, k));
  const auto = E.has(S, 'buyer');
  return `<div class="card soon"><div class="row"><h3>${e.icon} ${e.name}</h3><span class="when ${e.in === 1 ? 'now1' : ''}">${days(e.in)}</span></div>
    <div class="sub">${e.len} day${e.len > 1 ? 's' : ''}. People will want ${e.hint}.</div>
    ${ready ? '<div class="good">Extra stock is in the back.</div>' : auto && e.in > 2 ? '<div class="sub">Your buyer will order for this.</div>' : e.in > 5 ? '<div class="sub">Too early to stock up.</div>' : !c[1].list.length ? '<div class="sub">You already have enough of what keeps.</div>'
      : `<div class="lots">${c.map((x, i) => btn(`prep:${e.tag}:${i}`, `${['A little', 'Enough', 'Plenty'][i]}<small>${x.list.length ? tl(x.cost) : 'have it'}</small>`, x.list.length && x.cost <= S.cash && x.fits, i === 1 ? '' : 'ghost')).join('')}</div>${c[1].fits ? '' : '<div class="sub bad">The stockroom is too full for this.</div>'}`}</div>`;
}
function flyerCard() {
  const f = S.flyer;
  if (f) return `<div class="card"><div class="row"><h3>📰 This week's flyer</h3><span class="when">${f.to - S.day + 1} day${f.to > S.day ? 's' : ''} left</span></div><div>${f.items.map(id => `${GOOD[id].icon} ${GOOD[id].name}`).join(', ')}</div><div class="sub">20% off these. It brings in ${pct(f.pull)} customers.</div></div>`;
  const i = E.flyerIdeas(S);
  return `<div class="card"><h3>📰 No flyer running</h3><div class="sub">Put a few popular products on offer for five days and more people come in.</div><div class="foot">${btn('flyer', `Make a flyer, ${tl(E.flyerCost(S))}`, i.length > 0)}</div></div>`;
}
function hints() {
  const out = [], t = S.last; if (!t) return '';
  const lost = GOODS.filter(g => S.p[g.id].on && S.p[g.id].y && S.p[g.id].y[2] > Math.max(2, S.p[g.id].y[0] * 0.15)).sort((a, b) => S.p[b.id].y[2] * b.cost - S.p[a.id].y[2] * a.cost);
  if (lost.length) out.push(`Ran short yesterday: ${lost.slice(0, 4).map(g => g.name).join(', ')}${lost.length > 4 ? ` and ${lost.length - 4} more` : ''}. ${S.staff.stocker < E.needStaff(S).stocker ? 'A stocker would help.' : ''}`);
  const no = Object.entries(t.noaisle).sort((a, b) => b[1] - a[1])[0]; if (no && !own(no[0])) out.push(`${num(no[1])} times yesterday somebody asked for ${AISLE[no[0]].name.toLowerCase()}. You have no such aisle.`);
  const need = E.needStaff(S); if (S.staff.cashier < need.cashier && t.left) out.push('The checkouts cannot keep up. Hire a cashier.');
  if (S.staff.counter < need.counter) out.push('The butcher, deli or fish counter needs more staff.');
  if (S.clean < 45) out.push('The floor is getting dirty. A cleaner would help.');
  if (E.usedBays(S) < E.tier(S).bays) { const n = E.tier(S).bays - E.usedBays(S); out.push(`${n === 1 ? 'One bay is' : n + ' bays are'} empty. Fill ${n === 1 ? 'it' : 'them'} in Aisles.`); };
  const bin = Object.entries(t.bin).sort((a, b) => b[1] * GOOD[b[0]].cost - a[1] * GOOD[a[0]].cost)[0]; if (bin && t.waste > t.sales * 0.025) out.push(`Most went in the bin from: ${GOOD[bin[0]].name} (${num(bin[1])}). Leaner stock in that aisle would help.`);
  return out.length ? `<div class="card"><h3>On the floor</h3>${out.slice(0, 4).map(x => `<div>${x}</div>`).join('')}</div>` : '';
}
function goalCard() {
  const g = STEPS[S.step]; if (!g) return `<div class="card goal"><h3>🏆 You run the biggest chain in Turkey</h3><div class="sub">Keep playing as long as you like.</div></div>`;
  const v = E.progress(S, g.k), p = g.k === 'rank' ? (8 - v) / (8 - g.at) : v / g.at;
  return `<div class="card goal"><div class="row"><h3>Next goal: ${g.t}</h3><span class="sub">${S.step + 1} of ${STEPS.length}</span></div><div class="bar"><i style="width:${Math.min(100, p * 100)}%"></i></div></div>`;
}
function moveCard() {
  const m = E.canMove(S); if (!m) return '';
  return `<div class="card"><div class="row"><h3>${m.n.icon} ${m.n.name}</h3><span class="big">${tl(m.n.cost)}</span></div>
    <div class="sub">${m.n.bays} bays instead of ${E.tier(S).bays}, about ${m.n.foot} customers a day, rent ${tl(m.n.rent)} a day. New aisles: ${AISLES.filter(a => a.tier === S.tier + 1).map(a => a.name).join(', ')}.</div>
    <div>${m.cash ? '<span class="good">✓ Money</span>' : `Money: ${tl(S.cash)}`} · ${m.rep ? '<span class="good">✓ Reputation</span>' : `Reputation: ${Math.floor(S.rep)} of ${m.n.rep}`}</div><div class="foot">${btn('move', 'Move in', m.ok)}</div></div>`;
}
const viewShop = () => `<div class="shop"><div class="stack"><div class="floor"><canvas id="cv" aria-label="Your shop from above. Tap an aisle to open it."></canvas><div class="now" id="now">${nowBar()}</div></div>${goalCard()}${hints()}
  ${E.canMove(S) && E.canMove(S).ok ? moveCard() : ''}</div>
  <div class="stack">${E.occasions(S, S.day).map(e => `<div class="card"><div class="row"><h3>${e.icon} ${e.name}</h3><span class="when now1">now</span></div><div class="sub">People want ${e.hint}.</div></div>`).join('')}${E.cal(S, S.day, 8).slice(0, 2).map(soonCard).join('')}${flyerCard()}${receipt(S.last)}
  <div class="card"><h3>News</h3><ul class="news">${S.news.slice(0, 7).map(n => `<li><span>${n[1]}</span><span>${esc(n[2])}</span><time>${n[0] === S.day ? 'today' : n[0] === S.day - 1 ? 'yesterday' : S.day - n[0] + ' days ago'}</time></li>`).join('') || '<li>Quiet so far.</li>'}</ul></div></div></div>`;

/* ---------- aisles ---------- */
const MEM = ['', 'Few people remember prices here', 'Some people remember prices here', 'Everybody remembers prices here'];
const perDay = id => { const r = S.last && S.last.by[id]; return r ? r : [0, 0]; };
function aisleCard(a) {
  const n = E.bays(S, a.id), free = E.tier(S).bays - E.usedBays(S), paid = S.a[a.id] ? S.a[a.id].paid : 0, cost = n < paid ? 0 : E.bayCost(S, a.id), r = perDay(a.id), short = E.listed(S, a.id).filter(g => S.p[g.id].sh < 1).length;
  return `<div class="card" style="--c:${a.color}"><div class="row"><button class="ttl" data-act="open:${a.id}"><span class="sign">${a.icon}</span><span><h3>${a.name}</h3><span class="sub">${n ? `${E.listed(S, a.id).length} of ${a.items.length} products${short ? ` · <span class="bad">${short} sold out</span>` : ''}` : `${a.items.length} products${a.cold ? ', needs fridges' : ''}`}</span></span></button>${step('bay:' + a.id, n, n > 0, free > 0 && S.cash >= cost)}</div>
    ${n ? `<div class="row"><span>${r[0] ? `${tl(r[0])} <span class="sub">sold, ${tl(r[1])} margin</span>` : '<span class="sub">No sales yet</span>'}</span></div><div class="row">${seg('price:' + a.id, PRICES.map(p => p.name), S.a[a.id].price)}${btn('open:' + a.id, 'Products', true, 'ghost')}</div>` : `<div class="sub">First bay ${tl(cost)}</div>`}</div>`;
}
function viewAisles() {
  if (aisle) return viewAisle();
  const w = E.plan(S), c = E.planCost(S, w), same = w.every(x => x.n === E.bays(S, x.id)), t = E.tier(S), img = E.image(S), next = AISLES.filter(a => a.tier === S.tier + 1);
  return `<h2>Aisles</h2><div class="card"><div class="row"><span><span class="big">${E.usedBays(S)} of ${t.bays}</span> bays in use</span>${btn('plan', same ? 'Layout fits demand' : `Fit to demand${c ? `, ${tl(c)}` : ''}`, !same && c <= S.cash)}</div>
    <div>People find you <b>${img < 0.95 ? 'cheap' : img < 1.03 ? 'fairly priced' : img < 1.09 ? 'a bit expensive' : 'expensive'}</b>. Shelf prices follow wholesale prices by themselves, you only choose how high to aim in each aisle.</div></div>
  <div class="grid" style="margin-top:10px">${E.open(S).slice().sort((a, b) => (E.bays(S, b.id) > 0) - (E.bays(S, a.id) > 0)).map(aisleCard).join('')}</div>${next.length ? `<p class="note" style="margin-top:14px">In the next shop: ${next.map(a => `${a.icon} ${a.name}`).join(', ')}.</p>` : ''}`;
}
const TAGNAME = {}; CALENDAR.forEach(e => TAGNAME[e.tag] = e); for (const k in RANDOM) TAGNAME[k] = { ...RANDOM[k], tag: k };
function goodLabel(g, manual, room) {
  const p = S.p[g.id], cap = E.shelfCap(S, g), w = E.wholesale(S, g), norm = g.cost, d = w / norm - 1, sale = E.price(S, g), offer = E.onFlyer(S, g.id), y = p.y || [0, 0, 0];
  const tags = [...new Set(g.tags)].filter(t => TAGNAME[t]).map(t => `<span title="${TAGNAME[t].name}">${TAGNAME[t].icon}</span>`).join(' ');
  const seas = ['p', 's', 'a', 'w'].filter(c => g.tags.includes(c)).map(c => ({ p: 'spring', s: 'summer', a: 'autumn', w: 'winter' }[c])).join(', ');
  return `<div class="label ${p.on ? offer ? 'offer' : '' : 'off'}"><div class="l"><h3>${g.icon} ${g.name}</h3>
    <div class="sub">Costs ${pr(w)} <span class="${d > 0.06 ? 'bad' : d < -0.06 ? 'good' : ''}">${Math.abs(d) > 0.03 ? pct(d) : ''}</span>${g.life ? ` · keeps ${E.lifeOf(S, g)} days` : ''}</div>
    ${p.on ? `<div class="bar" title="On the shelf and in the back"><i class="${p.sh < p.e * 0.3 ? 'low' : ''}" style="width:${Math.min(100, p.sh / Math.max(3, Math.min(cap, p.e * 2.2)) * 70)}%"></i><i class="two" style="width:${Math.min(30, (p.n - p.sh) / cap * 30)}%"></i></div><div class="sub">${num(p.sh)} on the shelf, ${num(p.n - p.sh)} in the back. Sold ${num(y[1])} yesterday${y[2] ? `, <span class="bad">missed ${num(y[2])}</span>` : ''}</div>` : ''}
    ${tags || seas ? `<div class="sub">${seas ? `Best in ${seas} ` : ''}${tags}</div>` : ''}${manual ? `<div>${btn('list:' + g.id, p.on ? 'Stop selling' : 'Sell this', p.on || room, 'ghost mini')}</div>` : ''}</div>
    <div class="p"><b>${pr(sale)}</b>${p.on ? offer ? 'on offer' : `${Math.round((sale - w) / sale * 100)}% margin` : 'not sold'}</div></div>`;
}
function viewAisle() {
  const a = AISLE[aisle], x = S.a[a.id]; if (!x || !x.bays) { aisle = null; return viewAisles(); }
  const on = E.listed(S, a.id), room = on.length < E.slotsOf(S, a.id), sh = S.shock[a.id];
  return `<div class="row" style="padding-top:12px">${btn('back', '← All aisles', true, 'ghost')}${step('bay:' + a.id, x.bays, true, E.usedBays(S) < E.tier(S).bays)}</div>
  <h2>${a.icon} ${a.name}</h2>${sh ? `<p class="note"><b>Wholesale prices are ${pct(sh.f - 1)} for ${sh.to - S.day} more days.</b></p>` : ''}
  <div class="grid"><div class="card"><h3>Price level</h3>${seg('price:' + a.id, PRICES.map(p => p.name), x.price)}<div class="sub">${MEM[a.kvi]}, so ${a.kvi === 3 ? 'low prices here make the whole shop look cheap' : a.kvi === 2 ? 'normal is a safe choice' : 'you can usually charge a little more'}.</div></div>
    <div class="card"><h3>Stock to keep</h3>${seg('cover:' + a.id, COVER.map(c => c.name), x.cover)}<div class="sub">${COVER[x.cover].days} days of sales${a.items.some(g => g.life && g.life < 5) ? '. Food that spoils quickly is ordered day by day' : ''}. ${COVER[x.cover].note[0].toUpperCase() + COVER[x.cover].note.slice(1)}.</div></div>
    <div class="card"><h3>What to sell</h3>${seg('range:' + a.id, ['Best sellers', 'I choose'], x.pick)}<div class="sub">${on.length} of ${E.slotsOf(S, a.id)} places used. ${x.pick ? 'Pick the products below.' : 'The list follows the season by itself.'}</div></div>
    <div class="card"><h3>Shelving, level ${x.fix + 1} of 3</h3><div class="sub">Better shelves hold 30% more and sell a little more.</div><div class="foot">${x.fix < 2 ? btn('fix:' + a.id, `Improve, ${tl(E.fixCost(S, a.id))}`, S.cash >= E.fixCost(S, a.id)) : '<span class="good">Finished</span>'}</div></div>
    ${S.tier >= 3 ? `<div class="card"><h3>Own brand</h3><div class="sub">Sell these under your own name: goods cost 6% less and every branch earns more.</div><div class="foot">${x.own ? '<span class="good">On the shelves</span>' : btn('own:' + a.id, `Launch, ${tl(E.ownCost(S, a.id))}`, S.cash >= E.ownCost(S, a.id))}</div></div>` : ''}</div>
  <h2>Products</h2><div class="goods">${a.items.slice().sort((m, n) => S.p[n.id].on - S.p[m.id].on).map(g => goodLabel(g, x.pick, room)).join('')}</div>`;
}

/* ---------- buying ---------- */
function viewBuying() {
  const o = E.orders(S), cap = E.storeCap(S), v = E.volume(S), now = E.date(S.day).month;
  const deals = S.deals.map((d, i) => { const g = GOOD[d.id], p = S.p[g.id];
    return `<div class="card"><div class="row"><h3>${g.icon} ${g.name}</h3><span class="pct">−${Math.round(d.off * 100)}%</span></div><div class="sub">${pr(E.wholesale(S, g) * (1 - d.off))} instead of ${pr(E.wholesale(S, g))}. You sell about ${num(p.e)} a day and have ${num(p.n)}.</div>
      <div class="lots">${E.DEAL_DAYS.map((_, j) => { const l = E.dealLot(S, d, j); return btn(`deal:${i}:${j}`, `${num(l.q)}<small>${tl(l.cost)}</small>`, l.cost <= S.cash && l.vol <= cap - v, 'ghost'); }).join('')}</div></div>`; }).join('');
  const mv = GOODS.filter(g => S.p[g.id].on).map(g => [g, S.p[g.id].m * (S.shock[g.aisle] ? S.shock[g.aisle].f : 1) - 1]).sort((a, b) => a[1] - b[1]), list = [...mv.slice(0, 4), ...mv.slice(-4)].filter(x => Math.abs(x[1]) > 0.02);
  return `<h2>Tonight's order</h2><div class="two"><div class="card"><div class="row"><span>Bill so far, placed at closing time</span><span class="big">${tl(o.bill)}</span></div>${o.bill > S.cash ? '<div class="bad">You cannot afford all of it at the moment.</div>' : ''}
      <div class="sub">Ordering is automatic. It goes by what sold in the last few days${E.has(S, 'buyer') ? ', and your buyer adds seasons and holidays' : ', so it cannot see holidays coming. Stock up for those yourself, or hire a buyer'}.</div>
      <div>Stock to keep, all aisles: ${seg('coverall', COVER.map(c => c.name), AISLES.filter(a => own(a.id)).every((a, i, l) => S.a[a.id].cover === S.a[l[0].id].cover) ? S.a[AISLES.find(a => own(a.id)).id].cover : -1)}</div></div>
    <div class="card"><div class="row"><h3>Space for stock</h3><span>${Math.round(v / cap * 100)}% full</span></div><div class="bar"><i class="${v > cap * 0.9 ? 'low' : ''}" style="width:${Math.min(100, v / cap * 100)}%"></i></div><div class="sub">Shelves and stockroom together. Racks in Team add more.</div></div></div>
  <h2>Wholesale deals today</h2><p class="note">One-off lots, cheaper than usual. Good for things that keep.</p><div class="grid">${deals || '<div class="card">No deals left today. New ones come every morning.</div>'}</div>
  <h2>Coming up</h2><div class="year">${MONTHS.map((m, i) => `<div class="${i === now ? 'on' : ''}">${m[0]}${CALENDAR.filter(e => Math.floor(e.from / 10) === i).map(e => `<b title="${e.name}">${e.icon}</b>`).join('')}</div>`).join('')}</div>
  <div class="grid">${E.cal(S, S.day, 30).slice(0, 4).map(e => soonCard(e) || `<div class="card"><div class="row"><h3>${e.icon} ${e.name}</h3><span class="when">${days(e.in)}</span></div><div class="sub">People will want ${e.hint}. You have no aisle for that.</div></div>`).join('')}</div>
  <h2>Wholesale prices</h2><table><tr><th>Product</th><th>Now</th><th>Against normal</th></tr>${list.map(([g, d]) => `<tr><td>${g.icon} ${g.name}</td><td>${pr(E.wholesale(S, g))}</td><td class="${d > 0 ? 'bad' : 'good'}">${pct(d)}</td></tr>`).join('') || '<tr><td colspan="3">All close to normal.</td></tr>'}</table>`;
}

/* ---------- team ---------- */
function viewTeam() {
  const need = E.needStaff(S), auto = E.has(S, 'foreman');
  const staff = Object.entries(STAFF).filter(([k]) => k !== 'counter' || S.tier >= 2).map(([k, x]) => `<div class="card"><div class="row"><div><h3>${x.icon} ${x.name}</h3><div class="sub">${tl(x.wage)} a day each</div></div>${auto ? `<span class="big">${S.staff[k]}</span>` : step('hire:' + k, S.staff[k], S.staff[k] > 0, k !== 'cashier' || S.staff[k] < E.tier(S).reg - 1)}</div>
    <div class="sub">${x.note}. ${k === 'cashier' ? 'You run one checkout yourself. ' : ''}<span class="${S.staff[k] < need[k] ? 'bad' : ''}">You need about ${need[k]}.</span></div></div>`).join('');
  const help = Object.entries(HELPERS).filter(([, x]) => x.tier <= S.tier + 1).map(([k, x]) => `<div class="card"><div class="row"><h3>${x.icon} ${x.name}</h3><span>${tl(E.helperWage(S, k))} a day</span></div><div class="sub">${x.text}.</div><div class="foot">${x.tier > S.tier ? `<span class="sub">Needs a ${TIERS[x.tier].name.toLowerCase()}</span>` : E.has(S, k) ? `<span class="good">Working for you</span>${btn('help:' + k, 'Let go', true, 'ghost mini')}` : btn('help:' + k, 'Hire')}</div></div>`).join('');
  const ups = Object.entries(UPGRADES).filter(([k, u]) => u.tier <= S.tier + 1 && E.up(S, k) < u.max).sort((a, b) => a[1].tier - b[1].tier).map(([k, u]) => { const c = E.upCost(S, k); return `<div class="card"><div class="row"><h3>${u.icon} ${u.name}</h3><span class="sub">${u.max > 1 ? `${E.up(S, k)} of ${u.max}` : ''}</span></div><div class="sub">${u.text}.</div><div class="foot">${u.tier > S.tier ? `<span class="sub">Needs a ${TIERS[u.tier].name.toLowerCase()}</span>` : btn('up:' + k, `Buy, ${tl(c)}`, S.cash >= c)}</div></div>`; }).join('');
  const done = Object.keys(UPGRADES).filter(k => E.up(S, k) >= UPGRADES[k].max);
  return `<h2>Staff</h2><p class="note">Wages today: ${tl(E.wages(S))}. The shop is ${S.clean > 75 ? 'clean' : S.clean > 45 ? 'a bit messy' : 'dirty'}.</p><div class="grid">${staff}</div>
  <h2>Helpers</h2><p class="note">Each one takes a chore off your hands.</p><div class="grid">${help}</div><h2>Equipment</h2><div class="grid">${ups}</div>${done.length ? `<p class="note" style="margin-top:12px">Installed: ${done.map(k => `${UPGRADES[k].icon} ${UPGRADES[k].name}`).join(', ')}.</p>` : ''}`;
}

/* ---------- grow ---------- */
function viewGrow() {
  let h = `<h2>Your shop</h2>${moveCard() || '<div class="card"><h3>🏟️ Hypermarket</h3><div class="sub">There is no bigger shop than this. From here you grow with branches.</div></div>'}`;
  h += '<h2>Branches</h2>';
  if (S.tier < 2) h += `<p class="note">Once you run a market you can open branches across Turkey. Each one earns money every day by itself.</p>`;
  else {
    const n = S.branches.length, room = E.depotRoom(S);
    h += `<p class="note">Branches earned ${tl(S.last ? S.last.branch : 0)} yesterday. Read what each place is like and choose the shop that suits it. Your reputation helps all of them.</p>
      <div class="card"><div class="row"><h3>🏭 Depots: ${E.depots(S)}</h3><span>${n} of ${room} branches supplied</span></div><div class="sub">${n > room ? '<span class="bad">Some branches have empty shelves. Build a depot.</span>' : 'Each depot supplies six more branches.'}</div><div class="foot">${btn('depot', `Build a depot, ${tl(E.depotCost(S))}`, S.cash >= E.depotCost(S))}</div></div>`;
    if (n) h += `<div class="grid" style="margin-top:10px">${S.branches.map((b, i) => { const p = PLACES[b.id], r = E.branchOf(S, b, i), f = E.fits(p, b.f); return `<div class="card"><div class="row"><h3>${FORMATS[b.f].icon} ${p.name}</h3><span class="good">${tl(r.profit)} a day</span></div><div class="sub">${p.about}. ${FORMATS[b.f].name} shop: ${f > 1 ? '<span class="good">just what they wanted</span>' : f > 0.8 ? 'it does well enough' : '<span class="bad">the wrong shop for this place</span>'}.${S.day - b.day < 18 ? ' Still finding its customers.' : ''}</div>
      <div class="foot">${b.lvl < 3 ? btn('lvl:' + i, `Extend ${b.lvl + 1}/3, ${tl(E.lvlCost(S, b))}`, S.cash >= E.lvlCost(S, b), 'ghost') : '<span class="sub">Fully extended</span>'}${f < 1 ? btn('refit:' + i, 'Change format', true, 'ghost') : ''}</div></div>`; }).join('')}</div>`;
    const left = PLACES.filter(p => !S.branches.some(b => b.id === p.id));
    if (left.length) h += `<h2>Places to open</h2><div class="grid">${left.slice(0, 6).map(p => { const f = chosen[p.id] || 'express', c = E.branchCost(S, p, f); return `<div class="card"><div class="row"><h3>${p.name}</h3><span class="sub">sales up to ${tl(p.rev)} a day</span></div><div>${p.about}.</div>${`<span class="seg" style="align-self:flex-start">${Object.entries(FORMATS).map(([k, x]) => `<button data-act="fmt:${p.id}:${k}" class="${k === f ? 'on' : ''}" title="${x.name}">${x.name}</button>`).join('')}</span>`}<div class="sub">${FORMATS[f].note}.</div><div class="foot">${btn(`branch:${p.id}:${f}`, `Open, ${tl(c)}`, S.cash >= c)}</div></div>`; }).join('')}</div>`;
  }
  return h + `<h2>Biggest chains in Turkey</h2><table><tr><th>Chain</th><th>Sales a day</th></tr>${E.table(S).map((r, i) => `<tr class="${r.you ? 'you' : ''}"><td>${i + 1}. ${esc(r.name)}</td><td>${tl(r.v)}</td></tr>`).join('')}</table>`;
}

/* ---------- books ---------- */
function chart() {
  const d = S.hist.slice(-60); if (d.length < 2) return '<div class="chart sub">The chart starts after two days.</div>';
  const w = 600, hh = 150, max = Math.max(...d.map(x => x[0])), min = Math.min(0, ...d.map(x => x[1])), X = i => i / (d.length - 1) * w, Y = v => 6 + (max - v) / (max - min) * (hh - 12);
  const line = (k, c) => `<polyline points="${d.map((x, i) => `${X(i).toFixed(1)},${Y(x[k]).toFixed(1)}`).join(' ')}" fill="none" stroke="${c}" stroke-width="3" vector-effect="non-scaling-stroke"/>`;
  return `<div class="chart"><div class="row"><span><b style="color:#0B6B43">Sales</b> and <b style="color:#B07A00">profit</b>, last ${d.length} days</span><span class="sub">top ${tl(max)}</span></div><svg viewBox="0 0 ${w} ${hh}" preserveAspectRatio="none" role="img" aria-label="Sales and profit by day"><line x1="0" x2="${w}" y1="${Y(0)}" y2="${Y(0)}" stroke="#C8D4CD" vector-effect="non-scaling-stroke"/>${line(0, '#0B6B43')}${line(1, '#D99A00')}</svg></div>`;
}
function viewBooks() {
  const t = S.last, room = E.loanMax(S) - S.loan, amt = Math.round(E.loanMax(S) / 2e3) * 1e3, rows = t ? Object.entries(t.by).sort((a, b) => b[1][1] - a[1][1]) : [];
  return `<h2>Books</h2><div class="two">${chart()}${receipt(t)}</div>
  <h2>Aisles yesterday</h2><table><tr><th>Aisle</th><th>Sales</th><th>Margin</th><th>Per bay</th></tr>${rows.map(([id, r]) => `<tr><td>${AISLE[id].icon} ${AISLE[id].name}</td><td>${tl(r[0])}</td><td>${tl(r[1])}</td><td>${tl(r[1] / Math.max(1, E.bays(S, id)))}</td></tr>`).join('') || '<tr><td colspan="4">Nothing yet.</td></tr>'}</table>
  <div class="two" style="margin-top:22px"><div class="card"><div class="row"><h3>🏦 Bank</h3><span>${S.loan ? `You owe ${tl(S.loan)}` : 'No loan'}</span></div><div class="sub">Interest is 0.15% a day. You can borrow up to ${tl(E.loanMax(S))} in total.</div><div class="foot">${btn('borrow', `Borrow ${tl(Math.max(0, Math.min(amt, room)))}`, room > 0, 'ghost')}${btn('repay', `Pay back ${tl(Math.min(S.loan, Math.max(0, S.cash)))}`, S.loan > 0 && S.cash > 0)}</div></div>
  <div class="card"><h3>Records</h3><div class="row"><span>Best day</span><span>${tl(S.best)}</span></div><div class="row"><span>Best profit</span><span>${tl(S.bestProfit)}</span></div><div class="row"><span>Customers served</span><span>${num(S.served)}</span></div><div class="row"><span>Sold in total</span><span>${tl(S.total)}</span></div></div>
  <div class="card"><h3>This game</h3><div class="sub">It saves by itself in this browser, and to the cloud if you signed in on the games page.</div><div class="foot">${btn('rename', 'Rename the shop', true, 'ghost')}${btn('reset', 'Start over', true, 'ghost')}</div></div></div>`;
}

/* ---------- drawing ---------- */
const VIEWS = { shop: viewShop, aisles: viewAisles, buying: viewBuying, team: viewTeam, grow: viewGrow, books: viewBooks };
function head() {
  $('#name').textContent = S.name; $('#date').textContent = `${dateText(S.day)}, year ${E.date(S.day).year} · ${clock()}`;
  $('#cash').textContent = tl(S.cash); $('#rep').textContent = `Reputation ${Math.floor(S.rep)}`;
  const n = $('#now'); if (n) n.innerHTML = nowBar();
}
function draw() {
  if (pressing) { stale = true; return; } stale = false;
  head(); $('#main').innerHTML = VIEWS[tab]();
  document.querySelectorAll('#tabs button').forEach(b => { b.classList.toggle('on', b.dataset.tab === tab); });
  $('[data-tab=buying] i').classList.toggle('show', S.deals.some(d => d.off >= 0.3) || E.cal(S, S.day, 3).some(e => !E.has(S, 'buyer') && !(S.ready && S.ready.tag === e.tag)));
  const m = E.canMove(S); $('[data-tab=grow] i').classList.toggle('show', !!m && m.ok);
  document.querySelectorAll('#clock [data-speed]').forEach(b => b.classList.toggle('on', +b.dataset.speed === speed)); $('#mute').textContent = M.muted ? '🔇' : '🔊';
  const cv = $('#cv'); if (cv) F.attach(cv, S, id => { M.play('tap'); aisle = id && own(id) ? id : null; go('aisles'); });
  F.redraw();
}
function go(t) { tab = t; draw(); scrollTo(0, 0); }
let toastT; function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('show'), 3200); }
function setSpeed(v) { speed = v; F.setSpeed(v); document.querySelectorAll('#clock [data-speed]').forEach(b => b.classList.toggle('on', +b.dataset.speed === v)); }
const dlg = $('#dlg'); let back = 0;
function show(html, sticky) { dlg.innerHTML = html; dlg.dataset.sticky = sticky ? 1 : ''; if (!dlg.open) { back = speed; setSpeed(0); dlg.showModal(); } }
function hide() { dlg.close(); setSpeed(back); }
dlg.addEventListener('cancel', e => { e.preventDefault(); if (!dlg.dataset.sticky) hide(); });

function askEvent() {
  const ev = S.event, e = EVENTS.find(x => x.id === ev.id), fillIn = t => t.replace('{p}', ev.p ? GOOD[ev.p].name : ''); M.play('ask');
  show(`<h2>${e.icon} ${e.title}</h2><p>${fillIn(e.text)}</p><div class="actions">${e.opts.map((o, i) => { const c = E.eventCost(S, o); return btn('choose:' + i, `<span>${o.t}</span><span>${c ? tl(c) : ''}</span>`, c <= S.cash || e.opts.length === 1, i ? 'ghost' : ''); }).join('')}</div>`, true);
}
function flyerDialog() {
  const slots = E.flyerSlots(S); if (!draft) draft = E.flyerIdeas(S);
  const pool = GOODS.filter(g => S.p[g.id].on).map(g => [g, E.flyerPull(S, [g.id])]).sort((a, b) => b[1] - a[1]).slice(0, 24);
  for (const id of draft) if (!pool.some(x => x[0].id === id)) pool.push([GOOD[id], 0]);
  const y = dlg.scrollTop;
  show(`<h2>📰 New flyer</h2><p>Choose up to ${slots} products. They sell at 20% off for five days. Everyday things and goods in season pull best. Repeating last week's flyer bores people.</p>
    <div class="row"><b>${draft.length} of ${slots} chosen</b><b class="good">${pct(E.flyerPull(S, draft))} customers</b></div>
    <div class="pickers">${pool.map(([g]) => `<button data-act="pick:${g.id}" class="${draft.includes(g.id) ? 'on' : ''}" ${!draft.includes(g.id) && draft.length >= slots ? 'disabled' : ''}>${g.icon} ${g.name}<small>${pr(E.tidy(E.usual(S, g)))} → ${pr(E.tidy(E.usual(S, g) * 0.8))}</small></button>`).join('')}</div>
    <div class="actions">${btn('print', `<span>Print it</span><span>${tl(E.flyerCost(S))}</span>`, draft.length > 0 && S.cash >= E.flyerCost(S))}${btn('close', 'Not now', true, 'ghost')}</div>`); dlg.scrollTop = y;
}
function goalDone() {
  const g = S.done; S.done = null;
  if (g.last) { M.play('win'); show(`<h2>🏆 The biggest chain in Turkey</h2><p>It started with eight shelves and a till you ran yourself. Now ${esc(S.name)} sells more than anyone in the country.</p><p>You did it in ${num((S.day - S.born) / D.YLEN * 10) / 10} years and served ${num(S.served)} customers.</p><div class="actions">${btn('close', 'Keep playing')}</div>`); }
  else { M.play('goal'); toast(`⭐ ${g.t}. You get ${tl(g.prize)}.`); }
}

/* ---------- time ---------- */
function advance() {
  const d = S.day, seen = E.tick(S);
  if (S.day !== d) { if (speed < 9) M.play('day'); draw(); save(); }
  return seen;
}
function after() { if (S.event && !dlg.open) askEvent(); else if (S.done && !dlg.open) goalDone(); }
let prev = performance.now(), beat = 0;
setInterval(() => {
  const t = performance.now(), dt = Math.min(400, t - prev); prev = t;
  if (!speed || dlg.open || document.hidden) return;
  bag += dt * speed; let n = 0, seen = [];
  while (bag >= 240 && n < 6 && !S.event && !S.done) { bag -= 240; n++; seen = seen.concat(advance()); }
  if (n >= 6) bag = 0;
  if (n) { if (tab === 'shop') { const show1 = seen.length > 5 ? seen.filter(() => Math.random() < 5 / seen.length) : seen; for (const v of show1) F.enter(v); beat += n; F.redraw(); if (speed === 1 && seen.some(v => v.spent) && Math.random() < 0.35) M.play('beep'); } head(); after(); }
}, 40);
function closeUp() { const d = S.day; let n = 0; while (S.day === d && !S.event && n++ < 90) E.tick(S); F.clear(); draw(); save(); after(); if (S.day !== d) M.play('day'); }

/* ---------- buttons ---------- */
const no = t => { toast(t); };
const ACT = {
  open: id => { if (own(id)) { aisle = id; go('aisles'); } else no('Give this aisle a bay first.'); return 1; }, back: () => { aisle = null; go('aisles'); return 1; },
  bay: (id, d) => { if (!E.setBays(S, id, E.bays(S, id) + +d)) no('No free bay or not enough money.'); else if (+d > 0) M.play('buy'); },
  price: (id, v) => { S.a[id].price = +v; E.wipe(S); }, cover: (id, v) => { S.a[id].cover = +v; }, coverall: v => { for (const k in S.a) S.a[k].cover = +v; }, range: (id, v) => E.setPick(S, id, +v),
  list: id => { if (!E.toggle(S, id)) no('No room. Stop selling something else first.'); E.wipe(S); }, fix: id => { if (E.buyFix(S, id)) M.play('buy'); }, own: id => { if (E.buyOwn(S, id)) { M.play('goal'); toast(`${S.name} ${AISLE[id].name.toLowerCase()} is on the shelves.`); } },
  plan: () => { if (E.applyPlan(S)) { M.play('buy'); toast('The shelves are rearranged.'); } }, deal: (i, j) => { if (E.buyDeal(S, S.deals[+i], +j)) { M.play('buy'); toast('It is in your stockroom.'); } },
  prep: (t, i) => { const e = E.cal(S, S.day, 30).find(x => x.tag === t); if (e && E.doPrep(S, e, [0.5, 1, 1.6][+i])) { M.play('buy'); toast(`Ready for ${e.name}.`); } else no('That did not fit or cost too much.'); },
  hire: (k, d) => { E.hire(S, k, +d); }, help: k => { E.helper(S, k); }, up: k => { if (E.buyUp(S, k)) M.play('buy'); },
  move: () => { if (E.move(S)) { M.play('goal'); F.clear(); tab = 'aisles'; aisle = null; toast(`Welcome to your ${E.tier(S).name.toLowerCase()}. Fill the new bays.`); scrollTo(0, 0); } },
  fmt: (id, f) => { chosen[id] = f; }, branch: (id, f) => { if (E.openBranch(S, +id, f)) { M.play('goal'); toast(`${PLACES[id].name} is open.`); } }, lvl: i => { if (E.levelBranch(S, S.branches[+i])) M.play('buy'); }, depot: () => { if (E.buyDepot(S)) M.play('buy'); },
  refit: i => { const b = S.branches[+i], p = PLACES[b.id]; show(`<h2>${p.name}</h2><p>${p.about}. Which shop suits this place better?</p><div class="actions">${Object.entries(FORMATS).filter(([k]) => k !== b.f).map(([k, x]) => { const c = Math.round(E.branchCost(S, p, k) * 0.35); return btn(`refitto:${i}:${k}`, `<span>${x.icon} ${x.name}</span><span>${tl(c)}</span>`, S.cash >= c, 'ghost'); }).join('')}${btn('close', 'Leave it', true, 'ghost')}</div>`); return 1; },
  refitto: (i, f) => { if (E.refit(S, S.branches[+i], f)) M.play('buy'); hide(); }, borrow: () => { E.borrow(S, Math.round(E.loanMax(S) / 2e3) * 1e3); }, repay: () => { E.repay(S, S.loan); },
  flyer: () => { draft = null; flyerDialog(); return 1; }, pick: id => { draft = draft.includes(id) ? draft.filter(x => x !== id) : [...draft, id]; flyerDialog(); return 1; }, print: () => { if (E.printFlyer(S, draft)) { M.play('buy'); toast('The flyers are in every letterbox.'); } draft = null; hide(); },
  close: () => { hide(); }, choose: i => { const m = E.choose(S, +i); if (m === null) return no('Not enough money.'); show(`<p style="font-size:17px">${m}</p><div class="actions">${btn('close', 'Carry on')}</div>`); draw(); return 1; },
  begin: () => { S.name = ($('#nm').value.trim() || 'Super Bakkal').slice(0, 24); S.named = 1; hide(); setSpeed(1); save(); },
  rename: () => { show(`<h2>Rename the shop</h2><input type="text" id="nm" maxlength="24" value="${esc(S.name)}" aria-label="Shop name"><div class="actions">${btn('named', 'Save the name')}${btn('close', 'Cancel', true, 'ghost')}</div>`); return 1; }, named: () => { S.name = ($('#nm').value.trim() || S.name).slice(0, 24); hide(); },
  reset: () => { show(`<h2>Start over?</h2><p>${esc(S.name)} will be gone for good, on every device you sync.</p><div class="actions">${btn('resetyes', 'Delete it and start over')}${btn('close', 'Keep playing', true, 'ghost')}</div>`); return 1; }, resetyes: () => { gone = true; try { localStorage.removeItem(KEY); } catch (e) { /* private mode */ } location.reload(); return 1; }
};
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  if (b.dataset.speed !== undefined) { setSpeed(+b.dataset.speed); M.play('tap'); return; }
  if (b.dataset.tab) { if (b.dataset.tab === 'aisles') aisle = null; M.play('tap'); go(b.dataset.tab); return; }
  if (b.id === 'skip') { closeUp(); return; } if (b.id === 'mute') { M.toggle(); $('#mute').textContent = M.muted ? '🔇' : '🔊'; return; }
  if (!b.dataset.act) return;
  const [a, ...r] = b.dataset.act.split(':'); if (!ACT[a](...r)) draw(); save(); after();
});
// don't swap the page under a finger that is pressing a button
const press = () => { pressing = true; }, lift = () => { setTimeout(() => { pressing = false; if (stale) draw(); }, 0); };
$('#main').addEventListener('pointerdown', press); for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, lift);
document.addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') { if (e.key === 'Enter' && dlg.open) { const b = dlg.querySelector('.actions button'); if (b) b.click(); } return; } if (e.key === ' ' && !dlg.open && e.target.tagName !== 'BUTTON') { e.preventDefault(); setSpeed(speed ? 0 : 1); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); }); window.addEventListener('pagehide', save); setInterval(save, 10000);
draw(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => F.redraw());
if (!S.named) show(`<h2>Your first shop</h2><p>Eight shelves, one till and a street full of neighbours. Make it the biggest supermarket chain in Turkey.</p><p>Orders and shelf prices run by themselves. You decide what gets space, how cheap to be, when to stock up for heatwaves and holidays, and when to move somewhere bigger.</p><label for="nm"><b>Name of the shop</b></label><input type="text" id="nm" maxlength="24" value="Super Bakkal"><div class="actions">${btn('begin', 'Open the shop')}</div>`, true);
else if (S.event) askEvent();
window.__game = { get S() { return S; }, draw, E };
})();
