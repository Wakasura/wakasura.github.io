/* Entrée acoustique piano. Réutilise YIN et la validation du clavier. */
function pianoDetector(){
  let last=null, count=0, held=null, quiet=0;
  return (buf,sr)=>{
    const rms=gRms(buf);
    const p=rms>.005 && gYin(buf,sr,30,2250);
    const pitch=p && gHzMidi(p.freq), m=Math.round(pitch);
    if(!p || p.clarity<.87 || m<24 || m>96 || Math.abs(pitch-m)>.4){
      count=0;
      if(++quiet>=3) held=null;
      return null;
    }
    quiet=0;
    count=last===m ? count+1 : 1;
    last=m;
    if(count<3 || held===m) return null;
    held=m;
    return {m,hz:Math.round(p.freq)};
  };
}
(()=>{
  const button=document.createElement('button'), status=document.createElement('span');
  button.type='button';
  status.setAttribute('role','status');
  $('modeSeg').after(button,status);
  let session=null;
  function stop(message=''){
    const s=session;
    session=null;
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
      await s.ctx.resume();
      if(session!==s) return;
      const stream=await navigator.mediaDevices.getUserMedia({audio:{autoGainControl:false,noiseSuppression:false,echoCancellation:false}});
      if(session!==s){ stream.getTracks().forEach(t=>t.stop()); return; }
      s.stream=stream;
      stream.getAudioTracks()[0].onended=()=>{if(session===s) stop('Micro déconnecté');};
      const a=s.ctx.createAnalyser();
      a.fftSize=s.ctx.sampleRate>60000?8192:4096;
      s.source=s.ctx.createMediaStreamSource(stream);
      s.source.connect(a);
      const buf=new Float32Array(a.fftSize);
      const detect=pianoDetector();
      button.textContent='Couper le micro';
      button.setAttribute('aria-pressed','true');
      status.textContent='En écoute · joue une note à la fois';
      s.timer=setInterval(()=>{
        if($('trainerPage').hidden || document.hidden) return stop();
        if(S.listening || performance.now()<pianoMuteUntil){
          status.textContent='Micro en pause pendant la lecture';
          return;
        }
        if(status.textContent.startsWith('Micro en pause')) status.textContent='En écoute';
        a.getFloatTimeDomainData(buf);
        const hit=detect(buf,s.ctx.sampleRate);
        if(hit){
          status.textContent=midiName(hit.m)+' · '+hit.hz+' Hz';
          press(hit.m,.8,0,true);
        }
      },35);
    }catch(e){
      if(session===s) stop(e.name==='NotAllowedError'?'Accès refusé. Autorise le micro dans les réglages du site.':'Micro indisponible · '+e.name);
    }
  };
  $('midiBtn').addEventListener('click',()=>stop(),true);
  new MutationObserver(()=>{if($('trainerPage').hidden) stop();}).observe($('trainerPage'),{attributes:true,attributeFilter:['hidden']});
  document.addEventListener('visibilitychange',()=>{if(document.hidden) stop();});
  window.addEventListener('pagehide',()=>stop());
})();
