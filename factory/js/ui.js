(function () {
  const { ERAS, RES, CATS, B, PROJECT, UP, BOOSTS, PERKS, WORLDS, ACHIEVEMENTS } = DATA;
  const E = Engine;
  const KEY = 'factory_v5', OLD_KEY = 'factoryOS_save';
  const $ = id => document.getElementById(id);

  let state, last = Date.now(), out = { rate: {}, status: {}, supply: 0, capacity: 0, demand: 0, eff: 1, income: 0 };
  let tab = 'mine', amount = 1, income = 0, best = 0;
  let stockFilter = 'all', stockSort = 'chain';
  const openCards = new Set();   // machines whose flow list is open (phones)

  // ---------- formatting ----------
  const SUFFIX = ['', 'K', 'M', 'B', 'T', 'Qa'];
  function num(n) {
    if (n < 0) return '-' + num(-n);
    if (n < 10) return String(Math.floor(n * 10 + 1e-6) / 10);
    if (n < 10000) return Math.floor(n + 1e-6).toLocaleString('en-US');
    const i = Math.min(SUFFIX.length - 1, Math.floor(Math.log10(n) / 3));
    return (n / 1000 ** i).toFixed(n / 1000 ** i < 100 ? 1 : 0) + SUFFIX[i];
  }
  const rateNum = n => (Math.abs(n) >= 10 ? num(n) : String(Math.round(n * 1000) / 1000));
  const time = s => (s < 60 ? `${Math.floor(s)}s` : s < 3600 ? `${Math.floor(s / 60)}m` : `${Math.floor(s / 3600)}h ${Math.floor(s % 3600 / 60)}m`);
  const label = k => (k === 'credits' ? '🪙' : `${RES[k].icon} ${RES[k].name}`);

  const cache = new WeakMap();
  function set(el, html) {
    if (el && cache.get(el) !== html) { el.innerHTML = html; cache.set(el, html); }
  }
  function chips(cost, done) {
    return Object.entries(cost).map(([k, q]) => {
      const ok = E.have(state, k) >= q - 1e-6;
      const big = k !== 'credits' && q > E.cap(state, k);
      const text = done ? `${label(k)} ${num(Math.min(E.have(state, k), q))}/${num(q)}` : `${k === 'credits' ? '🪙' : RES[k].icon} ${num(q)}${k === 'credits' ? '' : ' ' + RES[k].name}`;
      return `<span class="chip ${ok ? 'ok' : 'short'}">${text}${big ? ' · needs bigger storage' : ''}</span>`;
    }).join('');
  }

  // ---------- saving ----------
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify({ ...state, savedAt: Date.now() })); } catch (e) { /* storage blocked */ }
  }
  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY));
      if (saved) return { s: E.load(saved), at: saved.savedAt };
      const old = JSON.parse(localStorage.getItem(OLD_KEY));
      if (old) return { s: E.migrate(old), at: old.lastSaveTime, migrated: true };
    } catch (e) { console.error('Could not read the save', e); }
    return { s: E.newState() };
  }

  // ---------- popups ----------
  const toasts = [];
  let toastTimer;
  function toast(msg) {   // one after the other, so none is lost
    if (toasts.length < 4) toasts.push(msg);
    if (!toastTimer) nextToast();
  }
  function nextToast() {
    const msg = toasts.shift();
    $('toast').classList.toggle('show', !!msg);
    if (!msg) { toastTimer = 0; return; }
    $('toast').textContent = msg;
    toastTimer = setTimeout(nextToast, toasts.length ? 1400 : 2200);
  }

  // ---------- sounds: short synthesised notes [Hz, seconds] ----------
  const MUTE_KEY = 'factory_muted';
  let muted = false, audio = null;
  try { muted = localStorage.getItem(MUTE_KEY) === '1'; } catch (e) { /* storage blocked */ }
  const SOUNDS = {
    tap: [[520, .04]], build: [[196, .06], [294, .08]], boost: [[392, .08], [523, .08], [784, .16]], pay: [[659, .07], [988, .14]],
    research: [[440, .07], [554, .07], [659, .12]], award: [[523, .09], [659, .09], [1047, .2]], era: [[262, .14], [392, .14], [523, .14], [784, .35]]
  };
  function sound(name) {
    if (muted) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
      let t = audio.currentTime;
      for (const [hz, len] of SOUNDS[name]) {
        const o = audio.createOscillator(), g = audio.createGain();
        o.type = 'triangle'; o.frequency.value = hz;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(name === 'tap' ? 0.03 : 0.07, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + len);
        o.connect(g).connect(audio.destination);
        o.start(t); o.stop(t + len + 0.02);
        t += len * 0.85;
      }
    } catch (e) { /* no audio */ }
  }
  const drawMute = () => { $('muteBtn').textContent = muted ? '🔇' : '🔊'; };

  function awards(quiet) {
    const got = E.checkAchievements(state);
    if (!got.length) return;
    if (quiet || got.length > 2) toast(`🏆 ${got.length} achievement${got.length > 1 ? 's' : ''} unlocked`);
    else got.forEach(a => toast(`🏆 ${a.name}: ${a.desc}`));
    if (!quiet) sound('award');
  }

  function dialog(title, body, buttons = [['OK']]) {
    const d = $('dialog');
    d.innerHTML = `<h2>${title}</h2>${body}<div class="row">${buttons.map(([t], i) => `<button data-i="${i}" class="${i ? 'ghost' : ''}">${t}</button>`).join('')}</div>`;
    d.querySelectorAll('button').forEach(b => (b.onclick = () => { d.close(); const fn = buttons[b.dataset.i][1]; if (fn) fn(); }));
    if (!d.open) d.showModal();
    d.scrollTop = 0;
  }
  const help = () => dialog('How to play', `<ul>
    <li><b>Extract → smelt → assemble.</b> Every machine works by itself. Its card says what it is waiting for.</li>
    <li><b>Power:</b> if demand beats supply, everything slows down. Build generators.</li>
    <li><b>Doubling:</b> owning 10, 25, 50, 100… of a machine doubles its speed.</li>
    <li><b>Storage:</b> sell goods by hand, or switch on <b>Auto-sell</b> to sell the overflow.</li>
    <li>Assembly lines keep a little of each material aside so you can still build.</li>
    <li><b>Contracts</b> pay 2–3× the market price. Gold-framed rare orders add a boost or a supply crate.</li>
    <li>Fill the goal at the top to reach the next era. In the last era, build the Ark.</li></ul>`);

  // ---------- records: statistics, achievements, erase ----------
  function records() {
    const l = state.life, got = ACHIEVEMENTS.filter(a => state.ach[a.id]).length;
    const stats = [
      ['Time played', time(l.played)], ['Earned in total', '🪙 ' + num(l.earned)], ['Best income seen', `🪙 ${num(best)}/s`],
      ['Machines built', num(l.built)], ['Contracts delivered', num(l.contracts)], ['Rare orders', num(l.rare)],
      ['Arks launched', num(l.launches)], ['Fastest launch', l.best ? time(l.best) : '–']
    ];
    const gifts = Object.entries(state.perks).map(([k, n]) => `<span class="chip">${PERKS[k].icon} ${PERKS[k].name}${n > 1 ? ' ×' + n : ''}</span>`).join('');
    dialog('Records', `<div class="stats">${stats.map(([a, b]) => `<div><small>${a}</small><b>${b}</b></div>`).join('')}</div>
      <p class="hint">World: ${WORLDS[state.world].icon} ${WORLDS[state.world].name}. ${WORLDS[state.world].desc}</p>${gifts ? `<p class="new">${gifts}</p>` : ''}
      <h3>Achievements ${got}/${ACHIEVEMENTS.length}</h3>
      <div class="awards">${ACHIEVEMENTS.map(a => `<div class="${state.ach[a.id] ? 'got' : ''}"><span>${a.icon}</span><div><b>${a.name}</b><small>${a.desc}</small></div></div>`).join('')}</div>`,
    [['Close'], ['Erase save…', eraseDialog]]);
  }
  function eraseDialog() {
    dialog('Erase your factory?', '<p>This deletes everything, including achievements and bonuses from earlier worlds. It cannot be undone.</p>', [['Keep playing'], ['Erase', () => {
      try { localStorage.removeItem(KEY); localStorage.removeItem(OLD_KEY); } catch (e) { /* storage blocked */ }
      state = E.newState(); best = 0; tab = 'mine'; save(); draw();
    }]]);
  }
  function relaunchDialog() {
    const pick = (name, list, first) => `<div class="picks">${Object.entries(list).map(([k, x]) => `<label><input type="radio" name="${name}" value="${k}" ${k === first ? 'checked' : ''}><span>${x.icon}</span><div><b>${x.name}${name === 'perk' && state.perks[k] ? ` (have ${state.perks[k]})` : ''}</b><small>${x.desc}</small></div></label>`).join('')}</div>`;
    dialog('Colonise a new world', `<p>You start again with a permanent <b>+50% production</b> and one gift from the founders.</p>
      <h3>Choose a gift (permanent, stacks)</h3>${pick('perk', PERKS, 'drills')}<h3>Choose a world (this run only)</h3>${pick('world', WORLDS, 'home')}`,
    [['Launch', () => {
      const v = n => $('dialog').querySelector(`input[name=${n}]:checked`).value;
      state = E.relaunch(state, v('perk'), v('world')); tab = 'mine'; sound('era'); save(); draw(); awards();
    }], ['Not yet']]);
  }

  // ---------- views ----------
  const cats = () => CATS.filter(c => Object.values(B).some(b => b.cat === c.id && b.era <= state.era));
  function drawTabs() {
    const list = cats().concat([{ id: 'storage', name: 'Storage', icon: '📦' }, { id: 'research', name: 'Research', icon: '🔬' }, { id: 'contracts', name: 'Contracts', icon: '📜' }]);
    $('tabs').innerHTML = list.map(c => `<button data-tab="${c.id}" class="${c.id === tab ? 'on' : ''}"><span>${c.icon}</span>${c.name}<i id="dot-${c.id}"></i></button>`).join('');
  }

  const amountBar = () => `<div class="amounts">Build <button data-amount="1">×1</button><button data-amount="10">×10</button><button data-amount="max">Max</button></div>`;

  function machineView() {
    const list = Object.values(B).filter(b => b.cat === tab && b.era <= state.era).reverse();
    const hands = tab === 'mine' && state.era < 2
      ? `<div class="hands">${E.gatherable(state).map(k => `<button class="ghost" data-gather="${k}">${RES[k].icon} Gather ${RES[k].name}</button>`).join('')}</div>` : '';
    return hands + amountBar() + `<div class="cards">${list.map(b => `
      <article class="card" data-m="${b.id}">
        <div class="head"><span class="ico">${b.icon}</span><div><h3>${b.name}</h3><small class="status"></small></div><b class="count"></b></div>
        <div class="meter"><i></i></div>
        <p class="recipe"></p>
        <div class="supply"></div>
        <button class="ghost flows" data-flows="${b.id}"></button>
        <p class="milestone"></p>
        <div class="cost"></div>
        <small class="note"></small>
        <div class="row"><button class="build" data-build="${b.id}">Build</button><button class="ghost pause" data-pause="${b.id}"></button></div>
      </article>`).join('')}</div>`;
  }

  function storageView() {
    const made = new Set();
    for (const b of Object.values(B)) if (b.era <= state.era) Object.keys(b.outputs).forEach(k => made.add(k));
    const list = Object.keys(RES).filter(k => made.has(k) || state.res[k] >= 1);
    const worth = k => state.res[k] * E.price(state, k), fill = k => state.res[k] / E.cap(state, k);
    if (stockSort === 'worth') list.sort((a, b) => worth(b) - worth(a));
    if (stockSort === 'fill') list.sort((a, b) => fill(b) - fill(a));
    const f = (id, name) => `<button class="${stockFilter === id ? 'on' : ''}" data-filter="${id}">${name}</button>`;
    const o = (id, name) => `<option value="${id}" ${stockSort === id ? 'selected' : ''}>${name}</option>`;
    return `<p class="hint">Auto-sell sells whatever no longer fits in storage, so lines never stop.</p>
      <div class="row wrap"><button class="ghost" data-auto="all">Auto-sell everything</button><button class="ghost" data-auto="none">Auto-sell nothing</button></div>
      <div class="tools"><div class="amounts">${f('all', 'All')}${f('short', 'Running short')}${f('full', 'Full')}</div>
        <label>Sort <select id="stockSort">${o('chain', 'by production step')}${o('worth', 'by value in storage')}${o('fill', 'by how full')}</select></label></div>
      <p class="hint" id="stockEmpty" hidden></p>
      <div class="stock">${list.map(k => `
      <div class="item" data-r="${k}">
        <span class="ico">${RES[k].icon}</span>
        <div class="grow"><div class="line"><b>${RES[k].name}</b><span class="qty"></span></div><div class="meter"><i></i></div><small class="flow"></small></div>
        <div class="sells"><button class="ghost" data-sell="${k}" data-part="0.5">Sell half</button><button class="ghost" data-sell="${k}" data-part="1">Sell all</button></div>
        <label><input type="checkbox" data-autosell="${k}" ${state.autosell[k] ? 'checked' : ''}> Auto</label>
      </div>`).join('')}</div>`;
  }

  function researchView() {
    const locked = id => UP[id].cat === 'tech' && state.era < 3;
    return `<div class="cards">${Object.entries(UP).filter(([id]) => !locked(id)).map(([id, u]) => `
      <article class="card" data-u="${id}">
        <div class="head"><span class="ico">${u.icon}</span><div><h3>${u.name}</h3><small>${u.desc}</small></div><b class="count"></b></div>
        <button class="build" data-up="${id}"></button>
      </article>`).join('')}</div>`;
  }

  function contractsView() {
    return `<p class="hint">Buyers pay 2–3× the market price, more for bigger orders. Rare orders add a bonus on top. Delivered so far: <b>${state.contractsDone}</b></p>
      <div class="cards">${state.contracts.map((c, i) => `
      <article class="card${c.boost ? ' rare' : ''}" data-c="${i}">
        <div class="head"><span class="ico">${RES[c.res].icon}</span><div><h3>${num(c.qty)} × ${RES[c.res].name}</h3><small>Pays 🪙 ${num(c.reward)}</small></div></div>${c.boost ? `
        <p class="bonus">${BOOSTS[c.boost].icon} <b>${BOOSTS[c.boost].name}</b>: ${BOOSTS[c.boost].desc}</p>` : ''}
        <div class="meter"><i></i></div><p class="qty"></p>
        <div class="row"><button class="build" data-deliver="${i}">Deliver</button><button class="ghost" data-skip="${i}">Skip</button></div>
      </article>`).join('')}${state.waits.map((t, i) => `
      <article class="card" data-wait="${i}"><p class="qty"></p></article>`).join('')}${state.contracts.length || state.waits.length ? '' : '<p class="hint">No offers yet. Build something first.</p>'}</div>`;
  }

  function draw() {
    if (!cats().some(c => c.id === tab) && !['storage', 'research', 'contracts'].includes(tab)) tab = 'mine';
    E.fillContracts(state);
    drawTabs();
    $('view').innerHTML = tab === 'storage' ? storageView() : tab === 'research' ? researchView() : tab === 'contracts' ? contractsView() : machineView();
    drawGoal();
    update();
  }

  function drawGoal() {
    let title, button;
    if (state.launched) { title = '🚀 The Ark has launched!'; button = `<button id="relaunch">Colonise a new world</button>`; }
    else if (state.era < ERAS.length - 1) { title = `Next era: ${ERAS[state.era + 1].icon} ${ERAS[state.era + 1].name}`; button = `<button id="advance">Advance</button>`; }
    else { title = `🛰️ The Ark, phase ${state.project + 1}/${PROJECT.length}: ${PROJECT[state.project].name}`; button = `<button id="project">Deliver</button>`; }
    $('goal').innerHTML = `<div class="grow"><h2>${title}</h2><div class="cost" id="goalCost"></div></div>${button}`;
  }

  // Made versus needed, for everything a machine takes in or puts out.
  const short = f => f.use - f.make > Math.max(0.005, f.use * 0.001);
  function supplyRows(d, f) {
    const row = (k, isInput) => {
      const x = f[k], gap = x.use - x.make, bad = short(x);
      let note = bad ? `short ${rateNum(gap)}/s` : `spare ${rateNum(Math.max(0, -gap))}/s`;
      if (bad && isInput) {
        const fix = E.toCover(state, k, gap);
        if (fix) note += fix.resume ? ` · resume ${B[fix.id].name} (paused)` : fix.n ? ` · build ${fix.n} more ${B[fix.id].name}` : ` · more than 500 ${B[fix.id].name} needed`;
      }
      if (!isInput && !x.make && !x.use) return '';
      return `<li class="${bad ? 'down' : ''}"><span>${isInput ? 'In' : 'Out'} ${RES[k].icon} ${RES[k].name}</span><span>made ${rateNum(x.make)} / need ${rateNum(x.use)}</span><em>${note}</em></li>`;
    };
    const rows = Object.keys(d.inputs).map(k => row(k, true)).concat(Object.keys(d.outputs).map(k => row(k, false)));
    return rows.some(Boolean) ? `<ul>${rows.join('')}</ul>` : '';
  }

  // ---------- live numbers ----------
  function update() {
    $('eraName').textContent = `${ERAS[state.era].icon} ${ERAS[state.era].name}${state.cores ? ` · ${WORLDS[state.world].icon} +${state.cores * 50}%` : ''}`;
    set($('boosts'), Object.keys(BOOSTS).filter(k => E.boostLeft(state, k) > 0).map(k => { const t = Math.ceil(E.boostLeft(state, k)); return `<span class="chip ok">${BOOSTS[k].icon} ${BOOSTS[k].name} · ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}</span>`; }).join(''));
    $('credits').textContent = '🪙 ' + num(state.credits);
    $('income').textContent = income >= 0.05 ? `+${num(income)}/s` : '';
    $('powerText').textContent = `⚡ ${num(out.demand)} / ${num(out.capacity)} MW`;
    $('powerBar').style.width = Math.min(100, out.capacity ? (out.demand / out.capacity) * 100 : 0) + '%';
    $('powerBar').parentElement.parentElement.classList.toggle('over', out.eff < 0.999);

    const goal = E.advanceCost(state) || E.projectCost(state);
    if (goal && !state.launched) {
      set($('goalCost'), chips(goal, true));
      const b = $('advance') || $('project');
      if (b) b.disabled = !E.canPay(state, goal);
    }

    const flow = E.flows(state, out.status);
    document.querySelectorAll('[data-m]').forEach(el => {
      const id = el.dataset.m, d = B[id], m = state.b[id], st = out.status[id];
      const q = sel => el.querySelector(sel);
      set(q('.count'), String(m.n));
      const r = !m.n || !m.on ? 0 : st ? st.r : 0;
      set(q('.status'), !m.n ? 'Not built yet' : !m.on ? 'Paused' : (st && st.why) || (r > 0.99 ? 'Running' : r > 0 ? `${Math.round(r * 100)}%` : 'Idle'));
      el.dataset.state = !m.n || !m.on ? 'off' : r > 0.9 ? 'good' : r > 0 ? 'slow' : d.cat === 'power' ? 'off' : 'stop';
      q('.meter i').style.width = r * 100 + '%';
      const one = E.speed(state, id), n = Math.max(1, m.n);
      const part = obj => Object.entries(obj).map(([k, v]) => `${rateNum(v * n * (d.cat === 'power' ? E.milestoneMult(m.n) : one))} ${RES[k].icon} ${RES[k].name}`).join(' + ');
      const ins = part(d.inputs), outs = d.cat === 'power' ? [`⚡ ${num(d.power * n * one)} MW`, part(d.outputs)].filter(Boolean).join(' + ') : part(d.outputs);
      set(q('.recipe'), `${ins ? ins + ' → ' : ''}<b>${outs}</b><small>/s${m.n > 1 ? ` · all ${m.n}` : ''}${d.power < 0 ? ` · uses ${num(-d.power * n * E.milestoneMult(m.n))} MW` : ''}</small>`);
      set(q('.supply'), supplyRows(d, flow));
      const next = E.nextMilestone(m.n);
      set(q('.milestone'), next ? `×2 speed at ${next} (${next - m.n} more)` : 'Fully boosted');
      // The button says how many it really builds, and the price is for exactly that many.
      const can = E.affordable(state, id, amount === 'max' ? 500 : amount);
      set(q('.cost'), chips(can.n ? can.cost : E.cost(state, id)));
      set(q('.note'), amount === 10 && can.n > 0 && can.n < 10 ? `You can afford ${can.n} of 10` : '');
      set(q('.build'), can.n > 1 || (can.n && amount !== 1) ? `Build ×${can.n}` : 'Build');
      q('.build').disabled = !can.n;
      q('.supply').classList.toggle('open', openCards.has(id));
      set(q('.flows'), openCards.has(id) ? 'Hide flows ▴' : 'Show flows ▾');
      set(q('.pause'), m.on ? 'Pause' : 'Resume');
      q('.pause').hidden = !m.n;
    });
    document.querySelectorAll('[data-amount]').forEach(b => b.classList.toggle('on', String(amount) === b.dataset.amount));
    let shown = 0;
    document.querySelectorAll('[data-r]').forEach(el => {
      const k = el.dataset.r, cap = E.cap(state, k), rate = out.rate[k] || 0;
      set(el.querySelector('.qty'), `${num(state.res[k])} / ${num(cap)}`);
      el.querySelector('.meter i').style.width = Math.min(100, (state.res[k] / cap) * 100) + '%';
      set(el.querySelector('.flow'), `<em class="${rate > 0.0005 ? 'up' : rate < -0.0005 ? 'down' : ''}">${rate >= 0 ? '+' : ''}${rateNum(rate)}/s</em> · made ${rateNum(flow[k].make)}/s, need ${rateNum(flow[k].use)}/s · sells for 🪙 ${num(E.price(state, k))}`);
      el.querySelectorAll('[data-sell]').forEach(b => (b.disabled = state.res[k] < 1));
      const miss = short(flow[k]) || rate < -0.0005, full = state.res[k] >= cap * 0.98;
      el.hidden = stockFilter === 'short' ? !miss : stockFilter === 'full' ? !full : false;
      if (!el.hidden) shown++;
    });
    const none = $('stockEmpty');
    if (none) { none.hidden = shown > 0; none.textContent = stockFilter === 'short' ? 'Nothing is running short.' : 'Nothing is full.'; }
    document.querySelectorAll('[data-u]').forEach(el => {
      const id = el.dataset.u, u = UP[id], lvl = state.up[id], full = lvl >= u.max;
      set(el.querySelector('.count'), `${lvl}/${u.max}`);
      const b = el.querySelector('button');
      set(b, full ? 'Maxed' : `Research · 🪙 ${num(E.upCost(state, id))}`);
      b.disabled = full || state.credits < E.upCost(state, id);
    });
    document.querySelectorAll('[data-c]').forEach(el => {
      const c = state.contracts[el.dataset.c];
      if (!c) return;
      el.querySelector('.meter i').style.width = Math.min(100, (state.res[c.res] / c.qty) * 100) + '%';
      set(el.querySelector('.qty'), `${num(Math.min(state.res[c.res], c.qty))} / ${num(c.qty)} in storage`);
      el.querySelector('[data-deliver]').disabled = state.res[c.res] < c.qty;
    });
    document.querySelectorAll('[data-wait]').forEach(el => {
      const left = Math.max(0, Math.ceil((state.waits[el.dataset.wait] - Date.now()) / 1000));
      set(el.querySelector('.qty'), `New offer in ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`);
    });
    if (tab === 'contracts' && state.waits.some(t => t <= Date.now())) draw();
    const dot = $('dot-contracts');
    if (dot) dot.classList.toggle('show', state.contracts.some(c => state.res[c.res] >= c.qty));
  }

  // ---------- actions ----------
  document.addEventListener('click', ev => {
    const t = ev.target.closest('button');
    if (!t || t.closest('dialog')) return;
    const d = t.dataset;
    if (d.tab) { tab = d.tab; draw(); window.scrollTo(0, 0); return; }
    if (d.amount) amount = d.amount === 'max' ? 'max' : Number(d.amount);
    if (d.flows) { if (!openCards.delete(d.flows)) openCards.add(d.flows); }
    if (d.filter) { stockFilter = d.filter; draw(); return; }
    if (d.gather) { if (E.gather(state, d.gather)) sound('tap'); else toast('Storage is full'); }
    if (d.build) {
      const before = state.b[d.build].n;
      const done = E.build(state, d.build, amount === 'max' ? Infinity : amount);
      const doubled = done && E.milestoneMult(before + done) > E.milestoneMult(before);
      if (doubled) toast(`${B[d.build].name} speed doubled!`);
      if (done) sound(doubled ? 'boost' : 'build');
      if (done) { if (!state.contracts.length) E.fillContracts(state); save(); }
    }
    if (d.pause) state.b[d.pause].on = !state.b[d.pause].on;
    if (d.sell) { const got = E.sell(state, d.sell, state.res[d.sell] * Number(d.part)); sound('pay'); toast(`Sold for 🪙 ${num(got)}`); }
    if (d.auto) {
      for (const k in RES) state.autosell[k] = d.auto === 'all';
      draw(); save(); return;
    }
    if (d.up && E.buyUpgrade(state, d.up)) { toast(`${UP[d.up].name} researched`); sound('research'); save(); }
    if (d.deliver !== undefined) {
      const c = state.contracts[d.deliver];
      if (E.deliver(state, Number(d.deliver))) { toast(`Delivered! +🪙 ${num(c.reward)}`); if (c.boost) toast(`${BOOSTS[c.boost].icon} ${BOOSTS[c.boost].name}: ${BOOSTS[c.boost].desc}`); sound(c.boost ? 'boost' : 'pay'); save(); draw(); return; }
    }
    if (d.skip !== undefined) { E.skip(state, Number(d.skip)); draw(); save(); return; }
    if (t.id === 'advance' && E.advance(state)) {
      sound('era'); save(); draw();
      const fresh = Object.values(B).filter(b => b.era === state.era);
      dialog(`${ERAS[state.era].icon} ${ERAS[state.era].name}`, `<p>New machines:</p><p class="new">${fresh.map(b => `<span class="chip">${b.icon} ${b.name}</span>`).join('')}</p>`);
      return;
    }
    if (t.id === 'project' && E.deliverProject(state)) {
      sound(state.launched ? 'era' : 'boost'); save(); draw();
      if (state.launched) dialog('🚀 Liftoff!', '<p>The Ark is on its way. Colonise a new world to start over with a permanent <b>+50% production</b>, a founder’s gift and a world of your choice.</p>');
      else toast('Ark phase complete');
      return;
    }
    if (t.id === 'relaunch') relaunchDialog();
    if (t.id === 'helpBtn') help();
    if (t.id === 'recordsBtn') records();
    if (t.id === 'muteBtn') {
      muted = !muted;
      try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch (e) { /* storage blocked */ }
      drawMute(); sound('tap');
    }
    update();
  });
  document.addEventListener('change', ev => {
    if (ev.target.id === 'stockSort') { stockSort = ev.target.value; draw(); return; }
    const k = ev.target.dataset.autosell;
    if (k) { state.autosell[k] = ev.target.checked; save(); }
  });

  // ---------- loop ----------
  function away(seconds) {
    const r = E.offline(state, seconds);
    if (seconds < 60) return;
    const top = r.gains.slice(0, 8).map(([k, q]) => `<li>${label(k)} <b class="${q > 0 ? 'up' : 'down'}">${q > 0 ? '+' : '-'}${num(Math.abs(q))}</b></li>`).join('');
    dialog('Welcome back', `<p>Your factory ran for ${time(r.seconds)}${seconds > r.seconds ? ' (8h limit)' : ''}.</p><ul>${r.credits >= 1 ? `<li>🪙 <b class="up">+${num(r.credits)}</b></li>` : ''}${top || '<li>Storage was already full.</li>'}</ul>`);
  }
  function frame() {
    const now = Date.now(), dt = (now - last) / 1000;
    last = now;
    if (dt > 5) away(dt);
    else if (dt > 0) {
      out = E.tick(state, dt);
      income += (out.income - income) * Math.min(1, dt / 3);
      best = Math.max(best, income);
      awards();
    }
    update();
  }

  const loaded = load();
  state = loaded.s;
  drawMute();
  draw();
  awards(true);
  if (loaded.at) away((Date.now() - loaded.at) / 1000);
  else if (!loaded.migrated) help();
  if (loaded.migrated) toast('Your old factory was carried over');
  last = Date.now();
  setInterval(frame, 200);
  setInterval(save, 10000);
  window.addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

  window.factory = { get state() { return state; }, draw, away };
})();
