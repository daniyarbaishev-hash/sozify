/* «Сүйлөм түз» (Make a sentence). Words are in data/kg-words.json (the «Сөздөр» section).
   The host (or anyone, if the host is offline) opens a word for everybody; «?» shows its meaning.
   Each player sends sentences with it: they are 'say' events {g: word number, w: word index, t: text}
   and show up on every phone. ES5 for old iPhones. */
(function () {
  var R = window.ROOM, e = R.esc;
  var DATA = null, busy = false, draft = '';

  var x = new XMLHttpRequest();
  x.open('GET', '../../data/kg-words.json');
  x.onload = function () { try { DATA = JSON.parse(x.responseText); R._force = 1; if (R.data) R.refresh(); } catch (er) {} };
  x.send();

  function st() { return R.data.room.state || {}; }
  function me() { return R.me.player; }
  function rub(id) { for (var i = 0; i < DATA.rubrics.length; i++) if (DATA.rubrics[i].id === id) return DATA.rubrics[i]; return DATA.rubrics[0]; }
  // the host leads; if the host is away, anyone can open the next word
  function canLead() { var h = R.player(R.data.room.host); return R.isHost() || !h || !h.active || !R.online(h); }

  function nextWord() {
    if (busy || !DATA) return; busy = true;
    var s = st(), used = (s.used || []).slice(), free = [];
    for (var i = 0; i < DATA.cards.length; i++) if (used.indexOf(i) < 0) free.push(i);
    if (!free.length) { used = []; for (var j = 0; j < DATA.cards.length; j++) if (j !== s.w) free.push(j); }
    var w = free[Math.floor(Math.random() * free.length)];
    used.push(w);
    R.setState('play', { g: (s.g || 0) + 1, w: w, used: used }).then(function () { busy = false; draft = ''; window.scrollTo(0, 0); });
  }

  // show the word inside a sentence in bold (Kyrgyz adds endings, so match the start of the word)
  function mark(text, word) {
    var low = text.toLowerCase(), wl = word.toLowerCase(), at = low.indexOf(wl), len = wl.length;
    if (at < 0 && wl.length > 4) { at = low.indexOf(wl.slice(0, -1)); len = wl.length - 1; }
    if (at < 0) return e(text);
    var end = at + len;
    while (end < text.length && /[A-Za-zА-Яа-яЁёӨөҮүҢң]/.test(text.charAt(end))) end++;
    return e(text.slice(0, at)) + '<b>' + e(text.slice(at, end)) + '</b>' + e(text.slice(end));
  }

  function lobby() {
    var T = R.T, h = '<div class="ttl">' + e(T.soz) + '</div>' + R.invite() + '<div class="box"><h3>' + e(T.rulesTitle) + '</h3><ol class="ct-rules">';
    T.szRules.forEach(function (r) { h += '<li>' + e(r) + '</li>'; });
    h += '</ol></div>';
    h += canLead() ? '<button class="btn" id="sz-next">' + e(T.szFirst) + '</button>' : '<p class="sub" style="text-align:center;margin-top:18px">' + e(T.waitHost) + '</p>';
    var act = R.data.players.filter(function (p) { return p.active; });
    return h + '<div class="lbl">' + e(T.players) + ' · ' + act.length + '</div>' + R.playerList();
  }

  function play() {
    var T = R.T, s = st(), c = DATA.cards[s.w], r = rub(c.rubric);
    var h = '<div class="sz-card" style="--rc:' + r.color + '"><div class="sz-top"><i></i>' + e(r.name) + ' · ' + e(R.t('szWord', { n: s.g })) + '</div>' +
      '<button class="cq" data-szq="1" aria-label="?">?</button><div class="sz-w">' + e(c.ky) + '</div>' +
      '<div class="sz-hint">' + e(T.szQ) + '</div></div>';
    h += '<div class="lbl">' + e(T.szWrite) + '</div><textarea class="inp sz-inp" id="sz-text" maxlength="200" rows="2" placeholder="' + e(T.szPh) + '">' + e(draft) + '</textarea>' +
      '<button class="btn" id="sz-send">' + e(T.szSend) + '</button>';
    var list = R.data.events.filter(function (ev) { return ev.kind === 'say' && ev.data && ev.data.g === s.g && ev.data.w === s.w; }).reverse();
    h += '<div class="lbl">' + e(T.szList) + ' · ' + list.length + '</div>';
    if (!list.length) h += '<p class="sub" style="margin:6px 2px 0">' + e(T.szNone) + '</p>';
    list.forEach(function (ev) {
      var p = R.player(ev.player);
      h += '<div class="sz-s' + (ev.player === me() ? ' mine' : '') + '"><span class="sz-nm">' + e(p ? p.name : '?') + '</span><p>' + mark(String(ev.data.t || ''), c.ky) + '</p></div>';
    });
    if (canLead()) h += '<button class="btn alt" id="sz-next">' + e(T.szNext) + ' →</button>';
    return h + '<div class="lbl">' + e(T.players) + '</div>' + R.playerList();
  }

  document.addEventListener('click', function (ev) {
    if (ev.target.getAttribute && ev.target.getAttribute('data-szq') && DATA && R.data) {
      var c = DATA.cards[st().w]; if (c) SOZ.wordPop(c, rub(c.rubric).name);
    }
  });

  R.games.soz = {
    render: function () {
      if (!DATA) return '<p class="sub" style="margin-top:30px">' + e(R.T.szLoad) + '</p>';
      var s = st();
      return R.data.room.status === 'lobby' || s.w == null || !DATA.cards[s.w] ? lobby() : play();
    },
    after: function () {
      var $ = function (id) { return document.getElementById(id); };
      if ($('sz-next')) $('sz-next').onclick = function () { this.disabled = true; nextWord(); };
      var ta = $('sz-text');
      if (ta) {
        ta.oninput = function () { draft = this.value; };
        ta.onfocus = function () { var n = this.value.length; try { this.setSelectionRange(n, n); } catch (er) {} };
      }
      if ($('sz-send')) $('sz-send').onclick = function () {
        var t = (draft || '').replace(/\s+/g, ' ').replace(/^ | $/g, '');
        if (t.length < 3) { SOZ.toast(R.T.szShort); if (ta) ta.focus(); return; }
        var s = st(), btn = this; btn.disabled = true;
        draft = ''; if (ta) ta.value = '';
        R.event('say', { g: s.g, w: s.w, t: t }).then(function () { btn.disabled = false; });
      };
    },
    tick: function () {}
  };
})();
