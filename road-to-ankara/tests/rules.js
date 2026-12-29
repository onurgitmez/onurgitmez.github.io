// Run with: node road-to-ankara/tests/rules.js (about a minute)
const M=require('./load.js');let ok=0,bad=[];const T=(n,c,x)=>{c?ok++:bad.push(n+(x!==undefined?' → '+JSON.stringify(x):''))};
const near=(a,b,e)=>Math.abs(a-b)<=(e||1e-6);
const drain=E=>{while(E.G.q.length){const q=E.G.q[0],o=E.EV[q.k].o(q.c);let i=o.findIndex(x=>!x.no);E.runEv(q,Math.max(0,i));if(E.G.q[0]===q)E.G.q.shift()}E.G.night=null};
const run=(E,w,f)=>{for(let i=0;i<w&&!E.G.over;i++){E.tick();if(f)f(i);drain(E)}};
const NG=(o)=>{const E=M();E.newGame(Object.assign({seed:7,party:'chp',role:'mp',il:35,edu:'ma',age:45},o));return E};
const mps=E=>{const c={};E.G.mps.forEach(i=>c[i]=(c[i]||0)+1);return{n:E.G.mps.length,dup:Object.values(c).filter(x=>x>1).length,ghost:E.G.mps.filter(i=>i!=='me'&&!E.G.ppl[i]).length}};
const finite=(o,p='',out=[])=>{for(const k in o){const v=o[k];if(typeof v==='number'&&!Number.isFinite(v))out.push(p+k);else if(v&&typeof v==='object'&&p.length<60)finite(v,p+k+'.',out)}return out};
{ // baseline
 const E=NG();const n=E.NAT_();T('shares sum to 1',near(Object.values(n).reduce((a,b)=>a+b),1,1e-9));T('600 MPs',mps(E).n===600&&!mps(E).dup&&!mps(E).ghost,mps(E));T('real result sealed',E.sealed(E.G.els[0]));T('speaker exists',!!E.G.tb.sp);T('no NaN at start',!finite(E.G).length,finite(E.G).slice(0,5));
 T('Kurban 2024',E.holOn(E.dayOf(2024,6,16)).concat(E.holOn(E.dayOf(2024,6,17)),E.holOn(E.dayOf(2024,6,15))).some(h=>h[0]==='kby'));T('Ramazan bayramı 2025',[29,30,31].some(d=>E.holOn(E.dayOf(2025,3,d)).some(h=>h[0]==='rby')));
 const vm=E.voteMatrix('gen'),r=E.seatCalc(vm.vd,vm.ps,7);T('seats = 600',Object.values(r.st).reduce((a,b)=>a+b)===600);E.BZ.forEach(b=>{const s=Object.values(r.bz[b.k]).reduce((a,c)=>a+c,0);if(s!==b.n)T('seats in '+b.k,0,s)});
 // provincial shares aggregate to national
 let a=0,w=0;E.ILS.forEach(il=>{let v=0;E.ILD[il].forEach(i=>v+=E.VDd[i][4]);a+=E.ilShare(il).chp*v;w+=v});T('provinces add up to nation',near(a/w,n.chp,1e-6),[a/w,n.chp]);
}
{ // conservation through transfers, splits, mergers, expulsion; archive untouched
 const E=NG({seed:3});const h=JSON.stringify([E.G.els[0].nat,E.G.els[0].st]);const p=E.G.mps.filter(i=>i!=='me'&&E.G.ppl[i].p==='chp'&&E.G.ppl[i].r==='mp').slice(0,3);E.moveP(E.G.ppl[p[0]],'iyi');E.expelP(p[1],'exp');E.split('chp');E.merge('dp','iyi');T('600 after transfers',mps(E).n===600&&!mps(E).dup,mps(E));T('archive unchanged',h===JSON.stringify([E.G.els[0].nat,E.G.els[0].st])&&E.sealed(E.G.els[0]));T('transfers logged',E.G.trf.length>=4);T('shares after split',near(Object.values(E.NAT_()).reduce((a,b)=>a+b),1,1e-9));T('expelled lives on',E.G.ppl[p[1]]&&E.G.ppl[p[1]].p==='ind');run(E,60);T('sealed after a year',E.G.els.every(e=>E.sealed(e)));}
{ // authority
 const E=NG({role:'member'});T('member cannot decree',!!E.actOk(E.ACT.find(a=>a.id==='wmin')));T('member cannot set tariffs',!!E.trSet('aut','tar',40));T('member cannot renovate',!!E.assetDo(E.G.pr[0].id));const F=NG({role:'gb'});T('opposition leader cannot issue decree',F.polAuth('vat').no);T('opposition promise of ministry has no authority',!!F.agFul(F.agNew({a:{id:'me',p:'chp'},b:{p:'iyi',id:F.G.P.iyi.lead,t:'L'},get:[],give:[{k:'min'}]}).id,0));}
{ // agreements: void without power, broken with power, kept when delivered
 let E=NG({role:'gb'});let a=E.agNew({a:{id:'me',p:'chp'},b:{p:'iyi',id:E.G.P.iyi.lead,t:'L'},get:[],give:[{k:'min'}],dl:E.G.day+70});run(E,14);T('no power → lapses, not broken',a.st===3,a);
 E=NG({role:'pres',party:'chp'});a=E.agNew({a:{id:'me',p:'chp'},b:{p:'iyi',id:E.G.P.iyi.lead,t:'L'},get:[],give:[{k:'vp'}]});const r0=E.G.me.rep.rel;run(E,18);T('power but no delivery → broken',a.st===2,a);T('reliability falls',E.G.me.rep.rel<r0-5,[r0,E.G.me.rep.rel]);T('trust falls',E.G.tru.iyi<0);const r1=E.G.me.rep.rel;run(E,26);T('damage lasts half a year',E.G.me.rep.rel<r0-3,[r0,r1,E.G.me.rep.rel]);
 E=NG({role:'pres',party:'chp'});a=E.agNew({a:{id:'me',p:'chp'},b:{p:'iyi',id:E.G.P.iyi.lead,t:'L'},get:[],give:[{k:'min'}]});const e=E.agFul(a.id,0);T('minister delivered',!e&&a.st===1,[e,a]);T('delivery cannot repeat',!!E.agFul(a.id,0));
 // every peer/ask/give pair is computable
 E=NG({role:'gb'});let bad0=0,n=0;E.agPeers().forEach(p=>{const b=E.agPeer(p[0]);E.agAsks(b).slice(0,14).forEach(x=>E.agGives(b).slice(0,12).forEach(y=>{n++;const c=E.agCh(p[0],x[0],y[0]);if(!(c>=0&&c<=1))bad0++}))});T('all offers give a probability',!bad0&&n>100,[bad0,n]);}
{ // inbox: revalidate, expire, exactly once
 const E=NG({role:'gb'});E.ask('offer',{p:'iyi'});const q=E.G.q[E.G.q.length-1];T('has id and deadline',q.id&&q.dl>E.G.day);E.G.P.iyi.alive=0;E.runEv(q,0);T('invalid decision is not executed',E.G.me.party==='chp'&&E.G.q.indexOf(q)<0);E.G.P.iyi.alive=1;E.ask('dprop',{ct:'us',t:'trade'});const q2=E.G.q[E.G.q.length-1];E.tick();T('office lost → dropped',E.G.q.indexOf(q2)<0);const F=NG({role:'pres',party:'akp'});F.ask('dprop',{ct:'de',t:'trade'});const z=F.G.q[F.G.q.length-1],n=F.G.pact.length;F.runEv(z,0);F.runEv(z,0);T('decision runs once',F.G.pact.length===n+1);}
{ // projects: level effect, maintenance, decay, persistence through government change
 const E=NG({role:'pres',party:'akp'});const p=E.startProj('uni',35,0,'me');p.pr=99.9;const h0=E.G.eco.pjh||0;run(E,6);const h1=E.G.eco.pjh;T('completed asset raises the level once',p.st===2&&near(h1-h0,.15,.03),[h0,h1]);run(E,26);T('effect is not re-added monthly',E.G.eco.pjh<h1+.02,[h1,E.G.eco.pjh]);E.G.gov.mnt=0;run(E,52*7);T('neglect lowers condition',p.cond<80,p.cond);T('asset persists',E.G.pr.indexOf(p)>=0);const c=p.cond;E.G.gov.mnt=100;}
{ // wage and trade accounting
 const E=NG({role:'pres',party:'akp'});const s=()=>E.SEC.reduce((a,x)=>a+E.G.sec[x[0]].ex,0),im=()=>E.SEC.reduce((a,x)=>a+E.G.sec[x[0]].im,0);run(E,30,()=>0);const m0=E.G.eco;T('sector exports add up',Math.abs(s()/m0.exp$-1)<.03,[s(),m0.exp$]);T('sector imports add up',Math.abs(im()/m0.imp$-1)<.03,[im(),m0.imp$]);T('nominal GDP = real × deflator',near(m0.gdpt,192*m0.rgdp*m0.defl,1e-3));E.trMode(2);run(E,150);T('protection provokes retaliation',Object.keys(E.G.trs.ret).length>0||E.G.tl.length>0);T('tariffs set',E.G.sec.aut.tar>20);
 const O=E.wageOpts('min');T('wage options rise',O.every((o,i)=>!i||o.r>=O[i-1].r),O.map(o=>o.r));const w=E.G.eco.rw.min;E.wageEnd('min',10,1);T('wage raise applied once',near(E.G.eco.rw.min/w,1.1,1e-6));}
{ // EU: join, EP vote, euro removes the exchange rate, exit
 const E=NG({role:'pres',party:'chp',seed:5});E.euJoin();E.G.eco.infl=3;E.G.eco.exp=3;run(E,60);T('EP election held',E.G.eux.eps.length>0&&Object.values(E.G.eux.eps[0].st).reduce((a,b)=>a+b)===96);T('EU without euro',E.G.eu.mem&&!E.G.eux.euro);E.G.eux.euro=E.G.day;run(E,5);const f=E.G.eco.fx;run(E,30);T('euro fixes the rate',near(E.G.eco.fx,f,1e-6),[f,E.G.eco.fx]);}
{ // parliamentary system: confidence and collapse
 const E=NG({scn:'parl',role:'gb',seed:9});T('PM heads government',E.G.gov.pm&&E.G.pol.system===2);const pm=E.G.gov.pm;E.mkBill({k:'noconf',t:['x','x'],bp:'chp',by:null});E.G.bills[E.G.bills.length-1].deal={};['akp','mhp','chp','iyi','dem','yrp','deva','gel','sp','dp','tip'].forEach(p=>E.G.bills[E.G.bills.length-1].deal[p]=1);run(E,5);T('no-confidence removes the PM',E.G.gov.pm!==pm||E.G.gov.party!=='akp'||E.G.gov.care||E.isGovP('chp'),[pm,E.G.gov.pm,E.G.gov.party]);run(E,260);T('parliamentary game runs',!E.G.over||E.G.over.k==='death');}
{ // alternative scenario
 const E=NG({scn:'alt',role:'mp'});T('alt: CHP president',E.G.gov.party==='chp'&&E.G.gov.pres===E.G.P.chp.lead);T('alt: same parliament',E.seatsNow().akp===268-0||E.seatsNow().akp>255,E.seatsNow().akp);T('alt: shares equal 2023',near(E.NAT_().akp,NG({}).NAT_().akp,.006),E.NAT_().akp);run(E,200);}
{ // independents, local deals, speaker cannot vote
 let ind=0;for(let s=1;s<=6;s++){const E=NG({seed:s});E.G.cal.gen=E.G.day+90;run(E,16);ind+=E.seatsNow().ind||0;const m=mps(E);T('600 after election '+s,m.n>=598&&m.n<=600&&!m.dup&&!m.ghost,m);T('seal '+s,E.G.els.every(e=>E.sealed(e)))}T('some independents win',ind>0&&ind<40,ind);
 let kept=0;for(let s=1;s<=5;s++){const E=NG({seed:s,role:'gb'});E.G.cal.loc=E.G.day+63;E.tick();drain(E);E.locAdd(7,'chp','iyi');run(E,12);const L=E.G.els[E.G.els.length-1];if(L.type==='loc'&&L.may[7][0]==='chp')kept++}T('local deal helps in Antalya',kept>=3,kept);
 const E=NG({role:'mp'});E.G.tb.sp='me';E.G.me.role='tbs';T('Speaker blocked from party work',!!E.actOk(E.ACT.find(a=>a.id==='ptmeet')));T('Speaker cannot table bills',!!E.propose([{p:'vat',to:10}]));}
{ // save round trip and determinism
 const E=NG({seed:21});run(E,120);const j=JSON.stringify(E.G),F=M();F.G=JSON.parse(j);F.calcSup();for(let i=0;i<40;i++){E.tick();drain(E);F.tick();drain(F)}T('save/load continues identically',JSON.stringify(E.G)===JSON.stringify(F.G));}
{ // successor: world stays, power does not transfer
 const E=NG({role:'pres',party:'chp',seed:4,age:60});run(E,40);const g=E.gdpusd(),nl=E.G.els.length;E.endGame('retire',['a','b']);const o=E.succOpts();T('successor options',o.length>=3,o.length);const s=o.find(x=>x.k==='pol'&&E.G.ppl[x.id].p==='chp'&&!['pres','lead'].includes(E.G.ppl[x.id].r))||o[0];E.succeed(s.id,s.k);T('presidency not inherited',!E.isHead(),E.G.me.role);T('party leadership not inherited',E.G.me.role==='gb'?E.G.P[E.G.me.party].lead==='me':E.G.P.chp.lead!=='me',E.G.me.role);T('world persists',near(E.gdpusd(),g,1e-9)&&E.G.els.length===nl);T('exactly one player',E.G.mps.filter(i=>i==='me').length<=1);run(E,100);E.endGame('retire',['a','b']);E.succeed(null,'new',{n:'Ada Deniz',age:28,il:35,party:'dem'});T('new politician',E.G.me.n==='Ada Deniz'&&E.G.me.party==='dem'&&E.G.me.role==='member');run(E,60)}
{ // decades, several seeds and scenarios
 for(const [s,sc] of [[1,'r23'],[2,'alt'],[3,'parl'],[4,'r23'],[5,'alt'],[6,'parl']]){const E=NG({seed:s,scn:sc,role:'member'});E.G.nodeath=1;let mx=0;const parties=new Set();for(let y=0;y<30;y++){run(E,52);parties.add(E.G.gov.party);const m=mps(E);if(m.dup||m.ghost||m.n>600||(m.n<560&&!E.G.noparl))T('MPs y'+y+' '+sc,0,m);const e=E.G.eco;if(!(near(Object.values(E.NAT_()).reduce((a,b)=>a+b),1,1e-6)))T('shares y'+y,0);if(!(e.infl<200&&e.debt<255&&e.fx>0&&e.un<35))T('economy y'+y+sc+s,0,[e.infl,e.debt,e.un]);if(!near(e.gdpt/(192*e.rgdp*e.defl),1,1e-6))T('identity',0);const f=finite(E.G);if(f.length){T('finite '+sc+s,0,f.slice(0,4));break}}const e=E.G.eco,pc=E.gdpusd()*1000/e.pop;T('long run '+sc+s,E.G.els.every(x=>E.sealed(x))&&pc>6000&&pc<90000,pc);console.log(sc,s,'gov',[...parties].join('/'),'gdp/cap $'+Math.round(pc),'real growth/yr',((Math.pow(e.rgdp/100,1/30)-1)*100).toFixed(2),'infl',e.infl.toFixed(1),'un',e.un.toFixed(1),'debt',e.debt|0,'informal',e.infm.toFixed(1),'res',e.res|0,'dem',E.demScore()|0,'trf',E.G.trf.length,'agr',E.G.agr.length,'ind',E.seatsNow().ind||0,'size',(JSON.stringify(E.G).length/1024|0)+'KB')}}
{ // a regional drive opens every missing branch, even when repeated and with weak organisers, and they last
 const E=NG({role:'gb',party:'chp'}),P=E.G.P.chp;E.G.me.at.org=30;E.ILS.forEach(i=>P.org[i]=0);const go=r=>E.ACT.find(a=>a.id==='regorg').go(r,null,.3);['Karadeniz','Doğu','İç Anadolu'].forEach(go);const n=()=>E.ILS.filter(i=>P.org[i]>=10).length;T('three drives open 45 provinces',n()===45,n());P.org[34]=0;P.org[35]=30;const il=E.ACT.find(a=>a.id==='ilorg');il.go(34,null,.1);il.go(35,null,.1);T('provincial investment opens a branch despite repetition',P.org[34]>=12&&P.org[35]<31,[P.org[34],P.org[35]]);P.org[34]=P.org[35]=0;P.money=1e6;run(E,60);T('branches last a year',n()===45,n());
}
{ // a founded party can grow when worked for, stays small when idle, and falls when popularity or the economy collapses
 const start=()=>{const E=NG({party:null,role:'gb',il:6,seed:5,name:'A',found:{n:'Y',col:'#0E9AA7'},pos:[0,15,0,0,-20,0,0,0,0,0,0,0,0]});E.G.nodeath=1;return E},n=E=>E.NAT_()[E.G.me.party]*100;
 const work=(E,w,pop)=>{const P=E.G.P[E.G.me.party];for(let i=0;i<w;i++){E.G.me.pop=pop;E.G.me.rec=100;P.money=500;E.ILS.forEach(x=>P.org[x]=35);E.tick();E.G.q=[];E.G.night=null}};
 let E=start();run(E,104);T('idle new party stays small',n(E)<3,n(E));
 E=start();work(E,156,55);const a=n(E);T('worked new party passes 7% in three years',a>7,a);work(E,78,20);T('falls when the leader loses popularity',n(E)<a*.6,[a,n(E)]);
 E=start();work(E,190,70);const id=E.G.me.party;E.govChange('me',id,[id]);E.G.q=[];const b=n(E);for(let i=0;i<52;i++){Object.assign(E.G.eco,{infl:110,un:17,growth:-6});E.tick();E.G.q=[];E.G.night=null}T('collapse in office costs votes',n(E)<b*.7,[b,n(E)]);
}
{ // early elections, relations, mergers and splits
 let E=NG({party:'iyi',role:'gb',seed:5});const early=(d)=>{const G=E.G;G.bills=[];G.pl.forEach(p=>{if(p!=='oth')G.P[p].last=E.NAT_()[p]});G.P.akp.last=E.NAT_().akp+d;E.mkBill({k:'early',t:['a','b'],by:'me',bp:'iyi',gov:false});const b=G.bills[0];E.setLines(b);G.bills=[];return b.line.akp};
 E.govChange(E.G.P.chp.lead,'chp',['chp']);E.G.q=[];T('main opposition backs early elections at -5 points',early(.05)===1);T('but not after a collapse',early(.13)===-1);
 E=NG({party:'iyi',role:'gb',seed:5});T('no merger without relations',!!E.mgNo('zafer'));T('no merger across the spectrum',(E.trustAdd('tip',100),!!E.mgNo('tip')));E.trustAdd('zafer',60);T('merger open once close',!E.mgNo('zafer'),E.mgNo('zafer'));
 const a=E.NAT_().iyi,z=E.NAT_().zafer;E.mgDo('zafer');const c=E.NAT_().iyi;T('merger gains some, not all, of their votes',c>a&&c<a+z,[a,z,c]);T('merged party is gone',!E.G.pl.includes('zafer'));T('600 MPs after merger',mps(E).n===600&&!mps(E).dup&&!mps(E).ghost,mps(E));T('faction weights sum to 100',E.G.P.iyi.fac.reduce((s,f)=>s+f.w,0)===100);
 const n=E.G.P.iyi.fac.length,v=E.NAT_().iyi,id=E.facSplit(E.G.P.iyi,n-1);T('split creates a party and costs votes',!!id&&E.NAT_().iyi<v&&E.G.P.iyi.fac.length===n-1,[id,v,E.NAT_().iyi]);T('600 MPs after split',mps(E).n===600&&!mps(E).dup&&!mps(E).ghost,mps(E));run(E,52);T('no NaN a year later',!finite(E.G).length,finite(E.G).slice(0,5));
}
{ // criticising the government moves relations, more so for a coalition partner
 const go=(partner,ev)=>{const E=NG({party:'iyi',role:'gb',seed:5});E.govChange(E.G.P.chp.lead,'chp',partner?['chp','iyi','deva']:['chp','deva']);E.G.q=[];E.G.tru={};if(ev==='back')E.crit(1,1);else E.crit(1);return[E.relOf('chp'),E.relOf('deva'),E.relOf('akp')]};
 const a=go(true),b=go(false),c=go(true,'back');T('partner criticism costs more',a[0]<b[0]&&b[0]<50,[a,b]);T('other partners notice too',a[1]<50,a);T('the opposition likes it',a[2]>50&&b[2]>50,[a,b]);T('defending the government helps',c[0]>50&&c[2]<=50,c);
 const E=NG({party:'chp',role:'pres',seed:5});T('no effect when you head the government',!Object.keys(E.critMap(1)).length);
}
{ // a junior partner can leave, be put out, and is never enrolled unasked
 const mk=(sys)=>{const E=NG({party:'iyi',role:'gb',seed:5});if(sys===2)E.setPol('system',2);const q=E.seatsNow();E.govChange(E.G.P.akp.lead,'akp',['akp','iyi']);if(sys===2)E.setPM(['akp','iyi'],E.G.P.akp.lead);E.G.q=[];E.G.tru={};return E};
 let E=mk(),m=E.coalMath();T('partner seats give the majority',E.inCoal()&&m.lose,m);const st=E.G.gov.stab;E.coalExit(0);T('leaving ends membership',!E.isGovP('iyi')&&!E.inCoal());T('majority is gone',E.seatOf()<301&&E.G.gov.stab<st,E.seatOf());T('no minister left behind',!E.MIN.some(x=>{const w=E.G.ppl[E.G.gov.cab[x[0]]];return !w||w.p==='iyi'}));T('president stays',E.G.gov.pres===E.G.P.akp.lead);run(E,40);T('no NaN after leaving',!finite(E.G).length,finite(E.G).slice(0,4));
 E=mk();E.G.tru.akp=-70;E.coalMonth();T('a warning comes first',E.G.q.some(q=>q.k==='coalw')&&E.isGovP('iyi'));E.G.q=[];for(let i=0;i<60&&E.isGovP('iyi');i++){E.G.day+=30;E.coalMonth()}T('then the partner ends it',!E.isGovP('iyi'));
 E=mk(2);T('parliamentary partner',E.inCoal(),E.G.gov.party);E.coalExit(0);let v=0,inv=0;for(let i=0;i<60&&!E.G.over;i++){E.tick();if(E.G.gov.party!=='akp'||E.G.gov.ally.length||E.G.cal.gen-E.G.day<100)v=1;while(E.G.q.length){const q=E.G.q[0];if(q.k==='coal'||q.k==='cinv')inv=1;const o=E.EV[q.k].o(q.c);E.runEv(q,q.k==='coal'||q.k==='cinv'?o.length-1:0);if(E.G.q[0]===q)E.G.q.shift()}if(E.isGovP('iyi')&&!E.G.els.slice(1).length)v=-9}T('parliamentary government falls or is rebuilt without you',v===1,[v,inv,E.G.gov.party,E.G.gov.ally]);
}
{ // Treasury
 const mk=(f)=>{const E=NG({seed:5,party:'chp',role:'pres',il:6});E.G.nodeath=1;for(let i=0;i<3;i++){E.tick();E.G.q=[]}f&&f(E);return E};const go=(E,w)=>{for(let i=0;i<w&&!E.G.over;i++){E.tick();E.G.q=E.G.q.filter(q=>q.k==='cash');if(E.G.q.length){E.G._c=1;E.G.q=[]}E.G.night=null}};
 let E=mk(),e=E.G.eco,t=E.trs();T('treasury starts with cash',E.trsMonths()>1&&E.trsMonths()<2,E.trsMonths());T('starting revenue unchanged',Math.abs(E.budCalc().rev-20.3)<1.2,E.budCalc().rev);
 let c=t.cash,d=e.debt;E.trsAdd(2,0);T('a lira loan adds debt and cash',Math.abs(e.debt-d-2)<.01&&Math.abs(t.cash-c-E.tlp(2))<1);let r=e.res;E.trsAdd(1,1);T('a dollar loan adds reserves',e.res>r);E.trsAdd(-1,1);T('repaying takes them back',Math.abs(e.res-r)<.01);
 c=t.cash;E.fx({debt:1});T('a cost is paid from the account',Math.abs(t.cash-c+E.tlp(1))<1);
 const pk=E.txPeak('corptax');T('company tax earns less past its peak',E.txGain('corptax',pk)>E.txGain('corptax',40)&&E.txGain('corptax',pk)>E.txGain('corptax',20),pk);const a0=E.G.pol.audit;E.G.pol.audit=90;T('enforcement moves the peak up',E.txPeak('corptax')>pk);E.G.pol.audit=a0;
 e.cds=400;const g=E.trust01();e.cds=1500;T('lenders walk away at high risk',g===1&&E.trust01()<.05,E.trust01());
 E=mk(E=>{for(const k in E.G.gov.bud)E.G.gov.bud[k]*=1.6});go(E,208);T('reckless spending runs the account dry',E.G._c===1,E.trsMonths());T('no NaN in a crisis',!finite(E.G).length,finite(E.G).slice(0,4));
 E=mk();go(E,208);T('ordinary budgets do not',!E.G._c&&E.G.eco.debt<60,E.G.eco.debt);
 E=mk();E.G.eco.debt=120;d=E.G.eco.debt;E.runEv(E.ask('cash',{})||E.G.q[0],4);T('default cuts the debt and closes markets',E.G.eco.debt<d*.7&&E.trust01()<.1,[E.G.eco.debt,E.trust01()]);T('no second default at once',!!E.EV.cash.o({})[4].no);E.G.q=[];go(E,60);T('no NaN after default',!finite(E.G).length,finite(E.G).slice(0,4));
 E=mk();delete E.G.tre;d=E.G.eco.debt;E.sysInit(1);T('an old save gets a treasury',E.G.tre.cash>0&&E.G.eco.debt===d);go(E,30);T('and plays on',!finite(E.G).length,finite(E.G).slice(0,4));
}
{ // the presidency
 const mk=()=>{const E=NG({seed:5,party:'chp',role:'pres',il:6,age:45});E.G.nodeath=1;for(let i=0;i<4;i++){E.tick();E.G.q=[]}return E},yr=(E,n)=>{const y=new Date(E.G.day*864e5).getUTCFullYear();for(let i=0;i<n;i++)E.yearly(y)};
 let E=mk(),x=E.mkP('akp',6,'pres',{a:85,z:86});const cg=E.G.cal.gen;yr(E,30);T('a former president retires',!E.G.ppl[x]);T('and the sitting president stays',E.G.gov.pres==='me'&&E.G.cal.gen===cg&&E.G.me.role==='pres',[E.G.gov.pres,E.G.cal.early]);
 E=mk();let ask=0,no=1;for(let i=0;i<256&&!ask;i++){E.tick();const q=E.G.q.find(q=>q.k==='prescand');if(q){ask=1;no=E.EV.prescand.o(q.c)[0].no;E.G.q=[q];E.runEv(q,0)}E.G.q=[];E.G.night=null}T('a sitting president may stand again',ask&&!no);T('and is on the ballot',E.G.camp&&E.G.camp.c.some(c=>c.id==='me'),E.G.camp&&E.G.camp.c.map(c=>c.id));
 E=mk();E.presGone();T('bug state: someone else holds the office',E.G.gov.pres!=='me'&&E.G.me.role==='pres');const was=E.G.gov.pres;E.G.gov.terms=2;E.sysInit(1);T('the save is repaired',E.G.gov.pres==='me'&&E.isHead()&&E.G.gov.terms===1&&E.G.cal.early!=='vac'&&!!E.G.ppl[was],[E.G.gov.pres,E.G.gov.terms]);run(E,60);T('repaired game plays on',!finite(E.G).length&&E.G.gov.pres==='me',finite(E.G).slice(0,3));
 E=mk();E.G.me.role='gb';E.G.gov.pres=E.mkP('chp',6,'pres');E.sysInit(1);T('a president who really lost stays out',E.G.gov.pres!=='me');
 E=mk();E.setPol('system',2,['a','a']);E.setPM(['chp'],'me');const g2=E.G.cal.gen;E.presGone();T('parliamentary: a new president without elections',E.G.cal.gen===g2&&E.G.gov.pm==='me'&&E.G.gov.pres!=='me');
}
{ // national programmes
 const mk=()=>{const E=NG({seed:5,party:'chp',role:'pres',il:6,age:40});E.G.nodeath=1;for(let i=0;i<4;i++){E.tick();E.G.q=[]}return E};
 let E=mk(),b=E.budCalc().bal;T('five fields, Türkiye starts low',E.NPK.length===5&&E.npRank('chips')>15,E.NPK.map(E.npRank));T('no cost without funding',E.npBill()===0);
 E.npSet('ai',3);T('funding costs money',Math.abs(b-E.budCalc().bal-.7)<.02,b-E.budCalc().bal);const p1=E.npPace('ai',3);E.npSet('space',3);T('two fields run at full speed',E.npFocus()===1);E.npSet('chips',2);T('a third slows them all',E.npPace('ai',3)<p1*.75);
 E=mk();const c0=E.npCond('ai');E.G.np.tal=80;E.G.eco.ene=60;['us','eu'].forEach(c=>E.G.ct[c]&&(E.G.ct[c].rel=80));T('better conditions, faster progress',E.npCond('ai')>c0+.1,[c0,E.npCond('ai')]);
 E=mk();E.G.np.f.def.x=60;const e0=E.npEdge('def');E.npMonth();T('progress pays off',e0>.2&&E.G.eco.npml>2&&E.G.eco.npp>0);
 E=mk();E.G.me.role='gb';E.G.gov.pres=E.mkP('akp',6,'pres');T('only the head of government decides',!!E.npSet('ai',2)&&E.G.np.f.ai.lv===0);
 E=mk();delete E.G.np;E.G.day+=365*14;E.sysInit(1);T('an old save gets programmes at today\'s level',E.G.np.f.ai.w.us>100&&E.npRank('ai')>12,[E.G.np.f.ai.w.us,E.npRank('ai')]);
 for(const k of ['npfail','npbrain','npjobs','nppart','nppress']){let bad=0;for(let i=0;i<5;i++){E=mk();E.G.q=[];E.ask(k,{k:'ai',m:0,w:'us'});const q=E.G.q[0],L=E.EV[k].o(q.c);if(!L[i])continue;E.EV[k].t(q.c);E.EV[k].b(q.c);E.runEv(q,i);if(finite(E.G).length)bad++}T('event '+k+' works',!bad)}
}
{ // audit, December 2026
 const mk=()=>{const E=NG({seed:5,party:'chp',role:'pres',il:6,age:40});E.G.nodeath=1;for(let i=0;i<4;i++){E.tick();E.G.q=[]}return E};
 let E=mk(),e=E.G.eco,t=E.trs();t.cash=E.tlp(60);const r0=e.res,c0=t.cash,f0=e.fx;E.actDo('buyfx','25');T('buying dollars raises reserves by the amount',Math.abs(e.res-r0-25)<.01,e.res-r0);T('and costs lira',Math.abs(c0-t.cash-25*f0*1.02)<1);T('and weakens the lira a little',e.fx>f0&&e.fx<f0*1.05);t.cash=E.tlp(1);T('no buying without spare cash',!E.buySel().length);
 E=mk();e=E.G.eco;t=E.trs();e.res=20;e.debt=40;t.f=.95;t.mix=.6;let a=e.res;for(let i=0;i<26;i++){E.tick();E.G.q=[]}T('maturing dollar debt no longer drains reserves',e.res>a-12,[a,e.res]);
 E=mk();e=E.G.eco;t=E.trs();t.cash=E.tlp(80);t.auto=0;const w0=t.cash/e.gdpt+0;t.f=1;const d0=e.debt;E.trsAdd(-5,0);T('repaying debt that does not exist costs nothing',Math.abs(t.cash/e.gdpt-w0)<1e-9&&Math.abs(e.debt-d0)<1e-9);
 E=mk();E.G.eco.res=10;E.fx({res:-22});T('reserves never go below zero',E.G.eco.res>0);T('no defending with empty reserves',!!E.EV.crisis.o({})[1].no);
 E=mk();const D=E.G.eco.debt;E.EV.crisis.o({})[3].go();T('IMF loan in a crisis is a loan',E.G.eco.debt>D+1&&E.trs().imf>E.G.day);T('and cannot be taken twice',!!E.EV.crisis.o({})[3].no);for(let i=0;i<60;i++){E.tick();E.G.q=[]}T('IMF does not make the country risk-free',E.G.eco.cds>150,E.G.eco.cds);
 E=mk();E.G.eco.infl=5;E.G.eco.sinceW={min:5,pub:5,pen:5};const wi=E.wageProj;E.wageEnd('pub',6,2);T('price rises since the last raise are counted',E.G.eco.sinceW.pub===0&&E.G.eco.sinceW.pen===5);
 E=mk();const P=E.G.P.tip||E.G.P.iyi,ld=P.lead;E.dropP(ld);T('a party leader is not deleted with a lesser post',!!E.G.ppl[ld]);const mp=E.G.mps.find(x=>x!=='me');E.dropP(mp);T('nor is an MP',!!E.G.ppl[mp]);
 E=mk();E.G.cal.loc=E.G.day+200;T('a president cannot run for mayor',!!E.actOk(E.ACT.find(x=>x.id==='applymay')));
}
{ // a candidate who disappears is replaced
 const E=NG({seed:5,party:'chp',role:'pres',il:6,age:40});E.G.nodeath=1;for(let i=0;i<300&&!(E.G.camp&&E.G.camp.c&&E.G.camp.c.length>1);i++){E.tick();E.G.q=[];E.G.night=null}const c=E.G.camp.c.find(c=>c.id!=='me'),o=c.id;delete E.G.ppl[o];E.candFix();T('missing candidate replaced',c.id!==o&&!!E.G.ppl[c.id]);
 const F=NG({seed:6,party:'chp',role:'member',il:6});F.G.nodeath=1;for(let i=0;i<5;i++){F.tick();F.G.q=[]}F.G.camp={type:'gen',day:F.G.day+70,c:[],prom:[],cmp:{}};const b={id:9,t:['a','a'],ch:[{p:'terms',to:3}],line:{},pop:.1,gov:1};F.G.ref=b;const r=F.refShare(.1);T('a referendum during a campaign has a result',r.y>0&&r.y<100,r.y);
}
console.log('passed',ok,'failed',bad.length);bad.forEach(b=>console.log(' ✗',b.slice(0,260)));
