'use strict';
/* The Treasury: cash in the account, lira and dollar debt, lenders who can say no, and taxes that pay less when pushed too far.
   G.tre: cash (bn TL), f (dollar share of debt), il / ix (average interest on lira / dollar debt), auto, mix (dollar share of new loans), late (months of late payments) */
function trsInit() {
 var e = G.eco, f = .6, ix = Math.min(e.ie, 6.5), il = cl((e.ie - f * ix) / (1 - f), 3, 60);
 G.tre = { cash: e.spend / 12 * 1.5 / 100 * e.gdpt, f: f, il: il, ix: ix, auto: 1, mix: .25, late: 0, lock: 0, imf: 0, ask: 0, a: 1, due: 0, got: 0 };
}
function trs() { if (!G.tre) trsInit(); return G.tre; }
function tlp(p) { return p / 100 * G.eco.gdpt; }        // % of GDP to bn TL
function ptl(v) { return v / G.eco.gdpt * 100; }        // bn TL to % of GDP
function bn(v) { return num(v, Math.abs(v) < 10 ? 1 : 0) + T(' mr TL', ' bn TL'); }
function trsMonths() { return trs().cash / Math.max(1, tlp(G.eco.spend) / 12); }
/* one-off income (+) or cost (−), in % of GDP */
function trsPay(p) { trs().cash += tlp(p); }

/* ---------- taxes ---------- */
var TXB = { inctax: 3.6, corptax: 2.6, vat: 5.5, otv: 2.9, customs: .9, wealth: 0, audit: 0 }, TXO = 4.8; // share of GDP each brought in, June 2023
var TXP = { inctax: .33, corptax: .5, vat: .42, otv: .32, customs: .42, wealth: .67, audit: 9 };             // how far a rate can rise before it earns less
function txGain(id, to) { // change in revenue against June 2023, % of GDP
 var p = POL[PI[id]], f = -(p.f || 0), x = (to == null ? pdx(id) : (to - p.lo) / (p.hi - p.lo) - P0X[PI[id]]), pk = TXP[id] * (.8 + G.pol.audit / 225); return f * (x > 0 ? x - x * x / (2 * pk) : x);
}
function txPeak(id) { var p = POL[PI[id]]; return Math.min(p.hi, p.lo + (P0X[PI[id]] + TXP[id] * (.8 + G.pol.audit / 225)) * (p.hi - p.lo)); }
/* the whole budget as current decisions make it, % of GDP a year */
function budCalc() {
 var e = G.eco, gv = G.gov, r = { tx: {}, tax: 0, sup: 0, mb: 0, pj: 0 };
 POL.forEach(function (p) { if (!p.f) return; if (p.cat === 'tax') { var g = txGain(p.id); r.tax += g; r.tx[p.id] = Math.max(0, (TXB[p.id] || 0) + g); } else r.sup += p.f * pdx(p.id); }); MIN.forEach(function (m) { r.mb += gv.bud[m[0]]; });
 G.pr.forEach(function (p) { if (p.st === 1) r.pj += p.cost / p.mo * 12 * (p.ppp ? .25 : 1); }); r.pj = (r.pj + (e.mntc || 0)) / gdpusd() * 100; r.np = npBill(); r.war = 0; G.wars.forEach(function (w) { r.war += w.cost; });
 r.rev = 20.3 + r.tax + cl((e.growth - 3.6) * .12, -1.2, 1) + (G.reg[12] - 33) * .03 + (e.rex > 1.1 ? .2 : 0) + (27 - e.infm) * .07 - (e.trf || 0) + (G.eu.mem ? G.eux.net || 0 : 0);
 r.wage = (e.rw.pub - 1) * 6.5 + (e.rw.pen - 1) * 5.5; r.intr = trsIntr(); r.spend = r.mb + 5 + r.sup + r.intr + r.wage + r.pj + r.np + r.war + (gv.scand - 34) * .012 + (e.once || 0); r.bal = r.rev - r.spend; return r;
}
function trsIntr() { var t0 = trs(), D = G.eco.debt; return D * ((1 - t0.f) * t0.il + t0.f * t0.ix) / 100; }

/* ---------- borrowing ---------- */
function rateL() { return cl(G.eco.mkt * .5 + 1.5 + Math.max(0, Math.min(G.eco.cds, trs().imf > G.day ? 700 : 9999) - 600) / 70, 3, 140); }
function rateX() { return cl(3 + Math.min(G.eco.cds, trs().imf > G.day ? 450 : 9999) / 150, 3, 25); }
function trust01() { // appetite of lenders, 0 to 1
 var t0 = trs(); if (t0.lock > G.day) return .08; return cl((1450 - G.eco.cds) / 750, t0.imf > G.day ? .75 : 0, 1);
}
function trsDue() { var t0 = trs(), D = G.eco.debt; if (t0.lock > G.day) return 0; return D * (1 - t0.f) / 30 + D * t0.f / 72; } // falls due each month
function trsCap() { return trust01() * (trsDue() * 1.2 + 2.2); }                                      // most that can be raised in a month
function trsAdd(p, fx) { // take a loan of p % of GDP, or pay back when negative
 var e = G.eco, t0 = trs(), x = e.debt * t0.f, l = e.debt - x, u = p * gdpusd() / 100;
 if (fx) { if (p > 0) t0.ix = (t0.ix * x + rateX() * p) / Math.max(.01, x + p); x = Math.max(0, x + p); e.res = Math.max(4, e.res + u); e.net += u; } else { if (p > 0) t0.il = (t0.il * l + rateL() * p) / Math.max(.01, l + p); l = Math.max(0, l + p); }
 e.debt = cl(x + l, 1, 400); t0.f = x / Math.max(.01, x + l); t0.cash += tlp(p);
}
/* extra risk that lenders see in the state's finances */
function trsRisk() { var e = G.eco; return Math.max(0, e.debt - 65) * 4.5 + Math.max(0, -e.bal - 4) * 26 + Math.max(0, e.intr / Math.max(8, e.rev) * 100 - 20) * 7 + Math.min(5, trs().late) * 60 + (trs().lock > G.day ? 250 : 0) - (trs().imf > G.day ? 420 : 0); }
function trsMonth() {
 var e = G.eco, t0 = trs(), ng = e.growth + e.infl, x = e.debt * t0.f, l = e.debt - x;
 l *= 1 - ng / 1200; x *= 1 + cl((e.depr - ng) * .35, -20, 45) / 1200; e.debt = cl(x + l, 1, 400); t0.f = x / Math.max(.01, x + l); // inflation shrinks lira debt, a falling lira swells dollar debt
 t0.cash += tlp(e.bal) / 12; var due = t0.due = trsDue(), auto = t0.auto || !isHead(), tg = e.spend / 12 * 1.5, have = ptl(t0.cash), cap = trsCap(), mix = isHead() ? t0.mix : .25, nx = Math.min(e.debt * t0.f / 72, Math.max(0, e.res - 12) / gdpusd() * 100 * .5); if (!due) nx = 0; var nl = due - nx;
 var need = Math.max(0, auto ? due + Math.max(0, tg - have) : due), got = t0.got = Math.min(need, cap); t0.a = need > 0 ? got / need : 1;
 var ou = x * t0.ix / 1200 * gdpusd() / 100; e.res = Math.max(4, e.res - ou); e.net -= ou; // dollar interest leaves the country
 trsAdd(-nl, 0); trsAdd(-nx, 1); if (got > 0) { trsAdd(got * (1 - mix), 0); trsAdd(got * mix, 1); }
 have = ptl(t0.cash); if (auto && have > tg * 1.5) trsAdd(-Math.min(have - tg * 1.2, e.debt * (1 - t0.f) * .5), 0);
 if (t0.cash < 0) { // the account is empty: bills are paid late and pile up as debt
  var s = -ptl(t0.cash); e.debt = cl(e.debt + s, 1, 400); t0.f = t0.f * (1 - s / e.debt); t0.cash = 0; t0.late++; fx({ conf: -2, g: { public: -3, pension: -3, biz: -1.5 } }); if (t0.late === 1 || t0.late % 6 === 0) news('eco', ['Hazine\'de para kalmadı: maaş ve ödemeler gecikiyor', 'The Treasury has run out of cash: salaries and bills are paid late'], { i: 3, g: -1 });
 } else t0.late = Math.max(0, t0.late - 1);
 if ((t0.late || trsMonths() < .5 && t0.a < .98) && G.day - t0.ask > 100) { t0.ask = G.day; if (isHead()) ask('cash', {}); else trsAI(); }
}
/* ---------- when the money runs out ---------- */
function trsCut() { for (var k in G.gov.bud) G.gov.bud[k] *= .88; return { conf: 6, cds: -140, sh: -3, g: { public: -5, pension: -2 } }; }
function trsTax() { setPol('vat', G.pol.vat + 3, ['Acil vergi paketi', 'Emergency tax package']); setPol('otv', G.pol.otv + 10, ['Acil vergi paketi', 'Emergency tax package']); trsPay(.6); return { sh: -3, conf: 4, cds: -110 }; }
function trsImf() { var t0 = trs(); t0.imf = G.day + 730; t0.ask = G.day; trsAdd(Math.min(6, 35 / gdpusd() * 100), 1); setPol('cbind', Math.max(60, G.pol.cbind), ['IMF programı', 'IMF programme']); for (var k in G.gov.bud) G.gov.bud[k] *= .95; return { conf: 9, cds: -450, c: { imf: 15, us: 3 }, s: { isl: -6, left: -6, ncon: -4, rel: -3, lib: 4 }, sh: -1.5 }; }
function trsPrint() { var p = G.eco.spend / 12 * 2; trsPay(p); G.eco.cred = cl(G.eco.cred - 14, 2, 98); G.eco.depr += 14; G.eco.exp += p * 1.2; return { infl: p * 2.6, conf: -8, cds: 90 }; }
function trsDefault() { var e = G.eco, t0 = trs(), x = e.debt * t0.f * .55, l = e.debt * (1 - t0.f) * .75; e.debt = Math.max(1, x + l); t0.f = x / (x + l); t0.lock = G.day + 730; t0.late = 0; trsPay(e.spend / 12 * .5); e.crisis = (e.crisis || 0) + 1.4; e.depr += 35; e.rat = 0; e.ratd = G.day; return { conf: -22, cds: 700, prest: -12, sh: -8, stab: -10, g: { biz: -6 }, c: { us: -4, eu: -4 } }; }
function trsAI() { var g = G.gov, L = [['cut', 3], ['tax', 2.5], ['print', 2.4 - G.pol.cbind / 40], ['imf', trs().imf > G.day ? 0 : 1.6], ['def', G.eco.debt > 130 && trs().lock <= G.day ? 1.5 : 0]], z = 0, r; L.forEach(function (q) { z += Math.max(0, q[1]); }); r = rnd() * z; for (var i = 0; i < L.length; i++) { r -= Math.max(0, L[i][1]); if (r <= 0) break; } var k = L[Math.min(i, 4)][0], N0 = { cut: ['Hükûmet acil tasarruf paketi açıkladı', 'The government announces emergency cuts'], tax: ['Hükûmet acil vergi paketi açıkladı', 'The government announces emergency taxes'], print: ['Hazine\'yi Merkez Bankası finanse ediyor', 'The Central Bank is financing the Treasury'], imf: ['Hükûmet IMF ile anlaştı', 'The government signs an IMF programme'], def: ['Türkiye borç ödemelerini durdurdu', 'Türkiye suspends debt payments'] }; fx({ cut: trsCut, tax: trsTax, print: trsPrint, imf: trsImf, def: trsDefault }[k]()); news('eco', N0[k], { i: 4, g: -1 }); }
A('cash', function () { return trs().late ? ['Hazine\'de para kalmadı', 'The Treasury is out of cash'] : ['Hazine\'de para bitmek üzere', 'The Treasury is running dry']; }, function () { return ['Piyasa yeterince borç vermiyor. Kasada ' + num0(trs().cash, 0) + ' milyar TL var, aylık gider ' + num0(tlp(G.eco.spend) / 12, 0) + ' milyar TL. Para bulunmazsa maaşlar gecikir.', 'Lenders will not cover the gap. The account holds TL ' + num0(trs().cash, 1) + 'bn against monthly spending of TL ' + num0(tlp(G.eco.spend) / 12, 1) + 'bn. Without money, salaries will be late.']; }, function () { var sv = costTag(-budCalc().mb * .12), tx = costTag(-(txGain('vat', Math.min(30, G.pol.vat + 3)) - txGain('vat') + txGain('otv', Math.min(100, G.pol.otv + 10)) - txGain('otv'))), pr = tlp(G.eco.spend / 12 * 2); return [
 { l: ['Harcamaları kıs', 'Cut spending'], d: ['Bakanlık bütçeleri %12 azalır, hizmetler zamanla kötüleşir. ' + sv[0], 'Ministry budgets fall by 12%, services worsen over time. ' + sv[1]], go: function () { fx(trsCut(), EV.cash.t()); } },
 { l: ['Vergileri artır', 'Raise taxes'], d: ['KDV +3 puan, ÖTV +10; fiyatlar artar. ' + tx[0], 'VAT +3 points, special consumption tax +10; prices rise. ' + tx[1]], go: function () { fx(trsTax(), EV.cash.t()); } },
 { l: ['IMF ile anlaş', 'Call the IMF'], no: trs().imf > G.day ? ['Zaten IMF programındasınız', 'You are already in an IMF programme'] : null, d: ['35 milyar dolara kadar kredi ve güven; bütçeler %5 kısılır, Merkez Bankası bağımsızlaşır', 'A loan of up to $35bn and trust; budgets cut by 5% and an independent Central Bank'], go: function () { if (trs().imf > G.day) return; fx(trsImf(), EV.cash.t()); } },
 { l: ['Para bas', 'Print money'], d: ['Kasaya hemen ' + num0(pr, 0) + ' milyar TL girer; enflasyon ve kur yükselir', 'TL ' + num0(pr, 1) + 'bn at once; inflation and the dollar rise'], go: function () { fx(trsPrint(), EV.cash.t()); } },
 { l: ['Borcu ödememe kararı al', 'Default on the debt'], no: trs().lock > G.day ? ['Borç ödemeleri zaten durdu', 'Debt payments are already suspended'] : null, d: ['Borcun bir kısmı silinir; iki yıl kimse borç vermez, kriz çıkar', 'Part of the debt is wiped out; no one lends for two years and a crisis begins'], go: function () { if (trs().lock > G.day) return; fx(trsDefault(), EV.cash.t()); } },
 { l: ['Bekle', 'Wait'], d: ['Ödemeler gecikebilir', 'Payments may be late'], go: function () { } }]; });
/* ---------- player's actions ---------- */
function loanSel() { var c = trsCap(), L = []; [.25, 1, 2.5].forEach(function (p) { if (p <= c) L.push(['l' + p, T('Lira tahvili: ', 'Lira bond: ') + bn(tlp(p)) + T(', faiz ', ', interest ') + pct(rateL(), 0)]); }); [10, 25].forEach(function (u) { if (u / gdpusd() * 100 <= c) L.push(['x' + u, T('Dolar tahvili: $', 'Dollar bond: $') + u + T(' mr, faiz ', 'bn, interest ') + pct(rateX(), 1)]); }); return L; }
Q('trs', 'bond', ['Borçlan', 'Borrow'], ['Lira borcu pahalıdır ama enflasyonla erir. Dolar borcu ucuzdur ama kur yükselince büyür.', 'Lira debt is expensive but inflation erodes it. Dollar debt is cheap but grows when the lira falls.'], { t: 1, cd: 4, need: function () { return N.head() || (loanSel().length ? null : ['Piyasalar size borç vermiyor', 'Markets will not lend to you']); }, sel: loanSel, go: function (x) { var fxl = x[0] === 'x', v = +x.slice(1); trsAdd(fxl ? v / gdpusd() * 100 : v, fxl); return ['Kasada ' + num0(trs().cash, 0) + ' milyar TL', 'TL ' + num0(trs().cash, 1) + 'bn in the account']; } });
Q('trs', 'repay', ['Erken borç öde', 'Repay debt early'], ['Kasadaki fazla parayla borcu ve faizi azaltır.', 'Uses spare cash to cut debt and interest.'], { t: 1, need: function () { return N.head() || (trsMonths() < 1 ? ['Kasada en az bir aylık gider olmalı', 'The account must hold a month of spending'] : null); }, sel: function () { return [['l', T('Lira borcu', 'Lira debt')], ['x', T('Dolar borcu', 'Dollar debt')]]; }, go: function (x) { var t0 = trs(), h = Math.max(0, ptl(t0.cash) - G.eco.spend / 12 * .75), p = Math.min(h, G.eco.debt * (x === 'x' ? t0.f : 1 - t0.f) * .9); if (x === 'x') p = Math.min(p, Math.max(0, G.eco.res - 25) / gdpusd() * 100); trsAdd(-p, x === 'x'); return ['Ödenen: ' + num0(tlp(p), 0) + ' milyar TL', 'Repaid: TL ' + num0(tlp(p), 1) + 'bn']; } });
/* ---------- price tags ---------- */
function costTag(p) { // p: extra spending a year, % of GDP
 var b = budCalc().bal, s = function (en) { var o = LNG; LNG = en ? 'en' : 'tr'; var z = (p >= 0 ? T('Hazine\'ye aylık ', 'Costs the Treasury ') : T('Hazine\'ye aylık +', 'Brings the Treasury ')) + num(Math.abs(tlp(p)) / 12, 1) + T(' mr TL ' + (p >= 0 ? 'yük' : 'gelir'), ' bn TL a month') + T('; bütçe dengesi ', '; budget balance ') + pct(b) + ' → ' + pct(b - p); LNG = o; return z.replace(/−/g, '−\u2060'); }; return [s(0), s(1)];
}
/* ---------- screen ---------- */
function trsPan() {
 var e = G.eco, t0 = trs(), h = isHead(), b = budCalc(), mo = trsMonths(), a = trust01(), w = a > .75 ? ['Rahat borç veriyorlar', 'Lending freely'] : a > .45 ? ['Temkinliler', 'Cautious'] : a > .15 ? ['Çok isteksizler', 'Very reluctant'] : ['Piyasa kapalı', 'Market closed'], x = e.debt * t0.f;
 var o = pan(T('Hazine', 'Treasury'), '<p class="big" style="margin:0">' + bn(t0.cash) + '</p><p class="' + (mo < .7 ? 'no' : 'mut') + '" style="margin:2px 0 14px">' + T('kasada; ' + num(mo, 1) + ' aylık gideri karşılar', 'in the account, enough for ' + num(mo, 1) + ' months of spending') + (t0.late ? '. <b>' + T('Ödemeler gecikiyor.', 'Payments are late.') + '</b>' : '') + '</p>' +
  st([[T('Aylık gelir', 'Monthly revenue'), bn(tlp(b.rev) / 12)], [T('Aylık gider', 'Monthly spending'), bn(tlp(b.spend) / 12)], [T('Aylık fark', 'Monthly gap'), '<span class="' + (b.bal < 0 ? 'no' : 'ok') + '">' + (b.bal < 0 ? '−' : '+') + bn(Math.abs(tlp(b.bal)) / 12) + '</span>'], [T('Bu ay vadesi gelen borç', 'Debt due this month'), bn(tlp(trsDue()))], [T('Lira borcu', 'Lira debt'), bn(tlp(e.debt - x)), T('ort. faiz ', 'avg. interest ') + pct(t0.il, 0)], [T('Dolar borcu', 'Dollar debt'), '$' + num(x * gdpusd() / 100) + T(' mr', 'bn'), T('ort. faiz ', 'avg. interest ') + pct(t0.ix)], [T('Toplam borç', 'Total debt'), pct(e.debt), T('GSYH\'ye oranı', 'of GDP')], [T('Yeni borcun faizi', 'Rate on new loans'), pct(rateL(), 0), T('dolar ', 'dollar ') + pct(rateX())]]) +
  '<h3>' + T('Borç verenler', 'Lenders') + ': <span class="' + (a > .75 ? 'ok' : a > .45 ? 'wa' : 'no') + '">' + te(w) + '</span></h3>' + bar(a * 100, a > .75 ? 'var(--ok)' : a > .45 ? 'var(--wa)' : 'var(--no)') + '<p class="mut sm" style="margin:6px 0 0">' + T('Bir ayda en çok ', 'You can raise at most ') + bn(tlp(trsCap())) + T(' bulabilirsiniz. Borç, açık, enflasyon ve faiz yükü büyüdükçe güven azalır.', ' in a month. Trust falls as debt, deficits, inflation and the interest bill grow.') + '</p>' +
  (h ? '<h3>' + T('Borçlanma', 'Borrowing') + '</h3><div class="row">' + pick1([[1, T('Otomatik', 'Automatic')], [0, T('Kendim yönetirim', 'I will manage it')]], t0.auto ? 1 : 0, 'trsm') + '</div><p class="mut sm" style="margin:6px 0 10px">' + (t0.auto ? T('Hazine kasada bir buçuk aylık gider tutar; eksikse borçlanır, fazlaysa borç öder.', 'The Treasury keeps six weeks of spending: it borrows when short and repays when it has more.') : T('Vadesi gelen borç yenilenir, ama açığı siz kapatırsınız. Kasa boşalırsa maaşlar gecikir.', 'Maturing debt is rolled over, but you must cover the deficit. If the account empties, salaries are late.')) + '</p><div class="row"><span class="sm mut">' + T('Yeni borçlar: ', 'New loans: ') + '</span>' + pick1([[.1, T('çoğu lira', 'mostly lira')], [.25, T('dengeli', 'balanced')], [.6, T('çoğu dolar', 'mostly dollar')]], t0.mix, 'trx') + '</div><div style="margin-top:14px">' + acts('trs') + '</div>' : ''));
 var tr = POL.filter(function (p) { return p.cat === 'tax' && p.id !== 'audit'; }).map(function (p) { var pk = txPeak(p.id), v = G.pol[p.id], over = v > pk + .01 && p.hi > pk; return '<tr><td>' + te(p.n) + '</td><td class="r">' + fmtPol(p, v, EN()) + '</td><td class="r"><b>' + bn(tlp(b.tx[p.id]) / 12) + '</b></td><td class="sm ' + (over ? 'no' : 'mut') + '">' + (over ? T('fazla yüksek: indirirseniz gelir artar', 'too high: cutting it would raise more') : pk >= p.hi ? '' : T('en çok gelir ', 'earns most near ') + fmtPol(p, pk, EN())) + '</td></tr>'; }).join('');
 return '<div class="g g2" style="margin-bottom:18px">' + o + pan(T('Vergiler', 'Taxes'), '<table><tr><th>' + T('Vergi', 'Tax') + '</th><th class="r">' + T('Oran', 'Rate') + '</th><th class="r">' + T('Aylık gelir', 'Monthly revenue') + '</th><th></th></tr>' + tr + '<tr><td>' + T('Diğer gelirler', 'Other revenue') + '</td><td></td><td class="r"><b>' + bn(tlp(Math.max(0, b.rev - Object.keys(b.tx).reduce(function (z, k) { return z + b.tx[k]; }, 0))) / 12) + '</b></td><td></td></tr></table><p class="mut sm">' + T('Oranı yükseltmek bir noktadan sonra kayıt dışını artırır ve daha az getirir. Sıkı denetim bu noktayı yukarı taşır. Oranlar Kanun ve kararlar sayfasından değişir.', 'Past a certain point a higher rate drives business off the books and earns less. Strict enforcement moves that point up. Rates are changed on the Laws page.') + '</p>') + '</div>';
}
