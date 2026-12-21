/* =====================================================================
   GUITARE — micro : accordeur, validation des notes et accords joués sur la vraie guitare
   Dépend de guitar-audio.js (détection), guitar.js (GT, GC, gRender…) et guitar-songs-ui.js (GSG).
   ===================================================================== */
const GM = {validate:false, tuner:false, on:false, stream:null, ctx:null, an:null, buf:null, timer:null, hist:[], lastKey:'', prevRms:0, freqs:[], lastSig:0};

let micGeneration=0, pendingMic=null;
async function gMicStart(){
  if(GM.on) return true;
  if(pendingMic) return pendingMic;
  const generation=micGeneration;
  pendingMic = startGuitarMicrophone(generation);
  try {return await pendingMic;} finally {if(generation===micGeneration)pendingMic=null;}
}
async function startGuitarMicrophone(generation){
  if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('micro indisponible (navigateur ou page non sécurisée : utilise https ou localhost)');
  let stream;
  try{ stream = await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false, noiseSuppression:false, autoGainControl:false}}); }
  catch(e){ throw new Error(e && e.name==='NotAllowedError' ? 'accès au micro refusé (autorise-le dans le navigateur)' : 'micro introuvable'); }
  if(generation!==micGeneration){stream.getTracks().forEach(t=>t.stop());return false;}
  GM.stream=stream;
  try{
    GM.ctx = new (window.AudioContext||window.webkitAudioContext)(); await GM.ctx.resume();
  }catch(e){if(generation===micGeneration)gMicStop();throw e;}
  if(generation!==micGeneration)return false;
  GM.an = GM.ctx.createAnalyser(); GM.an.fftSize = 8192; GM.ctx.createMediaStreamSource(GM.stream).connect(GM.an);
  GM.buf = new Float32Array(GM.an.fftSize); GM.hist = []; GM.lastKey = ''; GM.prevRms = 0; GM.on = true;
  GM.timer = setInterval(() => { GM.an.getFloatTimeDomainData(GM.buf); gMicProcess(GM.buf, GM.ctx.sampleRate); }, 20);
  return true;
}
function gMicStop(){
  micGeneration++;pendingMic=null;
  clearInterval(GM.timer); GM.timer = null;
  if(GM.stream) GM.stream.getTracks().forEach(t=>t.stop());
  if(GM.ctx) GM.ctx.close().catch(()=>{});
  GM.stream = GM.ctx = GM.an = null; GM.on = GM.validate = GM.tuner = false; gMicUI();
}
const gMicWanted = () => { if(!GM.validate && !GM.tuner) gMicStop(); else gMicUI(); };
function gMicUI(){
  $('gMic').setAttribute('aria-pressed', !!GM.validate);
  if(!GM.validate) $('gHeard').hidden = true;
  if(GC.mode==='tuner') gTunerRender();
}

/* ---------- ce que le micro doit entendre ---------- */
const gPcsOf = (pos, tun) => [...new Set(pos.map(([s,f])=>(tun[s]+f)%12))];
function gMicExpect(){                                         // {pcs:[…]} : une note (1 classe de hauteur) ou un accord ; octave libre
  const m = GC.mode;
  if(m==='game' && GC.game==='find' && GT.q && !GT.lock) return {pcs:[GT.q.pc]};
  if(m==='game' && GC.game==='chord' && GT.chord && !GT.lock) return {pcs:GT.chord.pcs.slice()};
  if(m==='drill' && GT.ex){ const st = GT.ex.steps[GT.idx]; if(st) return {pcs:gPcsOf(st.pos, GS)}; }
  if(m==='song' && GSG.song && !GSG.listening){ const st = GSG.song.steps[GSG.sidx]; if(st) return {pcs:gPcsOf(st.pos, GSG.song.tuning)}; }
  return null;
}
function gMicAccept(){                                         // le micro a entendu ce qui était attendu : même effet qu'un clic juste
  const m = GC.mode;
  if(m==='game' && GC.game==='find'){ GT.lock = true; gScore(true); gfb('Correct ! (micro : seule la note est vérifiée, pas la corde)', true); setTimeout(gNext, 600); }
  else if(m==='game' && GC.game==='chord'){ GT.lock = true; if(!GT.cheat) gScore(true); gfb(`Correct ! ${GT.chord.sym}`, true); setTimeout(gNext, 1300); }
  else if(m==='drill'){ const ex = GT.ex; gScore(true); GT.idx++; GT.got = new Set(); gfb(GT.idx>=ex.steps.length ? 'Exercice terminé !' : 'Correct !', true); }
  else if(m==='song'){ gScore(true); GSG.sidx++; GT.got = new Set(); gAfterAdvance(); }
  gRender();
}
function gMicShow(info){
  if(!GM.validate) return; const el = $('gHeard'); el.hidden = false;
  el.textContent = info ? `Entendu : ${info.midi!=null ? gs(info.midi)+(Math.floor(info.midi/12)-1) : Math.round(info.freq)+' Hz'}` : 'Écoute…';
}

// Compare short windows so a new pitch need not wait for silence.
function gMicProcess(buf,sr){
  const a4=GC.a4||440;
  if(GM.tuner){
    if(performance.now()-GM.lastTuner<60) return;
    GM.lastTuner=performance.now();
    const a=gAnalyze(buf,sr,a4);
    gTunerUpdate(a.rms>.001 && a.pitch?.clarity>.85 ? a.pitch.freq : null);
    return;
  }
  const exp=gMicExpect(), n=Math.round(sr*.042);
  const recent=buf.subarray(-n), level=audioRms(buf.subarray(-Math.round(sr*.012)));
  const attack=level>Math.max(.001,GM.prevRms*2.6);
  GM.prevRms=level;
  if(level<.0008 || attack){
    GM.hist=[]; GM.lastKey='';
    if(level<.0008){ gMicShow(null); return; }
  }
  const chord=exp?.pcs.length>1;
  let key='';
  if(chord){
    const ch=gChroma(buf.subarray(sr>60000?-8192:-4096),sr,a4);
    if(gChordMatch(ch,exp.pcs)) key=exp.pcs.slice().sort().join(',');
    if(GM.validate){ $('gHeard').hidden=false; $('gHeard').textContent=key?'Accord reconnu':'Écoute de l’accord…'; }
  }else{
    const p=gYin(recent,sr,65,1500);
    const v=p && hzToMidi(p.freq,a4), m=Math.round(v);
    if(p && p.clarity>.74 && Math.abs(v-m)<.47){
      key=String(m);
      gMicShow({midi:m,freq:p.freq});
    }else{
      // A ringing string can mask the next pitch in YIN. Look for a new
      // spectral peak relative to the preceding window, including overtones.
      const len=Math.min(buf.length>>1,Math.round(sr*.075));
      const df=sr/4096;
      function spectrum(samples){
        const x=new Float32Array(4096);
        x.set(samples,(4096-len)>>1);
        return fftMagnitude(x);
      }
      const now=spectrum(buf.subarray(-len)), old=spectrum(buf.subarray(-2*len,-len));
      let best=0, note=null, max=0;
      for(let i=1;i<1600/df;i++) max=Math.max(max,now[i]);
      for(let i=Math.ceil(65/df);i<1500/df;i++){
        const a=now[i-1], b=now[i], c=now[i+1];
        if(b<max*.28 || b<=a || b<c) continue;
        const f=(i+.5*(a-c)/(a-2*b+c))*df;
        const v=hzToMidi(f,a4), m=Math.round(v);
        if(Math.abs(m-v)>.48) continue;
        const score=b-.8*old[i];
        if(score>best){ best=score; note=m; }
      }
      if(note!=null){ key=String(note); gMicShow({midi:note}); }
      else gMicShow(null);
    }
  }
  if(!key){ GM.hist=[]; return; }
  const stable=GM.hist.includes(key);
  GM.hist=[key,...GM.hist.slice(0,1)];
  if(!stable) return;
  if(GM.lastKey===key) return;
  GM.lastKey=key;
  if(exp && (chord || Number(key)%12===exp.pcs[0])) gMicAccept();
}

/* ---------- accordeur ---------- */
function gTunerRender(info){                                   // info : {name, oct, cents, freq, str} ou rien (attente)
  $('gQuestion').innerHTML = ''; $('gInfo').textContent = '';
  const idle = !info, c = idle ? 0 : Math.max(-50, Math.min(50, info.cents)), ok = !idle && Math.abs(info.cents)<=5;
  $('gTunerNote').textContent = idle ? '–' : info.name; $('gTunerOct').textContent = idle ? '' : info.oct;
  $('gNeedle').setAttribute('transform', `rotate(${c*.9} 150 140)`);
  $('gNeedle').setAttribute('class', 'gt-needle'+(idle ? ' idle' : ok ? ' good' : ''));
  $('gTunerCents').textContent = idle ? '' : (info.cents>0 ? '+' : '')+Math.round(info.cents)+' ¢';
  $('gTunerInfo').textContent = !GM.on ? 'Micro éteint : appuie sur « Activer le micro ».' : idle ? 'Pince une corde à vide…'
    : ok ? `Juste ✓ (${info.freq.toFixed(1)} Hz)` : info.cents<0 ? `Trop bas : serre la corde (${info.freq.toFixed(1)} Hz)` : `Trop haut : desserre la corde (${info.freq.toFixed(1)} Hz)`;
  document.querySelectorAll('#gTunerStrings button').forEach(b=>{ const k = b.dataset.s;
    b.setAttribute('aria-pressed', String(GC.tstr==null ? 'auto' : GC.tstr)===k); b.classList.toggle('near', !idle && info.str!=null && String(info.str)===k); });
  $('gA4').value = GC.a4 || 440; $('gTunerMic').textContent = GM.on ? 'Couper le micro' : 'Activer le micro';
}
function gTunerUpdate(freq){
  if(freq==null){ if(Date.now()-GM.lastSig>900){ GM.freqs = []; gTunerRender(); } return; }
  GM.lastSig = Date.now(); GM.freqs.push(freq); GM.freqs = GM.freqs.slice(-5);
  const f = GM.freqs.slice().sort((x,y)=>x-y)[GM.freqs.length>>1], a4 = GC.a4 || 440, sel = GC.tstr==null || GC.tstr==='auto' ? -1 : +GC.tstr;
  let mid, cents, str = -1, best = 1e9;
  GS.forEach((m,i)=>{ const c = Math.abs(gCents(f, midiToHz(m,a4))); if(c<best){ best = c; if(c<50) str = i; } });
  if(sel>=0){ mid = GS[sel]; cents = gCents(f, midiToHz(mid,a4)); str = sel; }
  else{ const mf = hzToMidi(f, a4); mid = Math.round(mf); cents = (mf-mid)*100; }
  gTunerRender({name:gs(mid), oct:Math.floor(mid/12)-1, cents, freq:f, str});
}
async function gTunerEnter(){ GM.tuner = true; GM.freqs = []; try{ if(!await gMicStart())return; }catch(e){ GM.tuner=false;gfb('Erreur : '+e.message, false); } gTunerRender(); }
function gTunerLeave(){ if(GM.tuner){ GM.tuner = false; gMicWanted(); } }

/* ---------- événements ---------- */
$('gMic').onclick = async () => {
  if(GM.validate){ GM.validate = false; gMicWanted(); return; }
  try{ if(!await gMicStart())return; GM.validate = true; GM.lastKey = ''; GM.hist = []; gMicShow(null); gMicUI(); }catch(e){ gfb('Erreur : '+e.message, false); }
};
$('gTunerMic').onclick = async () => { if(GM.on && GM.tuner){ GM.tuner = false; gMicWanted(); gTunerRender(); } else await gTunerEnter(); };
$('gTunerStrings').onclick = e => { const b = e.target.closest('button'); if(!b) return;
  GC.tstr = b.dataset.s==='auto' ? 'auto' : +b.dataset.s; gSave(); if(GC.tstr!=='auto') gSound(GS[GC.tstr], .8, 2000); GM.freqs = []; gTunerRender(); };
$('gA4').onchange = e => { GC.a4 = +e.target.value; gSave(); gTunerRender(); };
$('gSoundBtn').onclick = () => { GC.gsound = GC.gsound==='piano' ? 'pluck' : 'piano'; gSave(); $('gSoundBtn').textContent = 'Son guitare : '+(GC.gsound==='piano' ? 'piano' : 'corde pincée'); gSound(GS[1]+3, .8, 1500); };
$('gSoundBtn').textContent = 'Son guitare : '+(GC.gsound==='piano' ? 'piano' : 'corde pincée');
