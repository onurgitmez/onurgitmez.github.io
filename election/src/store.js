// App state + persistence (localStorage) + share links (URL hash).
import { DISTRICTS, DEFAULT_PARTIES, ALLIANCES_2023, NATIONAL_2023, STORAGE_KEY, OLD_STORAGE_KEY } from './data.js';
import { computeAll, sanitizeState } from './engine.js';

export const store = {
  customParties: [],
  votes: {},                         // { district: { partyId: n } }
  alliance: { ...ALLIANCES_2023 },   // { partyId: allianceId }
  swing: {},                         // { partyId: percent change }
  threshold: { on: true, pct: 7 },
  baseline: null,                    // { seats: {partyId:n}, label }
  selected: 'Adana',
};

export const parties = () => [...DEFAULT_PARTIES, ...store.customParties];
export const partyIds = () => parties().map(p => p.id);
export const sortedDistricts = () => Object.keys(DISTRICTS).sort((a, b) => a.localeCompare(b, 'tr'));

export function compute() {
  return computeAll({
    districts: DISTRICTS, partyIds: partyIds(), votes: store.votes,
    alliance: store.alliance, threshold: store.threshold, swing: store.swing,
  });
}

function snapshot() {
  return {
    votes: store.votes, alliance: store.alliance, swing: store.swing, threshold: store.threshold,
    customParties: store.customParties, baseline: store.baseline,
  };
}

export function apply(clean, { keepBaseline = false } = {}) {
  store.customParties = clean.customParties || [];
  store.votes = clean.votes || {};
  store.alliance = Object.keys(clean.alliance || {}).length ? clean.alliance : { ...ALLIANCES_2023 };
  store.swing = clean.swing || {};
  store.threshold = clean.threshold || { on: true, pct: 7 };
  if (!keepBaseline) store.baseline = clean.baseline && clean.baseline.seats ? clean.baseline : null;
}

export function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot())); return true; } catch { return false; }
}

export function load() {
  try {
    let raw = localStorage.getItem(STORAGE_KEY);
    let legacy = false;
    if (!raw) { raw = localStorage.getItem(OLD_STORAGE_KEY); legacy = !!raw; }
    if (!raw) return { ok: true, migrated: false };
    const parsed = JSON.parse(raw);
    const clean = sanitizeState(parsed, DISTRICTS);
    if (parsed.baseline && parsed.baseline.seats) clean.baseline = parsed.baseline;
    apply(clean);
    return { ok: true, migrated: legacy };
  } catch {
    try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
    return { ok: false };
  }
}

export function resetAll() {
  apply({ votes: {}, alliance: {}, swing: {}, threshold: { on: true, pct: 7 }, customParties: [] });
  store.baseline = null;
  try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
}

// ---- Presets ----------------------------------------------------------

/** Every district gets the 2023 national shares (approximate; NOT real district results). */
export function applyNational2023() {
  const votes = {};
  for (const [d, seats] of Object.entries(DISTRICTS)) {
    votes[d] = {};
    for (const [pid, n] of Object.entries(NATIONAL_2023)) {
      votes[d][pid] = Math.round(n / 600 * seats);
    }
  }
  store.votes = votes;
  store.alliance = { ...ALLIANCES_2023 };
  store.swing = {};
}

export function randomVotes() {
  const v = {};
  partyIds().forEach(id => {
    let x = Math.floor(Math.random() * 80000);
    if (Math.random() > 0.8) x = Math.floor(Math.random() * 5000);
    v[id] = x;
  });
  return v;
}

// ---- Share link -------------------------------------------------------

const toB64 = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

export async function encodeShare() {
  const { baseline, ...rest } = snapshot(); // eslint-disable-line no-unused-vars
  const bytes = new TextEncoder().encode(JSON.stringify(rest));
  if (typeof CompressionStream !== 'undefined') {
    const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'));
    const buf = new Uint8Array(await new Response(stream).arrayBuffer());
    return 'z' + toB64(buf);
  }
  return 'j' + toB64(bytes);
}

export async function decodeShare(str) {
  const kind = str[0];
  let bytes = fromB64(str.slice(1));
  if (kind === 'z') {
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  } else if (kind !== 'j') throw new Error('Bilinmeyen bağlantı biçimi');
  return sanitizeState(JSON.parse(new TextDecoder().decode(bytes)), DISTRICTS);
}
