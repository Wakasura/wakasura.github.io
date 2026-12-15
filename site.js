/* site.js : barre de navigation et thème communs (à charger avec defer, après la page) */
(function () {
  var P = location.pathname.toLowerCase(), root = document.documentElement;
  var page = /\/musictrainer/.test(P) ? ['p-music', 'Music Trainer']
    : /\/qiyana-guide/.test(P) ? ['p-qiyana', 'Guide Qiyana']
    : /\/japanese-trainer/.test(P) ? ['p-japanese', 'Nihongo Sensei']
    : /series\.html$/.test(P) ? ['p-series', 'Mes séries']
    : /agenda\.html$/.test(P) ? ['p-agenda', 'Dashboard']
    : /\/book(\.html)?$/.test(P) ? ['p-book', 'Carnet & Cuisine']
    : ['p-home', 'Accueil'];
  document.body.classList.add(page[0]);

  /* thème : même clé « theme » que les autres pages ('auto' | 'light' | 'dark') */
  var mq = matchMedia('(prefers-color-scheme:dark)');
  var stored = function () { try { return JSON.parse(localStorage.getItem('theme')) || 'auto'; } catch (e) { return 'auto'; } };
  var isDark = function () { var t = root.dataset.theme; return t === 'dark' || (t !== 'light' && mq.matches); };
  var t0 = stored(); if (t0 === 'auto') delete root.dataset.theme; else root.dataset.theme = t0;

  var SUN = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19"/></svg>';
  var MOON = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14a8 8 0 1 1-10-10 6.5 6.5 0 0 0 10 10z"/></svg>';

  var bar = document.createElement('div'); bar.className = 'site-bar'; bar.setAttribute('role', 'banner');
  bar.innerHTML = '<div class="sb-in">' + (page[0] === 'p-home'
      ? '<span class="sb-logo" aria-hidden="true"></span>'
      : '<a class="sb-home" href="/" aria-label="Retour à l’accueil"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>Accueil</a><span class="sb-sep" aria-hidden="true"></span>')
    + '<span class="sb-title"></span><button type="button" aria-label="Changer de thème"></button></div>';
  bar.querySelector('.sb-title').textContent = page[1];
  var btn = bar.querySelector('button');
  document.body.prepend(bar);
  var sp = document.createElement('div'); sp.className = 'site-bar-spacer'; bar.after(sp);

  function sync() {
    var d = isDark(); btn.innerHTML = d ? SUN : MOON;
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.content = getComputedStyle(root).getPropertyValue('--bg').trim() || m.content;
  }
  btn.addEventListener('click', function () {
    var next = isDark() ? 'light' : 'dark';
    try { localStorage.setItem('theme', JSON.stringify(next)); } catch (e) {}
    root.dataset.theme = next;
  });
  new MutationObserver(sync).observe(root, {attributes: true, attributeFilter: ['data-theme']});
  mq.addEventListener && mq.addEventListener('change', sync);
  sync();
})();
