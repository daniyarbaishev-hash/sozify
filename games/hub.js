/* Games hub: choose language and game, set options, create or join a room. */
(function () {
  function SOZ_esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var $ = function (id) { return document.getElementById(id); };
  var lang = 'ky', game = null;
  try { lang = localStorage.getItem('soz-lang') || (navigator.language || '').slice(0, 2); } catch (e) {}
  if (!TXT[lang]) lang = 'ky';

  var OPTS = {
    taboo: [
      { key: 'teams', label: 'teams', vals: [2, 3, 4], def: 2, fmt: function (v) { return v; } },
      { key: 'time', label: 'time', vals: [60, 120, 180], def: 60, fmt: function (v, T) { return (v / 60) + ' ' + T.min; } }
    ],
    contact: [],
    clue: [
      { key: 'teams', label: 'teams', vals: [2, 3, 4], def: 2, fmt: function (v) { return v; } }
    ],
    soz: [],
    tod: [
      { key: 'level', label: 'level', vals: ['easy', 'mid', 'hard'], def: 'easy', fmt: function (v, T) { return T['lv_' + v]; } },
      { key: 'order', label: 'order', vals: ['rand', 'pick'], def: 'rand', fmt: function (v, T) { return T['ord_' + v]; } }
    ],
    spy: [
      { key: 'spies', label: 'spies', vals: [1, 2, 3], def: 1, fmt: function (v) { return v; } },
      { key: 'mode', label: 'spMode', vals: ['easy', 'list', 'team'], def: 'easy', fmt: function (v, T) { return T['spMode_' + v]; } },
      { key: 'time', label: 'time', vals: [300, 480, 600], def: 480, fmt: function (v, T) { return (v / 60) + ' ' + T.min; } }
    ],
    thief: [
      { key: 'place', label: 'place', vals: ['office', 'plane', 'toi'], def: 'office', fmt: function (v, T) { return T['place_' + v]; } },
      { key: 'discuss', label: 'discuss', vals: [60, 120, 180, 300], def: 120, fmt: function (v, T) { return (v / 60) + ' ' + T.min; } },
      { key: 'vote', label: 'vote', vals: [30, 60], def: 60, fmt: function (v, T) { return v < 60 ? v + ' ' + T.sec : '1 ' + T.min; } },
      { key: 'rounds', label: 'rounds', vals: [3, 4, 5], def: 3, fmt: function (v) { return v; } }
    ]
  };
  var settings = {};

  function text() {
    var T = TXT[lang];
    $('t-title').textContent = T.hubTitle; $('t-sub').textContent = T.hubSub;
    $('t-taboo').textContent = T.taboo; $('t-taboo-sub').textContent = T.tabooSub;
    $('t-thief').textContent = T.thief; $('t-thief-sub').textContent = T.thiefSub;
    $('t-contact').textContent = T.contact; $('t-contact-sub').textContent = T.contactSub;
    $('t-spy').textContent = T.spy; $('t-spy-sub').textContent = T.spySub;
    $('t-tod').textContent = T.tod; $('t-tod-sub').textContent = T.todSub;
    $('t-soz').textContent = T.soz; $('t-soz-sub').textContent = T.sozSub;
    $('t-clue').textContent = T.clue; $('t-clue-sub').textContent = T.clueSub;
    $('t-name').textContent = T.yourName; $('create').textContent = T.create;
    $('t-orjoin').textContent = T.orJoin; $('joinBtn').textContent = T.join;
    $('t-langhint').textContent = T.langHint; $('t-joinhint').textContent = T.joinHint;
    var b = document.querySelectorAll('#langs button');
    for (var i = 0; i < b.length; i++) b[i].className = b[i].getAttribute('data-l') === lang ? 'on' : '';
    var g = document.querySelectorAll('.game');
    for (var j = 0; j < g.length; j++) g[j].className = 'game' + (g[j].getAttribute('data-g') === game ? ' on' : '');
    opts();
  }
  function opts() {
    var T = TXT[lang], el = $('opts');
    if (!game) { $('setup').style.display = 'none'; return; }
    $('setup').style.display = '';
    // rules of the chosen game, so people know what they are starting
    var rh = '<details class="rbox"><summary>' + SOZ_esc(T.rulesTitle) + '</summary><ol>';
    GAME_RULES(T, game).forEach(function (r) { rh += '<li>' + SOZ_esc(r) + '</li>'; });
    $('rules').innerHTML = rh + '</ol></details>';
    var h = '';
    OPTS[game].forEach(function (o) {
      if (o.vals.indexOf(settings[o.key]) < 0) settings[o.key] = o.def;   // games share some keys (time): keep only this game's values
      h += '<div class="lbl">' + T[o.label] + '</div><div class="seg">';
      o.vals.forEach(function (v) {
        h += '<button data-k="' + o.key + '" data-v="' + v + '" class="' + (settings[o.key] === v ? 'on' : '') + '">' + o.fmt(v, T) + '</button>';
      });
      h += '</div>';
      if (game === 'spy' && o.key === 'mode') h += '<div class="lhint" style="text-align:left">' + SOZ_esc(T['spModeHint_' + settings.mode]) + '</div>';
      if (game === 'tod' && o.key === 'order') h += '<div class="lhint" style="text-align:left">' + SOZ_esc(T['ordHint_' + settings.order]) + '</div>';
    });
    el.innerHTML = h;
  }

  $('langs').addEventListener('click', function (e) {
    var l = e.target.getAttribute && e.target.getAttribute('data-l'); if (!l) return;
    lang = l; try { localStorage.setItem('soz-lang', l); } catch (x) {} text();
  });
  var gs = document.querySelectorAll('.game');
  for (var i = 0; i < gs.length; i++) gs[i].addEventListener('click', function () {
    game = this.getAttribute('data-g'); settings = {}; text();
    setTimeout(function () { $('setup').scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 50);
  });
  $('opts').addEventListener('click', function (e) {
    var k = e.target.getAttribute && e.target.getAttribute('data-k'); if (!k) return;
    var v = e.target.getAttribute('data-v'); settings[k] = isNaN(+v) ? v : +v; opts();
  });

  $('name').value = NET.name();
  $('create').addEventListener('click', function () {
    var T = TXT[lang], nm = $('name').value.trim(), btn = this;
    if (!nm) { $('name').focus(); return; }
    NET.name(nm); btn.disabled = true; $('err').textContent = '';
    NET.rpc('create_room', { p_game: game, p_lang: lang, p_settings: settings, p_name: nm }).then(function (r) {
      NET.save(r.code, { player: r.player, token: r.token });
      location.href = 'room/?r=' + r.code;
    }).catch(function () { btn.disabled = false; $('err').textContent = T.errNet; });
  });
  $('joinBtn').addEventListener('click', function () {
    var c = $('code').value.trim().toUpperCase();
    if (c.length === 4) location.href = 'room/?r=' + c; else $('code').focus();
  });

  // ?g=soz in the address (e.g. the «Бөлмө» button on the words page) opens that game right away
  var pre = (location.search.match(/[?&]g=([a-z]+)/) || [])[1];
  if (pre && OPTS[pre]) game = pre;
  text();
  if (game) setTimeout(function () { $('setup').scrollIntoView({ block: 'start' }); }, 80);
})();
