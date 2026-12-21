// Everything the player sees. Reads state from the engine and calls its actions.
import { G } from './state.js';
import { C, ACHIEVEMENTS, WONDERS, WONDER_BONUS, ERA_NAMES, LEGACY_UPGRADES } from './config.js';
import { JOB_INFO, BUILDING_INFO, TECH_INFO } from './info.js';
import { formatTime, formatNumber, formatRate, formatDuration, log } from './utils.js';
import * as E from './engine.js';
import { renderHistoryCharts, isChartHovered } from './chart.js';
import { playSound, isMuted, setMuted } from './audio.js';

let activeTab = 'village';
let buyAmount = 1;               // 1, 10 or 'max'
let renderedAchievementCount = -1;
let lastStatsRender = 0;
let lockableIds = [];

const $ = (id) => document.getElementById(id);
const setText = (el, text) => { if (el && el.textContent !== text) el.textContent = text; };
const plainName = (title) => title.replace(/^\S+\s/, '');            // "🌾 Farmer" -> "Farmer"
const plural = (name) => /s$/.test(name) ? name : name.replace(/y$/, 'ie') + 's';

function multText(m) {
    return m >= 2 && Number.isInteger(m) ? `×${m}` : `+${Math.round((m - 1) * 100)}%`;
}

export function techBonusText(tech) {
    const bonus = C.TECH_BONUS[tech];
    if (!bonus) return '';
    return Object.entries(bonus).map(([job, m]) => `${plural(plainName(JOB_INFO[job].title))} ${multText(m)}`).join(', ');
}

// ===== CARD GENERATION =====
export function generateJobsUI() {
    const container = $('jobs-container');
    if (!container) return;
    let html = '';
    for (const key in JOB_INFO) {
        const job = JOB_INFO[key];
        html += `
            <div class="game-card" id="job-${key}" data-tip="job:${key}">
                <span class="card-title">${job.title}</span>
                <span class="card-desc">${job.desc}</span>
                <span class="card-output" id="jobout-${key}"></span>
                <div class="job-control">
                    <button class="job-btn" onclick="window.adjustJob('${key}', -10)">-10</button>
                    <button class="job-btn" onclick="window.adjustJob('${key}', -1)">-1</button>
                    <span class="job-count" id="count-${key}">0</span>
                    <button class="job-btn" onclick="window.adjustJob('${key}', 1)">+1</button>
                    <button class="job-btn" onclick="window.adjustJob('${key}', 10)">+10</button>
                    <button class="job-btn job-all" onclick="window.adjustJob('${key}', 'all')" title="Assign every idle villager">All</button>
                </div>
            </div>`;
    }
    container.innerHTML = html;
}

export function generateBuildingsUI() {
    const container = $('buildings-container');
    if (!container) return;
    let html = '';
    for (const key in BUILDING_INFO) {
        const bld = BUILDING_INFO[key];
        const bonus = WONDER_BONUS[key] ? `<span class="card-bonus">✨ ${WONDER_BONUS[key].text}</span>` : '';
        html += `
            <div class="game-card${E.isWonder(key) ? ' wonder-card' : ''}" id="build-${key}" data-tip="build:${key}">
                <span class="card-title">${bld.title} (<span id="${key}-count">0</span>)</span>
                <span class="card-desc">${bld.desc}</span>
                ${bonus}
                <button id="btn-${key}" class="btn-action" onclick="window.buildSelected('${key}')">
                    <span id="${key}-label" class="btn-label">Build</span>
                    <span id="${key}-cost" class="btn-cost">...</span>
                </button>
                <span class="eta" id="eta-build-${key}"></span>
            </div>`;
    }
    container.innerHTML = html;
}

export function generateTechUI() {
    const container = $('tech-container');
    if (!container) return;
    let html = '';
    for (const key in TECH_INFO) {
        const t = TECH_INFO[key];
        const cost = G.tech[key] ? G.tech[key].cost : 0;
        const bonus = techBonusText(key);
        html += `
            <div class="game-card" id="tech-${key}" data-tip="tech:${key}">
                <span class="card-title">${t.title}</span>
                <span class="card-desc">${t.desc}</span>
                ${bonus ? `<span class="card-bonus">⚡ ${bonus}</span>` : ''}
                <button id="btn-tech-${key}" class="btn-action" onclick="window.purchaseTech('${key}')">${formatNumber(cost)} Science</button>
                <span class="eta" id="eta-tech-${key}"></span>
            </div>`;
    }
    container.innerHTML = html;
}

export function generateLegacyUI() {
    const container = $('legacy-container');
    if (!container) return;
    let html = '';
    for (const id in LEGACY_UPGRADES) {
        const u = LEGACY_UPGRADES[id];
        html += `
            <div class="game-card legacy-card" id="legacy-${id}">
                <span class="card-title">${u.name} <span class="legacy-level" id="legacy-level-${id}"></span></span>
                <span class="card-desc">${u.desc}</span>
                <button class="btn-action" id="btn-legacy-${id}" onclick="window.buyLegacy('${id}')"></button>
            </div>`;
    }
    container.innerHTML = html;
}

export function generateAllUI() {
    generateJobsUI();
    generateBuildingsUI();
    generateTechUI();
    generateLegacyUI();
    lockableIds = [
        ...Object.keys(JOB_INFO).map(k => 'job-' + k),
        ...Object.keys(BUILDING_INFO).map(k => 'build-' + k),
        ...Object.keys(TECH_INFO).map(k => 'tech-' + k),
        ...[...document.querySelectorAll('aside .res-box, aside .sb-category[id]')].map(e => e.id)
    ];
    applyLocks();
}

function applyLocks() {
    const unlocked = E.getUnlocked();
    for (const id of lockableIds) $(id)?.classList.toggle('locked', !unlocked.has(id));
}

// After a prestige: rebuild every card in its starting state
export function resetUIState() {
    generateAllUI();
    renderedAchievementCount = -1;
}

// ===== MAIN UPDATE =====
// Displayed rates are smoothed over ~2 seconds so a resource hovering near zero
// (production about equal to use) doesn't flash green / red / grey every tick.
// The moment you change a job or build something, the real numbers show instantly (no delay).
const smoothedRate = {};
let lastRateTime = performance.now();
let lastRateSig = '';

export function updateUI() {
    applyLocks();
    document.body.dataset.era = G.era;

    const nowT = performance.now();
    const rateAlpha = 1 - Math.exp(-Math.min(5000, nowT - lastRateTime) / 1000);
    lastRateTime = nowT;
    // Snap to the true rates whenever jobs or buildings change
    let rateSig = '';
    for (const j in G.pop) if (j !== 'total' && j !== 'idle') rateSig += G.pop[j] + ',';
    for (const bn in G.bld) rateSig += G.bld[bn].count + ';';
    if (rateSig !== lastRateSig) { lastRateSig = rateSig; for (const k in smoothedRate) delete smoothedRate[k]; }

    // Resources
    for (const r in G.res) {
        const res = G.res[r];
        if (!res.unlocked) continue;
        const barEl = $(`${r}-bar`);
        const rateEl = $(`${r}-rate`);
        setText($(`${r}-current`), formatNumber(res.cur));
        setText($(`${r}-max`), formatNumber(res.max));
        if (barEl) barEl.style.width = Math.min(100, res.max > 0 ? (res.cur / res.max) * 100 : 0) + "%";
        $(`box-${r}`)?.classList.toggle('full', res.max > 0 && res.cur >= res.max);
        if (rateEl) {
            const rawRate = E.getNetRate(r);
            // Food stays unsmoothed: you want to see starvation the moment it starts
            smoothedRate[r] = (smoothedRate[r] === undefined || r === 'food') ? rawRate : smoothedRate[r] + (rawRate - smoothedRate[r]) * rateAlpha;
            const rate = smoothedRate[r];
            const buffed = r === 'food' && G.buffs.length > 0 && Math.abs(E.baseline.food - rate) > 0.05;
            setText(rateEl, buffed ? `${formatRate(rate)} (base ${formatRate(E.baseline.food)})` : formatRate(rate));
            rateEl.style.color = rate > 0.001 ? "var(--accent-food)" : rate < -0.001 ? "var(--accent-danger)" : "#555";
        }
    }

    // Population & header
    const maxPop = E.getMaxPop();
    // Population is shown exactly (no 1k / 1.3k rounding) so you can see how much room is left
    setText($('pop-max'), Math.floor(maxPop).toLocaleString('en-US'));
    setText($('pop-total'), Math.floor(G.pop.total).toLocaleString('en-US'));
    setText($('pop-idle'), Math.floor(G.pop.idle).toLocaleString('en-US'));
    setText($('current-era'), `${G.era} · ${ERA_NAMES[G.era] || ''}`);
    const btnRecruit = $('btn-recruit');
    if (btnRecruit) btnRecruit.disabled = G.res.food.cur < C.COST_VILLAGER || G.pop.total >= maxPop;
    const auto = $('auto-recruit');
    if (auto && auto.checked !== G.auto.recruit) auto.checked = G.auto.recruit;

    const prestigeBtn = $('btn-prestige');
    if (prestigeBtn) {
        prestigeBtn.style.display = E.canPrestige() ? 'block' : 'none';
        setText(prestigeBtn, `🌟 Prestige (+${E.getLegacyGain()})`);
    }
    const prestigeLabel = $('prestige-level');
    if (prestigeLabel) prestigeLabel.style.display = G.prestigeLevel > 0 ? 'block' : 'none';
    setText($('prestige-count'), String(G.prestigeLevel));
    const legacyTab = document.querySelector('.tab-btn[data-tab="legacy"]');
    if (legacyTab) legacyTab.style.display = (G.prestigeLevel > 0 || G.legacy.points > 0 || E.canPrestige()) ? '' : 'none';
    setText($('btn-mute'), isMuted() ? '🔇' : '🔊');

    for (const job in G.pop) {
        if (job === 'total' || job === 'idle') continue;
        setText($(`count-${job}`), formatNumber(G.pop[job]));
    }

    updateChoiceButtons();

    // Only draw the tab the player can see
    if (activeTab === 'village') { updateEraProgress(); updateHint(); updateQuest(); updateBuffs(); }
    if (activeTab === 'jobs') updateJobOutputs();
    if (activeTab === 'buildings') updateBuildings();
    if (activeTab === 'tech') updateTechs();
    if (activeTab === 'legacy') updateLegacy();
    if (activeTab === 'achievements') updateAchievements();
    if (activeTab === 'stats' && Date.now() - lastStatsRender > 1000) updateStatistics();
    refreshTooltip();
}

function etaText(costs) {
    const eta = E.timeUntil(costs);
    if (eta.ready) return '';
    if (eta.blocked) return `⏳ Waiting: ${eta.blocked}`;
    return `⏳ Ready in ${formatDuration(eta.seconds)}`;
}

function costText(costs) {
    return Object.entries(costs).map(([r, v]) => `${formatNumber(v)} ${r}`).join(', ');
}

function updateBuildings() {
    for (const b in G.bld) {
        setText($(`${b}-count`), formatNumber(G.bld[b].count));
        const btn = $(`btn-${b}`);
        if (!btn) continue;

        if (E.isWonder(b) && G.bld[b].count >= 1) {
            setText($(`${b}-label`), '');
            setText($(`${b}-cost`), 'Built ✓');
            setText($(`eta-build-${b}`), '');
            btn.disabled = true;
            $(`build-${b}`)?.classList.add('tech-purchased');
            continue;
        }

        let n = E.isWonder(b) ? 1 : buyAmount === 'max' ? Math.max(1, E.maxAffordable(b)) : buyAmount;
        const costs = n === 1 ? E.getCost(b) : E.getBulkCost(b, n);
        setText($(`${b}-label`), n > 1 ? `Build ×${n}` : 'Build');
        setText($(`${b}-cost`), costText(costs));
        const ok = E.canAfford(b, n);
        btn.disabled = !ok;
        setText($(`eta-build-${b}`), ok ? '' : etaText(costs));
    }
}

function updateTechs() {
    for (const t in G.tech) {
        const btn = $(`btn-tech-${t}`);
        if (!btn) continue;
        if (G.tech[t].researched) {
            setText(btn, "Researched");
            $(`tech-${t}`)?.classList.add('tech-purchased');
            setText($(`eta-tech-${t}`), '');
        } else {
            const ok = G.res.science.cur >= G.tech[t].cost;
            btn.disabled = !ok;
            setText($(`eta-tech-${t}`), ok ? '' : etaText({ science: G.tech[t].cost }));
        }
    }
}

// "Each: +3.75 food/s, -1 wood/s" with all bonuses applied
function jobPerWorker(job) {
    const recipe = C.PROD[job];
    return Object.entries(recipe).map(([r, v]) => {
        const amount = v > 0 ? v * E.getOutputMult(job, r) : v;
        return `${amount > 0 ? '+' : ''}${formatNumber(amount, 2)} ${r}`;
    }).join(', ') + '/s';
}

function updateJobOutputs() {
    for (const job in JOB_INFO) {
        const el = $(`jobout-${job}`);
        if (!el) continue;
        let text = `Each: ${jobPerWorker(job)}`;
        const eff = E.jobEff[job];
        if (G.pop[job] > 0 && eff !== undefined && eff < 0.99) {
            text += E.jobLimit[job] === 'full' ? ' · ⏸️ storage full'
                : eff === 0 ? ' · ⚠️ missing inputs' : ` · ⚠️ ${Math.round(eff * 100)}% speed (short on inputs)`;
        }
        setText(el, text);
    }
}

// ===== VILLAGE: ERA PROGRESS, QUESTS, BUFFS, HINTS =====
function getCurrentWonder() {
    return Object.keys(WONDERS).find(k => WONDERS[k].era === G.era) || null;
}

function updateEraProgress() {
    const container = $('era-advance-container');
    if (!container) return;

    const wonder = getCurrentWonder();
    let html = '';
    if (!wonder || G.bld[wonder].count >= 1) {
        html = '<div class="era-card">🎉 You have built every wonder. Prestige to start again with Legacy points.</div>';
    } else {
        const title = BUILDING_INFO[wonder].title;
        const tech = WONDERS[wonder].tech;
        const next = G.era < 5 ? `Era ${G.era + 1}: ${ERA_NAMES[G.era + 1]}` : 'Victory';
        html = `<div class="era-card"><div class="era-goal">Build <b>${title}</b> to reach ${next}</div>`;
        if (WONDER_BONUS[wonder]) html += `<div class="era-step">✨ Its bonus: ${WONDER_BONUS[wonder].text}</div>`;

        if (!G.tech[tech].researched) {
            html += E.isUnlocked('tech-' + tech)
                ? `<div class="era-step">First research <b>${TECH_INFO[tech].title}</b> in the Technology tab.</div>`
                : `<div class="era-step">Keep researching technologies to unlock it.</div>`;
            html += progressRow('science', G.res.science.cur, G.tech[tech].cost);
        } else {
            const costs = E.getCost(wonder);
            for (const res in costs) html += progressRow(res, G.res[res].cur, costs[res]);
            const eta = etaText(costs);
            if (eta) html += `<div class="era-step era-eta">${eta}</div>`;
        }
        html += '</div>';
    }
    if (container.dataset.html !== html) { container.dataset.html = html; container.innerHTML = html; }
}

function progressRow(res, cur, need) {
    const pct = Math.min(100, need > 0 ? (cur / need) * 100 : 100);
    const max = G.res[res].max;
    const warn = max < need ? ` <span class="era-warn">(storage ${formatNumber(max)}: build more storage)</span>` : '';
    return `<div class="era-row"><span>${res}</span><span>${formatNumber(cur)} / ${formatNumber(need)}${warn}</span></div>
        <div class="res-bar-bg"><div class="res-bar-fill" style="width:${pct.toFixed(1)}%;background:var(--primary)"></div></div>`;
}

function updateQuest() {
    const el = $('quest-card');
    if (!el) return;
    const q = E.getQuest();
    let html = '';
    if (q) {
        const reward = Object.entries(q.reward).map(([r, v]) => r === 'legacy' ? `+${v} Legacy points` : `+${formatNumber(v)} ${r}`).join(', ');
        const pct = Math.min(100, (q.cur / q.target) * 100);
        html = `<div class="quest-head"><span>📜 Quest ${q.index + 1}/${q.total}: <b>${q.text}</b></span><span>${formatNumber(q.cur)} / ${formatNumber(q.target)}</span></div>
            <div class="res-bar-bg"><div class="res-bar-fill" style="width:${pct.toFixed(1)}%;background:var(--accent-gold)"></div></div>
            <div class="quest-reward">Reward: ${reward}</div>`;
    }
    el.style.display = html ? 'block' : 'none';
    if (el.dataset.html !== html) { el.dataset.html = html; el.innerHTML = html; }
}

function updateBuffs() {
    const el = $('buffs');
    if (!el) return;
    const html = G.buffs.map(b => {
        const left = Math.max(0, b.until - G.stats.timePlayed);
        const cls = b.mult >= 1 ? 'buff-good' : 'buff-bad';
        return `<span class="buff ${cls}">${b.mult >= 1 ? '✨' : '⚠️'} ${b.name} ${multText(b.mult).replace('+-', '-')} · ${formatDuration(left)}</span>`;
    }).join('')
        + (E.status.arcane > 0.01 ? `<span class="buff buff-good">🔮 Arcane Study +${Math.round((C.ARCANE_BOOST - 1) * E.status.arcane * 100)}% Science</span>` : '')
        + (E.status.feast > 0.01 ? `<span class="buff buff-good">🍺 Feasting +${Math.round((C.FEAST_BOOST - 1) * E.status.feast * 100)}% Chivalry</span>` : '')
        + (E.getSpiceBonus() > 0 ? `<span class="buff buff-good">🌶️ Spices +${Math.round(E.getSpiceBonus() * 100)}% Food</span>` : '')
        + (E.getInfluenceBonus() > 0 ? `<span class="buff buff-good">🏛️ Influence +${Math.round(E.getInfluenceBonus() * 100)}% Gold & Art</span>` : '')
        + (E.getChivalryBonus() > 0 ? `<span class="buff buff-good">⚜️ Chivalry +${Math.round(E.getChivalryBonus() * 100)}% all production</span>` : '');
    if (el.dataset.html !== html) { el.dataset.html = html; el.innerHTML = html; }
}

function updateHint() {
    const el = $('hint');
    if (!el) return;
    let hint = '';
    if (G.pop.total === 0 && G.res.food.cur < C.COST_VILLAGER) hint = '👋 Click <b>Gather Resources</b> to collect food, then recruit your first villager.';
    else if (G.pop.total === 0) hint = '👥 You have enough food. Click <b>Recruit Villager</b>.';
    else if (G.pop.idle > 0) hint = '👷 You have idle villagers. Give them a job in the <b>Jobs</b> tab (start with Farmers so nobody starves).';
    else if (E.getNetRate('food') < 0) hint = '⚠️ Your people eat more than they grow. Move some workers to <b>Farmer</b>.';
    else if (!G.tech.stoneTools.researched) hint = '📚 Put villagers to work as <b>Scholars</b> and research <b>Stone Tools</b> in the Technology tab.';
    else if (G.bld.hut.count === 0) hint = '🏚️ Build <b>Huts</b> in the Buildings tab to grow your population.';
    else if (G.pop.total >= 10 && !G.auto.recruit && G.prestigeLevel === 0 && G.era === 0) hint = '💡 Tip: turn on <b>Auto-recruit</b> and hover over anything to see what it does.';
    el.style.display = hint ? 'block' : 'none';
    if (el.dataset.hint !== hint) { el.dataset.hint = hint; el.innerHTML = hint; }
}

// ===== LEGACY TAB =====
function updateLegacy() {
    setText($('legacy-points'), formatNumber(G.legacy.points));
    setText($('legacy-earned'), formatNumber(G.legacy.earned));
    const pBtn = $('btn-legacy-prestige');
    if (pBtn) {
        pBtn.disabled = !E.canPrestige();
        setText(pBtn, E.canPrestige() ? `🌟 Prestige now for +${E.getLegacyGain()} Legacy points` : '🌟 Prestige unlocks in Era 3 (Renaissance)');
    }
    for (const id in LEGACY_UPGRADES) {
        const u = LEGACY_UPGRADES[id];
        const lvl = E.legacyLevel(id);
        const btn = $(`btn-legacy-${id}`);
        setText($(`legacy-level-${id}`), u.max > 1 ? `${lvl}/${u.max}` : (lvl ? '✓' : ''));
        if (!btn) continue;
        if (lvl >= u.max) {
            setText(btn, 'Maxed');
            btn.disabled = true;
        } else {
            const cost = E.legacyCost(id);
            setText(btn, `Buy for ${cost} Legacy points`);
            btn.disabled = G.legacy.points < cost;
        }
    }
}

// ===== NOTIFICATIONS =====
function stack() {
    let s = $('toast-stack');
    if (!s) {
        s = document.createElement('div');
        s.id = 'toast-stack';
        document.body.appendChild(s);
    }
    return s;
}

export function showNotification(title, desc, kind = 'positive', duration = 4000) {
    const s = stack();
    const notif = document.createElement('div');
    notif.className = `event-notification ${kind}`;
    const t = document.createElement('div');
    t.className = 'event-title';
    t.textContent = title;
    const d = document.createElement('div');
    d.className = 'event-desc';
    d.textContent = desc;
    notif.append(t, d);
    s.appendChild(notif);
    // Keep at most 4 plain toasts on screen
    const plain = [...s.children].filter(n => n.id !== 'choice-toast');
    if (plain.length > 4) plain[0].remove();
    setTimeout(() => notif.remove(), duration);
}

export function showAchievement(key) {
    const ach = ACHIEVEMENTS[key];
    if (!ach) return;
    log(`🏆 Achievement: ${ach.name}`, "good");
    playSound('good');
    showNotification(`${ach.icon} ${ach.name}`, ach.desc, 'positive', 5000);
}

// A choice event: stays until answered or its timer runs out
export function showChoice(pending) {
    closeChoice();
    const ev = pending.event;
    const box = document.createElement('div');
    box.id = 'choice-toast';
    box.className = `event-notification choice ${ev.type === 'good' ? 'positive' : 'negative'}`;
    const t = document.createElement('div');
    t.className = 'event-title';
    t.textContent = ev.name;
    const d = document.createElement('div');
    d.className = 'event-desc';
    d.textContent = pending.desc;
    const actions = document.createElement('div');
    actions.className = 'choice-actions';
    ev.choices.forEach((c, i) => {
        const b = document.createElement('button');
        b.className = 'btn-action choice-btn';
        b.textContent = c.label;
        b.dataset.index = i;
        b.onclick = () => E.resolveChoice(i);
        actions.appendChild(b);
    });
    const timer = document.createElement('div');
    timer.className = 'choice-timer';
    timer.style.animationDuration = `${Math.max(1, (pending.deadline - Date.now()) / 1000)}s`;
    box.append(t, d, actions, timer);
    stack().prepend(box);
    updateChoiceButtons();
}

function updateChoiceButtons() {
    document.querySelectorAll('#choice-toast .choice-btn').forEach(b => {
        b.disabled = !E.canChoose(+b.dataset.index);
    });
}

export function closeChoice() {
    $('choice-toast')?.remove();
}

// Big moment: new era, victory
export function celebrate({ icon, title, text }) {
    $('celebration')?.remove();
    const overlay = document.createElement('div');
    overlay.id = 'celebration';
    const confetti = Array.from({ length: 36 }, (_, i) => {
        const left = Math.random() * 100;
        const delay = Math.random() * 1.2;
        const dur = 2.2 + Math.random() * 1.8;
        const hue = Math.floor(Math.random() * 360);
        return `<span class="confetti" style="left:${left}%;animation-delay:${delay}s;animation-duration:${dur}s;background:hsl(${hue} 80% 60%)"></span>`;
    }).join('');
    overlay.innerHTML = `${confetti}
        <div class="celebration-card" role="dialog" aria-modal="true">
            <div class="celebration-icon"></div>
            <div class="celebration-title"></div>
            <div class="celebration-text"></div>
            <button class="btn-recruit celebration-btn">Continue</button>
        </div>`;
    overlay.querySelector('.celebration-icon').textContent = icon;
    overlay.querySelector('.celebration-title').textContent = title;
    overlay.querySelector('.celebration-text').textContent = text;
    overlay.querySelector('.celebration-btn').onclick = () => overlay.remove();
    document.body.appendChild(overlay);
    overlay.querySelector('.celebration-btn').focus();
}

// "+1 🍖" floating up from where the player clicked
export function floatText(event, text) {
    const span = document.createElement('span');
    span.className = 'float-text';
    span.textContent = text;
    const x = event?.clientX ?? window.innerWidth / 2;
    const y = event?.clientY ?? window.innerHeight / 2;
    span.style.left = `${x}px`;
    span.style.top = `${y}px`;
    document.body.appendChild(span);
    setTimeout(() => span.remove(), 900);
}

// ===== MODAL (save export / import) =====
function openModal(title, bodyBuilder) {
    $('modal')?.remove();
    const overlay = document.createElement('div');
    overlay.id = 'modal';
    const card = document.createElement('div');
    card.className = 'modal-card';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'true');
    const h = document.createElement('div');
    h.className = 'modal-title';
    h.textContent = title;
    card.appendChild(h);
    bodyBuilder(card, () => overlay.remove());
    overlay.appendChild(card);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
    document.body.appendChild(overlay);
}

export function openExport() {
    openModal('Export save', (card, close) => {
        const p = document.createElement('p');
        p.className = 'modal-text';
        p.textContent = 'Copy this code and keep it somewhere safe. Paste it into Import on any device to continue.';
        const ta = document.createElement('textarea');
        ta.readOnly = true;
        ta.value = E.exportSave();
        const row = document.createElement('div');
        row.className = 'modal-actions';
        const copy = document.createElement('button');
        copy.className = 'btn-recruit';
        copy.textContent = 'Copy';
        copy.onclick = async () => {
            ta.select();
            try { await navigator.clipboard.writeText(ta.value); copy.textContent = 'Copied ✓'; }
            catch { document.execCommand('copy'); copy.textContent = 'Copied ✓'; }
        };
        const done = document.createElement('button');
        done.className = 'btn-action';
        done.textContent = 'Close';
        done.onclick = close;
        row.append(done, copy);
        card.append(p, ta, row);
    });
}

export function openImport() {
    openModal('Import save', (card, close) => {
        const p = document.createElement('p');
        p.className = 'modal-text';
        p.textContent = 'Paste a save code. This replaces your current game.';
        const ta = document.createElement('textarea');
        ta.placeholder = 'Paste your code here';
        const err = document.createElement('p');
        err.className = 'modal-error';
        const row = document.createElement('div');
        row.className = 'modal-actions';
        const load = document.createElement('button');
        load.className = 'btn-recruit';
        load.textContent = 'Load save';
        load.onclick = () => {
            if (E.importSave(ta.value)) location.reload();
            else err.textContent = "That code doesn't look like a valid save.";
        };
        const cancel = document.createElement('button');
        cancel.className = 'btn-action';
        cancel.textContent = 'Cancel';
        cancel.onclick = close;
        row.append(cancel, load);
        card.append(p, ta, err, row);
        ta.focus();
    });
}

// ===== TOOLTIPS =====
let tipKey = null;
let tipAnchor = null;

function tipContent(key) {
    const [kind, id] = key.split(':');
    const lines = [];
    let title = '';

    if (kind === 'res') {
        const res = G.res[id];
        title = $(`box-${id}`)?.querySelector('.res-header span')?.textContent || id;
        lines.push(`${formatNumber(res.cur)} / ${formatNumber(res.max)} stored`);
        const parts = Object.entries(E.breakdown[id] || {}).sort((a, b) => b[1] - a[1]);
        if (parts.length === 0) lines.push('Nothing makes or uses this yet.');
        for (const [job, v] of parts) {
            const who = job === 'eating' ? '🍽️ Villagers eating' : job === 'arcane' ? '🔮 Scholars studying (Arcane Study)' : job === 'feast' ? '🍺 Knights feasting' : `${JOB_INFO[job].title} ×${G.pop[job]}`;
            lines.push(`${who}: ${formatRate(v)}`);
        }
        const rate = E.getNetRate(id);
        lines.push(`<b>Net: ${formatRate(rate)}</b>`);
        if (rate > 0 && res.cur < res.max) lines.push(`Full in ${formatDuration((res.max - res.cur) / rate)}`);
        if (rate < 0 && res.cur > 0) lines.push(`⚠️ Empty in ${formatDuration(res.cur / -rate)}`);
    } else if (kind === 'job') {
        title = JOB_INFO[id].title;
        lines.push(JOB_INFO[id].desc);
        lines.push(`Each worker: ${jobPerWorker(id)}`);
        const mult = E.getOutputMult(id, Object.keys(C.PROD[id]).find(r => C.PROD[id][r] > 0) || 'food');
        if (Math.abs(mult - 1) > 0.001) lines.push(`Bonuses: output ×${formatNumber(mult, 2)}`);
        lines.push(`Workers: ${G.pop[id]}`);
        const eff = E.jobEff[id];
        if (G.pop[id] > 0 && eff !== undefined && eff < 0.99) {
            const missing = Object.keys(C.PROD[id]).filter(r => C.PROD[id][r] < 0 && G.res[r].cur < 1);
            lines.push(E.jobLimit[id] === 'full'
                ? `⏸️ Running at ${Math.round(eff * 100)}%: storage for its output is full`
                : `⚠️ Running at ${Math.round(eff * 100)}%${missing.length ? ` (short on ${missing.join(', ')})` : ' (short on inputs)'}`);
        }
    } else if (kind === 'build') {
        title = BUILDING_INFO[id].title;
        lines.push(BUILDING_INFO[id].desc);
        if (WONDER_BONUS[id]) lines.push(`✨ ${WONDER_BONUS[id].text}`);
        lines.push(`Owned: ${G.bld[id].count}`);
        if (!(E.isWonder(id) && G.bld[id].count)) {
            lines.push(`Next: ${costText(E.getCost(id))}`);
            const eta = etaText(E.getCost(id));
            if (eta) lines.push(eta);
        }
    } else if (kind === 'tech') {
        title = TECH_INFO[id].title;
        lines.push(`Unlocks: ${TECH_INFO[id].desc}`);
        const bonus = techBonusText(id);
        if (bonus) lines.push(`⚡ ${bonus}`);
        if (!G.tech[id].researched) {
            lines.push(`Cost: ${formatNumber(G.tech[id].cost)} science`);
            const eta = etaText({ science: G.tech[id].cost });
            if (eta) lines.push(eta);
        }
    }
    return `<div class="tooltip-title">${title}</div>` + lines.map(l => `<div>${l}</div>`).join('');
}

function positionTip(tip, anchor) {
    const r = anchor.getBoundingClientRect();
    const tw = tip.offsetWidth, th = tip.offsetHeight;
    let x = r.right + 10;
    let y = r.top;
    if (x + tw > window.innerWidth - 8) x = Math.max(8, r.left - tw - 10);
    if (x < 8 || window.innerWidth < 800) { x = Math.min(Math.max(8, r.left), window.innerWidth - tw - 8); y = r.bottom + 8; }
    if (y + th > window.innerHeight - 8) y = Math.max(8, r.top - th - 8);
    tip.style.left = `${x}px`;
    tip.style.top = `${y}px`;
}

function refreshTooltip() {
    if (!tipKey || !tipAnchor) return;
    const tip = $('tooltip');
    if (!document.body.contains(tipAnchor) || tipAnchor.closest('.locked')) { hideTooltip(); return; }
    const html = tipContent(tipKey);
    if (tip.dataset.html !== html) { tip.dataset.html = html; tip.innerHTML = html; positionTip(tip, tipAnchor); }
}

function hideTooltip() {
    tipKey = null;
    tipAnchor = null;
    const tip = $('tooltip');
    if (tip) tip.classList.remove('visible');
}

export function initTooltips() {
    // Resource boxes carry their tooltip key too
    document.querySelectorAll('aside .res-box').forEach(b => { b.dataset.tip = 'res:' + b.id.replace('box-', ''); });

    document.addEventListener('pointerover', (e) => {
        const anchor = e.target.closest('[data-tip]');
        if (!anchor) return;
        const key = anchor.dataset.tip;
        // On touch screens only resource boxes show tooltips (cards are full of buttons)
        if (e.pointerType === 'touch' && !key.startsWith('res:')) return;
        if (anchor === tipAnchor) return;
        tipKey = key;
        tipAnchor = anchor;
        const tip = $('tooltip');
        tip.dataset.html = '';
        tip.classList.add('visible');
        refreshTooltip();
    });
    document.addEventListener('pointerout', (e) => {
        if (!tipAnchor || e.pointerType === 'touch') return;
        if (!tipAnchor.contains(e.relatedTarget)) hideTooltip();
    });
    document.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'touch' && tipAnchor && !tipAnchor.contains(e.target)) hideTooltip();
    });
    document.addEventListener('scroll', hideTooltip, true);
}

// ===== ACHIEVEMENTS & STATISTICS =====
export function updateAchievements() {
    const container = $('achievements-container');
    if (!container) return;

    const unlockedCount = Object.keys(ACHIEVEMENTS).filter(k => G.achievements[k]).length;
    if (unlockedCount === renderedAchievementCount) return;
    renderedAchievementCount = unlockedCount;

    container.innerHTML = Object.entries(ACHIEVEMENTS).map(([key, ach]) => {
        const unlocked = G.achievements[key];
        return `
            <div class="achievement-card ${unlocked ? 'unlocked' : 'locked-ach'}">
                <div class="achievement-icon">${ach.icon}</div>
                <div class="achievement-info">
                    <div class="achievement-title">${ach.name}</div>
                    <div class="achievement-desc">${ach.desc}</div>
                </div>
                ${unlocked ? '<span class="achievement-badge">✓</span>' : ''}
            </div>`;
    }).join('');

    const progress = $('achievement-progress');
    if (progress) progress.innerText = `(${unlockedCount}/${Object.keys(ACHIEVEMENTS).length})`;
}

export function updateStatistics() {
    const container = $('stats-container');
    if (!container) return;
    lastStatsRender = Date.now();

    const total = Object.keys(ACHIEVEMENTS).length;
    const unlocked = Object.keys(ACHIEVEMENTS).filter(k => G.achievements[k]).length;
    const stats = [
        { title: "Time Played", value: formatTime(G.stats.timePlayed) },
        { title: "Total Resources", value: formatNumber(G.stats.totalResourcesGathered) },
        { title: "Manual Clicks", value: formatNumber(G.stats.manualClicks) },
        { title: "Buildings Built", value: formatNumber(G.stats.buildingsConstructed) },
        { title: "Tech Researched", value: formatNumber(G.stats.techResearched) },
        { title: "Villagers Recruited", value: formatNumber(G.stats.villagersRecruited) },
        { title: "Current Era", value: G.era },
        { title: "Highest Era", value: G.stats.eraReached },
        { title: "Prestige Level", value: G.prestigeLevel },
        { title: "Legacy Points Earned", value: formatNumber(G.legacy.earned) },
        { title: "Achievements", value: `${unlocked}/${total}` },
        { title: "Current Population", value: formatNumber(G.pop.total) }
    ];

    container.innerHTML = stats.map(stat => `
            <div class="stat-card">
                <div class="stat-card-title">${stat.title}</div>
                <div class="stat-card-value">${stat.value}</div>
            </div>`).join('');

    const chart = $('history-chart');
    if (chart && !isChartHovered()) renderHistoryCharts(chart, G.history);
}

// ===== TABS & SETTINGS =====
export function switchTab(tab, event) {
    document.querySelectorAll('.content-area').forEach(e => e.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(e => e.classList.remove('active'));
    $(`tab-${tab}`).classList.add('active');
    const btn = event?.currentTarget || document.querySelector(`.tab-btn[data-tab="${tab}"]`);
    if (btn) btn.classList.add('active');
    activeTab = tab;
    renderedAchievementCount = -1;
    lastStatsRender = 0;
    hideTooltip();
    updateUI();
}

export function setBuyAmount(amount) {
    buyAmount = amount;
    document.querySelectorAll('.buy-amount button').forEach(b => b.classList.toggle('active', b.dataset.amount === String(amount)));
    updateUI();
}

export function buildSelected(type) {
    const n = E.isWonder(type) ? 1 : buyAmount === 'max' ? E.maxAffordable(type) : buyAmount;
    if (n > 0) E.buildN(type, n);
}

export function toggleMute() {
    setMuted(!isMuted());
    updateUI();
}
