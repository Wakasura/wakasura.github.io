const byId=id=>document.getElementById(id);
const read=k=>{try{return JSON.parse(localStorage.getItem(k))||{}}catch{return {}}};
const dayKey=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const occ=(e,day)=>{
  if(e.date===day)return true;
  if(!e.rep||!e.date||day<e.date||(e.until&&day>e.until))return false;
  const a=new Date(e.date+"T00:00"),b=new Date(day+"T00:00");
  if(e.rep==="daily")return true;
  if(e.rep==="weekly")return Math.round((b-a)/864e5)%7===0;
  if(e.rep==="monthly")return a.getDate()===b.getDate();
  return false;
};

function upcoming(shows,cache,today){
  const rows=[];
  for(const [id,s] of Object.entries(shows||{})){
    if(!s||s.dropped||!Array.isArray(cache[id]?.eps))continue;
    for(const [season,ep,,date] of cache[id].eps){
      if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||date<today||s.seen?.[season+'-'+ep])continue;
      rows.push({date,label:s.name,code:'S'+String(season).padStart(2,'0')+'E'+String(ep).padStart(2,'0')});
    }
  }
  return rows.sort((a,b)=>a.date.localeCompare(b.date)).slice(0,3);
}
let first='',tasks=[],events=[],ready=false,problem=false;
function rows(id,items,empty,url){
  const el=byId(id);el.replaceChildren();
  if(!items.length){const p=document.createElement('p');p.textContent=empty;el.append(p);return}
  for(const [when,label,code] of items){
    const link=document.createElement('a'),time=document.createElement('small'),title=document.createElement('span');
    link.className='wk-row';link.href=url;time.textContent=when;title.textContent=label;link.title=label;
    link.append(time,title);if(code){const badge=document.createElement('b');badge.textContent=code;link.append(badge)}el.append(link);
  }
}
function refresh(){
  const now=new Date(),today=dayKey(now);
  byId('wk-date').dateTime=today;
  byId('wk-date').textContent=now.toLocaleDateString('fr-BE',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  byId('wk-hello').textContent=(now.getHours()>=18?'Bonsoir':'Bonjour')+(first?' '+first:'');
  const agenda=[...events.filter(e=>occ(e,today)).map(e=>[e.start||'Journée',e.title]),
    ...tasks.filter(t=>!t.done&&t.date===today).map(t=>[t.time||'À faire',t.title])];
  rows('wk-day',agenda.sort((a,b)=>a[0].localeCompare(b[0])).slice(0,3),
    !navigator.onLine?'Hors connexion · reconnecte-toi pour actualiser l’agenda.':problem?'Agenda indisponible pour le moment.':ready?'Aucune tâche ni événement personnel prévu aujourd’hui.':'Connecte-toi via le nuage pour voir tes tâches et événements.', '/agenda.html');
  const shows=read('data').shows;
  const next=upcoming(shows,read('cache'),today);
  rows('wk-shows',next.map(e=>[e.date===today?'Ce jour':new Date(e.date+'T12:00').toLocaleDateString('fr-BE',{day:'numeric',month:'short'}),e.label,e.code]),
    Object.keys(shows||{}).length?'Aucune nouvelle date annoncée pour tes séries.':'Ajoute une série pour voir les prochaines sorties.', '/series.html');
  const metric=(app,value)=>{const sub=document.querySelector('[data-app="p-'+app+'"] small');if(sub){sub.dataset.original??=sub.textContent;sub.textContent=value||sub.dataset.original}};
  const count=Object.keys(shows||{}).length;
  metric('series',count?count+' série'+(count>1?'s suivies':' suivie'):'');
  const music=read('pt'),last=music.lastScore;
  metric('piano',typeof last==='string'&&last?last:music.best?'Meilleure série · '+music.best:'');
  const done=Object.values(read('nj').done||{}).filter(Boolean).length;
  metric('japanese',done?done+' étape'+(done>1?'s terminées':' terminée'):'');
  const stats=[];
  if(typeof last==='string'&&last)stats.push(['Partition',last]);
  if(music.best)stats.push(['Record',music.best+' bonnes réponses de suite']);
  rows('wk-music',stats.length?stats.map(([a,b])=>['Piano · '+a,b]):[['Piano','Commencer à jouer']], '', '/MusicTrainer/piano/');
  const guitar=read('ptg');
  const guitarStats=guitar.best?[['Guitare · Record',guitar.best+' bonnes réponses de suite']]:[['Guitare','Commencer à jouer']];
  rows('wk-guitar',guitarStats,'','/MusicTrainer/guitar/');
  metric('guitar',guitar.best?'Meilleure série · '+guitar.best:'');
  const correct=Object.values(read('nj').ok||{}).reduce((a,b)=>a+(Number(b)||0),0);
  rows('wk-study',done||correct?[['Parcours',done+' étape'+(done===1?' terminée':'s terminées')],['Quiz',correct+' bonne'+(correct===1?' réponse':'s réponses')]]:[],'Commence une leçon de japonais.', '/Japanese-Trainer/Japanese-Trainer.html');
  const ideas=read('waka.ideas');
  const ongoing=Array.isArray(ideas)?ideas.filter(p=>!p.archived&&p.stage==='En cours').length:0;
  metric('ideas',ongoing?ongoing+' projet'+(ongoing>1?'s':'')+' en cours':'');
  const record=Number(read('dune.best'));metric('tanks',record?'Record · '+record+' pts':'');
  const fav=read('qfav').length;
  metric('qiyana',fav?fav+' favori'+(fav>1?'s':''):'');
}
export function attachAgenda(auth,db,onAuthStateChanged,collection,onSnapshot){
  let stops=[],session=0;
  onAuthStateChanged(auth,u=>{
    const token=++session;
    stops.forEach(stop=>stop());stops=[];tasks=[];events=[];ready=false;problem=false;
    first=u?.displayName?.trim().split(/\s+/)[0]||'';
    refresh();
    if(!u)return;
    const loaded=new Set();
    for(const name of ['tasks','events']){
      stops.push(onSnapshot(collection(db,'users',u.uid,name),snap=>{
        if(token!==session)return;
        const values=snap.docs.map(d=>d.data());
        if(name==='tasks')tasks=values;else events=values;
        loaded.add(name);ready=loaded.size===2;refresh();
      },()=>{if(token===session){problem=true;refresh()}}));
    }
  });
}
refresh();
window.addEventListener('waka-status',refresh);
window.addEventListener('storage',refresh);
window.addEventListener('pageshow',refresh);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
setInterval(()=>{if(!document.hidden)refresh()},60000);

const cards=[...document.querySelectorAll('[data-widget]')];
const defaults=()=>cards.map((el,i)=>({id:el.dataset.widget,visible:i<2,wide:false}));
const grid=document.querySelector('.today-grid'),settings=byId('wk-settings'),choices=byId('wk-choices');
function savedLayout(){
  const raw=read('waka.dashboard'),base=defaults();
  if(!Array.isArray(raw))return base;
  const out=[];
  for(const item of raw){
    const i=base.findIndex(x=>x.id===item?.id);
    if(i<0)continue;
    out.push({...base.splice(i,1)[0],visible:item.visible!==false,wide:!!item.wide});
  }
  return out.concat(base);
}
let layout=savedLayout(),drag;
function saveLayout(){
  try{
    localStorage.setItem('waka.dashboard',JSON.stringify(layout));
    window.dispatchEvent(new CustomEvent('waka-change',{detail:'preferences'}));
  }catch{byId('wk-network').textContent='Impossible de conserver la disposition.'}
  arrange();
}
function move(from,to){
  if(from===to||to<0||to>=layout.length)return;
  layout.splice(to,0,layout.splice(from,1)[0]);saveLayout();
}
function arrange(){
  choices.replaceChildren();
  const shown=layout.filter(x=>x.visible).length;
  grid.hidden=!shown;
  layout.forEach((item,i)=>{
    const card=cards.find(el=>el.dataset.widget===item.id),title=card.querySelector('h2').textContent;
    grid.append(card);card.hidden=!item.visible;card.classList.toggle('wk-wide',item.wide||shown===1);
    const row=document.createElement('div'),label=document.createElement('label'),check=document.createElement('input');
    row.draggable=true;row.ondragstart=e=>{drag=i;e.dataTransfer.setData('text/plain',title)};
    row.ondragover=e=>e.preventDefault();row.ondragend=()=>drag=null;
    row.ondrop=e=>{e.preventDefault();if(Number.isInteger(drag))move(drag,i);drag=null};
    check.type='checkbox';check.checked=item.visible;
    check.onchange=()=>{item.visible=check.checked;saveLayout();choices.children[i].querySelector('input').focus()};
    label.append(check,' '+title);row.append(label);
    function control(text,name,fn,disabled){
      const b=document.createElement('button');b.textContent=text;b.title=name+' · '+title;b.setAttribute('aria-label',b.title);
      b.disabled=disabled;b.onclick=fn;row.append(b);return b;
    }
    const size=control(item.wide?'Large':'Standard','Changer la largeur',()=>{item.wide=!item.wide;saveLayout();choices.children[i].querySelector('button').focus()},!item.visible);
    size.setAttribute('aria-pressed',String(item.wide));
    for(const delta of [-1,1])control(delta<0?'↑':'↓',delta<0?'Monter':'Descendre',()=>{
      move(i,i+delta);choices.children[i+delta].querySelector('input').focus();
    },!layout[i+delta]);
    choices.append(row);
  });
}
function edit(open){
  settings.hidden=!open;byId('wk-edit').setAttribute('aria-expanded',String(open));
  if(!open)byId('wk-edit').focus();
}
byId('wk-edit').onclick=()=>edit(settings.hidden);
byId('wk-done').onclick=()=>edit(false);
byId('wk-reset').onclick=()=>{layout=defaults();saveLayout()};
function applyLayout(){layout=savedLayout();arrange()}
window.addEventListener('waka-layout',applyLayout);
window.addEventListener('storage',e=>{if(e.key==='waka.dashboard')applyLayout()});
arrange();
const install=byId('wk-install'),standalone=matchMedia('(display-mode: standalone)');
function network(){
  byId('wk-network').textContent=!navigator.onLine?'Hors connexion':window.wakaReady?'Accès hors ligne prêt':'';
  install.hidden=standalone.matches||!!navigator.standalone;
}
for(const type of ['online','offline','waka-ready'])window.addEventListener(type,()=>{network();refresh()});
window.addEventListener('waka-cache-error',()=>byId('wk-network').textContent='Cache indisponible');
window.addEventListener('appinstalled',()=>{install.hidden=true;window.wakaInstall=null});
install.onclick=async()=>{
  if(window.wakaInstall){
    const prompt=window.wakaInstall;window.wakaInstall=null;
    await prompt.prompt();await prompt.userChoice;
  }else alert('Si Wakasura est déjà installée, ouvre-la depuis tes applications. Sinon, utilise le menu du navigateur et choisis Installer ou Ajouter à l’écran d’accueil. Sur iPhone, ouvre Partager dans Safari.');
};
network();
