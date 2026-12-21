/* Démarrage et réglages spécifiques à la guitare. */
const theorySound = gSound;
audioFeedback = gfb;
setupTheme((()=>{try{return JSON.parse(localStorage.getItem('pt')||'{}').theme}catch(e){return 'auto'}})());
$('snd').checked=GC.snd;
$('snd').onchange=e=>{GC.snd=e.target.checked;gSave()};
for(const [id,key] of [['solf','solfege'],['corr','corr']]){
  const button=$(id);
  button.setAttribute('aria-pressed',!!GC[key]);
  button.onclick=()=>{ GC[key]=!GC[key]; button.setAttribute('aria-pressed',GC[key]); gSave(); gRefreshSettings(); };
}
$('resetStats').onclick=()=>{
  if(!confirm('Réinitialiser les statistiques de guitare ?'))return;
  GC.best=GT.streak=0;gSave();toggleMenu(false);gRender();gfb('Statistiques réinitialisées',true);
};
function showPage(page){
  toggleMenu(false);
  const guitar=page==='guitar';
  if(!guitar){gxStop();gMicStop();}
  $('guitarPage').hidden=!guitar;
  $('gTheoryPage').hidden=guitar;
  $('guitarTab').setAttribute('aria-current',guitar?'page':'false');
  $('gTheoryTab').setAttribute('aria-current',guitar?'false':'page');
  if(guitar)gShow();else gtShowIndex();
}
$('guitarTab').onclick=()=>showPage('guitar');
$('gTheoryTab').onclick=()=>showPage('gtheory');
addEventListener('pagehide',()=>{gxStop();gMicStop()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)gMicStop()});
gShow();
