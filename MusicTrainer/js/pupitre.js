(()=>{
  const page=$('trainerPage'),toggle=$('standToggle'),keys=$('standKeys');
  const mic=$('modeSeg').nextElementSibling, proxy=$('standMic');
  const phone=matchMedia('(max-width: 700px), (max-width: 1024px) and (max-height: 560px)');
  const wide=matchMedia('(orientation: landscape)');
  const status=page.querySelector(':scope > [role="status"]');
  status?.classList.add('standStatus');
  let active=false,showKeys=true,scroll=0;
  function refresh(){
    const measures=!$('tools').hidden && !S.full;
    $('standPrev').hidden=$('standNext').hidden=!measures;
    $('standTitle').textContent=({game:'Jeu',partition:'Partition',drill:'Exercices'})[S.ui]||'Piano';
    keys.hidden=$('kbWrap').hidden;
    keys.setAttribute('aria-pressed',String(showKeys));
    page.classList.toggle('noKeys',active&&!showKeys);
    proxy.setAttribute('aria-pressed',mic.getAttribute('aria-pressed')||'false');
    proxy.textContent=mic.textContent==='Annuler'?'Annuler':'Micro';
  }
  function layout(){
    refresh();
    requestAnimationFrame(()=>{if(!page.hidden){buildKeyboard();draw()}});
  }
  function setStand(on){
    if(on===active)return;
    if(on)scroll=window.scrollY;
    active=on;
    document.body.classList.toggle('stand',on);
    toggle.textContent=on?'Retour':'⛶ Pupitre';
    toggle.setAttribute('aria-pressed',String(on));
    layout();
    if(!on)requestAnimationFrame(()=>window.scrollTo(0,scroll));
  }
  toggle.onclick=()=>setStand(!active);
  keys.onclick=()=>{showKeys=!showKeys;layout()};
  proxy.onclick=()=>mic.click();
  $('standPrev').onclick=()=>$('prev').click();
  $('standNext').onclick=()=>$('next').click();
  const watch=new MutationObserver(refresh);
  watch.observe(mic,{attributes:true,childList:true});
  for(const id of ['tools','kbWrap','gameBar','exoBar'])watch.observe($(id),{attributes:true,attributeFilter:['hidden']});
  new MutationObserver(()=>{if(page.hidden)setStand(false)}).observe(page,{attributes:true,attributeFilter:['hidden']});
  document.addEventListener('keydown',e=>{if(active&&e.key==='Escape')setStand(false)});
  function rotate(){
    if(!phone.matches || page.hidden)setStand(false);
    else if(wide.matches && !active && !S.quiz && !S.full && !document.querySelector('dialog[open]'))setStand(true);
    else if(active)layout();
  }
  wide.addEventListener('change',()=>requestAnimationFrame(rotate));
  phone.addEventListener('change',()=>requestAnimationFrame(rotate));
  refresh();
})();