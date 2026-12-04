/* «Есть контакт» (Contact). Words are in contact-words.js.
   Between rounds everyone can browse words on their own phone; whoever presses «Confirm» first
   picks the word, and the round starts for everybody. Each phone remembers the word it stopped on.
   The picker opens letters one by one; the rest play out loud. ES5 for old iPhones. */
(function () {
  var R = window.ROOM, e = R.esc;
  var W = window.CONTACT_WORDS || [];
  var picking = false, busy = false;
  var own = false, ownText = '';   // «my own word»: typed on this phone, kept while the screen redraws
  var cand = null;
  try { var c0 = localStorage.getItem('soz-ct-cand'); if (c0 !== null && W[+c0]) cand = +c0; } catch (x) {}

  function st(R) { return R.data.room.state || {}; }
  function phase(R) { return R.data.room.status === 'lobby' ? 'idle' : (st(R).phase || 'idle'); }
  function me(R) { return R.me.player; }
  function leaderGone(R) { var p = R.player(st(R).leader); return !p || !R.online(p); }
  function keep(i) { cand = i; try { localStorage.setItem('soz-ct-cand', i); } catch (x) {} }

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
  // a word from the list has a meaning («?»); a word typed by a player has none
  function wordOf(s) { return s.cw || W[s.w].w; }
  function qOf(s) { return s.cw ? null : s.w; }
  function card(R, idx, open, mode, withQ, word) {
    word = word || W[idx].w;
    return '<div class="ct-card">' +
      (withQ && idx !== null ? '<button class="ct-q" data-ctq="' + idx + '" aria-label="?">?</button>' : '') +
      tiles(word, open, mode) +
      '<div class="ct-count">' + e(R.t('ctLetters', { n: word.length })) + '</div></div>';
  }
  function newBtn(R) { return '<button class="btn" id="ct-new">' + e(R.T.ctNew) + '</button>'; }

  // ---------- screens ----------
  function idle(R) {
    var T = R.T, act = R.data.players.filter(function (p) { return p.active; });
    var h = '<div class="ttl">' + e(T.contact) + '</div>' + (R.data.room.status === 'lobby' ? R.invite() : '') + '<div class="box"><h3>' + e(T.ctRulesTitle) + '</h3><ol class="ct-rules">';
    T.ctRules.forEach(function (r) { h += '<li>' + e(r) + '</li>'; });
    h += '</ol></div>' + newBtn(R);
    return h + '<div class="lbl">' + e(T.players) + ' · ' + act.length + '</div>' + R.playerList();
  }

  // my own word search: only on this phone, nobody else sees it
  function ownWord() { return (ownText || '').replace(/\s+/g, ''); }
  function ownOk(w) { return /^[A-Za-zА-Яа-яЁёӨөҮүҢң]{2,20}$/.test(w); }
  function ownPick(R) {
    var T = R.T, w = ownWord();
    return '<div class="sub" style="text-align:center;margin-top:16px">' + e(T.ctFirst) + '</div>' +
      '<div class="ct-own"><label for="ct-word">' + e(T.ctOwnLabel) + '</label>' +
      '<input id="ct-word" type="text" maxlength="20" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="' + e(T.ctOwnPh) + '" value="' + e(ownText) + '">' +
      '<div id="ct-own-prev">' + (w ? card(R, null, 0, 'all', false, w) : '') + '</div>' +
      '<div class="sub" style="text-align:center;margin-top:8px">' + e(T.ctOwnHint) + '</div></div>' +
      '<button class="btn" id="ct-own-ok">' + e(T.ctConfirm) + '</button>' +
      '<button class="ct-cancel" id="ct-own-back">' + e(T.ctOwnBack) + '</button>';
  }

  function pick(R) {
    var T = R.T;
    if (own) return ownPick(R);
    if (cand === null || (st(R).used || []).indexOf(cand) >= 0) keep(randomWord(st(R).used));
    return '<div class="sub" style="text-align:center;margin-top:16px">' + e(T.ctFirst) + '</div>' +
      '<div id="ct-pick">' + card(R, cand, 0, 'all', true) + '</div>' +
      '<div class="acts"><button class="btn alt" id="ct-shuffle">' + e(T.ctShuffle) + '</button><button class="btn" id="ct-confirm">' + e(T.ctConfirm) + '</button></div>' +
      '<button class="ct-ownbtn" id="ct-own">✎ ' + e(T.ctOwn) + '</button>' +
      '<button class="ct-cancel" id="ct-cancel">' + e(T.ctCancel) + '</button>';
  }

  function play(R) {
    var T = R.T, s = st(R), h = '';
    if (s.leader === me(R)) {
      h += card(R, qOf(s), s.open, 'leader', true, wordOf(s));
      if (s.open < wordOf(s).length) h += '<div class="sub" style="text-align:center;margin-top:10px">' + e(T.ctTapNext) + '</div>';
      h += '<button class="btn ok" id="ct-guessed">' + e(T.ctGuessed) + '</button>';
    } else {
      h += card(R, qOf(s), s.open, 'players', false, wordOf(s));
      h += '<div class="sub" style="text-align:center;margin-top:10px">' + e(T.ctHint) + '</div>';
      if (leaderGone(R)) h += '<div class="sub" style="text-align:center;margin-top:14px">' + e(T.ctLeft) + '</div>' + newBtn(R);
    }
    return h + R.playerList();
  }

  function done(R) {
    var T = R.T, s = st(R);
    return '<div class="big-msg" style="font-size:22px;margin-bottom:0">' + e(T.ctWordWas) + '</div>' +
      card(R, qOf(s), 0, 'all', true, wordOf(s)) + newBtn(R) + R.playerList();
  }

  // ---------- actions ----------
  function randomWord(used) {
    used = used || [];
    var free = [];
    for (var i = 0; i < W.length; i++) if (used.indexOf(i) < 0 && i !== cand) free.push(i);
    if (!free.length) for (var j = 0; j < W.length; j++) if (j !== cand) free.push(j);
    return free[Math.floor(Math.random() * free.length)];
  }
  // redraw this phone only (for local changes that don't touch the room)
  function redraw() {
    var g = R.games.contact, app = document.getElementById('app');
    app.innerHTML = g.render(R); g.after(R);
  }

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
    var h = '<div class="ct-mean"><button class="ct-x" data-ctclose="1" aria-label="Close">×</button><div class="ct-w">' + e(x.w) + '</div>' +
      '<div class="ct-ipa">' + e(x.ipa || '') + '</div><div class="ct-rus">' + e(x.rus || '') + '</div><div class="seg ct-tabs">';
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
      if (p === 'play') { picking = false; own = false; return play(R); }   // someone confirmed first: my search closes
      if (picking) return pick(R);
      return p === 'done' ? done(R) : idle(R);
    },
    after: function (R) {
      var $ = function (id) { return document.getElementById(id); };
      if ($('ct-new')) $('ct-new').onclick = function () { picking = true; redraw(); window.scrollTo(0, 0); };
      if ($('ct-cancel')) $('ct-cancel').onclick = function () { picking = false; redraw(); };
      if ($('ct-own')) $('ct-own').onclick = function () { own = true; redraw(); var i = $('ct-word'); if (i) i.focus(); };
      if ($('ct-own-back')) $('ct-own-back').onclick = function () { own = false; redraw(); };
      // the room may redraw while someone is typing: keep the cursor at the end of the word
      if ($('ct-word')) $('ct-word').onfocus = function () { var n = this.value.length; try { this.setSelectionRange(n, n); } catch (x) {} };
      if ($('ct-word')) $('ct-word').oninput = function () {
        ownText = this.value; var w = ownWord();
        $('ct-own-prev').innerHTML = w ? card(R, null, 0, 'all', false, w) : '';
      };
      if ($('ct-own-ok')) $('ct-own-ok').onclick = function () {
        var w = ownWord();
        if (!ownOk(w)) { SOZ.toast(R.T.ctOwnBad); return; }
        if (busy) return; busy = true; this.disabled = true;
        var s = st(R);
        R.setState('play', { g: (s.g || 0) + 1, phase: 'play', leader: me(R), w: -1, cw: w.toLowerCase(), open: 0, used: s.used || [] })
          .then(function () { busy = false; if (st(R).leader === me(R)) ownText = ''; });
      };
      if ($('ct-shuffle')) $('ct-shuffle').onclick = function () {
        keep(randomWord(st(R).used));
        var box = $('ct-pick'); box.innerHTML = card(R, cand, 0, 'all', true);
        box.firstChild.className = 'ct-card mix';
      };
      if ($('ct-confirm')) $('ct-confirm').onclick = function () {
        if (busy) return; busy = true; this.disabled = true;
        var s = st(R), w = cand;
        // if another phone confirmed a moment earlier, the room version no longer matches and this is refused
        R.setState('play', { g: (s.g || 0) + 1, phase: 'play', leader: me(R), w: w, open: 0, used: (s.used || []).concat([w]) })
          .then(function () { busy = false; if (st(R).leader === me(R)) keep(randomWord(st(R).used)); });
      };
      var nx = document.querySelector('[data-ct-open]');
      if (nx) nx.onclick = function () {
        if (busy) return; busy = true;
        this.className = 't t-on'; var s = JSON.parse(JSON.stringify(st(R))); s.open = (s.open || 0) + 1;
        R.setState('play', s).then(function () { busy = false; });
      };
      if ($('ct-guessed')) $('ct-guessed').onclick = function () {
        if (busy) return; busy = true; this.disabled = true;
        var s = JSON.parse(JSON.stringify(st(R))); s.phase = 'done';
        R.setState('play', s).then(function () { busy = false; });
      };
    },
    tick: function () {}
  };
})();
