/* gitmez.com cloud save sync. One tiny script shared by every game.
   Saves stay in localStorage as always; this copies them to Supabase under a private sync key,
   and brings newer ones back before the game starts. Inactive until a sync key is set. */
(function () {
  var CFG = window.GITMEZ_SYNC_CFG || { url: 'https://ulzdwzdylorhfsxlgiom.supabase.co', anon: 'sb_publishable_vq31NfP_-7Oks0iXgGpDZA_OlFxcY14' };   // url and anon key of the Supabase project

  var GAMES = {
    civilization: ['civIdleSave'],
    factory: ['factory_v5', 'factoryOS_save'],
    tycoon: ['empireV1'],
    studio: ['silverscreen_v1'],
    music: ['goldengroove_v2'],
    farming: ['farm_v8'],
    grandmaison: ['grandmaison_v1'],
    supermarket: ['superbakkal_v1'],
    silicon: ['silicon_v1'],
    automotive: ['automotive_v1'],
    airline: ['airline_v1'],
    worldorder: ['worldorder_v1'],
    'road-to-ankara': ['siyaset_v1'],
    catch: ['pokeCatcherSave']
  };
  var NAMES = { civilization: 'Civilization Clicker', factory: 'Factory OS', tycoon: 'Mega Tycoon', studio: 'Silver Screen Studio', music: 'Golden Groove Studio', farming: 'Farming', grandmaison: 'Grand Maison', supermarket: 'Super Bakkal', silicon: 'Silicon Giant', automotive: 'Automotive', airline: 'Jet Age', worldorder: 'World Order', 'road-to-ankara': 'Ankara Yolu', catch: 'PokéCatch' };
  var AUTH_LS = 'gitmez_auth', META_LS = 'gitmez_sync_meta', FLAG = 'gm_just_signed_in';
  var PUSH_EVERY = 15000;

  var ls = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  var now = function () { return Math.floor(Date.now() / 1000); };
  var meta = function () { try { return JSON.parse(ls.get(META_LS) || '{}'); } catch (e) { return {}; } };
  var saveMeta = function (m) { ls.set(META_LS, JSON.stringify(m)); };
  function hash(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h + ':' + s.length; }
  function tsn(t) { return new Date(t).getTime(); }
  function when(ts) { try { return new Date(ts).toLocaleString(); } catch (e) { return ts; } }
  function here() {
    var seg = location.pathname.split('/').filter(Boolean);
    for (var i = 0; i < seg.length; i++) if (GAMES[seg[i]]) return seg[i];
    return null;
  }
  var base = function () { return CFG.url.replace(/\/$/, ''); };

  // ---- session (Supabase Auth, Google). Stored in localStorage; refreshed when close to expiry ----
  function jwt(t) { try { var p = t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'); return JSON.parse(decodeURIComponent(escape(atob(p + '==='.slice((p.length + 3) % 4))))); } catch (e) { return {}; } }
  function sess() { try { return JSON.parse(ls.get(AUTH_LS)); } catch (e) { return null; } }
  function store(a, r, exp) { var c = jwt(a); var s = { access: a, refresh: r, exp: exp || c.exp || now() + 3000, uid: c.sub, email: c.email || (c.user_metadata && c.user_metadata.email) || '' }; ls.set(AUTH_LS, JSON.stringify(s)); return s; }
  function takeReturn() {   // back from Google: tokens arrive in the URL hash
    if (!CFG.url || location.hash.indexOf('access_token=') < 0) return false;
    var p = {}; location.hash.slice(1).split('&').forEach(function (x) { var i = x.indexOf('='); if (i > 0) p[x.slice(0, i)] = decodeURIComponent(x.slice(i + 1)); });
    if (!p.access_token || !p.refresh_token) return false;
    store(p.access_token, p.refresh_token, p.expires_at ? +p.expires_at : now() + (+p.expires_in || 3600));
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    try { sessionStorage.setItem(FLAG, '1'); } catch (e) {}
    return true;
  }
  function refreshBody(s) { return JSON.stringify({ refresh_token: s.refresh }); }
  function tokenSync() {
    var s = sess(); if (!s) return null;
    if (s.exp > now() + 60) return s.access;
    try {
      var x = new XMLHttpRequest(); x.open('POST', base() + '/auth/v1/token?grant_type=refresh_token', false);
      x.setRequestHeader('Content-Type', 'application/json'); x.setRequestHeader('apikey', CFG.anon); x.send(refreshBody(s));
      if (x.status === 200) { var j = JSON.parse(x.responseText); return store(j.access_token, j.refresh_token, j.expires_at).access; }
    } catch (e) {}
    return s.exp > now() ? s.access : null;
  }
  function tokenAsync() {
    var s = sess(); if (!s) return Promise.resolve(null);
    if (s.exp > now() + 60) return Promise.resolve(s.access);
    return fetch(base() + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: CFG.anon }, body: refreshBody(s) })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { return j ? store(j.access_token, j.refresh_token, j.expires_at).access : (s.exp > now() ? s.access : null); })
      .catch(function () { return s.exp > now() ? s.access : null; });
  }
  var enabled = function () { return !!(CFG.url && CFG.anon && sess()); };
  function resetIfOtherUser() { var s = sess(), m = meta(); if (s && m.__uid !== s.uid) { m = { __uid: s.uid }; saveMeta(m); } }

  function hdrs(tok) { return { 'Content-Type': 'application/json', apikey: CFG.anon, Authorization: 'Bearer ' + tok }; }
  function rpcSync(fn, body) {
    try {
      var tok = tokenSync(); if (!tok) return null;
      var x = new XMLHttpRequest(); x.open('POST', base() + '/rest/v1/rpc/' + fn, false);
      var h = hdrs(tok); for (var k in h) x.setRequestHeader(k, h[k]);
      x.send(JSON.stringify(body));
      if (x.status >= 200 && x.status < 300) return JSON.parse(x.responseText);
    } catch (e) {}
    return null;
  }
  function rpcAsync(fn, body, keepalive) {
    return tokenAsync().then(function (tok) {
      if (!tok) throw new Error('no session');
      return fetch(base() + '/rest/v1/rpc/' + fn, { method: 'POST', headers: hdrs(tok), body: JSON.stringify(body), keepalive: !!keepalive && JSON.stringify(body).length < 60000 });   // browsers refuse bigger keepalive requests
    }).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); });
  }

  // pull the cloud copy of the given games into localStorage. Returns what changed.
  function pull(games) {
    var out = { applied: [], kept: [], failed: false };
    if (!enabled()) return out;
    resetIfOtherUser();
    var m = meta();
    games.forEach(function (g) {
      var rows = rpcSync('gm_user_get', { p_games: GAMES[g] });
      if (rows === null) { out.failed = true; return; }
      var byKey = {}; rows.forEach(function (r) { byKey[r.game] = r; });
      GAMES[g].forEach(function (k) {
        var c = byKey[k], local = ls.get(k), mk = m[k];
        if (!c) return;
        // This device had synced this save and it is gone now: the player pressed Reset in the game.
        // Don't bring the old game back; the fresh one replaces the cloud copy at the next push.
        if (local === null && mk) { m[k] = { h: '', ts: c.updated_at }; return; }
        // The cloud copy is the one we sent while closing the page (the answer never reached us)
        if (mk && mk.p && mk.p === hash(c.data)) mk = m[k] = { h: mk.p, ts: c.updated_at };
        if (local === c.data) { m[k] = { h: hash(local), ts: c.updated_at }; return; }
        if (local === null) { if (ls.set(k, c.data)) { m[k] = { h: hash(c.data), ts: c.updated_at }; out.applied.push(g); } return; }
        var localChanged = !mk || mk.h !== hash(local), cloudNewer = !mk || tsn(mk.ts) !== tsn(c.updated_at);
        if (!localChanged && cloudNewer) { if (ls.set(k, c.data)) { m[k] = { h: hash(c.data), ts: c.updated_at }; out.applied.push(g); } }
        else if (localChanged && cloudNewer) {
          var useCloud = confirm(NAMES[g] + ': the cloud save (' + when(c.updated_at) + ') is different from the one on this device.\n\nOK = use the cloud save\nCancel = keep this device\'s save and replace the cloud one');
          if (useCloud) { if (ls.set(k, c.data)) { m[k] = { h: hash(c.data), ts: c.updated_at }; out.applied.push(g); } }
          else { m[k] = { h: mk ? mk.h : '', ts: c.updated_at }; out.kept.push(g); }
        }
      });
    });
    saveMeta(m);
    return out;
  }

  var stale = false, pushing = false;
  function banner(text, actionText, action) {
    var b = document.getElementById('gm-sync-bar');
    if (!b) {
      b = document.createElement('div'); b.id = 'gm-sync-bar';
      b.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;z-index:99999;background:#141414;color:#fff3d1;border:3px solid #ffcf33;padding:10px 12px;font:600 14px/1.3 system-ui,sans-serif;display:flex;gap:10px;align-items:center;justify-content:space-between';
      document.body.appendChild(b);
    }
    b.innerHTML = ''; var s = document.createElement('span'); s.textContent = text; b.appendChild(s);
    if (actionText) { var a = document.createElement('button'); a.textContent = actionText; a.style.cssText = 'background:#ffcf33;color:#141414;border:0;padding:8px 12px;font:700 13px system-ui;cursor:pointer'; a.onclick = action; b.appendChild(a); }
  }

  // push what changed since the last sync. Refused if another device saved in between.
  var again = false;
  function push(games, unloading) {
    if (!enabled() || stale) return Promise.resolve();
    if (pushing) { if (unloading) again = true; return Promise.resolve(); }   // send the newer save right after this one
    var m = meta(), jobs = [];
    games.forEach(function (g) {
      GAMES[g].forEach(function (k) {
        var v = ls.get(k); if (v === null) return;
        if (m[k] && m[k].h === hash(v)) return;
        jobs.push({ k: k, v: v, base: m[k] ? m[k].ts : null });
      });
    });
    if (!jobs.length) return Promise.resolve();
    pushing = true;
    // Remember what is on its way, so a push whose answer gets lost isn't mistaken for another device's save
    jobs.forEach(function (j) { m[j.k] = m[j.k] || { h: '', ts: null }; m[j.k].p = hash(j.v); });
    saveMeta(m);
    return Promise.all(jobs.map(function (j) {
      return rpcAsync('gm_user_put', { p_game: j.k, p_data: j.v, p_base: j.base }, unloading).then(function (r) {
        var mm = meta();
        if (r && r.ok) { mm[j.k] = { h: hash(j.v), ts: r.ts }; saveMeta(mm); } else if (r) { stale = true; }
      }).catch(function () {});
    })).then(function () {
      pushing = false;
      if (again && !stale) { again = false; return push(games, unloading); }
      if (stale && !unloading) banner('Another device saved newer progress. Reload to pick it up.', 'Reload', function () { location.reload(); });
    });
  }

  var all = Object.keys(GAMES);
  takeReturn();
  window.GitmezSync = {
    configured: function () { return !!(CFG.url && CFG.anon); },
    enabled: enabled,
    user: function () { var s = sess(); return s ? { email: s.email, id: s.uid } : null; },
    justSignedIn: function () { try { var v = sessionStorage.getItem(FLAG); sessionStorage.removeItem(FLAG); return !!v; } catch (e) { return false; } },
    games: all,
    names: NAMES,
    signIn: function () { location.href = base() + '/auth/v1/authorize?provider=google&redirect_to=' + encodeURIComponent(location.origin + location.pathname); },
    signOut: function () { ls.del(AUTH_LS); ls.del(META_LS); },
    syncNow: function () { var r = pull(all); stale = false; return push(all).then(function () { return r; }); }
  };

  (function start() {
    var g = here();
    if (!g || !enabled()) return;
    pull([g]);
    setInterval(function () { push([g]); }, PUSH_EVERY);
    // Games write their last save when the page is hidden or closed. These listeners are added after
    // the game has set up its own, so the game saves first and the newest save is what gets sent.
    var late = function () {
      setTimeout(function () {
        document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') push([g], true); });
        window.addEventListener('pagehide', function () { push([g], true); });
      }, 0);
    };
    if (document.readyState === 'complete') late(); else window.addEventListener('load', late);
  })();
})();
