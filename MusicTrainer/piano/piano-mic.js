// Local spectral peaks, interpolated between FFT bins. Ignore weak harmonics.
function pianoPeaks(buf,sr){
  const mag=fftMagnitude(buf), df=sr/buf.length, peaks=[];
  let max=0;
  for(let i=2;i*df<4300 && i<mag.length-1;i++) max=Math.max(max,mag[i]);
  let power=0;
  for(let i=2;i*df<4300 && i<mag.length-1;i++) power+=mag[i]**2;
  if(!max || max*max<power*.075) return [];
  for(let i=2;i*df<4300 && i<mag.length-1;i++){
    const a=mag[i-1], b=mag[i], c=mag[i+1];
    if(b<max*.31 || b<=a || b<c) continue;
    const hz=(i+.5*(a-c)/(a-2*b+c))*df;
    const v=hzToMidi(hz), m=Math.round(v);
    if(m<21 || m>108 || Math.abs(v-m)>.38) continue;
    if(peaks.some(p=>{
      const k=Math.round(hz/p.hz);
      return k>=2 && k<=10 && Math.abs(hz-k*p.hz)<Math.max(df*1.35,hz*.013) && b<p.b*1.35;
    })) continue;
    peaks.push({m,hz,b});
  }
  return peaks.sort((a,b)=>b.b-a.b).slice(0,8);
}

// Keep independent attack histories, including pitches outside the current step.
// Changing the score alone must never turn a ringing key into a new attack.
function scoreListener(){
  const tracks=new Map();
  let tick=0, lastHit=-100, shown=[], showUntil=0;
  const listen=(buf,sr,level,gate,wanted)=>{
    tick++;
    const peaks=[], df=sr/buf.length;
    if(level>gate*.55){
      const mag=fftMagnitude(buf);
      let power=0, top=0;
      for(let i=2;i*df<4300 && i<mag.length-1;i++){
        power+=mag[i]**2;
        top=Math.max(top,mag[i]);
      }
      const limit=Math.max(top*.095,gate*buf.length*.0625);
      if(top*top>power*.042){
        for(let i=2;i*df<4300 && i<mag.length-1;i++){
          const a=mag[i-1],b=mag[i],c=mag[i+1];
          if(b<limit || b<=a || b<c) continue;
          const hz=(i+.5*(a-c)/(a-2*b+c))*df;
          const pitch=hzToMidi(hz),m=Math.round(pitch);
          if(m<21 || m>108 || Math.abs(pitch-m)>.42) continue;
          const parent=peaks.find(p=>{
            const k=Math.round(hz/p.hz);
            return k>=2 && k<=10 && Math.abs(hz-k*p.hz)<Math.max(df*1.1,hz*.011);
          });
          peaks.push({m,hz,b,parent,ratio:b/top});
        }
      }
    }
    const fresh=[];
    for(const p of peaks){
      const {m,b,parent,ratio}=p;
      let t=tracks.get(m);
      if(!t){
        t={last:tick-1,count:0,low:b,high:b,fired:false};
        tracks.set(m,t);
      }
      if(t.last===tick) continue;
      if(t.last!==tick-1){t.count=0;t.evidence=0;t.history=[]}
      t.last=tick;
      if(b>=t.high) t.low=t.high=b;
      else t.low=Math.min(t.low,b);
      if(t.fired && t.low<t.high*.42 && b>t.low*2.4 && tick-t.start>=6){
        t.fired=false;t.count=0;t.high=t.low=b;t.history=[];t.evidence=0;
      }
      t.count++;
      if(t.fired) continue;
      const octave=wanted.includes(m-12) && wanted.includes(m);
      if(t.count<(octave?4:2)) continue;
      const bass=octave && peaks.find(q=>q.m===m-12);
      if(bass){
        // The second partial of a single bass key can be nearly as loud
        // as its fundamental. Require sustained dominance or a separate
        // rise in the upper voice while the lower voice stays steady.
        const rel=b/bass.b;
        const history=t.history ||= [];
        const old=history[0];
        const separate=old && tick-old.tick>=2 && b>old.b*1.25 &&
          rel>old.rel*1.24 && bass.b>old.bass*.8 && bass.b<old.bass*1.18;
        t.evidence=((t.count<=7 && rel>1.3) || separate) ? (t.evidence||0)+1 : 0;
        history.push({b,bass:bass.b,rel,tick});
        if(history.length>4) history.shift();
        if(t.evidence<2) continue;
      }
      if(octave && !bass && (tracks.has(m-12) || t.history?.length)) continue;
      t.fired=true;t.start=tick;t.low=b;
      if(!wanted.includes(m) || tick-lastHit<4) continue;
      // Weak upper partials from the bass are not separate keystrokes.
      if(parent && !bass && b<parent.b*(wanted.includes(parent.m) ? .65 : 1.3)) continue;
      if(ratio<(wanted.length>1 ? .11 : .19)) continue;
      fresh.push(m);
    }
    for(const [m,t] of tracks) if(tick-t.last>=4) tracks.delete(m);
    if(fresh.length){
      shown=tick<showUntil && wanted.length>1 ?
        [...new Set([...shown.filter(m=>wanted.includes(m)),...fresh])] : fresh;
      showUntil=tick+16;
    }
    return {level,notes:tick<showUntil?shown:[],fresh};
  };
  listen.advanced=()=>{lastHit=tick};
  return listen;
}

function pianoDetector(){
  const score=scoreListener();
  const ambient=[];
  let floor=0, baseline=0, armed=true, quiet=0, age=0, frames=[], display=[], ttl=0;
  const detect=(buf,sr,minimum,wanted=null)=>{
    const level=audioRms(buf.subarray(-Math.round(sr*.04)));
    const empty={level,notes:[],fresh:[]};
    if(ambient.length<44){
      ambient.push(level);
      if(ambient.length===44){
        floor=ambient.slice(5).sort((a,b)=>a-b)[29];
        baseline=level;
      }
      return {...empty,calibrating:true};
    }
    if(wanted) return score(buf,sr,level,Math.max(minimum*.45,floor*2.4),wanted);
    const gate=Math.max(minimum,floor*3.5);
    const rise=level>baseline*1.55 && level-baseline>gate*.32;
    baseline=.68*baseline+.32*level;
    if(level<gate*.65){
      if(++quiet>=3){armed=true;age=0;display=[]}
    }else quiet=0;
    // One analysis window per attack. Do not follow changing overtones.
    if(!age && level>=gate && (armed || rise)){
      armed=false;age=1;frames=[];display=[];
    }else if(age) age++;
    if(age>=4){
      const sample=buf.slice();
      sample.fill(0,0,Math.max(0,buf.length-Math.round(sr*age*.025)));
      frames.push(level>=gate*.65 ? pianoPeaks(sample,sr) : []);
      if(age===6){
        age=0;
        const stable=frames[2].filter(p=>frames.every(f=>f.some(q=>q.m===p.m)));
        if(stable.length && stable[0]===frames[2][0]){
          display=stable.map(p=>p.m);
          ttl=18;
          return {level,notes:display,fresh:display};
        }
      }
    }
    if(ttl>0) ttl--;
    return {level,notes:ttl?display:[],fresh:[]};
  };
  detect.advanced=score.advanced;
  return detect;
}

// A single audio frame must never advance two successive score events.
function pianoValidate(notes,fresh){
  if(!fresh.length || !expected().length) return;
  const chord=S.mode==='game' && S.gameType==='chord';
  const wanted=chord ? S.chord.pcs : expected();
  const id=m=>chord ? m%12 : m;
  if(S.mode==='drill' && wanted.length===1 && notes[0]!==wanted[0]) return;
  const hits=fresh.filter(m=>wanted.includes(id(m)));
  // A sustained common tone may belong to two adjacent chords.
  if(S.mode!=='partition' && hits.length && wanted.length>1){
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
  for(const [name,value] of [['Sensibilité réduite',.018],['Pièce bruyante',.045],['Très peu sensible',.08],['Piano doux',.007],['Micro faible',.002]]){
    sensitivity.add(new Option(name,value));
  }
  const pref='waka.piano.micThreshold2';
  try{
    const saved=localStorage.getItem(pref);
    if([...sensitivity.options].some(o=>o.value===saved)) sensitivity.value=saved;
  }catch{}
  sensitivity.onchange=()=>{
    try{localStorage.setItem(pref,sensitivity.value)}catch{}
    if(session) session.detect=pianoDetector();
  };
  $('modeSeg').after(button,meter,sensitivity);
  status.style.cssText='display:block;box-sizing:border-box;width:100%;min-width:0;height:26px;line-height:26px;font-size:13px;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;contain:inline-size';
  $('modeSeg').closest('.bar').after(status);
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
    status.style.display=message?'block':'none';
    status.textContent=message;
  }
  stop();
  button.onclick=async()=>{
    if(session) return stop();
    if(!navigator.mediaDevices?.getUserMedia) return stop('Micro indisponible. Utilise HTTPS ou localhost.');
    status.style.display='block';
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
      status.textContent='Calibrage du bruit ambiant… Ne joue pas pendant une seconde.';
      s.timer=setInterval(()=>{
        if($('trainerPage').hidden || document.hidden) return stop();
        if(S.listening || performance.now()<pianoMuteUntil){
          if(!s.paused) s.detect=pianoDetector();
          s.paused=true;
          status.textContent='Micro en pause pendant la lecture';
          return;
        }
        s.paused=false;
        a.getFloatTimeDomainData(buf);
        const {level,notes,fresh,calibrating}=s.detect(buf,s.ctx.sampleRate,Number(sensitivity.value),S.mode==='partition'?expected():null);
        meter.value=Math.min(1,Math.sqrt(level*12));
        const remaining=S.mode==='partition' && S.pressed.size ?
          expected().filter(m=>!S.pressed.has(m)) : [];
        const msg=calibrating ? 'Calibrage… Attends avant de jouer.' :
          remaining.length ? 'Accord · il manque '+remaining.map(m=>midiName(m)).join(' + ') :
          notes.length ? 'Entendu : '+notes.map(m=>midiName(m)).join(' + ') :
          'En attente du piano';
        if(status.textContent!==msg) status.textContent=msg;
        const step=S.idx;
        pianoValidate(notes,fresh);
        if(S.mode==='partition' && S.idx!==step) s.detect.advanced?.();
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
