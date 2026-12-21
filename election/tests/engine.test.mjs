import assert from 'node:assert/strict';
import { dhondt, computeAll, eligibility, sanitizeState, votesToFlip } from '../src/engine.js';
import { DISTRICTS, TOTAL_SEATS } from '../src/data.js';

let n = 0;
const t = (name, fn) => { fn(); n++; console.log('ok -', name); };

t('district seats add up to 600 and there are 87 districts', () => {
  assert.equal(Object.keys(DISTRICTS).length, 87);
  assert.equal(Object.values(DISTRICTS).reduce((a, b) => a + b, 0), TOTAL_SEATS);
});

t('classic D\'Hondt example (100k/80k/30k/20k, 8 seats)', () => {
  const r = dhondt({ a: 100000, b: 80000, c: 30000, d: 20000 }, 8, ['a', 'b', 'c', 'd']);
  assert.deepEqual(r.seats, { a: 4, b: 3, c: 1, d: 0 });
});

t('seat count always equals district size', () => {
  const r = dhondt({ a: 123, b: 456, c: 789 }, 13, ['a', 'b', 'c']);
  assert.equal(Object.values(r.seats).reduce((x, y) => x + y, 0), 13);
});

t('exact tie at the last seat is flagged', () => {
  const r = dhondt({ a: 100, b: 100 }, 1, ['a', 'b']);
  assert.equal(r.tie, true);
});

t('party below 7% alone and with no alliance is excluded', () => {
  const e = eligibility({ a: 93, b: 7 * 0 + 6 }, {}, { on: true, pct: 7 });
  assert.equal(e.passed.a, true);
  assert.equal(e.passed.b, false); // 6/99 = 6.06%
});

t('small party passes through its alliance (YRP-style)', () => {
  const totals = { big: 45, small: 3, other: 52 };
  const e = eligibility(totals, { big: 'x', small: 'x' }, { on: true, pct: 7 });
  assert.equal(e.passed.small, true);
  const e2 = eligibility(totals, {}, { on: true, pct: 7 });
  assert.equal(e2.passed.small, false);
});

t('threshold off lets everyone with votes in', () => {
  const e = eligibility({ a: 99, b: 1 }, {}, { on: false, pct: 7 });
  assert.equal(e.passed.b, true);
});

t('computeAll: excluded party gets 0 seats, seats go to others', () => {
  const model = {
    districts: { X: 10, Y: 10 }, partyIds: ['a', 'b', 'c'],
    votes: { X: { a: 600, b: 380, c: 20 }, Y: { a: 600, b: 380, c: 20 } },
    alliance: {}, threshold: { on: true, pct: 7 }, swing: {},
  };
  const r = computeAll(model);
  assert.equal(r.seatTotals.c, 0);
  assert.equal(r.allocated, 20);
});

t('swing changes the outcome', () => {
  const base = { districts: { X: 5 }, partyIds: ['a', 'b'], votes: { X: { a: 500, b: 500 } }, alliance: {}, threshold: { on: false, pct: 7 } };
  const r1 = computeAll({ ...base, swing: {} });
  const r2 = computeAll({ ...base, swing: { b: 50 } });
  assert.ok(r2.seatTotals.b > r1.seatTotals.b);
});

t('votesToFlip is positive and finite', () => {
  const votes = { a: 600, b: 380 };
  const r = dhondt(votes, 5, ['a', 'b']);
  const f = votesToFlip(r, votes);
  assert.ok(Number.isFinite(f) && f > 0);
});

t('sanitizeState rejects junk and keeps valid data', () => {
  assert.throws(() => sanitizeState(null, DISTRICTS));
  const s = sanitizeState({ votes: { Adana: { akp: 10, bad$: 5, chp: -1 }, Nowhere: { akp: 1 } }, swing: { akp: 999 } }, DISTRICTS);
  assert.deepEqual(s.votes, { Adana: { akp: 10 } });
  assert.deepEqual(s.swing, {});
});

t('sanitizeState reads the legacy v3 format', () => {
  const s = sanitizeState({ Adana: { votes: { akp: 5, chp: 3 }, results: { akp: 8, chp: 7 } } }, DISTRICTS);
  assert.deepEqual(s.votes.Adana, { akp: 5, chp: 3 });
});

console.log(`\n${n} tests passed`);
