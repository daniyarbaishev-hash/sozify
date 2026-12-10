/* Sözify shared helpers: wordmark, QR overlay, viewport height. ES5 for old iPhones. */
(function () {
  var WM_PATHS = "<path transform=\"translate(0 0)\" d=\"M313.17277259917626 -11.776176024279211Q229.39659657489702 -11.776176024279211 152.2238239757208 10.63743767613267Q75.05105137654455 33.05105137654455 28.085085627574244 68.67147192716237L82.9659657489703 191.19239106871885Q127.53533492304356 159.175373943204 189.33703663559504 138.65835681768914Q251.13873834814655 118.14133969217428 313.9659657489703 118.14133969217428Q362.4476479514416 118.14133969217428 391.9038044656406 127.77026880554953Q421.35996097983957 137.39919791892478 435.1871883806633 154.34684587036634Q449.0144157814871 171.29449382180792 449.0144157814871 192.94894862345546Q449.0144157814871 221 426.80760893128115 237.7323325384782Q404.60080208107524 254.46466507695644 368.5922935183178 264.9816822024713Q332.58378495556036 275.4986993279861 289.1701712551485 284.9038044656406Q245.75655755473662 294.30890960329504 202.14464556687622 308.00720789074353Q158.53273357901583 321.7055061781921 122.5242250162584 343.8004010405376Q86.51571645350097 365.89529590288316 64.30890960329504 402.18848905267726Q42.1021027530891 438.4816822024713 42.1021027530891 494.4816822024713Q42.1021027530891 554.0510513765446 74.37827877736831 603.3272274008239Q106.65445480164752 652.603403425103 172.21531541296338 682.1897897246911Q237.7761760242792 711.7761760242793 337.3285280728376 711.7761760242793Q402.89789724691093 711.7761760242793 467.0706698460872 696.1727725991763Q531.2434424452634 680.5693691740732 580.2094081942337 650.1727725991763L529.7251246477347 527.4450466074138Q481.3455451983525 555.2552568827227 431.94044006069805 568.5569585952742Q382.5353349230436 581.8586603078257 335.9319314979406 581.8586603078257Q288.65705614567526 581.8586603078257 259.00260134402777 571.031432907002Q229.34814654238022 560.2042055061781 216.02091914155648 542.3599609798396Q202.6936917407327 524.515716453501 202.6936917407327 502.2578582267505Q202.6936917407327 474.60340342510295 224.90049859093864 458.06936917407324Q247.1073054411446 441.5353349230436 283.115814003902 431.51831779752877Q319.12432256665943 421.5013006720139 362.7362345545198 411.99279210925647Q406.3481465423802 402.484283546499 449.7617602427921 389.087686971602Q493.175373943204 375.69109039670496 529.1838825059615 353.89789724691093Q565.1923910687188 332.10470409711684 587.3991979189248 296.0098092347713Q609.6060047691308 259.91491437242576 609.6060047691308 204.91491437242576Q609.6060047691308 146.34554519835248 577.0281270323001 97.06936917407327Q544.4502492954693 47.793193149794064 478.7859852590505 18.008508562757427Q413.12172122263166 -11.776176024279211 313.17277259917626 -11.776176024279211Z\"/><path transform=\"translate(628 0)\" d=\"M327.5353349230436 -7.586386299588121Q242.04036887527025 -7.586386299588121 175.53720156314998 28.008508562757424Q109.0340342510297 63.60340342510297 70.74934966399306 126.20803300455236Q32.46466507695643 188.81266258400174 32.46466507695643 269.2748187666569Q32.46466507695643 350.36256232386734 70.86227712064641 412.57858698008465Q109.2598891643364 474.79461163630197 175.5180325943078 510.1649732796728Q241.7761760242792 545.5353349230436 327.5353349230436 545.5353349230436Q413.2944938218079 545.5353349230436 480.0863469403326 510.20409213157757Q546.8782000588573 474.8728493401116 584.742102413994 412.7251367088624Q622.6060047691308 350.5774240776132 622.6060047691308 269.2676698737473Q622.6060047691308 188.58638629958813 584.821320182094 126.09489486234554Q547.0366355950574 63.60340342510297 480.019580008811 28.008508562757424Q413.00252442256453 -7.586386299588121 327.5353349230436 -7.586386299588121ZM327.5353349230436 120.14133969217428Q367.0170171255148 120.14133969217428 397.8782787773683 137.87367223065252Q428.73954042922173 155.60600476913072 446.77357468025144 189.45875785822676Q464.80760893128115 223.31151094732277 464.80760893128115 269.24872547786055Q464.80760893128115 316.0340342510297 446.77357468025144 349.18848905267726Q428.73954042922173 382.34294385432474 397.8782787773683 400.07527639280295Q367.0170171255148 417.80760893128115 327.83703663559504 417.80760893128115Q288.65705614567526 417.80760893128115 257.7957944938218 400.07527639280295Q226.93453284196835 382.34294385432474 208.59879687838716 349.18848905267726Q190.26306091480598 316.0340342510297 190.26306091480598 269.24872547786055Q190.26306091480598 223.31151094732277 208.59879687838716 189.45875785822676Q226.93453284196835 155.60600476913072 257.75320131087335 137.87367223065252Q288.57186977977835 120.14133969217428 327.5353349230436 120.14133969217428Z\"/><path transform=\"translate(1273 0)\" d=\"M35.43063082592673 0V94.39919791892478L352.9803815304574 469.6884890526772L380.32592672880986 418.2042055061782H42.22382397572079V537.9489486234554H506.00260134402777V443.54975070453065L188.45285063949706 68.26045957077824L159.90049859093864 119.74474311727727H515.1923910687188V0Z\"/><path transform=\"translate(1806 0)\" d=\"M72.32592672880989 0V537.9489486234554H228.3311294168654V0ZM150.32852807283763 612.7225233037069Q107.03403425102971 612.7225233037069 79.9901907652287 637.8782787773682Q52.9463472794277 663.0340342510297 52.9463472794277 699.9659657489703Q52.9463472794277 736.8978972469109 79.9901907652287 762.0536527205722Q107.03403425102971 787.2094081942337 150.32852807283763 787.2094081942337Q193.62302189464555 787.2094081942337 220.66686538044655 763.4502492954693Q247.71070886624756 739.691090396705 247.71070886624756 702.7591588987643Q247.71070886624756 664.0340342510297 220.96856709299806 638.3782787773682Q194.22642531974856 612.7225233037069 150.32852807283763 612.7225233037069Z\"/><path transform=\"translate(2097 0)\" d=\"M91.29189247778018 0V550.1701712551485Q91.29189247778018 641.0850856275742 145.13743767613266 695.3357359635811Q198.98298287448515 749.5863862995881 299.087686971602 749.5863862995881Q332.6740732711901 749.5863862995881 364.34684587036634 742.7846845870366Q396.0196184695426 735.9829828744852 418.00260134402777 721.3795794493822L377.2774766962931 608.428029481899Q364.4672664209842 617.0484500325168 348.14854758291784 622.2552568827227Q331.8298287448515 627.4620637329286 314.2094081942337 627.4620637329286Q279.9515499674832 627.4620637329286 261.33112941686534 607.9365380446563Q242.71070886624756 588.4110123563842 242.71070886624756 548.7735746802515V498.63743767613266L247.29709516583569 431.58378495556036V0ZM7.844244526338608 406.30630825926727V526.0510513765446H381.0196184695426V406.30630825926727Z\"/><path transform=\"translate(2474 0)\" d=\"M139.8298287448515 -201.58638629958813Q98.45024929546932 -201.58638629958813 57.38088012139605 -188.68978972469108Q16.311510947322784 -175.79319314979406 -10.481682202471276 -152.58638629958813L47.01961846954259 -41.634836332104925Q65.22642531974853 -57.651853457619765 88.53663559505745 -66.85866030782572Q111.84684587036637 -76.06546715803165 135.46726642098417 -76.06546715803165Q167.88088012139605 -76.06546715803165 187.50130067201388 -60.5484500325168Q207.1217212226317 -45.03143290700194 222.55235204855842 -9.170171255148489L250.98298287448515 56.67407327119012L263.36256232386734 73.84684587036635L456.4646650769564 537.9489486234554H605.9004985909387L363.4017992629525 -33.32592672880988Q337.02221981357036 -98.06806850205939 303.55625406460007 -134.93913938868417Q270.0902883156298 -171.81021027530892 229.43453284196838 -186.69829828744852Q188.77877736830698 -201.58638629958813 139.8298287448515 -201.58638629958813ZM232.05105137654454 -20.77617602427921 -7.759158898764362 537.9489486234554H153.03923693908519L339.3651636678951 87.81281161933666Z\"/>";
  var WM_W = 3062, OX = 956;
  function wordmark(c1, c2) {
    return '<svg class="wm" viewBox="-10 -770 ' + (WM_W + 20) + ' 1010" aria-label="Sözify">' +
      '<g transform="scale(1 -1)" fill="currentColor">' + WM_PATHS + '</g>' +
      '<circle cx="' + (OX - 118) + '" cy="-668" r="66" fill="' + c1 + '"/>' +
      '<circle cx="' + (OX + 118) + '" cy="-668" r="66" fill="' + c2 + '"/></svg>';
  }
  window.SOZ = window.SOZ || {};
  SOZ.wordmark = wordmark;

  function fillWordmarks(root) {
    var els = (root || document).querySelectorAll('[data-wm]');
    for (var i = 0; i < els.length; i++) {
      els[i].innerHTML = wordmark(els[i].getAttribute('data-c1') || '#FF8A3D', els[i].getAttribute('data-c2') || '#E8306F');
    }
  }
  SOZ.fillWordmarks = fillWordmarks;

  function setVh() { document.documentElement.style.setProperty('--vh', window.innerHeight + 'px'); }
  setVh(); window.addEventListener('resize', setVh);

  var tt;
  SOZ.toast = function (text) {
    var el = document.getElementById('soz-toast');
    if (!el) { el = document.createElement('div'); el.id = 'soz-toast'; el.className = 'toast'; document.body.appendChild(el); }
    el.textContent = text; el.className = 'toast on';
    clearTimeout(tt); tt = setTimeout(function () { el.className = 'toast'; }, 1800);
  };

  // what the QR code is for, in the page language (the home page has both)
  var QR_HINT = {
    ky: 'Досторуңуз телефондун камерасын ушул кодго тууралап, ушул бетти ачышат.',
    ru: 'Друзья наводят камеру телефона на этот код и открывают эту же страницу.',
    en: 'Friends point their phone camera at this code to open this page.'
  };
  var QR_TIP = {
    ky: 'Бул QR код: досторуңузга көрсөтүңүз, алар ушул бетти ачат',
    ru: 'Это QR-код: покажите друзьям, и они откроют эту страницу',
    en: 'This is a QR code: show it to friends to open this page'
  };
  function pageLang() { var l = document.documentElement.getAttribute('lang'); return QR_HINT[l] ? l : 'en'; }

  function openQr(label, url, hint) {
    var ov = document.getElementById('soz-qr');
    url = url || (location.origin + location.pathname);
    if (!ov) {
      ov = document.createElement('div'); ov.id = 'soz-qr'; ov.className = 'ov';
      var q = qrcode(0, 'M'); q.addData(url); q.make();
      var n = q.getModuleCount(), m = 2, d = '';
      for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) d += 'M' + (c + m) + ' ' + (r + m) + 'h1v1h-1z';
      ov.innerHTML = '<div class="qbox"><svg viewBox="0 0 ' + (n + 2 * m) + ' ' + (n + 2 * m) + '" shape-rendering="crispEdges">' +
        '<rect width="100%" height="100%" fill="#fff"/><path fill="#15213A" d="' + d + '"/></svg><p></p><em class="qhint"></em><small></small></div>';
      ov.querySelector('p').textContent = label || 'Сканерлеңиз';
      ov.querySelector('.qhint').textContent = hint || QR_HINT[pageLang()];
      ov.querySelector('small').textContent = url.replace(/^https?:\/\//, '');
      ov.addEventListener('click', function () { ov.className = 'ov'; });
      document.body.appendChild(ov);
    }
    ov.className = 'ov on';
  }
  SOZ.openQr = openQr;

  // a one-time bubble under a button (e.g. the QR icon) for people who come for the first time
  SOZ.tip = function (btn, text, key) {
    if (!btn || !text) return;
    try { if (localStorage.getItem(key)) return; localStorage.setItem(key, 1); } catch (x) { return; }
    var r = btn.getBoundingClientRect(), t = document.createElement('div');
    t.className = 'tipb'; t.textContent = text;
    var cw = document.documentElement.clientWidth, right = Math.max(8, cw - r.right);
    t.style.top = (r.bottom + window.scrollY + 10) + 'px';
    t.style.right = right + 'px';
    t.style.setProperty('--ax', (cw - r.right - right + r.width / 2) + 'px');   // the arrow points at the middle of the button
    document.body.appendChild(t);
    var gone = function () { if (t.parentNode) t.parentNode.removeChild(t); document.removeEventListener('click', gone, true); };
    setTimeout(function () { document.addEventListener('click', gone, true); }, 50);
    setTimeout(gone, 8000);
  };

  SOZ.art = function (id, acc, ink, bg) {
    var body = (window.SOZ_ART && SOZ_ART[id]) || (window.SOZ_ART && SOZ_ART['3']) || '';
    body = body.split('{n}').join(ink || '#15213A').split('{a}').join(acc || '#15213A').split('fill="#fff"').join('fill="' + (bg || '#fff') + '"');
    return '<svg class="art" viewBox="0 0 120 92" fill="none" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">' + body + '</svg>';
  };
  function fillArts() {
    var els = document.querySelectorAll('[data-art]');
    var dark = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches;
    var t = document.documentElement.getAttribute('data-theme');
    if (t) dark = t === 'dark';
    for (var i = 0; i < els.length; i++) {
      els[i].outerHTML = SOZ.art(els[i].getAttribute('data-art'), els[i].getAttribute('data-acc'), dark ? '#EEF0F4' : '#15213A', dark ? '#1C2029' : '#fff');
    }
  }


  /* Real Talk logo: two speech bubbles in the Sözify colours (orange in front, pink behind). */
  var RT_ICON = '<svg class="rtb" viewBox="0 0 72 60" aria-hidden="true">' +
    '<path d="M34 6h24a11 11 0 0 1 11 11v13a11 11 0 0 1-11 11h-1v9l-10-9H34a11 11 0 0 1-11-11V17A11 11 0 0 1 34 6z" fill="#E8306F"/>' +
    '<path d="M13 14h26a11 11 0 0 1 11 11v14a11 11 0 0 1-11 11H24l-11 9v-9a11 11 0 0 1-10-11V25a11 11 0 0 1 10-11z" fill="#FF8A3D" stroke="var(--rtbg,#fff)" stroke-width="3"/>' +
    '<circle cx="16" cy="32" r="3.4" fill="#fff"/><circle cx="26.5" cy="32" r="3.4" fill="#fff"/><circle cx="37" cy="32" r="3.4" fill="#fff"/></svg>';
  SOZ.rtIcon = function () { return RT_ICON; };
  function fillRealTalk() {
    var els = document.querySelectorAll('[data-rt]');
    for (var i = 0; i < els.length; i++) {
      var k = els[i].getAttribute('data-rt');
      if (k === 'icon') { els[i].outerHTML = RT_ICON; continue; }
      els[i].innerHTML = k === 'stack'
        ? '<div class="rt rt-stack">' + RT_ICON + '<b>Real Talk</b><div class="rt-by">' + wordmark('#FF8A3D', '#E8306F') + '</div></div>'
        : '<div class="rt" aria-label="Real Talk">' + RT_ICON + '<b>Real Talk</b></div>';
    }
  }

  /* ---------- the phone's language ----------
     ky, ru or en. Neighbours who usually read Russian get Russian, everyone else English.
     ?hl=ru in the address shows the page as a phone in that language would (for testing). */
  SOZ.dev = function () {
    var m = location.search.match(/[?&]hl=(ky|ru|en)/); if (m) return m[1];
    var l = ((navigator.languages && navigator.languages[0]) || navigator.language || '').slice(0, 2).toLowerCase();
    if (l === 'ky' || l === 'ru' || l === 'en') return l;
    return /^(kk|uz|tg|tk|uk|be|az|hy|ka)$/.test(l) ? 'ru' : 'en';
  };
  // languages the page is written in: <html lang="ky"> or <html lang="ky" data-pl="ky en"> on the home page
  function pageLangs() {
    var h = document.documentElement;
    return (h.getAttribute('data-pl') || h.getAttribute('lang') || 'en').split(' ');
  }
  // a small, quiet translation for newcomers, only if the phone speaks another language
  SOZ.trFor = function (texts, pl) {
    var d = SOZ.dev(); pl = pl || pageLangs();
    if (!texts || pl.indexOf(d) >= 0) return '';
    return texts[d] || '';
  };
  SOZ.trHtml = function (texts, pl) {
    var t = SOZ.trFor(texts, pl);
    return t ? '<small class="tr">' + esc(t) + '</small>' : '';
  };
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  SOZ.esc = esc;
  // <span data-ru="..." data-en="..."> gets the line in the phone's language added under it
  function fillTr() {
    var els = document.querySelectorAll('[data-ru],[data-en],[data-ky]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      el.insertAdjacentHTML('beforeend', SOZ.trHtml({ ru: el.getAttribute('data-ru'), en: el.getAttribute('data-en'), ky: el.getAttribute('data-ky') }));
    }
  }

  /* ---------- «?» pop-up: translations in tabs ----------
     o.head: the word or question; o.sub: small line under it; o.tabs: [{k:'ru', rows:[{l:label, t:text, c:'big'|'ex'|'ext'}]}].
     Opens on the tab of the phone's language, or the one chosen last time. */
  var LNAME = { ru: 'Русский', en: 'English', ky: 'Кыргызча' };
  var popNow = null;                     // what the pop-up shows now: the tabs always redraw this one
  function popDraw(ov, k) {
    var o = popNow, tab = null, i;
    for (i = 0; i < o.tabs.length; i++) if (o.tabs[i].k === k) tab = o.tabs[i];
    if (!tab) tab = o.tabs[0];
    var h = '<div class="mean"><button class="mx" data-mclose="1" aria-label="Close">×</button>' +
      (o.sub ? '<div class="msub">' + esc(o.sub) + '</div>' : '') + '<div class="mhead">' + esc(o.head) + '</div>';
    if (o.tabs.length > 1) {
      h += '<div class="mtabs">';
      for (i = 0; i < o.tabs.length; i++) h += '<button data-mtab="' + o.tabs[i].k + '" class="' + (o.tabs[i] === tab ? 'on' : '') + '">' + LNAME[o.tabs[i].k] + '</button>';
      h += '</div>';
    }
    h += '<div class="mbody">';
    for (i = 0; i < tab.rows.length; i++) {
      var r = tab.rows[i]; if (!r.t) continue;
      h += (r.l ? '<div class="mlbl">' + esc(r.l) + '</div>' : '') + '<p class="m-' + (r.c || 'txt') + '">' + esc(r.t) + '</p>';
    }
    ov.innerHTML = h + '</div></div>';
  }
  SOZ.pop = function (o) {
    popNow = o;
    var ov = document.getElementById('soz-pop');
    if (!ov) {
      ov = document.createElement('div'); ov.id = 'soz-pop'; ov.className = 'ov'; document.body.appendChild(ov);
      ov.addEventListener('click', function (e) {
        e.stopPropagation();
        var t = e.target, k = t.getAttribute && t.getAttribute('data-mtab');
        if (k) { try { localStorage.setItem('soz-mtab', k); } catch (x) {} popDraw(ov, k); return; }
        if (t === ov || (t.getAttribute && t.getAttribute('data-mclose'))) ov.className = 'ov';
      });
    }
    var want = null; try { want = localStorage.getItem('soz-mtab'); } catch (x) {}
    var has = function (k) { for (var j = 0; j < o.tabs.length; j++) if (o.tabs[j].k === k) return true; return false; };
    var dev = SOZ.dev();
    popDraw(ov, has(dev) ? dev : has(want) ? want : o.tabs[0].k);
    ov.className = 'ov on';
  };
  // a word card from data/kg-words.json
  var WL = { ru: { m: 'Пояснение', ex: 'Пример' }, en: { m: 'Note', ex: 'Example' } };
  SOZ.wordPop = function (c, rubric) {
    SOZ.pop({ head: c.ky, sub: rubric, tabs: [
      { k: 'ru', rows: [{ t: c.ru, c: 'big' }, { l: WL.ru.m, t: c.note }, { l: WL.ru.ex, t: c.ex, c: 'ex' }, { t: c.exRu, c: 'ext' }] },
      { k: 'en', rows: [{ t: c.en, c: 'big' }, { l: WL.en.m, t: c.noteEn }, { l: WL.en.ex, t: c.ex, c: 'ex' }, { t: c.exEn, c: 'ext' }] }
    ] });
  };
  // a topic card: the question in the other languages
  SOZ.topicPop = function (c, pageLang) {
    var tabs = [], ls = ['ru', 'en', 'ky'];
    for (var i = 0; i < ls.length; i++) if (ls[i] !== pageLang && c[ls[i]]) tabs.push({ k: ls[i], rows: [{ t: c[ls[i]], c: 'big' }] });
    if (tabs.length) SOZ.pop({ head: c.q, tabs: tabs });
  };

  document.addEventListener('DOMContentLoaded', function () {
    fillWordmarks(); fillRealTalk(); fillArts(); fillTr();
    var b = document.querySelectorAll('[data-qr]');
    for (var i = 0; i < b.length; i++) b[i].addEventListener('click', function (e) {
      e.stopPropagation(); openQr(this.getAttribute('data-qr'), this.getAttribute('data-qr-url'), this.getAttribute('data-qr-hint'));
    });
    if (b[0]) SOZ.tip(b[0], b[0].getAttribute('data-qr-tip') || QR_TIP[pageLang()], 'soz-tip-qr');
  });
})();
