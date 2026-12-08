/* «Правда или действие» (Truth or Dare). Cards are in tod-cards.js.
   The game picks a player (at random, or the previous player picks the next one). Nobody goes twice
   until everyone has gone. The chosen player taps Truth or Dare, and the card shows on every phone.
   «?» on the card shows the card in the other two languages. Gender is a 'pick' event: {g: 'm'|'f'}.
   ES5 for old iPhones. */
(function () {
  var R = window.ROOM, e = R.esc;
  var C = window.TOD_CARDS || {};
  var busy = false, lastClear = 0;

  function st() { return R.data.room.state || {}; }
  function set() { return R.data.room.settings || {}; }
  function level() { var l = set().level; return C[l] ? l : 'easy'; }
  function order() { return set().order === 'pick' ? 'pick' : 'rand'; }
  function me() { return R.me.player; }
  function act() { return R.data.players.filter(function (p) { return p.active; }); }
  function ids(list) { return list.map(function (p) { return p.id; }); }
  function copy(o) { return JSON.parse(JSON.stringify(o)); }
  function name(id) { var p = R.player(id); return p ? p.name : '?'; }
  function gender(id) {
    var ev = R.data.events, g = null;
    for (var i = 0; i < ev.length; i++) if (ev[i].kind === 'pick' && ev[i].player === id && ev[i].data && ev[i].data.g) g = ev[i].data.g;
    return g;
  }
  // I may press for a player who is me, or (as host) for a player who is gone, offline or a bot
  function canAct(id) {
    if (id === me()) return true;
    if (!R.isHost()) return false;
    var p = R.player(id);
    return !p || !p.active || p.bot || !R.online(p);
  }
  function rnd(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  // ---------- rules of the game ----------
  // players who have not gone yet in this circle; if everyone has gone, a new circle starts
  function free(s, except) {
    var all = ids(act()), left = all.filter(function (id) { return s.done.indexOf(id) < 0 && id !== except; });
    if (!left.length) {
      s.done = []; s.circle = (s.circle || 1) + 1; s.note = 'circle';
      left = all.filter(function (id) { return id !== except; });
      if (!left.length) left = all;
    }
    return left;
  }
  // a card that fits: not used yet; «x» cards only if someone of the other sex is playing
  function draw(s, type) {
    var deck = C[level()][type], used = s.used[type], g = gender(s.cur), other = false;
    act().forEach(function (p) { var pg = gender(p.id); if (g && pg && pg !== g) other = true; });
    function fits(i) { return !deck[i].x || other; }
    var ok = [];
    for (var i = 0; i < deck.length; i++) if (used.indexOf(i) < 0 && fits(i) && i !== s.card) ok.push(i);
    if (!ok.length) {                                   // the deck is finished: start it again
      used.length = 0;
      for (var j = 0; j < deck.length; j++) if (fits(j) && j !== s.card) ok.push(j);
    }
    if (!ok.length) return s.card;
    var c = rnd(ok); used.push(c); return c;
  }
  function save(s) {
    if (busy) return; busy = true;
    R.setState('play', s).then(function () { busy = false; });
  }
  function startGame() {
    var a = ids(act());
    save({ g: (st().g || 0) + 1, phase: 'choose', cur: rnd(a), done: [], circle: 1, used: { t: [], d: [] }, card: -1 });
  }
  function choose(type) {
    var s = copy(st()); s.note = null; s.type = type; s.card = -1; s.card = draw(s, type); s.swapped = false; s.phase = 'card'; save(s);
  }
  function swap() {
    var s = copy(st()); s.card = draw(s, s.type); s.swapped = true; save(s);
  }
  // the player has gone (or is skipped): mark, then the next one
  function finish(skip) {
    var s = copy(st()), was = s.cur;
    s.note = null; s.type = null; s.card = -1;
    if (s.done.indexOf(was) < 0) s.done.push(was);
    if (order() === 'pick' && !skip) { s.phase = 'pick'; s.picker = was; save(s); return; }
    s.cur = rnd(free(s, was)); s.phase = 'choose'; save(s);
  }
  function pickNext(id) {
    var s = copy(st());
    free(s, s.picker);                          // starts a new circle here if everyone has gone
    s.cur = id; s.phase = 'choose'; s.picker = null; save(s);
  }

  // ---------- pieces ----------
  function head() {
    var T = R.T, s = st(), n = act().length;
    var h = '<div class="ttl">' + e(T.tod) + '</div><div class="sub">' +
      e(R.t('todLevelIs', { l: T['lv_' + level()], o: T['ord_' + order()] }));
    if (R.data.room.status !== 'lobby') h += ' · ' + e(R.t('todCircle', { n: s.circle || 1, a: Math.min(s.done.length, n), b: n }));
    return h + '</div>';
  }
  function genderBox(always) {
    var T = R.T, g = gender(me());
    if (g && !always) return '';
    return '<div class="box tod-gbox' + (g ? '' : ' need') + '"><h3>' + e(g ? T.todGender : T.todGenderNeed) + '</h3><div class="seg">' +
      '<button data-todg="m" class="' + (g === 'm' ? 'on' : '') + '">♂ ' + e(T.todM) + '</button>' +
      '<button data-todg="f" class="' + (g === 'f' ? 'on' : '') + '">♀ ' + e(T.todF) + '</button></div></div>';
  }
  function players() {
    var s = st(), T = R.T;
    return '<div class="lbl">' + e(T.players) + ' · ' + act().length + '</div>' + R.playerList({ extra: function (p) {
      var g = gender(p.id), h = g ? '<small>' + (g === 'm' ? '♂' : '♀') + '</small>' : '';
      if (R.data.room.status !== 'lobby' && s.done && s.done.indexOf(p.id) >= 0) h += '<small>· ' + e(T.todWent) + ' ✓</small>';
      return h;
    } });
  }
  function card() {
    var T = R.T, s = st(), c = C[level()][s.type][s.card];
    if (!c) return '';
    var txt = c[R.lang] || c.en;
    return '<div class="tod-card tod-' + s.type + '"><button class="ct-q" data-todq="1" aria-label="?">?</button>' +
      '<div class="tod-badge">' + e(s.type === 't' ? T.todTruth : T.todDare) + '</div>' +
      '<div class="tod-txt">' + e(txt) + '</div><div class="tod-who">' + e(name(s.cur)) + '</div></div>';
  }
  function offlineNote(id) {
    return id !== me() ? '<div class="sub" style="text-align:center;margin-top:14px">' + e(R.t('todOffline', { name: name(id) })) + '</div>' : '';
  }

  // ---------- screens ----------
  function lobby() {
    var T = R.T, a = act();
    var h = head() + R.invite() + R.rulesLobbyBtn() +
      '<div class="box"><p>' + e(T['ordHint_' + order()]) + '</p></div>' + genderBox(true) + players();
    if (R.isHost()) {
      h += '<button class="btn" id="tod-start"' + (a.length < 2 ? ' disabled' : '') + '>' + e(T.start) + '</button>';
      if (a.length < 2) h += '<div class="sub" style="text-align:center">' + e(R.t('needPlayers', { n: 2 })) + '</div>';
      h += R.botButton();
    } else h += '<div class="sub" style="text-align:center;margin-top:14px">' + e(T.waitHost) + '</div>';
    return h;
  }
  function chooseScreen() {
    var T = R.T, s = st(), h = head() + genderBox(false);
    if (s.note === 'circle') h += '<div class="sp-note sp-kept">' + e(T.todNewCircle) + '</div>';
    if (canAct(s.cur)) {
      h += '<div class="big-msg" style="font-size:24px">' + e(s.cur === me() ? T.todYourTurn : R.t('todTurnOf', { name: name(s.cur) })) + '</div>' + offlineNote(s.cur) +
        '<div class="acts"><button class="btn tod-bt" id="tod-t">' + e(T.todTruth) + '</button><button class="btn tod-bd" id="tod-d">' + e(T.todDare) + '</button></div>';
      if (s.cur !== me()) h += '<button class="btn alt" id="tod-skip">' + e(T.todSkipPlayer) + '</button>';
    } else h += '<div class="big-msg" style="font-size:24px">' + e(R.t('todChoosing', { name: name(s.cur) })) + '</div>';
    return h + players();
  }
  function cardScreen() {
    var T = R.T, s = st(), h = head() + genderBox(false) + card();
    if (canAct(s.cur)) {
      h += offlineNote(s.cur) + '<button class="btn ok" id="tod-done">' + e(T.todDone) + '</button>';
      if (!s.swapped) h += '<button class="btn alt" id="tod-swap">' + e(T.todSwap) + '</button>';
    } else h += '<div class="sub" style="text-align:center;margin-top:12px">' + e(R.t('todTurnOf', { name: name(s.cur) })) + '</div>';
    return h + players();
  }
  function pickScreen() {
    var T = R.T, s = st(), h = head() + genderBox(false);
    if (canAct(s.picker)) {
      var left = free(copy(s), s.picker);   // a copy: only to see who is free, nothing is saved here
      h += '<div class="big-msg" style="font-size:24px">' + e(T.todPickNext) + '</div>' + offlineNote(s.picker);
      left.forEach(function (id) { h += '<button class="vote" data-todnext="' + id + '"><span class="nm">' + e(name(id)) + '</span></button>'; });
    } else h += '<div class="big-msg" style="font-size:24px">' + e(R.t('todPicking', { name: name(s.picker) })) + '</div>';
    return h + players();
  }

  // ---------- translation pop-up ----------
  var LN = [['en', 'English'], ['ru', 'Русский'], ['ky', 'Кыргызча']];
  function showTrans() {
    var s = st(), c = C[level()][s.type] && C[level()][s.type][s.card], ov = document.getElementById('tod-ov');
    if (!c) return;
    if (!ov) { ov = document.createElement('div'); ov.id = 'tod-ov'; ov.className = 'ov'; document.body.appendChild(ov); }
    var h = '<div class="ct-mean"><button class="ct-x" data-todclose="1" aria-label="Close">×</button><div class="ct-lbl" style="margin-top:0">' + e(R.T.todTrans) + '</div>';
    LN.forEach(function (l) {
      if (l[0] === R.lang) return;
      h += '<div class="ct-lbl">' + l[1] + '</div><p class="ct-m">' + e(c[l[0]]) + '</p>';
    });
    ov.innerHTML = h + '</div>'; ov.className = 'ov on';
  }
  document.addEventListener('click', function (ev) {
    var el = ev.target, ov = document.getElementById('tod-ov');
    if (ov && ov.className === 'ov on' && (el === ov || (el.getAttribute && el.getAttribute('data-todclose')))) { ov.className = 'ov'; return; }
    if (el.getAttribute && el.getAttribute('data-todq')) { showTrans(); return; }
    var g = el.getAttribute && el.getAttribute('data-todg');
    if (g) { if (gender(me()) !== g) { el.disabled = true; R.event('pick', { g: g }); } return; }
    var nx = el.getAttribute && el.getAttribute('data-todnext');
    if (!nx && el.parentNode && el.parentNode.getAttribute) nx = el.parentNode.getAttribute('data-todnext');
    if (nx) { el.disabled = true; pickNext(nx); }
  });

  R.games.tod = {
    render: function () {
      if (R.data.room.status === 'lobby') return lobby();
      var p = st().phase;
      return p === 'card' ? cardScreen() : p === 'pick' ? pickScreen() : chooseScreen();
    },
    after: function () {
      function on(id, fn) { var b = document.getElementById(id); if (b) b.onclick = function () { this.disabled = true; fn(); }; }
      on('tod-start', startGame);
      on('tod-t', function () { choose('t'); });
      on('tod-d', function () { choose('d'); });
      on('tod-swap', swap);
      on('tod-done', function () { finish(false); });
      on('tod-skip', function () { finish(true); });
    },
    // host: players who joined during the game are marked «waiting»; in this game everyone plays at once
    tick: function () {
      if (R.data.room.status === 'lobby' || NET.now() - lastClear < 5000) return;
      var w = act().filter(function (p) { return p.waiting; });
      if (!w.length) return;
      lastClear = NET.now();
      var t = {}; act().forEach(function (p) { t[p.id] = 0; });
      R.call('set_teams', { p_teams: t }).then(R.refresh).catch(function () {});
    }
  };
})();
