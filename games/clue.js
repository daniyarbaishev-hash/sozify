/* «Где и чем?» (Clue). Places and weapons are in clue-data.js; texts in texts.js.
   The host picks 6 places and 6 weapons (from the list or typed) and a secret answer.
   The answer stays on the host's phone; the shared state keeps only its hash, so every team can check a guess.
   Teams: a 'pick' event {t: team}. Cross-outs: 'x' events {g, t, k: 'p0'..'w5', on}; the screen shows only my team's.
   Guesses: 'guess' events {g, t, p, w, ok}. Right = the team wins, wrong = the team is out. ES5 for old iPhones. */
(function () {
  var R = window.ROOM, e = R.esc;
  var D = window.CLUE || { places: [], weapons: [] };
  var N = 6, TC = ['#2E6BE6', '#F28A1E', '#1FA06A', '#D6457F'];
  var LI = { en: 0, ru: 1, ky: 2 };
  var draft = null, own = null, ownText = { p: '', w: '' }, tab = 'p';
  var pend = {}, guess = null, busy = false, lastClear = 0;

  function st() { return R.data.room.state || {}; }
  function set() { return R.data.room.settings || {}; }
  function me() { return R.me.player; }
  function act() { return R.data.players.filter(function (p) { return p.active; }); }
  // the game master: who started the game; before that, whoever opened the room (the first to join).
  // Not the room host: the server hands the host to someone else while the host's phone is locked.
  function gm() {
    var id = st().gm, p = id && R.player(id);
    if (p && p.active) return id;
    var first = act().filter(function (q) { return !q.bot; })[0];
    return first ? first.id : R.data.room.host;
  }
  function isGm() { return gm() === me(); }
  function hidden() { return !!store('soz-clue-hide'); }
  function nTeams() { var n = +set().teams; return n >= 2 && n <= 4 ? n : 2; }
  function teamName(k) { return R.T.teamNames[k] || (R.T.team + ' ' + (k + 1)); }
  function teamTag(k) { return '<span class="cl-tm" style="--tc:' + TC[k] + '">' + e(teamName(k)) + '</span>'; }
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (x) { return null; } }

  // ---------- cards ----------
  function list(c) { return c === 'p' ? D.places : D.weapons; }
  function nameIn(c, it, lang) {
    if (!it) return '?';
    if (it.t) return it.t;
    var a = (list(c)[it.i] || '?').split('|');
    return a[LI[lang]] || a[0];
  }
  function nm(c, it) { return nameIn(c, it, R.lang); }
  // a small translation for newcomers, if the phone speaks another language
  function tr(c, it) {
    if (!it || it.t) return '';
    var d = SOZ.dev(); if (d === R.lang) return '';
    return '<small>' + e(nameIn(c, it, d)) + '</small>';
  }
  function same(a, b) { return a && b && (a.t ? a.t === b.t : a.i === b.i && !b.t); }

  // ---------- teams ----------
  function teamOf(id) {
    var ev = R.data.events, t = null;
    for (var i = 0; i < ev.length; i++) if (ev[i].kind === 'pick' && ev[i].player === id && ev[i].data && ev[i].data.t != null) t = ev[i].data.t;
    if (t == null && st().auto && st().auto[id] != null) t = st().auto[id];
    return t != null && t < nTeams() ? t : null;
  }
  function members(k) { return act().filter(function (p) { return p.id !== gm() && teamOf(p.id) === k; }); }
  function guesses() {
    var g = st().g, out = {};
    R.data.events.forEach(function (ev) {
      if (ev.kind === 'guess' && ev.data && ev.data.g === g && out[ev.data.t] == null) out[ev.data.t] = ev.data;
    });
    return out;
  }
  function winner() {
    var gs = guesses(), best = null;
    R.data.events.forEach(function (ev) {
      if (!best && ev.kind === 'guess' && ev.data && ev.data.g === st().g && ev.data.ok && gs[ev.data.t] === ev.data) best = ev.data;
    });
    return best;
  }
  function marks(k) {
    var g = st().g, m = {};
    R.data.events.forEach(function (ev) {
      if (ev.kind === 'x' && ev.data && ev.data.g === g && ev.data.t === k) m[ev.data.k] = !!ev.data.on;
    });
    return m;
  }
  function crossed(m) { var n = 0; for (var k in m) if (m[k]) n++; return n; }
  function liveTeams() { var a = []; for (var k = 0; k < nTeams(); k++) if (members(k).length) a.push(k); return a; }

  // ---------- the secret: a hash in the shared state, the answer on the host's phone ----------
  function hash(s) {
    var h1 = 0x811c9dc5, h2 = 0x1b873593;
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 16777619) >>> 0;
      h2 = Math.imul(h2 ^ c, 2246822507) >>> 0;
    }
    return h1.toString(36) + h2.toString(36);
  }
  function check(p, w) { var s = st(); return hash(s.salt + ':' + p + ':' + w) === s.h; }
  function ansKey() { return 'soz-clue-a-' + R.code + '-' + st().g; }

  // ---------- host setup (on the host's phone until «Start») ----------
  function loadDraft() {
    if (draft) return;
    draft = store('soz-clue-d-' + R.code) || { p: [], w: [], ap: null, aw: null };
    own = store('soz-clue-own') || { p: [], w: [] };
  }
  function saveDraft() { store('soz-clue-d-' + R.code, draft); store('soz-clue-own', own); }
  function redraw() {
    var y = window.scrollY, f = document.activeElement && document.activeElement.id;
    document.getElementById('app').innerHTML = R.games.clue.render();
    R.games.clue.after();
    if (f && document.getElementById(f)) document.getElementById(f).focus();
    window.scrollTo(0, y);
  }
  function toggleDraft(c, it) {
    var a = draft[c], at = -1;
    for (var i = 0; i < a.length; i++) if (same(a[i], it)) at = i;
    if (at >= 0) {
      a.splice(at, 1);
      var ak = c === 'p' ? 'ap' : 'aw';
      if (draft[ak] === at) draft[ak] = null; else if (draft[ak] > at) draft[ak]--;
    } else if (a.length >= N) { SOZ.toast(R.T.clFull); return; }
    else a.push(it);
    saveDraft(); redraw();
  }
  function randomDraft(c) {
    var free = [];
    for (var i = 0; i < list(c).length; i++) free.push(i);
    free = R.shuffle(free, Date.now() % 1000000 + 7);
    var a = draft[c];
    for (var j = 0; j < free.length && a.length < N; j++) {
      var it = { i: free[j] }, has = false;
      for (var q = 0; q < a.length; q++) if (same(a[q], it)) has = true;
      if (!has) a.push(it);
    }
    saveDraft(); redraw();
  }
  function addOwn(c) {
    var t = (ownText[c] || '').replace(/\s+/g, ' ').replace(/^ | $/g, '');
    if (!t) return;
    ownText[c] = '';
    if (own[c].indexOf(t) < 0) own[c].unshift(t);
    if (draft[c].length < N) {
      var has = false; draft[c].forEach(function (x) { if (x.t === t) has = true; });
      if (!has) draft[c].push({ t: t });
    } else SOZ.toast(R.T.clFull);
    saveDraft(); redraw();
  }
  function removeOwn(c, t) {
    own[c] = own[c].filter(function (x) { return x !== t; });
    for (var i = 0; i < draft[c].length; i++) if (draft[c][i].t === t) { toggleDraft(c, draft[c][i]); return; }
    saveDraft(); redraw();
  }

  function setupHtml() {
    loadDraft();
    var T = R.T, h = '<div class="lbl">1 · ' + e(T.clStep1) + '</div>';
    h += '<div class="seg cl-tabs"><button data-cl-tab="p" class="' + (tab === 'p' ? 'on' : '') + '">' + e(T.clPlaces) + ' · ' + draft.p.length + '/' + N + '</button>' +
      '<button data-cl-tab="w" class="' + (tab === 'w' ? 'on' : '') + '">' + e(T.clWeapons) + ' · ' + draft.w.length + '/' + N + '</button></div>';
    var c = tab, a = draft[c];
    // chosen cards, in their order
    h += '<div class="cl-chosen">';
    for (var i = 0; i < N; i++) {
      h += a[i] ? '<button class="cl-chip on" data-cl-rm="' + i + '"><i>' + (i + 1) + '</i>' + e(nm(c, a[i])) + ' ×</button>' : '<span class="cl-chip empty"><i>' + (i + 1) + '</i></span>';
    }
    h += '</div><div class="cl-row"><button class="cl-mini" id="cl-rand">⟳ ' + e(T.clRandom) + '</button>' +
      (a.length ? '<button class="cl-mini" id="cl-clear">' + e(T.clClear) + '</button>' : '') + '</div>';
    h += '<div class="cl-own"><input class="inp" id="cl-own-' + c + '" maxlength="40" autocomplete="off" placeholder="' + e(c === 'p' ? T.clOwnP : T.clOwnW) + '" value="' + e(ownText[c]) + '">' +
      '<button class="btn" id="cl-add">' + e(T.clAdd) + '</button></div>';
    // all cards to choose from: own ones first
    h += '<div class="cl-pool">';
    own[c].forEach(function (t) {
      var it = { t: t }, on = a.some(function (x) { return same(x, it); });
      h += '<span class="cl-chip own' + (on ? ' sel' : '') + '"><button data-cl-own="' + e(t) + '">' + e(t) + '</button><button class="del" data-cl-del="' + e(t) + '" aria-label="×">×</button></span>';
    });
    list(c).forEach(function (s, idx) {
      var it = { i: idx }, on = a.some(function (x) { return same(x, it); });
      h += '<button class="cl-chip' + (on ? ' sel' : '') + '" data-cl-add="' + idx + '">' + e(nm(c, it)) + '</button>';
    });
    h += '</div>';

    // the secret answer
    if (draft.p.length === N && draft.w.length === N) {
      h += '<div class="lbl">2 · ' + e(T.clStep2) + '</div>';
      if (hidden()) return h + hiddenBox(draft.ap != null && draft.aw != null);
      h += '<div class="box cl-secret"><p class="hint" style="margin-top:0">' + e(T.clStep2Hint) + '</p>';
      ['p', 'w'].forEach(function (cc) {
        var ak = cc === 'p' ? 'ap' : 'aw';
        h += '<div class="cl-sub">' + e(cc === 'p' ? T.clPlace : T.clWeapon) + '</div><div class="cl-pool">';
        draft[cc].forEach(function (it, i) {
          h += '<button class="cl-chip' + (draft[ak] === i ? ' ans' : '') + '" data-cl-ans="' + cc + i + '"><i>' + (i + 1) + '</i>' + e(nm(cc, it)) + '</button>';
        });
        h += '</div>';
      });
      h += '<button class="cl-mini" id="cl-randans">⟳ ' + e(T.clRandAns) + '</button>' +
        (draft.ap != null && draft.aw != null ? '<button class="cl-mini" id="cl-hide">' + e(T.clHide) + '</button>' : '') + '</div>';
    }
    return h;
  }

  function teamsHtml(canPick) {
    var T = R.T, h = '<div class="lbl">' + e(T.clTeams) + '</div><div class="teams">', mine = teamOf(me());
    for (var k = 0; k < nTeams(); k++) {
      var ms = members(k);
      h += (canPick ? '<button class="tm cl-tmb' + (mine === k ? ' on' : '') + '" data-cl-team="' + k + '"' : '<div class="tm"') + ' style="--tc:' + TC[k] + '"><b>' + e(teamName(k)) + (mine === k ? ' ✓' : '') + '</b>' +
        '<small>' + e(ms.length ? ms.map(function (p) { return p.name; }).join(', ') : T.clStEmpty) + '</small>' + (canPick ? '</button>' : '</div>');
    }
    h += '</div>';
    var none = act().filter(function (p) { return p.id !== gm() && teamOf(p.id) == null; });
    if (none.length) h += '<div class="sub" style="margin-top:8px">' + e(T.clNoTeam) + ': ' + e(none.map(function (p) { return p.name; }).join(', ')) + '<br><small>' + e(T.clAutoTeam) + '</small></div>';
    return h;
  }

  function lobby() {
    var T = R.T, h = '<div class="ttl">' + e(T.clue) + '</div>' + R.invite() + R.rulesLobbyBtn();
    if (isGm()) {
      loadDraft();
      h += '<div class="sub" style="margin-top:12px">' + e(T.clHostIs) + '</div>' + setupHtml() + teamsHtml(false);
      var ready = draft.p.length === N && draft.w.length === N && draft.ap != null && draft.aw != null;
      var players = act().filter(function (p) { return p.id !== gm(); }).length;
      h += '<button class="btn" id="cl-start"' + (ready && players ? '' : ' disabled') + '>' + e(T.start) + '</button>';
      if (!ready) h += '<div class="sub" style="text-align:center;margin-top:8px">' + e(T.clNeed) + '</div>';
      else if (!players) h += '<div class="sub" style="text-align:center;margin-top:8px">' + e(R.t('needPlayers', { n: 1 })) + '</div>';
      return h + R.botButton() + R.playerList();
    }
    h += '<div class="lbl">' + e(T.clPickTeam) + '</div>' + teamsHtml(true);
    return h + '<div class="sub" style="text-align:center;margin-top:18px">' + e(T.clWaitSetup) + '</div>';
  }

  function startGame() {
    loadDraft();
    var s = st(), g = (s.g || 0) + 1, salt = Math.random().toString(36).slice(2) + Date.now().toString(36);
    // players without a team go to the smallest teams
    var auto = {}, size = [];
    for (var k = 0; k < nTeams(); k++) size.push(members(k).length);
    act().forEach(function (p) {
      if (p.id === gm() || teamOf(p.id) != null) return;
      var best = 0; for (var j = 1; j < size.length; j++) if (size[j] < size[best]) best = j;
      auto[p.id] = best; size[best]++;
    });
    store('soz-clue-a-' + R.code + '-' + g, { p: draft.ap, w: draft.aw });
    R.setState('play', { g: g, gm: me(), p: draft.p, w: draft.w, salt: salt, h: hash(salt + ':' + draft.ap + ':' + draft.aw), auto: auto });
  }

  // the answer hidden: for a phone lying on the table
  function hiddenBox(chosen) {
    var T = R.T;
    return '<div class="box cl-hid"><p>🔒 ' + e(T.clHidden) + (chosen ? '' : ' · ' + e(T.clNotChosen)) + '</p><button class="btn alt" id="cl-show">' + e(T.clShow) + '</button></div>';
  }

  // ---------- the game ----------
  function card(c, i, opts) {
    var it = st()[c][i], cls = 'cl-card';
    if (opts.off) cls += ' off';
    if (opts.pick) cls += ' pick';
    if (opts.ans) cls += ' ans';
    return '<button class="' + cls + '"' + (opts.attr ? ' ' + opts.attr : '') + '><i>' + (i + 1) + '</i><b>' + e(nm(c, it)) + '</b>' + tr(c, it) + '<span class="cl-x">✕</span></button>';
  }
  function board(fn) {
    var T = R.T, h = '';
    ['p', 'w'].forEach(function (c) {
      h += '<div class="lbl">' + e(c === 'p' ? T.clPlaces : T.clWeapons) + '</div><div class="cl-grid">';
      for (var i = 0; i < N; i++) h += card(c, i, fn(c, i));
      h += '</div>';
    });
    return h;
  }
  function myMarks(k) {
    var m = marks(k);
    for (var key in pend) { if (m[key] === pend[key]) delete pend[key]; else m[key] = pend[key]; }
    return m;
  }

  function teamScreen(k) {
    var T = R.T, s = st(), gs = guesses(), mine = gs[k], m = myMarks(k), h = '';
    h += '<div class="cl-me" style="--tc:' + TC[k] + '">' + e(T.clYourTeam) + ': <b>' + e(teamName(k)) + '</b></div>';
    for (var t in gs) if (+t !== k && !gs[t].ok) h += '<div class="sp-note sp-notspy">' + e(R.t('clTeamOut', { t: teamName(+t) })) + '</div>';
    if (mine && !mine.ok) {
      h += '<div class="big-msg" style="color:#E23B3F">' + e(T.clOut) + '</div>' +
        '<div class="box"><p>' + e(R.t('clOutGuess', { p: nm('p', s.p[mine.p]), w: nm('w', s.w[mine.w]) })) + '</p><p class="hint">' + e(T.clOutWatch) + '</p></div>';
      return h + '<div class="cl-dim">' + board(function (c, i) { return { off: m[c + i] }; }) + '</div>';
    }
    if (guess) {
      h += '<div class="box cl-gbox"><p><b>' + e(T.clGuessTitle) + '</b></p>' +
        '<p>' + e(T.clPlace) + ': <b>' + (guess.p != null ? e(nm('p', s.p[guess.p])) : '<span class="cl-q">' + e(T.clChoose) + '</span>') + '</b><br>' +
        e(T.clWeapon) + ': <b>' + (guess.w != null ? e(nm('w', s.w[guess.w])) : '<span class="cl-q">' + e(T.clChoose) + '</span>') + '</b></p></div>';
      h += board(function (c, i) { return { off: m[c + i], pick: guess[c] === i, attr: 'data-cl-g="' + c + i + '"' }; });
      h += '<div class="foulnote">' + e(T.clGuessWarn) + '</div>' +
        '<div class="acts"><button class="btn alt" id="cl-gno">' + e(T.clCancel) + '</button><button class="btn no" id="cl-gok"' + (guess.p != null && guess.w != null ? '' : ' disabled') + '>' + e(T.clCheck) + '</button></div>';
      return h;
    }
    var lp = 0, lw = 0;
    for (var i = 0; i < N; i++) { if (!m['p' + i]) lp++; if (!m['w' + i]) lw++; }
    h += '<div class="sub" style="margin-top:10px">' + e(T.clTapHint) + '</div>';
    h += board(function (c, i) { return { off: m[c + i], attr: 'data-cl-x="' + c + i + '"' }; });
    h += '<div class="sub" style="text-align:center;margin-top:14px">' + e(R.t('clLeft', { p: lp, w: lw })) + '</div>';
    return h + '<button class="btn" id="cl-ready">' + e(T.clReady) + '</button>';
  }

  function hostScreen() {
    var T = R.T, a = store(ansKey()), gs = guesses(), live = liveTeams(), h = '';
    h += '<div class="sub" style="margin-top:14px">' + e(T.clHostIs) + '</div>';
    var hide = hidden();
    if (a && hide) h += hiddenBox(true);
    else if (a) h += '<div class="box cl-secret"><h3>' + e(T.clHostAns) + '</h3><p><b>' + e(nm('p', st().p[a.p])) + '</b> + <b>' + e(nm('w', st().w[a.w])) + '</b></p>' +
      '<button class="cl-mini" id="cl-hide">' + e(T.clHide) + '</button></div>';
    else h += '<div class="box"><p class="hint" style="margin-top:0">' + e(T.clHostLost) + '</p></div>';
    var allOut = live.length && live.every(function (k) { return gs[k] && !gs[k].ok; });
    if (allOut) h += '<div class="sp-note sp-notspy">' + e(T.clAllOut) + '</div>';
    h += '<div class="lbl">' + e(T.clTeams) + '</div><div class="plist">';
    for (var k = 0; k < nTeams(); k++) {
      var ms = members(k); if (!ms.length && !gs[k]) continue;
      var stt = gs[k] ? (gs[k].ok ? T.clStWin : T.clStOut) : R.t('clStPlay', { n: crossed(marks(k)) });
      h += '<div class="pl">' + teamTag(k) + '<span class="nm" style="margin-left:8px">' + e(ms.map(function (p) { return p.name; }).join(', ')) + '<small>· ' + e(stt) + '</small></span></div>';
    }
    h += '</div>';
    h += board(function (c, i) { return { ans: a && !hide && a[c] === i }; });
    if (a) h += '<button class="btn' + (allOut ? '' : ' alt') + '" id="cl-reveal">' + e(T.clReveal) + '</button>';
    return h + R.playerList();
  }

  function endScreen(win, rev) {
    var T = R.T, s = st(), h = '';
    h += win ? '<div class="big-msg" style="color:' + TC[win.t] + '">' + e(R.t('clWin', { t: teamName(win.t) })) + '</div>' + '<div class="sub" style="text-align:center">' + e(members(win.t).map(function (p) { return p.name; }).join(', ')) + '</div>'
      : '<div class="big-msg">' + e(T.clNobody) + '</div>';
    var ans = win ? { p: win.p, w: win.w } : rev;
    if (ans) h += '<div class="box cl-secret" style="text-align:center"><h3>' + e(T.clAnswer) + '</h3><p><b>' + e(nm('p', s.p[ans.p])) + '</b> + <b>' + e(nm('w', s.w[ans.w])) + '</b></p></div>' +
      board(function (c, i) { return { ans: ans[c] === i }; });
    if (isGm()) h += '<button class="btn" id="cl-new">' + e(T.clNew) + '</button>';
    else h += '<div class="sub" style="text-align:center;margin-top:16px">' + e(T.waitNext) + '</div>';
    return h;
  }

  function play() {
    var T = R.T, s = st(), win = winner();
    if (win || s.reveal) return endScreen(win, s.reveal);
    if (isGm()) return hostScreen();
    var k = teamOf(me());
    if (k == null) return '<div class="ttl">' + e(T.clue) + '</div><div class="lbl">' + e(T.clPickTeam) + '</div>' + teamsHtml(true);
    return teamScreen(k);
  }

  // ---------- taps ----------
  function sendGuess() {
    var k = teamOf(me()), s = st();
    if (busy || k == null || guesses()[k] || !guess || guess.p == null || guess.w == null) return;
    busy = true;
    var g = guess; guess = null;
    R.event('guess', { g: s.g, t: k, p: g.p, w: g.w, ok: check(g.p, g.w) }).then(function () { busy = false; window.scrollTo(0, 0); });
  }

  document.addEventListener('click', function (ev) {
    if (!R.data || R.data.room.game !== 'clue') return;
    var el = ev.target;
    while (el && el !== document && !(el.getAttribute && (el.getAttribute('data-cl-x') || el.getAttribute('data-cl-g') || el.getAttribute('data-cl-team') ||
      el.getAttribute('data-cl-tab') || el.getAttribute('data-cl-add') || el.getAttribute('data-cl-rm') || el.getAttribute('data-cl-ans') ||
      el.getAttribute('data-cl-own') || el.getAttribute('data-cl-del')))) el = el.parentNode;
    if (!el || el === document) return;
    var a;
    if ((a = el.getAttribute('data-cl-x'))) {           // cross out / bring back
      var k = teamOf(me()); if (k == null) return;
      var on = !myMarks(k)[a];
      pend[a] = on;
      el.className = 'cl-card' + (on ? ' off' : '');
      R.event('x', { g: st().g, t: k, k: a, on: on });
      return;
    }
    if ((a = el.getAttribute('data-cl-g'))) {
      if (!guess) return;
      var c = a.charAt(0), i = +a.slice(1);
      guess[c] = guess[c] === i ? null : i; redraw(); return;
    }
    if ((a = el.getAttribute('data-cl-team'))) {
      if (teamOf(me()) !== +a) { el.disabled = true; R.event('pick', { t: +a }); }
      return;
    }
    if (!isGm()) return;
    loadDraft();
    if ((a = el.getAttribute('data-cl-tab'))) { tab = a; redraw(); return; }
    if ((a = el.getAttribute('data-cl-add'))) { toggleDraft(tab, { i: +a }); return; }
    if ((a = el.getAttribute('data-cl-rm'))) { toggleDraft(tab, draft[tab][+a]); return; }
    if ((a = el.getAttribute('data-cl-own'))) { toggleDraft(tab, { t: a }); return; }
    if ((a = el.getAttribute('data-cl-del'))) { removeOwn(tab, a); return; }
    if ((a = el.getAttribute('data-cl-ans'))) {
      var ak = a.charAt(0) === 'p' ? 'ap' : 'aw', n = +a.slice(1);
      draft[ak] = draft[ak] === n ? null : n; saveDraft(); redraw();
    }
  });

  R.games.clue = {
    render: function () {
      return R.data.room.status === 'lobby' || !st().p ? lobby() : play();
    },
    after: function () {
      var $ = function (id) { return document.getElementById(id); };
      function on(id, fn) { var b = $(id); if (b) b.onclick = fn; }
      on('cl-start', function () { this.disabled = true; startGame(); });
      on('cl-rand', function () { randomDraft(tab); });
      on('cl-clear', function () { draft[tab] = []; draft[tab === 'p' ? 'ap' : 'aw'] = null; saveDraft(); redraw(); });
      on('cl-randans', function () { draft.ap = Math.floor(Math.random() * N); draft.aw = Math.floor(Math.random() * N); saveDraft(); redraw(); });
      on('cl-add', function () { addOwn(tab); });
      var inp = $('cl-own-' + tab);
      if (inp) {
        inp.oninput = function () { ownText[tab] = this.value; };
        inp.onkeydown = function (ev) { if (ev.keyCode === 13) { ev.preventDefault(); addOwn(tab); } };
      }
      on('cl-hide', function () { store('soz-clue-hide', 1); redraw(); });
      on('cl-show', function () { try { localStorage.removeItem('soz-clue-hide'); } catch (x) {} redraw(); });
      on('cl-ready', function () { guess = { p: null, w: null }; redraw(); window.scrollTo(0, 0); });
      on('cl-gno', function () { guess = null; redraw(); });
      on('cl-gok', function () { this.disabled = true; sendGuess(); });
      on('cl-reveal', function () {
        var a = store(ansKey()); if (!a) return;
        this.disabled = true;
        var s = JSON.parse(JSON.stringify(st())); s.reveal = a; R.setState('end', s);
      });
      on('cl-new', function () {
        this.disabled = true;
        loadDraft(); draft.ap = null; draft.aw = null; saveDraft();
        pend = {}; guess = null;
        R.setState('lobby', { g: st().g || 0, gm: me() });
      });
    },
    // host: players who join during the game are marked «waiting»; here they can pick a team and play at once
    tick: function () {
      if (R.data.room.status === 'lobby' || NET.now() - lastClear < 5000) return;
      if (!act().some(function (p) { return p.waiting; })) return;
      lastClear = NET.now();
      var t = {}; act().forEach(function (p) { t[p.id] = 0; });
      R.call('set_teams', { p_teams: t }).then(R.refresh).catch(function () {});
    }
  };
})();
