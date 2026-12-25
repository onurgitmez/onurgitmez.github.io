// The shop seen from above: shelves empty out as people buy, stockers fill them up again.
(function (root) {
const D = root.Data, E = root.Engine, { AISLES, AISLE, SHOPPERS, SLOTS } = D;
const CW = 62, SH = 38, PITCH = 78, SIDE = 32, TOP = 30, TILLS = 92, STREET = 40;
const COLOR = {}; SHOPPERS.forEach(k => COLOR[k.id] = k.color);
const SKIN = ['#F2C9A1', '#E3B083', '#C98F63', '#F6D7B8'], HAIR = ['#2B1D14', '#4A2F1C', '#1A1A1A', '#7A4B22', '#B98A4A'];
let cv, ctx, S, W = 0, H = 0, k = 1, ox = 0, dpr = 1, people = [], pops = [], base = null, spots = [], hits = [], last = 0, speed = 1, dirty = true;
const pick = a => a[Math.floor(Math.random() * a.length)], rand = (a, b) => a + Math.random() * (b - a);
const seedHue = id => { let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 997; return h; };

let cols = 4;
// as many bays side by side as makes the shop look biggest on this screen
function fitCols(width, maxH) {
  const n = E.tier(S).bays; let best = 0;
  for (let c = 4; c <= Math.min(16, n / 2); c++) { const s = Math.min(width / (SIDE * 2 + c * CW), maxH / (TOP + Math.ceil(n / c) * PITCH + TILLS + STREET)) * (n % c ? 0.93 : 1); if (s > best) { best = s; cols = c; } }
}
function world() {
  const t = { bays: E.tier(S).bays, cols }, rows = Math.ceil(t.bays / cols), ww = SIDE * 2 + cols * CW, hh = TOP + rows * PITCH + TILLS + STREET;
  return { t, rows, ww, hh };
}
function size() {
  if (!cv || !cv.isConnected) return;
  const width = cv.parentElement.clientWidth, maxH = Math.min(560, Math.max(260, innerHeight * 0.62)), was = cols; fitCols(width, maxH);
  if (was !== cols) { people = []; pops = []; }
  const w = world();
  k = Math.min(width / w.ww, maxH / w.hh); W = width; H = Math.round(w.hh * k); ox = (W - w.ww * k) / 2;
  dpr = Math.min(2, root.devicePixelRatio || 1); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.height = H + 'px';
  dirty = true;
}
function attach(canvas, state, onTap) {
  cv = canvas; ctx = cv.getContext('2d'); if (S !== state) { people = []; pops = []; } S = state; size();
  cv.onclick = e => { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left - ox) / k, y = (e.clientY - r.top) / k; const h = hits.find(b => x >= b.x && x <= b.x + b.w && y >= b.y - 14 && y <= b.y + b.h + 8); if (h) onTap(h.id); };
}
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };

// everything that stands still
function drawBase() {
  dirty = false;
  base = base || document.createElement('canvas'); base.width = cv.width; base.height = cv.height;
  const c = base.getContext('2d'), w = world(), floorH = w.hh - STREET;
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = '#C9D3CE'; c.fillRect(0, 0, W, H);
  // street across the whole width
  const o = E.date(S.day), snow = o.month === 0 || o.month === 1 || o.month === 11;
  c.fillStyle = snow ? '#EEF3F6' : '#B7BDB9'; c.fillRect(0, floorH * k, W, H);
  c.setTransform(dpr * k, 0, 0, dpr * k, ox * dpr, 0);
  c.strokeStyle = snow ? '#DDE6EA' : '#A6ADA9'; c.lineWidth = 1; for (let x = -Math.ceil(ox / k / 30) * 30; x < w.ww + ox / k; x += 30) { c.beginPath(); c.moveTo(x, floorH + 6); c.lineTo(x, w.hh); c.stroke(); }
  const tree = snow ? '#7E8E86' : o.month < 5 ? '#6FB45A' : o.month < 8 ? '#3F8F4A' : '#D08A35';
  for (const x of [14, w.ww * 0.3, w.ww * 0.62]) { c.fillStyle = '#0002'; c.beginPath(); c.ellipse(x + 2, floorH + 25, 12, 9, 0, 0, 7); c.fill(); c.fillStyle = tree; c.beginPath(); c.arc(x, floorH + 21, 11, 0, 7); c.fill(); c.fillStyle = '#fff3'; c.beginPath(); c.arc(x - 3, floorH + 18, 5, 0, 7); c.fill(); }
  // floor tiles
  c.fillStyle = '#F7F9F6'; c.fillRect(0, 0, w.ww, floorH);
  c.fillStyle = '#EDF1EC'; for (let y = 0, r = 0; y < floorH; y += 26, r++) for (let x = (r % 2) * 26; x < w.ww; x += 52) c.fillRect(x, y, Math.min(26, w.ww - x), Math.min(26, floorH - y));
  c.fillStyle = '#24473A'; c.fillRect(0, 0, w.ww, 7); c.fillRect(0, 0, 5, floorH); c.fillRect(w.ww - 5, 0, 5, floorH); c.fillRect(0, floorH - 5, w.ww, 7);
  c.fillStyle = '#BFE6F2'; c.fillRect(12, floorH - 4, w.ww - 110, 4);
  c.fillStyle = '#9BB7AA'; c.fillRect(w.ww - 82, floorH - 6, 52, 9); // door mat
  // shelves
  const cells = []; for (const a of AISLES) for (let i = 0; i < E.bays(S, a.id); i++) cells.push({ a, i });
  hits = []; spots = {};
  const n = w.t.bays, cols = w.t.cols;
  for (let i = 0; i < n; i++) {
    const x = SIDE + (i % cols) * CW, y = TOP + Math.floor(i / cols) * PITCH, cell = cells[i];
    if (!cell) { c.setLineDash([5, 5]); c.strokeStyle = '#B9C6BF'; c.lineWidth = 1.5; c.strokeRect(x + 5, y + 4, CW - 10, SH - 6); c.setLineDash([]); hits.push({ id: null, x, y, w: CW, h: SH }); continue; }
    const { a } = cell; hits.push({ id: a.id, x, y, w: CW, h: SH }); (spots[a.id] = spots[a.id] || []).push([x + CW / 2, y + SH + 15]);
    c.fillStyle = '#0001'; c.fillRect(x + 1, y + 5, CW, SH);
    c.fillStyle = a.counter ? '#FFFFFF' : a.cold ? '#DDF1F9' : '#5F6D67'; c.fillRect(x, y, CW, SH);
    const goods = E.listed(S, a.id), cx = cell.i * SLOTS, sw = (CW - 6) / SLOTS;
    const mine = goods.length ? Array.from({ length: SLOTS }, (_, j) => goods[(cx + j) % goods.length]) : [];
    mine.forEach((g, j) => {
      const p = S.p[g.id], full = p.sh / Math.max(3, Math.min(E.shelfCap(S, g), p.e * 1.7)), h = seedHue(g.id), sx = x + 3 + j * sw, units = Math.ceil(Math.min(1, full * 1.15) * 6);
      if (p.sh < 1) { c.fillStyle = '#E3262E'; c.fillRect(sx + 1, y + SH - 7, sw - 2, 3); return; }
      c.fillStyle = shade(a.color, (h % 5 - 2) * 13);
      for (let u = 0; u < units; u++) { const ux = sx + 1 + (u % 2) * (sw / 2 - 0.4), uy = y + SH - 11 - Math.floor(u / 2) * 8.6; c.fillRect(ux, uy, sw / 2 - 1.3, 7.4); }
      c.fillStyle = '#fff5'; for (let u = 0; u < units; u += 2) c.fillRect(sx + 1, y + SH - 11 - (u / 2) * 8.6, sw / 2 - 1.3, 1.6);
    });
    c.fillStyle = a.counter ? '#D7DEDA' : a.cold ? '#A9D4E6' : '#3E4A45'; c.fillRect(x, y + SH - 3, CW, 4);
    if (a.cold) { c.fillStyle = '#ffffff55'; c.beginPath(); c.moveTo(x + 8, y); c.lineTo(x + 20, y); c.lineTo(x + 8, y + SH - 3); c.lineTo(x, y + SH - 3); c.lineTo(x, y + 14); c.fill(); }
  }
  // aisle signs go on top
  let prev = null; cells.forEach(({ a }, i) => {
    if (a === prev && i % cols) return; prev = a;
    const x = SIDE + (i % cols) * CW, y = TOP + Math.floor(i / cols) * PITCH;
    c.fillStyle = a.color; rr(c, x + 2, y - 13, 21, 18, 4); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.stroke();
    c.font = '12px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#000'; c.fillText(a.icon, x + 12.5, y - 3);
  });
}
const memo = {};
function shade(hex, d) { const key = hex + d; if (memo[key]) return memo[key]; const v = [1, 3, 5].map(i => Math.max(0, Math.min(255, parseInt(hex.slice(i, i + 2), 16) + d))); return memo[key] = `rgb(${v})`; }

const tillsX = w => { const n = Math.min(E.tills(S), Math.floor((w.ww - 130) / 34)); return Array.from({ length: n }, (_, i) => 34 + i * 34); };
function drawTills(c, w) {
  const y = w.hh - STREET - 44, xs = tillsX(w);
  xs.forEach((x, i) => {
    c.fillStyle = '#0001'; c.fillRect(x + 1, y + 3, 14, 30); c.fillStyle = '#0B6B43'; rr(c, x, y, 14, 30, 3); c.fill(); c.fillStyle = '#22332C'; c.fillRect(x + 3, y + 8, 8, 18); c.fillStyle = '#FFD60A'; c.fillRect(x + 3, y + 2, 8, 4);
    body(c, x - 7, y + 14, '#0B6B43', SKIN[i % 4], HAIR[i % 5], 0);
  });
  // the line, longer when the tills cannot keep up
  const wait = Math.min(5, Math.round(S.queue / Math.max(1, E.tills(S) * 58) * 3.2));
  xs.forEach((x, i) => { for (let j = 0; j < wait; j++) body(c, x + 21 + (j % 2) * 2, y + 2 - j * 11, SHOPPERS[(i * 3 + j) % 5].color, SKIN[(i + j) % 4], HAIR[(i * 2 + j) % 5], 0); });
}
function body(c, x, y, col, skin, hair, bob, big = 1, basket) {
  c.fillStyle = '#0002'; c.beginPath(); c.ellipse(x, y + 6 * big, 6 * big, 2.6 * big, 0, 0, 7); c.fill();
  y -= bob;
  c.fillStyle = col; rr(c, x - 5 * big, y - 3 * big, 10 * big, 9 * big, 4 * big); c.fill();
  if (basket) { c.fillStyle = '#E3262E'; c.fillRect(x + 4, y + 0.5, 6, 4.5); c.fillStyle = '#fff8'; c.fillRect(x + 4, y + 0.5, 6, 1.2); }
  c.fillStyle = skin; c.beginPath(); c.arc(x, y - 6 * big, 4.2 * big, 0, 7); c.fill();
  c.fillStyle = hair; c.beginPath(); c.arc(x, y - 7 * big, 4.3 * big, Math.PI * 1.02, Math.PI * 1.98); c.fill();
}

function enter(v) {
  if (people.length > 46 || !cv || !cv.isConnected) return;
  const w = world(), door = [w.ww - 56, w.hh - 16], front = w.hh - STREET - TILLS + 18, path = [[rand(0, 1) < 0.5 ? -20 : w.ww + 20, w.hh - 14], door, [w.ww - 56, w.hh - STREET - 16]];
  const lanes = [SIDE / 2, w.ww - SIDE / 2];
  if (v.left) path.push([w.ww - 70, front], [w.ww - 56, w.hh - STREET - 16], door, [w.ww + 20, w.hh - 14]);
  else {
    let cx = w.ww - 56, cy = front; path.push([cx, cy]);
    const stops = v.aisles.map(a => spots[a] && pick(spots[a])).filter(Boolean).sort((a, b) => b[1] - a[1]);
    for (const s of stops) {
      const y = s[1] + rand(-3, 5), x = s[0] + rand(-18, 18);
      if (Math.abs(y - cy) > 12) { const lane = lanes.slice().sort((a, b) => Math.abs(a - cx) + Math.abs(a - x) - Math.abs(b - cx) - Math.abs(b - x))[0] + rand(-6, 6); path.push([lane, cy], [lane, y]); }
      path.push([x, y, rand(0.5, 1.1)]); cx = x; cy = y;
    }
    const tx = pick(tillsX(w)) + 21, lane = lanes[tx < w.ww / 2 && cx < w.ww / 2 ? 0 : 1]; if (cy < front - 12) path.push([lane, cy], [lane, front]);
    path.push([tx, front], [tx, w.hh - STREET - 30, 0.7, 1], [tx, w.hh - STREET - 12], [w.ww - 56, w.hh - STREET - 12], door, [rand(0, 1) < 0.5 ? -20 : w.ww + 20, w.hh - 14]);
  }
  people.push({ v, path, i: 1, x: path[0][0], y: path[0][1], wait: 0, sp: v.k === 'senior' ? 52 : rand(72, 98), skin: pick(SKIN), hair: v.k === 'senior' ? '#D9D9D9' : pick(HAIR), t: rand(0, 9) });
}
function frame(now) {
  if (cv && cv.isConnected && S) {
    const dt = Math.min(0.05, (now - last) / 1000) * (speed ? Math.min(4, 0.6 + speed * 0.55) : 0); last = now;
    if (dirty) drawBase();
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(base, 0, 0);
    ctx.setTransform(dpr * k, 0, 0, dpr * k, ox * dpr, 0);
    const w = world(); drawTills(ctx, w);
    for (const p of people) {
      p.t += dt * 9; if (p.wait > 0) { p.wait -= dt; continue; }
      const g = p.path[p.i]; if (!g) { p.done = 1; continue; }
      const dx = g[0] - p.x, dy = g[1] - p.y, d = Math.hypot(dx, dy), st = p.sp * dt;
      if (d <= st) { p.x = g[0]; p.y = g[1]; p.i++; if (g[2]) p.wait = g[2]; if (g[3]) { p.paid = 1; if (p.v.spent && pops.length < 9) pops.push({ x: p.x, y: p.y - 14, t: 0, s: '₺' + Math.round(p.v.spent), c: '#0B6B43' }); if (p.v.miss && pops.length < 12) pops.push({ x: p.x, y: p.y - 26, t: 0, s: p.v.miss + '?', c: '#E3262E' }); } }
      else { p.x += dx / d * st; p.y += dy / d * st; p.moving = 1; }
    }
    people = people.filter(p => !p.done);
    people.sort((a, b) => a.y - b.y);
    for (const p of people) {
      const bob = p.wait > 0 ? 0 : Math.abs(Math.sin(p.t)) * 1.6, shop = p.i > 3 && !p.v.left;
      if (p.v.k === 'family') body(ctx, p.x - 9, p.y + 3, '#F0A11E', p.skin, p.hair, Math.abs(Math.cos(p.t)) * 1.6, 0.68);
      body(ctx, p.x, p.y, COLOR[p.v.k], p.skin, p.hair, bob, 1, shop);
      if (p.v.left && p.i > 3) { ctx.font = '11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('😤', p.x, p.y - 18); }
    }
    ctx.font = '700 12px "Barlow Condensed", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const q of pops) { q.t += dt * 0.8; ctx.globalAlpha = Math.max(0, 1 - q.t); const tw = ctx.measureText(q.s).width + 8; ctx.fillStyle = '#fff'; rr(ctx, q.x - tw / 2, q.y - q.t * 16 - 8, tw, 15, 4); ctx.fill(); ctx.fillStyle = q.c; ctx.fillText(q.s, q.x, q.y - q.t * 16); }
    ctx.globalAlpha = 1; pops = pops.filter(q => q.t < 1);
    // evening light outside
    const h = 8 + S.tick / 6, dusk = Math.max(0, Math.min(0.45, (h - 18.5) / 7)); if (dusk) { ctx.fillStyle = `rgba(20,30,70,${dusk})`; ctx.fillRect(-ox / k, w.hh - STREET + 2, W / k, STREET); }
    const occ = E.occasions(S, S.day)[0]; if (occ) { ctx.font = '15px sans-serif'; for (let x = 24; x < w.ww - 100; x += 58) ctx.fillText(occ.icon, x, w.hh - STREET - 9); }
  } else last = now;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
root.addEventListener('resize', size);
root.Floor = { attach, enter, redraw() { dirty = true; }, resize: size, setSpeed(v) { speed = v; }, clear() { people = []; pops = []; } };
})(this);
