/* «Есть контакт» (Contact). Words are in contact-words.js.
   One player picks a secret word and opens its letters one by one; the rest play out loud.
   Anyone can start the next round and become the one who picks the word. ES5 for old iPhones. */
(function () {
  var R = window.ROOM, e = R.esc;
  var W = window.CONTACT_WORDS || [];
  var cand = null, candG = null, busy = false;

  function st(R) { return R.data.room.state || {}; }
  function phase(R) { return R.data.room.status === 'lobby' ? 'idle' : (st(R).phase || 'idle'); }
  function me(R) { return R.me.player; }
  function leaderGone(R) { var p = R.player(st(R).leader); return !p || !R.online(p); }

  // ---------- letters ----------
  function fontFor(n) { return n <= 8 ? 30 : n <= 10 ? 25 : n <= 12 ? 21 : 18; }
  // mode: 'all' = every letter bright, 'leader' = closed letters grey, 'players' = closed cells empty
  function tiles(word, open, mode) {
    var h = '<div class="ct-tiles" style="font-size:' + fontFor(word.length) + 'px">';
    for (var i = 0; i < word.length; i++) {
      var L = e(word.charAt(i).toUpperCase());
      if (mode === 'all' || i < open) h += '<span class="t t-on">' + L + '</span>';
      else if (mode === 'leader') h += '<span class="t t-off' + (i === open ? ' t-next" data-ct-open="1' : '') + '">' + L + '</span>';
      else h += '<span class="t t-empty"></span>';
    }
    return h + '</div>';
  }
  function card(R, idx, open, mode, withQ) {
    var word = W[idx].w, T = R.T;
    return '<div class="ct-card">' +
      (withQ ? '<button class="ct-q" data-ctq="' + idx + '" aria-label="?">?</button>' : '') +
      tiles(word, open, mode) +
      '<div class="ct-count">' + e(R.t('ctLetters', { n: word.length })) + '</div></div>';
  }
  function who(R) {
    var p = R.player(st(R).leader);
    return '<div class="sub" style="margin-top:14px">' + e(R.T.ctLeader) + ': <b style="color:var(--ink)">' + e(p ? p.name : '?') + '</b></div>';
  }
  function thinkBtn(R, label) { return '<button class="btn" id="ct-think">' + e(label) + '</button>'; }

  // ---------- screens ----------
  function idle(R) {
    var T = R.T, act = R.data.players.filter(function (p) { return p.active; });
    var h = '<div class="ttl">' + e(T.contact) + '</div><div class="box"><h3>' + e(T.ctRulesTitle) + '</h3><ol class="ct-rules">';
    T.ctRules.forEach(function (r) { h += '<li>' + e(r) + '</li>'; });
    h += '</ol></div>' + thinkBtn(R, T.ctThink);
    return h + '<div class="lbl">' + e(T.players) + ' · ' + act.length + '</div>' + R.playerList();
  }

  function pick(R) {
    var T = R.T, s = st(R);
    if (s.leader !== me(R)) {
      var p = R.player(s.leader);
      var h = '<div class="big-msg" style="font-size:22px">' + e(R.t('ctPicking', { name: p ? p.name : '?' })) + '</div>';
      if (leaderGone(R)) h += '<div class="sub" style="text-align:center">' + e(R.t('ctLeft', { name: p ? p.name : '?' })) + '</div>' + thinkBtn(R, T.ctNewRound);
      return h + R.playerList();
    }
    if (cand === null || candG !== s.g) { cand = randomWord(s.used); candG = s.g; }
    return who(R) + '<div id="ct-pick">' + card(R, cand, 0, 'all', true) + '</div>' +
      '<div class="acts"><button class="btn alt" id="ct-shuffle">' + e(T.ctShuffle) + '</button><button class="btn" id="ct-confirm">' + e(T.ctConfirm) + '</button></div>';
  }

  function play(R) {
    var T = R.T, s = st(R), h = who(R);
    if (s.leader === me(R)) {
      h += card(R, s.w, s.open, 'leader', true);
      h += '<div class="sub" style="text-align:center;margin-top:10px">' + e(s.open < W[s.w].w.length ? T.ctTapNext : '') + '</div>';
      h += '<button class="btn ok" id="ct-guessed">' + e(T.ctGuessed) + '</button>';
    } else {
      h += card(R, s.w, s.open, 'players', false);
      h += '<div class="sub" style="text-align:center;margin-top:10px">' + e(T.ctHint) + '</div>';
      if (leaderGone(R)) {
        var p = R.player(s.leader);
        h += '<div class="sub" style="text-align:center;margin-top:14px">' + e(R.t('ctLeft', { name: p ? p.name : '?' })) + '</div>' + thinkBtn(R, T.ctNewRound);
      }
    }
    return h + R.playerList();
  }

  function done(R) {
    var T = R.T, s = st(R);
    return who(R) + '<div class="big-msg" style="font-size:22px;margin-bottom:0">' + e(T.ctWordWas) + '</div>' +
      card(R, s.w, 0, 'all', true) + thinkBtn(R, T.ctNewRound) + R.playerList();
  }

  // ---------- actions ----------
  function randomWord(used) {
    used = used || [];
    var free = [];
    for (var i = 0; i < W.length; i++) if (used.indexOf(i) < 0 && i !== cand) free.push(i);
    if (!free.length) for (var j = 0; j < W.length; j++) if (j !== cand) free.push(j);
    return free[Math.floor(Math.random() * free.length)];
  }
  function save(R, s) {
    if (busy) return; busy = true;
    R.setState('play', s).then(function () { busy = false; }, function () { busy = false; });
  }
  function copy(R) { return JSON.parse(JSON.stringify(st(R))); }

  // ---------- meaning pop-up ----------
  var TABS = [['ru', 'RU'], ['ky', 'KG'], ['en', 'EN']];
  function tab() {
    var t = null; try { t = localStorage.getItem('soz-ct-tab'); } catch (x) {}
    return t || (R.lang === 'ky' || R.lang === 'ru' ? R.lang : 'en');
  }
  function showMeaning(idx, t) {
    var x = W[idx], T = R.T, ov = document.getElementById('ct-ov');
    if (!ov) { ov = document.createElement('div'); ov.id = 'ct-ov'; ov.className = 'ov'; document.body.appendChild(ov); }
    t = t || tab();
    var h = '<div class="ct-mean"><button class="ct-x" data-ctclose="1" aria-label="Close">×</button><div class="ct-w">' + e(x.w) + '</div><div class="seg ct-tabs">';
    TABS.forEach(function (p) { h += '<button data-cttab="' + p[0] + '" data-ctidx="' + idx + '" class="' + (p[0] === t ? 'on' : '') + '">' + p[1] + '</button>'; });
    h += '</div><div class="ct-lbl">' + e(T.ctMeaning) + '</div><p class="ct-m">' + e(x[t]) + '</p>' +
      '<div class="ct-lbl">' + e(T.ctExample) + '</div><p class="ct-ex">' + e(x.ex) + '</p></div>';
    ov.innerHTML = h; ov.className = 'ov on';
  }
  document.addEventListener('click', function (ev) {
    var el = ev.target, ov = document.getElementById('ct-ov');
    if (ov && ov.className === 'ov on') {
      var tb = el.getAttribute && el.getAttribute('data-cttab');
      if (tb) { try { localStorage.setItem('soz-ct-tab', tb); } catch (x) {} showMeaning(+el.getAttribute('data-ctidx'), tb); return; }
      if (el === ov || el.getAttribute('data-ctclose')) { ov.className = 'ov'; return; }
    }
    var q = el.getAttribute && el.getAttribute('data-ctq');
    if (q != null) showMeaning(+q);
  });

  R.games.contact = {
    render: function (R) {
      var p = phase(R);
      return p === 'pick' ? pick(R) : p === 'play' ? play(R) : p === 'done' ? done(R) : idle(R);
    },
    after: function (R) {
      var $ = function (id) { return document.getElementById(id); };
      if ($('ct-think')) $('ct-think').onclick = function () {
        this.disabled = true; var s = st(R);
        save(R, { g: (s.g || 0) + 1, phase: 'pick', leader: me(R), used: s.used || [] });
      };
      if ($('ct-shuffle')) $('ct-shuffle').onclick = function () {
        cand = randomWord(st(R).used);
        var box = $('ct-pick'); box.innerHTML = card(R, cand, 0, 'all', true);
        box.firstChild.className = 'ct-card mix';
      };
      if ($('ct-confirm')) $('ct-confirm').onclick = function () {
        this.disabled = true; var s = copy(R);
        s.phase = 'play'; s.w = cand; s.open = 0; s.used = (s.used || []).concat([cand]);
        save(R, s);
      };
      var nx = document.querySelector('[data-ct-open]');
      if (nx) nx.onclick = function () {
        this.className = 't t-on'; var s = copy(R); s.open = (s.open || 0) + 1; save(R, s);
      };
      if ($('ct-guessed')) $('ct-guessed').onclick = function () {
        this.disabled = true; var s = copy(R); s.phase = 'done'; save(R, s);
      };
    },
    tick: function () {}
  };
})();
