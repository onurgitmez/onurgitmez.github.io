'use strict';
/* Core simulation: state, voters, economy, regime. No DOM access here, so it can be tested headless. */
var G = null, LNG = 'tr', VER = 1;
var SEV = 604800000, DAY0 = Date.UTC(2023, 5, 5) / 864e5;
function t(x) { return x == null ? '' : Array.isArray(x) ? x[LNG === 'en' ? 1 : 0] : String(x); }
function T(a, b) { return LNG === 'en' ? b : a; }
function cl(x, a, b) { return x < a ? a : x > b ? b : x; }
function rnd() { var a = G.rs |= 0; a = a + 0x6D2B79F5 | 0; G.rs = a; var q = Math.imul(a ^ a >>> 15, 1 | a); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; return ((q ^ q >>> 14) >>> 0) / 4294967296; }
function rr(a, b) { return a + rnd() * (b - a); }
function ri(a, b) { return Math.floor(rr(a, b + 1)); }
function pick(a) { return a[Math.floor(rnd() * a.length)]; }
function gauss() { return (rnd() + rnd() + rnd() + rnd() + rnd() + rnd() - 3) / .707; }
function chance(p) { return rnd() < p; }
function r1(x) { return Math.round(x * 10) / 10; }
function dt(day) { return new Date(day * 864e5); }
function ymd(day) { var d = dt(day); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() }; }
function dayOf(y, m, d) { return Date.UTC(y, m - 1, d) / 864e5; }
function sunday(y, m, d) { var x = dayOf(y, m, d); while (dt(x).getUTCDay() !== 0) x++; return x; }
var MON = [['Ocak', 'January'], ['Şubat', 'February'], ['Mart', 'March'], ['Nisan', 'April'], ['Mayıs', 'May'], ['Haziran', 'June'], ['Temmuz', 'July'], ['Ağustos', 'August'], ['Eylül', 'September'], ['Ekim', 'October'], ['Kasım', 'November'], ['Aralık', 'December']];
function fd(day) { var x = ymd(day); return x.d + ' ' + t(MON[x.m - 1]) + ' ' + x.y; }
function pct(x, n) { if (x < 0) { var z = pct(-x, n); return /[1-9]/.test(z) ? '−' + z : z; } return LNG === 'en' ? x.toFixed(n == null ? 1 : n) + '%' : '%' + x.toFixed(n == null ? 1 : n).replace('.', ','); }
function num(x, n) { return x.toLocaleString(LNG === 'en' ? 'en-GB' : 'tr-TR', { maximumFractionDigits: n || 0, minimumFractionDigits: n || 0 }); }

/* ---------- static geography, built once ---------- */
var ND = VD.d.length, NS = SEGS.length, W = new Float64Array(ND * NS), R0 = {}, ILD = {}, ILS = Object.keys(VD.il).map(Number), TOTREG = 0, BZ = [], BZI = {};
var CARVE = { deva: { lib: ['chp', .12], con: ['akp', .012], sdem: ['chp', .015], ckur: ['akp', .03] }, gel: { con: ['akp', .013], rel: ['akp', .008], ckur: ['akp', .015] }, sp: { isl: ['akp', .3], rel: ['akp', .013], con: ['akp', .004] }, dp: { con: ['akp', .012], snat: ['chp', .015], kem: ['chp', .006] }, hud: { ckur: ['akp', .09], isl: ['akp', .03], rel: ['akp', .003] } };
var S0 = {}; // starting support by bloc
(function () {
 var i, s, p, d, vt, pr, idx;
 PARTIES.forEach(function (x) { S0[x.id] = new Array(NS).fill(0); });
 for (s = 0; s < NS; s++) { var tot = 0; VD.P[s].forEach(function (v) { tot += v; }); VCOL.concat('oth').forEach(function (id, j) { S0[id][s] = VD.P[s][j] / tot; }); }
 VCOL.concat('oth').forEach(function (id) { R0[id] = new Float64Array(ND); });
 for (i = 0; i < ND; i++) {
  d = VD.d[i]; (ILD[d[0]] = ILD[d[0]] || []).push(i); TOTREG += d[3];
  var ws = 0; d[9].forEach(function (v) { ws += v; }); for (s = 0; s < NS; s++) W[i * NS + s] = d[9][s] / ws;
  vt = 0; d[6].forEach(function (v) { vt += v; }); var valid = Math.max(d[4], vt);
  VCOL.concat('oth').forEach(function (id, j) { pr = 0; for (s = 0; s < NS; s++) pr += W[i * NS + s] * S0[id][s]; var a = j < 10 ? d[6][j] / valid : (valid - vt) / valid; R0[id][i] = cl(a / Math.max(pr, 1e-5), .02, 30); });
  var k = d[0] + '_' + d[1]; if (BZI[k] == null) { BZI[k] = BZ.length; BZ.push({ k: k, il: d[0], b: d[1], n: VD.seats[k], d: [] }); } BZ[BZI[k]].d.push(i);
 }
 Object.keys(CARVE).forEach(function (id) { for (var k in CARVE[id]) { var q = CARVE[id][k], v = S0[q[0]][SI[k]] * q[1]; S0[id][SI[k]] += v; S0[q[0]][SI[k]] -= v; } });
 ['deva', 'gel', 'sp', 'dp', 'hud'].forEach(function (id) { R0[id] = new Float64Array(ND).fill(1); });
})();
function bzName(k) { var b = BZ[BZI[k]]; return VD.il[b.il] + (b.b ? ' ' + b.b : ''); }
function dName(i) { var d = VD.d[i]; return d[2] === 'Merkez' ? VD.il[d[0]] + ' ' + T('Merkez', 'Centre') : d[2]; }
function ilReg(il) { for (var k in REGN) if (REGN[k].indexOf(il) >= 0) return k; }

/* policy likes by bloc and group */
var PLS = [], PLG = [], P0X = [];
POL.forEach(function (p, i) {
 PLS[i] = SEGS.map(function (s) { var v = 0, a, g, w = 0, gs = 0; for (a in p.a) v += p.a[a] * s[2][AXI[a]] / 100 * AX[AXI[a]][4] * 1.5; for (g in s[5]) { w += s[5][g]; gs += s[5][g] * ((p.g || {})[g] || 0); } return v + gs / w * .55; });
 PLG[i] = GROUPS.map(function (g) { return (p.g || {})[g[0]] || 0; });
 P0X[i] = (p.v - p.lo) / (p.hi - p.lo);
});
var REFBASE = REG.map(function (r, k) { var b = r[2]; POL.forEach(function (p, i) { if (p.r && p.r[r[0]]) b -= p.r[r[0]] * P0X[i]; }); return b; });
function px(id) { var p = POL[PI[id]]; return (G.pol[id] - p.lo) / (p.hi - p.lo); }
function pdx(id) { return px(id) - P0X[PI[id]]; }

/* ---------- news and history ---------- */
function news(c, tx, o) { o = o || {}; G.news.unshift({ d: G.day, c: c, t: tx, g: o.g || 0, k: o.k || 'ok', i: o.i || 1, il: o.il }); if (G.news.length > 420) G.news.length = 420; if (o.i >= 3) { G.tl.push({ d: G.day, t: tx, c: c }); if (G.tl.length > 900) G.tl.splice(200, 1); } if (o.stop || o.i >= 4) G.stop = G.stop || tx; }
function log(tx, cause) { G.lg.unshift([G.day, tx, cause || '']); if (G.lg.length > 160) G.lg.length = 160; }
function ask(k, c) { G.q.push(qTag({ k: k, c: c || {}, d: G.day })); G.stop = G.stop || ['Karar bekleniyor', 'A decision is waiting']; }
function sched(wk, k, c) { G.sc.push({ d: G.day + wk * 7, k: k, c: c || {} }); }

/* ---------- people ---------- */
function mkName(g) { for (var i = 0; i < 40; i++) { var n = pick(FN[g]); if (chance(.12)) { var m = pick(FN[g]); if (m !== n) n += ' ' + m; } n += ' ' + pick(SN); if (!REALNAMES.test(n) && !G.nm[n]) { G.nm[n] = 1; return n; } } return n; }
function mkP(party, il, role, o) {
 o = o || {}; var g = o.g || (chance(party === 'dem' ? .46 : party === 'chp' ? .22 : party === 'tip' ? .4 : .17) ? 'f' : 'm'), pd = G.P[party], id = 'p' + (++G.pid), y = ymd(G.day).y;
 var f = 0; if (pd) { var x = rnd() * 100, c = 0; for (f = 0; f < pd.fac.length - 1; f++) { c += pd.fac[f].w; if (x < c) break; } }
 G.ppl[id] = { id: id, n: mkName(g), g: g, b: y - ri(o.a || 34, o.z || 66), p: party, o: party, il: il, r: role || '', f: f, c: Math.round(cl(52 + gauss() * 14 + (o.c || 0), 12, 97)), pop: Math.round(cl((o.pop || 20) + gauss() * 7, 2, 80)), amb: Math.round(cl(50 + gauss() * 20, 4, 98)), loy: Math.round(cl((pd ? pd.disc : 50) + gauss() * 14 - 4, 8, 98)), int: Math.round(cl(56 + gauss() * 18, 5, 98)), rel: Math.round(gauss() * 8), job: ri(0, PROF.length - 1) };
 return id;
}
function pers(id) { return G.ppl[id]; }
function pn(id) { return id === 'me' ? G.me.n : G.ppl[id] ? G.ppl[id].n : '—'; }
function posOf(q) { var P = G.P[q.p] || G.P.oth, o = G.P[q.o] || P, f = o.fac[q.f] || o.fac[0], v = []; if (q.id === 'me') return G.me.pos; var h = parseInt(q.id.slice(1), 10); for (var i = 0; i < 13; i++) { var z = Math.sin(h * 12.9898 + i * 78.233) * 43758.5453; z = z - Math.floor(z); v.push(cl(o.pos[i] * .72 + P.pos[i] * .28 + (f.off[AX[i][0]] || 0) + (z - .5) * 46, -100, 100)); } return v; }
function dist(a, b) { var s = 0; for (var i = 0; i < 13; i++) s += AX[i][4] * Math.abs(a[i] - b[i]); return s / 1035 * 1; } // ~0..1.4
function dropP(id) { var q = G.ppl[id]; if (id === 'me' || !q || id === G.gov.pres || id === G.gov.pm || G.pl.some(function (p) { return G.P[p].lead === id; })) return; if (q.mp) { q.r = 'mp'; return; } delete G.ppl[id]; } // whoever still leads a party, governs or sits in parliament stays
function pname(id) { return G.P[id] ? G.P[id].n : String(id).slice(0, 3) === 'ind' ? T('Bağımsız', 'Independent') : id; }
function prt(id) { return G.P[id]; }

/* ---------- new game ---------- */
function mkParty(d) {
 var B = [], s; var org = {}; ILS.forEach(function (il) { org[il] = 0; });
 return { id: d.id, n: d.n, full: d.full, col: d.col, pos: d.pos.slice(), pos0: d.pos.slice(), org: org, disc: d.disc, mem: d.mem, money: d.money, y: d.y, o: d.o, b: d.b, fac: d.f.map(function (f) { return { n: f[0], off: f[1], w: f[2], md: 55, h: null }; }), img: 50, auth: 72, mom: new Array(NS).fill(0), B: B, U: [], wo: 40, yo: 40, dg: 30, al: null, last: 0, alive: 1, lead: null, gs: null, gby: [], cong: 0, st: 'eco', since: G.day, conv: 1 };
}
function newGame(o) {
 G = { v: VER, rs: (o.seed || Math.floor(Math.random() * 1e9)) | 0, seed: o.seed, day: DAY0, wk: 0, pid: 0, nm: {}, ppl: {}, P: {}, pl: [], news: [], tl: [], lg: [], q: [], sc: [], use: {}, H: { m: [] }, bills: [], arch: [], polls: [], rum: [], pr: [], all: [], wars: [], plans: [], diff: o.diff == null ? 1 : o.diff, sandbox: !!o.sandbox, els: [], vis: 1 };
 G.seed = G.rs;
 G.pol = {}; G.pref = {}; POL.forEach(function (p, i) { G.pol[p.id] = p.v; G.pref[p.id] = P0X[i]; });
 G.segw = new Array(NS).fill(1); G.sh = new Array(NS).fill(0); G.gsh = new Array(GROUPS.length).fill(0);
 PARTIES.forEach(function (d) { G.P[d.id] = mkParty(d); G.pl.push(d.id); G.P[d.id].org0 = d.org; });
 // organisation follows actual strength in the province
 G.pl.forEach(function (id) { var d = PARTIES.filter(function (x) { return x.id === id; })[0]; ILS.forEach(function (il) { var a = 0, n = 0; ILD[il].forEach(function (i) { var k = VCOL.indexOf(id); if (k >= 0) a += VD.d[i][6][k]; n += VD.d[i][4]; }); var sh = a / n; G.P[id].org[il] = Math.round(cl(d.org * (.55 + Math.min(1, Math.sqrt(sh) * .9)) + gauss() * 5, 2, 96)); }); });
 G.pl.forEach(function (id) { G.P[id].oi = Object.assign({}, G.P[id].org); });
 G.gm = GROUPS.map(function (g) { return g[3]; }); G.sm = SEGS.map(function () { return 45; }); G.mc = SEGS.map(function () { return {}; });
 G.reg = REG.map(function (r) { return r[2]; });
 G.eco = { gdpt: 19200, fx: 21.0, eur: 1.07, infl: 39.6, core: 46.6, food: 52.5, house: 78, exp: 45, rate: 8.5, mkt: 24, cred: 14, growth: 4.0, gap: 2.2, pot: 3.4, un: 9.6, yun: 18.4, lfp: 53.6, res: 98.5, net: -4.4, debt: 34, ext: 476, bal: -4.6, rev: 20.3, spend: 24.9, intr: 2.6, ie: 7.6, ca: -5.1, exp$: 253, imp$: 365, fdi: 10.6, tour: 50, conf: 46, cons: 47, credit: 48, cds: 545, rat: 3, ratd: G.day, gini: 41.5, pov: 21.6, pop: 85.4, cpi: 1, minw: 8506.8, rw: { min: 1, pub: 1, pen: 1 }, wantw: { min: 1, pub: 1, pen: 1 }, hum: 50, infr: 58, tech: 34, hea: 62, quake: 26, ene: 28, agr: 48, grn: 42, milr: 68, brent: 76, wd: 0, shock: 0, sanc: 0, depr: 45, bist: 5115, prod: 100, ind: 100, wish: null, emb: {}, prest: 48, avg: 0 };
 G.inst = {}; INST.forEach(function (x) { G.inst[x[0]] = { rel: x[5], me: 0, aut: x[6], leg: x[7], coh: x[8], pow: x[3], loy: 0, cp: 60, dem: null }; });
 G.ct = {}; CTRY.forEach(function (c) { G.ct[c[0]] = { rel: c[2], me: 0, ex: c[3], im: c[4], tr: 40 + c[2] * .3, mil: 30, deals: [], emb: 0, amb: 1, r0: c[2] }; }); ORG.forEach(function (c) { G.ct[c[0]] = { rel: c[2], me: 0, ex: 0, im: 0, tr: 50, mil: 0, deals: [], emb: 0, amb: 1, org: 1, mem: MEMBER0[c[0]], r0: c[2] }; });
 G.eu = { st: 'frozen', ch: EUCH.map(function (c) { return { s: c[2], p: c[2] === 'c' ? 100 : c[2] === 'o' ? 34 + ri(0, 18) : 14 + ri(0, 14) }; }), visa: 40, cu: 0, vote: 0, mem: 0, op: 34 };
 // leaders, cadres, MPs
 G.pl.forEach(function (id) { if (id === 'oth') return; var P = G.P[id]; P.lead = mkP(id, pick([6, 34, 35, 42, 21, 61]), 'lead', { a: 48, z: 68, pop: { akp: 47, chp: 38, mhp: 34, iyi: 32, dem: 30, yrp: 31, zafer: 32, tip: 32 }[id] || 24, c: 12 }); G.ppl[P.lead].f = 0; P.gs = mkP(id, 6, 'gs', { a: 44, z: 64, pop: 18, c: 8 }); for (var i = 0; i < 3; i++) P.gby.push(mkP(id, pick(ILS), 'gby', { a: 38, z: 62, pop: 18, c: 6 })); P.fac.forEach(function (f, i) { f.h = i === 0 ? P.lead : mkP(id, pick(ILS), 'fac', { a: 42, z: 64, pop: 26, c: 8 }); G.ppl[f.h].f = i; }); P.cong = G.day + 7 * ri(14, 110); P.last = 0; });
 G.gov = { pres: G.P.akp.lead, party: 'akp', since: dayOf(2002, 11, 18), t0: G.day, terms: 2, cab: {}, vp: null, pm: null, ally: ['mhp', 'bbp', 'hud'], bud: {}, q: {}, ohal: 0, fat: 58, fat0: 58, scand: 34, leg: 58, stab: 60, ap: {}, prom: [], addr: 0, hon: 0, civ: 0, purge: 0, reserve: 0 };
 MIN.forEach(function (m) { G.gov.bud[m[0]] = m[2]; G.gov.q[m[0]] = 50 + ri(-6, 6); });
 formCab('akp'); APP.forEach(function (a) { G.gov.ap[a[0]] = mkApp(a[0], 74, 58); });
 G.all = [{ id: 'cumhur', n: ['Cumhur İttifakı', 'People\'s Alliance'], ps: ['akp', 'mhp', 'bbp', 'hud'], c: null }, { id: 'emek', n: ['Emek ve Özgürlük İttifakı', 'Labour and Freedom Alliance'], ps: ['dem', 'tip'], c: null }]; G.all.forEach(function (a) { a.ps.forEach(function (p) { G.P[p].al = a.id; }); });
 scnPre(o); bootSupport(); initParl(); initMay();
 G.cal = { gen: sunday(2028, 5, 7), loc: sunday(2024, 3, 31), ref: null, run: null }; G.camp = null;
 initMe(o); scnPost(o); if (o.life === 0) G.life = 0; sysInit(); weekSupport(1); monthHist(); makePolls(1); return G;
}
var APP = [['tcmb', ['Merkez Bankası Başkanı', 'Central Bank Governor']], ['mit', ['MİT Başkanı', 'Intelligence Director']], ['tsk', ['Genelkurmay Başkanı', 'Chief of General Staff']], ['emn', ['Emniyet Genel Müdürü', 'Police Chief']], ['aym', ['Anayasa Mahkemesi üyeleri', 'Constitutional Court judges']], ['yar', ['HSK üyeleri', 'Judicial council members']], ['bur', ['Valiler ve üst bürokrasi', 'Governors and senior officials']], ['for', ['Büyükelçiler', 'Ambassadors']], ['rtuk', ['RTÜK Başkanı', 'Broadcast regulator chair']], ['trt', ['TRT Genel Müdürü', 'TRT Director']], ['yok', ['YÖK Başkanı ve rektörler', 'YÖK chair and rectors']], ['diy', ['Diyanet İşleri Başkanı', 'Head of Religious Affairs']], ['kit', ['Kamu şirketleri yönetimi', 'State company boards']], ['ysk', ['YSK üyeleri', 'Election council members']]];
function mkApp(k, loy, comp) { var g = chance(.15) ? 'f' : 'm'; return { n: mkName(g), l: Math.round(cl(loy + gauss() * 8, 5, 98)), c: Math.round(cl(comp + gauss() * 9, 10, 96)), d: G.day }; }
function formCab(pid, o) { o = o || {}; var g = G.gov, al = o.ps || [pid]; MIN.forEach(function (m, i) { if (g.cab[m[0]] && G.ppl[g.cab[m[0]]] && g.cab[m[0]] !== 'me') { G.ppl[g.cab[m[0]]].r = ''; } var pp = i % 4 === 3 && al.length > 1 ? al[1 + (i >> 2) % (al.length - 1)] : pid; g.cab[m[0]] = mkP(pp, pick(ILS), 'min', { a: 42, z: 64, pop: 22, c: 7 }); }); g.vp = mkP(pid, 6, 'vp', { a: 50, z: 66, pop: 24, c: 8 }); }
function head() { return G.pol.system === 2 ? (G.gov.pm || G.gov.pres) : G.gov.pres; } // who holds executive power
function isHead() { return head() === 'me'; }
function isGovP(id) { return id === G.gov.party || G.gov.ally.indexOf(id) >= 0; }
function lead(pid) { return G.P[pid] && G.P[pid].lead; }

/* ---------- voters ---------- */
var SUP = {}, NAT = {}; // SUP[party][bloc], NAT[party] share
function Vt(P, s) { // current utility of party P for bloc s, excluding habit
 var L = P.lead ? (P.lead === 'me' ? G.me.pop : G.ppl[P.lead] ? G.ppl[P.lead].pop : 25) : 20;
 var v = -4.2 * dist(P.pos, SEGS[s][2]) + (P.img - 50) * .014 + (L - 40) * .009 + P.mom[s] + (avgOrg(P) - 40) * .0035 + (P.dg - 30) * .002 + ((P.wo + P.yo) / 2 - 40) * .002;
 if (P.id === G.gov.party) v += (G.sm[s] - (G.gov.ref ? G.gov.ref : 45)) * .03 - (G.gov.fat - 50) * .009 + (52 - G.reg[0]) * .004 + (G.pol.elecfair < 20 ? .35 : 0); else if (isGovP(P.id)) v += (G.sm[s] - 45) * .014; else if (P.id !== 'oth') v += -(G.sm[s] - 45) * .003;
 if (P.het0 != null) v -= (P.het - P.het0) * 3.4; // breadth has a price for every party alike: the wider the coalition of voters, the harder it is to please them all
 if (P.lead === 'me' && G.me.rep) v += (repAvg() - 50) * .007;
 if (P.lead === 'me') v += G.me.seg[s] * .006; else if (G.me && G.me.party === P.id) v += G.me.seg[s] * .0025 * (G.me.rec / 100);
 return v;
}
function avgOrg(P) { var a = 0; ILS.forEach(function (il) { a += P.org[il]; }); return a / 81; }
function bootSupport() { G.co0 = SEGS.map(function (s, i) { return coal(i); }); G.gm0 = G.gm.slice(); calcMood(1); G.pl.forEach(function (id) { var P = G.P[id]; for (var s = 0; s < NS; s++) { var u = Math.log(Math.max(S0[id][s], 2e-4)); P.B[s] = 0; P.U[s] = u; P.B[s] = u - Vt(P, s); } }); calcSup(); }
function coal(s) { var a = 0; G.pl.forEach(function (id) { if (isGovP(id)) a += (SUP[id] ? SUP[id][s] : S0[id][s]); }); return a; }
function calcSup() { var s, id, P, z, i; SUP = {}; NAT = {}; G.pl.forEach(function (id) { SUP[id] = new Array(NS); NAT[id] = 0; }); for (s = 0; s < NS; s++) { z = 0; for (i = 0; i < G.pl.length; i++) z += Math.exp(G.P[G.pl[i]].U[s]); for (i = 0; i < G.pl.length; i++) SUP[G.pl[i]][s] = Math.exp(G.P[G.pl[i]].U[s]) / z; }
 var d = distShares(); var tw = 0; for (i = 0; i < ND; i++) { var w = VD.d[i][4]; tw += w; for (var j = 0; j < G.pl.length; j++) NAT[G.pl[j]] += w * d[i * G.pl.length + j]; } G.pl.forEach(function (id) { NAT[id] /= tw; var P = G.P[id], a = 0, b = 0, w; for (var s = 0; s < NS; s++) { w = SUP[id][s] * natSeg(s); a += w * dist(P.pos, SEGS[s][2]); b += w; } P.now = NAT[id]; P.het = b ? a / b : 0; if (P.het0 == null) P.het0 = P.het; }); G.dsh = null; DCACHE = d; }
var DCACHE = null;
function turn(s) { return SEGS[s][4] / 90 * (1 + (G.camp ? .02 : 0)) * (s === 11 ? cl(1 + (G.sm[s] < 30 ? .08 : 0), .8, 1.2) : cl(.93 + Math.abs(G.sm[s] - 45) * .0025, .9, 1.05)); }
function distShares(adj) { // adj(party id, district, il) -> multiplier in log units
 var n = G.pl.length, out = new Float64Array(ND * n), i, j, s, tw = [], x, z, il, d; for (s = 0; s < NS; s++) tw[s] = turn(s) * G.segw[s];
 var SM = G.pl.map(function (id) { return SUP[id]; }), RR = G.pl.map(function (id) { return R0[id] || R0[G.P[id].par] || null; });
 var orgf = G.pl.map(function (id) { var P = G.P[id], o = {}; ILS.forEach(function (il) { o[il] = Math.exp((P.org[il] - (P.oi ? P.oi[il] : P.org[il])) * .004 + ((P.loc || {})[il] || 0)); }); return o; });
 for (i = 0; i < ND; i++) { z = 0; il = VD.d[i][0]; for (j = 0; j < n; j++) { x = 0; var S = SM[j]; for (s = 0; s < NS; s++) x += W[i * NS + s] * tw[s] * S[s]; if (RR[j]) x *= RR[j][i]; if (G.pl[j] === 'hud' && !KURD[il]) x *= .25; x *= orgf[j][il]; if (adj) x *= Math.exp(adj(G.pl[j], i, il)); out[i * n + j] = x; z += x; } for (j = 0; j < n; j++) out[i * n + j] /= z; }
 return out;
}
var KURD = {}; [21, 47, 63, 65, 72, 56, 73, 30, 12, 13, 49, 4, 2, 27, 23, 62, 36, 76].forEach(function (i) { KURD[i] = 1; });
function ilShare(il) { var n = G.pl.length, o = {}, w = 0; G.pl.forEach(function (id) { o[id] = 0; }); ILD[il].forEach(function (i) { var v = VD.d[i][4]; w += v; for (var j = 0; j < n; j++) o[G.pl[j]] += v * DCACHE[i * n + j]; }); for (var k in o) o[k] /= w; return o; }

/* voters get used to success; a struggling government gets some patience */
function expGap() { var d = (G.mav == null ? 45 : G.mav) - 45; return -(d > 0 ? .46 : .92) * d; }
function calcMood(init) {
 var e = G.eco, s, g, i, p, x, dx, ec = econScore(); e.avg = init ? ec : e.avg + (ec - e.avg) * .006; var ecs = ec - e.avg * .55;
 var svc = {}; MIN.forEach(function (m) { svc[m[0]] = (G.gov.q[m[0]] - 50) * .32; });
 var ps = new Array(NS).fill(0), pg = new Array(GROUPS.length).fill(0), st = new Array(NS).fill(0);
 for (i = 0; i < POL.length; i++) { p = POL[i]; x = px(p.id); dx = x - G.pref[p.id]; if (Math.abs(dx) > .0005) { for (s = 0; s < NS; s++) ps[s] += PLS[i][s] * dx * 13; for (g = 0; g < GROUPS.length; g++) pg[g] += PLG[i][g] * dx * 13; } dx = x - P0X[i]; if (Math.abs(dx) > .01) for (s = 0; s < NS; s++) st[s] += PLS[i][s] * dx * 1.2; if (!init) G.pref[p.id] += (x - G.pref[p.id]) * .011; }
 var fat = (G.gov.fat - 50) * .3, hon = G.gov.hon;
 for (g = 0; g < GROUPS.length; g++) { var k = GROUPS[g][0], sp = 0, wg = 0; if (k === 'worker' || k === 'low') wg = (e.rw.min - 1) * 60; if (k === 'public') wg = (e.rw.pub - 1) * 90; if (k === 'pension') wg = (e.rw.pen - 1) * 95; if (k === 'unemp' || k === 'youth') wg = -(e.un - 9.6) * 1.8; if (k === 'biz' || k === 'high') wg = (e.conf - 46) * .3; if (k === 'farmer') wg = (e.agr - 48) * .4; if (k === 'mid' || k === 'private') wg = (e.rw.pub - 1) * 40; for (var m in MINFX) if (MINFX[m].g && MINFX[m].g[k]) sp += svc[m] * MINFX[m].g[k]; var tg = GROUPS[g][3] + ecs * .9 + cl(pg[g], -26, 26) + sp + cl(wg, -22, 22) - fat + G.gsh[g] + hon + (G.gov.t0 > DAY0 ? 3 : 0); G.gm[g] += (cl(tg, 3, 96) - G.gm[g]) * (init ? 0 : .09); G.gsh[g] *= .955; }
 for (s = 0; s < NS; s++) { var o = SEGS[s][5], w = 0, a = 0; for (g in o) { w += o[g]; a += o[g] * (G.gm[GI[g]] - GROUPS[GI[g]][3]); } a = a / w * .42; var c = { pa: 26 * (.5 * coal(s) + .5 * (G.co0 ? G.co0[s] : coal(s)) - .38), ec: ecs * SEGS[s][3], gr: a, po: cl(ps[s], -26, 26), st: cl(st[s], -16, 16), fa: -fat, ev: G.sh[s], ho: hon, me: (66 - G.reg[2]) * .05 - 2, ex: expGap() }; var tt = 0; for (g in c) tt += c[g]; tt = 45 + (tt > 0 ? tt * (1 - tt / 130) : tt * (1 + tt / 170)); G.mc[s] = c; if (init) G.sm[s] = cl(tt, 4, 95); else G.sm[s] += (cl(tt, 4, 95) - G.sm[s]) * .11; G.sh[s] *= .955; }
 var mm = 0, mw = 0; for (s = 0; s < NS; s++) { mm += G.sm[s] * natSeg(s); mw += natSeg(s); } G.mav = init ? 45 : G.mav + (mm / mw - G.mav) * .014;
}
function econScore() { var e = G.eco; return cl(.9 * (e.growth - 3.2), -9, 7) - .75 * (e.un - 10) - cl(.17 * (e.infl - 35), -6, 16) + cl(((e.rw.min + e.rw.pub + e.rw.pen) / 3 - 1) * 45, -14, 14) - cl((e.depr - e.infl) * .06, -2, 8); }
function approve() { var a = 0, w = 0; for (var s = 0; s < NS; s++) { var x = natSeg(s); a += x / (1 + Math.exp(-(G.sm[s] - 47) / 9)); w += x; } return a / w * 100; }
var NSW = null; function natSeg(s) { if (!NSW) { NSW = new Array(NS).fill(0); for (var i = 0; i < ND; i++) for (var k = 0; k < NS; k++) NSW[k] += W[i * NS + k] * VD.d[i][4]; var z = NSW.reduce(function (a, b) { return a + b; }); NSW = NSW.map(function (v) { return v / z; }); } return NSW[s] * G.segw[s]; }
/* A party the player founded has no inherited voters. Its base follows the leader's popularity and name, the branches, and in office the government's record. It moves both ways. */
var NEWP = { base: -5.4, pop: .05, org: .05, rec: .01, max: -.6, up: .04, down: .025, gov: .03 };
function ownGoal() {
 var F = G.P[G.me.party]; if (!F || !F.y0 || F.par != null || F.lead !== 'me') return null; var K = NEWP;
 return Math.min(K.max, K.base + G.me.pop * K.pop + avgOrg(F) * K.org + G.me.rec * K.rec) + (F.mgb || 0) + (isGovP(F.id) ? cl((approve() - 45) * K.gov, -1.6, .3) : 0);
}
function ownBase() {
 var goal = ownGoal(), F = G.P[G.me.party]; if (goal == null) return; if (!F.Bz) F.Bz = F.B.slice();
 for (var s = 0; s < NS; s++) { var d = (goal - F.B[s]) * (goal > F.B[s] ? NEWP.up : NEWP.down); F.B[s] += d; F.Bz[s] += d; }
}
function weekSupport(init) { if (!init) ownBase(); G.pl.forEach(function (id) { var P = G.P[id]; for (var s = 0; s < NS; s++) { var tg = P.B[s] + Vt(P, s), sp = id === 'oth' ? .05 : .085; P.U[s] += (tg - P.U[s]) * sp; var d = P.mom[s] * .035; P.mom[s] -= d; if (!P.Bz) P.Bz = P.B.slice(); P.B[s] = cl(P.B[s] + d * .11 + (init ? 0 : gauss() * .004) + (P.Bz[s] - P.B[s]) * .0016, -9.5, 4.5); P.Bz[s] += (P.B[s] - P.Bz[s]) * .0006; } }); calcSup(); }
function bump(pid, v, segs) { var P = G.P[pid]; if (!P) return; for (var s = 0; s < NS; s++) P.mom[s] = cl(P.mom[s] + v * (segs ? (segs[SEGS[s][0]] || 0) : 1), -1.4, 1.4); }

/* ---------- applying effects ---------- */
/* fx keys: gov, pop, cred, std, del, mem, inf, soc, money, party, pm (party money), img, g{}, s{}, i{}, c{}, conf, infl, un, res, debt, stab, leg, prest, scand, sh (all blocs) */
function fx(o, why) {
 var e = G.eco, m = G.me, k;
 if (o.sh) for (k = 0; k < NS; k++) G.sh[k] = cl(G.sh[k] + o.sh, -30, 30);
 for (k in o.s || {}) G.sh[SI[k]] = cl(G.sh[SI[k]] + o.s[k], -30, 30);
 for (k in o.g || {}) G.gsh[GI[k]] = cl(G.gsh[GI[k]] + o.g[k], -30, 30);
 for (k in o.ms || {}) m.seg[SI[k]] = cl(m.seg[SI[k]] + o.ms[k] * (o.ms[k] * m.seg[SI[k]] > 0 ? 1 - Math.abs(m.seg[SI[k]]) / 40 : 1), -40, 40);
 for (k in o.i || {}) { G.inst[k].rel = cl(G.inst[k].rel + o.i[k], 0, 100); }
 for (k in o.im || {}) G.inst[k].me = cl(G.inst[k].me + o.im[k], -100, 100);
 for (k in o.c || {}) G.ct[k].rel = cl(G.ct[k].rel + o.c[k], 0, 100);
 if (o.pop) mePop(o.pop); if (o.cred) m.cred = cl(m.cred + o.cred, 0, 100); function up(v, d, k) { return cl(v + (d > 0 ? d * (1.25 - v / k) : d), 0, 100); } if (o.std) m.std = up(m.std, o.std, 84); if (o.del) m.del = up(m.del, o.del, 62); if (o.mem) m.mem = up(m.mem, o.mem, 84); if (o.inf) m.inf = cl(m.inf + o.inf, 0, 999); if (o.soc) m.soc = Math.max(0, m.soc * (1 + o.soc / 100)); if (o.money) m.money += o.money * e.cpi; if (o.rec) m.rec = cl(m.rec + o.rec, 0, 100); if (o.heat) m.heat = cl(m.heat + o.heat, 0, 100); if (o.health) m.health = cl(m.health + o.health, 0, 100);
 if (o.party && m.party) bump(m.party, o.party / (170 + 90 * G.diff) * (PWR[m.role] || .1)); if (o.gp) bump(G.gov.party, o.gp / 100); if (o.pm && m.party) G.P[m.party].money += o.pm * e.cpi; if (o.img && m.party) G.P[m.party].img = cl(G.P[m.party].img + o.img, 5, 95);
 if (o.conf) e.conf = cl(e.conf + o.conf, 5, 95); if (o.infl) e.shock += o.infl; if (o.un) e.un = cl(e.un + o.un, 3, 40); if (o.res) { var r0 = e.res; e.res = Math.max(4, e.res + o.res); e.net += e.res - r0; } if (o.debt) trsPay(-o.debt); if (o.cds) e.cds = cl(e.cds + o.cds, 60, 2500); if (o.gap) e.gap += o.gap;
 if (o.stab) G.gov.stab = cl(G.gov.stab + o.stab, 0, 100); if (o.leg) G.gov.leg = cl(G.gov.leg + o.leg, 0, 100); if (o.prest) e.prest = cl(e.prest + o.prest, 0, 100); if (o.scand) G.gov.scand = cl(G.gov.scand + o.scand, 0, 100); if (o.fat) G.gov.fat = cl(G.gov.fat + o.fat, 5, 100);
 if (why) log(why, fxText(o));
}
/* how much a politician's own actions move the whole party, by office */
var PWR = { none: .05, member: .06, ilce: .1, ilb: .18, mp: .25, grpv: .35, comc: .3, dsp: .3, grpc: .45, tbs: .2, gby: .4, gs: .5, dmay: .2, may: .5, minr: .5, vp: .6, gb: 1, pm: 1, pres: 1 };
function mePop(v) { var m = G.me; v = v > 0 ? v * Math.pow(Math.max(.02, 1 - m.pop / 95), 1.5) * (.55 + m.rec / 160) : v * (.4 + m.pop / 90); m.pop = cl(m.pop + v, 1, 95); m.rec = cl(m.rec + Math.abs(v) * .8 * (1 - m.rec / 105), 0, 100); }
var FXN = { gov: ['', ''], pop: ['Popülerlik', 'Popularity'], cred: ['İnandırıcılık', 'Credibility'], std: ['Parti içi itibar', 'Party standing'], del: ['Delege desteği', 'Delegate support'], mem: ['Üye desteği', 'Member support'], inf: ['Nüfuz', 'Influence'], soc: ['Takipçi %', 'Followers %'], money: ['Kişisel bütçe (mn TL)', 'Personal funds (TL m)'], party: ['Parti ivmesi', 'Party momentum'], gp: ['İktidar partisi ivmesi', 'Ruling party momentum'], pm: ['Parti kasası (mn TL)', 'Party funds (TL m)'], img: ['Parti imajı', 'Party image'], conf: ['Piyasa güveni', 'Market confidence'], infl: ['Enflasyon baskısı', 'Inflation pressure'], un: ['İşsizlik', 'Unemployment'], res: ['Rezerv (mr $)', 'Reserves ($bn)'], debt: ['Hazine\'ye maliyet (GSYH %)', 'Treasury cost (% of GDP)'], cds: ['CDS', 'CDS'], stab: ['İstikrar', 'Stability'], leg: ['Meşruiyet', 'Legitimacy'], prest: ['Uluslararası itibar', 'Prestige'], scand: ['Yolsuzluk algısı', 'Corruption perception'], fat: ['İktidar yıpranması', 'Incumbency fatigue'], sh: ['Hükûmete genel destek', 'General mood towards government'], rec: ['Tanınırlık', 'Recognition'], heat: ['Hukuki risk', 'Legal risk'], health: ['Sağlık', 'Health'], gap: ['Talep', 'Demand'] };
function sg(v) { if (!r1(v)) return '0'; return (v > 0 ? '+' : '−') + Math.abs(r1(v)).toLocaleString(LNG === 'en' ? 'en-GB' : 'tr-TR'); }
function fxText(o) { var a = [], k; for (k in o) if (typeof o[k] === 'number' && FXN[k] && FXN[k][0] && o[k]) a.push([FXN[k][0] + ' ' + (o[k] > 0 ? '+' : '−') + Math.abs(r1(o[k])), FXN[k][1] + ' ' + (o[k] > 0 ? '+' : '−') + Math.abs(r1(o[k]))]); function grp(src, nm) { for (k in src || {}) if (src[k]) { var v = (src[k] > 0 ? '+' : '−') + Math.abs(r1(src[k])); a.push([nm(k)[0] + ' ' + v, nm(k)[1] + ' ' + v]); } } grp(o.s, function (k) { return SEGS[SI[k]][1]; }); grp(o.ms, function (k) { return SEGS[SI[k]][1]; }); grp(o.g, function (k) { return GROUPS[GI[k]][1]; }); grp(o.i, inName); grp(o.im, inName); grp(o.c, ctName); return [a.map(function (x) { return x[0]; }).join(' · '), a.map(function (x) { return x[1]; }).join(' · ')]; }
var INI = {}; INST.forEach(function (x) { INI[x[0]] = x; }); var CTI = {}; CTRY.concat(ORG).forEach(function (x) { CTI[x[0]] = x; });
function inName(k) { return INI[k][1]; } function ctName(k) { return CTI[k][1]; }

/* Changing a policy: immediate reactions of institutions and countries, inflation shock, log */
function setPol(id, to, why) {
 var p = POL[PI[id]], a = px(id); to = cl(to, p.lo, p.hi); G.pol[id] = to; var dx = px(id) - a; if (Math.abs(dx) < 1e-6) return;
 polReact(p, dx, 1); if (p.e && p.e.inf) G.eco.shock += p.e.inf * dx; if (p.e && p.e.conf) G.eco.conf = cl(G.eco.conf + p.e.conf * dx * .6, 5, 95);
 log([t2(p.n, 0) + ': ' + fmtPol(p, a * (p.hi - p.lo) + p.lo, 0) + ' → ' + fmtPol(p, to, 0), t2(p.n, 1) + ': ' + fmtPol(p, a * (p.hi - p.lo) + p.lo, 1) + ' → ' + fmtPol(p, to, 1)], why || '');
 if (id === 'system') sysChange(); if (id === 'cyprus' && to < 40) G.eu.cyp = 1;
}
function t2(x, i) { return Array.isArray(x) ? x[i] : x; }
function fmtPol(p, v, en) { if (p.id === 'system') return [['Başkanlık', 'Presidential'], ['Yarı başkanlık', 'Semi-presidential'], ['Parlamenter', 'Parliamentary']][Math.round(v)][en]; if (p.id === 'death') return v >= .5 ? ['Var', 'In force'][en] : ['Yok', 'Abolished'][en]; if (p.id === 'terms' && v >= 5) return ['Sınırsız', 'Unlimited'][en]; var u = p.u === '%' ? '%' : p.u ? ' ' + t2(p.u, en) : ''; v = p.hi - p.lo <= 5 ? r1(v) : Math.round(v); if (p.id === 'terms') u = [' dönem', ' terms'][en]; return u === '%' ? (en ? v + '%' : '%' + v) : v + u; }
function polReact(p, dx, k) { var i, a; INST.forEach(function (x) { var v = ((p.i || {})[x[0]] || 0) * 9 * dx; for (a in p.a) if (x[4][a]) v += p.a[a] * x[4][a] / 100 * 3 * dx; if (v) { G.inst[x[0]].rel = cl(G.inst[x[0]].rel + v * k, 0, 100); } }); for (i in p.c || {}) G.ct[i].rel = cl(G.ct[i].rel + p.c[i] * 5 * dx * k, 0, 100); CTRY.forEach(function (c) { var v = 0; for (a in p.a) if (c[6][a]) v += p.a[a] * c[6][a] / 100 * 2 * dx; if (v) G.ct[c[0]].rel = cl(G.ct[c[0]].rel + v * k, 0, 100); }); }
/* expected reaction, used by the interface before the player commits */
function polPreview(id, to) { var p = POL[PI[id]], dx = (cl(to, p.lo, p.hi) - G.pol[id]) / (p.hi - p.lo), i = PI[id], o = { s: [], g: [], i: [], c: [], cost: p.cat === 'tax' && p.f ? txGain(id) - txGain(id, cl(to, p.lo, p.hi)) : (p.f || 0) * dx }; SEGS.forEach(function (s, k) { o.s.push([s[1], PLS[i][k] * dx * 13]); }); GROUPS.forEach(function (g, k) { if (PLG[i][k]) o.g.push([g[1], PLG[i][k] * dx * 13]); }); INST.forEach(function (x) { var v = ((p.i || {})[x[0]] || 0) * 9 * dx, a; for (a in p.a) if (x[4][a]) v += p.a[a] * x[4][a] / 100 * 3 * dx; if (Math.abs(v) > .4) o.i.push([x[1], v]); }); for (var c in p.c || {}) o.c.push([ctName(c), p.c[c] * 5 * dx]); var pop = 0, w = 0; SEGS.forEach(function (s, k) { pop += PLS[i][k] * dx * natSeg(k); w += natSeg(k); }); o.pop = cl(50 + pop / w * 60, 3, 97); return o; }

/* ---------- economy (monthly) ---------- */
var RAT = ['D', 'CCC', 'B-', 'B', 'B+', 'BB-', 'BB', 'BB+', 'BBB-', 'BBB', 'BBB+', 'A-', 'A', 'A+', 'AA'];
function pe(k) { var v = 0; POL.forEach(function (p) { if (p.e && p.e[k]) v += p.e[k] * pdx(p.id); }); return v; }
function iq() { return (G.reg[1] + G.reg[7] + G.reg[9] + G.reg[12]) / 4; }
function gdpusd() { return G.eco.gdpt / G.eco.fx; }
function ecoMonth() {
 var e = G.eco, gv = G.gov, q = iq(), d = G.diff, old = e.gap;
 e.brent = cl(e.brent + gauss() * 3.4 + (78 - e.brent) * .04, 28, 165); e.wd = e.wd * .93 + gauss() * .22;
 G.pr.forEach(function (p) { if (p.st === 1 && p.eff && p.paid < 1) { /* construction demand */ } });
 e.pot = 3.6 + pe('pot') + (q - 30) * .024 + (e.hum - 50) * .03 + (e.infr - 58) * .02 + (e.tech - 34) * .018 + (e.conf - 46) * .012 - Math.max(0, e.infl - 18) * .016 - e.sanc * .05 - Math.max(0, e.debt - 85) * .02 + (G.eu.mem ? .9 : G.eu.cu ? .25 : 0) - 11200 * e.rgdp / 100 / (e.pop / 85.4) / 45000 * 1.35 + (e.pj || 0) + (e.trp || 0) + (e.npp || 0) + (27 - e.infm) * .012; // richer countries grow more slowly (real income per head)
 e.pot = cl(e.pot, -1.5, 7);
 var rreal = cl(e.rate - e.exp, -25, 25), gT = -.15 * (rreal - 3) + .42 * (-e.bal - 3) + (e.conf - 46) * .045 + e.wd + pe('gap') + (e.rw.pub - 1) * 3 - e.sanc * .08 - (e.crisis || 0) * 1.5;
 e.gap += (cl(gT, -9, 6) - e.gap) * .13; if (e.crisis) e.crisis = e.crisis > .08 ? e.crisis * .93 : 0;
 e.growth += (e.pot + (e.gap - old) * 8.5 + gauss() * .5 - e.growth) * .2; e.growth = cl(e.growth, -14, 13);
 e.cred = cl(e.cred + ((18 + .52 * G.pol.cbind + (gv.ap.tcmb.c - 50) * .25 + cl(rreal * 2.4, -24, 30) - cl(Math.abs(e.infl - 5) * .25, 0, 20)) - e.cred) * .04, 2, 98);
 if (G.eux && G.eux.euro) e.cred = 88; var cr = e.cred / 100 * .85; e.exp += ((1 - cr) * e.infl + cr * 5 - e.exp) * .11;
 var pi = e.exp * .985 + .8 * e.gap + cl(.2 * (e.depr - e.exp), -8, 22) + (e.brent - 78) * .045;
 e.infl = cl(e.infl + (pi - e.infl) * .115 + e.shock * .5, -1.5, 260); e.shock *= .5; e.core += (e.infl * 1.03 - e.core) * .18; e.food += (e.infl * 1.1 + pe('food') + gauss() * 3 - e.food) * .2; e.house += (e.infl * 1.12 + pe('house') + 2 + gauss() * 2 - e.house) * .09;
 var mi = e.infl / 1200; e.cpi *= 1 + mi; e.sinceW = e.sinceW || { min: e.infl * .5, pub: e.infl * .4, pen: e.infl * .4 }; ['min', 'pub', 'pen'].forEach(function (k) { e.rw[k] /= 1 + mi; e.sinceW[k] = (1 + e.sinceW[k] / 100) * (1 + mi) * 100 - 100; }); e.rw.min += (1 - e.rw.min) * .002; e.rw.pub += (1 - e.rw.pub) * .002; e.rw.pen += (1 - e.rw.pen) * .002;
 var mimp = e.net / Math.max(1, e.imp$ / 12), prs = cl(2.5 - e.res / (e.imp$ / 12), 0, 3) * 5, dp = (e.infl - 2.5) * .93 + (e.cds - 320) * .03 - cl(rreal - 2, -18, 14) * .9 + prs + gauss() * 4 - (gv.fxdef ? 14 : 0) - (G.pol.capcon - 15) * .08;
 var eur = G.eux && G.eux.euro; if (eur) dp = 0; else if (G.eux && G.eux.erm) dp = cl(dp, -12, 13); if (gv.fxdef && !eur) { var burn = 4 + Math.max(0, dp) * .12; burn = Math.min(burn, Math.max(0, e.res - 4)); e.res -= burn; e.net -= burn; if (e.res < 25) { gv.fxdef = 0; e.crisis = (e.crisis || 0) + 1.2; e.depr += 38; news('eco', ['Rezervler tükendi: Merkez Bankası kuru savunmayı bıraktı', 'Reserves exhausted: the Central Bank stopped defending the lira'], { g: -1, i: 3, stop: 1 }); } }
 e.depr = eur ? 0 : e.depr + (cl(dp, -14, 130) - e.depr) * .32; e.fx *= Math.pow(1 + e.depr / 100, 1 / 12); e.rex = e.fx / 21 / e.cpi * Math.pow(1.025, (G.day - DAY0) / 365);
 e.mkt = e.rate + 5 + e.cds / 130 + (e.exp > e.rate ? (e.exp - e.rate) * .22 : 0);
 e.un += (cl(9.6 + pe('un') - .45 * e.gap - (e.pot - 3.2) * .3 + cl((e.rw.min - 1.05) * 4, -.6, 3) + (e.pjun || 0) + (e.npun || 0), 3.5, 36) - e.un) * .13; e.yun = e.un * 1.85 + .4; e.lfp = cl(53.6 + (G.gm[GI.women] - 44) * .04 + (e.hum - 50) * .08, 48, 68);
 e.tour = cl(e.tour + (50 + pe('tour') + (G.ct.eu.rel - 40) * .12 + (e.prest - 48) * .2 - G.wars.length * 9 - (gv.terr || 0) * .18 + (e.pjt || 0) - e.tour) * .08, 5, 99);
 e.ca = -3.1 - .33 * (e.growth - 3.6) + cl((e.rex - 1) * 7, -4, 4) + pe('ca') - (e.brent - 78) * .045 + (e.tour - 50) * .05 + (e.ene - 28) * .03 + e.wd * .3 + (e.pjca || 0) + (e.trca || 0) + (e.npca || 0) - e.sanc * .03;
 var g$ = gdpusd(), exg = 22 + (e.trex || 0) * .4 + cl((e.rex - 1) * 5, -4, 5) + (e.pot - 3.3) * .4 + pe('ca') * .4; e.exp$ += (g$ * exg / 100 * (1 - e.sanc * .008) - e.exp$) * .06; e.imp$ += (e.exp$ + g$ * (-e.ca + 5) / 100 - e.imp$) * .09;
 var infl = 3.9 + (e.res < e.imp$ / 5 ? 1.2 : 0) + (e.conf - 46) * .07 + cl(rreal, -12, 10) * .13 - e.sanc * .1 - (G.pol.capcon > 40 ? 1.2 : 0); e.fdi += (g$ * cl(.9 + (q - 30) * .035 + (e.conf - 46) * .015 - e.sanc * .03 + (G.eu.mem ? 2 : 0), .1, 5) / 100 - e.fdi) * .08; if (!gv.fxdef) { var flow = g$ * (e.ca + infl) / 1200; if (flow > 0 && e.res > e.imp$ / 2) flow *= .12; e.res = Math.max(8, e.res + flow); e.net += flow; } e.ext += g$ * Math.max(0, -e.ca) / 100 / 12 * .5;
 // budget
 var bc = budCalc(); e.rev = bc.rev; e.intr = bc.intr; e.warc = bc.war; e.spend = bc.spend; e.bal = bc.bal; e.once = (e.once || 0) * .82; trsMonth(); e.ie = e.intr / Math.max(1, e.debt) * 100;
 e.rgdp *= 1 + e.growth / 1200; e.defl *= 1 + mi; e.gdpt = 192 * e.rgdp * e.defl; e.pop *= 1 + (.0055 - Math.max(0, ymd(G.day).y - 2023) * .00016) / 12;
 var ct = 105 + e.debt * 1.5 + Math.max(0, e.infl - 6) * 2.6 + Math.max(0, 48 - q) * 3.1 + Math.max(0, 3 - e.res / (e.imp$ / 12)) * 45 + Math.max(0, 60 - gv.stab) * 3 + e.sanc * 6 + Math.max(0, -e.net) * 1.2 + (e.crisis || 0) * 90 + (rreal < -10 ? 60 : 0) + G.wars.length * 50 + trsRisk(); ct = trsCds(ct); e.cds += (ct - e.cds) * .14 + gauss() * 9; e.cds = cl(e.cds, 45, 2600);
 e.conf += (cl(46 + pe('conf') + (e.growth - 3) * 1.6 - (e.cds - 400) * .025 - Math.max(0, e.infl - 30) * .12 + (gv.stab - 60) * .15 + (e.cred - 20) * .12, 5, 95) - e.conf) * .12; e.cons += (cl(50 + econScore() * 1.6, 5, 95) - e.cons) * .15; e.credit += (e.infl + e.gap * 3 - G.pol.macro * .2 + 10 - e.credit) * .15;
 var rs = cl(Math.round(10.4 - (e.cds - 90) / 62), 0, 14); if (rs !== e.rat && G.day - e.ratd > 150) { var up = rs > e.rat; e.rat += up ? 1 : -1; e.ratd = G.day; e.conf = cl(e.conf + (up ? 2.5 : -4), 5, 95); news('eco', [(up ? 'Kredi notu yükseltildi: ' : 'Kredi notu düşürüldü: ') + RAT[e.rat], (up ? 'Credit rating upgraded to ' : 'Credit rating cut to ') + RAT[e.rat]], { g: up ? 1 : -1, i: 2 }); }
 e.gini = cl(e.gini + (41.5 + pe('gini') - (e.rw.min - 1) * 6 + (e.un - 9.6) * .15 - e.gini) * .03, 24, 62); e.pov = cl(e.pov + (21.6 + (e.gini - 41.5) * .9 - (e.growth - 3) * .1 - (gdpusd() * 1000 / e.pop - 12000) * .0004 - e.pov) * .04, 2, 55);
 e.hum = cl(e.hum + (50 + pe('hum') * 4 + (gv.q.edu - 50) * .3 + (e.pjh || 0) - e.hum) * .008, 10, 95); e.tech = cl(e.tech + (34 + (gv.q.ind - 50) * .3 + (G.pol.techreg - 48) * .1 + (e.hum - 50) * .5 + (e.pjtech || 0) + (e.nptc || 0) - e.tech) * .01, 5, 95); e.infr = cl(e.infr + (58 + (gv.q.tra - 50) * .35 + (e.pji || 0) - e.infr) * .012 - .004, 10, 98); e.hea = cl(e.hea + (62 + (gv.q.hea - 50) * .4 + (G.pol.health - 66) * .1 + (e.pjhe || 0) - e.hea) * .02, 10, 98); e.agr = cl(e.agr + (48 + (gv.q.agr - 50) * .4 + (G.pol.agri - 38) * .22 + (e.pja || 0) - e.agr) * .02, 5, 98); e.quake = cl(e.quake + (G.pol.quake - 20) * .0035 + (gv.q.env - 50) * .002, 5, 98); e.ene = cl(e.ene + ((G.pol.renew - 48) * .02 + (e.pje || 0) * .05 + (e.npen || 0) + 28 - e.ene) * .01 + (G.pol.renew - 30) * .0012, 5, 95); e.grn = cl(e.grn + (42 + (G.pol.envreg - 33) * .3 + (G.pol.renew - 48) * .2 - (G.pol.coal - 62) * .2 - (G.pol.mining - 68) * .15 - e.grn) * .02, 3, 98); e.milr = cl(e.milr + (68 + (gv.bud.def / 1.5 - 1) * 30 + (G.pol.defind - 62) * .15 + (e.pjm || 0) + (e.npml || 0) - (gv.purge || 0) * .5 - G.wars.length * 4 - e.milr) * .03, 8, 98); e.prest += (cl(48 + (G.reg[9] - 32) * .15 + (gdpusd() / 1000 - 1) * 6 + (e.milr - 68) * .1 - e.sanc * .5 + (e.nppr || 0), 5, 95) - e.prest) * .015; gv.purge = (gv.purge || 0) * .97;
 e.ind = cl(e.ind * (1 + (e.growth * 1.15 + gauss()) / 1200), 40, 900); e.prod *= 1 + (e.pot - 1) / 1200; e.bist *= 1 + (e.infl + e.growth * 2 - (e.mkt - 25) * .4 + (e.conf - 46) * .5 + gauss() * 40) / 1200;
 // policy rate
 var ty = Math.max(2, e.exp + 3 + .45 * (e.exp - 5)), ind = cl(G.pol.cbind / 100 + (gv.ap.tcmb.c - gv.ap.tcmb.l) / 400, .03, 1), wish = eur ? 3.2 : e.wish != null ? e.wish : (isHead() ? ty * .8 : (e.cds > 420 || e.infl > 32 ? ty * .92 : ty * .78)), tgt = eur ? 3.2 : cl(ind * ty + (1 - ind) * wish, 1, 180), st = cl(tgt - e.rate, -Math.max(2.5, e.rate * .09), Math.max(5, e.rate * .3)); if (Math.abs(st) >= .4) { st = Math.round(st * 2) / 2; e.rate = Math.max(1, e.rate + st); if (Math.abs(st) >= 1) news('eco', ['TCMB politika faizini ' + pc2(e.rate, 0) + (st > 0 ? '\'e yükseltti' : '\'e indirdi'), 'Central Bank ' + (st > 0 ? 'raised' : 'cut') + ' the policy rate to ' + pc2(e.rate, 1)], { i: Math.abs(st) > 4 ? 2 : 1, g: 0 }); }
 // crisis triggers
 if (!e.crisis && !eur && (e.depr > 85 && chance(.2) || chance(cl((2 - e.res / (e.imp$ / 12)) * .28, 0, .45)))) { e.crisis = 1.6; if (e.res < e.imp$ / 6) { e.depr += 28; e.shock += 3; e.cds += 200; news('eco', ['Rezervler ithalatın iki ayını karşılamıyor: lira hızla düşüyor', 'Reserves cover less than two months of imports: the lira plunges'], { i: 4, g: -1 }); } ask('crisis', {}); }
}
function pc2(v, en) { return en ? v.toFixed(1) + '%' : '%' + v.toFixed(1).replace('.', ','); }
var HK = { infl: 'infl', rate: 'rate', fx: 'fx', un: 'un', growth: 'growth', debt: 'debt', cds: 'cds', res: 'res', ca: 'ca', bal: 'bal', conf: 'conf', gini: 'gini', pov: 'pov', prest: 'prest', net: 'net' };
function monthHist() { var H = G.H; H.m.push(G.day); function a(k, v) { (H[k] = H[k] || []).push(Math.round(v * 100) / 100); } for (var k in HK) a(k, G.eco[HK[k]]); a('gdp', gdpusd()); a('gdppc', gdpusd() * 1000 / G.eco.pop); a('app', approve()); a('dem', demScore()); a('mepop', G.me.pop); a('leg', G.gov.leg); a('stab', G.gov.stab); G.pl.forEach(function (id) { var x = H['v_' + id] = H['v_' + id] || []; while (x.length < H.m.length - 1) x.push(null); x.push(Math.round(NAT[id] * 1000) / 10); }); if (H.m.length > 720) for (k in H) H[k].splice(1, 1); }

/* ---------- regime ---------- */
function demScore() { var w = [2, 1.5, 1.4, 1.3, 1, 1.1, 1, .8, 1.3, 1.5, .8, .5, .6, 0], a = 0, b = 0; G.reg.forEach(function (v, i) { a += v * w[i]; b += w[i]; }); return a / b; }
var RT = [['Liberal demokrasi', 'Liberal democracy'], ['Seçimli demokrasi', 'Electoral democracy'], ['Kusurlu demokrasi', 'Flawed democracy'], ['Melez rejim', 'Hybrid regime'], ['Rekabetçi otoriter rejim', 'Competitive authoritarian regime'], ['Konsolide otoriter rejim', 'Consolidated authoritarian regime'], ['Kişisel diktatörlük', 'Personalist dictatorship'], ['Askerî yönetim', 'Military-led regime']];
function regime() { if (G.gov.junta) return 7; var d = demScore(), e = G.reg[0]; if (e < 12) return G.pol.decree > 80 ? 6 : 5; if (e < 26 || d < 20) return 5; if (d < 36) return 4; if (d < 45) return 3; if (d < 57) return 2; if (d < 70) return 1; return 0; }
function regMonth() { G.reg = G.reg.map(function (v, i) { var tg = REFBASE[i]; POL.forEach(function (p) { if (p.r && p.r[REG[i][0]]) tg += p.r[REG[i][0]] * px(p.id); }); if (G.gov.ohal > 0 && i !== 10 && i !== 13) tg -= 13; if (REG[i][0] === 'jud') tg -= (G.gov.ap.yar.l - 74) * .15; if (REG[i][0] === 'ins') tg -= (G.gov.ap.bur.l - 74) * .2; if (REG[i][0] === 'cor') tg -= (G.gov.scand - 34) * .3; if (REG[i][0] === 'cap') { var c = 0; for (var k in G.gov.ap) c += G.gov.ap[k].c; tg += (c / APP.length - 58) * .5 + (G.gov.q.tre - 50) * .1; } if (G.noel) { if (i === 0) tg = 0; if (i === 8) tg -= 25; } return v + (cl(tg, 0, 100) - v) * .09; }); }
function regNote() { var r = regime(); if (G.rt == null) G.rt = r; if (r !== G.rt && G.day - (G.rtd || 0) > 180) { news('gov', ['Uluslararası endekslerde Türkiye\'nin yeri değişti: ' + RT[r][0], 'International indices now classify Türkiye as: ' + RT[r][1]], { i: 3, g: r < G.rt ? 1 : -1 }); G.rt = r; G.rtd = G.day; } }
