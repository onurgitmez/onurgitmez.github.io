/* gitmez.com cloud save sync. One tiny script shared by every game.
   Saves stay in localStorage as always; this copies them to Supabase under a private sync key,
   and brings newer ones back before the game starts. Inactive until a sync key is set. */
(function () {
  var CFG = window.GITMEZ_SYNC_CFG || { url: 'https://bhncvhsrwhujscltgydh.supabase.co', anon: 'sb_publishable_uF3xdajWxbmVk2Y-BuHE1A_lUJFqU3Z' };   // url and anon key of the Supabase project

  var GAMES = {
    civilization: ['civIdleSave'],
    factory: ['factory_v5', 'factoryOS_save'],
    tycoon: ['empireV1'],
    studio: ['silverscreen_v1'],
    music: ['goldengroove_v2'],
    farming: ['farm_v8'],
    catch: ['pokeCatcherSave']
  };
  var NAMES = { civilization: 'Civilization Clicker', factory: 'Factory OS', tycoon: 'Mega Tycoon', studio: 'Silver Screen Studio', music: 'Golden Groove Studio', farming: 'Farming', catch: 'PokéCatch' };
  var KEY_LS = 'gitmez_sync_key', META_LS = 'gitmez_sync_meta';
  var PUSH_EVERY = 15000;

  var ls = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  var syncKey = function () { return ls.get(KEY_LS) || ''; };
  var enabled = function () { return !!(CFG.url && CFG.anon && syncKey().length >= 16); };
  var meta = function () { try { return JSON.parse(ls.get(META_LS) || '{}'); } catch (e) { return {}; } };
  var saveMeta = function (m) { ls.set(META_LS, JSON.stringify(m)); };
  function hash(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h + ':' + s.length; }
  function here() {
    var seg = location.pathname.split('/').filter(Boolean);
    for (var i = 0; i < seg.length; i++) if (GAMES[seg[i]]) return seg[i];
    return null;
  }
  function gameOf(lsKey) { for (var g in GAMES) if (GAMES[g].indexOf(lsKey) > -1) return g; return null; }
  function headers() { var h = { 'Content-Type': 'application/json', apikey: CFG.anon }; if (CFG.anon.indexOf('eyJ') === 0) h.Authorization = 'Bearer ' + CFG.anon; return h; }
  function url(fn) { return CFG.url.replace(/\/$/, '') + '/rest/v1/rpc/' + fn; }

  // blocking call, used only to pull before a game starts so it never loads a stale save
  function rpcSync(fn, body) {
    try {
      var x = new XMLHttpRequest();
      x.open('POST', url(fn), false);
      var h = headers(); for (var k in h) x.setRequestHeader(k, h[k]);
      x.send(JSON.stringify(body));
      if (x.status >= 200 && x.status < 300) return JSON.parse(x.responseText);
    } catch (e) {}
    return null;
  }
  function rpcAsync(fn, body, keepalive) {
    return fetch(url(fn), { method: 'POST', headers: headers(), body: JSON.stringify(body), keepalive: !!keepalive })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); });
  }

  function tsn(t) { return new Date(t).getTime(); }
  function when(ts) { try { return new Date(ts).toLocaleString(); } catch (e) { return ts; } }

  // pull the cloud copy of the given games into localStorage. Returns a list of what changed.
  function pull(games) {
    var out = { applied: [], kept: [], failed: false };
    if (!enabled()) return out;
    var m = meta();
    games.forEach(function (g) {
      var rows = rpcSync('gm_get', { p_key: syncKey(), p_games: GAMES[g] });
      if (rows === null) { out.failed = true; return; }
      var byKey = {}; rows.forEach(function (r) { byKey[r.game] = r; });
      GAMES[g].forEach(function (k) {
        var c = byKey[k], local = ls.get(k), mk = m[k];
        if (!c) return;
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

  var stale = false, pushing = false, timer = null;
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

  // push whatever changed since the last sync. Optimistic: refuses if another device saved in between.
  function push(games, unloading) {
    if (!enabled() || stale || pushing) return Promise.resolve();
    var m = meta(), jobs = [];
    games.forEach(function (g) {
      GAMES[g].forEach(function (k) {
        var v = ls.get(k); if (v === null) return;
        if (m[k] && m[k].h === hash(v)) return;
        jobs.push({ g: g, k: k, v: v, base: m[k] ? m[k].ts : null });
      });
    });
    if (!jobs.length) return Promise.resolve();
    pushing = true;
    return Promise.all(jobs.map(function (j) {
      return rpcAsync('gm_put', { p_key: syncKey(), p_game: j.k, p_data: j.v, p_base: j.base }, unloading).then(function (r) {
        var mm = meta();
        if (r && r.ok) { mm[j.k] = { h: hash(j.v), ts: r.ts }; saveMeta(mm); }
        else if (r) { stale = true; }
      }).catch(function () {});
    })).then(function () {
      pushing = false;
      if (stale && !unloading) banner('Another device saved newer progress. Reload to pick it up.', 'Reload', function () { location.reload(); });
    });
  }

  function start() {
    var g = here();
    if (!g || !enabled()) return;
    pull([g]);
    var go = function () { push([g]); };
    timer = setInterval(go, PUSH_EVERY);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') push([g], true); });
    window.addEventListener('pagehide', function () { push([g], true); });
  }

  function randomKey() {
    var a = new Uint8Array(20), cs = 'abcdefghjkmnpqrstuvwxyz23456789', s = '';
    (window.crypto || window.msCrypto).getRandomValues(a);
    for (var i = 0; i < a.length; i++) { s += cs[a[i] % cs.length]; if (i % 5 === 4 && i < a.length - 1) s += '-'; }
    return s;
  }
  var all = Object.keys(GAMES);
  window.GitmezSync = {
    configured: function () { return !!(CFG.url && CFG.anon); },
    enabled: enabled,
    key: syncKey,
    games: all,
    names: NAMES,
    create: function () { var k = randomKey(); ls.set(KEY_LS, k); saveMeta({}); return k; },
    connect: function (k) {
      k = String(k || '').trim().toLowerCase();
      if (k.replace(/-/g, '').length < 16) return null;
      ls.set(KEY_LS, k); saveMeta({});
      return pull(all);
    },
    disconnect: function () { ls.del(KEY_LS); ls.del(META_LS); },
    syncNow: function () { var r = pull(all); stale = false; return push(all).then(function () { return r; }); }
  };
  start();
})();
