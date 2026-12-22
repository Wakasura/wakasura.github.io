/* ---------- entraînement lié à la théorie ---------- */
const PRESETS = [
  {x:'five',v:'up',t:0,h:1},{r:'48,84',c:'both'},{rhythm:'quarter'},
  {x:'scale',v:'maj',t:0,h:1},{x:'chords',v:'maj',t:0,h:1},
  {x:'coord',v:'hold',t:0,h:0},{x:'scale',v:'dor',t:0,h:1},
  {x:'cad',v:'a',t:0,h:0},{x:'five',v:'third',t:0,h:0},{x:'coord',v:'alternate',t:0,h:0}
];
function pianoPractice(p){
  showPage('trainer');
  if(p.x){
    $('exo').value=p.x;exoUI();$('variant').value=p.v; $('tonic').value=p.t||0;
    $('reps').value='1';S.hand=p.h||0;$('hand').value=S.hand;S.corr=false;$('corr').setAttribute('aria-pressed','false');
    setMode('drill');showStaffUI();
  }else{
    S.gameType='note'; S.ear=false;$('ear').checked=false; S.clef=p.c||'both';[S.lo,S.hi]=(p.r||'48,84').split(',').map(Number);
    $('range').value=S.lo+','+S.hi;$('clef').value=S.clef;syncGameUI();newNote();setMode('game');
  }
  window.scrollTo(0,0);
}
theorySections.forEach((sec,i)=>{
  const b=document.createElement('button');b.className='btn';b.style.marginTop='14px';b.textContent="S'entraîner";
  b.onclick=()=>{const p=PRESETS[i]||PRESETS[0];if(p.rhythm)Learning.openRhythm(p.rhythm);else pianoPractice(p);};
  sec.appendChild(b);
});
/* ---------- clavier d'ordinateur ---------- */
const KM = 'awsedftgyhujkolp;'; let kbase = 60;
addEventListener('keydown', e=>{
  if(e.repeat || e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || $('trainerPage').hidden) return;
  const k = e.key.toLowerCase();
  if(k==='z' || k==='x'){ kbase = Math.max(24, Math.min(96, kbase+(k==='x'?12:-12))); feedback('Clavier PC : a = '+midiName(kbase), true); return; }
  const i = KM.indexOf(k); if(i>=0){ e.preventDefault(); press(kbase+i,.8,Infinity); }
});
addEventListener('keyup', e=>{ const i = KM.indexOf(e.key.toLowerCase()); if(i>=0) releaseNote(kbase+i); });

/* ---------- MIDI (vélocité + note-off) ---------- */
$('midiBtn').onclick = async () => {
  try{
    const acc = await navigator.requestMIDIAccess(); let n = 0;
    acc.inputs.forEach(inp=>{ n++; inp.onmidimessage = ev=>{
      const [s,note,vel] = ev.data, c = s&0xF0;
      if(c===0x90 && vel>0){ if(!$('trainerPage').hidden) press(note, vel/127, Infinity); } else if(c===0x80 || (c===0x90 && !vel)) releaseNote(note);
      /* CC64 = pédale de sustain */
      else if(c===0xB0 && note===64) setPedal(vel>=64); }; });
    feedback(n ? n+' clavier(s) MIDI connecté(s)' : 'Aucun clavier détecté', !!n);
  }catch(e){ feedback('MIDI indisponible (Chrome/Edge, page en https ou localhost)', false); }
};

/* ---------- démarrage ---------- */
let rt; window.addEventListener('resize', ()=>{ clearTimeout(rt); rt = setTimeout(()=>{ buildKeyboard(); draw(); },120); });
$('snd').checked = S.snd; $('solf').setAttribute('aria-pressed', S.solfege);
$('labels').setAttribute('aria-pressed', S.labels); $('acc').checked = S.acc; $('clef').value = S.clef; $('range').value = S.lo+','+S.hi;
$('resetStats').onclick = () => { if(!confirm('Remettre à zéro le meilleur score et les notes ratées ?')) return;
  S.best = 0; S.streak = 0; S.err = {}; persist(); toggleMenu(false); draw(); feedback('Statistiques réinitialisées', true); };
setupTheme(S.theme);
audioFeedback = feedback;
const theorySound = playNote;
const SAVED = {m:S.lastMode, f:S.lastScore};                    // dernier mode / dernière partition
$('hand').value = S.hand||0; $('corr').setAttribute('aria-pressed', !!S.corr); $('countBtn').setAttribute('aria-pressed', !!S.count);
KX.forEach((k,i)=>{ const o = document.createElement('option'); o.value = i; o.textContent = k[0]+' majeur'; $('chordKey').appendChild(o); });
$('chordKey').value = S.chordKey || 'any'; $('chordDeg').value = S.chordDeg || 'all'; $('chordShow').value = S.chordShow || 'name';
$('chordSet').value = S.chordSet || 'mm'; $('chordInv').value = S.chordInv || 'free'; syncGameUI();
S.gameType==='chord' ? newChord() : newNote(); setMode(SAVED.m==='drill' ? 'drill' : 'game');
dbOp('readonly',s=>s.getAll()).then(async rows=>{
  for(const r of rows||[]){ try{ LIB.push(await scoreFrom(r.name,r.buf)); }catch(e){} }
  refreshLib();
  if(SAVED.m==='partition'){ const i = LIB.findIndex(x=>x.fname===SAVED.f); if(i>=0) openScore(i); }
}).catch(()=>{});

const pTask=(title,description,lesson,x,v,t=0,h=0,quiz=true)=>({title,description,lesson,x,v,t,h,quiz,id:[x,v,t,h].join(':')});
const pRh=(title,description,rhythm)=>({title,description,lesson:2,rhythm,id:'rhythm:'+rhythm});
Learning.init({
  page:()=>showPage('learning'),lesson:i=>{showPage('theory');openTheorySection(i);},practice:pianoPractice,
  levels:[
    {title:'Débutant',description:'Repérage, pulsation et premières positions.',tasks:[
      pTask('Cinq doigts · main droite','Do à Sol et retour. Garde un doigt par touche.',0,'five','up',0,1),
      pTask('Cinq doigts · main gauche','Même motif en clé de fa. Joue sans regarder en permanence tes doigts.',1,'five','up',0,2),
      pRh('Pulsation régulière','Une attaque sur chaque temps, quatre mesures.','quarter'),
      pTask('Premiers accords','Construis les trois sons de Do majeur puis change de position.',4,'chords','maj',0,1)]},
    {title:'Intermédiaire',description:'Gammes, accompagnement et lecture sur deux portées.',tasks:[
      pTask('Gamme de Sol majeur','Repère Fa♯ et travaille le passage du pouce.',3,'scale','maj',1,1),
      pTask('Deux mains indépendantes','Mélodie en croches, basse tenue : écoute les deux voix.',9,'coord','hold',0,0),
      pRh('Croches et subdivisions','Compte 1 et 2 et 3 et 4 et.','eighth'),
      pTask('Cadence en Do','Relie I, IV, V et I en gardant les notes communes.',7,'cad','a',0,0)]},
    {title:'Avancé',description:'Mouvements contraires, harmonie et précision.',tasks:[
      pTask('Mouvement contraire','Les mains partent dans des directions opposées.',9,'five','contrary',0,0),
      pTask('Arpège de septième','Décompose un accord de dominante en notes successives.',4,'arp','dom7',0,0),
      pTask('Accompagnement indépendant','Alterne fondamentale, tierce et quinte sous la mélodie.',9,'coord','broken',0,0),
      pRh('Contretemps','Place les attaques entre les pulsations.','sync')]}]
});
