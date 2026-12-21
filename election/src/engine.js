// Pure election logic. No DOM, no storage — easy to test.

/**
 * D'Hondt allocation among the given parties.
 * votes: { partyId: number } (only eligible parties should be passed)
 * order: array of party ids, used as a deterministic tie-break
 * Returns { seats, tie, lastQ, lastParty, nextQ, nextParty }
 * `tie` is true when the last seat's quotient equals the first unwon quotient
 * (in reality such a tie is settled by lot).
 */
export function dhondt(votes, seatCount, order) {
  const ids = order.filter(id => id in votes);
  const seats = {};
  ids.forEach(id => { seats[id] = 0; });
  const q = [];
  ids.forEach((id, idx) => {
    const v = votes[id] || 0;
    if (v <= 0) return;
    for (let d = 1; d <= seatCount; d++) q.push({ id, idx, val: v / d, d });
  });
  q.sort((a, b) => b.val - a.val || a.idx - b.idx);
  const won = q.slice(0, seatCount);
  won.forEach(w => { seats[w.id]++; });
  const last = won[won.length - 1] || null;
  const next = q[seatCount] || null;
  return {
    seats,
    tie: !!(last && next && last.val === next.val),
    lastQ: last ? last.val : 0,
    lastParty: last ? last.id : null,
    nextQ: next ? next.val : 0,
    nextParty: next ? next.id : null,
  };
}

/** Votes the next-best party still needs to win the district's last seat (approx.). */
export function votesToFlip(res, votes) {
  if (!res.lastParty || !res.nextParty) return null;
  const v = votes[res.nextParty] || 0;
  const divisor = (res.seats[res.nextParty] || 0) + 1;
  return Math.max(1, Math.floor(res.lastQ * divisor - v) + 1);
}

/** Apply per-party % change (swing) to a district's raw votes. */
export function applySwing(votes, swing) {
  const out = {};
  for (const [id, v] of Object.entries(votes)) {
    const s = swing[id] || 0;
    out[id] = Math.max(0, (v || 0) * (1 + s / 100));
  }
  return out;
}

/**
 * Which parties pass the national threshold.
 * Since Law 7393 (2022) a party passes if it reaches the threshold alone OR
 * its alliance's combined national vote reaches it. Seats are then allocated
 * to parties directly by their own votes (single-stage D'Hondt).
 */
export function eligibility(totals, alliance, threshold) {
  const sum = Object.values(totals).reduce((a, b) => a + b, 0);
  const result = { shares: {}, allianceShares: {}, passed: {} };
  const allianceVotes = {};
  for (const id of Object.keys(totals)) {
    const a = alliance[id];
    if (a) allianceVotes[a] = (allianceVotes[a] || 0) + totals[id];
  }
  for (const [a, v] of Object.entries(allianceVotes)) result.allianceShares[a] = sum > 0 ? v / sum * 100 : 0;
  for (const id of Object.keys(totals)) {
    const share = sum > 0 ? totals[id] / sum * 100 : 0;
    result.shares[id] = share;
    if (!threshold.on) { result.passed[id] = totals[id] > 0; continue; }
    const aShare = alliance[id] ? result.allianceShares[alliance[id]] : 0;
    result.passed[id] = totals[id] > 0 && (share >= threshold.pct || aShare >= threshold.pct);
  }
  return result;
}

/**
 * Full computation.
 * model: { districts:{name:seats}, partyIds:[], votes:{district:{pid:n}},
 *          alliance:{pid:aid}, threshold:{on,pct}, swing:{pid:%} }
 */
export function computeAll(model) {
  const { districts, partyIds, votes, alliance, threshold, swing } = model;
  const adjusted = {};
  const totals = {};
  partyIds.forEach(id => { totals[id] = 0; });
  for (const d of Object.keys(votes)) {
    if (!(d in districts)) continue;
    const v = applySwing(votes[d], swing || {});
    if (Object.values(v).reduce((a, b) => a + b, 0) <= 0) continue;
    adjusted[d] = v;
    partyIds.forEach(id => { totals[id] += v[id] || 0; });
  }
  const elig = eligibility(totals, alliance || {}, threshold);
  const perDistrict = {};
  const seatTotals = {};
  partyIds.forEach(id => { seatTotals[id] = 0; });
  for (const d of Object.keys(adjusted)) {
    const eligibleVotes = {};
    partyIds.forEach(id => { if (elig.passed[id]) eligibleVotes[id] = adjusted[d][id] || 0; });
    const res = dhondt(eligibleVotes, districts[d], partyIds);
    perDistrict[d] = { votes: adjusted[d], ...res, flip: votesToFlip(res, eligibleVotes) };
    partyIds.forEach(id => { seatTotals[id] += res.seats[id] || 0; });
  }
  const allocated = Object.values(seatTotals).reduce((a, b) => a + b, 0);
  return { perDistrict, totals, seatTotals, allocated, elig, doneCount: Object.keys(adjusted).length };
}

/** Validate and normalise an imported/decoded state object. Throws on bad input. */
export function sanitizeState(raw, districts) {
  if (!raw || typeof raw !== 'object') throw new Error('Geçersiz dosya');
  const votes = {};
  const src = raw.votes && typeof raw.votes === 'object' ? raw.votes : raw; // legacy: {district:{votes,results}}
  for (const [d, entry] of Object.entries(src)) {
    if (!(d in districts)) continue;
    const vv = entry && entry.votes && typeof entry.votes === 'object' ? entry.votes : entry;
    if (!vv || typeof vv !== 'object') continue;
    const clean = {};
    for (const [pid, n] of Object.entries(vv)) {
      const num = Number(n);
      if (/^[a-z0-9_-]{1,20}$/i.test(pid) && Number.isFinite(num) && num >= 0) clean[pid] = Math.round(num);
    }
    if (Object.keys(clean).length) votes[d] = clean;
  }
  const alliance = {};
  if (raw.alliance && typeof raw.alliance === 'object') {
    for (const [pid, a] of Object.entries(raw.alliance)) if (typeof a === 'string' && /^[a-z0-9_-]{0,20}$/i.test(a)) alliance[pid] = a;
  }
  const swing = {};
  if (raw.swing && typeof raw.swing === 'object') {
    for (const [pid, s] of Object.entries(raw.swing)) { const n = Number(s); if (Number.isFinite(n) && Math.abs(n) <= 100) swing[pid] = n; }
  }
  const t = raw.threshold && typeof raw.threshold === 'object' ? raw.threshold : {};
  const threshold = { on: t.on !== false, pct: Number.isFinite(Number(t.pct)) ? Math.min(Math.max(Number(t.pct), 0), 20) : 7 };
  const customParties = [];
  if (Array.isArray(raw.customParties)) {
    for (const p of raw.customParties.slice(0, 12)) {
      if (p && typeof p.id === 'string' && /^[a-z0-9_-]{1,20}$/i.test(p.id) && typeof p.name === 'string' && /^#[0-9a-f]{6}$/i.test(p.color || '')) {
        customParties.push({ id: p.id, name: p.name.slice(0, 24), color: p.color });
      }
    }
  }
  return { votes, alliance, swing, threshold, customParties };
}
