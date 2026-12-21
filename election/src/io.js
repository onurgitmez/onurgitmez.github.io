// File import/export helpers (JSON, CSV, PNG).
import { DISTRICTS } from './data.js';
import { sanitizeState } from './engine.js';

export function download(filename, blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const today = () => new Date().toISOString().slice(0, 10);

export function exportJSON(snapshot) {
  download(`secim_simulasyonu_${today()}.json`, new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' }));
}

export function parseJSON(text) {
  return sanitizeState(JSON.parse(text), DISTRICTS);
}

// ---- CSV ---------------------------------------------------------------

const norm = s => String(s).trim().toLocaleLowerCase('tr').replace(/\s+/g, ' ');

function parseNumber(s) {
  let t = String(s).trim().replace(/\s/g, '');
  if (!t) return 0;
  if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');      // 1.234.567
  else if (/^\d{1,3}(,\d{3})+$/.test(t)) t = t.replace(/,/g, '');   // 1,234,567
  const n = Number(t.replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : NaN;
}

/** CSV columns: bolge, <party ids or names...>. Delimiter , or ; or tab. */
export function parseCSV(text, parties) {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter(l => l.trim());
  if (lines.length < 2) throw new Error('CSV en az bir başlık ve bir satır içermeli');
  const delim = [';', '\t', ','].find(d => lines[0].includes(d)) || ',';
  const head = lines[0].split(delim).map(norm);
  const byKey = {};
  parties.forEach(p => { byKey[norm(p.id)] = p.id; byKey[norm(p.name)] = p.id; });
  const cols = head.map((h, i) => (i === 0 ? null : byKey[h] || null));
  if (!cols.some(Boolean)) throw new Error('Başlıkta tanınan parti kodu yok (örn. akp, chp)');
  const districtByNorm = {};
  Object.keys(DISTRICTS).forEach(d => { districtByNorm[norm(d)] = d; });
  const votes = {}; const unknown = []; const bad = [];
  lines.slice(1).forEach((line, idx) => {
    const cells = line.split(delim);
    const d = districtByNorm[norm(cells[0] || '')];
    if (!d) { unknown.push(cells[0] || `satır ${idx + 2}`); return; }
    const row = {};
    cols.forEach((pid, i) => {
      if (!pid) return;
      const n = parseNumber(cells[i] ?? '');
      if (Number.isNaN(n)) bad.push(`${d}/${pid}`); else row[pid] = n;
    });
    votes[d] = row;
  });
  return { votes, unknown, bad, count: Object.keys(votes).length };
}

const csvCell = v => (/[;"\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));

export function votesCSV(votes, parties) {
  const head = ['bolge', ...parties.map(p => p.id)];
  const rows = Object.keys(DISTRICTS).sort((a, b) => a.localeCompare(b, 'tr')).map(d =>
    [d, ...parties.map(p => (votes[d] && votes[d][p.id]) || 0)]);
  return '\uFEFF' + [head, ...rows].map(r => r.map(csvCell).join(';')).join('\n');
}

export function templateCSV(parties) { return votesCSV({}, parties); }

export function resultsCSV(result, parties) {
  const head = ['bolge', 'mv_sayisi', ...parties.map(p => p.id)];
  const rows = Object.keys(result.perDistrict).sort((a, b) => a.localeCompare(b, 'tr')).map(d =>
    [d, DISTRICTS[d], ...parties.map(p => result.perDistrict[d].seats[p.id] || 0)]);
  const total = ['TOPLAM', result.allocated, ...parties.map(p => result.seatTotals[p.id] || 0)];
  return '\uFEFF' + [head, ...rows, total].map(r => r.map(csvCell).join(';')).join('\n');
}

export function downloadCSV(name, text) {
  download(name, new Blob([text], { type: 'text/csv;charset=utf-8' }));
}

// ---- PNG ---------------------------------------------------------------

const xml = s => String(s).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));

/** seatsFill: array of colors (index = seat position). rows: [{name,color,seats}] */
export async function exportPNG({ positions, fills, rows, total, title }) {
  const W = 1200, H = 800;
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="system-ui, -apple-system, Segoe UI, Roboto, sans-serif">`;
  svg += `<rect width="${W}" height="${H}" fill="#050505"/>`;
  svg += `<text x="60" y="80" fill="#fff" font-size="40" font-weight="700">${xml(title)}</text>`;
  const scale = 1.9, ox = W / 2 - 275 * scale, oy = 120;
  positions.forEach((p, i) => { svg += `<circle cx="${ox + p.x * scale}" cy="${oy + p.y * scale - 80}" r="${4.5 * scale}" fill="${fills[i] || '#333'}" opacity="${fills[i] ? 1 : 0.3}"/>`; });
  svg += `<text x="${W / 2}" y="${oy + 290 * scale - 130}" fill="#fff" font-size="64" font-weight="700" text-anchor="middle">${total}</text>`;
  svg += `<text x="${W / 2}" y="${oy + 290 * scale - 95}" fill="#888" font-size="22" text-anchor="middle">/ 600</text>`;
  const shown = rows.filter(r => r.seats > 0);
  const perRow = 4, colW = (W - 120) / perRow;
  shown.forEach((r, i) => {
    const cx = 60 + colW * (i % perRow);
    const y = H - 100 + Math.floor(i / perRow) * 48;
    svg += `<circle cx="${cx + 10}" cy="${y - 7}" r="9" fill="${r.color}"/><text x="${cx + 28}" y="${y}" fill="#ddd" font-size="22" font-weight="600">${xml(r.name)}</text><text x="${cx + colW - 30}" y="${y}" fill="#fff" font-size="24" font-weight="700" text-anchor="end">${r.seats}</text>`;
  });
  svg += '</svg>';
  const img = new Image();
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
  await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url; });
  const canvas = document.createElement('canvas');
  canvas.width = W * 2; canvas.height = H * 2;
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2); ctx.drawImage(img, 0, 0, W, H);
  URL.revokeObjectURL(url);
  const blob = await new Promise(r => canvas.toBlob(r, 'image/png'));
  download(`secim_${today()}.png`, blob);
}
