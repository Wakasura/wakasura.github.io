/* site.js : barre de navigation et thème communs (à charger avec defer, après la page) */
(function () {
  var P = location.pathname.toLowerCase(), root = document.documentElement;
  var apps = [
    ["p-home","Accueil","/"],
    ["p-agenda","Agenda","/agenda.html"],
    ["p-book","Carnet & Cuisine","/book.html"],
    ["p-series","Mes séries","/series.html"],
    ["p-japanese","Nihongo Sensei","/Japanese-Trainer/Japanese-Trainer.html"],
    ["p-piano","Piano Trainer","/MusicTrainer/piano/"],
    ["p-qiyana","Guide Qiyana","/qiyana-guide/qiyana-guide.html"],
    ["p-tanks","Dune Patrol","/tanks.html"],
    ["p-ideas","Boîte à idées","/ideas.html"],
    ["p-guitar","Guitar Trainer","/MusicTrainer/guitar/"]
  ];
  if(P==='/project.html'||P==='/project')P='/ideas.html';
  var page = apps.find(function (item) {
    var path = item[2].toLowerCase();
    return P === path || (path !== '/' && path.endsWith('/') && P === path.slice(0,-1)) || (path.endsWith('/') && P === path + 'index.html') ||
      (path.endsWith('.html') && P === path.slice(0,-5));
  }) || (/^\/musictrainer(?:\/index\.html|\/)?$/.test(P) ? ["p-music","Music Trainer","/MusicTrainer/"] : apps[0]);
  document.body.classList.add(page[0]);
  if(["p-piano","p-guitar"].includes(page[0]))document.body.classList.add("p-music");

  /* thème : même clé « theme » que les autres pages ('auto' | 'light' | 'dark') */
  var mq = matchMedia('(prefers-color-scheme:dark)');
  var stored = function () { try { return JSON.parse(localStorage.getItem('theme')) || 'auto'; } catch (e) { return 'auto'; } };
  var isDark = function () { var t = root.dataset.theme; return t === 'dark' || (t !== 'light' && mq.matches); };
  var t0 = stored(); if (t0 === 'auto') delete root.dataset.theme; else root.dataset.theme = t0;

  var SUN = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19"/></svg>';
  var MOON = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14a8 8 0 1 1-10-10 6.5 6.5 0 0 0 10 10z"/></svg>';

  var bar = document.createElement('div'); bar.className = 'site-bar'; bar.setAttribute('role', 'banner');
  const glyph=path=>'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>';
  const icons=[glyph('M3 10 12 3l9 7v11h-6v-8H9v8H3Z'),...["<svg viewBox=\"0 0 56 56\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"7\" y=\"11\" width=\"42\" height=\"38\" rx=\"5\"/><path d=\"M7 22h42M18 6v10M38 6v10\"/><path d=\"M19 33l6 6 12-12\"/></svg>","<svg viewBox=\"0 0 56 56\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M28 14c-4.5-3-10.5-4-16-4v32c5.5 0 11.5 1 16 4 4.5-3 10.5-4 16-4V10c-5.5 0-11.5 1-16 4z\"/><path d=\"M28 14v32\"/></svg>","<svg viewBox=\"0 0 56 56\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"6\" y=\"10\" width=\"44\" height=\"30\" rx=\"5\"/><path d=\"M20 48h16\"/><path d=\"M24 18l12 7-12 7z\" fill=\"currentColor\"/></svg>","<svg viewBox=\"0 0 56 56\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><circle cx=\"28\" cy=\"28\" r=\"18\"/><text x=\"28\" y=\"36\" text-anchor=\"middle\" fill=\"currentColor\" stroke=\"none\" font-size=\"24\" font-family=\"sans-serif\">あ</text></svg>","<svg viewBox=\"0 0 56 56\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"6\" y=\"12\" width=\"44\" height=\"32\" rx=\"4\"/><path d=\"M17 12v32M28 12v32M39 12v32\"/><rect x=\"13\" y=\"12\" width=\"8\" height=\"18\" fill=\"currentColor\"/><rect x=\"24\" y=\"12\" width=\"8\" height=\"18\" fill=\"currentColor\"/><rect x=\"35\" y=\"12\" width=\"8\" height=\"18\" fill=\"currentColor\"/></svg>","<svg viewBox=\"0 0 56 56\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M10 44L40 14\"/><path d=\"M34 12h10v10\"/><path d=\"M8 40l8 8M14 34l8 8\"/><path d=\"M46 44L16 14\"/><path d=\"M22 12H12v10\"/></svg>"]];
  icons.push(glyph('M5 12h14a4 4 0 0 1 0 8H5a4 4 0 0 1 0-8z M6 12V8h3V5h6v3h3v4 M15 6h7 M6 16h.1 M12 16h.1 M18 16h.1'));
  icons.push(glyph('M9 18c0-4-4-4-4-9a7 7 0 1 1 14 0c0 5-4 5-4 9z M10 21h4 M12 18v-6l-2-2m2 2 2-2'));
  icons.push(glyph('M15 5l4-4 4 4-4 4-1-1-5 5c1 3-.1 6-2 8-2.5 2.5-6 2-8-0-2-2-2.5-5.5 0-8 2-2 5-3 8-2l5-5z M7 17l2 2'));
  const short=['Accueil','Agenda','Carnet','Séries','Japonais','Piano','Qiyana','Tanks','Idées','Guitare'];
  if(page[0]==='p-series')document.getElementById('app').before(document.getElementById('nav'));
  const mobile=matchMedia('(max-width: 899px)');
  const narrow=matchMedia('(max-width: 1199px)');
  bar.innerHTML='<div class="sb-in"><button type="button" class="rail-switch" aria-controls="wk-rail"></button><span class="sb-title"></span><button type="button" class="wk-theme"></button></div>';
  bar.querySelector('.sb-title').textContent=page===apps[0]?'Tableau de bord':page[1];
  const btn=bar.querySelector('.wk-theme'),switcher=bar.querySelector('.rail-switch');
  switcher.innerHTML=glyph('M3 4h18v16H3z M9 4v16');
  const rail=document.createElement('div'), dock=document.createElement('div');
  rail.id='wk-rail';dock.id='wk-dock';
  for(const node of [rail,dock]){
    node.setAttribute('role','navigation');
    node.setAttribute('aria-label',node===rail?'Applications':'Navigation rapide');
    document.body.append(node);
  }
  function entry(i,compact=false){
    const link=document.createElement('a');
    link.href=apps[i][2];link.title=apps[i][1];link.setAttribute('aria-label',apps[i][1]);
    link.innerHTML=icons[i]+'<span>'+(compact?short[i]:apps[i][1])+'</span>';
    if(page===apps[i])link.setAttribute('aria-current','page');
    return link;
  }
  rail.innerHTML='<a class="wk-name" href="/" aria-label="Wakasura"><img src="/wakasura-192.png" width="32" height="32" alt="" style="border-radius:9px;flex:none"><span>Wakasura</span></a>';
  rail.append(entry(0));
  for(const [label,ids] of [['Quotidien',[1,8,2,3]],['Entraînement',[5,9,4]],['Jeux',[7,6]]]){
    const h=document.createElement('strong');h.textContent=label;rail.append(h);
    for(const i of ids)rail.append(entry(i));
  }
  for(const i of [0,1,5,9,3])dock.append(entry(i,true));
  const toggle=document.createElement('button');
  toggle.type='button';toggle.setAttribute('aria-controls','wk-rail');
  toggle.innerHTML=glyph('M4 5h16M4 12h16M4 19h16')+'<span>Plus</span>';
  dock.append(toggle);
  const shade=document.createElement('div');shade.id='wk-shade';document.body.append(shade);
  let pref=null;
  try{
    pref=localStorage.getItem('waka.rail');
    if(page!==apps[0]&&page[0]!=='p-music')localStorage.setItem('waka.last',page[0]);
  }catch{}
  function expand(open){
    root.classList.toggle('wk-open',open);
    rail.inert=mobile.matches&&!open;
    toggle.setAttribute('aria-expanded',String(open));
    if(open)(rail.querySelector('[aria-current]')||rail.querySelector('a')).focus();
  }
  function layout(){
    const mini=pref?pref==='mini':narrow.matches||['p-music','p-piano','p-guitar','p-book','p-tanks'].includes(page[0]);
    root.classList.toggle('wk-mini',mini);
    root.classList.add('wk-layout');
    switcher.setAttribute('aria-expanded',String(!mini));
    switcher.title=mini?'Développer le menu':'Réduire le menu';
    switcher.setAttribute('aria-label',switcher.title);
    expand(false);
  }
  switcher.onclick=()=>{
    pref=root.classList.contains('wk-mini')?'wide':'mini';
    try{localStorage.setItem('waka.rail',pref)}catch{}
    layout();window.dispatchEvent(new Event('resize'));
  };
  toggle.onclick=()=>expand(!root.classList.contains('wk-open'));
  shade.onclick=()=>expand(false);
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&root.classList.contains('wk-open')){expand(false);toggle.focus()}
  });
  document.addEventListener('focusin',e=>{
    if(root.classList.contains('wk-open')&&!rail.contains(e.target)&&!dock.contains(e.target))expand(false);
  });
  mobile.addEventListener('change',layout);narrow.addEventListener('change',layout);layout();
  if(page===apps[0]){
    const grid=document.getElementById('wk-apps');
    if(grid){
      const descriptions=['','Tâches et calendrier','Notes et recettes','Épisodes et sorties','Leçons et révisions','Jeux, partitions et exercices','Matchups et combos','Chars et ricochets','Projets et notes techniques','Manche, tablatures et accordeur'];
      for(const i of [1,8,2,5,9,4,3,7,6]){
        const a=entry(i);a.removeAttribute('aria-label');a.dataset.app=apps[i][0];
        const text=a.querySelector('span'),sub=document.createElement('small');
        sub.textContent=descriptions[i];text.append(sub);grid.append(a);
      }
      let last;
      try{const saved=localStorage.getItem('waka.last');last=apps.find(x=>x[0]===(saved==='p-music'?'p-piano':saved))}catch{}
      const resume=document.getElementById('wk-resume');
      if(last&&last!==apps[0]){resume.href=last[2];resume.textContent='Reprendre · '+last[1]}
    }
  }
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
  btn.before(cloud);
  const panel=document.createElement('dialog');
  panel.id='waka-panel';
  panel.setAttribute('aria-labelledby','waka-heading');
  panel.innerHTML='<form method="dialog"><button aria-label="Fermer">×</button></form><h2 id="waka-heading">Synchronisation</h2><strong></strong><p>Agenda et Carnet utilisent déjà Firebase. Active aussi la copie de tes idées et des autres applications sur ce navigateur.</p><output role="status">Chargement de Firebase…</output><div><button hidden data-sync-now>Connexion Google</button><button hidden data-pause>Mettre en pause</button><button hidden data-signout>Se déconnecter</button></div><small>La déconnexion conserve les données locales. Sur un appareil partagé, utilise un profil de navigateur personnel.</small>';
  document.body.append(panel);
  cloud.onclick=()=>{expand(false);panel.showModal()};
  if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{
    window.wakaReady=true;window.dispatchEvent(new Event('waka-ready'));
  }).catch(()=>window.dispatchEvent(new Event('waka-cache-error')));
  if(page[0]==='p-agenda'||page[0]==='p-book'){
    const login=document.getElementById('login');
    if(login){
      const warning=document.createElement('p');login.append(warning);
      const connection=()=>{warning.hidden=navigator.onLine;warning.textContent='Hors connexion. Reconnecte-toi puis recharge la page pour accéder à ton compte.'};
      window.addEventListener('offline',connection);window.addEventListener('online',connection);connection();
    }
  }
  const start=()=>import('/firebase-sync.js').then(()=>{panel.querySelector('[data-sync-now]').hidden=false}).catch(()=>{
    panel.querySelector('output').textContent='Firebase indisponible. Vérifie ta connexion et recharge la page.';
    cloud.dataset.error='true';
  });
  if(document.readyState==='complete')start();else window.addEventListener('load',start,{once:true});
  btn.addEventListener('click',()=>window.dispatchEvent(new CustomEvent('waka-change',{detail:'preferences'})));
})();
