'use strict';
/* Relations between the player's party and the others, mergers, and factions that walk out. */
function relOf(p) { return Math.round(50 + trust(p) / 2); } // 0 to 100, 50 is neutral
function closeOf(p) { return Math.round(cl(1 - dist(G.P[p].pos, G.P[G.me.party].pos), 0, 1) * 100); }
/* voting the same way builds trust slowly, voting against each other wears it down */
function warm(p, v) { trustAdd(p, Math.max(1, v * (1 - Math.max(0, trust(p)) / 110))); } // the first steps are the easiest
function relVote(b) {
 var m = G.me.party; if (!amLead() || !(seatsNow()[m] > 0) || !b.line[m]) return;
 G.pl.forEach(function (p) { if (p === 'oth' || p === m || !b.line[p]) return; var u = trust(p); G.tru[p] = cl(u + (b.line[p] === b.line[m] ? 1.6 * (1 - Math.max(0, u) / 60) : -.8), -100, 100); });
}
/* Attacking or backing the government is noticed by every party. Points of relations out of 100; w is the weight of the act.
   A partner who attacks its own government hurts the coalition far more than an opponent does. */
function critMap(w, back) {
 var o = {}, m = G.me.party, inn = isRule(); if (!amLead() || isHead()) return o;
 G.pl.forEach(function (p) { if (p === 'oth' || p === m) return; var v = p === G.gov.party ? (inn ? -5 : -2) : isGovP(p) ? (inn ? -2 : -1) : back ? (inn ? -.5 : 0) : 1; if (back) v = isGovP(p) ? -v * (inn ? .6 : .75) : v; if (v) o[p] = v * w; }); return o;
}
function crit(w, back) { var o = critMap(w, back); for (var p in o) trustAdd(p, o[p] * 2); }
function critTx(d, w, back) { // adds the effect on the leading governing party to an option's description
 var v = critMap(w, back)[G.gov.party]; if (!v) return d; var s = (v > 0 ? '+' : '−') + Math.round(Math.abs(v) * 10) / 10, n = G.P[G.gov.party].n; return [(d[0] ? d[0] + ' · ' : '') + n + ' ile ilişki ' + s.replace('.', ','), (d[1] ? d[1] + ' · ' : '') + 'Relations with ' + n + ' ' + s];
}
/* why a merger is out of reach, or null */
function mgNo(p) {
 if (!amLead()) return ['Genel başkan olmalısınız', 'You must lead your party']; if (G.camp) return ['Seçim döneminde olmaz', 'Not during a campaign']; if (isHead()) return ['Ülkeyi yönetirken olmaz', 'Not while governing'];
 if (p === G.gov.party) return ['İktidar partisi', 'Governing party']; if (closeOf(p) < 60) return ['Fikirler çok uzak', 'Views too far apart']; if (relOf(p) < 70) return ['İlişki en az 70 olmalı', 'Relations must reach 70']; return null;
}
/* chance that party p agrees to one common party */
function mgCh(p) {
 var m = G.me.party, r = NAT[p] / Math.max(1e-6, NAT[m]), v = (relOf(p) - 76) * .06 + (closeOf(p) - 72) * .05 + (G.me.at.neg - 50) * .015 + (NAT[p] * 100 < G.pol.threshold ? .5 : -.4) + (G.me.rep.rel - 50) * .012 - (r > .5 && r < 2 ? .8 : 0) - (isGovP(p) !== isGovP(m) ? .5 : 0);
 return cl(1 / (1 + Math.exp(-v)), .02, .93);
}
/* share of voters who follow into the common party */
function mgKeep(p) { return cl(.95 - dist(G.P[p].pos, G.P[G.me.party].pos) * .8, .55, .88); }
function mgSel(big) { return function () { var m = G.me.party; if (!m) return []; return big3().filter(function (p) { return p !== m && !mgNo(p) && (NAT[p] > NAT[m]) === big; }).map(function (p) { return [p, G.P[p].n + ' (' + pct(mgCh(p) * 100, 0) + ')']; }); }; }
function mgNeed(big) { return function () { return N.lead() || (G.camp ? ['Seçim döneminde olmaz', 'Not during a campaign'] : isHead() ? ['Ülkeyi yönetirken olmaz', 'Not while governing'] : mgSel(big)().length ? null : ['İlişkisi en az 70, fikir yakınlığı en az 60 olan ' + (big ? 'sizden büyük' : 'sizden küçük') + ' parti yok', 'No ' + (big ? 'larger' : 'smaller') + ' party with relations of 70 and closeness of 60']); }; }
function mgRefuse(p) { trustAdd(p, -8); return [pname(p) + ' birleşmeyi reddetti', pname(p) + ' declined to merge']; }
function mgDo(p) { merge(p, G.me.party, mgKeep(p)); rep('lea', 4); }
Q('rel', 'jstat', ['Ortak açıklama yap', 'Issue a joint statement'], ['İlişkiyi güçlendirir. Fikirleriniz uzaksa kendi seçmeniniz tepki gösterir.', 'Strengthens relations. If your views are far apart, your own voters object.'], { t: 1, inf: 3, cd: 3, need: function () { return N.lead(); }, sel: ptOpt(), go: function (x, y, k) { var c = closeOf(x); warm(x, 9 * k); return { party: c >= 55 ? 1 : -1.5, cred: c >= 45 ? .5 : -1.5, msg: [pname(x) + ' ile ilişki: ' + relOf(x), 'Relations with ' + pname(x) + ': ' + relOf(x)] }; } });
Q('rel', 'mgin', ['Bir partiyi partinize katılmaya çağırın', 'Invite a party to merge into yours'], ['Oylarının bir kısmı ve bazı vekilleri yolda kaybolur. Gelenler partinizde ayrı bir hizip olur.', 'Some of their votes and MPs are lost. The newcomers form a faction in your party.'], { t: 3, inf: 12, cd: 10, need: mgNeed(false), sel: mgSel(false), go: function (x) { if (!chance(mgCh(x))) return mgRefuse(x); var n = pname(x); mgDo(x); return { rec: 3, msg: [n + ' partinize katıldı', n + ' joined your party'] }; } });
Q('rel', 'mgout', ['Partinizle daha büyük bir partiye katılın', 'Merge your party into a larger one'], ['Partiniz kapanır, genel başkanlığınız biter. Yeni partide genel başkan yardımcısı olursunuz.', 'Your party closes and your leadership ends. You become a deputy leader in the new party.'], { t: 4, inf: 10, cd: 20, confirm: 1, need: mgNeed(true), sel: mgSel(true), go: function (x) {
 if (!chance(mgCh(x))) return mgRefuse(x); var n = pname(x), P = G.P[x], m = G.me; merge(m.party, x, mgKeep(x)); dropP(P.gby[0]); P.gby[0] = 'me'; setRole('gby'); m.std = 64; m.del = 26; m.mem = 40; m.crun = 0; m.fdeal = {}; P.fac.forEach(function (f, i) { if (f.h === 'me') m.fdeal[i] = 1; });
 return { rec: 4, msg: [n + ' çatısı altındasınız', 'You are now part of ' + n] }; } });
/* small, friendly parties may come to you */
A('mgoff', function (c) { return [pname(c.p) + ' birleşme öneriyor', pname(c.p) + ' proposes a merger']; }, function (c) { return ['Oyları ' + pc2(NAT[c.p] * 100, 0) + ', ilişkiniz ' + relOf(c.p) + '/100, fikir yakınlığınız ' + closeOf(c.p) + '/100. Gelenler partinizde ayrı bir hizip olur.', 'They poll ' + pc2(NAT[c.p] * 100, 1) + '; relations ' + relOf(c.p) + '/100, closeness ' + closeOf(c.p) + '/100. The newcomers would form a faction in your party.']; }, function (c) { return [
 { l: ['Kabul et', 'Accept'], d: ['Oylarının çoğu ve vekilleri size geçer', 'Most of their votes and MPs come to you'], go: function () { var n = pname(c.p); mgDo(c.p); G.lastR = [n + ' partinize katıldı', n + ' joined your party']; } },
 { l: ['Önce ittifak yapalım', 'Let us start with an alliance'], d: ['İlişki güçlenir, iki parti de kalır', 'Relations improve and both parties remain'], go: function () { trustAdd(c.p, 8); if (!(alOf(c.p) && alOf(c.p) === alOf(G.me.party))) joinAl(c.p, G.me.party); } },
 { l: ['Reddet', 'Decline'], d: ['İlişki biraz bozulur', 'Relations suffer a little'], go: function () { trustAdd(c.p, -8); } }]; });
OPT.mgoff = 5; EVV.mgoff = function (c) { return amLead() && !G.camp && !isHead() && G.P[c.p] && G.P[c.p].alive && c.p !== G.me.party; };
/* a neglected faction warns first, then leaves */
function facOf(c) { var P = G.P[G.me.party]; return P && P.fac.filter(function (f) { return f.h === c.h; })[0]; }
A('facw', function (c) { var f = facOf(c) || { n: ['Hizip', 'Faction'] }; return [f.n[0] + ': kopma noktasında', f.n[1] + ': close to leaving']; }, function (c) { var f = facOf(c); return [pn(c.h) + ' sizinle görüştü: "Bizi dinlemiyorsunuz." Memnuniyetleri ' + Math.round(f.md) + '/100, parti içindeki ağırlıkları %' + f.w + '. Birkaç ay içinde düzelmezse yeni parti kurabilirler.', pn(c.h) + ' came to see you: "You are not listening to us." Satisfaction ' + Math.round(f.md) + '/100, ' + f.w + '% of the party. If nothing improves within months they may found their own party.']; }, function (c) { return [
 { l: ['Yönetimde yer ver', 'Give them a seat in the leadership'], d: ['Memnuniyet çok artar, otoriteniz biraz düşer', 'Much happier, slightly weaker authority'], go: function () { var f = facOf(c), P = G.P[G.me.party]; if (P.gby.indexOf(c.h) < 0) { var o = P.gby[P.gby.length - 1]; if (o && o !== 'me') { if (G.ppl[o]) G.ppl[o].r = G.ppl[o].mp ? 'mp' : 'fac'; P.gby[P.gby.length - 1] = c.h; } else P.gby.push(c.h); } f.md = cl(f.md + 26, 0, 95); f.ang = 0; P.auth = cl(P.auth - 4, 0, 98); } },
 { l: ['Dinle ve orta yol bul', 'Listen and find a middle way'], d: ['Müzakere becerinize bağlı, 4 nüfuz', 'Depends on your negotiation skill, 4 influence'], go: function () { var f = facOf(c); f.md = cl(f.md + 8 + 9 * sk('neg', 'lea'), 0, 95); f.ang = 0; G.me.inf = Math.max(0, G.me.inf - 4); } },
 { l: ['Restleş: kapı açık', 'Call their bluff: the door is open'], d: ['Otorite artar, kopma riski yükselir', 'More authority, higher risk of a split'], go: function () { var f = facOf(c), P = G.P[G.me.party]; P.auth = cl(P.auth + 6, 0, 98); f.md = cl(f.md - 8, 0, 95); f.ang = 4; } }]; });
OPT.facw = 5; EVV.facw = function (c) { return amLead() && !!facOf(c) && !!G.ppl[c.h]; };
function facSplit(P, i) { var n = P.fac[i].n, id = split(P.id, i); if (!id) return null; trustAdd(id, -35); rep('lea', -7, ['Partisi bölündü: ' + n[0], 'Party split: ' + n[1]]); G.stop = ['Partiniz bölündü', 'Your party has split']; return id; }
function relMonth() {
 G.pl.forEach(function (p) { if (G.tru && G.tru[p]) G.tru[p] *= .988; if (G.P[p].mgb) G.P[p].mgb *= .985; });
 coalMonth(); if (!amLead()) return; var m = G.me.party, P = G.P[m];
 // a party that outgrows its founders develops a second wing
 if (P.fac.length === 1 && NAT[m] > .06 && chance(.12)) { var h = mkP(m, pick(ILS), 'fac', { a: 40, z: 60, pop: 26, c: 8 }); P.fac[0].w = 76; P.fac.push({ n: ['Değişim isteyenler', 'Reformers'], off: { gov: -20 }, w: 24, md: 50, h: h }); G.ppl[h].f = 1; G.mps.forEach(function (i) { var q = G.ppl[i]; if (q && q.p === m && !q.f && chance(.24)) q.f = 1; }); news('pty', [P.n + ' büyüdükçe içinde yeni bir kanat oluştu: ' + pn(h) + ' öncülüğünde Değişim isteyenler', 'As ' + P.n + ' grows a new wing forms: the Reformers, led by ' + pn(h)], { i: 3 }); }
 if (NAT[m] > .01) for (var i = 1; i < P.fac.length; i++) {
  var f = P.fac[i]; if (f.w < 6 || !f.h || f.h === 'me' || !G.ppl[f.h] || G.ppl[f.h].p !== m) continue;
  if (f.md >= 30) { f.ang = Math.max(0, (f.ang || 0) - 1); continue; }
  f.ang = (f.ang || 0) + 1; if (f.ang === 2 && !G.q.some(function (q) { return q.k === 'facw'; })) ask('facw', { h: f.h }); else if (f.ang > 4 && chance(.3)) { facSplit(P, i); return; }
 }
 if (!G.camp && !isHead() && G.day - (G.mgo || 0) > 240 && G.cal.gen - G.day > 90 && chance(.14)) { var L = big3().filter(function (p) { return p !== m && !mgNo(p) && NAT[p] < .04 && NAT[p] < NAT[m] * .6 && chance(mgCh(p)); }); if (L.length) { G.mgo = G.day; ask('mgoff', { p: pick(L) }); } }
}
/* ---------- leaving, or being put out of, a governing coalition ---------- */
function inCoal() { return amLead() && isRule() && !isHead() && G.gov.party !== G.me.party; } // the player leads a junior partner
function coalMath() { var all = seatOf(), me = seatsNow()[G.me.party] || 0; return { all: all, left: all - me, lose: all >= 301 && all - me < 301 }; }
function coalExit(kicked) {
 var g = G.gov, m = G.me.party, gp = g.party, q = coalMath(), par = G.pol.system === 2, ap = approve(), n = 0, had = alOf(m) && alOf(m) === alOf(gp);
 if (had) leaveAl(m, 1); g.ally = g.ally.filter(function (p) { return p !== m; });
 MIN.forEach(function (x) { var c = g.cab[x[0]], w = G.ppl[c]; if (w && w.p === m) { w.r = w.mp ? 'mp' : 'fac'; g.cab[x[0]] = mkP(gp, pick(ILS), 'min', { a: 42, z: 64, pop: 22, c: 7 }); n++; } });
 if (G.ppl[g.vp] && G.ppl[g.vp].p === m) { G.ppl[g.vp].r = 'fac'; g.vp = mkP(gp, 6, 'vp', { a: 50, z: 66, pop: 24, c: 8 }); }
 G.cow = 0; G.coex = G.day; trustAdd(gp, kicked ? -10 : -30); G.pl.forEach(function (p) { if (p !== 'oth' && p !== m && !isGovP(p)) trustAdd(p, 6); });
 g.stab = cl(g.stab - (q.lose ? 14 : 5), 0, 100); fx({ conf: q.lose ? -4 : -1, party: ap < 42 ? 4 : ap > 52 ? -4 : 0, cred: kicked ? 0 : -2, rec: 2 });
 news('gov', kicked ? [pname(gp) + ', ' + pname(m) + ' ile ortaklığı bitirdi', pname(gp) + ' ends its partnership with ' + pname(m)] : [pname(m) + ' hükûmetten çekildi', pname(m) + ' leaves the government'], { i: 4, g: -1 });
 if (q.lose) news('gov', ['İktidar bloku çoğunluğu kaybetti: ' + q.left + ' sandalye', 'The governing bloc loses its majority: ' + q.left + ' seats'], { i: 4, g: -1 });
 if (q.lose && par && !G.noparl) sched(1, 'conf', {}); G.stop = [pname(m) + ' artık muhalefette', pname(m) + ' is now in opposition'];
 return ['Muhalefettesiniz' + (n ? ', ' + n + ' bakanlık bırakıldı' : '') + '. İktidar bloku: ' + q.left + ' sandalye', 'You are in opposition' + (n ? ', giving up ' + n + ' ministries' : '') + '. Governing bloc: ' + q.left + ' seats'];
}
function coalNote() { var q = coalMath(), par = G.pol.system === 2; return !q.lose ? ['Siz çekilirseniz iktidar bloku ' + q.all + ' sandalyeden ' + q.left + ' sandalyeye iner' + (q.left >= 301 ? ', çoğunluğu korur.' : '; çoğunluğu zaten yok.'), 'If you leave, the governing bloc drops from ' + q.all + ' to ' + q.left + ' seats' + (q.left >= 301 ? ' and keeps its majority.' : '; it has no majority as it is.')] : par ? ['Siz çekilirseniz iktidar bloku ' + q.all + ' sandalyeden ' + q.left + ' sandalyeye iner, çoğunluğu kaybeder ve güvenoyuna gider. Alamazsa hükûmet düşer.', 'If you leave, the bloc drops from ' + q.all + ' to ' + q.left + ' seats, loses its majority and faces a confidence vote. If it fails, the government falls.'] : ['Siz çekilirseniz iktidar bloku ' + q.all + ' sandalyeden ' + q.left + ' sandalyeye iner ve Meclis çoğunluğunu kaybeder. Cumhurbaşkanı görevde kalır ama kanun çıkarmakta zorlanır.', 'If you leave, the bloc drops from ' + q.all + ' to ' + q.left + ' seats and loses its majority. The President stays in office but struggles to pass laws.']; }
Q('rel', 'coex', ['Koalisyondan çekil', 'Leave the coalition'], ['Muhalefete geçersiniz ve bakanlıklarınızı bırakırsınız. Bir sonraki hükûmete kadar dönemezsiniz.', 'You move into opposition and give up your ministries. No way back until the next government.'], { t: 1, inf: 5, confirm: 1, need: function () { return N.lead() || (inCoal() ? null : ['Bir hükûmetin küçük ortağı değilsiniz', 'You are not a junior partner in a government']); }, go: function () { return coalExit(0); } });
/* the senior partner loses patience: a warning first, the door later */
A('coalw', function () { return [pname(G.gov.party) + ' ortaklığı sorguluyor', pname(G.gov.party) + ' questions the partnership']; }, function () { return ['İlişkiniz ' + relOf(G.gov.party) + '/100. "Böyle ortaklık olmaz" diyorlar. Birkaç ay içinde düzelmezse koalisyonu bitirebilirler. ' + coalNote()[0], 'Relations stand at ' + relOf(G.gov.party) + '/100. "This is no way to be partners," they say. If nothing improves within months they may end it. ' + coalNote()[1]]; }, function () { var gp = G.gov.party; return [
 { l: ['Geri adım at', 'Step back'], d: [pname(gp) + ' ile ilişki +12 · Popülerlik −0,8', 'Relations with ' + pname(gp) + ' +12 · Popularity −0.8'], go: function () { trustAdd(gp, 24); fx({ pop: -.8, cred: -1 }); } },
 { l: ['Şartlarınızı masaya koy', 'Put your terms on the table'], d: ['Müzakere becerinize bağlı: ya düzelir ya gerilir', 'Depends on your negotiation skill: it mends or it strains'], go: function () { if (chance(cl(.3 + G.me.at.neg / 160, .2, .9))) { trustAdd(gp, 20); fx({ rec: 1, party: 1 }); G.lastR = ['Ortaklık yenilendi', 'The partnership is renewed']; } else { trustAdd(gp, -8); G.lastR = ['Görüşme gergin bitti', 'The talks ended badly']; } } },
 { l: ['Restleş', 'Stand your ground'], d: ['Popülerlik +1 · Koalisyon bitebilir', 'Popularity +1 · The coalition may end'], go: function () { fx({ pop: 1 }); trustAdd(gp, -8); } },
 { l: ['Koalisyondan çekil', 'Leave the coalition'], d: ['Muhalefete geçersiniz', 'You move into opposition'], go: function () { G.lastR = coalExit(0); } }]; });
OPT.coalw = 4; EVV.coalw = function () { return inCoal(); };
function coalMonth() {
 if (!inCoal()) { G.cow = 0; return; } var r = relOf(G.gov.party); if (r >= 25) { if (r >= 32) G.cow = 0; return; } if (G.camp && G.camp.type === 'gen') return;
 if (!G.cow) { G.cow = G.day; ask('coalw', {}); return; }
 if (G.day - G.cow > 75 && !G.q.some(function (q) { return q.k === 'coalw'; }) && chance(coalMath().lose ? .22 : .5)) coalExit(1); // they hesitate when they need your seats
}
/* parliamentary system: nobody can put the player's party into a government unasked */
A('cinv', function (c) { return [pname(c.ps[0]) + ' sizi hükûmete davet ediyor', pname(c.ps[0]) + ' invites you into government']; }, function (c) { return ['Önerilen koalisyon: ' + c.ps.map(pname).join(' + ') + ', ' + c.s + ' sandalye. Reddederseniz başka ortaklık aranır; bulunamazsa seçime gidilir.', 'Proposed coalition: ' + c.ps.map(pname).join(' + ') + ', ' + c.s + ' seats. If you refuse they look elsewhere; failing that, there will be an election.']; }, function (c) { return [
 { l: ['Kabul et', 'Accept'], d: ['Hükûmete girersiniz', 'You join the government'], go: function () { var ps = c.ps; if (ps[0] === G.me.party) setPM(ps, 'me'); else setPM(ps, G.P[ps[0]].lead); } },
 { l: ['Reddet, muhalefette kal', 'Refuse and stay in opposition'], d: ['', ''], go: function () { coalPick(without([G.me.party].concat(c.ex || []))[0]); } }]; });
