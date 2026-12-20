// Local spectral peaks, interpolated between FFT bins. Ignore weak harmonics.
function pianoPeaks(buf,sr){
  const mag=gFFTmag(buf), df=sr/buf.length, peaks=[];
  let max=0;
  for(let i=2;i*df<4300 && i<mag.length-1;i++) max=Math.max(max,mag[i]);
  if(!max) return [];
  for(let i=2;i*df<4300 && i<mag.length-1;i++){
    const a=mag[i-1], b=mag[i], c=mag[i+1];
    if(b<max*.21 || b<=a || b<c) continue;
    const hz=(i+.5*(a-c)/(a-2*b+c))*df;
    const v=gHzMidi(hz), m=Math.round(v);
    if(m<21 || m>108 || Math.abs(v-m)>.46) continue;
    if(peaks.some(p=>{
      const k=Math.round(hz/p.hz);
      return k>=2 && k<=10 && Math.abs(hz-k*p.hz)<Math.max(df*1.35,hz*.013) && b<p.b*.68;
    })) continue;
    peaks.push({m,hz,b});
  }
  return peaks.sort((a,b)=>b.b-a.b).slice(0,8);
}

function pianoDetector(){
  let previous=new Set(), held=new Set(), lastLevel=0, age=0, dips=0;
  return (buf,sr,gate)=>{
    const level=gRms(buf.subarray(-Math.round(sr*.015)));
    // A brief dip near the threshold should not re-trigger a sustained key.
    if(level<gate && level>=gate*.6 && held.size && ++dips<3)
      return {level,notes:[],fresh:[]};
    dips=0;
    const attack=level>Math.max(gate,lastLevel*2.2);
    lastLevel=level;
    if(level<gate || attack){
      previous.clear(); held.clear(); age=0;
      if(level<gate) return {level,notes:[],fresh:[]};
    }
    // Ignore the previous attack and wait for enough periods of the new one.
    age++;
    if(age<3) return {level,notes:[],fresh:[]};
    const windowed=buf.slice();
    windowed.fill(0,0,Math.max(0,buf.length-Math.round(sr*age*.025)));
    const peaks=pianoPeaks(windowed,sr);
    const now=new Set(peaks.map(p=>p.m));
    const notes=[...now].filter(m=>previous.has(m));
    const fresh=notes.filter(m=>!held.has(m));
    held=new Set([...held,...notes].filter(m=>previous.has(m)||now.has(m)));
    previous=now;
    return {level,notes,fresh};
  };
}

// A single audio frame must never advance two successive score events.
function pianoValidate(notes,fresh){
  if(!fresh.length || !expected().length) return;
  const chord=S.mode==='game' && S.gameType==='chord';
  const wanted=chord ? S.chord.pcs : expected();
  const id=m=>chord ? m%12 : m;
  const hits=fresh.filter(m=>wanted.includes(id(m)));
  // A sustained common tone may belong to two adjacent chords.
  if(hits.length && wanted.length>1){
    for(const m of notes) if(wanted.includes(id(m)) && !hits.includes(m)) hits.push(m);
  }
  if(!hits.length){
    if(wanted.length===1 && fresh.includes(notes[0])) press(notes[0],.8,0,true);
    return;
  }
  const seen=new Set([...S.pressed].map(id));
  const pending=wanted.filter(k=>!seen.has(k));
  for(const m of hits.sort((a,b)=>a-b)){
    const i=pending.indexOf(id(m));
    if(i<0) continue;
    pending.splice(i,1);
    press(m,.8,0,true);
    if(!pending.length) break;
  }
}

(()=>{
  const button=document.createElement('button'), status=document.createElement('span');
  button.type='button';
  status.setAttribute('role','status');
  const meter=document.createElement('meter'), sensitivity=document.createElement('select');
  meter.max=1; meter.style.width='65px'; meter.title='Niveau du micro';
  sensitivity.setAttribute('aria-label','Sensibilité du micro');
  for(const [name,value] of [['Sensibilité réduite',.008],['Pièce bruyante',.02],['Très peu sensible',.04],['Piano doux',.003],['Micro faible',.0012]]){
    sensitivity.add(new Option(name,value));
  }
  const pref='waka.piano.micThreshold';
  try{
    const saved=localStorage.getItem(pref);
    if([...sensitivity.options].some(o=>o.value===saved)) sensitivity.value=saved;
  }catch{}
  sensitivity.onchange=()=>{
    try{localStorage.setItem(pref,sensitivity.value)}catch{}
    if(session) session.detect=pianoDetector();
  };
  $('modeSeg').after(button,meter,sensitivity,status);
  let session=null;
  function stop(message=''){
    const s=session;
    session=null;
    meter.hidden=sensitivity.hidden=true;
    if(s){
      clearInterval(s.timer);
      s.stream?.getTracks().forEach(t=>t.stop());
      s.ctx?.close().catch(()=>{});
    }
    button.textContent='Micro piano';
    button.setAttribute('aria-pressed','false');
    status.textContent=message;
  }
  stop();
  button.onclick=async()=>{
    if(session) return stop();
    if(!navigator.mediaDevices?.getUserMedia) return stop('Micro indisponible. Utilise HTTPS ou localhost.');
    const s=session={};
    button.textContent='Annuler';
    status.textContent='Autorise le micro dans le navigateur.';
    try{
      s.ctx=new (window.AudioContext||window.webkitAudioContext)();
      const ready=s.ctx.resume().catch(()=>{});
      if(session!==s) return;
      const stream=await navigator.mediaDevices.getUserMedia({audio:{autoGainControl:false,noiseSuppression:false,echoCancellation:false}});
      if(session!==s){ stream.getTracks().forEach(t=>t.stop()); return; }
      s.stream=stream;
      await Promise.race([ready,new Promise(resolve=>setTimeout(resolve,2000))]);
      if(session!==s) return;
      if(s.ctx.state!=='running') return stop('Audio suspendu. Réactive le micro.');
      stream.getAudioTracks()[0].onended=()=>{if(session===s) stop('Micro déconnecté');};
      const a=s.ctx.createAnalyser();
      a.fftSize=s.ctx.sampleRate>60000?16384:8192;
      s.source=s.ctx.createMediaStreamSource(stream);
      s.source.connect(a);
      const silent=s.ctx.createGain();
      silent.gain.value=0;
      a.connect(silent).connect(s.ctx.destination);
      meter.hidden=sensitivity.hidden=false;
      const buf=new Float32Array(a.fftSize);
      s.detect=pianoDetector();
      button.textContent='Couper le micro';
      button.setAttribute('aria-pressed','true');
      status.textContent='En écoute · notes et accords';
      s.timer=setInterval(()=>{
        if($('trainerPage').hidden || document.hidden) return stop();
        if(S.listening || performance.now()<pianoMuteUntil){
          status.textContent='Micro en pause pendant la lecture';
          return;
        }
        if(status.textContent.startsWith('Micro en pause')) status.textContent='En écoute';
        a.getFloatTimeDomainData(buf);
        const {level,notes,fresh}=s.detect(buf,s.ctx.sampleRate,Number(sensitivity.value));
        meter.value=Math.min(1,Math.sqrt(level*12));
        const msg=notes.length ? 'Entendu : '+notes.map(m=>midiName(m)).join(' + ') :
          level<Number(sensitivity.value) ? 'En attente du piano' : 'En écoute…';
        if(status.textContent!==msg) status.textContent=msg;
        pianoValidate(notes,fresh);
      },25);
    }catch(e){
      if(session===s) stop(e.name==='NotAllowedError'?'Accès refusé. Autorise le micro dans les réglages du site.':'Micro indisponible · '+e.name);
    }
  };
  $('midiBtn').addEventListener('click',()=>stop(),true);
  new MutationObserver(()=>{if($('trainerPage').hidden) stop();}).observe($('trainerPage'),{attributes:true,attributeFilter:['hidden']});
  document.addEventListener('visibilitychange',()=>{if(document.hidden) stop();});
  window.addEventListener('pagehide',()=>stop());
})();
