/* site.js : barre de navigation et thème communs (à charger avec defer, après la page) */
(function () {
  var P = location.pathname.toLowerCase(), root = document.documentElement;
  var apps = [
    ["p-home","Accueil","/"],
    ["p-agenda","Agenda","/agenda.html"],
    ["p-book","Carnet & Cuisine","/book.html"],
    ["p-series","Mes séries","/series.html"],
    ["p-japanese","Nihongo Sensei","/Japanese-Trainer/Japanese-Trainer.html"],
    ["p-music","Music Trainer","/MusicTrainer/"],
    ["p-qiyana","Guide Qiyana","/qiyana-guide/qiyana-guide.html"]
  ];
  var page = apps.find(function (item) {
    var path = item[2].toLowerCase();
    return P === path || (path !== '/' && path.endsWith('/') && P === path.slice(0,-1)) || (path.endsWith('/') && P === path + 'index.html') ||
      (path.endsWith('.html') && P === path.slice(0,-5));
  }) || apps[0];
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
  var toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.setAttribute('aria-label','Applications');
  toggle.title = 'Applications';
  toggle.setAttribute('aria-controls','site-app-list');
  toggle.setAttribute('aria-expanded','false');
  toggle.innerHTML = '<svg aria-hidden="true" width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="2" y="2" width="6" height="6" rx="1.5"/><rect x="12" y="2" width="6" height="6" rx="1.5"/><rect x="2" y="12" width="6" height="6" rx="1.5"/><rect x="12" y="12" width="6" height="6" rx="1.5"/></svg>';
  var list = document.createElement('div');
  list.id = 'site-app-list';
  list.setAttribute('role','navigation');
  list.setAttribute('aria-label','Applications');
  list.hidden = true;
  apps.forEach(function (item) {
    var link = document.createElement('a');
    link.href = item[2];
    link.textContent = item[1];
    if (item === page) link.setAttribute('aria-current','page');
    list.appendChild(link);
  });
  btn.before(toggle,list);
  function expand(open) {
    toggle.setAttribute('aria-expanded',String(open));
    list.hidden = !open;
  }
  toggle.addEventListener('click',function () { expand(list.hidden); });
  document.addEventListener('click',function (e) {
    if (!list.hidden && !toggle.contains(e.target) && !list.contains(e.target)) expand(false);
  });
  document.addEventListener('focusin',function (e) {
    if (!list.hidden && e.target !== toggle && !list.contains(e.target)) expand(false);
  });
  bar.addEventListener('keydown',function (e) {
    if (e.key === 'Escape' && !list.hidden) {
      expand(false);
      toggle.focus();
      e.stopPropagation();
    }
  });
  document.body.prepend(bar);
  var sp = document.createElement('div'); sp.className = 'site-bar-spacer'; bar.after(sp);

  function sync() {
    var d = isDark();
    btn.title = d ? 'Passer au thème clair' : 'Passer au thème sombre';
    btn.setAttribute('aria-label',btn.title);
    btn.innerHTML = d ? SUN : MOON;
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
  const cloud=document.createElement('button');
  cloud.id='waka-cloud';cloud.type='button';
  cloud.setAttribute('aria-label','Compte et synchronisation Firebase');
  cloud.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M6 19a5 5 0 0 1-1-10 7 7 0 0 1 13.5 1A4.5 4.5 0 0 1 18 19Z"/></svg>';
  toggle.before(cloud);
  const panel=document.createElement('dialog');
  panel.id='waka-panel';
  panel.setAttribute('aria-labelledby','waka-heading');
  panel.innerHTML='<form method="dialog"><button aria-label="Fermer">×</button></form><h2 id="waka-heading">Synchronisation</h2><strong></strong><p>Agenda et Carnet utilisent déjà Firebase. Active aussi la copie de tes autres applications sur ce navigateur.</p><output role="status">Chargement de Firebase…</output><div><button hidden data-sync-now>Connexion Google</button><button hidden data-pause>Mettre en pause</button><button hidden data-signout>Se déconnecter</button></div><small>La déconnexion conserve les données locales. Sur un appareil partagé, utilise un profil de navigateur personnel.</small>';
  document.body.append(panel);
  cloud.onclick=()=>{expand(false);panel.showModal()};
  const start=()=>import('/firebase-sync.js').then(()=>{panel.querySelector('[data-sync-now]').hidden=false}).catch(()=>{
    panel.querySelector('output').textContent='Firebase indisponible. Vérifie ta connexion et recharge la page.';
    cloud.dataset.error='true';
  });
  if(document.readyState==='complete')start();else window.addEventListener('load',start,{once:true});
  btn.addEventListener('click',()=>window.dispatchEvent(new CustomEvent('waka-change',{detail:'preferences'})));
})();
