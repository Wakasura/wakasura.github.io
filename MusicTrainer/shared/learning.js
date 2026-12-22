/* Suivi local par instrument et entraînement rythmique indépendant du moteur de partition. */
const Learning = (() => {
  const name = location.pathname.includes('/guitar') ? 'guitar' : 'piano', key = 'waka.learning.'+name;
  let records = {}, session = null, config = null;
  try { records = JSON.parse(localStorage.getItem(key)||'{}') || {}; } catch(e){}
  function save(id, accuracy, detail=''){
    const old = records[id] || {};
    records[id] = {runs:(old.runs||0)+1, best:Math.max(old.best||0,accuracy), last:accuracy, detail, at:Date.now()};
    try{localStorage.setItem(key,JSON.stringify(records));}catch(e){}
  }
  function begin(id,total){ session = {id,total,next:0,errors:0}; }
  function invalid(){ session=null; }
  function wrong(i){ if(session && session.next===i) session.errors++; }
  function step(i,total){
    const s=session;
    if(!s || s.total!==total || s.next!==i){invalid();return;}
    s.next++;
    if(s.next===total){
      const accuracy=Math.round(100*total/(total+s.errors));
      save(s.id,accuracy,total+' étapes · '+s.errors+' erreur'+(s.errors===1?'':'s'));
      begin(s.id,total);
    }
  }
  function el(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt)e.textContent=txt;return e;}
  function button(label,fn,cls=''){const b=el('button',cls,label);b.type='button';b.onclick=fn;return b;}
  function score(task){
    let quiz={};try{quiz=JSON.parse(localStorage.getItem(name==='piano'?'ptq':'ptqg')||'{}')||{};}catch(e){}
    const r=records[task.id], q=quiz[task.lesson];
    return {r,q,done:!!r && r.best>=85 && (task.quiz===false || q>=2)};
  }
  function render(){
    if(!config)return;
    const host=document.getElementById('learningPath'); host.textContent='';
    const tasks=config.levels.flatMap(l=>l.tasks), done=tasks.filter(t=>score(t).done).length;
    const top=el('div','learn-summary'), lead=el('div','');
    lead.append(el('h2','','Ton parcours '+(name==='piano'?'piano':'guitare')),el('p','learn-muted','Lis la leçon, joue l’exercice, puis reviens ici pour suivre tes résultats.'));
    const progress=el('progress'); progress.max=tasks.length; progress.value=done; progress.setAttribute('aria-label','Progression du parcours');
    lead.append(progress,el('p','learn-muted',done+' / '+tasks.length+' compétences validées · objectif : 85 % en pratique et 2/3 au quiz.'));
    top.append(lead,button('Travailler le rythme',()=>openRhythm('quarter'),'learn-primary'));host.append(top);
    const next=tasks.find(t=>!score(t).done);
    if(next){
      const recommendation=el('div','learn-recommend');recommendation.append(el('strong','','À travailler ensuite : '+next.title),button('Continuer',()=>startTask(next),'learn-primary'));host.append(recommendation);
    }
    config.levels.forEach(level=>{
      const section=el('section','learn-level'); section.append(el('h3','',level.title),el('p','learn-muted',level.description));
      const grid=el('div','learn-grid');
      level.tasks.forEach(task=>{
        const {r,q,done}=score(task), card=el('article','learn-card'), title=el('div','learn-card-title');
        title.append(el('h4','',task.title),el('span',done?'learn-status done':'learn-status',done?'Validé':r?'À consolider':'À découvrir'));
        card.append(title,el('p','',task.description));
        const stats=el('div','learn-metrics');
        stats.append(el('span','',task.quiz===false?'Leçon pratique':q==null?'Quiz : à faire':'Quiz : '+q+'/3'),el('span','',r?'Meilleur : '+r.best+' %':'Pratique : —'));
        card.append(stats);
        if(r)card.append(el('p','learn-muted','Dernier : '+r.last+' % · '+r.runs+' séance'+(r.runs>1?'s':'')+(r.detail?' · '+r.detail:'')));
        const actions=el('div','learn-actions'); actions.append(button('Leçon',()=>config.lesson(task.lesson)),button('Pratiquer',()=>startTask(task),'learn-primary'));card.append(actions);grid.append(card);
      });section.append(grid);host.append(section);
    });
    host.append(el('p','learn-muted','Les résultats restent sur cet appareil. La validation mesure les réponses ou attaques détectées, pas la posture, le doigté ni la durée exacte des notes. Les aides restent autorisées ; au micro, les notes non reconnues ne sont pas toutes comptées comme erreurs.'));
  }
  function startTask(t){if(t.rhythm)openRhythm(t.rhythm);else config.practice(t);}
  function init(c){config=c;buildRhythm();render();}
  function openRhythm(id){config.page(); const selector=document.getElementById('rhPattern'); if(Patterns[id])selector.value=id; Rhythm.stop(); Rhythm.preview(); document.getElementById('rhythmPanel').scrollIntoView({block:'start',behavior:'smooth'});}
  /* Les positions sont exprimées en temps de noire. Une mesure de décompte,
     quatre mesures évaluées, appariement bijectif des frappes et des cibles. */
  const Patterns={
    quarter:{label:'Noires · 4/4',beats:4,hits:[0,1,2,3],sub:1},
    eighth:{label:'Croches · 4/4',beats:4,hits:[0,.5,1,1.5,2,2.5,3,3.5],sub:2},
    rest:{label:'Noires et silences · 4/4',beats:4,hits:[0,2,3],sub:1},
    sync:{label:'Contretemps · 4/4',beats:4,hits:[0,.5,1.5,2,3.5],sub:2},
    waltz:{label:'Valse · 3/4',beats:3,hits:[0,1,2],sub:1},
    triplet:{label:'Triolets · 4/4',beats:4,hits:[0,1/3,2/3,1,2,2+1/3,2+2/3,3],sub:3},
    ...(name==='guitar'?{strum:{label:'Battement pop · 4/4',beats:4,hits:[0,1,1.5,2.5,3,3.5],sub:2}}:{})
  };
  function evaluate(targets,taps,tolerance){
    const remain=targets.map((t,i)=>({t,i})), hits=new Map(), extras=[];
    taps.forEach(t=>{
      let j=-1, d=Infinity;
      remain.forEach((v,i)=>{const a=Math.abs(t-v.t);if(a<d){d=a;j=i;}});
      if(j>=0 && d<=tolerance){const [v]=remain.splice(j,1);hits.set(v.i,t-v.t);}
      else extras.push(t);
    });
    const accuracy=Math.round(100*hits.size/(targets.length+extras.length));
    const avg=hits.size?Math.round([...hits.values()].reduce((s,d)=>s+Math.abs(d),0)/hits.size):null;
    return {hits,misses:remain.length,extras:extras.length,accuracy,avg};
  }
  let run=null, frame=0, ctx=null, oscillators=[], midiAccess=null, midiInput=null, request=0;
  const by=id=>document.getElementById(id);
  function pattern(){return Patterns[by('rhPattern').value];}
  function grid(p,active=-1){
    const el=by('rhGrid');el.textContent='';el.style.gridTemplateColumns='repeat('+p.beats*p.sub+',minmax(0,1fr))';
    for(let i=0;i<p.beats*p.sub;i++){
      const b=i/p.sub, isHit=p.hits.some(h=>Math.abs(h-b)<.001), cell=document.createElement('span');
      cell.className='rh-cell'+(i===active?' active':'')+(isHit?' attack':'');
      const count=i%p.sub===0?String(Math.floor(b)+1):p.sub===2?'&':i%3===1?'tr':'let';
      const symbol=name==='guitar'&&by('rhPattern').value==='strum'?(i%2?'↑':'↓'):'●';
      cell.textContent=count;cell.append(elNode('b',isHit?symbol:'–'));el.append(cell);
    }
  }
  function elNode(tag,txt){const e=document.createElement(tag);e.textContent=txt;return e;}
  function preview(){grid(pattern());by('rhResult').textContent='';by('rhStatus').textContent='Une mesure de décompte, puis quatre mesures à jouer.';}
  function stop(){
    request++;cancelAnimationFrame(frame);frame=0;run=null;
    oscillators.forEach(o=>{try{o.stop()}catch(e){}});oscillators=[];
    if(by('rhStart')){by('rhStart').disabled=false;by('rhStop').disabled=true;by('rhPattern').disabled=by('rhBpm').disabled=false;by('rhStatus').textContent='Prêt.';}
    if(midiInput){midiInput.removeEventListener('midimessage',midiTap);midiInput=null;}
  }
  function tap(now=performance.now()){
    if(!run)return;
    const t=now-run.start;
    if(t < -run.tolerance || t > run.total+run.tolerance)return;
    if(run.taps.length && t-run.taps[run.taps.length-1]<45)return; // un accord MIDI = une attaque
    run.taps.push(t);by('rhTap').classList.add('tapped');setTimeout(()=>by('rhTap')?.classList.remove('tapped'),90);
  }
  function midiTap(e){if((e.data[0]&240)===144&&e.data[2]>0)tap(e.timeStamp);}
  async function startRhythm(){
    stop();const token=request;
    const p=pattern(), bpm=Math.min(160,Math.max(40,Number(by('rhBpm').value)||70));by('rhBpm').value=bpm;
    by('rhStart').disabled=true;by('rhStop').disabled=false;by('rhBpm').disabled=by('rhPattern').disabled=true;
    by('rhResult').textContent='';
    try{const A=window.AudioContext||window.webkitAudioContext;if(A){ctx ||= new A();await ctx.resume();}}catch(e){}
    if(token!==request || by('learningPage').hidden)return;
    const beat=60000/bpm, startTime=performance.now()+p.beats*beat+150, targets=[];
    for(let m=0;m<4;m++)p.hits.forEach(h=>targets.push((m*p.beats+h)*beat));
    run={id:by('rhPattern').value,p,beat,start:startTime,total:4*p.beats*beat,tolerance:Math.min(140,beat/p.sub*.40),targets,taps:[],last:-999};
    // Planifie les clics sur l'horloge audio, sans dérive du setInterval.
    if(ctx?.state==='running'){
      const audioStart=ctx.currentTime+(startTime-performance.now())/1000;
      for(let b=-p.beats;b<4*p.beats;b++){
        const t=audioStart+b*beat/1000,o=ctx.createOscillator(),g=ctx.createGain();
        o.frequency.value=b%p.beats===0?1100:750;g.gain.setValueAtTime(.14,t);g.gain.exponentialRampToValueAtTime(.0001,t+.045);o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+.055);oscillators.push(o);
      }
    }
    if(midiAccess){midiInput=[...midiAccess.inputs.values()][0]||null;if(midiInput)midiInput.addEventListener('midimessage',midiTap);}
    tick();
  }
  function tick(){
    if(!run)return;
    const r=run, elapsed=performance.now()-r.start, n=Math.floor(elapsed/r.beat), i=Math.floor(elapsed/r.beat*r.p.sub);
    if(elapsed>r.total+r.tolerance){
      const result=evaluate(r.targets,r.taps,r.tolerance);
      save('rhythm:'+r.id,result.accuracy,'tempo '+Math.round(60000/r.beat)+' BPM');
      stop();grid(r.p);
      by('rhResult').textContent=result.accuracy+' % · '+result.hits.size+'/'+r.targets.length+' attaques à temps · '+result.misses+' manquées · '+result.extras+' en trop'+(result.avg==null?'':' · écart moyen '+result.avg+' ms')+'.';
      by('rhStatus').textContent=result.accuracy>=85?'Bien joué ! Essaie un tempo plus élevé ou un nouveau motif.':'Ralentis et recommence en comptant les temps.';
      render();return;
    }
    if(i!==r.last){r.last=i;grid(r.p,((i%(r.p.beats*r.p.sub))+r.p.beats*r.p.sub)%(r.p.beats*r.p.sub));}
    by('rhStatus').textContent=elapsed<0?'Décompte : '+Math.max(1,Math.min(r.p.beats,n+r.p.beats+1)):elapsed>=r.total?'Fin…':'Mesure '+(Math.floor(n/r.p.beats)+1)+' / 4 · Temps '+(n%r.p.beats+1);
    frame=requestAnimationFrame(tick);
  }
  function buildRhythm(){
    const host=by('rhythmPanel');
    host.innerHTML='<h2>Atelier rythme</h2><p class="learn-muted">Suis le clic et frappe aux emplacements marqués. Les tirets sont des silences. L’objectif est de placer les attaques, non de mesurer la durée ou les notes.</p><div class="learn-actions"><label>Motif <select id="rhPattern"></select></label><label>Tempo <input id="rhBpm" type="number" min="40" max="160" value="70"> BPM</label></div><div id="rhGrid" class="rh-grid"></div><p id="rhStatus" class="rh-status" aria-live="polite"></p><div class="learn-actions"><button id="rhStart" class="learn-primary">Démarrer</button><button id="rhStop" disabled>Arrêter</button>'+(name==='piano'?'<button id="rhMidi">Connecter MIDI</button>':'')+'</div><button id="rhTap" class="rh-tap" type="button">Frapper · Espace</button><p id="rhResult" class="rh-result" aria-live="polite"></p><p class="learn-muted">'+(name==='piano'?'Utilise Espace, le bouton tactile ou un clavier MIDI connecté.':'Utilise Espace ou le bouton tactile. Pour le battement pop, les flèches indiquent la direction du médiator.')+' Le microphone n’est pas évalué dans cet atelier.</p>';
    Object.entries(Patterns).forEach(([id,p])=>{const o=el('option','',p.label);o.value=id;by('rhPattern').append(o);});
    by('rhPattern').onchange=preview;by('rhStart').onclick=startRhythm;by('rhStop').onclick=stop;
    by('rhTap').addEventListener('pointerdown',e=>{e.preventDefault();tap();});
    by('rhTap').addEventListener('click',e=>{if(e.detail===0)tap();});
    if(by('rhMidi'))by('rhMidi').onclick=async()=>{try{midiAccess=await navigator.requestMIDIAccess();by('rhMidi').textContent=midiAccess.inputs.size?'MIDI prêt (1er clavier)':'Aucun clavier détecté';}catch(e){by('rhMidi').textContent='MIDI indisponible';}};
    document.addEventListener('keydown',e=>{if(!by('learningPage').hidden && run && e.code==='Space'&&!e.repeat&&!/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)){e.preventDefault();tap();}});
    addEventListener('pagehide',stop);document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
    preview();
  }
  const Rhythm={stop,preview,tap,active:()=>!!run,evaluate};
  return {begin,invalid,wrong,step,save,render,init,openRhythm,Rhythm};
})();
