/* Taboo: teams, turns, word cards. Host phone keeps time; every phone shows its own view. */
(function () {
  var R = window.ROOM, e = R.esc;
  var TC = ['#2E6BE6', '#F28A1E', '#1FA06A', '#D6457F'];
  var KINDS = { correct: 1, skip: 1 };   // these move to the next word; «foul» only flags the word

  function deck(R) {
    var list = (WORDS[R.lang] || WORDS.en).map(function (s) { var p = s.split('|'); return { w: p[0], t: p.slice(1) }; });
    return R.shuffle(list, R.data.room.state.seed || 1);
  }
  // first mark per word counts, so two phones pressing at once never count twice
  function marks(R, t) {
    var st = R.data.room.state, seen = {}, out = [];
    R.data.events.forEach(function (ev) {
      if (!KINDS[ev.kind] || !ev.data || ev.data.g !== st.g) return;
      if (t != null && ev.data.t !== t) return;
      var k = ev.data.t + ':' + ev.data.w; if (seen[k]) return; seen[k] = 1; out.push(ev);
    });
    return out;
  }
  // fouls: the other team flags the word on screen; the explainer still has to press «Skip» himself
  function fouls(R) {
    var st = R.data.room.state, out = {};
    R.data.events.forEach(function (ev) {
      if (ev.kind !== 'foul' || !ev.data || ev.data.g !== st.g) return;
      var k = ev.data.t + ':' + ev.data.w; if (!out[k]) out[k] = ev;
    });
    return out;
  }
  function teamOf(R, id) { return (R.data.room.state.teams || {})[id]; }
  function teamName(R, k) { return R.T.teamNames[k] || (R.T.team + ' ' + (k + 1)); }

  function stats(R) {
    var st = R.data.room.state, n = (st.nTeams || 2), teams = [], byPlayer = {};
    for (var i = 0; i < n; i++) teams.push({ k: i, ok: 0, skip: 0, foul: 0, members: [] });
    var F = fouls(R), d = deck(R), list = [];
    (st.order || []).forEach(function (id) { var tm = teams[teamOf(R, id)]; var p = R.player(id); if (tm && p) tm.members.push(p.name); });
    marks(R).forEach(function (ev) {
      var id = st.order[ev.data.t], tm = teams[teamOf(R, id)]; if (!tm) return;
      var fouled = F[ev.data.t + ':' + ev.data.w];
      if (fouled) {   // a fouled word never scores, even if «Correct» was pressed
        tm.foul++; list.push({ w: d[ev.data.w % d.length].w, name: (R.player(id) || {}).name || '?', ok: ev.kind === 'correct', k: teamOf(R, id) });
      } else if (ev.kind === 'correct') { tm.ok++; byPlayer[id] = (byPlayer[id] || 0) + 1; }
      else tm.skip++;
    });
    return { teams: teams, byPlayer: byPlayer, fouls: list };
  }
  function board(R) {
    var s = stats(R), h = '<div class="teams">';
    s.teams.forEach(function (t) {
      h += '<div class="tm" style="--tc:' + TC[t.k] + '"><b>' + e(teamName(R, t.k)) + '</b><div class="sc">' + t.ok + '</div><small>' + e(t.members.join(', ')) + '</small></div>';
    });
    return h + '</div>';
  }

  function lobby(R) {
    var T = R.T, st = R.data.room.settings || {}, act = R.data.players.filter(function (p) { return p.active; });
    var need = (st.teams || 2) * 2, h = '<div class="ttl">' + e(T.taboo) + '</div>' +
      '<div class="sub">' + e(T.teams) + ': ' + (st.teams || 2) + ' · ' + e(T.time) + ': ' + ((st.time || 60) / 60) + ' ' + e(T.min) + '</div>' +
      R.invite() + R.rulesLobbyBtn() +
      '<div class="lbl">' + e(T.players) + ' · ' + act.length + '</div>' + R.playerList();
    if (R.isHost()) {
      h += '<button class="btn" id="tb-start"' + (act.length < need ? ' disabled' : '') + '>' + e(T.start) + '</button>';
      if (act.length < need) h += '<div class="sub" style="margin-top:8px">' + e(R.t('needPlayers', { n: need })) + '</div>';
      h += R.botButton();
    } else h += '<div class="box"><p>' + e(T.waitHost) + '</p></div>';
    return h;
  }

  function current(R) {
    var st = R.data.room.state, used = marks(R, st.turn).length, d = deck(R);
    return { idx: st.startW + used, card: d[(st.startW + used) % d.length] };
  }

  function play(R) {
    var T = R.T, st = R.data.room.state, me = R.me.player, ex = st.order[st.turn], exP = R.player(ex) || { name: '?' };
    var exTeam = teamOf(R, ex), myTeam = teamOf(R, me), h = '';
    var head = '<div class="sub" style="margin-top:14px">' + e(T.nowExplains) + ': <b style="color:' + TC[exTeam] + '">' + e(exP.name) + '</b> · ' +
      e(teamName(R, exTeam)) + ' · ' + (st.turn + 1) + ' ' + e(T.of) + ' ' + st.order.length + '</div>';
    if (st.phase === 'ready') {
      if (me === ex) h += '<div class="big-msg">' + e(T.yourTurn) + '</div><div class="sub" style="text-align:center">' + e(T.explainHint) + '</div><button class="btn" id="tb-go">' + e(T.ready) + '</button>';
      else h += head + '<div class="big-msg" style="color:' + TC[exTeam] + '">' + e(exP.name) + '</div>';
      if (R.isHost() && me !== ex) h += '<button class="btn alt" id="tb-next">' + e(T.next) + ' →</button>';
      return h + board(R);
    }
    var cur = current(R), card = cur.card;
    h += head + R.timer(st.ends);
    var showWord = me === ex || (myTeam !== exTeam);
    if (showWord) {
      h += '<div class="wcard"><div class="w">' + e(card.w) + '</div><div class="tb"><div class="tbl">' + e(T.tabooNo) + '</div>' + card.t.map(function (x) { return '<div>' + e(x) + '</div>'; }).join('') + '</div></div>';
    }
    var isOver = NET.now() > st.ends;
    if (isOver) h += '<div class="big-msg" style="font-size:22px;margin-top:14px">' + e(T.turnOver) + '</div>';
    if (isOver && (me === ex || R.isHost())) h += '<button class="btn" id="tb-next">' + e(T.next) + ' →</button>';
    var flagged = fouls(R)[st.turn + ':' + cur.idx];
    if (me === ex && flagged) h += '<div class="foulnote">' + e(R.t('foulBanner', { skip: T.skip })) + '</div>';
    if (me === ex) h += '<div class="acts"><button class="btn mid" data-tb="skip">' + e(T.skip) + '</button><button class="btn ok" data-tb="correct">' + e(T.correct) + '</button></div>';
    else if (myTeam === exTeam) h += '<div class="big-msg" style="margin-top:40px">' + e(T.guessHint) + '</div>';
    else if (myTeam != null) h += '<div class="acts"><button class="btn no" data-tb="foul"' + (flagged ? ' disabled' : '') + '>' + e(flagged ? T.foulSent : T.foul) + '</button></div><div class="sub" style="margin-top:8px">' + e(T.watchHint) + '</div>';
    else h += '<div class="box"><p>' + e(T.waitNext) + '</p></div>';
    return h + board(R);
  }

  function end(R) {
    var T = R.T, s = stats(R), best = null;
    for (var id in s.byPlayer) if (!best || s.byPlayer[id] > s.byPlayer[best]) best = id;
    var teams = s.teams.slice().sort(function (a, b) { return b.ok - a.ok; });
    var h = '<div class="big-msg">' + e(T.results) + '</div>';
    teams.forEach(function (t) {
      h += '<div class="box" style="border-color:' + TC[t.k] + '"><h3 style="color:' + TC[t.k] + '">' + e(teamName(R, t.k)) + '</h3><p><b style="font-size:30px">' + t.ok + '</b> ' + e(T.guessed) +
        ' · ' + t.skip + ' ' + e(T.skipped) + ' · ' + t.foul + ' ' + e(T.fouls) + '</p><div class="hint" style="font-style:normal">' + e(t.members.join(', ')) + '</div></div>';
    });
    if (s.fouls.length) {
      h += '<div class="box"><h3>' + e(T.foulList) + '</h3>';
      s.fouls.forEach(function (f) { h += '<p><b>' + e(f.w) + '</b> · <span style="color:' + TC[f.k] + '">' + e(f.name) + '</span>' + (f.ok ? ' · <small>' + e(R.t('foulGuessed', { correct: T.correct })) + '</small>' : '') + '</p>'; });
      h += '</div>';
    }
    if (best) h += '<div class="box"><h3>' + e(T.bestPlayer) + '</h3><p><b>' + e((R.player(best) || {}).name) + '</b> · ' + s.byPlayer[best] + ' ' + e(T.guessed) + '</p></div>';
    if (R.isHost()) h += '<button class="btn" id="tb-new">' + e(T.newGame) + '</button>';
    return h;
  }

  function startGame(R) {
    var set = R.data.room.settings || {}, n = set.teams || 2;
    var act = R.shuffle(R.data.players.filter(function (p) { return p.active; }).map(function (p) { return p.id; }), Date.now() & 0xffffff);
    var teams = {}, byTeam = [];
    for (var i = 0; i < n; i++) byTeam.push([]);
    act.forEach(function (id, i) { teams[id] = i % n; byTeam[i % n].push(id); });
    var order = [], max = Math.max.apply(null, byTeam.map(function (t) { return t.length; }));
    for (var r = 0; r < max; r++) for (var k = 0; k < n; k++) if (byTeam[k][r]) order.push(byTeam[k][r]);
    var g = ((R.data.room.state || {}).g || 0) + 1;
    R.call('set_teams', { p_teams: teams }).then(function () {
      R.setState('play', { g: g, nTeams: n, teams: teams, order: order, turn: 0, phase: 'ready', startW: 0, seed: (Date.now() % 100000) + 1 });
    }).catch(R.refresh);
  }
  function nextTurn(R) {
    var st = R.data.room.state, used = marks(R, st.turn).length, s = JSON.parse(JSON.stringify(st));
    s.startW = st.startW + used; s.turn = st.turn + 1; s.phase = 'ready'; delete s.ends;
    if (s.turn >= st.order.length) { s.phase = 'end'; return R.setState('end', s); }
    return R.setState('play', s);
  }

  R.games.taboo = {
    render: function (R) {
      var s = R.data.room.status;
      return s === 'lobby' ? lobby(R) : s === 'end' ? end(R) : play(R);
    },
    after: function (R) {
      var b = document.getElementById('tb-start'); if (b) b.onclick = function () { this.disabled = true; startGame(R); };
      var n = document.getElementById('tb-new'); if (n) n.onclick = function () { this.disabled = true; R.setState('lobby', { g: (R.data.room.state.g || 0) }); };
      var go = document.getElementById('tb-go'); if (go) go.onclick = function () {
        this.disabled = true; var s = JSON.parse(JSON.stringify(R.data.room.state));
        s.phase = 'turn'; s.ends = NET.now() + ((R.data.room.settings || {}).time || 60) * 1000; R.setState('play', s);
      };
      var nx = document.getElementById('tb-next'); if (nx) nx.onclick = function () { this.disabled = true; nextTurn(R); };
      var acts = document.querySelectorAll('[data-tb]');
      for (var i = 0; i < acts.length; i++) acts[i].onclick = function () {
        var st = R.data.room.state, cur = current(R);
        var all = document.querySelectorAll('[data-tb]'); for (var j = 0; j < all.length; j++) all[j].disabled = true;
        R.event(this.getAttribute('data-tb'), { g: st.g, t: st.turn, w: cur.idx });
      };
    },
    tick: function () {}   // the timer only shows time; the explainer or host presses "Next"
  };
})();
