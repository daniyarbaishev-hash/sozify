/* Room engine: join, live sync, host hand-over, timers. The game itself is in taboo.js / thief.js. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var code = ((location.search.match(/[?&]r=([A-Za-z]{4})/) || [])[1] || '').toUpperCase();
  // before the room is loaded (join screen, «no room»), speak the phone's language; the game itself uses the room's language
  function devLang() {
    var l = ''; try { l = localStorage.getItem('soz-lang') || ''; } catch (x) {}
    l = l || (navigator.language || '').slice(0, 2).toLowerCase();
    return l === 'ky' || l === 'ru' ? l : (l === 'kk' ? 'ru' : 'en');
  }
  var DEV = devLang();
  var R = window.ROOM = { code: code, data: null, me: null, T: TXT[DEV], lang: DEV, games: {} };
  var lastJson = '', busy = false, busyAt = 0, pending = false;

  R.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  };
  R.t = function (key, vars) {
    var s = R.T[key] || key;
    if (vars) for (var k in vars) s = s.split('{' + k + '}').join(vars[k]);
    return s;
  };
  R.player = function (id) {
    var p = R.data && R.data.players; if (!p) return null;
    for (var i = 0; i < p.length; i++) if (p[i].id === id) return p[i];
    return null;
  };
  R.online = function (p) { return p.active && (p.bot || (NET.now() - new Date(p.last_seen).getTime()) < 25000); };
  R.isHost = function () { return R.data && R.me && R.data.room.host === R.me.player; };
  R.call = function (fn, args) {
    args = args || {}; args.p_player = R.me.player; args.p_token = R.me.token;
    return NET.rpc(fn, args);
  };
  // write the shared state; on a clash with another phone, reload and let the screen catch up
  R.setState = function (status, state) {
    return R.call('set_state', { p_ver: R.data.room.ver, p_status: status, p_state: state })
      .then(function (v) { R.data.room.ver = v; R.data.room.state = state; if (status) R.data.room.status = status; refresh(); })
      .catch(function () { refresh(); });
  };
  R.event = function (kind, data) { return R.call('add_event', { p_kind: kind, p_data: data }).then(refresh).catch(refresh); };
  R.fmt = function (ms) {
    var s = Math.max(0, Math.ceil(ms / 1000)); var m = Math.floor(s / 60); s = s % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  };
  R.timer = function (ends) { return '<div class="timer" data-ends="' + ends + '">' + R.fmt(ends - NET.now()) + '</div>'; };
  R.shuffle = function (arr, seed) { // same order on every phone for the same seed
    var a = arr.slice(), s = seed >>> 0;
    function rnd() { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var x = a[i]; a[i] = a[j]; a[j] = x; }
    return a;
  };

  function game() { return R.games[R.data.room.game]; }

  function render() {
    if (!R.data) return;
    var json = JSON.stringify([R.data.room, R.data.players.map(function (p) { return [p.id, p.name, p.team, p.role, p.active, p.waiting, R.online(p)]; }), R.data.events.length]);
    if (json === lastJson && !R._force) return;
    R._force = 0;
    lastJson = json;
    var y = window.scrollY;
    var g = game();
    var focus = document.activeElement && document.activeElement.id;
    $('app').innerHTML = g.render(R);
    if (g.after) g.after(R);
    $('rulesbtn').style.display = '';
    if ($('rules-lobby')) $('rules-lobby').onclick = R.showRules;
    if (R.data.room.status === 'lobby') SOZ.tip($('qrbtn'), R.T.qrTip, 'soz-tip-roomqr');
    if (focus && $(focus)) $(focus).focus();
    window.scrollTo(0, y);
  }

  function refresh() {
    // a request cut off by a locked phone may never answer: after 8 s stop waiting for it
    if (busy && Date.now() - busyAt < 8000) { pending = true; return Promise.resolve(); }
    busy = true; busyAt = Date.now();
    return NET.load(code).then(function (d) {
      busy = false;
      if (!d.room) { noRoom(); return; }
      R.data = d; R.lang = d.room.lang; R.T = TXT[R.lang] || TXT.ky;
      document.documentElement.lang = R.lang === 'ky' ? 'ky' : R.lang;
      if (!R.player(R.me.player)) { NET.forget(code); location.reload(); return; }
      render();
      if (pending) { pending = false; refresh(); }
    }).catch(function () { busy = false; });
  }
  R.refresh = refresh;

  function tick() {
    var els = document.querySelectorAll('[data-ends]');
    for (var i = 0; i < els.length; i++) {
      var left = +els[i].getAttribute('data-ends') - NET.now();
      els[i].textContent = R.fmt(left);
      els[i].className = 'timer' + (left < 10000 ? ' low' : '');
      if (left < 0 && !els[i].getAttribute('data-done')) { els[i].setAttribute('data-done', 1); R._force = 1; render(); }
    }
    if (R.data && R.isHost() && game().tick) game().tick(R);
  }

  function noRoom() {
    $('app').innerHTML = '<div class="big-msg">' + R.esc(TXT[DEV].noRoom) + '</div><a class="btn alt" href="../" style="text-align:center;line-height:48px">' + R.esc(R.T.home) + '</a>';
  }

  function joinForm(msg) {
    var T = R.T;
    $('app').innerHTML = '<div class="ttl">' + R.esc(T.room) + ' ' + code + '</div>' +
      '<div class="lbl">' + R.esc(T.yourName) + '</div>' +
      '<input class="inp" id="jname" maxlength="24" autocomplete="off"><button class="btn" id="jgo">' + R.esc(T.join) + '</button><div class="err" id="jerr">' + R.esc(msg || '') + '</div>';
    $('jname').value = NET.name();
    $('jgo').onclick = function () {
      var nm = $('jname').value.trim(); if (!nm) { $('jname').focus(); return; }
      NET.name(nm); this.disabled = true;
      NET.rpc('join_room', { p_code: code, p_name: nm }).then(function (r) {
        NET.save(code, { player: r.player, token: r.token }); start();
      }).catch(function (e) {
        joinForm(/no_room/.test(e && e.message) ? TXT[DEV].noRoom : R.T.errNet);
      });
    };
  }

  function start() {
    R.me = NET.sess(code);
    if (!R.me) { joinForm(); return; }
    $('app').innerHTML = '<p class="sub" style="margin-top:30px">' + R.esc(R.T.loading) + '</p>';
    NET.sync().then(function () {
      R.call('heartbeat').catch(function (e) { if (/not_member/.test(e && e.message)) { NET.forget(code); joinForm(); } });
      refresh();
      NET.watch(code, function () { refresh(); });
      setInterval(refresh, 4000);                       // backup if live updates drop
      setInterval(function () { R.call('heartbeat').catch(function () {}); }, 8000);
      setInterval(tick, 250);
      // back from a locked screen: say «I'm here» and catch up right away
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) return;
        busy = false; R._force = 1;
        NET.sync().then(function () { R.call('heartbeat').then(refresh).catch(refresh); });
      });
    });
  }

  $('rcode').innerHTML = code ? 'Код <b>' + code + '</b>' : '';
  $('qrbtn').onclick = function (e) {
    e.stopPropagation();
    SOZ.openQr((R.T && R.T.scan) || 'Scan', location.origin + location.pathname + '?r=' + code, R.T && R.T.qrRoom);
  };
  // «?» in the header: the rules of this game, any time
  R.showRules = function () {
    if (!R.data) return;
    var T = R.T, ov = document.getElementById('rules-ov');
    if (!ov) { ov = document.createElement('div'); ov.id = 'rules-ov'; document.body.appendChild(ov); ov.onclick = function (e) { if (e.target === ov || e.target.id === 'rules-close') ov.className = 'ov rules-ov'; }; }
    var h = '<div class="qbox"><h3>' + R.esc(T.rulesTitle) + '</h3><ol>';
    GAME_RULES(T, R.data.room.game).forEach(function (r) { h += '<li>' + R.esc(r) + '</li>'; });
    ov.innerHTML = h + '</ol><button class="btn" id="rules-close">OK</button></div>';
    ov.className = 'ov rules-ov on';
  };
  $('rulesbtn').onclick = function (e) { e.stopPropagation(); R.showRules(); };
  // lobby pieces: how to invite friends, and a rules button
  R.invite = function () { return '<div class="invite">' + R.esc(R.t('invite', { code: code })) + '</div>'; };
  R.rulesLobbyBtn = function () { return '<button class="btn alt" id="rules-lobby" style="height:44px;font-size:15px">' + R.esc(R.T.rulesBtn) + '</button>'; };
  document.addEventListener('DOMContentLoaded', function () { if (!code) noRoom(); else start(); });

  // shared pieces used by both games
  R.playerList = function (opts) {
    opts = opts || {};
    var h = '<div class="plist">', host = R.data.room.host;
    R.data.players.forEach(function (p) {
      if (!p.active) return;
      h += '<div class="pl"><span class="dot' + (R.online(p) ? '' : ' off') + '"></span><span class="nm">' + R.esc(p.name) +
        (p.id === R.me.player ? '<small>(' + R.esc(R.T.you) + ')</small>' : '') +
        (p.id === host ? '<small>· ' + R.esc(R.T.host) + '</small>' : '') +
        (p.waiting ? '<small>· ' + R.esc(R.T.waiting) + '</small>' : '') +
        (opts.extra ? opts.extra(p) : '') + '</span>' +
        (R.isHost() && p.id !== R.me.player ? '<button class="x" data-kick="' + p.id + '">' + R.esc(R.T.kick) + ' ×</button>' : '') + '</div>';
    });
    return h + '</div>';
  };
  // test helper: host can fill the room with silent bots
  R.botButton = function () {
    return R.isHost() ? '<button class="btn alt" id="add-bot" style="height:44px;font-size:15px">' + R.esc(R.T.bot || '+ Bot') + '</button>' : '';
  };
  document.addEventListener('click', function (e) {
    if (e.target.id === 'add-bot') { e.target.disabled = true; R.call('add_bot').then(refresh).catch(refresh); return; }
    var k = e.target.getAttribute && e.target.getAttribute('data-kick');
    if (k) { e.target.disabled = true; R.call('kick', { p_target: k }).then(refresh).catch(refresh); }
  });
})();
