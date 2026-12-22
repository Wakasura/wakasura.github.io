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
  const guitar=page==='guitar', theory=page==='gtheory';
  if(!guitar){gxStop();gMicStop();}
  if(page!=='learning')Learning.Rhythm.stop();
  $('guitarPage').hidden=!guitar;$('gTheoryPage').hidden=!theory;$('learningPage').hidden=page!=='learning';
  $('guitarTab').setAttribute('aria-current',guitar?'page':'false');
  $('gTheoryTab').setAttribute('aria-current',theory?'page':'false');
  $('learningTab').setAttribute('aria-current',page==='learning'?'page':'false');
  if(guitar)gShow();else if(theory)gtShowIndex();else Learning.render();
}
$('guitarTab').onclick=()=>showPage('guitar');
$('gTheoryTab').onclick=()=>showPage('gtheory');
$('learningTab').onclick=()=>showPage('learning');
function guitarPractice(p){
  showPage('guitar');
  if(p.x){GC.exo=p.x;GC.variant=p.v;GC.tonic=p.t||'';GC.pos=p.pos||'0';GC.hints=true;gxUI();gSetMode('drill');}
  else {GC.game=p.g||'find';GC.set=p.set||'open';gSetMode('game');}
  window.scrollTo(0,0);
}
addEventListener('pagehide',()=>{gxStop();gMicStop()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)gMicStop()});
gShow();

const gTask=(title,description,lesson,x,v,t='',pos='')=>({title,description,lesson,x,v,t,pos,id:[x,v,t,pos].join(':')});
const gRh=(title,description,rhythm)=>({title,description,lesson:5,rhythm,id:'rhythm:'+rhythm});
Learning.init({
  page:()=>showPage('learning'),lesson:i=>{showPage('gtheory');gtOpen(i);},practice:guitarPractice,
  levels:[
    {title:'Débutant',description:'Repères du manche, accords ouverts et régularité.',tasks:[
      gTask('Ligne chromatique','Repère les cases 0 à 12 sur la corde de Mi grave.',0,'chromo','0'),
      gTask('Quatre doigts','Utilise index, majeur, annulaire et auriculaire sur six cordes.',6,'dex','basic'),
      gRh('Pulsation régulière','Compte quatre temps, une attaque par temps.','quarter'),
      gTask('Accords ouverts en Sol','Enchaîne Sol, Do et Ré sans t’arrêter.',2,'prog','IVV','G')]},
    {title:'Intermédiaire',description:'Gammes complètes, arpèges et battements.',tasks:[
      gTask('Pentatonique de La mineur','Monte de La à La, puis redescends.',4,'octave','pmin','9','0'),
      gTask('Arpège de Do','Lis le diagramme et joue chaque corde séparément.',1,'arp','up','C'),
      gRh('Battement pop','Alterne bas et haut, respecte les silences.','strum'),
      gTask('Fingerpicking','Garde une position de Do et alterne pouce et doigts.',7,'picking','alternating','C')]},
    {title:'Avancé',description:'Navigation, harmonie et coordination.',tasks:[
      gTask('Sauts de cordes','Travaille la précision du médiator et la main gauche.',7,'dex','skip'),
      gTask('Gamme blues de La','Ajoute la quinte diminuée sans perdre le repère de la tonique.',4,'octave','blues','9','0'),
      gTask('Progression mineure avec barré','En Si mineur : Si mineur, Mi mineur, Fa♯7, Si mineur.',3,'prog','minor','D'),
      gRh('Contretemps','Joue le motif sur les subdivisions faibles.','sync')]}]
});
