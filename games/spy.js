/* «Шпион» (Spy). Locations and question ideas are in spy-data.js; texts in texts.js.
   The server deals the round (spy_start): who is a spy, the location, roles, the spy's list of 10 places.
   Everything else is shared state: the question chain, accusations, the spy's guess, the final vote, scores.
   The host's phone counts votes and closes each vote; nothing moves on by itself when the timer ends.
   ES5 for old iPhones. */
(function () {
  var R = window.ROOM, e = R.esc;
  var NROLES = 6;
  var secretCache = {}, ui = { accusing: false }, resolving = '';

  function st() { return R.data.room.state || {}; }
  function set() { return R.data.room.settings || {}; }
  function mode() { var m = set().mode; return m === 'list' || m === 'team' ? m : 'easy'; }
  function nSpies() { return set().spies || 1; }
  function minPlayers() { return nSpies() * 2 + 1; }
  function me() { return R.me.player; }
  function copy(o) { return JSON.parse(JSON.stringify(o)); }
  function name(id) { var p = R.player(id); return p ? p.name : '?'; }
  function parts(i) { var l = SPY.locations[i]; return ((l && (l[R.lang] || l.en)) || '?').split('|'); }
  function locName(i) { return parts(i)[0]; }
  function roleName(i, r) { return parts(i)[1 + r] || ''; }
  function qText(i) { var q = SPY.questions[i % SPY.questions.length]; return q[R.lang] || q.en; }
  function inRound(id) { return (st().players || []).indexOf(id) >= 0; }
  function isOut(id) { return (st().out || []).indexOf(id) >= 0; }
  function playing() { return (st().players || []).filter(function (id) { var p = R.player(id); return p && p.active && !isOut(id); }); }

  // my secret card for this round (from the server)
  function secret() {
    var k = st().g + '-' + st().round; if (secretCache[k] !== undefined) return secretCache[k];
    secretCache[k] = null;
    R.call('get_secret').then(function (d) { secretCache[k] = d || false; R._force = 1; R.refresh(); }).catch(function () { delete secretCache[k]; });
    return null;
  }

  // votes are events: the last vote of each player counts, so a vote can be changed until the count
  function votes(key) {
    var s = st(), out = {};
    R.data.events.forEach(function (ev) {
      if (ev.kind !== 'vote' || !ev.data || ev.data.g !== s.g || ev.data.r !== s.round || ev.data.a !== key) return;
      out[ev.player] = ev.data.v;
    });
    return out;
  }
  function voters(except) { return playing().filter(function (id) { return id !== except; }); }

  // ---------- pieces ----------
  function cardHtml() {
    var T = R.T, sec = secret();
    if (!R._spyCard) return '<div class="secret" id="sp-card"><div class="big">' + e(T.spMyCard) + '</div><p>' + e(T.spTapCard) + '</p></div>';
    if (!sec) return '<div class="secret" id="sp-card"><p>' + e(T.loading) + '</p></div>';
    var h = '<div class="secret" id="sp-card">';
    if (sec.spy) {
      h += '<div class="big" style="color:#D62B30">' + e(T.spYouSpy) + '</div>';
      if (sec.options) {
        h += '<p>' + e(T.spYouSpyList) + '</p><div class="sp-opts">' + sec.options.map(function (i) { return '<span>' + e(locName(i)) + '</span>'; }).join('') + '</div>';
      } else h += '<p>' + e(T.spYouSpyEasy) + '</p>';
      if (sec.mates && sec.mates.length) h += '<p>' + e(T.spMates) + ' <b>' + e(sec.mates.map(name).join(', ')) + '</b></p>';
    } else {
      h += '<p>' + e(T.spLocation) + '</p><div class="big">' + e(locName(sec.loc)) + '</div>';
      if (sec.role != null) h += '<p>' + e(T.spRole) + ': <b>' + e(roleName(sec.loc, sec.role)) + '</b></p>';
    }
    return h + '<p class="hint">' + e(T.spHideHint) + '</p></div>';
  }
  function timerHtml() {
    var s = st(), T = R.T;
    if (s.left != null) return '<div class="timer" style="opacity:.55">' + R.fmt(s.left) + '</div>';
    if (s.ends && NET.now() > s.ends) return '<div class="timer">0:00</div><div class="box"><p>' + e(T.spTimeUp) + '</p></div>';
    return s.ends ? R.timer(s.ends) : '';
  }
  function notice() {
    var n = st().notice, T = R.T; if (!n) return '';
    var txt = n.k === 'caught' ? R.t('spCaught', { name: name(n.t) }) : n.k === 'notspy' ? R.t('spNotSpy', { name: name(n.t) }) : T.spKept;
    return '<div class="sp-note sp-' + n.k + '">' + e(txt) + '</div>';
  }
  function pickList(attr, exclude) {
    var h = '<div class="sp-pick">';
    playing().forEach(function (id) { if (exclude.indexOf(id) < 0) h += '<button class="btn alt" ' + attr + '="' + id + '">' + e(name(id)) + '</button>'; });
    return h + '</div>';
  }
  function scoreTable(scores, pts) {
    var ids = Object.keys(scores || {}).sort(function (a, b) { return (scores[b] || 0) - (scores[a] || 0); });
    var h = '<div class="plist">';
    ids.forEach(function (id) {
      h += '<div class="pl"><span class="nm">' + e(name(id)) + '</span><b style="margin-left:auto">' + (scores[id] || 0) +
        (pts && pts[id] ? ' <small style="color:#1F9D61">+' + pts[id] + '</small>' : '') + '</b></div>';
    });
    return h + '</div>';
  }

  // ---------- screens ----------
  function lobby() {
    var T = R.T, act = R.data.players.filter(function (p) { return p.active; }), need = minPlayers();
    var h = '<div class="ttl">' + e(T.spy) + '</div>' + R.invite() + R.rulesLobbyBtn() +
      '<div class="box"><h3>' + e(T.spMode) + ': ' + e(T['spMode_' + mode()]) + ' · ' + e(T.spies) + ': ' + nSpies() + '</h3><p>' + e(T['spModeHint_' + mode()]) + '</p></div>' +
      '<div class="lbl">' + e(T.players) + ' · ' + act.length + '</div>' + R.playerList();
    if (R.isHost()) {
      h += '<button class="btn" id="sp-start"' + (act.length < need ? ' disabled' : '') + '>' + e(T.start) + '</button>';
      if (act.length < need) h += '<div class="sub" style="text-align:center">' + e(R.t('spMinPlayers', { n: need })) + '</div>';
      h += R.botButton();
    } else h += '<div class="sub" style="text-align:center;margin-top:14px">' + e(T.spWaitHost) + '</div>';
    return h;
  }

  function play() {
    var T = R.T, s = st(), id = me(), sec = secret(), h = '';
    h += '<div class="sub" style="margin-top:14px;text-align:center">' + e(R.t('spRound', { n: s.round })) + ' · ' + e(T['spMode_' + mode()]) + '</div>';
    h += timerHtml() + notice() + cardHtml();
    if (isOut(id)) return h + '<div class="box"><p>' + e(T.spOut) + '</p></div>' + R.playerList();

    // accusation picker (local, until a name is chosen)
    if (ui.accusing) return h + '<div class="lbl">' + e(T.spAccuseWho) + '</div>' + pickList('data-sp-acc', [id]) +
      '<button class="ct-cancel" id="sp-acc-cancel">' + e(T.spCancel) + '</button>';

    // the question chain
    h += '<div class="sp-chain">';
    if (!s.answerer) h += '<div class="sp-who">' + e(R.t('spAsks', { name: name(s.asker) })) + '</div>';
    else h += '<div class="sp-who">' + e(R.t('spAsksTo', { a: name(s.asker), b: name(s.answerer) })) + '</div>';
    h += '<div class="sp-q"><small>' + e(T.spQIdea) + '</small>' + e(qText(s.qi || 0)) + '</div>';
    if (id === s.asker) h += '<button class="ct-cancel" id="sp-newq">↻ ' + e(T.spChangeQ) + '</button>';
    if (!s.answerer && id === s.asker) h += '<div class="lbl">' + e(T.spWhoAsk) + '</div>' + pickList('data-sp-ask', [id, s.prev]);
    if (s.answerer && id === s.answerer) {
      h += '<div class="sp-turn">' + e(T.spYourAnswer) + '</div><div class="lbl">' + e(T.spAfterAnswer) + '</div>' + pickList('data-sp-ask', [id, s.asker]);
    }
    h += '</div>';

    // actions
    var used = (s.used || []).indexOf(id) >= 0;
    h += '<div class="acts">' + (used ? '<button class="btn alt" disabled>' + e(T.spAccUsed) + '</button>' : '<button class="btn no" id="sp-accuse">' + e(T.spAccuse) + '</button>') + '</div>';
    if (sec && sec.spy) h += '<button class="btn alt" id="sp-iamspy">' + e(T.spIamSpy) + '</button>';
    if (R.isHost()) h += '<button class="btn' + (s.ends && NET.now() > s.ends ? '' : ' alt') + '" id="sp-final">' + e(T.spFinalBtn) + ' →</button>';
    return h + R.playerList();
  }

  function voteBox(key, except, labels) {
    var T = R.T, v = votes(key), list = voters(except), y = 0, n = 0, mine = v[me()];
    list.forEach(function (id) { if (v[id] === 'y') y++; else if (v[id] === 'n') n++; });
    var h = '';
    if (list.indexOf(me()) >= 0) {
      h += '<div class="acts"><button class="btn' + (mine === 'n' ? ' no' : ' alt') + '" data-sp-vote="n">' + e(labels[1]) + '</button>' +
        '<button class="btn' + (mine === 'y' ? ' ok' : ' alt') + '" data-sp-vote="y">' + e(labels[0]) + '</button></div>';
    }
    h += '<div class="sub" style="text-align:center;margin-top:10px">' + e(R.t('spTally', { y: y, n: n, w: list.length - y - n })) + '</div>';
    // open vote: who said what
    h += R.playerList({ extra: function (p) { var x = v[p.id]; return x ? ' <small style="color:' + (x === 'y' ? '#1F9D61' : '#D62B30') + '">· ' + e(x === 'y' ? labels[0] : labels[1]) + '</small>' : ''; } });
    if (R.isHost()) h += '<button class="btn alt" id="sp-resolve">' + e(T.spResolve) + '</button>';
    return h;
  }

  function accuse() {
    var T = R.T, a = st().acc, h = timerHtml() + cardHtml();
    h += '<div class="big-msg" style="font-size:22px">' + e(R.t('spAccTitle', { a: name(a.by), b: name(a.target) })) + '</div>';
    if (me() === a.target) h += '<div class="sp-note sp-notspy">' + e(T.spAccYou) + '</div>';
    return h + voteBox('acc' + a.n, a.target, [T.spYes, T.spNo]);
  }

  function guess() {
    var T = R.T, gs = st().guess, h = timerHtml();
    h += '<div class="big-msg" style="font-size:22px">' + e(R.t('spGuessTitle', { name: name(gs.by) })) + '</div>';
    if (me() === gs.by) return h + '<div class="box"><p>' + e(T.spGuessYou) + '</p></div>' + cardHtml() + voteBox('guess' + gs.n, gs.by, [T.spGuessYes, T.spGuessNo]);
    return h + '<div class="sub" style="text-align:center">' + e(T.spGuessQ) + '</div>' + voteBox('guess' + gs.n, gs.by, [T.spGuessYes, T.spGuessNo]);
  }

  function finalVote() {
    var T = R.T, v = votes('final'), list = voters(null), h = cardHtml();
    h += '<div class="big-msg" style="font-size:22px">' + e(T.spFinalTitle) + '</div>';
    if (list.indexOf(me()) >= 0) {
      h += pickList('data-sp-final', [me()]);
      if (v[me()]) h += '<div class="sub" style="text-align:center">' + e(R.t('spFinalVoted', { name: name(v[me()]) })) + '</div>';
    }
    var tally = {}; list.forEach(function (id) { if (v[id]) tally[v[id]] = (tally[v[id]] || 0) + 1; });
    h += R.playerList({ extra: function (p) { return tally[p.id] ? ' <small style="color:#D62B30">· ' + tally[p.id] + '</small>' : ''; } });
    var w = list.filter(function (id) { return !v[id]; }).length;
    h += '<div class="sub" style="text-align:center">' + e(R.t('spVoted', { a: list.length - w, b: list.length })) + '</div>';
    if (R.isHost()) h += '<button class="btn alt" id="sp-resolve">' + e(T.spResolve) + '</button>';
    return h;
  }

  function result() {
    var T = R.T, s = st(), r = s.result || {}, rv = s.reveal || {};
    var h = '<div class="big-msg">' + e(r.winner === 'spy' ? T.spWinSpy : T.spWinTeam) + '</div>';
    h += '<div class="sub" style="text-align:center">' + e(R.t('spHow_' + r.how, { name: name(r.who) })) + '</div>';
    if (rv.loc != null) h += '<div class="box"><h3>' + e(T.spWasLoc) + '</h3><p><b style="font-size:22px">' + e(locName(rv.loc)) + '</b></p><h3 style="margin-top:10px">' + e(T.spWereSpies) + '</h3><p><b>' + e((rv.spies || []).map(name).join(', ')) + '</b></p></div>';
    h += '<div class="lbl">' + e(T.spTotal) + '</div>' + scoreTable(s.scores, s.pts);
    if (R.isHost()) h += '<button class="btn" id="sp-next">' + e(T.spNextRound) + '</button><button class="btn alt" id="sp-end">' + e(T.spEndGame) + '</button>';
    else h += '<div class="sub" style="text-align:center;margin-top:14px">' + e(T.spWaitHost) + '</div>';
    return h;
  }

  function end() {
    var T = R.T, s = st(), sc = s.scores || {}, best = null;
    for (var id in sc) if (best === null || sc[id] > sc[best]) best = id;
    var h = '<div class="big-msg">' + e(T.results) + '</div>';
    if (best !== null) h += '<div class="sub" style="text-align:center">' + e(R.t('spChampion', { name: name(best) })) + '</div>';
    h += scoreTable(sc);
    if (R.isHost()) h += '<button class="btn" id="sp-new">' + e(T.newGame) + '</button>';
    return h;
  }

  // ---------- host: deal, count votes, finish rounds ----------
  function rnd(n) { return Math.floor(Math.random() * n); }
  function deal(R) {
    var s = st(), firstRound = R.data.room.status === 'lobby';
    return R.call('spy_start', { p_spies: nSpies(), p_mode: mode(), p_nloc: SPY.locations.length, p_nroles: NROLES }).then(function () {
      return R.refresh();
    }).then(function () {
      var ids = R.data.players.filter(function (p) { return p.active; }).map(function (p) { return p.id; });
      var scores = firstRound ? {} : copy(s.scores || {});
      ids.forEach(function (id) { if (scores[id] == null) scores[id] = 0; });
      return R.setState('play', {
        g: firstRound ? (s.g || 0) + 1 : s.g, round: firstRound ? 1 : (s.round || 0) + 1, phase: 'play',
        players: ids, ends: NET.now() + (set().time || 480) * 1000, asker: ids[rnd(ids.length)], answerer: null, prev: null,
        qi: rnd(SPY.questions.length), used: [], out: [], scores: scores, accN: 0
      });
    }).catch(function (err) { SOZ.toast(/need_more/.test(err && err.message) ? R.T.spNeedMore : R.T.errNet); R.refresh(); });
  }
  function resume(s) { if (s.left != null) { s.ends = NET.now() + s.left; delete s.left; } s.phase = 'play'; delete s.acc; delete s.guess; return s; }
  function pause(s) { if (s.ends && s.left == null) { s.left = Math.max(0, s.ends - NET.now()); delete s.ends; } return s; }

  // the round is over: show the spies and the place, give points (world rules)
  function finish(winner, how, who) {
    var s = st();
    return R.call('spy_reveal').then(function (d) {
      var t = copy(st()), spies = (d && d.spies) || [], pts = {};
      (t.players || []).forEach(function (id) { pts[id] = 0; });
      if (winner === 'spy') spies.forEach(function (id) { if (!isOut(id)) pts[id] = (how === 'guess' && id === who) ? 4 : 2; });
      else (t.players || []).forEach(function (id) { if (spies.indexOf(id) < 0) pts[id] = (how === 'caught' && id === who) ? 2 : 1; });
      t.scores = t.scores || {};
      for (var id in pts) t.scores[id] = (t.scores[id] || 0) + pts[id];
      t.pts = pts; t.phase = 'result'; t.result = { winner: winner, how: how, who: who }; t.reveal = { spies: spies, loc: d && d.loc };
      delete t.acc; delete t.guess; delete t.left; delete t.ends;
      return R.setState('play', t);
    }).catch(R.refresh);
  }

  function resolve(R) {
    var s = st(), key = s.phase + (s.acc ? s.acc.n : '') + (s.guess ? s.guess.n : '') + '-' + s.round;
    if (resolving === key) return; resolving = key;
    var done = function () { setTimeout(function () { resolving = ''; }, 1500); };
    if (s.phase === 'accuse') {
      var a = s.acc, v = votes('acc' + a.n), list = voters(a.target), y = 0;
      list.forEach(function (id) { if (v[id] === 'y') y++; });
      if (y * 2 <= list.length) { var t0 = resume(copy(s)); t0.notice = { k: 'kept', t: a.target }; return R.setState('play', t0).then(done); }
      return R.call('spy_check', { p_target: a.target }).then(function (isSpy) {
        var t = copy(st());
        if (isSpy) {
          t.out = (t.out || []).concat([a.target]);
          if (t.out.length >= nSpies()) { R.data.room.state = t; return finish('team', 'caught', a.by).then(done); }
          t = resume(t); t.notice = { k: 'caught', t: a.target };
          if (t.asker === a.target || t.answerer === a.target) { var left = playing().filter(function (x) { return x !== a.target; }); t.asker = left[rnd(left.length)]; t.answerer = null; t.prev = null; }
        } else { t = resume(t); t.notice = { k: 'notspy', t: a.target }; }
        return R.setState('play', t).then(done);
      }).catch(function () { done(); R.refresh(); });
    }
    if (s.phase === 'guess') {
      var gv = votes('guess' + s.guess.n), gl = voters(s.guess.by), gy = 0, gn = 0;
      gl.forEach(function (id) { if (gv[id] === 'y') gy++; else if (gv[id] === 'n') gn++; });
      return finish(gy > gn ? 'spy' : 'team', gy > gn ? 'guess' : 'wrongguess', s.guess.by).then(done);
    }
    if (s.phase === 'final') {
      var fv = votes('final'), tally = {}, top = null, tie = false;
      voters(null).forEach(function (id) { if (fv[id]) tally[fv[id]] = (tally[fv[id]] || 0) + 1; });
      for (var k in tally) { if (top === null || tally[k] > tally[top]) { top = k; tie = false; } else if (tally[k] === tally[top]) tie = true; }
      if (top === null || tie) return finish('spy', 'finalmiss', null).then(done);
      return R.call('spy_check', { p_target: top }).then(function (isSpy) {
        return finish(isSpy ? 'team' : 'spy', isSpy ? 'final' : 'finalmiss', null);
      }).then(done).catch(function () { done(); R.refresh(); });
    }
    done();
  }
  // everybody has voted: the host's phone closes the vote by itself
  function allVoted() {
    var s = st();
    if (s.phase === 'accuse') { var v = votes('acc' + s.acc.n); return voters(s.acc.target).every(function (id) { return v[id]; }); }
    if (s.phase === 'guess') { var g = votes('guess' + s.guess.n); return voters(s.guess.by).every(function (id) { return g[id]; }); }
    if (s.phase === 'final') { var f = votes('final'); return voters(null).every(function (id) { return f[id]; }); }
    return false;
  }

  R.games.spy = {
    render: function (R) {
      var status = R.data.room.status;
      if (status === 'lobby') return lobby();
      if (status === 'end') return end();
      if (!inRound(me())) return '<div class="big-msg">' + e(R.T.spWaitRound) + '</div>' + R.playerList();
      var p = st().phase;
      return p === 'accuse' ? accuse() : p === 'guess' ? guess() : p === 'final' ? finalVote() : p === 'result' ? result() : play();
    },
    after: function (R) {
      var $ = function (id) { return document.getElementById(id); };
      var on = function (id, fn) { var b = $(id); if (b) b.onclick = fn; };
      var bind = function (sel, fn) { var b = document.querySelectorAll(sel); for (var i = 0; i < b.length; i++) b[i].onclick = fn; };
      var redraw = function () { R._force = 1; document.getElementById('app').innerHTML = R.games.spy.render(R); R.games.spy.after(R); };
      on('sp-start', function () { this.disabled = true; deal(R); });
      on('sp-next', function () { this.disabled = true; deal(R); });
      on('sp-end', function () { this.disabled = true; var t = copy(st()); t.phase = 'end'; R.setState('end', t); });
      on('sp-new', function () { this.disabled = true; R.setState('lobby', { g: st().g || 0 }); });
      on('sp-card', function () {
        R._spyCard = !R._spyCard; redraw();
        clearTimeout(R._spyCardT); if (R._spyCard) R._spyCardT = setTimeout(function () { R._spyCard = false; redraw(); }, 5000);
      });
      on('sp-newq', function () { var t = copy(st()); var q = t.qi; while (q === t.qi && SPY.questions.length > 1) q = rnd(SPY.questions.length); t.qi = q; R.setState('play', t); });
      bind('[data-sp-ask]', function () {
        var t = copy(st()), who = this.getAttribute('data-sp-ask');
        if (!t.answerer) t.answerer = who;   // the asker chooses who answers
        else { t.prev = t.asker; t.asker = me(); t.answerer = who; t.qi = rnd(SPY.questions.length); }   // the one who answered asks the next
        R.setState('play', t);
      });
      on('sp-accuse', function () { ui.accusing = true; redraw(); });
      on('sp-acc-cancel', function () { ui.accusing = false; redraw(); });
      bind('[data-sp-acc]', function () {
        ui.accusing = false; var t = pause(copy(st()));
        t.accN = (t.accN || 0) + 1; t.phase = 'accuse'; t.acc = { n: t.accN, by: me(), target: this.getAttribute('data-sp-acc') };
        t.used = (t.used || []).concat([me()]); delete t.notice;
        R.setState('play', t);
      });
      on('sp-iamspy', function () {
        var t = pause(copy(st())); t.accN = (t.accN || 0) + 1; t.phase = 'guess'; t.guess = { n: t.accN, by: me() }; delete t.notice;
        R.setState('play', t);
      });
      on('sp-final', function () { var t = pause(copy(st())); t.phase = 'final'; delete t.notice; R.setState('play', t); });
      bind('[data-sp-vote]', function () {
        var s = st(), key = s.phase === 'accuse' ? 'acc' + s.acc.n : 'guess' + s.guess.n;
        R.event('vote', { g: s.g, r: s.round, a: key, v: this.getAttribute('data-sp-vote') });
      });
      bind('[data-sp-final]', function () { var s = st(); R.event('vote', { g: s.g, r: s.round, a: 'final', v: this.getAttribute('data-sp-final') }); });
      on('sp-resolve', function () { this.disabled = true; resolve(R); });
    },
    tick: function (R) {
      var s = st(); if (R.data.room.status !== 'play') return;
      if ((s.phase === 'accuse' || s.phase === 'guess' || s.phase === 'final') && allVoted()) resolve(R);
    }
  };
})();
