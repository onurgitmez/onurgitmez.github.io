// All drawing and clicking. It reads the game state and calls engine functions; it never
// changes game rules itself.
import { G } from './state.js';
import * as E from './engine.js';
import * as C from './config.js';
import { fmt, fmtTime } from './utils.js';
import { setSoundEnabled } from './audio.js';

const { BUSINESSES, SECTORS, MANAGERS, RARITY, TRAITS, BOARDROOM, ACHIEVEMENTS, MILESTONES, SECTOR_BONUS, HQ } = C;

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
function el(html) {
    const t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
}
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const money = (n) => '$' + fmt(n, n < 10 ? 2 : n < 100 ? 1 : 0);

const setText = (node, text) => { if (node.textContent !== text) node.textContent = text; };

let currentTab = 'empire';
const sectorRefs = [];
const bizRefs = [];
const tabSig = {};
let modalKind = null;       // 'event' | 'picker' | 'recruit' | 'info' | null
let shownChoice = null;

// ===== BUILD THE EMPIRE TAB (once) =====
function buildEmpire() {
    const root = $('#sectors');
    root.innerHTML = '';
    SECTORS.forEach((sec, s) => {
        const section = el(`
            <section class="sector" style="--sc:${sec.color}" hidden>
                <div class="sec-head">
                    <div class="sec-title" data-act="fold" data-arg="${s}" title="Fold or open this sector"><span class="fold">▾</span><span class="sec-ico">${sec.icon}</span>
                        <div><h2>${sec.name}</h2><small class="sec-inc"></small></div></div>
                    <div class="sec-bonus"><div class="bar"><i></i></div><small></small></div>
                    <div class="sec-mgrs"></div>
                </div>
                <div class="biz-grid"></div>
            </section>`);
        const grid = $('.biz-grid', section);
        sectorRefs[s] = {
            root: section, inc: $('.sec-inc', section), bar: $('.sec-bonus i', section),
            bonus: $('.sec-bonus small', section), mgrs: $('.sec-mgrs', section), sig: ''
        };
        BUSINESSES.filter(b => b.sector === s).forEach(b => {
            const card = el(`
                <div class="biz" hidden>
                    <div class="biz-top">
                        <span class="biz-ico">${b.icon}</span>
                        <div class="biz-name"><b>${b.name}</b><small class="biz-rate"></small></div>
                        <div class="biz-count">0</div>
                    </div>
                    <div class="ms"><div class="bar"><i></i></div><small></small></div>
                    <button class="upg" data-act="upgrade" data-arg="${b.id}"></button>
                    <button class="buy" data-act="buy" data-arg="${b.id}"><span></span><b></b></button>
                </div>`);
            const lock = el(`<div class="biz locked" hidden><span class="biz-ico">🔒</span><div><b>${b.name}</b><small></small></div></div>`);
            grid.append(card, lock);
            bizRefs[b.id] = {
                card, lock, count: $('.biz-count', card), rate: $('.biz-rate', card),
                bar: $('.ms i', card), ms: $('.ms small', card), upg: $('.upg', card), buy: $('.buy', card),
                lockText: $('small', lock)
            };
        });
        root.append(section);
    });
}

// ===== LIVE UPDATES =====
function updateHeader() {
    $('#h-cash').textContent = money(G.cash);
    $('#hustle-val').textContent = `+${money(E.hustleValue())}`;
    $('#h-income').textContent = `+${money(E.income())}/s`;
    $('#h-clout').textContent = `🏅 ${fmt(G.clout)}`;
    const showShares = G.sharesTotal > 0 || E.canIPO();
    $('#h-shares-wrap').hidden = !showShares;
    $('#h-shares').textContent = `📣 ${fmt(G.shares)}`;
    $('#h-buffs').innerHTML = G.buffs.map(b => {
        const secName = b.sector !== null ? ` (${SECTORS[b.sector].name})` : '';
        return `<span class="chip ${b.mult >= 1 ? 'good' : 'bad'}">${esc(b.name)}${secName} ×${b.mult} · ${fmtTime(b.until - G.time)}</span>`;
    }).join('');
    const ready = E.canIPO();
    const badge = $('#b-boardroom');
    badge.hidden = !ready;
    badge.textContent = 'IPO';
    const open = G.contracts.offers.length;
    const cb = $('#b-contracts');
    cb.hidden = open === 0;
    cb.textContent = open;
}

function updateEmpire() {
    const mode = G.settings.buy;
    $$('#buy-modes button').forEach(b => b.classList.toggle('active', b.dataset.arg === String(mode)));
    const n = E.affordableUpgrades();
    const ub = $('#btn-upgrades');
    setText($('b', ub), `(${n})`);
    ub.disabled = n === 0;
    const ap = $('#btn-autopilot');
    ap.hidden = E.lvl('autopilot') < 1;
    setText($('b', ap), G.settings.autopilot ? 'on' : 'off');
    ap.classList.toggle('on', !!G.settings.autopilot);

    SECTORS.forEach((sec, s) => {
        const R = sectorRefs[s];
        const first = BUSINESSES.find(b => b.sector === s).id;
        const visible = E.isUnlocked(first);
        R.root.hidden = !visible;
        if (!visible) return;

        R.root.classList.toggle('folded', G.settings.folded.includes(s));
        R.inc.textContent = `${money(E.sectorIncome(s))}/s · ×${fmt(E.sectorMultiplier(s), 2)}`;
        const min = E.sectorMin(s), tier = E.sectorTier(s), next = SECTOR_BONUS[tier];
        if (next) {
            R.bar.style.width = Math.min(100, min / next.at * 100) + '%';
            R.bonus.textContent = `Own ${next.at} of each → ×${next.mult} · ${min}/${next.at}`;
        } else {
            R.bar.style.width = '100%';
            R.bonus.textContent = 'All sector bonuses earned ✓';
        }
        // manager slots (only rebuilt when something about them changes)
        const sig = G.slots[sec.id].slice(0, E.slotCount()).map(m => m ? m + G.roster[m].level + G.roster[m].stars : '-').join(',') + E.slotCount() + Object.keys(G.roster).length;
        if (sig !== R.sig) {
            R.sig = sig;
            R.mgrs.innerHTML = G.slots[sec.id].slice(0, E.slotCount()).map((mid, k) => {
                if (!mid || !G.roster[mid]) {
                    return `<button class="slot empty" data-act="slot" data-arg="${s}:${k}" title="Assign a manager">＋<small>Manager</small></button>`;
                }
                const mp = E.managerPower(mid, s);
                return `<button class="slot" style="--rc:${RARITY[mp.def.rarity].color}" data-act="slot" data-arg="${s}:${k}"
                    title="${esc(mp.def.name)}: +${Math.round(mp.income * 100)}% income">
                    <span>${mp.def.icon}</span><small>Lv ${mp.r.level}${mp.match < 1 ? ' ⚠' : ''}</small></button>`;
            }).join('');
        }
    });

    BUSINESSES.forEach(b => {
        const R = bizRefs[b.id];
        const unlocked = E.isUnlocked(b.id);
        const showLock = !unlocked && (b.id === 0 || E.isUnlocked(b.id - 1));
        R.card.hidden = !unlocked;
        R.lock.hidden = !showLock;
        if (showLock) R.lockText.textContent = `Own 1 ${BUSINESSES[b.id - 1].name} · first one costs ${money(E.unitCost(b.id))}`;
        if (!unlocked) return;

        const count = G.biz[b.id];
        R.count.textContent = count;
        R.rate.textContent = count ? `${money(E.bizIncome(b.id))}/s · ${money(E.unitIncome(b.id))} each` : `${money(E.unitIncome(b.id))}/s each`;

        const nextMs = MILESTONES.find(t => t > count);
        if (nextMs) {
            const prev = [...MILESTONES].reverse().find(t => t <= count) || 0;
            R.bar.style.width = ((count - prev) / (nextMs - prev) * 100) + '%';
            R.ms.textContent = `${count}/${nextMs} → income ×${C.MILESTONE_MULT}`;
        } else {
            R.bar.style.width = '100%';
            R.ms.textContent = 'All milestones reached ✓';
        }

        const u = E.nextUpgrade(b.id);
        if (!u) {
            R.upg.textContent = '⚡ All upgrades bought ✓';
            R.upg.disabled = true;
        } else if (!u.ready) {
            R.upg.textContent = `🔒 Own ${u.at} for a ×${u.mult} upgrade`;
            R.upg.disabled = true;
        } else {
            R.upg.textContent = `⚡ Income ×${u.mult} · ${money(u.cost)}`;
            R.upg.disabled = G.cash < u.cost;
        }
        R.upg.classList.toggle('ready', !!u && u.ready && G.cash >= u.cost);

        const want = E.wantedAmount(b.id, mode);
        const cost = E.bulkCost(b.id, want);
        const can = G.cash >= cost;
        // Only the text changes: replacing the elements would swallow a click in progress
        setText(R.buy.firstChild, `Buy ×${want}`);
        setText(R.buy.lastChild, money(cost));
        R.buy.disabled = !can;
        R.card.classList.toggle('affordable', can);
    });
}

// ===== TABS =====
function showTab(name) {
    currentTab = name;
    $$('#tabs button').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
    $$('main .tab').forEach(t => t.classList.toggle('active', t.id === 'tab-' + name));
    delete tabSig[name];
    renderTab();
}

function renderTab() {
    const fns = { managers: renderManagers, contracts: renderContracts, boardroom: renderBoardroom, more: renderMore };
    if (fns[currentTab]) fns[currentTab]();
}

// --- Managers ---
function renderManagers() {
    const host = $('#tab-managers');
    const rc = E.recruitCost();
    const sig = [JSON.stringify(G.roster), JSON.stringify(G.slots), G.clout, E.slotCount()].join('|');
    if (tabSig.managers !== sig) {
        tabSig.managers = sig;
        const owned = MANAGERS.filter(m => G.roster[m.id]);
        const ordered = [...MANAGERS].sort((a, b) => (G.roster[b.id] ? 1 : 0) - (G.roster[a.id] ? 1 : 0));
        const cards = ordered.map(def => {
            const r = G.roster[def.id];
            const rar = RARITY[def.rarity];
            const home = SECTORS[def.sector];
            if (!r) {
                return `<div class="mgr unowned" style="--rc:${rar.color}">
                    <div class="mgr-ico">❔</div><div class="mgr-body"><b>???</b>
                    <small><span class="rar">${rar.label}</span> · ${home.icon} ${home.name}</small></div></div>`;
            }
            const mp = E.managerPower(def.id, def.sector);
            const lc = E.levelCost(def.id);
            const maxed = r.level >= C.MANAGER_MAX_LEVEL;
            const where = SECTORS.flatMap((s, si) => G.slots[s.id].slice(0, E.slotCount()).map((m, k) => ({ s, si, k, m })))
                .find(x => x.m === def.id);
            const options = [`<option value="">Not working</option>`].concat(
                SECTORS.flatMap((s, si) => G.slots[s.id].slice(0, E.slotCount()).map((m, k) =>
                    `<option value="${si}:${k}" ${where && where.si === si && where.k === k ? 'selected' : ''}>${s.icon} ${s.name}${E.slotCount() > 1 ? ' #' + (k + 1) : ''}${si === def.sector ? ' (home)' : ''}</option>`))
            ).join('');
            return `<div class="mgr" style="--rc:${rar.color}">
                <div class="mgr-ico">${def.icon}</div>
                <div class="mgr-body">
                    <div class="mgr-name"><b>${def.name}</b><span class="stars">${'★'.repeat(r.stars)}${'☆'.repeat(C.MANAGER_MAX_STARS - r.stars)}</span></div>
                    <small><span class="rar">${rar.label}</span> · ${home.icon} ${home.name} specialist</small>
                    <small>Lv ${r.level}/${C.MANAGER_MAX_LEVEL} · +${Math.round(mp.income * 100)}% ${home.name} income</small>
                    <small class="trait">${TRAITS[def.trait].icon} ${TRAITS[def.trait].text(mp.trait)}</small>
                    <div class="mgr-actions">
                        <select data-act="assignsel" data-arg="${def.id}">${options}</select>
                        <button class="pill" data-act="levelup" data-arg="${def.id}" ${maxed || G.clout < lc ? 'disabled' : ''}>${maxed ? 'MAX' : `Level up · 🏅${lc}`}</button>
                    </div>
                </div></div>`;
        }).join('');
        host.innerHTML = `
            <div class="panel recruit">
                <div>
                    <h3>Headhunter</h3>
                    <p>Hire a random manager. Managers boost their home sector's income and have a special trait. Duplicates add a star (up to 5). Every ${C.PITY_EVERY}th hire is at least Rare.</p>
                    <small id="pity"></small>
                </div>
                <button class="big" id="recruit-btn" data-act="recruit"><span>Recruit</span><b></b></button>
            </div>
            <p class="hint">A manager works full power in their home sector and ${Math.round(C.OFF_SECTOR_EFFECT * 100)}% elsewhere (⚠). Levels cost Clout 🏅 (from contracts, sector bonuses and opportunities), and are kept forever.</p>
            <div class="mgr-grid">${cards}</div>
            ${owned.length === 0 ? '<p class="hint">No managers yet. Your first hire is cheap.</p>' : ''}`;
    }
    const btn = $('#recruit-btn', host);
    if (btn) {
        setText(btn.lastChild, money(rc));
        btn.disabled = G.cash < rc;
        $('#pity', host).textContent = `Guaranteed Rare or better in ${Math.max(1, C.PITY_EVERY - G.pity)} hire${C.PITY_EVERY - G.pity === 1 ? '' : 's'} · Roster ${Object.keys(G.roster).length}/${MANAGERS.length}`;
    }
}

// --- Contracts ---
function progText(c, active, cur, target) {
    const parts = [];
    if (active) parts.push(`${fmt(Math.min(cur, target))} / ${fmt(target)}`);
    if (active && c.type === 'rush') parts.push(`time left ${fmtTime(Math.max(0, c.endsAt - G.time))}`);
    if (!active) parts.push(`expires in ${fmtTime(Math.max(0, c.expires - G.time))}`);
    return parts.join(' · ');
}
function contractHTML(c, active) {
    const [cur, target] = E.contractProgress(c);
    const rw = E.contractReward(c);
    const pctDone = Math.min(100, target > 0 ? cur / target * 100 : 0);
    return `<div class="contract ${active ? 'active' : ''}" data-cid="${c.id}">
        <div class="c-main">
            <b>${E.describeContract(c)}</b>
            <small>Reward: ${money(rw.cash)} + 🏅${rw.clout}</small>
            <div class="bar"><i style="width:${pctDone}%"></i></div>
            <small class="c-prog">${progText(c, active, cur, target)}</small>
        </div>
        ${active
            ? `<button class="pill" data-act="drop" data-arg="${c.id}">Abandon</button>`
            : `<button class="pill gold" data-act="accept" data-arg="${c.id}" ${G.contracts.active.length >= E.activeContractMax() ? 'disabled' : ''}>Accept</button>`}
    </div>`;
}
function renderContracts() {
    const host = $('#tab-contracts');
    const K = G.contracts;
    const sig = K.offers.map(c => c.id).join(',') + '|' + K.active.map(c => c.id).join(',') + '|' + E.contractSlotCount() + '|' + E.activeContractMax();
    if (tabSig.contracts !== sig) {
        tabSig.contracts = sig;
        host.innerHTML = `
            <div class="panel">
                <h3>Active contracts <small>${K.active.length}/${E.activeContractMax()}</small></h3>
                ${K.active.length ? K.active.map(c => contractHTML(c, true)).join('') : '<p class="hint">Accept contracts below. Progress is tracked automatically.</p>'}
            </div>
            <div class="panel">
                <h3>Offers <small>${K.offers.length}/${E.contractSlotCount()} · a new one arrives about every ${fmtTime(C.CONTRACT_SPAWN_SECONDS * (1 - 0.15 * E.lvl('bureau')))}</small></h3>
                ${K.offers.length ? K.offers.map(c => contractHTML(c, false)).join('') : '<p class="hint">No offers right now. Check back soon.</p>'}
                <p class="hint">Rewards are minutes of your income, so they stay worthwhile as you grow. Rush contracts need a burst: buy upgrades and catch opportunities!</p>
            </div>`;
        return;
    }
    // live progress without rebuilding (keeps buttons clickable)
    $$('.contract', host).forEach(div => {
        const c = [...K.active, ...K.offers].find(x => x.id === +div.dataset.cid);
        if (!c) return;
        const [cur, target] = E.contractProgress(c);
        $('.bar i', div).style.width = Math.min(100, target > 0 ? cur / target * 100 : 0) + '%';
        const active = div.classList.contains('active');
        $('.c-prog', div).textContent = progText(c, active, cur, target);
    });
}

// --- Boardroom ---
function renderBoardroom() {
    const host = $('#tab-boardroom');
    const gain = E.ipoGain();
    const sig = [G.shares, JSON.stringify(G.boardroom), gain, E.canIPO(), G.sharesTotal, G.hq, G.stake].join('|');
    if (tabSig.boardroom !== sig) {
        tabSig.boardroom = sig;
        const perks = Object.keys(BOARDROOM).map(id => {
            const p = BOARDROOM[id], l = E.lvl(id), maxed = l >= p.max;
            const cost = maxed ? 0 : p.cost(l);
            return `<div class="perk">
                <div><b>${p.name}</b> <span class="lv">${l}/${p.max}</span>
                    <small>${maxed ? p.desc(l - 1) : p.desc(l)}</small></div>
                <button class="pill gold" data-act="perk" data-arg="${id}" ${maxed || G.shares < cost ? 'disabled' : ''}>${maxed ? 'MAX' : `📣 ${cost.toLocaleString('en-US')}`}</button>
            </div>`;
        }).join('');
        host.innerHTML = `
            <div class="panel ipo">
                <h3>📣 Go Public (IPO)</h3>
                <p>Cash out your empire. You restart with nothing but keep your managers, Clout, achievements, Boardroom perks, and every Share you earn.
                   Each Share you have ever earned adds <b>+${C.SHARE_BONUS * 100}%</b> income, forever (less for each one after the first ${C.SHARE_FULL}).</p>
                <div class="ipo-stats">
                    <div><small>Earned this run</small><b id="ipo-earned">${money(G.earnedRun)}</b></div>
                    <div><small>Shares you would get</small><b id="ipo-gain">📣 ${fmt(gain)}</b></div>
                    <div><small>Your Shares (total earned)</small><b>📣 ${fmt(G.sharesTotal)}</b></div>
                    <div><small>Income from Shares</small><b>×${fmt(E.shareMult(), 2)}${gain ? ` → ×${fmt(E.shareMult(G.sharesTotal + gain), 2)}` : ''}</b></div>
                    <div><small>Next Share at</small><b id="ipo-next">${money(E.nextIpoShareAt())}</b></div>
                </div>
                <button class="big gold" data-act="ipo" ${E.canIPO() ? '' : 'disabled'}>${E.canIPO() ? `IPO now: +${fmt(gain)} Shares` : `Earn ${money(C.IPO_BASE)} to unlock IPO`}</button>
                ${G.stake < 1 ? `<p class="hint">💸 Investors own ${Math.round((1 - G.stake) * 100)}% of this run's IPO.</p>` : ''}
                <p class="hint">Tip: IPO when you would at least double your Shares, or when progress stalls.</p>
            </div>
            <div class="panel hq">
                <h3>🏙️ World HQ <small>${G.hq}/${HQ.length} · the final goal</small></h3>
                ${G.hq === HQ.length ? `<p>You finished it after ${fmtTime(G.wonAt)} of play. The whole world works for you.</p>` : '<p class="hint">Build your headquarters with Shares. Each phase lasts forever.</p>'}
                ${HQ.map((x, i) => `<div class="perk ${i > G.hq ? 'later' : ''}"><div><b>${x.icon} ${x.name}</b><small>${x.desc}</small></div>
                    ${i < G.hq ? '<span class="lv">Built ✓</span>' : `<button class="pill gold" data-act="hq" ${i > G.hq || G.shares < x.cost ? 'disabled' : ''}>📣 ${x.cost.toLocaleString('en-US')}</button>`}</div>`).join('')}
            </div>
            <div class="panel">
                <h3>Boardroom <small>Spend Shares: 📣 ${fmt(G.shares)} available</small></h3>
                ${perks}
            </div>`;
    }
    const earned = $('#ipo-earned', host), next = $('#ipo-next', host);
    if (earned) { earned.textContent = money(G.earnedRun); next.textContent = money(E.nextIpoShareAt()); }
}

// --- More (trophies, stats, save) ---
let lastStatsAt = 0;
function renderMore() {
    const host = $('#tab-more');
    const sig = JSON.stringify(G.achievements) + G.settings.sound;
    if (tabSig.more !== sig) {
        tabSig.more = sig;
        const ach = Object.entries(ACHIEVEMENTS).map(([k, a]) => `
            <div class="ach ${G.achievements[k] ? 'got' : ''}"><span>${a.icon}</span><div><b>${a.name}</b><small>${a.desc}</small></div></div>`).join('');
        host.innerHTML = `
            <div class="panel"><h3>Statistics</h3><div id="stats-list" class="stats"></div></div>
            <div class="panel"><h3>Trophies <small>${E.achievementCount()}/${Object.keys(ACHIEVEMENTS).length} · +${C.ACH_BONUS * 100}% income each</small></h3><div class="ach-grid">${ach}</div></div>
            <div class="panel">
                <h3>Settings & save</h3>
                <div class="row">
                    <button class="pill" data-act="sound">${G.settings.sound ? '🔊 Sound on' : '🔇 Sound off'}</button>
                    <button class="pill" data-act="export">📤 Export save</button>
                    <button class="pill danger" data-act="reset">🗑️ Reset everything</button>
                </div>
                <textarea id="save-box" placeholder="Export gives you a code here. To import, paste a code and press Import."></textarea>
                <div class="row"><button class="pill" data-act="import">📥 Import</button></div>
                <p class="hint">The game saves automatically every 20 seconds and when you leave. Offline earnings run up to ${C.OFFLINE_BASE_HOURS + 4 * E.lvl('offline')} hours.</p>
            </div>`;
        lastStatsAt = 0;
    }
    if (performance.now() - lastStatsAt > 1000) {
        lastStatsAt = performance.now();
        const rows = [
            ['Time played', fmtTime(G.time)], ['This run', fmtTime(G.runTime)],
            ['Earned this run', money(G.earnedRun)], ['Earned all time', money(G.earnedAll)],
            ['Businesses bought', G.stats.purchases.toLocaleString()], ['Upgrades bought', G.stats.upgradesBought],
            ['Contracts done', G.stats.contractsDone], ['Opportunities caught', G.stats.bubbles],
            ['Events seen', G.stats.events], ['Hustles', (G.stats.hustles || 0).toLocaleString()], ['IPOs', G.ipoCount], ['Managers hired', G.recruits.toLocaleString()], ['Income multiplier from Shares & trophies', '×' + fmt(E.globalMult(), 2)]
        ];
        $('#stats-list', host).innerHTML = rows.map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`).join('');
    }
}

// ===== MODALS =====
function openModal(kind, html) {
    modalKind = kind;
    $('#modal-card').innerHTML = html;
    $('#modal').hidden = false;
}
export function closeModal() {
    if (modalKind === 'event') return;   // events must be answered
    modalKind = null;
    $('#modal').hidden = true;
}

function openSlotPicker(s, k) {
    const sec = SECTORS[s];
    const current = G.slots[sec.id][k];
    const list = Object.keys(G.roster).map(mid => ({ mp: E.managerPower(mid, s), mid }))
        .sort((a, b) => b.mp.income - a.mp.income);
    const rows = list.map(({ mp, mid }) => {
        const where = SECTORS.find(x => G.slots[x.id].slice(0, E.slotCount()).includes(mid));
        return `<button class="pick ${mid === current ? 'cur' : ''}" style="--rc:${RARITY[mp.def.rarity].color}" data-act="pick" data-arg="${s}:${k}:${mid}">
            <span class="pk-ico">${mp.def.icon}</span>
            <span class="pk-body"><b>${mp.def.name}</b>
                <small>Lv ${mp.r.level} · +${Math.round(mp.income * 100)}% ${sec.name}${mp.match < 1 ? ' ⚠ off-sector' : ''} · ${TRAITS[mp.def.trait].icon} ${TRAITS[mp.def.trait].text(mp.trait)}</small>
                ${where && mid !== current ? `<small class="warn">Currently in ${where.icon} ${where.name}: moving them leaves that slot empty</small>` : ''}</span>
        </button>`;
    }).join('');
    openModal('picker', `
        <h3>${sec.icon} ${sec.name}: choose a manager</h3>
        <div class="picks">${rows || '<p class="hint">You have no managers yet. Recruit one in the Managers tab.</p>'}</div>
        <div class="row">
            ${current ? `<button class="pill" data-act="pick" data-arg="${s}:${k}:">Remove manager</button>` : ''}
            <button class="pill" data-act="closemodal">Close</button>
        </div>`);
}

export function showRecruit(res) {
    if (!res) return;
    const rar = RARITY[res.def.rarity];
    const note = res.isNew ? 'New manager!' : res.star ? 'Duplicate: +1 star!' : `Maxed out: +${res.clout} Clout`;
    openModal('recruit', `
        <div class="reveal" style="--rc:${rar.color}">
            <div class="reveal-ico">${res.def.icon}</div>
            <h3>${res.def.name}</h3>
            <p><span class="rar">${rar.label}</span> · ${SECTORS[res.def.sector].icon} ${SECTORS[res.def.sector].name} specialist</p>
            <p>${TRAITS[res.def.trait].icon} ${TRAITS[res.def.trait].label}</p>
            <p class="note">${note}</p>
            <button class="pill gold" data-act="closemodal">Nice</button>
        </div>`);
}

function renderEventModal() {
    const pc = E.getPendingChoice();
    if (!pc) {
        if (modalKind === 'event') { modalKind = null; $('#modal').hidden = true; }
        shownChoice = null;
        return;
    }
    if (shownChoice !== pc) {
        shownChoice = pc;
        openModal('event', `
            <h3>${pc.event.name}</h3>
            <p>${esc(pc.desc)}</p>
            <div class="choices">${pc.event.choices.map((c, i) =>
                `<button class="pill ${c.def ? '' : 'gold'}" data-act="choice" data-arg="${i}" ${E.canChoose(i) ? '' : 'disabled'}>${c.label}</button>`).join('')}</div>
            <div class="bar timer"><i></i></div>
            <small>If you don't choose, "${pc.event.choices[pc.defaultIndex].label}" is picked.</small>`);
    }
    const left = Math.max(0, pc.deadline - G.time) / C.EVENT_TIMEOUT;
    const bar = $('#modal-card .timer i');
    if (bar) bar.style.width = (left * 100) + '%';
    $$('#modal-card .choices button').forEach((b, i) => { b.disabled = !E.canChoose(i); });
}

// ===== BUBBLE & TOASTS =====
let bubbleShown = false;
function renderBubble() {
    const b = $('#bubble');
    const vis = E.bubbleVisible();
    if (vis && !bubbleShown) {
        bubbleShown = true;
        b.style.left = (8 + Math.random() * 78) + '%';
        b.style.top = (22 + Math.random() * 60) + '%';
        b.hidden = false;
    } else if (!vis && bubbleShown) {
        bubbleShown = false;
        b.hidden = true;
    }
    if (vis) $('i', b).style.width = (E.bubbleSecondsLeft() / C.BUBBLE_LIFETIME * 100) + '%';
}

export function toast(title, desc, kind = 'positive', ms = 4000) {
    const t = el(`<div class="toast ${kind}"><b>${esc(title)}</b><small>${esc(desc || '')}</small></div>`);
    const box = $('#toasts');
    box.prepend(t);
    const most = innerWidth < 700 ? 1 : 3;
    while (box.children.length > most) box.lastChild.remove();
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, ms);
}

// ===== MAIN RENDER =====
export function render() {
    updateHeader();
    if (currentTab === 'empire') updateEmpire();
    else renderTab();
    renderEventModal();
    renderBubble();
}

// ===== CLICKS =====
function onAction(act, arg, target) {
    switch (act) {
        case 'hustle': E.hustle(); break;
        case 'buy': E.buy(+arg); break;
        case 'upgrade': E.buyUpgrade(+arg); break;
        case 'buymode': G.settings.buy = (arg === 'next' || arg === 'max') ? arg : +arg; break;
        case 'upgradeall': E.buyAllUpgrades(); break;
        case 'autopilot': G.settings.autopilot = !G.settings.autopilot; break;
        case 'slot': { const [s, k] = arg.split(':').map(Number); openSlotPicker(s, k); break; }
        case 'pick': {
            const [s, k, mid] = arg.split(':');
            E.assign(SECTORS[+s].id, +k, mid || null);
            tabSig.managers = null;
            closeModal();
            break;
        }
        case 'recruit': { const r = E.recruit(); if (r) showRecruit(r); break; }
        case 'levelup': E.levelUp(arg); break;
        case 'accept': E.acceptContract(+arg); break;
        case 'drop': E.dropContract(+arg); break;
        case 'bubble': E.claimBubble(); break;
        case 'choice': E.resolveChoice(+arg); break;
        case 'ipo':
            if (E.canIPO() && confirm(`Go public?\n\nYou will get ${E.ipoGain()} Shares (income from Shares ×${fmt(E.shareMult(), 2)} → ×${fmt(E.shareMult(G.sharesTotal + E.ipoGain()), 2)}) and restart your empire.\nManagers, Clout, trophies and Boardroom perks are kept.`)) {
                E.doIPO();
                tabSig.boardroom = null;
            }
            break;
        case 'perk': E.buyBoardroom(arg); break;
        case 'hq':
            if (E.buildHQ() && G.hq === HQ.length) openModal('info', `<div class="reveal" style="--rc:#fbbf24"><div class="reveal-ico">🏙️</div><h3>You did it!</h3>
                <p>From one lemonade stand to the World HQ in ${fmtTime(G.wonAt)} of play and ${G.ipoCount} IPOs.</p><p class="note">All income doubles. Keep playing for as long as you like.</p>
                <button class="pill gold" data-act="closemodal">Thank you</button></div>`);
            break;
        case 'fold': {
            const f = G.settings.folded, s = +arg;
            G.settings.folded = f.includes(s) ? f.filter(x => x !== s) : [...f, s];
            break;
        }
        case 'closemodal': closeModal(); break;
        case 'sound':
            G.settings.sound = !G.settings.sound;
            setSoundEnabled(G.settings.sound);
            break;
        case 'export': {
            const code = E.exportSave();
            const box = $('#save-box');
            box.value = code;
            box.select();
            if (navigator.clipboard) navigator.clipboard.writeText(code).then(() => toast('Save copied', 'Paste it somewhere safe.'), () => {});
            break;
        }
        case 'import': {
            const code = $('#save-box').value.trim();
            if (!code) { toast('Nothing to import', 'Paste a save code first.', 'negative'); break; }
            if (confirm('Importing replaces your current game. Continue?')) {
                if (E.importSave(code)) location.reload();
                else toast('Invalid code', 'That save code could not be read.', 'negative');
            }
            break;
        }
        case 'reset':
            if (confirm('Reset EVERYTHING, including Shares, managers and trophies? This cannot be undone.')) {
                E.wipeSave();
                location.reload();
            }
            break;
    }
    E.dirty();
    render();
}

export function initUI() {
    buildEmpire();
    // The toolbar sticks right below the header, whose height changes with active effects
    const top = $('#top');
    new ResizeObserver(() => document.documentElement.style.setProperty('--top', top.offsetHeight + 'px')).observe(top);
    setSoundEnabled(G.settings.sound);
    $('#tabs').addEventListener('click', (e) => {
        const b = e.target.closest('button[data-tab]');
        if (b) showTab(b.dataset.tab);
    });
    document.addEventListener('click', (e) => {
        if (e.target.id === 'modal') { closeModal(); return; }
        const t = e.target.closest('[data-act]');
        if (!t || t.disabled || t.tagName === 'SELECT') return;
        onAction(t.dataset.act, t.dataset.arg, t);
    });
    document.addEventListener('change', (e) => {
        const t = e.target;
        if (t.dataset && t.dataset.act === 'assignsel') {
            const mid = t.dataset.arg;
            if (t.value === '') {
                SECTORS.forEach(s => G.slots[s.id].forEach((m, k) => { if (m === mid) E.assign(s.id, k, null); }));
            } else {
                const [s, k] = t.value.split(':').map(Number);
                E.assign(SECTORS[s].id, k, mid);
            }
            tabSig.managers = null;
            render();
        }
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });
    render();
}
