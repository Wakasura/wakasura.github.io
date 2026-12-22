(()=>{
  const page=$('trainerPage'),toggle=$('standToggle'),keys=$('standKeys');
  const mic=$('modeSeg').nextElementSibling, proxy=$('standMic');
  const phone=matchMedia('(max-width: 700px), (max-width: 1024px) and (max-height: 560px)');
  const wide=matchMedia('(orientation: landscape)');
  const status=page.querySelector(':scope > [role="status"]');
  status?.classList.add('standStatus');
  let active=false,showKeys=true,scroll=0;
  let lastProfile='', percent=55;
  const profile=()=>[S.full?'page':'line',wide.matches?'wide':'tall'].join('.');
  const defaultZoom=()=>S.full?85:wide.matches?55:50;
  function zoomUI(){
    const group=$('standZoom');
    group.hidden=!active || S.mode!=='partition' || S.quiz || S.noStaff;
    page.classList.toggle('hasZoom',!group.hidden);
    if(group.hidden)return;
    const key='waka.pupitre.zoom.'+profile();
    if(key!==lastProfile){
      lastProfile=key;
      percent=defaultZoom();
      try{
        const saved=Number(localStorage.getItem(key));
        if(saved>=30 && saved<=120)percent=saved;
      }catch{}
    }
    page.dataset.scale=String(percent/100);
    $('standMinus').disabled=percent<=30;
    $('standPlus').disabled=percent>=120;
    $('standPercent').textContent=percent+' %';
  }
  function changeZoom(delta){
    percent=delta?Math.max(30,Math.min(120,percent+delta)):defaultZoom();
    try{localStorage.setItem(lastProfile,String(percent))}catch{}
    zoomUI();
    draw();
  }
  $('standMinus').onclick=()=>changeZoom(-5);
  $('standPlus').onclick=()=>changeZoom(5);
  $('standPercent').onclick=()=>changeZoom(0);
  const picker=$('standScore');
  function fillScores(){
    picker.replaceChildren(new Option('Mes partitions',''));
    LIB.forEach((score,i)=>picker.add(new Option(score.title||score.fname,String(i))));
    syncScore();
  }
  function syncScore(){
    picker.hidden=!active || !LIB.length || (S.full && !$('pageNav').hidden);
    $('standTitle').hidden=!picker.hidden;
    picker.value=S.ui==='partition' && LIB[S.si] ? String(S.si) : '';
  }
  picker.onchange=()=>{
    if(picker.value===''){syncScore();return}
    const i=Number(picker.value);
    if(!LIB[i]){fillScores();return}
    S.keepFull=!!S.full;
    openScore(i);
    layout();
  };
  new MutationObserver(fillScores).observe($('lib'),{childList:true});
  fillScores();
  function refresh(){
    syncScore();
    zoomUI();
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
  for(const id of ['tools','kbWrap','gameBar','exoBar','pageNav'])watch.observe($(id),{attributes:true,attributeFilter:['hidden']});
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