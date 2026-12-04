/* Find the Thief: roles with habits, secret cards, clues, open voting, checks. Host phone drives the phases. */
(function () {
  var R = window.ROOM, e = R.esc;
  var secretCache = {};

  function L(o) { return o[R.lang] || o.en; }
  // the place the host picked (office, plane, toi); the office is the default for old rooms
  function placeId() { var p = (R.data.room.settings || {}).place; return THIEF.places[p] ? p : 'office'; }
  function P() { return THIEF.places[placeId()]; }
  // texts: the common ones plus the ones this place changes
  var ptCache = {};
  function PT() {
    var k = placeId() + ':' + R.lang; if (ptCache[k] && ptCache[k]._base === R.T) return ptCache[k];
    var o = {}, x = P().txt[R.lang] || P().txt.en || {}, i;
    for (i in R.T) o[i] = R.T[i];
    for (i in x) o[i] = x[i];
    o._base = R.T; ptCache[k] = o; return o;
  }
  function pt(key, vars) { var t = PT()[key] || ''; for (var v in vars) t = t.split('{' + v + '}').join(vars[v]); return t; }
  function role(id) { var rs = P().roles; for (var i = 0; i < rs.length; i++) if (rs[i].id === id) return rs[i]; return null; }
  function roleName(id) { var r = role(id); return r ? L(r)[0] : '—'; }
  function habit(id) { var r = role(id); return r ? L(r)[1] : ''; }
  function clueOf(id) { var r = role(id); return r ? L(r)[2] : ''; }
  function st() { return R.data.room.state || {}; }
  function set() { return R.data.room.settings || {}; }
  function act() { return R.data.players.filter(function (p) { return p.active && !p.waiting; }); }
  function inList(a, id) { return (a || []).indexOf(id) > -1; }
  function copy(o) { return JSON.parse(JSON.stringify(o)); }
  function evs(kind) { return R.data.events.filter(function (x) { return x.kind === kind; }); }

  function secret(cb) {
    var g = st().g; if (secretCache[g] !== undefined) return secretCache[g];
    secretCache[g] = null;
    R.call('get_secret').then(function (d) { secretCache[g] = d || false; R._force = 1; R.refresh(); }).catch(function () { delete secretCache[g]; });
    return null;
  }

  // ---------- lobby ----------
  function lobby() {
    var T = PT(), players = act(), me = R.player(R.me.player), taken = {};
    players.forEach(function (p) { if (p.role) taken[p.role] = p.id; });
    var h = '<div class="ttl">' + e(T.thief) + ' · ' + e(T['place_' + placeId()]) + '</div><div class="sub">' + e(T.story) + '</div>' + R.invite() + R.rulesLobbyBtn() +
      '<div class="lbl">' + e(T.pickRole) + '</div><div class="roles">';
    P().roles.forEach(function (r) {
      var who = taken[r.id], mine = who === R.me.player;
      h += '<button class="role' + (mine ? ' mine' : who ? ' taken' : '') + '" data-role="' + r.id + '"' + (who && !mine ? ' disabled' : '') + '>' +
        e(L(r)[0]) + '<small>' + (who ? e((R.player(who) || {}).name) : '') + '</small></button>';
    });
    h += '</div><div class="lbl">' + e(T.players) + ' · ' + players.length + '</div>' +
      R.playerList({ extra: function (p) { return p.role ? '<small>· ' + e(roleName(p.role)) + '</small>' : ''; } });
    if (R.isHost()) {
      h += '<button class="btn" id="th-intro"' + (players.length < 5 ? ' disabled' : '') + '>' + e(T.start) + '</button>';
      if (players.length < 5) h += '<div class="sub" style="margin-top:8px">' + e(R.t('needPlayers', { n: 5 })) + '</div>';
      h += R.botButton();
    } else h += '<div class="box"><p>' + e(T.waitHost) + '</p></div>';
    return h;
  }

  // ---------- intro: everyone tells about themselves and their habit ----------
  function intro() {
    var T = PT(), me = R.player(R.me.player);
    var h = '<div class="ttl">' + e(T.introTitle) + '</div><div class="sub">' + e(T.introHint) + '</div>';
    if (me && me.role) h += '<div class="box"><h3>' + e(T.yourRole) + '</h3><p><b>' + e(roleName(me.role)) + '</b></p><div class="hint">' + e(T.habit) + ': ' + e(habit(me.role)) + '</div></div>';
    h += '<div class="plist">';
    act().forEach(function (p) {
      h += '<div class="pl" style="align-items:flex-start;padding:8px 0"><span class="dot' + (R.online(p) ? '' : ' off') + '" style="margin-top:7px"></span><span class="nm">' +
        (readyInfo().ids[p.id] ? '✓ ' : '') + e(p.name) + ' · <b>' + e(roleName(p.role)) + '</b><small style="display:block;margin:2px 0 0">' + e(habit(p.role)) + '</small></span></div>';
    });
    h += '</div>';
    var rd = readyInfo(), mine = rd.ids[R.me.player];
    h += '<div class="sub" style="margin-top:14px;text-align:center">' + e(R.t('readyCount', { n: rd.n, m: rd.m })) + '</div>';
    h += '<button class="btn' + (mine ? ' ok' : '') + '" id="th-ready"' + (mine ? ' disabled' : '') + '>' + (mine ? '✓ ' : '') + e(T.ready) + '</button>';
    if (R.isHost() && rd.n < rd.m) h += '<button class="btn alt" id="th-deal">' + e(T.startAnyway) + '</button>';
    return h;
  }
  // everyone presses "ready" after introductions; bots are always ready
  function readyInfo() {
    var g = st().g, ids = {}, n = 0, m = 0;
    R.data.events.forEach(function (x) { if (x.kind === 'ready' && x.data && x.data.g === g) ids[x.player] = 1; });
    act().forEach(function (p) { m++; if (p.bot || ids[p.id]) { n++; ids[p.id] = 1; } });
    return { ids: ids, n: n, m: m };
  }

  // ---------- secret card ----------
  function cardHtml(sec, open) {
    var T = PT();
    if (!sec) return '<div class="secret"><p>' + e(T.loading) + '</p></div>';
    if (!open) return '<div class="secret" id="th-card"><div class="big">' + e(T.cardTitle) + '</div><p>' + e(T.tapToSee) + '</p></div>';
    if (sec.thief) return '<div class="secret" id="th-card"><div class="big">' + e(T.thiefRole) + '</div><p>' + e(T.thiefText) + '</p></div>';
    return '<div class="secret" id="th-card"><div class="big">' + e(T.innocent) + '</div><p>' + e(T.innocentText) + ' <b>' + e(L(P().topics[sec.version])) + '</b></p></div>';
  }

  function clueBox(r) {
    var key = st().plan[r - 1];
    return '<div class="box"><h3>' + e(PT().clue) + '</h3><p>' + e(clueOf(key)) + '</p></div>';
  }
  function questionBox() {
    var s = st(), q = P().questions[s.qs[(s.qPos || 0) % s.qs.length]], t = L(q);
    return '<div class="box"><h3>' + e(PT().question) + '</h3><p>' + e(t[0]) + '</p><div class="hint">' + e(PT().answerLike) + ' ' + e(t[1]) + '</div>' +
      (R.isHost() ? '<button class="btn alt" id="th-newq" style="height:40px;font-size:14px;margin-top:12px">↻ ' + e(PT().newQuestion) + '</button>' : '') + '</div>';
  }

  // last vote of each voter in this round
  function tally(kind, r) {
    var s = st(), last = {};
    R.data.events.forEach(function (x) { if (x.kind === kind && x.data && x.data.r === r && x.data.g === s.g) last[x.player] = x.data; });
    return last;
  }
  function canVote(id) { var s = st(); return !inList(s.caught, id); }
  function targets() { var s = st(); return act().filter(function (p) { return !inList(s.caught, p.id) && !inList(s.cleared, p.id); }); }

  function topicChoice(id) {
    var sec = secret(), h = '<div class="box"' + (id ? ' id="' + id + '"' : '') + '><h3>' + e(PT().pickTopic) + '</h3>';
    ((sec && sec.options) || []).forEach(function (v) {
      h += '<button class="vote" data-guess="' + v + '"><span class="nm">' + e(L(P().topics[v])) + '</span></button>';
    });
    return h + '</div>';
  }
  // secret choice: from round 2, everyone gets the same-looking window at once
  function choiceDone() { try { return !!sessionStorage.getItem('soz-ch-' + R.code + '-' + st().g + '-' + st().round); } catch (x) { return !!R['_ch' + st().g + st().round]; } }
  function setChoiceDone() { try { sessionStorage.setItem('soz-ch-' + R.code + '-' + st().g + '-' + st().round, 1); } catch (x) { R['_ch' + st().g + st().round] = 1; } }
  function choiceModal() {
    var s = st(), sec = secret(), me = R.me.player, T = PT();
    if (s.phase !== 'clue' || s.round < 2 || !sec || choiceDone() || inList(s.caught, me)) return '';
    if (evs('guess').some(function (x) { return x.player === me; })) return '';
    var h = '<div class="ov on" style="z-index:15"><div class="qbox" style="width:min(340px,92vw);text-align:left;max-height:86vh;overflow:auto">' +
      '<h3 style="font-size:13px;color:#7D8494">' + e(T.secretChoice) + '</h3>';
    if (sec.thief) h += topicChoice().replace('<div class="box">', '<div>');
    else {
      h += '<p style="font-size:17px;margin:6px 0 4px">' + e(T.pickTitle) + '</p>';
      act().forEach(function (p) {
        if (p.id === me || inList(s.caught, p.id) || inList(s.cleared, p.id)) return;
        h += '<button class="vote" data-pick="' + p.id + '" style="color:#15213A;border-color:#D5D8DE"><span class="nm">' + e(p.name) + '</span></button>';
      });
    }
    return h + '<button class="btn alt" id="th-notsure" style="color:#15213A;border-color:#D5D8DE">' + e(T.notSure) + '</button></div></div>';
  }
  function over(s) { return s.ends && NET.now() > s.ends ? '' : ' alt'; }
  function overNote(s) { return s.ends && NET.now() > s.ends ? '<div class="sub" style="text-align:center;margin-top:10px">' + e(PT().timeUp) + '</div>' : ''; }
  // host moves to the next step only by pressing the button
  function advance() {
    var s = st();
    if (s.phase === 'clue') { var n = copy(s); n.phase = 'vote'; n.ends = NET.now() + (set().vote || 60) * 1000; R.setState('play', n); }
    else if (s.phase === 'vote') afterVote();
    else if (s.phase === 'last') { var m = copy(s); m.phase = 'confirm'; m.ends = NET.now() + 30000; R.setState('play', m); }
    else if (s.phase === 'confirm') afterConfirm();
  }

  function play() {
    var T = PT(), s = st(), me = R.me.player, h = '';
    if (s.phase === 'intro') return intro();
    var sec = secret();
    if (s.phase === 'card') {
      h += '<div class="ttl">' + e(T.cardTitle) + '</div>' + cardHtml(sec, R._cardOpen) + '<div class="sub" style="margin-top:12px">' + e(T.rules3) + '</div>';
      if (R.isHost()) h += '<button class="btn" id="th-round">' + e(T.round) + ' 1 →</button>';
      return h;
    }
    h += '<div class="rhead" style="margin-top:10px"><div class="sub" style="flex:1">' + e(T.round) + ' ' + s.round + ' / ' + s.rounds + '</div>' +
      '<button class="btn alt" id="th-mycard" style="width:auto;height:38px;margin:0;padding:0 14px;font-size:14px">' + e(T.myCard) + '</button></div>';
    if (R._peek) h += cardHtml(sec, true);
    var tgt = s.target && R.player(s.target);
    if (s.phase === 'clue') {
      h += R.timer(s.ends) + clueBox(s.round) + questionBox();
      h += overNote(s); if (R.isHost()) h += '<button class="btn' + over(s) + '" id="th-skip">' + e(T.vote) + ' →</button>';
    } else if (s.phase === 'vote') {
      var votes = tally('vote', s.round), counts = {}, names = {};
      for (var v in votes) { var t = votes[v].target; counts[t] = (counts[t] || 0) + 1; (names[t] = names[t] || []).push((R.player(v) || {}).name); }
      h += '<div class="ttl" style="font-size:22px">' + e(T.voteTitle) + '</div><div class="sub">' + e(T.changeVote) + '</div>' + R.timer(s.ends);
      var mine = votes[me] && votes[me].target, may = canVote(me);
      targets().forEach(function (p) {
        h += '<button class="vote' + (mine === p.id ? ' mine' : '') + '" data-vote="' + p.id + '"' + (p.id === me || !may ? ' disabled' : '') + '><span class="nm">' + e(p.name) +
          '<small>' + e(roleName(p.role)) + (names[p.id] ? ' · ← ' + e(names[p.id].join(', ')) : '') + '</small></span><span class="n">' + (counts[p.id] || '') + '</span></button>';
      });
      h += overNote(s); if (R.isHost()) h += '<button class="btn' + over(s) + '" id="th-skip">' + e(T.next) + ' →</button>';
    } else if (s.phase === 'tie' || s.phase === 'kept') {
      h += '<div class="big-msg">' + e(s.phase === 'tie' ? T.tie : T.notChecked) + '</div>';
      if (R.isHost()) h += '<button class="btn" id="th-next">' + e(T.next) + ' →</button>';
    } else if (s.phase === 'last') {
      h += '<div class="lbl" style="text-align:center">' + e(T.lastWord) + '</div><div class="big-msg" style="margin-top:4px">' + e(tgt ? tgt.name : '') + '</div>' +
        '<div class="sub" style="text-align:center">' + e(R.t('lastWordHint', { name: tgt ? tgt.name : '' })) + '</div>' + R.timer(s.ends);
      h += overNote(s); if (R.isHost()) h += '<button class="btn' + over(s) + '" id="th-skip">' + e(T.next) + ' →</button>';
    } else if (s.phase === 'confirm') {
      var cv = tally('confirm', s.round), yes = 0, no = 0;
      for (var c in cv) { if (cv[c].yes) yes++; else no++; }
      h += '<div class="big-msg">' + e(R.t('confirmQ', { name: tgt ? tgt.name : '' })) + '</div>' + R.timer(s.ends);
      var my = cv[me], dis = me === s.target || !canVote(me) ? ' disabled' : '';
      h += '<div class="acts"><button class="btn ' + (my && my.yes ? 'ok' : 'alt') + '" data-confirm="1"' + dis + '>' + e(T.yes) + ' · ' + yes + '</button>' +
        '<button class="btn ' + (my && !my.yes ? 'no' : 'alt') + '" data-confirm="0"' + dis + '>' + e(T.no) + ' · ' + no + '</button></div>';
      h += overNote(s); if (R.isHost()) h += '<button class="btn' + over(s) + '" id="th-skip">' + e(T.next) + ' →</button>';
    } else if (s.phase === 'checked') {
      h += '<div class="big-msg" style="color:' + (s.isThief ? '#E23B3F' : '#1FA06A') + '">' + e(R.t(s.isThief ? 'isThief' : 'isInnocent', { name: tgt ? tgt.name : '' })) + '</div>';
      if (s.isThief) {
        var g = evs('guess').filter(function (x) { return x.player === s.target; })[0];
        if (!g) {
          h += '<div class="sub" style="text-align:center">' + e(T.lastChance) + '</div>';
          if (me === s.target) h += topicChoice();
        } else h += '<div class="big-msg" style="font-size:22px">' + e(g.data.correct ? T.guessRight : T.guessWrong) + '</div>';
      }
      if (R.isHost()) h += '<button class="btn' + (s.isThief && !evs('guess').some(function (x) { return x.player === s.target; }) ? ' alt' : '') + '" id="th-next">' + e(T.next) + ' →</button>';
    }
    h += choiceModal();
    if (s.notice && s.notice.r === s.round) {
      var np = R.player(s.notice.player);
      h = '<div class="box" style="border-color:#E23B3F"><p><b>' + e(pt(s.notice.correct ? 'thiefHit' : 'thiefMissed', { name: np ? np.name : '' })) + '</b></p></div>' + h;
    }
    return h;
  }

  function end() {
    var T = PT(), s = st(), rev = evs('reveal')[0], h = '';
    var msg = s.result === 'team' ? T.teamWins : s.result === 'thieves' ? T.thievesWin : T.draw;
    h += '<div class="big-msg" style="color:' + (s.result === 'team' ? '#1FA06A' : s.result === 'thieves' ? '#E23B3F' : 'inherit') + '">' + e(msg) + '</div>';
    if (s.notice) { var np = R.player(s.notice.player); h += '<div class="sub" style="text-align:center">' + e(pt(s.notice.correct ? 'thiefHit' : 'thiefMissed', { name: np ? np.name : '' })) + '</div>'; }
    if (rev) {
      h += '<div class="box"><h3>' + e(T.thievesWere) + '</h3><p>' + (rev.data.thieves || []).map(function (id) {
        var p = R.player(id) || {}; return '<b>' + e(p.name) + '</b> · ' + e(roleName(p.role)) + (inList(s.caught, id) ? ' (' + e(T.caught) + ')' : '');
      }).join('<br>') + '</p></div><div class="box"><h3>' + e(T.topicWas) + '</h3><p>' + e(L(P().topics[rev.data.version])) + '</p></div>';
    }
    if (rev) {
      var th = rev.data.thieves || [], best = null;
      evs('pick').forEach(function (x) {
        if (x.data.g !== s.g || !inList(th, x.data.target) || inList(th, x.player)) return;
        if (!best || x.data.r < best.data.r) best = x;
      });
      h += '<div class="box"><h3>' + e(T.bestDetective) + '</h3><p>' + (best ? e(R.t('detective', { a: (R.player(best.player) || {}).name, r: best.data.r, b: (R.player(best.data.target) || {}).name })) : e(T.noDetective)) + '</p></div>';
    }
    if (R.isHost()) h += '<button class="btn" id="th-new">' + e(T.newGame) + '</button>';
    return h;
  }

  // ---------- host: moving between phases ----------
  function finish(result) {
    R.call('thief_reveal').then(function () { var s = copy(st()); s.phase = 'end'; s.result = result; R.setState('end', s); }).catch(R.refresh);
  }
  function nextRound() {
    var s = copy(st());
    if ((s.caught || []).length >= s.nThieves) return finish('team');
    if (s.round >= s.rounds) {
      var c = (s.caught || []).length;
      return finish(c >= s.nThieves ? 'team' : c === 0 ? 'thieves' : 'draw');
    }
    s.round++; s.qPos = (s.qPos || 0) + 1; s.phase = 'clue'; s.ends = NET.now() + (set().discuss || 120) * 1000; delete s.target; delete s.isThief;
    R.setState('play', s);
  }
  function afterVote() {
    var s = copy(st()), votes = tally('vote', s.round), counts = {}, top = null, best = 0, tie = false;
    for (var v in votes) { var t = votes[v].target; counts[t] = (counts[t] || 0) + 1; }
    for (var k in counts) { if (counts[k] > best) { best = counts[k]; top = k; tie = false; } else if (counts[k] === best) tie = true; }
    if (!top || tie) { s.phase = 'tie'; return R.setState('play', s); }
    s.phase = 'last'; s.target = top; s.ends = NET.now() + 30000; R.setState('play', s);
  }
  function afterConfirm() {
    var s = copy(st()), cv = tally('confirm', s.round), yes = 0, no = 0;
    for (var c in cv) { if (cv[c].yes) yes++; else no++; }
    // yes = "I believe"; the suspect is checked only if more people don't believe
    if (no <= yes) { s.phase = 'kept'; return R.setState('play', s); }
    R.call('thief_check', { p_target: s.target }).then(function (isThief) {
      s.phase = 'checked'; s.isThief = !!isThief;
      if (isThief) { if (!inList(s.caught, s.target)) s.caught.push(s.target); }
      else if (!inList(s.cleared, s.target)) s.cleared.push(s.target);
      R.setState('play', s);
    }).catch(R.refresh);
  }
  // a thief named a topic (with "I'm the thief!" or as the last chance)
  function handleGuesses() {
    var s = st(), todo = evs('guess').filter(function (x) { return !inList(s.handled, x.id); })[0];
    if (!todo) return false;
    var n = copy(s); n.handled = (n.handled || []).concat([todo.id]);
    if (s.phase !== 'checked') n.notice = { r: s.round, player: todo.player, correct: !!todo.data.correct };
    if (todo.data.correct) { R.setState('play', n).then(function () { finish('thieves'); }); return true; }
    if (!inList(n.caught, todo.player)) n.caught.push(todo.player);
    if (n.caught.length >= n.nThieves) { R.setState('play', n).then(function () { finish('team'); }); return true; }
    R.setState('play', n); return true;
  }

  function deal() {
    R.call('thief_start').then(function (r) {
      var present = act().map(function (p) { return p.role; }).filter(function (x) { return x && role(x); });
      var rounds = set().rounds || 3, seed = Date.now() % 100000;
      present = R.shuffle(present, seed);
      var plan = [];
      for (var i = 1; i <= rounds; i++) plan.push(present[(i - 1) % present.length] || 'guard');
      var qs = R.shuffle(P().questions.map(function (q, k) { return k; }), seed + 1);
      R._cardOpen = false;
      R.setState('play', { g: (st().g || 0) + 1, phase: 'card', nThieves: r.thieves, rounds: rounds, round: 0, plan: plan, qs: qs, caught: [], cleared: [], handled: [] });
    }).catch(function (err) { SOZ.toast(/need_5/.test(err && err.message) ? R.t('needPlayers', { n: 5 }) : PT().errNet); R.refresh(); });
  }

  R.games.thief = {
    render: function (R) {
      var s = R.data.room.status;
      return s === 'lobby' ? lobby() : s === 'end' ? end() : play();
    },
    after: function (R) {
      var on = function (id, fn) { var b = document.getElementById(id); if (b) b.onclick = function () { this.disabled = true; fn(); }; };
      on('th-intro', function () { R.setState('play', { g: st().g || 0, phase: 'intro' }); });
      on('th-deal', deal);
      on('th-round', function () { var s = copy(st()); s.round = 1; s.phase = 'clue'; s.ends = NET.now() + (set().discuss || 120) * 1000; R.setState('play', s); });
      on('th-next', nextRound);
      on('th-skip', advance);
      on('th-newq', function () { var s = copy(st()); s.qPos = (s.qPos || 0) + 1; R.setState('play', s); });
      on('th-ready', function () { R.event('ready', { g: st().g }); });
      var mc = document.getElementById('th-mycard');
      if (mc) mc.onclick = function () {
        R._peek = !R._peek; R._force = 1; R.refresh();
        clearTimeout(R._peekT); if (R._peek) R._peekT = setTimeout(function () { R._peek = false; R._force = 1; R.refresh(); }, 5000);
      };
      on('th-new', function () { R.setState('lobby', { g: st().g || 0 }); });
      var card = document.getElementById('th-card');
      if (card) card.onclick = function () {
        R._cardOpen = !R._cardOpen; R._force = 1; document.getElementById('app').innerHTML = R.games.thief.render(R); R.games.thief.after(R);
        clearTimeout(R._cardT); if (R._cardOpen) R._cardT = setTimeout(function () { R._cardOpen = false; var c = document.getElementById('th-card'); if (c) c.outerHTML = cardHtml(secret(), false); R.games.thief.after(R); }, 5000);
      };
      var bind = function (sel, fn) { var b = document.querySelectorAll(sel); for (var i = 0; i < b.length; i++) b[i].onclick = fn; };
      bind('[data-role]', function () {
        var id = this.getAttribute('data-role'), me = R.player(R.me.player);
        R.call('pick_role', { p_role: me && me.role === id ? null : id }).then(R.refresh).catch(function () { SOZ.toast(PT().roleTaken); R.refresh(); });
      });
      bind('[data-vote]', function () { var s = st(); R.event('vote', { g: s.g, r: s.round, target: this.getAttribute('data-vote') }); });
      bind('[data-confirm]', function () { var s = st(); R.event('confirm', { g: s.g, r: s.round, yes: this.getAttribute('data-confirm') === '1' }); });
      bind('[data-pick]', function () { var s = st(); setChoiceDone(); R.event('pick', { g: s.g, r: s.round, target: this.getAttribute('data-pick') }); });
      var ns = document.getElementById('th-notsure'); if (ns) ns.onclick = function () { setChoiceDone(); R._force = 1; R.refresh(); };
      bind('[data-guess]', function () {
        setChoiceDone();
        var all = document.querySelectorAll('[data-guess]'); for (var i = 0; i < all.length; i++) all[i].disabled = true;
        R._guessOpen = false; R.call('thief_guess', { p_version: this.getAttribute('data-guess') }).then(R.refresh).catch(R.refresh);
      });
      // a player without a role gets a free one when the game starts
      var me = R.player(R.me.player), s = st();
      if (R.data.room.status === 'play' && me && !me.role && !me.waiting && !R._autoRole) {
        R._autoRole = 1;
        var taken = act().map(function (p) { return p.role; }), free = P().roles.filter(function (r) { return taken.indexOf(r.id) < 0; });
        var pick = free[Math.floor(Math.random() * free.length)];
        if (pick) R.call('pick_role', { p_role: pick.id }).then(function () { R._autoRole = 0; R.refresh(); }).catch(function () { R._autoRole = 0; R.refresh(); });
      }
    },
    tick: function (R) {
      var s = st(); if (R.data.room.status !== 'play') return;
      var key = s.g + ':' + s.round + ':' + s.phase + ':' + R.data.room.ver;
      if (R._lastKey === key) return;
      if (handleGuesses()) { R._lastKey = key; return; }
      if (s.phase === 'intro') { var rd = readyInfo(); if (rd.m >= 5 && rd.n >= rd.m) { R._lastKey = key; deal(); } }
      // when a timer runs out, the screen only shows "time's up"; the host decides when to go on
      if (s.ends && NET.now() > s.ends && R._overShown !== key) { R._overShown = key; R._force = 1; R.refresh(); }
    }
  };
})();
