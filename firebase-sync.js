import {initializeApp,getApps,getApp} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {getAuth,onAuthStateChanged,GoogleAuthProvider,signInWithPopup,signOut} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {getFirestore,collection,doc,Bytes,getDocFromServer,runTransaction,onSnapshot,serverTimestamp} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import {groups,encode,decode,readLocal,restore,direction,releases} from './sync-core.js';
const firebaseConfig = {
  apiKey: "AIzaSyCCpCJmu0HuUqEJ31E8I6VNSQMkIzL0xYo",
  authDomain: "agenda-5928a.firebaseapp.com",
  projectId: "agenda-5928a",
  storageBucket: "agenda-5928a.firebasestorage.app",
  messagingSenderId: "789764381866",
  appId: "1:789764381866:web:82d6de44e7f54ae7d144d3"
};
const app=getApps().length?getApp():initializeApp(firebaseConfig);
const db=getFirestore(app),auth=getAuth(app);
const btn=document.getElementById('waka-cloud'),panel=document.getElementById('waka-panel');
const info=panel.querySelector('output'),account=panel.querySelector('strong'),action=panel.querySelector('[data-sync-now]'),logout=panel.querySelector('[data-signout]');
const ownerKey='waka.sync.uid',activeKey='waka.sync.active';
const all=Object.keys(groups);
function visibleGroups(){
  const pages={'p-ideas':['idees'],'p-series':['series'],'p-piano':['musique','partitions'],'p-guitar':['musique','tablatures'],'p-music':['musique','partitions','tablatures'],'p-japanese':['japonais'],'p-qiyana':['qiyana'],'p-agenda':['series']};
  const page=Object.keys(pages).find(p=>document.body.classList.contains(p));
  return document.body.classList.contains('p-home')?all:['preferences',...(pages[page]||[])];
}
let user=null,stop,chain=Promise.resolve(),generation=0,refreshNeeded=false;
const prefix=(u,n)=>'waka.sync.'+u.uid+'.'+n;
const ref=(u,n)=>doc(db,'users',u.uid,'wakaSync',n);
const active=()=>user&&localStorage.getItem(ownerKey)===user.uid&&localStorage.getItem(activeKey)==='yes';
function status(message,error=false){
  info.textContent=message;
  btn.title=message;
  btn.dataset.error=String(error);
  window.dispatchEvent(new CustomEvent('waka-status',{detail:{message,error}}));
}
function report(e){
  const msg=e.code==='permission-denied'?'Accès Firestore refusé. Vérifie les règles de wakaSync.':
    e.code==='unavailable'?'Hors connexion. Modifications conservées sur cet appareil.':
    e.code?.startsWith('auth/')?'Connexion Google interrompue. Réessaie depuis le menu nuage.':
    'Synchronisation interrompue · '+(e.message||e.code);
  status(msg,true);
}
function guard(u){
  if(auth.currentUser?.uid!==u.uid||!active())throw Error('Compte ou synchronisation modifié');
}
async function unpack(u,n,m){
  if(m.bytes)return decode(m.bytes.toUint8Array(),m);
  const parts=[];
  for(let i=0;i<m.count;i++){
    const snap=await getDocFromServer(ref(u,n+'-'+i));
    if(snap.data()?.hash!==m.hash)throw Error('Données modifiées, réessaie');
    parts.push(snap.data().bytes.toUint8Array());
  }
  return decode(new Uint8Array(await new Blob(parts).arrayBuffer()),m);
}
async function upload(u,n,item,old){
  const size=650000, count=item.data.length<=size?0:Math.ceil(item.data.length/size);
  if(count>12)throw Error('Collection '+n+' trop volumineuse pour un envoi unique');
  await runTransaction(db,async tx=>{
    const current=(await tx.get(ref(u,n))).data();
    guard(u);
    if(current?.hash!==old?.hash)throw Error('Modification simultanée de '+n+'. Relance la synchronisation.');
    const meta={hash:item.hash,count,compressed:item.compressed,updated:serverTimestamp()};
    if(!count)meta.bytes=Bytes.fromUint8Array(item.data);
    for(let i=0;i<count;i++)tx.set(ref(u,n+'-'+i),{hash:item.hash,bytes:Bytes.fromUint8Array(item.data.slice(i*size,(i+1)*size))});
    for(let i=count;i<(current?.count||0);i++)tx.delete(ref(u,n+'-'+i));
    tx.set(ref(u,n),meta);
  });
}
async function syncOne(u,n,manual){
  guard(u);
  const key=prefix(u,n),base=localStorage.getItem(key),values=await readLocal(n),item=await encode(values);
  const old=(await getDocFromServer(ref(u,n))).data();
  guard(u);
  let mode=direction(item.hash,old?.hash,base,!Object.keys(values).length);
  if(mode==='conflict'){
    if(!manual)throw Error('Deux versions de « '+n+' ». Ouvre le nuage pour choisir.');
    const choice=prompt('Deux versions de « '+n+' ». Tape 1 pour remplacer la copie Firebase par cet appareil, 2 pour remplacer les données locales par Firebase. Annuler conserve les deux.');
    if(choice==='1')mode='push';
    else if(choice==='2'&&old)mode='pull';
    else throw Error('Choix en attente pour '+n);
  }
  if(mode==='skip')return;
  if(mode==='push')await upload(u,n,item,old);
  if(mode==='pull'){
    const v=await unpack(u,n,old);
    if((await encode(await readLocal(n))).hash!==item.hash)throw Error('Modifications locales en cours, réessaie');
    guard(u);
    await restore(n,v);
    const page=document.body.classList;
    const target={series:'p-series',musique:'p-music',partitions:'p-piano',tablatures:'p-guitar',japonais:'p-japanese',qiyana:'p-qiyana'};
    if(n==='idees')window.dispatchEvent(new Event('waka-ideas'));
    if(n==='preferences'){
      window.dispatchEvent(new Event('waka-layout'));
      const theme=JSON.parse(v.theme||'"auto"');
      if(theme==='auto')delete document.documentElement.dataset.theme;
      else document.documentElement.dataset.theme=theme;
      if((page.contains('p-agenda')&&values.agv!==v.agv)||(page.contains('p-book')&&values.carnet_cuisine_active_id_v1!==v.carnet_cuisine_active_id_v1))refreshNeeded=true;
    }else if(page.contains(target[n]))refreshNeeded=true;
  }
  localStorage.setItem(key,mode==='pull'?old.hash:item.hash);
}
function request(names,manual=false){
  const u=user,token=generation;
  chain=chain.then(async()=>{
    if(!active()||!u||token!==generation)return false;
    status('Synchronisation…');
    const errors=[];
    for(const n of names){
      if(token!==generation)return false;
      try{await syncOne(u,n,manual)}catch(e){errors.push(e)}
    }
    if(token!==generation)return false;
    if(refreshNeeded){
      if(document.querySelector('dialog[open]:not(#waka-panel)') || document.activeElement?.matches('textarea,[contenteditable=true]')){
        refreshNeeded=false;
        throw Error('Copie reçue. Recharge la page après avoir terminé la saisie.');
      }
      refreshNeeded=false;
      if(errors.length)sessionStorage.setItem('waka.error',errors[0].message);
      location.reload();return false;
    }
    if(errors.length)throw errors[0];
    status('Synchronisé à '+new Date().toLocaleTimeString('fr-BE'));
    return true;
  }).catch(e=>{report(e);return false});
  return chain;
}
async function enable(names=all){
  if(!user){
    const result=await signInWithPopup(auth,new GoogleAuthProvider());
    user=result.user;
  }
  if(!user||auth.currentUser?.uid!==user.uid)throw Error('Connexion Google en attente');
  const owner=localStorage.getItem(ownerKey);
  if(owner&&owner!==user.uid)throw Error('Les données locales sont liées à un autre compte. Utilise un profil de navigateur distinct.');
  if(!active()){
    if(!confirm('Synchroniser avec '+user.email+' les projets de la boîte à idées, les séries, la progression, les favoris, les réglages, les partitions et les tablatures de ce navigateur ? La clé TMDB reste locale.'))return false;
    localStorage.setItem(ownerKey,user.uid);
    localStorage.setItem(activeKey,'yes');
    names=[...new Set([...names,...all])];
  }
  action.textContent='Synchroniser maintenant';
  panel.querySelector('[data-pause]').hidden=false;
  return request(names,true);
}
action.onclick=async()=>{action.disabled=true;try{await enable()}catch(e){report(e)}finally{action.disabled=false}};
logout.onclick=()=>signOut(auth).catch(report);
panel.querySelector('[data-pause]').onclick=()=>{
  localStorage.removeItem(activeKey);generation++;
  panel.querySelector('[data-pause]').hidden=true;
  action.textContent='Activer la synchronisation';status('Synchronisation en pause');
};
window.wakaSeriesSync=async()=>{try{return await enable(['series'])}catch(e){report(e);return false}};
onAuthStateChanged(auth,u=>{
  generation++;user=u;stop?.();
  const token=generation;
  account.textContent=u?.email||'Compte Google';
  logout.hidden=!u;
  action.textContent=!u?'Connexion Google':active()?'Synchroniser maintenant':'Activer la synchronisation';
  panel.querySelector('[data-pause]').hidden=!active();
  status(active()?'Synchronisation active':'Données locales · synchronisation facultative');
  if(document.body.classList.contains('p-agenda')){
    let seq=0;
    const emit=rows=>window.dispatchEvent(new CustomEvent('waka-releases',{detail:rows}));
    emit([]);
    if(u)stop=onSnapshot(ref(u,'series'),async snap=>{
      const id=++seq;
      try{
        const rows=snap.exists()?releases(await unpack(u,'series',snap.data())):[];
        if(token===generation&&seq===id)emit(rows);
      }catch(e){report(e)}
    },report);
  }
  const error=sessionStorage.getItem('waka.error');
  if(error){sessionStorage.removeItem('waka.error');status(error,true)}
  else if(active())request(visibleGroups());
});
const timers={};
window.addEventListener('waka-change',e=>{
  const n=e.detail;
  if(!active()||!all.includes(n))return;
  clearTimeout(timers[n]);
  timers[n]=setTimeout(()=>{delete timers[n];request([n])},1500);
});
document.addEventListener('visibilitychange',()=>{
  if(!active())return;
  if(!document.hidden)request(visibleGroups());
  else for(const n of Object.keys(timers)){clearTimeout(timers[n]);delete timers[n];request([n])}
});
window.addEventListener('online',()=>{if(active())request(all)});

if(document.getElementById('dashboard'))import('./home.js').then(m=>m.attachAgenda(auth,db,onAuthStateChanged,collection,onSnapshot));
