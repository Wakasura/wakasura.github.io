(()=>{
'use strict';
const $=id=>document.getElementById(id);
function tag(name,text,cls){
 const node=document.createElement(name);
 if(text!=null)node.textContent=text;
 if(cls)node.className=cls;
 return node;
}
function link(text,href){
 try{
   const url=new URL(href);
   if(['https:','http:'].includes(url.protocol)){
     const a=tag('a',text);a.href=url.href;a.rel='noopener noreferrer';a.target='_blank';return a;
   }
 }catch{}
 return tag('span',text);
}
// Aucun HTML provenant des fiches ne passe par innerHTML.
function inline(node,s){
 const pattern=/\x60([^\x60]+)\x60|\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<>]+)/g;
 let offset=0;
 for(const m of s.matchAll(pattern)){
   node.append(s.slice(offset,m.index));
   node.append(m[1]?tag('code',m[1]):m[2]?tag('strong',m[2]):m[3]?tag('em',m[3]):link(m[4]||m[6],m[5]||m[6]));
   offset=m.index+m[0].length;
 }
 node.append(s.slice(offset));return node;
}
function markdown(target,text,check,title){
 const lines=text.replace(/\r\n?/g,'\n').split('\n');
 let list=null;
 const cells=s=>s.trim().replace(/^\||\|$/g,'').split('|').map(v=>v.trim());
 for(let i=0;i<lines.length;i++){
   const line=lines[i].trim();
   const item=line.match(/^([-+*]|\d+[.)])\s+(.+)/);
   if(item){
     const type=/^\d/.test(item[1])?'ol':'ul';
     if(list?.localName!==type){list=tag(type);target.append(list)}
     const li=tag('li'),task=item[2].match(/^\[([ xX])\]\s+(.*)/);
     if(task&&check){
       const box=tag('input'),label=tag('label'),index=i;box.type='checkbox';box.checked=task[1]!==' ';
       box.onchange=()=>{
         const copy=lines.slice();
         copy[index]=copy[index].replace(/\[[ xX]\]/,box.checked?'[x]':'[ ]');
         check(copy.join('\n'));
       };
       li.className='check';label.append(box,inline(tag('span'),task[2]));li.append(label);
     }else inline(li,item[2]);
     list.append(li);continue;
   }
   list=null;
   if(!line)continue;
   if(/^\x60{3}/.test(line)){
     const code=[];while(++i<lines.length&&!/^\s*\x60{3}/.test(lines[i]))code.push(lines[i]);
     const pre=tag('pre');pre.append(tag('code',code.join('\n')));target.append(pre);continue;
   }
   if(line.includes('|')&&/^[\s|:-]+$/.test(lines[i+1]||'')&&lines[i+1].includes('---')){
     const wrap=tag('div',null,'tableScroll'),table=tag('table');
     function row(s,type){const tr=tag('tr');for(const cell of cells(s))tr.append(inline(tag(type),cell));table.append(tr)}
     row(line,'th');i++;while(lines[i+1]?.includes('|'))row(lines[++i],'td');
     wrap.append(table);target.append(wrap);continue;
   }
   const head=line.match(/^(#{1,6})\s+(.+)/);
   if(head){
     if(!i&&head[1]==='#'&&head[2].toLowerCase().startsWith(title.toLowerCase())){
       const more=head[2].slice(title.length).replace(/^\s*[—–:-]\s*/,'').trim();
       if(more)target.append(inline(tag('p',null,'subtitle'),more));
     }else target.append(inline(tag('h'+Math.max(2,Math.min(4,head[1].length))),head[2]));
   }else if(/^(-{3,}|\*{3,})$/.test(line))target.append(tag('hr'));
   else if(line.startsWith('>'))target.append(inline(tag('blockquote'),line.slice(1).trim()));
   else target.append(inline(tag('p'),line));
 }
}
window.showProject=(p,edit,check)=>{
 const root=$('document');root.replaceChildren();
 $('modify').hidden=$('download').hidden=!p;
 document.title=(p?.name||'Projet')+' · Wakasura';
 if(!p){
   root.append(tag('h1','Fiche indisponible'),tag('p','Ce projet est absent de ce navigateur. Vérifie la synchronisation ou importe la fiche depuis la Boîte à idées.'));
   return;
 }
 $('back').href='/ideas.html'+(p.archived?'#archives':'');
 $('modify').onclick=edit;
 const body=tag('article'),side=tag('aside'),cover=tag('div',null,'cover');
 cover.setAttribute('aria-hidden','true');
 const status=p.stage+(p.archived?' · Archivé':'');
 const meta=tag('dl');
 function prop(key,value){
   meta.append(tag('dt',key));const dd=tag('dd');dd.append(value);meta.append(dd);
 }
 const progress=tag('progress');progress.max=100;progress.value=p.progress;
 const meter=tag('span',null,'meter');meter.append(progress,p.progress+' %');
 prop('Statut',tag('span',status,'stage'));prop('Catégorie',p.category);prop('Priorité',p.priority);prop('Avancement',meter);
 prop('Mis à jour',new Date(p.updated).toLocaleDateString('fr-BE',{day:'numeric',month:'long',year:'numeric'}));
 body.append(cover,tag('h1',p.name),meta);
 if(p.goal){const summary=tag('section',null,'goal');summary.append(tag('h2','Objectif'));markdown(summary,p.goal,null,p.name);body.append(summary)}
 if(p.next){const next=tag('section',null,'next');next.append(tag('h2','Prochaine étape'),inline(tag('p'),p.next));body.append(next)}
 if(p.notes){const notes=tag('section',null,'markdown');notes.append(tag('h2','Notes techniques'));markdown(notes,p.notes,check,p.name);body.append(notes)}
 if(p.links){
   const links=tag('section',null,'refs');links.append(tag('h2','Ressources'));
   for(const url of p.links.split('\n'))links.append(link('↗  '+url,url));
   body.append(links);
 }
 if(!p.goal&&!p.notes&&!p.next&&!p.links)body.append(tag('p','Clique sur Modifier pour ajouter un objectif, des notes et des liens.'));
 side.append(tag('strong','Sur cette page'));
 body.querySelectorAll('h2,h3').forEach((h,i)=>{
   h.id='section-'+i;
   const a=tag('button',h.textContent);a.type='button';a.className=h.localName;
   a.onclick=()=>h.scrollIntoView({block:'start'});side.append(a);
 });
 side.hidden=side.children.length<3;root.append(body,side);
 $('download').onclick=()=>{
   const sections=['# '+p.name,'**Statut** '+status+'  \n**Catégorie** '+p.category+'  \n**Priorité** '+p.priority+'  \n**Avancement** '+p.progress+' %'];
   for(const [name,value] of [['Objectif',p.goal],['Prochaine étape',p.next],['Notes techniques',p.notes],['Ressources',p.links]])if(value)sections.push('## '+name+'\n\n'+value);
   const a=tag('a');a.download=p.name.replace(/[\\/:*?"<>|]/g,'-')+'.md';
   a.href=URL.createObjectURL(new Blob([sections.join('\n\n')+'\n'],{type:'text/markdown;charset=utf-8'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 };
};
})();