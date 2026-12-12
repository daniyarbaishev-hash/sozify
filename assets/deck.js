/* Sözify card deck. Reads the cards from the file in <body data-src="...">.
   Tap the card: next card (shuffle + flip). Back button: previous cards, all the way to the first.
   Phrase cards ("en" in the data): first tap opens the Russian meaning, next tap goes on.
   Word cards ("ky" in the data) and topic cards with translations have a «?» button: it opens the translation.
   A newcomer whose phone speaks another language sees small translations under the buttons ("uiTr" in the data).
   ES5 on purpose, so it runs on old iPhones. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var DATA, UI, RUB = {}, ON = {}, seen = {}, order = [];
  var hist = [], pos = -1, shown = false, busy = false, opened = false;
  var fl, deck, front, info, backBtn, KEY;

  function store() { try { localStorage.setItem(KEY, JSON.stringify(ON)); } catch (e) {} }
  function pool() { var p = []; for (var i = 0; i < DATA.cards.length; i++) if (ON[DATA.cards[i].rubric]) p.push(i); return p; }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function rebuild() { var p = pool(), rest = []; for (var i = 0; i < p.length; i++) if (!seen[p[i]]) rest.push(p[i]); order = shuffle(rest); }
  function onCount() { var n = 0; for (var k in ON) if (ON[k]) n++; return n; }
  function count() { var p = pool(), n = 0; for (var i = 0; i < p.length; i++) if (seen[p[i]]) n++; return n + ' / ' + p.length; }
  function later(ms, fn) { setTimeout(fn, ms); }

  function fit() {
    var st = $('stage'), W = st.clientWidth, H = st.clientHeight - 64;
    var ch = Math.min(H * 0.96, (W * 0.86) / 0.707), cw = ch * 0.707;
    deck.style.width = cw + 'px'; deck.style.height = ch + 'px';
    var foot = st.querySelector('.foot'); if (foot) foot.style.width = cw + 'px'; // buttons on the left, right corner stays free
    front.style.fontSize = Math.max(15, Math.min(24, cw * 0.072)) + 'px';
  }

  // a line in the page language plus, for other phones, a small translation under it
  function uiHtml(key) {
    var tr = DATA.uiTr ? SOZ.trFor({ ru: (DATA.uiTr.ru || {})[key], en: (DATA.uiTr.en || {})[key], ky: (DATA.uiTr.ky || {})[key] }, [DATA.lang || 'ky']) : '';
    return SOZ.esc(UI[key] || '') + (tr ? '<small class="tr">' + SOZ.esc(tr) + '</small>' : '');
  }
  function rubTr(r) { var t = SOZ.trFor({ ru: r.ru, en: r.en, ky: r.ky }, [DATA.lang || 'ky']); return t && t !== r.name ? '<small class="tr">' + SOZ.esc(t) + '</small>' : ''; }
  // Real Talk phrase: English text with a meaning under it (topic and word cards have their own «q» / «ky»)
  function isPhrase(c) { return c.en && !c.q && !c.ky; }
  // «Сөздөр» word: a Kyrgyz word without a question (English topic cards also carry «ky», but as a translation of «q»)
  function isWord(c) { return c.ky && !c.q; }

  function chipsUI() {
    var b = document.querySelectorAll('.chip');
    for (var i = 0; i < b.length; i++) {
      var on = !!ON[b[i].getAttribute('data-r')];
      b[i].className = 'chip' + (on ? ' on' : ''); b[i].setAttribute('aria-pressed', on);
    }
  }
  function buildChips() {
    var h = '';
    for (var i = 0; i < DATA.rubrics.length; i++) {
      var r = DATA.rubrics[i];
      h += '<button class="chip" data-r="' + r.id + '" style="--c:' + r.color + ';--cd:' + r.dark + '"><i></i><span class="chs"><span>' + SOZ.esc(r.name) + '</span>' + rubTr(r) + '</span></button>';
    }
    var el = $('chips'); el.innerHTML = h;
    // a small hint under the categories until the first tap on one of them
    var seenHint = true; try { seenHint = !!localStorage.getItem('soz-chiphint'); } catch (x) {}
    if (UI.chips && !seenHint && DATA.rubrics.length > 1) {
      var hint = document.createElement('div'); hint.className = 'chiphint'; hint.id = 'chiphint'; hint.innerHTML = uiHtml('chips');
      el.parentNode.insertBefore(hint, el.nextSibling);
    }
    el.addEventListener('click', function (e) {
      var b = e.target; while (b && b !== el && !b.getAttribute('data-r')) b = b.parentNode;
      if (!b || b === el) return;
      var k = b.getAttribute('data-r');
      if (ON[k] && onCount() === 1) {
        b.className = 'chip on no'; later(400, function () { b.className = 'chip on'; });
        SOZ.toast(UI.pickOne); return;
      }
      ON[k] = !ON[k]; chipsUI(); store(); rebuild();
      var ch = $('chiphint'); if (ch) { ch.parentNode.removeChild(ch); try { localStorage.setItem('soz-chiphint', 1); } catch (x) {} fit(); }
      if (shown) info.textContent = count();
    });
  }

  function setFront(i) {
    var c = DATA.cards[i], r = RUB[c.rubric];
    opened = false;
    if (isPhrase(c)) {
      front.className = 'c front ph';
      front.style.setProperty('--rc', r.color);
      front.innerHTML = '<div class="ph-top"><i></i><span></span></div><div class="ph-q"></div>' +
        '<div class="ph-hint"><i>?</i><span></span></div>' +
        '<div class="ph-mean"><div class="ph-ru"></div><div class="ph-note"></div><div class="ph-ex"><b></b><span></span></div></div>';
      var t = function (sel, txt) { front.querySelector(sel).textContent = txt || ''; };
      t('.ph-top span', r.name); t('.ph-q', c.en); t('.ph-hint span', UI.meaning);
      t('.ph-ru', c.ru); t('.ph-note', c.note); t('.ph-ex b', c.ex); t('.ph-ex span', c.exRu);
      if (!c.ex) front.querySelector('.ph-ex').style.display = 'none';
      var n = c.en.length; front.querySelector('.ph-q').style.fontSize = (n > 26 ? 1.25 : n > 18 ? 1.38 : 1.5) + 'em';
      return;
    }
    if (isWord(c)) {                                  // a Kyrgyz word: the word, an example, «?» for the meaning
      front.className = 'c front wd';
      front.style.setProperty('--rc', r.color);
      front.innerHTML = '<div class="ph-top"><i></i><span></span></div><button class="cq" aria-label="?">?</button>' +
        '<div class="wd-w"></div><div class="wd-ex"></div><div class="wd-hint">' + uiHtml('q') + '</div>';
      front.querySelector('.ph-top span').textContent = r.name;
      var w = front.querySelector('.wd-w'); w.textContent = c.ky;
      w.style.fontSize = (c.ky.length > 13 ? 1.45 : c.ky.length > 9 ? 1.8 : 2.2) + 'em';
      front.querySelector('.wd-ex').textContent = c.ex || '';
      return;
    }
    if (c.img) {
      front.className = 'c front img';
      front.innerHTML = '<img alt="">'; var im = front.querySelector('img');
      im.src = c.img; im.alt = c.alt || ''; return;
    }
    front.className = 'c front';
    front.style.setProperty('--rc', r.color);
    front.innerHTML = (c.ru || c.en || c.ky ? '<button class="cq" aria-label="?">?</button>' : '') +
      '<div class="art">' + SOZ.art(String(c.art || 3), r.color) + '</div><div class="q"></div><div class="tag"><i></i><span></span></div>';
    var q = front.querySelector('.q'); q.textContent = c.q;
    front.querySelector('.tag span').textContent = r.name;
    var L = c.q.length; q.style.fontSize = (L > 50 ? 0.86 : L > 38 ? 0.93 : 1) + 'em';
  }
  function backUI() { backBtn.disabled = !(shown && pos > 0); }

  function finish() { fl.className = 'fl shown'; shown = true; busy = false; info.textContent = count(); backUI(); }
  function drawNew() {
    if (!order.length) {
      var p = pool(); for (var i = 0; i < p.length; i++) delete seen[p[i]];
      rebuild(); SOZ.toast(UI.reshuffled);
    }
    var n = order.pop(); seen[n] = true; hist.push(n); pos = hist.length - 1; setFront(n);
    fl.className = 'fl'; deck.className = 'deck mix';
    later(950, function () { deck.className = 'deck'; fl.className = 'fl open'; later(1080, finish); });
  }
  function hide(cls, ms, then) {
    fl.className = 'fl ' + cls; shown = false; backUI();
    later(ms, function () { fl.style.visibility = 'hidden'; fl.className = 'fl'; later(30, function () { fl.style.visibility = ''; then(); }); });
  }

  function next(e) {
    if (e && e.target && e.target.className === 'cq') {     // «?» on the card: translation, the card stays
      if (shown) { var c = DATA.cards[hist[pos]]; if (isWord(c)) SOZ.wordPop(c, RUB[c.rubric].name); else SOZ.topicPop(c, DATA.lang); }
      return;
    }
    if (busy) return;
    if (shown && !opened && isPhrase(DATA.cards[hist[pos]])) {
      opened = true; front.className = 'c front ph open';
      front.querySelector('.ph-q').style.fontSize = ''; return;
    }
    busy = true;
    var go = function () {
      if (pos < hist.length - 1) { pos++; setFront(hist[pos]); fl.className = 'fl quick'; later(570, finish); }
      else drawNew();
    };
    if (shown) hide('gone', 360, go); else go();
  }
  function prev() {
    if (busy || !shown || pos <= 0) return; busy = true;
    hide('goneR', 320, function () { pos--; setFront(hist[pos]); fl.className = 'fl inL'; later(400, finish); });
  }

  function start(data) {
    DATA = data; UI = data.ui;
    KEY = 'sozify-on-' + (document.body.getAttribute('data-src') || '');
    for (var i = 0; i < data.rubrics.length; i++) { RUB[data.rubrics[i].id] = data.rubrics[i]; ON[data.rubrics[i].id] = true; }
    try {
      var s = JSON.parse(localStorage.getItem(KEY));
      if (s) { var any = false; for (var k in RUB) if (s[k]) any = true; if (any) for (var k2 in RUB) ON[k2] = !!s[k2]; }
    } catch (e) {}
    buildChips(); chipsUI(); rebuild();
    if (data.rubrics.length < 2) $('chips').style.display = 'none';
    info.innerHTML = uiHtml('tap');
    backBtn.setAttribute('aria-label', UI.back);
    $('stage').addEventListener('click', next);
    backBtn.addEventListener('click', function (e) { e.stopPropagation(); prev(); });
    window.addEventListener('resize', fit); fit(); backUI();
  }

  document.addEventListener('DOMContentLoaded', function () {
    fl = $('fl'); deck = $('deck'); front = $('front'); info = $('info'); backBtn = $('prev');
    var xhr = new XMLHttpRequest();
    xhr.open('GET', document.body.getAttribute('data-src'));
    xhr.onload = function () { try { start(JSON.parse(xhr.responseText)); } catch (e) { info.textContent = 'Error: ' + e.message; } };
    xhr.onerror = function () { info.textContent = 'No connection'; };
    xhr.send();
  });
})();
