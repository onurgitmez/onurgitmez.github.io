// DOM rendering and event wiring.
import { DISTRICTS, TOTAL_SEATS, ALLIANCES, MAJORITY_LEVELS, DEFAULT_PARTIES } from './data.js';
import { store, parties, sortedDistricts, compute, save, apply, resetAll, applyNational2023, randomVotes, encodeShare, decodeShare } from './store.js';
import { exportJSON, parseJSON, parseCSV, votesCSV, templateCSV, resultsCSV, downloadCSV, exportPNG } from './io.js';

const $ = id => document.getElementById(id);
const nf = new Intl.NumberFormat('tr-TR');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pctFmt = n => `%${n.toFixed(1).replace('.', ',')}`;

let result = null;            // latest compute() output
let coalitionPick = new Set();
let renderQueued = false;
let hemiPositions = [];       // seat geometry in left->right order

// ---- toast --------------------------------------------------------------
export function toast(message, type = 'info', ms = 3000) {
  const icons = { success: 'ph-check-circle text-emerald-400', error: 'ph-x-circle text-red-400', warning: 'ph-warning text-amber-400', info: 'ph-info text-blue-400' };
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<i class="ph ${icons[type] || icons.info} text-xl"></i><span class="text-white text-sm font-medium">${esc(message)}</span>`;
  $('toastContainer').appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .3s'; setTimeout(() => el.remove(), 300); }, ms);
}

// ---- helpers -------------------------------------------------------------
const currentVotes = () => store.votes[store.selected] || {};
const partyById = id => parties().find(p => p.id === id);
const hasData = d => store.votes[d] && Object.values(store.votes[d]).some(v => v > 0);

function persist() { save(); const i = $('saveIndicator'); if (i) { i.style.opacity = '1'; clearTimeout(i._t); i._t = setTimeout(() => { i.style.opacity = '0'; }, 1500); } }

function scheduleRender() {
  if (renderQueued) return;
  renderQueued = true;
  requestAnimationFrame(() => { renderQueued = false; render(); });
}

// ---- building static-ish parts ------------------------------------------
function buildSelect() {
  const sel = $('districtSelect');
  sel.innerHTML = '';
  sortedDistricts().forEach(d => {
    const o = document.createElement('option');
    o.value = d; o.textContent = d;
    sel.appendChild(o);
  });
  sel.value = store.selected;
}

function refreshSelectMarks() {
  [...$('districtSelect').options].forEach(o => { o.textContent = (hasData(o.value) ? '✓ ' : '') + o.value; });
}

function buildInputs() {
  const box = $('partyInputs');
  box.innerHTML = '';
  parties().forEach(p => {
    const custom = !DEFAULT_PARTIES.some(d => d.id === p.id);
    const row = document.createElement('div');
    row.className = 'flex items-center gap-2 group';
    row.innerHTML = `
      <div class="w-1.5 h-10 rounded-full shrink-0" style="background:${p.color};box-shadow:0 0 10px ${p.color}40" aria-hidden="true"></div>
      <label for="vote-${p.id}" class="text-sm font-bold text-zinc-300 w-24 shrink-0 cursor-pointer truncate" title="${esc(p.name)}">${esc(p.name)}</label>
      <input type="number" inputmode="numeric" id="vote-${p.id}" data-pid="${p.id}" placeholder="0" min="0" aria-label="${esc(p.name)} oy sayısı" class="party-input flex-1 min-w-0 bg-zinc-900 border border-white/10 rounded-lg py-2.5 px-3 text-white text-right font-mono text-sm hover:bg-zinc-800 focus:border-red-500 outline-none">
      <select data-alliance="${p.id}" aria-label="${esc(p.name)} ittifakı" class="w-[4.6rem] text-[11px] bg-zinc-900 border border-white/10 rounded-lg py-2 text-zinc-300 cursor-pointer" title="İttifak">
        ${ALLIANCES.map(a => `<option value="${a.id}" title="${esc(a.name)}">${esc(a.short)}</option>`).join('')}
      </select>
      ${custom ? `<button data-remove="${p.id}" class="text-zinc-600 hover:text-red-400" aria-label="${esc(p.name)} partisini kaldır"><i class="ph ph-x"></i></button>` : ''}`;
    box.appendChild(row);
    row.querySelector('select').value = store.alliance[p.id] || '';
  });
}

function buildSwing() {
  const list = $('swingList');
  list.innerHTML = '';
  parties().forEach(p => {
    const s = store.swing[p.id] || 0;
    const row = document.createElement('div');
    row.innerHTML = `
      <div class="flex justify-between text-xs mb-1"><span class="font-bold text-zinc-300 flex items-center gap-2"><span class="w-2.5 h-2.5 rounded-full" style="background:${p.color}"></span>${esc(p.name)}</span><span class="font-mono text-zinc-400" data-swing-label="${p.id}"></span></div>
      <input type="range" min="-50" max="50" step="1" value="${s}" data-swing="${p.id}" class="w-full" style="accent-color:${p.color}" aria-label="${esc(p.name)} oy değişimi yüzdesi">`;
    list.appendChild(row);
    updateSwingLabel(p.id);
  });
}

function updateSwingLabel(pid) {
  const el = document.querySelector(`[data-swing-label="${pid}"]`);
  if (!el) return;
  const s = store.swing[pid] || 0;
  el.textContent = `${s > 0 ? '+' : ''}${s}%`;
  el.style.color = s > 0 ? '#34d399' : s < 0 ? '#f87171' : '';
}

function buildCoalition() {
  const box = $('coalitionBoxes');
  box.innerHTML = '';
  parties().forEach(p => {
    const lab = document.createElement('label');
    lab.className = 'flex items-center gap-3 p-3 bg-zinc-900 rounded-lg border border-white/5 cursor-pointer hover:bg-zinc-800 transition';
    lab.innerHTML = `<input type="checkbox" data-coalition="${p.id}" class="w-4 h-4 accent-red-500" ${coalitionPick.has(p.id) ? 'checked' : ''}><span class="flex-1 text-sm text-white font-medium">${esc(p.name)}</span><span class="text-sm text-zinc-400 font-mono" data-coalition-seats="${p.id}">0</span>`;
    box.appendChild(lab);
  });
}

function buildHemicycle() {
  // 12 rows; seats per row proportional to radius; then sorted by angle so parties form wedges.
  const rows = 12, cx = 275, cy = 290, r0 = 100, step = 14;
  const radii = Array.from({ length: rows }, (_, i) => r0 + i * step);
  const sumR = radii.reduce((a, b) => a + b, 0);
  let counts = radii.map(r => Math.round(TOTAL_SEATS * r / sumR));
  counts[rows - 1] += TOTAL_SEATS - counts.reduce((a, b) => a + b, 0);
  const pos = [];
  radii.forEach((r, i) => {
    const n = counts[i];
    for (let s = 0; s < n; s++) {
      const angle = Math.PI - (s * Math.PI / (n - 1));
      pos.push({ x: cx + r * Math.cos(angle), y: cy - r * Math.sin(angle), angle, r });
    }
  });
  pos.sort((a, b) => b.angle - a.angle || a.r - b.r);
  hemiPositions = pos;
  let svg = '<svg viewBox="0 0 550 320" class="w-full h-full" aria-hidden="true">';
  pos.forEach((p, i) => { svg += `<circle id="seat-${i}" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.2" fill="#333" class="seat-dot" style="opacity:.3"/>`; });
  // 301 marker: a short tick beyond the outer rim at the 301st seat's angle
  const m = pos[300];
  const mx1 = cx + (r0 - 10) * Math.cos(m.angle), my1 = cy - (r0 - 10) * Math.sin(m.angle);
  const mx2 = cx + (radii[rows - 1] + 12) * Math.cos(m.angle), my2 = cy - (radii[rows - 1] + 12) * Math.sin(m.angle);
  svg += `<line x1="${mx1}" y1="${my1}" x2="${mx2}" y2="${my2}" stroke="#fff" stroke-opacity=".35" stroke-dasharray="3 3"/>`;
  svg += `<text x="${mx2}" y="${my2 - 4}" fill="#a1a1aa" font-size="11" text-anchor="middle">301</text></svg>`;
  $('parliamentChart').innerHTML = svg;
}

// ---- render --------------------------------------------------------------
function render() {
  result = compute();
  renderHeader();
  renderHemicycle();
  renderScoreboard();
  renderThreshold();
  renderCoalition();
  renderTiles();
  renderDistrict();
  renderMissing();
  refreshSelectMarks();
  updateLiveSum();
}

function renderHeader() {
  const d = store.selected;
  $('districtSeatCount').textContent = `${DISTRICTS[d]} MV`;
  $('currentDistrictTitle').textContent = `${d} Sonuçları`;
  const total = Object.keys(DISTRICTS).length;
  const pct = Math.round(result.doneCount / total * 100);
  $('districtProgress').textContent = `${result.doneCount}/${total}`;
  $('completionPercent').textContent = `${pct}%`;
  $('completionBar').style.width = `${pct}%`;
}

function seatColors() {
  const colors = [];
  parties().forEach(p => { for (let i = 0; i < (result.seatTotals[p.id] || 0); i++) colors.push(p.color); });
  return colors;
}

function renderHemicycle() {
  const colors = seatColors();
  for (let i = 0; i < TOTAL_SEATS; i++) {
    const dot = document.getElementById(`seat-${i}`);
    if (!dot) continue;
    if (i < colors.length) { dot.style.fill = colors[i]; dot.style.opacity = '1'; } else { dot.style.fill = '#333'; dot.style.opacity = '0.3'; }
  }
  $('totalAllocated').textContent = result.allocated;
}

function renderScoreboard() {
  const board = $('globalScoreboard');
  const sorted = [...parties()].sort((a, b) => (result.seatTotals[b.id] || 0) - (result.seatTotals[a.id] || 0));
  const base = store.baseline && store.baseline.seats;
  board.innerHTML = sorted.map(p => {
    const n = result.seatTotals[p.id] || 0;
    const share = result.allocated > 0 ? (n / result.allocated * 100) : 0;
    let delta = '';
    if (base) {
      const dd = n - (base[p.id] || 0);
      if (dd !== 0) delta = `<span class="text-xs font-mono ${dd > 0 ? 'text-emerald-400' : 'text-red-400'}">${dd > 0 ? '▲' : '▼'} ${Math.abs(dd)}</span>`;
    }
    return `<div role="listitem" class="flex flex-col p-4 rounded-xl bg-zinc-900 border border-white/5 items-center justify-center ${n > 0 ? '' : 'opacity-50'}">
      <div class="text-3xl font-bold text-white mb-1">${n}</div>
      <div class="flex items-center gap-1.5"><div class="w-2.5 h-2.5 rounded-full" style="background:${p.color};box-shadow:0 0 8px ${p.color}80"></div><span class="text-xs text-zinc-400 font-bold">${esc(p.name)}</span></div>
      <div class="h-4 mt-1 flex gap-2 items-center">${n > 0 ? `<span class="text-[10px] text-zinc-600 font-mono">${pctFmt(share)}</span>` : ''}${delta}</div></div>`;
  }).join('');
  $('btnClearBaseline').classList.toggle('hidden', !base);
  const note = $('baselineNote');
  if (base) { note.classList.remove('hidden'); note.textContent = `Oklar, kaydettiğin tabana (${store.baseline.label || 'önceki durum'}) göre değişimi gösterir.`; } else note.classList.add('hidden');
}

function renderThreshold() {
  $('thresholdOn').checked = store.threshold.on;
  if (document.activeElement !== $('thresholdPct')) $('thresholdPct').value = store.threshold.pct;
  const list = $('thresholdList');
  if (result.allocated === 0 && Object.values(result.totals).every(v => v === 0)) {
    list.innerHTML = '<div class="text-sm text-zinc-500 py-2">Oy girildikçe ulusal oy payları burada görünür.</div>';
    return;
  }
  const rows = [...parties()].filter(p => result.totals[p.id] > 0).sort((a, b) => result.totals[b.id] - result.totals[a.id]);
  const t = store.threshold;
  list.innerHTML = rows.map(p => {
    const share = result.elig.shares[p.id] || 0;
    const a = store.alliance[p.id];
    const aShare = a ? result.elig.allianceShares[a] : null;
    const passed = result.elig.passed[p.id];
    const via = passed && t.on && share < t.pct && a ? ` · ${esc(ALLIANCES.find(x => x.id === a).name)} üzerinden` : '';
    const barW = Math.min(share / Math.max(t.pct * 2, 1) * 100, 100);
    return `<div class="flex items-center gap-3 text-sm">
      <span class="w-28 shrink-0 text-zinc-300 font-medium truncate">${esc(p.name)}</span>
      <div class="relative flex-1 h-2 bg-zinc-800 rounded-full overflow-hidden"><div class="h-full rounded-full" style="width:${barW}%;background:${p.color}"></div>${t.on ? `<div class="absolute top-0 bottom-0 w-px bg-white/60" style="left:50%"></div>` : ''}</div>
      <span class="w-16 text-right font-mono text-zinc-400 text-xs">${pctFmt(share)}</span>
      <span class="w-44 text-xs ${passed ? 'text-emerald-400' : 'text-red-400'}">${passed ? 'Baraj geçti' : 'Baraj altında'}<span class="text-zinc-500">${via}${aShare !== null && !passed ? ` · ittifak ${pctFmt(aShare)}` : ''}</span></span></div>`;
  }).join('');
}

function renderCoalition() {
  parties().forEach(p => { const el = document.querySelector(`[data-coalition-seats="${p.id}"]`); if (el) el.textContent = result.seatTotals[p.id] || 0; });
  let total = 0;
  coalitionPick.forEach(id => { total += result.seatTotals[id] || 0; });
  const box = $('coalitionResult');
  if (!coalitionPick.size) { box.innerHTML = '<span class="text-zinc-500 text-sm">Partileri seç</span>'; return; }
  box.innerHTML = `<div class="text-white font-bold text-2xl mb-3">${total} <span class="text-sm text-zinc-500 font-normal">sandalye</span></div>` +
    MAJORITY_LEVELS.map(l => {
      const ok = total >= l.seats;
      return `<div class="flex items-center justify-between text-sm py-1"><span class="text-zinc-400">${l.label} <span class="font-mono text-zinc-600">(${l.seats})</span></span><span class="${ok ? 'text-emerald-400' : 'text-amber-400'}">${ok ? '✓ sağlandı' : `${l.seats - total} eksik`}</span></div>`;
    }).join('');
}

function renderTiles() {
  const box = $('tileMap');
  const names = sortedDistricts();
  if (box.children.length !== names.length) {
    box.innerHTML = names.map(d => `<button class="tile rounded-lg p-1.5 text-left min-h-[52px] flex flex-col justify-between border border-white/5" data-tile="${esc(d)}"><span class="text-[10px] leading-tight font-semibold truncate"></span><span class="text-[10px] font-mono opacity-80"></span></button>`).join('');
  }
  [...box.children].forEach((b, i) => {
    const d = names[i];
    const r = result.perDistrict[d];
    let bg = '#1f1f23', fg = '#a1a1aa', top = null;
    if (r) {
      let best = 0;
      parties().forEach(p => { const s = r.seats[p.id] || 0; if (s > best) { best = s; top = p; } });
      if (top) { bg = top.color; fg = '#fff'; }
    }
    b.style.background = bg; b.style.color = fg;
    b.children[0].textContent = d;
    b.children[1].textContent = top ? `${top.name} ${r.seats[top.id]}/${DISTRICTS[d]}` : `${DISTRICTS[d]} MV`;
    b.setAttribute('aria-label', `${d}: ${top ? `${top.name} ${r.seats[top.id]} sandalye ile önde` : 'veri yok'}`);
    b.setAttribute('aria-current', d === store.selected ? 'true' : 'false');
    b.title = d;
  });
}

function renderDistrict() {
  const d = store.selected;
  const box = $('districtChart');
  const r = result.perDistrict[d];
  if (!r) { box.innerHTML = `<div class="text-center py-10 text-zinc-600 text-sm bg-zinc-900/30 rounded-xl border border-dashed border-white/5"><i class="ph ph-calculator text-3xl mb-2 opacity-50" aria-hidden="true"></i><p>Bu bölge için oy gir; sonuç yazdıkça güncellenir.</p></div>`; return; }
  const totalVotes = Object.values(r.votes).reduce((a, b) => a + b, 0);
  const seats = DISTRICTS[d];
  const rows = [...parties()].filter(p => (r.votes[p.id] || 0) > 0).sort((a, b) => (r.seats[b.id] || 0) - (r.seats[a.id] || 0) || (r.votes[b.id] || 0) - (r.votes[a.id] || 0));
  let html = rows.map(p => {
    const s = r.seats[p.id] || 0;
    const v = r.votes[p.id] || 0;
    const out = !result.elig.passed[p.id];
    return `<div class="${out ? 'opacity-50' : ''}"><div class="flex justify-between items-center mb-2"><div class="flex items-center gap-3"><span class="font-bold text-white text-2xl">${s}</span><span class="text-xs text-zinc-500">sandalye</span><div class="w-px h-6 bg-white/10"></div><span class="text-sm text-zinc-300 font-medium">${esc(p.name)}</span>${out ? '<span class="text-[10px] bg-red-500/20 text-red-300 px-2 py-0.5 rounded">baraj altı</span>' : ''}</div><div class="text-right"><div class="text-xs text-zinc-500 font-mono">${nf.format(Math.round(v))} oy</div><div class="text-xs text-zinc-600 font-mono">${pctFmt(v / totalVotes * 100)}</div></div></div><div class="w-full h-3 bg-zinc-800 rounded-full overflow-hidden"><div class="h-full rounded-full" style="width:${s / seats * 100}%;background:${p.color};box-shadow:0 0 10px ${p.color}40"></div></div></div>`;
  }).join('');
  const notes = [];
  if (r.tie) notes.push('Son sandalyede eşitlik var; gerçekte kura ile belirlenir. Burada parti sırasına göre verildi.');
  if (r.flip && r.nextParty) {
    const np = partyById(r.nextParty), lp = partyById(r.lastParty);
    notes.push(`En kıl payı sandalye: ${esc(lp.name)} son sandalyeyi aldı; ${esc(np.name)} yaklaşık ${nf.format(r.flip)} oy daha alsaydı alırdı.`);
  }
  if (notes.length) html += `<div class="text-xs text-zinc-400 bg-zinc-900/60 border border-white/5 rounded-lg p-3 space-y-1">${notes.map(n => `<p>${n}</p>`).join('')}</div>`;
  box.innerHTML = html;
}

function renderMissing() {
  const missing = sortedDistricts().filter(d => !hasData(d));
  $('missingCountBadge').textContent = missing.length;
  $('missingTags').innerHTML = missing.length === 0
    ? '<span class="text-emerald-400 text-sm font-bold w-full text-center py-2"><i class="ph ph-trophy"></i> Tüm bölgeler tamamlandı!</span>'
    : missing.map(d => `<button data-goto="${esc(d)}" class="text-xs font-medium bg-zinc-800 text-zinc-300 hover:bg-white hover:text-black border border-white/10 px-3 py-2 rounded-lg transition">${esc(d)}</button>`).join('');
}

function updateLiveSum() {
  let sum = 0;
  document.querySelectorAll('.party-input').forEach(i => { sum += parseFloat(i.value) || 0; });
  $('liveVoteSum').textContent = nf.format(sum);
}

// ---- inputs <-> state -----------------------------------------------------
function loadInputs() {
  const v = currentVotes();
  parties().forEach(p => { const el = $(`vote-${p.id}`); if (el) el.value = v[p.id] > 0 ? v[p.id] : ''; });
}

function selectDistrict(name, { focus = false } = {}) {
  if (!(name in DISTRICTS)) return;
  store.selected = name;
  $('districtSelect').value = name;
  loadInputs();
  render();
  if (focus) { const first = document.querySelector('.party-input'); if (first) first.focus(); }
}

function step(offset) {
  const names = sortedDistricts();
  const i = names.indexOf(store.selected) + offset;
  if (i >= 0 && i < names.length) selectDistrict(names[i]);
}

function writeVote(pid, raw) {
  const n = Math.max(0, Math.round(parseFloat(raw) || 0));
  const d = store.selected;
  if (!store.votes[d]) store.votes[d] = {};
  if (n > 0) store.votes[d][pid] = n; else delete store.votes[d][pid];
  if (!Object.keys(store.votes[d]).length) delete store.votes[d];
  persist(); scheduleRender();
}

function rebuildAll() {
  buildInputs(); buildSwing(); buildCoalition(); loadInputs(); render();
}

// ---- file import ------------------------------------------------------------
function handleImport(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const text = String(reader.result);
      if (/\.csv$/i.test(file.name) || file.type.includes('csv')) {
        const r = parseCSV(text, parties());
        if (!confirm(`${r.count} bölgenin oyları yüklenecek ve mevcut oyların üzerine yazılacak. Devam edilsin mi?`)) return;
        store.votes = r.votes; persist(); loadInputs(); render();
        const warn = [r.unknown.length && `${r.unknown.length} bilinmeyen bölge atlandı`, r.bad.length && `${r.bad.length} geçersiz sayı atlandı`].filter(Boolean).join(', ');
        toast(`CSV yüklendi: ${r.count} bölge${warn ? ' (' + warn + ')' : ''}`, warn ? 'warning' : 'success', 4500);
      } else {
        const clean = parseJSON(text);
        if (!Object.keys(clean.votes).length) throw new Error('Dosyada geçerli bölge verisi yok');
        if (!confirm('Bu dosya mevcut verilerinin üzerine yazılacak. Devam edilsin mi?')) return;
        apply(clean); persist(); rebuildAll(); toast('Veriler içe aktarıldı', 'success');
      }
    } catch (err) { toast(`İçe aktarılamadı: ${err.message}`, 'error', 4500); }
    $('importFile').value = '';
  };
  reader.readAsText(file);
}

// ---- wiring -----------------------------------------------------------------
function wire() {
  $('districtSelect').addEventListener('change', e => selectDistrict(e.target.value));
  $('btnPrev').addEventListener('click', () => step(-1));
  $('btnNext').addEventListener('click', () => step(1));

  const inputs = $('partyInputs');
  inputs.addEventListener('input', e => { if (e.target.matches('.party-input')) { writeVote(e.target.dataset.pid, e.target.value); updateLiveSum(); } });
  inputs.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.party-input')) { e.preventDefault(); step(1); document.querySelector('.party-input').focus(); } });
  inputs.addEventListener('change', e => {
    if (e.target.matches('[data-alliance]')) { store.alliance[e.target.dataset.alliance] = e.target.value; persist(); scheduleRender(); }
  });
  inputs.addEventListener('click', e => {
    const b = e.target.closest('[data-remove]');
    if (!b) return;
    const id = b.dataset.remove;
    if (!confirm('Bu parti ve girilen oyları kaldırılsın mı?')) return;
    store.customParties = store.customParties.filter(p => p.id !== id);
    Object.values(store.votes).forEach(v => { delete v[id]; });
    delete store.alliance[id]; delete store.swing[id]; coalitionPick.delete(id);
    persist(); rebuildAll();
  });

  $('addPartyForm').addEventListener('submit', e => {
    e.preventDefault();
    const name = $('newPartyName').value.trim();
    if (!name) return;
    if (store.customParties.length >= 12) { toast('En fazla 12 özel parti eklenebilir', 'warning'); return; }
    const id = 'c' + Date.now().toString(36);
    store.customParties.push({ id, name: name.slice(0, 24), color: $('newPartyColor').value });
    $('newPartyName').value = '';
    persist(); rebuildAll(); toast(`${name} eklendi`, 'success');
  });

  $('btnRandom').addEventListener('click', () => { store.votes[store.selected] = randomVotes(); persist(); loadInputs(); render(); toast('Rastgele oylar yazıldı', 'info'); });
  $('btnCopyPrev').addEventListener('click', () => {
    const names = sortedDistricts(); const i = names.indexOf(store.selected);
    const prev = i > 0 ? names[i - 1] : null;
    if (!prev) { toast('Bu ilk bölge', 'info'); return; }
    if (!hasData(prev)) { toast('Önceki bölgede veri yok', 'warning'); return; }
    store.votes[store.selected] = { ...store.votes[prev] }; persist(); loadInputs(); render(); toast(`${prev} oyları kopyalandı`, 'success');
  });
  $('btnClearDistrict').addEventListener('click', clearDistrict);

  // swing
  $('swingList').addEventListener('input', e => {
    const pid = e.target.dataset && e.target.dataset.swing;
    if (!pid) return;
    const v = Number(e.target.value);
    if (v === 0) delete store.swing[pid]; else store.swing[pid] = v;
    updateSwingLabel(pid); persist(); scheduleRender();
  });
  $('swingList').addEventListener('dblclick', e => {
    const pid = e.target.dataset && e.target.dataset.swing;
    if (!pid) return;
    delete store.swing[pid]; e.target.value = 0; updateSwingLabel(pid); persist(); scheduleRender();
  });
  $('btnSwingReset').addEventListener('click', () => { store.swing = {}; persist(); buildSwing(); render(); });

  // threshold
  $('thresholdOn').addEventListener('change', e => { store.threshold.on = e.target.checked; persist(); render(); });
  $('thresholdPct').addEventListener('input', e => { const v = parseFloat(e.target.value); if (Number.isFinite(v) && v >= 0 && v <= 20) { store.threshold.pct = v; persist(); scheduleRender(); } });

  // coalition
  $('coalitionBoxes').addEventListener('change', e => {
    const id = e.target.dataset && e.target.dataset.coalition;
    if (!id) return;
    if (e.target.checked) coalitionPick.add(id); else coalitionPick.delete(id);
    renderCoalition();
  });

  // map + missing
  $('tileMap').addEventListener('click', e => { const b = e.target.closest('[data-tile]'); if (b) { selectDistrict(b.dataset.tile); } });
  $('missingTags').addEventListener('click', e => { const b = e.target.closest('[data-goto]'); if (b) { selectDistrict(b.dataset.goto); window.scrollTo({ top: 0, behavior: 'smooth' }); } });

  // baseline
  $('btnSetBaseline').addEventListener('click', () => {
    if (!result.allocated) { toast('Önce oy gir', 'warning'); return; }
    store.baseline = { seats: { ...result.seatTotals }, label: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) };
    persist(); render(); toast('Karşılaştırma tabanı kaydedildi. Şimdi oy değişimi dene.', 'success');
  });
  $('btnClearBaseline').addEventListener('click', () => { store.baseline = null; persist(); render(); });

  // tools
  $('btnPreset2023').addEventListener('click', () => {
    if (Object.keys(store.votes).length && !confirm('Mevcut oyların üzerine yazılacak. Devam edilsin mi?')) return;
    applyNational2023(); persist(); rebuildAll();
    toast('2023 ulusal oranları her bölgeye uygulandı (yaklaşık; gerçek il sonuçları değil)', 'warning', 5000);
  });
  $('btnRandomAll').addEventListener('click', () => {
    if (Object.keys(store.votes).length && !confirm('Mevcut oyların üzerine yazılacak. Devam edilsin mi?')) return;
    Object.keys(DISTRICTS).forEach(d => { store.votes[d] = randomVotes(); });
    persist(); loadInputs(); render(); toast('Tüm bölgeler rastgele dolduruldu', 'info');
  });
  $('btnImportFile').addEventListener('click', () => $('importFile').click());
  $('importFile').addEventListener('change', e => handleImport(e.target.files[0]));
  $('btnTemplate').addEventListener('click', () => downloadCSV('secim_sablon.csv', templateCSV(parties())));
  $('btnExportJSON').addEventListener('click', () => { exportJSON({ votes: store.votes, alliance: store.alliance, swing: store.swing, threshold: store.threshold, customParties: store.customParties }); toast('JSON indirildi', 'success'); });
  $('btnExportCSV').addEventListener('click', () => {
    if (!result.allocated) { toast('Dışa aktarılacak sonuç yok', 'warning'); return; }
    downloadCSV('secim_sonuclar.csv', resultsCSV(result, parties()));
  });
  $('btnResetAll').addEventListener('click', () => {
    if (!confirm('Tüm simülasyon verileri silinecek. Emin misin?')) return;
    resetAll(); coalitionPick = new Set(); rebuildAll(); toast('Tüm veriler silindi', 'success');
  });

  // header
  $('btnShareLink').addEventListener('click', async () => {
    try {
      const url = `${location.origin}${location.pathname}#s=${await encodeShare()}`;
      history.replaceState(null, '', url);
      try { await navigator.clipboard.writeText(url); toast('Bağlantı kopyalandı', 'success'); } catch { toast('Bağlantı adres çubuğuna yazıldı; oradan kopyalayabilirsin', 'info', 4500); }
    } catch { toast('Bağlantı oluşturulamadı', 'error'); }
  });
  $('btnPNG').addEventListener('click', async () => {
    if (!result.allocated) { toast('Önce oy gir', 'warning'); return; }
    try {
      const fills = seatColors();
      await exportPNG({ positions: hemiPositions, fills, total: result.allocated, title: 'Seçim Simülatörü · TBMM',
        rows: parties().map(p => ({ name: p.name, color: p.color, seats: result.seatTotals[p.id] || 0 })).sort((a, b) => b.seats - a.seats) });
    } catch { toast('Görsel oluşturulamadı', 'error'); }
  });
  const modal = $('shortcutsModal');
  const showHelp = on => { modal.classList.toggle('hidden', !on); modal.classList.toggle('flex', on); };
  $('btnHelp').addEventListener('click', () => showHelp(true));
  $('btnCloseHelp').addEventListener('click', () => showHelp(false));
  modal.addEventListener('click', e => { if (e.target === modal) showHelp(false); });

  document.addEventListener('keydown', e => {
    const tag = (document.activeElement && document.activeElement.tagName) || '';
    const typing = tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA';
    if (e.key === 'Escape') showHelp(false);
    if (typing || e.ctrlKey || e.metaKey || e.altKey) {
      if (e.ctrlKey && e.key === 'Backspace') { e.preventDefault(); clearDistrict(); }
      return;
    }
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    else if (e.key === '?') { e.preventDefault(); showHelp(true); }
  });
}

function clearDistrict() {
  if (!confirm('Bu bölgenin verileri silinsin mi?')) return;
  delete store.votes[store.selected];
  persist(); loadInputs(); render(); toast('Bölge verileri temizlendi', 'success');
}

// ---- init ---------------------------------------------------------------------
export async function init(loadResult) {
  buildSelect(); buildHemicycle(); buildInputs(); buildSwing(); buildCoalition();
  wire();
  const m = location.hash.match(/^#s=(.+)$/);
  if (m) {
    try {
      const clean = await decodeShare(m[1]);
      apply(clean, { keepBaseline: false }); save();
      buildInputs(); buildSwing(); buildCoalition();
      toast('Paylaşılan senaryo yüklendi', 'info');
    } catch { toast('Paylaşım bağlantısı okunamadı', 'error'); }
  } else if (loadResult && loadResult.ok === false) toast('Kayıtlı veri bozuktu, sıfırlandı', 'error');
  else if (loadResult && loadResult.migrated) toast('Eski kayıtların oyları yeni sürüme taşındı', 'success');
  buildInputs(); buildSwing(); buildCoalition();
  loadInputs();
  render();
}
