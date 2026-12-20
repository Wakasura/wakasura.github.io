(()=>{
'use strict';
const $=id=>document.getElementById(id),key='waka.ideas',stages=['Idée','En cours','Terminé'],priorities=['Haute','Normale','Basse'];
const fields=['name','category','priority','stage','goal','next','progress','notes','links'];
const el=(tag,text,cls)=>{const node=document.createElement(tag);if(text!=null)node.textContent=text;if(cls)node.className=cls;return node};
const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
const detail=!!$('document');
let projects=[],archived=location.hash==='#archives',editing,original,dragged,noticeTimer,baseline,invalid=false;
function notice(message){
 $('notice').textContent=message;$('notice').hidden=false;clearTimeout(noticeTimer);
 noticeTimer=setTimeout(()=>$('notice').hidden=true,5000);
}
function urls(text){
 return text.split(/\r?\n/).map(x=>x.trim()).filter(Boolean).map(s=>{
   let u;try{u=new URL(s)}catch{}
   if(!u||!['https:','http:'].includes(u.protocol))throw Error('Utilise un lien http ou https par ligne.');
   return u.href;
 });
}
function clean(p){
 if(!p||typeof p.name!=='string'||!p.name.trim()||p.name.length>120)throw Error('Une fiche doit avoir un nom de 1 à 120 caractères.');
 const v={};
 for(const k of fields)v[k]=String(p[k]??'').trim();
 v.category=v.category||'Général';
 if(v.category.length>60)throw Error('Catégorie trop longue.');
 if(!priorities.includes(v.priority))v.priority='Normale';
 if(!stages.includes(v.stage))v.stage=stages[0];
 v.progress=v.stage===stages[2]?100:v.stage===stages[0]?0:Math.min(99,Math.max(0,Math.round(Number(v.progress)||0)));
 v.links=urls(v.links).join('\n');
 v.id=typeof p.id==='string'&&p.id?p.id:crypto.randomUUID();
 v.archived=p.archived===true;
 v.updated=Number(p.updated)||Date.now();
 return v;
}
function read(){
 try{
  baseline=localStorage.getItem(key);projects=JSON.parse(baseline||'[]').map(clean);invalid=false;
 }catch{invalid=true;notice('Lecture impossible. Les données existantes sont conservées.')}
 render();
}
function save(items,message){
 if(invalid)throw Error('Sauvegarde bloquée pour protéger les données illisibles.');
 if(localStorage.getItem(key)!==baseline){read();throw Error('Les données ont changé. Vérifie les dernières fiches.')}
 const json=JSON.stringify(items);
 try{localStorage.setItem(key,json)}catch{throw Error('Stockage local indisponible ou plein.')}
 baseline=json;projects=items;render();
 window.dispatchEvent(new CustomEvent('waka-change',{detail:'idees'}));notice(message);
}
function change(id,stage){
 const p=projects.find(x=>x.id===id);if(!p||p.stage===stage)return;
 const revised=clean({...p,stage,updated:Date.now(),progress:p.stage==='Terminé'?0:p.progress});
 try{save(projects.map(x=>x===p?revised:x),'Projet déplacé · '+stage)}catch(e){notice(e.message)}
}
function card(p){
 const button=el('a',null,'project'),head=el('span',null,'cardtop'),foot=el('span',null,'cardfoot');
 head.append(el('small',p.category),el('span',p.priority,p.priority==='Haute'?'urgent':''));
 button.append(head,el('b',p.name));
 if(p.goal)button.append(el('span',p.goal,'detail'));
 if(p.next&&p.stage!=='Terminé')button.append(el('span','→ '+p.next,'todo'));
 const bar=el('progress');bar.max=100;bar.value=p.progress;
 foot.append(bar,el('span',p.progress+' %'));button.append(foot);
 button.href='/project.html#'+encodeURIComponent(p.id);
 button.draggable=!archived;
 button.ondragstart=e=>{dragged=p.id;e.dataTransfer.setData('text/plain',p.name)};
 button.ondragend=()=>{dragged=null;document.querySelectorAll('.lane.over').forEach(n=>n.classList.remove('over'))};
 return button;
}
function render(){
 if(detail){
   let id;
   try{id=decodeURIComponent(location.hash.slice(1))}catch{}
   const project=projects.find(p=>p.id===id);
   $('suggest').replaceChildren(...Array.from(new Set(projects.map(p=>p.category)),v=>new Option(v,v)));
   window.showProject(project,()=>openEditor(project),notes=>{
     if(localStorage.getItem(key)!==baseline){read();return notice('Fiche modifiée ailleurs. Réessaie.')}
     try{save(projects.map(p=>p===project?{...p,notes,updated:Date.now()}:p),'Liste mise à jour')}
     catch(e){read();notice(e.message)}
   });
   return;
 }
 const active=projects.filter(p=>!p.archived),n=active.length;
 $('summary').textContent=n?n+' projet'+(n>1?'s':'')+' · '+active.filter(p=>p.stage==='En cours').length+' en cours · '+active.filter(p=>p.stage==='Terminé').length+' terminé'+(active.filter(p=>p.stage==='Terminé').length>1?'s':''):'Un espace pour tes projets et tes notes techniques.';
 $('archive').textContent=archived?'Retour aux projets':'Archives ('+(projects.length-n)+')';
 $('archive').setAttribute('aria-pressed',String(archived));
 $('welcome').hidden=!!projects.length||archived;
 $('export').disabled=!projects.length;
 const cat=$('cats').value,cats=[...new Set(projects.map(x=>x.category))].sort((a,b)=>a.localeCompare(b,'fr'));
 $('cats').replaceChildren(new Option('Toutes les catégories',''),...cats.map(x=>new Option(x,x)));
 if(cats.includes(cat))$('cats').value=cat;
 $('suggest').replaceChildren(...[...new Set([...cats,'Électronique','Musique','Études','Développement','Scouts'])].map(s=>new Option(s,s)));
 const q=normalize($('query').value);
 const visible=projects.filter(p=>p.archived===archived&&(!$('cats').value||$('cats').value===p.category)&&(!$('prio').value||p.priority===$('prio').value)&&normalize(fields.map(k=>p[k]).join(' ')).includes(q));
 visible.sort((a,b)=>priorities.indexOf(a.priority)-priorities.indexOf(b.priority)||b.updated-a.updated);
 $('board').replaceChildren();
 for(const stage of stages){
  const lane=el('section',null,'lane'),title=el('h2',stage),items=visible.filter(p=>p.stage===stage);
  title.append(el('small',items.length));lane.append(title,...items.map(card));
  if(!archived){
    const plus=el('button','＋ Ajouter','add');plus.setAttribute('aria-label','Ajouter · '+stage);plus.onclick=()=>openEditor(null,stage);lane.append(plus);
    lane.ondragover=e=>{if(dragged){e.preventDefault();lane.classList.add('over')}};
    lane.ondragleave=e=>{if(!lane.contains(e.relatedTarget))lane.classList.remove('over')};
    lane.ondrop=e=>{e.preventDefault();if(dragged)change(dragged,stage);dragged=null};
  }
  $('board').append(lane);
 }
}
function links(){
 $('resources').replaceChildren();
 try{for(const url of urls($('links').value)){
  const a=el('a',url);a.href=url;a.target='_blank';a.rel='noopener noreferrer';$('resources').append(a);
 }}catch{}
}
function percent(){$('percent').textContent=$('progress').value+' %'}
$('progress').oninput=()=>{
 const v=+$('progress').value;
 $('stage').value=stages[v===100?2:v?1:0];percent();
};
$('stage').onchange=()=>{
 const i=$('stage').selectedIndex;
 $('progress').value=i===2?100:i===0||+$('progress').value===100?0:$('progress').value;percent();
};
$('links').oninput=links;
function openEditor(p,stage='Idée'){
 editing=p?.id;original=JSON.stringify(p||null);
 $('heading').textContent=p?'Modifier le projet':'Nouvelle idée';
 $('store').hidden=!p;$('store').textContent=p?.archived?'Restaurer':'Archiver';
 $('error').textContent='';
 const data=p||{stage,priority:'Normale',category:$('cats').value,progress:stage==='Terminé'?100:0};
 for(const k of fields)$(k).value=data[k]??'';
 links();percent();$('editor').showModal();$('editor').scrollTop=0;$('name').focus();
}
function commit(toggle){
 try{
  const prev=projects.find(x=>x.id===editing);
  if(JSON.stringify(prev||null)!==original)throw Error('Cette fiche a été modifiée ailleurs. Copie tes notes puis rouvre-la.');
  const p=clean({...Object.fromEntries(fields.map(k=>[k,$(k).value])),id:editing,archived:toggle?!prev.archived:!!prev?.archived});
  if(!detail&&(!editing||toggle)){archived=p.archived;clearFilters()}
  save(editing?projects.map(x=>x===prev?p:x):[p,...projects],toggle?(p.archived?'Projet archivé':'Projet restauré'):'Fiche enregistrée');
  $('editor').close();
 }catch(e){$('error').textContent=e.message}
}
$('ideaForm').onsubmit=e=>{e.preventDefault();commit(false)};
$('store').onclick=()=>commit(true);
$('close').onclick=()=>$('editor').close();
if(!detail){
$('new').onclick=$('first').onclick=()=>openEditor(null);
function clearFilters(){for(const id of ['query','cats','prio'])$(id).value=''}
$('archive').onclick=()=>{archived=!archived;clearFilters();render()};
$('query').oninput=$('cats').onchange=$('prio').onchange=render;
$('import').onclick=()=>$('file').click();
$('file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;e.target.value='';
 try{
  const text=(await file.text()).replace(/^\uFEFF/,'');
  const raw=/\.json$/i.test(file.name)?JSON.parse(text):[{name:file.name.replace(/\.[^.]+$/,''),notes:text}];
  const list=Array.isArray(raw)?raw:raw.projects;
  if(!Array.isArray(list))throw Error('Format de sauvegarde inconnu.');
  const names=new Set(projects.map(p=>normalize(p.name))),ids=new Set(projects.map(p=>p.id));
  const added=list.map(clean).filter(p=>{
    const name=normalize(p.name);if(names.has(name)||ids.has(p.id))return false;
    names.add(name);ids.add(p.id);return true;
  });
  if(!added.length)return notice('Aucune nouvelle fiche. Les doublons sont ignorés.');
  archived=false;clearFilters();
  save([...added,...projects],added.length+' fiche(s) ajoutée(s) · '+(list.length-added.length)+' doublon(s) ignoré(s)');
 }catch(e){notice('Import impossible · '+e.message)}
};
$('export').onclick=()=>{
 const a=el('a');a.download='Wakasura-idees.json';
 a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,projects},null,2)],{type:'application/json'}));
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
};
}else window.addEventListener('hashchange',read);
window.addEventListener('pageshow',e=>{if(e.persisted)read()});
window.addEventListener('storage',e=>{if(e.key===key||e.key===null)read()});
window.addEventListener('waka-ideas',read);
read();
})();