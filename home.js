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
    problem?'Agenda indisponible pour le moment.':ready?'Aucune tâche ni événement personnel prévu aujourd’hui.':'Connecte-toi via le nuage pour voir tes tâches et événements.', '/agenda.html');
  const shows=read('data').shows;
  const next=upcoming(shows,read('cache'),today);
  rows('wk-shows',next.map(e=>[e.date===today?'Ce jour':new Date(e.date+'T12:00').toLocaleDateString('fr-BE',{day:'numeric',month:'short'}),e.label,e.code]),
    Object.keys(shows||{}).length?'Aucune nouvelle date annoncée pour tes séries.':'Ajoute une série pour voir les prochaines sorties.', '/series.html');
  const metric=(app,value)=>{const sub=document.querySelector('[data-app="p-'+app+'"] small');if(sub){sub.dataset.original??=sub.textContent;sub.textContent=value||sub.dataset.original}};
  const count=Object.keys(shows||{}).length;
  metric('series',count?count+' série'+(count>1?'s suivies':' suivie'):'');
  const music=read('pt'),last=music.lastScore;
  metric('music',typeof last==='string'&&last?last:music.best?'Meilleure série · '+music.best:'');
  const done=Object.values(read('nj').done||{}).filter(Boolean).length;
  metric('japanese',done?done+' étape'+(done>1?'s terminées':' terminée'):'');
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
