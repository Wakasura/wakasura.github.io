function toggleMenu(open){
  open = open ?? !$('drawer').classList.contains('open');
  $('drawer').classList.toggle('open',open); $('drawerOv').classList.toggle('open',open);
  $('drawer').setAttribute('aria-hidden',!open); $('menuBtn').setAttribute('aria-expanded',open);
}
$('menuBtn').onclick = () => toggleMenu();
$('drawerOv').onclick = $('drawerClose').onclick = () => toggleMenu(false);
addEventListener('keydown', e => { if(e.key==='Escape') toggleMenu(false); });

const THEMES = ['auto','light','dark'], THL = {auto:'automatique', light:'clair', dark:'sombre'};
function setupTheme(previous='auto'){
  let theme = 'auto';
  try {
    theme = JSON.parse(localStorage.getItem('theme')) || previous;
    if(!THEMES.includes(theme)) theme='auto';
    if(localStorage.getItem('theme')===null && theme!=='auto') localStorage.setItem('theme', JSON.stringify(theme));
  } catch(e) { theme=THEMES.includes(previous)?previous:'auto'; }
  const apply = t => {
    if(t==='auto') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = t;
    $('theme').textContent = 'Thème : '+THL[t];
  };
  apply(theme);
  $('theme').onclick = () => {
    const current=document.documentElement.dataset.theme || 'auto';
    const next=THEMES[(THEMES.indexOf(current)+1)%THEMES.length];
    try{localStorage.setItem('theme',JSON.stringify(next));}catch(e){}
    apply(next);
    window.dispatchEvent(new CustomEvent('waka-change',{detail:'preferences'}));
  };
  new MutationObserver(()=>{ $('theme').textContent='Thème : '+THL[document.documentElement.dataset.theme||'auto']; })
    .observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
}
